# AI development report

(2026-12-25: levels and personalities were rebuilt in 1.117.0; the current state is in `AI.md` and `program/PHASE-05-AI.md`.)

2026-12-06, version 1.97.0. Sources: `public/js/ai.js`, `main.js` `STRENGTH`, `tests/ai-decisions.md`, `FORGE-AI.md`,
`IMPROVE-ROADMAP.md` H3. The `ai-evaluator` agent has not been run in this cycle (Sprint 1 task S1-4).

## What exists

- `Agent` (ai.js) with play styles and pilot profiles (`pilots.js`), combat simulation (`combatai.js`), main-phase and
  response look-ahead on a copied game (`lookahead.js`), threat reading (`lethalKey`, `nextAttackOn`, `threatKind`,
  `doomed`), combo play through the real cards (`comboplay.js`), per-deck learning (`learn.js`), card hints (`aihints.js`).
- **Every AI action goes through the same `Game` API as a person.** `Game.cast` refuses illegal timing since rules 20;
  `tests/ai.mjs` checks that each chosen play is legal and carried out by the engine.
- **No cheating:** `tests/hidden.mjs` asks every AI decision again with opponents' hands and libraries scrambled and
  fails if one changes.

## Difficulty levels

| Studio level | Project level | Settings (main.js `STRENGTH`) | Measured win share vs Strong (tools/tune.mjs, 2v2 pods) |
|---|---|---|---|
| Beginner | Beginner | noise 0.35, full handicap | 38% |
| Intermediate | Casual | noise 0.15, handicap 0.75 | 44% |
| Advanced | Strong | no noise | baseline |
| Expert | Expert | Strong + look-ahead | 49–51% (look-ahead adds little) |
| Competitive | — | **missing as a level.** cEDH preset decks exist, but no pilot setting stronger than Expert. | — |

## Measured 2026-12-06 (S1-4, ai-evaluator; seeded games, sides swapped each pair)

| Table | Expert vs Strong | Beginner vs Strong | Casual vs Strong |
|---|---|---|---|
| Fair (random-deck) duels | **56.8%** of 400 (51.9–61.5; paired sign test p≈0.0001) | 23.3% of 120 | 32.5% of 120 |
| Random-deck 4-player pods | 48.3% of 120 (no difference) | 35.0% | 39.2% |
| cEDH duels | 49.5% of 200 (no difference) | — | — |
| cEDH 4-player pods | 45.0% of 200 (no gain, possibly worse, p≈0.16) | 43.3% | 50.0% (not weaker) |

Control: Strong vs Strong gave exactly 50% (30/30 identical pairs; 59:59 with 2 draws in cEDH pods).
The `STRENGTH` comment in main.js ("Beginner 38%, Casual 44%, Expert 49–51%") holds only for pods and should name the format.

**Why Expert gains nothing at cEDH tables:** the look-ahead score values a card in hand at a flat 1.5, gives a held counterspell no value and doesn't count anyone's combo progress, so it counters mana rocks (9 times in 40 cEDH duels) and lets tutors resolve (6 times). More budget barely helps (59% vs 57% at about twice the time).

**Bad plays found (proposed as tests/ai.mjs cases 36–39, all failing today):**

| Id | Priority | Bad play | Seen |
|---|---|---|---|
| AI-2 | P1 | Thassa's Oracle cast as a plain 1/3 while its combo partners are still in the library | 26 of 40 cEDH duels |
| AI-3 | P1 | Demonic Consultation used as a plain tutor: exiles the library without winning, then the pilot decks | 11 of 40; 2 losses |
| AI-4 | **fixed 1.100.0 (rules 58)** | Look-ahead counters mana rocks and lets tutors resolve. Combo-aware score (pieces on top of the library included) and held counters: rock counters 70 → 35 games, tutors let through 34 → 23 games of 600 cEDH duels; win share unchanged (48.5% → ~50%, not significant) | 9 + 6 of 40 |
| AI-5 | P2 | Necropotence pays 6 life whatever the hand size; good cards discarded at cleanup | 3 of 7 games with it |
| AI-6 | **fixed 1.100.0 (rules 58)** | Look-ahead time grows with the board. No look-ahead above 100 permanents (at 100: under 3 s a main phase; at 160 it was still 5-7 s) | 1 stall |
| AI-7 | **fixed 1.101.0 (rules 59)** | Pact of Negation cast without the colored mana for its upkeep (a tapped Mana Vault counted too): the caster lost in 24 of 300 cEDH pod games. The whole debt is planned as at the next upkeep, colors included; the look-ahead counts a Pact owed against the position (ai.mjs 47, 48) | 24 of 300 |
| AI-8 | **fixed 1.102.0 (rules 60)** | Look-ahead countered mana rocks with free counters. Countering a spell that only makes mana needs a gain of 12, not 1.5: rock counters 26 → 8 flips in 300 cEDH pod games; Monoliths and visible combos unaffected; win share unchanged (ai.mjs 49) | 26 of 300 |
| B2 | **done 1.101.0 (rules 59)** | Pod scoring: the opponent closest to a combo counts in full. No measurable change over 300 paired cEDH pod seeds (look-ahead share 54.0% → 57.9%, z = 0.95) and no cost in time (ai.mjs 46) | — |
| AI-9 | **fixed 1.102.0 (rules 60)** | Two-spell combos started under a one-spell-each-turn limit (Archon of Emeria, Rule of Law, Ethersworn Canonist): the first piece went off alone. ~33 of 50 "can't pay" combo fizzles in 300 pod games (ai.mjs 51) | ~33 of 300 |
| AI-10 | **fixed 1.102.0 (rules 60)** | Mana creatures chump-blocked a 4/4 at full life, even when a Pact owed needed their mana (seed 90137: eliminated for not paying). A lost mana creature now costs its mana, and everything if the Pact can't be paid without it (ai.mjs 52) | 1 elimination |
| AI-11 | **fixed 1.103.0 (rules 61)** | A response cast while protecting a combo paid generic costs with the colors the next piece needs (Thalia-taxed Pact paid with the Island Thassa's Oracle needed). Responses now keep the combo's colors back (ai.mjs 53). ai-evaluator: no measurable effect alone; the real cause was AI-12 | 0 of 300 changed winners |
| AI-12 | **fixed 1.103.0 (rules 61)** | A counter war over a combo piece was fought with a counterspell whose own blue pip the combo needed (seed 90214: Swan Song's {U}, then Thassa's Oracle unpayable). Now only a counter that leaves the rest of the combo payable; Rhystic Study's tax isn't paid mid-combo with the combo's mana (ai.mjs 57, 62). "Can't pay" fizzles after the pilot's own response 15 → 3 in 300 cEDH pods (the 3 were Rhystic, now fixed); declined wars cost no games (pilots won 4 of 18, against 2 of 18 when fighting) | 15 of 300 |
| S8 cards | **fixed 1.105.0 (rules 63)** | 500 pods at rules 63 vs 62: rules 62 replays exact, 9 random games changed, each by an intended rules fix (Haliya warped from the command zone 53 times at rules 62). Warp scored as dash (6 of 11 warps did nothing), Blood Moon cast into its own nonbasic lands. ai.mjs 70-72. The planner cache saves nothing measurable: landTypeColors62 is 0.3% of CPU; attachments/has/hasNow are the hot spots | 6 wasted warps in 200 |
| S9 cards | **fixed 1.106.0 (rules 64)** | Ertai Resurrected's "its controller draws" is valued as a card for the opponent; "draw a card for each …" is valued at the count it reads now (at least one); legendary sorceries are not offered without a legend (castMode). Speed: value() reuses the board facts for its keyword checks. Not measured by ai-evaluator this sprint (no subagents in auto mode); golden games at rules 4-63 unchanged. |
| S7 cards | **fixed 1.104.0 (rules 62)** | With the Sprint 7 cards (300 cEDH, 200 random-deck pods; decision times unchanged, rules 61 logs identical): Etali's free Pact, Kazuul's {3} paid with needed mana, Springleaf Drum tapping a lethal attacker, Priest of Titania chump-blocking, Herd Heirloom used after combat, Torrential Gearhulk's stack overflow (seed 95162). ai.mjs 63-69 | 1 crash in 200 |
| S6 choices | **fixed 1.103.0 (rules 61)** | New rules 61 choices checked in 200 random-deck pods: riot haste only for a creature that would attack, Charismatic Conqueror keeps hasty attackers, mana sources and {T} artifacts untapped, a helpful Aura never goes on an opponent's creature (2 → 0), a life-cost sacrifice outlet isn't used at low life (ai.mjs 56, 58-61) | 2 Auras given away in 200 |

A scratch-only test of the AI-2 and AI-3 rules beat Strong **60.5%** in cEDH pods (p≈0.0002), more than the look-ahead gains anywhere.

**Recommendation (Sprint 2):** AI-2 and AI-3 plus the Necropotence hand-size fix behind a new rules version; a combo-aware look-ahead score; a look-ahead cap counted in permanents (not milliseconds, so replays stay exact). Only then think about a Competitive level, and only if it beats that Expert in pods.

## Open AI work (all in ROADMAP.md, Round 9 / FORGE-AI)

| Item | What |
|---|---|
| 750 | Memory of revealed cards (only what was really shown; hidden.mjs guards the rest) |
| 751 | Use a doomed permanent's abilities first; chump with creatures that die anyway |
| 758 | Removal weighs regeneration, undying, persist |
| 759 | Hold single-target removal for a better target (pilot knob) |
| 760 | Counterspells check whether the caster can pay an "unless" tax |
| 761 | Pump spells go where they change combat |
| 762 | Timing: draw spells and non-haste tokens at the end of an opponent's turn |
| 763 | Animate lands/artifacts to block |
| 770 | Mana denial timing, buyback, blinking planeswalkers and more |
| 115 | Kingdoms balance (Assassins win 6–9 of 10 with fast decks) |
| POLISH I | 71 items (1549–1619): personality, teaching, play |

All AI changes are gated by a rules version or a new style so `golden.mjs` stays exact.
