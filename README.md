# Btc-
Mobile-friendly browser dashboard for tracking live BTCUSDT perpetuals momentum across 1m–1h timeframes. Calculates UT Bot ATR trailing stops, EMA 9/21 crossovers, RSI 14, and MACD histograms in real time, complete with confidence scoring, ATR stop-loss/take-profit levels, and simulated leveraged PnL tracking.
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>BTC Perps Live Signal Bot</title>
  <style>
    :root {
      --bg: #090c10;
      --card: #121720;
      --card-inner: #0d1117;
      --border: #232c3b;
      --text: #f0f4f8;
      --muted: #8b98ad;
      --green: #22c55e;
      --green-bg: rgba(34, 197, 94, 0.16);
      --red: #ef4444;
      --red-bg: rgba(239, 68, 68, 0.16);
      --amber: #f59e0b;
      --amber-bg: rgba(245, 158, 11, 0.16);
      --blue: #3b82f6;
    }
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", Roboto, sans-serif; }
    body { margin: 0; background: var(--bg); color: var(--text); padding: 12px; -webkit-font-smoothing: antialiased; }
    .container { max-width: 600px; margin: 0 auto; display: grid; gap: 12px; }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
    .header { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .title { font-size: 1.05rem; font-weight: 700; margin: 0; }
    .sub { font-size: 0.75rem; color: var(--muted); margin-top: 3px; }
    .pill { padding: 6px 12px; border-radius: 999px; font-size: 0.8rem; font-weight: 800; letter-spacing: 0.4px; }
    .pill.long { background: var(--green-bg); color: var(--green); border: 1px solid rgba(34,197,94,0.4); }
    .pill.short { background: var(--red-bg); color: var(--red); border: 1px solid rgba(239,68,68,0.4); }
    .pill.neutral { background: var(--amber-bg); color: var(--amber); border: 1px solid rgba(245,158,11,0.4); }

    .price-banner {
      display: flex; justify-content: space-between; align-items: baseline;
      background: var(--card-inner); border: 1px solid var(--border); border-radius: 10px;
      padding: 12px; margin-top: 12px;
    }
    .price-main { font-size: 1.5rem; font-weight: 800; font-variant-numeric: tabular-nums; }
    .price-chg { font-size: 0.85rem; font-weight: 700; }

    .controls { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 12px; }
    label { display: block; font-size: 0.7rem; color: var(--muted); margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.4px; }
    select, input, button {
      width: 100%; background: var(--card-inner); color: var(--text); border: 1px solid var(--border);
      border-radius: 8px; padding: 9px 10px; font-size: 0.9rem; outline: none;
    }
    button { font-weight: 700; cursor: pointer; touch-action: manipulation; }
    button.btn-primary { background: var(--blue); border-color: #60a5fa; color: #fff; }
    button.btn-long { background: var(--green-bg); border-color: var(--green); color: var(--green); }
    button.btn-short { background: var(--red-bg); border-color: var(--red); color: var(--red); }

    .grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-top: 12px; }
    .metric { background: var(--card-inner); border: 1px solid var(--border); border-radius: 9px; padding: 10px; }
    .metric-label { font-size: 0.72rem; color: var(--muted); }
    .metric-val { font-size: 0.95rem; font-weight: 700; margin-top: 4px; font-variant-numeric: tabular-nums; }

    .btn-row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; margin-top: 12px; }
    .log-box {
      background: var(--card-inner); border: 1px solid var(--border); border-radius: 9px;
      padding: 10px; max-height: 170px; overflow-y: auto; font-size: 0.78rem;
      display: grid; gap: 6px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .disclaimer { font-size: 0.72rem; color: var(--muted); line-height: 1.4; }
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <div class="header">
        <div>
          <h1 class="title">BTCUSDT Perps Live Bot</h1>
          <div class="sub" id="feedStatus">Initializing live Binance feed...</div>
        </div>
        <span class="pill neutral" id="signalBadge">SCANNING</span>
      </div>

      <div class="price-banner">
        <div>
          <div class="metric-label">LIVE BTCUSDT MARK</div>
          <div class="price-main" id="livePrice">$--</div>
        </div>
        <div style="text-align: right;">
          <div class="metric-label">CONFIDENCE SCORE</div>
          <div class="price-chg" id="confidenceVal">--%</div>
        </div>
      </div>

      <div class="controls">
        <div>
          <label for="tfSelect">Timeframe</label>
          <select id="tfSelect">
            <option value="1m" selected>1m (Scalp)</option>
            <option value="5m">5m</option>
            <option value="15m">15m</option>
            <option value="1h">1h</option>
          </select>
        </div>
        <div>
          <label for="utKey">UT Key Value</label>
          <input id="utKey" type="number" step="0.5" min="0.5" max="10" value="1" />
        </div>
        <div>
          <label for="levInput">Leverage (x)</label>
          <input id="levInput" type="number" step="1" min="1" max="125" value="20" />
        </div>
      </div>

      <div class="grid-2">
        <div class="metric">
          <div class="metric-label">UT Bot Trail (ATR 10)</div>
          <div class="metric-val" id="utTrailVal">--</div>
        </div>
        <div class="metric">
          <div class="metric-label">EMA 9 / EMA 21</div>
          <div class="metric-val" id="emaVal">--</div>
        </div>
        <div class="metric">
          <div class="metric-label">MACD Hist (12, 26, 9)</div>
          <div class="metric-val" id="macdVal">--</div>
        </div>
        <div class="metric">
          <div class="metric-label">RSI (14)</div>
          <div class="metric-val" id="rsiVal">--</div>
        </div>
        <div class="metric">
          <div class="metric-label">Suggested SL / TP (1.5x / 3x ATR)</div>
          <div class="metric-val" id="levelsVal">--</div>
        </div>
        <div class="metric">
          <div class="metric-label">Paper Position ($100 Margin)</div>
          <div class="metric-val" id="paperPosVal">FLAT ($0.00)</div>
        </div>
      </div>

      <div class="btn-row">
        <button class="btn-long" id="openLongBtn">Paper Long</button>
        <button class="btn-short" id="openShortBtn">Paper Short</button>
        <button id="closeBtn">Close Pos</button>
      </div>

      <div class="btn-row" style="grid-template-columns: 1fr 1fr; margin-top: 8px;">
        <button class="btn-primary" id="refreshBtn">Refresh Now</button>
        <button id="autoBtn">Auto: ON (10s)</button>
      </div>
    </div>

    <div class="card">
      <div class="header" style="margin-bottom: 8px;">
        <span style="font-size: 0.85rem; font-weight: 700;">Live Signal & Execution Log</span>
        <button id="clearLogBtn" style="width: auto; padding: 4px 8px; font-size: 0.72rem;">Clear</button>
      </div>
      <div class="log-box" id="logBox"></div>
    </div>

    <div class="disclaimer">
      Live market data via Binance public API. Simulated paper trading and indicator calculations run locally in your browser. Perpetual futures carry high liquidation risk.
    </div>
  </div>

  <script>
    const app = {
      auto: true,
      timer: null,
      lastPrice: 0,
      lastSignal: 'NEUTRAL',
      pos: null,
      realized: 0
    };

    const $ = (id) => document.getElementById(id);

    function log(text) {
      const row = document.createElement('div');
      row.textContent = `[${new Date().toLocaleTimeString()}] ${text}`;
      $('logBox').prepend(row);
    }

    function calcEMA(arr, period) {
      const k = 2 / (period + 1);
      const out = [arr[0]];
      for (let i = 1; i < arr.length; i++) {
        out.push(arr[i] * k + out[i - 1] * (1 - k));
      }
      return out;
    }

    function calcRSI(closes, period = 14) {
      if (closes.length <= period) return 50;
      let gains = 0, losses = 0;
      for (let i = closes.length - period; i < closes.length; i++) {
        const diff = closes[i] - closes[i - 1];
        if (diff >= 0) gains += diff;
        else losses -= diff;
      }
      if (losses === 0) return 100;
      const rs = (gains / period) / (losses / period);
      return 100 - (100 / (1 + rs));
    }

    function calcATR(candles, period = 10) {
      const trs = [];
      for (let i = 1; i < candles.length; i++) {
        const h = candles[i].high, l = candles[i].low, pc = candles[i - 1].close;
        trs.push(Math.max(h - l, Math.abs(h - pc), Math.abs(l - pc)));
      }
      const recent = trs.slice(-period);
      return recent.reduce((a, b) => a + b, 0) / (recent.length || 1);
    }

    function calcUTBot(closes, atr, keyVal) {
      const nLoss = keyVal * atr;
      let trail = closes[0];
      let dir = 'NEUTRAL';
      for (let i = 1; i < closes.length; i++) {
        const src = closes[i];
        const prevSrc = closes[i - 1];
        if (src > trail && prevSrc > trail) {
          trail = Math.max(trail, src - nLoss);
        } else if (src < trail && prevSrc < trail) {
          trail = Math.min(trail, src + nLoss);
        } else if (src > trail) {
          trail = src - nLoss;
        } else {
          trail = src + nLoss;
        }
        dir = src > trail ? 'LONG' : 'SHORT';
      }
      return { trail, dir };
    }

    function updatePositionUI() {
      const lev = Math.max(1, Number($('levInput').value) || 20);
      let unrealized = 0;
      if (app.pos && app.lastPrice > 0) {
        const move = (app.lastPrice - app.pos.entry) / app.pos.entry;
        const signed = app.pos.side === 'LONG' ? move : -move;
        unrealized = app.pos.margin * lev * signed;
      }
      const total = app.realized + unrealized;
      const sign = total >= 0 ? '+' : '';
      if (app.pos) {
        $('paperPosVal').textContent = `${app.pos.side} @ ${app.pos.entry.toFixed(1)} (${lev}x) | ${sign}$${total.toFixed(2)}`;
      } else {
        $('paperPosVal').textContent = `FLAT | Realized: ${sign}$${total.toFixed(2)}`;
      }
    }

    function openPaper(side) {
      if (!app.lastPrice) return;
      if (app.pos) closePaper();
      const lev = Math.max(1, Number($('levInput').value) || 20);
      app.pos = { side, entry: app.lastPrice, margin: 100 };
      log(`OPEN ${side} @ $${app.lastPrice.toFixed(1)} (${lev}x)`);
      updatePositionUI();
    }

    function closePaper() {
      if (!app.pos || !app.lastPrice) return;
      const lev = Math.max(1, Number($('levInput').value) || 20);
      const move = (app.lastPrice - app.pos.entry) / app.pos.entry;
      const signed = app.pos.side === 'LONG' ? move : -move;
      const pnl = app.pos.margin * lev * signed;
      app.realized += pnl;
      log(`CLOSE ${app.pos.side} @ $${app.lastPrice.toFixed(1)} (${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)})`);
      app.pos = null;
      updatePositionUI();
    }

    async function fetchAndEvaluate() {
      const tf = $('tfSelect').value;
      const keyVal = Math.max(0.1, Number($('utKey').value) || 1);

      try {
        const res = await fetch(`https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=${tf}&limit=100`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        const candles = data.map(d => ({
          open: +d[1], high: +d[2], low: +d[3], close: +d[4], vol: +d[5]
        }));
        const closes = candles.map(c => c.close);
        const price = closes[closes.length - 1];
        app.lastPrice = price;

        const ema9 = calcEMA(closes, 9).pop();
        const ema21 = calcEMA(closes, 21).pop();
        const ema12 = calcEMA(closes, 12);
        const ema26 = calcEMA(closes, 26);
        const macdLine = closes.map((_, i) => ema12[i] - ema26[i]);
        const signalLine = calcEMA(macdLine, 9);
        const hist = macdLine[macdLine.length - 1] - signalLine[signalLine.length - 1];
        const rsi = calcRSI(closes, 14);
        const atr = calcATR(candles, 10);
        const ut = calcUTBot(closes, atr, keyVal);

        let score = 0;
        score += ut.dir === 'LONG' ? 1 : -1;
        score += ema9 > ema21 ? 1 : -1;
        score += hist > 0 ? 1 : -1;
        score += rsi > 52 ? 1 : (rsi < 48 ? -1 : 0);

        let signal = 'NEUTRAL';
        if (score >= 2) signal = 'LONG';
        else if (score <= -2) signal = 'SHORT';

        const confidence = Math.min(95, Math.round((Math.abs(score) / 4) * 85 + 10));

        $('feedStatus').textContent = `Live Binance (${tf}) • ${new Date().toLocaleTimeString()}`;
        $('livePrice').textContent = `$${price.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
        $('confidenceVal').textContent = `${confidence}% (${signal})`;
        $('utTrailVal').textContent = `${ut.dir} @ $${ut.trail.toFixed(1)}`;
        $('emaVal').textContent = `${ema9.toFixed(1)} / ${ema21.toFixed(1)}`;
        $('macdVal').textContent = `${hist >= 0 ? '+' : ''}${hist.toFixed(2)}`;
        $('rsiVal').textContent = rsi.toFixed(1);

        const sl = signal === 'SHORT' ? price + atr * 1.5 : price - atr * 1.5;
        const tp = signal === 'SHORT' ? price - atr * 3.0 : price + atr * 3.0;
        $('levelsVal').textContent = `SL $${sl.toFixed(0)} / TP $${tp.toFixed(0)}`;

        const badge = $('signalBadge');
        badge.textContent = signal;
        badge.className = `pill ${signal.toLowerCase()}`;

        if (signal !== app.lastSignal && signal !== 'NEUTRAL') {
          log(`SIGNAL FLIP → ${signal} @ $${price.toFixed(1)} (Conf: ${confidence}%)`);
        }
        app.lastSignal = signal;
        updatePositionUI();
      } catch (e) {
        $('feedStatus').textContent = `Feed error: ${e.message}`;
        log(`Error: ${e.message}`);
      }
    }

    $('refreshBtn').addEventListener('click', fetchAndEvaluate);
    $('tfSelect').addEventListener('change', fetchAndEvaluate);
    $('openLongBtn').addEventListener('click', () => openPaper('LONG'));
    $('openShortBtn').addEventListener('click', () => openPaper('SHORT'));
    $('closeBtn').addEventListener('click', closePaper);
    $('clearLogBtn').addEventListener('click', () => { $('logBox').innerHTML = ''; });
    $('levInput').addEventListener('input', updatePositionUI);

    $('autoBtn').addEventListener('click', () => {
      app.auto = !app.auto;
      $('autoBtn').textContent = `Auto: ${app.auto ? 'ON (10s)' : 'OFF'}`;
      if (app.auto) startTimer();
      else clearInterval(app.timer);
    });

    function startTimer() {
      clearInterval(app.timer);
      app.timer = setInterval(fetchAndEvaluate, 10000);
    }

    log('Bot ready. Scanning BTCUSDT...');
    fetchAndEvaluate();
    startTimer();
  </script>
</body>
</html>make a bot with this 
