# Game modes: compatibility matrix

Written by `node tests/modes.mjs --report` at rules 65. "Pass" means the check ran and passed; a mode without passes is not called working.

| Mode | Players | Life | Deck | Commander | Best of 3 | Deck check | AI game, twice the same | Ways to lose |
|---|---|---|---|---|---|---|---|---|
| Commander | 4 | 40 | exactly 100 | yes, 21 damage | no | pass | pass | pass |
| Standard | 2 | 20 | at least 60 | no | yes | pass | pass | pass |
| Pioneer | 2 | 20 | at least 60 | no | yes | pass | pass | pass |
| Modern | 2 | 20 | at least 60 | no | yes | pass | pass | pass |
| Legacy | 2 | 20 | at least 60 | no | yes | pass | pass | pass |
| Vintage | 2 | 20 | at least 60 | no | yes | pass | pass | pass |
| Pauper | 2 | 20 | at least 60 | no | yes | pass | pass | pass |
| Premodern | 2 | 20 | at least 60 | no | yes | pass | pass | pass |
| Brawl | 4 | 25 | exactly 60 | yes, no damage rule | no | pass | pass | pass |
| Pauper Commander | 4 | 30 | exactly 100 | yes, 16 damage | no | pass | pass | pass |
| Duel Commander | 2 | 20 | exactly 100 | yes, 21 damage | yes | pass | pass | pass |
| 1v1 Commander | 2 | 40 | exactly 100 | yes, 21 damage | yes | pass | pass | pass |
| Oathbreaker | 4 | 20 | exactly 60 | yes, no damage rule | no | pass | pass | pass |
| Tiny Leaders | 2 | 25 | exactly 50 | yes, no damage rule | yes | pass | pass | pass |
| Momir Basic | 2 | 24 | at least 60 | no | yes | pass | pass | tests/momir.mjs |
| Vanguard | 2 | 20 | at least 60 | no | yes | pass | pass | pass |
| Two-Headed Giant | 4 | 30 | at least 60 | no | no | pass | pass | pass |
| Archenemy | 4 | 20 | at least 60 | no | no | pass | pass | pass |
| Planechase (Commander) | 4 | 40 | exactly 100 | yes, 21 damage | no | pass | pass | pass |
| Manual tabletop (2–9 players) | 2–9 | 40 | any  | yes, 21 damage | no | takes any deck | no engine, by design | by hand |
| Kingdoms (5–9 players, secret roles) | 5–9 | 40 | exactly 100 | yes, 21 damage | no | pass | pass | pass |
| Limited (draft or sealed) | 2 | 20 | at least 40 | no | yes | pass | pass | pass |
