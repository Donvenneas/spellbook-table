# Technical debt

2026-12-06. Each entry says what it costs today and where it is tracked.

| Id | Debt | Cost today | Tracked in |
|---|---|---|---|
| D-1 | `effects.js` 380 KB, `main.js` 304 KB, `engine.js` 284 KB | slow reviews; merge conflicts if two sessions touch them | AUDIT 217, ROADMAP 176, ARCHITECTURE A-3 |
| D-2 | Engine import cycle through `parseCost`/`COLORS`/`Abort` | latent load-order bugs | ARCHITECTURE A-1 |
| D-3 | Card reader is regular expressions; four sources of card behaviour | misreads hide among "full" cards | ARCHITECTURE A-5, ROADMAP 765–768 |
| D-4 | 2,445 snapshot cards read but never tested one by one | the "full" number is a claim | CARD_IMPLEMENTATION_COVERAGE |
| D-5 | Three servers kept in step by hand; no CI for them | drift between .exe, start.bat and Mac/Linux | ARCHITECTURE A-4, ROADMAP 177 |
| D-6 | Every old rules version stays in the code (now 55) | branches like `g.rules >= N` everywhere | accepted cost of exact replays; never removed |
| D-7 | Many planning documents (ROADMAP, AUDIT, DESIGN, IMPROVE, POLISH, mechanics set, FORGE-*, now `studio/`) | they can disagree | AUDIT 218; `studio/` indexes the others instead of copying them |
| D-8 | Layer 3 and general layer dependencies unsupported | a few cards play wrong, reported not approximated | UNSUPPORTED_MECHANICS.md |
