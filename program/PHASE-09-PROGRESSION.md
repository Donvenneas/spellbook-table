# Phase 9 report: progression and collection

2026-12-25, version 1.121.0. No rules change: old replays are untouched.

## Audit

| Asked for | Found | Now |
|---|---|---|
| Profile: name, picture, statistics, favourite formats and decks | Picture and level; no page that brought them together | Progress → Overview |
| Match history | Last 500 games, without format, AI level, length or cards | Those are saved too; older games go into running totals |
| Statistics | Win rate per deck in several places, only over the last 500 games | Progress → Statistics: total, format, AI level, commander, deck, color, table size, most-cast cards, cards you win with |
| Achievements by category | Badges for challenges, ladder, mastery and modes; none for combat, commander, deck building, combos, multiplayer or collection | 29 achievements in 8 groups with progress; the badges stay |
| Collection | An import box and a total | Every card listed, searched, filtered (color, type, rarity, mana value, set, tag), sorted, counted, starred, tagged, with the decks it is in; export |
| Decks: create, edit, delete, import, validation, versions, folders, tags, search | Working | Copy and Export added |
| Persistence | Per browser profile, damaged records reported | Backup and restore in one file |
| Integrity | Nothing looked for wrong records | A check at each start and on request; repair only after a click |

## Architecture

Everything stays in the browser profile of the game folder; there is no account and no server database. `store()` in `util.js` is the only
way in: small records in localStorage, large ones in IndexedDB. Decks are text files in the game folder.

| Module | Holds |
|---|---|
| `stats16.js` | `ct.history` (last 500 games) and `ct.statsOld` (totals of older ones); all statistics are worked out from the two |
| `achievements.js` | The 29 goals; earned dates are kept with the badges in `ct.badges` |
| `collection.js` | `ct.collection` (counts by card name) and `ct.cardMarks` (stars and tags) |
| `collview.js` | The card list and its filters |
| `profile16.js` | Overview, Statistics and Achievements pages |
| `backup.js` | `KEEP` (what is backed up and its shape), `SKIP` (what is not, and why), `checkData` |

A new saved key must go in `KEEP` or `SKIP`: the test fails otherwise.

## Wrong before, right now

- Games past the 500th disappeared from every total and could lower your level.
- Lessons and puzzle boards counted as games in the history and in what the AI learns about decks.
- A failed save of an imported collection still showed the new cards until the page was opened again.

## Tests

| Check | Result |
|---|---|
| `node tests/progress.mjs` (new, in CI) | 55 of 55: totals, trimming, full storage, each achievement given at its goal and not before, collection round trip and filters over 3,500 cards, deck round trip, backup and restore, damaged and changed files, repair |
| `node tests/all.mjs` | 49 of 49 runs (38 suites); golden games unchanged |
| `node tests/pages.mjs` | Interface page 30 passed, 0 failed, 1 not run (needs a friend's page); self-test 19 of 19; in Chrome and Firefox |
| Screen audit of the new pages, four sizes, both themes | 0 findings in 48 views |
| By hand in Chrome | Backup saved, records cleared, backup restored, page reopened: game, card and deck back (deck library replaced by a stand-in) |
| Card list speed | "Every card" (35,896 cards) filtered and drawn in about 80 ms; first use of the set filter about 400 ms |

## Limits

- Games played before this version have no format, AI level or cards: they are in one row, "Before formats were noted".
- The collection counts cards by name, not by printing, foil or condition.
- Statistics cover games played at this table, not games played on a friend's.
- Restoring replaces settings, history and collection; it does not merge two profiles.
- Backups are made when you ask. Automatic ones belong to Phase 11.

## Handoff to Phase 10

- Kept: ladder, challenges, badges, rivals, gauntlet, looks, records, finishes, deck learning, library folders, tags and versions.
- Known and left: boards with thousands of tokens are slow; the invariants checker slows down on boards of about 900 permanents.
- `node tests/uiaudit.mjs` must run one at a time: two at once share a browser port and mix their screens up.
- Files: new `stats16.js`, `achievements.js`, `collview.js`, `profile16.js`, `backup.js`, `tests/progress.mjs`; changed `collection.js`,
  `library.js`, `records12.js`, `main.js`, `windows.js`, `util.js`, `uitest.js`, `index.html`, `style.css`, `tests/uiaudit.mjs`, the CI workflow.
