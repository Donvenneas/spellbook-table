# Phase 6: online stress test

Written by `node tests/netstress.mjs --report program/phase-06-stress.md`.

15 tables; 10330 requests from pages, 557 lost, 485 replies lost, 248 repeated (244 of them refused as too late), 180 forged messages; 1571 answers.

| Test | Result | Numbers | Seconds |
|---|---|---|---|
| The tests' own room server keeps the protocol of the real ones | passed | 11 checks | 4.7 |
| Eight tables at once on bad connections: no answer lost, every page right, every game plays back the same | passed | 299 turns, 961 answers | 14.9 |
| Forged and stolen messages change nothing | passed | 180 forged messages | 6.5 |
| The server is restarted three times in the middle of a game: the same links go on | passed |  | 6.3 |
| Another window takes the room: this one notices and does not fight over it | passed |  | 0.0 |
| The server does not answer: said once, and the room is opened again when it is back | passed |  | 0.0 |
| A friend concedes while attackers or blockers are being chosen: the game goes on, and plays back the same | passed | 4 concessions in combat | 4.7 |
| A friend is away for a while: the AI answers, and the seat is theirs again when they are back | passed | the AI gave 10 answers | 7.8 |
| Fingerprints find the turn a game stops being the same | passed |  | 0.0 |
| A friend's page waits longer after each failure, and drops views that are older | passed |  | 0.0 |
