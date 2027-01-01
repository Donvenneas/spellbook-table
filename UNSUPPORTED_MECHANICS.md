# Unsupported mechanics

What the game does not handle yet, why, and the work each one needs. Kept in step with `COMPLETE_MECHANICS_AUDIT.md`
(status 4 and 5 rows) and `MECHANIC_IMPLEMENTATION_ROADMAP.md` (the batch that will take each one). Cards with these
mechanics still play: the reader reports the lines it can't read ("not read" in the card preview and in
`tests/card-coverage.md`), and the engine never grants an effect it didn't read.

(2026-12-31, rules 81: damage dealt to something else instead, other landwalks, the Genju, permanents returned to hand, the Zendikon Auras, exploit triggers, loyalty abilities given to planeswalkers, earthbend as printed, evolve and unearth given to other cards, Auras that enchant a player, keywords given to your spells, search bans, sneak, ninjutsu for people, costs with X objects, turns played for another player, ward with any price, keywords given to cards in hand or graveyard, die-roll tables, loyalty and equip at instant speed, devour of a kind, emblems, Cases, craft, evidence, waterbend abilities, second kickers, spells as targets, abilities any player may use, Licids, level up and haunt work now. Still missing are turns played for another player (Emrakul, the Promised End), abilities any player may activate, doubled triggers of
other permanents, and choosing attackers for others. rules 67: squad and surge work now, and so do battalion, celebration and formidable where the strict reader knows the sentence. For the state of
one card, `node tools/card-audit.mjs "Card Name"` prints it; the groups of what is missing are in `CARD-AUDIT.md`.)

## Missing: no trace in the reader or the engine (status 5)

| Mechanic | Rule | Why it is missing | Work needed | Batch |
|---|---|---|---|---|
| Level Up, Squad, Haunt, Epic, Offering, Surge, Collect Evidence, Chroma, Kinship, Augment and Host, Sneak | 702.87, 702.157, 702.55, 702.50, 702.48, 702.117, 701.59, 702.?, 702.?, 702.149, 702.190 | no card among the 3,500 most-played Commander cards; nothing reads or handles them (checked in batch 5) | each its own reading and engine rule (ROADMAP item 717) | 6+ |
| Fateseal, Detain, Behold, Time Travel, Villainous Choice | 701.29, 701.35, 701.4, 701.56, 701.55 | keyword actions with few or no snapshot cards | each a reader pattern and an effect; villainous choice is the opponent's choice | 15 |
| Ability words with no reading | 207.2c | celebration, descend, battalion, spell mastery, formidable, adamant, eerie, craft (a keyword: 702.167) have no condition reading by those words | a condition in `effects.js` `parseCond` for each, or the card's line stays "not read" | 17 |
| Subgames (Shahrazad) | 725 | a game inside the game with the libraries as decks; no card among the 3,500 most played | a second Game built from the libraries, its result fed back | Forge study F9 |
| Text-changing effects | 612 | layer 3 (Magical Hack, Sleight of Mind, Artificial Evolution); no card among the 3,500 most played. Layer 7d (switching power and toughness) is done from rules 52 | text replaced in the reading while the effect lasts | Forge study F5 |
| Dependency between continuous effects | 613.8 | only the land-type case is ordered (Blood Moon before Urborg, rules 40); no general dependency check | the rest of the rule 613 layer system | 13 |

## Recognised but not simulated (status 4)

| Mechanic | What happens now | Work needed | Batch |
|---|---|---|---|
| Splice costs that aren't mana (rules 38) | "Splice onto Arcane—Exile four cards from your graveyard" and the like are unread (mana splice costs work) | 11 |

(Fuse was listed here by the first audit; it works and is tested since batch 5.)

## Known limits of what is implemented

These work in the common case; the limit is written here so nobody counts them as complete.

| Mechanic | Limit | Batch |
|---|---|---|
| Stun, shield and finality counters (rules 28) | A shield counter is used before regeneration or umbra armor without asking the controller (616.1 lets them choose); putting one of these counters fires no "counter put" trigger; the look-ahead (`lookahead.js`) untaps everything in its imagined turns, stun counters included; paying an {Q} cost with a stunned permanent is allowed; Lulu, Stern Guardian ("whenever an opponent attacks you") and Meathook Massacre II's dies lines are not read | 3, 4 |
| Counter doublers (rules 30) | not applied to lore counters a Saga gets after the draw step (a turn-based action: Vorinclex would double them, Doubling Season wouldn't), suspend's and vanishing's time counters as the card is exiled or enters, age counters, keyword counters (kept as a set, so two of one keyword count as one) and Everflowing Chalice's kicker charge counter. Proliferate chooses players by a fixed rule (your energy and experience, opponents' poison and rad), also for a person | 18 |
| Firebending X, saddle conditions, becoming renowned (rules 35) | "Firebending X, where X is …" is unread; "if it isn't saddled" (Caustic Bronco) and "a creature that saddled it" (The Gitrog, Calamity) are unread; "when this becomes renowned" (Relic Seeker) is unread | 8 |
| Text around the batch 10 keywords (rules 37) | Darksteel Garrison's "whenever fortified land becomes tapped", Skyserpent Seeker's exhaust reveal, Restoration Magic's first tiered mode, Nick Fury's transform choice are unread | 10 |
| Banding plans, bands by an effect, granted banding (rules 36) | the AI forms bands and divides damage, but its attack and block plans don't weigh bands; a band "becoming blocked" by an effect (702.22i) isn't handled; banding or "bands with other" granted by another permanent (Adventurers' Guildhouse, Cathedral of Serra) is unread | 9 |
| Mayhem without a cost, recover with a life cost, harmonize with {X}, disturb Auras (rules 34) | a land with mayhem (Oscorp Industries) can't be played from the graveyard; "Recover—Pay half your life" (Garza's Assassin) is unread; harmonize lowers only the fixed generic part of a cost with {X} (Nature's Rhythm, Zenith Festival); a disturbed back face that is an Aura (Catlike Curiosity) is untested | 7 |
| Casualty, conspire, replicate, bargain, emerge, strive (rules 32-33) | casualty, conspire and replicate copy only instants and sorceries; emerge is offered only when the full cost is out of reach (a cheaper emerge isn't chosen over a payable full cost); Torch the Tower's bargained branch is read without its 3 damage (so the AI doesn't bargain it, and a person who does gets only the scry); strive spells take one target | 6 |
| Rad counters (rules 29) | the 729.1 trigger is resolved as the main phase begins instead of going on the stack (nobody can respond to it, as with the monarch's draw); Struggle for Project Purity's modes ("that player gets twice that many rad counters") are not read | 4 |
| Hone counters (rules 29) | work on any Equipment; no card in the snapshot gives them yet, so no card reads "put a hone counter" | 10 |
| Gift halves and gift triggers (rules 39) | some "if the gift was promised" halves are unread (Wear Down's two targets, Peerless Recycling's two cards); "whenever you give a gift" triggers aren't read | 12 |
| Bloodrush | 207.2c | an ability used from the hand against an attacking creature; abilities from the hand are only offered in main phases | not simulated | 17 |
| Grandeur, rulebreaker | 207.2c | "discard another card named ~" as a cost; Commander deck-building exceptions ("a deck with this commander can have …") | not simulated | 17 |
| Ability words, the rest (rules 44) | counts not kept: opponents you attacked this turn (battlefront), creature types among non-Borg creatures (federation), permanent cards in your graveyard as an amount (fathomless descent), differently named lands (strange new worlds), colors among permanents (vivid); radiance's "each other creature that shares a color"; votes between named choices (will of the council, secret council); domain's cost reduction (Draco) and attack tax | 17 |
| Space sculptor | 702.158 | one Unfinity card (Space Beleren); sector designations are not simulated | not simulated | 16 |
| Double agenda | 702.106f | conspiracy cards, used only in Conspiracy drafts | not simulated | 16 |
| Universes Beyond keywords, the rest (rules 43) | a person can't choose to cast a card converted (more than meets the eye) while its full cost is affordable; Heroic Teamwork's pump and Team Tactics' teamwork rider are unread; some conditions for becoming prepared are unread (Emeritus of Woe, Scheming Silvertongue); "each player creates a Lander token"; Dáin's attack tax and Bombur's untap condition | 16 |
| Keyword actions, the rest (rules 42) | behold and exile it (the Champions), behold on enter (Sarkhan, Dragon Ascendant; Theorist's Sanctum), "behold two creatures of that type", Molten Exhale's flash; villainous choices with an option the reader can't read (This Is How It Ends, Hunted by The Family, Genesis of the Daleks) and The Valeyard's extra choice; assimilate from exiled or revealed cards (Borg Cube, Assimilation Assessor, Gift of Perfection, The Borg Queen) and Assimilate the Wounded; Remnants of Beleren's replacement; Rotating Fireplace's time counter and mana; Sound the Trumpets' recruit condition | 15 |
| Hidden agenda | 702.106 | conspiracy cards exist only in Conspiracy drafts, which the game doesn't have | not simulated | 14 |
| Proclamation of Rebirth's spell, cipher and ingest plans (rules 41) | its "return up to three target creature cards" is unread (forecast works); the AI doesn't pick attacks because of cipher or ingest | 14 |
| Layers (rules 40 and 47) | text-changing effects (layer 3: Magical Hack, Sleight of Mind, Artificial Evolution) are not simulated; power and toughness effects below 7b are applied in a fixed order, not 7c then 7d by timestamp; no general dependency ordering (613.8) beyond Blood Moon and Urborg; Urborg's "each land is a Swamp" is only read as {B}; a land with printed "enters tapped" played under Blood Moon still enters tapped; Opalescence with Humility isn't ordered by timestamp | 13, 21 |
| Damage to players | the player event (`damageDefs`) still applies damage doublers before prevention (no player prevention shield of "the next N" exists yet, so the order can't matter today). Not read: Inkshield's tokens per damage prevented, Phyrexian Vindicator and Comeuppance (prevent, then deal that much), Deflecting Palm (a one-shot shield chosen by source), Selfless Squire (counters when damage to you is prevented), damage redirection (Pariah, Ram Through), Angel's Grace | 18 |
| Multiple targets | "up to N targets" is modelled by copying the effect once per target for destroy, exile, bounce, tap and blink; divided damage and other several-target effects are not split | none yet |
| Cards read at rules 50 (cards50.js) | Odric, Master Tactician: the attacking player chooses no blocks (not other blocks); Everybody Lives!: players don't gain hexproof; Mycosynth Lattice: the artifact type is seen by "is it an artifact" checks only; Killian and Esior: costs use the targets the caster gives, or the card's words; Multiversal Passage: the type and the 2 life aren't asked of a person; "you may cast" effects (Aminatou's Augury, Villainous Wealth, Tinybones, Plargg and Nassari) cast as they resolve; Quilled Greatwurm: combat damage to players only; Brisela is built from its printed characteristics; the engine picks for a person in Selective Obliteration, Kindred Summons, Phyrexian Obliterator, Archangel of Tithes' block tax and several "target player" choices; Phyrexian Vindicator, Doppelgang, Scheming Symmetry and Commit choose narrowly; Mesmeric Orb sees untap-step untaps only; Harsh Mentor and Runic Armasaur miss equip, crew, saddle and loyalty abilities | card fixes |
| Stickers and tickets | 123 | 47 Commander-legal Unfinity cards; they need sticker sheets, which a decklist doesn't hold | not simulated | 19 |
| Contraptions, assemble, crank | 701.45 | Unstable's silver-bordered cards, legal in no format the table offers | not applicable | 19 |
| Attractions, the rest (rules 48) | the deck builder doesn't show the Attraction deck; "whenever you roll to visit your Attractions" triggers ("Lifetime" Pass Holder) are unread | 19 |
| Casting keywords, the rest (rules 46) | prowl, freerunning and web-slinging are offered only when the full cost is out of reach (a person can't pick them otherwise); Scarlet Spider's "X is the returned creature's mana value"; assist from an opponent (only teammates are asked) | 20 |
| Approximations, after batch 18 | the AI pays Necropotence only in its second main phase (never at instant speed); a chain of more than 40 extra turns in a row is stopped (a simulator limit, logged); the round limit (30 rounds) itself is a simulator rule | 18 |

## Vanguard avatars not offered (rules 54)

Vanguard (ROADMAP 743, `vanguard.js`) offers the 31 avatars whose whole text the card reader reads and the engine plays
from the command zone; `tests/vanguard.mjs` checks that list. These 76 are left out until their reading is fixed (their
modifiers would work; their abilities would not). Random avatars ("chosen at random", MTGO's digital-only kind) need a
random card database pick saved in the replay, like Momir Basic.

| Avatar | Why it isn't offered |
|---|---|
| Akroma, Angel of Wrath Avatar | one line not read by the card reader |
| Arcanis, the Omnipotent Avatar | one line not read by the card reader |
| Arcbound Overseer Avatar | one line not read by the card reader |
| Ashling, the Extinguisher Avatar | "only once and only during your turn" isn't read |
| Ashnod | its trigger is read for permanents on the battlefield only |
| Birds of Paradise Avatar | the granted mana ability is read for permanents on the battlefield only |
| Bosh, Iron Golem Avatar | the sacrificed artifact's mana value isn't checked against X |
| Braids, Conjurer Adept Avatar | 3 of its lines not read by the card reader |
| Chronatog Avatar | "you skip your next turn" isn't read |
| Crovax | one line not read by the card reader |
| Dakkon Blackblade Avatar | one line not read by the card reader |
| Dauntless Escort Avatar | exalted given to creatures isn't counted by the engine |
| Diamond Faerie Avatar | its {S} cost needs snow mana |
| Eight-and-a-Half-Tails Avatar | one line not read by the card reader |
| Eladamri | one line not read by the card reader |
| Eladamri, Lord of Leaves Avatar | one line not read by the card reader |
| Elvish Champion Avatar | one line not read by the card reader |
| Enigma Sphinx Avatar | the artifact is chosen at random, the reading searches for one |
| Etched Oracle Avatar | one line not read by the card reader |
| Figure of Destiny Avatar | "fewer than X +1/+1 counters" isn't checked |
| Flametongue Kavu Avatar | the damage is a random number |
| Frenetic Efreet Avatar | one line not read by the card reader |
| Greven il-Vec | one line not read by the card reader |
| Haakon, Stromgald Scourge Avatar | 3 of its lines not read by the card reader |
| Heartwood Storyteller Avatar | the tax on opponents isn't read |
| Hermit Druid Avatar | one line not read by the card reader |
| Higure, the Still Wind Avatar | one line not read by the card reader |
| Ink-Eyes, Servant of Oni Avatar | 2 of its lines not read by the card reader |
| Jaya Ballard Avatar | one line not read by the card reader |
| Jhoira of the Ghitu Avatar | 2 of its lines not read by the card reader |
| Karn | one line not read by the card reader |
| Karona, False God Avatar | one line not read by the card reader |
| Kresh the Bloodbraided Avatar | one line not read by the card reader |
| Lyna | one line not read by the card reader |
| Lyzolda, the Blood Witch Avatar | 2 of its lines not read by the card reader |
| Maelstrom Archangel Avatar | one line not read by the card reader |
| Malfegor Avatar | 2 of its lines not read by the card reader |
| Maralen of the Mornsong Avatar | 2 of its lines not read by the card reader |
| Maro Avatar | tapping a creature as a cost isn't read |
| Master of the Wild Hunt Avatar | one line not read by the card reader |
| Mayael the Anima Avatar | one line not read by the card reader |
| Mirri | one line not read by the card reader |
| Mirri the Cursed Avatar | one line not read by the card reader |
| Mirror Entity Avatar | one line not read by the card reader |
| Mishra | one line not read by the card reader |
| Momir Vig, Simic Visionary Avatar | one line not read by the card reader |
| Morinfen Avatar | the life lost is one for each permanent, read as 1 |
| Multani | one line not read by the card reader |
| Murderous Redcap Avatar | one line not read by the card reader |
| Necropotence Avatar | "if it's not the first turn of the game" isn't read |
| Nekrataal Avatar | one line not read by the card reader |
| Oracle | one line not read by the card reader |
| Orcish Squatters Avatar | the mana is one {C} for each land, read as one {C} |
| Peacekeeper Avatar | one line not read by the card reader |
| Phage the Untouchable Avatar | 2 of its lines not read by the card reader |
| Platinum Angel Avatar | one line not read by the card reader |
| Prodigal Sorcerer Avatar | one line not read by the card reader |
| Raksha Golden Cub Avatar | "creatures you control get +0/+1" isn't read |
| Ral's Vanguard | 3 of its lines not read by the card reader |
| Reaper King Avatar | one line not read by the card reader |
| Sakashima the Impostor Avatar | one line not read by the card reader |
| Seshiro the Anointed Avatar | one line not read by the card reader |
| Sisay | the extra mana is read for permanents on the battlefield only |
| Sisters of Stone Death Avatar | one line not read by the card reader |
| Sliver Queen Avatar | one line not read by the card reader |
| Squee | one line not read by the card reader |
| Squee, Goblin Nabob Avatar | one line not read by the card reader |
| Starke | one line not read by the card reader |
| Stonehewer Giant Avatar | one line not read by the card reader |
| Stuffy Doll Avatar | one line not read by the card reader |
| Tawnos | one line not read by the card reader |
| Tradewind Rider Avatar | one line not read by the card reader |
| Two-Headed Giant of Foriys Avatar | one line not read by the card reader |
| Vampire Nocturnus Avatar | one line not read by the card reader |
| Viridian Zealot Avatar | the search for the sacrificed creature's name isn't read |
| Volrath | one line not read by the card reader |

## Out of scope

| Mechanic | Why |
|---|---|
| Mana burn | removed from the rules in 2010; the table plays current rules |
| Ongoing schemes (Archenemy) | the table offers Commander, constructed and limited formats, not Archenemy |
| Attractions, Contraptions, Stickers, Tickets | Un-set pieces; ROADMAP 708 and 714 keep them at the lowest priority |

## Found in Phase 7 (rules 65), not done

| What | Now |
|---|---|
| Dredge for a person | Never offered: the draw does not wait for an answer. The AI uses it |
| Devour | Chosen as the creature enters, as a trigger, not as a replacement; the AI eats only tokens |
| Clones | Copy only when cast (not when put onto the battlefield by an effect); added types (Phantasmal Image, Glasspool Mimic) are not kept |
| Loyalty abilities of 17 planeswalkers | At least one ability of each does nothing; most are ultimates and emblems |
| Voting between named choices (Expropriate), parley amounts (Selvala) | Read in part |
| Fatal Push | A creature above the limit can't be targeted (in print it can, with no effect) |
