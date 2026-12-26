# Architecture audit

2026-12-06, version 1.97.0. Done by the main session in the Systems Architect role (no separate agent). Every finding
names the command or file that shows it.

## Checks run

| Check | How | Result |
|---|---|---|
| Circular imports | Tarjan's algorithm over the `import … from './x.js'` lines of the 92 modules in `public/js` | 2 cycles (A-1, A-2) |
| Most-imported modules | same scan | `util.js` 54, `effects.js` 17, `engine.js` 14, `scryfall.js` 12 |
| Module sizes | `ls -S public/js` | `effects.js` 380 KB, `main.js` 304 KB, `engine.js` 284 KB, `resolve.js` 200 KB, `ai.js` 184 KB |
| Type check | `node tests/typecheck.mjs` (strict null checks on the engine) | see `REGRESSION_TEST_REPORT.md` |
| One rules engine for all seats | read `ai.js`, `human.js`, `net.js` callers of `Game.cast`/`canCast`; AUDIT 200 | all seats go through `Game`; timing enforced since rules 20 |

## Findings

| Id | Priority | Finding | Evidence | Proposed change |
|---|---|---|---|---|
| A-1 | **done 2026-12-06 (S1-2)** | Moved `COLORS`, `Abort`, `parseCost`, `hasPhyrexian`, `lkiIs`, `wayMatch` into the leaf module `basics.js` (re-exported from engine.js and triggers.js). The scan now finds no engine cycle; only A-2 remains. Was: engine cycle of 8 modules: `combat.js`, `mana.js`, `resolve.js`, `triggers.js`, `zones.js` import `parseCost`, `COLORS`, `Abort` back from `engine.js`. ES modules tolerate it today, but load order bugs appear when a section starts using one of those at top level. | `grep "from './engine.js'" public/js/*.js` | Move `parseCost`, `COLORS`, `Abort` into a new leaf module (e.g. `basics.js`) and re-export them from `engine.js` so no caller changes. No behaviour change; golden must show 0 differences. |
| A-2 | P3 | `ai.js` ↔ `lookahead.js` cycle (look-ahead builds `Agent`s; the agent calls look-ahead). | same scan | Pass an agent factory into look-ahead, or accept and document it. |
| A-3 | P2 | Three very large modules (AUDIT 217 / ROADMAP 176, open). `effects.js` alone is larger than all engine sections together. | sizes above | Split by area behind the same exports, one module per session, golden + cards unchanged. Do after A-1. |
| A-4 | P2 | Three server implementations kept in step by hand. | `CLAUDE.md`; `tests/servers.mjs` runs against one server at a time | A CI job that starts `server.py` and `server.ps1` (Windows runner) and runs `servers.mjs` against each (ROADMAP 177, open). |
| A-5 | P3 | Card behaviour comes from four places: `effects.js` regexes, `cards50.js`/`cards51.js` hand readings, `overrides.js` data, `registry.js` handlers. | file list | Document the order of precedence in one place (`overrides.js` header) and test it. |
| A-6 | P3 | Update and tunnel downloads are not verified (AUDIT 203, open). | AUDIT-ROADMAP.md | Covered in `SECURITY_AUDIT.md` S-1. |

## What should not be restructured now

- The rules-version gating (`RULES`, now 55). It is what keeps 1.19.0-era replays exact; every engine change rides on it.
- The `Game` API used by all seats. Online seats, the AI and uitest depend on its prompts.
- `stack.js`, `replacements.js`, `loops.js`: each has a dedicated suite and no open defects.
