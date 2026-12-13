const http = require("http");
const fs = require("fs");
const path = require("path");

const port = Number(process.env.PORT) || 3000;
const publicDir = __dirname;
const allowedIntervals = new Set(["1m", "5m", "15m", "1h", "4h"]);
const marketCache = new Map();
let priceCache;

function sendJson(res, status, value) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(value));
}

async function fetchMarket(interval) {
  const now = Date.now();
  const cached = marketCache.get(interval);
  if (cached && now - cached.time < 3000) return cached.value;

  const coinbaseIntervals = {
    "1m": 60,
    "5m": 300,
    "15m": 900,
    "1h": 3600,
    "4h": 3600
  };
  const providers = [
    {
      source: "Binance perpetual",
      url: `https://fapi.binance.com/fapi/v1/klines?symbol=BTCUSDT&interval=${interval}&limit=100`,
      normalize: rows => rows
    },
    {
      source: "Binance spot",
      url: `https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=${interval}&limit=100`,
      normalize: rows => rows
    },
    {
      source: "Coinbase spot",
      url: `https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=${coinbaseIntervals[interval]}`,
      normalize: rows => {
        const candles = rows.map(row => [
          Number(row[0]) * 1000,
          Number(row[3]),
          Number(row[2]),
          Number(row[1]),
          Number(row[4]),
          Number(row[5])
        ]).sort((a, b) => a[0] - b[0]);
        if (interval !== "4h") return candles;

        const groups = new Map();
        for (const [time, open, high, low, close, volume] of candles) {
          const start = Math.floor(time / 14400000) * 14400000;
          const candle = groups.get(start);
          if (candle) {
            candle[2] = Math.max(candle[2], high);
            candle[3] = Math.min(candle[3], low);
            candle[4] = close;
            candle[5] += volume;
          } else {
            groups.set(start, [start, open, high, low, close, volume]);
          }
        }
        return Array.from(groups.values());
      }
    }
  ];

  let lastError = "Unable to reach Binance";
  for (const provider of providers) {
    try {
      const response = await fetch(provider.url, { signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const rows = await response.json();
      if (!Array.isArray(rows)) throw new Error("Invalid market response");
      const candles = provider.normalize(rows);
      if (candles.length < 30) throw new Error("Insufficient candle data");
      const value = { source: provider.source, candles };
      marketCache.set(interval, { time: now, value });
      return value;
    } catch (error) {
      lastError = `${provider.source}: ${error.message}`;
    }
  }
  throw new Error(lastError);
}

async function fetchPrice() {
  const now = Date.now();
  if (priceCache && now - priceCache.time < 500) return priceCache.value;

  const providers = [
    {
      source: "Binance perpetual mark",
      url: "https://fapi.binance.com/fapi/v1/premiumIndex?symbol=BTCUSDT",
      getPrice: data => Number(data.markPrice)
    },
    {
      source: "Binance spot",
      url: "https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT",
      getPrice: data => Number(data.price)
    },
    {
      source: "Coinbase BTC-USD",
      url: "https://api.exchange.coinbase.com/products/BTC-USD/ticker",
      getPrice: data => Number(data.price)
    }
  ];

  const errors = [];
  for (const provider of providers) {
    try {
      const response = await fetch(provider.url, { signal: AbortSignal.timeout(6000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const price = provider.getPrice(data);
      if (!Number.isFinite(price) || price <= 0) throw new Error("Invalid price response");
      const value = { price, source: provider.source, updatedAt: new Date().toISOString() };
      priceCache = { time: now, value };
      return value;
    } catch (error) {
      errors.push(`${provider.source}: ${error.message}`);
    }
  }
  throw new Error(`All price providers failed (${errors.join("; ")})`);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET" && url.pathname === "/health") {
    return sendJson(res, 200, { status: "ok" });
  }

  if (req.method === "GET" && url.pathname === "/api/price") {
    try {
      return sendJson(res, 200, await fetchPrice());
    } catch (error) {
      return sendJson(res, 502, { error: error.message });
    }
  }

  if (req.method === "GET" && url.pathname === "/api/market") {
    const interval = url.searchParams.get("interval") || "1m";
    if (!allowedIntervals.has(interval)) {
      return sendJson(res, 400, { error: "Unsupported interval" });
    }
    try {
      const market = await fetchMarket(interval);
      return sendJson(res, 200, {
        source: market.source,
        candles: market.candles
      });
    } catch (error) {
      return sendJson(res, 502, { error: error.message });
    }
  }

  if (req.method !== "GET") {
    res.writeHead(405);
    return res.end("Method not allowed");
  }

  const pathname = url.pathname === "/" ? "/index.html" : url.pathname;
  const filePath = path.resolve(publicDir, `.${pathname}`);
  if (!filePath.startsWith(publicDir + path.sep)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(error.code === "ENOENT" ? 404 : 500);
      return res.end(error.code === "ENOENT" ? "Not found" : "Server error");
    }
    const types = {
      ".html": "text/html; charset=utf-8",
      ".js": "text/javascript; charset=utf-8",
      ".css": "text/css; charset=utf-8"
    };
    res.writeHead(200, {
      "Content-Type": types[path.extname(filePath)] || "application/octet-stream",
      "Cache-Control": "no-cache"
    });
    res.end(content);
  });
});

server.listen(port, "0.0.0.0", () => {
  console.log(`BTC dashboard running at http://localhost:${port}`);
});
