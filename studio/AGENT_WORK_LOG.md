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

## 2026-12-06 — Sprint 2 (version 1.99.0, rules 57)

- **Who:** main session (S2-1 AI, S2-4 hidden cards, S2-6 target checks, fixes from review); **card-fixer** (S2-2, the
  10 card defects and two coverage family checks); a general-purpose agent (S2-3/S2-5, the three servers);
  **rules-judge** (review of all of Sprint 2). Workers shared this checkout with fixed file ownership.
- **Note on history:** commit `6b433b8` ("Studio Sprint 1 fixes …, 1.98.0, rules 56") was made by another session
  while Sprint 2 was in progress; it already holds part of Sprint 2 (rules 57 code, the server changes). Not pushed.
- **S2-1:** Oracle held while it can't win; Consultation/Pact only when an empty library wins; Necropotence pays for
  cards it keeps (ai.mjs 36, 37, 39).
- **S2-2:** all 10 S1-3 defects fixed with tests; coverage.mjs flags modal cards with fewer modes read than printed (23
  left) and wipes without their condition (0 left).
- **S2-3/S2-5:** updates refused without a matching checksum on all three servers; cloudflared checked against GitHub's
  SHA-256 and (Windows) Cloudflare's signature; 10 s total deadline for friend connections. servers.mjs 13/13 on
  server.py and server.ps1. Later the same day (the copy that locked the file had exited) the .exe was rebuilt:
  servers.mjs 13/13 on it (including the update checksum and the 10 s trickle cut-off), browser self-test 19/19,
  interface test 21 pass / 0 fail / 1 not run, shareable zip built (no personal details). A real tunnel start, which
  would test the Cloudflare signer pin, was not done.
- **S2-4:** cards taken or searched into a hand are counted in the shared log; Praetor's Grasp's card is seen only by
  its caster and the flag clears when it leaves exile.
- **S2-6:** illegal trigger targets are re-picked from the legal ones (601.2c) or the ability is removed (603.3d);
  copies keep the original's target when the new one is illegal (R32, R33).
- **rules-judge findings fixed:** filter costs no longer count as mana spent on the spell (High; Cavern, converge,
  increment, expend); restricted mana can't pay a filter's cost; all ways of paying filter costs are tried; Burning
  Inquiry's random discard not read as chosen; Damping Sphere with filter lands; Selvala's AI doesn't draw from an empty
  library; Vanquisher's Banner triggers only on creature spells; Grasp's flags clear when it leaves exile.
- **Left open (small):** free mana abilities granted to filter lands (Chromatic Lantern) are lost — understates;
  revealed cards are counted, not named, in the log; ui.js mana display counts a Signet's units at face value.

## 2026-12-07 — Sprint 3 (version 1.100.0, rules 58)

Asked for: "sprint 3". Built by the main session and card-fixer; reviewed by rules-judge, coverage-auditor and ai-evaluator (none reviewed its own work).

- **S3-1 modal cards (card-fixer):** 17 of 23 flagged cards read every mode (overrides with `since: 58`, new kinds in cards51.js). coverage-auditor verified 14, found Eldrazi Confluence misread (no repeated modes, wrong blink), Kogla and Yidaro's channel not shuffling, and AI misplays with Drown in Dreams and Crux of Fate; rules-judge found modal abilities choosing modes on resolution. All fixed or now counted partial: 11 full, 6 partial. "Choose N" is exactly N for the AI and for a person (700.2, 700.2d). Six cards stay flagged with reasons.
- **S3-4 rules (main session):** R28 and R31 fixed (`stack.js` `stillLegal58`, `counterWords58`). rules-judge: no High findings; its three fixes applied (Pyroblast's "if it's blue" stays any target, R31c; resolution checks the same target positions as casting; the combo score reads no deck list).
- **S3-2 AI (main session):** `comboScore58` and `BOARD_CAP58`. ai-evaluator (1,520 seeded games) found the first version blind to a piece a tutor put on top of the library (tutors let through rose 34 → 39 games) and the cap too high; fixed (top card counted, counters valued at every table, cap 100). Its runs with the top-card fix: rock counters 70 → 35, tutors let through 34 → 23 games of 600 cEDH duels. Win share against Strong unchanged within ±4 points. Cases 40-45 in ai.mjs.
- **S3-3 M-1 (main session):** `tests/online.mjs`, a host page and a friend's join link in headless Chrome on localhost: 7/7.
- **Checks:** all 31 Node suites pass; fuzz 120 games (seeds 7000, 91000), 0 errors, 0 broken rules; golden 138, rules 4-57 identical, rules 58 baselines saved; on the final code: browser self-test 19/19, interface test 21 pass / 0 fail / 1 not run, online test 7/7; shareable zip built, no personal details.
- **Open:** modal triggered/activated abilities still choose modes on resolution (5 cards partial); pod scoring averages opponents' combo progress (ai-evaluator B2); hidden.mjs doesn't run look-ahead agents; one real tunnel start on Windows (owner); the internet-tunnel version of the online test.
