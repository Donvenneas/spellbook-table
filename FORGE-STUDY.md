# Forge study: what to learn from it, and whether to switch

Written 2026-12-05 against version 1.95.0 (rules 50). Forge (github.com/Card-Forge/forge) was read on GitHub: the
`forge-game` engine packages, `forge-ai` (including `simulation/`), the AI profile files, the resource folders, two card
scripts and the wiki. The installer jar was **not** downloaded or run.

**Hard rule (CLAUDE.md): Forge is GPL-3.0. Ideas only.** Nothing below may be built by copying its code, card scripts,
profile files, puzzle files or names. Every item is written as our own design; where Forge's identifiers appear here,
they only say where the idea came from. Items are numbered F1 onward so they never collide with ROADMAP, AUDIT, DESIGN or
IMPROVE numbers. Any item that changes game outcomes goes behind the next rules version (51+) so replays stay exact.

## 1. Should Spellbook Table use the Forge engine instead?

**No.** Keep this engine and borrow ideas. Reasons:

| Question | Forge | Spellbook Table | Verdict |
|---|---|---|---|
| License | GPL-3.0; using its code makes the whole project GPL and breaks the "never copy Forge" rule | own code | switching is ruled out by the project rules alone |
| Runtime | Java 17+, desktop/Android/iOS front ends | browser ES modules, no build, one small .exe/server | Forge would need Java on every machine and a full Java↔browser bridge; online seats, uitest, skins, Kingdoms and all 30+ test suites would be lost |
| Card breadth | ~99% of all cards, each hand-scripted (~30,000 script files) | Oracle-text reader; of the 3,500 most-played Commander cards 2,990 full, 390 partial, 65 known misreads, 51 restriction gaps | **Forge's one real advantage.** Answered by F2 (our own override format) rather than switching |
| Replays | game snapshots, no versioned rules gating | exact replays across 50 rules versions | ours is stronger |
| AI | heuristics per effect plus optional Monte Carlo; Forge's own wiki calls its combo play "pretty bad" | style pilots, cEDH combos played with real cards, look-ahead, per-deck learning | ours is stronger at Commander/combo; Forge is stronger at breadth of per-effect decisions and tunable knobs (F13–F17) |
| Modes | Quest, Planar Conquest, Adventure, Momir, MoJhoSto, Vanguard, Tiny Leaders, cube drafts, up to 8 players | Commander brackets, Kingdoms, campaign/story, gauntlet, puzzles, Planechase, Archenemy, Oathbreaker, Brawl, limited | roughly even; a few variants worth adding (F27–F29) |

Optional, private use only: Forge could be installed locally by the person as a **second opinion** when a rules question
is unclear (set up the same board in its puzzle mode and see what it does). That is consulting a program, not using its
code, and nothing from it ships (F32). It needs the person to download and run the jar themselves.

## Status (1.96.0, rules 52)

Tests: `node tests/forge.mjs` (in CI). Old games and replays (rules 4–51) play exactly as before (golden games).

| # | Status | What was done |
|---|---|---|
| F1 | done | `registry.js`: effect kinds with resolve, targets, describe and AI worth in one entry; asked by `resolve.js` doEffect and legalTargets, effects.js needsTarget and the card description, counted by coverage.mjs. The existing 450 switch branches stay as they are |
| F2 | done (first cards) | `overrides.js`: per-card corrections as data (text rewrites, fx fields set or added, `since`/`until`), swapped in by Game.mk from rules 52. Inspiring Call, Taunt from the Rampart, Destiny Spinner. More cards are new entries |
| F3 | done | `forbids.js`: "can't attack / block / cast / gain life / draw" rules in one place, as marks, statics on permanents (`fx.cant52`) or timed game rules; asked by canAttack, canBlock, castMode, lifeGain, draw |
| F4 | done | `costs.js`: the cost parts as a table (same order and answers as before); `Game.whyCantActivate` and a "Can't be used now" list in the card details window |
| F5 | done (7d) | Layer 7d: switching power and toughness after every other change (layers.js `switchPT`), "switch target creature's power and toughness until end of turn" read (Twisted Image). Text-changing (layer 3) and general dependencies still unsupported: no top-3,500 card needs them |
| F6 | done | 616.1 order as tiers in replacements.js (self, control, copy, the rest); no outcome change |
| F7 | done | "Whenever one or more creatures you control deal combat damage" triggers once (Professional Face-Breaker, Grim Hireling, Grazilaxx…); "one or more … with power / mana value N or less enter" now matches (Welcoming Vampire, Enduring Innocence, Tocasia's Welcome never triggered before) |
| F8 | already there | last-known information is kept for every zone change made while resolving and for leaving the battlefield (Phase 2D-1) |
| F9 | listed | Mindslaver-style turn control and Shahrazad subgames added to UNSUPPORTED_MECHANICS.md (no top-3,500 card) |
| F10 | done (small) | the log already had filters, a player filter and search; added "Main events" (hides minor lines) |
| F11 | done | `pilots.js`: combat moods and style knobs as one documented table (the exact old values); a pilot's own profile via `Agent.profile` |
| F12 | done | a knob given as [min, max] is drawn once per game and seat from the seed |
| F13 | done | `aihints.js`: sacrifice-first and discard-first hints (Bloodghast, Reassembling Skeleton, the Incarnations, reanimation targets…), from rules 52 |
| F14 | done | registry kinds give the AI their own worth (`aiWorth`) in effectValue, from rules 52 |
| F15 | already there | combat tricks, holding counterspells and flash timing were in ai.js (combatTrick, respond); no new knob |
| F16 | done | look-ahead risk weight (score = mean − risk × spread over hidden-card guesses), per pilot `laRisk` / `laSamples`; default 0, so unchanged |
| F17 | done | tutor plan beyond combos: a land when short with none in hand, a sweeper when the board could kill us, from rules 52 |
| F18 | done | land choice weights the missing color most cards in hand need, from rules 52 |
| F19 | already there | match.js sideboards between games against what the opponent showed |
| F20 | done | tools/tune.mjs prints a 95% interval for A's share and takes `profile` |
| F21 | done | `synergy.js`: tags from the card reading (counters, tokens, graveyard, sacrifice, lifegain, artifacts, spells); the draft AI favours cards that fit its picks |
| F22 | already there | 17lands set ratings in public/data/ratings |
| F23 | already there | cube drafts (limited.js cubePacker) |
| F24 | done | Momir Basic (rules 53, momir.js, ROADMAP 742): random creatures from the bundled card database with the game's seeded RNG, each saved with its card data in the replay; tests/momir.mjs |
| F25 | done | Tiny Leaders format: 50 cards, mana value 3 or less checked, 25 life, no commander damage; random decks and builder search respect the cap |
| F26 | done | Vanguard (rules 54, vanguard.js, ROADMAP 743): an avatar per seat in the command zone, hand and life modifiers, its abilities from the command zone (31 fully read avatars offered, the rest in UNSUPPORTED_MECHANICS.md), saved in the replay; tests/vanguard.mjs |
| F27 | done | the puzzle editor builds a board by clicks (puzzleedit.js, ROADMAP 744); files are checked by puzzles.js cleanPuzzle |
| F28 | already there | tables take up to 9 seats |
| F29, F30 | already there | campaign/story/Kingdoms; the tune tool |
| F31 | done | `tools/aikeepout.mjs` writes the misread cards (coverage report) to `aikeepout.js`; the draft AI scores them lower |
| F32 | person's choice | nothing to build |
| F33–F40 | open | a second look (2026-12-05), section F below; ROADMAP 745–752 |
| F41–F1142 | checklist | FORGE-CHECKLIST.md: every entry in Forge's lists, each line checked (card evidence for rules lines, by hand for AI, modes, data and layouts); FORGE-CARDS.md cross-checks our 455 misread and partly read cards with Forge's card scripts; FORGE-AI.md studies its 159 per-effect AI classes (24 lessons). ROADMAP 753, 758–770 |

## 2. Improvement list

Size: S (a session), M (a few sessions), L (a batch of its own). "Rules" says whether it changes game outcomes.

### A. Engine structure

| # | Idea from Forge | What we would build | Where | Size | Rules |
|---|---|---|---|---|---|
| F1 | One effect class per effect kind (`ApiType` → effect + matching AI class) | An **effect registry**: each effect kind registers `resolve`, `describe`, `aiWorth` and its test name in one table, replacing the 266-branch `switch` in resolve.js. Golden games must stay byte-identical | resolve.js, effects.js, ai.js | L | no (refactor) |
| F2 | Hand-written card scripts for every card | **Card overrides as data**: a JSON file of per-card readings built from our registry's effect kinds, used only where the Oracle reader is wrong or partial (the 65 incorrect, 390 partial, 51 restriction cards first). Checked by carddata.js, listed in coverage.mjs as "override". Replaces new hand-coded JS like cards50/51.js | new `public/data/overrides.json`, effects.js, coverage.mjs | L | yes |
| F3 | Static abilities as named modes (can't attack/block/target/sacrifice/draw/gain life/be countered, must attack/block) | One query, `g.forbids(mode, ctx)`, that every check goes through, so a new "can't" card needs one reading, not a new check in each module | rules.js, combat.js, mana.js, zones.js | M | yes (cards that are missed today start working) |
| F4 | Cost parts as objects with a payment decision (tap, sacrifice, discard, exile, remove/put counters, exert, collect evidence, forage, behold, pay energy) | A cost-part table: each part has `canPay`, `choices`, `pay`, `aiPick`. Human prompts and AI share it, so new costs need one entry | mana.js, human.js, ai.js | M | yes for newly read costs |
| F5 | Changes recorded on the object as timestamped layer entries; base card never mutated | Finish rule 613 this way: P/T sublayers 7c/7d by timestamp, text-changing (layer 3) and a dependency graph with cycle detection (613.8). Already the top open gaps in UNSUPPORTED_MECHANICS.md | layers.js | L | yes |
| F6 | Replacement results "not replaced / updated / prevented" and replacement order buckets | Audit replacements.js so every handler returns one of three results and 616.1's order (self-replacement, control, copy, then the rest) is a table, not code order. Mostly a check; batch 4 did much of it | replacements.js | S | only if a bug is found |
| F7 | Separate "once" trigger kinds for batched events (damage done once, one or more cards change zones) | Check every "whenever one or more" family against triggers.js line 288 (combat damage to several players, mill, discard, tokens created, counters added) with a rules.mjs test each | triggers.js, tests/rules.mjs | S | if wrong |
| F8 | Per-zone last-known snapshots, also for objects leaving the graveyard and for "ceases to exist" | Extend `o.lki` (zones.js) beyond the battlefield: graveyard→exile (delve, escape costs), and tokens leaving, so leaves triggers on other objects see the right values | zones.js | S | yes |
| F9 | Subgame effect (Shahrazad) and turn control (Mindslaver) | Check both are listed in UNSUPPORTED_MECHANICS.md; Mindslaver-style control fits human.js's recorded answers | engine.js, human.js | M | yes |
| F10 | Typed game events with one bus; log entries with a type and a verbosity level | A typed event stream (`g.emit(type, data)`) that the log, sounds, animations, the tests' recorder and triggers all read; a log filter (combat / spells / life / everything) in the UI | engine.js, ui.js, fx.js, tests/scenario.mjs | M | no |

### B. AI

| # | Idea from Forge | What we would build | Where | Size | Rules |
|---|---|---|---|---|---|
| F11 | AI profile files (~350 documented knobs; Cautious / Default / Reckless / Hard) | **Pilot profiles as data**: each style in STYLES becomes a JSON profile of our own knobs (mulligan threshold, chance to attack into a trade, hold tricks until blocks, lowest mana value worth countering, chump to save a planeswalker, danger threshold). A profile is saved in the game setup so replays stay exact | ai.js, combatai.js, new `public/data/pilots/` | M | no for existing styles (values match today's), yes for new ones |
| F12 | Knobs given as ranges, picked per game | A min–max range per knob, drawn from the game's seeded RNG at the start, so the same pilot plays less predictably but replays exactly | ai.js | S | gated |
| F13 | Card-level AI hints (good to sacrifice, play in first main, needs a condition before casting, good to discard, wants equipment/auras, effect doesn't stack, keep out of AI decks) | **Our own hint file** keyed by card name with our own hint names, read by `Agent.value` and the sacrifice/discard choosers. Start with the cards ai-evaluator finds mis-played | new `public/data/aihints.json`, ai.js | M | AI only, gated by rules version |
| F14 | One AI class per effect kind (when to cast, which target) | With F1: each registered effect gets an `aiWorth(g, p, targets)` used in sequencing, instead of one general board value. Removal, burn, draw, counters, tokens and tutors first | ai.js, F1 registry | L | yes |
| F15 | Flash and combat-trick timing knobs (ambush blockers, hold tricks until blockers are declared, flash in end of turn) | Check combatai.js for each case with tests/ai.mjs boards; add the missing ones | combatai.js, tests/ai.mjs | M | yes |
| F16 | Flat Monte Carlo search with a time budget, risk weight and "hold mana" weight | An optional deeper search for the cEDH/hardest pilot on top of lookahead.js: a few seeded random rollouts per candidate play, scored with the existing board evaluation, with a time budget. Seeded, so replays are exact; off for casual brackets | lookahead.js | L | gated |
| F17 | Strategy plans (ramp plan, tutor plan, storm solver, loop runner) with guard classes and a veto log | A **tutor planner** (what to fetch given hand and board: missing combo piece, answer, land) and a **storm counter** (can I chain enough spells this turn), plus a visible "why the AI passed" log from `Agent.refused` | combos.js, ai.js, ui.js | M | yes |
| F18 | Land planner | Land choice by need: shock lands untapped only when the mana is used, fetch timing, holding a land for after combat when it gives information, playing the colour the hand needs | ai.js | S | yes |
| F19 | Sideboard advisor between match games | In best-of-three matches, the AI swaps cards against what it saw (graveyard hate vs graveyard decks, artifact removal vs artifacts) | match.js, limited.js | M | yes |
| F20 | Simulation tournaments from the command line | `tools/sim.mjs`: play N seeded games between two profiles or decks and print win rates with error bars, for tuning F11–F18 (extends tools/tune.mjs) | tools/ | S | no |

### C. Deckbuilding and drafts

| # | Idea from Forge | What we would build | Where | Size | Rules |
|---|---|---|---|---|---|
| F21 | Per-card deck hints (what the card wants and what it provides: counters, graveyard, tokens, a creature type) | Synergy tags derived from our own card reading (effects.js already knows "puts +1/+1 counters", "creates tokens") so builder.js and the draft AI pick cards that work together | builder.js, limited.js | M | no |
| F22 | Draft pick rankings per set and per cube | Use tools/ratings_17lands.py data plus our own self-play results (learn.js) as pick order where no rating exists | limited.js | M | no |
| F23 | ~150 cube lists | A cube draft option: the person loads a cube list (plain text), drafts against AI; ship only cube lists we make ourselves | limited.js, decks.js | M | no |

### D. Game modes

| # | Idea from Forge | What we would build | Size |
|---|---|---|---|
| F24 | Momir Basic | Each player has a basic-land deck and pays X, discards a card: a random creature with mana value X is created as a token (once per turn, sorcery speed). Uses the bundled card database | M |
| F25 | Tiny Leaders and other casual Commander variants | Format entries in formats.js (deck size 50, mana value ≤ 3, 25 life) | S |
| F26 | Vanguard | Avatar cards change starting hand size and life; Scryfall has them | M |
| F27 | File-based puzzle collection, many puzzles | Ours is already JSON (puzzles.js). Add a **puzzle editor** (build the board by clicks, save the file) and more built-in puzzles written by us | M |
| F28 | Up to 8 players | Check how many seats the table, online rooms and the layout handle; raise the limit if the engine allows it | M |
| F29 | Map-based single-player adventure | Already covered by campaign, story and Kingdoms; no item | — |

### E. Testing

| # | Idea from Forge | What we would build | Size |
|---|---|---|---|
| F30 | Sim mode for headless AI matches | Covered by F20 | — |
| F31 | Card hints flagging cards the AI can't use ("keep out of AI decks") | A list built automatically from coverage.mjs: cards partial or incorrect are kept out of AI-built decks until fixed, shown in the builder | S |
| F32 | Differential check against another engine | **Optional, private:** when a rules question is unclear, the person may set up the board in their own Forge install and compare. Never automated into CI, nothing from Forge saved in the repo | — |

### F. A second look (2026-12-05)

Checked against the code first: Planechase, Archenemy, Oathbreaker, Brawl, Two-Headed Giant, the monarch, initiative,
day/night, Attractions, undo, the mulligan AI, translations, rejoining online seats, unlocks, a goldfish tester and the AI
protecting its own spells (ai.js protectResponse, shieldResponse) are already here. These are not:

| # | Forge has | Our version | Where | Size | Changes outcomes? |
|---|---|---|---|---|---|
| F33 | A developer mode during a game (put any card in any zone, set life, add mana, take a turn) | A **test mode** for a live game: add a card to a zone, set life and counters, add mana, from a menu. Every change is recorded in the game setup as a test action, so the replay plays it back; the game is marked "test game" and earns no unlocks | main.js, ui.js, engine.js, replaydata.js | M | only in test games (recorded) |
| F34 | Puzzle files with a goal used as regression tests | **Puzzles as AI tests**: a puzzle with a goal ("win this turn", "survive") can be run by an AI pilot; `tests/puzzles-ai.mjs` runs the built-in and test puzzles and reports which the AI solves. Boards made in the puzzle editor become tests/ai.mjs cases | puzzles.js, tests/ | M | no |
| F35 | Random decks built from which cards appear together in real decklists | **Commander decks from real lists**: count which cards appear together in the EDHTop16 lists we already fetch and the built-in decks (our own counts, saved as data); random and AI-built Commander decks fill from cards that go with the commander and with each other, then curve and lands as today | scryfall.js, cedhdata.js, builder.js, new public/data file | M | no (deck building only; the deck is in the setup) |
| F36 | Each set's real pack (slot rules, wildcard slot, land slot, foils, bonus sheets) | **Real booster packs**: a pack layout per set era (draft boosters, set boosters, play boosters) from Scryfall's own fields (rarity, booster flag, promo types), replacing the one generic layout in limited.js makePack; the generic pack stays for old replays and cubes | limited.js, sets.js | M | yes for drafts (gated; the packs are in the setup) |
| F37 | A limited deckbuilder that picks two colors by pick strength, aims for a curve and sets lands by the curve, with rules for a splash | Compare with `buildLimited`: color pair by pool strength, a curve target, land count from the curve (16–18), a splash only with fixing; measured with tools/tune.mjs over seeded drafts | limited.js | S | AI decks only (gated) |
| F38 | AI card memory (cards it has seen revealed, cards held for a planned turn) | The AI remembers only what was really revealed to it (tutors that reveal, hand reveals, cards returned to a hand, cards looked at) and uses it in its plans; tests/hidden.mjs keeps it from reading anything else | ai.js, engine.js | M | yes (gated) |
| F39 | Predicting which own permanents are about to die (combat, sweepers, removal on the stack) and using their abilities first | Widen what exists (sacrifice before a board wipe, protectResponse): activate a doomed permanent's abilities in response (sacrifice for value, tap for mana, loot), and block with creatures that die anyway | ai.js, combatai.js | S | yes (gated) |
| F40 | A list of every keyword and mechanic it supports | **A mechanics checklist**: compare the list of rules terms Forge supports (the terms only, which are the Comprehensive Rules' words) with COMPLETE_MECHANICS_AUDIT.md and add any mechanic we have not listed; nothing else taken | tools/mechanics-inventory.mjs, the audit files | S | no |

Not taken: Quest mode's shop and card economy (no shop or currency, CLAUDE.md), Adventure mode's art, maps and names.
Suggested order: F33, F34, F35 first (testing and AI gain most), then F40 (cheap), F39, F38, F37, F36.

## 3. Suggested order

1. **F1 registry** (no outcome change, makes F2, F3, F4 and F14 small).
2. **F2 overrides** on the 65 incorrect and 51 restriction cards (biggest gain in correctness per session).
3. **F5** the rest of the layer system (the open gap Forge handles and we don't).
4. **F11 + F12 + F20** pilot profiles with ranges and a sim tool to measure them.
5. **F13, F14, F17** card hints, per-effect AI and the tutor/storm planner.
6. **F3, F4, F7, F8** rules clean-ups found by comparing designs.
7. Modes and drafts (F21–F28) as wanted.
