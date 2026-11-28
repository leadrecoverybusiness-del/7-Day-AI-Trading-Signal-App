# FUTURE Trading F.M

BTCUSDT-focused crypto market research dashboard. This is a **paper-trading research prototype**, not an automated trading system or financial advice.

## Implemented

- Responsive dashboard for BTCUSDT with a 15-minute market view.
- Server-side public market data: Binance USDⓈ-M Futures first; Coinbase BTC-USD spot fallback when Binance is inaccessible.
- Explicit source and market-type labeling. Spot fallback is marked `SPOT_PROXY`, derivatives fields remain null, and paper Futures entries are disabled until verified Binance Futures data is available.
- EMA 20/50, RSI 14, MACD, ATR, volume context, basic candle-pattern candidates, and nearest pivot support/resistance.
- Funding rate, open interest and mark price only when Binance Futures is reachable.
- Local browser paper account with simulated long/short open and close, estimated fees, balance and trade history. No leverage or exchange orders.
- EMA 20/50 long/short/both historical backtest with fee, slippage, allocation, close-based stop-loss/take-profit, net return, win rate and drawdown. Invalid settings are rejected.
- Provider registry for 20 AI provider slots. Three server-side adapters are implemented (Groq, Google Gemini, OpenRouter); the other 17 are visible as future adapter slots, not falsely marked as integrated.
- AI consensus endpoint requires a server-side access token, per-analysis user consent, at least two configured supported providers, verified BTC Futures data, and a 3-requests-per-minute in-memory rate limit. It fails closed to WAIT unless at least two providers agree, model-reported confidence averages above 75%, and all returned risk levels pass direction checks. No order is placed.
- Health endpoint reports `PAPER_ONLY` and `liveOrdersEnabled=false`.
- A custom not-found page and Git ignore rules for environment files, build output and dependencies.

## Not yet completed / external dependencies

- AI consensus code supports Groq, Google Gemini and OpenRouter, but live analysis remains locked until secure server configuration is completed. Set `AI_CONSENSUS_ACCESS_TOKEN`, `GROQ_API_KEY`, `GEMINI_API_KEY`, and/or `OPENROUTER_API_KEY` in ProductOS Secret Manager; optional model overrides are `GROQ_MODEL`, `GEMINI_MODEL`, and `OPENROUTER_MODEL`. The app requires at least two supported providers. Never paste credentials into chat or commit them to GitHub.
- The user must enter the access token in the dashboard and check the per-analysis consent box before any provider requests. Requests may incur provider charges. No calls are made without both checks. The current sandbox has no environment variables configured.
- Binance API returned HTTP 451 with an explicit restricted-location message from this hosting region. This restriction is not bypassed. Coinbase fallback is spot BTC data, not a substitute for Futures funding/open interest or a Futures execution feed; Futures AI consensus and Futures paper entries stay disabled unless verified Futures data becomes available.
- Backtesting supports long/short crossover, fees and configurable slippage assumptions, but remains close-price-only. It does not model funding, intrabar stop execution, liquidation, latency, partial fills, exchange outages or walk-forward validation.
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
- `POST /api/ai/consensus` (requires `x-ai-access-token` header, `allowProviderCalls: true`, and at least two supported providers)
- `POST /api/backtest` with `{ "candles": [...], "capital": 10000, "fee": 0.0004, "direction": "BOTH", "slippageBps": 5, "allocationPct": 20, "stopLossPct": 2, "takeProfitPct": 4 }`

## Smoke tests

With the development server running:

```bash
npm run test:smoke
```

Set `BASE_URL` to test another preview URL.

## Safety

BTCUSDT only. Paper trading only. No live order route. No paid AI calls. Never commit API keys or secrets.
