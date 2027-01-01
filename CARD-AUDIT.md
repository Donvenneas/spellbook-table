# Card audit: every card in the database

Made by `node tools/card-audit.mjs` at rules 81. 35,895 cards; the list of all of them, one line each with what is missing, is `audit/cards/card-audit.csv`.

- **Works**: every sentence of the card is read and played.
- **Works partly**: some of its sentences are played, the others do nothing.
- **Limit not kept**: it plays, but without a printed limit or drawback, so it is stronger than printed.
- **Plays wrong**: a part is read as something other than printed.
- **Not in the game**: none of its text is played. A creature is still a creature with its power and toughness.

"Works" is measured by the readers, which refuse words they do not know, and by games the cards are played in (`tests/cardplay.mjs`). It does not prove every interaction with every other card.

## The numbers

| Cards | How many | Work | Work partly | Limit not kept | Play wrong | Not in the game |
|---|---|---|---|---|---|---|
| Legal in some format | 33,443 | 30,536 (91.3%) | 1,209 | 217 | 490 | 991 |
| … most played 1 to 500 | 500 | 500 (100.0%) | 0 | 0 | 0 | 0 |
| … most played 501 to 1,000 | 500 | 500 (100.0%) | 0 | 0 | 0 | 0 |
| … most played 1,001 to 2,000 | 1,000 | 1,000 (100.0%) | 0 | 0 | 0 | 0 |
| … most played 2,001 to 5,000 | 3,000 | 2,964 (98.8%) | 16 | 6 | 7 | 7 |
| … most played 5,001 to 10,000 | 5,000 | 4,724 (94.5%) | 155 | 24 | 49 | 48 |
| Legal nowhere (joke, digital and test cards) | 1,980 | 721 (36.4%) | 364 | 35 | 229 | 631 |
| Planes and phenomena | 263 | 47 (17.9%) | 118 | 0 | 0 | 98 |
| Schemes | 102 | 29 (28.4%) | 11 | 0 | 0 | 62 |
| Vanguards | 107 | 31 (29.0%) | 0 | 0 | 0 | 76 |
| **All** | 35,895 | 31,364 (87.4%) | 1,702 | 252 | 719 | 1,858 |

## What the cards that do not fully work have in common

Cards legal in some format, by the first sentence that is not played as printed.

| Group | Cards | The most played of them |
|---|---|---|
| Read, but not as printed | 475 | Not of This World; Perch Protection; Echoing Deeps; Mirror Room // Fractured Realm; Splash Portal; Blossoming Tortoise |
| Everything else | 468 | Thieving Skydiver; Bow of Nylea; The Master, Multiplied; Noble Heritage; Blast-Furnace Hellkite; Shadowgrange Archfiend |
| Triggers the engine does not watch for | 389 | The Irencrag; Senu, Keen-Eyed Protector; Jade Orb of Dragonkind; Professor Hojo; Titania, Voice of Gaea; Jace, Multiverse Architect |
| Digital-only words (conjure, seek, perpetual, spellbook, intensity, heist, specialize, boon) | 375 | Skyblade's Boon; Rusko, Clockmaker; Oracle of the Alpha; Euru, Acorn Scrounger; Overcooked; Case of the Lost Witness |
| "Instead" and other replacement effects | 264 | Library of Leng; Master Chef; Thran Portal; Sokrates, Athenian Teacher; Sin, Unending Cataclysm; Omnath, Locus of All |
| Rules for casting: costs, limits, permission | 249 | Jegantha, the Wellspring; Sorcerer Class; Kopala, Warden of Waves; Vizier of the Menagerie; Katara, Water Tribe's Hope; Moxite Refinery |
| Activated abilities with an effect not read | 147 | Biomancer's Familiar; Hanweir Battlements; Jeweled Amulet; Quicksilver Elemental; The Capitoline Triad; Spectral Searchlight |
| Rules for attacking and blocking | 136 | Master Warcraft; Onakke Oathkeeper; Carnage, Crimson Chaos; Mishra, Claimed by Gix; Brutal Hordechief; Dog Umbra |
| Playing or casting cards from unusual places | 110 | Timeline Culler; Evercoat Ursine; Maralen, Fae Ascendant; Dawnhand Dissident; Osteomancer Adept; Xanathar, Guild Kingpin |
| Choices: colors, names, types, piles, opponents' choices | 67 | Zenos yae Galvus // Shinryu, Transcendent Rival; Season of the Bold; Sunken Citadel; Psychic Paper; Sudden Substitution; Officious Interrogation |
| Copies with changes, or of unusual things | 57 | Aboleth Spawn; Wall of Stolen Identity; Sakashima's Protege; Moritte of the Frost; Kimahri, Valiant Guardian; Mirage Phalanx |
| Searching, looking at and reordering cards | 47 | Fblthp, Lost on the Range; Skullbriar, the Walking Grave; Chancellor of the Annex; Rootpath Purifier; Rip, Spawn Hunter; River Song |
| Permanents that become something else | 42 | Grist, the Hunger Tide; Gemcutter Buccaneer; Gourmand's Talent; The Ninth Doctor; Ebony Fly; Hunting Wilds |
| Draft and hidden-agenda cards | 37 | Canal Dredger; Deal Broker; Paliano, the High City; Aether Searcher; Agent of Acquisitions; Arcane Savant |
| Joke-set words (contraptions, stickers, attractions, augment, dexterity, outside help) | 34 | "Lifetime" Pass Holder; Step Right Up; Myra the Magnificent; The Most Dangerous Gamer; Wicker Picker; Ticketomaton |
| Votes, bids and secret choices | 10 | Illusion of Choice; Stalking Leonin; Truth or Consequences; Erestor of the Council; Ballot Broker; Brago's Representative |

## The 300 most played cards that do not fully work

What is listed is what the game does not do, or does differently.

| Card | State | What is missing or wrong |
|---|---|---|
| Grist, the Hunger Tide | Works partly | as long as ~ isn't on the battlefield, it's a 1/1 insect creature in addition to its other types. |
| Not of This World | Plays wrong | an "if" the reader can't read (rules 17: that part does nothing and is reported; before: treated as true) |
| Perch Protection | Plays wrong | known defect: the extra-turn part of the gift is not played as printed (Phase 7) |
| Thieving Skydiver | Works, but a printed limit is not kept | kicker {x}. x can't be 0. |
| Bow of Nylea | Works partly | the fourth mode's graveyard cards are chosen as it resolves, not targeted as the ability is activated (601.2c): a known gap |
| Echoing Deeps | Plays wrong | known defect: the copy is not also a Cave (Phase 7) |
| Library of Leng | Works partly | if an effect causes you to discard a card, discard it, but you may put it on top of your library instead of into your graveyard. |
| Biomancer's Familiar | Works partly | {t}: the next time target creature adapts this turn, it adapts as though it had no +1/+1 counters on it. |
| Mirror Room // Fractured Realm | Plays wrong | known defect: the copy does not also have the added types (Phase 7) |
| Splash Portal | Plays wrong | "target … you control" is not read (a person could aim it at an opponent's permanent) |
| Hanweir Battlements | Works partly | {3}{r}{r}, {t}: if you both own and control ~ and a creature named hanweir garrison, exile them, then meld them into hanweir, the writhing township. / {3}{R}{R}, {T}: If you both own and control this land and a creature named Hanweir Garrison, exile them, then |
| Jeweled Amulet | Works, but a printed limit is not kept | {t}, remove a charge counter from ~: add one mana of ~'s last noted type. / Note the type of mana spent to pay this activation cost. / Activate only if there are no charge counters on this artifact. |
| Blossoming Tortoise | Plays wrong | an action is dropped: return |
| Jegantha, the Wellspring | Works, but a printed limit is not kept | This mana can't be spent to pay generic mana costs. |
| The Master, Multiplied | Works, but a printed limit is not kept | triggered abilities you control can't cause you to sacrifice or exile creature tokens you control. |
| Aboleth Spawn | Works partly | probing telepathy — whenever a creature entering under an opponent's control causes a triggered ability of that creature to trigger, you may copy that ability. you may choose new targets for the copy. |
| Noble Heritage | Its text is not in the game | commander creatures you own have "when ~ enters and at the beginning of your upkeep, each player may put two +1/+1 counters on a creature they control. for each opponent who does, you gain protection from that player … |
| Sorcerer Class | Works, but a printed limit is not kept | creatures you control have "{t}: add {u} or {r}. spend this mana only to cast an instant or sorcery spell or to gain a class level." |
| Mystic Reflection | Plays wrong | "target (non)legendary" is not read / choose target nonlegendary creature. the next time one or more creatures or planeswalkers enter this turn, they enter as copies of the chosen creature. |
| The Irencrag | Works partly | whenever a legendary creature you control enters, you may have ~ become a legendary equipment artifact named everflame, heroes' legacy. if you do, it gains equip {3} and "equipped creature gets +3/+3" and loses all ot… |
| Kopala, Warden of Waves | Works partly | abilities your opponents activate that target a merfolk you control cost {2} more to activate. |
| Vizier of the Menagerie | Works partly | you can spend mana of any type to cast creature spells. |
| Blast-Furnace Hellkite | Works partly | artifact offering |
| Katara, Water Tribe's Hope | Works, but a printed limit is not kept | waterbend {x}: creatures you control have base power and toughness x/x until end of turn. x can't be 0. activate only during your turn. |
| Shadowgrange Archfiend | Works partly | madness—{2}{b}, pay 8 life. |
| Senu, Keen-Eyed Protector | Works partly | when a legendary creature you control attacks and isn't blocked, if ~ is exiled, put it onto the battlefield attacking. |
| Master Chef | Its text is not in the game | commander creatures you own have "~ enters with an additional +1/+1 counter on it" and "other creatures you control enter with an additional +1/+1 counter on them." |
| Thran Portal | Its text is not in the game | as ~ enters, choose a basic land type. / mana abilities of ~ cost an additional 1 life to activate. |
| Zenos yae Galvus // Shinryu, Transcendent Rival | Its text is not in the game | my first friend — when ~ enters, choose a creature an opponent controls. until end of turn, creatures other than ~ and the chosen creature get -2/-2. / when the chosen creature leaves the battlefield, transform ~. |
| Sokrates, Athenian Teacher | Works partly | sokratic dialogue — {t}: until end of turn, target creature gains "if ~ would deal combat damage to a player, prevent that damage. ~'s controller and that player each draw half that many cards, rounded down." |
| Jade Orb of Dragonkind | Works partly | When you spend this mana to cast a Dragon creature spell, it enters with an additional +1/+1 counter on it and gains hexproof until your next turn. |
| Sin, Unending Cataclysm | Works partly | as ~ enters, remove all counters from any number of artifacts, creatures, and enchantments. ~ enters with x +1/+1 counters on it, where x is twice the number of counters removed this way. |
| Moxite Refinery | Its text is not in the game | {2}, {t}, remove x counters from an artifact or creature you control: choose one. activate only as a sorcery. |
| Professor Hojo | Its text is not in the game | the first activated ability you activate during your turn that targets a creature you control costs {2} less to activate. / whenever one or more creatures you control become the target of an activated ability, draw a card. this ability triggers only once each  |
| Timeline Culler | Its text is not in the game | you may cast ~ from your graveyard using its warp ability. / warp—{b}, pay 2 life. |
| Esper Origins // Summon: Esper Maduin | Works partly | If this spell was cast from a graveyard, exile it, then put it onto the battlefield transformed under its owner's control with a finality counter on it. |
| Kíli the Resourceful | Works partly | as long as you have an enduring story, you may pay {0} rather than pay the equip cost of the first equip ability you activate each turn. |
| Evercoat Ursine | Works partly | whenever ~ deals combat damage to a player, if there are cards exiled with it, you may play one of them without paying its mana cost. |
| Gavel of the Righteous | Works partly | equip—pay {3} or remove a counter from ~. |
| Teyo, Geometric Tactician | Plays wrong | a loyalty ability does nothing / Until your next turn, each player may attack only the nearest opponent in the last chosen direction and planeswalkers controlled by that opponent. |
| Bigger on the Inside | Its text is not in the game | enchanted permanent has "{t}: target player adds two mana of any one color. the next spell they cast this turn has cascade." |
| Maralen, Fae Ascendant | Works partly | once each turn, you may cast a spell with mana value less than or equal to the number of elves and faeries you control from among cards exiled with ~ this turn without paying its mana cost. |
| Share the Spoils | Works partly | during each player's turn, that player may play a land or cast a spell from among cards exiled with ~, and they may spend mana as though it were mana of any color to cast that spell. when they do, exile the top card o… |
| Fblthp, Lost on the Range | Works partly | the top card of your library has plot. the plot cost is equal to its mana cost. / you may plot nonland cards from the top of your library. |
| Soul Immolation | Works, but a printed limit is not kept | as an additional cost to cast ~, blight x. x can't be greater than the greatest toughness among creatures you control. |
| Chef's Kiss | Works, but a printed limit is not kept | The new targets can't be you or a permanent you control. |
| Cosima, God of the Voyage // The Omenkeel | Plays wrong | an unread amount / "X, where X is …" is left as the X paid on casting (plays as 0) |
| Master Warcraft | Works partly | you choose which creatures attack this turn. / you choose which creatures block this turn and how those creatures block. |
| Omnath, Locus of All | Its text is not in the game | if you would lose unspent mana, that mana becomes black instead. / at the beginning of your first main phase, look at the top card of your library. you may reveal that card if it has three or more colored mana symbols in its mana cost. if you do, add three man |
| Shadow the Hedgehog | Works partly | chaos control — each spell you cast has split second if mana from an artifact was spent to cast it. |
| Liesa, Shroud of Dusk | Works partly | rather than pay {2} for each previous time you've cast ~ from the command zone this game, pay 2 life that many times. |
| Waterbender's Restoration | Works partly | as an additional cost to cast ~, waterbend {x}. |
| Welcome to . . . // Jurassic Park | Plays wrong | a Saga chapter does nothing / an action is dropped: destroy |
| Fractured Powerstone | Works, but a printed limit is not kept | {t}: roll the planar die. activate only as a sorcery. |
| Titania, Voice of Gaea | Works partly | at the beginning of your upkeep, if there are four or more land cards in your graveyard and you both own and control ~ and a land named argoth, sanctum of nature, exile them, then meld them into ~, gaea incarnate. |
| Jace, Multiverse Architect | Works, but a printed limit is not kept | at the beginning of combat on each opponent's turn, they may pay {2}. if they don't, creatures they control can't attack ~s you control this turn. |
| Gemcutter Buccaneer | Works partly | treasures you control are equipment in addition to their other types and have "equipped creature gets +2/+0," equip pirate {1}, and equip {3}. |
| Kaya the Inexorable | Plays wrong | an emblem happens only once / a loyalty ability does nothing |
| Gourmand's Talent | Works partly | during your turn, artifacts you control are foods in addition to their other types and have "{2}, {t}, sacrifice ~: you gain 3 life." |
| Onakke Oathkeeper | Works, but a printed limit is not kept | creatures can't attack planeswalkers you control unless their controller pays {1} for each creature they control that's attacking a planeswalker you control. |
| Urza, Lord Protector | Works, but a printed limit is not kept | {7}: if you both own and control ~ and an artifact named the mightstone and weakstone, exile them, then meld them into ~, planeswalker. activate only as a sorcery. |
| Rot-Curse Rakshasa | Its text is not in the game | renew — {x}{b}{b}, exile ~ from your graveyard: put a decayed counter on each of x target creatures. activate only as a sorcery. |
| Wall of Stolen Identity | Works, but a printed limit is not kept | When you do, tap the copied creature and it doesn't untap during its controller's untap step for as long as you control this creature. |
| Mr. House, President and CEO | Plays wrong | known defect: his ability rolls one die; the extra dice for mana from Treasures are not rolled |
| Monastery Siege | Plays wrong | the name chosen as it enters does not decide which ability it has / an action is dropped: discard |
| Sakashima's Protege | Works partly | you may have ~ enter as a copy of any permanent that entered this turn. |
| Havengul Lich | Plays wrong | "you may play/cast … this turn" is not read / {1}: you may cast target creature card in a graveyard this turn. when you cast it this turn, ~ gains all activated abilities of that card until end of turn. |
| Season of the Bold | Works partly | choose up to five {p} worth of modes. you may choose the same mode more than once. / {p}{p}{p} — until the end of your next turn, whenever you cast a spell, ~ deals 2 damage to up to one target creature. |
| Pir, Imaginative Rascal | Its text is not in the game | if one or more counters would be put on a permanent your team controls, that many plus one of each of those kinds of counters are put on that permanent instead. |
| Mighty Servant of Leuk-o | Works partly | whenever ~ becomes crewed for the first time each turn, if it was crewed by exactly two creatures, it gains "whenever ~ deals combat damage to a player, draw two cards" until end of turn. |
| Tyvar the Bellicose | Works partly | each creature you control has "whenever a mana ability of ~ resolves, put a number of +1/+1 counters on it equal to the amount of mana ~ produced. this ability triggers only once each turn." |
| Callidus Assassin | Plays wrong | "up to N target" is not read / polymorphine — you may have ~ enter tapped as a copy of any creature on the battlefield, except it has "when ~ enters, destroy up to one other target creature with the same name as ~." |
| Strong, the Brutish Thespian | Works partly | you gain life rather than lose life from radiation. |
| River Song's Diary | Works partly | imprint — whenever a player casts an instant or sorcery spell from their hand, exile it instead of putting it into a graveyard as it resolves. |
| Sunken Citadel | Works partly | As it enters, choose a color. |
| Dawnhand Dissident | Works partly | during your turn, you may cast creature spells from among cards you own exiled with ~ by removing three counters from among creatures you control in addition to paying their other costs. |
| Topography Tracker | Works partly | if a creature you control would explore, instead it explores, then it explores again. |
| Moritte of the Frost | Its text is not in the game | you may have ~ enter as a copy of a permanent you control, except it's legendary and snow in addition to its other types and, if it's a creature, it enters with two additional +1/+1 counters on it and has changeling. |
| Osteomancer Adept | Its text is not in the game | {t}: until end of turn, you may cast creature spells from your graveyard by foraging in addition to paying their other costs. if you cast a spell this way, that creature enters with a finality counter on it. |
| Sojourner's Companion | Works partly | artifact landcycling {2} |
| The Enigma Jewel // Locus of Enlightenment | Works partly | craft with four or more nonlands with activated abilities {8}{u} |
| Superior Spider-Man | Works partly | When you do, exile that card. |
| Crabomination | Works partly | emerge from artifact {5}{b}{b} |
| Calamity, Galloping Inferno | Plays wrong | an action is dropped: create / Sacrifice that token at the beginning of the next end step. / Repeat this process once. |
| Zariel, Archduke of Avernus | Plays wrong | an emblem happens only once |
| Psychic Paper | Works partly | as ~ becomes attached to a creature, choose a creature card name and a creature type. |
| Avatar Aang // Aang, Master of Elements | Plays wrong | airbending is played as a return to the hand / whenever you waterbend, earthbend, firebend, or airbend, draw a card. then if you've done all four this turn, transform ~. |
| Kimahri, Valiant Guardian | Works partly | Then you may have Kimahri become a copy of that creature, except its name is Kimahri, Valiant Guardian and it has vigilance and this ability. |
| Sudden Substitution | Works partly | exchange control of target noncreature spell and target creature. then the spell's controller may choose new targets for it. |
| Carnage, Crimson Chaos | Works partly | It gains "This creature attacks each combat if able" and "When this creature deals combat damage to a player, sacrifice it." |
| Sanctum Lurker | Works partly | planeswalkers you control aren't put into their owners' graveyards for having 0 loyalty. |
| Fatespinner | Its text is not in the game | at the beginning of each opponent's upkeep, that player chooses draw step, main phase, or combat phase. the player skips each instance of the chosen step or phase this turn. |
| Pramikon, Sky Rampart | Works partly | each player may attack only the nearest opponent in the chosen direction and planeswalkers controlled by that opponent. |
| Twins of Discord | Works partly | each other colorless creature you control has bloodthirst 2. |
| Zimone, Infinite Analyst | Works partly | the first spell you cast with {x} in its mana cost each turn costs {1} less to cast for each +1/+1 counter on ~. |
| Gift of Doom | Works partly | as ~ is turned face up, you may attach it to a creature. |
| The Spirit Oasis | Plays wrong | "draw a card for each …" draws one card |
| Mishra, Claimed by Gix | Works partly | If Mishra, Claimed by Gix and a creature named Phyrexian Dragon Engine are attacking, and you both own and control them, exile them, then meld them into Mishra, Lost to Phyrexia. / It enters tapped and attacking. |
| Loki, God of Mischief | Its text is not in the game | whenever a player or permanent becomes the target of an ability you control, draw a card. this ability triggers only once each turn. |
| Brutal Hordechief | Works partly | {3}{r/w}{r/w}: creatures your opponents control block this turn if able, and you choose how those creatures block. |
| Aragorn, Hornburg Hero | Works partly | whenever a renowned creature you control deals combat damage to a player, double the number of +1/+1 counters on it. |
| Xanathar, Guild Kingpin | Its text is not in the game | at the beginning of your upkeep, choose target opponent. until end of turn, that player can't cast spells, you may look at the top card of their library any time, you may play the top card of their library, and you ma… |
| Grolnok, the Omnivore | Works partly | whenever a permanent card is put into your graveyard from your library, exile it with a croak counter on it. |
| Mirage Phalanx | Works partly | as long as ~ is paired with another creature, each of those creatures has "at the beginning of combat on your turn, create a token that's a copy of ~, except it has haste and loses soulbond. exile it at end of combat." |
| Primordial Mist | Plays wrong | "you may play/cast … this turn" is not read / exile a face-down permanent you control face up: you may play that card this turn. |
| Change of Plans | Works partly | You may have any number of them phase out. |
| The Belligerent | Works partly | Until end of turn, you may look at the top card of your library any time, and you may play lands and cast spells from the top of your library. |
| Cephalid Facetaker | Its text is not in the game | at the beginning of combat on your turn, you may have ~ become a copy of another target creature until end of turn, except it's 1/4 and has "~ can't be blocked." |
| Leader, Super-Genius | Works partly | if a creature you control would connive, instead you draw a card, then that creature connives. |
| Averna, the Chaos Bloom | Its text is not in the game | as you cascade, you may put a land card from among the exiled cards onto the battlefield tapped. |
| Overgrown Zealot | Works, but a printed limit is not kept | Spend this mana only to turn permanents face up. |
| Karn Liberated | Plays wrong | a loyalty ability does nothing / Then put those cards onto the battlefield under your control. |
| Welcome the Dead | Plays wrong | an unread amount / "X, where X is …" is left as the X paid on casting (plays as 0) |
| The Ninth Doctor | Its text is not in the game | into the tardis — whenever ~ becomes untapped during your untap step, you get an additional upkeep step after this step. |
| Liliana's Talent | Works partly | whenever a creature deals damage to enchanted planeswalker, destroy that creature. |
| Homing Sliver | Works partly | each sliver card in each player's hand has slivercycling {3}. |
| Scriv, the Obligator | Plays wrong | an action is dropped: create |
| Haakon, Stromgald Scourge | Works partly | you may cast ~ from your graveyard, but not from anywhere else. / as long as ~ is on the battlefield, you may cast knight spells from your graveyard. |
| Salvation Colossus | Works partly | unearth—pay eight {e}. |
| Magus Lucea Kane | Works partly | When you next cast a spell with {X} in its mana cost or activate an ability with {X} in its activation cost this turn, copy that spell or ability. |
| Shimmerwilds Growth | Works partly | enchanted land is the chosen color. |
| Vincent's Limit Break | Works partly | • galian beast — {0} — 3/2. / • death gigas — {1} — 5/2. / • hellmasker — {3} — 7/2. |
| Blue Mage's Cane | Plays wrong | "up to N target" is not read |
| Taskmaster, Mercenary Mimic | Plays wrong | "up to N target" is not read / photographic reflexes — at the beginning of your first main phase, until your next turn, ~ becomes a copy of up to one target creature on the battlefield or creature card in a graveyard, except his name is ~ and he's … |
| Dog Umbra | Its text is not in the game | as long as another player controls enchanted creature, it can't attack or block. otherwise, ~ has umbra armor. |
| Brass Infiniscope | Works partly | When you next cast a spell with {X} in its mana cost this turn, you draw a card and gain half X life, rounded down. |
| Kotis, Sibsig Champion | Works partly | once during each of your turns, you may cast a creature spell from your graveyard by exiling three other cards from your graveyard in addition to paying its other costs. |
| Nuka-Nuke Launcher | Works partly | whenever equipped creature attacks, until the end of defending player's next turn, that player gets two rad counters whenever they cast a spell. |
| Dragon's Fire | Works partly | If you revealed a Dragon card or chose a Dragon as you cast this spell, Dragon's Fire deals damage equal to the power of that card or creature instead. |
| Berserker's Frenzy | Its text is not in the game | cast ~ only before combat or during combat before blockers are declared. / roll two d20 and ignore the lower roll. / 1—14 \| choose any number of creatures. they block this turn if able. / 15—20 \| you choose which creatures block this turn and how those creat |
| The Mimeoplasm | Its text is not in the game | as ~ enters, you may exile two creature cards from graveyards. if you do, it enters as a copy of one of those cards with a number of additional +1/+1 counters on it equal to ~ power of the other card. |
| Galactus, Devourer of Worlds | Plays wrong | the "unless" of an effect is not read / insatiable hunger — ~ attacks an opponent with the most life among your opponents each combat if able unless you control a creature named silver surfer, ~'s herald. |
| Tectonic Split | Works partly | as an additional cost to cast ~, sacrifice half the lands you control, rounded up. |
| Spectra Ward | Works, but a printed limit is not kept | This effect doesn't remove Auras. |
| Quicksilver Elemental | Its text is not in the game | {u}: ~ gains all activated abilities of target creature until end of turn. / you may spend blue mana as though it were mana of any color to pay the activation costs of ~'s abilities. |
| Secret of Bloodbending | Works partly | you control target opponent during their next combat phase. if ~'s additional cost was paid, you control that player during their next turn instead. |
| Spider-Man India | Plays wrong | "target … you control" is not read (a person could aim it at an opponent's permanent) / pavitr's sevā — whenever you cast a creature spell, put a +1/+1 counter on target creature you control. it gains flying until end of turn. |
| Cacophony Unleashed | Works partly | whenever ~ or another enchantment you control enters, until end of turn, ~ becomes a legendary 6/6 nightmare god creature with menace and deathtouch. it's still an enchantment. |
| Immortal Obligation | Works, but a printed limit is not kept | For as long as that creature has a duty counter on it, it is goaded, can't attack you or a permanent you control, and can't block creatures you control. |
| The Capitoline Triad | Works partly | exile any number of historic cards from your graveyard with total mana value 30 or greater: you get an emblem with "creatures you control have base power and toughness 9/9." |
| Vesuvan Shapeshifter | Works partly | as ~ enters or is turned face up, you may choose another creature on the battlefield. if you do, until ~ is turned face down, it becomes a copy of that creature, except it has "at the beginning of your upkeep, you may… |
| Danse Macabre | Plays wrong | the rows of a die roll are all played / 1—14 \| return a creature card put into a graveyard this way to the battlefield under your control. / 15+ \| return up to two creature cards put into graveyards this way to the battlefield under your control. |
| Summon: Brynhildr | Plays wrong | a Saga chapter does nothing |
| Coram, the Undertaker | Works partly | during each of your turns, you may play a land and cast a spell from among cards in graveyards that were put there from libraries this turn. |
| Ugin's Nexus | Works partly | if ~ would be put into a graveyard from the battlefield, instead exile it and take an extra turn after this one. |
| Suppression Ray // Orderly Plaza | Works partly | You may pay any amount of {E}. / If you do, choose up to that many creatures tapped this way. / Put a stun counter on each of them. |
| Cursecloth Wrappings | Works partly | {t}: target creature card in your graveyard gains embalm until end of turn. the embalm cost is equal to its mana cost. |
| Scarlet Spider, Ben Reilly | Works partly | sensational save — if ~ was cast using web-slinging, he enters with x +1/+1 counters on him, where x is the mana value of the returned creature. |
| Spectral Searchlight | Its text is not in the game | {t}: choose a player. that player adds one mana of any color they choose. |
| Archmage Ascension | Works partly | as long as ~ has six or more quest counters on it, if you would draw a card, you may instead search your library for a card, put that card into your hand, then shuffle. |
| Blood on the Snow | Works partly | then return a creature or planeswalker card with mana value x or less from your graveyard to the battlefield, where x is the amount of {s} spent to cast ~. |
| Blaster Hulk | Works partly | ~ costs {1} less to cast for each {e} you've paid or lost this turn. / When you do, this creature deals 8 damage divided as you choose among up to eight targets. |
| Razorfield Ripper | Its text is not in the game | whenever ~ or equipped creature attacks, you get {e} , then it gets +x/+x until end of turn, where x is the amount of {e} you have. / reconfigure—pay {2} or {e}{e}{e}. |
| Plague Reaver | Works partly | Discard two cards, Sacrifice this creature: Choose target opponent. |
| Lavaclaw Reaches | Works partly | {1}{b}{r}: until end of turn, ~ becomes a 2/2 black and red elemental creature with "{x}: ~ gets +x/+0 until end of turn." it's still a land. |
| Valentin, Dean of the Vein // Lisette, Dean of the Root | Plays wrong | the ability a token has in quotes is played at once instead of being the token's / When you do, you may pay {2}. / If you do, create a 1/1 black and green Pest creature token with "When this token dies, you gain 1 life." |
| Contamination | Works partly | if a land is tapped for mana, it produces {b} instead of any other type and amount. |
| Crashing Wave | Plays wrong | "up to two or more targets": only one target is used / as an additional cost to cast ~, waterbend {x}. |
| Aurelia's Fury | Works, but a printed limit is not kept | Tap each creature dealt damage this way. / Players dealt damage this way can't cast noncreature spells this turn. |
| Officious Interrogation | Works partly | Choose any number of target players. |
| Hive of the Eye Tyrant | Works partly | {3}{b}: until end of turn, ~ becomes a 3/3 black beholder creature with menace and "whenever ~ attacks, exile target card from defending player's graveyard." it's still a land. |
| Noctis, Prince of Lucis | Works partly | If you cast a spell this way, that artifact enters with a finality counter on it. |
| Wandering Fumarole | Works partly | {2}{u}{r}: until end of turn, ~ becomes a 1/4 blue and red elemental creature with "{0}: switch ~'s power and toughness until end of turn." it's still a land. |
| Bladegraft Aspirant | Works partly | activated abilities of equipment you control that target ~ cost {1} less to activate. |
| Forensic Researcher | Works, but a printed limit is not kept | {t}, collect evidence 3: tap target creature you don't control. |
| Brokkos, Apex of Forever | Works partly | you may cast ~ from your graveyard using its mutate ability. |
| Petrified Hamlet | Works partly | when ~ enters, choose a land card name. |
| Jaya's Phoenix | Works partly | whenever ~ deals combat damage to a player or planeswalker, copy the next loyalty ability you activate this turn when you activate it. you may choose new targets for the copy. |
| The Valeyard | Its text is not in the game | if an opponent would face a villainous choice, they face that choice an additional time. / while voting, you may vote an additional time. |
| Honest Work | Works partly | enchanted creature loses all abilities and is a citizen with base power and toughness 1/1 and "{t}: add {c}" named humble merchant. |
| The War Doctor | Works partly | whenever one or more other permanents phase out and whenever one or more other cards are put into exile from anywhere, put a time counter on ~. |
| Hazezon, Shaper of Sand | Works partly | desertwalk |
| Dargo, the Shipwrecker | Its text is not in the game | as an additional cost to cast ~, you may sacrifice any number of artifacts and/or creatures. ~ costs {2} less to cast for each permanent sacrificed this way and {2} less to cast for each other artifact or creature you… |
| Ebony Fly | Works partly | Until end of turn, you may have this artifact become an X/X Insect artifact creature with flying, where X is the result. |
| Illusion of Choice | Works partly | you choose how each player votes this turn. |
| Dáin Ironfoot | Plays wrong | the ability a token has in quotes is played at once instead of being the token's / an action is dropped: create |
| Tegwyll's Scouring | Works partly | you may cast ~ as though it had flash by tapping three untapped creatures you control with flying in addition to paying its other costs. |
| Iron Man Armor | Works partly | {2}: if ~ isn't a creature, it becomes a 0/0 construct hero artifact creature with flying and "~ gets +1/+1 for each artifact you control" until end of turn. |
| Wayta, Trainer Prodigy | Works partly | if a creature you control being dealt damage causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time. / This ability costs {2} less to activate if it targets two creatures you control. |
| Ob Nixilis, the Adversary | Works partly | casualty x. the copy isn't legendary and has starting loyalty x. |
| Celestial Reunion | Works partly | as an additional cost to cast ~, you may choose a creature type and behold two creatures of that type. / If this spell's additional cost was paid and the revealed card is the chosen type, put that card onto the battlefield instead of putting it into your hand. |
| You Look Upon the Tarrasque | Plays wrong | a modal card with more "•" modes printed than read (a mode is dropped without being reported) / All creatures your opponents control able to block that creature this turn do so. |
| Hierophant Bio-Titan | Works partly | frenzied metabolism — as an additional cost to cast ~, you may remove any number of +1/+1 counters from among creatures you control. ~ costs {2} less to cast for each counter removed this way. |
| Shadow Kin | Works partly | You may exile a creature card from among the cards milled this way. / If you do, this creature becomes a copy of that card, except it has this ability. |
| Colonel Autumn | Works partly | other legendary creatures you control have exploit. |
| God-Eternal Kefnet | Works partly | you may reveal the first card you draw each turn as you draw it. whenever you reveal an instant or sorcery card this way, copy that card and you may cast the copy. that copy costs {2} less to cast. |
| Urianger Augurelt | Works partly | draw arcanum — {t}: look at the top card of your library. you may exile it face down. / play arcanum — {t}: until end of turn, you may play cards exiled with ~. spells you cast this way cost {2} less to cast. |
| Yurlok of Scorch Thrash | Works partly | a player losing unspent mana causes that player to lose that much life. |
| Doc Samson, Super Psychiatrist | Works partly | if you would put one or more counters on a permanent you control, put that many plus one of each of those kinds of counters on that permanent instead. |
| Jace, Reality Sculptor | Plays wrong | a loyalty ability does nothing / Activate only if there are twenty-five or more loyalty counters among Jaces you control. |
| Mosswood Dreadknight // Dread Whispers | Plays wrong | "you may play/cast … this turn" is not read / when ~ dies, you may cast it from your graveyard as an adventure until the end of your next turn. |
| Weathered Runestone | Works, but a printed limit is not kept | nonland permanent cards in graveyards and libraries can't enter the battlefield. |
| Mowu, Loyal Companion | Its text is not in the game | if one or more +1/+1 counters would be put on ~, that many plus one +1/+1 counters are put on it instead. |
| Captain America, First Avenger | Works partly | throw ... — {3}, unattach an equipment from ~: he deals damage equal to that equipment's mana value divided as you choose among one, two, or three targets. |
| Jacob Frye | Plays wrong | "up to N target" is not read / You may cast the copy. |
| Burning Curiosity | Works partly | exile the top two cards of your library. if ~'s additional cost was paid, exile the top three cards instead. until the end of your next turn, you may play those cards. |
| Frenzied Saddlebrute | Its text is not in the game | all creatures can attack your opponents and planeswalkers your opponents control as though those creatures had haste. |
| Imodane, the Pyrohammer | Its text is not in the game | whenever an instant or sorcery spell you control that targets only a single creature deals damage to that creature, ~ deals that much damage to each opponent. |
| Entangler | Its text is not in the game | enchanted creature can block any number of creatures. |
| Aerid Konstrari | Its text is not in the game | when ~ enters or dies, create a heartwood token. / {6}: create a heartwood token. then ~ gets +x/+0 until end of turn, where x is the number of artifacts you control. |
| Detective's Phoenix | Works partly | bestow—{r}, collect evidence 6. / you may cast ~ from your graveyard using its bestow ability. |
| Pulmonic Sliver | Works partly | all slivers have "if ~ would be put into a graveyard, you may put it on top of its owner's library instead." |
| Quintorius, Loremaster | Plays wrong | "you may play/cast … this turn" is not read / {1}{R}{W}, {T}, Sacrifice a Spirit: Choose target card exiled with Quintorius. / You may cast that card this turn without paying its mana cost. |
| Greater Gargadon | Works, but a printed limit is not kept | sacrifice an artifact, creature, or land: remove a time counter from ~. activate only if ~ is suspended. |
| Mastermind's Acquisition | Plays wrong | a modal card with more "•" modes printed than read (a mode is dropped without being reported) |
| Tamiyo, Collector of Tales | Works, but a printed limit is not kept | spells and abilities your opponents control can't cause you to discard cards or sacrifice permanents. |
| Edgar, King of Figaro | Works partly | two-headed coin — the first time you flip one or more coins each turn, those coins come up heads and you win those flips. |
| Unstable Glyphbridge // Sandswirl Wanderglyph | Plays wrong | the permanents that are spared are destroyed too |
| Strago and Relm | Plays wrong | an "if" the reader can't read (rules 17: that part does nothing and is reported; before: treated as true) / Sketch and Lore — {2}{R}, {T}: Target opponent exiles cards from the top of their library until they exile an instant, sorcery, or creature card. / You  |
| Tax Collector | Plays wrong | a modal card with more "•" modes printed than read (a mode is dropped without being reported) |
| Wall of Shards | Its text is not in the game | cumulative upkeep—an opponent gains 1 life. |
| Gideon Blackblade | Works partly | during your turn, ~ is a 4/4 human soldier creature with indestructible that's still a planeswalker. / prevent all damage that would be dealt to ~ during your turn. |
| Grell Philosopher | Its text is not in the game | aberrant tinkering — when ~ enters and at the beginning of your upkeep, each horror you control gains all activated abilities of target artifact an opponent controls until end of turn. you may spend blue mana as thoug… |
| Tarmogoyf Nest | Its text is not in the game | enchanted land has "{1}{g}, {t}: create a tarmogoyf token." |
| Bifur, Melodic Rider | Works partly | as long as you have an enduring story, if a triggered ability of a dwarf you control triggers, that ability triggers an additional time. |
| Capricopian | Works, but a printed limit is not kept | Only the player this creature is attacking may activate this ability and only during the declare attackers step. |
| Kiora, Sovereign of the Deep | Works partly | whenever you cast a kraken, leviathan, octopus, or serpent spell from your hand, look at the top x cards of your library, where x is that spell's mana value. you may cast a spell with mana value less than x from among… |
| Netherese Puzzle-Ward | Works partly | perfect illumination — whenever you roll a die's highest natural result, draw a card. |
| Adrestia | Plays wrong | an "if" the reader can't read (rules 17: that part does nothing and is reported; before: treated as true) / Adrestia becomes an Assassin in addition to its other types until end of turn. |
| Hunting Wilds | Works partly | if ~ was kicked, untap all forests put onto the battlefield this way. they become 3/3 green creatures with haste that are still lands. |
| Zilortha, Strength Incarnate | Its text is not in the game | lethal damage dealt to creatures you control is determined by their power rather than their toughness. |
| Hama Pashar, Ruin Seeker | Its text is not in the game | room abilities of dungeons you own trigger an additional time. |
| Jaws, Relentless Predator | Works partly | whenever a noncreature artifact is sacrificed or destroyed, ~ deals 1 damage to each opponent. |
| Night Shift of the Living Dead | Works partly | after you roll a die, you may pay 1 life. if you do, increase or decrease the result by 1. do this only once each turn. |
| Deification | Works partly | as ~ enters, choose a planeswalker type. / as long as you control a creature, if damage dealt to a planeswalker you control of the chosen type would result in all loyalty counters on it being removed, instead all but one of those counters are removed. |
| Unite the Coalition | Works partly | choose five. you may choose the same mode more than once. |
| Etrata, Deadly Fugitive | Its text is not in the game | face-down creatures you control have "{2}{u}{b}: turn ~ face up. if you can't, exile it, then you may cast the exiled card without paying its mana cost." / whenever an assassin you control deals combat damage to an opponent, cloak the top card of that player's |
| Basal Sliver | Its text is not in the game | all slivers have "sacrifice ~: add {b}{b}." |
| Abaddon the Despoiler | Its text is not in the game | mark of chaos ascendant — during your turn, spells you cast from your hand with mana value x or less have cascade, where x is the total amount of life your opponents have lost this turn. |
| Forsworn Paladin | Works partly | If mana from a Treasure was spent to activate this ability, that creature also gains deathtouch until end of turn. |
| Model of Unity | Works partly | whenever players finish voting, you and each opponent who voted for a choice you voted for may scry 2. |
| The Temporal Anchor | Works partly | whenever you choose to put one or more cards on the bottom of your library while scrying, exile that many cards from the bottom of your library. |
| Archelos, Lagoon Mystic | Works partly | as long as ~ is untapped, other permanents enter untapped. |
| Spinerock Tyrant | Its text is not in the game | whenever you cast an instant or sorcery spell with a single target, you may copy it. if you do, those spells gain wither. you may choose new targets for the copy. |
| Vanille, Cheerful l'Cie | Works partly | at the beginning of your first main phase, if you both own and control ~ and a creature named fang, fearless l'cie, you may pay {3}{b}{g}. if you do, exile them, then meld them into ragnarok, divine deliverance. |
| Taii Wakeen, Perfect Shot | Its text is not in the game | whenever a source you control deals noncombat damage to a creature equal to that creature's toughness, draw a card. / {x}, {t}: if a source you control would deal noncombat damage to a permanent or player this turn, it deals that much damage plus x instead. |
| Theorist's Sanctum | Works partly | As this land enters, you may behold a Jace. |
| Marina Vendrell | Works, but a printed limit is not kept | {t}: lock or unlock a door of target room you control. activate only as a sorcery. |
| Market Gnome | Works partly | when ~ is exiled from the battlefield while you're activating a craft ability, you gain 1 life and draw a card. |
| Arlinn, the Pack's Hope // Arlinn, the Moon's Fury | Plays wrong | a loyalty ability does nothing |
| Norn's Inquisitor | Works partly | whenever a permanent you control transforms into a phyrexian, put a +1/+1 counter on it. |
| Ginger, Queen of Sweets | Works partly | at the beginning of each upkeep, if you're the monarch, create a ~brute token. |
| Lita, Mechanical Engineer | Works partly | {3}{w}, {t}: create a 5/5 colorless vehicle artifact token named zeppelin with flying and crew 3. |
| Fisher's Talent | Works partly | if you would create a fish token, create a 3/3 blue shark creature token instead. / if you would create a shark token, create an 8/8 blue octopus creature token instead. / You may reveal it if it's a land card. |
| Sen Triplets | Plays wrong | "you may play/cast … this turn" is not read / at the beginning of your upkeep, choose target opponent. this turn, that player can't cast spells or activate abilities and plays with their hand revealed. you may play lands and cast spells from that player's hand |
| Koh, the Face Stealer | Works partly | ~ has all activated and triggered abilities of the last chosen card. |
| Skullbriar, the Walking Grave | Works partly | counters remain on ~ as it moves to any zone other than a player's hand or library. |
| Dungeon Delver | Its text is not in the game | commander creatures you own have "room abilities of dungeons you own trigger an additional time." |
| Edgar, Master Machinist | Works partly | once during each of your turns, you may cast an artifact spell from your graveyard. if you cast a spell this way, that artifact enters tapped. |
| Myth Unbound | Its text is not in the game | your commander costs {1} less to cast for each time it's been cast from the command zone this game. / whenever your commander is put into the command zone from anywhere, draw a card. |
| Quakebringer | Works, but a printed limit is not kept | This ability triggers only if Quakebringer is on the battlefield or if Quakebringer is in your graveyard and you control a Giant. |
| Bloodlord of Vaasgoth | Its text is not in the game | whenever you cast a vampire creature spell, it gains bloodthirst 3. |
| Scourge of Nel Toth | Its text is not in the game | you may cast ~ from your graveyard by paying {b}{b} and sacrificing two creatures rather than paying its mana cost. |
| Tamiyo, Compleated Sage | Plays wrong | the ability a token has in quotes is played at once instead of being the token's |
| Urborg | Works partly | {t}: target creature loses first strike or swampwalk until end of turn. |
| Thranduil's Company | Works partly | as long as you control another elf, you may play an additional land on each of your turns. |
| Spinneret and Spiderling | Works partly | whenever ~ deals 4 or more damage, exile the top card of your library. until the end of your next turn, you may play that card. |
| Uba Mask | Its text is not in the game | if a player would draw a card, that player exiles that card face up instead. / each player may play lands and cast spells from among cards they exiled with ~ this turn. |
| Niko, Light of Hope | Works partly | when ~ enters, create two shard tokens. |
| Astral Drift | Works partly | whenever you cycle ~ or cycle another card while ~ is on the battlefield, you may exile target creature. if you do, return that card to the battlefield under its owner's control at the beginning of the next end step. |
| Karplusan Minotaur | Works partly | cumulative upkeep—flip a coin. / whenever you lose a coin flip, ~ deals 1 damage to any target of an opponent's choice. |
| Shapesharer | Its text is not in the game | {2}{u}: target shapeshifter becomes a copy of target creature until your next turn. |
| Symbiote Spider-Man | Works, but a printed limit is not kept | find new host — {2}{u/b}, exile ~ from your graveyard: put a +1/+1 counter on target creature you control. it gains ~'s other abilities. activate only as a sorcery. |
| Ethereal Valkyrie | Works partly | It becomes foretold. / Its foretell cost is its mana cost reduced by {2}. |
| Tombstone Stairwell | Works, but a printed limit is not kept | at the beginning of each end step and when ~ leaves the battlefield, destroy all tokens created with ~. they can't be regenerated. |
| Goliath Daydreamer | Its text is not in the game | whenever you cast an instant or sorcery spell from your hand, exile that card with a dream counter on it instead of putting it into your graveyard as it resolves. / whenever ~ attacks, you may cast a spell from among cards you own in exile with dream counters  |
| Mass Diminish | Works partly | until your next turn, creatures target player controls have base power and toughness 1/1. |
| Zurgo and Ojutai | Works partly | You may return one of those Dragons to its owner's hand. |
| Wizard's Spellbook | Plays wrong | the rows of a die roll are all played / 1—9 \| copy that card. you may cast the copy. / 10—19 \| copy that card. you may cast the copy by paying {1} rather than paying its mana cost. / 20 \| copy each card exiled with ~. you may cast any number of the copies w |
| Nahiri, the Lithomancer | Plays wrong | a loyalty ability does nothing / It has indestructible, "Equipped creature gets +5/+5 and has double strike," and equip {0}. |
| Thrun, Breaker of Silence | Works, but a printed limit is not kept | ~ can't be the target of nongreen spells your opponents control or abilities from nongreen sources your opponents control. |
| Jace's Machinations | Works partly | until end of turn, you may activate loyalty abilities of jace planeswalkers you control on any player's turn any time you could cast an instant. |
| The Animus | Works, but a printed limit is not kept | {t}: until your next turn, target legendary creature you control becomes a copy of target creature card in exile with a memory counter on it. activate only as a sorcery. |
| Tarnation Vista | Works partly | {1}, {t}: for each color among monocolored permanents you control, add one mana of that color. |
| Loki, Lord of Misrule | Plays wrong | "target … you control" is not read (a person could aim it at an opponent's permanent) / {u}, {t}: choose target creature you control. each creature you control other than the chosen creature becomes a copy of that creature until end of turn, except it isn't le |
| Alchemist's Retrieval | Works partly | return target nonland permanent you control to its owner's hand. |
| Bloodspore Thrinax | Works partly | each other creature you control enters with an additional x +1/+1 counters on it, where x is the number of +1/+1 counters on ~. |
| Bonecache Overseer | Works, but a printed limit is not kept | Activate only if three or more cards left your graveyard this turn or if you've sacrificed a Food this turn. |
| Jaya Ballard | Plays wrong | an emblem happens only once / a loyalty ability does nothing |
| Neriv, Crackling Vanguard | Works partly | whenever ~ attacks, exile a number of cards from the top of your library equal to the number of differently named tokens you control. during any turn you attacked with a commander, you may play those cards. |
| Sivitri, Dragon Master | Plays wrong | a loyalty ability does nothing |
| Suppressor Skyguard | Its text is not in the game | whenever a player attacks you, if that player has another opponent who isn't being attacked, prevent all combat damage that would be dealt to you this combat. |
| Scion of Halaster | Its text is not in the game | commander creatures you own have "the first time you would draw a card each turn, instead look at the top two cards of your library. put one of them into your graveyard and the other back on top of your library. then … |
| Eater of Virtue | Works partly | as long as a card exiled with ~ has flying, equipped creature has flying. the same is true for first strike, double strike, deathtouch, haste, hexproof, indestructible, lifelink, menace, protection, reach, trample, an… |
| Gale's Redirection | Plays wrong | the rows of a die roll are all played / 1—14 \| you may cast the exiled card for as long as it remains exiled, and you may spend mana as though it were mana of any color to cast that spell. / 15+ \| you may cast the exiled card without paying its mana cost for |
| Dead Man's Chest | Its text is not in the game | when enchanted creature dies, exile cards equal to its power from the top of its owner's library. you may cast spells from among those cards for as long as they remain exiled, and mana of any type can be spent to cast… |
| Inside Information | Works partly | You may play those cards this turn. / If you cast a spell this way, pay life equal to its mana value rather than pay its mana cost. |
| Siona, Captain of the Pyleas | Works partly | whenever an aura you control becomes attached to a creature you control, create a 1/1 white human soldier creature token. |
| Panoptic Projektor | Works partly | if turning a face-down permanent face up causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time. |
| Ertai's Scorn | Works partly | ~ costs {u} less to cast if an opponent cast two or more spells this turn. |
| The Ur-Sphinx | Works partly | whenever one or more sphinxes you control attack, each player mills that many cards. for each player, you may cast a card that player milled this way without paying its mana cost. |
| Disa the Restless | Works partly | whenever one or more creatures you control deal combat damage to a player, create a tarmogoyf token. |
| Clever Conjurer | Its text is not in the game | mage hand — {t}: untap target permanent not named ~. activate only as a sorcery. |
| Eerie Interference | Its text is not in the game | prevent all damage that would be dealt to you and creatures you control this turn by creatures. |
| Ob Nixilis of the Black Oath | Plays wrong | an emblem happens only once |
| Candlekeep Inspiration | Plays wrong | an unread amount / "X, where X is …" is left as the X paid on casting (plays as 0) |
| Bleeding Effect | Plays wrong | an action is dropped: double / The same is true for first strike, double strike, deathtouch, hexproof, indestructible, lifelink, menace, reach, trample, and vigilance. |
| Aluren | Its text is not in the game | any player may cast creature spells with mana value 3 or less without paying their mana costs and as though they had flash. |
| Hand of Vecna | Works partly | at the beginning of combat on your turn, equipped creature or a creature you control named vecna gets +x/+x until end of turn, where x is the number of cards in your ~. / equip—pay 1 life for each card in your ~. |
| Thrasta, Tempest's Roar | Works partly | trample over planeswalkers |
