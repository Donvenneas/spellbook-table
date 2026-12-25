# How online tables work

One person hosts. **Their page runs the one real game**; everybody else's page draws what it is sent and answers questions.
There is no central server, no account and no matchmaking (the project is free only), so nothing is ever compared between two
games: friends' pages cannot drift apart from each other.

```mermaid
flowchart LR
  subgraph Host's computer
    E[engine.js: the game] --> H[HumanAgent for each friend's seat]
    H <--> R[net.js: RemoteUI and Room]
    E -- snapshot for each seat --> R
    R <-- "localhost 8777, host only" --> S[(Local server<br/>one mailbox per seat)]
    A[(Autosave: seed, answers,<br/>seat keys, fingerprints)] <--> E
  end
  S <-- "8800-8820, join key" --> F1[Friend on the home network<br/>play.html, seatlink.js]
  S <-- port 8800-8820 --> C[Cloudflare tunnel<br/>free, optional]
  C <-- https --> F2[Friend elsewhere]
  C <-- https --> W[Watching, or the delayed stream view]
```

## Who does what

| Part | Job |
|---|---|
| `net.js` `Room` | Opens the room, sends views and questions, fetches answers and chat, keeps the connection history, opens the room again after a restart (`heal`) |
| `net.js` `RemoteUI` | Stands in for the action bar at a friend's seat: asks, waits, checks the answer against what was offered, records it, time limits, disconnect rules, conceding |
| `net.js` `snapshot(g, seat)` | What one seat may see: public things, its own hand. Never another hand, a library's cards or order, or a face-down card's name |
| Local server (`SpellbookTable.exe`, `server.ps1`, `server.py`) | One mailbox per seat: the last view, the waiting question, one answer. It checks keys and rates, and knows no rules |
| `seatlink.js` | The friend's side of the wire: looks, resends, waits after failures |
| `remote.js` | Draws the friend's page |
| `sync16.js` | Fingerprints of the table at every turn |

## Messages

| Call (`/api/room/…`) | Who | What it does |
|---|---|---|
| `view?have=N` | friend | The seat's view, or `"same": true` when it already has number N; the waiting question; seconds since the host's page last looked in |
| `answer` | friend | An answer. 409 unless it carries the id of the question that is waiting; the first one stands |
| `hello`, `deck`, `chat`, `undo` | friend | Name, deck for the lobby, chat (one a second; also deals, conceding, leaving), a request to undo |
| `open`, `close`, `info`, `rekey`, `state`, `ask`, `answer` (read), `status`, `deck` (read), `undoack`, `tunnel` | host's own page only | Everything else |

A friend's page looks every 0.6 s. The host's page looks for a waiting answer every 0.35 s and at the room every 1.5 s.

## When something goes wrong

| What happens | What the table does |
|---|---|
| A message is lost, or the tunnel answers with an error | The page sends the answer again until the question goes away |
| A message arrives twice, or late | Refused (409), or ignored because the first one counts |
| A friend's page is gone for 12 s | The table's rule: the AI plays, the game waits, or they concede after 5 or 15 minutes. The same link always gets the seat back |
| A friend's phone changes networks | Every call gives up after 8 s; the page looks again at once when it is shown or back online |
| The host's page is closed or asleep | Friends read "the host's page has been quiet for N s" |
| The host reloads or the browser crashes | Start menu → Resume: the game is played again from its record to the same step, compared with the fingerprints, and the room opens with the same links |
| The local server is restarted | The host's page notices, opens the room with the same keys and sends every view and question again. An internet link has to be made again |
| Another window opens its own room | This table says so, and the AI plays the friends' seats until Invite is opened again |
| A game played again differs from the first time | It is said at the turn it happens. The host's table is the one that counts, and friends see it |

## Security

- Each seat has its own key of 10 random characters (about 50 bits), compared in constant time. A key opens one seat only; "New link for someone else" replaces it.
- Only a page on the host's computer can make host calls; other websites' pages and other host names are refused.
- Each seat may make 30 calls a second, the spectators' link 300; 262,144 bytes a call; 64 connections at once, 10 seconds each.
- An answer can only pick something that was offered. Forged, damaged or misplaced ones do nothing.
- Friends' text is escaped before it is shown.

**Limits.** The host is trusted: their computer holds every hand, so a host who wants to cheat can. A join link is the key, so whoever has it has the seat.
A device that opens 64 idle connections over and over can keep friends out while it does so (never the host). Home-network links are plain http.
One room at a time per running copy of Spellbook Table.

## Tests

`tests/netstress.mjs` (whole games on bad connections, `program/phase-06-stress.md`), `tests/roomproto.mjs` (the same questions to every server),
`tests/servers.mjs`, `tests/net.mjs`, `tests/multiplayer.mjs`, and `tests/online.mjs` (two real browsers).
