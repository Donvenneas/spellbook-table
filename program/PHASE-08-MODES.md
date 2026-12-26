# Phase 8 report: game modes

2026-12-25, version 1.120.0, rules 65 (no rules change: old replays are untouched). The table of modes and what each passed is
`program/PHASE-08-matrix.md`, written by `node tests/modes.mjs --report program/PHASE-08-matrix.md`.

## Audit

| Asked for | Found | Now |
|---|---|---|
| Commander, 1v1, variants, partners, tax, damage | Working; tax, partners and damage limits not tested per format | Tested |
| Standard, Pioneer, Modern, Legacy, Pauper, Brawl | Working; only Standard, Modern and Brawl were named in any test | Each tested on its own |
| Vintage | Missing, and restricted cards were never limited | Added, one copy of each restricted card |
| Three players, larger free-for-alls | Only Kingdoms and the manual table | Any custom format for 2 to 6 players |
| Custom formats and house rules | Missing (only deals, d20 roll, table rules for decks) | Added |
| Draft, sealed, cubes, packs | Working, untested as a mode | Tested to a finished game |
| Puzzles, story, expedition, practice, replays, spectators, cups, best of three | Working | Puzzles and sideboarding tested; the rest kept as they were |
| Lessons | Seven, none on the stack, priority, triggers or commander damage | Thirteen |
| AI difficulty, turn timers, match settings | Six AI levels; time banks for online friends; best of three | Kept |
| Game passwords | Every online seat has its own secret link, and there is no public list of tables | Not added: a password would protect nothing more |

## New

- **Custom formats** (`houserules.js`, `houseui.js`): "Make your own…" beside Format. Built on any of 14 formats, with its own life, hand
  size, players, lands already in play, deck size, copies, commander damage, poison, free mulligan, banned and allowed cards, or any card.
  The rules are written into the format's key, so games, replays, challenge links, batches and cups carry them.
- **Vintage**, with the restricted list from Scryfall's data.
- **Six lessons**: abilities in combat, triggers, the stack, priority, commander damage, cards that work together.
- Three AI seats fill the table instead of leaving a quarter of it empty.

## Wrong before, right now

- The built-in puzzle "Sun-crowned" could not be solved: with four Plains the Ballista had one counter and died when it shot. It has six now.
  The new test plays each puzzle to a win, which is how it was found.

## Tests

| Check | Result |
|---|---|
| `node tests/modes.mjs` (new, in CI) | 92 of 92: 20 formats each with a legal and broken decks, a whole AI game played twice to the same log, and its ways to lose; custom formats with 2, 3, 4, 5 and 6 players; draft, sealed, cube; 13 lessons and 3 puzzles won by their intended play and not by passing |
| `node tests/all.mjs` | 48 of 48 runs (37 suites); golden games unchanged |
| Interface page, Chrome and Firefox | 29 passed, 0 failed, 1 not run (needs a friend's page); new: a custom format made by hand, the priority lesson by clicks |
| Self-test, Chrome and Firefox | 19 of 19 |

## Limits

- The AI games use decks built from the 3,500 saved cards, not tournament lists.
- Planes only play what the reader understands of them; ongoing schemes are left out; Vanguard offers only the avatars read in full.
- Teams, planes, schemes, avatars, Momir and Kingdoms can't be the base of a custom format.
- Ranked games are off in custom formats: a ladder for a format only you play would mean nothing.
- People playing against an AI at the same PC have no turn clock; clocks are for online friends.
- A custom format was not tried with a friend online; the host sends the same table view as for any format.
- The new lessons are in English only.

## Handoff to Phase 9

- Statistics by format must group custom formats: use `baseKey(format)`, and `formatOf(format).name` for the name.
- Custom formats are saved under `ct.houses` in the browser, 20 at most. Backups should include them.
- Still to do from earlier phases: the Progress overview tab with level, statistics and favorite decks.
