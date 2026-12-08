# Master project status (dashboard)

Updated 2026-12-07 after Sprint 5. Version 1.102.0, rules 60, branch `mechanics-audit-batches-1-21`.
Read this first; every number links to the document that measured it.

## Health at a glance

| | |
|---|---|
| Node suites | **31 / 31 pass**; browser self-test 19/19; interface test 21 pass, 0 fail ([REGRESSION_TEST_REPORT](REGRESSION_TEST_REPORT.md)) |
| Golden games, replays | 150 games, 0 differences; replays exact |
| Online | two-browser game on localhost 7/7 (`tests/online.mjs`, not in CI) |
| Rules tests | 46 pass, 0 known deviations |
| Cards measured (3,500 most-played Commander) | 545 verified · 2,435 unverified (a sample says ~60% of those really work) · 390 partial · 126 incorrect · 4 blocked ([coverage](CARD_IMPLEMENTATION_COVERAGE.md)) |
| Mechanics inventory | 332 mechanics, batches 1–21 done ([inventory](GAME_MECHANICS_INVENTORY.md)) |
| P0 open | 0 |
| P1 open | push for CI (owner) |

## Completion by department (honest stages)

Stages: Planned → Implemented → Tested (a suite drives it) → Independently verified (a reviewer other than the builder
passed it this cycle) → Released (in a shipped version).

| Department | Implemented | Tested | Independently verified this cycle | Main gap |
|---|---|---|---|---|
| Core engine | yes | yes, every section has a suite | **yes** (rules-judge passed S1-1) | T-1 target checks on triggers and copies |
| Cards and mechanics | 85% of measured cards read in full | 15.6% named in a test | **sampled** (coverage-auditor: 60%) | ~40% of unverified "full" cards may misplay |
| AI | 4 levels | 35 decision tests, hidden-info check | **measured** (ai-evaluator) | Expert gains nothing at cEDH tables; combo misplays |
| Multiplayer / online | yes | with a fake room | no | no real two-browser test |
| UI / UX | yes | uitest, guards | no | 1,006 polish items planned |
| QA | 31 suites + browser pages | — | — | servers not in CI |
| Security | yes | net (+tabletop), storage, carddata, hidden | **yes** (security-auditor) | S-5 downloads; S-6/S-7 hidden-card leaks; S-8 server freeze |
| Build / release | .exe, zip, CI workflows | CI on push | no | branch not pushed (owner) |
| Docs / licensing | many documents | — | — | owner licensing questions |



## Operating rules (summary of the studio brief, adapted to this project)

1. Audit before building; one rules engine (`Game`) for every seat; no fake implementations; honest statuses.
2. A builder never verifies its own work (reviewer table in [AGENT_ROSTER](AGENT_ROSTER.md)).
3. Only one writer per file set at a time; reviewers are read-only.
4. Old replays stay exact: outcome changes go behind a new rules version.
5. `CLAUDE.md` hard rules win over everything here (free only, no Edge, no personal data, nothing copied from other clients).
6. Every cycle ends with an entry in [AGENT_WORK_LOG](AGENT_WORK_LOG.md) and an update of this page.

## Documents

[AGENT_ROSTER](AGENT_ROSTER.md) · [PROJECT_ARCHITECTURE](PROJECT_ARCHITECTURE.md) · [ARCHITECTURE_AUDIT](ARCHITECTURE_AUDIT.md) ·
[GAME_MECHANICS_INVENTORY](GAME_MECHANICS_INVENTORY.md) · [CARD_IMPLEMENTATION_COVERAGE](CARD_IMPLEMENTATION_COVERAGE.md) ·
[BUG_TRACKER](BUG_TRACKER.md) · [DEVELOPMENT_ROADMAP](DEVELOPMENT_ROADMAP.md) · [TESTING_STRATEGY](TESTING_STRATEGY.md) ·
[REGRESSION_TEST_REPORT](REGRESSION_TEST_REPORT.md) · [AI_DEVELOPMENT_REPORT](AI_DEVELOPMENT_REPORT.md) ·
[MULTIPLAYER_AUDIT](MULTIPLAYER_AUDIT.md) · [UI_UX_AUDIT](UI_UX_AUDIT.md) · [SECURITY_AUDIT](SECURITY_AUDIT.md) ·
[PERFORMANCE_REPORT](PERFORMANCE_REPORT.md) · [TECHNICAL_DEBT](TECHNICAL_DEBT.md) · [RELEASE_NOTES](RELEASE_NOTES.md) ·
[AGENT_WORK_LOG](AGENT_WORK_LOG.md)

## Sprint 1 — done 2026-12-06 (1.98.0)

S1-1 R29/R30 fixed (rules 56, rules-judge passed) · S1-2 engine import cycle gone · S1-3 coverage sample: 60% · S1-4 AI
measured · S1-5 security review, tabletop injection fixed · extra: Hashaton crash found by fuzz and fixed · S1-6 (push
for CI) waits for the owner. Details in [AGENT_WORK_LOG](AGENT_WORK_LOG.md).

## Sprint 2 — done 2026-12-06 (1.99.0)

All six tasks done and reviewed by rules-judge (its findings fixed, see [AGENT_WORK_LOG](AGENT_WORK_LOG.md)).

### Sprint 2 plan (as proposed)

| Task | Who | Acceptance | Reviewer |
|---|---|---|---|
| S2-1 AI-2, AI-3, AI-5: hold Thassa's Oracle, no Consultation as a plain tutor, Necropotence pays only for cards it keeps (new rules version) | main session | ai.mjs cases 36, 37, 39 pass; cEDH pods vs Strong measured again | ai-evaluator, rules-judge |
| S2-2 The 10 S1-3 card defects with their tests, and the two coverage family checks (modes vs bullets, "destroy all … with") | card-fixer | each test passes; known-defects entries removed; coverage.mjs flags the families | coverage-auditor |
| S2-3 S-5 / AUDIT 203: verified updates and cloudflared on all three servers | main session | refused on a bad or missing checksum and a non-Cloudflare signature | security-auditor, servers.mjs ×3 |
| S2-4 S-6, S-7: no hidden card names in other seats' views | main session | snapshot tests for Impulse, Cultivate, Praetor's Grasp | security-auditor, hidden, multiplayer |
| S2-5 S-8: `server.ps1` survives a slow friend connection | main session | servers.mjs trickle test on all three | security-auditor |
| S2-6 T-1: the rules 56 target check for triggers and copies | main session | new rules tests | rules-judge |

S2-2 works mostly in `effects.js`; S2-1 and S2-6 touch the engine and go one after the other.

## Sprint 3 — done 2026-12-07 (1.100.0, rules 58)

S3-1 modal cards (17 of 23; card-fixer, checked by coverage-auditor) · S3-2 combo-aware look-ahead and board cap (measured by ai-evaluator) · S3-3 two-browser online test · S3-4 R28 and R31 (rules-judge). Every reviewer finding was fixed or is listed as open in [AGENT_WORK_LOG](AGENT_WORK_LOG.md).

## Sprint 4 — done 2026-12-07 (1.101.0, rules 59)

S4-1 modal abilities choose modes on the stack (rules-judge) · S4-2 the last six modal cards (card-fixer, checked by coverage-auditor) · S4-3 pod scoring, Pact of Negation fix, look-ahead in the hidden-card check (ai-evaluator) · S4-4 R04, no known rules deviations left. Findings and what stays open: [AGENT_WORK_LOG](AGENT_WORK_LOG.md).

## Sprint 5 — done 2026-12-07 (1.102.0, rules 60)

S5-2 six card misreads (card-fixer, checked by coverage-auditor; new sample 60%) · S5-3 AI-8, AI-9, AI-10 (ai-evaluator) · S5-4 player hexproof, leaving mid-cast, Commit // Memory on commanders (rules-judge) · S5-5 readable mode buttons. Details: [AGENT_WORK_LOG](AGENT_WORK_LOG.md).

## Next (proposed)

| Task | Who |
|---|---|
| One real tunnel start on Windows (checks the Cloudflare signer pin), then the online test through the tunnel | owner, main session |
| The 11 known defects from the Sprint 5 sample (Phyrexian Tower, Warren Soultrader, Snakeskin Veil, Dispatch, Rhythm of the Wild, Utopia Sprawl, Yavimaya, City of Brass, Ashling, Galvanic Iteration, Three Tree City's mana ability) | card-fixer, coverage-auditor |
| The sample fell to 60%: a coverage family check for the patterns behind these misreads (spell-granted keywords, "that creature", mana abilities with costs) | main session, coverage-auditor |
| AI-11: a response while protecting a combo keeps the mana the next piece needs | main session, ai-evaluator |
| Blackblade Reforged's equip lines with equip-cost changers (702.6d) | card-fixer |
