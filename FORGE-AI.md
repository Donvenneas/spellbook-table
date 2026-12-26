# Forge's per-effect AI, studied

Asked for on 2026-12-06. Forge (GPL-3.0: **ideas only**, nothing copied) gives each kind of effect its own AI class
that decides whether to play a card now and which target to pick. All 159 classes in `forge-ai/.../ai/ability`
(34,160 lines, read on 2026-12-06 from github.com/Card-Forge/forge master) were scanned for the reasons they give, the
steps of the turn they wait for and their special cases; the twelve largest (moving cards, Auras and Equipment, damage,
counters, removal, counterspells, pump, draw, tokens, animation, sacrifice, protection, fights, control, modes, life
loss) were read in full. Each lesson below is written in our own words and compared with our AI (`ai.js`,
`combatai.js`, `lookahead.js`). Forge's comments and code are not reproduced.

## Lessons, compared with our AI

Status: **have** (our AI does it; where), **partly** (some of it), **missing** (worth an item). Items to build are
ROADMAP 758 onward.

| # | What Forge's AI does | Ours | Where / what is missing |
|---|---|---|---|
| A1 | Removal skips a permanent that a spell or ability already on the stack will remove | have | `Agent.doomed` (rules 19), used by `bestEnemy` |
| A2 | "Destroy" skips indestructible creatures, creatures with a regeneration shield, and treats undying or persist creatures as poor targets (they come back) | partly | indestructible is skipped (`chooseTarget0` remove); regeneration shields, undying and persist are not weighed (**758**) |
| A3 | Holds a single-target removal spell for a better target instead of firing it at the first acceptable one (a profile setting) | missing | any target with positive value is taken; the counterspell side has `shieldsUp` / `holdsInteraction` but removal doesn't (**759**) |
| A4 | For X spells, the smallest X that does the job; a big X burn spell is kept for a bigger use rather than spent early | have | `chooseSpellX` scores each X less 0.15 per point of X |
| A5 | Damage prefers a planeswalker it can kill, then a creature it kills; never a creature it only wounds when that leaves the spell wasted | partly | `pingPlan` / damage targeting kill first; planeswalker preference not separate |
| A6 | Counterspells: always counter when it costs no card (an ability, a free counter); don't counter what its controller will pay an "unless" tax for; a profile minimum for what is worth countering | partly | `counterResponse` with `wantCountered`; whether the opponent can pay an "unless" tax (Mana Leak, Rhystic-style) isn't checked (**760**) |
| A7 | Combat tricks wait until blockers are declared; a pump never goes on a creature that dies anyway or that isn't in combat; evasion only to a creature that can still attack; flying given before blocks to block a flyer | partly | `combatTrick` holds Fogs and tricks; the pump target is `bestOwn` (biggest creature), not the creature whose combat it changes (**761**) |
| A8 | Creature tokens without haste are made in the second main phase unless they are needed as blockers | missing | token makers are valued the same in either main phase (**762**, small) |
| A9 | Draw: at the end of an opponent's turn or in the second main phase; never taps a creature that could block to draw; doesn't draw past what it can keep or into a near-empty library; pays life to draw only down to a safe total | partly | `drawUpTo` keeps two cards in the library; Griselbrand-style life payments in `aihints`; timing and "don't tap a blocker" are not checked (**762**) |
| A10 | Life loss and drain go to the opponent who can be killed by it, in the second main phase | have | `weakestOpponent`, `pingPlan` |
| A11 | Animating a land or artifact: only when it will attack (own beginning of combat) or block (after attackers are declared); not in the second main phase unless permanent | partly | `effectValue` animate counts only on its own first main phase; blocking use is missing (**763**) |
| A12 | Auras and Equipment: no buff on a creature about to die in combat; no second copy of a legendary Aura; curses on the weakest opponent; land Auras on a basic of the colour to cut | partly | `chooseAuraTarget0` buffs `bestOwn`, curses `bestEnemy`; combat and weakest-opponent checks missing |
| A13 | Gain control: not of something that comes back at end of turn unless it can attack or be sacrificed first; prefer what it can use | partly | `steal` case values the stolen creature; "returns at end of turn" use isn't planned |
| A14 | Edicts: only when opponents have something to sacrifice and we lose less | have | `effectValue` edict (counts opponents with creatures, subtracts our own loss for "each player") |
| A15 | Modes: picks good modes first, then fills the minimum with the least bad | have | `chooseModes` scores every mode |
| A16 | Fight: compares each of our creatures with each of theirs and takes only good trades | have | `chooseTarget0` fight: kills without dying, or a bite |
| A17 | Protection: in response to removal, or for a blocker or attacker that would die; no duplicate protection; a tap-cost protection only after attacks and blocks | have | `protectResponse`, `shieldResponse` |
| A18 | Plans two spells together (damage plus pump, removal plus attack) and keeps mana for the second | partly | `reserveFor` keeps counterspell mana; no two-spell chains outside combos |
| A19 | Pays mana keeping the colours other cards in hand need | have | the `avoid` colours (rules 19, F18) |
| A20 | -1/-1 counters to kill; poison counters toward a poison win | partly | `minus` targets what it kills; toxic and poison have weights, no poison-win plan |
| A21 | Mills an opponent only toward a win, never into a graveyard deck's hands | partly | `mill` aims at the smallest library; a graveyard-payoff check for the target is missing |
| A22 | Sacrifices in response to danger with abilities whose cost is a sacrifice (lands that sacrifice to draw) | have | `wipeSacResponse` |
| A23 | Records a reason for every play or pass (wait for combat, wait for the second main phase, can't afford X, targeting failed…) | partly | `Agent.refused` and `explain`; not shown as one "why the AI passed" list (FORGE-STUDY F17) |
| A24 | Card-specific special cases (Forge has hundreds) | have, smaller | `aihints.js` (F13) and `effectValue`; grow them from `tests/ai.mjs` findings |


## Every class

One row per class, largest first: its size, the reasons it gives for playing or not (Forge's decision names, in plain
words), the steps of the turn it waits for, how many card-specific special cases it has, and whether a word of its name
appears in our AI (a text match, not a verdict). Card-specific cases are where Forge spends most of its AI code; ours
lives in `aihints.js` and `effectValue`.

| Effect | Lines | Reasons it gives | Waits for | Special cases | In our AI |
|---|---|---|---|---|---|
| change zone | 2858 | will play, cant play ai, would destroy legend, wait for combat, targeting failed, cant afford x, response to stack resolve, missing needed cards, would be recast, would become zero toughness creature, wait for main2, another time | declare attackers, declare blockers, combat damage, second main, end step, first main, beginning of combat | 30 | a matching word in ai.js (check) |
| attach | 1819 | timing restrictions, would destroy legend, cant play ai, cant afford x, will play, targeting failed | end step, declare blockers, first main, declare attackers | 12 | a matching word in ai.js (check) |
| damage deal | 1390 | will play, cant play ai, targeting failed, stack not empty, wait for end of turn, cant afford, stop runaway activations | declare blockers, end step, second main, declare attackers | 13 | a matching word in ai.js (check) |
| counters put | 1292 | will play, cant play ai, impact combat, wait for end of turn, wait for main2, missing needed cards, targeting failed, cant afford, another time, wait for combat, mandatory play | second main, end step, first main | 11 | a matching word in ai.js (check) |
| effect | 1014 | cant play ai, will play, another time | draw step, beginning of combat, declare attackers, second main, first main, declare blockers, combat damage | 2 | a matching word in ai.js (check) |
| animate | 872 | response to stack resolve, cant afford, doesnt impact combat, cant afford x, cost not acceptable, cant play ai, will play, targeting failed | declare attackers, second main, beginning of combat, declare blockers | 3 | a matching word in ai.js (check) |
| pump | 737 | will play, cant play ai, targeting failed, conditions not met, missing needed cards, doesnt impact combat | end step, declare blockers, first-strike damage, declare attackers, beginning of combat, first main | 10 | a matching word in ai.js (check) |
| draw | 720 | targeting failed, cant play ai, will play, wait for combat, cost not acceptable, another time | end step, draw step, second main | 2 | a matching word in ai.js (check) |
| token | 706 | would destroy legend, will play, targeting failed, cant play ai, doesnt impact combat | second main, declare attackers, beginning of combat | 0 | a matching word in ai.js (check) |
| untap | 575 | will play, targeting failed, timing restrictions, missing needed cards, cant play ai, mandatory play | declare attackers, declare blockers, second main | 2 | a matching word in ai.js (check) |
| counters remove | 524 | cant play ai, targeting failed, will play, cant afford x, mandatory play, cant play sa | second main, end step | 0 | a matching word in ai.js (check) |
| destroy | 523 | will play, cant afford x, targeting failed, cant play ai | declare attackers, end step, declare blockers, second main | 10 | a matching word in ai.js (check) |
| permanent | 499 | another time, would destroy legend, would destroy world enchantment, cant afford x, cost not acceptable, will play, cant play ai, cant afford, mandatory play | first main | 0 | a matching word in ai.js (check) |
| counters move | 497 | will play, cant play ai, targeting failed, missing needed cards | declare blockers, end step | 2 | a matching word in ai.js (check) |
| pump (shared base) | 466 | — | declare attackers, declare blockers, first main, second main, beginning of combat | 0 | a matching word in ai.js (check) |
| change zone all | 428 | cant play ai, cost not acceptable, will play, cant play sa, timing restrictions | end step, declare blockers, first main | 9 | a matching word in ai.js (check) |
| counter | 422 | targeting failed, cant play ai, cant play sa, cant afford x, cant afford, will play | — | 1 | a matching word in ai.js (check) |
| control gain | 397 | missing needed cards, will play, targeting failed, cant play ai, another time | declare attackers | 0 | a matching word in ai.js (check) |
| charm | 394 | cant play ai, cost not acceptable, will play | — | 0 | no matching word |
| roll planar dice | 390 | cant play ai, will play, wait for main2, missing phase restrictions | second main, first main | 0 | a matching word in ai.js (check) |
| tap | 380 | cant play ai, will play, targeting failed | declare attackers, beginning of combat, declare blockers, end step | 2 | a matching word in ai.js (check) |
| target only | 376 | cant play ai, will play, missing phase restrictions, targeting failed, mandatory play | beginning of combat, declare blockers, first main | 9 | a matching word in ai.js (check) |
| clone | 361 | missing needed cards, will play, cant play ai, stop runaway activations | beginning of combat, declare attackers, second main | 1 | a matching word in ai.js (check) |
| protect | 337 | missing needed cards, will play, cant play ai, wait for combat, mandatory play, targeting failed | first main, declare blockers, declare attackers | 0 | a matching word in ai.js (check) |
| fight | 330 | will play, missing needed cards, targeting failed, cant play ai, mandatory play | — | 1 | a matching word in ai.js (check) |
| tap (shared base) | 311 | will play, mandatory play, cant play ai, targeting failed | declare blockers, declare attackers | 0 | a matching word in ai.js (check) |
| counters put or remove | 308 | will play, targeting failed, cant play ai | — | 0 | a matching word in ai.js (check) |
| life lose | 308 | cant play ai, will play, targeting failed, wait for main2, wait for combat, mandatory play | second main | 0 | a matching word in ai.js (check) |
| sacrifice | 306 | mandatory play, will play, cant play ai | — | 1 | a matching word in ai.js (check) |
| choose card | 302 | cant play ai, will play | declare blockers | 19 | a matching word in ai.js (check) |
| damage all | 295 | stack not empty, will play, cant play ai | end step, first main | 0 | a matching word in ai.js (check) |
| play | 294 | cant play ai, will play, missing needed cards, targeting failed | — | 2 | a matching word in ai.js (check) |
| choose generic | 289 | will play, cant play ai | draw step, beginning of combat | 15 | a matching word in ai.js (check) |
| dig | 288 | cant play ai, will play | second main, end step, draw step | 3 | a matching word in ai.js (check) |
| life gain | 287 | will play, cant play ai, targeting failed | combat damage, declare blockers, second main, end step | 0 | a matching word in ai.js (check) |
| discard | 283 | will play, cant play ai, targeting failed | second main | 5 | a matching word in ai.js (check) |
| copy permanent | 279 | will play, cant play ai, wait for end of turn, missing needed cards, another time, targeting failed | end step, first main | 5 | a matching word in ai.js (check) |
| debuff | 267 | cant play ai, cant afford, another time, will play, targeting failed | declare attackers, declare blockers | 0 | no matching word |
| mana | 267 | will play, cant play ai | second main, first main, end step | 4 | a matching word in ai.js (check) |
| set state | 251 | will play, would destroy legend, cant play ai | declare attackers, declare blockers | 1 | a matching word in ai.js (check) |
| copy spell ability | 244 | will play, cant play ai, cant play sa, cant afford | — | 4 | a matching word in ai.js (check) |
| permanent creature | 227 | another time, would become zero toughness creature | declare attackers, beginning of combat, first main, end step, declare blockers | 0 | a matching word in ai.js (check) |
| mill | 219 | cant play ai, targeting failed, cant afford x, will play | first main, second main, end step | 1 | a matching word in ai.js (check) |
| destroy all | 216 | will play, cant play ai, wait for main2 | declare blockers, second main | 2 | a matching word in ai.js (check) |
| damage (shared base) | 209 | — | second main, end step, draw step, upkeep | 0 | a matching word in ai.js (check) |
| damage prevent | 209 | cant play ai, targeting failed, will play, stop runaway activations | declare blockers | 0 | a matching word in ai.js (check) |
| counters multiply | 208 | missing needed cards, will play, targeting failed, mandatory play, cant play ai | second main | 0 | a matching word in ai.js (check) |
| choose type | 198 | missing logic, will play, cant play ai, targeting failed | first main | 3 | a matching word in ai.js (check) |
| scry | 198 | cant play ai, mandatory play, will play, targeting failed, cant afford x | second main, end step, first main, upkeep, draw step | 3 | a matching word in ai.js (check) |
| counters proliferate | 196 | will play, cant play ai | — | 0 | a matching word in ai.js (check) |
| regenerate | 196 | targeting failed, missing needed cards, will play, cant play ai | declare blockers | 0 | no matching word |
| choose source | 193 | targeting failed, cant play ai, will play, another time | declare blockers | 0 | a matching word in ai.js (check) |
| life set | 185 | cant play ai, will play | second main | 0 | a matching word in ai.js (check) |
| fog | 175 | cant play ai, will play, tempo | declare blockers, first-strike damage, combat damage | 0 | a matching word in ai.js (check) |
| delayed trigger | 174 | will play, cant play ai, wait for main2, targeting failed | second main | 0 | no matching word |
| pump all | 173 | cant play ai, will play, mandatory play | declare blockers, declare attackers | 0 | a matching word in ai.js (check) |
| sacrifice worth | 172 | — | — | 0 | a matching word in ai.js (check) |
| dig until | 170 | cant play ai, will play | end step | 2 | a matching word in ai.js (check) |
| must block | 170 | cant play ai, will play, targeting failed, stop runaway activations | — | 0 | a matching word in ai.js (check) |
| counters put all | 165 | another time, cant play ai, will play | end step, declare blockers | 1 | a matching word in ai.js (check) |
| endure | 165 | cant play ai, another time, cant afford x, will play | second main | 0 | no matching word |
| alter attribute | 160 | will play, targeting failed, cant play ai | beginning of combat | 0 | a matching word in ai.js (check) |
| control exchange | 160 | targeting failed, will play, cant play ai | — | 0 | a matching word in ai.js (check) |
| life exchange variant | 160 | cant play ai, will play | declare blockers | 0 | a matching word in ai.js (check) |
| unlock door | 159 | will play, doesnt impact game | — | 0 | a matching word in ai.js (check) |
| may decisions | 157 | — | — | 0 | a matching word in ai.js (check) |
| poison | 147 | wait for combat, will play, targeting failed, cant play ai | second main | 0 | a matching word in ai.js (check) |
| manifest (shared base) | 146 | will play, cant play sa, cant play ai, add board presence | second main, declare attackers | 0 | a matching word in ai.js (check) |
| phases | 146 | will play, cant play ai, mandatory play, targeting failed | — | 0 | a matching word in ai.js (check) |
| counters | 143 | — | — | 0 | a matching word in ai.js (check) |
| put sticker | 142 | cant play ai, will play | second main | 0 | a matching word in ai.js (check) |
| change targets | 133 | mandatory play, cant play ai, will play | — | 0 | a matching word in ai.js (check) |
| choose card name | 132 | wait for combat, will play, cant play ai, missing needed cards | — | 1 | a matching word in ai.js (check) |
| connive | 127 | cant play ai, will play, targeting failed | — | 0 | a matching word in ai.js (check) |
| rearrange top of library | 123 | cant play ai, will play, mandatory play | end step | 0 | no matching word |
| detain | 122 | will play, cant play sa | declare blockers, declare attackers | 0 | a matching word in ai.js (check) |
| reveal | 119 | missing needed cards, targeting failed, will play, cant play ai | — | 0 | a matching word in ai.js (check) |
| tap all | 119 | cant play ai, will play | beginning of combat | 0 | a matching word in ai.js (check) |
| clash | 116 | will play, targeting failed | — | 0 | no matching word |
| amass | 115 | will play, doesnt impact game, cant play ai, mandatory play | — | 0 | no matching word |
| goad | 115 | targeting failed, will play, cant play ai, mandatory play | — | 0 | a matching word in ai.js (check) |
| repeat each | 111 | cant play ai, will play | first main | 6 | a matching word in ai.js (check) |
| encode | 110 | will play | — | 0 | no matching word |
| tap or untap | 109 | cant play ai, will play | — | 0 | a matching word in ai.js (check) |
| repeat | 104 | cant play ai, cant afford x, will play, mandatory play | end step | 2 | a matching word in ai.js (check) |
| surveil | 104 | will play, missing needed cards, cost not acceptable, cant play ai | end step, first main, upkeep | 0 | a matching word in ai.js (check) |
| venture | 104 | will play, cant play ai | second main, end step | 0 | a matching word in ai.js (check) |
| peek and reveal | 102 | cant play ai, will play | second main | 0 | a matching word in ai.js (check) |
| choose color | 96 | missing logic, will play, cant play ai, another time, wait for main2 | declare attackers, second main | 0 | a matching word in ai.js (check) |
| discover | 95 | will play, cant play ai | — | 0 | a matching word in ai.js (check) |
| flip coin | 94 | cant play ai, will play, targeting failed | end step | 0 | a matching word in ai.js (check) |
| dig multiple | 93 | cant play ai, will play | second main, end step, draw step | 0 | a matching word in ai.js (check) |
| immediate trigger | 92 | will play, cant play ai | — | 0 | no matching word |
| permanent noncreature | 92 | doesnt impact game, targeting failed | — | 0 | a matching word in ai.js (check) |
| activate ability | 91 | missing needed cards, targeting failed, will play, cant play ai | — | 0 | a matching word in ai.js (check) |
| add turn | 90 | targeting failed, cant play ai, will play | — | 0 | a matching word in ai.js (check) |
| blight | 90 | will play, targeting failed | — | 0 | no matching word |
| life exchange | 90 | cant play ai, will play | — | 0 | a matching word in ai.js (check) |
| choose player | 87 | will play | — | 0 | a matching word in ai.js (check) |
| drain mana | 83 | cant play ai, will play | — | 0 | a matching word in ai.js (check) |
| bond | 82 | will play | — | 0 | a matching word in ai.js (check) |
| explore | 81 | cant play ai, will play, targeting failed | — | 0 | a matching word in ai.js (check) |
| nothing | 80 | cant play ai, will play | — | 0 | a matching word in ai.js (check) |
| choose number | 75 | missing logic, cant play ai, another time, will play | — | 1 | a matching word in ai.js (check) |
| control gain variant | 75 | targeting failed, missing needed cards, will play | — | 1 | a matching word in ai.js (check) |
| airbend | 74 | will play, cant play ai | first main, end step | 0 | no matching word |
| branch | 73 | will play, cant play ai | — | 3 | a matching word in ai.js (check) |
| legendary rule | 72 | cant play ai | — | 0 | a matching word in ai.js (check) |
| assemble contraption | 70 | cant play ai | — | 0 | a matching word in ai.js (check) |
| change combatants | 70 | cant play ai, will play | — | 0 | a matching word in ai.js (check) |
| power exchange | 69 | cant play ai, will play | — | 0 | a matching word in ai.js (check) |
| vote | 68 | will play, missing needed cards, wait for main2, cant play ai | first main | 3 | no matching word |
| shuffle | 67 | will play, wait for main2, cant play ai | second main | 0 | a matching word in ai.js (check) |
| becomes blocked | 66 | cant play ai, will play | declare blockers | 0 | no matching word |
| damage each | 65 | cant play ai, will play | — | 1 | a matching word in ai.js (check) |
| flip onto battlefield | 63 | will play, wait for end of turn, missing needed cards, cant play ai | end step | 1 | a matching word in ai.js (check) |
| mutate | 63 | cant play ai, will play | — | 0 | a matching word in ai.js (check) |
| earthbend | 62 | another time, will play, cant play ai | — | 0 | no matching word |
| two piles | 61 | cant play ai, will play | — | 0 | a matching word in ai.js (check) |
| zone exchange | 61 | cant play ai, will play | — | 0 | a matching word in ai.js (check) |
| choose direction | 59 | missing logic, will play, cant play ai | — | 1 | a matching word in ai.js (check) |
| learn | 59 | will play | — | 0 | a matching word in ai.js (check) |
| assimilate | 58 | will play, cant play ai | — | 0 | a matching word in ai.js (check) |
| bid life | 58 | targeting failed, cant play ai, will play | — | 0 | no matching word |
| untap all | 58 | cant play ai, will play | end of combat | 0 | a matching word in ai.js (check) |
| become monarch | 57 | doesnt impact game, will play | — | 0 | a matching word in ai.js (check) |
| sacrifice all | 56 | cant play ai, will play, targeting failed | — | 0 | a matching word in ai.js (check) |
| roll dice | 55 | will play, cant play ai | second main, end step | 0 | a matching word in ai.js (check) |
| time travel | 55 | will play, cant play ai | — | 0 | a matching word in ai.js (check) |
| balance | 54 | cant play ai, will play, stop runaway activations | — | 2 | a matching word in ai.js (check) |
| day time | 51 | will play, another time, cant play ai | end step, second main | 0 | a matching word in ai.js (check) |
| reveal (shared base) | 51 | will play | — | 0 | a matching word in ai.js (check) |
| unattach | 50 | cant play ai, will play | — | 0 | no matching word |
| game loss | 49 | cant play ai, will play | — | 0 | a matching word in ai.js (check) |
| skip phase | 48 | cant play ai, will play | — | 0 | a matching word in ai.js (check) |
| store s var | 45 | will play | — | 0 | no matching word |
| cloak | 44 | — | — | 0 | a matching word in ai.js (check) |
| manifest | 44 | — | — | 0 | a matching word in ai.js (check) |
| animate all | 41 | will play, cant play ai | — | 2 | a matching word in ai.js (check) |
| class level up | 41 | cant play ai, will play | — | 0 | a matching word in ai.js (check) |
| remove from combat | 40 | cant play ai, will play | — | 0 | a matching word in ai.js (check) |
| choose even odd | 37 | missing logic, targeting failed, will play | — | 0 | a matching word in ai.js (check) |
| game win | 37 | cant play ai, will play | — | 0 | a matching word in ai.js (check) |
| haunt | 37 | cant play ai, will play | — | 0 | no matching word |
| end turn | 36 | will play, cant play ai | — | 0 | a matching word in ai.js (check) |
| meld | 36 | missing needed cards, will play, cant play ai | — | 0 | no matching word |
| restart game | 36 | will play, cant play ai | — | 0 | no matching word |
| assign group | 35 | will play | — | 0 | a matching word in ai.js (check) |
| replace damage | 35 | — | — | 0 | a matching word in ai.js (check) |
| reveal hand | 35 | targeting failed, will play, cant play ai | — | 0 | a matching word in ai.js (check) |
| choose companion | 31 | — | — | 0 | a matching word in ai.js (check) |
| investigate | 30 | will play, timing restrictions | end step | 0 | no matching word |
| skip turn | 30 | will play, cant play ai | — | 0 | a matching word in ai.js (check) |
| protect all | 28 | cant play ai, will play | — | 0 | a matching word in ai.js (check) |
| cannot play | 27 | cant play ai | — | 0 | no matching word |
| always play | 26 | will play | — | 0 | a matching word in ai.js (check) |
| tap or untap all | 26 | cant play ai | — | 0 | a matching word in ai.js (check) |
| advance crank | 24 | cant play ai | — | 0 | no matching word |
| add phase | 21 | cant play ai | — | 0 | a matching word in ai.js (check) |
