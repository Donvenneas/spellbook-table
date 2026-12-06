# Agent work log

One entry per cycle: who worked (main session or a named subagent), what was inspected, found, changed, tested, what
failed and what needs someone else. Never log work that did not happen.

## 2026-12-06 — Cycle 0: studio set-up and baseline audit

- **Who:** the main Claude session in the leadership, architect and QA roles. **No subagents were started** in this
  cycle; the audit roles were worked through by the main session with the tools named in each document.
- **Inspected:** `CLAUDE.md`, ROADMAP / AUDIT / DESIGN / IMPROVE / POLISH roadmaps, the mechanics audit set,
  `tests/card-coverage.md`, `tests/ai-decisions.md`, `.claude/agents/`, the import graph of `public/js`, `stack.js`
  `targetsBad`, the update-checksum code in `server.py` and `server.ps1`.
- **Ran:** all 31 Node suites (all exit 0; details in REGRESSION_TEST_REPORT.md), `node tests/coverage.mjs`,
  an import-cycle scan, `node --expose-gc tests/perf.mjs`.
- **Changed:** added `studio/` (18 documents) and two read-only reviewer agents, `.claude/agents/coverage-auditor.md` and
  `.claude/agents/security-auditor.md`; one line in `CLAUDE.md` pointing to `studio/`. No game code changed.
- **Found:** R29 (AI-chosen targets not checked for legality, confirmed in `stack.js`), the engine import cycle (A-1),
  update verification gap (S-1, confirms AUDIT 203), Expert not measurably stronger than Strong (AI-1), no real
  two-browser online test (M-1).
- **Not run:** selftest.html and uitest.html in the browser pane, servers.mjs, browsers.mjs (no `public/` change).
- **Needs someone else:** owner — push for CI (AUDIT 197), licensing questions in RELEASE_NOTES.md, approval of Sprint 1.

## 2026-12-06 — Sprint 1 (version 1.98.0, rules 56)

- **Who:** main session (engine fixes, security fix, import cycle, docs); subagents **rules-judge** (review of S1-1),
  **coverage-auditor** (S1-3), **ai-evaluator** (S1-4), **security-auditor** (S1-5). All four subagents were read-only.
- **S1-1 done:** R29/R30 fixed at rules 56 (ROADMAP 771). rules-judge found no blocker; its Medium finding (a player
  target moved to an illegal player) and two Low ones (missing effect, silent refusal) were fixed before the final run;
  its remaining gaps are T-1.
- **S1-2 done:** engine import cycle removed through `basics.js` (ROADMAP 774). The type check caught a leftover
  duplicate `COLORS` line from the move script before anything ran.
- **S1-3 done:** 15 of 25 sampled "full" cards play as printed (60%, Wilson 95% 41–77%); 10 defects added to
  `tests/known-defects.json` with proposed tests (card-fixer, Sprint 2).
- **S1-4 done:** Expert beats Strong 56.8% in fair duels (p≈0.0001), not at cEDH tables; four bad plays proposed as
  `tests/ai.mjs` cases 36–39 (Sprint 2). See AI_DEVELOPMENT_REPORT.
- **S1-5 done:** one P1 fixed (tabletop HTML injection, ROADMAP 772); S-5 to S-9 open in SECURITY_AUDIT.
- **Found by fuzz on the way:** Hashaton's payment crash (seed 90039), fixed at rules 56 (ROADMAP 773).
- **Tests run at the end:** all 31 Node suites pass; fuzz 60 games from seed 7000 and 60 from seed 90000, 0 simulator
  errors, 0 broken rules; golden rules 56 baselines accepted (identical results to rules 55); browser self-test 19/19;
  interface test 21 passed, 0 failed, 1 not run (online seats, by design).
- **Not run:** `servers.mjs` and `browsers.mjs` (no server code changed).
- **S1-6 (owner):** push the branch so CI runs — still open.
