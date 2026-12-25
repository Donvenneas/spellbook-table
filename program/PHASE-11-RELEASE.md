# Phase 11 report: release readiness

2026-12-25, version 1.123.0, rules 66.

## Verdict: CONDITIONAL PASS

Spellbook Table is ready to give to friends on Windows. Before a wide public release four things are needed that could not be done here:

1. **The owner chooses a licence** for the project's code. It has none.
2. **The owner checks Scryfall's terms** about passing on its card files, which are in the zip, and reads the current Fan Content Policy.
3. **Somebody tries it on other machines**: two PCs over the internet, a phone, a Mac or Linux PC, a computer with integrated graphics.
4. **GitHub's own test run is seen green.** This work was not pushed, so CI has not run on it.

## The ten conditions

| # | Condition | State | Evidence |
|---|---|---|---|
| 1 | Critical bugs resolved | pass | no Critical or High issue open (`program/PHASE-10-QA.md`) |
| 2 | Core rules tests pass | pass | 50 of 50 runs, 39 suites; games of older rules versions unchanged; 1,140 fuzz games in Phases 10 and 11, 0 simulator errors |
| 3 | Modes work | pass | every format, lesson and puzzle in `tests/modes.mjs`; interface test in Chrome and Firefox |
| 4 | Multiplayer stable | conditional | two browsers 13 of 13; a lossy connection to a real server passes; never tried between two PCs |
| 5 | Saves reliable | pass | update from 1.112.0 keeps saves; damaged data repaired; automatic backups |
| 6 | No known critical security hole | pass | 33 of 33 on each server, hostile names on 35 views |
| 7 | Performance meets its targets | conditional | 2 to 3.6 ms a 3D frame, AI median under 1 ms, steady memory, on one strong PC only |
| 8 | Installation and recovery tested | conditional | 11 of 11 in `tests/release.mjs` on Windows; macOS and Linux only through server.py on Windows |
| 9 | Documentation complete | pass | `docs/`, README, Help in the game |
| 10 | Limitations disclosed | pass | `docs/KNOWN-ISSUES.md` |

## What the audit found

| Area | There already | Missing |
|---|---|---|
| Deployment | .exe, two scripts, friends by link | which ways are supported was not written down |
| Build | zip script that looks for personal details, release workflow with checksums | no check that the zip is complete; its folder was called "MTG AI Arena", which could look official |
| Saves | backup by hand, repair | no automatic backup; another browser opened empty with no hint |
| Errors | a report saved by hand | errors were forgotten when the page closed, crashes went unseen |
| First start | welcome questions, tour, lessons | nothing |
| Legal | a notice in the page | not in the README; no list of licences |
| Documents | README, many work lists | installation, architecture, developer, known issues, versions, troubleshooting, recovery |

## What was built

- `keepsafe.js`: automatic backups (the newest ten, and three made before a restore), the offer to restore on an empty browser, and a record of
  problems with personal details taken out. All of it stays on the PC.
- `/api/backups` in all three servers.
- `tools/check-build.mjs`: every file whole, every link inside the page found, right version, .exe not older than its source, the three servers
  answering the same calls, licences beside fonts, nothing private. The zip script runs it.
- `tests/release.mjs`: the zip as a player meets it. It found two defects, both fixed: the restore offer never showed, because today's
  challenges made a new browser look used; `server.py` listed backups of the same second in the wrong order.
- `docs/`, two new README chapters (also in Help), the Fan Content notice.

## Tests

| Test | Result |
|---|---|
| `tests/all.mjs` | 50 of 50 runs, 39 suites |
| `tests/pages.mjs`, Chrome and Firefox | self-test 19 of 19; interface 30 passed, 0 failed, 1 not run (needs a friend's page, covered by online.mjs) |
| `tests/servers.mjs` | 33 of 33 on each of the three |
| `tests/release.mjs` | 11 of 11 |
| `tests/online.mjs`, `netstress --real`, `inject.mjs` | 13 of 13; 1 of 1; 35 views, 0 problems |
| `tests/uiaudit.mjs` | 168 views, 0 findings |
| `tests/progress.mjs` | 57 of 57 |
| Fuzz | 240 games, 0 errors, 0 broken rules |
| Performance | no change from Phase 10 (memory 39 to 43 MB over 50 games) |

## Limits of this program

- Nobody has played it for this release. Sound and music were measured, not heard.
- Of the 3,500 most-played cards 2,956 are read in full; about one in six of those may still differ in a detail.
- The .exe is not signed.
- Everything else is in `docs/KNOWN-ISSUES.md`.

## Handoff

The program is finished. Next, in this order: the four conditions above, then the open Medium issues of Phase 10. `docs/DEVELOPER.md` says how to
make the release.
