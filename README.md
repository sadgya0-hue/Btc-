# BTC Perps Live Signal Bot

A mobile-friendly BTCUSDT perpetuals dashboard for 1m, 5m, 15m, and 1h timeframes. It calculates UT Bot ATR trailing stops, EMA 9/21, RSI 14, MACD, confidence, ATR-based levels, and paper PnL.

## Run locally

```bash
npm start
```

Open `http://localhost:3000`.

The server proxies public Binance perpetual-futures candle data and falls back to public spot candles if the futures endpoints are unavailable. The GitHub Pages dashboard (https://sadgya0-hue.github.io/Btc-/) refreshes its market snapshot about every five minutes and uses the same Binance/Coinbase fallbacks.

This app does not place real trades or use an exchange account.make a bot with this
