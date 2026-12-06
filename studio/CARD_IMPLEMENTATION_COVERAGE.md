# Card implementation coverage

Source of every number: `tests/card-coverage.md` as regenerated on 2026-12-06 after Sprint 1 (written by
`node tests/coverage.mjs --report tests/card-coverage.md`). Rebuild that file, then update this table; never type a
number that the tool did not print.

## Scope: what is measured and what is not

- **Measured:** the 3,500 most-played Commander cards (`tests/cards-snapshot.json`, EDHREC order).
- **Not measured:** the rest of the bundled database (every card and printing in `public/cards/`, tens of thousands of
  cards). Those cards load and can be played, but no coverage number exists for them. A card being importable is
  **not** a card working. ROADMAP 98 (coverage for 60-card and Limited pools) is the open item for this.

## The studio's seven statuses, mapped to the project's classes

| Studio status | Project class (coverage.mjs) | Cards | Share of 3,500 |
|---|---|---:|---:|
| FULLY VERIFIED | full, and a test names the card | 545 | 15.6% |
| IMPLEMENTED - UNVERIFIED | full, no test names it | 2,435 | 69.6% |
| PARTIALLY IMPLEMENTED | partial (a line or sentence does nothing) | 390 | 11.1% |
| INCORRECT | incorrect (misread, 75 incl. 10 found by the S1-3 sample) + restriction (an unread restriction makes it stronger than printed, 51) | 126 | 3.6% |
| BLOCKED / NOT IMPLEMENTED | unhandled (the reader produces an effect no engine module uses) | 4 | 0.1% |
| UNSUPPORTED | unsupported (no ability read) | 0 | 0% |

Caveats, stated plainly:

1. "Fully verified" means a test in `tests/` **names** the card. It does not prove the test checks every sentence.
2. "Implemented - unverified" is a claim by the reader and engine, not a measurement of play. **Measured on 2026-12-06 (S1-3, coverage-auditor): 15 of 25 seeded picks (seed 20261206) from the top 500 played as printed, 60% (Wilson 95%: 41% to 77%).** Applied to the class that is roughly 1,000 to 1,900 cards that really work. The 10 failures are in `tests/known-defects.json` marked "(S1-3)", none of them visible to the existing MISREAD checks.
3. "Incorrect" only counts misreadings the MISREAD checks know about. Others may hide among the full cards.
4. `tests/known-defects.json` holds verified defects the checks can't see; coverage.mjs keeps those cards "incorrect".

## Abilities by printed line (from the same report)

| Type | Read | Not read |
|---|---|---|
| keyword | 99.5% | 6 |
| triggered | 90.8% | 90 |
| activated | 87.0% | 53 |
| mana | 96.7% | 1 |
| loyalty | 82.9% | 0 (20 partly) |
| static | 91.5% | 75 |
| spell | 90.0% | 34 |
| replacement | 95.2% | 11 |
| prevention | 85.2% | 1 |

## How to pick the next fixes

`tests/card-coverage.md` lists cards most-played first. Fixes that unlock many cards at once (one reader for target
words, ROADMAP 765; one condition reader, 766; follow-up sentences, 767; "you may play until …", 768) come before
single cards. Each fix is done by `card-fixer`, gets a test in `tests/interactions.mjs`, and is checked by
`coverage-auditor` before the status moves to FULLY VERIFIED.
