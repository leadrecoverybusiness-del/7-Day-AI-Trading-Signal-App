---
type: qa-report
agent: qa
status: pass
createdAt: 2026-11-28T16:12:50.056Z
updatedAt: 2026-11-28T16:12:50.056Z
runId: 2fd9851b-12ab-44d4-bd38-33f3428ee552
---

# QA Report — PASS

## Summary

The latest preview passes the functional, safety, API, exposure, accessibility, and responsive regression suite with one low-severity copy defect. The registry and expanded UI expose 20 unique slots, 19 selectable adapters, and AWS Bedrock alone disabled; however, the manager paragraph still claims only three adapters exist and the other 17 are pending. Missing/invalid AI tokens return WAIT/401 with providerCallsMade:0, consent and token presence gate the browser action, verified FUTURES eligibility precedes provider dispatch, and live SPOT_PROXY disables paper entry. LONG/SHORT/BOTH backtests accept fee/slippage/stop/target settings and reject invalid values; health is PAPER_ONLY, private paths and live-order probes return 404, 390px layout has no overlap or overflow, and clean logs show no application errors.

## Severity Counts

- Critical: 0
- High: 0
- Medium: 0
- Low: 1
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
