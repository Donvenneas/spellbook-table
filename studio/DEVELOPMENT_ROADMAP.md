# Development roadmap (studio view)

2026-12-06. This ranks the open work found in the audit. It does **not** replace the project's work lists: each row
points to the item where the work is described and ticked (ROADMAP.md, AUDIT-ROADMAP.md, DESIGN-ROADMAP.md,
POLISH-ROADMAP.md, MECHANIC_IMPLEMENTATION_ROADMAP.md). Priorities: P0 game-breaking, P1 major, P2 medium, P3 low.

No P0 was found: every suite is green, golden games and replays are exact, and fuzz shows no broken rules.

## P1 — high

| Task | Assigned | Supporting / reviewer | Depends on | Modules | Size | Acceptance | Tests |
|---|---|---|---|---|---|---|---|
| R29: validate every AI-chosen and redirected target with the same legality check a person gets (rules 56 gate) | main session (Rules Engine Specialist) | rules-judge, fuzz-triager | — | stack.js `targetsBad`, engine.js cast, ai.js redirect | M | R29 and R30 report FIXED; fuzz "illegal targets chosen" is 0 over 60 games; golden 0 differences at old rules | rules, fuzz --games 60, golden, ai, hidden, stack |
| S-1 / AUDIT 203: verify update and tunnel downloads | main session (Security / DevOps) | security-auditor | owner publishes checksums in releases | server.py, server.ps1, launcher | M | AUDIT 203 "Done when" on all three servers | servers.mjs ×3, carddata |
| Coverage confidence: sample the "full" cards | coverage-auditor | card-fixer fixes what it finds | — | none (read-only) | S | a measured share for the top 500 "full" cards; misreads become known-defects + tests | coverage, interactions |
| M-1: two-browser online game test on localhost | main session (Networking) | security-auditor | — | tests/, net.js, remote.js | M | a scripted game host ↔ guest finishes; a guest message off the offer list is refused | new test, net |
| AUDIT 197: push the branch and let CI run | **owner** | — | — | — | S | CI green on the branch | CI |

## P2 — medium

| Task | Assigned | Reviewer | Where |
|---|---|---|---|
| R28, R31: target words checked at resolution and for counterspells | main session | rules-judge | rules.mjs |
| A-1: break the engine import cycle (`parseCost`, `COLORS`, `Abort` to a leaf module) | main session (Architect) | rules-judge (golden 0 diff) | ARCHITECTURE_AUDIT |
| One target-word reader, one condition reader, follow-up sentences, "you may play until" | card-fixer | coverage-auditor, rules-judge | ROADMAP 765–768 |
| 116 incorrect + 390 partial snapshot cards, most played first | card-fixer | coverage-auditor | tests/card-coverage.md |
| Layer 3, 7c/7d timestamps, dependencies | main session (Complex Mechanics) | rules-judge | MECHANIC_IMPLEMENTATION_ROADMAP "next task" (batch 22) |
| AI-1: make Expert measurably stronger; AI items 750–763 | main session (AI) | ai-evaluator | AI_DEVELOPMENT_REPORT |
| A-4 / ROADMAP 177: CI for the three servers | main session (DevOps) | release-guard | ARCHITECTURE_AUDIT |
| AUDIT 215, 218: tests that would have caught past bugs; documents agree | main session (QA) | — | AUDIT-ROADMAP |
| POLISH-ROADMAP Phase 1 (A, J, M: sound engine, offline mode, tooling) | design-worker | uitest, browser pane | POLISH-ROADMAP |

## P3 — low / long term

| Task | Where |
|---|---|
| A-3: split `effects.js`, `main.js`, `engine.js` (after A-1) | AUDIT 217 |
| Kingdoms balance | ROADMAP 115 |
| POLISH-ROADMAP Phases 2–4 (sound effects, visual effects, zone viewers, menus, music, art, mechanic signatures) | POLISH-ROADMAP |
| FORGE-CHECKLIST lines F41–F1142 | ROADMAP 753 |
| A "Competitive" AI level once it beats Expert in measured pods | AI_DEVELOPMENT_REPORT |
| Coverage beyond the 3,500 Commander cards (60-card, Limited pools) | ROADMAP 98 |
