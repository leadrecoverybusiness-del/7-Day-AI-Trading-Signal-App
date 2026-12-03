# FUTURE BTC Signals — Cloudflare Worker MVP

This worker is a paper/research alert prototype. It does not place orders, connect to an exchange account, or use AI-provider APIs.

## Required Cloudflare configuration
- Create a KV namespace and replace the placeholder namespace ID in wrangler.toml.
- Add Worker secrets: BOT_TOKEN, BASIC_CHAT_ID, PREMIUM_CHAT_ID.
- Bind the KV namespace as SIGNAL_STATE.
- Deploy the Worker and enable the 15-minute cron trigger.

Never commit bot tokens or group IDs to source control.

## Fail-closed behavior
- Uses Binance USDⓈ-M Futures public endpoints only.
- Any Futures API error (including HTTP 451) means no alert; no spot fallback is used.
- Filters klines to candles whose close time is earlier than the current time.
- Requires 15m and 1h trend alignment, a qualifying candle pattern, RSI range and volume confirmation.
- WAIT creates no Telegram alert.
- One alert per completed 15m candle; delivery state is recorded after both messages succeed.
- No leverage recommendation, live order, or exchange credential is used.

## Strategy note
This is a conservative rule-based prototype, not a validated profitable strategy. The candle pattern is only one input. Backtest and forward-test in paper mode before any paid subscription launch. Telegram delivery and Cloudflare deployment must be verified before describing the service as operational.
