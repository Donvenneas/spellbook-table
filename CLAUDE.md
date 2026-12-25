# Spellbook Table

A Magic: The Gathering table where AI pilots play Commander (and other formats) against each other or against people.
Plain JavaScript ES modules in the browser, no build step and no npm packages. User docs: `README.md`. Work list and
history of every feature: `ROADMAP.md` (read its "Rules for every session" and the round you are working on).
Open fix list from the 1.31.0 audit: `AUDIT-ROADMAP.md` (items 197 to 218; `node tests/audit-probes.mjs` reproduces them).
Open work list for the look, interface and accessibility: `DESIGN-ROADMAP.md` (items 220 to 380; read its "Rules for every session" first).
Mechanics audit (2026-11-24): `COMPLETE_MECHANICS_AUDIT.md` (every mechanic with its status; rebuild the table with `node tools/mechanics-inventory.mjs`), `MECHANIC_IMPLEMENTATION_ROADMAP.md` (batches by rules version; the next task is at its end), `MECHANIC_TEST_MATRIX.md`, `UNSUPPORTED_MECHANICS.md`, `CHANGELOG_MECHANICS.md`; update all five after each batch.
Improvement hunt (Round 10): `IMPROVE-ROADMAP.md` plans hunts H0 to H10 with the project agents and plugins; its findings are numbered from 500.
Polish round (Round 11, 2026-12-06): `POLISH-ROADMAP.md` lists 1,006 items (1001 to 2006) for sound, music, card effects, art, zone viewers, menus, AI pilots and offline mode, in four phases; read its "Rules for every session" first.
Online-table study (Round 12, 2026-12-24): `MANAFOLD-STUDY.md` lists items 2101 to 2403, all built in 1.107.0-1.110.0 (ideas only, nothing copied). Modules: handread.js, tablerules.js, opening12.js (deals and the d20 roll, saved as `start12`), dice12.js, table12.js, deckpick.js, look12.js, records12.js, cmddraft.js, tableview12.js; third study (1.109.0): wizard13.js, tune13.js, deckread13.js, deckwiz13.js (Deck Wizard and deck page), lobby13.js, tables13.js (Find a table), share13.js; fourth study (1.110.0): touch14.js, host14.js, hostsheet14.js, shelves14.js, looks14.js, play14.js, help14.js, extras14.js; tests in `tests/tablehelp.mjs`. A friend taking over an AI seat mid-game is saved as `joins`.
3D table (Round 13, 1.111.0): `table3d.js` (the scene, bound to each TableView; the page stays the layout, click and screen-reader layer, and `#table` gets the same camera as a `matrix3d`), `gl3.js` (matrices, meshes, textures, targets), `shaders3.js`, `fx3.js` (particles and effect recipes, no WebGL), `sound3.js` (all sounds, made by code; `Sound` in ui.js hands over to it), `dice3.js` (solid dice). `HALLS` in table3d.js holds each skin's materials. A new table animation goes in table3d.js as well as in the flat table (ui.js, fx.js). Styles that apply only in 3D start with `body.three`.
Graphics overhaul (Round 14, 1.112.0): `GRAPHICS.md` holds the audit, design, benchmark and limits. `stage3.js` (cues from game events and state; read-only, never awaited), `director3.js` (chooses picture, sound and camera), `cardlook3.js` (school and kind of a card), `spells3.js`, `creatures3.js` (recipes), `arenas3.js` (battlefields, with their GLSL), `menu3.js` (start menu scene). New effects go there, never into the engine.
11-phase program (Round 15, from 2026-12-24): `PROGRAM-LOG.md` is the central log (read "Where it stands" to resume), one report per phase in `program/`. `inspect3.js` is the 3D card inspector; `reel3.js` queues the big moments of the 3D table by importance. Audio (Phase 3): `mixer3.js` (faders), `score3.js` (music as notes), `music.js` (plays it), `sound3.js`, `soundworker3.js`. Interface (Phase 4): `screens16.js` (Settings sections and search, Find anything), `blockplan.js` (block planner, partner of `attackplan.js`). AI (Phase 5): `AI.md` explains the pilots; `aiskill.js` holds the levels (`LEVELS`, saved as `seat.skill`) and personalities (`PERSONAS`); new AI behaviour is gated by `agent.skill` or a rules version. Multiplayer (Phase 6): `MULTIPLAYER.md` explains it; `seatlink.js` is the friend's side of the wire, `sync16.js` the fingerprints of each turn; `/api/room/` changes go in all three servers, in `tests/roomserver.mjs` and in `tests/roomproto.mjs`. A shader that uses `GROUND` or `VISTA` must go through `forArena` and `prepare`: with every battlefield in one shader Direct3D froze the page for ten seconds and more.
Studio view (2026-12-06): `studio/MASTER_PROJECT_STATUS.md` is the dashboard (roles, reviewers, P0–P3 ranking, sprint plan); `studio/` indexes the lists above rather than copying them. Log each cycle in `studio/AGENT_WORK_LOG.md`.

## Layout

- `public/` — the game. Key modules in `public/js/`:
  - `engine.js` (`Game`: turns, stack, casting, formats) with its sections in `combat.js`, `mana.js`, `resolve.js`, `zones.js`, `triggers.js` (functions taking the game as `g`; Game keeps one-line methods), `loops.js` (loops of triggers, rules 10), `comboplay.js` (combos played out with the real cards, rules 11), `replacements.js` (replacement and prevention effects, rules 14), `stack.js` (stack objects and the priority loop, rules 15), `layers.js` (abilities taken away by Blood Moon, Humility and Auras, rule 613, rules 40), `effects.js` (card text → effects), `rules.js`, `invariants.js` (rules checker used by the self-test)
  - `ai.js` (`Agent`, play styles), `combatai.js`, `lookahead.js` (main-phase look-ahead on a copied game), `combos.js` (Commander Spellbook), `learn.js` (per-deck learning)
  - `main.js` (setup screen and table UI), `windows.js` (Help, What's new, Storage, images), `cores.js` (games on every core), `prefs.js`, `ui.js`, `human.js` (human seat prompts), `remote.js` / `net.js` (online seats)
  - `decks.js`, `scryfall.js`, `formats.js`, `limited.js`, `builder.js`, `presets.js` (built-in cEDH decks)
  - `selftest.js` + `selftest.html` — endpoint checks, 50 fast games, a 20-game rules check, 6 look-ahead games (replayed), a determinism check (3 seeds replayed in the opposite order), 10 Kingdoms games
- `launcher/SpellbookTable.cs` — the `.exe` (window, tray icon, local server). Rebuild with `powershell -ExecutionPolicy Bypass -File launcher\build.ps1`.
- `server.ps1` (start.bat) and `server.py` (Mac/Linux) — the same local server. **When an endpoint changes, change all three servers** (the .exe, server.ps1, server.py).
- `public/cards/` — the card database shipped in the zip (`node tools/bundle-cards.mjs`: every card, every printing of every set, the set list with checks against Scryfall's counts, readout.txt; not in git). bulk.js `importBundled` / `importBundledPrints` save it at the first start; `cards.html` (cardlist.js) lists every set and card.
- `cache/` — bundled Comprehensive Rules. `data/` — private browser profile, deck library, image cache. **Never read for sharing, commit or ship `data/`.**

## Hard rules

- Never use or launch Microsoft Edge.
- Free only: no paid services, sign-ups, analytics or trackers. Never get around a site's bot protection.
- No personal information in any file: no user names, emails, computer names, home paths or IP addresses.
- No shop, currency or paywalls; unlocks are earned by playing.
- Build our own versions: never copy code, art or names from MTG Arena, Moxgate or Forge (Forge is GPL; ideas only).
- Replays must stay exact: anything that changes game outcomes is saved in the game setup/replay.

## Claude Code setup

- `.claude/settings.json` runs `.claude/hooks/guard.mjs` before every tool call: it blocks reading or editing `data/` and any command that launches Microsoft Edge.
- Subagents in `.claude/agents/`: `rules-judge` (read-only review of engine changes against `cache/MagicCompRules.txt` and replay gating), `card-fixer` (the card-fix workflow, a test per card), `release-guard` (the "After each finished change" checklist; doesn't commit), `fuzz-triager` (extra fuzz games, shrinks failures into `known` tests and AUDIT-ROADMAP items), `design-worker` (one DESIGN-ROADMAP item, checked with uitest, guards and screen sizes), `ai-evaluator` (read-only: seeded AI games, bad plays proposed as `tests/ai.mjs` cases), `coverage-auditor` (read-only: checks that cards counted "full" really play as printed), `security-auditor` (read-only: servers, online seats, untrusted data).
- **Subagents only on request:** do not start any subagent (the ones above or built-in ones) unless the user asks for one by name in this session. Do the work inline instead. `.claude/settings.local.json` may also deny the `Agent` tool outright; that is the user's on/off switch, so never edit it.

## Testing

Every CI Node suite at once: `node tests/all.mjs [name filter]` (about a minute; the list comes from the workflow file). The browser pages in Chrome and Firefox at once: `node tests/pages.mjs` (needs a running server).

Use the `test-spellbook-table` project skill (`.claude/skills/test-spellbook-table/SKILL.md`). In short: run
`Spellbook Table.exe --no-window`, open http://localhost:8777/selftest.html?run in the browser pane, make sure every check
passes with 0 simulator errors, and stop every `Spellbook Table` and `cloudflared` process you started.

Card readings: `node tests/cards.mjs` (CI runs it too) compares how the effects parser reads 3,500 saved cards with `tests/card-readings.json`; when a change to effects.js is meant to change readings, accept them with `node tests/cards.mjs --update` (and `--fetch` for a fresh card snapshot).

Card coverage: `node tests/coverage.mjs --report tests/card-coverage.md` sorts the 3,500 snapshot cards into full, partial, restriction (an unread restriction makes the card stronger than printed), unhandled (the reader produces an effect or field no engine module uses) and unsupported, and writes the report, most-played first. Pick the next card fixes from it.

Golden games: `node tests/golden.mjs` (CI runs it too; `--part k/n` plays one part, so run 12 parts at once to save time) plays 18 AI games under rules 4, 5 and 6 and compares results and log hashes with `tests/golden-games.json`. A rules 4 or 5 difference breaks old replays (1.19.0 and earlier): gate new behaviour behind `this.rules >= 6` (or a new RULES version). Accept a deliberate change with `--update`.

Reusable mechanics: `node tests/mechanics.mjs [name filter]` (CI runs it too) checks the Phase 2D mechanics at rules 25 (audit/phase-2d): conditions on results, last-known information, costs and casting, intervening-if, target words, spend restrictions, permissions, X values, optional costs, granted triggers, replacements and keywords, each with its rules 24 check.

Repairs: `node tests/repairs.mjs [name filter]` (CI runs it too) checks the Phase 2E repairs at rules 26 (audit/phase-2e): "activate only once each turn", exchanges of control, punisher choices, search words, mana of any type, counterspell riders, copies of a chosen target, token abilities in quotes, granted dies triggers, end of combat, attack limits, each with its rules 25 check. `tests/known-defects.json` lists verified defects the coverage checks can't see (coverage.mjs keeps those cards "incorrect").

Completions: `node tests/completions.mjs [name filter]` (CI runs it too) checks the Phase 2F completions at rules 27 (audit/phase-2f): follow-up sentences ("those creatures gain …", "untap it", delayed end-step actions), second cast triggers, channel discounts, counterspell destinations, the Enduring cycle, chosen colors and creature types, conditional mana, kicked "instead", each with its rules 26 check where a reading changed. `audit/phase-2f/tools/completion.mjs` rebuilds the per-card CSV from a `coverage.mjs --json` file.

Card and interaction tests: `node tests/interactions.mjs [name filter]` (CI runs it too) builds small boards from card names (`tests/scenario.mjs`) and checks one card or interaction each. Every card fix gets a test here. Card data the snapshots lack goes in `tests/interaction-cards.json` via `node tests/fetch-interaction-cards.mjs "Card Name"`.

Online game: `node tests/online.mjs "<path to chrome.exe>"` (not in CI; needs a running server) plays a puzzle turn between a host page and a friend's join link in headless Chrome (`startPuzzle(pz, { seatStyles })`, `ctTest.room()`): hidden cards, answers reaching the host, the friend's page matching the engine.

Fuzz games: `node tests/fuzz.mjs` (CI runs it too; `--games 60 --seed 7000` for more) plays random decks with one seat answering every prompt at random, under the rules watcher.

Replays: `node tests/replay.mjs` (CI runs it too) saves a game as a replay and loads it again after Scryfall data, Commander Spellbook answers and other games have changed, checks the card hashes, and loads a pre-1.24 replay. Replays (format 7, `replaydata.js`) keep their own card data and Spellbook combos; each Game has its own combo book (`opts.spellbook`), never a shared list.

Loops: `node tests/loops.mjs` (CI runs it too) checks the loop watcher (`loops.js`, rules 10): endless mandatory loops are a draw, loops that end by themselves run to the end, "you may" loops are their controller's choice, priority and APNAP order are kept, and a long chain doesn't block the page.

Attacks: `node tests/attacks.mjs [name filter]` (CI runs it too) checks a person's attack declarations (1.65.0, `attackplan.js` and `HumanAgent.declareAttackers`): split attacks on several opponents, the planner's one recorded answer (`{ d: { attack } }`, checked against the rules on replay), eligibility with reasons, per-target rules (taxes, planeswalkers, Sandwurm Convergence), the "Send selected to …" buttons online seats use, and that the old button numbers (replays before 1.65.0) are unchanged.

Loop runner: `node tests/looprun.mjs [name filter]` (CI runs it too) checks the loop shortcut's exact counts (`looprun.js` `runLoopBlock`, `HumanAgent.runLoop`) with real cards: 1, 10 and 50 repetitions with the state after each, a custom count, running out, the game ending, pause and resume, a stop by hand recorded as `{ stop }` and replayed, choices asked each repetition, and the preview on a copied game leaving the real one untouched.

Combos: `node tests/combos.mjs` (CI runs it too) checks that combos are played out with the real cards at rules 11 (life events and triggers, the damage system with prevention and lifelink, real combat with blockers and Fog, mills through `Game.move`), that every built-in and Commander Spellbook combo has a status and a reason (`combos.js` `comboPlay`, `readSpellbook`), and that rules 10 keeps the old combo shortcut for replays. A combo the engine can't play out is marked partial or unsupported, never granted its result.

Mana: `node tests/mana.mjs` (CI runs it too) checks Phyrexian ({B/P}: color or 2 life), hybrid and two-brid ({2/W}: color or {2}) payments at rules 12 with real cards (Dismember, Gitaxian Probe, Phyrexian Metamorph, Kitchen Finks, Spectral Procession, Reaper King): `parseCost` tags the symbols, `mana.js` `planTagged` tries every way of paying before anything is paid, and `Game.withPhyrexianChoice` asks the AI or the person how many symbols to pay with life.

Replacements: `node tests/replacements.mjs` (CI runs it too) checks replacement effects at rules 14 (`replacements.js`): zone changes (Rest in Peace, Dauthi Voidwalker, Blightsteel), draws (Alhammarret's Archive, Notion Thief, Underrealm Lich), prevention (Glacial Chasm), entering tapped (Authority of the Consuls) and tokens (Anointed Procession, Xorn). Self-replacements go first, then the affected player orders the rest (a person is asked where the event is async), each applies once per event, replaced events don't trigger, and unread replacement text is reported once a game, never approximated.

Stack: `node tests/stack.mjs` (CI runs it too) checks the stack and priority at rules 15 (`stack.js`) with scripted priority answers on real cards: who is asked, in what order and with how many passes, what is on the stack at that moment, last in first out, more than eight responses, counterspells (and uncounterable spells, Stifle on abilities and triggers), abilities outliving their source, triggers put on the stack together in APNAP order, targets checked while casting and on resolution, mana abilities off the stack, and state-based actions and triggers before priority after each resolution.

Abilities: `node tests/abilities.mjs` (CI runs it too) checks card abilities at rules 16 with real cards: combat keywords (flying/reach, deathtouch with trample, first and double strike, evasion), protection (Game.protectedFrom: targeting, blocking, damage, Auras and Equipment), hexproof, shroud and ward, prowess on the stack, enters/dies/leaves/upkeep triggers, sacrifice, mana and equip abilities, cost reduction and anthems, replacement effects, mana conditions, Cavern by hand, and the cost keywords (delve, affinity, convoke, kicker, cycling, unearth, escape, flashback, suspend, adventure, regeneration), with rules 15 checks where behaviour changed. Card coverage also lists ability types, keywords and misread cards (MISREAD in coverage.mjs).

Card data: `node tests/carddata.mjs` (CI runs it too; `--report tests/card-data.md` rewrites the data diagnostics) checks the card data pipeline (Phase 2N) with real Scryfall cards (`tests/carddata-cards.json`), a scripted fetch and an all-or-nothing IndexedDB stand-in: identity (Scryfall id, oracle id, printings, game instances), `carddata.js` `check` refusing damaged records, `scryfall.js` `sf` (Retry-After, 5xx, time limit, offline state, shared requests, answers that are not card data), `fetchCollection` (cache first, aliases, saved copies kept when a refresh fails), every face layout and its pictures, `bulk.js` updates (unchanged file not downloaded, interrupted or cut-off downloads, damaged or duplicate cards, a failed save), offline deck loading and a game, replays, search and untrusted text. Scryfall data is untrusted: check it with `carddata.js` before it is used or saved.

Rules validation: `node tests/rules.mjs` (CI runs it too; `--report tests/rules-report.md` rewrites the table) plays small boards of real cards and checks the sequence of events, not only the end state, with the recorder in `tests/scenario.mjs` (`record(g)`: casts, stack pushes and pops with whether each left from the top, zone changes, damage with its combat flag, life, state-based action passes; `inOrder`, `evText`). Each test has an id, the rules it checks, the files and a severity; a reproduced deviation left for later is a `known` test (reported, not a failure, and it says FIXED once the engine gets it right). Rules 20 (Phase 2O): `Game.cast` and `canCast` keep casting timing (`mana.js` `timingRefuses`); the AI plans with `castMode`, which stays timing-free, so its games are unchanged.

Saved data: `node tests/storage.mjs` (CI runs it too) checks `util.js` `store` with damaged, wrong-typed, blocked and full storage (a failed write keeps the last saved value and is reported with a `ct-store` event, shown once by main.js), `replaydata.js` `replayShapeProblem` and `checkReplay`, and decklists that are empty, nonsense or full of unknown cards. The deck library is written to `<name>.txt.tmp` and swapped in on all three servers (`tests/servers.mjs` checks it).

Browsers: `node tests/browsers.mjs chrome|firefox "<path to the browser>"` (not in CI; needs a running server) runs selftest.html and uitest.html headless in an installed Chrome or Firefox with a throwaway profile, using only Node (DevTools protocol / WebDriver BiDi). Never Edge. Performance: `node --expose-gc tests/perf.mjs` prints a large board, AI decision times and memory over 50 games (numbers for reports, not pass/fail). Fuzz failures are saved to `tests/fuzz-failures/` (ignored by git) and replayed with `node tests/fuzz.mjs --replay <file>`.

Multiplayer and Commander: `node tests/multiplayer.mjs` (CI runs it too) checks rules 18 with real cards and a fake room: turn and priority order with two and four players, APNAP triggers, players losing at the same time (a draw when nobody is left, `triggers.js` `loseTogether`), commander tax, the owner's zone choice and commander damage, a player leaving with objects on the stack (800.4a, `leaveGame18`), conceding (`Game.concede`, recorded as `{ c: seat }` in place of an answer), the disconnect rules (`net.js` `DROP_POLICIES`), what a seat's view holds (`snapshot`: no other hand, no library order, a revision number), stale and unoffered answers, combat damage steps, cleanup (514.3a) and the Commander deck checks.

AI decisions: `node tests/ai.mjs` (CI runs it too; `--report tests/ai-decisions.md` rewrites the decision table) checks rules 19 AI choices on known boards against the play a competent player would make, and that the choice is legal and carried out by the engine: mana and sequencing (the `avoid` colors passed to Game.cast), threats (`Agent.lethalKey`, `nextAttackOn`, `threatKind`, `doomed`), combat keywords, responses (`resolve.js` `cantBeCountered`), combos, multiplayer and commander damage, look-ahead isolation, hidden cards, refused plays (`Agent.refused`), a large board and the AI strengths.

AI levels: `node tests/aiskill.mjs` (CI runs it too) checks levels, personalities, the finishing attack and that saved numbers replay the same. Benchmark: `node tests/aibench.mjs levels|styles|ab` (not in CI) prints win rates, missed wins, unused mana, refused plays and times; under 100 games a difference below ten points is luck.

Hidden information: `node tests/hidden.mjs` (CI runs it too) asks every AI decision again with the opponents' hands and libraries scrambled and fails if one changes (an AI must never read hidden cards).

Online seats: `node tests/net.mjs` (CI runs it too) drives `RemoteUI.askLive` in `net.js` with a fake room: an answer naming an object, player or button that was not offered is treated as "cancel". Stress: `node tests/netstress.mjs [name filter]` (CI runs it too) plays whole online games on bad connections; `--real http://localhost:8777` plays one on a running server. Servers: `node tests/servers.mjs http://localhost:8777` (not in CI: it needs a running server) asks one server for its limits and refusals (body limit and 413, path checks, security policy header); run it against each of the three servers after an endpoint change.

Interface test: http://localhost:8777/uitest.html?run (CI runs it with `python tests/selftest_ci.py --page uitest.html`) opens the game page in a frame with `?uitest` (main.js hands over `window.ctTest`: the live game, view, puzzle starter; nothing is recorded) and uses it like a person: start menu windows, deck selection, builder search and draft restore, puzzle boards played by clicks (land, tapping, preview, double-faced cards, legal and illegal targets, stack and priority, life and log, picture fallback, Fewer animations, listeners, combat with simultaneous deaths, four players, six screen sizes, results), then AI turns, comparing the table with the engine after each. It puts back the settings it changes. The servers' `frame-ancestors 'self'` lets it frame the page.

Forge study: `node tests/forge.mjs` (CI runs it too) checks the ideas taken from studying Forge (FORGE-STUDY.md, rules 52; ideas only, nothing copied): the effect registry (`registry.js`), card overrides as data (`overrides.js`), "can't" rules (`forbids.js`), cost parts (`costs.js`), layer 7d, "whenever one or more" batches, pilot profiles (`pilots.js`), AI card hints (`aihints.js`; `node tools/aikeepout.mjs` regenerates `aikeepout.js` after a coverage report), synergy tags (`synergy.js`) and Tiny Leaders.

3D table: `node tests/three.mjs` (CI runs it too) checks what needs no graphics card: the WebGL camera puts points where the CSS puts them, effects are finite, bounded and end, every sound is finite, reaches its loudness and does not clip, dice land on the rolled number. uitest.html has a "3D table" check (cards drawn where they are clicked, Off restores the flat table); without a graphics card it reports "flat here".

Audio: `node tests/audio.mjs [name filter]` (CI runs it too) checks the score, the mixer, sound priority, the cache and the music's timing against a stand-in for Web Audio.

Screens: `node tests/uiaudit.mjs "<path to chrome.exe>" [folder] [screen] [sizes]` (not in CI; needs a running server) opens every screen at four sizes in both themes and measures contrast, names, text and target size and overflow.

3D events: `node tests/stage.mjs [name filter]` (CI runs it too) plays AI games with and without the 3D table's events, and with pictures that fail, and compares the logs. Benchmark: `node tests/bench3d.mjs "<path to chrome.exe>" http://localhost:8777 ultra,high,medium,low` (not in CI; needs a running server and a graphics card) prints milliseconds a frame.

Momir Basic: `node tests/momir.mjs` (CI runs it too) checks the Momir Basic format (rules 53, `momir.js`): the creature pool, the ability's cost, timing and once-each-turn limit, the AI's and a person's use, look-ahead copies without it, and replays: each random creature is saved with its card data in the setup (`setup.momir.picks`) and played back the same with a changed or missing card database.

Interface guards: `node tests/ids.mjs` (CI runs it too) fails when a script asks for an element id that no page has and no script creates, or a page uses an id twice. `node tests/csslint.mjs` (CI runs it too) counts `!important`, bare z-index numbers, literal colors outside `:root` and classes nothing mentions in `public/css/style.css` and `public/css/skins.css` (each with its own counts), and fails when a count is above `tests/csslint-baseline.json`; after removing some, lower the baseline with `--update`.

Skins: `public/css/skins.css` holds the skins (Display → Skin; `data-skin` on the root, `applySkin()` in main.js); how to make one is in `design/skins/README.md`. `node tests/skins-contrast.mjs` (CI runs it too) checks every skin's text tokens against its panels at 4.5:1. Skin art is drawn by `design/skins/tools/make-assets.mjs`.

Type check: `node tests/typecheck.mjs` (needs Node.js; CI runs it on every push). The baseline is empty now, and engine.js, effects.js and the engine's section modules must also pass `--strictNullChecks`. It fails on any type error not in
`tests/typecheck-baseline.txt`. Fix new errors rather than adding them to the baseline; after fixing old ones, shrink
the baseline with `node tests/typecheck.mjs --update`.

## After each finished change

1. Tick the item in `ROADMAP.md` with a one-line "Done:" note; update `README.md` where users need to know.
2. Bump `VERSION` for user-visible releases.
3. Rebuild the .exe if `launcher/` changed.
4. Run `powershell -ExecutionPolicy Bypass -File make-shareable-zip.ps1` (it refuses to build if personal details are found).
