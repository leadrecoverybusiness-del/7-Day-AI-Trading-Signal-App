# FUTURE Trading F.M

BTCUSDT-focused market research dashboard. This is a paper-trading research prototype, not financial advice or an automated live-trading system.

## Implemented

- Responsive BTCUSDT 15-minute dashboard.
- Binance USDⓈ-M Futures first, with explicit Coinbase BTC-USD spot fallback labeling when Binance is inaccessible.
- EMA 20/50, RSI 14, MACD, ATR, volume context, candle-pattern candidates and pivot support/resistance.
- Funding, open interest and mark price only when verified Binance Futures data is available.
- Local browser paper account for simulated LONG/SHORT positions, estimated fees and history. No leverage and no exchange orders.
- EMA 20/50 backtest for LONG, SHORT or BOTH, with fee, slippage, allocation, close-based stop-loss/take-profit, win rate and drawdown.
- 20 AI provider slots. Nineteen server-side adapters are implemented across OpenAI-compatible APIs, Gemini, Anthropic, Cohere, Azure OpenAI and local OpenAI-compatible servers. AWS Bedrock remains a visible but disabled slot because its SigV4 signing adapter is not implemented.
- AI consensus requires an access token, per-analysis consent, at least two configured providers and verified BTC Futures data. It requires at least two-thirds provider agreement, average model-reported confidence above 75%, and valid stop/target structure; otherwise it returns WAIT.
- Three requests per minute per client IP in the consensus route; provider requests have a 12-second timeout.
- Health endpoint reports PAPER_ONLY and liveOrdersEnabled=false. No live order route exists.

## External blockers / not complete

- The hosting region receives Binance HTTP 451 with an explicit restricted-location message. This restriction is not bypassed. Coinbase spot fallback is not Futures data, so Futures paper entries and AI consensus remain disabled while only SPOT_PROXY data is available.
- No environment variables or AI credentials are currently configured in this project. To enable AI analysis, set AI_CONSENSUS_ACCESS_TOKEN and chosen provider credentials in ProductOS Secret Manager (for example GROQ_API_KEY, GEMINI_API_KEY, OPENROUTER_API_KEY, OPENAI_API_KEY, ANTHROPIC_API_KEY). Provider-specific model overrides include GROQ_MODEL, GEMINI_MODEL, OPENAI_MODEL and ANTHROPIC_MODEL. Azure, local and custom adapters also require endpoint/deployment/model settings.
- User must enter the AI access token in the dashboard and check per-analysis consent before any provider calls. Calls may incur provider charges. Never paste credentials into chat or commit them to GitHub.
- Model-reported confidence is not statistically calibrated and must not be treated as a probability of profit.
- Backtesting uses candle closes for stops/targets. It does not model funding, intrabar fills, liquidation, latency, partial fills, exchange outages or walk-forward validation.
- Paper ledger is local to one browser, not a multi-user audited ledger.
- Production publishing is blocked by the current ProductOS Free plan. No upgrade or purchase was made.

## Run locally

```bash
npm install
npm run dev
npm run test:smoke
```

Set BASE_URL to test a different preview.

## API routes

- GET /api/health
- GET /api/market
- GET /api/providers
- POST /api/ai/consensus (requires x-ai-access-token, allowProviderCalls: true, at least two supported providers)
- POST /api/backtest

## Safety

BTCUSDT only. Paper trading only. No live orders. No provider calls without access-token authentication and per-analysis consent. No paid calls without the user's explicit action.
