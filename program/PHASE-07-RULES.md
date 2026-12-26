# Phase 7 report: rules and card compatibility

2026-12-25, version 1.119.0, rules 65. Lists: `COMPLETE_MECHANICS_AUDIT.md` (mechanics), `tests/card-coverage.md` (cards),
`UNSUPPORTED_MECHANICS.md`, `tests/known-defects.json`.

## Audit

The rules engine itself held up: stack, priority, layers, combat, replacement effects and combos already had passing tests.
The weak point was cards counted "read in full" that did not do what is printed. I compared random samples of them with their text by hand:

| Sample of "full" cards nobody had checked | Right |
|---|---|
| Before this phase | about 75% |
| After the first two batches (45 cards) | about 82% |
| After the "for each" batch (45 cards) | about 84% (38 of 45; six of the seven wrong ones were then fixed) |

With 45 cards the margin is about ten points either way.

## Wrong before, right now

| Found | Who it touched |
|---|---|
| Fetch lands sacrificed themselves at once, for no life | Every deck with fetch lands |
| Tokens lost their colors, types, tapped and attacking state | Hundreds of cards |
| "For each …" counted as one | Aetherflux Reservoir, Brass's Bounty, Mycoloth, Hangarback Walker, Fumigate |
| Myriad did nothing; it was listed as implemented | Blade of Selves and others |
| Amass made a new Army every time | Orcish Bowmasters, Sauron |
| Triggers waiting for words nothing matches | Edgar Markov, Ravenous Squirrel, Cosmogrand Zenith |
| Landfall was never doubled | Ancient Greenwarden, Traveling Chocobo |
| Brainstorm kept all three cards; wheels drew twice | Brainstorm, Jace, Wheel of Fortune |
| Tutors ignored their limits | Chord of Calling, Birthing Pod, Recruiter of the Guard |
| Fatal Push destroyed anything | Fatal Push |
| Protection from Equipment did nothing | The Swords, Spirit Mantle |

## Coverage now (3,500 most played Commander cards)

| Status | Before | Now |
|---|---|---|
| Read in full | 2,989 | 2,956 |
| Known to play wrong | 64 | 117 |
| Partly read, or a restriction not read | 447 | 427 |

"Full" went down on purpose: new checks move cards out of it (a loyalty ability that does nothing, an amount counted once, cards not
put back). 867 of the full cards are named in a test. Of 400 mechanics, 273 are implemented and tested (230 before),
49 work but no test names them, 57 are incomplete or wrong on some cards, 17 are missing or not simulated, 4 are out of scope.

## Tests

| Test | Result |
|---|---|
| Node suites | 47 of 47 runs (36 suites) |
| Card interactions | 825 of 825 (757 before) |
| Golden games, rules 4 to 64 | Unchanged, so old replays play as before |
| Combos | 21 of 21 |
| Fuzz, 60 games with random answers | 0 errors, 0 broken rules |
| Interface page and self-test, Chrome and Firefox | 28 passed, 0 failed, 1 not run (it needs a friend); 19 of 19 |

New permanent checks: no snapshot card may wait for a word that nothing matches; a person plays and cracks a fetch land by clicking.

## Limits

- About one "full" card in six may still differ from print in some detail. Cards outside the 3,500 are not measured at all.
- 48 cards with a confirmed defect are listed with the reason, and 17 planeswalkers have an ability that does nothing.
- Dredge is not offered to people. Clones copy only when cast.
- Rulings were checked against the bundled Comprehensive Rules and the printed text, not against each card's rulings page.

## Handoff

- Files: new `cards65.js`; changed `engine.js`, `resolve.js`, `zones.js`, `triggers.js`, `combat.js`, `mana.js`, `effects.js`, `overrides.js`,
  `registry.js`, `ai.js`, `uitest.js`, `tests/coverage.mjs`, `tests/interactions.mjs`, `tests/golden.mjs`.
- Kept: every reading for rules 64 and older.
- Phase 8 (modes) can rely on fetch lands, tokens and tutors; each format's deck rules still need their own check.
