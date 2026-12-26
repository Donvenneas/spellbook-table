# Phase 6 report: multiplayer and networking

2026-12-25, version 1.118.0. How it works, with the diagram: `MULTIPLAYER.md`. Stress numbers: `program/phase-06-stress.md`.

## Audit

Already there and kept: the host runs the one game; a key per seat; views without hidden cards; answers checked against what was
offered; disconnect rules; time banks; conceding; spectators and a delayed stream view; undo requests; handing a seat or the whole
game to someone else; saving and resuming.

| Found | Now |
|---|---|
| An answer that the server or tunnel refused was lost; the friend saw nothing and the AI answered when time ran out | Sent again until the host has it |
| A delayed copy of an old answer could replace the good one | Each answer must name the waiting question; the first one stands |
| A lost move blocked the manual tabletop for good | Sent again with the same number |
| A second chat line within a second was dropped, and conceding travels as one | Tried again; the page says so if it never gets through |
| Friends read "connected" after the host's page had gone | They read how long it has been quiet |
| A request on a dead network could hang for minutes | 8 seconds, then again; at once when the page comes back |
| Restarting the local server ended the room | Opened again with the same links, views and questions |
| Two windows hosting took each other's room without a word | The first one says so |
| Nothing checked that a resumed game is the same game | A fingerprint at every turn |
| No limit on how often a friend's page may call | 30 a second for each seat |
| Unchanged views were sent again every 0.6 s | "Same". Saves nearly everything while someone is thinking, about 8% while the AIs play fast (17 KB a view, measured) |
| No history of the connections | In the Invite window |

## Defects found by the new tests

- `server.ps1` answered friends only when the host's page paused for 30 ms. With a busy host page, 2 answers got through in 25 seconds; now 99 in 14.
- `server.py` turned friends away when more than five connected at once, and had no cap on connections (the other two servers did).
- Eliminated players could offer deals, and the same deal could be offered without end (studio S-9).

## Tests

| Test | Result |
|---|---|
| Eight tables at once, 8% of messages and 8% of replies lost, up to 25 ms late, a quarter repeated | No answer lost; every page ended on the host's table; every game played back the same |
| The same with resending switched off (does the test notice?) | 74 answers lost, as expected |
| Forged and stolen messages, 180 to 369 a game | Nothing changed |
| Server restarted three times in a game | Same links, no answer lost |
| Conceding during combat, four tables | The game goes on and plays back the same |
| One table on each real server (.exe, server.ps1, server.py) | Passed |
| `tests/servers.mjs`, 25 checks on each server | 25 of 25 on all three |
| Two real Chrome pages, with a third of the friend's messages lost, a forgotten room and a reloaded host page | 13 of 13 |
| Node suites | 47 of 47 runs (36 suites), golden games unchanged |
| Interface page and self-test, Chrome and Firefox | 27 passed, 0 failed, 1 not run (it needs a friend; `online.mjs` covers it); 19 of 19 |

## Not tested, and limits

- Not through a real Cloudflare tunnel, between two computers or on a phone. Bad connections were simulated on one computer.
- `server.py` ran on Windows with Python 3.11, not on a Mac or Linux. The new CI steps have not run yet: nothing was pushed.
- The host can see everything, one room per running copy, and no matchmaking (that needs a paid or shared server).
- After the server restarts, internet links must be made and sent again: Cloudflare's free tunnel gives a new address.

## Handoff

- Files: new `seatlink.js`, `sync16.js`, `tests/netstress.mjs`, `tests/roomproto.mjs`, `tests/roomserver.mjs`, `MULTIPLAYER.md`; changed `net.js`, `remote.js`,
  `main.js`, the three servers, `play.html`, `style.css`, `tests/online.mjs`, `tests/servers.mjs`, the workflow.
- Kept: every message older pages send, saved games and replays without fingerprints, seat keys.
- Phase 7 (rules and cards) can use the fingerprints: a replay that plays differently after a rules change now names the turn.
