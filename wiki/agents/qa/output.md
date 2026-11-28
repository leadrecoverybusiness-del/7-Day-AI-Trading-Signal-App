---
type: qa-report
agent: qa
status: partial
createdAt: 2026-11-28T15:36:44.097Z
updatedAt: 2026-11-28T15:36:44.097Z
runId: 8042fdca-51a3-48ec-a145-6d0b57aae6c8
---

# QA Report — PARTIAL

## Summary

The current preview now serves the FUTURE Trading F.M dashboard and passes the deployment-boundary, health, market fallback safety, provider-registry, valid-backtest, console, and no-live-order checks. SPOT_PROXY disables paper entry, while a controlled browser-only FUTURES fixture enables it; no trade was placed, and the fixture was removed. Three failures remain: backtest accepts non-numeric capital/fee with HTTP 200 and null metrics, both paper-trading selects lack accessible names, and the 390px mobile sidebar/header presentation is visually broken. Sensitive workspace paths return 404, the provider registry returns exactly 20 unique slots with no secret values and liveCallsEnabled:false, and no provider requests were observed.

## Severity Counts

- Critical: 0
- High: 2
- Medium: 1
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

See `findings.md` for the per-issue log.
