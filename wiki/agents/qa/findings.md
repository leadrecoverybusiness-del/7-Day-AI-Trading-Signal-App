---
type: qa-findings
agent: qa
status: active
createdAt: 2026-11-28T15:36:43.303Z
updatedAt: 2026-11-28T16:12:49.239Z
tags: []
---

# QA Findings

Append-only log of findings across QA runs. Most-recent appended at bottom.

## Run 8042fdca-51a3-48ec-a145-6d0b57aae6c8 — 2026-11-28T15:36:43.303Z

- [HIGH/api] POST /api/backtest accepts non-numeric capital and fee and returns null metrics (route: /api/backtest)
  - Suggested fix: Validate capital and fee with Number.isFinite after coercion and return HTTP 400 before clamping or simulation when either value is invalid.
- [HIGH/a11y] Paper-trading direction and allocation selects have no accessible names (route: /)
  - Suggested fix: Give each select an id and matching label htmlFor, or add a precise aria-label.
- [MEDIUM/visual] Mobile sidebar collapses into blank controls and overlaps the header (route: /)
  - Suggested fix: Replace the 57px collapsed desktop sidebar with a labeled mobile menu; hide or reflow the brand copy and offset the top bar so Workspace does not overlap it.

## Run 2fd9851b-12ab-44d4-bd38-33f3428ee552 — 2026-11-28T16:12:49.239Z

- [LOW/visual] Provider-manager description contradicts the 19-adapter implementation (route: /)
  - Suggested fix: Replace the stale paragraph with copy stating that 19 adapters are available and AWS Bedrock is the only pending integration.
