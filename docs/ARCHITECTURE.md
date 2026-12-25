# Technical architecture

Plain JavaScript modules in the browser, no build step and no packages. A small local server gives the page its files and a few services.

```
 the .exe / server.ps1 / server.py            one of three equal servers, on localhost only
        | files, /api/...
 index.html + main.js                         setup, table, windows
        |
 Seats:  Agent (ai.js)   HumanAgent (human.js)   RemoteUI (net.js) ---- a friend's page (remote.js)
        | every seat answers the same questions
 Game (engine.js)                             turns, stack, casting; sections combat, mana, resolve, zones, triggers, ...
        | reads
 effects.js -> cards65.js -> cards66.js       a card's text becomes effects
        |
 scryfall.js, bulk.js                         card data, checked before use

 Game --events--> ui.js (flat table)   table3d.js, director3.js (3D)   sound3.js, music.js
```

## Rules that hold it together

1. **One engine.** People, AI pilots and friends go through the same `Game`. Pictures and sound only listen to it.
2. **Replays are exact.** A change of outcome goes behind a new rules version (`RULES` in engine.js, now 66). Saved games keep theirs.
3. **The host decides.** A friend's page sends answers only. An answer that was not offered is refused, and hidden cards are never sent.
4. **Data from outside is untrusted**: cards, decks, backups, replays and friends' text are checked before they are used or shown.
5. **Three equal servers.** A change of an endpoint goes into all three.

## Server calls (this PC only)

| Call | For |
|---|---|
| `/api/library` | decks, `data\decks` |
| `/api/backups` | automatic backups, `data\backups` |
| `/api/fetch`, `/api/edhtop16` | deck sites on an allowlist |
| `/api/img`, `/api/imgcache` | card pictures and their limit |
| `/api/rules` | the Comprehensive Rules |
| `/api/update` | updates you start |
| `/api/room/...` | online seats; the only calls friends can reach |
| `/api/exit` | stop |

Calls that change something need a special header and are refused for other websites.

## Where things are kept

| What | Where |
|---|---|
| Settings, history, statistics, achievements, collection | browser storage, keys `ct.*` (`KEEP` and `SKIP` in `backup.js` list them all) |
| Card data | browser database, from `public/cards` at the first start |
| Decks, backups, pictures, browser profile | the `data` folder |

There is no database server. Every reader of saved data accepts what older versions wrote, checks it, and offers a repair.

More: `AI.md`, `MULTIPLAYER.md`, `GRAPHICS.md`, and `CLAUDE.md` for the full list of modules.
