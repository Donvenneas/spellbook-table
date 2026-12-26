# Bug tracker

How bugs are recorded in this project, and the ones open on 2026-12-06. A bug always becomes a reproducible test first.

## Where bugs live

| Kind | Recorded as | Reproduced by |
|---|---|---|
| Rules deviation | a `known` test in `tests/rules.mjs` (reports FIXED when the engine gets it right) | `node tests/rules.mjs` |
| Probe from an audit | a failing board in `tests/audit-probes.mjs`, tagged with its item | `node tests/audit-probes.mjs` |
| Card misread the checks can't see | an entry in `tests/known-defects.json` | `node tests/coverage.mjs` |
| Fuzz failure | a file in `tests/fuzz-failures/` (git-ignored), shrunk by `fuzz-triager` | `node tests/fuzz.mjs --replay <file>` |
| Everything else | an item in the relevant roadmap with Problem / Evidence / Where / Fix / Done when | the item's evidence line |

Every bug entry carries: id, description, severity (P0–P3), reproduction, expected, actual, modules, root cause,
proposed fix, verification. AUDIT-ROADMAP.md is the model for this format.

## Open bugs and defects (verified on 2026-12-06)

| Id | Sev | Description | Reproduction | Tracked |
|---|---|---|---|---|
| S-4 | P1 | **Fixed 2026-12-06.** Guest HTML injection through the manual tabletop | `tests/net.mjs` Tabletop cases | SECURITY_AUDIT |
| S-5 | fixed | Update and cloudflared verification weaker than AUDIT 203 says | SECURITY_AUDIT S-5 | AUDIT 203 |
| S-6, S-7 | fixed | Hidden card names leak to other seats (dig/search log lines; Praetor's Grasp exile) | SECURITY_AUDIT | — |
| S-8 | fixed | `server.ps1` freezes on one slow friend connection | SECURITY_AUDIT | — |
| C-1 | fixed | 10 cards the coverage tool counted "full" play wrongly (Rakdos Signet and ~19 like it, Austere Command, Untimely Malfunction, Mystic Forge, Sensei's Divining Top, Vanquisher's Banner, Eternal Witness, Gruul Turf, Selvala, Geier Reach Sanitarium) | `tests/known-defects.json` "(S1-3)"; proposed tests in AGENT_WORK_LOG | card-fixer |
| C-2 | **fixed 1.101.0 (rules 59)**: the last 6 modal cards play every mode (Bow of Nylea's fourth mode and Naya Charm's second still pick graveyard cards on resolution, counted partial) | Coverage checks blind to: modal cards with fewer modes read than bullets printed (17 candidates), "destroy all creatures with …" conditions | proposed coverage.mjs family checks | coverage.mjs |
| T-1 | fixed (triggers, copies) | Target checks not yet at the rules 56 standard: trigger targets (`triggers.js putAbility`), new targets for copies (`copyTargets33`), targets chosen during resolution, the same object twice for one "target", a redirect aimed at a multi-target spell | rules-judge review of S1-1 | — |
| R29 | fixed | **Fixed 2026-12-06 (rules 56).** AI-chosen targets are not checked for legality when casting (`targetsBad` with `given = false`); redirect deals test only words. Fuzz still sees illegal targets (Requisition Raid, Naturalize). Breaks "every action validated by the same rules engine". | `node tests/rules.mjs` (KNOWN R29); `node tests/fuzz.mjs` | rules.mjs; stack.js:116 |
| R28 | **fixed 1.100.0 (rules 58)** | A spell whose only target no longer fits its words still resolved its other parts | `node tests/rules.mjs` R28, R28b (rules 57 kept) | rules.mjs |
| R30 | fixed | **Fixed 2026-12-06 (rules 56).** Redirect takes the agent's new target without checking it | `node tests/rules.mjs` (KNOWN R30) | rules.mjs; resolve.js `redirect` |
| R31 | **fixed 1.100.0 (rules 58)** | Counterspell words not checked on a given target; "if it's blue" (Pyroblast) stays any target (rules-judge) | `node tests/rules.mjs` R31, R31b, R31c | rules.mjs |
| R04 | **fixed 1.101.0 (rules 59)** | Additional costs paid before the spell is on the stack (601.2) | `node tests/rules.mjs` (KNOWN R04) | rules.mjs |
| B-2 | P2 | 116 snapshot cards play differently from their text (65 misread, 51 stronger than printed) | `node tests/coverage.mjs` | card-coverage.md |
| B-3 | P2 | 390 snapshot cards have a line or sentence that does nothing | same | card-coverage.md |
| B-4 | P2 | Fact or Fiction-style piles only partly read | ROADMAP 754 | ROADMAP |
| B-5 | P2 | Strive extra targets never apply; casualty on creature spells not handled | ROADMAP 756, 757 | ROADMAP |
| B-6 | P2 | Omen cards read as Adventures (not shuffled back) | ROADMAP 764 | ROADMAP |
| B-7 | P2 | Kingdoms balance: Assassins win most games with fast decks | selftest Kingdoms; ROADMAP 115 | ROADMAP |
| B-8 | P3 | Entries in `tests/known-defects.json` | the file | known-defects.json |

The `known` tests in `tests/rules.mjs` and the probes in `tests/audit-probes.mjs` are listed in
`REGRESSION_TEST_REPORT.md` with their state on the date of the run.
