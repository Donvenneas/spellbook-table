# Performance report

Run 2026-12-06 with `node --expose-gc tests/perf.mjs` (Node 26, an 8-core desktop, rules 55). These are measurements,
not pass/fail. Compare later runs on the same machine.

## Large board (200 creatures, 2 anthems)

| Step | Time |
|---|---|
| Set-up | 75.8 ms |
| One state-based-actions pass | 0.5 ms |
| Power, toughness and two keywords for every creature | 1.7 ms |
| AI attack decision | 115.8 ms |
| **AI blocks against 40 attackers** | **1,137.6 ms** |

## AI decision times over 8 games (3,442 steps, 12.8 s, look-ahead on two seats)

| Decision | Calls | Median | 95% | Slowest |
|---|---:|---:|---:|---:|
| respond | 21,225 | 0.0 ms | 0.2 ms | 2.9 ms |
| respondAt | 21,225 | 0.0 ms | 0.2 ms | 57.5 ms |
| mainPhase (whole phase) | 2,884 | 0.5 ms | 11.1 ms | 191.9 ms |
| declareAttackers | 2,344 | 0.9 ms | 6.0 ms | 262.2 ms |
| declareBlockers | 1,553 | 0.1 ms | 0.4 ms | 1.8 ms |

## Memory over 50 games

50 games in a row took 73.5 s. Heap after a collection, at the start and after every 10 games:
36.2 → 37.0 → 36.2 → 36.8 → 36.3 → 37.1 MB. **No leak**: memory stays flat.

## Findings

| Id | Priority | Finding |
|---|---|---|
| P-1 | P2 | Blocking 40 attackers on a 200-creature board takes over a second: the page stalls during a large token attack. Normal games are fast (blockers median 0.1 ms). Look at how `combatai.js` grows with attackers × blockers; cap or prune the search above a board size. |
| P-2 | P3 | Loops: a chain past the safety limit is handled in 17 ms (`tests/loops.mjs`), and the loop runner keeps the page responsive; no finding. |
