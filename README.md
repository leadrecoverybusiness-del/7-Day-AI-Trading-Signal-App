# FUTURE Trading F.M

BTCUSDT-focused crypto market research dashboard. This is a **paper-trading research prototype**, not an automated trading system or financial advice.

## Implemented

- Responsive dashboard for BTCUSDT with a 15-minute market view.
- Server-side public market data: Binance USDⓈ-M Futures first; Coinbase BTC-USD spot fallback when Binance is inaccessible.
- Explicit source and market-type labeling. Spot fallback is marked `SPOT_PROXY`, derivatives fields remain null, and paper Futures entries are disabled until verified Binance Futures data is available.
- EMA 20/50, RSI 14, MACD, ATR, volume context, basic candle-pattern candidates, and nearest pivot support/resistance.
- Funding rate, open interest and mark price only when Binance Futures is reachable.
- Local browser paper account with simulated long/short open and close, estimated fees, balance and trade history. No leverage or exchange orders.
- EMA 20/50 long-only historical backtest with fee accounting, net return, win rate and drawdown. Invalid capital/fee inputs are rejected.
- Provider registry for 20 AI provider slots. The server reports configuration presence only; secret values are never returned and provider calls remain disabled.
- Health endpoint reports `PAPER_ONLY` and `liveOrdersEnabled=false`.
- A custom not-found page and Git ignore rules for environment files, build output and dependencies.

## Not yet completed / external dependencies

- **AI providers are not integrated for live analysis.** The provider registry is configuration visibility only. Provider adapters, independent model votes and weighted consensus are not active. No model calls are made.
- All 20 provider credentials are currently reported as not configured in this sandbox. Do not paste keys into the browser. Secure server-side configuration and explicit approval for any paid model usage are required.
- Binance Futures access may be blocked by the hosting region. Coinbase fallback is spot BTC data, not a substitute for Futures funding/open interest or a Futures execution feed.
- Backtesting is a basic EMA crossover baseline. It does not model funding, realistic slippage, liquidation, latency, partial fills, short strategies or robust out-of-sample validation.
- Paper account data is local to one browser, not a multi-user or audited ledger.
- Production publishing is not complete. The project preview can run, but the hosting plan previously blocked production deployment.

## Run locally

```bash
npm install
npm run dev
```

## API routes

- `GET /api/health`
- `GET /api/market`
- `GET /api/providers`
- `POST /api/backtest` with `{ "candles": [...], "capital": 10000, "fee": 0.0004 }`

## Smoke tests

With the development server running:

```bash
npm run test:smoke
```

Set `BASE_URL` to test another preview URL.

## Safety

BTCUSDT only. Paper trading only. No live order route. No paid AI calls. Never commit API keys or secrets.
