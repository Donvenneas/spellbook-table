# Complete mechanics audit

Asked for on 2026-11-24 ("a complete audit of every Magic mechanic, then implement and test what is missing"). This file
is the inventory. The work order is in `MECHANIC_IMPLEMENTATION_ROADMAP.md`, the tests in `MECHANIC_TEST_MATRIX.md`, the
gaps in `UNSUPPORTED_MECHANICS.md` and the history in `CHANGELOG_MECHANICS.md`.

It builds on the project's own audits rather than repeating them: `tests/card-coverage.md` (how the reader reads the
3,500 most-played Commander cards), `AUDIT-ROADMAP.md` (the 1.31.0 audit, items 197 to 218), `IMPROVE-ROADMAP.md`
(findings 500 and up) and `ROADMAP.md` items 700 to 714 (rules mechanics with no trace in the code, found the same day
by comparing rules 701 and 702 with `public/js`).

## How the status was worked out

`node tools/mechanics-inventory.mjs` rebuilds the table below. For each of the 332 mechanics in the master list it
collects three kinds of evidence and applies fixed rules. A mention is never taken as proof that a mechanic works.

| Evidence | Where it comes from |
|---|---|
| Code mentions | the mechanic's name (or the words its rules text uses) in `public/js/*.js` |
| Test files | test files in `tests/*.mjs` that name it |
| Snapshot full | from `tests/card-coverage.md`: snapshot cards with that Scryfall keyword, and how many are fully read and handled |
| Roadmap | an open item in `ROADMAP.md` that names it |

| Status | Rule used |
|---|---|
| 1 implemented, tested | handled in code, at least 75% of its snapshot cards fully read, and a test file names it |
| 2 incomplete | an open roadmap item names it, or fewer than 75% of its snapshot cards are fully read |
| 3 incorrect on some cards | fewer than 75% fully read and the coverage report lists misread cards with it. This is about cards that carry the keyword: the keyword itself may work (lifelink does), while a card's other text is misread |
| 4 recognised, not simulated | the reader knows the word and treats it as plain text (checked by hand) |
| 5 missing | no trace in the reader or the engine |
| 6 not integrated | code exists but the engine never calls it. None was found: the coverage report's "read but never handled" list has 4 cards, none of them a whole mechanic |
| 7 implemented, no test names it | handled in code (or read through the words of its condition, for ability words), but no test names it |
| n/a | not part of the current rules or not a format the table offers |

A row marked by hand says so in its "Why" column (`MANUAL` in the tool). Ability words (rule 207.2c) have no rules
meaning: the reader matches the condition after them, so for those the tool also looks for the condition's words.

## Baseline (version 1.69.0, before any change in this audit)

All 27 automated suites passed on 2026-11-24: cards, golden, mechanics, repairs, completions, interactions (245 tests),
fuzz, replay, loops, attacks, looprun, combos, mana, replacements, stack, abilities, carddata, rules, storage,
multiplayer, ai, hidden, net, ids, csslint, skins-contrast and typecheck. The self-test page and the interface test need
the local server and the browser pane: the self-test passed 19 of 19 after batch 1; the interface test was not rerun (no interface code changed).

Card reading at the baseline (`tests/card-coverage.md`): 2,794 of 3,500 snapshot cards full, 406 partial, 86 with an
unread restriction, 71 misread, 139 not read at all. Only 337 are named in a test; the other 2,457 full cards are read
and handled but not individually verified.

## Engine systems (Phase 1 of the request)

How each system is built, what checks it, and what is still open. A system marked "tested" has a suite that drives it
with real cards; "open" lists what the suites and audits say is missing.

| System | Where | Checked by | Status and what is open |
|---|---|---|---|
| Turn structure, phases, steps | `engine.js` `takeTurn` | golden, fuzz, multiplayer | tested. Extra turns capped at 8 in a row (AUDIT 214) |
| Card text → effects | `effects.js` | cards (3,500 readings), coverage, mechanics, repairs, completions | regular expressions over Oracle text with a structured result (`fx`); each effect keeps the line it came from (coverage report, "not read" lines are listed). 20% of snapshot cards are not fully read |
| Keywords | `effects.js` `kwList`, `Game.has` | abilities | 99.4% of keyword lines read; status per keyword below |
| Activated abilities and costs | `engine.js` `canPay`, `payCost`; `effects.js` `parseCostText` | abilities, repairs (once each turn), mana | tested. 81.7% of activated lines read |
| Triggered abilities | `triggers.js`, `stack.js` | stack, abilities, rules | tested: APNAP order, intervening if, delayed and reflexive triggers. 85.6% of triggered lines read |
| Static and continuous effects | `engine.js` `setLayer`, `bonus`, `Game.humility` | rules (R22), abilities | incomplete: layers done for 7b-7d and Humility; no full rule 613 order with dependencies (AUDIT 212) |
| Replacement and prevention | `replacements.js` | replacements | tested for zone changes, draws, damage to players and (from rules 31) to permanents, tokens, entering. Six more prevention cards read in batch 4; see UNSUPPORTED_MECHANICS.md for the rest |
| State-based actions | `triggers.js` `sba` | rules, invariants (self-test) | tested |
| Stack and priority | `stack.js` | stack (scripted priority with real cards) | tested: no response cap, counterspells, abilities that outlive their source. Split second is handled in code but no stack test names it (3 of 6 snapshot cards full) |
| Combat | `combat.js`, `combatai.js`, `attackplan.js` | attacks, abilities, rules | tested: split attacks over several opponents, planeswalkers, battles, first and double strike, trample with deathtouch. Banding is missing |
| Multiplayer | `engine.js`, `triggers.js` `loseTogether` | multiplayer | tested: 2 and 4 players, leaving and conceding (800.4a) |
| Mana and payment | `mana.js` | mana | tested: hybrid, two-brid, Phyrexian, spend restrictions, unbounded mana. Snow mana is handled in code but no test names it |
| Zones and zone changes | `zones.js` | replacements, abilities, interactions | tested. Named counters stayed on a card that left the battlefield until rules 28 (fixed in batch 1) |
| Tokens | `zones.js` `createToken`, `resolve.js` | replacements (token doublers), interactions | tested |
| Counters | `o.counters` (+1/+1 and -1/-1 as one number), `o.named` (every other kind), player counters | interactions | +1/+1 and -1/-1 tested. Stun, shield, finality (batch 1), rad and hone (batch 2) have their rules; the board shows them as badges and player chips. Counter doublers apply to every kind and to player counters (batch 3), proliferate to every kind |
| Copies | `Game.becomeCopy`, `copySpell`, `copyAbility` | interactions, stack | tested for clones and spell copies; layer 1 interactions with other layers open (AUDIT 212) |
| Commander rules | `engine.js`, `decks.js` | multiplayer, golden | tested: tax, zone choice, commander damage, partner pairs, color identity |
| Loops and combos | `loops.js`, `comboplay.js`, `looprun.js` | loops, combos, looprun | tested; a loop the engine can't play out is marked, never granted |
| AI decisions | `ai.js`, `combatai.js`, `lookahead.js` | ai, hidden (never reads hidden cards) | tested on fixed boards; new mechanics need their own values (each batch adds them) |
| Interface | `main.js`, `human.js`, `ui.js` | uitest.html (browser), ids, csslint | person prompts for targets, modes, attacks, blockers, loop counts; not re-run in this audit |
| Logs and replays | `engine.js` `log`, `replaydata.js` | replay, golden | tested; every rules change is gated by a RULES version so old replays stay exact |

## Mechanics inventory

Generated by `node tools/mechanics-inventory.mjs` after batch 19 (rules 48, version 1.89.0). Rerun it after each batch and paste the
output here.


### A. Card types and characteristics

| Mechanic | Status | Code mentions (files) | Test files | Snapshot full | Roadmap | Why |
|---|---|---|---|---|---|---|
| creature | 1 implemented, tested | 2091 (39) | 19 |  |  | handled and named in tests |
| artifact | 1 implemented, tested | 359 (22) | 10 |  |  | handled and named in tests |
| enchantment | 1 implemented, tested | 148 (18) | 5 |  |  | handled and named in tests |
| instant | 1 implemented, tested | 192 (17) | 8 |  |  | handled and named in tests |
| sorcery | 1 implemented, tested | 157 (20) | 6 |  |  | handled and named in tests |
| planeswalker | 1 implemented, tested | 176 (23) | 4 |  |  | handled and named in tests |
| battle | 1 implemented, tested | 1525 (38) | 19 |  |  | handled and named in tests |
| land | 1 implemented, tested | 1126 (42) | 17 |  |  | handled and named in tests |
| legendary | 1 implemented, tested | 128 (17) | 9 |  |  | handled and named in tests |
| equipment | 1 implemented, tested | 54 (8) | 3 |  |  | handled and named in tests |
| aura | 1 implemented, tested | 82 (10) | 5 |  |  | handled and named in tests |
| vehicle | 1 implemented, tested | 19 (9) | 1 |  |  | handled and named in tests |
| token | 1 implemented, tested | 510 (25) | 13 |  |  | handled and named in tests |
| copy of a permanent | 1 implemented, tested | 34 (8) | 3 |  |  | handled and named in tests |
| copy of a spell | 7 implemented, no test names it | 15 (4) | 0 |  |  | handled in code, no test names it |
| modal double-faced | 1 implemented, tested | 9 (4) | 1 |  |  | handled and named in tests |
| transform | 3 incorrect on some cards | 54 (14) | 3 | 17/32 |  | some snapshot cards misread (partial 10, unsupported 2, restriction 2, incorrect 1) |
| split card | 1 implemented, tested | 209 (33) | 27 |  |  | handled and named in tests |
| adventure | 1 implemented, tested | 23 (6) | 2 |  |  | handled and named in tests |
| prototype | 1 implemented, tested | 11 (5) | 9 |  |  | handled and named in tests |
| mutate | 1 implemented, tested | 70 (6) | 1 |  |  | handled and named in tests |
| class | 7 implemented, no test names it | 10 (2) | 0 |  |  | handled in code, no test names it |
| saga | 1 implemented, tested | 37 (8) | 1 |  |  | handled and named in tests |
| room | 1 implemented, tested | 304 (18) | 4 |  |  | handled and named in tests |
| case | 1 implemented, tested | 36 (11) | 12 |  |  | handled and named in tests |
| ongoing scheme | n/a out of scope | 32 (10) | 2 |  |  | Archenemy schemes are not a format the table offers |
| meld | 1 implemented, tested | 5 (2) | 1 |  |  | handled and named in tests |
| flip card | 1 implemented, tested | 34 (11) | 4 |  |  | handled and named in tests |

### B1. Combat keywords

| Mechanic | Status | Code mentions (files) | Test files | Snapshot full | Roadmap | Why |
|---|---|---|---|---|---|---|
| flying | 1 implemented, tested | 69 (12) | 10 | 208/266 |  | handled and named in tests |
| reach | 1 implemented, tested | 82 (21) | 10 | 27/34 |  | handled and named in tests |
| first strike | 1 implemented, tested | 36 (6) | 5 | 26/32 |  | handled and named in tests |
| double strike | 1 implemented, tested | 37 (9) | 5 | 8/10 |  | handled and named in tests |
| deathtouch | 1 implemented, tested | 62 (10) | 6 | 30/36 |  | handled and named in tests |
| lifelink | 3 incorrect on some cards | 41 (10) | 5 | 36/49 |  | some snapshot cards misread (partial 4, unsupported 6, incorrect 2, restriction 1) |
| trample | 1 implemented, tested | 58 (9) | 5 | 72/94 |  | handled and named in tests |
| vigilance | 1 implemented, tested | 43 (10) | 6 | 46/54 |  | handled and named in tests |
| menace | 3 incorrect on some cards | 49 (9) | 4 | 18/26 |  | some snapshot cards misread (incorrect 1, partial 5, unsupported 2) |
| haste | 1 implemented, tested | 115 (13) | 6 | 37/44 |  | handled and named in tests |
| defender | 1 implemented, tested | 33 (7) | 5 | 15/18 |  | handled and named in tests |
| fear | 1 implemented, tested | 18 (5) | 2 |  |  | handled and named in tests |
| intimidate | 1 implemented, tested | 7 (3) | 1 |  |  | handled and named in tests |
| shadow | 1 implemented, tested | 12 (4) | 1 |  |  | handled and named in tests |
| horsemanship | 1 implemented, tested | 7 (3) | 1 |  |  | handled and named in tests |
| skulk | 1 implemented, tested | 5 (3) | 1 |  |  | handled and named in tests |
| flanking | 7 implemented, no test names it | 7 (3) | 0 |  |  | handled in code, no test names it |
| bushido | 1 implemented, tested | 6 (3) | 1 |  |  | handled and named in tests |
| rampage | 7 implemented, no test names it | 5 (3) | 0 |  |  | handled in code, no test names it |
| banding | 2 incomplete | 27 (4) | 1 |  |  | rules 36 (batch 9): attacking bands (the AI, or a person clicks the creatures), a creature blocking one member blocks the band, the attacking player divides that blocker's damage, and the defending player divides an attacker's damage among blockers with banding (combat.js formBands36, bandUnion36, combatDamage); "bands with other [quality]" read and checked. Not yet: the AI's attack and block plans don't weigh bands, "becomes blocked" by an effect (702.22i), and banding or "bands with other" granted by another permanent (Adventurers' Guildhouse) |
| protection | 2 incomplete | 80 (11) | 5 | 6/9 |  | only 6/9 snapshot cards fully read |
| landwalk | 2 incomplete | 13 (2) | 1 | 3/5 |  | only 3/5 snapshot cards fully read |
| exalted | 7 implemented, no test names it | 11 (5) | 0 |  |  | handled in code, no test names it |
| annihilator | 1 implemented, tested | 7 (4) | 1 | 7/8 |  | handled and named in tests |
| infect | 1 implemented, tested | 8 (3) | 1 | 5/5 |  | handled and named in tests |
| wither | 7 implemented, no test names it | 10 (5) | 0 |  |  | handled in code, no test names it |
| toxic | 1 implemented, tested | 10 (4) | 1 | 5/6 |  | handled and named in tests |
| afflict | 1 implemented, tested | 7 (4) | 1 |  |  | handled and named in tests |
| melee | 7 implemented, no test names it | 8 (3) | 0 |  |  | handled in code, no test names it |
| myriad | 7 implemented, no test names it | 4 (1) | 0 | 4/4 |  | handled in code, no test names it |
| battle cry | 1 implemented, tested | 8 (4) | 1 |  |  | handled and named in tests |
| dethrone | 7 implemented, no test names it | 7 (3) | 0 |  |  | handled in code, no test names it |
| provoke | 1 implemented, tested | 18 (2) | 1 |  |  | rules 35 (batch 8): as it attacks, a creature the defending player controls untaps and must block it if able (combat.js attackKeywords35 and the blocker step); tested with Brontotherium |
| frenzy | 1 implemented, tested | 9 (2) | 1 |  |  | rules 35 (batch 8): +N/+0 when not blocked (combat.js blockKeywords); the only card is an Un-set card, so it is tested on Grizzly Bears given the keyword |
| renown | 1 implemented, tested | 23 (5) | 1 |  |  | rules 35 (batch 8): +1/+1 counters and "renowned" the first time it deals combat damage to a player (resolve.js renown35); "is renowned" conditions read; tested with Goblin Glory Chaser. "When it becomes renowned" triggers (Relic Seeker) are unread |
| boast | 1 implemented, tested | 8 (2) | 1 |  |  | rules 35 (batch 8): only if it attacked this turn and once each turn (engine.js canActivateRaw); before, boast abilities were usable any time; tested with Fearless Liberator |
| saddle | 2 incomplete | 52 (5) | 1 |  |  | rules 35 (batch 8): saddle N as a sorcery (Game.saddle35, the AI and a person), "whenever ~ attacks while saddled" only when saddled; tested with Bulwark Ox. "Isn't saddled" conditions and "a creature that saddled it" (The Gitrog, Calamity) are unread |
| firebending | 2 incomplete | 8 (2) | 1 |  |  | rules 35 (batch 8): N red mana as it attacks, kept until combat ends; tested with Zuko, Exiled Prince. Firebending X is unread |

### B2. Permanent keywords

| Mechanic | Status | Code mentions (files) | Test files | Snapshot full | Roadmap | Why |
|---|---|---|---|---|---|---|
| indestructible | 1 implemented, tested | 67 (9) | 4 | 44/49 |  | handled and named in tests |
| hexproof | 1 implemented, tested | 55 (8) | 6 | 5/5 |  | handled and named in tests |
| shroud | 1 implemented, tested | 18 (5) | 1 |  |  | handled and named in tests |
| ward | 1 implemented, tested | 63 (7) | 4 | 23/29 |  | handled and named in tests |
| flash | 3 incorrect on some cards | 126 (12) | 5 | 43/59 |  | some snapshot cards misread (partial 10, unsupported 1, incorrect 4, restriction 1) |
| changeling | 1 implemented, tested | 13 (5) | 1 | 11/12 |  | handled and named in tests |
| persist | 1 implemented, tested | 51 (5) | 2 | 4/4 |  | handled and named in tests |
| undying | 1 implemented, tested | 19 (4) | 3 |  |  | handled and named in tests |
| modular | 1 implemented, tested | 12 (4) | 1 |  |  | handled and named in tests |
| graft | 1 implemented, tested | 28 (5) | 1 |  |  | rules 37 (batch 10): enters with N +1/+1 counters; another creature entering lets its controller move one (zones.js entered, resolve.js graft37; the AI moves it onto its own creature unless that would kill a creature with graft); tested with Llanowar Reborn and Simic Initiate |
| evolve | 7 implemented, no test names it | 10 (4) | 0 | 4/4 |  | handled in code, no test names it |
| adapt | 3 incorrect on some cards | 6 (3) | 0 | 2/3 |  | some snapshot cards misread (incorrect 1) |
| monstrosity | 7 implemented, no test names it | 2 (1) | 0 |  |  | handled in code, no test names it |
| regenerate | 1 implemented, tested | 22 (6) | 3 | 13/14 |  | handled and named in tests |
| umbra armor / totem armor | 7 implemented, no test names it | 13 (2) | 0 |  |  | handled in code, no test names it |
| bestow | 3 incorrect on some cards | 74 (8) | 1 | 1/3 |  | some snapshot cards misread (incorrect 1, partial 1) |
| equip | 1 implemented, tested | 137 (10) | 4 | 72/84 |  | handled and named in tests |
| reconfigure | 1 implemented, tested | 23 (4) | 1 | 3/3 |  | handled and named in tests |
| crew | 3 incorrect on some cards | 101 (8) | 1 | 9/13 |  | some snapshot cards misread (partial 3, incorrect 1) |
| fortify | 1 implemented, tested | 12 (4) | 1 |  |  | rules 37 (batch 10): an ability that attaches the Fortification to a land you control, as a sorcery; "fortified land has …" read; tested with Darksteel Garrison. Its "whenever fortified land becomes tapped" trigger is unread |
| living weapon | 1 implemented, tested | 2 (1) | 1 | 3/3 |  | handled and named in tests |
| for mirrodin | 1 implemented, tested | 3 (1) | 1 |  |  | handled and named in tests |
| soulbond | 7 implemented, no test names it | 4 (1) | 0 |  |  | handled in code, no test names it |
| level up | 5 missing | 0 (0) | 0 |  |  | no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md) |
| outlast | 1 implemented, tested | 6 (2) | 1 |  |  | handled and named in tests |
| fabricate | 1 implemented, tested | 4 (1) | 1 |  |  | handled and named in tests |
| backup | 1 implemented, tested | 5 (2) | 1 |  |  | handled and named in tests |
| training | 7 implemented, no test names it | 15 (4) | 0 |  |  | handled in code, no test names it |
| mentor | 1 implemented, tested | 8 (3) | 1 |  |  | handled and named in tests |
| riot | 7 implemented, no test names it | 11 (3) | 0 |  |  | handled in code, no test names it |
| decayed | 7 implemented, no test names it | 9 (5) | 0 |  |  | handled in code, no test names it |
| unleash | 1 implemented, tested | 27 (4) | 1 |  |  | rules 37 (batch 10): may enter with a +1/+1 counter (a person is asked; the AI unless its life is low) and can't block while it has one; tested with Rakdos Cackler |
| reinforce | 1 implemented, tested | 8 (2) | 1 |  |  | rules 37 (batch 10): from the hand like channel, N +1/+1 counters on target creature (engine.js cycle); tested with Burrenton Bombardier |
| sunburst | 1 implemented, tested | 10 (1) | 1 |  |  | rules 37 (batch 10): a +1/+1 counter (or a charge counter on a noncreature) for each color of mana spent to cast it (engine.js, from convergeOf); tested with Suntouched Myr and Pentad Prism |
| aura swap | 1 implemented, tested | 9 (3) | 1 |  |  | rules 37 (batch 10): exchanges the Aura with an Aura card in the hand, attached to the same object (resolve.js auraSwap37; a person picks the card); tested with Arcanum Wings and Rancor |
| transfigure | 1 implemented, tested | 5 (2) | 1 |  |  | rules 37 (batch 10): sacrifice it, search for a creature card with the same mana value onto the battlefield, as a sorcery; tested with Fleshwrither |
| increment | 1 implemented, tested | 16 (4) | 1 |  |  | rules 37 (batch 10): a +1/+1 counter when a spell is cast with more mana than its power or toughness (an intervening if); tested with Ambitious Augmenter |
| power-up | 1 implemented, tested | 11 (3) | 1 |  |  | rules 37 (batch 10): activate only once, its cost reduced by the mana cost the turn it entered; the line is now read (it wasn't: the hyphen); tested with Quicksilver, Brash Blur. Some power-up effects are partly read (Nick Fury's double-faced choice) |
| tiered | 1 implemented, tested | 21 (3) | 1 |  |  | rules 37 (batch 10): one mode, its cost paid on top (a person picks it, the AI the most useful the mana pays for); before, every mode happened at once (stronger than printed); tested with Fire Magic. Some mode texts are unread (Restoration Magic's first mode) |
| cipher | 1 implemented, tested | 21 (4) | 1 |  |  | rules 41 (batch 14): the card may be exiled encoded on a creature you control (a person picks; the AI the most evasive); whenever that creature deals combat damage to a player, a copy is cast free (engine.js cipher41, combat.js, resolve.js cipherCast41); tested with Last Thoughts on Benthic Infiltrator |
| ingest | 1 implemented, tested | 13 (3) | 1 |  |  | rules 41 (batch 14): combat damage to a player exiles the top card of their library (resolve.js ingest41); tested with Benthic Infiltrator |
| ripple | 1 implemented, tested | 17 (2) | 1 |  |  | rules 41 (batch 14): a cast trigger: reveal the top N, cast the cards with the same name free, the rest to the bottom (resolve.js ripple41); tested with Surging Flame |
| demonstrate | 1 implemented, tested | 19 (2) | 1 |  |  | rules 41 (batch 14): a copy for the caster and one for the opponent they choose (a person is asked; the AI when the spell is worth more to it than to the opponent who gains least); tested with Excavation Technique |
| forecast | 1 implemented, tested | 26 (2) | 1 |  |  | rules 41 (batch 14): used from the hand during your upkeep, once each turn (Game.forecast41; a person is asked); on an instant or sorcery the forecast line was read as part of the spell (stronger than printed), kept for older games; tested with Proclamation of Rebirth and Skyscribing. Proclamation's own spell text (up to three cards) is unread |
| hidden agenda | 4 recognised, not simulated | 0 (0) | 0 |  |  | conspiracy cards are used only in Conspiracy drafts, which the game doesn't have; not simulated (UNSUPPORTED_MECHANICS.md) |
| devour | 7 implemented, no test names it | 9 (3) | 0 |  |  | handled in code, no test names it |
| exploit | 7 implemented, no test names it | 20 (3) | 0 |  |  | handled in code, no test names it |
| tribute | 7 implemented, no test names it | 12 (4) | 0 |  |  | handled in code, no test names it |
| cumulative upkeep | 7 implemented, no test names it | 7 (3) | 0 |  |  | handled in code, no test names it |
| echo | 7 implemented, no test names it | 27 (4) | 0 |  |  | handled in code, no test names it |
| vanishing | 7 implemented, no test names it | 14 (5) | 0 |  |  | handled in code, no test names it |
| fading | 1 implemented, tested | 11 (5) | 1 |  |  | handled and named in tests |
| phasing | 1 implemented, tested | 3 (1) | 1 |  |  | handled and named in tests |
| station | 7 implemented, no test names it | 25 (5) | 0 | 10/11 |  | handled in code, no test names it |
| exhaust | 1 implemented, tested | 9 (2) | 1 |  |  | rules 37 (batch 10): activate only once (before, exhaust abilities had no limit: stronger than printed); tested with Riverchurn Monument. Some exhaust effects are unread (Skyserpent Seeker's reveal) |
| living metal | 1 implemented, tested | 9 (4) | 1 |  |  | rules 43 (batch 16): an artifact creature during its controller's turn (Game.refreshUB43, on each state-based check and untap step; undone by a transform); tested with Goldbug |
| job select | 1 implemented, tested | 3 (1) | 1 |  |  | rules 43 (batch 16): a 1/1 colorless Hero token, then the Equipment is attached to it (the For Mirrodin! effect); tested with Paladin's Arms |
| storied | 1 implemented, tested | 10 (3) | 1 |  |  | rules 43 (batch 16): an enduring story once you control three artifacts, Sagas and/or legendary permanents with a storied permanent (Game.refreshUB43) and "as long as / if you have an enduring story"; tested with Ori, Keeper of Songs |
| ∞ (infinity) | 1 implemented, tested | 9 (4) | 1 |  |  | rules 42 (batch 15): "∞ — [ability]" works only while harnessed (effects.js gate harness42, triggers.js); tested with The Soul Stone |
| space sculptor | 4 recognised, not simulated | 0 (0) | 0 |  |  | one card (Space Beleren, an Unfinity card); sector designations are not simulated (UNSUPPORTED_MECHANICS.md) |
| double agenda | 4 recognised, not simulated | 0 (0) | 0 |  |  | a hidden agenda variant on conspiracy cards, used only in Conspiracy drafts, which the game doesn't have (UNSUPPORTED_MECHANICS.md) |

### B3. Casting keywords

| Mechanic | Status | Code mentions (files) | Test files | Snapshot full | Roadmap | Why |
|---|---|---|---|---|---|---|
| flashback | 1 implemented, tested | 56 (6) | 3 | 17/19 |  | handled and named in tests |
| retrace | 1 implemented, tested | 21 (3) | 1 |  |  | rules 34 (batch 7): cast from the graveyard with a land card discarded (mana.js castMode retrace34); tested with Flame Jab |
| escape | 1 implemented, tested | 71 (14) | 3 |  |  | handled and named in tests |
| madness | 1 implemented, tested | 31 (7) | 1 |  |  | handled and named in tests |
| suspend | 1 implemented, tested | 47 (6) | 4 | 6/7 |  | handled and named in tests |
| foretell | 1 implemented, tested | 18 (2) | 1 | 4/5 |  | handled and named in tests |
| plot | 2 incomplete | 19 (2) | 1 | 2/3 |  | only 2/3 snapshot cards fully read |
| miracle | 3 incorrect on some cards | 22 (3) | 0 | 2/3 |  | some snapshot cards misread (incorrect 1) |
| overload | 2 incomplete | 14 (3) | 0 | 6/9 |  | only 6/9 snapshot cards fully read |
| buyback | 1 implemented, tested | 16 (3) | 1 |  |  | handled and named in tests |
| kicker | 2 incomplete | 23 (3) | 3 | 6/10 |  | only 6/10 snapshot cards fully read |
| multikicker | 1 implemented, tested | 3 (1) | 1 |  |  | handled and named in tests |
| replicate | 1 implemented, tested | 21 (2) | 1 |  |  | rules 33 (batch 6): paid again as many times as chosen (engine.js replicate33), a copy for each, with new targets; tested with Train of Thought |
| storm | 1 implemented, tested | 44 (9) | 6 | 7/7 |  | handled and named in tests |
| cascade | 1 implemented, tested | 32 (5) | 1 | 3/4 |  | handled and named in tests |
| discover | 2 incomplete | 13 (5) | 1 | 4/6 |  | only 4/6 snapshot cards fully read |
| convoke | 1 implemented, tested | 31 (3) | 2 | 10/11 |  | handled and named in tests |
| delve | 1 implemented, tested | 40 (5) | 3 | 3/3 |  | handled and named in tests |
| improvise | 7 implemented, no test names it | 10 (2) | 0 | 3/3 |  | handled in code, no test names it |
| affinity | 1 implemented, tested | 9 (2) | 2 | 4/5 |  | handled and named in tests |
| surge | 5 missing | 4 (4) | 1 |  |  | no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md) |
| prowl | 1 implemented, tested | 31 (5) | 1 |  | 701 | rules 46 (batch 20): an alternative cost once a source you control with one of its creature types dealt combat damage to a player this turn (combat.js records the types; mana.js castMode prowl46), and "if its prowl cost was paid"; tested with Latchkey Faerie and Stinkdrinker Bandit |
| offering | 5 missing | 1 (1) | 0 |  |  | no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md) |
| splice | 1 implemented, tested | 129 (20) | 7 |  |  | rules 38 (batch 11): as an Arcane spell is cast, cards with splice in the hand can be revealed and their costs paid; their spell text is added after the spell's own with its own targets, and they stay in hand (engine.js cast; a person picks from a list, the AI the cards worth their cost); tested with Glacial Ray, Desperate Ritual and Reach Through Mists. Splice costs that aren't mana are unread |
| fuse | 1 implemented, tested | 17 (5) | 1 |  |  | engine.js canFuse and the fuse casting mode (both halves from the hand; the AI uses it); tested with Wear // Tear in batch 5. (The first audit wrongly listed it as plain text: reminderOnly only skips the keyword line) |
| entwine | 7 implemented, no test names it | 11 (1) | 0 |  |  | handled in code, no test names it |
| escalate | 1 implemented, tested | 12 (1) | 1 |  |  | handled and named in tests |
| spree | 2 incomplete | 22 (3) | 0 | 5/8 |  | only 5/8 snapshot cards fully read |
| evoke | 1 implemented, tested | 37 (4) | 1 | 6/7 |  | handled and named in tests |
| dash | 1 implemented, tested | 33 (8) | 1 |  |  | handled and named in tests |
| blitz | 1 implemented, tested | 32 (6) | 1 |  |  | handled and named in tests |
| emerge | 1 implemented, tested | 32 (3) | 1 |  |  | rules 33 (batch 6): a casting mode (mana.js castMode emerge33) when the full cost is out of reach; the creature sacrificed lowers the generic part; tested with Wretched Gryff |
| spectacle | 7 implemented, no test names it | 13 (3) | 0 |  |  | handled in code, no test names it |
| ninjutsu | 3 incorrect on some cards | 17 (4) | 1 | 4/9 |  | some snapshot cards misread (partial 4, incorrect 1) |
| jump-start | 7 implemented, no test names it | 7 (4) | 0 |  |  | handled in code, no test names it |
| aftermath | 7 implemented, no test names it | 11 (3) | 0 |  |  | handled in code, no test names it |
| rebound | 7 implemented, no test names it | 18 (4) | 0 | 3/4 |  | handled in code, no test names it |
| unearth | 2 incomplete | 43 (8) | 2 | 2/3 |  | only 2/3 snapshot cards fully read |
| embalm | 1 implemented, tested | 16 (3) | 1 |  |  | handled and named in tests |
| eternalize | 1 implemented, tested | 16 (3) | 1 |  |  | handled and named in tests |
| encore | 7 implemented, no test names it | 10 (2) | 0 | 3/3 |  | handled in code, no test names it |
| disturb | 2 incomplete | 31 (7) | 1 |  |  | rules 34 (batch 7): cast transformed from the graveyard (engine.js castDisturb34) and exiled instead of going to a graveyard (replacements.js moveDefs); tested with Beloved Beggar. A back face that is an Aura (Catlike Curiosity) is not tested |
| casualty | 2 incomplete | 21 (2) | 1 |  |  | rules 32 (batch 5): for instants and sorceries; from rules 33 its copy may choose new targets; tested with Cut Your Losses. Casualty on permanent spells is not handled |
| squad | 5 missing | 0 (0) | 0 |  |  | no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md) |
| cleave | 7 implemented, no test names it | 32 (5) | 0 |  |  | handled in code, no test names it |
| bargain | 1 implemented, tested | 36 (3) | 1 |  |  | rules 33 (batch 6): the sacrifice is offered as the spell is cast (engine.js bargainPick33), before the cost ("costs {2} less if it's bargained"); tested with Johann's Stopgap, Candy Grapple and Torch the Tower (whose bargained branch is misread, so the AI leaves it) |
| gift | 1 implemented, tested | 68 (7) | 2 | 4/8 |  | rules 39 (batch 12): the gift can be promised to an opponent as the spell is cast (a person is asked; the AI when the promise adds more than the gift is worth, to the opponent it fears least); the gift (a card, Food, Treasure, tapped Fish, Octopus, extra turn) comes before an instant's other effects or as a permanent enters, and "if the gift was (n't) promised" is checked (engine.js cast, resolve.js gift39, triggers.js evalCond); tested with Into the Flood Maw, Scrapshooter and Wear Down. Some of the promised halves are unread (Wear Down's two targets) |
| impending | 2 incomplete | 37 (7) | 0 | 2/3 |  | only 2/3 snapshot cards fully read |
| warp | 1 implemented, tested | 12 (2) | 1 | 8/8 |  | handled and named in tests |
| conspire | 1 implemented, tested | 18 (2) | 1 |  |  | rules 33 (batch 6): tap two creatures sharing a color (conspire33), one copy with a new target; tested with Gleeful Sabotage |
| assist | 2 incomplete | 12 (2) | 1 |  | 701 | rules 46 (batch 20): in team games (Two-Headed Giant, Kingdoms) a teammate pays part of the generic cost (a person is asked how much; the AI pays all it can); tested with Huddle Up. Outside teams opponents never help, so no one is asked; Huddle Up's "two target players each draw" reads as one draw |
| undaunted | 1 implemented, tested | 9 (2) | 1 |  |  | rules 33 (batch 6): {1} less per opponent (mana.js costOf); tested with Sublime Exhalation |
| harmonize | 2 incomplete | 35 (4) | 2 |  |  | rules 34 (batch 7): cast from the graveyard, one creature tapped lowers the generic part by its power (harmonizePick34), then exiled; tested with Unending Whisper. With {X} in the cost (Nature's Rhythm, Zenith Festival) the power lowers only the fixed generic part |
| sneak | 5 missing | 1 (1) | 1 |  |  | no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md) |
| mayhem | 2 incomplete | 18 (4) | 1 |  |  | rules 34 (batch 7): cast from the graveyard for the mayhem cost if discarded this turn (zones.js discard marks it); tested with Electro's Bolt. Mayhem without a cost (a land played from the graveyard: Oscorp Industries) is not handled |
| web-slinging | 1 implemented, tested | 12 (4) | 1 |  | 701 | rules 46 (batch 20): an alternative cost with a tapped creature you control returned to hand (a person picks; the AI its least valuable); tested with Spider-Man, Brooklyn Visionary. "X is the returned creature's mana value" (Scarlet Spider) is unread |
| freerunning | 1 implemented, tested | 12 (5) | 1 |  | 701 | rules 46 (batch 20): an alternative cost once an Assassin or a commander you control dealt combat damage to a player this turn; tested with Eagle Vision and Achilles Davenport |
| channel | 1 implemented, tested | 40 (5) | 2 | 6/7 |  | handled and named in tests |
| transmute | 7 implemented, no test names it | 4 (2) | 0 | 3/3 |  | handled in code, no test names it |
| dredge | 7 implemented, no test names it | 25 (4) | 0 | 4/4 |  | handled in code, no test names it |
| hideaway | 1 implemented, tested | 14 (3) | 1 | 3/4 |  | handled and named in tests |
| companion | 1 implemented, tested | 82 (12) | 1 |  |  | handled and named in tests |
| recover | 2 incomplete | 21 (3) | 1 |  |  | rules 34 (batch 7): when a creature is put into your graveyard, pay to return the card or exile it (zones.js move, resolve.js recover34); tested with Sun's Bounty. Recover with a life cost (Garza's Assassin) is unread |
| scavenge | 1 implemented, tested | 19 (3) | 1 |  |  | rules 34 (batch 7): a graveyard ability as a sorcery, +1/+1 counters equal to the card's power (engine.js graveAbility); tested with Deadbridge Goliath |
| soulshift | 1 implemented, tested | 5 (2) | 1 |  |  | rules 34 (batch 7): a dies trigger returning a Spirit card with mana value N or less (each instance separately); tested with Thief of Hope |
| gravestorm | 1 implemented, tested | 17 (2) | 1 |  |  | rules 34 (batch 7): a copy for each permanent put into a graveyard from the battlefield this turn, each with new targets; tested with Ominous Harvest |
| paradigm | 1 implemented, tested | 25 (3) | 1 | 2/3 |  | rules 34 (batch 7): exiled as it resolves; from the first time, a copy may be cast free at each first main phase (engine.js paradigm34, resolve.js paradigmCast34); tested with Decorum Dissertation |
| more than meets the eye | 1 implemented, tested | 7 (3) | 1 |  |  | rules 43 (batch 16): cast converted (back face up) for its cost when the full cost is out of reach (mana.js castMode mtmte43, Game.castMtmte43); "convert ~" transforms it back; tested with Goldbug, Humanity's Ally |
| teamwork | 1 implemented, tested | 37 (6) | 1 |  |  | rules 43 (batch 16): an optional additional cost, tapping creatures with total power N or more (Game.teamCrew43; a person is asked, the AI when those creatures couldn't attack anyway), and "if this spell was cast using teamwork"; tested with Heroic Teamwork. Heroic Teamwork's own pump and Team Tactics' teamwork rider are unread |
| beam me up | 1 implemented, tested | 8 (2) | 1 |  |  | rules 43 (batch 16): an instant or sorcery cast from the graveyard for its cost and a creature you control returned to hand (a person picks; the AI its least valuable), then exiled; tested with Boarding Action |
| prepared | 2 incomplete | 20 (5) | 1 | 3/4 |  | rules 43 (batch 16): a preparation card's prepare spell (scryfall.js prepareFace); "enters prepared" and "becomes prepared" make a copy in exile its controller may cast (Game.prepare43), which unprepares it; tested with Studious First-Year. Several conditions for becoming prepared are unread (Emeritus of Woe, Scheming Silvertongue) |

### B4. Keyword actions and other mechanics

| Mechanic | Status | Code mentions (files) | Test files | Snapshot full | Roadmap | Why |
|---|---|---|---|---|---|---|
| cycling | 1 implemented, tested | 31 (4) | 2 | 54/54 |  | handled and named in tests |
| typecycling | 7 implemented, no test names it | 1 (1) | 0 | 5/5 |  | handled in code, no test names it |
| landcycling | 1 implemented, tested | 7 (4) | 2 | 4/4 |  | handled and named in tests |
| morph | 1 implemented, tested | 29 (5) | 1 |  |  | handled and named in tests |
| megamorph | 7 implemented, no test names it | 8 (4) | 0 |  |  | handled in code, no test names it |
| disguise | 1 implemented, tested | 15 (5) | 1 |  |  | handled and named in tests |
| cloak | 7 implemented, no test names it | 17 (3) | 0 |  |  | handled in code, no test names it |
| manifest | 1 implemented, tested | 16 (4) | 1 |  |  | handled and named in tests |
| manifest dread | 7 implemented, no test names it | 4 (1) | 0 |  |  | handled in code, no test names it |
| explore | 7 implemented, no test names it | 8 (4) | 0 |  |  | handled in code, no test names it |
| investigate | 2 incomplete | 1 (1) | 0 | 2/3 |  | only 2/3 snapshot cards fully read |
| connive | 7 implemented, no test names it | 6 (3) | 0 | 3/3 |  | handled in code, no test names it |
| surveil | 7 implemented, no test names it | 13 (5) | 0 | 20/22 |  | handled in code, no test names it |
| scry | 1 implemented, tested | 236 (27) | 12 | 42/51 |  | handled and named in tests |
| mill | 3 incorrect on some cards | 150 (14) | 5 | 56/77 |  | some snapshot cards misread (partial 14, unsupported 4, incorrect 1, restriction 2) |
| populate | 7 implemented, no test names it | 6 (3) | 0 | 4/4 |  | handled in code, no test names it |
| proliferate | 1 implemented, tested | 26 (4) | 1 | 31/37 |  | handled and named in tests |
| amass | 7 implemented, no test names it | 2 (1) | 0 | 5/6 |  | handled in code, no test names it |
| goad | 2 incomplete | 43 (9) | 1 | 9/16 |  | only 9/16 snapshot cards fully read |
| monarch | 1 implemented, tested | 42 (7) | 2 |  |  | handled and named in tests |
| initiative | 7 implemented, no test names it | 33 (7) | 0 |  |  | handled in code, no test names it |
| dungeon / venture | 1 implemented, tested | 140 (11) | 2 |  |  | handled and named in tests |
| day and night | 7 implemented, no test names it | 20 (4) | 0 |  |  | handled in code, no test names it |
| fight | 2 incomplete | 75 (11) | 6 | 13/18 |  | only 13/18 snapshot cards fully read |
| incubate | 1 implemented, tested | 8 (3) | 1 |  |  | rules 32 (batch 5): an Incubator artifact token with N counters and {2}: transform (resolve.js incubate32); tested with Sunfall |
| forage | 7 implemented, no test names it | 9 (3) | 0 |  |  | handled in code, no test names it |
| offspring | 1 implemented, tested | 4 (2) | 1 | 5/5 |  | handled and named in tests |
| collect evidence | 5 missing | 0 (0) | 0 |  |  | no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md) |
| the ring tempts you | 7 implemented, no test names it | 3 (1) | 0 |  |  | handled in code, no test names it |
| villainous choice | 2 incomplete | 11 (4) | 1 |  |  | rules 42 (batch 15): the facing player picks one of the two options and only that one happens (resolve.js villain42; the AI the option that costs it less); the older reading did both or half; tested with The Dalek Emperor and Damocles Base. Options the reader can't read leave the choice unread (This Is How It Ends), and The Valeyard's extra choice is not applied |
| time travel | 1 implemented, tested | 10 (4) | 1 |  |  | rules 42 (batch 15): add or remove a time counter on each suspended card and permanent with time counters; the last counter coming off casts a suspended card, ends impending or sacrifices a vanishing permanent (resolve.js timeTravel42; a person is asked for each); tested with Wibbly-wobbly, Timey-wimey and Rift Bolt |
| fateseal | 1 implemented, tested | 19 (4) | 1 |  |  | rules 42 (batch 15): look at the top N of an opponent's library, any number to the bottom (resolve.js fateseal42; a person picks the opponent and top or bottom for each card, the AI bottoms nonland cards); tested with Spin into Myth |
| detain | 1 implemented, tested | 36 (5) | 1 |  |  | rules 42 (batch 15): until the detainer's next turn the permanent can't attack, block or activate abilities (Game.detained42, cleared in their untap step); tested with Lyev Decree |
| behold | 2 incomplete | 23 (4) | 1 |  |  | rules 42 (batch 15): "you may behold a X" and "behold a X or pay {N}" as additional costs (Game.cast; a person picks the card or permanent) and "if a X was beheld"; tested with Caustic Exhale and Dispelling Exhale. Behold-and-exile (the Champions), behold on enter (Sarkhan, Dragon Ascendant), several creatures and Molten Exhale's flash are unread |
| harness | 1 implemented, tested | 34 (5) | 2 |  |  | rules 42 (batch 15): harness makes the permanent harnessed; its "∞ —" abilities work only then (effects.js gate harness42, triggers.js); tested with The Soul Stone |
| recruit | 1 implemented, tested | 10 (3) | 1 |  |  | rules 42 (batch 15): draw, discard, and a 1/1 Human Soldier when a nonland card was discarded (resolve.js recruit42); tested with Lake-town Lookout. Sound the Trumpets' "if that spell's mana value was 2 or less" is unread |
| empower jace | 1 implemented, tested | 5 (3) | 1 |  |  | rules 42 (batch 15): a blue Jace planeswalker token with "−1: Surveil 1" and "−3: Draw a card" is made if you have none, then gets N loyalty (zones.js createJace42); tested with Theorist's Proxy. Remnants of Beleren's replacement is unread |
| assimilate | 2 incomplete | 20 (4) | 1 |  |  | rules 42 (batch 15): a creature an opponent controls, or a creature card from a graveyard, becomes yours with a +1/+1 counter as a Borg artifact creature (resolve.js assimilate42); tested with Borg Queen, Perfection Manifest. Cards assimilated from among exiled or revealed cards (Borg Cube, Gift of Perfection) and Assimilate the Wounded's per-opponent targets are unread |
| earthbend | 2 incomplete | 1 (1) | 0 | 4/8 |  | only 4/8 snapshot cards fully read |
| airbend | 3 incorrect on some cards | 1 (1) | 0 | 1/4 |  | some snapshot cards misread (incorrect 1, partial 2) |
| waterbend | 3 incorrect on some cards | 1 (1) | 0 | 1/3 |  | some snapshot cards misread (incorrect 1, partial 1) |
| endure | 1 implemented, tested | 1 (1) | 1 |  |  | handled and named in tests |
| role token | 3 incorrect on some cards | 423 (22) | 0 | 1/4 |  | some snapshot cards misread (partial 2, incorrect 1) |
| clue | 7 implemented, no test names it | 23 (7) | 0 |  |  | handled in code, no test names it |
| food | 1 implemented, tested | 43 (8) | 3 | 20/23 |  | handled and named in tests |
| treasure | 1 implemented, tested | 69 (9) | 6 | 84/106 |  | handled and named in tests |
| blood token | 1 implemented, tested | 47 (11) | 10 |  |  | handled and named in tests |
| map token | 7 implemented, no test names it | 1 (1) | 0 |  |  | handled in code, no test names it |
| powerstone | 7 implemented, no test names it | 7 (5) | 0 |  |  | handled in code, no test names it |
| lander token | 1 implemented, tested | 3 (2) | 1 |  |  | rules 43 (batch 16): "{2}, {T}, Sacrifice: search for a basic land, tapped" (zones.js createArtifactToken); tested with Galactic Wayfarer |
| mutagen token | 1 implemented, tested | 3 (2) | 1 |  |  | rules 43 (batch 16): "{1}, {T}, Sacrifice: a +1/+1 counter on target creature, as a sorcery"; tested with Crustacean Commando |
| expend | 1 implemented, tested | 9 (2) | 1 |  |  | rules 43 (batch 16): "whenever you expend N" triggers when the mana spent on spells this turn reaches N (Game.expend43); tested with Bakersbane Duo |
| enweb | n/a out of scope | 0 (0) | 0 |  |  | no card has it (Scryfall search, 2026-11-26); listed from a second list of mechanics by mistake |
| attractions | 1 implemented, tested | 80 (10) | 2 |  |  | rules 48 (batch 19, 718): an "Attractions" section of a decklist (or any Attraction card) is an Attraction deck, shuffled in the command zone; open an Attraction (701.51), roll to visit as the precombat main phase begins and when told to (701.52, 702.159 visit abilities by lit-up number, Scryfall's attraction_lights), and the junkyard (718.6); tested with Deadbeat Attendant and Information Booth. The deck builder doesn't show the Attraction deck, and "whenever you roll to visit" triggers are unread |
| contraptions | n/a out of scope | 0 (0) | 0 |  |  | Contraptions, assemble and cranking are on Unstable's silver-bordered cards, legal in no format the table offers |
| stickers | 4 recognised, not simulated | 0 (0) | 0 |  |  | 47 Commander-legal Unfinity cards use stickers and tickets ({TK}); they need sticker sheets, which aren't cards in a decklist, so they are not simulated (UNSUPPORTED_MECHANICS.md) |

### B5. Counters

| Mechanic | Status | Code mentions (files) | Test files | Snapshot full | Roadmap | Why |
|---|---|---|---|---|---|---|
| +1/+1 counter | 1 implemented, tested | 76 (12) | 5 |  |  | handled and named in tests |
| -1/-1 counter | 1 implemented, tested | 14 (5) | 3 |  |  | handled and named in tests |
| loyalty counter | 7 implemented, no test names it | 5 (2) | 0 | 97/117 |  | handled in code, no test names it |
| charge counter | 1 implemented, tested | 14 (4) | 1 |  |  | handled and named in tests |
| poison counter | 1 implemented, tested | 97 (14) | 2 |  |  | handled and named in tests |
| experience counter | 1 implemented, tested | 14 (3) | 1 |  |  | rules 29 (batch 2): counted for "for each experience counter you have" (Otharri, tested); Meren of Clan Nel Toth is misread for another reason |
| energy counter | 1 implemented, tested | 29 (6) | 2 |  |  | handled and named in tests |
| rad counter | 1 implemented, tested | 36 (6) | 1 |  |  | rules 29 (batch 2): the 729.1 trigger at the precombat main phase (resolve.radiation, resolved without the stack like the monarch draw); each player / target player gets rad counters (Nuclear Fallout) |
| shield counter | 1 implemented, tested | 17 (8) | 1 |  |  | rules 28 (batch 1): replaces damage (resolve.damageObj) and destruction (zones.destroy, lethal-damage SBA); Titan of Industry mode, Diamond City |
| stun counter | 1 implemented, tested | 26 (5) | 1 |  |  | rules 28 (batch 1): replaces untapping in the untap step and in untap effects (Game.stunned); read on Mjölnir and Unstoppable Slasher; the trigger of Lulu, Stern Guardian is still unread |
| finality counter | 1 implemented, tested | 15 (5) | 1 |  |  | rules 28 (batch 1): graveyard-from-battlefield becomes exile (replacements.moveDefs), tested; the Meathook Massacre II lines that give it are still unread |
| hone counter | 1 implemented, tested | 4 (2) | 1 |  |  | rules 29 (batch 2): +1/+0 per hone counter on an Equipment (Game.bonus), tested; no snapshot card gives hone counters yet |
| time counter | 1 implemented, tested | 29 (6) | 3 |  |  | handled and named in tests |
| lore counter | 1 implemented, tested | 72 (13) | 5 |  |  | handled and named in tests |
| keyword counter | 1 implemented, tested | 22 (4) | 1 | 1101/1108 |  | handled and named in tests |
| oil counter | 7 implemented, no test names it | 2 (1) | 0 |  |  | handled in code, no test names it |

### B6. Ability words

| Mechanic | Status | Code mentions (files) | Test files | Snapshot full | Roadmap | Why |
|---|---|---|---|---|---|---|
| eerie | 7 implemented, no test names it | 0 (0) | 0 |  |  | 8/8 sampled cards read (16 on Scryfall) |
| delirium | 7 implemented, no test names it | 0 (0) | 0 | 3/4 |  | not named in code; read through its own words (3/4 snapshot cards full) |
| threshold | 7 implemented, no test names it | 8 (3) | 0 | 3/4 |  | handled in code, no test names it |
| metalcraft | 7 implemented, no test names it | 2 (1) | 0 | 3/4 |  | handled in code, no test names it |
| domain | 2 incomplete | 0 (0) | 0 |  |  | 6/8 sampled cards read (56 on Scryfall); a cost reduction per basic land type (Draco) and an attack tax (Collective Restraint) are unread |
| landfall | 1 implemented, tested | 25 (6) | 3 | 37/45 |  | handled and named in tests |
| magecraft | 2 incomplete | 8 (4) | 0 | 4/6 |  | only 4/6 snapshot cards fully read |
| heroic | 1 implemented, tested | 10 (4) | 1 |  |  | handled and named in tests |
| constellation | 7 implemented, no test names it | 0 (0) | 0 | 5/5 |  | not named in code; read through its own words (5/5 snapshot cards full) |
| prowess | 1 implemented, tested | 13 (2) | 1 | 6/8 |  | handled and named in tests |
| alliance | 7 implemented, no test names it | 0 (0) | 0 | 3/3 |  | not named in code; read through its own words (3/3 snapshot cards full) |
| pack tactics | 1 implemented, tested | 2 (2) | 1 |  |  | rules 44 (batch 17): "if you attacked with creatures with total power N or greater this combat" (the audit before wrongly counted it as read); 5/8 sampled cards read (8 on Scryfall), 0 before; tested with Gnoll Hunter |
| battalion | 2 incomplete | 0 (0) | 0 |  |  | 5/8 sampled cards read (22 on Scryfall); the condition is read, the unread cards have other text |
| raid | 1 implemented, tested | 2 (2) | 1 |  |  | handled and named in tests |
| morbid | 1 implemented, tested | 1 (1) | 1 |  |  | handled and named in tests |
| revolt | 7 implemented, no test names it | 3 (2) | 0 |  |  | handled in code, no test names it |
| ferocious | 7 implemented, no test names it | 0 (0) | 0 | 1/4 |  | not named in code; its condition is read ("power 4 or greater" in public/js) |
| coven | 7 implemented, no test names it | 5 (3) | 0 |  |  | handled in code, no test names it |
| celebration | 1 implemented, tested | 3 (3) | 1 |  |  | rules 44 (batch 17): nonland permanents that entered under your control this turn (zones.js entered); 7/8 sampled cards read (11 on Scryfall), 0 before; tested with Armory Mice. Goddric's "is a Dragon with base power and toughness 4/4" is unread |
| descend | 1 implemented, tested | 9 (3) | 1 |  |  | rules 44 (batch 17): "if you descended this turn" (700.11, a permanent card put into your graveyard; zones.js move); "descend N" reads the graveyard count; 8/8 sampled cards read (29 on Scryfall), 5 before; tested with Enterprising Scallywag |
| craft | 5 missing | 0 (0) | 0 |  |  | no mention in public/js |
| enrage | 7 implemented, no test names it | 0 (0) | 0 | 3/3 |  | not named in code; read through its own words (3/3 snapshot cards full) |
| ascend | 1 implemented, tested | 9 (4) | 2 | 6/7 |  | handled and named in tests |
| max speed | 7 implemented, no test names it | 5 (3) | 0 | 4/5 |  | handled in code, no test names it |
| valiant | 7 implemented, no test names it | 0 (0) | 0 |  |  | 7/8 sampled cards read (11 on Scryfall); "first time each turn" read |
| renew | 1 implemented, tested | 25 (3) | 1 |  |  | rules 32 (batch 5): the graveyard ability (engine.js graveAbility, useGraveAbility); tested with Qarsi Revenant |
| adamant | 1 implemented, tested | 5 (3) | 1 |  |  | rules 44 (batch 17): "if at least three [color] mana was spent to cast it" (Game.cast keeps the colors paid; a source of several colors counts for each); 5/8 sampled cards read (18 on Scryfall), 0 before; tested with Foreboding Fruit. Once and Future's "instead" and Outmuscle's fight are unread |
| hellbent | 7 implemented, no test names it | 0 (0) | 0 |  |  | not named in code; its condition is read ("no cards in hand" in public/js) |
| spell mastery | 2 incomplete | 0 (0) | 0 |  |  | 4/8 sampled cards read (18 on Scryfall); the condition is read, the unread cards have other text |
| formidable | 2 incomplete | 0 (0) | 0 |  |  | 6/8 sampled cards read (14 on Scryfall); the condition is read, the unread cards have other text |
| kinship | 5 missing | 1 (1) | 0 |  |  | no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md) |
| chroma | 5 missing | 2 (1) | 0 |  |  | no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md) |
| strive | 2 incomplete | 4 (1) | 0 |  |  | read (fx.strive), but a spell takes one target, so the extra cost never applies |
| addendum | 1 implemented, tested | 1 (1) | 1 |  |  | "if you cast this spell during your main phase" read since rules 25; "if you cast it …" (Auras) since rules 44; 6/8 sampled cards read (10 on Scryfall); tested with Sentinel's Mark. Unbreakable Formation and Emergency Powers have other unread text |
| battlefront | 2 incomplete | 0 (0) | 0 |  |  | 4/8 sampled cards read (8 on Scryfall); "the number of opponents you attacked this turn" is not counted |
| bloodrush | 4 recognised, not simulated | 0 (0) | 0 |  |  | 0/8 sampled cards read (13 on Scryfall): an ability used from the hand by discarding, against an attacking creature; abilities from the hand are only offered in main phases, so it is not simulated (UNSUPPORTED_MECHANICS.md) |
| cohort | 7 implemented, no test names it | 0 (0) | 0 |  |  | 8/8 sampled cards read (9 on Scryfall) (its "tap an untapped Ally" cost) |
| council's dilemma | 7 implemented, no test names it | 0 (0) | 0 |  |  | 8/8 sampled cards read (9 on Scryfall) |
| fathomless descent | 2 incomplete | 0 (0) | 0 |  |  | 3/6 sampled cards read (6 on Scryfall); "the number of permanent cards in your graveyard" as a power or an amount is unread |
| federation | 2 incomplete | 0 (0) | 0 |  |  | 3/7 sampled cards read (7 on Scryfall); "the number of creature types among non-Borg creatures you control" is not counted |
| flurry | 7 implemented, no test names it | 0 (0) | 0 |  |  | 7/7 sampled cards read (11 on Scryfall) |
| grandeur | 4 recognised, not simulated | 0 (0) | 0 |  |  | 0/7 sampled cards read (7 on Scryfall): "Discard another card named ~" as a cost is not read |
| infusion | 2 incomplete | 0 (0) | 0 |  |  | 4/8 sampled cards read (12 on Scryfall); "if you gained life this turn" is read; the unread cards have other text |
| inspired | 2 incomplete | 0 (0) | 0 |  |  | 5/8 sampled cards read (19 on Scryfall); "whenever ~ becomes untapped" is read; the unread cards have other text |
| join forces | 2 incomplete | 0 (0) | 0 |  |  | 3/5 sampled cards read (5 on Scryfall); "each player may pay any amount of mana" is unread on some |
| paradox | 7 implemented, no test names it | 0 (0) | 0 |  |  | 8/8 sampled cards read (9 on Scryfall) |
| parley | 7 implemented, no test names it | 0 (0) | 0 |  |  | 8/8 sampled cards read (10 on Scryfall) |
| radiance | 2 incomplete | 0 (0) | 0 |  |  | 4/8 sampled cards read (10 on Scryfall); "target creature and each other creature that shares a color with it" is unread |
| rally | 7 implemented, no test names it | 0 (0) | 0 |  |  | 8/8 sampled cards read (16 on Scryfall) |
| repartee | 7 implemented, no test names it | 0 (0) | 0 |  |  | 8/8 sampled cards read (12 on Scryfall) |
| rulebreaker | 4 recognised, not simulated | 0 (0) | 0 |  |  | 0/8 sampled cards read (8 on Scryfall): Commander deck-building exceptions ("a deck with this commander can have …"), not checked by the deck rules |
| secret council | 2 incomplete | 0 (0) | 0 |  |  | 4/5 sampled cards read (5 on Scryfall); Trap the Trespassers' vote for creatures is unread |
| seek out | 7 implemented, no test names it | 0 (0) | 0 |  |  | 8/8 sampled cards read (13 on Scryfall) |
| strange new worlds | 2 incomplete | 0 (0) | 0 |  |  | 4/8 sampled cards read (19 on Scryfall); "the number of differently named lands you control" is not counted |
| undergrowth | 7 implemented, no test names it | 0 (0) | 0 |  |  | 7/8 sampled cards read (13 on Scryfall) |
| vivid | 2 incomplete | 0 (0) | 0 |  |  | 4/8 sampled cards read (16 on Scryfall); "the number of colors among permanents you control" is not counted |
| will of the council | 2 incomplete | 0 (0) | 0 |  |  | 0/8 sampled cards read (11 on Scryfall); votes between two named choices ("if time gets more votes") are unread |

### C. Activated abilities

| Mechanic | Status | Code mentions (files) | Test files | Snapshot full | Roadmap | Why |
|---|---|---|---|---|---|---|
| tap abilities | 1 implemented, tested | 41 (13) | 4 |  |  | handled and named in tests |
| untap symbol {Q} | 1 implemented, tested | 21 (9) | 1 |  |  | handled and named in tests |
| mana abilities | 1 implemented, tested | 11 (3) | 5 |  |  | handled and named in tests |
| sacrifice costs | 1 implemented, tested | 53 (5) | 1 |  |  | handled and named in tests |
| discard costs | 7 implemented, no test names it | 23 (4) | 0 |  |  | handled in code, no test names it |
| exile costs | 7 implemented, no test names it | 46 (5) | 0 |  |  | handled in code, no test names it |
| life payment | 7 implemented, no test names it | 15 (4) | 0 |  |  | handled in code, no test names it |
| counter removal costs | 7 implemented, no test names it | 31 (4) | 0 |  |  | handled in code, no test names it |
| once each turn | 1 implemented, tested | 22 (4) | 2 |  |  | handled and named in tests |
| sorcery-speed restriction | 7 implemented, no test names it | 10 (2) | 0 |  |  | handled in code, no test names it |
| loyalty abilities | 1 implemented, tested | 105 (19) | 9 |  |  | handled and named in tests |
| X in activated costs | 1 implemented, tested | 16 (6) | 5 |  |  | handled and named in tests |

### D. Triggered abilities

| Mechanic | Status | Code mentions (files) | Test files | Snapshot full | Roadmap | Why |
|---|---|---|---|---|---|---|
| ETB triggers | 1 implemented, tested | 176 (22) | 6 |  |  | handled and named in tests |
| leaves-the-battlefield triggers | 1 implemented, tested | 91 (19) | 10 |  |  | handled and named in tests |
| dies triggers | 1 implemented, tested | 113 (14) | 12 |  |  | handled and named in tests |
| cast triggers | 1 implemented, tested | 40 (6) | 3 |  |  | handled and named in tests |
| attack triggers | 1 implemented, tested | 139 (15) | 8 |  |  | handled and named in tests |
| block triggers | 1 implemented, tested | 97 (13) | 11 |  |  | handled and named in tests |
| combat damage triggers | 1 implemented, tested | 13 (5) | 2 |  |  | handled and named in tests |
| upkeep triggers | 1 implemented, tested | 124 (17) | 7 |  |  | handled and named in tests |
| end step triggers | 1 implemented, tested | 82 (11) | 3 |  |  | handled and named in tests |
| beginning of combat | 7 implemented, no test names it | 6 (5) | 0 |  |  | handled in code, no test names it |
| end of combat | 1 implemented, tested | 10 (3) | 1 |  |  | handled and named in tests |
| delayed triggers | 1 implemented, tested | 12 (5) | 5 |  |  | handled and named in tests |
| reflexive triggers | 7 implemented, no test names it | 5 (2) | 0 |  |  | handled in code, no test names it |
| APNAP order | 1 implemented, tested | 4 (2) | 3 |  |  | handled and named in tests |
| intervening if | 1 implemented, tested | 9 (3) | 1 |  |  | handled and named in tests |

### E. Static and continuous effects

| Mechanic | Status | Code mentions (files) | Test files | Snapshot full | Roadmap | Why |
|---|---|---|---|---|---|---|
| layer system | 2 incomplete | 1770 (45) | 24 |  |  | rules 40 and 47 (batches 13 and 21): abilities taken away in one place (layers.js: Blood Moon, Humility, Auras); copy effects (layer 1), control changes (layer 2) and color changes (layer 5) kept with their timestamps, so one ending leaves the newest still in force (Game.ctlApply47, copy47, colorsOf); 7b by timestamp. Text-changing effects (layer 3) are not simulated, and power/toughness below 7b keep a fixed order |
| timestamps | 1 implemented, tested | 8 (2) | 1 |  |  | rules 47 (batch 21): copy, control and color effects carry timestamps (Game.tsN), as did 7b base power and toughness and permanents entering; tested with Mirage Mirror, Threaten and Control Magic, Grand Architect and Painter's Servant |
| dependency | 2 incomplete | 1 (1) | 0 |  |  | rules 40 (batch 13): a type change that removes a land's abilities (Blood Moon) goes before what those abilities would do (Urborg); Magus of the Moon under Humility. No general dependency ordering (613.8) |
| control-changing | 1 implemented, tested | 37 (6) | 2 |  |  | handled and named in tests |
| type-changing | 7 implemented, no test names it | 2 (2) | 0 |  |  | handled in code, no test names it |
| color-changing | 1 implemented, tested | 11 (3) | 1 |  |  | handled and named in tests |
| cost reduction | 1 implemented, tested | 7 (4) | 3 |  |  | handled and named in tests |
| cost increase | 1 implemented, tested | 6 (5) | 2 |  |  | handled and named in tests |
| characteristic-defining | 7 implemented, no test names it | 14 (2) | 0 |  |  | handled in code, no test names it |
| counter doublers | 1 implemented, tested | 23 (2) | 0 |  |  | rules 30 (batch 3): fx.cs30 per card (kinds, permanents, whose, who puts, players); moreCounters and morePlayerCounters for every kind; tested |
| extra turns | 1 implemented, tested | 0 (0) | 0 |  |  | rules 45 (batch 18, 500.7): taken right after the turn they were created in, the most recent first, by whoever was given them (Game.extraTurns45); a chain of more than 40 in a row is stopped and logged as a simulator limit. Before: only the active player's, at most 8 in a whole game; tested |
| round limit | 1 implemented, tested | 0 (0) | 0 |  |  | rules 45 (batch 18): a game stopped by the round limit says so ("round limit: highest life … (a simulator rule)") and learning doesn't count it as a win (learn.js); checked with a two-player game limited to one round |
| text-changing | 4 recognised, not simulated | 0 (0) | 0 |  |  | layer 3: effects that change words (Magical Hack, Sleight of Mind, Artificial Evolution) are not read or simulated (UNSUPPORTED_MECHANICS.md) |

### F. Stack and priority

| Mechanic | Status | Code mentions (files) | Test files | Snapshot full | Roadmap | Why |
|---|---|---|---|---|---|---|
| priority loop | 1 implemented, tested | 58 (11) | 8 |  |  | handled and named in tests |
| split second | 2 incomplete | 6 (3) | 1 | 3/6 |  | only 3/6 snapshot cards fully read |
| copy spell | 7 implemented, no test names it | 14 (4) | 0 |  |  | handled in code, no test names it |
| copy ability | 7 implemented, no test names it | 7 (4) | 0 |  |  | handled in code, no test names it |
| retarget | 1 implemented, tested | 11 (6) | 1 |  |  | handled and named in tests |
| fizzle on illegal targets | 1 implemented, tested | 19 (6) | 7 |  |  | handled and named in tests |

### G. Combat

| Mechanic | Status | Code mentions (files) | Test files | Snapshot full | Roadmap | Why |
|---|---|---|---|---|---|---|
| attack planeswalkers | 1 implemented, tested | 14 (6) | 1 |  |  | handled and named in tests |
| attack battles | 1 implemented, tested | 1540 (38) | 19 |  |  | handled and named in tests |
| multiple defenders | 1 implemented, tested | 33 (7) | 5 |  |  | handled and named in tests |
| damage assignment order | 1 implemented, tested | 94 (19) | 10 |  |  | handled and named in tests |
| damage prevention | 2 incomplete | 209 (18) | 7 |  |  | rules 31 (batch 4): permanents through replacements.js damageObjDefs (ordered, shields, statics); 6 cards newly read; player prevention still before-doublers and several prevention cards unread (UNSUPPORTED_MECHANICS.md) |
| damage redirection | 1 implemented, tested | 27 (6) | 4 |  |  | handled and named in tests |
| damage doublers | 7 implemented, no test names it | 9 (3) | 0 |  |  | handled in code, no test names it |

### H. Mana

| Mechanic | Status | Code mentions (files) | Test files | Snapshot full | Roadmap | Why |
|---|---|---|---|---|---|---|
| hybrid mana | 1 implemented, tested | 1 (1) | 1 |  |  | handled and named in tests |
| phyrexian mana | 1 implemented, tested | 51 (9) | 5 |  |  | handled and named in tests |
| snow mana | 7 implemented, no test names it | 10 (3) | 0 |  |  | handled in code, no test names it |
| mana pool and floating | 1 implemented, tested | 431 (26) | 11 |  |  | handled and named in tests |
| spend restrictions | 1 implemented, tested | 126 (9) | 6 |  |  | handled and named in tests |
| mana burn | n/a out of scope | 0 (0) | 0 |  |  | not part of current rules (removed in 2010); not wanted for Commander |
| color identity | 1 implemented, tested | 89 (16) | 9 |  |  | handled and named in tests |

### I. Zones

| Mechanic | Status | Code mentions (files) | Test files | Snapshot full | Roadmap | Why |
|---|---|---|---|---|---|---|
| command zone | 1 implemented, tested | 1098 (49) | 17 |  |  | handled and named in tests |
| face-down cards | 1 implemented, tested | 131 (15) | 3 |  |  | handled and named in tests |
| outside the game | 1 implemented, tested | 201 (16) | 1 |  |  | handled and named in tests |
| cast from exile | 1 implemented, tested | 19 (5) | 4 |  |  | handled and named in tests |
| cast from graveyard | 1 implemented, tested | 46 (3) | 1 |  |  | handled and named in tests |

### K. Commander

| Mechanic | Status | Code mentions (files) | Test files | Snapshot full | Roadmap | Why |
|---|---|---|---|---|---|---|
| commander tax | 1 implemented, tested | 107 (17) | 7 |  |  | handled and named in tests |
| commander damage | 1 implemented, tested | 52 (12) | 3 |  |  | handled and named in tests |
| partner | 2 incomplete | 39 (6) | 4 | 5/9 |  | only 5/9 snapshot cards fully read |
| friends forever | 7 implemented, no test names it | 4 (2) | 0 |  |  | handled in code, no test names it |
| background | 1 implemented, tested | 53 (14) | 1 |  |  | handled and named in tests |
| doctor's companion | 7 implemented, no test names it | 3 (2) | 0 |  |  | handled in code, no test names it |
| conceding | 1 implemented, tested | 87 (7) | 1 |  |  | handled and named in tests |
| monarch | 1 implemented, tested | 50 (7) | 2 |  |  | handled and named in tests |

Totals: 1 implemented, tested: 230; 2 incomplete: 48; 3 incorrect on some cards: 13; 4 recognised, not simulated: 8; 5 missing: 9; 7 implemented, no test names it: 88; n/a out of scope: 4 (of 400)
