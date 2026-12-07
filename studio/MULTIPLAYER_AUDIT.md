# Multiplayer audit

2026-12-06, version 1.97.0. Sources: `tests/multiplayer.mjs`, `tests/attacks.mjs`, `tests/net.mjs`, `net.js`,
`remote.js`, AUDIT-ROADMAP 199–204.

## How online play is built

The host's browser runs the one `Game`. Friends join through a free Cloudflare tunnel started by the local server and
only answer prompts; their answers are checked against what was offered (AUDIT 199, `tests/net.mjs`). A seat's view
(`snapshot`) holds no other hand, no library order and a revision number. There is no central game server and no
matchmaking service: that would need hosting, which the free-only rule excludes. Lobbies are rooms with invite links.

## Brief checklist

| Requirement | State | Evidence |
|---|---|---|
| Two-player and four-player games | works | multiplayer.mjs turn and priority order with 2 and 4 players |
| Attacks split across opponents, attack-all | works | attacks.mjs (planner, per-target taxes, planeswalkers, "Send selected to …") |
| Individual blocker assignment | works | uitest combat boards, abilities.mjs |
| Multiplayer targeting and APNAP triggers | works | multiplayer.mjs, stack.mjs |
| Elimination, simultaneous loss (draw) | works | multiplayer.mjs `loseTogether`, 800.4a `leaveGame18` |
| Commander damage, tax, zone choice | works | multiplayer.mjs |
| Concession | works | `Game.concede`, recorded as `{ c: seat }` |
| Reconnection | rules exist | `net.js` `DROP_POLICIES`; **not tested through a real tunnel** |
| State sync | snapshot with revision; stale answers refused | multiplayer.mjs, net.mjs |
| Matchmaking | not built (no server; out of scope by the free-only rule) | — |

## Findings

| Id | Priority | Finding |
|---|---|---|
| M-1 | **local test done 1.100.0** | A real game between two browsers on localhost: `node tests/online.mjs "<chrome.exe>"` (host page + friend's join link in headless Chrome; hidden cards, answers reaching the host, the friend's page matching the engine; 7/7). Not in CI (needs a server and Chrome). Still untested: the same through the internet tunnel. |
| M-2 | P2 | The tunnel tool download is not verified (AUDIT 203; see SECURITY_AUDIT S-1). |
| M-3 | P3 | POLISH-ROADMAP section Q (20 items) covers social features for online seats. |
