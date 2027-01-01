# Mechanics changelog

Every mechanic implemented or fixed in the mechanics audit (asked for 2026-11-24), newest first. Each entry names the
rules version that gates it (older replays play the old way), the files changed, the tests added and what the suites
showed. The project-wide history stays in `ROADMAP.md`.

## Fifteenth batch of the card audit (rules 81, version 1.141.0, 2026-12-31)

ROADMAP item 2728. Legal cards read in full: 30,242 → 30,536 (91.3%) of 33,443; of the 5,000 most played, 4,964 → 4,964.

- Damage moved or changed (614.9, `soft81`, shields in `g.redir81`): to any target, to another creature, to its source's controller; halved (Ghosts of the Innocent), turned into counters (Lichenthrope), prevented with a follow-up (Bone Mask, Shadowbane, Sacred Boon, Refraction Trap).
- New triggers: a forced discard (`forced81`), a clash, won or not (`clash81`), collected evidence (`evid81`), phasing out and in (`phaseOut81`, `phaseIn81`), "when enchanted artifact is put into a graveyard".
- "If ~ would die, …" to the library or the hand (`dieTo81`), desertwalk and legendary landwalk (`walk81`), lands with another type while something lasts (`until81`), creatures sacrificed when their master leaves (`bound81`), who blocked whom this turn (`met81`).
- Repaired: "becomes a Warrior" for the turn takes the other creature types away (rules 81).
- Speed: `Agent.attackFacts` works out who can attack and block once for a whole choice of target (`lethalKey`), not once for each creature; the choices are the same.
- About 290 cards with entries of their own in `single81.js`.
- Tests: `tests/single81.mjs` (124). Golden games at rules 4 to 80 unchanged.

## Fourteenth batch of the card audit (rules 80, version 1.140.0, 2026-12-29)

ROADMAP item 2727. Legal cards read in full: 29,998 → 30,242 (90.4%) of 33,443; of the 5,000 most played, 4,964 → 4,964.

- "Whenever a permanent is returned to a player's hand" (`bounce80`), "a nontoken permanent is put into a player's graveyard" (`scrap80`), "a spell you've cast is countered" (`stopped80`), "an Aura becomes attached to ~" (`aura80`), "when enchanted land is put into a graveyard".
- Damage changed (`soft80`): Force Bubble, Lashknife Barrier, Endure, Chameleon Blur, Gloom Surgeon. Protection from odd or even mana values (`parity80`).
- Repaired: "as this enters, …" is asked once the permanent is on the battlefield (`asks78` from the engine). Before, it was asked on the stack, and counters it put on itself were lost.
- About 240 cards with entries of their own in `single80.js`.
- Tests: `tests/single80.mjs` (79). Golden games at rules 4 to 79 unchanged.

## Thirteenth batch of the card audit (rules 79, version 1.139.0, 2026-12-29)

ROADMAP item 2726. Legal cards read in full: 29,739 → 29,998 (89.7%) of 33,443; of the 5,000 most played, 4,964 → 4,964.

- "Enchanted land is a P/T color type creature with … It's still a land" (`static79`), with the color as a static ability (`dye79`).
- "When ~ exploits a creature", "whenever a creature you control exploits a nontoken creature" (`exploit79`).
- Damage from spells and to players changed (`soft79`): Hostility, Benevolent Unicorn, Plated Pegasus, Divine Presence, Shield of the Realm, Crumbling Sanctuary. No spells for a defending player (`noCast79`).
- "As long as you had another creature enter this turn" (`company79`), delayed triggers for one creature's death (`dies79`).
- Repaired: a printed "*" counts as 2 unless the rule replaces it, so Adamaro was 2/2 too large at rules 78. Every other "*" card was checked.
- About 250 cards with entries of their own in `single79.js`.
- Tests: `tests/single79.mjs` (83). Golden games at rules 4 to 78 unchanged.

## Twelfth batch of the card audit (rules 78, version 1.138.0, 2026-12-29)

ROADMAP item 2725. Legal cards read in full: 29,368 → 29,739 (88.9%) of 33,443; of the 5,000 most played, 4,964 → 4,964.

- "Planeswalkers you control have "[−4]: …"" and "enchanted planeswalker has …": the ability is added to each of them and taken away again (`static78`, `state78`).
- Damage made smaller or turned into something else (`soft78`): Purity, Battletide Alchemist, Hyperion, Szadek, Stormwild Capridor. Draws replaced (`draw78`): Blood Scrivener, Enduring Renewal, Living Conundrum, Tomorrow.
- Combat phases skipped (`skipComb78`), "can't attack, block, or crew Vehicles" (`noCrew78`), "when this card becomes plotted" (`plotted78`), choices as a permanent enters (`asks78`), instants and sorceries exiled instead of reaching a graveyard (`militant78`).
- About 350 cards with entries of their own in `single78.js`.
- Tests: `tests/single78.mjs` (107). Golden games at rules 4 to 77 unchanged.

## Eleventh batch of the card audit (rules 77, version 1.137.0, 2026-12-29)

ROADMAP item 2723. Legal cards read in full: 28,942 → 29,368 (87.8%) of 33,443; of the 5,000 most played, 4,963 → 4,964.

- Earthbend N: target land you control becomes a 0/0 creature with haste, gets N +1/+1 counters and returns tapped when it dies or is exiled (`earthbend77`). Before, it made a token creature (37 cards).
- Amass inside a longer sentence grows the Army you have (`restate77`); before, each made another one.
- "Remove an indestructible counter" (or another keyword counter) as a cost (`canCtr77`, `payCtr77`): Arwen, Mortal Queen and the Myojin.
- Protection from a chosen player (`foe77`), "if you would lose the game, instead" (`save77`), damage that becomes counters or cards (`shed77`, `bank77`), times nobody may cast (`noCast77`), the creatures
  that convoked a spell (`convoked77`), what was true as the turn began (`turnStart77`).
- About 420 cards with entries of their own in `single77.js`.
- Tests: `tests/single77.mjs` (97). Golden games at rules 4 to 76 unchanged.

## Tenth batch of the card audit (rules 76, version 1.136.0, 2026-12-29)

ROADMAP item 2722. Legal cards read in full: 28,795 → 28,942 (86.5%) of 33,443; of the 5,000 most played, 4,963 → 4,963.

- A legend called by its short name in its own text ("whenever Éomer attacks"): `SHORT76` in `reader76.js`.
- Evolve given to other creatures (`evolves76`); unearth, embalm and eternalize given to cards in a graveyard (`card73` statics).
- Attacks that may not be on a creature's owner or on somebody a card was accepted from (`ban76`, also in the attack planner); more damage to players for a turn; a creature shuffled away instead of
  being dealt combat damage (`weeping76`).
- About 140 cards with entries of their own in `single76.js`.
- Repaired: a name that swallowed the rest of its sentence (Rohgahh of Kher Keep, Liu Bei, Sift Through Sands).
- Tests: `tests/single76.mjs` (32). Golden games at rules 4 to 75 unchanged.

## Ninth batch of the card audit (rules 75, version 1.135.0, 2026-12-28)

ROADMAP item 2721. Legal cards read in full: 28,575 → 28,795 (86.1%) of 33,443; of the 5,000 most played, 4,955 → 4,963.

- Auras that enchant a player (303.4d): `who75` in `cards50.js` reads the printed line. Before, only four of the 47 had the mark the engine asks for; the others could not be cast, and died at the
  next state check when they arrived another way. 27 of them were counted as read in full: their tests had set the enchanted player by hand.
- Keywords given to spells: `card73` statics take evoke, emerge, replicate, blitz, freerunning, prowl, offspring, warp, casualty, demonstrate, cascade, storm and convoke (`gift75`), in the hand and the
  command zone. Replicate, casualty and demonstrate work for permanent spells: the copies are tokens (`copies75`, 707.10f).
- The next spell with a keyword or a lower cost (`nextHas75`, `nextLess75`): kept when the spell is cancelled.
- Searches forbidden (`noSearch75`), attacks forbidden or taxed (`ban75`, `tax75`, also in the attack planner), entering that triggers nothing (`noEtb75`), abilities forbidden (`mum75`, `held75`).
- Damage: triggers on noncombat and excess damage (`hurt75`), no damage to and from a permanent (`calm75`), spells that can't hurt you (Rem Karolus).
- Clashes trigger "whenever you win a clash" (`clash75`); Sagas you control with read ahead; mutate counted; a base size that lasts (`animPT` with no end).
- About 135 cards with entries of their own in `single75.js`; their helpers are shared from now on (`singletools.js`).
- Tests: `tests/single75.mjs` (71). Golden games at rules 4 to 74 unchanged.

## Eighth batch of the card audit (rules 74, version 1.134.0, 2026-12-28)

ROADMAP item 2720. Legal cards read in full: 27,858 → 28,575 (85.4%) of 33,443; of the 5,000 most played, 4,921 → 4,955.

- Sneak and ninjutsu for a person: `sneak74` asks during the declare blockers step. Channel and other abilities used from the hand (`hand74`), renew, echo with another price, companions.
- Costs with X objects or counters (`c74` in `costs.js`), asked before anything is paid.
- Modes that must each target a different player; mana to be spent on one kind of spell or ability only; damage shields and redirection (`shield74`); counters of the +0/+1 kind (`odd74`).
- About 350 cards with entries of their own in `single74.js`.
- Repaired in cards that counted as read in full (only from rules 74 on): the other face of a double-faced card, adventure or split card had only the first reader's text in a real game, although the
  audit counted it (`withFaces74` in `overrides.js`); a person could never use ninjutsu; "whenever you play a land" of the second reader never happened; "each player returns … from their
  graveyard" or "… puts … from their hand" worked for the caster only (Exhume, Show and Tell and about 22 more); X in "remove X counters" and "sacrifice X" was 1; "red instant or sorcery"
  took any sorcery; an airbent spell still resolved; "skip your next untap step" and "can't be regenerated this turn" did nothing.
- `tests/cardplay.mjs` plays the other face of cards with two faces too (adventures, modal and transforming cards, split cards, Rooms). 265 faces had an older reading in real games.
- Speed: the payment planner asks once, not once for every mana source, whether a creature it could tap is the one whose attack wins; a late game with 50 permanents (fuzz seed 14034) was minutes, now seconds.
- Tests: `tests/single74.mjs` (108). Golden games at rules 4 to 73 unchanged.

## Seventh batch of the card audit (rules 73, version 1.133.0, 2026-12-28)

ROADMAP item 2719. Legal cards read in full: 27,524 → 27,858 (83.3%) of 33,443; of the 5,000 most played, 4,899 → 4,921.

- Controlling another player (722): `controlled73` swaps the seat's pilot for one turn. `HumanAgent.asSeat73` shows that seat's hand to the person who controls it; an AI pilot (`puppet`)
  plays it otherwise. Emrakul's extra turn follows.
- Ward (702.21) with a price: sacrifice, discard, blight, evidence, waterbend, poison counters, life equal to its power.
- Keywords given to cards in a hand or graveyard: cycling, flashback, miracle, foretell, escape, scavenge, encore, evoke, dredge (`cards73`), taken back when the giver leaves.
- Tokens: the first ones each turn as copies, others instead, one more beside them. Untap limits. Spells only in one's own turn. The next spell with flash.
- Costs: morph and cycling without mana, cumulative upkeep that adds mana or takes creatures, behold or pay, X from one color of mana, one more loyalty for each loyalty ability.
- Damage and life: prevention with counters (Nine Lives), poison at 0 life, damage as milled cards, exile instead of dying with something made, a third of a life total.
- Cards separated into two piles; cards revealed from an opening hand; vanishing without a number.
- About 195 cards with entries of their own in `single73.js`.
- Repaired in cards that counted as read in full (only from rules 73 on): counters on "each creature you control with …" (17 cards), cycling triggers that saw discards (7), ward prices
  played as {2} (18), an opponent's tokens without their keywords (2), "return the exiled card" that moved the permanent itself (Tidehollow Sculler, Mesmeric Fiend), token
  copies of planeswalkers with no loyalty, a planeswalker that is also a creature with 0 loyalty.
- Checks for the shared ones are in `misread.js` (`since: 73`).
- Tests: `tests/single73.mjs` (94). Golden games at rules 4 to 72 unchanged.

## Sixth batch of the card audit (rules 72, version 1.132.0, 2026-12-28)

ROADMAP item 2718. Legal cards read in full: 27,251 → 27,524 (82.3%) of 33,443; of the 5,000 most played, 4,755 → 4,899.

- Timing: loyalty abilities any time you could cast an instant (606.3 with Teferi, The Wandering Emperor), equip at instant speed and the first one free, spells "as though they had
  flash" for every player or only with a named target.
- Dice (706): the rows of a die-roll table are read and only the rolled one happens; "roll one more and ignore the lowest"; two coins for one.
- Permissions and limits: spells from the top of the library by kind, once each turn, with haste; "can't pay life or sacrifice creatures"; three mana at least (Trinisphere).
- Triggers: an additional time for attacks, combat damage and draws; the final chapter of a Saga; foretelling; ninjutsu; losing control of it.
- Damage and life: noncombat prevention for you and your permanents, damage as milled cards, damage that stays, twice from creatures that entered this turn, wither for all.
- Types: flood and everything counters, devour of Food, lands or artifacts, crew and equip costs for all, umbra armor for all.
- About 185 cards with entries of their own in `single72.js`.
- Repaired in cards that counted as read in full (only from rules 72 on): planeswalker emblems played once at once (about 27 cards), "−X" with X = 0 (7), "you may reveal a creature
  card from among them" that took any card (59), "enters under the control of an opponent" undone right after (4), cards exiled until the next end step that stayed in
  exile (Yorion), "doesn't untap … if it has a depletion counter" as never (5), X unknown while targets are chosen, once-a-turn permissions from the graveyard that worked in one turn only.
- Checks that find these four misreadings in any card are in `misread.js` (`since: 72`).
- Tests: `tests/single72.mjs` (112). Golden games at rules 4 to 71 unchanged.

## Fifth batch of the card audit (rules 71, version 1.131.0, 2026-12-27)

ROADMAP item 2717. Legal cards read in full: 27,058 → 27,251 (81.5%) of 33,443; of the 5,000 most played, 4,755.

- Level up (702.87, 711): level counters, and the power, toughness, abilities and mana of each tier while it has that many (`reader71.js` `level71`).
- Haunt (702.55): the card in exile watches the creature it haunts, for creatures and for spells.
- Words: "odd or even", "becomes blocked", "reselect which player it attacks", "until end of combat, you don't lose this mana", "was foretold", greater power than the source,
  base power or toughness 1, planeswalkers that become creatures and take no damage, "can only attack alone", "can't attack you".
- Rules a permanent changes: split second for instants and sorceries (Samut), creatures that weren't cast are exiled (Containment Priest), a life total that can't change
  (Platinum Emperion), no counters on players (Solemnity), an additional beginning phase (Shadow of the Second Sun), all loyalty abilities (Nicol Bolas, Dragon-God).
- About 130 cards with entries of their own in `single71.js`.
- Repaired in cards that counted as read in full: "gain 1 life for each …" gained 1, a sacrifice "with defender" took any creature.
- Tests: `tests/single71.mjs` (55). Golden games at rules 4 to 70 unchanged. The rule checker accepts ten poison counters under Platinum Angel; the interface test waits for
  the Help window instead of a fixed time; `tests/all.mjs` runs the timed loops suite by itself.

## Fourth batch of the card audit (rules 70, version 1.130.0, 2026-12-27)

ROADMAP item 2716. Legal cards read in full: 26,782 → 27,058 (80.9%) of 33,443, counted with more checks in `misread.js`.

- Spells as targets of the second reader (`play70.js`): counter, exile, return, copy, recolor, gain control of (Commandeer: the new controller resolves it, 608.3)
  and "target spell or permanent"; X taken from the target (Spell Burst) or from the discarded card (Kozilek). A spell moved off the stack no longer resolves.
- Abilities any player may activate (602.2), abilities from the command zone (Derevi), the twelve Licids, cards that enter with counters for others,
  protection from creatures, instants or a player, cheaper plotting, damage that becomes counters, "can't be copied", one goad for each Aura.
- Actions: each player keeps one (Divine Reckoning), exchange of all creatures (Reins of Power), a form that lasts (Evolved Sleeper), overload for every target the second reader names.
- Repaired in cards that counted as read in full: protection played as hexproof (Crypsis, Devoted Caretaker), "can't be blocked" left out (Brotherhood Regalia), cards
  "exiled with it" not remembered (Dark Impostor, Patchwork Crawler, Lazav), a sacrifice "with flying" that took anything (Pick Your Poison), "exiles a card from their graveyard" chosen by the wrong player.
- Tests: `tests/single70.mjs` (46). Golden games at rules 4 to 69 unchanged.

## Third batch of the card audit (rules 69, version 1.129.0, 2026-12-27)

ROADMAP item 2715. Legal cards read in full: 26,377 → 26,782 (80.1%) of 33,443, counted with ten more checks in `misread.js`.

- Costs (`play69.js` `extras69`): "Kicker—Sacrifice a creature", collect evidence (701.59), blight and waterbend (701.67) as optional costs, a second
  kicker that is told apart from the first (702.33), craft (702.167), grandeur, storage counters, lands that ask for a sacrifice as they enter.
- Damage: doubled, raised by a number, dealt to something else (614.9), that can't be prevented; "5 or more damage" triggers.
- Actions: "exile cards until …" with every way to go on, piles, votes for a permanent, friend or foe, join forces, plotted cards,
  the top card with "otherwise", hidden cards of hideaway, "if …, instead destroy two targets".
- Rules a permanent changes: no draws, two for one, no extra turns, legends that stay, hexproof ignored, two loyalty abilities a turn, unspent mana that stays,
  storm and cascade for a kind of spell, spells that can't be countered, Cases (719), names that can't be cast.
- Repaired in cards that counted as read in full: two "other … creatures get +1/+1" lines (the nine Lieges), "costs {1} less for each …", two kickers, counters
  "if you revealed a Dragon", solved Cases that worked at once.
- AI look-ahead: the self-test's "nothing changes" setting also covers countering mana rocks; no game plays differently.
- Tests: `tests/single69.mjs` (52). Golden games at rules 4 to 68 unchanged.

## Second batch of the card audit (rules 68, version 1.128.0, 2026-12-27)

ROADMAP item 2714. Legal cards read in full: 25,086 → 26,377 (78.9%) of 33,443, counted with stricter checks than before.

- `reader68.js` and `play68.js`: more words for the strict reader, asked only when `reader67.js` does not know the line. Emblems, "whenever …
  this turn", costs that change for a turn, flash for an extra cost, abilities and mana abilities given to other permanents, chosen types,
  crewing and saddling, exchanges, extra steps, cards put on the bottom by their owner.
- `mana68.js`: mana abilities line by line, with their conditions, costs and what the mana may be spent on (Throne of Eldraine, Solar Transformer).
- `single68.js`: about 70 cards with words of their own.
- "X unless Y" (`unless68`): paying, sacrificing or discarding, one of several ways out, "any player pays", damage taken instead. Each player
  of a group decides alone, and "unless its controller pays" asks the target's controller (it asked the caster).
- Repaired in cards that counted as read in full: the "unless" part was left out (Thirst for Knowledge, Compulsive Research, Rottenmouth Viper), discards at
  random were chosen (Hymn to Tourach), Saga chapters did nothing, "each creature and each player" left out the players, "the chosen type"
  was every type (Metallic Mimic), the second half of "when … and whenever …" was lost. `misread.js` checks for each of them, line by line.
- Tests: `tests/reader68.mjs` (27), `tests/single68.mjs` (52). Golden games at rules 4 to 67 unchanged.

## Every card audited (rules 67, version 1.127.0, 2026-12-27)

ROADMAP item 2713; list in `CARD-AUDIT.md`. Legal cards read in full: 18,712 → 25,086 (75.0%) of 33,443.

- A second reader (`reader67.js`) with a strict grammar: a line with one word it does not know is not read. It takes only lines the first
  reader left unread, dropped a sentence of, or misread (`misread.js`); `play67.js` plays them, `cards67.js` joins both.
- Triggers, static abilities, targets with several conditions, "until ~ leaves", delayed triggers, copies "except", counted amounts,
  alternative costs (surge, awaken, prototype), squad, tribute, amplify, champion, exert, abilities from the graveyard.
- "As an additional cost, X or Y" is a choice (a card or {2}). Where a card came from (exile, a graveyard, the hand) counts for its trigger.
- "As ~ enters, choose Khans or Dragons": only the chosen half works. All Role tokens of Wilds of Eldraine. Blight.
- A check for actions lost after "then", "and" or a comma (Smallpox, Cruel Ultimatum and Death Cloud did one thing of their list).
- 73 cards with an entry of their own (`single67.js`), among them Chain of Vapor, Saw in Half, Fact or Fiction, Tibalt's Trickery.
- Tests: `tests/reader67.mjs`, `tests/single67.mjs`, `tests/cardplay.mjs`. Golden games at rules 4 to 66 unchanged.

## Phase 10: old defects and dead cards (rules 66, version 1.122.0, 2026-12-25)

ROADMAP item 2710; report `program/PHASE-10-QA.md`; code in `cards66.js` and hooks named `…66`.

- Last-known information (603.10a, 707.2): a stolen creature's dies trigger and the "creature you control dies" watchers go to its last
  controller; a Clone has the dies trigger it copied. God-Eternals use a "may" trigger when they die or are exiled.
- Combat (506.4, 506.4c): a creature that changes controllers leaves combat; an attacker whose planeswalker left deals no damage; ninjutsu keeps
  the attacked planeswalker (702.49c).
- Players leaving (610.3, 800.4a, 113.7a): Banishing Light's card returns; abilities other players control stay on the stack.
- The legend rule is a choice (704.5j). Killian's discount counts before "can it be paid for".
- Pay X life (Toxic Deluge, Fire Covenant), life by commander colors (War Room), Animate Dead, Dance of the Dead and Necromancy.
- The AI chump-blocks with several creatures when one is not enough and blocks lethal poison.
- Tests: 20 in `tests/interactions.mjs` (P10), 2 in `tests/ai.mjs`. Golden games at rules 4 to 65 unchanged.

## Phase 7: cards that played wrong while counted "full" (rules 65, version 1.119.0, 2026-12-25)

ROADMAP item 2707; report `program/PHASE-07-RULES.md`; code in `public/js/cards65.js` and hooks named `…65`.

- Fetch lands stay until their ability is used and cost 1 life. Tokens have their printed colors, types and tapped or attacking
  state. "For each …" is counted for every kind of effect. Myriad works (it did nothing). Amass grows one Army.
- Protection from Equipment and Auras, clones that copy only what they may and add what they say, tutors with a mana value, power or
  toughness limit, wheels that no longer draw twice, "choose one that hasn't been chosen", goading Auras, ward—sacrifice.
- Trigger words: eminence from the command zone (Edgar Markov), "artifact or creature", the second spell each turn, landfall doubled
  by Ancient Greenwarden and Traveling Chocobo.
- 169 cards have an entry of their own, and the readings of 275 of the 3,500 snapshot cards changed.
- Tests: 67 new. Golden games at rules 4 to 64 unchanged.

## Rules 56 to 64 (versions 1.98.0 to 1.112.0)

Not logged here at the time. Each is described in `ROADMAP.md` and in the code by its rules number: search `rules 56` to
`rules 64` in `public/js/`, and the tests named after them in `tests/interactions.mjs`.

## Combat damage by toughness (rules 55, version 1.97.0, 2026-12-06)

ROADMAP item 755, FORGE-CHECKLIST.md F468 (found by checking the Forge checklist).

- "Assigns combat damage equal to its toughness rather than its power" (510.1a) was not read anywhere: Doran, the Siege
  Tower, Arcades, the Strategist, Assault Formation, Ghalta the Immovable, Baldin, Gauntlets of Light, Bark of Doran,
  Solid Footing, Streetwise Negotiator and the rest of the 23 Commander-legal cards. Read in effects.js
  (toughDamageLine55, the registry kind toughDmg55 for Plagon and Bill the Pony), applied by Game.dmgPower in the combat
  damage step and in the AI's combat estimates. Arcades also lets creatures with defender attack.
- Not read: Walking Bulwark's activated ability; crewing, saddling and stationing with toughness (Giant Ox, Interface Ace,
  Tapestry Warden's second line).
- Tests: 10 in tests/interactions.mjs, with rules 54 checks. Golden games at rules 4-54 unchanged.

## Ideas from the Forge study (rules 52, version 1.96.0, 2026-12-05)

ROADMAP item 741, FORGE-STUDY.md F1 to F32 (ideas only: Forge is GPL, nothing copied).

- Effect registry (`registry.js`): a kind keeps its resolution, targets, description and AI worth in one entry; asked
  before resolve.js's switches, so a new kind needs no new branch.
- Card overrides as data (`overrides.js`, used by Game.mk from rules 52): Inspiring Call (drew for every creature →
  only those with +1/+1 counters, which gain indestructible), Taunt from the Rampart ("can't block until your next turn"
  was unread), Destiny Spinner (the land animation was unread).
- "Can't" rules in one place (`forbids.js`): attack, block, cast, gain life, draw.
- Cost parts as a table (`costs.js`), unchanged answers; `Game.whyCantActivate` for the card details window.
- Layer 7d (613.4d): "switch target creature's power and toughness until end of turn" (Twisted Image), applied after
  every other power and toughness change.
- 616.1 order as tiers in replacements.js (self-replacement, control, copy, the rest); no outcome change today.
- "Whenever one or more creatures you control deal combat damage to a player" triggered once per creature → once
  (Professional Face-Breaker, Grim Hireling, Grazilaxx, Frostcliff Siege, Knuckles the Echidna). "Whenever one or more
  … you control with power 2 or less / mana value 3 or less enter" never triggered (the words stayed in the creature
  kind) → read apart and triggers once (Welcoming Vampire, Enduring Innocence, Tocasia's Welcome).
- Tests: tests/forge.mjs (25), each outcome change with its rules 51 check. Golden games at rules 4-51 unchanged.

## A deck audited card by card (rules 51, version 1.92.0, 2026-11-30)

ROADMAP item 736. Asked: audit every card of a Bracket 5 Zirda, the Dawnwaker artifact deck (100 cards) and fix the ones
not played as the rules say.

How: every card's reading was printed next to its text and compared by hand, and the coverage checks were run on the deck
alone. 36 cards were wrong although most counted as "fully read". Each gets a corrected reading: `scryfall.js` builds
`card.v51` for a card one of the lines in the new `public/js/cards51.js` matches, `effects.js` analyzeCard calls `fix51`
at its end for it, and `Game.mk` uses `card.v51` from rules 51 only, so older games and replays keep the old reading.
New effects are of kind 'c51'; statics are fields ending in 51 that the engine asks through small hooks (mana sources and
amounts, spell costs, casting bans, activation bans, damage, equip, granted abilities, entering, leylines, combat, end step).

Fixed (before → now):
- Tezzeret, Cruel Captain: 0 put a counter on Tezzeret → untaps an artifact or creature (+1/+1 counter on an artifact
  creature); −3 found any artifact → mana value 1 or less; −7 did nothing → the emblem works each combat.
- Oswald Fiddlebender: any artifact → mana value exactly one more than the sacrificed artifact (the cost's sacrifice is
  recorded as the ability is activated).
- Metalworker: always {C}{C}, not a mana source → {C}{C} for each artifact card in hand, used by the payment planner.
- Staff of Compleation: destroyed any permanent → only one you own.
- Remote Farm: tapped for {W} for ever → two depletion counters, {W}{W} each, sacrificed with the last.
- Gemstone Caverns: any color, a leyline for everyone → {C} unless it has a luck counter; only a player who isn't the
  starting player begins with it (with a luck counter, exiling a card from the hand).
- Talon Gates of Madara, Abstergo Entertainment: "{1}, {T}: any color" was free any color → {C}, and {1}, {T} for a
  color; Talon Gates' creature phases out (was: hexproof and indestructible) and {4} puts it from the hand onto the
  battlefield (Zirda makes it {2}); Abstergo returns only a historic card.
- Urza's Saga: chapter I added {C} once, chapter II made a 0/0 token once (it died), III found any artifact → chapter II
  gives "{2}, {T}: a Construct with +1/+1 for each artifact", III finds only an artifact with mana cost {0} or {1}.
- Moonsilver Key: any artifact → an artifact with a mana ability or a basic land. Ranger-Captain of Eos: any creature →
  mana value 1 or less; its sacrifice stopped every spell → only noncreature spells.
- Wandering Archaic: no {2} tax → the caster may pay {2}. Esper Sentinel: tax {1} → its power.
- Damping Sphere, Disruptor Flute, Avarice Totem, Candelabra of Tawnos, Delivery Moogle, Liquimetal Torque: did nothing
  → as printed.
- Kozilek's Command: mode 2 drew for you → target player scries X and draws; mode 4 (exile up to X cards from
  graveyards) added (its known-defects entry is removed).
- Liberator: the counter's condition was unread → more mana spent than its power. Tataru Taru: unread "if it isn't that
  player's turn" → checked, and the Treasure is tapped.
- Mjölnir, Hammer of Thor: 4 damage as it enters, double damage and "equip worthy" were unread → as printed.
- Agatha's Soul Cauldron: always put a counter, no abilities granted → creatures with +1/+1 counters have the exiled
  creature cards' activated abilities; any mana pays your creatures' abilities.
- Apple of Eden: looked and drew → exiles the hand face down, playable this turn with any mana, owner draws per card
  played, the rest come back at the end step.
- Gleaming Splendor: you drew → two target players each draw. Trouble in Pairs: also the second draw and second spell.
- Sevinne's Reclamation: the copy when cast from a graveyard. Thran Spider: the opponent's Powerstone, tapped, and only an
  artifact from the dig. Rite of Flame: {R} per Rite of Flame in graveyards.
- Grand Abolisher: opponents' artifact, creature and enchantment abilities (mana and equip abilities too) stopped on your
  turn.
- Command Tower, Arcane Signet: any color → the commander's color identity (none without a commander, 903.4f).
- Manifold Key: untapped one of your own permanents, maybe itself → another target artifact.
- Gamble, Reckless Handling: the discard was chosen → at random.

Checked and right already: the other 64 cards, among them Zirda (its one-mana floor), Walking Ballista, Basalt and Grim
Monolith, Underworld Breach (escape exiles three others), Goblin Welder, Lion's Eye Diamond, Mox Opal, Chrome Mox, Mox
Diamond, Mana Vault, Clock of Omens, Grinding Station.

Not done: _____ Goblin's name sticker (stickers aren't played, item 714): it adds {R} once.

Tests: 38 in `tests/interactions.mjs` (each with its rules 50 check), one older test given a commander (Arcane Signet). 8
full AI games with the deck against the built-in cEDH decks: no simulator errors. Golden games: rules 4-25 unchanged;
the current-rules games re-recorded.

## Cards with no ability read (rules 50, version 1.91.0, 2026-11-28)

ROADMAP item 735. Asked: "fix all unsupported cards": the four mana lands and three limits left by rules 49, then the 131
cards tests/card-coverage.md listed as "Not read at all".

Before: those 131 cards did nothing (or, for a few, only their keywords worked). Eldrazi Temple, Shrine of the Forsaken
Gods, Urza's Workshop, Fanatic of Rhonas and Tablet of Discovery never used their second mana ability; Castle Garenbrig's
six {G} paid for anything; Plaza of Heroes made any color for any spell; edicts chose for a person; Arch of Orazca lost the
city's blessing when the permanents were gone.

New module `public/js/cards50.js`: the reader (`effects.js`) asks `read50` about each line; a card's line is read into
watchers with an `m50` matcher (`triggers.js` watchMatches), effects of kind 'c50' (`resolve.js`), statics in `fx.s50`
asked by the engine, and its description in `fx.c50`. New events from rules 50: tapped for mana, untapped, a player dealt
damage, an ability activated, -1/-1 counters put, and the source of damage to a permanent.

Engine changes beyond the cards (gated by `rules >= 50`):
- a permanent spell enters under its controller's control whoever owns the card (608.3a; before, its owner's), which
  every "cast a card another player owns" effect needed (Gonti, Villainous Wealth, Plargg and Nassari);
- Auras that enchant a player (303.4d): cast on an opponent (a Curse) or yourself, kept while that player is in the game;
- an additional beginning phase (Sphinx of the Second Sun) or upkeep step (Paradox Haze); ending the turn (Sundial of
  the Infinite); commander ninjutsu (Yuriko); meld (Gisela and Bruna into Brisela); soulbond; changing a spell's target
  to a permanent (Spellskite, Hydroelectric Specimen), with Spellskite used by the AI in response;
- Gold tokens; a person chooses what to sacrifice to an edict; the city's blessing is kept for the rest of the game
  (702.131c); second mana lines that make more, Castle Garenbrig's restricted mana and Plaza of Heroes' colors.

Limits (UNSUPPORTED_MECHANICS.md): Odric lets the attacking player choose no blocks only; Everybody Lives! gives players
no hexproof; Mycosynth Lattice's artifact type is seen where the engine asks "is it an artifact" (isA), not where a card
reads its printed types; Killian and Esior use the targets the caster gives, or the card's words (the cost is worked out
before targets are chosen); Multiversal Passage picks its type and the 2 life for a person too; Aminatou's Augury,
Villainous Wealth, Tinybones and the other "you may cast" effects cast as they resolve; Quilled Greatwurm counts combat
damage to players only; Brisela is built from its printed characteristics because meld results aren't in the card data;
the engine chooses for a person in Selective Obliteration (the color), Kindred Summons (the type), Phyrexian
Obliterator's sacrifices, Archangel of Tithes' block tax and the "target player" of several cards (Tree of Perdition,
Keen Duelist, Gonti, Settle the Wreckage, Oblivion Sower), and player hexproof isn't checked there; Phyrexian Vindicator
always hits the opponent with the least life; Doppelgang copies your own permanents only; Scheming Symmetry is you and
one opponent; Commit can't target a spell; Mesmeric Orb only sees untap-step untaps; Harsh Mentor and Runic Armasaur
don't see equip, crew, saddle or loyalty abilities; leftover mana from Eldrazi Temple-style lines loses its spending
restriction.

A rules-judge review before release found, and this batch fixed:
- the new enter and cast triggers went on the stack in older games (now kept apart: fx.etb50, fx.castSelf50), and older
  games stopped reporting the lines cards50.js reads;
- the caster's permanent entered under its owner first (608.3a);
- Sundial of the Infinite didn't end the turn from the upkeep or the first main phase;
- Everybody Lives! let life be paid; Dark Depths' counters came from a state check; Tinybones couldn't cast in combat;
  revealed cards were cast "from exile"; Ardenn attached illegally;
- smaller ones: Curse of Opulence, Wedding Ring, Satoru, Kodama, The Mindskinner, stagger, Sphinx's untap, Coat of Arms,
  Marit Lage, Goblin Welder, Tree of Perdition, and Counterbalance looking at its own top card.
The new statics are looked up from a cached set (cards50.js flags50): before, they scanned the battlefield on every
power, keyword and cost check, and the loop suite went from 5 seconds to over 10 minutes.

Tests added (`tests/interactions.mjs`, 137), each with its rules 49 check: one or more for every one of the 131 cards
(Tree of Redemption through Runic Armasaur's test), the mana lands, Plaza of Heroes, edicts, the city's blessing, and one
for each review fix (older games see no new trigger, 608.3a, life payment, Sundial, cards cast from the library).
`tests/replacements.mjs` test 7 now checks Pariah's "not modelled" report at rules 49.

Suites: all 27 pass (interactions 530/530, replacements 15/15, loops 18/18 in 6 s, hidden information 0 decisions
changed, typecheck 0 findings). Golden games: rules 4 to 49 unchanged (rules 48 and 49 replayed against their stored
hashes: 12 of 12 identical); the rules 50 games are identical to rules 49. Fuzz: 12 games and 60 more from seed 7000,
0 simulator errors, 0 broken rules. Self-test 19/19; interface test 20 passed, 0 failed, 1 not run (online seats).
Coverage: unsupported 131 to 0, restriction 56 to 51, fully read 2,846 to 2,982.

## Card restrictions after the audit (rules 49, version 1.90.0, 2026-11-26)

Rules: 602.5b (activation restrictions), 307.1 and 602.5d (sorcery timing), 701.21 (sacrifice), 723.3c. ROADMAP item 734.
Picked from tests/card-coverage.md, "Restrictions not read": 86 cards before, 56 after.

Before: an activated ability's "Activate only if …" and "Activate only during your turn" were skipped, and "Activate only as a
sorcery" was only kept by the AI, so a person could use those abilities at any time. Nimbus Maze read "a Plains" as "plain"
(its {U} never worked and its {W} had no condition). Plaguecrafter's edict took only creatures and nobody discarded. Orim's
Chant kicked, Sundering Eruption's "creatures without flying can't block" and Koma's "its activated abilities can't be
activated this turn" did nothing. Risen Reef and Planar Genesis never put the card into your hand.

Reader (`effects.js`): `onlyIf49` puts `only49` (a parseCond reading, or `cond49`: power of this creature, permanent types in
the graveyard, lands with the same name, cards in hand, permanents of a color, an attacking modified creature, life above the
starting total), `myTurn49` and `sorcery49` on the ability; `fx.mana.cond49` (each conditional mana line's colors); edict
`pw49` and `edictMiss49`; `noAttackAll49`, `noBlockAll49`; tap `lock49`; dig `elseHand49`. Mox Diamond's pattern now
includes its third sentence (same reading).

Engine (gated by `rules >= 49`): `Game.canActivateRaw` checks sorcery timing, "your turn" and the condition; `mana.js` uses
cond49 in place of cond16/cond25; `resolve.js` edict and dig; `canAttack`/`canBlock` and `attackplan.js`; `abilityLocked`
and mana sources (`lockTurn49`). The rules watcher (`invariants.js`) no longer reports a prepared permanent's copy in exile
as a token there (723.3c makes it an exception to 704.5e); a fuzz game at rules 49 reached one.

After a rules-judge review: Speaker of the Heavens counts from the game's starting life (`g.startLife`, not 40); Vivi
Ornitier's "and only once each turn" (`once49`); Koma's lock (`Game.locked49`) also stops loyalty, equip, crew and saddle
abilities and creatures tapping for mana through Cryptolith Rite, and ends when the object changes zones (400.7); a person
who cancels Planar Genesis's hand pick gets the most valuable card (the sentence isn't optional).

Tests added (`tests/interactions.mjs`, 7), each with its rules 48 check: six activation restrictions on one board; Nimbus
Maze with an Island and with a Plains; Plaguecrafter with an empty board and with Jace; Orim's Chant kicked and Sundering
Eruption; Koma on Llanowar Elves; Risen Reef and Planar Genesis; Speaker at 27 life in a 20-life game, Vivi once a turn,
Koma on Jace Beleren and on a creature that left and came back.

Suites: all 27 pass. Golden games: rules 4 to 48 unchanged; at rules 49, 5 of 6 games are identical to rules 48, and seed
50003 differs because Weathered Wayfarer can no longer search when no opponent has more lands (same winner, 22 rounds instead
of 17). Fuzz: 12 games and 60 more from seed 7000, 0 simulator errors, 0 broken rules. Self-test 19/19; interface test 20
passed, 0 failed, 1 not run.

Not done: Castle Garenbrig, Eldrazi Temple, Shrine of the Forsaken Gods and Urza's Workshop are listed as restrictions but
their bigger mana ability isn't used at all (they play weaker, not stronger); Plaza of Heroes' "any color among legendary
permanents you control" is read as any color; Plaguecrafter's choice between a creature and a planeswalker is the
engine's, not asked of a person (as for every edict); Arch of Orazca's condition checks ten permanents now rather than a
lasting city's blessing (702.131); the rest of the 56 are mostly whole abilities the reader skips.

## Batch 19: Attractions; Contraptions and Stickers decided (rules 48, version 1.89.0, 2026-11-26)

Rules: 718 (Attraction cards), 701.51 (open an Attraction), 701.52 (roll to visit), 702.159 (visit). ROADMAP items 708 and
714. Asked for after the planned batches ("finish the rest"); none of the 3,500 most-played Commander cards uses these.

Before: Attraction cards in a decklist went into the main deck; "open an Attraction" and "roll to visit your Attractions"
did nothing.

Card data: Scryfall's `attraction_lights` is kept (`scryfall.js` CARD_KEYS, `card.lights48`) and checked
(`carddata.js`: whole numbers 1 to 6). Decks (`decks.js`): an "Attractions" section, or any card with the Attraction
type, makes the Attraction deck (`deck.attractions`, notes when it has fewer than ten or repeats a name, 718.2a); replays
save its cards (`replaydata.js` deckCards).

Engine (gated by `rules >= 48`): the Attraction deck is shuffled in the command zone at setup; `Game.openAttraction48`
puts its top card onto the battlefield; `Game.rollVisit48` rolls a six-sided die as the precombat main phase begins (and
when a card says to) and each Attraction with that number lit up has its "Visit —" ability triggered; an Attraction
going anywhere but the battlefield, exile or the command zone goes to its owner's junkyard instead (718.6).

Decided, not simulated: Contraptions (Unstable's silver-bordered cards, legal in no format the table offers) and
Stickers with tickets (47 Commander-legal Unfinity cards; they need sticker sheets, which a decklist doesn't hold).

Tests added (`tests/interactions.mjs`, 3): Deadbeat Attendant opening Information Booth, visited on a 2 but not a 3,
then going to the junkyard; a decklist's Attractions section and the Attraction deck a game makes from it (and none at
rules 47); card data with impossible lit-up numbers refused.

Results (2026-11-26, run, not assumed): all 27 node suites pass (interactions 386 of 386, card data 30 of 30, replays 10
of 10, card readings unchanged; fuzz 12 games 0 errors; rules 26 pass and 5 known; hidden information 0 decisions
changed; type check 0 findings). Golden games: the 6 rules 48 games are identical to rules 47; older rules unchanged.
Self-test 19 of 19 (0 simulator errors, determinism 6 of 6, Kingdoms 10 of 10). Interface test 20 passed, 0 failed, 1
not run (online seats, by design).

## Batch 21: the rest of the layer system (rules 47, version 1.88.0, 2026-11-26)

Rules: 613.1a (copy), 613.1b (control), 613.1e (color), 613.7 (timestamps). The rest of AUDIT-ROADMAP 212; batch 13 did the
abilities part (`layers.js`).

Before: each copy, control or color change was applied as it happened and undone on its own, whatever came after:
- a Threaten ending at end of turn gave the creature back to its owner even after a later permanent control change;
- Control Magic leaving gave the creature back to the player it took it from, even after someone else gained control;
- a copy until end of turn (Mirage Mirror) ending turned the permanent back into its own card, even over an earlier
  lasting copy;
- "becomes blue" (Grand Architect) added blue to the other colors instead of replacing them, and Auras that make a
  creature green (Kenrith's Transformation) or a land colorless (Song of the Dryads, Imprisoned in the Moon) left its
  printed colors.

Engine (gated by `rules >= 47`):
- Layer 2: every control change (steal, Threaten, Control Magic-style Auras, exchanges, Insurrection, "gain control of
  all", assimilate) is kept on the permanent with its timestamp and how long it lasts (`Game.ctlAdd47`); when one ends
  (end of turn, its source leaving), the newest one still in force decides, or the owner (`Game.ctlApply47`).
- Layer 1: copy effects (`becomeCopy`) are kept with their timestamps (`o.copy47`); one ending leaves the newest
  remaining copy, or the card itself.
- Layer 5: `Game.colorsOf` applies color effects by timestamp: "becomes [color]" and an Aura's "is a [color] …" replace the
  colors, Painter's Servant adds its color (`effects.js` reads the Aura's colors as `attachSet.colors47`).

Tests added (`tests/interactions.mjs`, 5): Grand Architect's blue with Painter's Servant (red) earlier and later;
Kenrith's Transformation (green) and Song of the Dryads (colorless); Threaten then a later permanent control change; Control
Magic leaving with and without a later control change; Mirage Mirror with a lasting copy and then one until end of turn.
Each with its rules 46 check.

Results (2026-11-26, run, not assumed): all 27 node suites pass (interactions 383 of 383, card readings unchanged; fuzz 12
games 0 errors; rules 26 pass and 5 known; replays 10 of 10; hidden information 0 decisions changed; type check 0
findings). Golden games: the 6 rules 47 games are identical to rules 46; older rules unchanged. Self-test 19 of 19 (0
simulator errors, determinism 6 of 6, Kingdoms 10 of 10). No interface file changed, so the interface test was not run.

Not done (UNSUPPORTED_MECHANICS.md): text-changing effects (layer 3: Magical Hack, Sleight of Mind); power and toughness
effects below 7b are applied in a fixed order (7c and 7d by timestamp are not separated); no general dependency ordering
(613.8) beyond Blood Moon and Urborg; Grand Architect's own "becomes blue" ability isn't read (the effect was tested
directly).

## Batch 20: prowl, freerunning, web-slinging, assist (rules 46, version 1.87.0, 2026-11-26)

Rules: 702.76 prowl, 702.173 freerunning, 702.188 web-slinging, 702.132 assist. ROADMAP item 701 (its other half was
batch 6). Batch 19 (Un-set pieces) is out of scope unless asked.

Before: none of the four was read; "if its prowl cost was paid" was never met.

Reader (`effects.js`): `fx.prowl46`, `fx.freerun46`, `fx.web46` (costs), `fx.assist46`; the conditions "if its prowl /
freerunning cost was paid" and "if ~ was cast using web-slinging" (cond44, checked from rules 46).

Engine (gated by `rules >= 46`):
- `combat.js`: combat damage to a player records, for the source's controller, the source's creature types (a changeling
  counts as all) and whether it was an Assassin or a commander, for this turn.
- `mana.js` castMode: prowl when a recorded type is one of the spell's, freerunning after an Assassin or a commander,
  web-slinging with a tapped creature you control (each when the full cost is out of reach, like dash and emerge).
- `Game.cast`: web-slinging returns the tapped creature (a person picks; the AI its least valuable); assist lets a
  teammate in a team game pay part of the generic cost (a person is asked how much; the AI pays all it can). Opponents
  never help, so outside team games no one is asked.

Tests added (`tests/interactions.mjs`, 4): Latchkey Faerie for its prowl cost after Stinkdrinker Bandit's combat damage
(and its "if prowl was paid" draw); Eagle Vision for its freerunning cost after Achilles Davenport's; Spider-Man, Brooklyn
Visionary returning a tapped Grizzly Bears; Huddle Up with a Two-Headed Giant teammate paying {2}. Each with the case
where it can't be used and its rules 45 check.

Results (2026-11-26, run, not assumed): all 27 node suites pass (interactions 378 of 378, card readings 2 changed and
accepted: Overpowering Attack and Spider-Sense; fuzz 12 games 0 errors; rules 26 pass and 5 known; hidden information 0
decisions changed; type check 0 findings). Golden games: the 6 rules 46 games are identical to rules 45; older rules
unchanged. Self-test 19 of 19 (0 simulator errors, determinism 6 of 6, Kingdoms 10 of 10). Interface test 20 passed,
0 failed, 1 not run (online seats, by design).

Not done: a person can't choose prowl, freerunning or web-slinging while the full cost is affordable; "X is the returned
creature's mana value" (Scarlet Spider, Ben Reilly); assist from an opponent (only teammates are asked).

## Batch 18: known approximations (rules 45, version 1.86.0, 2026-11-26)

AUDIT-ROADMAP item 214. Each approximation was read in the code and compared with the card text and the rules.

- Necropotence (before: at your end step pay up to 6 life, keeping 15, and draw that many). Now the ability itself: "Pay
  1 life: exile the top card of your library face down", the card going to your hand at the beginning of your next end
  step (`resolve.js` necro45, `engine.js` endSteps; one exiled during that end step waits for the next). A person uses
  it as an ability; the AI pays in its second main phase, as many as keep it at 15 life, up to 6, so its games play
  as before. "Skip your draw step" and the discard exile were already read.
- Sylvan Library (before: scry 2). Now as printed: you may draw two more cards, then for each of two cards in your hand
  drawn this turn pay 4 life or put it back on top (`resolve.js` sylvan45; a person is asked each step; the AI keeps
  a card only when it can spare the life and the card is worth it).
- Extra turns (before: only the active player's were taken, after their own turn, at most 8 in a whole game). Now 500.7:
  each is taken right after the turn it was created in, the most recent first, by whoever was given it, and the turn
  order goes on from the player whose turn it was (`Game.extraTurns45`). A chain of more than 40 in a row is stopped
  and logged as a simulator limit, not a rule.
- Round limit: a game stopped by it now ends "round limit: highest life after N rounds (a simulator rule)", and
  learning (`learn.js`) no longer counts it as a win for that deck.
- "You may play or cast it this turn" windows: the 9 cards the scan flags were all checked. Explore, Urban Evolution,
  Summer Bloom, Emergence Zone and Alchemist's Refuge are read correctly; Emry, Zul Ashur, Expressive Iteration and
  Mnemonic Betrayal were already modelled in rules 25 (one card, exiled cards castable this turn). The scan
  (`tests/audit-probes.mjs --scan`) only looks for older field names; nothing to change.

Tests added (`tests/interactions.mjs`, 4): Necropotence by a person (two cards, at the end step) and by the AI (down to 15
life); Sylvan Library by the AI and by a person putting both back; extra turns given to two other players (taken most
recent first, order kept) and a chain of 50 stopped at 40. Each with its rules 44 check. The round limit was checked with
a two-player game limited to one round at rules 45 and 44.

Results (2026-11-26, run, not assumed): all 27 node suites pass (interactions 374 of 374, card readings 2 changed and
accepted: Necropotence and Sylvan Library; fuzz 12 games 0 errors; rules 26 pass and 5 known; hidden information 0
decisions changed; type check 0 findings). Golden games: 5 of the 6 rules 45 games are identical to rules 44; seed 50000
has the same winner (P4) and round (10) but 418 steps instead of 421 and 567 log lines instead of 548, because P2's
Necropotence is now six activations of its ability (6 life, 6 cards at the end step) instead of one end-step burst of
6; older rules unchanged. Self-test 19 of 19 (0 simulator errors, determinism 6 of 6, Kingdoms 10 of 10). No interface
file changed, so the interface test was not run.

## Batch 17: ability words (rules 44, version 1.85.0, 2026-11-26)

Rules: 207.2c (ability words have no rules meaning: the condition after them is what's read), 700.11 (descended). ROADMAP
item 709, with battalion, spell mastery and formidable from the plan.

Method: for each of the 34 words, up to 8 commander-legal cards from Scryfall (most played first) were read, counting a
card as read when no line is left unread and no condition is without a reading. The table in
COMPLETE_MECHANICS_AUDIT.md gives each word's count.

Before: five conditions were never met because they weren't read: adamant ("at least three black mana was spent"),
addendum on Auras ("if you cast it during your main phase"), celebration ("two or more nonland permanents entered"), pack
tactics ("total power 6 or greater this combat"; the audit wrongly counted it as read) and descend ("if you descended
this turn").

Reader (`effects.js` cond44, used from rules 44 through `cond.r44` like the older r24 and r25 readings): those five.
Engine: the colors of the mana spent on each spell (`mana.js` colorsSpent44), the nonland permanents entered under each
player's control this turn and whether they descended (`zones.js`); `triggers.js` evalCond adamant44, celebrate44,
packTactics44, descended44.

Sampled cards read, before → after: adamant 0 → 5 of 8, addendum 5 → 6 of 8, celebration 0 → 7 of 8, pack tactics 0 → 5
of 8, descend 5 → 8 of 8. Cohort, council's dilemma, eerie, flurry, paradox, parley, rally, repartee and seek out were
already read for every sampled card; undergrowth and valiant for 7 of 8.

Tests added (`tests/interactions.mjs`, 5): Foreboding Fruit with BBB and BBR; Sentinel's Mark in the main phase and in
combat; Armory Mice after one and two permanents entered; Gnoll Hunter attacking with power 6 and 4; Enterprising
Scallywag with and without a permanent card put into the graveyard. Each with its rules 43 check.

Results (2026-11-26, run, not assumed): all 27 node suites pass (interactions 370 of 370, card readings unchanged; fuzz 12
games 0 errors; rules 26 pass and 5 known; hidden information 0 decisions changed; type check 0 findings). Golden games:
the 6 rules 44 games are identical to rules 43; older rules unchanged. Self-test 19 of 19 (0 simulator errors,
determinism 6 of 6, Kingdoms 10 of 10). No interface file changed, so the interface test was not run.

Not done (UNSUPPORTED_MECHANICS.md): bloodrush (abilities from the hand are only offered in main phases), grandeur
("discard another card named ~"), rulebreaker (Commander deck-building exceptions), the counts battlefront, federation,
fathomless descent, strange new worlds and vivid need ("opponents you attacked this turn", "creature types among …",
"permanent cards in your graveyard", "differently named lands", "colors among permanents"), radiance ("each other
creature that shares a color"), votes between named choices (will of the council, secret council), domain's cost
reduction and attack tax.

## Batch 16: Universes Beyond keywords and token kinds (rules 43, version 1.84.0, 2026-11-26)

Rules: 702.161 living metal, 702.162 more than meets the eye (with 701.28 convert), 702.182 job select, 702.194 teamwork,
702.195 storied, 702.196 beam me up, 700.14 expend, 111.10u Lander and 111.10v Mutagen tokens, 723 preparation cards
(prepared); 702.186 ∞ was done with harness in batch 15; 702.158 space sculptor and 702.106f double agenda listed as
unsupported; enweb is no card's keyword. ROADMAP items 706, 711, 712.

Before: none of these was read. "If this spell was cast using teamwork" and "if you have an enduring story" were never met;
Lander and Mutagen tokens weren't created; prepare spells were left out of the card data.

Reader (`effects.js`): the keywords (`fx.livingMetal43`, `fx.mtmte43`, `fx.teamwork43`, `fx.storied43`, `fx.beam43`, job
select as the germ effect with a 1/1 Hero), the conditions `story` and `teamwork`, "create N Lander / Mutagen tokens",
"convert ~", "~ becomes prepared", "~ enters prepared" and "whenever you expend N". Card data (`scryfall.js`): a
preparation card keeps its prepare spell as `prepareFace` (not enumerable, so card hashes and replays are unchanged).

Engine (gated by `rules >= 43`):
- Living metal and storied (`Game.refreshUB43`, on every state-based check and untap step): a Vehicle with living metal is
  an artifact creature during its controller's turn; a player with a storied permanent and three artifacts, Sagas and/or
  legendary permanents gets an enduring story for the rest of the game.
- More than meets the eye (`mana.js` castMode, `Game.castMtmte43`): cast converted for its cost when the full cost is out of
  reach; a card cast converted transforms back to its front ("convert ~").
- Teamwork (`Game.cast`, `teamCrew43`): creatures with total power N or more are tapped as an additional cost (a person is
  asked; the AI when those creatures couldn't attack this turn anyway).
- Beam me up: an instant or sorcery cast from the graveyard for its cost and a creature you control returned to hand (a
  person picks; the AI its least valuable creature), exiled afterwards.
- Expend (`Game.expend43`): the mana spent on spells each turn is counted; "whenever you expend N" triggers when it reaches N.
- Lander and Mutagen tokens with their abilities (`zones.js` createArtifactToken).
- Prepared (`Game.prepare43`, `unprepare43`): a copy of the prepare spell is put in exile, castable (for its cost) by the
  controller while the permanent stays prepared; casting it unprepares the permanent, and leaving the battlefield removes
  the copy.

Tests added (`tests/interactions.mjs`, 8): Paladin's Arms (job select); Goldbug cast converted, a creature only on its
controller's turn, converted back; Heroic Teamwork with summoning-sick and with ready Bears; Ori, Keeper of Songs with
three and two qualifying permanents; Boarding Action beamed up; Galactic Wayfarer's Lander and Crustacean Commando's
Mutagen used; Bakersbane Duo's expend 4; Studious First-Year's Rampant Growth cast as a prepared copy. Each with its
rules 42 check.

Results (2026-11-26, run, not assumed): all 27 node suites pass (interactions 365 of 365, card readings of 6 cards changed and
accepted: Horizon Explorer, Grave Researcher, Black Mage's Rod, Emeritus of Woe, Scheming Silvertongue and Studious
First-Year; fuzz 12 games 0 errors; rules 26 pass and 5 known; hidden information 0
decisions changed; type check 0 findings). Golden games: the 6 rules 43 games are identical to rules 42 (winner, round,
steps, log hash); older rules unchanged. Self-test 19 of 19 (0 simulator errors, determinism 6 of 6, Kingdoms 10 of 10).
Interface test 20 passed, 0 failed, 1 not run (online seats, by design).

Not done: space sculptor (sectors, Space Beleren) and double agenda; a person casting a card with more than meets the eye
converted while the full cost is affordable; Heroic Teamwork's own pump and Team Tactics' teamwork rider; conditions for
becoming prepared the reader doesn't know (Emeritus of Woe, Scheming Silvertongue); "each player creates a Lander token"
(Edge Rover); Dáin's attack tax and Bombur's untap condition with an enduring story are not checked.

## Batch 15: keyword actions (rules 42, version 1.83.0, 2026-11-26)

Rules: 701.29 fateseal, 701.35 detain, 701.4 behold, 701.56 time travel, 701.64 harness, 701.55 face a villainous choice,
701.70 recruit, 701.71 empower Jace, 701.72 assimilate. ROADMAP item 707.

Before: none of the nine was read. A villainous choice was read as both options happening (The Dalek Emperor: a
sacrifice and a token; Damocles Base: life loss and two cards), or with its first option missing; Dispelling Exhale
always asked {2}; Caustic Exhale's "behold a Dragon or pay {1}" was free; Thassa, Deep-Dwelling's end step read as an
exile and a return of nothing.

Reader (`effects.js`): the nine actions as effects (`fateseal42`, `detain42`, `timeTravel42`, `harness42`,
`recruit42`, `empowerJace42`, `assimilate42`, `villain42`), behold as an additional cost (`fx.behold42`) with the
condition "if a X was beheld", "∞ —" lines gated on harnessed, "put target creature on top of its owner's library"
(Spin into Myth), and "exile up to one other target … then return that card" as a blink. Every older reading is kept for
older games (`until: 42`); abilities that only do what rules 42 reads don't exist before it (`minRules`).

Engine (gated by `rules >= 42`):
- Fateseal: a person picks the opponent and top or bottom for each card; the AI looks at the owner of the card it just
  put on top (else the opponent it fears most) and bottoms every nonland card (lands too while they have fewer than four).
  Only the counts are logged.
- Detain (`Game.detained42`): no attacks, blocks, activated or loyalty abilities until the detainer's next untap step.
- Behold (`Game.cast`): a card revealed from the hand or a permanent chosen, as the spell is cast (a person is asked; the
  AI beholds whenever it can); "or pay {N}" adds the mana when nothing is beheld.
- Time travel: add or remove a counter on each suspended card and permanent with time counters (a person is asked for each;
  the AI brings suspended and impending cards closer and keeps vanishing permanents longer); the last counter coming off
  casts the suspended card, ends impending or sacrifices the vanishing permanent.
- Harness: the permanent is harnessed until it leaves; its "∞" triggers are not even put on the stack before.
- Villainous choice: each player facing it, in turn order, picks one option ("that player" in it is them); the AI picks the
  option that costs it less (the creature it would sacrifice, the life, the cards, what the caster gains).
- Recruit: draw, discard, and a 1/1 white Human Soldier when the discarded card isn't a land.
- Empower Jace: a Jace planeswalker token (−1: Surveil 1, −3: Draw a card) if you have none, then N loyalty counters.
- Assimilate: gain control of the permanent, or put the card from a graveyard onto the battlefield under your control, with
  a +1/+1 counter; it's a Borg artifact creature until it leaves the battlefield.

Tests added (`tests/interactions.mjs`, 11): Spin into Myth with fateseal; Lyev Decree (and the end of detain on the caster's
next turn); Caustic Exhale with and without a Dragon, Dispelling Exhale asking {4}; Wibbly-wobbly, Timey-wimey casting a
suspended Rift Bolt, and a person adding a counter; The Soul Stone harnessed; The Dalek Emperor (the AI and a person) and
Damocles Base; Lake-town Lookout recruiting (a nonland and a land discarded); Theorist's Proxy empowering Jace twice; Borg
Queen, Perfection Manifest assimilating Serra Angel. Each with its rules 41 check.

Results (2026-11-26, run, not assumed): all 27 node suites pass (interactions 357 of 357, card readings 4 changed and
accepted: The Soul Stone, The Mind Stone, The Queen of Dale, Thassa, Deep-Dwelling; fuzz 12 games 0 errors; rules 26 pass
and 5 known; hidden information 0 decisions changed; type check 0 findings). Golden games: the 6 rules 42 games are
identical to rules 41 (winner, round, steps, log hash); older rules unchanged. Self-test 19 of 19 (0 simulator errors,
determinism 6 of 6, Kingdoms 10 of 10). Interface test 20 passed, 0 failed, 1 not run (online seats, by design).

Not done: behold-and-exile (the Champions of Lorwyn), behold on enter (Sarkhan, Dragon Ascendant, Theorist's Sanctum),
"behold two creatures", Molten Exhale's flash; villainous choices whose options can't be read (This Is How It Ends, Hunted
by The Family) and The Valeyard; assimilating from exiled or revealed cards (Borg Cube, Gift of Perfection, The Borg Queen)
and Assimilate the Wounded; Remnants of Beleren's replacement and the digital-only Alchemy mechanics around Jace (heist,
draft from a spellbook, "starting deck"); Rotating Fireplace's mana per time counter and its entering time counter;
Sound the Trumpets' recruit condition.

## Batch 14: exile and hidden information (rules 41, version 1.82.0, 2026-11-25)

Rules: 702.99 cipher, 702.115 ingest, 702.60 ripple, 702.144 demonstrate, 702.57 forecast; 702.106 hidden agenda listed as
unsupported (conspiracy drafts only). ROADMAP item 705.

Before: none of the five was read. Forecast lines on instants and sorceries were read as part of the spell (Skyscribing
drew X + 1 cards: stronger than printed).

Reader (`effects.js`): cipher, ingest, demonstrate and ripple N; "Forecast — [cost], Reveal ~ from your hand: [effect]"
(`fx.forecast41`; on an instant or sorcery the old reading of that line is kept with `until: 41`).

Engine (gated by `rules >= 41`):
- Cipher (`engine.js` `cipher41`): as the spell finishes resolving it may be exiled encoded on a creature its controller
  controls (a person picks, the AI the most evasive creature); combat damage to a player by that creature casts a free copy
  (`resolve.js` `cipherCast41`, a person may decline); the encoding ends when the creature leaves the battlefield.
- Ingest (`combat.js`, `resolve.js` `ingest41`): combat damage to a player exiles the top card of their library.
- Ripple N (`castTriggers`, `resolve.js` `ripple41`): reveal the top N, cast those with the same name free (a person is
  asked for each), the rest to the bottom.
- Demonstrate (`engine.js` `demonstrate41`): a copy for the caster and one for the opponent they choose, the opponent's
  first, each with new targets; the AI demonstrates when the spell is worth more to it than to the opponent who gains
  least from a copy.
- Forecast (`Game.forecast41`, in the upkeep): each card in hand with forecast may be revealed and its ability used, once
  each turn (a person is asked; the AI when the effect is worth its cost).

Tests added (`tests/interactions.mjs`, 5): Last Thoughts encoded on Benthic Infiltrator (a free copy and an ingested card
on combat damage); Surging Flame's ripple casting a second one; Excavation Technique demonstrated (both opposing permanents
destroyed); a person forecasting Proclamation of Rebirth, once; Skyscribing's forecast line no longer part of the spell.
Each with its rules 40 check.

Suites after the change: all 27 Node suites pass (interactions 346 of 346; fuzz 12 games, 0 simulator errors; rules 26
pass and 5 known; hidden information 8 games, no decision changed); the self-test 19 of 19 (50 games, 0 simulator
errors, 6.2 games a second); the interface test 20 passed, 0 failed, 1 not run (online seats, by design), run because
the new prompts use the table's question box. The six rules 41 golden games are identical to rules 40. One snapshot
card reads differently: Whispering Madness reads cipher (now fully read), accepted in tests/card-readings.json.

Not done: hidden agenda (conspiracy drafts); Proclamation of Rebirth's own spell text ("up to three target creature
cards") is unread; the AI doesn't plan attacks around cipher or ingest.

## Batch 13: layers, the abilities part (rules 40, version 1.81.0, 2026-11-25)

Rules: 613 (layers 4 and 6, with 613.6 and the 613.8 dependency for land types), 305.7. AUDIT-ROADMAP item 212.

Before: Blood Moon only changed the color of mana a nonbasic land made; the land kept its other abilities (a fetch land
could still be cracked, Urborg still gave every land {B}: audit probe [212] failed, and a shock land asked for 2 life).
Humility took abilities away through checks in some places (keywords, activated abilities, triggers, anthems) but not
others (mana abilities of creatures, other statics). "Loses all abilities" Auras were handled the same partial way.

Engine: a new module `layers.js` (`refreshLayers40`, `restoreLayers40`, gated by `rules >= 40`): every permanent whose
abilities are taken away gets a stripped reading of its card in `o.fx` (the full one kept in `o.fxFull40`), so every part
of the engine, the AI and the table sees the same thing:
- nonbasic lands under Blood Moon or Magus of the Moon are Mountains with only "{T}: Add {R}" (keeping their supertypes
  and other card types; 305.7); a land's own abilities never apply first (Urborg under Blood Moon adds nothing);
- Song of the Dryads makes the permanent a Forest land with "{T}: Add {G}", Imprisoned in the Moon a land with
  "{T}: Add {C}" (no longer a creature, no other abilities);
- creatures under Humility, and creatures with an Aura that "loses all abilities" (Kenrith's Transformation), have no
  abilities: no mana abilities, no statics, no triggers, including "enters" triggers as they enter;
- the full reading comes back as soon as the effect ends or the permanent leaves the battlefield; a copy or face change
  while stripped becomes the new full reading.
It runs as a permanent enters (before "enters tapped" and its triggers) and with every state-based check; a fast path
leaves at once when nothing on the battlefield takes abilities away (self-test speed: 6.3 games a second, as before).
`zones.js` (move), `triggers.js` (sba), `lookahead.js` (copies share both readings), `effects.js` (the Auras' readings say
whether they remove abilities and which land they make).

Tests added (`tests/interactions.mjs`, 5; audit probe [212] moved here): Blood Moon + Urborg + Island (only {U}; rules 39:
{U} or {B}); a fetch land under Blood Moon and after it leaves; Steam Vents played under Blood Moon (untapped, no life
paid; rules 39: tapped or 2 life); Humility with Llanowar Elves (no mana, back after) and Elvish Visionary (no draw as it
enters, a 1/1); Song of the Dryads and Kenrith's Transformation on Serra Angel.

Suites after the change: all 27 Node suites pass (interactions 341 of 341; fuzz 12 games, 0 simulator errors; rules 26
pass and 5 known; hidden information 8 games, no decision changed; card readings unchanged); audit probes 0 failing
(the [212] probe moved to the interactions); the self-test 19 of 19 (50 games, 0 simulator errors; 6.3 games a second
after the fast path). The interface test was not run: no interface code changed. The six rules 40 golden games are
identical to rules 39.

Not done: copy, control, text and color effects in layer order by timestamp (they keep their fixed order); a general
613.8 dependency check; abilities that add land types (Urborg's "each land is a Swamp" is only read as {B}); lands with a
printed "enters tapped" played under Blood Moon still enter tapped; Opalescence with Humility by timestamp.

## Batch 12: gift (rules 39, version 1.80.0, 2026-11-25)

Rules: 702.174 gift (a, b: the promise and the gift; d to i: each kind; j: before the spell's other effects; k).

Before: "gift a …" was read but no pilot ever promised the gift, so "if the gift was promised" was never true and the gift
was never given; a person wasn't offered the choice.

Engine (gated by `rules >= 39`):
- `engine.js` `cast`: as an additional cost, the caster may choose an opponent (`o.gift39`); a person is asked
  (`human.js` `chooseGift39Async`: "Promise to …" or "No gift"), the AI (`Agent.chooseGift39`) promises when the spell's
  value with the promise exceeds its value without by more than the gift is worth (a card 2, a Food 0.7, a Treasure 1, a
  tapped Fish 0.8, an Octopus 6, an extra turn 12), to the opponent it fears least. An instant's or sorcery's gift is put
  before its other effects (702.174j).
- `zones.js`: a permanent whose gift was promised gives it as it enters (702.174b); the promise belongs only to that spell
  and the permanent it becomes.
- `resolve.js` `gift39`: the chosen opponent draws a card, creates a Food, a Treasure, a tapped 1/1 blue Fish or an 8/8
  blue Octopus, or takes an extra turn; anything else is reported unread.
- `triggers.js` `evalCond`: "if the gift was promised" and "if the gift wasn't promised" follow the choice.

Tests added (`tests/interactions.mjs`, 4): the AI promises Into the Flood Maw's gift to bounce Sol Ring (the opponent gets
a tapped Fish; rules 38: never promised); the AI doesn't promise when it adds nothing; Scrapshooter promised (the opponent
draws, Sol Ring destroyed as it enters); a person promising Wear Down's gift, or not.

Suites after the change: all 27 Node suites pass (interactions 336 of 336; fuzz 12 games, 0 simulator errors; rules 26
pass and 5 known; hidden information 8 games, no decision changed); the self-test 19 of 19 (50 games, 0 simulator
errors); the interface test 20 passed, 0 failed, 1 not run (online seats, by design), run because human.js changed. The
six rules 39 golden games are identical to rules 38. The eight snapshot gift cards no longer say "(not promised)" in
their reading, accepted in tests/card-readings.json.

Not done: some promised halves are unread (Wear Down's "two target artifacts and/or enchantments", Peerless Recycling's
two cards); "whenever you give a gift" triggers.

## Batch 11: splice onto Arcane (rules 38, version 1.79.0, 2026-11-25)

Rules: 702.47 splice, 601.2b (announcing it as the spell is cast).

Before: "splice onto Arcane" was treated as plain text; a card with splice could only be cast on its own.

Reader (`effects.js`): "splice onto Arcane [mana cost]" (`fx.splice38`); the card's spell text is what it adds.

Engine (`engine.js` `cast`, gated by `rules >= 38`): as an Arcane spell is cast, the cards with splice in its caster's
hand are offered; each one chosen adds its splice cost to the total (only if the whole can be paid), its effects are
added after the spell's own with their own targets (702.47b), it is logged as revealed, and it stays in hand. The AI
(`Agent.chooseSplice38`) splices the cards whose effects are worth more than their cost; a person picks from a list
(`human.js` `chooseSplice38Async`, "No splice" / "Done") and then chooses the spliced effects' targets.

Tests added (`tests/interactions.mjs`, 4): the AI splices Glacial Ray onto Reach Through Mists (the Bears die, Glacial Ray
stays in hand; rules 37: no splice); no splice onto Lightning Bolt (not Arcane) or without the mana; Desperate Ritual
spliced onto another (six {R} for four mana); a person picks Glacial Ray and clicks its target.

Suites after the change: all 27 Node suites pass (interactions 332 of 332; fuzz 12 games, 0 simulator errors; rules 26
pass and 5 known; hidden information 8 games, no decision changed); the self-test 19 of 19 (50 games, 0 simulator
errors); the interface test 20 passed, 0 failed, 1 not run (online seats, by design), run because human.js changed. The
six rules 38 golden games are identical to rules 37. One snapshot card reads differently: Desperate Ritual reads its
splice, accepted in tests/card-readings.json.

Not done: splice costs that aren't mana ("Splice onto Arcane—Exile four cards from your graveyard"); the AI doesn't value
a spell higher for what it could splice onto it when deciding what to cast.

## Batch 10: counters and permanents (rules 37, version 1.78.0, 2026-11-25)

Rules: 702.44 sunburst, 702.58 graft, 702.77 reinforce, 702.67 fortify, 702.65 aura swap, 702.71 transfigure, 702.98
unleash, 702.177 exhaust, 702.183 tiered, 702.191 increment, 702.193 power-up. ROADMAP item 704.

Before: sunburst, graft, reinforce, fortify, aura swap, transfigure, unleash and increment were unread (Suntouched Myr
entered as a 0/0 and died); power-up lines weren't read at all (the hyphen in the name); exhaust abilities were read
without their limit, and tiered spells did every mode at once for the spell's own cost (Fire Magic dealt 1 + 2 + 3
damage for {R}): both stronger than printed.

Reader (`effects.js`): the keywords (`fx.sunburst37`, `fx.graft37`, `fx.unleash37`, `fx.increment37`); reinforce as a
channel-style hand ability (`since37`); fortify, aura swap and transfigure as activated abilities that only rules 37 games
have (`minRules`); "fortified land has …"; tiered modes (`fx.tiered37`, the old reading kept with `until: 37`);
exhaust and power-up abilities marked; "put a +1/+1 counter and a [keyword] counter on …".

Engine (gated by `rules >= 37`):
- `engine.js`: sunburst counters from the colors spent; the mana spent on each spell (`mana.js` `spentOf37`) and the
  increment trigger; the tiered mode chosen and paid as an additional cost (a person picks it, `human.js`); exhaust and
  power-up once per object, power-up cheaper the turn it entered; fortify and transfigure as a sorcery; reinforce
  offered from the hand; an unleashed creature can't block.
- `zones.js` `entered`: graft counters, the unleash choice, graft triggers for another creature entering.
- `resolve.js`: `graft37`, `increment37` (an intervening if), `fortify37`, `auraSwap37`, and the transfigure search
  (a creature card with the same mana value).
- `ai.js`: unleash unless its life is low, graft moves onto its own creatures without killing the grafter, the best
  tiered mode it can pay for, values for fortify and aura swap. `human.js`: unleash, graft and tiered prompts.

Tests added (`tests/interactions.mjs`, 12): Suntouched Myr (three counters) and Pentad Prism (two charge counters);
Llanowar Reborn's graft; Simic Initiate keeping its counter; Burrenton Bombardier's reinforce; Rakdos Cackler unleashed
by the AI and declined by a person; Ambitious Augmenter's increment (once); Fire Magic's tiers (the AI's Fira, a
person's Fire, every mode at rules 36); Riverchurn Monument's exhaust; Quicksilver's power-up (the cost, the counters,
once); Darksteel Garrison's fortify; Arcanum Wings swapped for Rancor by a person; Fleshwrither's transfigure. Each with
its rules 36 check where one applies.

Suites after the change: all 27 Node suites pass (interactions 328 of 328; fuzz 12 games, 0 simulator errors; rules 26
pass and 5 known; hidden information 8 games, no decision changed); the self-test 19 of 19 (50 games, 0 simulator
errors); the interface test 20 passed, 0 failed, 1 not run (online seats, by design), run because human.js changed. The
six rules 37 golden games are identical to rules 36. Two snapshot cards read differently, accepted in
tests/card-readings.json: Llanowar Reborn reads graft 1 (now fully read), and Restoration Magic reads its tiers, with its
two "gains hexproof and indestructible" modes still reported unread.

Not done: Darksteel Garrison's "whenever fortified land becomes tapped"; Skyserpent Seeker's exhaust reveal; Restoration
Magic's first mode ("gains hexproof and indestructible"); Nick Fury's "if it's a double-faced card, you may transform it".

## Batch 9: banding (rules 36, version 1.77.0, 2026-11-25)

Rules: 702.22 banding and "bands with other", 509.1b (a limit on blockers). ROADMAP item 703 (the last part) and the
reader bug found in batch 8.

Before: banding and "bands with other" were unread (the creatures fought alone); "~ can't be blocked by more than one
creature" (Outland Colossus) was read as "can't be blocked" (stronger than printed); Alpha Authority's limit was dropped.

Reader (`effects.js`): banding; "bands with other legends / [creature type]s / creatures named …" (`fx.bandsWith36`);
"can't be blocked by more than one creature" (`fx.blockMax36`, with the old unblockable reading kept for older rules
through `fx.unblockUntil36`) and its Aura form (`fx.attachBlockMax36`).

Engine (`combat.js`, gated by `rules >= 36`):
- `formBands36` as attackers are declared (702.22c, d): the AI puts every attacker with banding in a band with the most
  valuable attacker without it that the defender could block anyway; a person clicks the creatures (`human.js`
  `bandAttackers36`, "Make this band", "No bands", or "Let the AI choose"); `validBand36` checks every band.
- `bandUnion36` after blocks (702.22h): a creature blocking one member of a band blocks all of them (menace and flying
  only limit the declared block). `blockLimit36`: no more than one blocker for Outland Colossus and Alpha Authority.
- Combat damage: a creature blocking a band deals its damage once, divided by the attacking player (702.22k) or, with
  no banding left among them, by its controller (510.1d); an attacker blocked by a creature with banding has its damage
  divided by the defending player (702.22j), with none trampling over. The AI's division (`Agent.divideBandDamage36`)
  puts it on an indestructible creature, else spreads it so none dies, else puts it all on the least valuable one; a
  person divides it by clicking (`human.js` `divideBandDamage36`). Block triggers of a creature blocking a band fire once.
- A creature that leaves the battlefield leaves its band (702.22f).

Tests added (`tests/interactions.mjs`, 6): Benalish Hero banded with Hill Giant, Gray Ogre blocking the Hero blocks
both and its damage goes on the Giant (rules 35: the Hero dies, the Giant deals 3); Benalish Hero and Gray Ogre blocking
Hill Giant (the defender puts all 3 on the Hero; rules 35: both die); Brontotherium's trample stopped by a blocker with
banding (0 to the player; rules 35: 4); a person forming the band by clicking and putting the Ogre's damage on the Hero;
"bands with other" read (a creature type, a name) and checked (Bears only, all attacking the same player); Outland
Colossus blocked by one creature only (rules 35: unblockable) and Alpha Authority read.

Suites after the change: all 27 Node suites pass (interactions 316 of 316; fuzz 12 games, 0 simulator errors; rules 26
pass and 5 known; hidden information 8 games, no decision changed); the self-test 19 of 19 (50 games, 0 simulator
errors); the interface test 20 passed, 0 failed, 1 not run (online seats, by design), run because human.js changed. The
six rules 36 golden games are identical to rules 35 (same winner, round, steps and log). One snapshot card reads
differently: Alpha Authority now reads its blocker limit, accepted in tests/card-readings.json.

Not done: the AI's attack and block plans don't weigh bands (it forms them and divides damage well, but doesn't attack
or block differently because of them); a band "becoming blocked" by an effect (702.22i); banding or "bands with other"
granted by another permanent (Adventurers' Guildhouse, Cathedral of Serra) is unread.

## Batch 8: combat keywords (rules 35, version 1.76.0, 2026-11-25)

Rules: 702.39 provoke, 702.68 frenzy, 702.112 renown, 702.142 boast, 702.171 saddle, 702.189 firebending. ROADMAP item 703
except banding (batch 9).

Before: provoke, frenzy, renown and firebending were unread; boast abilities were read without their limits (usable at
any time, as often as paid: stronger than printed); "whenever this attacks while saddled" was read as a plain attack
trigger (also stronger than printed) and saddle itself was unread; "as long as it's renowned" was an unread condition.

Reader (`effects.js`): provoke; frenzy, renown, firebending and saddle with a number (`fx.kwN`, `fx.saddle35`);
"whenever ~ attacks while saddled" (`fx.saddledAttack35`, the old attack-trigger reading kept with `until: 35`); boast
abilities marked `boast35`; "~ is renowned" / "it's renowned" as the `renowned35` condition.

Engine (gated by `rules >= 35`):
- `combat.js` `attackKeywords35`: marks "attacked this turn"; firebending adds N {R} (the pool empties as the combat
  phase ends); provoke picks a creature the defending player controls (a person, or the AI one its attacker kills without
  dying), untaps it, and in the blocker step it blocks the provoking creature if able (moved off another block if needed;
  not with menace or past a block limit).
- Frenzy in `blockKeywords` for unblocked attackers; renown as a trigger on combat damage to a player
  (`resolve.js` `renown35`, intervening if), lost as it leaves the battlefield; "attacks while saddled" triggers only on a
  saddled attack.
- Boast (`engine.js` `canActivateRaw`): only if it attacked this turn, and once each turn.
- Saddle (`Game.canSaddle35`, `saddle35`): as a sorcery, tapping other creatures with total power N; the AI saddles with
  creatures that won't attack when the saddled trigger is worth more than their attack; a person clicks the creatures
  (human.js, from the main-phase prompt and the ability menu, as crew).

Tests added (`tests/interactions.mjs`, 7): Brontotherium provoking a tapped Grizzly Bears (it untaps, blocks, dies, 3
tramples over; 5 damage at rules 34); frenzy 2 (4 damage; 2 at rules 34); Goblin Glory Chaser's renown (one counter and
menace, not again; nothing at rules 34); Fearless Liberator's boast (not before attacking, once after; any time at rules
34); Bulwark Ox saddled and not (a counter only when saddled; at rules 34 on any attack); Zuko's firebending (three {R}
during combat, none after); a person saddling by clicking a creature.

Suites after the change: all 27 Node suites pass (interactions 310 of 310); the self-test 19 of 19; the interface test 20
passed, 1 not run (online seats). The six rules 35 golden games are identical to rules 34; no snapshot card reading
changed.

Found, not fixed: Outland Colossus's "can't be blocked by more than one creature" is read as unblockable (stronger than
printed; a reader bug outside this batch, listed in UNSUPPORTED_MECHANICS.md).

## Batch 7: casting and returning from the graveyard (rules 34, version 1.75.0, 2026-11-25)

Rules: 702.46 soulshift, 702.59 recover, 702.69 gravestorm, 702.81 retrace, 702.97 scavenge, 702.146 disturb, 702.180
harmonize, 702.187 mayhem, 702.192 paradigm. ROADMAP item 702, and disturb, harmonize and paradigm from batch 5.

Before: none of the nine was read or handled (disturb, harmonize and paradigm were listed as unhandled in batch 5).

Reader (`effects.js`): the keywords retrace, recover {cost}, scavenge {cost}, soulshift N (a dies trigger, `since: 34`,
each instance its own), gravestorm, mayhem {cost}, disturb {cost}, harmonize {cost} and paradigm.

Engine (gated by `rules >= 34`):
- `mana.js` `castModeRaw`, graveyard branch: retrace34 (its own cost, with a land card in hand), mayhem34 (the mayhem
  cost, if discarded this turn: `zones.js` `discard` marks the card), harmonize34 (`harmonizeOk34`: payable, or with one
  untapped creature's power off the generic part) and disturb34 (the disturb cost, with a back face); `altCost` for each.
- `engine.js` cast: retrace discards a land card as an additional cost (a person picks; the AI its least useful) and
  keeps the spell's own cost with its reductions; `harmonizePick34` picks the creature (a person, or the AI: most cost
  lowered, keeping a creature that could attack unless the cost needs it), tapped as the cost is paid and never also
  tapped for mana; a harmonized spell is exiled wherever it would go; `castDisturb34` turns the back face up for the
  cast (and back if the cast doesn't happen); gravestorm copies, each with new targets, from a count of permanents put
  into a graveyard from the battlefield this turn (`zones.js` `move`, `Game.gyBf34`).
- Disturb: `replacements.js` `moveDefs` exiles a disturbed card that would go to a graveyard from anywhere.
- Recover: `zones.js` `move` triggers the recover cards in a graveyard when a creature is put there from the battlefield;
  `resolve.js` `recover34` pays the cost (a person is asked; the AI pays when it can) and returns the card, or exiles it.
- Scavenge: `Game.graveAbility` / `useGraveAbility`, as a sorcery: pay, exile the card, then +1/+1 counters equal to its
  power on target creature (the stack, like renew). The AI values it by what the counters are worth.
- Soulshift: the `regrow` effect takes a Spirit card (`sub34`), which may be the creature itself.
- Paradigm: exiled as it resolves; the first time a spell with that name resolves for a player (`Game.paradigm34`), each
  of their first main phases puts a trigger on the stack that makes a copy and casts it without paying its mana cost (a
  person is asked; the AI casts it when its effects are worth something).
- The AI looks at graveyard cards with these keywords when choosing what to cast; retrace counts the land card as a
  cost, a disturbed card is scored as its back face.

Tests added (`tests/interactions.mjs`, 9): Flame Jab with retrace (a Forest discarded, back in the graveyard; no land
card or rules 33: not castable); Electro's Bolt with mayhem (only if discarded this turn, not on a later turn, not at
rules 33); Unending Whisper with harmonize (a 5/5 tapped, {U} paid, exiled; no creature: not castable); Beloved Beggar
cast as Generous Soul (a 4/4 flier, exiled when destroyed); Sun's Bounty recovered with mana, exiled without; Deadbridge
Goliath scavenged (5 counters; not on another player's turn); Thief of Hope's soulshift returning Kami of Ancient Law and
not Grizzly Bears; Ominous Harvest copied twice after two creatures died; Decorum Dissertation exiled and a free copy
cast at the next first main phase. Each also at rules 33.

Suites after the change: all 27 Node suites pass (interactions 303 of 303); the self-test 19 of 19. The six rules 34
golden games are identical to rules 33 (same winner, round, steps and log). Six snapshot cards now read their keyword
(Nature's Rhythm, Chameleon, Master of Disguise, Improvisation Capstone, Germination Practicum, Decorum Dissertation,
Lunarch Veteran), accepted in tests/card-readings.json.

## Batch 6: optional costs and copies when casting (rules 33, version 1.74.0, 2026-11-25)

Rules: 601.2b (optional costs are chosen as a spell is cast), 702.56 replicate, 702.78 conspire, 702.119 emerge,
702.125 undaunted, 702.166 bargain, 707.10c (a copy of a spell may have new targets). ROADMAP item 701 in part.

Before: replicate, conspire, emerge and undaunted were unread; bargain was read but no bargain cost could be paid, so
"if it was bargained" never happened and "costs {2} less if it's bargained" was an unread condition; every copy of a
spell (storm, and casualty from batch 5) reused the original's targets.

Reader (`effects.js`): the keywords replicate {cost}, conspire, emerge {cost} and undaunted; "it's bargained" as the
bargain condition (only payable from rules 33, so older games never meet it).

Engine (`engine.js`, gated by `rules >= 33`):
- `bargainPick33`, chosen before the cost is worked out: an artifact, enchantment or token to sacrifice whose loss still
  leaves the cost payable. A person picks or says Done; the AI bargains when the spell gains (a cheaper cost, or an "if
  it was bargained" branch worth more than the other) with a token or a cheap permanent. A bargained branch missing an
  effect kind of the other branch is taken as a misreading and not counted (Torch the Tower). The spell stays "kicked"
  for its bargained branch.
- Emerge: `mana.js` `castMode` offers `emerge33` when the full cost is out of reach and a creature's mana value makes the
  emerge cost payable; `emergePick33` picks the creature (a person, or the AI's cheapest to lose), its mana value comes
  off the generic part, and it is sacrificed as the cost is paid.
- Undaunted: `mana.js` `costOf`, {1} less per opponent.
- `conspire33`: tap two untapped creatures that share a color with the spell (a person picks two or none; the AI the
  weakest two) for one copy. `replicate33`: the replicate cost paid again 0 to 5 times (a person picks the count from
  buttons; the AI as often as it can) for a copy each time.
- `copyTargets33`: each copy (storm, casualty, conspire, replicate) chooses targets again: a person is asked, the AI
  prefers a target the original and earlier copies haven't taken. The copies resolve before the original.
- The bargain or emerge permanent is never used as mana for the same payment.

Tests added (`tests/interactions.mjs`, 6): Sublime Exhalation's cost with three opponents, one opponent and at rules 32;
Wretched Gryff emerged by sacrificing Grizzly Bears with four Islands, its cast trigger drawing, and rules 32 where it
can't be cast; bargain with Johann's Stopgap (cast for {1}{U}), Candy Grapple (-5/-5 kills a 5/5), Torch the Tower (not
bargained) and rules 32; Gleeful Sabotage conspired (both permanents destroyed; one at rules 32); Train of Thought
replicated by the AI and by a person choosing 1; Grapeshot's storm copies killing two X/1s at rules 33 and hitting one
at rules 32.

Suites after the change: all 27 Node suites pass (interactions 294 of 294); the self-test 19 of 19. One golden game
(seed 50004) differs from rules 32 only in its log: Brain Freeze's storm copies now resolve one at a time with their own
targets ("mills 3" three times instead of one "mills 9"); the same winner, round and number of steps.

## Batch 5: mechanics mentioned once or twice (rules 32, version 1.73.0, 2026-11-25)

ROADMAP items 700 and 713 asked to mark each rarely mentioned mechanic as working (with a test) or not. The finding,
mechanic by mechanic, is in `COMPLETE_MECHANICS_AUDIT.md` (the hand-checked rows) and `UNSUPPORTED_MECHANICS.md`.
Eleven have no card among the 3,500 snapshot cards and no handling at all: Level Up, Squad, Haunt, Epic, Offering, Surge,
Collect Evidence, Chroma, Kinship, Augment and Host, Sneak (new ROADMAP item 717). The ones with played cards:

- Compleated (702.150): Vraska, Betrayal's Sting entered with 6 loyalty even when life was paid. Now the cast remembers
  how many Phyrexian symbols were paid with life (`plan.lifeSymbols`), and it enters with two fewer loyalty for each.
- Incubate (701.53): Sunfall made an X/X Phyrexian creature token at once. Now an Incubator artifact token with X +1/+1
  counters and "{2}: Transform this artifact"; the ability turns it into a 0/0 Phyrexian artifact creature that keeps
  its counters (`zones.js` `createArtifactToken` 'incubator', `resolve.js` `incubate32`, `incubatorFlip32`).
- Casualty (702.153): unread. Now "casualty N" is read; as an instant or sorcery is cast its caster may sacrifice a
  creature with power N or greater (a person is asked; the AI sacrifices a token or a creature worth little), and a copy
  resolves before the spell (`engine.js` `casualty32`). The copy keeps the original targets, as storm copies do.
- Renew (an ability word, 207.2c): Qarsi Revenant's line was unread. Now a graveyard ability (`fx.renew`, `engine.js`
  `graveAbility` and `useGraveAbility`): pay, exile the card, and the ability goes on the stack; "activate only as a
  sorcery" is kept. "Put a flying counter, a deathtouch counter, and a lifelink counter on target creature" is read.
- Keyword counters on a target (found while testing renew): neither the AI nor a person could choose a target for "put
  a flying counter on target creature", so the counter was never put. From rules 32 the AI picks its best creature
  without that keyword and a person gets the list (`ai.js` `chooseTarget`, `resolve.js` `legalTargets`).
- Fuse (702.102): the first audit listed it as plain text, but the engine casts both halves (`canFuse`); now tested.
- Bargain, Strive: read but not working in full (no bargain cost can be paid; one target only), Paradigm, Disturb,
  Harmonize: not handled. All listed in `UNSUPPORTED_MECHANICS.md`.

Readings changed on 3 cards: Sunfall (the Incubator), Cut Your Losses (casualty 2), Qarsi Revenant (renew).

Tests added (`tests/interactions.mjs`, 6): Vraska with life paid (4 loyalty, 6 at rules 31, 6 with mana only); Sunfall's
Incubator (a noncreature artifact with 3 counters that becomes a 3/3 for {2}; the old creature token at rules 31);
Cut Your Losses with casualty by the AI (40 → 20 → 10), declined by a person, and at rules 31; Qarsi Revenant's renew
(not during combat; exiled, three keyword counters); Wear // Tear fused; keyword counters on a target at rules 32 and 31.

## Batch 4: damage to permanents through the replacement loop (rules 31, version 1.72.0, 2026-11-25)

Rules: 615 (prevention effects), 615.7 ("prevent the next N damage"), 616.1 (the affected object's controller orders
replacement and prevention effects), 122.1c (a shield counter is a replacement, not prevention). New ROADMAP item 716.

Before: damage to a creature, planeswalker or battle (`resolve.js` `damageObj`) went through fixed checks in a fixed
order: damage doublers first, then "prevent all damage to attacking creatures" and Teferi's Protection, then protection,
then (from rules 28) a shield counter. Nothing let prevention and doublers be ordered, no "prevent the next N damage"
shield existed, and six prevention cards were not read at all.

Engine (gated by `rules >= 31`):
- `replacements.js` `damageObjDefs`: a `damageObj` event with every effect as a definition: the damage doublers,
  adders and halvers (`resolve.js` `moreDamageOps`, split out of `moreDamage`), prevention for attacking creatures,
  Teferi's Protection, protection from the source, the new statics and shields below, and the shield counter. The event
  goes through `R.replace` like the player damage event; `damageObjScore` is the least damage, then keeping a shield
  counter and a prevention shield. "Damage can't be prevented" leaves out the prevention definitions but not the
  doublers or the shield counter. Each applied effect is logged with rule 616.1.
- `resolve.js` `damageObj(g, o, n, src, combat)`: the combat flag (passed by `combat.js`) for "noncombat" and "combat"
  prevention. Player damage: Take the Bait's combat prevention joins `damageDefs`.
- New effects: `preventColors31` (Surge of Salvation), `preventCombat31` (Take the Bait, with planeswalkers),
  `preventNext31` (Eiganjo Castle; a target, listed in `legalTargets`, used up as damage is prevented).

Reader (`effects.js`): the statics "prevent all [noncombat|combat] damage that would be dealt to [other] creatures you
control" (Crystal Barricade), Vigor's "prevent that damage. Put a +1/+1 counter … for each 1 damage prevented", Temple
Altisaur's "prevent all but 1", and the three effects above (since 31). Six readings changed: Vigor, Crystal Barricade,
Surge of Salvation, Temple Altisaur, Eiganjo Castle, Take the Bait. Inkshield's prevention line is kept unread on
purpose: its tokens "for each 1 damage prevented this way" are not modelled, and reading only the prevention would have
counted a wrong card as fully read.

AI (`ai.js`): Eiganjo Castle's shield goes on its best legendary creature; the prevention effects have small values
(Take the Bait's is high during an opponent's combat).

Tests added (`tests/interactions.mjs`, 9): Eiganjo Castle (Lightning Bolt deals 1, then Shock kills); prevention
before a shield counter (Shock prevented and the counter kept, Bolt then uses the counter); Torbran's +2 ordered after
the next 2 are prevented (no damage), and rules 30 where 4 damage kills; "damage can't be prevented" ignores Eiganjo's
shield but not a shield counter; Crystal Barricade (noncombat to other creatures only); Vigor (3 damage becomes 3
counters); Temple Altisaur (another Dinosaur takes 1, the Altisaur 2); Surge of Salvation (red prevented, colorless
not); Take the Bait (combat damage to the player and a planeswalker prevented, noncombat dealt).

## Batch 3: counter doublers on every kind (rules 30, version 1.71.0, 2026-11-25)

Rules: 122.6 (counters put on an object or player), 614.1 and 616.1 (replacement effects and their order), 701.34
(proliferate). New ROADMAP item 715 in "## Round 9".

Before: the doublers (`resolve.js` `moreCounters`) were used only for +1/+1 counters, so Doubling Season did nothing
for shield, stun, charge, loyalty or -1/-1 counters; on a noncreature permanent, any doubler with "counters" in its words
switched on Hardened Scales-style +1/+1-only effects too; Vorinclex and Lae'zel applied to every counter put on their
controller's permanents, whoever put them; no doubler touched player counters except Winding Constrictor's +1; and
proliferate added only +1/+1, -1/-1, loyalty, fading and poison counters, picked by a fixed rule with no choice for a
person.

Reader (`effects.js`): each counter replacement keeps what it covers in `fx.cs30`: the kinds (+1/+1 only or any), the
permanents its words name (creature, artifact or creature, creature or planeswalker, creature, Spacecraft or Planet,
any permanent), whose (yours or anyone's), who puts them ("if you would put": Vorinclex, Lae'zel; "an opponent":
Vorinclex's half; "an effect": Doubling Season), players (any, or yourself), and the change (twice, plus one, half).
Read on Doubling Season, Hardened Scales, Branching Evolution, Kami of Whispered Hopes, Ozolith, The Earth Crystal,
Primal Vigor, Vorinclex, Lae'zel, Corpsejack Menace, Winding Constrictor, Conclave Mentor, Loading Zone and Benevolent
Hydra (checked one by one). No reading text changed.

Engine (gated by `rules >= 30`):
- `resolve.js`: `moreCounters(g, o, n, kind, how, putBy)` collects every `cs30` that covers this kind, object, putter
  and way of putting ('cost' for loyalty costs), and the object's controller orders them: the most counters, or the
  fewest of a harmful kind (-1/-1, stun, rad, poison, age). `morePlayerCounters` does the same for players. Used by
  stun, shield and finality counters, counters a permanent puts on itself, -1/-1 counters from effects and from wither
  and infect damage, poison from effects, infect and toxic, and energy, experience and rad counters.
- Proliferate (`proliferate30`): every permanent with counters can be chosen; each chosen one gets one more of each kind
  it has (+1/+1, -1/-1, loyalty, time, defense, every named kind), through the doublers. A person picks the permanents
  (`chooseCardsAsync`; "Let the AI choose" with nothing picked gives the AI's choice). The AI picks its own permanents
  whose counters help it and opponents' whose counters hurt them. Players: the proliferating player's energy and
  experience, opponents' poison and rad.
- `engine.js`: a planeswalker's + loyalty cost goes through the doublers as a cost (Vorinclex doubles it, Doubling
  Season doesn't). `zones.js`: a planeswalker's starting loyalty and "enters with N counters of a kind" go through them.
- `human.js`: in a list of cards to choose, another player's permanent shows whose it is ("Grizzly Bears (P2)"), so
  two of the same name are separate buttons.

Tests added (`tests/interactions.mjs`, 9): Doubling Season and Diamond City (2 shield counters; 1 at rules 29);
Hardened Scales leaves a shield counter alone; Doubling Season doesn't double a stun counter on an opponent's creature
while Vorinclex does; Vorinclex halves an opponent's three stun counters to one, and Doubling Season doubles an
opponent's -1/-1 counter on its controller's 1/1; Lae'zel's +1 for its controller's own counters only; Jace, the Mind
Sculptor enters with 6 loyalty under Doubling Season and gets +2 from its cost, +4 under Vorinclex, 3 and +2 at rules
29; Vorinclex with infect damage both ways, and Winding Constrictor with Otharri's experience counter; proliferate by
the AI through Doubling Season, and rules 29 unchanged; proliferate chosen by a person.

## Batch 2: rad, experience and hone counters (rules 29, version 1.70.0, 2026-11-24)

Rules: 729.1 (the rad counter trigger), 122.1i, 122.1j (hone counters), 701.17c (a milled card is found where it went).
Finishes ROADMAP item 710 (moved to "## Round 9" with its Done note) together with batch 1.

Before: "you get N rad counters" was counted but nothing ever happened with them; Nuclear Fallout was not read at all;
Otharri made one Rebel per attack instead of one per experience counter; hone counters did nothing.

Engine (gated by `rules >= 29`):
- `engine.js`: `RULES = 29`. As the precombat main phase begins (before its "at the beginning of your main phase"
  triggers), a player with rad counters runs `Game.radiation`. Hone counters on an Equipment add +1/+0 in `Game.bonus`.
- `resolve.js`: `radiation(g, p)` mills one card per rad counter (as many as the library holds), then for each nonland
  card milled the player loses 1 life and removes a rad counter; it is resolved directly, like the monarch's draw, not
  put on the stack (listed in `UNSUPPORTED_MECHANICS.md`). `playerCounter` gives counters to each player, each opponent
  or a target player (`who29`); its targets are listed in `legalTargets`. `doEffect` counts `nPer29`.
- `mana.js`: the amount `twiceX` (twice the X paid).

Reader (`effects.js`): "each player / each opponent / target player / target opponent gets N rad counters" and "each
creature gets twice -X/-X until end of turn" (since 29); "… for each experience (energy, rad, poison) counter you
have" counts the counters on resolution (`nPer29`). One reading changed: Nuclear Fallout ("all creatures -2X/-2X,
each player gets X rad counters"). Otharri's reading text is unchanged; its count is the `nPer29` field.

AI (`ai.js`): rad counters given to opponents are valued by how many get them, rad counters for everyone at 0, rad
counters for yourself as a cost (from rules 29 only: older games value them as before); a targeted rad effect aims at
the opponent with the most life.

Interface (`ui.js`): permanents show badges for stun 💫, shield 🔰, finality ✖ and hone 🗡 counters, and one ◆ badge
counting any other named kind (charge, oil, quest…, listed in its tooltip); players show chips for rad ☢, experience ✨
and energy ⚡ counters beside poison. Before, none of these counters was visible on the table. Checked in the browser on
a puzzle board, and with the interface test (20 passed, 1 not run by design).

Tests added (`tests/interactions.mjs`, 7): rad counters through a real turn (three nonland cards milled, 3 life, no
counters left); only lands milled (no life lost, counters kept); more counters than cards (no loss of the game); only on
the owner's turn, and rules 28 does nothing; Nuclear Fallout with X = 2 for four players (2 rad counters each,
Craterhoof 5/5 down to 1/1, the bears die); Otharri at rules 29 (1 then 2 Rebels) and rules 28 (1 and 1); hone
counters on Bonesplitter, and rules 28 without them. Cards fetched: Nuclear Fallout, Otharri, Toph, Bonesplitter.

Suites after the change: all 27 Node suites pass (interactions 264 of 264; golden rules 4 to 28 unchanged, the six
rules 29 games recorded, identical to rules 28); the browser self-test 19 of 19 with 0 simulator errors.

## Batch 1: counters with their own rules (rules 28, 2026-11-24)

Rules: 122.1c (shield), 122.1d (stun), 122.1h (finality), 400.7 (a permanent that leaves the battlefield is a new object).
Finishes the first half of ROADMAP item 710.

Before: stun, shield and finality counters had no rules. A counter of a named kind was stored in `o.named` and only
counted; Lulu, Mjölnir and Titan of Industry dropped the words; Diamond City entered with a shield counter that did
nothing; Unstoppable Slasher came back untapped with no counters, so it could die and return every time. Counters of
named kinds also stayed on a card after it left the battlefield.

Engine (all gated by `rules >= 28`):
- `engine.js`: `RULES = 28`. `Game.stunned(o)` (a tapped permanent with a stun counter loses one instead of untapping),
  `Game.untapObj(o)` (every untap goes through it), `Game.shieldSaves(o, what)`. The untap step, Seedborn-style untaps
  and "untap N creatures" costs use them.
- `resolve.js`: `damageObj` removes a shield counter instead of dealing the damage (after protection, so no lifelink and
  no deathtouch) and returns whether damage was dealt; the untap effects (`untapAll`, extra combats with untap, untap
  riders, `untapAttached`, Insurrection-style untaps) go through `untapObj`; new effect `kindCounter28` (on a target, a
  creature you control, each creature you control, or "it": what the sentence before acted on); `legalTargets` lists
  its targets.
- `zones.js`: `destroy` removes a shield counter instead (indestructible is checked first, so it keeps the counter);
  `leaveBattlefield` clears `o.named` (400.7).
- `triggers.js`: the lethal-damage state-based action is a destruction, so a shield counter saves the creature once
  (the damage stays marked and the next check destroys it).
- `replacements.js`: a permanent with a finality counter going to a graveyard from the battlefield is exiled instead
  (in the replacement loop, so it never "dies").
- `combat.js`: a creature dealt no combat damage (shield counter or protection) doesn't count as dealt for "deals combat
  damage" triggers.

Reader (`effects.js`): "put N stun/shield/finality counters on target …/a creature you control/each creature you
control/it" and "return it to the battlefield [tapped] … with N stun counters on it" read as `kindCounter28` (since 28),
with target words (`TARGETED`), `needsTarget` and its preview text. Readings changed on 3 cards (accepted with
`node tests/cards.mjs --update`): Unstoppable Slasher, Titan of Industry (its fourth mode), Mjölnir, Storm Hammer. A
first version of the pattern also read "put a stun counter on that creature" on Lulu, Stern Guardian, whose trigger
("whenever an opponent attacks you") the reader can't read, as a trigger on its own attacks; "that creature" was taken
out of the pattern so Lulu stays honestly unread.

AI (`ai.js`): `chooseTarget` puts a shield counter on its own best creature and a stun or finality counter on an
opponent's best creature; `effectValue` values a targeted stun counter at 1.5 and a shield counter at 2.

Tests added (`tests/interactions.mjs`, 12): stun through three real untap steps; an untapped creature keeps its stun
counter while an untap effect is replaced; rules 27 untaps as before; shield against Shock then Lightning Bolt; shield
against Murder and Wrath of God with an indestructible creature keeping its counter; shield against a deathtouch,
lifelink blocker in combat; rules 27 Shock kills as before; finality exile with Blood Artist seeing no death, and rules
27 to the graveyard; named counters lost on leaving the battlefield; Mjölnir's stun counter on the AI's chosen opponent
creature; Unstoppable Slasher returning tapped with two stun counters and staying dead the second time; Titan of
Industry's shield mode. Cards fetched into `tests/interaction-cards.json`: Darksteel Colossus, Blood Artist.

Suites after the change: interactions 257 of 257; every other suite passed (see `MECHANIC_TEST_MATRIX.md`); golden
games: rules 4 to 27 unchanged, the six new rules 28 games recorded (they match the rules 27 games, as the golden decks
use none of these counters).

Tools: `tools/mechanics-inventory.mjs` builds the inventory in `COMPLETE_MECHANICS_AUDIT.md`.
