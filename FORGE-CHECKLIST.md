# Forge checklist: F41 to F1142

Asked for on 2026-12-05 ("the next 1000 things that can be learned"). FORGE-STUDY.md has the designed ideas (F1 to F40).
This file is the long tail: every entry in Forge's own lists of effects, triggers, replacements, static abilities,
keywords, costs, AI settings, AI parts, game modes, data folders and card layouts, one line each, 1102 in all.

**Ideas only (Forge is GPL-3.0).** Only the names of the lists were read, as data, from github.com/Card-Forge/forge
(master, 2026-12-05); no code, card script, reminder text or profile value is copied. Each line says, in plain words,
what Forge handles; building it means our own design behind a new rules version.

**Every line is checked (2026-12-06).** Rules lines (effects, triggers, replacements, statics, keywords, costs) were
checked with card evidence: Forge's script for each of our 3,500 snapshot cards (all of them have one) says which of
these the card uses, and the line counts how many of those cards our reader fully reads. A card counts against a line
when any part of it is unread, so a low share points at the cards to look at, not always at the line itself. 104 lines
also carry a note written by hand, and the AI, mode, data and layout lines were checked against our code by hand.
The card cross-check is FORGE-CARDS.md and the AI study FORGE-AI.md. Verdicts are in tools/forge-checklist-checked.json.

Totals: checked card fixes 169, checked edges 11, checked gap 27, checked handled 408, checked out of scope 121, checked partly 110, checked rare gap 28, checked rare 228.

## Verdicts

| Verdict | Lines | Meaning |
|---|---|---|
| gap | 27 | real gaps with Commander-legal cards people play: worth items |
| rare gap | 28 | real gaps, but few cards and none or almost none in the 3,500 most played |
| partly | 110 | some of it is here (AI and modes mostly); the note says what is missing |
| edges | 11 | the mechanic is played; the audit names edge cases still unread |
| card fixes | 169 | the mechanic works on most cards; the note names the cards that are misread or partly read (tests/card-coverage.md) |
| rare | 228 | no card among the 3,500 most played uses it, so it is not verified either way |
| handled | 408 | here, verified by the played cards that use it or found in our code |
| out of scope | 121 | Un-sets, digital-only (Alchemy), Conspiracy drafts or Forge's own internals |

### Gap (27)

- F44 Effect: add phase: only 2 of 6 played cards using it are fully read; e.g. Moraug, Fury of Akoum (partial, #964), Full Throttle (partial, #1287), World at War (partial, #3237), All-Out Assault (partial, #3493)
- F50 Effect: animate: only 12 of 27 played cards using it are fully read; e.g. Destiny Spinner (incorrect, #1045), Tyrite Sanctum (partial, #1152), Karn, the Great Creator (incorrect, #2162), PuPu UFO (partial, #2298)
- F78 Effect: choose number: only 1 of 3 played cards using it are fully read; e.g. Wheel of Misfortune (partial, #1229), Expel the Interlopers (partial, #2786)
- F79 Effect: choose player: only 0 of 3 played cards using it are fully read; e.g. The Black Gate (partial, #1178), Xantcha, Sleeper Agent (partial, #3055), Gluntch, the Bestower (partial, #3093)
- F157 Effect: move counter: only 1 of 4 played cards using it are fully read; e.g. Forgotten Ancient (partial, #384), Resourceful Defense (incorrect, #1532), Diamond City (restriction, #3186)
- F158 Effect: multiple piles: 13 cards; Fact or Fiction (rank 695) is partly read: "separates those cards into two piles" is unread. Also Jace, Architect of Thought, Bend or Break, Phyrexian Portal
- F167 Effect: phases: only 3 of 7 played cards using it are fully read; e.g. March of Swirling Mist (incorrect, #1612), Galadriel's Dismissal (partial, #1622), Teferi, Master of Time (partial, #2118), Robe of Stars (partial, #3075)
- F192 Effect: repeat: only 1 of 7 played cards using it are fully read; e.g. Torment of Hailfire (partial, #623), Tainted Pact (partial, #895), Ad Nauseam (partial, #1354), Delina, Wild Mage (incorrect, #1742)
- F205 Effect: roll dice: only 2 of 7 played cards using it are fully read; e.g. Ancient Copper Dragon (partial, #619), Ancient Silver Dragon (partial, #1461), Ancient Brass Dragon (partial, #1767), Ancient Gold Dragon (partial, #2167)
- F258 Trigger on: attacker blocked: only 1 of 3 played cards using it are fully read; e.g. Grazilaxx, Illithid Scholar (partial, #2009), Anzrag, the Quake-Mole (partial, #2700)
- F555 Keyword: Casualty: rules 32 for instants and sorceries; casualty on creature spells is not handled
- F709 Keyword: Strive: read (fx.strive) but a spell takes one target, so the extra targets and cost never apply: Twinflame (rank 1248), Call the Coppercoats (rank 1655)
- F781 AI decision: hold land drop for main2 if unused: holding the land drop for the second main phase (information, Landfall timing) is not done
- F782 AI decision: hold land drop only if have other perms: holding the land drop for the second main phase (information, Landfall timing) is not done
- F811 AI decision: try to preserve buyback spells: buyback spells are valued like any spell; keeping them for the buyback cost is not planned
- F833 AI decision: chance to chain two damage spells: no two-spell chains outside combos (FORGE-AI A18)
- F839 AI decision: stripmine min lands in hand to activate: land destruction timing (Strip Mine, Wasteland: cut a colour, deny a land drop) is not planned
- F840 AI decision: stripmine min lands for no timing check: land destruction timing (Strip Mine, Wasteland: cut a colour, deny a land drop) is not planned
- F841 AI decision: stripmine min lands otb for no tempo check: land destruction timing (Strip Mine, Wasteland: cut a colour, deny a land drop) is not planned
- F842 AI decision: stripmine max lands to attempt manalocking: land destruction timing (Strip Mine, Wasteland: cut a colour, deny a land drop) is not planned
- F843 AI decision: stripmine high priority on skipped landdrop: land destruction timing (Strip Mine, Wasteland: cut a colour, deny a land drop) is not planned
- F967 AI part: ai card memory: no memory of revealed cards (FORGE-STUDY F38, ROADMAP 750)
- F987 AI part: mana denial: land destruction and mana denial are not planned (see stripmine)
- F988 AI part: mana sacrifice: land destruction and mana denial are not planned (see stripmine)
- F1060 AI part: storm solver: no storm count solver (FORGE-STUDY F17)
- F1110 Data: deckgendecks: decks generated from real lists (ROADMAP 747)
- F1137 Layout: omen: 48 Omen cards (Tarkir: Dragonstorm) are read as Adventures: after the Omen half is cast the card waits in exile to be cast again, instead of being shuffled into its owner's library (Marang River Regent, rank 3097)

### Rare gap (28)

- F64 Effect: camouflage: 1 card (Miles Morales // Ultimate Spider-Man); attackers hidden and blocks assigned at random are not simulated
- F277 Trigger on: championed: Champion keyword is not read at all; 12 cards (Lorwyn, Morningtide: Mistbind Clique, Changeling Hero), none in the snapshot
- F283 Trigger on: clashed: Clash is not read at all; 34 cards (Lorwyn block), none in the snapshot
- F288 Trigger on: collect evidence: audit 5 missing; no card in the snapshot (Murders at Karlov Manor)
- F315 Trigger on: evolved: evolve works; "whenever a creature you control evolves" is unread: 2 cards (Renegade Krasis, Watchful Radstag)
- F319 Trigger on: enlisted: enlist works; "whenever ~ enlists a creature" is unread: 1 Commander-legal card (Guardian of New Benalia)
- F324 Trigger on: faces dilemma: "whenever an opponent faces a villainous choice": 13 Doctor Who cards (The Dalek Emperor)
- F335 Trigger on: investigated: "whenever you investigate": 1 card (Erdwal Illuminator)
- F344 Trigger on: mentored: mentor works; "whenever a creature you control mentors": 1 card (Aegis of the Legion)
- F564 Keyword: Craft: audit 5 missing; no card in the snapshot (The Lost Caverns of Ixalan)
- F638 Keyword: Level up: audit 5 missing; no card in the snapshot (Rise of the Eldrazi)
- F659 Keyword: Offering: audit 5 missing; 8 cards (the Patrons, Kamigawa)
- F694 Keyword: Sneak: audit 5 missing; 1 card in the snapshot list of keywords
- F703 Keyword: Squad: audit 5 missing; no card in the snapshot (Warhammer 40,000)
- F711 Keyword: Surge: audit 5 missing; 4 cards mention it, none fully in the snapshot
- F741 Cost: collect evidence: as Trigger on: collect evidence
- F776 AI decision: default max planar die rolls per turn: Planechase here rolls the planar die once a turn for free; extra rolls paid with mana are not offered
- F777 AI decision: default min turn to roll planar die: Planechase here rolls the planar die once a turn for free; extra rolls paid with mana are not offered
- F778 AI decision: default planar die roll chance: Planechase here rolls the planar die once a turn for free; extra rolls paid with mana are not offered
- F780 AI decision: planar die roll hesitation chance: Planechase here rolls the planar die once a turn for free; extra rolls paid with mana are not offered
- F837 AI decision: use berserk aggressively: card-specific AI for one card; aihints.js is where it would go
- F865 AI decision: intuition alternative logic: card-specific AI for one card; aihints.js is where it would go
- F869 AI decision: mojhosto num lands to activate jhoira: the MoJhoSto mode (Momir, Jhoira and Stonehewer avatars) is not offered
- F1077 Mode: winston: Winston draft (two players, piles) is not offered
- F1097 Mode: planeswalker: a mode where each player starts with a planeswalker avatar is not offered
- F1100 Mode: archenemy rumble: every player an archenemy with schemes is not offered
- F1103 Mode: mo jho sto: MoJhoSto is not offered
- F1117 Data: geneticaidecks: decks tuned by AI self-play; learn.js learns per deck instead

### Partly (110)

- F784 AI decision: move equipment to better creatures: equip abilities are used; moving Equipment off a weak creature onto a better one is not weighed
- F785 AI decision: move equipment creature eval threshold: equip abilities are used; moving Equipment off a weak creature onto a better one is not weighed
- F786 AI decision: prioritize move equipment if useless: equip abilities are used; moving Equipment off a weak creature onto a better one is not weighed
- F787 AI decision: sac to reattach target eval threshold: equip abilities are used; moving Equipment off a weak creature onto a better one is not weighed
- F796 AI decision: try to hold combat tricks until block: checked by hand: see FORGE-AI.md
- F797 AI decision: chance to hold combat tricks until block: checked by hand: see FORGE-AI.md
- F808 AI decision: threshold token chump to save planeswalker: blocks protect our planeswalkers when lethal to them; separate token/nontoken chump thresholds are not knobs
- F809 AI decision: threshold nontoken chump to save planeswalker: blocks protect our planeswalkers when lethal to them; separate token/nontoken chump thresholds are not knobs
- F810 AI decision: chump to save planeswalker only on lethal: blocks protect our planeswalkers when lethal to them; separate token/nontoken chump thresholds are not knobs
- F812 AI decision: min spell cmc to counter: counterResponse/wantCountered; see FORGE-AI A6
- F813 AI decision: chance to counter cmc 1: counterResponse/wantCountered; see FORGE-AI A6
- F814 AI decision: chance to counter cmc 2: counterResponse/wantCountered; see FORGE-AI A6
- F815 AI decision: chance to counter cmc 3: counterResponse/wantCountered; see FORGE-AI A6
- F816 AI decision: always counter other counterspells: counterResponse/wantCountered; see FORGE-AI A6
- F817 AI decision: always counter damage spells: counterResponse/wantCountered; see FORGE-AI A6
- F818 AI decision: always counter cmc 0 mana making perms: counterResponse/wantCountered; see FORGE-AI A6
- F819 AI decision: always counter removal spells: counterResponse/wantCountered; see FORGE-AI A6
- F820 AI decision: always counter pump spells: counterResponse/wantCountered; see FORGE-AI A6
- F821 AI decision: always counter auras: counterResponse/wantCountered; see FORGE-AI A6
- F822 AI decision: always counter spells from named cards: counterResponse/wantCountered; see FORGE-AI A6
- F823 AI decision: chance to copy own spell while on stack: copyResponse copies valuable spells; no chance knob
- F824 AI decision: always copy spell if cmc diff: copyResponse copies valuable spells; no chance knob
- F825 AI decision: actively destroy arts and nonaura enchs: threat ranking (threatRank, lethalKey) picks the creature that makes a lethal attack; no unblockable-specific rule
- F826 AI decision: actively destroy immediately unblockable: threat ranking (threatRank, lethalKey) picks the creature that makes a lethal attack; no unblockable-specific rule
- F827 AI decision: actively protect vs curse auras: threat ranking (threatRank, lethalKey) picks the creature that makes a lethal attack; no unblockable-specific rule
- F828 AI decision: destroy immediately unblockable threshold: threat ranking (threatRank, lethalKey) picks the creature that makes a lethal attack; no unblockable-specific rule
- F829 AI decision: destroy immediately unblockable only in dngr: threat ranking (threatRank, lethalKey) picks the creature that makes a lethal attack; no unblockable-specific rule
- F830 AI decision: destroy immediately unblockable life in dngr: threat ranking (threatRank, lethalKey) picks the creature that makes a lethal attack; no unblockable-specific rule
- F836 AI decision: priority reduction for storm spells: storm counts in combos and effectValue; no minimum-count knob
- F838 AI decision: min count for storm spells: storm counts in combos and effectValue; no minimum-count knob
- F844 AI decision: token generation ability chance: token makers are valued; timing (second main, when attacked) is not (FORGE-AI A8)
- F845 AI decision: token generation always if from planeswalker: blocks protect our planeswalkers when lethal to them; separate token/nontoken chump thresholds are not knobs
- F859 AI decision: conservative energy payment only in combat: energy is spent when an ability needs it; no keep-for-defence knob
- F860 AI decision: conservative energy payment only defensively: energy is spent when an ability needs it; no keep-for-defence knob
- F861 AI decision: bounce all to hand creat eval diff: mass bounce is valued by effectValue; no per-side value threshold
- F862 AI decision: bounce all elsewhere creat eval diff: mass bounce is valued by effectValue; no per-side value threshold
- F863 AI decision: bounce all to hand noncreat eval diff: mass bounce is valued by effectValue; no per-side value threshold
- F864 AI decision: bounce all elsewhere noncreat eval diff: mass bounce is valued by effectValue; no per-side value threshold
- F871 AI decision: mojhosto chance to use jhoira copy instant: copyResponse copies valuable spells; no chance knob
- F874 AI decision: flash enable advanced logic: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not
- F875 AI decision: flash chance to obey ambushai: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not
- F876 AI decision: flash chance to cast due to etb effects: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not
- F877 AI decision: flash chance to cast for etb before main1: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not
- F878 AI decision: flash chance to respond to stack with etb: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not
- F879 AI decision: flash chance to cast as valuable blocker: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not
- F880 AI decision: flash use buff auras as combat tricks: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not
- F881 AI decision: flash buff aura chance to cast early: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not
- F882 AI decision: flash buff aura chance cast at eot: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not
- F883 AI decision: flash buff aura chance to respond to stack: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not
- F884 AI decision: blink reload planeswalker chance: blocks protect our planeswalkers when lethal to them; separate token/nontoken chump thresholds are not knobs
- F885 AI decision: blink reload planeswalker max loyalty: blocks protect our planeswalkers when lethal to them; separate token/nontoken chump thresholds are not knobs
- F886 AI decision: blink reload planeswalker loyalty diff: blocks protect our planeswalkers when lethal to them; separate token/nontoken chump thresholds are not knobs
- F897 AI decision: sideboarding planeswalker eq creature: blocks protect our planeswalkers when lethal to them; separate token/nontoken chump thresholds are not knobs
- F898 AI decision: flat mc max candidates: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F899 AI decision: flat mc rollouts per candidate: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F900 AI decision: flat mc max playout plays: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F901 AI decision: flat mc combo playout plays: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F902 AI decision: flat mc decision budget ms: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F903 AI decision: flat mc turn budget ms: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F904 AI decision: flat mc heuristic bonus: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F905 AI decision: flat mc consider holding: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F906 AI decision: flat mc hold mana weight: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F907 AI decision: flat mc risk weight: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F908 AI decision: flat mc override majority: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F909 AI decision: flat mc enabled: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F910 AI decision: flat mc extra rounds: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F911 AI decision: flat mc pruning: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F912 AI decision: flat mc category hold: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F913 AI decision: flat mc adaptive playout: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F914 AI decision: flat mc target variants: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F915 AI decision: flat mc strategic weight: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F916 AI decision: flat mc discovery: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F917 AI decision: flat mc extra candidates: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F918 AI decision: flat mc broad discovery: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F920 AI decision: flat mc opponent lookahead: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F921 AI decision: flat mc opponent responses: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F922 AI decision: flat mc deck plan: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F923 AI decision: flat mc mulligan: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F924 AI decision: flat mc land choice: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F925 AI decision: land planner: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F926 AI decision: flat mc reactive: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn
- F936 AI reason: wait for combat: timing waits exist for counterspells, tricks and flash; not as recorded reasons (FORGE-AI A23)
- F937 AI reason: wait for end of turn: timing waits exist for counterspells, tricks and flash; not as recorded reasons (FORGE-AI A23)
- F938 AI reason: stack not empty: timing waits exist for counterspells, tricks and flash; not as recorded reasons (FORGE-AI A23)
- F939 AI reason: another time: timing waits exist for counterspells, tricks and flash; not as recorded reasons (FORGE-AI A23)
- F956 AI reason: bad etb effects: scoreCast avoids some self-harm (legend rule, dying 0-toughness) case by case
- F957 AI reason: curse effects: scoreCast avoids some self-harm (legend rule, dying 0-toughness) case by case
- F958 AI reason: would become zero toughness creature: scoreCast avoids some self-harm (legend rule, dying 0-toughness) case by case
- F959 AI reason: would destroy legend: scoreCast avoids some self-harm (legend rule, dying 0-toughness) case by case
- F960 AI reason: would destroy world enchantment: scoreCast avoids some self-harm (legend rule, dying 0-toughness) case by case
- F961 AI reason: would be recast: scoreCast avoids some self-harm (legend rule, dying 0-toughness) case by case
- F1023 AI part: flat monte carlo picker: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16)
- F1024 AI part: flat monte carlo stats: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16)
- F1027 AI part: game copier: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16)
- F1028 AI part: game simulator: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16)
- F1032 AI part: hidden info shuffler: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16)
- F1052 AI part: sim audit: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16)
- F1053 AI part: simulation controller: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16)
- F1055 AI part: spell ability choice copier: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16)
- F1056 AI part: spell ability choices iterator: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16)
- F1057 AI part: spell ability picker: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16)
- F1071 AI part: veto log: Agent.refused (FORGE-AI A23)
- F1072 AI part: will replay: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16)
- F1079 Mode: tournament: brackets.js plays AI tournaments; no person-entered tournament mode
- F1080 Mode: commander gauntlet: the gauntlet uses Commander decks
- F1081 Mode: rogue commander: campaign.js has a rogue-like run
- F1106 Data: blockdata: sets.js; no block or theme-draft data
- F1113 Data: editions: the bundled set list; per-set booster slots are ROADMAP 748
- F1120 Data: lists: presets.js and cEDH lists
- F1124 Data: rogue: campaign.js

### Edges (11)

- F54 Effect: assimilate: rules 42; cards assimilated from exiled or revealed cards (Borg Cube, Gift of Perfection) and Assimilate the Wounded's per-opponent targets unread
- F239 Effect: villainous choice: rules 42; unread options (This Is How It Ends) and The Valeyard's extra choice
- F540 Keyword: Assist: rules 46; outside teams no one is asked; Huddle Up's two draws read as one
- F544 Keyword: Banding: rules 36; "bands with other" not read
- F579 Keyword: Disturb: rules 34; an Aura back face (Catlike Curiosity) is not tested
- F605 Keyword: Firebending: rules 35; "Firebending X" unread
- F620 Keyword: Harmonize: rules 34; with {X} in the cost only the fixed part is lowered
- F643 Keyword: Mayhem: rules 34; mayhem without a cost (Oscorp Industries) not handled
- F680 Keyword: Recover: rules 34; recover with a life cost (Garza's Assassin) unread
- F689 Keyword: Saddle: rules 35; "isn't saddled" and "a creature that saddled it" (The Gitrog, Calamity) unread
- F736 Cost: behold: rules 42; behold-and-exile (the Champions), behold on enter and several creatures unread

The 926 lines that are card fixes, rare, handled or out of scope are listed in the tables below with their note.

## Effects (what a spell or ability does)

Forge has one effect per kind of action. Check each against resolve.js / registry.js and add any kind no card of ours can do yet.

| # | Item | Our status |
|---|---|---|
| F41 | Effect: abandon | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F42 | Effect: activate ability | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F43 | Effect: add or remove counter | **checked: rare**: no card among the 3,500 most played uses it; 9 Commander-legal cards do |
| F44 | Effect: add phase | **checked: gap**: only 2 of 6 played cards using it are fully read; e.g. Moraug, Fury of Akoum (partial, #964), Full Throttle (partial, #1287), World at War (partial, #3237), All-Out Assault (partial, #3493) |
| F45 | Effect: add turn | **checked: card fixes**: 7 of 9 played cards using it are fully read; not yet: Final Fortune (partial, #1522), Teferi, Master of Time (partial, #2118) |
| F46 | Effect: advance crank | **checked: out of scope**: Contraptions (Unstable); UNSUPPORTED_MECHANICS.md, item 708 |
| F47 | Effect: airbend | **checked: card fixes**: 1 misread, 2 partly read of 4 snapshot cards |
| F48 | Effect: alter attribute | **checked: card fixes**: 3 of 6 played cards using it are fully read; not yet: Case of the Locked Hothouse (partial, #1554), Emeritus of Woe // Demonic Tutor (incorrect, #2677), Case of the Ransacked Lab (partial, #2904) |
| F49 | Effect: amass | **checked: handled**: 4 of 4 played cards using it are fully read |
| F50 | Effect: animate | **checked: gap**: only 12 of 27 played cards using it are fully read; e.g. Destiny Spinner (incorrect, #1045), Tyrite Sanctum (partial, #1152), Karn, the Great Creator (incorrect, #2162), PuPu UFO (partial, #2298) |
| F51 | Effect: animate all | **checked: handled**: 8 of 9 played cards using it are fully read |
| F52 | Effect: attach | **checked: card fixes**: 10 of 14 played cards using it are fully read; not yet: The Aetherspark (restriction, #1791), Bloodthirsty Blade (restriction, #2234), Thornbite Staff (partial, #2632), Mjölnir, Storm Hammer (partial, #3267) |
| F53 | Effect: assemble contraption | **checked: out of scope**: Contraptions (Unstable) |
| F54 | Effect: assimilate | **checked: edges**: rules 42; cards assimilated from exiled or revealed cards (Borg Cube, Gift of Perfection) and Assimilate the Wounded's per-opponent targets unread |
| F55 | Effect: assign group | **checked: rare**: no card among the 3,500 most played uses it; 5 Commander-legal cards do |
| F56 | Effect: balance | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F57 | Effect: become monarch | **checked: card fixes**: 5 of 9 played cards using it are fully read; not yet: Court of Garenbrig (incorrect, #2330), Court of Ire (partial, #3330), Court of Vantress (partial, #3341), Court of Locthwain (partial, #3465) |
| F58 | Effect: becomes blocked | **checked: rare**: no card among the 3,500 most played uses it; 5 Commander-legal cards do |
| F59 | Effect: bid life | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F60 | Effect: blight | **checked: rare**: no card among the 3,500 most played uses it; 4 Commander-legal cards do |
| F61 | Effect: block | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F62 | Effect: bond | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F63 | Effect: branch | **checked: handled**: 7 of 7 played cards using it are fully read |
| F64 | Effect: camouflage | **checked: rare gap**: 1 card (Miles Morales // Ultimate Spider-Man); attackers hidden and blocks assigned at random are not simulated |
| F65 | Effect: change combatants | **checked: handled**: removing from combat is read (Maze of Ith, 506.4); changing what a creature attacks has no card in the snapshot |
| F66 | Effect: change speed | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F67 | Effect: change targets | **checked: handled**: 6 of 7 played cards using it are fully read |
| F68 | Effect: change text | **checked: rare**: no card among the 3,500 most played uses it; 6 Commander-legal cards do |
| F69 | Effect: change x | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Unbound Flourishing (partial, #2581) |
| F70 | Effect: change zone | **checked: card fixes**: 421 of 517 played cards using it are fully read; not yet: Fabled Passage (partial, #34), Animate Dead (partial, #217), Reality Shift (partial, #281), Finale of Devastation (partial, #292) |
| F71 | Effect: change zone all | **checked: card fixes**: 38 of 52 played cards using it are fully read; not yet: Midnight Clock (partial, #657), Hedge Shredder (partial, #1282), Endurance (incorrect, #1338), Valakut Exploration (incorrect, #1583) |
| F72 | Effect: chaos ensues | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F73 | Effect: charm | **checked: handled**: 101 of 118 played cards using it are fully read |
| F74 | Effect: choose card | **checked: card fixes**: 8 of 15 played cards using it are fully read; not yet: Sylvan Library (partial, #256), Dauthi Voidwalker (incorrect, #391), Mount Doom (restriction, #1212), Eladamri, Korvecdal (restriction, #2043) |
| F75 | Effect: choose color | **checked: card fixes**: 2 of 3 played cards using it are fully read; not yet: Skrelv, Defector Mite (incorrect, #1118) |
| F76 | Effect: choose direction | **checked: rare**: no card among the 3,500 most played uses it; 4 Commander-legal cards do |
| F77 | Effect: choose even odd | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F78 | Effect: choose number | **checked: gap**: only 1 of 3 played cards using it are fully read; e.g. Wheel of Misfortune (partial, #1229), Expel the Interlopers (partial, #2786) |
| F79 | Effect: choose player | **checked: gap**: only 0 of 3 played cards using it are fully read; e.g. The Black Gate (partial, #1178), Xantcha, Sleeper Agent (partial, #3055), Gluntch, the Bestower (partial, #3093) |
| F80 | Effect: choose sector | **checked: out of scope**: Space sculptor (Unfinity) |
| F81 | Effect: choose source | **checked: handled**: 1 of 1 played cards using it are fully read |
| F82 | Effect: choose type | **checked: handled**: 9 of 10 played cards using it are fully read |
| F83 | Effect: claim the prize | **checked: out of scope**: Unfinity Attractions; 2 Commander-legal cards |
| F84 | Effect: clash | **checked: rare**: no card among the 3,500 most played uses it; 13 Commander-legal cards do |
| F85 | Effect: class level up | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F86 | Effect: cleanup | **checked: out of scope**: Forge's own internal step (clears what an ability remembered); the partly read cards using it (Animate Dead, Necromancy) are partial for other reasons |
| F87 | Effect: cloak | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F88 | Effect: clone | **checked: card fixes**: 5 of 9 played cards using it are fully read; not yet: The Mycosynth Gardens (partial, #844), Likeness Looter (restriction, #2079), Gogo, Mysterious Mime (partial, #2461), Court of Vantress (partial, #3341) |
| F89 | Effect: connive | **checked: handled**: 2 of 2 played cards using it are fully read |
| F90 | Effect: copy permanent | **checked: card fixes**: 47 of 57 played cards using it are fully read; not yet: Springheart Nantuko (incorrect, #702), Kambal, Profiteering Mayor (partial, #1181), Twinflame (unhandled, #1248), For the Common Good (partial, #1918) |
| F91 | Effect: copy spell ability | **checked: card fixes**: 20 of 28 played cards using it are fully read; not yet: Plumb the Forbidden (partial, #1134), Illusionist's Bracers (partial, #1643), Twinning Staff (partial, #1682), Jin-Gitaxias, Progress Tyrant (partial, #1733) |
| F92 | Effect: control spell | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Commandeer (partial, #1834) |
| F93 | Effect: control player | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Emrakul, the Promised End (partial, #1825) |
| F94 | Effect: counter | **checked: card fixes**: 43 of 51 played cards using it are fully read; not yet: Tibalt's Trickery (partial, #594), Stubborn Denial (partial, #1526), Kozilek, the Great Distortion (incorrect, #1560), Jin-Gitaxias, Progress Tyrant (partial, #1733) |
| F95 | Effect: damage all | **checked: handled**: 15 of 17 played cards using it are fully read |
| F96 | Effect: deal damage | **checked: handled**: 112 of 131 played cards using it are fully read |
| F97 | Effect: detain | **checked: rare**: no card among the 3,500 most played uses it; 11 Commander-legal cards do |
| F98 | Effect: day time | **checked: rare**: no card among the 3,500 most played uses it; 13 Commander-legal cards do |
| F99 | Effect: debuff | **checked: handled**: losing keywords and abilities is read (effects.js, layers.js) |
| F100 | Effect: delayed trigger | **checked: card fixes**: 7 of 9 played cards using it are fully read; not yet: Thunderclap Drake (partial, #2187), Nine-Lives Familiar (partial, #2320) |
| F101 | Effect: destroy | **checked: handled**: 84 of 97 played cards using it are fully read |
| F102 | Effect: destroy all | **checked: card fixes**: 24 of 29 played cards using it are fully read; not yet: Culling Ritual (partial, #592), Steel Hellkite (restriction, #1193), Blast Zone (partial, #1665), Liliana, Death's Majesty (partial, #2072) |
| F103 | Effect: dig | **checked: card fixes**: 56 of 86 played cards using it are fully read; not yet: Thassa's Oracle (partial, #456), Birgi, God of Storytelling // Harnfel, Horn of Bounty (partial, #498), Growing Rites of Itlimoc // Itlimoc, Cradle of the Sun (partial, #577), Loot, Exuberant Explorer (partial, #843) |
| F104 | Effect: dig multiple | **checked: handled**: look at the top N, some to hand and the rest elsewhere is read (effects.js) |
| F105 | Effect: dig until | **checked: card fixes**: 11 of 14 played cards using it are fully read; not yet: Etali, Primal Conqueror // Etali, Primal Sickness (partial, #809), Consuming Aberration (partial, #1609), Improvisation Capstone (partial, #2273) |
| F106 | Effect: discard | **checked: handled**: 25 of 29 played cards using it are fully read |
| F107 | Effect: discover | **checked: card fixes**: 4 of 6 snapshot cards fully read |
| F108 | Effect: drain mana | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F109 | Effect: draft | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F110 | Effect: draw | **checked: handled**: 320 of 356 played cards using it are fully read |
| F111 | Effect: each damage | **checked: rare**: no card among the 3,500 most played uses it; 6 Commander-legal cards do |
| F112 | Effect: earthbend | **checked: card fixes**: 4 of 8 snapshot cards fully read |
| F113 | Effect: effect | **checked: card fixes**: 48 of 65 played cards using it are fully read; not yet: Inkshield (partial, #785), Archway of Innovation (partial, #918), Hunter's Insight (incorrect, #1067), Chainer, Nightmare Adept (partial, #1635) |
| F114 | Effect: empower | **checked: rare**: no card among the 3,500 most played uses it; 23 Commander-legal cards do |
| F115 | Effect: encode | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F116 | Effect: end combat phase | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F117 | Effect: end turn | **checked: handled**: 1 of 1 played cards using it are fully read |
| F118 | Effect: endure | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Warden of the Grove (partial, #2169) |
| F119 | Effect: exchange life | **checked: rare**: no card among the 3,500 most played uses it; 7 Commander-legal cards do |
| F120 | Effect: exchange life variant | **checked: handled**: 2 of 2 played cards using it are fully read |
| F121 | Effect: exchange control | **checked: handled**: 2 of 2 played cards using it are fully read |
| F122 | Effect: exchange control variant | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F123 | Effect: exchange power | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F124 | Effect: exchange zone | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F125 | Effect: exchange text box | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F126 | Effect: explore | **checked: rare**: no card among the 3,500 most played uses it; 36 Commander-legal cards do |
| F127 | Effect: fight | **checked: card fixes**: 13 of 18 snapshot cards fully read |
| F128 | Effect: flip coin | **checked: card fixes**: 0 of 2 played cards using it are fully read; not yet: Invert Polarity (incorrect, #2270), The Gold Saucer (partial, #3260) |
| F129 | Effect: flip onto battlefield | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F130 | Effect: fog | **checked: card fixes**: 3 of 4 played cards using it are fully read; not yet: Constant Mists (partial, #2344) |
| F131 | Effect: gain control | **checked: card fixes**: 8 of 12 played cards using it are fully read; not yet: Thieving Skydiver (restriction, #2424), Captivating Vampire (partial, #2475), Flayer of Loyalties (partial, #3208), Dihada, Binder of Wills (partial, #3475) |
| F132 | Effect: gain control variant | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Homeward Path (partial, #1180) |
| F133 | Effect: gain life | **checked: handled**: 83 of 87 played cards using it are fully read |
| F134 | Effect: gain ownership | **checked: out of scope**: ante and Conspiracy cards; no card in the snapshot |
| F135 | Effect: game drawn | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F136 | Effect: generic choice | **checked: card fixes**: 4 of 7 played cards using it are fully read; not yet: Seize the Spotlight (partial, #1755), Abundance (partial, #1950), Pemmin's Aura (partial, #2630) |
| F137 | Effect: goad | **checked: card fixes**: 9 of 16 snapshot cards fully read |
| F138 | Effect: haunt | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F139 | Effect: heal damage | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F140 | Effect: heist | **checked: out of scope**: digital-only (Alchemy) |
| F141 | Effect: investigate | **checked: card fixes**: 2 of 3 snapshot cards fully read |
| F142 | Effect: intensify | **checked: out of scope**: digital-only (Alchemy) |
| F143 | Effect: immediate trigger | **checked: card fixes**: 5 of 8 played cards using it are fully read; not yet: Guide of Souls (incorrect, #1445), Inti, Seneschal of the Sun (incorrect, #1938), Grist, the Hunger Tide (partial, #2048) |
| F144 | Effect: incubate | **checked: rare**: no card among the 3,500 most played uses it; 22 Commander-legal cards do |
| F145 | Effect: learn | **checked: rare**: no card among the 3,500 most played uses it; 8 Commander-legal cards do |
| F146 | Effect: look at | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F147 | Effect: lose life | **checked: handled**: 69 of 81 played cards using it are fully read |
| F148 | Effect: lose perpetual | **checked: out of scope**: digital-only (Alchemy) |
| F149 | Effect: loses game | **checked: handled**: 1 of 1 played cards using it are fully read |
| F150 | Effect: make card | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F151 | Effect: mana | **checked: handled**: 624 of 709 played cards using it are fully read |
| F152 | Effect: mana reflected | **checked: card fixes**: 12 of 17 played cards using it are fully read; not yet: Plaza of Heroes (restriction, #460), Incubation Druid (incorrect, #638), Extraplanar Lens (partial, #1684), Vorinclex, Voice of Hunger (restriction, #1761) |
| F153 | Effect: manifest | **checked: handled**: 1 of 1 played cards using it are fully read |
| F154 | Effect: manifest dread | **checked: rare**: no card among the 3,500 most played uses it; 24 Commander-legal cards do |
| F155 | Effect: meld | **checked: card fixes**: 1 of 2 played cards using it are fully read; not yet: Hanweir Battlements (partial, #3255) |
| F156 | Effect: mill | **checked: card fixes**: 56 of 77 snapshot cards fully read |
| F157 | Effect: move counter | **checked: gap**: only 1 of 4 played cards using it are fully read; e.g. Forgotten Ancient (partial, #384), Resourceful Defense (incorrect, #1532), Diamond City (restriction, #3186) |
| F158 | Effect: multiple piles | **checked: gap**: 13 cards; Fact or Fiction (rank 695) is partly read: "separates those cards into two piles" is unread. Also Jace, Architect of Thought, Bend or Break, Phyrexian Portal |
| F159 | Effect: multiply counter | **checked: handled**: "double the number of +1/+1 counters" is read (effects.js) |
| F160 | Effect: must block | **checked: rare**: no card among the 3,500 most played uses it; 19 Commander-legal cards do |
| F161 | Effect: mutate | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F162 | Effect: name card | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Demonic Consultation (partial, #922) |
| F163 | Effect: open attraction | **checked: rare**: no card among the 3,500 most played uses it; 17 Commander-legal cards do |
| F164 | Effect: peek and reveal | **checked: card fixes**: 8 of 13 played cards using it are fully read; not yet: Fact or Fiction (partial, #695), Mishra's Bauble (partial, #1098), Selvala, Explorer Returned (partial, #2088), Gathering Stone (restriction, #3016) |
| F165 | Effect: permanent creature | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Rottenmouth Viper (partial, #3107) |
| F166 | Effect: permanent noncreature | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F167 | Effect: phases | **checked: gap**: only 3 of 7 played cards using it are fully read; e.g. March of Swirling Mist (incorrect, #1612), Galadriel's Dismissal (partial, #1622), Teferi, Master of Time (partial, #2118), Robe of Stars (partial, #3075) |
| F168 | Effect: planeswalk | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F169 | Effect: play | **checked: card fixes**: 6 of 9 played cards using it are fully read; not yet: Conduit of Worlds (restriction, #566), Torrential Gearhulk (partial, #2674), Emet-Selch of the Third Seat (partial, #2914) |
| F170 | Effect: play land variant | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F171 | Effect: poison | **checked: card fixes**: 5 of 6 played cards using it are fully read; not yet: Etali, Primal Conqueror // Etali, Primal Sickness (partial, #809) |
| F172 | Effect: prevent damage | **checked: handled**: 1 of 1 played cards using it are fully read |
| F173 | Effect: proliferate | **checked: handled**: 22 of 25 played cards using it are fully read |
| F174 | Effect: protection | **checked: card fixes**: 6 of 9 snapshot cards fully read |
| F175 | Effect: protection all | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F176 | Effect: pump | **checked: card fixes**: 89 of 119 played cards using it are fully read; not yet: Dawn's Truce (partial, #353), Plaza of Heroes (restriction, #460), Veyran, Voice of Duality (partial, #729), Chatterfang, Squirrel General (partial, #1063) |
| F177 | Effect: pump all | **checked: handled**: 46 of 54 played cards using it are fully read |
| F178 | Effect: put counter | **checked: card fixes**: 147 of 185 played cards using it are fully read; not yet: The Great Henge (partial, #225), Forgotten Ancient (partial, #384), Incubation Druid (incorrect, #638), Midnight Clock (partial, #657) |
| F179 | Effect: put counter all | **checked: handled**: 31 of 35 played cards using it are fully read |
| F180 | Effect: put sticker | **checked: out of scope**: Stickers (Unfinity); UNSUPPORTED_MECHANICS.md, item 714 |
| F181 | Effect: radiation | **checked: rare**: no card among the 3,500 most played uses it; 12 Commander-legal cards do |
| F182 | Effect: recruit | **checked: handled**: 1 of 1 played cards using it are fully read |
| F183 | Effect: rearrange top of library | **checked: handled**: "look at the top N, put them back in any order" is read as scry-like (effects.js); Growing Rites of Itlimoc's "bottom in any order" is a card fix |
| F184 | Effect: regenerate | **checked: handled**: 11 of 11 played cards using it are fully read |
| F185 | Effect: regeneration | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F186 | Effect: remove counter | **checked: card fixes**: 2 of 3 played cards using it are fully read; not yet: Arixmethes, Slumbering Isle (partial, #2052) |
| F187 | Effect: remove counter all | **checked: rare**: no card among the 3,500 most played uses it; 9 Commander-legal cards do |
| F188 | Effect: remove from combat | **checked: handled**: 1 of 1 played cards using it are fully read |
| F189 | Effect: remove from game | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F190 | Effect: remove from match | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F191 | Effect: reorder zone | **checked: out of scope**: graveyard order (old cards); no card in the snapshot |
| F192 | Effect: repeat | **checked: gap**: only 1 of 7 played cards using it are fully read; e.g. Torment of Hailfire (partial, #623), Tainted Pact (partial, #895), Ad Nauseam (partial, #1354), Delina, Wild Mage (incorrect, #1742) |
| F193 | Effect: repeat each | **checked: handled**: 19 of 22 played cards using it are fully read |
| F194 | Effect: replace counter | **checked: handled**: 13 of 14 played cards using it are fully read |
| F195 | Effect: replace effect | **checked: card fixes**: 22 of 26 played cards using it are fully read; not yet: Tekuthal, Inquiry Dominus (partial, #1158), Ojer Axonil, Deepest Might // Temple of Power (partial, #1534), Twinning Staff (partial, #1682), Fated Firepower (partial, #2797) |
| F196 | Effect: replace mana | **checked: handled**: 3 of 3 played cards using it are fully read |
| F197 | Effect: replace damage | **checked: handled**: 2 of 2 played cards using it are fully read |
| F198 | Effect: replace token | **checked: handled**: 14 of 16 played cards using it are fully read |
| F199 | Effect: replace split damage | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F200 | Effect: restart game | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F201 | Effect: reveal | **checked: card fixes**: 1 of 2 played cards using it are fully read; not yet: Urza's Bauble (partial, #2807) |
| F202 | Effect: reveal hand | **checked: card fixes**: 1 of 2 played cards using it are fully read; not yet: Silent-Blade Oni (partial, #2961) |
| F203 | Effect: reverse turn order | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F204 | Effect: ring tempts you | **checked: handled**: 5 of 5 played cards using it are fully read |
| F205 | Effect: roll dice | **checked: gap**: only 2 of 7 played cards using it are fully read; e.g. Ancient Copper Dragon (partial, #619), Ancient Silver Dragon (partial, #1461), Ancient Brass Dragon (partial, #1767), Ancient Gold Dragon (partial, #2167) |
| F206 | Effect: roll planar dice | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F207 | Effect: run chaos | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F208 | Effect: sacrifice | **checked: card fixes**: 43 of 56 played cards using it are fully read; not yet: Victimize (partial, #125), Braids, Arisen Nightmare (partial, #294), Underworld Breach (partial, #383), Portal to Phyrexia (partial, #1060) |
| F209 | Effect: sacrifice all | **checked: card fixes**: 2 of 3 played cards using it are fully read; not yet: Grafted Exoskeleton (partial, #2306) |
| F210 | Effect: scry | **checked: handled**: 35 of 38 played cards using it are fully read |
| F211 | Effect: seek | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F212 | Effect: set in motion | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F213 | Effect: set life | **checked: card fixes**: 1 of 2 played cards using it are fully read; not yet: The Endstone (partial, #3099) |
| F214 | Effect: set state | **checked: card fixes**: 9 of 15 played cards using it are fully read; not yet: Growing Rites of Itlimoc // Itlimoc, Cradle of the Sun (partial, #577), Etali, Primal Conqueror // Etali, Primal Sickness (partial, #809), Ojer Axonil, Deepest Might // Temple of Power (partial, #1534), Ojer Kaslem, Deepest Growth // Temple of Cultivation (partial, #2059) |
| F215 | Effect: shuffle | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Urza, Lord High Artificer (partial, #790) |
| F216 | Effect: skip phase | **checked: rare**: no card among the 3,500 most played uses it; 12 Commander-legal cards do |
| F217 | Effect: skip turn | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F218 | Effect: store s var | **checked: rare**: no card among the 3,500 most played uses it; 14 Commander-legal cards do |
| F219 | Effect: subgame | **checked: out of scope**: Shahrazad; listed in UNSUPPORTED_MECHANICS.md (F9) |
| F220 | Effect: surveil | **checked: handled**: 19 of 21 played cards using it are fully read |
| F221 | Effect: switch block | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F222 | Effect: take initiative | **checked: handled**: 1 of 1 played cards using it are fully read |
| F223 | Effect: bookkeeping | **checked: out of scope**: Forge's own internal effect |
| F224 | Effect: end of turn | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F225 | Effect: nothing | **checked: rare**: no card among the 3,500 most played uses it; 7 Commander-legal cards do |
| F226 | Effect: target only | **checked: card fixes**: 18 of 29 played cards using it are fully read; not yet: Nesting Grounds (incorrect, #556), Ram Through (partial, #1080), Carpet of Flowers (incorrect, #1352), Avatar's Wrath (incorrect, #1470) |
| F227 | Effect: tap | **checked: handled**: 314 of 337 played cards using it are fully read |
| F228 | Effect: tap all | **checked: handled**: 1 of 1 played cards using it are fully read |
| F229 | Effect: tap or untap | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Derevi, Empyrial Tactician (partial, #2975) |
| F230 | Effect: tap or untap all | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F231 | Effect: time travel | **checked: rare**: no card among the 3,500 most played uses it; 5 Commander-legal cards do |
| F232 | Effect: token | **checked: handled**: 262 of 299 played cards using it are fully read |
| F233 | Effect: two piles | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Liliana of the Veil (partial, #3000) |
| F234 | Effect: unattach | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F235 | Effect: unlock door | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F236 | Effect: untap | **checked: handled**: 46 of 49 played cards using it are fully read |
| F237 | Effect: untap all | **checked: card fixes**: 14 of 17 played cards using it are fully read; not yet: Karlach, Fury of Avernus (partial, #1062), Overpowering Attack (partial, #2028), Anzrag, the Quake-Mole (partial, #2700) |
| F238 | Effect: venture | **checked: rare**: no card among the 3,500 most played uses it; 31 Commander-legal cards do |
| F239 | Effect: villainous choice | **checked: edges**: rules 42; unread options (This Is How It Ends) and The Valeyard's extra choice |
| F240 | Effect: vote | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Expropriate (partial, #2505) |
| F241 | Effect: wins game | **checked: handled**: 11 of 11 played cards using it are fully read |
| F242 | Effect: blank line | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F243 | Effect: damage resolve | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F244 | Effect: change zone resolve | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F245 | Effect: companion choose | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F246 | Effect: internal legendary rule | **checked: handled**: Forge's internal step; our legend rule is a state-based action |
| F247 | Effect: internal ignore effect | **checked: out of scope**: Forge's own internal effect |
| F248 | Effect: internal radiation | **checked: handled**: rad counters are played (effects.js, resolve.js) |
| F249 | Effect: api type | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |

## Triggers (events abilities wait for)

Check each event against triggers.js watchers; an event we never raise can't trigger anything.

| # | Item | Our status |
|---|---|---|
| F250 | Trigger on: abandoned | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F251 | Trigger on: ability cast | **checked: card fixes**: 3 of 4 played cards using it are fully read; not yet: Illusionist's Bracers (partial, #1643) |
| F252 | Trigger on: ability resolves | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F253 | Trigger on: ability triggered | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Firebender Ascension (partial, #2492) |
| F254 | Trigger on: adapt | **checked: card fixes**: 1 misread of 3 snapshot cards |
| F255 | Trigger on: airbend | **checked: card fixes**: as Effect: airbend |
| F256 | Trigger on: always | **checked: card fixes**: 1 of 2 played cards using it are fully read; not yet: Endrek Sahr, Master Breeder (partial, #3205) |
| F257 | Trigger on: attached | **checked: rare**: no card among the 3,500 most played uses it; 9 Commander-legal cards do |
| F258 | Trigger on: attacker blocked | **checked: gap**: only 1 of 3 played cards using it are fully read; e.g. Grazilaxx, Illithid Scholar (partial, #2009), Anzrag, the Quake-Mole (partial, #2700) |
| F259 | Trigger on: attacker blocked once | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F260 | Trigger on: attacker blocked by creature | **checked: rare**: no card among the 3,500 most played uses it; 63 Commander-legal cards do |
| F261 | Trigger on: attackers declared | **checked: card fixes**: 20 of 27 played cards using it are fully read; not yet: Karlach, Fury of Avernus (partial, #1062), Guide of Souls (incorrect, #1445), Inti, Seneschal of the Sun (incorrect, #1938), Rev, Tithe Extractor (partial, #2267) |
| F262 | Trigger on: attackers declared one target | **checked: card fixes**: 4 of 5 played cards using it are fully read; not yet: Akiri, Fearless Voyager (partial, #2071) |
| F263 | Trigger on: attacker unblocked | **checked: rare**: no card among the 3,500 most played uses it; 36 Commander-legal cards do |
| F264 | Trigger on: attacker unblocked once | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Coveted Jewel (partial, #1254) |
| F265 | Trigger on: attacks | **checked: card fixes**: 97 of 122 played cards using it are fully read; not yet: Six (partial, #591), Hedge Shredder (partial, #1282), Phelia, Exuberant Shepherd (incorrect, #1568), Delina, Wild Mage (incorrect, #1742) |
| F266 | Trigger on: become monarch | **checked: rare**: no card among the 3,500 most played uses it; 4 Commander-legal cards do |
| F267 | Trigger on: become monstrous | **checked: rare**: no card among the 3,500 most played uses it; 19 Commander-legal cards do |
| F268 | Trigger on: become renowned | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F269 | Trigger on: becomes crewed | **checked: rare**: no card among the 3,500 most played uses it; 4 Commander-legal cards do |
| F270 | Trigger on: becomes plotted | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F271 | Trigger on: becomes saddled | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F272 | Trigger on: becomes target | **checked: card fixes**: 4 of 5 played cards using it are fully read; not yet: Tectonic Giant (partial, #3146) |
| F273 | Trigger on: becomes target once | **checked: rare**: no card among the 3,500 most played uses it; 4 Commander-legal cards do |
| F274 | Trigger on: blockers declared | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F275 | Trigger on: blocks | **checked: handled**: 4 of 4 played cards using it are fully read |
| F276 | Trigger on: case solved | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F277 | Trigger on: championed | **checked: rare gap**: Champion keyword is not read at all; 12 cards (Lorwyn, Morningtide: Mistbind Clique, Changeling Hero), none in the snapshot |
| F278 | Trigger on: changes controller | **checked: rare**: no card among the 3,500 most played uses it; 6 Commander-legal cards do |
| F279 | Trigger on: changes zone | **checked: card fixes**: 584 of 690 played cards using it are fully read; not yet: Animate Dead (partial, #217), The Great Henge (partial, #225), Guardian Project (incorrect, #316), Thassa's Oracle (partial, #456) |
| F280 | Trigger on: changes zone all | **checked: card fixes**: 18 of 24 played cards using it are fully read; not yet: Kambal, Profiteering Mayor (partial, #1181), Hedge Shredder (partial, #1282), The Skullspore Nexus (partial, #1657), Colossal Grave-Reaver (partial, #1822) |
| F281 | Trigger on: chaos ensues | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F282 | Trigger on: claim prize | **checked: out of scope**: Unfinity Attractions |
| F283 | Trigger on: clashed | **checked: rare gap**: Clash is not read at all; 34 cards (Lorwyn block), none in the snapshot |
| F284 | Trigger on: class level gained | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F285 | Trigger on: commit crime | **checked: handled**: 4 of 4 played cards using it are fully read |
| F286 | Trigger on: connives | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F287 | Trigger on: conjure all | **checked: out of scope**: digital-only (Alchemy) |
| F288 | Trigger on: collect evidence | **checked: rare gap**: audit 5 missing; no card in the snapshot (Murders at Karlov Manor) |
| F289 | Trigger on: counter added | **checked: card fixes**: 1 of 2 played cards using it are fully read; not yet: Midnight Clock (partial, #657) |
| F290 | Trigger on: counter added once | **checked: handled**: 8 of 8 played cards using it are fully read |
| F291 | Trigger on: counter player added all | **checked: handled**: 2 of 2 played cards using it are fully read |
| F292 | Trigger on: counter type added all | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F293 | Trigger on: counter added all | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F294 | Trigger on: countered | **checked: handled**: 1 of 1 played cards using it are fully read |
| F295 | Trigger on: counter removed | **checked: rare**: no card among the 3,500 most played uses it; 11 Commander-legal cards do |
| F296 | Trigger on: counter removed once | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F297 | Trigger on: crank contraption | **checked: out of scope**: Contraptions (Unstable) |
| F298 | Trigger on: crewed | **checked: rare**: no card among the 3,500 most played uses it; 5 Commander-legal cards do |
| F299 | Trigger on: cycled | **checked: handled**: 6 of 6 played cards using it are fully read |
| F300 | Trigger on: damage all | **checked: handled**: 1 of 1 played cards using it are fully read |
| F301 | Trigger on: damage dealt once | **checked: handled**: 3 of 3 played cards using it are fully read |
| F302 | Trigger on: damage done | **checked: card fixes**: 86 of 108 played cards using it are fully read; not yet: Ancient Copper Dragon (partial, #619), Etali, Primal Conqueror // Etali, Primal Sickness (partial, #809), Sword of Hearth and Home (partial, #909), Mikaeus, the Unhallowed (partial, #1318) |
| F303 | Trigger on: damage done once | **checked: handled**: 25 of 29 played cards using it are fully read |
| F304 | Trigger on: damage done once by controller | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F305 | Trigger on: damage prevented once | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Selfless Squire (partial, #2509) |
| F306 | Trigger on: day time changes | **checked: rare**: no card among the 3,500 most played uses it; 10 Commander-legal cards do |
| F307 | Trigger on: destroyed | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F308 | Trigger on: devoured | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F309 | Trigger on: discarded | **checked: card fixes**: 14 of 17 played cards using it are fully read; not yet: Necropotence (partial, #520), Currency Converter (partial, #2295), Tinybones, Bauble Burglar (restriction, #2547) |
| F310 | Trigger on: discarded all | **checked: card fixes**: 1 of 2 played cards using it are fully read; not yet: Inti, Seneschal of the Sun (incorrect, #1938) |
| F311 | Trigger on: discover | **checked: card fixes**: as Effect: discover |
| F312 | Trigger on: drawn | **checked: handled**: 31 of 33 played cards using it are fully read |
| F313 | Trigger on: dungeon completed | **checked: rare**: no card among the 3,500 most played uses it; 4 Commander-legal cards do |
| F314 | Trigger on: earthbend | **checked: card fixes**: as Effect: earthbend |
| F315 | Trigger on: evolved | **checked: rare gap**: evolve works; "whenever a creature you control evolves" is unread: 2 cards (Renegade Krasis, Watchful Radstag) |
| F316 | Trigger on: excess damage | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F317 | Trigger on: excess damage all | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F318 | Trigger on: elemental bend | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F319 | Trigger on: enlisted | **checked: rare gap**: enlist works; "whenever ~ enlists a creature" is unread: 1 Commander-legal card (Guardian of New Benalia) |
| F320 | Trigger on: exerted | **checked: rare**: no card among the 3,500 most played uses it; 5 Commander-legal cards do |
| F321 | Trigger on: exiled | **checked: handled**: 1 of 1 played cards using it are fully read |
| F322 | Trigger on: exploited | **checked: handled**: "when ~ exploits a creature" is read (effects.js) |
| F323 | Trigger on: explores | **checked: rare**: no card among the 3,500 most played uses it; 5 Commander-legal cards do |
| F324 | Trigger on: faces dilemma | **checked: rare gap**: "whenever an opponent faces a villainous choice": 13 Doctor Who cards (The Dalek Emperor) |
| F325 | Trigger on: fight | **checked: card fixes**: as Effect: fight |
| F326 | Trigger on: fight once | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F327 | Trigger on: firebend | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F328 | Trigger on: flipped coin | **checked: rare**: no card among the 3,500 most played uses it; 6 Commander-legal cards do |
| F329 | Trigger on: flipped coin once | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F330 | Trigger on: forage | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F331 | Trigger on: foretell | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F332 | Trigger on: fully unlock | **checked: handled**: 1 of 1 played cards using it are fully read |
| F333 | Trigger on: give gift | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F334 | Trigger on: immediate | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F335 | Trigger on: investigated | **checked: rare gap**: "whenever you investigate": 1 card (Erdwal Illuminator) |
| F336 | Trigger on: land played | **checked: card fixes**: 3 of 6 played cards using it are fully read; not yet: Prosper, Tome-Bound (partial, #2163), The Endstone (partial, #3099), Serra Paragon (partial, #3334) |
| F337 | Trigger on: life gained | **checked: handled**: 18 of 18 played cards using it are fully read |
| F338 | Trigger on: life lost | **checked: handled**: 6 of 6 played cards using it are fully read |
| F339 | Trigger on: life lost all | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Emet-Selch of the Third Seat (partial, #2914) |
| F340 | Trigger on: loses game | **checked: rare**: no card among the 3,500 most played uses it; 7 Commander-legal cards do |
| F341 | Trigger on: mana added | **checked: handled**: 1 of 1 played cards using it are fully read |
| F342 | Trigger on: mana expend | **checked: rare**: no card among the 3,500 most played uses it; 12 Commander-legal cards do |
| F343 | Trigger on: manifest dread | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F344 | Trigger on: mentored | **checked: rare gap**: mentor works; "whenever a creature you control mentors": 1 card (Aegis of the Legion) |
| F345 | Trigger on: milled | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F346 | Trigger on: milled once | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Zellix, Sanity Flayer (partial, #3068) |
| F347 | Trigger on: milled all | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F348 | Trigger on: mutates | **checked: rare**: no card among the 3,500 most played uses it; 32 Commander-legal cards do |
| F349 | Trigger on: new game | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F350 | Trigger on: pay cumulative upkeep | **checked: rare**: no card among the 3,500 most played uses it; 4 Commander-legal cards do |
| F351 | Trigger on: pay echo | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F352 | Trigger on: pay life | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F353 | Trigger on: phase | **checked: card fixes**: 179 of 239 played cards using it are fully read; not yet: Sylvan Library (partial, #256), Braids, Arisen Nightmare (partial, #294), Underworld Breach (partial, #383), Forgotten Ancient (partial, #384) |
| F354 | Trigger on: phase in | **checked: rare**: no card among the 3,500 most played uses it; 4 Commander-legal cards do |
| F355 | Trigger on: phase out | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F356 | Trigger on: phase out all | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F357 | Trigger on: planar dice | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F358 | Trigger on: planeswalked from | **checked: handled**: Planechase's "when you planeswalk away from" is in planar.js |
| F359 | Trigger on: planeswalked to | **checked: handled**: Planechase's "when you planeswalk to" is in planar.js |
| F360 | Trigger on: proliferate | **checked: handled**: 1 of 1 played cards using it are fully read |
| F361 | Trigger on: ring tempts you | **checked: handled**: 3 of 3 played cards using it are fully read |
| F362 | Trigger on: rolled die | **checked: rare**: no card among the 3,500 most played uses it; 12 Commander-legal cards do |
| F363 | Trigger on: rolled die once | **checked: rare**: no card among the 3,500 most played uses it; 7 Commander-legal cards do |
| F364 | Trigger on: room entered | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F365 | Trigger on: saddled | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F366 | Trigger on: sacrificed | **checked: handled**: 15 of 15 played cards using it are fully read |
| F367 | Trigger on: sacrificed once | **checked: handled**: 1 of 1 played cards using it are fully read |
| F368 | Trigger on: scry | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Planetarium of Wan Shi Tong (partial, #3216) |
| F369 | Trigger on: searched library | **checked: handled**: 2 of 2 played cards using it are fully read |
| F370 | Trigger on: seek all | **checked: out of scope**: digital-only (Alchemy) |
| F371 | Trigger on: set in motion | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F372 | Trigger on: shuffled | **checked: rare**: no card among the 3,500 most played uses it; 4 Commander-legal cards do |
| F373 | Trigger on: specializes | **checked: out of scope**: digital-only (Alchemy) |
| F374 | Trigger on: spell ability cast | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Unbound Flourishing (partial, #2581) |
| F375 | Trigger on: spell ability copy | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F376 | Trigger on: spell cast | **checked: card fixes**: 161 of 200 played cards using it are fully read; not yet: Forgotten Ancient (partial, #384), Birgi, God of Storytelling // Harnfel, Horn of Bounty (partial, #498), K'rrik, Son of Yawgmoth (partial, #1066), Plumb the Forbidden (partial, #1134) |
| F377 | Trigger on: spell cast or copy | **checked: card fixes**: 4 of 6 played cards using it are fully read; not yet: Veyran, Voice of Duality (partial, #729), Professor Onyx (partial, #2407) |
| F378 | Trigger on: spell copy | **checked: rare**: no card among the 3,500 most played uses it; 6 Commander-legal cards do |
| F379 | Trigger on: stationed | **checked: handled**: Station is read and played (effects.js, engine.js); a trigger on being stationed has no card in the snapshot |
| F380 | Trigger on: sticker placed | **checked: out of scope**: Stickers (Unfinity) |
| F381 | Trigger on: surveil | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Planetarium of Wan Shi Tong (partial, #3216) |
| F382 | Trigger on: takes initiative | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F383 | Trigger on: tap all | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F384 | Trigger on: taps | **checked: handled**: 4 of 4 played cards using it are fully read |
| F385 | Trigger on: taps for mana | **checked: card fixes**: 19 of 23 played cards using it are fully read; not yet: Nissa, Who Shakes the World (partial, #1683), Extraplanar Lens (partial, #1684), Vorinclex, Voice of Hunger (restriction, #1761), Roxanne, Starfall Savant (partial, #3221) |
| F386 | Trigger on: token created | **checked: handled**: 2 of 2 played cards using it are fully read |
| F387 | Trigger on: token created once | **checked: handled**: 1 of 1 played cards using it are fully read |
| F388 | Trigger on: trains | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F389 | Trigger on: transformed | **checked: rare**: no card among the 3,500 most played uses it; 28 Commander-legal cards do |
| F390 | Trigger on: turn begin | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Planetarium of Wan Shi Tong (partial, #3216) |
| F391 | Trigger on: turn face up | **checked: rare**: no card among the 3,500 most played uses it; 121 Commander-legal cards do |
| F392 | Trigger on: unattached | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Grafted Exoskeleton (partial, #2306) |
| F393 | Trigger on: unlock door | **checked: handled**: 4 of 4 played cards using it are fully read |
| F394 | Trigger on: untap all | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F395 | Trigger on: untaps | **checked: handled**: 3 of 3 played cards using it are fully read |
| F396 | Trigger on: visit attraction | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F397 | Trigger on: vote | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F398 | Trigger on: waterbend | **checked: card fixes**: 1 misread, 1 partly read of 3 snapshot cards |
| F399 | Trigger on: trigger type | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |

## Replacement effects (events that can be changed)

Check each event type against replacements.js (rules 14).

| # | Item | Our status |
|---|---|---|
| F400 | Replace: add counter | **checked: handled**: 13 of 14 played cards using it are fully read |
| F401 | Replace: assemble contraption | **checked: out of scope**: Contraptions (Unstable) |
| F402 | Replace: assign deal damage | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F403 | Replace: attached | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F404 | Replace: begin phase | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Necropotence (partial, #520) |
| F405 | Replace: begin turn | **checked: handled**: 1 of 1 played cards using it are fully read |
| F406 | Replace: cascade | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F407 | Replace: connive | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F408 | Replace: counter | **checked: handled**: 22 of 24 played cards using it are fully read |
| F409 | Replace: copy spell | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Twinning Staff (partial, #1682) |
| F410 | Replace: create token | **checked: handled**: 14 of 16 played cards using it are fully read |
| F411 | Replace: damage done | **checked: handled**: 22 of 24 played cards using it are fully read |
| F412 | Replace: dealt damage | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F413 | Replace: declare blocker | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F414 | Replace: destroy | **checked: rare**: no card among the 3,500 most played uses it; 6 Commander-legal cards do |
| F415 | Replace: draw | **checked: card fixes**: 5 of 8 played cards using it are fully read; not yet: Abundance (partial, #1950), Underrealm Lich (partial, #3019), Out of the Tombs (restriction, #3438) |
| F416 | Replace: draw cards | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F417 | Replace: explore | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F418 | Replace: gain life | **checked: handled**: 7 of 7 played cards using it are fully read |
| F419 | Replace: game loss | **checked: handled**: 1 of 1 played cards using it are fully read |
| F420 | Replace: game win | **checked: handled**: 1 of 1 played cards using it are fully read |
| F421 | Replace: learn | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F422 | Replace: life reduced | **checked: handled**: 1 of 1 played cards using it are fully read |
| F423 | Replace: lose mana | **checked: rare**: no card among the 3,500 most played uses it; 5 Commander-legal cards do |
| F424 | Replace: mill | **checked: card fixes**: as Effect: mill |
| F425 | Replace: moved | **checked: handled**: 322 of 353 played cards using it are fully read |
| F426 | Replace: pay life | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F427 | Replace: planar dice result | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F428 | Replace: planeswalk | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F429 | Replace: produce mana | **checked: handled**: 3 of 3 played cards using it are fully read |
| F430 | Replace: proliferate | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Tekuthal, Inquiry Dominus (partial, #1158) |
| F431 | Replace: remove counter | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F432 | Replace: roll dice | **checked: rare**: no card among the 3,500 most played uses it; 4 Commander-legal cards do |
| F433 | Replace: roll planar dice | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F434 | Replace: scry | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F435 | Replace: set in motion | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F436 | Replace: tap | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F437 | Replace: transform | **checked: card fixes**: 17 of 32 snapshot cards fully read |
| F438 | Replace: turn face up | **checked: handled**: 1 of 1 played cards using it are fully read |
| F439 | Replace: untap | **checked: card fixes**: 5 of 6 played cards using it are fully read; not yet: Dance of the Dead (partial, #2291) |
| F440 | Replace: replacement type | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |

## Static abilities (rules that are always on)

Check each against forbids.js, layers.js, mana.js and combat.js.

| # | Item | Our status |
|---|---|---|
| F441 | Static: continuous | **checked: card fixes**: 400 of 501 played cards using it are fully read; not yet: Animate Dead (partial, #217), Bolas's Citadel (partial, #274), Underworld Breach (partial, #383), Maskwood Nexus (partial, #487) |
| F442 | Static: cant attack unless | **checked: handled**: 7 of 7 played cards using it are fully read |
| F443 | Static: cant block unless | **checked: handled**: 1 of 1 played cards using it are fully read |
| F444 | Static: optional attack cost | **checked: handled**: 1 of 1 played cards using it are fully read |
| F445 | Static: optional cost | **checked: card fixes**: 0 of 2 played cards using it are fully read; not yet: Defiler of Vigor (partial, #1649), Spirit Water Revival (incorrect, #3314) |
| F446 | Static: alternative cost | **checked: handled**: 22 of 25 played cards using it are fully read |
| F447 | Static: cant be cast | **checked: handled**: 17 of 18 played cards using it are fully read |
| F448 | Static: cant be activated | **checked: card fixes**: 6 of 8 played cards using it are fully read; not yet: Drana and Linvala (partial, #1947), Karn, the Great Creator (incorrect, #2162) |
| F449 | Static: cant play land | **checked: rare**: no card among the 3,500 most played uses it; 10 Commander-legal cards do |
| F450 | Static: disable triggers | **checked: card fixes**: 1 of 2 played cards using it are fully read; not yet: Nowhere to Run (restriction, #2898) |
| F451 | Static: panharmonicon | **checked: handled**: 18 of 20 played cards using it are fully read |
| F452 | Static: must target | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F453 | Static: cant attack | **checked: card fixes**: 8 of 11 played cards using it are fully read; not yet: The Aetherspark (restriction, #1791), Stormtide Leviathan (restriction, #2921), Xantcha, Sleeper Agent (partial, #3055) |
| F454 | Static: can attack defender | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Weathered Sentinels (partial, #2805) |
| F455 | Static: cant block | **checked: handled**: 8 of 9 played cards using it are fully read |
| F456 | Static: cant block by | **checked: handled**: 23 of 24 played cards using it are fully read |
| F457 | Static: can attack if haste | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F458 | Static: can block if reach | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F459 | Static: can block if shadow | **checked: rare**: no card among the 3,500 most played uses it; 4 Commander-legal cards do |
| F460 | Static: min max blocker | **checked: handled**: 3 of 3 played cards using it are fully read |
| F461 | Static: block tapped | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F462 | Static: attack vigilance | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F463 | Static: must attack | **checked: card fixes**: 4 of 5 played cards using it are fully read; not yet: Xantcha, Sleeper Agent (partial, #3055) |
| F464 | Static: player must attack | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F465 | Static: must block | **checked: rare**: no card among the 3,500 most played uses it; 8 Commander-legal cards do |
| F466 | Static: assign combat damage as unblocked | **checked: handled**: 1 of 1 played cards using it are fully read |
| F467 | Static: combat damage toughness | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Assault Formation (partial, #2536) |
| F468 | Static: combat damage negate power | **checked: handled**: done in 1.97.0 (rules 55, ROADMAP 755): Game.dmgPower; Doran, Arcades, Assault Formation and the rest |
| F469 | Static: colorless damage source | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F470 | Static: no cleanup damage | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F471 | Static: block restrict | **checked: handled**: 1 of 1 played cards using it are fully read |
| F472 | Static: cant gain life | **checked: card fixes**: 5 of 6 played cards using it are fully read; not yet: The Lord of Pain (partial, #2523) |
| F473 | Static: cant lose life | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F474 | Static: cant change life | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F475 | Static: cant pay life | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F476 | Static: raise cost | **checked: card fixes**: 7 of 9 played cards using it are fully read; not yet: March of Swirling Mist (incorrect, #1612), Aven Interrupter (partial, #1934) |
| F477 | Static: reduce cost | **checked: card fixes**: 77 of 105 played cards using it are fully read; not yet: The Great Henge (partial, #225), Training Grounds (restriction, #1028), Ugin, the Ineffable (partial, #1092), The Darkness Crystal (partial, #1111) |
| F478 | Static: set cost | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F479 | Static: ignore hexproof | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Nowhere to Run (restriction, #2898) |
| F480 | Static: ignore shroud | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F481 | Static: attack restrict | **checked: card fixes**: 2 of 4 played cards using it are fully read; not yet: The Eternal Wanderer (partial, #1795), Mirri, Weatherlight Duelist (restriction, #2682) |
| F482 | Static: assign no combat damage | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F483 | Static: can adapt | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F484 | Static: cant be copied | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F485 | Static: cant be beamed up | **checked: out of scope**: Beam me up (Star Trek Secret Lair cards); the keyword itself is a rare gap: 11 cards |
| F486 | Static: cant be suspected | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F487 | Static: cant become monarch | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F488 | Static: cant gain control | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F489 | Static: cant attach | **checked: rare**: no card among the 3,500 most played uses it; 7 Commander-legal cards do |
| F490 | Static: cant crew | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F491 | Static: cant draw | **checked: handled**: 1 of 1 played cards using it are fully read |
| F492 | Static: draw from bottom | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F493 | Static: cant discard | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F494 | Static: cant exile | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F495 | Static: cant phase in | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F496 | Static: cant phase out | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F497 | Static: cant prevent damage | **checked: card fixes**: 3 of 4 played cards using it are fully read; not yet: Questing Beast (partial, #2668) |
| F498 | Static: cant put counter | **checked: rare**: no card among the 3,500 most played uses it; 7 Commander-legal cards do |
| F499 | Static: cant regenerate | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F500 | Static: cant sacrifice | **checked: handled**: 1 of 1 played cards using it are fully read |
| F501 | Static: cant target | **checked: rare**: no card among the 3,500 most played uses it; 28 Commander-legal cards do |
| F502 | Static: cant transform | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F503 | Static: cant venture | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F504 | Static: cant change day time | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F505 | Static: activate ability as if haste | **checked: handled**: 2 of 2 played cards using it are fully read |
| F506 | Static: cast with flash | **checked: card fixes**: 10 of 14 played cards using it are fully read; not yet: Forge Anew (partial, #1206), Timely Ward (partial, #1764), Teferi, Master of Time (partial, #2118), Gandalf the White (partial, #2695) |
| F507 | Static: ignore landwalk | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F508 | Static: ignore legend rule | **checked: card fixes**: 1 of 2 played cards using it are fully read; not yet: Mirror Box (partial, #1711) |
| F509 | Static: ignore planeswalker zero loyalty rule | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F510 | Static: max counter | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F511 | Static: infect damage | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F512 | Static: wither damage | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F513 | Static: flip coin mod | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F514 | Static: flip coin doubler | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F515 | Static: plot zone | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F516 | Static: foretell any turn | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F517 | Static: num loyalty act | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Oath of Teferi (partial, #2543) |
| F518 | Static: activations | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Birgi, God of Storytelling // Harnfel, Horn of Bounty (partial, #498) |
| F519 | Static: devotion | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F520 | Static: gain life radiation | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F521 | Static: surveil num | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F522 | Static: tap power value | **checked: rare**: no card among the 3,500 most played uses it; 8 Commander-legal cards do |
| F523 | Static: unspent mana | **checked: handled**: 3 of 3 played cards using it are fully read |
| F524 | Static: mana burn | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F525 | Static: mana convert | **checked: handled**: 3 of 3 played cards using it are fully read |
| F526 | Static: untap other player | **checked: handled**: 7 of 8 played cards using it are fully read |
| F527 | Static: turn reversed | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F528 | Static: phase reversed | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F529 | Static: attack requirement | **checked: rare**: no card among the 3,500 most played uses it; 4 Commander-legal cards do |
| F530 | Static: counters remain | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F531 | Static: mana restriction | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |

## Keywords and named mechanics

Status from COMPLETE_MECHANICS_AUDIT.md where the audit lists it; otherwise a text check. Any "no trace" keyword goes into the audit.

| # | Item | Our status |
|---|---|---|
| F532 | Keyword: Absorb | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F533 | Keyword: Affinity | **checked: card fixes**: 4 of 5 played cards using it are fully read; not yet: Mycosynth Golem (partial, #3285) |
| F534 | Keyword: Afflict | **checked: card fixes**: 1 of 2 played cards using it are fully read; not yet: Lost Monarch of Ifnir (incorrect, #3026) |
| F535 | Keyword: Afterlife | **checked: rare**: no card among the 3,500 most played uses it; 11 Commander-legal cards do |
| F536 | Keyword: Aftermath | **checked: handled**: 2 of 2 played cards using it are fully read |
| F537 | Keyword: Amplify | **checked: rare**: no card among the 3,500 most played uses it; 9 Commander-legal cards do |
| F538 | Keyword: Annihilator | **checked: handled**: 7 of 8 played cards using it are fully read |
| F539 | Keyword: Ascend | **checked: handled**: 7 of 7 played cards using it are fully read |
| F540 | Keyword: Assist | **checked: edges**: rules 46; outside teams no one is asked; Huddle Up's two draws read as one |
| F541 | Keyword: Aura swap | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F542 | Keyword: Awaken | **checked: rare**: no card among the 3,500 most played uses it; 15 Commander-legal cards do |
| F543 | Keyword: Backup | **checked: handled**: 1 of 1 played cards using it are fully read |
| F544 | Keyword: Banding | **checked: edges**: rules 36; "bands with other" not read |
| F545 | Keyword: Bands with other | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F546 | Keyword: Bargain | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Beseech the Mirror (partial, #863) |
| F547 | Keyword: Battle cry | **checked: handled**: 1 of 1 played cards using it are fully read |
| F548 | Keyword: Beam me up | **checked: rare**: no card among the 3,500 most played uses it; 10 Commander-legal cards do |
| F549 | Keyword: Bestow | **checked: card fixes**: 1 misread, 1 partly read of 3 snapshot cards |
| F550 | Keyword: Blitz | **checked: handled**: 1 of 1 played cards using it are fully read |
| F551 | Keyword: Bloodthirst | **checked: rare**: no card among the 3,500 most played uses it; 23 Commander-legal cards do |
| F552 | Keyword: Bushido | **checked: rare**: no card among the 3,500 most played uses it; 36 Commander-legal cards do |
| F553 | Keyword: Buyback | **checked: card fixes**: 1 of 2 played cards using it are fully read; not yet: Constant Mists (partial, #2344) |
| F554 | Keyword: Cascade | **checked: card fixes**: 3 of 4 played cards using it are fully read; not yet: Call Forth the Tempest (partial, #1788) |
| F555 | Keyword: Casualty | **checked: gap**: rules 32 for instants and sorceries; casualty on creature spells is not handled |
| F556 | Keyword: Champion | **checked: rare**: no card among the 3,500 most played uses it; 12 Commander-legal cards do |
| F557 | Keyword: Changeling | **checked: handled**: 11 of 12 played cards using it are fully read |
| F558 | Keyword: Choose a Background | **checked: card fixes**: 4 of 7 played cards using it are fully read; not yet: Karlach, Fury of Avernus (partial, #1062), Zellix, Sanity Flayer (partial, #3068), Abdel Adrian, Gorion's Ward (incorrect, #3070) |
| F559 | Keyword: Cipher | **checked: handled**: 1 of 1 played cards using it are fully read |
| F560 | Keyword: Companion | **checked: card fixes**: 1 of 2 played cards using it are fully read; not yet: Zirda, the Dawnwaker (restriction, #3370) |
| F561 | Keyword: Compleated | **checked: handled**: 1 of 1 played cards using it are fully read |
| F562 | Keyword: Conspire | **checked: rare**: no card among the 3,500 most played uses it; 11 Commander-legal cards do |
| F563 | Keyword: Convoke | **checked: handled**: 10 of 11 played cards using it are fully read |
| F564 | Keyword: Craft | **checked: rare gap**: audit 5 missing; no card in the snapshot (The Lost Caverns of Ixalan) |
| F565 | Keyword: Crew | **checked: card fixes**: 9 of 13 snapshot cards fully read |
| F566 | Keyword: Cumulative upkeep | **checked: handled**: 2 of 2 played cards using it are fully read |
| F567 | Keyword: Cycling | **checked: handled**: 49 of 49 played cards using it are fully read |
| F568 | Keyword: Dash | **checked: handled**: 1 of 1 played cards using it are fully read |
| F569 | Keyword: Daybound | **checked: rare**: no card among the 3,500 most played uses it; 35 Commander-legal cards do |
| F570 | Keyword: Deathtouch | **checked: handled**: 34 of 36 played cards using it are fully read |
| F571 | Keyword: Decayed | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F572 | Keyword: Defender | **checked: handled**: 17 of 18 played cards using it are fully read |
| F573 | Keyword: Delve | **checked: handled**: 3 of 3 played cards using it are fully read |
| F574 | Keyword: Demonstrate | **checked: rare**: no card among the 3,500 most played uses it; 6 Commander-legal cards do |
| F575 | Keyword: Dethrone | **checked: handled**: 2 of 2 played cards using it are fully read |
| F576 | Keyword: Devour | **checked: handled**: 1 of 1 played cards using it are fully read |
| F577 | Keyword: Devoid | **checked: handled**: 7 of 7 played cards using it are fully read |
| F578 | Keyword: Disguise | **checked: rare**: no card among the 3,500 most played uses it; 43 Commander-legal cards do |
| F579 | Keyword: Disturb | **checked: edges**: rules 34; an Aura back face (Catlike Curiosity) is not tested |
| F580 | Keyword: Doctor's companion | **checked: rare**: no card among the 3,500 most played uses it; 27 Commander-legal cards do |
| F581 | Keyword: Double agenda | **checked: out of scope**: Conspiracy drafts, which the game doesn't have |
| F582 | Keyword: Double Strike | **checked: handled**: 9 of 10 played cards using it are fully read |
| F583 | Keyword: Double team | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F584 | Keyword: Dredge | **checked: handled**: 4 of 4 played cards using it are fully read |
| F585 | Keyword: Echo | **checked: handled**: 2 of 2 played cards using it are fully read |
| F586 | Keyword: Embalm | **checked: rare**: no card among the 3,500 most played uses it; 15 Commander-legal cards do |
| F587 | Keyword: Emerge | **checked: rare**: no card among the 3,500 most played uses it; 15 Commander-legal cards do |
| F588 | Keyword: Enchant | **checked: handled**: 58 of 66 played cards using it are fully read |
| F589 | Keyword: Encore | **checked: handled**: 3 of 3 played cards using it are fully read |
| F590 | Keyword: Enlist | **checked: rare**: no card among the 3,500 most played uses it; 12 Commander-legal cards do |
| F591 | Keyword: Entwine | **checked: handled**: 2 of 2 played cards using it are fully read |
| F592 | Keyword: Epic | **checked: rare**: no card among the 3,500 most played uses it; 5 Commander-legal cards do |
| F593 | Keyword: Equip | **checked: handled**: 72 of 84 played cards using it are fully read |
| F594 | Keyword: Escape | **checked: handled**: 2 of 2 played cards using it are fully read |
| F595 | Keyword: Escalate | **checked: card fixes**: 0 of 2 played cards using it are fully read; not yet: Collective Resistance (unhandled, #749), Collective Effort (unhandled, #3192) |
| F596 | Keyword: Eternalize | **checked: card fixes**: 1 of 2 played cards using it are fully read; not yet: Fanatic of Rhonas (incorrect, #401) |
| F597 | Keyword: Evoke | **checked: handled**: 6 of 7 played cards using it are fully read |
| F598 | Keyword: Evolve | **checked: handled**: 4 of 4 played cards using it are fully read |
| F599 | Keyword: Exalted | **checked: handled**: 2 of 2 played cards using it are fully read |
| F600 | Keyword: Exploit | **checked: handled**: 1 of 1 played cards using it are fully read |
| F601 | Keyword: Extort | **checked: handled**: 2 of 2 played cards using it are fully read |
| F602 | Keyword: Fabricate | **checked: handled**: 2 of 2 played cards using it are fully read |
| F603 | Keyword: Fading | **checked: rare**: no card among the 3,500 most played uses it; 17 Commander-legal cards do |
| F604 | Keyword: Fear | **checked: handled**: 1 of 1 played cards using it are fully read |
| F605 | Keyword: Firebending | **checked: edges**: rules 35; "Firebending X" unread |
| F606 | Keyword: First Strike | **checked: handled**: 29 of 31 played cards using it are fully read |
| F607 | Keyword: Flanking | **checked: rare**: no card among the 3,500 most played uses it; 29 Commander-legal cards do |
| F608 | Keyword: Flash | **checked: card fixes**: 43 of 59 snapshot cards fully read; the keyword itself works |
| F609 | Keyword: Flashback | **checked: handled**: 18 of 19 played cards using it are fully read |
| F610 | Keyword: Flying | **checked: card fixes**: 224 of 266 played cards using it are fully read; not yet: Ancient Copper Dragon (partial, #619), Tekuthal, Inquiry Dominus (partial, #1158), Steel Hellkite (restriction, #1193), Valgavoth, Terror Eater (partial, #1291) |
| F611 | Keyword: For Mirrodin | **checked: rare**: no card among the 3,500 most played uses it; 13 Commander-legal cards do |
| F612 | Keyword: Foretell | **checked: card fixes**: 4 of 5 played cards using it are fully read; not yet: Lifestream's Blessing (partial, #2735) |
| F613 | Keyword: Fortify | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F614 | Keyword: Freerunning | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Overpowering Attack (partial, #2028) |
| F615 | Keyword: Frenzy | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F616 | Keyword: Fuse | **checked: handled**: 1 of 1 played cards using it are fully read |
| F617 | Keyword: Gift | **checked: card fixes**: 4 of 8 played cards using it are fully read; not yet: Dawn's Truce (partial, #353), Starfall Invocation (partial, #2282), Wear Down (partial, #2478), Peerless Recycling (partial, #2867) |
| F618 | Keyword: Graft | **checked: handled**: 1 of 1 played cards using it are fully read |
| F619 | Keyword: Gravestorm | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F620 | Keyword: Harmonize | **checked: edges**: rules 34; with {X} in the cost only the fixed part is lowered |
| F621 | Keyword: Haste | **checked: handled**: 39 of 44 played cards using it are fully read |
| F622 | Keyword: Haunt | **checked: rare**: no card among the 3,500 most played uses it; 10 Commander-legal cards do |
| F623 | Keyword: Hexproof | **checked: handled**: 5 of 5 played cards using it are fully read |
| F624 | Keyword: Hideaway | **checked: card fixes**: 3 of 4 played cards using it are fully read; not yet: Cemetery Tampering (partial, #2884) |
| F625 | Keyword: Hidden agenda | **checked: out of scope**: Conspiracy drafts |
| F626 | Keyword: Horsemanship | **checked: rare**: no card among the 3,500 most played uses it; 28 Commander-legal cards do |
| F627 | Keyword: Impending | **checked: card fixes**: 2 of 3 snapshot cards fully read |
| F628 | Keyword: Improvise | **checked: handled**: 3 of 3 played cards using it are fully read |
| F629 | Keyword: Increment | **checked: rare**: no card among the 3,500 most played uses it; 9 Commander-legal cards do |
| F630 | Keyword: Indestructible | **checked: handled**: 45 of 49 played cards using it are fully read |
| F631 | Keyword: Infect | **checked: handled**: 5 of 5 played cards using it are fully read |
| F632 | Keyword: Ingest | **checked: rare**: no card among the 3,500 most played uses it; 9 Commander-legal cards do |
| F633 | Keyword: Intimidate | **checked: card fixes**: 0 of 2 played cards using it are fully read; not yet: Mikaeus, the Unhallowed (partial, #1318), Sepulchral Primordial (incorrect, #2175) |
| F634 | Keyword: Kicker | **checked: card fixes**: 6 of 10 snapshot cards fully read |
| F635 | Keyword: Job select | **checked: handled**: 1 of 1 played cards using it are fully read |
| F636 | Keyword: Jump-start | **checked: handled**: 1 of 1 played cards using it are fully read |
| F637 | Keyword: Landwalk | **checked: card fixes**: 3 of 5 snapshot cards fully read |
| F638 | Keyword: Level up | **checked: rare gap**: audit 5 missing; no card in the snapshot (Rise of the Eldrazi) |
| F639 | Keyword: Lifelink | **checked: card fixes**: 36 of 49 snapshot cards fully read; the keyword itself works |
| F640 | Keyword: Living metal | **checked: rare**: no card among the 3,500 most played uses it; 13 Commander-legal cards do |
| F641 | Keyword: Living Weapon | **checked: handled**: 3 of 3 played cards using it are fully read |
| F642 | Keyword: Madness | **checked: handled**: 2 of 2 played cards using it are fully read |
| F643 | Keyword: Mayhem | **checked: edges**: rules 34; mayhem without a cost (Oscorp Industries) not handled |
| F644 | Keyword: Melee | **checked: handled**: 1 of 1 played cards using it are fully read |
| F645 | Keyword: Mentor | **checked: handled**: 2 of 2 played cards using it are fully read |
| F646 | Keyword: Menace | **checked: card fixes**: 18 of 26 snapshot cards fully read; the keyword itself works |
| F647 | Keyword: Megamorph | **checked: rare**: no card among the 3,500 most played uses it; 31 Commander-legal cards do |
| F648 | Keyword: Miracle | **checked: card fixes**: 1 misread of 3 snapshot cards |
| F649 | Keyword: Mobilize | **checked: handled**: 2 of 2 played cards using it are fully read |
| F650 | Keyword: Modular | **checked: handled**: 1 of 1 played cards using it are fully read |
| F651 | Keyword: More Than Meets the Eye | **checked: rare**: no card among the 3,500 most played uses it; 15 Commander-legal cards do |
| F652 | Keyword: Morph | **checked: handled**: 2 of 2 played cards using it are fully read |
| F653 | Keyword: Multikicker | **checked: handled**: 2 of 2 played cards using it are fully read |
| F654 | Keyword: Mutate | **checked: rare**: no card among the 3,500 most played uses it; 34 Commander-legal cards do |
| F655 | Keyword: Myriad | **checked: handled**: 4 of 4 played cards using it are fully read |
| F656 | Keyword: Nightbound | **checked: rare**: no card among the 3,500 most played uses it; 35 Commander-legal cards do |
| F657 | Keyword: Ninjutsu | **checked: card fixes**: 4 of 9 snapshot cards fully read |
| F658 | Keyword: Outlast | **checked: handled**: 2 of 2 played cards using it are fully read |
| F659 | Keyword: Offering | **checked: rare gap**: audit 5 missing; 8 cards (the Patrons, Kamigawa) |
| F660 | Keyword: Offspring | **checked: handled**: 5 of 5 played cards using it are fully read |
| F661 | Keyword: Overload | **checked: card fixes**: 6 of 9 snapshot cards fully read |
| F662 | Keyword: Paradigm | **checked: card fixes**: 2 of 3 played cards using it are fully read; not yet: Improvisation Capstone (partial, #2273) |
| F663 | Keyword: Partner | **checked: card fixes**: 5 of 9 snapshot cards fully read |
| F664 | Keyword: Partner with | **checked: handled**: 1 of 1 played cards using it are fully read |
| F665 | Keyword: Persist | **checked: handled**: 4 of 4 played cards using it are fully read |
| F666 | Keyword: Phasing | **checked: rare**: no card among the 3,500 most played uses it; 12 Commander-legal cards do |
| F667 | Keyword: Plot | **checked: card fixes**: 2 of 3 snapshot cards fully read |
| F668 | Keyword: Poisonous | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F669 | Keyword: Prismatic | **checked: out of scope**: digital-only and an Unknown Event card; 2 Commander-legal cards |
| F670 | Keyword: Protection | **checked: card fixes**: as Effect: protection |
| F671 | Keyword: Prototype | **checked: rare**: no card among the 3,500 most played uses it; 19 Commander-legal cards do |
| F672 | Keyword: Provoke | **checked: rare**: no card among the 3,500 most played uses it; 8 Commander-legal cards do |
| F673 | Keyword: Prowess | **checked: handled**: 8 of 8 played cards using it are fully read |
| F674 | Keyword: Prowl | **checked: rare**: no card among the 3,500 most played uses it; 10 Commander-legal cards do |
| F675 | Keyword: Rampage | **checked: rare**: no card among the 3,500 most played uses it; 12 Commander-legal cards do |
| F676 | Keyword: Ravenous | **checked: handled**: 1 of 1 played cards using it are fully read |
| F677 | Keyword: Reach | **checked: handled**: 29 of 34 played cards using it are fully read |
| F678 | Keyword: Read ahead | **checked: rare**: no card among the 3,500 most played uses it; 10 Commander-legal cards do |
| F679 | Keyword: Rebound | **checked: card fixes**: 3 of 4 played cards using it are fully read; not yet: World at War (partial, #3237) |
| F680 | Keyword: Recover | **checked: edges**: rules 34; recover with a life cost (Garza's Assassin) unread |
| F681 | Keyword: Reconfigure | **checked: handled**: 3 of 3 played cards using it are fully read |
| F682 | Keyword: Reflect | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F683 | Keyword: Reinforce | **checked: rare**: no card among the 3,500 most played uses it; 11 Commander-legal cards do |
| F684 | Keyword: Renown | **checked: rare**: no card among the 3,500 most played uses it; 20 Commander-legal cards do |
| F685 | Keyword: Replicate | **checked: rare**: no card among the 3,500 most played uses it; 19 Commander-legal cards do |
| F686 | Keyword: Retrace | **checked: rare**: no card among the 3,500 most played uses it; 17 Commander-legal cards do |
| F687 | Keyword: Riot | **checked: handled**: 1 of 1 played cards using it are fully read |
| F688 | Keyword: Ripple | **checked: rare**: no card among the 3,500 most played uses it; 5 Commander-legal cards do |
| F689 | Keyword: Saddle | **checked: edges**: rules 35; "isn't saddled" and "a creature that saddled it" (The Gitrog, Calamity) unread |
| F690 | Keyword: Scavenge | **checked: rare**: no card among the 3,500 most played uses it; 14 Commander-legal cards do |
| F691 | Keyword: Shadow | **checked: card fixes**: 1 of 2 played cards using it are fully read; not yet: Dauthi Voidwalker (incorrect, #391) |
| F692 | Keyword: Shroud | **checked: rare**: no card among the 3,500 most played uses it; 34 Commander-legal cards do |
| F693 | Keyword: Skulk | **checked: handled**: 2 of 2 played cards using it are fully read |
| F694 | Keyword: Sneak | **checked: rare gap**: audit 5 missing; 1 card in the snapshot list of keywords |
| F695 | Keyword: Soulbond | **checked: handled**: 2 of 2 played cards using it are fully read |
| F696 | Keyword: Soulshift | **checked: rare**: no card among the 3,500 most played uses it; 26 Commander-legal cards do |
| F697 | Keyword: Space sculptor | **checked: out of scope**: one Unfinity card (Space Beleren) |
| F698 | Keyword: Specialize | **checked: out of scope**: digital-only (Alchemy) |
| F699 | Keyword: Spectacle | **checked: handled**: 1 of 1 played cards using it are fully read |
| F700 | Keyword: Splice | **checked: handled**: 1 of 1 played cards using it are fully read |
| F701 | Keyword: Split second | **checked: card fixes**: 3 of 6 snapshot cards fully read |
| F702 | Keyword: Spree | **checked: card fixes**: 5 of 8 snapshot cards fully read |
| F703 | Keyword: Squad | **checked: rare gap**: audit 5 missing; no card in the snapshot (Warhammer 40,000) |
| F704 | Keyword: Start your engines | **checked: card fixes**: 4 of 5 played cards using it are fully read; not yet: Vnwxt, Verbose Host (partial, #3201) |
| F705 | Keyword: Starting intensity | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F706 | Keyword: Station | **checked: handled**: 10 of 11 played cards using it are fully read |
| F707 | Keyword: Storied | **checked: rare**: no card among the 3,500 most played uses it; 9 Commander-legal cards do |
| F708 | Keyword: Storm | **checked: handled**: 7 of 7 played cards using it are fully read |
| F709 | Keyword: Strive | **checked: gap**: read (fx.strive) but a spell takes one target, so the extra targets and cost never apply: Twinflame (rank 1248), Call the Coppercoats (rank 1655) |
| F710 | Keyword: Sunburst | **checked: rare**: no card among the 3,500 most played uses it; 15 Commander-legal cards do |
| F711 | Keyword: Surge | **checked: rare gap**: audit 5 missing; 4 cards mention it, none fully in the snapshot |
| F712 | Keyword: Suspend | **checked: handled**: 6 of 7 played cards using it are fully read |
| F713 | Keyword: Teamwork | **checked: rare**: no card among the 3,500 most played uses it; 17 Commander-legal cards do |
| F714 | Keyword: Tiered | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Restoration Magic (partial, #1018) |
| F715 | Keyword: Toxic | **checked: card fixes**: 5 of 6 played cards using it are fully read; not yet: Skrelv, Defector Mite (incorrect, #1118) |
| F716 | Keyword: Training | **checked: rare**: no card among the 3,500 most played uses it; 11 Commander-legal cards do |
| F717 | Keyword: Trample | **checked: card fixes**: 77 of 94 played cards using it are fully read; not yet: Etali, Primal Conqueror // Etali, Primal Sickness (partial, #809), Ojer Axonil, Deepest Might // Temple of Power (partial, #1534), Defiler of Vigor (partial, #1649), Vorinclex, Voice of Hunger (restriction, #1761) |
| F718 | Keyword: Transfigure | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F719 | Keyword: Transmute | **checked: handled**: 3 of 3 played cards using it are fully read |
| F720 | Keyword: Tribute | **checked: rare**: no card among the 3,500 most played uses it; 11 Commander-legal cards do |
| F721 | Keyword: TypeCycling | **checked: handled**: 5 of 5 played cards using it are fully read |
| F722 | Keyword: Umbra armor | **checked: handled**: 4 of 4 played cards using it are fully read |
| F723 | Keyword: Undaunted | **checked: rare**: no card among the 3,500 most played uses it; 5 Commander-legal cards do |
| F724 | Keyword: Undying | **checked: handled**: 1 of 1 played cards using it are fully read |
| F725 | Keyword: Unearth | **checked: card fixes**: 2 of 3 snapshot cards fully read |
| F726 | Keyword: Unleash | **checked: rare**: no card among the 3,500 most played uses it; 14 Commander-legal cards do |
| F727 | Keyword: Vanishing | **checked: handled**: 1 of 1 played cards using it are fully read |
| F728 | Keyword: Vigilance | **checked: handled**: 50 of 55 played cards using it are fully read |
| F729 | Keyword: Ward | **checked: card fixes**: 23 of 29 played cards using it are fully read; not yet: Valgavoth, Terror Eater (partial, #1291), Ulamog, the Defiler (partial, #1556), Maha, Its Feathers Night (partial, #1982), Ygra, Eater of All (partial, #2770) |
| F730 | Keyword: Warp | **checked: handled**: 8 of 8 played cards using it are fully read |
| F731 | Keyword: Web-slinging | **checked: handled**: 1 of 1 played cards using it are fully read |
| F732 | Keyword: Wither | **checked: handled**: 1 of 1 played cards using it are fully read |
| F733 | Keyword: MayFlashCost | **checked: rare**: no card among the 3,500 most played uses it; 11 Commander-legal cards do |
| F734 | Keyword: MayFlashSac | **checked: card fixes**: 0 of 1 played cards using it are fully read; not yet: Necromancy (partial, #1030) |

## Cost parts

Check each against costs.js COST_PARTS and the reader.

| # | Item | Our status |
|---|---|---|
| F735 | Cost: add mana | **checked: rare**: no card among the 3,500 most played uses it; 10 Commander-legal cards do |
| F736 | Cost: behold | **checked: edges**: rules 42; behold-and-exile (the Champions), behold on enter and several creatures unread |
| F737 | Cost: behold exile | **checked: rare**: no card among the 3,500 most played uses it; 5 Commander-legal cards do |
| F738 | Cost: blight | **checked: rare**: no card among the 3,500 most played uses it; 19 Commander-legal cards do |
| F739 | Cost: choose color | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F740 | Cost: choose creature type | **checked: rare**: no card among the 3,500 most played uses it; 2 Commander-legal cards do |
| F741 | Cost: collect evidence | **checked: rare gap**: as Trigger on: collect evidence |
| F742 | Cost: damage | **checked: rare**: no card among the 3,500 most played uses it; 17 Commander-legal cards do |
| F743 | Cost: discard | **checked: card fixes**: 44 of 55 played cards using it are fully read; not yet: Birgi, God of Storytelling // Harnfel, Horn of Bounty (partial, #498), Torment of Hailfire (partial, #623), Kozilek, the Great Distortion (incorrect, #1560), Chainer, Nightmare Adept (partial, #1635) |
| F744 | Cost: draw | **checked: card fixes**: 4 of 5 played cards using it are fully read; not yet: Sylvan Library (partial, #256) |
| F745 | Cost: enlist | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F746 | Cost: exert | **checked: card fixes**: 1 of 2 played cards using it are fully read; not yet: Arena of Glory (incorrect, #366) |
| F747 | Cost: exile | **checked: handled**: 17 of 20 played cards using it are fully read |
| F748 | Cost: exile from stack | **checked: rare**: no card among the 3,500 most played uses it; 4 Commander-legal cards do |
| F749 | Cost: exiled move to grave | **checked: rare**: no card among the 3,500 most played uses it; 16 Commander-legal cards do |
| F750 | Cost: flip coin | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F751 | Cost: forage | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F752 | Cost: gain control | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F753 | Cost: gain life | **checked: rare**: no card among the 3,500 most played uses it; 3 Commander-legal cards do |
| F754 | Cost: mill | **checked: card fixes**: as Effect: mill |
| F755 | Cost: pay energy | **checked: card fixes**: 3 of 5 played cards using it are fully read; not yet: Guide of Souls (incorrect, #1445), Chthonian Nightmare (restriction, #2357) |
| F756 | Cost: pay life | **checked: card fixes**: 75 of 95 played cards using it are fully read; not yet: Sylvan Library (partial, #256), Bolas's Citadel (partial, #274), Necropotence (partial, #520), Ripples of Undeath (partial, #530) |
| F757 | Cost: pay shards | **checked: out of scope**: Forge's Adventure mode currency |
| F758 | Cost: promise gift | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F759 | Cost: put card to lib | **checked: rare**: no card among the 3,500 most played uses it; 10 Commander-legal cards do |
| F760 | Cost: put counter | **checked: card fixes**: mostly planeswalker loyalty costs: 19 of 41 played cards using it are fully read; e.g. Elspeth, Storm Slayer (partial, #628), Ugin, the Ineffable (partial, #1092), Ugin, Eye of the Storms (partial, #1638), Nissa, Who Shakes the World (partial, #1683); those planeswalkers are partly read for other abilities, not for the cost |
| F761 | Cost: put counter you | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F762 | Cost: remove any counter | **checked: card fixes**: 5 of 7 played cards using it are fully read; not yet: Tekuthal, Inquiry Dominus (partial, #1158), Scholar of New Horizons (restriction, #2628) |
| F763 | Cost: remove counter | **checked: card fixes**: 39 of 65 played cards using it are fully read; not yet: Wishclaw Talisman (partial, #522), Elspeth, Storm Slayer (partial, #628), Ugin, the Ineffable (partial, #1092), Ugin, Eye of the Storms (partial, #1638) |
| F764 | Cost: return | **checked: card fixes**: 7 of 9 played cards using it are fully read; not yet: Shigeki, Jukai Visionary (incorrect, #1766), Chthonian Nightmare (restriction, #2357) |
| F765 | Cost: reveal | **checked: handled**: 11 of 12 played cards using it are fully read |
| F766 | Cost: reveal chosen | **checked: rare**: no card among the 3,500 most played uses it; 4 Commander-legal cards do |
| F767 | Cost: roll dice | **checked: rare**: no card among the 3,500 most played uses it; 1 Commander-legal card does |
| F768 | Cost: sacrifice | **checked: handled**: 233 of 270 played cards using it are fully read |
| F769 | Cost: tap | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F770 | Cost: tap type | **checked: card fixes**: 17 of 25 played cards using it are fully read; not yet: Urza, Lord High Artificer (partial, #790), Sephara, Sky's Blade (partial, #1343), Eladamri, Korvecdal (restriction, #2043), Thousand Moons Smithy // Barracks of the Thousand (partial, #2091) |
| F771 | Cost: teamwork | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F772 | Cost: unattach | **checked: handled**: 1 of 1 played cards using it are fully read |
| F773 | Cost: untap | **checked: out of scope**: no Commander-legal card script uses it (Un-sets, digital-only, or Forge's own internals) |
| F774 | Cost: untap type | **checked: handled**: 1 of 1 played cards using it are fully read |
| F775 | Cost: waterbend | **checked: card fixes**: as Trigger on: waterbend |

## AI behaviour settings

Each is a decision Forge lets a profile tune. Ask: does our AI make this decision, and should it be a knob in pilots.js?

| # | Item | Our status |
|---|---|---|
| F776 | AI decision: default max planar die rolls per turn | **checked: rare gap**: Planechase here rolls the planar die once a turn for free; extra rolls paid with mana are not offered |
| F777 | AI decision: default min turn to roll planar die | **checked: rare gap**: Planechase here rolls the planar die once a turn for free; extra rolls paid with mana are not offered |
| F778 | AI decision: default planar die roll chance | **checked: rare gap**: Planechase here rolls the planar die once a turn for free; extra rolls paid with mana are not offered |
| F779 | AI decision: mulligan threshold | **checked: handled**: Agent.keepHand and the pilot profiles (pilots.js) |
| F780 | AI decision: planar die roll hesitation chance | **checked: rare gap**: Planechase here rolls the planar die once a turn for free; extra rolls paid with mana are not offered |
| F781 | AI decision: hold land drop for main2 if unused | **checked: gap**: holding the land drop for the second main phase (information, Landfall timing) is not done |
| F782 | AI decision: hold land drop only if have other perms | **checked: gap**: holding the land drop for the second main phase (information, Landfall timing) is not done |
| F783 | AI decision: cheat with mana on shuffle | **checked: out of scope**: a cheating option; never |
| F784 | AI decision: move equipment to better creatures | **checked: partly**: equip abilities are used; moving Equipment off a weak creature onto a better one is not weighed |
| F785 | AI decision: move equipment creature eval threshold | **checked: partly**: equip abilities are used; moving Equipment off a weak creature onto a better one is not weighed |
| F786 | AI decision: prioritize move equipment if useless | **checked: partly**: equip abilities are used; moving Equipment off a weak creature onto a better one is not weighed |
| F787 | AI decision: sac to reattach target eval threshold | **checked: partly**: equip abilities are used; moving Equipment off a weak creature onto a better one is not weighed |
| F788 | AI decision: predict spells for main2 | **checked: handled**: Agent.reserveFor keeps mana in the second main phase |
| F789 | AI decision: reserve mana for main2 chance | **checked: handled**: Agent.reserveFor keeps mana in the second main phase |
| F790 | AI decision: play aggro | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F791 | AI decision: chance to attack into trade | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F792 | AI decision: randomly atktrade only on lower life pressure | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F793 | AI decision: attack into trade when tapped out | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F794 | AI decision: chance to atktrade when opp has mana | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F795 | AI decision: try to avoid attacking into certain block | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F796 | AI decision: try to hold combat tricks until block | **checked: partly**: checked by hand: see FORGE-AI.md |
| F797 | AI decision: chance to hold combat tricks until block | **checked: partly**: checked by hand: see FORGE-AI.md |
| F798 | AI decision: enable random favorable trades on block | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F799 | AI decision: randomly trade even when have less creats | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F800 | AI decision: max diff in creature count to trade | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F801 | AI decision: also trade when have a replacement creat | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F802 | AI decision: max diff in creature count to trade with repl | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F803 | AI decision: min chance to randomly trade on block | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F804 | AI decision: max chance to randomly trade on block | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F805 | AI decision: chance decrease to trade vs embalm | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F806 | AI decision: chance to trade to save planeswalker | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F807 | AI decision: chance to trade down to save planeswalker | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F808 | AI decision: threshold token chump to save planeswalker | **checked: partly**: blocks protect our planeswalkers when lethal to them; separate token/nontoken chump thresholds are not knobs |
| F809 | AI decision: threshold nontoken chump to save planeswalker | **checked: partly**: blocks protect our planeswalkers when lethal to them; separate token/nontoken chump thresholds are not knobs |
| F810 | AI decision: chump to save planeswalker only on lethal | **checked: partly**: blocks protect our planeswalkers when lethal to them; separate token/nontoken chump thresholds are not knobs |
| F811 | AI decision: try to preserve buyback spells | **checked: gap**: buyback spells are valued like any spell; keeping them for the buyback cost is not planned |
| F812 | AI decision: min spell cmc to counter | **checked: partly**: counterResponse/wantCountered; see FORGE-AI A6 |
| F813 | AI decision: chance to counter cmc 1 | **checked: partly**: counterResponse/wantCountered; see FORGE-AI A6 |
| F814 | AI decision: chance to counter cmc 2 | **checked: partly**: counterResponse/wantCountered; see FORGE-AI A6 |
| F815 | AI decision: chance to counter cmc 3 | **checked: partly**: counterResponse/wantCountered; see FORGE-AI A6 |
| F816 | AI decision: always counter other counterspells | **checked: partly**: counterResponse/wantCountered; see FORGE-AI A6 |
| F817 | AI decision: always counter damage spells | **checked: partly**: counterResponse/wantCountered; see FORGE-AI A6 |
| F818 | AI decision: always counter cmc 0 mana making perms | **checked: partly**: counterResponse/wantCountered; see FORGE-AI A6 |
| F819 | AI decision: always counter removal spells | **checked: partly**: counterResponse/wantCountered; see FORGE-AI A6 |
| F820 | AI decision: always counter pump spells | **checked: partly**: counterResponse/wantCountered; see FORGE-AI A6 |
| F821 | AI decision: always counter auras | **checked: partly**: counterResponse/wantCountered; see FORGE-AI A6 |
| F822 | AI decision: always counter spells from named cards | **checked: partly**: counterResponse/wantCountered; see FORGE-AI A6 |
| F823 | AI decision: chance to copy own spell while on stack | **checked: partly**: copyResponse copies valuable spells; no chance knob |
| F824 | AI decision: always copy spell if cmc diff | **checked: partly**: copyResponse copies valuable spells; no chance knob |
| F825 | AI decision: actively destroy arts and nonaura enchs | **checked: partly**: threat ranking (threatRank, lethalKey) picks the creature that makes a lethal attack; no unblockable-specific rule |
| F826 | AI decision: actively destroy immediately unblockable | **checked: partly**: threat ranking (threatRank, lethalKey) picks the creature that makes a lethal attack; no unblockable-specific rule |
| F827 | AI decision: actively protect vs curse auras | **checked: partly**: threat ranking (threatRank, lethalKey) picks the creature that makes a lethal attack; no unblockable-specific rule |
| F828 | AI decision: destroy immediately unblockable threshold | **checked: partly**: threat ranking (threatRank, lethalKey) picks the creature that makes a lethal attack; no unblockable-specific rule |
| F829 | AI decision: destroy immediately unblockable only in dngr | **checked: partly**: threat ranking (threatRank, lethalKey) picks the creature that makes a lethal attack; no unblockable-specific rule |
| F830 | AI decision: destroy immediately unblockable life in dngr | **checked: partly**: threat ranking (threatRank, lethalKey) picks the creature that makes a lethal attack; no unblockable-specific rule |
| F831 | AI decision: avoid targeting creats that will die | **checked: handled**: Agent.doomed (FORGE-AI A1) |
| F832 | AI decision: dont eval killspells on stack with permission | **checked: handled**: Agent.doomed (FORGE-AI A1) |
| F833 | AI decision: chance to chain two damage spells | **checked: gap**: no two-spell chains outside combos (FORGE-AI A18) |
| F834 | AI decision: hold x damage spells for more damage chance | **checked: handled**: chooseSpellX (FORGE-AI A4) |
| F835 | AI decision: hold x damage spells threshold | **checked: handled**: chooseSpellX (FORGE-AI A4) |
| F836 | AI decision: priority reduction for storm spells | **checked: partly**: storm counts in combos and effectValue; no minimum-count knob |
| F837 | AI decision: use berserk aggressively | **checked: rare gap**: card-specific AI for one card; aihints.js is where it would go |
| F838 | AI decision: min count for storm spells | **checked: partly**: storm counts in combos and effectValue; no minimum-count knob |
| F839 | AI decision: stripmine min lands in hand to activate | **checked: gap**: land destruction timing (Strip Mine, Wasteland: cut a colour, deny a land drop) is not planned |
| F840 | AI decision: stripmine min lands for no timing check | **checked: gap**: land destruction timing (Strip Mine, Wasteland: cut a colour, deny a land drop) is not planned |
| F841 | AI decision: stripmine min lands otb for no tempo check | **checked: gap**: land destruction timing (Strip Mine, Wasteland: cut a colour, deny a land drop) is not planned |
| F842 | AI decision: stripmine max lands to attempt manalocking | **checked: gap**: land destruction timing (Strip Mine, Wasteland: cut a colour, deny a land drop) is not planned |
| F843 | AI decision: stripmine high priority on skipped landdrop | **checked: gap**: land destruction timing (Strip Mine, Wasteland: cut a colour, deny a land drop) is not planned |
| F844 | AI decision: token generation ability chance | **checked: partly**: token makers are valued; timing (second main, when attacked) is not (FORGE-AI A8) |
| F845 | AI decision: token generation always if from planeswalker | **checked: partly**: blocks protect our planeswalkers when lethal to them; separate token/nontoken chump thresholds are not knobs |
| F846 | AI decision: token generation always if opp attacks | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F847 | AI decision: scry num lands to still need more | **checked: handled**: Agent.chooseScry and the explore/surveil choices |
| F848 | AI decision: scry num lands to not need more | **checked: handled**: Agent.chooseScry and the explore/surveil choices |
| F849 | AI decision: scry num creatures to not need subpar ones | **checked: handled**: Agent.chooseScry and the explore/surveil choices |
| F850 | AI decision: scry evalthr creatcount to scry away lowcmc | **checked: handled**: Agent.chooseScry and the explore/surveil choices |
| F851 | AI decision: scry evalthr to scry away lowcmc creature | **checked: handled**: Agent.chooseScry and the explore/surveil choices |
| F852 | AI decision: scry evalthr cmc threshold | **checked: handled**: Agent.chooseScry and the explore/surveil choices |
| F853 | AI decision: scry immediately uncastable to bottom | **checked: handled**: Agent.chooseScry and the explore/surveil choices |
| F854 | AI decision: scry immediately uncastable cmc diff | **checked: handled**: Agent.chooseScry and the explore/surveil choices |
| F855 | AI decision: surveil num cards in library to bail | **checked: handled**: Agent.chooseScry and the explore/surveil choices |
| F856 | AI decision: surveil lifeperc after paying life | **checked: handled**: Agent.chooseScry and the explore/surveil choices |
| F857 | AI decision: combat assault attack evasion prediction | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F858 | AI decision: combat attrition attack evasion prediction | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F859 | AI decision: conservative energy payment only in combat | **checked: partly**: energy is spent when an ability needs it; no keep-for-defence knob |
| F860 | AI decision: conservative energy payment only defensively | **checked: partly**: energy is spent when an ability needs it; no keep-for-defence knob |
| F861 | AI decision: bounce all to hand creat eval diff | **checked: partly**: mass bounce is valued by effectValue; no per-side value threshold |
| F862 | AI decision: bounce all elsewhere creat eval diff | **checked: partly**: mass bounce is valued by effectValue; no per-side value threshold |
| F863 | AI decision: bounce all to hand noncreat eval diff | **checked: partly**: mass bounce is valued by effectValue; no per-side value threshold |
| F864 | AI decision: bounce all elsewhere noncreat eval diff | **checked: partly**: mass bounce is valued by effectValue; no per-side value threshold |
| F865 | AI decision: intuition alternative logic | **checked: rare gap**: card-specific AI for one card; aihints.js is where it would go |
| F866 | AI decision: explore max cmc diff to put in graveyard | **checked: handled**: Agent.chooseScry and the explore/surveil choices |
| F867 | AI decision: explore num lands to still need more | **checked: handled**: Agent.chooseScry and the explore/surveil choices |
| F868 | AI decision: momir basic land strategy | **checked: handled**: momir.js AI (land first, then Momir with all mana) |
| F869 | AI decision: mojhosto num lands to activate jhoira | **checked: rare gap**: the MoJhoSto mode (Momir, Jhoira and Stonehewer avatars) is not offered |
| F870 | AI decision: mojhosto chance to prefer jhoira over momir | **checked: handled**: momir.js AI (land first, then Momir with all mana) |
| F871 | AI decision: mojhosto chance to use jhoira copy instant | **checked: partly**: copyResponse copies valuable spells; no chance knob |
| F872 | AI decision: ai in danger threshold | **checked: handled**: danger checks in ai.js and combatai.js |
| F873 | AI decision: ai in danger max threshold | **checked: handled**: danger checks in ai.js and combatai.js |
| F874 | AI decision: flash enable advanced logic | **checked: partly**: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not |
| F875 | AI decision: flash chance to obey ambushai | **checked: partly**: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not |
| F876 | AI decision: flash chance to cast due to etb effects | **checked: partly**: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not |
| F877 | AI decision: flash chance to cast for etb before main1 | **checked: partly**: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not |
| F878 | AI decision: flash chance to respond to stack with etb | **checked: partly**: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not |
| F879 | AI decision: flash chance to cast as valuable blocker | **checked: partly**: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not |
| F880 | AI decision: flash use buff auras as combat tricks | **checked: partly**: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not |
| F881 | AI decision: flash buff aura chance to cast early | **checked: partly**: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not |
| F882 | AI decision: flash buff aura chance cast at eot | **checked: partly**: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not |
| F883 | AI decision: flash buff aura chance to respond to stack | **checked: partly**: flash creatures are held for the end of an opponent's turn and as surprise blockers (F15); Auras with flash as combat tricks are not |
| F884 | AI decision: blink reload planeswalker chance | **checked: partly**: blocks protect our planeswalkers when lethal to them; separate token/nontoken chump thresholds are not knobs |
| F885 | AI decision: blink reload planeswalker max loyalty | **checked: partly**: blocks protect our planeswalkers when lethal to them; separate token/nontoken chump thresholds are not knobs |
| F886 | AI decision: blink reload planeswalker loyalty diff | **checked: partly**: blocks protect our planeswalkers when lethal to them; separate token/nontoken chump thresholds are not knobs |
| F887 | AI decision: sacrifice default pref enable | **checked: handled**: Agent.pickSacrifice and aihints.js sacrifice-first hints (F13) |
| F888 | AI decision: sacrifice default pref min cmc | **checked: handled**: Agent.pickSacrifice and aihints.js sacrifice-first hints (F13) |
| F889 | AI decision: sacrifice default pref max cmc | **checked: handled**: Agent.pickSacrifice and aihints.js sacrifice-first hints (F13) |
| F890 | AI decision: sacrifice default pref allow tokens | **checked: handled**: Agent.pickSacrifice and aihints.js sacrifice-first hints (F13) |
| F891 | AI decision: sacrifice default pref max creature eval | **checked: handled**: Agent.pickSacrifice and aihints.js sacrifice-first hints (F13) |
| F892 | AI decision: sideboarding enable | **checked: handled**: match.js sideboards between games (F19) |
| F893 | AI decision: sideboarding chance per card | **checked: handled**: match.js sideboards between games (F19) |
| F894 | AI decision: sideboarding chance on win | **checked: handled**: match.js sideboards between games (F19) |
| F895 | AI decision: sideboarding in limited formats | **checked: handled**: match.js sideboards between games (F19) |
| F896 | AI decision: sideboarding shared type only | **checked: handled**: match.js sideboards between games (F19) |
| F897 | AI decision: sideboarding planeswalker eq creature | **checked: partly**: blocks protect our planeswalkers when lethal to them; separate token/nontoken chump thresholds are not knobs |
| F898 | AI decision: flat mc max candidates | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F899 | AI decision: flat mc rollouts per candidate | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F900 | AI decision: flat mc max playout plays | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F901 | AI decision: flat mc combo playout plays | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F902 | AI decision: flat mc decision budget ms | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F903 | AI decision: flat mc turn budget ms | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F904 | AI decision: flat mc heuristic bonus | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F905 | AI decision: flat mc consider holding | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F906 | AI decision: flat mc hold mana weight | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F907 | AI decision: flat mc risk weight | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F908 | AI decision: flat mc override majority | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F909 | AI decision: flat mc enabled | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F910 | AI decision: flat mc extra rounds | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F911 | AI decision: flat mc pruning | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F912 | AI decision: flat mc category hold | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F913 | AI decision: flat mc adaptive playout | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F914 | AI decision: flat mc target variants | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F915 | AI decision: flat mc strategic weight | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F916 | AI decision: flat mc discovery | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F917 | AI decision: flat mc extra candidates | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F918 | AI decision: flat mc broad discovery | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F919 | AI decision: flat mc attack | **checked: handled**: the combat moods and trade knobs in pilots.js (F11) |
| F920 | AI decision: flat mc opponent lookahead | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F921 | AI decision: flat mc opponent responses | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F922 | AI decision: flat mc deck plan | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F923 | AI decision: flat mc mulligan | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F924 | AI decision: flat mc land choice | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F925 | AI decision: land planner | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |
| F926 | AI decision: flat mc reactive | **checked: partly**: lookahead.js plays candidate moves on copied games with hidden-card guesses and a risk weight (F16); no time budget per decision or per turn |

## AI reasons to play or wait

Forge records why each play was made or refused. Compare with Agent.refused and the "why the AI passed" idea (F17).

| # | Item | Our status |
|---|---|---|
| F927 | AI reason: will play | **checked: handled**: scoreCast and effectValue weigh board presence, combat, removal, tempo and card advantage |
| F928 | AI reason: mandatory play | **checked: handled**: scoreCast and effectValue weigh board presence, combat, removal, tempo and card advantage |
| F929 | AI reason: play to empty hand | **checked: handled**: scoreCast and effectValue weigh board presence, combat, removal, tempo and card advantage |
| F930 | AI reason: add board presence | **checked: handled**: scoreCast and effectValue weigh board presence, combat, removal, tempo and card advantage |
| F931 | AI reason: impact combat | **checked: handled**: scoreCast and effectValue weigh board presence, combat, removal, tempo and card advantage |
| F932 | AI reason: response to stack resolve | **checked: handled**: scoreCast and effectValue weigh board presence, combat, removal, tempo and card advantage |
| F933 | AI reason: removal | **checked: handled**: scoreCast and effectValue weigh board presence, combat, removal, tempo and card advantage |
| F934 | AI reason: tempo | **checked: handled**: scoreCast and effectValue weigh board presence, combat, removal, tempo and card advantage |
| F935 | AI reason: card advantage | **checked: handled**: scoreCast and effectValue weigh board presence, combat, removal, tempo and card advantage |
| F936 | AI reason: wait for combat | **checked: partly**: timing waits exist for counterspells, tricks and flash; not as recorded reasons (FORGE-AI A23) |
| F937 | AI reason: wait for end of turn | **checked: partly**: timing waits exist for counterspells, tricks and flash; not as recorded reasons (FORGE-AI A23) |
| F938 | AI reason: stack not empty | **checked: partly**: timing waits exist for counterspells, tricks and flash; not as recorded reasons (FORGE-AI A23) |
| F939 | AI reason: another time | **checked: partly**: timing waits exist for counterspells, tricks and flash; not as recorded reasons (FORGE-AI A23) |
| F940 | AI reason: cant play sa | **checked: handled**: Agent.refused records refused plays with a reason |
| F941 | AI reason: cant play ai | **checked: handled**: Agent.refused records refused plays with a reason |
| F942 | AI reason: cant afford | **checked: handled**: Agent.refused records refused plays with a reason |
| F943 | AI reason: cant afford x | **checked: handled**: Agent.refused records refused plays with a reason |
| F944 | AI reason: targeting failed | **checked: handled**: Agent.refused records refused plays with a reason |
| F945 | AI reason: stop runaway activations | **checked: handled**: loops.js stops endless loops (rules 10) |
| F946 | AI reason: cost not acceptable | **checked: handled**: Agent.refused records refused plays with a reason |
| F947 | AI reason: doesnt impact combat | **checked: handled**: scoreCast and effectValue weigh board presence, combat, removal, tempo and card advantage |
| F948 | AI reason: doesnt impact game | **checked: handled**: scoreCast and effectValue weigh board presence, combat, removal, tempo and card advantage |
| F949 | AI reason: timing restrictions | **checked: handled**: Agent.refused records refused plays with a reason |
| F950 | AI reason: missing phase restrictions | **checked: handled**: Agent.refused records refused plays with a reason |
| F951 | AI reason: missing logic | **checked: handled**: Agent.refused records refused plays with a reason |
| F952 | AI reason: missing needed cards | **checked: handled**: Agent.refused records refused plays with a reason |
| F953 | AI reason: needs to play criteria not met | **checked: handled**: Agent.refused records refused plays with a reason |
| F954 | AI reason: conditions not met | **checked: handled**: Agent.refused records refused plays with a reason |
| F955 | AI reason: increases life in danger | **checked: handled**: scoreCast and effectValue weigh board presence, combat, removal, tempo and card advantage |
| F956 | AI reason: bad etb effects | **checked: partly**: scoreCast avoids some self-harm (legend rule, dying 0-toughness) case by case |
| F957 | AI reason: curse effects | **checked: partly**: scoreCast avoids some self-harm (legend rule, dying 0-toughness) case by case |
| F958 | AI reason: would become zero toughness creature | **checked: partly**: scoreCast avoids some self-harm (legend rule, dying 0-toughness) case by case |
| F959 | AI reason: would destroy legend | **checked: partly**: scoreCast avoids some self-harm (legend rule, dying 0-toughness) case by case |
| F960 | AI reason: would destroy world enchantment | **checked: partly**: scoreCast avoids some self-harm (legend rule, dying 0-toughness) case by case |
| F961 | AI reason: would be recast | **checked: partly**: scoreCast avoids some self-harm (legend rule, dying 0-toughness) case by case |
| F962 | AI reason: hybrid sim rejected | **checked: out of scope**: Forge's own simulation switch |

## AI parts and plans

Forge's AI is split into these parts and plans. Each is a question: do we have the same skill, and is it tested in tests/ai.mjs?

| # | Item | Our status |
|---|---|---|
| F963 | AI part: ai ability decision | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F964 | AI part: ai attack controller | **checked: handled**: combatai.js |
| F965 | AI part: ai block controller | **checked: handled**: combatai.js |
| F966 | AI part: ai cache | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F967 | AI part: ai card memory | **checked: gap**: no memory of revealed cards (FORGE-STUDY F38, ROADMAP 750) |
| F968 | AI part: ai controller | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F969 | AI part: ai cost decision | **checked: handled**: costs.js and Agent.costWorth |
| F970 | AI part: ai deck statistics | **checked: handled**: learn.js, pilots and dechealth |
| F971 | AI part: ai player predicates | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F972 | AI part: ai profile util | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F973 | AI part: attack restriction deal | **checked: handled**: combatai.js |
| F974 | AI part: available actions | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F975 | AI part: bounce value | **checked: handled**: Agent.value and planScore |
| F976 | AI part: computer util | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F977 | AI part: computer util ability | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F978 | AI part: computer util card | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F979 | AI part: computer util combat | **checked: handled**: combatai.js |
| F980 | AI part: computer util cost | **checked: handled**: costs.js and Agent.costWorth |
| F981 | AI part: computer util mana | **checked: handled**: mana.js payment planning with the avoid colours |
| F982 | AI part: copy targets | **checked: handled**: chooseTarget, divideDamage, chooseSpellX |
| F983 | AI part: creature evaluator | **checked: handled**: Agent.value and planScore |
| F984 | AI part: domain lands | **checked: handled**: mana.js payment planning with the avoid colours |
| F985 | AI part: guarded abilities | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F986 | AI part: land planner | **checked: handled**: Agent.chooseLand (F18) |
| F987 | AI part: mana denial | **checked: gap**: land destruction and mana denial are not planned (see stripmine) |
| F988 | AI part: mana sacrifice | **checked: gap**: land destruction and mana denial are not planned (see stripmine) |
| F989 | AI part: mana source allocation | **checked: handled**: mana.js payment planning with the avoid colours |
| F990 | AI part: named discard | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F991 | AI part: number choice | **checked: handled**: chooseTarget, divideDamage, chooseSpellX |
| F992 | AI part: placeholder target ai | **checked: handled**: chooseTarget, divideDamage, chooseSpellX |
| F993 | AI part: play relevance | **checked: handled**: Agent.value and planScore |
| F994 | AI part: prowess timing | **checked: handled**: combatai.js |
| F995 | AI part: runaway loop | **checked: handled**: loops.js and looprun.js; combos played out with real cards (comboplay.js) |
| F996 | AI part: sideboard advisor | **checked: handled**: match.js |
| F997 | AI part: special ai logic | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F998 | AI part: special card ai | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F999 | AI part: spell ability ai | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F1000 | AI part: activation guard | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1001 | AI part: affinity plan | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1002 | AI part: ai card lists | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F1003 | AI part: aluren plan | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1004 | AI part: anti combo | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1005 | AI part: artifact loop plan | **checked: handled**: loops.js and looprun.js; combos played out with real cards (comboplay.js) |
| F1006 | AI part: ascendancy plan | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1007 | AI part: breach plan | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1008 | AI part: combo assembly | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1009 | AI part: combo catalog | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1010 | AI part: combo guard | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1011 | AI part: combo plan | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1012 | AI part: commander plan | **checked: handled**: learn.js, pilots and dechealth |
| F1013 | AI part: consultation win | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1014 | AI part: deck plan | **checked: handled**: learn.js, pilots and dechealth |
| F1015 | AI part: donate combo | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1016 | AI part: doomsday pile | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1017 | AI part: dread return win | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1018 | AI part: dredge line | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1019 | AI part: elf loop | **checked: handled**: loops.js and looprun.js; combos played out with real cards (comboplay.js) |
| F1020 | AI part: enabler guard | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1021 | AI part: engine loop plan | **checked: handled**: loops.js and looprun.js; combos played out with real cards (comboplay.js) |
| F1022 | AI part: extra combat plan | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1023 | AI part: flat monte carlo picker | **checked: partly**: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16) |
| F1024 | AI part: flat monte carlo stats | **checked: partly**: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16) |
| F1025 | AI part: flicker loop plan | **checked: handled**: loops.js and looprun.js; combos played out with real cards (comboplay.js) |
| F1026 | AI part: forecast | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1027 | AI part: game copier | **checked: partly**: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16) |
| F1028 | AI part: game simulator | **checked: partly**: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16) |
| F1029 | AI part: game state evaluator | **checked: handled**: Agent.value and planScore |
| F1030 | AI part: goblin plan | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1031 | AI part: hand abilities | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F1032 | AI part: hidden info shuffler | **checked: partly**: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16) |
| F1033 | AI part: landfall guard | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1034 | AI part: legality guard | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1035 | AI part: library out win | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1036 | AI part: life draw guard | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1037 | AI part: loop runner | **checked: handled**: loops.js and looprun.js; combos played out with real cards (comboplay.js) |
| F1038 | AI part: mana conversion | **checked: handled**: mana.js payment planning with the avoid colours |
| F1039 | AI part: mana loop plan | **checked: handled**: mana.js payment planning with the avoid colours |
| F1040 | AI part: mass removal | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F1041 | AI part: multi target selector | **checked: handled**: chooseTarget, divideDamage, chooseSpellX |
| F1042 | AI part: oath timing | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1043 | AI part: one play safety checker | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F1044 | AI part: opening hand | **checked: handled**: Agent.keepHand |
| F1045 | AI part: paradox outcome | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1046 | AI part: plan | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1047 | AI part: pod plan | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1048 | AI part: possible target selector | **checked: handled**: chooseTarget, divideDamage, chooseSpellX |
| F1049 | AI part: ramp plan | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1050 | AI part: sac marks | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F1051 | AI part: sacrifice loop plan | **checked: handled**: loops.js and looprun.js; combos played out with real cards (comboplay.js) |
| F1052 | AI part: sim audit | **checked: partly**: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16) |
| F1053 | AI part: simulation controller | **checked: partly**: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16) |
| F1054 | AI part: special actions | **checked: handled**: parts of Agent.bestPlay, scoreCast and effectValue; Forge splits the same work into these classes |
| F1055 | AI part: spell ability choice copier | **checked: partly**: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16) |
| F1056 | AI part: spell ability choices iterator | **checked: partly**: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16) |
| F1057 | AI part: spell ability picker | **checked: partly**: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16) |
| F1058 | AI part: stack loops | **checked: handled**: loops.js and looprun.js; combos played out with real cards (comboplay.js) |
| F1059 | AI part: stifle combo | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1060 | AI part: storm solver | **checked: gap**: no storm count solver (FORGE-STUDY F17) |
| F1061 | AI part: strategic evaluator | **checked: handled**: Agent.value and planScore |
| F1062 | AI part: surprise entry | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1063 | AI part: target top up | **checked: handled**: chooseTarget, divideDamage, chooseSpellX |
| F1064 | AI part: tide plan | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1065 | AI part: tide solver | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1066 | AI part: timed ability guard | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1067 | AI part: trigger loop plan | **checked: handled**: loops.js and looprun.js; combos played out with real cards (comboplay.js) |
| F1068 | AI part: tutor plan | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1069 | AI part: upheaval plan | **checked: handled**: in general form: combos.js and comboplay.js play every Commander Spellbook combo with the real cards and guard the pieces (heldPieces); Forge writes one plan per combo |
| F1070 | AI part: vault loop | **checked: handled**: loops.js and looprun.js; combos played out with real cards (comboplay.js) |
| F1071 | AI part: veto log | **checked: partly**: Agent.refused (FORGE-AI A23) |
| F1072 | AI part: will replay | **checked: partly**: lookahead.js copies the game, guesses hidden cards and replays exactly; flat Monte Carlo search with budgets is not built (F16) |
| F1073 | AI part: x choice | **checked: handled**: chooseTarget, divideDamage, chooseSpellX |

## Game modes

Check each against formats.js and the setup screen.

| # | Item | Our status |
|---|---|---|
| F1074 | Mode: sealed | **checked: handled**: limited.js |
| F1075 | Mode: draft | **checked: handled**: limited.js |
| F1076 | Mode: commander draft | **checked: handled**: limited.js draft packs carry a legendary card each so every pool has commanders (makePack); the drafted deck is a Commander deck |
| F1077 | Mode: winston | **checked: rare gap**: Winston draft (two players, piles) is not offered |
| F1078 | Mode: gauntlet | **checked: handled**: the gauntlet in progress.js |
| F1079 | Mode: tournament | **checked: partly**: brackets.js plays AI tournaments; no person-entered tournament mode |
| F1080 | Mode: commander gauntlet | **checked: partly**: the gauntlet uses Commander decks |
| F1081 | Mode: rogue commander | **checked: partly**: campaign.js has a rogue-like run |
| F1082 | Mode: quest | **checked: out of scope**: shop and card economy (no shop or currency) |
| F1083 | Mode: quest commander | **checked: out of scope**: as quest |
| F1084 | Mode: quest draft | **checked: out of scope**: as quest |
| F1085 | Mode: planar conquest | **checked: out of scope**: map campaign with Forge's own content; our campaign and Kingdoms cover it |
| F1086 | Mode: adventure | **checked: out of scope**: Forge's own art, maps and names |
| F1087 | Mode: adventure event | **checked: out of scope**: as adventure |
| F1088 | Mode: puzzle | **checked: handled**: puzzles.js and the puzzle editor (F27) |
| F1089 | Mode: constructed | **checked: handled**: formats.js |
| F1090 | Mode: deck manager | **checked: handled**: the deck library |
| F1091 | Mode: vanguard | **checked: handled**: vanguard.js (F26) |
| F1092 | Mode: commander | **checked: handled**: formats.js |
| F1093 | Mode: oathbreaker | **checked: handled**: formats.js |
| F1094 | Mode: tiny leaders | **checked: handled**: formats.js (F25) |
| F1095 | Mode: brawl | **checked: handled**: formats.js |
| F1096 | Mode: duel commander | **checked: handled**: formats.js duel |
| F1097 | Mode: planeswalker | **checked: rare gap**: a mode where each player starts with a planeswalker avatar is not offered |
| F1098 | Mode: planechase | **checked: handled**: planar.js |
| F1099 | Mode: archenemy | **checked: handled**: formats.js archenemy |
| F1100 | Mode: archenemy rumble | **checked: rare gap**: every player an archenemy with schemes is not offered |
| F1101 | Mode: two headed giant | **checked: handled**: formats.js twohg |
| F1102 | Mode: momir basic | **checked: handled**: momir.js (F24) |
| F1103 | Mode: mo jho sto | **checked: rare gap**: MoJhoSto is not offered |

## Data Forge ships

Each folder is a kind of data. We write our own where it fits; nothing is copied.

| # | Item | Our status |
|---|---|---|
| F1104 | Data: adventure | **checked: out of scope**: Forge's own content |
| F1105 | Data: ai | **checked: handled**: pilots.js profiles (F11) |
| F1106 | Data: blockdata | **checked: partly**: sets.js; no block or theme-draft data |
| F1107 | Data: cardsfolder | **checked: handled**: our reader reads Oracle text instead; overrides.js holds corrections (F2) |
| F1108 | Data: conquest | **checked: out of scope**: Forge's own content |
| F1109 | Data: cube | **checked: handled**: cube drafts (F23) |
| F1110 | Data: deckgendecks | **checked: gap**: decks generated from real lists (ROADMAP 747) |
| F1111 | Data: defaults | **checked: handled**: prefs.js |
| F1112 | Data: draft | **checked: handled**: 17lands ratings (F22) |
| F1113 | Data: editions | **checked: partly**: the bundled set list; per-set booster slots are ROADMAP 748 |
| F1114 | Data: effects | **checked: handled**: fx.js |
| F1115 | Data: fonts | **checked: handled**: the page's own fonts |
| F1116 | Data: formats | **checked: handled**: formats.js |
| F1117 | Data: geneticaidecks | **checked: rare gap**: decks tuned by AI self-play; learn.js learns per deck instead |
| F1118 | Data: languages | **checked: handled**: i18n.js |
| F1119 | Data: licenses | **checked: handled**: README |
| F1120 | Data: lists | **checked: partly**: presets.js and cEDH lists |
| F1121 | Data: music | **checked: handled**: music.js |
| F1122 | Data: puzzle | **checked: handled**: puzzles.js |
| F1123 | Data: quest | **checked: out of scope**: shop economy |
| F1124 | Data: rogue | **checked: partly**: campaign.js |
| F1125 | Data: sealed | **checked: handled**: limited.js |
| F1126 | Data: setlookup | **checked: handled**: sets.js |
| F1127 | Data: skins | **checked: handled**: skins.css |
| F1128 | Data: sound | **checked: handled**: ui.js sounds |
| F1129 | Data: tokenscripts | **checked: handled**: tokens are read from Oracle text |
| F1130 | Data: tutorial | **checked: handled**: manual.js and Help |

## Card layouts

Check each against carddata.js face layouts.

| # | Item | Our status |
|---|---|---|
| F1131 | Layout: none | **checked: handled**: normal cards |
| F1132 | Layout: transform | **checked: handled**: carddata.js |
| F1133 | Layout: meld | **checked: handled**: carddata.js |
| F1134 | Layout: split | **checked: handled**: carddata.js |
| F1135 | Layout: flip | **checked: handled**: carddata.js |
| F1136 | Layout: adventure | **checked: handled**: carddata.js; but Omen cards are read as Adventures, see "omen" |
| F1137 | Layout: omen | **checked: gap**: 48 Omen cards (Tarkir: Dragonstorm) are read as Adventures: after the Omen half is cast the card waits in exile to be cast again, instead of being shuffled into its owner's library (Marang River Regent, rank 3097) |
| F1138 | Layout: vengeance | **checked: rare**: no Commander-legal card uses this layout yet |
| F1139 | Layout: modal | **checked: handled**: carddata.js modal_dfc |
| F1140 | Layout: prepare | **checked: handled**: carddata.js prepare |
| F1141 | Layout: specialize | **checked: out of scope**: digital-only (Alchemy) |
| F1142 | Layout: card split type | **checked: out of scope**: Forge's own internal name |
