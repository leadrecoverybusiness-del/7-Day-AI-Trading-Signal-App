# Project Memory

One durable fact per bullet — decisions, preferences, constraints, gotchas.
Newest at the bottom. Curate in place: update what changed, delete what is
wrong, merge duplicates, flag contradictions with ⚠️. Use ⛔ for hard
"never do this" rules. When this file passes ~200 lines, consolidate detail
into topic files in this folder and keep a one-line pointer here.
Detail pages: `<topic>.md` next to this file. Journal: `log.md` (append-only).
Never store secrets, API keys, or tokens here.

## Facts
- Task: Run the full QA suite against the current running preview. Verify the dashboard loads, all API routes return correct JSON contracts, paper trading is blocked on SPOT_PROXY and only enabled on verified FUTURES data, provider registry expose… — Outcome: I’m beginning the fresh run against the supplied preview, using the current PRD/wiki contracts and implementation routes as the test oracle. I’ll verify the deployment boundary first, then exercise dashboard, API safety rules, exposure checks, mobile behavior, console, and accessibility before closing the QA run with an evidence-backed verdict. The accepted boards contain no additional requirements, so the explicit test brief is the governing scope. Source inspection confirms four intended API routes (`health`, `market`, `providers`, `backtest`) and no order endpoint; I’m now validating the deployed preview rather than trusting the source-level implementation. The deployment boundary is now… #run-summary (qa-agent, 2026-11-28) <!-- productos-run:zfzm4lae5i0bnwdit66xmja1 -->
