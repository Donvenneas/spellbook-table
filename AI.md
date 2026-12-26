# How the AI pilots work

Written for whoever changes them. Measurements are in `program/PHASE-05-AI.md`, what each decision should be in `tests/ai.mjs`.

## One decision, from top to bottom

```
engine.js asks the seat's Agent (ai.js)            a person's seat answers the same questions (human.js)
  mainPhase ─ land ─ bestPlay ──┐
                                ├─ Expert and up: lookahead.js plays the best three on copies of the game
  declareAttackers ─ combatai.js bestAttacks ─ finisher
  declareBlockers ── combatai.js bestBlocks
  respondAt ─ respond (counter, protect, redirect, punish, copy …)
  endOfTurn, proposeDeal, considerDeal, keepHand, choose…
the answer goes through Game.cast / activate / combat, which refuse anything the rules don't allow
```

A pilot reads the board, public counts (cards in hand, open mana, cards shown) and its own hand. It never reads an opponent's
hand or a library: `tests/hidden.mjs` scrambles them and asks again.

## Judging a board

| Question | Where | How |
|---|---|---|
| What is a permanent worth? | `Agent.value`, `keyValue` | power, keywords, abilities; the commander, combo pieces and engines count more |
| Who is the threat? | `threat`, `threatRank`, `Game.tablePower` | board value, cards, closeness to a combo, grudges; the leader far ahead becomes the archenemy |
| Will this kill me? | `nextAttackOn`, `lethalKey`, `threatKind` | the most an opponent could deal next turn through our blockers |
| Is that player close to a combo? | `comboDanger`, `comboCloseness` | pieces on the battlefield and in the graveyard |
| Can they counter this? | `counterOdds`, `counterRisk` | open blue mana, cards in hand, counterspells already shown |
| Is the position good? | `lookahead.js positionScore` | both sides after the turn and the next attacks |

## Level (`aiskill.js` `LEVELS`)

Six levels: Beginner, Easy, Normal, Hard, Expert, Competitive. A level is a set of numbers saved with the game (`seat.skill`,
`noise`, `handicap`, `lookahead`), so tuning the table later changes no replay. They say how often a pilot *notices* something:

`see` a chance to answer · `combo` its own combo · `judge` which permanent matters · `finish` an attack that finishes a player ·
`table` who gains from an attack · `land` its land drop · `fight` how a combat will go · `tempo` that it can play more ·
`mull` a bad hand · `sharp` plays for the fastest win.

A level never changes cards, life, mana, draws or what is hidden. Whether something is noticed comes from `dice(g, …)`, a number
made of the game's seed, the turn and the object: asking twice gives the same answer, and asking uses none of the game's random
numbers. A pilot without a level (older replays, puzzles) notices everything, exactly as before.

*By bracket* (the default) uses the deck's bracket: 1 plays like Easy, 2 like Normal, 3 and up like Hard with look-ahead.

## Personality (`STYLES` in ai.js, `PERSONAS` in aiskill.js)

| Personality | What it does differently |
|---|---|
| Aggressive | attacks into trades, keeps nothing home, holds no mana |
| Balanced | the middle |
| Defensive | keeps blockers home, answers early |
| Control | prefers answers and cards to creatures, holds mana for them |
| Combo | survives until the combo, asks for "no counterspell" deals |
| cEDH | mulligans for speed, keeps its board home, swings only at open players |
| Value | prefers permanents that give something every turn |
| Political | offers truces, leaves alone who left it alone, pays back who didn't |
| Casual | a different player each game: its tastes come from the game's seed |

Level and personality are independent.

## Several players

Threat weights, grudges, the archenemy rule, deals (truce, gang up, tribute, no counterspell, no win) and *table sense*: with
three players left, a pilot doesn't finish the weaker one when that hands the game to a third player who is far ahead
(`kingmaking`), nor when the attack leaves it dead on the way back (`finisher`).

## Changing something

1. New behaviour for every pilot changes old replays: put it behind a rules version, or behind `agent.skill`.
2. Add the board to `tests/ai.mjs` or `tests/aiskill.mjs` with the play you expect.
3. `node tests/golden.mjs` must not differ; `node tests/hidden.mjs` must pass.
4. Measure: `node tests/aibench.mjs ab --a '{"level":"expert", …}' --b '{"level":"expert"}' --games 96`. Under 100 games a
   difference below about ten points is luck. `--mirror --seats 2` leaves only the pilots.
