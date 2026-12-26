# Project architecture

As of 1.97.0 (rules version 55), 2026-12-06. The authoritative layout list is in `CLAUDE.md` "Layout"; this file adds
how the parts depend on each other. Numbers are from `ls`/`du` on that date.

## Shape

- Plain JavaScript ES modules in the browser. No build step, no npm packages. 92 modules in `public/js` (3.0 MB).
- A small local server serves `public/` and a few endpoints (deck library, image cache, card bundle). Three versions that
  must stay identical in behaviour: `launcher/SpellbookTable.cs` (the .exe, with tray icon and window),
  `server.ps1` (start.bat), `server.py` (Mac/Linux).
- Online seats: the host's browser runs the one authoritative `Game`; friends connect through a free Cloudflare tunnel and
  only send answers to prompts (`net.js` host side, `remote.js` guest side). There is no separate game server.
- Card data from Scryfall (validated by `carddata.js`), bundled offline in `public/cards/` and saved to IndexedDB.

## Layers and dependencies

```
Pages:   index.html/play.html (main.js) · selftest.html · uitest.html · cards.html · coverage.html
           │
UI:      main.js (setup, table) · windows.js · dialogs.js · ui.js · fx/sound/music · human.js (person's prompts)
           │                                     │
Seats:   Agent (ai.js, combatai.js, lookahead.js, pilots.js)   HumanAgent (human.js)   RemoteUI (net.js)
           │   every seat answers the same prompts through the same Game API
Engine:  engine.js  Game ── combat.js · mana.js · resolve.js · zones.js · triggers.js · stack.js · loops.js
                         ── replacements.js · layers.js · comboplay.js · forbids.js · costs.js · invariants.js
           │
Cards:   effects.js (Oracle text → effects) · cards50.js/cards51.js (hand readings) · overrides.js · registry.js
           │
Data:    scryfall.js · bulk.js · carddata.js · decks.js · replaydata.js · util.js store
```

Rules that keep this sound:

1. **One rules engine.** AI, person and online seats all go through `Game`; none has its own rules. Since rules 20
   `Game.cast`/`canCast` enforce timing for every caller (AUDIT 200).
2. **Section modules take the game as `g`.** `Game` keeps one-line methods that call them, so the class stays the API.
3. **Replays are exact.** Every outcome-changing behaviour is gated by `RULES` (now 55: `g.rules >= N`). A replay
   stores its rules version, card data and Spellbook combos (format 7).
4. **Hidden information.** AI decisions are rechecked with opponents' hidden cards scrambled (`tests/hidden.mjs`).

## Weak points (details in `ARCHITECTURE_AUDIT.md`)

- `effects.js` (380 KB), `main.js` (304 KB) and `engine.js` (284 KB) are very large (AUDIT 217, ROADMAP 176 open).
- The card reader is regular expressions over Oracle text; ~2,445 snapshot cards are read and handled but not
  individually tested.
- Three server implementations must be kept in step by hand (`tests/servers.mjs` checks them one at a time).
