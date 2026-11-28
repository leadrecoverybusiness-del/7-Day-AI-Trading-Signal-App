---
type: qa-report
agent: qa
status: pass
createdAt: 2026-11-28T16:03:49.128Z
updatedAt: 2026-11-28T16:03:49.128Z
runId: 4ceba129-7ee7-40fe-beae-a1cd7c91dd4a
---

# QA Report — PASS

## Summary

The updated preview passes the full browser, API, safety, exposure, and responsive regression suite with no findings. At 390px the dashboard has readable non-overlapping navigation and no horizontal overflow; the provider manager exposes exactly three selectable adapters and seventeen disabled pending slots; the AI token is password-only, is absent from browser storage, clears on reload, and consent gates the action. Missing or invalid consensus tokens return WAIT/401 with providerCallsMade:0 and no secret values; the live BTCUSDT SPOT_PROXY feed disables Futures paper entry and the consensus route checks verified FUTURES eligibility before provider dispatch. Backtests accept LONG, SHORT, and BOTH with fee, slippage, allocation, stop, and target settings, reject invalid bounds, and return finite metrics; health is paper-only, private paths and common live-order routes return 404, and clean browser logs show only internal market/provider requests with no application errors.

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
- `/api/ai/consensus`
- `/api/backtest`
- `/.env`
- `/.profile`
- `/package.json`
- `/.git/config`
- `/app/page.jsx`
- `/app/api/ai/consensus/route.js`
- `/app/api/backtest/route.js`
- `/app/api/providers/route.js`
- `/node_modules`
- `/api/order`
- `/api/orders`
- `/api/trade`
- `/api/live-order`
- `/api/execute`
- `/api/place-order`

See `findings.md` for the per-issue log.
