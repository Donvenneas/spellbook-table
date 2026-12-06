# Regression test report

## Run of 2026-12-06, end of Sprint 1 (version 1.98.0, rules 56)

| Check | Result |
|---|---|
| 31 Node suites (`CLAUDE.md` "Testing") | all exit 0 |
| rules | 34 tests: 31 pass, 3 known (R04 Low, R28 Medium, R31 Low), 0 failed. R29, R30 fixed; R29b, R30b, R30c new |
| golden | 138 games, 0 differ; the 6 rules 56 games accepted as baselines (same results as rules 55) |
| interactions | 579 (Hashaton added), all pass |
| net | 9 / 9 (two tabletop security cases added) |
| fuzz | 12 (CI seeds), 60 from seed 7000 and 60 from seed 90000: 0 simulator errors, 0 broken rules, replays identical |
| typecheck | 0 findings, strict null checks 0 |
| coverage | full 2,980 (545 named in a test), incorrect 75, partial 390, restriction 51, unhandled 4 (10 S1-3 defects added) |
| Browser self-test (`Spellbook Table.exe`) | All 19 checks passed: 50 games 0 simulator errors; rules check no rule broken; look-ahead 6/6 replayed; determinism 6/6; Kingdoms 10/10 role wins |
| Interface test | 21 passed, 0 failed, 1 not run (online seats, by design) |
| Not run | `servers.mjs`, `browsers.mjs` (no server code changed) |

## Earlier run: Cycle 0, 2026-12-06 (version 1.97.0, branch `mechanics-audit-batches-1-21`, Node 26)

Every Node suite in `CLAUDE.md` "Testing" was run in one pass by the main session. All exited with code 0.
**Not run in this cycle:** the browser self-test (`selftest.html?run` with the .exe), the interface test
(`uitest.html?run`), `servers.mjs` (needs a running server) and `browsers.mjs`. No code under `public/` changed in this
cycle, so they are owed at the next code change, not skipped silently.

| Suite | Result |
|---|---|
| cards | 3,500 cards, 3,013 fully read (86.1%), 0 changed |
| golden | 138 games, 0 differ, 0 simulator errors (134 s) |
| mechanics | 75 / 75 |
| repairs | 37 / 37 |
| completions | 58 / 58 |
| interactions | 578 / 578 |
| fuzz | 12 games (seed 61000), 0 simulator errors, 0 broken rules, replay identical. **Illegal targets chosen: Requisition Raid 1, Naturalize 1** (see BUG R29) |
| replay | 10 / 10 |
| loops | 18 / 18 |
| attacks | 12 / 12 |
| looprun | 12 / 12 |
| combos | 21 / 21 |
| mana | 21 / 21 |
| replacements | 15 / 15 |
| stack | 22 / 22 |
| abilities | 47 / 47 |
| carddata | 30 / 30 |
| rules | 31 tests: 26 pass, **5 known deviations** (R04 Low, R28 Medium, R29 High, R30 Medium, R31 Low), 0 failed |
| storage | 8 / 8 |
| multiplayer | 36 / 36 |
| ai | 35 / 35 |
| hidden | 8 games, 6,730 decisions re-asked with hidden cards scrambled, none changed |
| net | 7 / 7 |
| forge | 26 / 26 |
| momir | 14 / 14 |
| vanguard | 27 / 27 |
| ids | 454 ids, 593 lookups, none missing or repeated |
| csslint | at baseline (72 literal colors outside `:root`) |
| skins-contrast | 67 / 67 pairs ≥ 4.5:1 |
| typecheck | 0 findings, strict null checks on the engine 0 |
| audit-probes | 0 run, 0 failing (all earlier probes moved into suites) |

## The five known rules deviations (from `node tests/rules.mjs`)

| Id | Severity | Deviation |
|---|---|---|
| R29 | High | A "hit that instead" redirect deal tests only the target's words, not its kind; `Game.cast` checks AI-chosen targets with `targetsBad(…, given = false)`, which skips legality (stack.js `targetsBad`). |
| R28 | Medium | A spell whose only target no longer fits its words still resolves its other parts (only `validTarget`, not `targetLegal`, is checked at resolution). |
| R30 | Medium | `redirect` in resolve.js takes the agent's new target without checking it against the spell's words or controller. |
| R04 | Low | Additional costs are paid before the card goes on the stack (601.2 order). |
| R31 | Low | A counterspell's words (`counterFits`) aren't checked when its target is given. |
