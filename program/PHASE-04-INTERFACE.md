# Phase 4 report: interface

2026-12-25, version 1.116.0.

## Audit

`tests/uiaudit.mjs` (new) opens 17 screens in headless Chrome at four sizes in both themes (136 views, under two minutes),
takes a picture of each and measures contrast (4.5:1, 3:1 for large text), controls without a name, text under 11 pixels,
targets under 24 pixels and content running off the side. A gradient counts as its worst color; text over a picture can't be
measured and is judged by eye.

| | Before | Now |
|---|---|---|
| Hard to read | 31 | 0 |
| Controls without a name | 1 | 0 |
| Text under 11 px | 24 | 1 (the names of the piles, 7.5 px: the pile is 47 px wide, and each has a tooltip and an icon-sized picture) |
| Targets under 24 px | 18 | 0 |
| Off the side | 0 | 0 |

"Before" is the first run at two sizes with gradients counted (74 findings on 68 views). The start menu fades in; a run can
report 1.02:1 on it when a picture falls inside the fade. The same screen measures clean on the next run.

What the numbers meant: in the light theme **life totals were white on white and the piles' counts black on black**, on the 3D
table the players' names were dark on dark, the chosen tab in Progress could not be read, and gold buttons were at 3.3:1.

## Screens against the assignment

| Screen | Found | Now |
|---|---|---|
| Settings | One list of 73 rows, hints only in tooltips | Seven sections, a search, one shape for each row, hints under the row |
| Deck selection (setup) | 25 loose controls beside the title | Four groups: Start fast, The game, House rules, Decks and friends; the start button always in sight |
| Battlefield | Three players left a quarter of the table empty; three rows squeezed on a wide board | Your board takes the whole near side; artifacts and lands share a line |
| Combat | Attack planner; blocks one creature at a time with no way back | `blockplan.js`: a lane for each attacker with what would happen, take back, drag, damage coming through and a warning when it is lethal |
| Large armies | One chip per creature | Five or more alike are one chip with a number |
| Card, deck and setting search | Separate windows | Find anything (Ctrl+K): screens, settings, decks, cards, help |
| Results | "You wins!", "1 turns" | Right words |
| Main menu, builder, library, lobby, Progress, history, lessons, puzzles, wizard, draft, help | Built, one design language | Kept; contrast, sizes and names repaired |
| Loop repeat count, combo controls, stack panel, priority, phases, targets | Built (1.55.0 to 1.107.0) | Kept |

There is no matchmaking screen: the game has no central server by design. "Find a table" lists the tables you were invited to.

## Accessibility

- New: *Interface size* 90 to 150% (menus, windows and bars; boards have *Card size*), *Text size* up to 150%.
- A turn by keyboard alone is now a test: land, creature, attack. The planners keep the focus where it was after each choice.
- Kept: high contrast, color blindness, easier reading, reduced motion, screen reader narration, letters on mana symbols.

## Tests

- `node tests/all.mjs`: 45 of 45 runs (34 suites), golden games unchanged. `attacks.mjs` has 4 new tests, one of which compares
  the block planner's forecast with the combat that is then played on seven boards.
- Interface page: 26 passed, 0 failed, 1 not run, in Chrome and Firefox (new: Settings, Find anything, keyboard only).
- Self-test page: 19 of 19 in both.
- Interface size 150% at 1600x900 and 125% at 390x844: nothing outside the window.

## Failures met on the way

- My move of the settings cut one closing tag, which swallowed the row after it; found by a page error, fixed.
- The first forecast counted trample damage wrongly (7 toughness against 6 power); found by its test, fixed.
- A test of the old block answers was wrong itself: it did not answer the second question.

## Left

- Nobody but the author has used the new screens: "usability testing" here means scripted use, not people.
- New labels are English only in the six other languages (Settings itself is translated).
- Grey rows while lists load (design item 239) and the seat cards of design item 274 are not built.
- The forecast ignores tricks and effects, and says so.
- The question bar can cover your own piles; it can be dragged away.

Pictures: `program/phase-04/` (before and after).

## For the next phase

The AI's settings have a home (setup → The game; Settings → Help in play). A new setting is a row in a `.set-page` of
index.html; the search and Find anything pick it up by themselves.
