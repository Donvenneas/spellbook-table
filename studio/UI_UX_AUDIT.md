# UI/UX audit

2026-12-06, version 1.97.0. The interface work lists already exist and are long; this file only ties them to the
studio brief. Owner role: UI/UX Architect (main session); builder: `design-worker`.

| Source | Open | Done |
|---|---:|---:|
| `DESIGN-ROADMAP.md` (items 220–380 and later) | 85 | 176 |
| `POLISH-ROADMAP.md` (items 1001–2006, Round 11, started today) | 1,006 | 0 |

## Brief checklist

| Requirement | State | Where |
|---|---|---|
| Battlefield navigation, card selection, readable text | built; skins, zoom, keyboard reach (Round 8) | DESIGN-ROADMAP "The table", "Reaching things without a mouse" |
| Stack visibility, trigger notifications | built | uitest stack and priority boards |
| Easy targeting, attacker and blocker selection, multi-opponent combat | built | attacks.mjs, uitest combat boards |
| Large battlefield | built; measured by perf.mjs | POLISH H, L |
| Game log, player info | built | uitest life and log |
| Responsive layouts | built; uitest checks six screen sizes | DESIGN-ROADMAP "Phones and small screens" |
| Loop / repeat-action interface (pick a count, run, stop, review) | built (1.65.0+): 1, 10, 50 or a custom count, pause, resume, stop recorded in the replay; choices still asked each time | `looprun.js`, `tests/looprun.mjs` |
| Sound, music, card effects, zone viewers | partly; this is Round 11 | POLISH A–D, F, N |
| Accessibility | contrast checked per skin (4.5:1); Fewer animations | `skins-contrast.mjs`; POLISH K (25 items) |

## Findings

| Id | Priority | Finding |
|---|---|---|
| U-1 | P2 | The interface test can't run online seats (by design: "1 not run"). Pairs with MULTIPLAYER M-1. |
| U-2 | P2 | `main.js` is 304 KB; interface changes there are slow to review (ARCHITECTURE A-3). |
| U-3 | P3 | 1,006 polish items is more than any one release can carry; POLISH-ROADMAP's own phase order (Foundations first) should be followed in batches of 10–25. |
