# Phase 5 report: AI

2026-12-25, version 1.117.0. How the pilots work: `AI.md`. All numbers: `program/phase-05-benchmark.md`.

## Audit

Already there and kept: threat ranking, grudges, the archenemy rule, five kinds of deals, combat by simulation, look-ahead on a
copy of the game, combos through the real cards, counterspell odds from public signs, per-deck learning, 71 decision tests, a
test that no decision reads hidden cards.

| Missing or weak | Now |
|---|---|
| Four levels, close together: Beginner's fallback rules attacked and blocked nearly as well as Strong | Six levels; a lower one overlooks what learners overlook |
| No Control, Political, Value or Casual pilot | Four new personalities |
| Attacks planned with the nine strongest creatures only | `finisher`: finds the attack that finishes a player, with any number, and sends no more than needed |
| Look-ahead could trade a winning attack for a better-looking position (missed 12 of 94) | It no longer does |
| Nothing kept a pilot from handing the game to a third player | `kingmaking` |
| No measure of missed wins, unused mana, refused plays | `tests/aibench.mjs` |

## Defects found and fixed

- A replay shared as a web page ignored the AI strength (and the opening deal, planes and avatars), so it could show another game.
- The level shown beside an AI's name ignored how it plays.
- Pilots tried to equip a creature they can't target, turn after turn, and took Skullclamp killing its creature for a failed
  play, which could end their phase: refused plays fell from 1.4% to 0.1%.
- Each creature's state check scanned the whole board for attachments and anthems: a board of over a thousand Scute Swarms ran about
  1.7 times as fast afterwards. Golden games unchanged.

The AI changes apply only to pilots with a level, so older replays play as they did.

## Levels (six decks of different archetypes, 160 games of four, 200 mirror duels, each against Hard)

| Level | Won, four players | Won, duels | Same play as full strength | Combat wins missed | Mana unused |
|---|---|---|---|---|---|
| Beginner | 25.6% (19–33) | 29.0% (23–36) | 33% | 107 of 190 | 4.4% |
| Easy | 36.3% (29–44) | 37.5% (31–44) | 50% | 94 of 235 | 2.4% |
| Normal | 43.8% (36–51) | 47.0% (40–54) | 69% | 51 of 239 | 0.9% |
| Hard | 50% | 50% | 99% | 3 of 219 | 0% |
| Expert (72 games) | 55.6% (44–66) | not run | 99% | 2 of 112 | 0% |
| Competitive (72 games) | 63.9% (52–74) | not run | 99% | 4 of 130 | 0.1% |

Ranges are 95%. **What this shows:** Beginner and Easy are weaker than Hard beyond doubt. Normal is probably weaker. Expert won 49 of 72
in earlier runs (before its last changes) and 40 of 72 here. Competitive beat Hard, but it is **not shown to be stronger than Expert**: head to
head, its parts won 47.5%, 50% and 54%, all within luck. Wider searches (more candidates, three guesses, the opponents' whole turns)
won 42 to 48% against plain Expert and were not kept.

A Beginner still wins a quarter to a third of its games: Commander has much luck, and with everything switched off a pilot still won 31% of
mirror duels.

## Personalities (64 games of four, at Hard, against Balanced)

All won 47 to 56%: none is a handicap. They differ in play: Control, Combo, Defensive and Casual make another play than Balanced
in about one decision in six, Political offers twice as many deals, Aggressive attacks with 82% of its creatures and cEDH with 74%.
Value and Political are close to Balanced in single decisions (93 to 96% the same).

## Time

About 1 ms for a decision without look-ahead (slowest 1.2 s, on a board of 900 permanents). The time of the look-ahead itself is not in the table;
whole games of four took 2 to 9 s with two Expert seats.

## Tests

- `tests/aiskill.mjs` (new, in CI): 14 tests, among them that a level changes no card, life, mana or random number, that hidden cards change
  nothing at four levels, and that saved numbers replay the same game.
- `tests/all.mjs`: 46 of 46 runs (35 suites). Golden games: 174, none differ. `tests/ai.mjs` 71 of 71. `tests/hidden.mjs` 8,951 decisions, 0 changed.
- Interface page and self-test page in Chrome and Firefox: 27 passed, 0 failed, 1 not run (online seats need a second page) in both; self-test 19 of 19 in both.
- In the browser: a game of four personalities at Easy, saved and loaded as a replay: 260 of 260 log lines the same.

## Left

- The decks of the benchmark are built by rules from popular cards; no human has judged the levels.
- `phase-05-benchmark.md` was made before the equipment fix, which changes a few plays in Hard and above.
- Thousands of tokens still take many seconds (they double with each land): Phase 10.
- Deals are offers with fixed terms; pilots don't bargain. The new labels for personalities and levels' descriptions are English only.

## For the next phase

A seat's `skill` travels in the saved game (`seat.skill`, cleaned by `cleanSkill`). An AI taking over a friend's seat uses the seat's guessed style
without a level, as before.
