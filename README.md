# BTC Perps Live Signal Bot

A mobile-friendly BTCUSDT perpetuals dashboard for 1m, 5m, 15m, and 1h timeframes. It calculates UT Bot ATR trailing stops, EMA 9/21, RSI 14, MACD, confidence, ATR-based levels, and paper PnL. A separate UP/DOWN call is issued for each 5-minute market candle when fresh price and indicator data are available; it uses that candle's open and settles against its close. 1m calls need 2 of 4 indicators; 5m trend is a confidence signal, not a blocker. Longer timeframes need 3 of 4 plus next-timeframe confirmation. Paper positions close automatically after 10 minutes.

## Run locally

```bash
npm start
```

Open `http://localhost:3000`.

For live pricing, deploy the included `render.yaml` blueprint from the repository using Render. Render will provide a URL that serves the dashboard and its same-origin price endpoint, polled once per second. Market candles fall back from Binance to Coinbase spot. The free instance may sleep when idle and take a short time to wake.

The GitHub Pages version (https://sadgya0-hue.github.io/Btc-/) remains available with a market snapshot refreshed about every five minutes; browser exchange connections may be blocked by some networks.

This app does not place real trades or use an exchange account. Calls are informational and are not guaranteed to be accurate.
