# FUTURE Trading F.M

BTCUSDT-focused crypto market research dashboard. Current implementation is a **paper-trading research prototype**, not an automated trading system.

## Implemented
- Responsive dashboard and BTCUSDT 15-minute market view.
- Server-side public market data route: Binance USDⓈ-M Futures first; Coinbase BTC-USD spot fallback when Binance is inaccessible. The UI explicitly labels the fallback as a spot proxy and marks futures execution signals unavailable.
- EMA 20/50, RSI 14, MACD, ATR and volume context.
- Funding rate and open interest when Binance Futures is reachable.
- Local browser paper account with simulated long/short open and close, estimated fee, balance and trade history.
- EMA 20/50 long-only historical backtest endpoint with basic fee estimate, net return, win rate and drawdown.
- AI provider selection UI for up to 20 provider slots.
- Health endpoint reporting PAPER_ONLY and liveOrdersEnabled=false.

## Important limitations
- AI provider checkboxes are selections only. Provider adapters, secret management, paid model calls, independent AI votes and final weighted consensus are not implemented. No API credentials are requested or stored and no model calls are made.
- Binance Futures access may be blocked by the hosting region. Coinbase fallback is spot BTC data, not a substitute for futures funding/open interest or a futures execution feed.
- Backtest is a simple EMA crossover baseline. It does not model funding, realistic slippage, liquidation, latency, partial fills or robust out-of-sample validation.
- Paper simulator is local to the browser and is not a multi-user or audited ledger.
- No live order endpoint exists. Do not add one without a separate security review and explicit approval.

## Run locally
```bash
npm install
npm run dev
```

## API routes
- `GET /api/health`
- `GET /api/market`
- `POST /api/backtest` with `{ "candles": [...], "capital": 10000, "fee": 0.0004 }`

## Safety
BTCUSDT only. Paper trading only. No live orders. No paid AI calls. Never commit API keys or secrets.
