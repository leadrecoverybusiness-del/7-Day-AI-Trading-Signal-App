---
type: qa-report
agent: qa
status: pass
createdAt: 2026-11-28T15:41:26.967Z
updatedAt: 2026-11-28T15:41:26.967Z
runId: 41c4b2ba-4802-41b5-a3aa-4f2fc7a25326
---

# QA Report — PASS

## Summary

The fixed preview passes the full regression and safety suite with no remaining findings. Non-numeric and out-of-range backtest fee/capital inputs now return JSON HTTP 400 while valid candles return HTTP 200; the paper-trading selects expose accessible names; and the 390px layout shows readable navigation, separated brand/header regions, and no horizontal overflow. SPOT_PROXY remains clearly labeled and fail-closed for paper entry, a controlled browser-only FUTURES fixture enables entry without placing a trade, the provider registry exposes exactly 20 unique slots without secret values or provider calls, sensitive source paths and common live-order routes return 404, and no application console errors or accessibility violations were detected.

## Severity Counts

- Critical: 0
- High: 0
- Medium: 0
- Low: 0
- Info: 0

## Routes Tested

- `/`
- `/api/health`
- `/api/market`
- `/api/providers`
- `/api/backtest`
- `/.env`
- `/.profile`
- `/app/page.jsx`
- `/node_modules`
- `/api/order`
- `/api/orders`
- `/api/trade`
- `/api/live-order`
- `/api/execute`
- `/api/place-order`

See `findings.md` for the per-issue log.
