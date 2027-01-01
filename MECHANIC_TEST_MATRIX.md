# Mechanic test matrix

Which tests cover which mechanic, and what the suites showed. Results here were run, not assumed; the date and version
are on each run. Nothing is marked complete without a passing test that names it.

## Latest run (rules 81, version 1.141.0, 2026-12-31)

All 59 Node suites pass (golden: rules 4 to 80 unchanged; 6 rules 81 games recorded). New: single81 124 of 124. cardplay 36,218 plays of the whole database, both
faces of two-faced cards, with 0 failures (2,256 never got to act). Fuzz: 143 games from seeds 91000 to 99507, 0 errors; game 95000 was stopped by hand (an endless stalemate with 280 permanents, as slow in 1.140.0). Chrome and Firefox: uitest 32 of 33 (one needs a friend's page), selftest 19 of 19.

## Run before it (rules 80, version 1.140.0, 2026-12-29)

All 58 Node suites pass (golden: rules 4 to 79 unchanged; 6 rules 80 games recorded). New: single80 79 of 79. cardplay 36,218 plays of the whole database, both
faces of two-faced cards, with 0 failures (2,234 never got to act). Fuzz: 128 games from seeds 81000 to 88000, 0 errors. Chrome and Firefox: uitest 32 of 33 (one needs a friend's page), selftest 19 of 19.

## Run before it (rules 79, version 1.139.0, 2026-12-29)

All 57 Node suites pass (golden: rules 4 to 78 unchanged; 6 rules 79 games recorded). New: single79 83 of 83. cardplay 36,218 plays of the whole database, both
faces of two-faced cards, with 0 failures (2,217 never got to act). Fuzz: 128 games from seeds 71000 to 78000, 0 errors. Chrome and Firefox: uitest 32 of 33 (one needs a friend's page) after the repair of Find anything, selftest 19 of 19.

## Run before it (rules 78, version 1.138.0, 2026-12-29)

All 56 Node suites pass (golden: rules 4 to 77 unchanged; 6 rules 78 games recorded). New: single78 107 of 107. cardplay 36,218 plays of the whole database, both
faces of two-faced cards, with 0 failures (2,210 never got to act). Fuzz: 128 games from seeds 61000 to 68000, 0 errors. Chrome and Firefox: uitest 32 of 33 (one needs a friend's page), selftest 19 of 19; one Chrome check timed out while 14 other test processes ran and passed twice when run again.

## Run before it (rules 77, version 1.137.0, 2026-12-29)

All 55 Node suites pass (golden: rules 4 to 76 unchanged; 6 rules 77 games recorded). New: single77 97 of 97. cardplay 36,218 plays of the whole database, both
faces of two-faced cards, with 0 failures (2,185 never got to act). 128 random games clean. Chrome and Firefox: both page runs pass.

## Run before it (rules 76, version 1.136.0, 2026-12-29)

All 53 Node suites pass (golden: rules 4 to 75 unchanged; 6 rules 76 games recorded). New: single76 32 of 32. cardplay 36,218 plays of the whole database, both
faces of two-faced cards, with 0 failures (2,171 never got to act). Fuzz: 128 games (seeds 31000 to 38015), 0 simulator errors, 0 broken rules after one repair (an Aura's new size was looked at too late for a dying creature). Self-test and interface pages pass in Chrome and Firefox; the check that opens Help from the finder now waits longer, because Help loads its text while four browsers share the server.

## Run before it (rules 75, version 1.135.0, 2026-12-28)

All 52 Node suites pass (golden: rules 4 to 74 unchanged; 6 rules 75 games recorded). New: single75 71 of 71. cardplay 36,218 plays of the whole database, both
faces of two-faced cards, with 0 failures (2,158 never got to act). Fuzz: 128 games (seeds 21000 to 29015), 0 simulator errors, 0 broken rules. Self-test and interface pages pass in Chrome and Firefox (one interface check timed out in Chrome while four browsers ran at once, and passed alone).

## Run before it (rules 74, version 1.134.0, 2026-12-28)

All 51 Node suites pass (golden: rules 4 to 73 unchanged; 6 rules 74 games recorded). New: single74 108 of 108. cardplay 35,423 cards of the whole database
played with 0 failures (2,094 never got to act), and 1,590 plays of the 797 cards with two faces, each face in turn, 0 failures. Fuzz: 128 games planned, 123 finished with 0 simulator errors and 0 broken rules; the five from seed 14010 were stopped by hand, because one of them doubles Scute Swarms past 2,600 (docs/KNOWN-ISSUES.md). Self-test and interface pages pass in Chrome and Firefox.

## Run before it (rules 73, version 1.133.0, 2026-12-28)

All 50 Node suites pass (golden: rules 4 to 72 unchanged; 6 rules 73 games recorded). New: single73 94 of 94. cardplay 35,423 cards of the whole database
played with 0 failures (1,989 never got to act). Fuzz: 256 games, one
broken rule found (a planeswalker that is a creature stayed at 0 loyalty), fixed, and the game replayed without it. Self-test 19 of 19 and interface test 31 passed, 0 failed, 1 not run, in Chrome and Firefox. A
turn played for another player was tried by hand in the real page: cards played from the other seat, the view given back, and Undo replaying it to the same log.

## Run before it (rules 72, version 1.132.0, 2026-12-28)

All 49 Node suites pass (golden: rules 4 to 71 unchanged; 6 rules 72 games recorded). New: single72 112 of 112. cardplay 35,423 cards of the whole database
played with 0 failures (1,917 never got to act). Fuzz 224 more games: 0 errors, after one repair (Equipment on an artifact that had stopped being a creature).
Self-test 19 of 19 and interface test 31 passed, 0 failed, 1 not run, in Chrome and Firefox.

## Run before it (rules 71, version 1.131.0, 2026-12-27)

All 48 Node suites pass (golden: rules 4 to 70 unchanged; 6 rules 71 games recorded). New: single71 55 of 55. cardplay 35,423 cards of the whole database
played with 0 failures (1,897 never got to act). Fuzz 112 more games: 0 errors; one broken rule reported was the checker's own mistake (Platinum Angel and poison,
fixed). Self-test 19 of 19 and interface test 31 passed, 0 failed, 1 not run, in Chrome and Firefox.

## Run before it (rules 70, version 1.130.0, 2026-12-27)

All 47 Node suites pass (golden: rules 4 to 69 unchanged; 6 rules 70 games recorded). New: single70 46 of 46. cardplay 35,423 cards of the whole database
played with 0 failures (1,886 never got to act). Fuzz 96 more games, 0 errors and 0 broken rules. Self-test 19 of 19 in Chrome and Firefox; interface test 31
passed, 0 failed, 1 not run in Firefox and in Chrome (Chrome failed "Find anything" once while three other jobs ran, and passed when run alone).

## Run before it (rules 69, version 1.129.0, 2026-12-27)

All 46 Node suites pass (golden: rules 4 to 68 unchanged; 6 rules 69 games recorded). New: single69 52 of 52. cardplay 35,423 cards of the whole database
played with 0 failures (1,833 never got to act). Fuzz 96 more games, 0 errors and 0 broken rules. Self-test 19 of 19 and interface test 31
passed, 0 failed, 1 not run, in Chrome and Firefox (the self-test first failed its look-ahead check; cause in CHANGELOG_MECHANICS.md).

## Run before it (rules 68, version 1.128.0, 2026-12-27)

All 45 Node suites pass (golden: rules 4 to 67 unchanged; 6 rules 68 games recorded). New: reader68 27 of 27, single68 52 of 52. cardplay 35,423
cards of the whole database played with 0 failures (1,754 never got to act). Fuzz 84 more games, 0 errors and 0 broken rules, after one payment
report was traced to the checker (it did not count the discount of Rottenmouth Viper). Self-test 19 of 19 and interface test 31 passed, 0 failed,
1 not run, in Chrome and Firefox. The stress suite now runs alone at the end of `tests/all.mjs`, because it measures time.

## Run before it (rules 67, version 1.127.0, 2026-12-27)

All 43 Node suites pass (golden: rules 4 to 66 unchanged). New: reader67 51 of 51, single67 73 cards with 0 problems, cardplay
35,423 cards of the whole database played with 0 failures (1,405 never got to act: their trigger or target did not come up). Fuzz
80 more games with 0 errors. Self-test 19 of 19 and interface test 31 passed, 0 failed, 1 not run, in Chrome and Firefox.

## Suite results

| Suite | Baseline 1.69.0 (rules 27), 2026-11-24 | After batch 1 (rules 28), 2026-11-24 | After batch 2 (rules 29, 1.70.0), 2026-11-24 | After batch 3 (rules 30, 1.71.0), 2026-11-25 | After batch 4 (rules 31, 1.72.0), 2026-11-25 | After batch 5 (rules 32, 1.73.0), 2026-11-25 | After batch 6 (rules 33, 1.74.0), 2026-11-25 | After batch 7 (rules 34, 1.75.0), 2026-11-25 | After batch 8 (rules 35, 1.76.0), 2026-11-25 | After batch 9 (rules 36, 1.77.0), 2026-11-25 | After batch 10 (rules 37, 1.78.0), 2026-11-25 | After batch 11 (rules 38, 1.79.0), 2026-11-25 | After batch 12 (rules 39, 1.80.0), 2026-11-25 | After batch 13 (rules 40, 1.81.0), 2026-11-25 | After batch 14 (rules 41, 1.82.0), 2026-11-25 | After batch 15 (rules 42, 1.83.0), 2026-11-26 | After batch 16 (rules 43, 1.84.0), 2026-11-26 | After batch 17 (rules 44, 1.85.0), 2026-11-26 | After batch 18 (rules 45, 1.86.0), 2026-11-26 | After batch 20 (rules 46, 1.87.0), 2026-11-26 | After batch 21 (rules 47, 1.88.0), 2026-11-26 | After batch 19 (rules 48, 1.89.0), 2026-11-26 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| cards (3,500 card readings) | pass, 0 changed | pass after accepting 3 intended changes (Unstoppable Slasher, Titan of Industry, Mjölnir) | pass after accepting 1 intended change (Nuclear Fallout) | pass, 0 changed (the doubler descriptions are new fields, not new text) | pass after accepting 6 intended changes (Vigor, Crystal Barricade, Surge of Salvation, Temple Altisaur, Eiganjo Castle, Take the Bait) | pass after accepting 3 intended changes (Sunfall, Cut Your Losses, Qarsi Revenant) | pass, 0 changed (these keywords are on no snapshot card) | pass after accepting 6 intended changes (the batch 7 keywords now read on Nature's Rhythm, Chameleon, the three paradigm cards and Lunarch Veteran) | pass, 0 changed (no snapshot card reads differently: Varragoth's boast ability is unread, Firebending Student has firebending X) | pass after accepting 1 intended change (Alpha Authority's blocker limit) | pass after accepting 2 intended changes (Llanowar Reborn's graft; Restoration Magic's tiers, two modes still unread) | pass after accepting 1 intended change (Desperate Ritual's splice) | pass after accepting 8 intended changes (the gift cards' reading no longer says "not promised") | pass, 0 changed | pass after accepting 1 intended change (Whispering Madness reads cipher) | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| golden (18 AI games under rules 4, 5, 6 and later) | pass | rules 4 to 27 unchanged; 6 rules 28 games recorded with `--update` (identical to rules 27) | rules 4 to 28 unchanged; 6 rules 29 games recorded (identical to rules 28) | rules 4 to 25 unchanged; 6 rules 30 games recorded, the same log hashes as rules 27-29 | rules 4 to 25 unchanged; 6 rules 31 games recorded, the same log hashes as rules 27-30 | rules 4 to 25 unchanged; 6 rules 32 games recorded, the same log hashes as rules 27-31 | rules 4 to 25 unchanged; 6 rules 33 games recorded. Seed 50004 differs from rules 32 only in the log: Brain Freeze's two storm copies now resolve one by one ("mills 3" three times instead of "mills 9"); the winner, round and steps are the same | rules 4 to 25 unchanged; 6 rules 34 games recorded, identical to rules 33 | rules 4 to 25 unchanged; 6 rules 35 games recorded, identical to rules 34 | rules 4 to 25 unchanged; 6 rules 36 games recorded, identical to rules 35 | rules 4 to 25 unchanged; 6 rules 37 games recorded, identical to rules 36 | rules 4 to 25 unchanged; 6 rules 38 games recorded, identical to rules 37 | rules 4 to 25 unchanged; 6 rules 39 games recorded, identical to rules 38 | rules 4 to 25 unchanged; 6 rules 40 games recorded, identical to rules 39 | rules 4 to 25 unchanged; 6 rules 41 games recorded, identical to rules 40 | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| interactions | 245 pass | 257 of 257 pass (12 new) | 264 of 264 pass (7 new) | 273 of 273 pass (9 new) | 282 of 282 pass (9 new) | 288 of 288 pass (6 new) | 294 of 294 pass (6 new) | 303 of 303 pass (9 new) | 310 of 310 pass (7 new) | 316 of 316 pass (6 new) | 328 of 328 pass (12 new) | 332 of 332 pass (4 new) | 336 of 336 pass (4 new) | 341 of 341 pass (5 new, one of them the old audit probe 212) | 346 of 346 pass (5 new) | pass, 357/357 (+11) | pass, 365/365 (+8) | pass, 370/370 (+5) | pass, 374/374 (+4) | pass, 378/378 (+4) | pass, 383/383 (+5) | pass, 386/386 (+3) |
| mechanics | pass | 75 of 75 | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| repairs | pass | 37 of 37 | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| completions | pass | 58 of 58 | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| fuzz (12 games, seed 61000) | pass | 12 finished, 0 simulator errors, 0 broken rules | 12 finished, 0 simulator errors, 0 broken rules | 12 finished, 0 simulator errors, 0 broken rules | 12 finished, 0 simulator errors, 0 broken rules | 12 finished, 0 simulator errors, 0 broken rules | 12 finished, 0 simulator errors, 0 broken rules | 12 finished, 0 simulator errors, 0 broken rules | 12 finished, 0 simulator errors, 0 broken rules | 12 finished, 0 simulator errors, 0 broken rules | 12 finished, 0 simulator errors, 0 broken rules | 12 finished, 0 simulator errors, 0 broken rules | 12 finished, 0 simulator errors, 0 broken rules | 12 finished, 0 simulator errors, 0 broken rules | 12 finished, 0 simulator errors, 0 broken rules | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| replay | pass | 10 of 10 | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| loops | pass | 18 of 18 | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| attacks | pass | 12 of 12 | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| looprun | pass | 12 of 12 | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| combos | pass | 21 of 21 | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| mana | pass | 21 of 21 | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| replacements | pass | 15 of 15 | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| stack | pass | 22 of 22 | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| abilities | pass | 47 of 47 | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| carddata | pass | 30 of 30 | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| rules | pass | 26 pass, 5 known deviations (reported, not failures), 0 failed | 26 pass, 5 known deviations, 0 failed | 26 pass, 5 known deviations, 0 failed | 26 pass, 5 known deviations, 0 failed | 26 pass, 5 known deviations, 0 failed | 26 pass, 5 known deviations, 0 failed | 26 pass, 5 known deviations, 0 failed | 26 pass, 5 known deviations, 0 failed | 26 pass, 5 known deviations, 0 failed | 26 pass, 5 known deviations, 0 failed | 26 pass, 5 known deviations, 0 failed | 26 pass, 5 known deviations, 0 failed | 26 pass, 5 known deviations, 0 failed | 26 pass, 5 known deviations, 0 failed | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| storage | pass | 8 of 8 | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| multiplayer | pass | 36 of 36 | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| ai | pass | 35 of 35 | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| hidden (AI never reads hidden cards) | pass | 8 games, no decision changed | 8 games, no decision changed | 8 games, no decision changed | 8 games, no decision changed | 8 games, no decision changed | 8 games, no decision changed | 8 games, no decision changed | 8 games, no decision changed | 8 games, no decision changed | 8 games, no decision changed | 8 games, no decision changed | 8 games, no decision changed | 8 games, no decision changed | 8 games, no decision changed | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| net | pass | 7 of 7 | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| ids, csslint, skins-contrast | pass | pass | pass (ids rerun after the ui.js change) | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| typecheck (with strict null checks on the engine) | pass | 0 findings | 0 findings (also after the ui.js change) | first run: 3 strict-null findings (an argument not marked optional), fixed; then 0 | 0 findings | 0 findings | 0 findings | 0 findings | 0 findings | 0 findings | 0 findings | 0 findings | 0 findings | 0 findings | 0 findings | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| selftest.html (browser, local server) | 19/19 on 2026-11-23 (IMPROVE-ROADMAP baseline) | all 19 checks passed: 50 games with 0 simulator errors, rules check clean, look-ahead 6/6, determinism 6/6, Kingdoms 10/10 | all 19 checks passed again (50 games, 0 simulator errors; rules check clean; look-ahead 6/6; determinism 6/6; Kingdoms 10/10) | all 19 checks passed (50 games, 0 simulator errors; rules check clean; look-ahead 6/6; determinism 6/6; Kingdoms 10/10) | all 19 checks passed (50 games, 0 simulator errors; rules check clean; look-ahead 6/6; determinism 6/6; Kingdoms 10/10) | all 19 checks passed (50 games, 0 simulator errors; rules check clean; look-ahead 6/6; determinism 6/6; Kingdoms 10/10) | all 19 checks passed (50 games, 0 simulator errors; rules check clean; look-ahead 6/6; determinism 6/6; Kingdoms 10/10) | all 19 checks passed (50 games, 0 simulator errors; rules check clean; look-ahead 6/6; determinism 6/6; Kingdoms 10/10) | all 19 checks passed (50 games, 0 simulator errors; rules check clean; look-ahead 6/6; determinism 6/6; Kingdoms 10/10) | all 19 checks passed (50 games, 0 simulator errors; rules check clean; look-ahead 6/6; determinism 6/6; Kingdoms 10/10) | all 19 checks passed (50 games, 0 simulator errors; rules check clean; look-ahead 6/6; determinism 6/6; Kingdoms 10/10) | all 19 checks passed (50 games, 0 simulator errors; rules check clean; look-ahead 6/6; determinism 6/6; Kingdoms 10/10) | all 19 checks passed (50 games, 0 simulator errors; rules check clean; look-ahead 6/6; determinism 6/6; Kingdoms 10/10) | all 19 checks passed (50 games, 0 simulator errors; rules check clean; look-ahead 6/6; determinism 6/6; Kingdoms 10/10; 6.3 games a second) | all 19 checks passed (50 games, 0 simulator errors; rules check clean; look-ahead 6/6; determinism 6/6; Kingdoms 10/10) | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |
| uitest.html (browser) | 20 passed, 1 not run by design (2026-11-23) | not run: batch 1 changes no page or interface code | 20 passed, 0 failed, 1 not run by design (ui.js gained counter badges and player chips) | 20 passed, 0 failed, 1 not run by design (human.js card list labels changed) | not run: no interface code changed | not run: no interface code changed (casualty asks through the existing card list) | not run: no interface code changed (the new choices use the existing card list and button prompts) | not run: no interface code changed (the new choices use the existing card list and button prompts) | 20 passed, 0 failed, 1 not run (online seats, by design); human.js changed for saddle | 20 passed, 0 failed, 1 not run (online seats, by design); human.js changed for banding | 20 passed, 0 failed, 1 not run (online seats, by design); human.js changed for unleash, graft and tiered | 20 passed, 0 failed, 1 not run (online seats, by design); human.js changed for the splice list | 20 passed, 0 failed, 1 not run (online seats, by design); human.js changed for the gift prompt | not run: no interface code changed | 20 passed, 0 failed, 1 not run (online seats, by design) | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts | pass, same counts |

## Phase 7 tests (rules 65, version 1.119.0, 2026-12-25), in `tests/interactions.mjs`

Suite results: all 47 runs of `node tests/all.mjs` passed; golden games at rules 4 to 64 unchanged, 6 rules 65 games recorded;
interactions 825 of 825. 35 tests start with "P7" (each with its rules 64 result), and 29 more play mechanics that the inventory
had marked "implemented, no test names it": amass, revolt, ferocious, alliance, constellation, enrage, evolve, devour, dethrone,
melee, mobilize, monstrosity, populate, exploit, dredge, transmute, cumulative upkeep, wither, extort, delirium, eerie, paradox,
surveil, the initiative, the Ring, eminence, survival, connive, afterlife, decayed. "No trigger waits for a word that nothing can
match" checks every snapshot card.

## Batch 1 tests (rules 28), all in `tests/interactions.mjs`

| Mechanic | Basic | Invalid or no-op case | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Stun counter (122.1d) | three real untap steps: stays tapped twice, untaps the third | an untapped creature keeps its counter (nothing would untap) | rules 27 untaps as before | an untap effect is replaced too; Mjölnir taps and stuns (AI picks the opponent's creature); Unstoppable Slasher returns tapped with two | the opponent's creature in a two-seat game | the log line names rule 122.1d; no new prompt |
| Shield counter (122.1c) | Shock is replaced, then Lightning Bolt kills | indestructible: Wrath of God doesn't touch the counter | rules 27: Shock kills | Murder then Wrath of God; deathtouch and lifelink blocker deal nothing; Titan of Industry's mode | the attacker and blocker belong to different players | log line only; Titan's mode is in the existing mode list |
| Finality counter (122.1h) | Murder exiles it | none needed | rules 27: graveyard | Blood Artist sees no death | two seats | log line only |
| Counters lost on leaving (400.7) | a creature bounced and replayed has no named counters | | | Unstoppable Slasher's second death (it had counters) | | |

## Batch 2 tests (rules 29), all in `tests/interactions.mjs`

| Mechanic | Basic | Invalid or no-op case | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Rad counters (729.1) | a real turn: three nonland cards milled, 3 life lost, no counters left | only lands milled: no life lost, counters kept; more counters than cards: what is there is milled, no loss of the game | rules 28: nothing happens | the draw step comes first, then the rad mill | P2's counters wait for P2's turn; Nuclear Fallout gives four players 2 each | log line with rule 729.1; the player panel's counters are unchanged code |
| "Each player gets X rad counters", twice -X/-X | Nuclear Fallout with X = 2 | | (since 29: older games don't read it) | Craterhoof shrinks to 1/1, Grizzly Bears die by state-based action | four players | |
| Experience counters | Otharri: one Rebel after the first attack, two after the second | | rules 28: one Rebel each time | the counter comes before the tokens in the same trigger | | |
| Hone counters (122.1j) | Bonesplitter with two hone counters: 2/2 bears become 6/2 | | rules 28: 4/2 | with the Equipment's own bonus | | |

## Batch 3 tests (rules 30), all in `tests/interactions.mjs`

| Mechanic | Basic | Invalid or no-op case | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Doublers on named kinds | Doubling Season: Diamond City enters with 2 shield counters | Hardened Scales leaves a shield counter at 1 | rules 29: 1 | Lae'zel +1 on its controller's own shield counter | Doubling Season doesn't double a stun counter on an opponent's creature; Vorinclex does | |
| Vorinclex halving | an opponent's 3 stun counters become 1 | | | Doubling Season still doubles an opponent's -1/-1 counter on its controller's creature (the 1/1 dies) | two seats, each effect's controller checked | |
| Loyalty | Jace enters with 6 under Doubling Season or Vorinclex | Doubling Season doesn't double the + cost | rules 29: 3 and +2 | Vorinclex doubles the + cost (+4) | | |
| Player counters | infect: 2 poison from Vorinclex's controller | an opponent's 1 poison halved to 0 | | Winding Constrictor + Otharri: 2 experience | two seats | |
| Proliferate (701.34) | shield, +1/+1, stun, poison and energy each +1, through Doubling Season | the opponent's +1/+1 creature and the AI's own rad counter left alone | rules 29: named counters untouched | Doubling Season doubles proliferated counters on its controller's permanents | | a person chooses; "Grizzly Bears (P2)" is its own button; "Let the AI choose" gives the AI's choice |

## Batch 4 tests (rules 31), all in `tests/interactions.mjs`

| Mechanic | Basic | Invalid or no-op case | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Prevent the next N (615.7) | Eiganjo Castle: Lightning Bolt deals 1 | the shield is used up: Shock then kills | | Torbran's +2 ordered after the prevention: no damage | the opponent's Torbran and Shock | log lines with rule 616.1 |
| Ordering prevention and shield counters (616.1) | Shock prevented, the shield counter kept | Lightning Bolt then uses the shield counter | rules 30: Torbran's Shock kills | "damage can't be prevented" ignores Eiganjo but not a shield counter | two seats | |
| Crystal Barricade | Shock on another creature prevented | damage to the Barricade itself and combat damage are dealt | | combat damage from Craterhoof | | |
| Vigor | 3 damage becomes 3 +1/+1 counters | | | prevention and counters in one event | | |
| Temple Altisaur | another Dinosaur takes 1 of 3 | the Altisaur itself takes all 2 | | | | |
| Surge of Salvation | red Lightning Bolt prevented | a colorless source still deals damage | | | | |
| Take the Bait | combat damage to the player and a planeswalker prevented | noncombat damage dealt | | player and permanent damage in one test | two seats | |

## Batch 5 tests (rules 32), all in `tests/interactions.mjs`

| Mechanic | Basic | Invalid or no-op case | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Compleated (702.150) | Vraska with 2 life paid: 4 loyalty | paid all in mana: 6 | rules 31: 6 | Phyrexian payment choice (rules 12) feeds the loyalty | | the existing Phyrexian payment prompt |
| Incubate (701.53) | Sunfall: an Incubator with 3 counters, not a creature | | rules 31: the old creature token | {2} ability: a 3/3 Phyrexian artifact creature keeping the counters | the exiled creatures were the opponent's | |
| Casualty (702.153) | AI sacrifices a token: 40 → 20 → 10 cards | a person declines: one mill, the token stays | rules 31: one mill | the copy resolves before the spell | the target is the opponent | the existing card list, "Done" for none |
| Renew (ability word) | exiled from the graveyard, three keyword counters | not during combat | | the ability goes on the stack | | the existing graveyard actions |
| Keyword counter on a target | the AI puts a flying counter on its creature | | rules 31: nothing, as before | | the opponent's creature is left alone | a person gets the list of creatures |
| Fuse (702.102) | Wear // Tear destroys an artifact and an enchantment | | | | | |

## Batch 19 tests (rules 48), all in `tests/interactions.mjs`

| Mechanic | Basic | Not met | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Open an Attraction (701.51) | Deadbeat Attendant opens Information Booth | no Attraction deck: logged | rules 47: not opened | | | |
| Roll to visit (701.52, 702.159) | a 2 visits Information Booth: a card | a 3: nothing | | the precombat main phase roll | | |
| Junkyard (718.6) | to the graveyard: the junkyard instead | | | | | |
| Attraction deck (718.2) | a decklist's Attractions section; the game's shuffled Attraction deck | fewer than ten or a repeated name: notes | rules 47: none | card data with lit-up numbers 7 refused | | |

## Batch 21 tests (rules 47), all in `tests/interactions.mjs`

| Layer | Newer effect wins | Ending effect | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| 5, color | "becomes blue" after Painter's Servant: blue only; Painter's Servant later: blue and red | | rules 46: always both | Auras: Kenrith's Transformation green, Song of the Dryads colorless | | |
| 2, control | a later permanent change stays after Threaten ends | Control Magic leaving: back to the owner when it was the last change | rules 46: always back | | three players | |
| 1, copy | | a copy until end of turn ending leaves the earlier lasting copy | rules 46: back to Mirage Mirror | | | |

## Batch 20 tests (rules 46), all in `tests/interactions.mjs`

| Mechanic | Basic | Can't be used | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Prowl (702.76) | Latchkey Faerie for {2}{U} after a Rogue's combat damage, and its draw | no Rogue dealt damage | rules 45 | "if its prowl cost was paid" | | |
| Freerunning (702.173) | Eagle Vision for {1}{U} after an Assassin's combat damage | no Assassin dealt damage | rules 45 | | | |
| Web-slinging (702.188) | Spider-Man returns a tapped Grizzly Bears | no tapped creature | rules 45 | the returned creature's own cast later | | a card prompt for the creature |
| Assist (702.132) | a Two-Headed Giant teammate pays {2} of Huddle Up | no teammate | rules 45 | | Two-Headed Giant | an amount prompt for a person |

## Batch 18 tests (rules 45), in `tests/interactions.mjs`

| Approximation replaced | Basic | Edge case | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Necropotence | two activations: two cards face down, in hand at the end step | the AI pays down to 15 life in its second main phase | rules 44: no ability, six cards at the end step | the discard exile and skipped draw (read before) | | the ability button |
| Sylvan Library | the AI draws two and pays 4 life per card it keeps | a person puts both back: hand and library as before | rules 44: scry 2 | "drawn this turn" | | yes / no and pay-or-put-back prompts |
| Extra turns (500.7) | given to two other players: the most recent first, then the order goes on | a chain of 50 stopped at 40, logged | rules 44: counted, taken after that player's own turn | Stranglehold still skips | three players | |
| Round limit | a two-player game limited to one round: "round limit … (a simulator rule)", not a win in learning (checked by script) | | rules 44: the old wording | | | the results screen shows the reason |

## Batch 17 tests (rules 44), all in `tests/interactions.mjs`

| Ability word | Met | Not met | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Adamant | Foreboding Fruit paid BBB: a Food | BBR: none | rules 43: none | the colors of the mana paid | | |
| Addendum | Sentinel's Mark cast in the main phase: lifelink | cast in combat: none | rules 43: none | an Aura's enter trigger | | |
| Celebration | Armory Mice after two permanents entered: +0/+2 | after one: none | rules 43: none | a static bonus | | |
| Pack tactics | Gnoll Hunter attacking with Serra Angel (power 6): a counter | with Grizzly Bears (power 4): none | rules 43: none | an attack trigger | | |
| Descend | Enterprising Scallywag after a creature died: a Treasure | nothing to the graveyard: none | rules 43: none | an end step trigger | | |

## Batch 16 tests (rules 43), all in `tests/interactions.mjs`

| Mechanic | Basic | Invalid or no-op case | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Job select (702.182) | Paladin's Arms: a 1/1 Hero wearing it, 3/2 | | rules 42: no token | the Equipment's bonus | | |
| More than meets the eye (702.162) | Goldbug cast converted for {W}{U} | | rules 42: not castable for {W}{U} | convert turns it back | | |
| Living metal (702.161) | the converted Goldbug is a creature on its controller's turn | not a creature on the opponent's turn | rules 42 | | | |
| Teamwork (702.194) | Heroic Teamwork taps two sick Bears and draws | ready attackers: not used | rules 42: no draw | | | a yes / no prompt naming the creatures |
| Storied (702.195) | Ori with two artifacts: an enduring story, 4 power and vigilance | two qualifying permanents: none | rules 42: none | the legendary creature counts itself | | |
| Beam me up (702.196) | Boarding Action from the graveyard, Bears returned, exiled after | | rules 42: not castable | | | a card prompt for the creature |
| Lander and Mutagen (111.10u, v) | a Lander fetches a basic land; a Mutagen puts a +1/+1 counter | | rules 42: no tokens | the tokens' sacrifice costs | | the ability buttons |
| Expend (700.14) | Bakersbane Duo +1/+1 after a 5-mana spell | | rules 42: no trigger | | | |
| Prepared (723) | Studious First-Year's Rampant Growth copy cast from exile: a land | the copy is gone after the cast | rules 42: not prepared | casting the copy unprepares the creature | | the copy among the castable cards |

## Batch 15 tests (rules 42), all in `tests/interactions.mjs`

| Mechanic | Basic | Invalid or no-op case | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Fateseal (701.29) | Spin into Myth: Bears put on top, then both nonland cards seen go to the bottom | | rules 41: nothing read | with the tuck before it | the AI looks at the owner of the tucked card | the opponent and top or bottom for each card |
| Detain (701.35) | Lyev Decree: two creatures can't attack, block or use abilities | | rules 41: nothing | ends on the caster's next turn | | the target prompt |
| Behold (701.4) | Caustic Exhale for {B} with a Dragon on the battlefield | without a Dragon, {1} more it can't pay | rules 41: free | Dispelling Exhale asks {4} when beheld | | a prompt listing the cards and "pay instead" |
| Time travel (701.56) | the last counter off a suspended Rift Bolt: 3 damage | | rules 41: only the draw | the suspended card is cast | | a person adds a counter (asked once per object) |
| Harness (701.64) | The Soul Stone harnessed returns Serra Angel at upkeep | before harnessing the ∞ ability doesn't trigger | rules 41: no harness ability | the exile cost paid with a creature | | the ability button |
| Villainous choice (701.55) | The Dalek Emperor: a sacrifice or a token, not both | | rules 41: the token only | Damocles Base: the AI sacrifices a 1/1 rather than lose life and give cards | each opponent faces it in turn | a person picks the token (two buttons) |
| Recruit (701.70) | Lake-town Lookout: a nonland card discarded makes a Soldier | a land discarded: none | rules 41: nothing | | | the discard prompt |
| Empower Jace (701.71) | Theorist's Proxy twice: one Jace with 6 loyalty and its two abilities | | rules 41: no Jace | | | |
| Assimilate (701.72) | Borg Queen takes Serra Angel from a graveyard: a Borg artifact creature with a +1/+1 counter | | rules 41: nothing | | from an opponent's graveyard | the card prompt |

## Batch 14 tests (rules 41), all in `tests/interactions.mjs`

| Mechanic | Basic | Invalid or no-op case | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Cipher (702.99) | Last Thoughts encoded on Benthic Infiltrator; combat damage casts a copy (a card) | | rules 40: to the graveyard | with ingest on the same creature | | the existing card list for the creature |
| Ingest (702.115) | the top card of the opponent's library exiled | | rules 40: nothing | | | |
| Ripple (702.60) | Surging Flame casts a second one: 4 damage | | rules 40: 2 damage | the revealed copy is cast free | | a yes / no prompt per card |
| Demonstrate (702.144) | Excavation Technique: both opposing permanents destroyed, four Treasures | the opponent's copy has no target | rules 40: one destroyed | | the opponent chosen copies it | a prompt naming each opponent |
| Forecast (702.57) | a person returns Typhoid Rats with Proclamation of Rebirth in the upkeep | not twice a turn; the card stays in hand | Skyscribing: X + 1 cards at rules 40 | | | a yes / no prompt |

## Batch 13 tests (rules 40), all in `tests/interactions.mjs`

| Mechanic | Basic | Invalid or no-op case | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Blood Moon (613 layer 4, 305.7) | Urborg is a legendary Mountain; an Island makes only {U} | | rules 39: {U} or {B} | a fetch land loses its ability and gets it back; Steam Vents enters untapped with no life paid | | |
| Humility (layer 6) | Llanowar Elves has no mana ability | Elvish Visionary's enter trigger doesn't trigger | | the Elves tap again after Humility leaves | | |
| Ability-removing Auras (layers 4, 6) | Song of the Dryads: a Forest land that taps for {G}, not a creature | | | Kenrith's Transformation after it: a 3/3 with no flying or vigilance | | |

## Batch 12 tests (rules 39), all in `tests/interactions.mjs`

| Mechanic | Basic | Invalid or no-op case | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Gift (702.174) | the AI promises Into the Flood Maw's gift: Sol Ring bounced, a tapped Fish for the opponent | not promised when it adds nothing | rules 38: never promised | a permanent: Scrapshooter's gift and its "if promised" enter trigger | the opponent it fears least gets it | a person promises or not (Wear Down) |

## Batch 11 tests (rules 38), all in `tests/interactions.mjs`

| Mechanic | Basic | Invalid or no-op case | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Splice onto Arcane (702.47) | the AI splices Glacial Ray onto Reach Through Mists; it stays in hand | not onto Lightning Bolt (not Arcane); not without the mana | rules 37: no splice | Desperate Ritual onto Desperate Ritual: six {R}; the spliced effect's own target | | a person picks from the list, then the target |

## Batch 10 tests (rules 37), all in `tests/interactions.mjs`

| Mechanic | Basic | Invalid or no-op case | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Sunburst (702.44) | Suntouched Myr: three counters for three colors | | rules 36: a 0/0 that dies | Pentad Prism: charge counters on a noncreature | | |
| Graft (702.58) | Llanowar Reborn's counter moved to Grizzly Bears | Simic Initiate keeps its only counter | rules 36: no counters | | | the yes / no prompt |
| Reinforce (702.77) | two counters from Burrenton Bombardier in hand | | rules 36: not offered | | | the hand ability (as channel) |
| Fortify (702.67) | Darksteel Garrison on a Forest: indestructible | not in combat (sorcery) | rules 36: no fortify | | | the existing card list |
| Aura swap (702.65) | Arcanum Wings swapped for Rancor | | | the new Aura on the same creature | | a person picks the card |
| Transfigure (702.71) | Fleshwrither finds Beast Whisperer (mana value 4) | Grizzly Bears not found | rules 36: no transfigure | | | |
| Unleash (702.98) | the AI's Rakdos Cackler: a counter, can't block | a person declines: no counter, blocks | rules 36: nothing | | | the yes / no prompt |
| Exhaust (702.177) | Riverchurn Monument once | not twice | rules 36: twice | | | |
| Tiered (702.183) | the AI pays {2} for Fira | a person picks Fire | rules 36: every mode for {R} | | | a mode prompt |
| Increment (702.191) | Ambitious Augmenter +1 for a 2-mana spell | not for a 1-mana spell when 2/2 | rules 36: none | | | |
| Power-up (702.193) | Quicksilver: {4} the turn it entered, counters and double strike | not twice; {4}{R} later | rules 36: no ability | | | |

## Batch 9 tests (rules 36), all in `tests/interactions.mjs`

| Mechanic | Basic | Invalid or no-op case | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Banding (702.22c, h, k) | Benalish Hero and Hill Giant band; Gray Ogre blocking the Hero blocks both; its damage goes on the Giant | | rules 35: the Hero dies, 3 to the player | the attacking player divides the blocker's damage | | a person clicks the band and divides the damage |
| Banding on defense (702.22j) | Benalish Hero and Gray Ogre block Hill Giant: all 3 on the Hero | | rules 35: both die | trample stopped (Brontotherium: 0 to the player) | | the same division prompt |
| Bands with other (702.22b, c) | two Bears band | a Giant can't join; not all attacking the same player | | | | |
| Blocker limit (509.1b) | Outland Colossus blocked by one creature only | | rules 35: unblockable (the old reading) | Alpha Authority read | | |

## Batch 8 tests (rules 35), all in `tests/interactions.mjs`

| Mechanic | Basic | Invalid or no-op case | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Provoke (702.39) | Brontotherium untaps a tapped Grizzly Bears, which blocks and dies | | rules 34: the bears stay tapped, 5 damage | trample over the forced blocker | | the existing card list, "Done" for none |
| Frenzy (702.68) | +2/+0 unblocked: 4 damage | | rules 34: 2 damage | | | |
| Renown (702.112) | one counter and menace (an "is renowned" condition) | not a second time | rules 34: nothing | intervening if | | |
| Boast (702.142) | Fearless Liberator's token after attacking | not before attacking; not twice | rules 34: usable any time (old reading) | | | |
| Saddle (702.171) | Bulwark Ox saddled by Grizzly Bears: a counter as it attacks | not saddled: no counter; not twice a turn | rules 34: no saddle, the old trigger on any attack | | | a person clicks the creatures to tap |
| Firebending (702.189) | three {R} during combat | none after combat | rules 34: none | | | |

## Batch 7 tests (rules 34), all in `tests/interactions.mjs`

| Mechanic | Basic | Invalid or no-op case | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Retrace (702.81) | Flame Jab cast with a Forest discarded, back in the graveyard | no land card in hand: not castable | rules 33: not castable | the discard is a cost (not used as mana) | | the existing card list for the land |
| Mayhem (702.187) | Electro's Bolt kills a 2/2 for {1}{R} | not discarded this turn; a later turn | rules 33: not castable | discarded by `Game.discard` | | |
| Harmonize (702.180) | Unending Whisper for {U} with a 5/5 tapped, then exiled | no creature and two Islands: not castable | rules 33: not castable | the tapped creature isn't tapped for mana | | the existing card list, "Done" for none |
| Disturb (702.146) | Generous Soul, a 4/4 flier | | rules 33: not castable | exiled instead of going to the graveyard (replacement) | | |
| Recover (702.59) | Sun's Bounty back to hand for {1}{W} | no mana: exiled | rules 33: stays | a creature dying triggers it | | the existing pay / don't pay prompt |
| Scavenge (702.97) | five +1/+1 counters from Deadbridge Goliath | not on another player's turn | rules 33: not offered | uses the stack (like renew) | | |
| Soulshift (702.46) | Kami of Ancient Law returned | Grizzly Bears (not a Spirit) not returned | rules 33: nothing | | | |
| Gravestorm (702.69) | Ominous Harvest copied twice | | rules 33: once | copies choose new targets | the opponent's creatures count | |
| Paradigm (702.192) | a free copy cast at the next first main phase | | rules 33: to the graveyard, no copy | the copy is cast (storm and cast triggers see it) | | a yes / not now prompt |

## Batch 6 tests (rules 33), all in `tests/interactions.mjs`

| Mechanic | Basic | Invalid or no-op case | Older rules | Interaction | Multiplayer | UI |
|---|---|---|---|---|---|---|
| Undaunted (702.125) | {3}{W} with three opponents | {5}{W} with one | rules 32: {6}{W} | | 4 seats and 2 seats | |
| Emerge (702.119) | Wretched Gryff with Grizzly Bears and four Islands | | rules 32: not castable | its "when you cast" draw | | the existing card list |
| Bargain (702.166) | Johann's Stopgap for {1}{U}; Candy Grapple -5/-5 | Torch the Tower not bargained (misread branch) | rules 32: Stopgap not castable | the Treasure isn't used as mana for the same payment | the opponent's 5/5 | the existing card list, "Done" for none |
| Conspire (702.78) | two green creatures tapped, both permanents destroyed | | rules 32: one destroyed | the copy picks a second target | | |
| Replicate (702.56) | the AI pays twice more: three draws | a person picks 1: two draws | | | | count buttons 0 to the most payable |
| Copies choose new targets (707.10c) | Grapeshot's storm copies kill two X/1s | | rules 32: the copies hit the same one | storm, casualty, conspire and replicate copies | | a person is asked for each copy |

## Every mechanic

Generated by `node tools/mechanics-inventory.mjs --matrix`. "Implemented" comes from the status in
`COMPLETE_MECHANICS_AUDIT.md`; "Tested" counts test files that name the mechanic; "Interaction tested" means one of
the suites that build boards of real cards (interactions, rules, abilities, mechanics, repairs, completions,
replacements, stack, multiplayer, combos, attacks) names it. A name in a test file is a lead, not proof that every
card with the mechanic is right: per-card verification is the "fully simulated" count in `tests/card-coverage.md`
(see its current count). The interface is not measured per mechanic; `uitest.html` checks the shared prompts (targets,
modes, attacks, blockers, the stack, loop counts) that every mechanic's choices go through.


### A. Card types and characteristics

| Mechanic | Implemented | Tested | Interaction tested | UI checked |
|---|---|---|---|---|
| creature | yes | 29 files | yes | not measured |
| artifact | yes | 12 files | yes | not measured |
| enchantment | yes | 6 files | yes | not measured |
| instant | yes | 11 files | yes | not measured |
| sorcery | yes | 8 files | yes | not measured |
| planeswalker | yes | 4 files | yes | not measured |
| battle | yes | 33 files | yes | not measured |
| land | yes | 28 files | yes | not measured |
| legendary | yes | 11 files | yes | not measured |
| equipment | yes | 6 files | yes | not measured |
| aura | yes | 6 files | yes | not measured |
| vehicle | yes | 1 file | yes | not measured |
| token | yes | 23 files | yes | not measured |
| copy of a permanent | yes | 7 files | yes | not measured |
| copy of a spell | yes | no | no | not measured |
| modal double-faced | yes | 1 file | no | not measured |
| transform | yes, some cards misread | 4 files | yes | not measured |
| split card | yes | 40 files | yes | not measured |
| adventure | yes | 3 files | yes | not measured |
| prototype | yes | 10 files | yes | not measured |
| mutate | yes | 1 file | no | not measured |
| class | yes | no | no | not measured |
| saga | yes | 2 files | yes | not measured |
| room | yes | 12 files | yes | not measured |
| case | yes | 14 files | yes | not measured |
| ongoing scheme | n/a | 3 files | yes | not measured |
| meld | yes | 2 files | yes | not measured |
| flip card | yes | 7 files | yes | not measured |

### B1. Combat keywords

| Mechanic | Implemented | Tested | Interaction tested | UI checked |
|---|---|---|---|---|
| flying | yes | 11 files | yes | not measured |
| reach | yes | 17 files | yes | not measured |
| first strike | yes | 5 files | yes | not measured |
| double strike | yes | 5 files | yes | not measured |
| deathtouch | yes | 6 files | yes | not measured |
| lifelink | yes | 6 files | yes | not measured |
| trample | yes | 6 files | yes | not measured |
| vigilance | yes | 6 files | yes | not measured |
| menace | yes, some cards misread | 4 files | yes | not measured |
| haste | yes | 10 files | yes | not measured |
| defender | yes | 6 files | yes | not measured |
| fear | yes | 2 files | yes | not measured |
| intimidate | yes | 1 file | yes | not measured |
| shadow | yes | 3 files | yes | not measured |
| horsemanship | yes | 1 file | yes | not measured |
| skulk | yes | 1 file | yes | not measured |
| flanking | yes | no | no | not measured |
| bushido | yes | 1 file | no | not measured |
| rampage | yes | no | no | not measured |
| banding | partly | 1 file | yes | not measured |
| protection | yes | 5 files | yes | not measured |
| landwalk | partly | 1 file | no | not measured |
| exalted | yes | 1 file | no | not measured |
| annihilator | yes | 1 file | no | not measured |
| infect | yes | 1 file | yes | not measured |
| wither | yes | 1 file | yes | not measured |
| toxic | yes | 1 file | no | not measured |
| afflict | yes | 2 files | yes | not measured |
| melee | yes | 1 file | yes | not measured |
| myriad | yes | 1 file | yes | not measured |
| battle cry | yes | 1 file | yes | not measured |
| dethrone | yes | 1 file | yes | not measured |
| provoke | yes | 1 file | yes | not measured |
| frenzy | yes | 1 file | yes | not measured |
| renown | yes | 1 file | yes | not measured |
| boast | yes | 1 file | yes | not measured |
| saddle | partly | 1 file | yes | not measured |
| firebending | partly | 1 file | yes | not measured |

### B2. Permanent keywords

| Mechanic | Implemented | Tested | Interaction tested | UI checked |
|---|---|---|---|---|
| indestructible | yes | 5 files | yes | not measured |
| hexproof | yes | 9 files | yes | not measured |
| shroud | yes | 2 files | yes | not measured |
| ward | yes | 5 files | yes | not measured |
| flash | yes | 7 files | yes | not measured |
| changeling | yes | 2 files | yes | not measured |
| persist | yes | 2 files | yes | not measured |
| undying | yes | 3 files | yes | not measured |
| modular | yes | 1 file | no | not measured |
| graft | yes | 1 file | yes | not measured |
| evolve | yes | 1 file | yes | not measured |
| adapt | yes, some cards misread | no | no | not measured |
| monstrosity | yes | 1 file | yes | not measured |
| regenerate | yes | 3 files | yes | not measured |
| umbra armor / totem armor | yes | 2 files | yes | not measured |
| bestow | yes, some cards misread | 1 file | no | not measured |
| equip | yes | 7 files | yes | not measured |
| reconfigure | yes | 1 file | no | not measured |
| crew | yes, some cards misread | 1 file | no | not measured |
| fortify | yes | 1 file | yes | not measured |
| living weapon | yes, some cards misread | 1 file | no | not measured |
| for mirrodin | yes | 1 file | no | not measured |
| soulbond | yes | 1 file | yes | not measured |
| level up | no | no | no | not measured |
| outlast | yes | 1 file | no | not measured |
| fabricate | yes | 1 file | no | not measured |
| backup | yes | 1 file | no | not measured |
| training | yes | no | no | not measured |
| mentor | yes | 2 files | yes | not measured |
| riot | yes | 2 files | yes | not measured |
| decayed | yes | 1 file | yes | not measured |
| unleash | yes | 1 file | yes | not measured |
| reinforce | yes | 1 file | yes | not measured |
| sunburst | yes | 1 file | yes | not measured |
| aura swap | yes | 1 file | yes | not measured |
| transfigure | yes | 1 file | yes | not measured |
| increment | yes | 1 file | yes | not measured |
| power-up | yes | 1 file | yes | not measured |
| tiered | yes | 1 file | yes | not measured |
| cipher | yes | 1 file | yes | not measured |
| ingest | yes | 1 file | yes | not measured |
| ripple | yes | 1 file | yes | not measured |
| demonstrate | yes | 1 file | yes | not measured |
| forecast | yes | 2 files | yes | not measured |
| hidden agenda | no (plain text) | no | no | not measured |
| devour | yes | 1 file | yes | not measured |
| exploit | yes | 1 file | yes | not measured |
| tribute | yes | 1 file | yes | not measured |
| cumulative upkeep | yes | 1 file | yes | not measured |
| echo | yes | 1 file | yes | not measured |
| vanishing | yes | no | no | not measured |
| fading | yes | 2 files | yes | not measured |
| phasing | yes | 1 file | yes | not measured |
| station | yes | no | no | not measured |
| exhaust | yes | 1 file | yes | not measured |
| living metal | yes | 1 file | yes | not measured |
| job select | yes | 1 file | yes | not measured |
| storied | yes | 1 file | yes | not measured |
| ∞ (infinity) | yes | 1 file | yes | not measured |
| space sculptor | no (plain text) | no | no | not measured |
| double agenda | no (plain text) | no | no | not measured |

### B3. Casting keywords

| Mechanic | Implemented | Tested | Interaction tested | UI checked |
|---|---|---|---|---|
| flashback | yes | 4 files | yes | not measured |
| retrace | yes | 1 file | yes | not measured |
| escape | yes | 5 files | yes | not measured |
| madness | yes | 2 files | yes | not measured |
| suspend | yes | 5 files | yes | not measured |
| foretell | yes | 1 file | no | not measured |
| plot | partly | 1 file | no | not measured |
| miracle | yes, some cards misread | no | no | not measured |
| overload | yes, some cards misread | no | no | not measured |
| buyback | yes | 1 file | no | not measured |
| kicker | partly | 3 files | yes | not measured |
| multikicker | yes | 1 file | no | not measured |
| replicate | yes | 1 file | yes | not measured |
| storm | yes | 8 files | yes | not measured |
| cascade | yes | 2 files | yes | not measured |
| discover | partly | 2 files | yes | not measured |
| convoke | yes | 3 files | yes | not measured |
| delve | yes | 3 files | yes | not measured |
| improvise | yes | no | no | not measured |
| affinity | yes | 2 files | yes | not measured |
| surge | no | 1 file | yes | not measured |
| prowl | yes | 1 file | yes | not measured |
| offering | no | no | no | not measured |
| splice | yes | 13 files | yes | not measured |
| fuse | yes | 1 file | yes | not measured |
| entwine | yes | no | no | not measured |
| escalate | yes | 1 file | yes | not measured |
| spree | partly | no | no | not measured |
| evoke | yes | 1 file | no | not measured |
| dash | yes | 3 files | yes | not measured |
| blitz | yes | 1 file | no | not measured |
| emerge | yes | 1 file | yes | not measured |
| spectacle | yes | no | no | not measured |
| ninjutsu | yes, some cards misread | 1 file | no | not measured |
| jump-start | yes | no | no | not measured |
| aftermath | yes | no | no | not measured |
| rebound | yes | no | no | not measured |
| unearth | partly | 2 files | yes | not measured |
| embalm | yes | 1 file | no | not measured |
| eternalize | yes | 1 file | no | not measured |
| encore | yes | no | no | not measured |
| disturb | partly | 1 file | yes | not measured |
| casualty | partly | 1 file | yes | not measured |
| squad | no | no | no | not measured |
| cleave | yes | 1 file | yes | not measured |
| bargain | yes | 1 file | yes | not measured |
| gift | yes | 3 files | yes | not measured |
| impending | partly | no | no | not measured |
| warp | yes | 4 files | yes | not measured |
| conspire | yes | 1 file | yes | not measured |
| assist | partly | 1 file | yes | not measured |
| undaunted | yes | 1 file | yes | not measured |
| harmonize | partly | 3 files | yes | not measured |
| sneak | no | 1 file | yes | not measured |
| mayhem | partly | 1 file | yes | not measured |
| web-slinging | yes | 1 file | yes | not measured |
| freerunning | yes | 1 file | yes | not measured |
| channel | yes | 3 files | yes | not measured |
| transmute | yes | 1 file | yes | not measured |
| dredge | yes | 1 file | yes | not measured |
| hideaway | yes | 1 file | yes | not measured |
| companion | yes | 1 file | no | not measured |
| recover | partly | 2 files | yes | not measured |
| scavenge | yes | 1 file | yes | not measured |
| soulshift | yes | 1 file | yes | not measured |
| gravestorm | yes | 1 file | yes | not measured |
| paradigm | yes | 1 file | yes | not measured |
| more than meets the eye | yes | 1 file | yes | not measured |
| teamwork | yes | 1 file | yes | not measured |
| beam me up | yes | 1 file | yes | not measured |
| prepared | partly | 1 file | yes | not measured |

### B4. Keyword actions and other mechanics

| Mechanic | Implemented | Tested | Interaction tested | UI checked |
|---|---|---|---|---|
| cycling | yes | 2 files | yes | not measured |
| typecycling | yes | no | no | not measured |
| landcycling | yes | 2 files | yes | not measured |
| morph | yes | 1 file | no | not measured |
| megamorph | yes | no | no | not measured |
| disguise | yes | 1 file | no | not measured |
| cloak | yes | no | no | not measured |
| manifest | yes | 1 file | yes | not measured |
| manifest dread | yes | no | no | not measured |
| explore | yes | 1 file | no | not measured |
| investigate | partly | no | no | not measured |
| connive | yes | 1 file | yes | not measured |
| surveil | yes | 1 file | yes | not measured |
| scry | yes | 18 files | yes | not measured |
| mill | yes | 8 files | yes | not measured |
| populate | yes | 1 file | yes | not measured |
| proliferate | yes | 1 file | yes | not measured |
| amass | yes | 1 file | yes | not measured |
| goad | partly | 2 files | yes | not measured |
| monarch | yes | 2 files | yes | not measured |
| initiative | yes | 1 file | yes | not measured |
| dungeon / venture | yes | 3 files | yes | not measured |
| day and night | yes | no | no | not measured |
| fight | yes, some cards misread | 9 files | yes | not measured |
| incubate | yes | 1 file | yes | not measured |
| forage | yes | no | no | not measured |
| offspring | yes | 1 file | no | not measured |
| collect evidence | no | no | no | not measured |
| the ring tempts you | yes | 1 file | yes | not measured |
| villainous choice | partly | 1 file | yes | not measured |
| time travel | yes | 1 file | yes | not measured |
| fateseal | yes | 1 file | yes | not measured |
| detain | yes | 1 file | yes | not measured |
| behold | partly | 1 file | yes | not measured |
| harness | yes | 2 files | yes | not measured |
| recruit | yes | 1 file | yes | not measured |
| empower jace | yes | 1 file | yes | not measured |
| assimilate | partly | 1 file | yes | not measured |
| earthbend | partly | no | no | not measured |
| airbend | yes, some cards misread | no | no | not measured |
| waterbend | yes, some cards misread | no | no | not measured |
| endure | yes | 1 file | yes | not measured |
| role token | partly | 3 files | yes | not measured |
| clue | yes | no | no | not measured |
| food | yes | 3 files | yes | not measured |
| treasure | yes | 9 files | yes | not measured |
| blood token | yes | 12 files | yes | not measured |
| map token | yes | no | no | not measured |
| powerstone | yes | 1 file | yes | not measured |
| lander token | yes | 1 file | yes | not measured |
| mutagen token | yes | 1 file | yes | not measured |
| expend | yes | 1 file | yes | not measured |
| enweb | n/a | no | no | not measured |
| attractions | yes | 2 files | yes | not measured |
| contraptions | n/a | no | no | not measured |
| stickers | no (plain text) | no | no | not measured |

### B5. Counters

| Mechanic | Implemented | Tested | Interaction tested | UI checked |
|---|---|---|---|---|
| +1/+1 counter | yes | 8 files | yes | not measured |
| -1/-1 counter | yes | 3 files | yes | not measured |
| loyalty counter | yes | 1 file | yes | not measured |
| charge counter | yes | 1 file | yes | not measured |
| poison counter | yes | 3 files | yes | not measured |
| experience counter | yes | 1 file | yes | not measured |
| energy counter | yes | 1 file | yes | not measured |
| rad counter | yes | 1 file | yes | not measured |
| shield counter | yes | 1 file | yes | not measured |
| stun counter | yes | 1 file | yes | not measured |
| finality counter | yes | 1 file | yes | not measured |
| hone counter | yes | 1 file | yes | not measured |
| time counter | yes | 3 files | yes | not measured |
| lore counter | yes | 6 files | yes | not measured |
| keyword counter | yes | 1 file | yes | not measured |
| oil counter | yes | no | no | not measured |

### B6. Ability words

| Mechanic | Implemented | Tested | Interaction tested | UI checked |
|---|---|---|---|---|
| eerie | yes | 1 file | yes | not measured |
| delirium | yes | 1 file | yes | not measured |
| threshold | yes | 1 file | no | not measured |
| metalcraft | yes | 1 file | yes | not measured |
| domain | partly | no | no | not measured |
| landfall | yes | 4 files | yes | not measured |
| magecraft | partly | 1 file | yes | not measured |
| heroic | yes | 1 file | yes | not measured |
| constellation | yes | 1 file | yes | not measured |
| prowess | yes | 1 file | yes | not measured |
| alliance | yes | 1 file | yes | not measured |
| pack tactics | yes | 1 file | yes | not measured |
| battalion | partly | no | no | not measured |
| raid | yes | 1 file | yes | not measured |
| morbid | yes | 1 file | yes | not measured |
| revolt | yes | 1 file | yes | not measured |
| ferocious | yes | 1 file | yes | not measured |
| coven | yes | no | no | not measured |
| celebration | yes | 1 file | yes | not measured |
| descend | yes | 1 file | yes | not measured |
| craft | no | no | no | not measured |
| enrage | yes | 1 file | yes | not measured |
| ascend | yes | 2 files | yes | not measured |
| max speed | yes | no | no | not measured |
| valiant | yes | no | no | not measured |
| renew | yes | 1 file | yes | not measured |
| adamant | yes | 1 file | yes | not measured |
| hellbent | yes | no | no | not measured |
| spell mastery | partly | no | no | not measured |
| formidable | partly | no | no | not measured |
| kinship | no | no | no | not measured |
| chroma | no | 1 file | yes | not measured |
| strive | partly | no | no | not measured |
| addendum | yes | 1 file | yes | not measured |
| battlefront | partly | no | no | not measured |
| bloodrush | no (plain text) | no | no | not measured |
| cohort | yes | no | no | not measured |
| council's dilemma | yes | no | no | not measured |
| fathomless descent | partly | no | no | not measured |
| federation | partly | no | no | not measured |
| flurry | yes | no | no | not measured |
| grandeur | no (plain text) | no | no | not measured |
| infusion | partly | no | no | not measured |
| inspired | partly | no | no | not measured |
| join forces | partly | no | no | not measured |
| paradox | yes | 1 file | yes | not measured |
| parley | yes | no | no | not measured |
| radiance | partly | no | no | not measured |
| rally | yes | no | no | not measured |
| repartee | yes | no | no | not measured |
| rulebreaker | no (plain text) | no | no | not measured |
| secret council | partly | no | no | not measured |
| seek out | yes | no | no | not measured |
| strange new worlds | partly | no | no | not measured |
| undergrowth | yes | no | no | not measured |
| vivid | partly | no | no | not measured |
| will of the council | partly | no | no | not measured |

### C. Activated abilities

| Mechanic | Implemented | Tested | Interaction tested | UI checked |
|---|---|---|---|---|
| tap abilities | yes | 8 files | yes | not measured |
| untap symbol {Q} | yes | 2 files | yes | not measured |
| mana abilities | yes | 5 files | yes | not measured |
| sacrifice costs | yes | 3 files | yes | not measured |
| discard costs | yes | no | no | not measured |
| exile costs | yes | 2 files | yes | not measured |
| life payment | yes | 1 file | no | not measured |
| counter removal costs | yes | 1 file | yes | not measured |
| once each turn | yes | 3 files | yes | not measured |
| sorcery-speed restriction | yes | 1 file | no | not measured |
| loyalty abilities | yes | 9 files | yes | not measured |
| X in activated costs | yes | 9 files | yes | not measured |

### D. Triggered abilities

| Mechanic | Implemented | Tested | Interaction tested | UI checked |
|---|---|---|---|---|
| ETB triggers | yes | 10 files | yes | not measured |
| leaves-the-battlefield triggers | yes | 15 files | yes | not measured |
| dies triggers | yes | 15 files | yes | not measured |
| cast triggers | yes | 4 files | yes | not measured |
| attack triggers | yes | 9 files | yes | not measured |
| block triggers | yes | 12 files | yes | not measured |
| combat damage triggers | yes | 2 files | yes | not measured |
| upkeep triggers | yes | 10 files | yes | not measured |
| end step triggers | yes | 4 files | yes | not measured |
| beginning of combat | yes | 2 files | yes | not measured |
| end of combat | yes | 2 files | yes | not measured |
| delayed triggers | yes | 7 files | yes | not measured |
| reflexive triggers | yes | no | no | not measured |
| APNAP order | yes | 3 files | yes | not measured |
| intervening if | yes | 1 file | yes | not measured |

### E. Static and continuous effects

| Mechanic | Implemented | Tested | Interaction tested | UI checked |
|---|---|---|---|---|
| layer system | partly | 37 files | yes | not measured |
| timestamps | yes | 1 file | yes | not measured |
| dependency | partly | 1 file | yes | not measured |
| control-changing | yes | 2 files | yes | not measured |
| type-changing | yes | 1 file | yes | not measured |
| color-changing | yes | 1 file | yes | not measured |
| cost reduction | yes | 4 files | yes | not measured |
| cost increase | yes | 4 files | yes | not measured |
| characteristic-defining | yes | no | no | not measured |
| counter doublers | yes | no | no | not measured |
| extra turns | yes | no | no | not measured |
| round limit | yes | no | no | not measured |
| text-changing | no (plain text) | no | no | not measured |

### F. Stack and priority

| Mechanic | Implemented | Tested | Interaction tested | UI checked |
|---|---|---|---|---|
| priority loop | yes | 9 files | yes | not measured |
| split second | partly | 1 file | no | not measured |
| copy spell | yes | no | no | not measured |
| copy ability | yes | no | no | not measured |
| retarget | yes | 2 files | yes | not measured |
| fizzle on illegal targets | yes | 8 files | yes | not measured |

### G. Combat

| Mechanic | Implemented | Tested | Interaction tested | UI checked |
|---|---|---|---|---|
| attack planeswalkers | yes | 1 file | yes | not measured |
| attack battles | yes | 33 files | yes | not measured |
| multiple defenders | yes | 6 files | yes | not measured |
| damage assignment order | yes | 11 files | yes | not measured |
| damage prevention | partly | 7 files | yes | not measured |
| damage redirection | yes | 5 files | yes | not measured |
| damage doublers | yes | 1 file | yes | not measured |

### H. Mana

| Mechanic | Implemented | Tested | Interaction tested | UI checked |
|---|---|---|---|---|
| hybrid mana | yes | 2 files | no | not measured |
| phyrexian mana | yes | 6 files | yes | not measured |
| snow mana | yes | 2 files | yes | not measured |
| mana pool and floating | yes | 15 files | yes | not measured |
| spend restrictions | yes | 8 files | yes | not measured |
| mana burn | n/a | no | no | not measured |
| color identity | yes | 11 files | yes | not measured |

### I. Zones

| Mechanic | Implemented | Tested | Interaction tested | UI checked |
|---|---|---|---|---|
| command zone | yes | 30 files | yes | not measured |
| face-down cards | yes | 3 files | yes | not measured |
| outside the game | yes | 2 files | yes | not measured |
| cast from exile | yes | 5 files | yes | not measured |
| cast from graveyard | yes | 2 files | yes | not measured |

### K. Commander

| Mechanic | Implemented | Tested | Interaction tested | UI checked |
|---|---|---|---|---|
| commander tax | yes | 9 files | yes | not measured |
| commander damage | yes | 5 files | yes | not measured |
| partner | yes | 4 files | yes | not measured |
| friends forever | yes | no | no | not measured |
| background | yes | 2 files | no | not measured |
| doctor's companion | yes | no | no | not measured |
| conceding | yes | 3 files | yes | not measured |
| monarch | yes | 2 files | yes | not measured |
