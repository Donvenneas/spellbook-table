# Phase 10 report: quality, performance and security

2026-12-25, version 1.122.0, rules 66. Measured on an 8-core desktop (Ryzen 7 3700X, RTX 4060 Ti, Windows 10), Node 26, Chrome 159, Firefox 161.

## Result

No open Critical or High issue is known. Nothing on the list below blocks a release. No test was removed, skipped or loosened.

## Test coverage

| What | How | Result |
|---|---|---|
| All Node suites | `node tests/all.mjs` | 50 of 50 runs, 39 suites |
| Old rules versions | golden games, rules 4 to 65 | 0 of 180 differ |
| Rules: stacks, simultaneous triggers, replacement, layers, combat, combos, leaving players, commander | rules, stack, replacements, abilities, interactions, multiplayer, combos, loops | all pass; 20 new tests with real cards, each with its rules 65 check |
| Random play under the rules checker | 900 fuzz games: 300 before the rules changes, 600 after | 0 simulator errors. One false alarm of the checker (a cost that depends on the target), fixed |
| Every mode, lesson, puzzle | `tests/modes.mjs` | pass |
| Interface page | `node tests/pages.mjs` | 30 passed, 0 failed, 1 not run (needs a friend's page; `tests/online.mjs` covers it) in Chrome and Firefox |
| Self-test page | same | 19 of 19 in Chrome and Firefox |
| Online, two browsers | `tests/online.mjs` | 13 of 13 |
| Online, bad connection, real server | `tests/netstress.mjs --real` | pass: 922 requests, 91 lost, 61 replies lost, 381 forged messages |
| Servers | `tests/servers.mjs` on the .exe, server.ps1, server.py | 32 of 32 on each |
| Screens | `tests/uiaudit.mjs`: 21 screens, 4 sizes, 2 themes | 168 views, 0 findings after fixes |
| Hostile names | `tests/inject.mjs` | 35 views, 0 problems |
| Card readings | `tests/coverage.mjs` | 2,956 of 3,500 read in full (84.5%), 376 partly, 168 with a known fault. 872 of the full ones have a test of their own |

## Performance

| Measure | Before | After |
|---|---|---|
| AI blocks, 200 attackers against 200 blockers | 18.6 s | 2.6 s |
| AI blocks, 200 creatures against 40 attackers | 948 ms | 468 ms |
| AI attack, 500 creatures on the table | 1,689 ms | 692 ms |
| Scute Swarm landfall at 1,355 permanents | 1,488 ms | 548 ms |
| Scute Swarm landfall at 5,389 permanents | 13.5 s | 8.7 s |
| Memory held in the first session | 269 MB | 4 MB |
| Rules checker, a game with hundreds of tokens (tests only) | 214 s | 24 s |

| Measure | Now |
|---|---|
| 3D frame at 1564×824 | 2.0 to 3.6 ms from Low to Ultra; no memory growth after 3,000 busy frames |
| Page with 100 / 400 / 1,000 permanents | table drawn in 4 / 8 / 29 ms, 60 frames a second |
| AI main phase | median 0.7 ms, 95% under 7 ms, slowest 163 ms |
| 50 games in a row | memory steady at about 40 MB |
| Start page | first paint 1.2 s the first time, about 0.1 s after |
| Server | status answers in about 1 ms; a friend's poll 5 ms (.exe, server.py), 35 ms (server.ps1) |
| 600 triggers at once | 160 ms |

## Security

Checked by reading the code and by attacking the running servers.

| Area | State |
|---|---|
| Joining | a random key per seat, compared in constant time, wrong tries limited |
| Host calls | refused for another site's Origin, a null Origin, look-alike hosts and another Host header (DNS rebinding) |
| Files | 17 spellings of "../", drive letters, file streams, device names: none answered. File streams and reserved deck names gave an error 502, or in server.py the page itself: now a clean refusal on all three |
| Requests | size limits, a 10 second deadline, 64 connections, call limits per seat |
| Client manipulation | answers not offered are refused; hidden cards never leave the host; turns are fingerprinted |
| Text from files and friends | an unclosed tag could pass the filter in online prompts: closed. A content policy blocks scripts besides |
| Updates | refused without a matching checksum; the tunnel program's signature is checked |
| Dependencies | no packages. Outside services: Scryfall and deck sites, through an allowlist |
| Storage | per browser profile, checked at each start; nothing secret in it |

## Issue tracker

| Severity | Issue | State |
|---|---|---|
| High | An attacker whose planeswalker had left hit the player instead | fixed |
| High | Death triggers of stolen creatures and Clones went to the wrong player or were lost | fixed |
| High | Toxic Deluge cost 3 life and did nothing; Animate Dead and Dance of the Dead could not be cast | fixed |
| High | The page froze for up to 18 s on boards of hundreds of creatures | fixed |
| High | The first session held 269 MB, too much for a phone | fixed |
| Medium | Banishing Light, stolen blockers, legend rule, God-Eternals, abilities of a player who left, Killian | fixed |
| Medium | The AI died to damage two blockers could have stopped, and to poison | fixed |
| Medium | On a narrow flat table the life total and exile pile were cut off | fixed |
| Medium | 168 of the 3,500 most-played cards have a known fault, 376 a sentence that is not played | open; listed in `tests/card-coverage.md`. About one "full" card in six may differ in a detail (sampled in Phase 7) |
| Medium | A reanimated card is chosen as the spell resolves, not as it is cast (all reanimation) | open |
| Medium | Boards of more than about 5,000 tokens take seconds per event | open |
| Medium | Not tried: a phone, a real tunnel, two computers, a screen reader, macOS and Linux (only prepared in CI) | open |
| Low | 54 older findings in `IMPROVE-ROADMAP.md` not looked at again one by one | open |
| Low | After a room closes the friends' port stays open and answers 403 | open |
| Low | The AI's note on a player's habits is in the shared log | open |
| Low | `server.ps1` answers friends slower than the others (35 ms) | open |
| Cosmetic | "What's new" was stuck on Round 9; pile labels at 7.5 px | fixed |

## Browsers

Chrome and Firefox pass everything above. Safari was not available. Microsoft Edge is never used in this project (a standing rule), so it is
untested.

## Files

New: `cards66.js`, `tests/stress.mjs` (in CI), `tests/serversec.mjs`, `tests/inject.mjs`. Changed: `combat.js`, `combatai.js`, `triggers.js`, `zones.js`,
`resolve.js`, `replacements.js`, `engine.js`, `costs.js`, `mana.js`, `ai.js`, `human.js`, `forbids.js`, `effects.js`, `overrides.js`, `invariants.js`,
`bulk.js`, `util.js`, `net.js`, `remote.js`, `main.js`, `ui.js`, `replayexport.js`, `style.css`, the three servers, `tools/whatsnew.mjs`.

## Handoff to Phase 11

Every existing system is kept; games saved at rules 4 to 65 play as before. Phase 11 needs: a build check, automatic backups, an error record the
player can read and send, a first-start guide, licence review, the user and developer documents, a clean-install test, and the release gate.
