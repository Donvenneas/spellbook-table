# Testing strategy

The commands and what each suite covers are in `CLAUDE.md` "Testing" and the `test-spellbook-table` skill. This file
says how they are used as a QA process.

## Levels

| Level | What | Where |
|---|---|---|
| Unit | one function or reader | `cards.mjs` (3,500 readings), `carddata.mjs`, `storage.mjs`, `net.mjs`, `typecheck.mjs` |
| Card / interaction | a small board of real cards, one effect checked | `interactions.mjs`, `abilities.mjs`, `mechanics.mjs`, `repairs.mjs`, `completions.mjs`, `vanguard.mjs`, `momir.mjs` |
| Rules sequence | the order of events, not just the end state | `rules.mjs`, `stack.mjs`, `replacements.mjs`, `mana.mjs`, `loops.mjs`, `looprun.mjs`, `combos.mjs`, `attacks.mjs`, `multiplayer.mjs` |
| AI | decisions on known boards; no hidden-card reading | `ai.mjs`, `hidden.mjs` |
| Regression | whole games compared with saved results; old replays | `golden.mjs` (rules 4, 5, 6), `replay.mjs` |
| Random | random decks, a seat answering at random, under the rules watcher | `fuzz.mjs` |
| Interface | the real page used like a person | `uitest.html?run`, `ids.mjs`, `csslint.mjs`, `skins-contrast.mjs` |
| End to end | the server, 50 fast games, rules check, look-ahead, determinism, Kingdoms | `selftest.html?run` with `Spellbook Table.exe --no-window` |
| Servers | limits and refusals of each server | `servers.mjs` (needs a running server) |
| Browsers | headless Chrome and Firefox | `browsers.mjs` (never Edge) |
| Performance | large board, decision times, memory | `perf.mjs` (numbers, not pass/fail) |

## Gates (QA Director's rules)

1. A change is not done until every Node suite passes, plus the self-test page for anything under `public/`.
2. Engine changes: golden shows 0 differences for rules 4–6, or the change is gated behind a new rules version with a
   twin test at the old version. `rules-judge` reviews.
3. A card fix gets a test that names the card. Without it the card is "implemented - unverified".
4. A bug is reproduced as a test before it is fixed: a failing probe in `tests/audit-probes.mjs` or a `known` test in
   `rules.mjs`, which reports FIXED once the engine is right.
5. A suite is never loosened to make a change pass. Baselines (`typecheck-baseline.txt`, `csslint-baseline.json`) only
   shrink.

## Gaps in the strategy

- No CI job runs the three servers (ROADMAP 177).
- No sampled play-check of "full" cards yet (`coverage-auditor`).
- AUDIT 215 ("tests that would have caught this") is open.
- Mac and Linux, and a real internet game through the tunnel, are tested by hand only.
