# Game mechanics inventory

This is an index, not a second copy. The full inventory of **332 mechanics** with status, evidence and reasons is
`COMPLETE_MECHANICS_AUDIT.md` (rebuild with `node tools/mechanics-inventory.mjs`); gaps are in
`UNSUPPORTED_MECHANICS.md`, tests per mechanic in `MECHANIC_TEST_MATRIX.md`, history in `CHANGELOG_MECHANICS.md`.
Keeping one inventory avoids the documents disagreeing (AUDIT 218).

## The 40 areas of the studio brief, mapped to evidence

| # | Area | Module | Suite that drives it | Status (2026-12-06) |
|---|---|---|---|---|
| 1–2 | Turn structure, phases, steps | `engine.js` | golden, fuzz, multiplayer | tested |
| 3–4 | Priority, stack | `stack.js` | stack | tested (rules 15) |
| 5–6 | Casting, activation | `engine.js`, `mana.js` | stack, abilities, rules | tested; timing enforced for every caller since rules 20 |
| 7 | Triggered abilities | `triggers.js` | stack, abilities, rules | tested; APNAP, intervening if, delayed, reflexive |
| 8 | State-based actions | `engine.js`, `invariants.js` | rules, fuzz | tested |
| 9–10 | Mana abilities, payment | `mana.js` | mana | tested; Phyrexian, hybrid, two-brid (rules 12) |
| 11 | Targeting | `resolve.js`, `forbids.js` | repairs, rules, stack | tested; target-word reader still open (ROADMAP 765) |
| 12 | Restrictions, prohibitions | `forbids.js` | forge, rules | tested; 51 snapshot cards still have an unread restriction |
| 13–15 | Combat, blocking, damage | `combat.js`, `attackplan.js` | attacks, abilities, multiplayer | tested; banding included (batch 9) |
| 16 | Death and destruction | `zones.js` | rules, abilities | tested |
| 17 | Regeneration | `resolve.js` | abilities | tested |
| 18 | Counters | `resolve.js` | mechanics, batches 1–3 | tested (stun, shield, finality, rad, doublers) |
| 19 | Tokens | `zones.js` | replacements, repairs | tested |
| 20 | Copy effects | `layers.js` | interactions | layer 1 by timestamp (batch 21) |
| 21 | Control changes | `layers.js` | repairs | layer 2 by timestamp |
| 22–23 | Continuous effects, layers | `layers.js` | rules, interactions | partial: **layer 3 (text) and general dependencies unsupported; 7c/7d by timestamp open** |
| 24–25 | Replacement, prevention | `replacements.js` | replacements | tested (rules 14, 616.1 ordering) |
| 26 | Zone changes | `zones.js` | replacements, rules | tested |
| 27 | Card characteristics | `layers.js` | interactions | tested |
| 28 | Transformations, DFCs | `zones.js`, `carddata.js` | carddata, abilities | tested |
| 29 | Phasing | `engine.js` | mechanics matrix | see COMPLETE_MECHANICS_AUDIT |
| 30 | Face-down permanents | `zones.js` | mechanics matrix | see COMPLETE_MECHANICS_AUDIT |
| 31–34 | Alternative, additional costs, reductions, increases | `costs.js`, `mana.js` | mana, mechanics, abilities | tested |
| 35 | Modal spells | `effects.js` | completions | tested |
| 36 | Optional triggers | `triggers.js` | loops ("you may" loops) | tested |
| 37 | Multiplayer rules | `engine.js`, `triggers.js` | multiplayer | tested (rules 18, 800.4a) |
| 38 | Commander rules | `engine.js` | multiplayer | tested (tax, zone choice, damage) |
| 39 | Special card types | various | momir, vanguard, kingdoms in selftest | Attractions yes; Contraptions, Stickers, Hidden Agenda not simulated |
| 40 | Keyword mechanics | `effects.js` | abilities | 99.5% of keyword lines read (`tests/card-coverage.md`) |

## Open mechanics, most played first (from `MECHANIC_IMPLEMENTATION_ROADMAP.md` "The next task")

1. Text-changing effects (layer 3) and general layer dependencies (613.8).
2. Power/toughness sublayers 7c and 7d by timestamp.
3. Counts some ability words need (opponents attacked this turn, colors among permanents, differently named lands).
4. Voting between named choices; piles (Fact or Fiction, ROADMAP 754); strive extra targets (757).
5. Bloodrush; Omen cards read as Adventures (764).
6. AI use of cipher, ingest and Necropotence at instant speed.
