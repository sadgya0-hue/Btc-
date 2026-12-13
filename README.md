# BTC Perps Live Signal Bot

A mobile-friendly BTCUSDT dashboard for 1m, 5m, 15m, and 1h. Each five-minute UTC window locks to the exact open of the displayed exchange candle. Qualified UP/DOWN calls require aligned 1m/5m/15m EMA trends, at least 75% agreement across momentum indicators, adequate ATR, and non-flat price deltas. If that signal is not ready within 30 seconds, the best available direction is issued as LOW CONF; if data is delayed, the bot keeps trying until the entry cutoff. NO CALL is reserved for missing feed/data, manual Lockdown, or a passed cutoff. The dashboard settles its own estimate using its displayed price feed. Polymarket's five-minute BTC market uses Chainlink BTC/USD at window close, with ties resolving UP; the dashboard feed and start price can differ from Chainlink.

The confidence display is a heuristic indicator-agreement score, not a calibrated probability or guarantee of accuracy. Paper positions close automatically after 10 minutes.

## Run locally

```bash
npm start
```

Open `http://localhost:3000`.

For live pricing, deploy the included `render.yaml` blueprint from the repository using Render. Render will provide a URL that serves the dashboard and its same-origin price endpoint, polled once per second. Market candles fall back from Binance to Coinbase spot. The free instance may sleep when idle and take a short time to wake.

The GitHub Pages version (https://sadgya0-hue.github.io/Btc-/) remains available with a market snapshot refreshed about every five minutes; browser exchange connections may be blocked by some networks.

This app does not place real trades or use an exchange account. Calls are informational and are not guaranteed to be accurate.
