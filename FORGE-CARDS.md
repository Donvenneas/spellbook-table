# Forge card scripts, cross-checked with our misread and partly read cards

Asked for on 2026-12-06. For every card that `tests/card-coverage.md` lists as misread (65) or partly read (390), this
file puts our unread or misread sentence next to how Forge's hand-written script for the same card models it. Forge is
GPL-3.0: **ideas only**. The scripts were read as data (github.com/Card-Forge/forge, master, 2026-12-06); nothing from
them is reproduced here except the names of Forge's steps (in plain words), and every fix is to be written as our own
reading of the Oracle text, behind a new rules version.

How it was done: all 34,482 scripts were indexed by card name (every one of our 3,500 snapshot cards has one). Each of
our 584 unread sentences was matched to the Forge ability with the most words in common
(422 matched); the steps of that ability are listed. The 65 misread
cards were read one by one against their Oracle text and script, with a note each. The partly read cards are grouped by
what the unread sentence needs, each group with how Forge models it.

## What it shows

1. **Target words are the biggest group of misreads (30 of 65).** Forge keeps "you control", "attacking", "up to N",
   "with mana value X or less", "nonlegendary" and divided amounts inside one target description, so every effect gets
   them for free. Ours reads them per pattern. One general target-word reader would fix most of these cards (**ROADMAP 765**).
2. **Conditions are next (18 of 65).** Forge attaches a condition to any step: a count compared with a number, or a
   check on what an earlier step did. Our "if" reader reports what it can't read (rules 17). A general count-and-compare
   condition plus "what the step before did" would cover most (**766**).
3. **Follow-up sentences dominate the partly read cards** (88 sentences, plus
   16 short ones). Forge links them by remembering the objects the first step acted on.
   Our Phase 2F follow-ups cover the common words; the rest need the same "remembered objects" idea (**767**).
4. **Cast or play from exile this turn** (30 sentences, 3 misreads) is one lasting permission in
   Forge: a single "may play these cards until …" effect (**768**).
5. Mana (4 misreads) and the one-card defects are listed below with their notes.

| Misread pattern | Cards |
|---|---|
| target | 30 |
| condition | 18 |
| other | 10 |
| mana | 4 |
| permission | 3 |

## The 65 misread cards

| Rank | Card | Pattern | Note (after reading the Oracle text and Forge's script) | Forge's steps for the unread part |
|---|---|---|---|---|
| 276 | Inspiring Call | other | Fixed at rules 52 by overrides.js; the coverage report reads the plain reading, so it still lists the card. Forge draws a counted number (creatures with +1/+1 counters) and gives those creatures indestructible: the same as our override. | draw |
| 316 | Guardian Project | condition | Forge checks the entering creature against two zones: no card with the same name in your graveyard or among your other creatures. Needs a 'shares a name with' condition on the entering creature. | — |
| 366 | Arena of Glory | condition | Enters tapped unless you control a Mountain (a count of your Mountains compared with 0); the exert mana gives haste to creature spells cast with it. Both are a count condition and a mana rider. | — |
| 391 | Dauthi Voidwalker | permission | Forge: choose an exiled card with a void counter that an opponent owns, then a lasting 'may play it this turn without paying' on that card. Needs choosing among exiled cards by a counter and a play-this-turn permission. | choose card; choose card |
| 401 | Fanatic of Rhonas | mana | The second mana ability makes four green mana and only works while you control a creature with power 4 or more. A mana amount with a condition on the board. | — |
| 556 | Nesting Grounds | target | The first target is a permanent you control, the second any other permanent; the counter moves from the first to the second. Target words 'you control' and a second, different target. | — |
| 638 | Incubation Druid | mana | Mana of a type a land you control could produce, three of it with a +1/+1 counter. Forge reads the lands' own mana abilities to find the allowed types. | — |
| 702 | Springheart Nantuko | condition | Landfall: if it's attached to a creature you control, you may pay {1}{G} to copy that creature (not itself); if you don't (or it isn't attached), make a 1/1 Insect. A condition on what it's attached to and an 'unless you pay' switch. | — |
| 709 | Whip of Erebos | other | The returned creature gains haste, is exiled at the next end step, and gets 'if it would leave the battlefield, exile it instead' for as long as it stays. A replacement given to one object. | change zone; change zone |
| 885 | Padeem, Consul of Innovation | condition | Draws at upkeep only if you control the artifact with the highest mana value or tied: a comparison of the best value among your artifacts and everyone else's. | — |
| 900 | Throne of Eldraine | mana | Choose a color as it enters; {T} makes four mana of that color, spendable only on monocolored spells of that color; the draw ability needs mana of the chosen color only. | mana; mana; draw |
| 1045 | Destiny Spinner | target | Fixed at rules 52 by overrides.js (own lands only). The coverage report reads the plain reading. | animate |
| 1067 | Hunter's Insight | target | Target creature you control; when it deals combat damage this turn, draw that many cards. Target words 'you control' and a delayed trigger on that creature. | effect |
| 1118 | Skrelv, Defector Mite | target | Another target creature you control gains toxic 1 and hexproof from the chosen color, and can't be blocked by creatures of that color this turn. | choose color |
| 1338 | Endurance | target | Up to one target player (zero targets allowed) puts their graveyard on the bottom of their library. | change zone all |
| 1352 | Carpet of Flowers | condition | At the beginning of each of your main phases, if you haven't added mana with it this turn, you may add X mana of one color, X the number of Islands target opponent controls. A count on an opponent's lands and a once-each-turn condition. | — |
| 1413 | Shatterskull Smashing // Shatterskull, the Hammer Pass | target | X damage divided as you choose among up to two creatures or planeswalkers; twice X when X is 6 or more. Divided damage over several targets and an X condition. | deal damage |
| 1445 | Guide of Souls | target | When you pay three energy as you attack, target attacking creature gets two +1/+1 counters and a flying counter and becomes an Angel. Target word 'attacking' and an optional energy payment. | immediate trigger |
| 1470 | Avatar's Wrath | target | Up to one target creature is spared; every other creature is airbent; opponents can't cast spells from outside their hands until your next turn; then the spell exiles itself. | target only; target only |
| 1532 | Resourceful Defense | target | When a permanent you control with counters leaves, put its counters on target permanent you control; the activated ability moves any number of counters between two permanents you control. | put counter; move counter |
| 1560 | Kozilek, the Great Distortion | target | Discard a card with mana value X: counter target spell with mana value X. The discard cost fixes X, and the target must match it. | counter |
| 1568 | Phelia, Exuberant Shepherd | condition | Exile up to one other nonland permanent; at the end step return it under its owner's control, and if it entered under your control put a +1/+1 counter on Phelia. A condition on who controls the returned card. | — |
| 1583 | Valakut Exploration | condition | Landfall exiles the top card, which you may play for as long as it stays exiled; at your end step the exiled cards go to the graveyard and deal that much damage to each opponent, only if there are any. | — |
| 1590 | Fire Nation Palace | target | Target creature you control gains firebending 4 until end of turn. | pump |
| 1612 | March of Swirling Mist | target | Up to X target creatures phase out; exiling blue cards from hand as an extra cost lowers the cost by {2} each. | (static); phases |
| 1668 | Druid Class | target | Level 3: target land you control becomes a creature with haste whose power and toughness equal your number of lands. | — |
| 1742 | Delina, Wild Mage | other | The target creature is chosen first; then roll a d20 and copy it, and on 15 or more you may roll again. A repeat with a roll deciding whether to go on. | — |
| 1766 | Shigeki, Jukai Visionary | target | Channel returns X target nonlegendary cards from your graveyard to your hand. Target word 'nonlegendary' and X targets. | — |
| 1808 | Great Hall of the Citadel | mana | {1},{T}: two mana in any combination of colors, spendable only on legendary spells. | — |
| 1938 | Inti, Seneschal of the Sun | target | Whenever you attack, you may discard a card; when you do, put a +1/+1 counter on target attacking creature and it gains trample. | — |
| 2038 | Alchemist's Talent | condition | Level 3: whenever you cast a spell, if mana from a Treasure was spent on it, it deals damage equal to its mana value to each opponent. A condition on where the mana came from. | — |
| 2049 | Party Thrasher | permission | Discard a card to exile the top two, choose one and you may play it this turn; noncreature spells cast from exile have convoke. | dig; (static); dig |
| 2085 | Will of the Jeskai | other | Choose one, or both if you control a commander: each player may discard their hand and draw five; or instants and sorceries in your graveyard gain flashback. 'Each player may' plus 'both if you control a commander'. | — |
| 2116 | Summon: Knights of Round | other | Chapter V: other creatures you control get +2/+2 (the Saga's creature is excluded). | — |
| 2162 | Karn, the Great Creator | target | −2: put an artifact card you own from outside the game (or exiled) into your hand. Needs a sideboard or wish zone; up to one target for +1. | change zone |
| 2175 | Sepulchral Primordial | target | For each opponent, up to one target creature card from that player's graveyard onto the battlefield under your control: one target per opponent. | — |
| 2270 | Invert Polarity | other | Flip a coin: on a win, gain control of the spell and you may change its targets; on a loss, counter it. A coin flip with two branches. | — |
| 2330 | Court of Garenbrig | target | At upkeep, distribute two +1/+1 counters among up to two target creatures, then if you are the monarch double the +1/+1 counters on each creature you control. Divided counters over up to two targets. | put counter |
| 2358 | Not of This World | condition | Costs {7} less if it targets a spell or ability that targets a creature you control with power 7 or more. | — |
| 2404 | The Indomitable | condition | May be cast from your graveyard as long as you control three or more tapped Pirates and/or Vehicles. | — |
| 2412 | Halvar, God of Battle // Sword of the Realms | target | At each combat you may move an Aura or Equipment attached to a creature you control to another creature you control: two targets, both limited to your side. | target only |
| 2526 | The Chain Veil | condition | At your end step, if you didn't activate a loyalty ability this turn, lose 2 life; the activated ability lets each planeswalker use one more loyalty ability this turn. | effect |
| 2528 | Inga and Esika | condition | Whenever you cast a creature spell, if three or more mana from creatures was spent on it, draw a card. A condition on where the mana came from. | — |
| 2582 | Shadrix Silverquill | other | Choose two of three modes, each with a different target player: draw and lose life, two 2/1 tokens, or +1/+1 counters on each creature they control. | — |
| 2608 | Roiling Vortex | condition | Whenever a player casts a spell, if no mana was spent on it, 5 damage to that player. | effect |
| 2677 | Emeritus of Woe // Demonic Tutor | condition | At your end step, if two or more creatures died this turn, it becomes prepared (a count of creatures that died this turn). | — |
| 2720 | Thousand-Faced Shadow | target | When it enters from your hand attacking, copy another target attacking creature; the token enters tapped and attacking. | copy permanent |
| 2755 | Rionya, Fire Dancer | target | Another target creature you control: X tokens copying it, X one plus your instants and sorceries cast this turn; they gain haste and are exiled at the next end step. | copy permanent |
| 2860 | Celestine, the Living Saint | target | At your end step, return target creature card with mana value X or less, X the life you gained this turn. | change zone; change zone |
| 2900 | Dance of the Manse | target | Return up to X target artifact and non-Aura enchantment cards, each with mana value X or less; with X 6 or more they become 4/4 creatures. | change zone |
| 2908 | Metamorphosis Fanatic | target | When it enters, return up to one target creature card from your graveyard to the battlefield with a lifelink counter on it. Target words "up to one". | — |
| 3026 | Lost Monarch of Ifnir | condition | At the beginning of your second main phase, if a player was dealt combat damage by a Zombie this turn, mill three and return a creature card. | (static) |
| 3039 | Hollowmurk Siege | target | Abzan mode: whenever you attack, a +1/+1 counter on target attacking creature, which gains menace. A Siege's chosen mode as it enters. | (static); (static); (static); (static) |
| 3046 | Yenna, Redtooth Regent | condition | Copy target enchantment you control without the same name as another; if the copy is an Aura, untap Yenna and scry 2. A condition on what was just made. | — |
| 3054 | Misleading Signpost | target | When it enters during the declare attackers step, you may change what target attacking creature is attacking (Forge's 'change combatants'). | change combatants |
| 3067 | Marauding Raptor | condition | Whenever another creature you control enters, Raptor deals 2 damage to it; if a Dinosaur was dealt damage this way, Raptor gets +2/+0. | — |
| 3070 | Abdel Adrian, Gorion's Ward | other | Exile any number of other nonland permanents you control until Abdel leaves; one 1/1 Soldier per card exiled. | change zone |
| 3209 | Ardyn, the Usurper | target | Exile up to one target creature card from a graveyard; if you did, make a token copy of it that's a 5/5 black Demon. | change zone |
| 3234 | Strength of Will | target | Target creature you control gains indestructible and 'whenever it is dealt damage, put that many +1/+1 counters on it' until end of turn. | animate |
| 3314 | Spirit Water Revival | condition | If the waterbend cost was paid: shuffle your graveyard into your library and draw seven, with no maximum hand size for the rest of the game. | (static) |
| 3321 | Sunfall | other | Incubate X makes an Incubator artifact token with X +1/+1 counters that becomes a Phyrexian artifact creature for {2}, not a creature at once. | — |
| 3383 | Dalkovan Encampment | other | The ability makes a delayed 'whenever you attack this turn, make two 1/1 Warriors tapped and attacking'. | — |
| 3402 | Soul's Majesty | target | Draw cards equal to the power of target creature you control. | — |
| 3432 | Dire Fleet Daredevil | permission | Exile an instant or sorcery from an opponent's graveyard; you may cast it this turn with mana of any type; if it would go to a graveyard, exile it instead. | change zone; change zone |
| 3483 | Charming Scoundrel | target | Choose one: discard then draw; a Treasure; a Wicked Role token attached to target creature you control. The third mode's target words "you control". | — |

## The 390 partly read cards, by what is missing

| Need | Sentences | How Forge models it |
|---|---|---|
| a follow-up that depends on the first part | 88 | Forge chains the follow-up as a sub-step with a condition on what the first step did (the cards it moved or remembered, a count compared with a number). Ours needs the same back-reference plus a condition reader for "if you do", "if it's a land" and "if you control N or more". |
| moving cards between hidden zones | 57 | One "move cards" step with the origin, destination, what may be chosen and how many, often followed by a step on the remembered cards (shuffle, reveal, put the rest on the bottom). |
| a number counted from the game | 42 | A named count (cards in a zone, creatures of a kind, life gained this turn) used as the amount of any step. |
| a lasting effect for a time | 34 | A separate effect object holding static abilities or triggers, with a duration (this turn, until your next turn, as long as the source stays). |
| casting or playing from another zone | 30 | A lasting effect that gives "may play" to the remembered cards, sometimes with "without paying" or "any type of mana", forgotten when the card leaves exile. |
| other | 27 | Various; read the card. |
| choices, votes and piles | 26 | A choice step with who chooses (you, an opponent, each player) and what happens for the chosen and unchosen options; piles are their own step. |
| control changes | 24 | A control step with who gains control and for how long, or a step that puts cards onto the battlefield under a given player's control. |
| type, color and base size changes | 23 | An animate or continuous step that adds types, colours or base power and toughness, with a duration. |
| random results and dice | 20 | A roll or flip step whose result ranges point at different sub-steps; "you may roll again" repeats it. |
| a short follow-up acting on the same objects | 16 | A sub-step on the objects the first step targeted or made (untap it, tap them, they gain…). |
| counters | 16 | Put, remove or move counters, with types and amounts, often on remembered objects. |
| costs | 12 | Cost changes as static abilities on the card (raise, reduce, optional extra cost) checked as it is cast. |
| granted keywords for spells and permanents (affinity, storm, buyback, mayhem) | 10 | A static ability giving a keyword to spells you cast or permanents you control, in the zone where it works. |
| combat | 10 | Combat steps and triggers (attacks, blocks, combat damage) with conditions on the attacking or blocking objects. |
| tokens | 9 | A token step naming the token, how many, who gets it and whether it enters tapped or attacking. |
| mana | 8 | Mana abilities with an amount, colours, a condition and where the mana may be spent. |
| once each turn / limits | 6 | A limit on how often an ability resolves or triggers each turn. |
| repeating a process | 5 | A repeat step with a count or a condition to go on. |
| copies | 4 | A copy step on a spell or permanent, with what the copy changes. |
| "instead" (a replacement or an upgrade) | 2 | A replacement or a condition switching to a stronger version of the step. |
| mana spending restriction | 1 | A restriction on the mana produced. |

### A follow-up that depends on the first part (88)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 34 | Fabled Passage | Then if you control four or more lands, untap that land. | not matched to one ability |
| 125 | Victimize | If you do, return the chosen cards to the battlefield tapped. | spell: sacrifice |
| 274 | Bolas's Citadel | If you cast a spell this way, pay life equal to its mana value rather than pay its mana cost. | static: continuous: (static) |
| 294 | Braids, Arisen Nightmare | If you do, each opponent may sacrifice a permanent of their choice that shares a card type with it. | trigger: phase: sacrifice |
| 353 | Dawn's Truce | If the gift was promised, permanents you control also gain indestructible until end of turn. | spell: pump |
| 530 | Ripples of Undeath | If you do, put a card from among those cards into your hand. | trigger: phase: mill |
| 569 | Unbreakable Formation | addendum — if you cast ~ during your main phase, put a +1/+1 counter on each of those creatures and they gain vigilance until end of turn. | not matched to one ability |
| 571 | Saw in Half | If that creature dies this way, its controller creates two tokens that are copies of that creature, except their power is half that creature's power and their toughness is half that creature's toughness. | not matched to one ability |
| 618 | Archdruid's Charm | Put it onto the battlefield tapped if it's a land card. | not matched to one ability |
| 687 | Opal Palace | If you spend this mana to cast your commander, it enters with a number of additional +1/+1 counters on it equal to the number of times it's been cast from the command zone this game. | ability: mana |
| 729 | Veyran, Voice of Duality | if you casting or copying an instant or sorcery spell causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time. | static: panharmonicon: (static) |
| 863 | Beseech the Mirror | Put the exiled card into your hand if it wasn't cast this way. | spell: change zone |
| 889 | Tempt with Discovery | Then each player who searched a library this way shuffles. | not matched to one ability |
| 922 | Demonic Consultation | Put that card into your hand and exile all other cards revealed this way. | spell: name card |
| 986 | Chain of Vapor | If the player does, they may copy this spell and may choose a new target for that copy. | not matched to one ability |
| 1080 | Ram Through | If the creature you control has trample, excess damage is dealt to that creature's controller instead. | not matched to one ability |
| 1115 | Great Train Heist | If it's your combat phase, there is an additional combat phase after this phase. | not matched to one ability |
| 1134 | Plumb the Forbidden | as an additional cost to cast ~, you may sacrifice one or more creatures. when you do, copy ~ for each creature sacrificed this way. | trigger: spell cast: copy spell ability |
| 1229 | Wheel of Misfortune | Each player secretly chooses a number 0 or greater, then all players reveal those numbers simultaneously and determine the highest and lowest numbers revealed this way. | not matched to one ability |
| 1485 | Temur Battle Rage | ferocious — that creature also gains trample until end of turn if you control a creature with power 4 or greater. | spell: pump |
| 1526 | Stubborn Denial | ferocious — if you control a creature with power 4 or greater, counter that spell instead. | not matched to one ability |
| 1534 | Ojer Axonil, Deepest Might // Temple of Power | if a red source you control would deal an amount of noncombat damage less than ~'s power to an opponent, that source deals damage equal to ~'s power instead. | replace: damage done: replace effect |
| 1548 | Creeping Bloodsucker | You gain life equal to the damage dealt this way. | trigger: phase: deal damage |
| 1608 | Brass's Tunnel-Grinder // Tecutlan, the Searing Rift | Then if there are three or more bore counters on it, remove those counters and transform it. | trigger: phase: put counter |
| 1622 | Galadriel's Dismissal | If this spell was kicked, each creature target player controls phases out instead. | spell: phases |
| 1643 | Illusionist's Bracers | whenever an ability of equipped creature is activated, if it isn't a mana ability, copy that ability. you may choose new targets for the copy. | trigger: ability cast: copy spell ability |
| 1649 | Defiler of Vigor | as an additional cost to cast green permanent spells, you may pay 2 life. those spells cost {g} less to cast if you paid life this way. this effect reduces only the amount of green mana you pay. | static: optional cost: (static) |
| 1790 | Hit the Mother Lode | If the discovered card's mana value is less than 10, create a number of tapped Treasure tokens equal to the difference. | not matched to one ability |
| 1795 | The Eternal Wanderer | Each player sacrifices all creatures they control not chosen this way. | not matched to one ability |
| 1926 | The Last Agni Kai | If the creature the opponent controls is dealt excess damage this way, add that much {R}. | spell: target only |
| 1929 | Winds of Abandon | For each creature exiled this way, its controller searches their library for a basic land card. | spell: change zone |
| 1950 | Abundance | Put that card into your hand and put all other cards revealed this way on the bottom of your library in any order. | replace: draw: generic choice |
| 1993 | Rise of the Witch-king | If you sacrificed a creature this way, you may return another permanent card from your graveyard to the battlefield. | spell: sacrifice |
| 2028 | Overpowering Attack | If it's your main phase, there is an additional combat phase after this phase, followed by an additional main phase. | spell: untap all |
| 2035 | Emeria Shepherd | If that land is a Plains, you may return that nonland permanent card to the battlefield instead. | trigger: changes zone: change zone |
| 2071 | Akiri, Fearless Voyager | {w}: you may unattach an equipment from a creature you control. if you do, tap that creature and it gains indestructible until end of turn. | not matched to one ability |
| 2084 | Nissa, Resurgent Animist | Then if this is the second time this ability has resolved this turn, reveal cards from the top of your library until you reveal an Elf or Elemental card. | trigger: changes zone: mana |
| 2122 | Nashi, Moon Sage's Scion | If you cast a spell this way, pay life equal to its mana value rather than paying its mana cost. | trigger: damage done: dig |
| 2144 | Brudiclad, Telchor Engineer | If you do, each other token you control becomes a copy of that token. | trigger: phase: token |
| 2179 | Primal Amulet // Primal Wellspring | Then if there are four or more charge counters on it, you may remove those counters and transform it. | trigger: spell cast: put counter |
| 2186 | Carnelian Orb of Dragonkind | If that mana is spent on a Dragon creature spell, it gains haste until end of turn. | ability: mana |
| 2253 | Brainstealer Dragon | If you cast a spell this way, you may spend mana as though it were mana of any color to cast it. | trigger: phase: dig |
| 2300 | Fighter Class | whenever a creature you control attacks, up to one target creature blocks it this combat if able. | not matched to one ability |
| 2320 | Nine-Lives Familiar | ~ enters with eight revival counters on it if you cast it. | not matched to one ability |
| 2336 | Turntimber Symbiosis // Turntimber, Serpentine Wood | If that card has mana value 3 or less, it enters with three additional +1/+1 counters on it. | not matched to one ability |
| 2405 | Y'shtola Rhul | Then if it's the first end step of the turn, there is an additional end step after this step. | trigger: phase: change zone |
| 2461 | Gogo, Mysterious Mime | If you do, Gogo and that creature each get +2/+0 and gain haste until end of turn and attack this turn if able. | trigger: phase: clone |
| 2472 | Mirrodin Besieged | Then if there are fifteen or more artifact cards in your graveyard, target opponent loses the game. | static: continuous: (static) |
| 2478 | Wear Down | If the gift was promised, instead destroy two target artifacts and/or enchantments. | spell: destroy |
| 2492 | Firebender Ascension | whenever a creature you control attacking causes a triggered ability of that creature to trigger, put a quest counter on ~. then if it has four or more quest counters on it, you may copy that ability. you may choose n… | trigger: ability triggered: put counter |
| 2554 | Armored Skyhunter | If an Equipment is put onto the battlefield this way, you may attach it to a creature you control. | trigger: attacks: dig |
| 2562 | Thrasios, Triton Hero | If it's a land card, put it onto the battlefield tapped. | ability: scry |
| 2674 | Torrential Gearhulk | If that spell would be put into your graveyard, exile it instead. | trigger: changes zone: play |
| 2693 | Teferi's Time Twist | If it enters as a creature, it enters with an additional +1/+1 counter on it. | not matched to one ability |
| 2695 | Gandalf the White | if a legendary permanent or an artifact entering or leaving the battlefield causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time. | static: panharmonicon: (static) |
| 2700 | Anzrag, the Quake-Mole | {3}{r}{r}{g}{g}: ~ must be blocked each combat this turn if able. | ability: pump |
| 2718 | Spectacular Showdown | put a double strike counter on target creature, then goad each creature that had a double strike counter put on it this way. | spell: put counter |
| 2722 | Ugin's Labyrinth | If a card is exiled with this land, add {C}{C} instead. | ability: mana |
| 2735 | Lifestream's Blessing | If this spell was cast from exile, you gain twice X life. | spell: draw |
| 2788 | River of Tears | If you played a land this turn, add {B} instead. | ability: mana |
| 2792 | Scythecat Cub | If this is the second time this ability has resolved this turn, double the number of +1/+1 counters on that creature instead. | trigger: changes zone: target only |
| 2797 | Fated Firepower | if a source you control would deal damage to an opponent or a permanent an opponent controls, it deals that much damage plus an amount of damage equal to the number of fire counters on ~ instead. | replace: damage done: replace effect |
| 2832 | Toph, Hardheaded Teacher | If that spell is a Lesson, put an additional +1/+1 counter on that land. | trigger: spell cast: earthbend |
| 2838 | Tishana's Tidebinder | If an ability of an artifact, creature, or planeswalker is countered this way, that permanent loses all abilities for as long as this creature remains on the battlefield. | trigger: changes zone: counter |
| 2851 | Struggle for Project Purity | You draw a card for each card drawn this way. | static: continuous: (static) |
| 2867 | Peerless Recycling | If the gift was promised, instead return two target permanent cards from your graveyard to your hand. | spell: change zone |
| 2916 | Hell to Pay | Create a number of tapped Treasure tokens equal to the amount of excess damage dealt to that creature this way. | not matched to one ability |
| 2973 | Spikefield Hazard // Spikefield Cave | If a permanent dealt damage this way would die this turn, exile it instead. | spell: deal damage |
| 2985 | Library of Leng | if an effect causes you to discard a card, discard it, but you may put it on top of your library instead of into your graveyard. | replace: moved: change zone |
| 3028 | Hall of the Bandit Lord | If that mana is spent on a creature spell, it gains haste. | ability: mana |
| 3043 | Biophagus | If this mana is spent to cast a creature spell, that creature enters with an additional +1/+1 counter on it. | ability: mana |
| 3107 | Rottenmouth Viper | as an additional cost to cast ~, you may sacrifice any number of nonland permanents. ~ costs {1} less to cast for each permanent sacrificed this way. | not matched to one ability |
| 3109 | Betor, Kin to All | Then if creatures you control have total toughness 20 or greater, untap each creature you control. | trigger: phase: draw |
| 3109 | Betor, Kin to All | Then if creatures you control have total toughness 40 or greater, each opponent loses half their life, rounded up. | trigger: phase: draw |
| 3154 | Mana Sculpt | If you control a Wizard, add an amount of {C} equal to the amount of mana spent to cast that spell at the beginning of your next main phase. | not matched to one ability |
| 3201 | Vnwxt, Verbose Host | max speed — if you would draw a card, draw two cards instead. | static: continuous: (static) |
| 3218 | Hazel of the Rootbloom | If that token is a Squirrel, instead create two tokens that are copies of it. | trigger: phase: copy permanent |
| 3255 | Hanweir Battlements | {3}{r}{r}, {t}: if you both own and control ~ and a creature named hanweir garrison, exile them, then meld them into hanweir, the writhing township. | ability: meld |
| 3255 | Hanweir Battlements | {3}{R}{R}, {T}: If you both own and control this land and a creature named Hanweir Garrison, exile them, then meld them into Hanweir, the Writhing Township. | ability: meld |
| 3311 | Gemstone Mine | If there are no mining counters on this land, sacrifice it. | ability: mana |
| 3318 | Thundermane Dragon | If you cast a creature spell this way, it gains haste until end of turn. | static: continuous: (static) |
| 3330 | Court of Ire | If you're the monarch, it deals 7 damage instead. | trigger: phase: deal damage |
| 3334 | Serra Paragon | If you do, it gains "When this permanent is put into a graveyard from the battlefield, exile it and you gain 2 life." | static: continuous: (static) |
| 3341 | Court of Vantress | If you're not the monarch, you may have this enchantment become a copy of it, except it has this ability. | trigger: phase: clone |
| 3365 | Chandra, Awakened Inferno | If a permanent dealt damage this way would die this turn, exile it instead. | ability: deal damage |
| 3441 | Berserk | target creature gains trample and gets +x/+0 until end of turn, where x is its power. at the beginning of the next end step, destroy that creature if it attacked this turn. | spell: pump |
| 3444 | Increasing Devotion | If this spell was cast from a graveyard, create ten of those tokens instead. | spell: token |
| 3451 | Yuna, Grand Summoner | whenever another permanent you control is put into a graveyard from the battlefield, if it had one or more counters on it, you may put that number of +1/+1 counters on target creature. | trigger: changes zone: put counter |

### Moving cards between hidden zones (57)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 292 | Finale of Devastation | Search your library and/or graveyard for a creature card with mana value X or less and put it onto the battlefield. | spell: change zone |
| 520 | Necropotence | Put that card into your hand at the beginning of your next end step. | ability: change zone |
| 577 | Growing Rites of Itlimoc // Itlimoc, Cradle of the Sun | Put the rest on the bottom of your library in any order. | trigger: changes zone: dig |
| 591 | Six | during your turn, nonland permanent cards in your graveyard have retrace. | static: continuous: (static) |
| 596 | Opposition Agent | While an opponent is searching their library, they exile each card they find. | replace: moved: change zone |
| 618 | Archdruid's Charm | Otherwise, put it into your hand. | not matched to one ability |
| 658 | Sea Gate Restoration // Sea Gate, Reborn | You have no maximum hand size for the rest of the game. | spell: draw |
| 816 | Mizzix's Mastery | Exile target card that's an instant or sorcery from your graveyard. | spell: change zone |
| 921 | Field of Ruin | Each player searches their library for a basic land card, puts it onto the battlefield, then shuffles. | ability: destroy |
| 1092 | Ugin, the Ineffable | When that token leaves the battlefield, put the exiled card into your hand. | not matched to one ability |
| 1098 | Mishra's Bauble | {T}, Sacrifice this artifact: Look at the top card of target player's library. | ability: peek and reveal |
| 1282 | Hedge Shredder | whenever one or more land cards are put into your graveyard from your library, put them onto the battlefield tapped. | trigger: changes zone all: change zone all |
| 1348 | Scroll Rack | Then look at the exiled cards and put them on top of your library in any order. | ability: change zone |
| 1438 | Mantle of the Ancients | when ~ enters, return any number of target aura and/or equipment cards from your graveyard to the battlefield attached to enchanted creature. | trigger: changes zone: change zone |
| 1454 | Elixir of Immortality | Shuffle this artifact and your graveyard into their owner's library. | ability: gain life |
| 1461 | Ancient Silver Dragon | You have no maximum hand size for the rest of the game. | trigger: damage done: roll dice |
| 1506 | Meren of Clan Nel Toth | Otherwise, put it into your hand. | trigger: phase: change zone |
| 1509 | Gifts Ungiven | Put the chosen cards into your graveyard and the rest into your hand. | not matched to one ability |
| 1585 | Smuggler's Surprise | + {4}{g} — you may put up to two creature cards from your hand onto the battlefield. | not matched to one ability |
| 1585 | Smuggler's Surprise | You may put up to two creature and/or land cards from among the milled cards into your hand. | not matched to one ability |
| 1609 | Consuming Aberration | whenever you cast a spell, each opponent reveals cards from the top of their library until they reveal a land card, then puts those cards into their graveyard. | trigger: spell cast: dig until |
| 1661 | Metalwork Colossus | sacrifice two artifacts: return ~ from your graveyard to your hand. | ability: change zone |
| 1796 | Jarad, Golgari Lich Lord | sacrifice a swamp and a forest: return ~ from your graveyard to your hand. | ability: change zone |
| 1822 | Colossal Grave-Reaver | whenever one or more creature cards are put into your graveyard from your library, put one of them onto the battlefield. | trigger: changes zone all: change zone |
| 1853 | Lazotep Quarry | {X}{2}, {T}, Sacrifice a Desert: Exile target creature card with mana value X from your graveyard. | ability: change zone |
| 2009 | Grazilaxx, Illithid Scholar | whenever a creature you control becomes blocked, you may return it to its owner's hand. | trigger: attacker blocked: change zone |
| 2024 | Intuition | Put that card into your hand and the rest into your graveyard. | not matched to one ability |
| 2088 | Selvala, Explorer Returned | Parley — {T}: Each player reveals the top card of their library. | ability: peek and reveal |
| 2163 | Prosper, Tome-Bound | pact boon — whenever you play a card from exile, create a treasure token. | trigger: spell cast: token |
| 2237 | Season of Weaving | {p}{p}{p} — return each nonland, nontoken permanent to its owner's hand. | not matched to one ability |
| 2295 | Currency Converter | {T}: Put a card exiled with this artifact into its owner's graveyard. | ability: change zone |
| 2370 | Encroaching Dragonstorm | when a dragon you control enters, return ~ to its owner's hand. | trigger: changes zone: change zone |
| 2403 | Hazel's Brewmaster | foods you control have all activated abilities of all creature cards exiled with ~. | static: continuous: (static) |
| 2422 | Outpost Siege | • Khans — At the beginning of your upkeep, exile the top card of your library. | static: continuous: (static) |
| 2463 | Animist's Awakening | spell mastery — if there are two or more instant and/or sorcery cards in your graveyard, untap those lands. | spell: dig |
| 2511 | Wand of Wonder | Each opponent exiles cards from the top of their library until they exile an instant or sorcery card, then shuffles the rest into their library. | not matched to one ability |
| 2513 | Wrenn and Seven | You get an emblem with "You have no maximum hand size." | ability: change zone all |
| 2589 | Teval, the Balanced Scale | Then you may return a land card from your graveyard to the battlefield tapped. | trigger: attacks: mill |
| 2646 | Ascend from Avernus | Return all creature and planeswalker cards with mana value X or less from your graveyard to the battlefield. | spell: change zone all |
| 2651 | Final Parting | Put one into your hand and the other into your graveyard. | not matched to one ability |
| 2673 | Worldsoul's Rage | Put up to X land cards from your hand and/or graveyard onto the battlefield tapped. | not matched to one ability |
| 2684 | Wrenn and Realmbreaker | You may put a permanent card from among the milled cards into your hand. | ability: mill |
| 2714 | Volatile Fault | That player may search their library for a basic land card, put it onto the battlefield, then shuffle. | ability: destroy |
| 2715 | Genesis Hydra | Then shuffle the rest into your library. | trigger: spell cast: dig |
| 2722 | Ugin's Labyrinth | imprint — when ~ enters, you may exile a colorless card with mana value 7 or greater from your hand. | trigger: changes zone: change zone |
| 2722 | Ugin's Labyrinth | {t}: return the exiled card to its owner's hand. | ability: change zone |
| 2886 | Duplicant | as long as a card exiled with ~ is a creature card, ~ has the power, toughness, and creature types of the last creature card exiled with it. it's still a shapeshifter. | static: continuous: (static) |
| 2919 | Fecund Greenshell | Otherwise, put it into your hand. | trigger: changes zone: dig |
| 3014 | Rivaz of the Claw | whenever you cast a dragon creature spell from your graveyard, it gains "when ~ dies, exile it." | trigger: spell cast: animate |
| 3057 | Abyssal Harvester | Then exile all other Nightmare tokens you control. | ability: change zone |
| 3096 | Stonespeaker Crystal | {2}, {T}, Sacrifice this artifact: Exile any number of target players' graveyards. | not matched to one ability |
| 3105 | Oviya, Automech Artisan | {G}, {T}: You may put a creature or Vehicle card from your hand onto the battlefield. | ability: change zone |
| 3146 | Tectonic Giant | • Exile the top two cards of your library. | not matched to one ability |
| 3236 | Jace, the Mind Sculptor | You may put that card on the bottom of that player's library. | ability: dig |
| 3252 | Clive, Ifrit's Dominant // Ifrit, Warden of Inferno | when ~ enters, you may discard your hand, then draw cards equal to your devotion to red. | trigger: changes zone: discard |
| 3254 | Conspicuous Snoop | as long as the top card of your library is a goblin card, ~ has all activated abilities of that card. | static: continuous: (static) |
| 3344 | Teferi, Temporal Pilgrim | Then they shuffle each nonland permanent they control into its owner's library. | ability: change zone |

### A number counted from the game (42)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 256 | Sylvan Library | For each of those cards, pay 4 life or put the card on top of your library. | trigger: phase: choose card |
| 383 | Underworld Breach | The escape cost is equal to the card's mana cost plus exile three other cards from your graveyard. | static: continuous: (static) |
| 498 | Birgi, God of Storytelling // Harnfel, Horn of Bounty | creatures you control can boast twice during each of your turns rather than once. | static: activations: (static) |
| 594 | Tibalt's Trickery | Its controller mills that many cards, then exiles cards from the top of their library until they exile a nonland card with a different name than that spell. | not matched to one ability |
| 608 | Banner of Kinship | This artifact enters with a fellowship counter on it for each creature you control of the chosen type. | replace: moved: choose type |
| 619 | Ancient Copper Dragon | You create a number of Treasure tokens equal to the result. | trigger: damage done: roll dice |
| 639 | Imp's Mischief | You lose life equal to that spell's mana value. | spell: change targets |
| 870 | Breach the Multiverse | For each player, choose a creature or planeswalker card in that player's graveyard. | spell: mill |
| 964 | Moraug, Fury of Akoum | each creature you control gets +1/+0 for each time it has attacked this turn. | static: continuous: (static) |
| 1066 | K'rrik, Son of Yawgmoth | for each {b} in a cost, you may pay 2 life rather than pay that mana. | static: continuous: (static) |
| 1229 | Wheel of Misfortune | Wheel of Misfortune deals damage equal to the highest number to each player who chose that number. | not matched to one ability |
| 1233 | Skyclave Apparition | when ~ leaves the battlefield, the exiled card's owner creates an x/x blue illusion creature token, where x is the mana value of the exiled card. | trigger: changes zone: token |
| 1412 | Legolas's Quick Reflexes | Until end of turn, it gains reach, hexproof, and "Whenever this creature becomes tapped, it deals damage equal to its power to up to one target creature." | spell: untap |
| 1461 | Ancient Silver Dragon | Draw cards equal to the result. | trigger: damage done: roll dice |
| 1556 | Ulamog, the Defiler | when you cast ~, target opponent exiles the top half of their library, rounded up. | trigger: spell cast: dig |
| 1556 | Ulamog, the Defiler | ~ enters with a number of +1/+1 counters on it equal to the greatest mana value among cards in exile. | not matched to one ability |
| 1556 | Ulamog, the Defiler | ~ has annihilator x, where x is the number of +1/+1 counters on it. | static: continuous: (static) |
| 1665 | Blast Zone | {3}, {t}, sacrifice ~: destroy each nonland permanent with mana value equal to the number of charge counters on ~. | ability: destroy all |
| 1711 | Mirror Box | each nontoken creature you control gets +1/+1 for each other creature you control with the same name as that creature. | static: continuous: (static) |
| 1788 | Call Forth the Tempest | ~ deals damage to each creature your opponents control equal to the total mana value of other spells you've cast this turn. | not matched to one ability |
| 1871 | Fists of Flame | Until end of turn, target creature gains trample and gets +1/+0 for each card you've drawn this turn. | not matched to one ability |
| 1904 | As Foretold | once each turn, you may pay {0} rather than pay the mana cost for a spell you cast with mana value x or less, where x is the number of time counters on ~. | static: continuous: (static) |
| 2059 | Ojer Kaslem, Deepest Growth // Temple of Cultivation | whenever ~ deals combat damage to a player, reveal that many cards from the top of your library. you may put a creature card and/or a land card from among them onto the battlefield. put the rest on the bottom in a ran… | trigger: damage done: dig multiple |
| 2091 | Thousand Moons Smithy // Barracks of the Thousand | when ~ enters, create a white gnome soldier artifact creature token with "~'s power and toughness are each equal to the number of artifacts and/or creatures you control." | trigger: changes zone: token |
| 2167 | Ancient Gold Dragon | You create a number of 1/1 blue Faerie Dragon creature tokens with flying equal to the result. | trigger: damage done: roll dice |
| 2169 | Warden of the Grove | whenever another nontoken creature you control enters, it endures x, where x is the number of counters on ~. | trigger: changes zone: endure |
| 2187 | Thunderclap Drake | {2}{u}, sacrifice ~: when you next cast an instant or sorcery spell this turn, copy it for each time you've cast your commander from the command zone this game. you may choose new targets for the copies. | ability: delayed trigger |
| 2214 | The Key to the Vault | whenever equipped creature deals combat damage to a player, look at that many cards from the top of your library. you may exile a nonland card from among them. put the rest on the bottom of your library in a random or… | trigger: damage done: dig |
| 2248 | Swarmyard Massacre | Then each creature that isn't an Insect, Rat, Spider, or Squirrel gets -1/-1 until end of turn for each creature you control that's an Insect, Rat, Spider, or Squirrel. | spell: token |
| 2498 | Alandra, Sky Dreamer | whenever you draw your fifth card each turn, ~ and drakes you control each get +x/+x until end of turn, where x is the number of cards in your hand. | trigger: drawn: pump all |
| 2506 | Voldaren Estate | This ability costs {1} less to activate for each Vampire you control. | ability: token |
| 2509 | Selfless Squire | whenever damage that would be dealt to you is prevented, put that many +1/+1 counters on ~. | trigger: damage prevented once: put counter |
| 2523 | The Lord of Pain | whenever a player casts their first spell each turn, choose another target player. ~ deals damage equal to that spell's mana value to the chosen player. | trigger: spell cast: deal damage |
| 2645 | Chandra's Incinerator | ~ costs {x} less to cast, where x is the total amount of noncombat damage dealt to your opponents this turn. | static: reduce cost: (static) |
| 3027 | Toph, the Blind Bandit | ~'s power is equal to the number of +1/+1 counters on lands you control. | static: continuous: (static) |
| 3044 | Canopy Gargantuan | at the beginning of your upkeep, put a number of +1/+1 counters on each other creature you control equal to that creature's toughness. | trigger: phase: put counter |
| 3099 | The Endstone | at the beginning of your end step, your life total becomes half your starting life total, rounded up. | trigger: phase: set life |
| 3175 | Eluge, the Shoreless Sea | the first instant or sorcery spell you cast each turn costs {u} less to cast for each land you control with a flood counter on it. | static: reduce cost: (static) |
| 3267 | Mjölnir, Storm Hammer | Then Mjölnir deals damage to each opponent equal to the number of tapped creatures that opponent controls. | trigger: attacks: tap |
| 3309 | Hallowed Haunting | whenever you cast an enchantment spell, create a white spirit cleric creature token with "~'s power and toughness are each equal to the number of spirits you control." | trigger: spell cast: token |
| 3430 | Study Hall | When you spend this mana to cast your commander, scry X, where X is the number of times it's been cast from the command zone this game. | ability: mana |
| 3484 | Eidolon of Countless Battles | ~ and enchanted creature each get +1/+1 for each creature you control and +1/+1 for each aura you control. | static: continuous: (static) |

### A lasting effect for a time (34)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 519 | Veil of Summer | You and permanents you control gain hexproof from blue and from black until end of turn. | not matched to one ability |
| 628 | Elspeth, Storm Slayer | Those creatures gain flying until your next turn. | ability: put counter all |
| 785 | Inkshield | Prevent all combat damage that would be dealt to you this turn. | spell: effect |
| 918 | Archway of Innovation | {u}, {t}: the next spell you cast this turn has improvise. | ability: effect |
| 1018 | Restoration Magic | • cure — {0} — target permanent gains hexproof and indestructible until end of turn. | not matched to one ability |
| 1018 | Restoration Magic | • cura — {1} — target permanent gains hexproof and indestructible until end of turn. you gain 3 life. | not matched to one ability |
| 1062 | Karlach, Fury of Avernus | They gain first strike until end of turn. | trigger: attackers declared: untap all |
| 1063 | Chatterfang, Squirrel General | {b}, sacrifice x squirrels: target creature gets +x/-x until end of turn. | ability: pump |
| 1163 | Windcrag Siege | It gains lifelink and haste until end of turn. | static: continuous: (static) |
| 1287 | Full Throttle | at the beginning of each combat this turn, untap all creatures that attacked this turn. | spell: add phase |
| 1585 | Smuggler's Surprise | + {1} — creatures you control with power 4 or greater gain hexproof and indestructible until end of turn. | not matched to one ability |
| 1780 | Massacre Girl | Whenever a creature dies this turn, each creature other than Massacre Girl gets -1/-1 until end of turn. | trigger: changes zone: pump all |
| 1863 | Loran's Escape | Target artifact or creature gains hexproof and indestructible until end of turn. | spell: pump |
| 1918 | For the Common Good | Then tokens you control gain indestructible until your next turn. | spell: copy permanent |
| 1961 | Mutational Advantage | Permanents you control with counters on them gain hexproof and indestructible until end of turn. | spell: pump all |
| 1961 | Mutational Advantage | Prevent all damage that would be dealt to those permanents this turn. | not matched to one ability |
| 2222 | Final Showdown | + {1} — all creatures lose all abilities until end of turn. | not matched to one ability |
| 2280 | Blacksmith's Skill | Target permanent gains hexproof and indestructible until end of turn. | spell: pump |
| 2283 | Umbral Mantle | equipped creature has "{3}, {q}: ~ gets +2/+2 until end of turn." | static: continuous: (static) |
| 2536 | Assault Formation | {g}: target creature with defender can attack this turn as though it didn't have defender. | ability: effect |
| 2630 | Pemmin's Aura | {1}: enchanted creature gets +1/-1 or -1/+1 until end of turn. | ability: generic choice |
| 2778 | Witch-king of Angmar | whenever one or more creatures deal combat damage to you, each opponent sacrifices a creature of their choice that dealt combat damage to you this turn. the ring tempts you. | trigger: damage done once: sacrifice |
| 2875 | Vorpal Sword | {5}{b}{b}{b}: until end of turn, ~ gains "whenever equipped creature deals combat damage to a player, that player loses the game." | ability: animate |
| 2904 | Case of the Ransacked Lab | to solve — you've cast four or more instant and sorcery spells this turn. | trigger: phase: alter attribute |
| 3237 | World at War | after the second main phase this turn, there's an additional combat phase followed by an additional main phase. at the beginning of that combat, untap all creatures that attacked this turn. | spell: add phase |
| 3296 | Mishra's Factory | {t}: target assembly-worker creature gets +1/+1 until end of turn. | ability: pump |
| 3307 | Éowyn, Fearless Knight | Legendary creatures you control gain protection from each of that creature's colors until end of turn. | trigger: changes zone: change zone |
| 3384 | Mech Hangar | {3}, {t}: target vehicle becomes an artifact creature until end of turn. | ability: animate |
| 3425 | Champions from Beyond | full party — whenever you attack with eight or more creatures, those creatures get +4/+4 until end of turn. | trigger: attackers declared: pump |
| 3451 | Yuna, Grand Summoner | When you next cast a creature spell this turn, that creature enters with two additional +1/+1 counters on it. | ability: mana |
| 3456 | Mob Rule | They gain haste until end of turn. | not matched to one ability |
| 3456 | Mob Rule | They gain haste until end of turn. | not matched to one ability |
| 3475 | Dihada, Binder of Wills | They gain haste until end of turn. | ability: gain control |
| 3493 | All-Out Assault | When you next attack this turn, untap each creature you control. | trigger: changes zone: add phase |

### Casting or playing from another zone (30)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 594 | Tibalt's Trickery | They may cast that card without paying its mana cost. | not matched to one ability |
| 596 | Opposition Agent | You may play those cards for as long as they remain exiled, and you may spend mana as though it were mana of any color to cast them. | replace: moved: change zone |
| 790 | Urza, Lord High Artificer | Until end of turn, you may play that card without paying its mana cost. | ability: shuffle |
| 809 | Etali, Primal Conqueror // Etali, Primal Sickness | when ~ enters, each player exiles cards from the top of their library until they exile a nonland card. you may cast any number of spells from among the nonland cards exiled this way without paying their mana costs. | trigger: changes zone: dig until |
| 863 | Beseech the Mirror | If this spell was bargained, you may cast the exiled card without paying its mana cost if that spell's mana value is 4 or less. | spell: change zone |
| 1030 | Necromancy | you may cast ~ as though it had flash. if you cast it any time a sorcery couldn't have been cast, the controller of the permanent it becomes sacrifices it at the beginning of the next cleanup step. | not matched to one ability |
| 1291 | Valgavoth, Terror Eater | during your turn, you may play cards exiled with ~. if you cast a spell this way, pay life equal to its mana value rather than pay its mana cost. | static: continuous: (static) |
| 1379 | Electrodominance | You may cast a spell with mana value X or less from your hand without paying its mana cost. | spell: deal damage |
| 1574 | Malcolm, Alluring Scoundrel | If there are four or more chorus counters on Malcolm, you may cast the discarded card without paying its mana cost. | trigger: damage done: put counter |
| 1635 | Chainer, Nightmare Adept | whenever a nontoken creature you control enters, if you didn't cast it from your hand, it gains haste until your next turn. | trigger: changes zone: pump |
| 1638 | Ugin, Eye of the Storms | Until end of turn, you may cast those cards without paying their mana costs. | not matched to one ability |
| 1720 | Hoarding Broodlord | For as long as that card remains exiled, you may play it. | trigger: changes zone: change zone |
| 1764 | Timely Ward | you may cast ~ as though it had flash if it targets a commander. | static: cast with flash: (static) |
| 1873 | Sword of Forge and Frontier | You may play those cards this turn. | trigger: damage done: dig |
| 1973 | Gix, Yawgmoth Praetor | You may play lands and cast spells from among cards exiled this way without paying their mana costs. | not matched to one ability |
| 2021 | One with the Multiverse | once during each of your turns, you may cast a spell from your hand or the top of your library without paying its mana cost. | static: continuous: (static) |
| 2121 | Fallen Shinobi | whenever ~ deals combat damage to a player, that player exiles the top two cards of their library. until end of turn, you may play those cards without paying their mana costs. | trigger: damage done: dig |
| 2122 | Nashi, Moon Sage's Scion | Until end of turn, you may play one of those cards. | trigger: damage done: dig |
| 2197 | Dragonhawk, Fate's Tempest | You may play those cards until your next end step. | trigger: changes zone: dig |
| 2267 | Rev, Tithe Extractor | You may cast that card for as long as it remains exiled. | trigger: damage done once: token |
| 2273 | Improvisation Capstone | exile cards from the top of your library until you exile cards with total mana value 4 or greater. you may cast any number of spells from among them without paying their mana costs. | not matched to one ability |
| 2422 | Outpost Siege | Until end of turn, you may play that card. | static: continuous: (static) |
| 2511 | Wand of Wonder | You may cast up to X instant and/or sorcery spells from among cards exiled this way without paying their mana costs. | not matched to one ability |
| 2785 | Aerial Extortionist | For as long as that card remains exiled, its owner may cast it. | trigger: changes zone: change zone |
| 2884 | Cemetery Tampering | Then if there are twenty or more cards in your graveyard, you may play the exiled card without paying its mana cost. | trigger: phase: mill |
| 2961 | Silent-Blade Oni | whenever ~ deals combat damage to a player, look at that player's hand. you may cast a spell from among those cards without paying its mana cost. | trigger: damage done: reveal hand |
| 3014 | Rivaz of the Claw | once during each of your turns, you may cast a dragon creature spell from your graveyard. | static: continuous: (static) |
| 3146 | Tectonic Giant | Until the end of your next turn, you may play that card. | not matched to one ability |
| 3419 | Demon of Fate's Design | once during each of your turns, you may cast an enchantment spell by paying life equal to its mana value rather than paying its mana cost. | static: continuous: (static) |
| 3465 | Court of Locthwain | If you're the monarch, until end of turn, you may cast a spell from among cards exiled with this enchantment without paying its mana cost. | trigger: phase: dig |

### Other (27)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 487 | Maskwood Nexus | The same is true for creature spells you control and creature cards you own that aren't on the battlefield. | static: continuous: (static) |
| 530 | Ripples of Undeath | Then you may pay {1} and 3 life. | trigger: phase: mill |
| 1035 | Pest Infestation | Destroy up to X target artifacts and/or enchantments. | spell: destroy |
| 1206 | Forge Anew | during your turn, you may activate equip abilities any time you could cast an instant. | static: cast with flash: (static) |
| 1279 | Scapeshift | Sacrifice any number of lands. | spell: sacrifice |
| 1368 | Priest of Forgotten Gods | {T}, Sacrifice two other creatures: Any number of target players each lose 2 life and sacrifice a creature of their choice. | ability: lose life |
| 1486 | Odric, Lunarch Marshal | The same is true for flying, deathtouch, double strike, haste, hexproof, indestructible, lifelink, menace, reach, skulk, trample, and vigilance. | trigger: phase: pump all |
| 1522 | Final Fortune | At the beginning of that turn's end step, you lose the game. | spell: add turn |
| 1554 | Case of the Locked Hothouse | to solve — you control seven or more lands. | trigger: phase: alter attribute |
| 1929 | Winds of Abandon | Those players put those cards onto the battlefield tapped, then shuffle. | spell: change zone |
| 2118 | Teferi, Master of Time | you may activate loyalty abilities of ~ on any player's turn any time you could cast an instant. | static: cast with flash: (static) |
| 2306 | Grafted Exoskeleton | whenever ~ becomes unattached from a permanent, sacrifice that permanent. | trigger: unattached: sacrifice all |
| 2472 | Mirrodin Besieged | • Phyrexian — At the beginning of your end step, draw a card, then discard a card. | static: continuous: (static) |
| 2511 | Wand of Wonder | 1—9 / x is one. | not matched to one ability |
| 2511 | Wand of Wonder | 10—19 / x is two. | not matched to one ability |
| 2511 | Wand of Wonder | 20 / x is three. | not matched to one ability |
| 2637 | Deadpool, Trading Card | as ~ enters, you may exchange his text box and another creature's. | not matched to one ability |
| 2637 | Deadpool, Trading Card | {3}, sacrifice ~: each other player draws a card. | ability: draw |
| 2711 | Murkfiend Liege | other blue creatures you control get +1/+1. | static: continuous: (static) |
| 2711 | Murkfiend Liege | untap all green and/or blue creatures you control during each other player's untap step. | static: untap other player: (static) |
| 2851 | Struggle for Project Purity | • Brotherhood — At the beginning of your upkeep, each opponent draws a card. | static: continuous: (static) |
| 2938 | Appa, Steadfast Guardian | when ~ enters, airbend any number of other target nonland permanents you control. | trigger: changes zone: airbend |
| 2975 | Derevi, Empyrial Tactician | {1}{g}{w}{u}: put ~ onto the battlefield from the command zone. | ability: change zone |
| 3075 | Robe of Stars | astral projection — {1}{w}: equipped creature phases out. | ability: phases |
| 3202 | Tezzeret, Master of the Bridge | Put all artifact cards from among them onto the battlefield. | ability: dig |
| 3205 | Endrek Sahr, Master Breeder | when you control seven or more thrulls, sacrifice ~. | trigger: always: sacrifice |
| 3474 | Aang, Swift Savior // Aang and La, Ocean's Fury | waterbend {8}: transform ~. | not matched to one ability |

### Choices, votes and piles (26)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 125 | Victimize | Choose two target creature cards in your graveyard. | spell: sacrifice |
| 228 | Malakir Rebirth // Malakir Mire | Choose target creature. | spell: lose life |
| 594 | Tibalt's Trickery | Choose 1, 2, or 3 at random. | not matched to one ability |
| 695 | Fact or Fiction | An opponent separates those cards into two piles. | spell: peek and reveal |
| 889 | Tempt with Discovery | Each opponent may search their library for a land card and put it onto the battlefield. | not matched to one ability |
| 1178 | The Black Gate | {1}{B}, {T}: Choose a player with the most life or tied for most life. | ability: choose player |
| 1509 | Gifts Ungiven | Target opponent chooses two of those cards. | not matched to one ability |
| 1682 | Twinning Staff | You may choose new targets for the additional copy. | replace: copy spell: replace effect |
| 1755 | Seize the Spotlight | Each opponent chooses fame or fortune. | spell: generic choice |
| 1770 | Season of Gathering | choose up to five {p} worth of modes. you may choose the same mode more than once. | not matched to one ability |
| 1770 | Season of Gathering | {p}{p} — choose artifact or enchantment. destroy all permanents of the chosen type. | not matched to one ability |
| 2024 | Intuition | Target opponent chooses one. | not matched to one ability |
| 2144 | Brudiclad, Telchor Engineer | Then you may choose a token you control. | trigger: phase: token |
| 2207 | Forge of Heroes | {T}: Choose target commander that entered this turn. | not matched to one ability |
| 2237 | Season of Weaving | choose up to five {p} worth of modes. you may choose the same mode more than once. | not matched to one ability |
| 2237 | Season of Weaving | {P}{P} — Choose an artifact or creature you control. | not matched to one ability |
| 2366 | Together Forever | {1}: choose target creature with a counter on it. when that creature dies this turn, return that card to its owner's hand. | ability: choose card |
| 2505 | Expropriate | Council's dilemma — Starting with you, each player votes for time or money. | spell: vote |
| 2786 | Expel the Interlopers | Choose a number between 0 and 10. | spell: choose number |
| 2856 | Pyromancer's Goggles | When that mana is spent to cast a red instant or sorcery spell, copy that spell and you may choose new targets for the copy. | ability: mana |
| 2927 | Wyll's Reversal | 1—14 / you may choose new targets for that spell or ability. | not matched to one ability |
| 2927 | Wyll's Reversal | 15+ / you may choose new targets for that spell or ability. then copy it. you may choose new targets for the copy. | not matched to one ability |
| 2927 | Wyll's Reversal | Choose target spell or ability with one or more targets. | not matched to one ability |
| 3000 | Liliana of the Veil | That player sacrifices all permanents in the pile of their choice. | not matched to one ability |
| 3055 | Xantcha, Sleeper Agent | Any player may activate this ability. | ability: draw |
| 3347 | Lulu, Stern Guardian | whenever an opponent attacks you, choose target creature attacking you. put a stun counter on that creature. | trigger: attackers declared: put counter |

### Control changes (24)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 522 | Wishclaw Talisman | An opponent gains control of this artifact. | ability: change zone |
| 870 | Breach the Multiverse | Put those cards onto the battlefield under your control. | spell: mill |
| 909 | Sword of Hearth and Home | Put both cards onto the battlefield under your control, then shuffle. | trigger: damage done: change zone |
| 1111 | The Darkness Crystal | {4}{b}{b}, {t}: put target creature card exiled with ~ onto the battlefield tapped under your control with two additional +1/+1 counters on it. | ability: change zone |
| 1180 | Homeward Path | {t}: each player gains control of all creatures they own. | ability: gain control variant |
| 1254 | Coveted Jewel | whenever one or more creatures an opponent controls attack you and aren't blocked, that player draws three cards and gains control of ~. untap it. | trigger: attacker unblocked once: draw |
| 1755 | Seize the Spotlight | For each player who chose fame, gain control of a creature that player controls until end of turn. | spell: generic choice |
| 1767 | Ancient Brass Dragon | When you do, put any number of target creature cards with total mana value X or less from graveyards onto the battlefield under your control, where X is the result. | trigger: damage done: roll dice |
| 1787 | Humble Defector | Target opponent gains control of this creature. | ability: draw |
| 1825 | Emrakul, the Promised End | when you cast ~, you gain control of target opponent during that player's next turn. after that turn, that player takes an extra turn. | trigger: spell cast: control player |
| 1834 | Commandeer | gain control of target noncreature spell. you may choose new targets for it. | spell: control spell |
| 2253 | Brainstealer Dragon | whenever a nonland permanent an opponent owns enters the battlefield under your control, they lose life equal to its mana value. | trigger: changes zone: lose life |
| 2282 | Starfall Invocation | If the gift was promised, return a creature card put into your graveyard this way to the battlefield under your control. | spell: destroy all |
| 2505 | Expropriate | For each money vote, choose a permanent owned by the voter and gain control of it. | spell: vote |
| 2902 | Gisa, Glorious Resurrector | at the beginning of your upkeep, put all creature cards exiled with ~ onto the battlefield under your control. they gain decayed. | trigger: phase: change zone all |
| 2939 | Lae'zel's Acrobatics | 1—9 / return those cards to the battlefield under their owner's control at the beginning of the next end step. | not matched to one ability |
| 2939 | Lae'zel's Acrobatics | 10—20 / return those cards to the battlefield under their owner's control, then exile them again. return those cards to the battlefield under their owner's control at the beginning of the next end step. | not matched to one ability |
| 2968 | Fatal Push | revolt — destroy that creature if it has mana value 4 or less instead if a permanent left the battlefield under your control this turn. | spell: destroy |
| 3055 | Xantcha, Sleeper Agent | ~ enters under the control of an opponent of your choice. | replace: moved: choose player |
| 3281 | Extract from Darkness | Then you put a creature card from a graveyard onto the battlefield under your control. | not matched to one ability |
| 3305 | Nautiloid Ship | whenever ~ deals combat damage to a player, you may put a creature card exiled with ~ onto the battlefield under your control. | trigger: damage done: change zone |
| 3327 | Athreos, Shroud-Veiled | whenever a creature with a coin counter on it dies or is put into exile, return that card to the battlefield under your control. | trigger: changes zone: change zone |
| 3456 | Mob Rule | • Gain control of all creatures with power 4 or greater until end of turn. | not matched to one ability |
| 3456 | Mob Rule | • Gain control of all creatures with power 3 or less until end of turn. | not matched to one ability |

### Type, color and base size changes (23)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 870 | Breach the Multiverse | Then each creature you control becomes a Phyrexian in addition to its other types. | spell: mill |
| 1060 | Portal to Phyrexia | It's a Phyrexian in addition to its other types. | trigger: phase: change zone |
| 1152 | Tyrite Sanctum | {2}, {T}: Target legendary creature becomes a God in addition to its other types. | ability: animate |
| 1657 | The Skullspore Nexus | whenever one or more nontoken creatures you control die, create a green fungus dinosaur creature token with base power and toughness each equal to the total power of those creatures. | trigger: changes zone all: token |
| 1715 | Leyline of the Guildpact | each nonland permanent you control is all colors. | static: continuous: (static) |
| 1982 | Maha, Its Feathers Night | creatures your opponents control have base toughness 1. | static: continuous: (static) |
| 2048 | Grist, the Hunger Tide | as long as ~ isn't on the battlefield, it's a 1/1 insect creature in addition to its other types. | static: continuous: (static) |
| 2072 | Liliana, Death's Majesty | That creature is a black Zombie in addition to its other colors and types. | ability: change zone |
| 2106 | Sudden Spoiling | until end of turn, creatures target player controls lose all abilities and have base power and toughness 0/2. | spell: animate all |
| 2132 | Minas Morgul, Dark Fortress | {3}{b}, {t}: put a shadow counter on target creature. for as long as that creature has a shadow counter on it, it's a wraith in addition to its other types. | ability: put counter |
| 2298 | PuPu UFO | {3}: until end of turn, ~'s base power becomes equal to the number of towns you control. | ability: animate |
| 2360 | Starfield of Nyx | as long as you control five or more enchantments, each other non-aura enchantment you control is a creature in addition to its other types and has base power and base toughness each equal to its mana value. | static: continuous: (static) |
| 2475 | Captivating Vampire | It becomes a Vampire in addition to its other types. | ability: gain control |
| 2609 | Planar Nexus | ~ is every nonbasic land type. | static: continuous: (static) |
| 2770 | Ygra, Eater of All | other creatures are food artifacts in addition to their other types and have "{2}, {t}, sacrifice ~: you gain 3 life." | static: continuous: (static) |
| 2929 | Sovereign Okinec Ahau | whenever ~ attacks, for each creature you control with power greater than that creature's base power, put a number of +1/+1 counters on that creature equal to the difference. | trigger: attacks: put counter |
| 2935 | The Legend of Kyoshi // Avatar Kyoshi | That land becomes an Island in addition to its other types. | not matched to one ability |
| 3175 | Eluge, the Shoreless Sea | whenever ~ enters or attacks, put a flood counter on target land. it's an island in addition to its other types for as long as it has a flood counter on it. | trigger: changes zone: put counter |
| 3204 | Toph, the First Metalbender | nontoken artifacts you control are lands in addition to their other types. | static: continuous: (static) |
| 3208 | Flayer of Loyalties | Until end of turn, it has base power and toughness 10/10 and gains trample, annihilator 2, and haste. | trigger: spell cast: gain control |
| 3351 | Yedora, Grave Gardener | It's a Forest land. | trigger: changes zone: change zone |
| 3443 | Eye of Nidhogg | enchanted creature is a black dragon with base power and toughness 4/2, has flying and deathtouch, and is goaded. | static: continuous: (static) |
| 3477 | Ride the Shoopuf | {5}{g}{g}: ~ becomes a 7/7 beast creature in addition to its other types. | ability: animate |

### Random results and dice (20)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 217 | Animate Dead | When this Aura leaves the battlefield, that creature's controller sacrifices it. | trigger: changes zone: change zone |
| 281 | Reality Shift | Its controller manifests the top card of their library. | spell: change zone |
| 456 | Thassa's Oracle | Put up to one of them on top of your library and the rest on the bottom of your library in a random order. | trigger: changes zone: dig |
| 594 | Tibalt's Trickery | Then they put the exiled cards on the bottom of their library in a random order. | not matched to one ability |
| 843 | Loot, Exuberant Explorer | Put the rest on the bottom in a random order. | ability: dig |
| 986 | Chain of Vapor | Then that permanent's controller may sacrifice a land of their choice. | not matched to one ability |
| 1030 | Necromancy | When this enchantment leaves the battlefield, that creature's controller sacrifices it. | trigger: changes zone: change zone |
| 1684 | Extraplanar Lens | whenever a land with the same name as the exiled card is tapped for mana, its controller adds one mana of any type that land produced. | trigger: taps for mana: mana reflected |
| 1819 | Get Lost | Its controller creates two Map tokens. | spell: destroy |
| 1990 | Wild Magic Surge | Its controller reveals cards from the top of their library until they reveal a permanent card that shares a card type with that permanent. | spell: destroy |
| 1990 | Wild Magic Surge | They put that card onto the battlefield and the rest on the bottom of their library in a random order. | spell: destroy |
| 2084 | Nissa, Resurgent Animist | Put that card into your hand and the rest on the bottom of your library in a random order. | trigger: changes zone: mana |
| 2092 | Cityscape Leveler | Its controller creates a tapped Powerstone token. | trigger: spell cast: destroy |
| 2096 | Vengeful Ancestor | whenever a goaded creature attacks, it deals 1 damage to its controller. | trigger: attacks: deal damage |
| 2291 | Dance of the Dead | at the beginning of the upkeep of enchanted creature's controller, that player may pay {1}{b}. if the player does, untap that creature. | trigger: phase: untap |
| 2291 | Dance of the Dead | When this Aura leaves the battlefield, that creature's controller sacrifices it. | trigger: changes zone: change zone |
| 2554 | Armored Skyhunter | Put the rest of those cards on the bottom of your library in a random order. | trigger: attacks: dig |
| 2807 | Urza's Bauble | {T}, Sacrifice this artifact: Look at a card at random in target player's hand. | ability: reveal |
| 3260 | The Gold Saucer | {2}, {T}: Flip a coin. | ability: flip coin |
| 3327 | Athreos, Shroud-Veiled | at the beginning of your end step, put a coin counter on another target creature. | trigger: phase: put counter |

### A short follow-up acting on the same objects (16)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 225 | The Great Henge | You gain 2 life. | ability: mana |
| 766 | Eldritch Evolution | Put that card onto the battlefield, then shuffle. | not matched to one ability |
| 841 | Ripples of Potential | Those permanents phase out. | spell: proliferate |
| 1329 | Pristine Talisman | You gain 1 life. | ability: mana |
| 1664 | Traverse the Outlands | Put those cards onto the battlefield tapped, then shuffle. | spell: change zone |
| 1683 | Nissa, Who Shakes the World | Untap it. | ability: put counter |
| 1683 | Nissa, Who Shakes the World | It becomes a 0/0 Elemental creature with vigilance and haste that's still a land. | ability: put counter |
| 1755 | Seize the Spotlight | Untap those creatures and they gain haste until end of turn. | spell: generic choice |
| 1934 | Aven Interrupter | It becomes plotted. | trigger: changes zone: change zone |
| 2778 | Witch-king of Angmar | Tap him. | ability: pump |
| 3019 | Underrealm Lich | Tap it. | ability: pump |
| 3023 | Tyvar, the Pummeler | Tap it. | ability: pump |
| 3325 | Grove of the Burnwillows | Each opponent gains 1 life. | not matched to one ability |
| 3456 | Mob Rule | Untap those creatures. | not matched to one ability |
| 3456 | Mob Rule | Untap those creatures. | not matched to one ability |
| 3475 | Dihada, Binder of Wills | Untap them. | ability: gain control |

### Counters (16)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 384 | Forgotten Ancient | at the beginning of your upkeep, you may move any number of +1/+1 counters from ~ onto other creatures. | trigger: phase: move counter |
| 657 | Midnight Clock | when the twelfth hour counter is put on ~, shuffle your hand and graveyard into your library, then draw seven cards. exile ~. | trigger: counter added: change zone all |
| 1152 | Tyrite Sanctum | {4}, {t}, sacrifice ~: put an indestructible counter on target god. | ability: put counter |
| 1158 | Tekuthal, Inquiry Dominus | {1}{u/p}{u/p}, remove three counters from among other artifacts, creatures, and planeswalkers you control: put an indestructible counter on ~. | not matched to one ability |
| 1501 | Twitching Doll | Put a nest counter on this creature. | ability: mana |
| 1665 | Blast Zone | {x}{x}, {t}: put x charge counters on ~. | ability: put counter |
| 1770 | Season of Gathering | {P} — Put a +1/+1 counter on a creature you control. | not matched to one ability |
| 1846 | Skrelv's Hive | corrupted — as long as an opponent has three or more poison counters, creatures you control with toxic have lifelink. | static: continuous: (static) |
| 2052 | Arixmethes, Slumbering Isle | as long as ~ has a slumber counter on it, it's a land. | static: continuous: (static) |
| 2052 | Arixmethes, Slumbering Isle | whenever you cast a spell, you may remove a slumber counter from ~. | trigger: spell cast: remove counter |
| 2324 | Glittering Stockpile | Put a stash counter on this artifact. | not matched to one ability |
| 2575 | Zack Fair | Put Zack Fair's counters on that creature and attach an Equipment that was attached to Zack Fair to that creature. | ability: pump |
| 2794 | Rousing Refrain | Exile Rousing Refrain with three time counters on it. | not matched to one ability |
| 2912 | Benevolent Hydra | {t}, remove a +1/+1 counter from ~: put a +1/+1 counter on another target creature you control. | ability: put counter |
| 3093 | Gluntch, the Bestower | They put two +1/+1 counters on a creature they control. | trigger: phase: choose player |
| 3142 | Elspeth Conquers Death | Put a +1/+1 counter or a loyalty counter on it. | not matched to one ability |

### Costs (12)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 1206 | Forge Anew | you may pay {0} rather than pay the equip cost of the first equip ability you activate during each of your turns. | static: alternative cost: (static) |
| 1343 | Sephara, Sky's Blade | you may pay {w} and tap four untapped creatures you control with flying rather than pay ~'s mana cost. | static: alternative cost: (static) |
| 1594 | Morophon, the Boundless | spells of the chosen type you cast cost {w}{u}{b}{r}{g} less to cast. this effect reduces only the amount of colored mana you pay. | static: reduce cost: (static) |
| 1947 | Drana and Linvala | You may spend mana as though it were mana of any color to activate those abilities. | static: continuous: (static) |
| 2090 | Semblance Anvil | spells you cast that share a card type with the exiled card cost {2} less to cast. | static: reduce cost: (static) |
| 2300 | Fighter Class | equip abilities you activate cost {2} less to activate. | not matched to one ability |
| 2533 | Doc Aurlock, Grizzled Genius | plotting cards from your hand costs {2} less. | static: reduce cost: (static) |
| 2811 | Inquisitive Glimmer | unlock costs you pay cost {1} less. | static: reduce cost: (static) |
| 2976 | Silver-Fur Master | ninjutsu abilities you activate cost {1} less to activate. | static: reduce cost: (static) |
| 3263 | Strong Back | equip abilities you activate that target enchanted creature cost {3} less to activate. | static: reduce cost: (static) |
| 3263 | Strong Back | aura spells you cast that target enchanted creature cost {3} less to cast. | static: reduce cost: (static) |
| 3466 | Titan's Presence | as an additional cost to cast ~, reveal a colorless creature card from your hand. | not matched to one ability |

### Granted keywords for spells and permanents (affinity, storm, buyback, mayhem) (10)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 2067 | Night of the Sweets' Revenge | foods you control have "{t}: add {g}." | static: continuous: (static) |
| 2100 | Pearl-Ear, Imperial Advisor | enchantment spells you cast have affinity for auras. | static: continuous: (static) |
| 2199 | Serra's Emissary | you and creatures you control have protection from the chosen card type. | static: continuous: (static) |
| 2271 | Ral, Crackling Wit | You get an emblem with "Instant and sorcery spells you cast have storm." | ability: draw |
| 2344 | Constant Mists | buyback—sacrifice a land. | not matched to one ability |
| 2622 | The Seriema | other tapped legendary creatures you control have indestructible. | static: continuous: (static) |
| 2660 | Zombie Master | other zombies have "{b}: regenerate ~." | static: continuous: (static) |
| 3202 | Tezzeret, Master of the Bridge | creature and planeswalker spells you cast have affinity for artifacts. | static: continuous: (static) |
| 3285 | Mycosynth Golem | artifact creature spells you cast have affinity for artifacts. | static: continuous: (static) |
| 3412 | Oscorp Industries | mayhem | not matched to one ability |

### Combat (10)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 1318 | Mikaeus, the Unhallowed | whenever a human deals damage to you, destroy it. | trigger: damage done: destroy |
| 1448 | Caduceus, Staff of Hermes | as long as you have 30 or more life, equipped creature gets +5/+5 and has indestructible and "prevent all damage that would be dealt to ~." | static: continuous: (static) |
| 1806 | Brave the Sands | each creature you control can block an additional creature each combat. | static: continuous: (static) |
| 2254 | Stuffy Doll | whenever ~ is dealt damage, it deals that much damage to the chosen player. | trigger: damage done once: deal damage |
| 2254 | Stuffy Doll | {t}: ~ deals 1 damage to itself. | ability: deal damage |
| 2632 | Thornbite Staff | equipped creature has "{2}, {t}: ~ deals 1 damage to any target" and "whenever a creature dies, untap ~." | static: continuous: (static) |
| 2668 | Questing Beast | whenever ~ deals combat damage to an opponent, it deals that much damage to target planeswalker that player controls. | trigger: damage done: deal damage |
| 2805 | Weathered Sentinels | ~ can attack players who attacked you during their last turn as though it didn't have defender. | static: can attack defender: (static) |
| 3256 | Tenuous Truce | when you attack enchanted opponent or a planeswalker they control or when they attack you or a planeswalker you control, sacrifice ~. | trigger: attackers declared: sacrifice |
| 3303 | Take the Bait | Untap all attacking creatures and goad them. | spell: effect |

### Tokens (9)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 1163 | Windcrag Siege | • Jeskai — At the beginning of your upkeep, create a 1/1 red Goblin creature token. | static: continuous: (static) |
| 1194 | Ezuri's Predation | Each of those tokens fights a different one of those creatures. | spell: repeat each |
| 1750 | Overlord of the Hauntwoods | whenever ~ enters or attacks, create a tapped colorless land token named everywhere that is every basic land type. | trigger: changes zone: token |
| 2030 | Generous Plunderer | When you do, target opponent creates a tapped Treasure token. | trigger: phase: token |
| 2134 | The Cabbage Merchant | whenever a creature deals combat damage to you, sacrifice a food token. | trigger: damage done: sacrifice |
| 2989 | Royal Treatment | Create a Royal Role token attached to that creature. | spell: pump |
| 3068 | Zellix, Sanity Flayer | hive mind — whenever a player mills one or more creature cards, you create a 1/1 black horror creature token. | trigger: milled once: token |
| 3221 | Roxanne, Starfall Savant | whenever you tap an artifact token for mana, add one mana of any type that artifact token produced. | trigger: taps for mana: mana reflected |
| 3377 | Monstrous Rage | Create a Monster Role token attached to it. | spell: pump |

### Mana (8)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 9 | Path of Ancestry | When that mana is spent to cast a creature spell that shares a creature type with your commander, scry 1. | ability: mana |
| 592 | Culling Ritual | Destroy each nonland permanent with mana value 2 or less. | spell: destroy all |
| 687 | Opal Palace | {1}, {T}: Add one mana of any color in your commander's color identity. | ability: mana |
| 1467 | Rain of Riches | the first spell you cast each turn that mana from a treasure was spent to cast has cascade. | static: continuous: (static) |
| 2581 | Unbound Flourishing | whenever you cast a permanent spell with a mana cost that contains {x}, double the value of x. | trigger: spell cast: change x |
| 2977 | Rampaging Yao Guai | when ~ enters, destroy any number of target artifacts and/or enchantments with total mana value x or less. | trigger: changes zone: destroy |
| 3106 | Reaver Titan | void shields — protection from mana value 3 or less | not matched to one ability |
| 3430 | Study Hall | {1}, {T}: Add one mana of any color. | ability: mana |

### Once each turn / limits (6)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 1181 | Kambal, Profiteering Mayor | whenever one or more tokens your opponents control enter, for each of them, create a tapped token that's a copy of it. this ability triggers only once each turn. | trigger: changes zone all: copy permanent |
| 1733 | Jin-Gitaxias, Progress Tyrant | whenever an opponent casts an artifact, instant, or sorcery spell, counter that spell. this ability triggers only once each turn. | trigger: spell cast: counter |
| 2543 | Oath of Teferi | you may activate the loyalty abilities of planeswalkers you control twice each turn rather than only once. | static: num loyalty act: (static) |
| 2694 | Twilight Diviner | whenever one or more other creatures you control enter, if they entered or were cast from a graveyard, create a token that's a copy of one of them. this ability triggers only once each turn. | trigger: changes zone all: copy permanent |
| 2914 | Emet-Selch of the Third Seat | whenever one or more opponents lose life, you may cast target instant or sorcery card from your graveyard. if that spell would be put into your graveyard, exile it instead. do this only once each turn. | trigger: life lost all: play |
| 3216 | Planetarium of Wan Shi Tong | whenever you scry or surveil, look at the top card of your library. you may cast that card without paying its mana cost. do this only once each turn. | trigger: scry: peek and reveal |

### Repeating a process (5)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 623 | Torment of Hailfire | Repeat the following process X times. | not matched to one ability |
| 895 | Tainted Pact | Repeat this process until you put a card into your hand or you exile two cards with the same name, whichever comes first. | not matched to one ability |
| 1354 | Ad Nauseam | You may repeat this process any number of times. | spell: repeat |
| 1818 | Claim Jumper | Then if an opponent controls more lands than you, repeat this process once. | trigger: changes zone: change zone |
| 2407 | Professor Onyx | Repeat this process six more times. | not matched to one ability |

### Copies (4)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 844 | The Mycosynth Gardens | {x}, {t}: ~ becomes a copy of target nontoken artifact you control with mana value x. | ability: clone |
| 1756 | Lithoform Engine | {4}, {t}: copy target permanent spell you control. | ability: copy spell ability |
| 1918 | For the Common Good | Create X tokens that are copies of target token you control. | spell: copy permanent |
| 3458 | Zada, Hedron Grinder | Each copy targets a different one of those creatures. | trigger: spell cast: copy spell ability |

### "instead" (a replacement or an upgrade) (2)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 1911 | Angel's Grace | Until end of turn, damage that would reduce your life total to less than 1 reduces it to 1 instead. | spell: effect |
| 2394 | Inscription of Abundance | choose one. if ~ was kicked, choose any number instead. | spell: charm |

### Mana spending restriction (1)

| Rank | Card | Unread sentence | Forge: where and which steps |
|---|---|---|---|
| 2719 | Bloodsoaked Insight // Sanguine Morass | target opponent exiles the top three cards of their library. until the end of your next turn, you may play those cards. if you cast a spell this way, mana of any type can be spent to cast it. | spell: dig |
