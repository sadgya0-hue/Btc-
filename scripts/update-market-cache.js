const fs = require("node:fs/promises");

const outputPath = process.argv[2];
if (!outputPath) throw new Error("Provide the output JSON path");

const intervals = {
  "1m": { binance: "1m", coinbase: 60 },
  "5m": { binance: "5m", coinbase: 300 },
  "15m": { binance: "15m", coinbase: 900 },
  "1h": { binance: "1h", coinbase: 3600 },
  "4h": { binance: "4h", coinbase: 14400 }
};

function parseBinance(rows) {
  return rows.map(row => ({
    time: Number(row[0]),
    open: Number(row[1]),
    high: Number(row[2]),
    low: Number(row[3]),
    close: Number(row[4]),
    volume: Number(row[5])
  }));
}

function parseCoinbase(rows) {
  return rows.map(row => ({
    time: Number(row[0]) * 1000,
    low: Number(row[1]),
    high: Number(row[2]),
    open: Number(row[3]),
    close: Number(row[4]),
    volume: Number(row[5])
  }));
}

async function fetchCandles(interval, config) {
  const providers = [
    {
      source: "Binance perpetual",
      url: `https://fapi.binance.com/fapi/v1/klines?symbol=BTCUSDT&interval=${config.binance}&limit=100`,
      parse: parseBinance
    },
    {
      source: "Binance spot",
      url: `https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=${config.binance}&limit=100`,
      parse: parseBinance
    },
    {
      source: "Binance spot",
      url: `https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=${config.binance}&limit=100`,
      parse: parseBinance
    },
    {
      source: "Coinbase spot",
      url: `https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=${config.coinbase}`,
      parse: parseCoinbase
    }
  ];

  const errors = [];
  for (const provider of providers) {
    try {
      const response = await fetch(provider.url, { signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const rows = await response.json();
      if (!Array.isArray(rows) || rows.length < 30) throw new Error("Insufficient candle data");
      const candles = provider.parse(rows).sort((a, b) => a.time - b.time);
      console.log(`${interval}: ${provider.source} (${candles.length} candles)`);
      return { source: provider.source, candles };
    } catch (error) {
      errors.push(`${provider.source}: ${error.message}`);
    }
  }
  throw new Error(`${interval}: all market providers failed (${errors.join("; ")})`);
}

async function main() {
  const results = await Promise.all(
    Object.entries(intervals).map(async ([interval, config]) => [
      interval,
      await fetchCandles(interval, config)
    ])
  );
  const snapshot = {
    updatedAt: new Date().toISOString(),
    intervals: Object.fromEntries(results)
  };
  await fs.writeFile(outputPath, JSON.stringify(snapshot));
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
