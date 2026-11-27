// Mechanics inventory (COMPLETE_MECHANICS_AUDIT.md): for each mechanic in the master list, the evidence the repository
// holds about it, and a status worked out from that evidence by fixed rules (written out in the report).
//   node tools/mechanics-inventory.mjs            prints the markdown table
//   node tools/mechanics-inventory.mjs --json     prints the rows as JSON
// Evidence: mentions in public/js (the reader and the engine), mentions in tests/*.mjs, and the snapshot keyword
// table in tests/card-coverage.md (cards with that Scryfall keyword and how many are fully read). A mention is not
// proof that a mechanic works; the status rules below say how much each kind of evidence counts for.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(root, p), 'utf8');
const js = readdirSync(join(root, 'public/js')).filter(f => f.endsWith('.js')).map(f => [f, read(`public/js/${f}`).toLowerCase()]);
const tests = readdirSync(join(root, 'tests')).filter(f => f.endsWith('.mjs')).map(f => [f, read(`tests/${f}`).toLowerCase()]);
const cov = read('tests/card-coverage.md');
const roadmap = read('ROADMAP.md');

// The keyword table of the coverage report: name → { cards, full }
const kw = {};
for (const line of cov.split('\n')) {
  const m = line.match(/^\| ([^|]+?) \| (\d+) \| [\d.]+% \((\d+)\/\d+\) \| (\d+) \| ([^|]*)\|$/);
  if (m) kw[m[1].toLowerCase()] = { cards: +m[2], full: +m[3], tests: +m[4], other: m[5].trim() };
}

// [category, mechanic, search words (regex source, lower case), manual note]
// A manual status overrides the rules only where the code was read by hand; the note says why.
const M = [];
const cat = (c, list) => { for (const x of list) M.push([c, ...(Array.isArray(x) ? x : [x])]); };
cat('A. Card types and characteristics', ['creature', 'artifact', 'enchantment', 'instant', 'sorcery', 'planeswalker', 'battle', 'land', 'legendary', 'equipment', ['aura', 'aura\\b'], 'vehicle', 'token', ['copy of a permanent', 'becomecopy|clone'], ['copy of a spell', 'copyspell|copy target (?:instant|spell)'], ['modal double-faced', 'mdfc|modal_dfc'], ['transform', 'transform'], ['split card', 'split'], ['adventure', 'adventure'], ['prototype', 'prototype'], ['mutate', 'mutate'], ['class', 'class level|fx\\.class|classlevel'], ['saga', 'saga'], ['room', 'room|unlock'], ['case', 'solved|to solve'], ['ongoing scheme', 'scheme'], ['meld', 'meld'], ['flip card', 'flip']]);
cat('B1. Combat keywords', ['flying', 'reach', 'first strike', 'double strike', 'deathtouch', 'lifelink', 'trample', 'vigilance', 'menace', 'haste', 'defender', 'fear', 'intimidate', 'shadow', 'horsemanship', 'skulk', 'flanking', 'bushido', 'rampage', 'banding', 'protection', ['landwalk', 'landwalk|islandwalk|swampwalk'], 'exalted', 'annihilator', 'infect', 'wither', 'toxic', 'afflict', 'melee', 'myriad', 'battle cry', 'dethrone', 'provoke', 'frenzy', 'renown', 'boast', 'saddle', 'firebending']);
cat('B2. Permanent keywords', ['indestructible', 'hexproof', 'shroud', 'ward', 'flash', 'changeling', 'persist', 'undying', 'modular', 'graft', 'evolve', 'adapt', 'monstrosity', ['regenerate', 'regenerat'], ['umbra armor / totem armor', 'umbra|totem armor'], 'bestow', 'equip', 'reconfigure', 'crew', 'fortify', 'living weapon', 'for mirrodin', 'soulbond', 'level up', 'outlast', 'fabricate', 'backup', 'training', 'mentor', 'riot', 'decayed', 'unleash', 'reinforce', 'sunburst', 'aura swap', 'transfigure', 'increment', 'power-up', 'tiered', 'cipher', 'ingest', 'ripple', 'demonstrate', 'forecast', 'hidden agenda', 'devour', 'exploit', 'tribute', 'cumulative upkeep', 'echo', 'vanishing', 'fading', 'phasing', 'station', 'exhaust', 'living metal', 'job select', 'storied', ['∞ (infinity)', '∞'], 'space sculptor', 'double agenda']);
cat('B3. Casting keywords', ['flashback', 'retrace', 'escape', 'madness', 'suspend', 'foretell', 'plot', 'miracle', 'overload', 'buyback', 'kicker', 'multikicker', 'replicate', 'storm', 'cascade', 'discover', 'convoke', 'delve', 'improvise', 'affinity', 'surge', 'prowl', 'offering', 'splice', 'fuse', 'entwine', 'escalate', 'spree', 'evoke', 'dash', 'blitz', 'emerge', 'spectacle', 'ninjutsu', 'jump-start', 'aftermath', 'rebound', 'unearth', 'embalm', 'eternalize', 'encore', 'disturb', 'casualty', 'squad', 'cleave', 'bargain', 'gift', 'impending', 'warp', 'conspire', 'assist', 'undaunted', 'harmonize', 'sneak', 'mayhem', 'web-slinging', 'freerunning', 'channel', 'transmute', 'dredge', 'hideaway', 'companion', 'recover', 'scavenge', 'soulshift', 'gravestorm', 'paradigm', 'more than meets the eye', 'teamwork', 'beam me up', 'prepared']);
cat('B4. Keyword actions and other mechanics', ['cycling', 'typecycling', 'landcycling', 'morph', 'megamorph', 'disguise', 'cloak', ['manifest', 'manifest(?! dread)'], 'manifest dread', 'explore', 'investigate', 'connive', 'surveil', 'scry', 'mill', 'populate', 'proliferate', 'amass', 'goad', 'monarch', 'initiative', ['dungeon / venture', 'dungeon|venture'], ['day and night', 'daybound|nightbound'], 'fight', 'incubate', 'forage', 'offspring', 'collect evidence', 'the ring tempts you', 'villainous choice', 'time travel', 'fateseal', 'detain', 'behold', 'harness', 'recruit', 'empower jace', 'assimilate', 'earthbend', 'airbend', 'waterbend', 'endure', ['role token', 'role'], 'clue', 'food', 'treasure', ['blood token', 'blood'], ['map token', 'map token|blood\\|map'], 'powerstone', ['lander token', 'lander'], ['mutagen token', 'mutagen'], 'expend', 'enweb', ['attractions', 'lights48|openattr48|attraction'], ['contraptions', 'contraption'], ['stickers', 'sticker']]);
cat('B5. Counters', ['+1/+1 counter', '-1/-1 counter', 'loyalty counter', 'charge counter', ['poison counter', 'poison'], ['experience counter', 'experience'], ['energy counter', 'energy'], ['rad counter', '\\brad\\b'], ['shield counter', 'shield counter'], ['stun counter', 'stun'], ['finality counter', 'finality'], ['hone counter', 'named?.hone|hone counter'], ['time counter', 'time counter'], ['lore counter', 'lore'], ['keyword counter', 'keyword counter|kwcounter|flying counter'], ['oil counter', 'oil']]);
cat('B6. Ability words', ['eerie', 'delirium', 'threshold', 'metalcraft', 'domain', 'landfall', 'magecraft', 'heroic', 'constellation', 'prowess', 'alliance', 'pack tactics', 'battalion', 'raid', 'morbid', 'revolt', 'ferocious', 'coven', 'celebration', 'descend', 'craft', 'enrage', 'ascend', 'max speed', 'valiant', 'renew', 'adamant', 'hellbent', 'spell mastery', 'formidable', 'kinship', 'chroma', 'strive', 'addendum', 'battlefront', 'bloodrush', 'cohort', 'council\'s dilemma', 'fathomless descent', 'federation', 'flurry', 'grandeur', 'infusion', 'inspired', 'join forces', 'paradox', 'parley', 'radiance', 'rally', 'repartee', 'rulebreaker', 'secret council', 'seek out', 'strange new worlds', 'undergrowth', 'vivid', 'will of the council']);
cat('C. Activated abilities', [['tap abilities', "\\{t\\}"], ['untap symbol {Q}', "\\{q\\}|untapself"], ['mana abilities', 'mana ability'], ['sacrifice costs', 'sacself|c\\.sac'], ['discard costs', 'c\\.discard'], ['exile costs', 'exilegy|exileself'], ['life payment', 'c\\.life'], ['counter removal costs', 'removecounters|removenamed'], ['once each turn', 'once each turn|onceturn'], ['sorcery-speed restriction', 'activate only as a sorcery|sorcery: true'], ['loyalty abilities', 'loyalty'], ['X in activated costs', 'xcost|costx|{x}']]);
cat('D. Triggered abilities', [['ETB triggers', 'etb'], ['leaves-the-battlefield triggers', 'leaves'], ['dies triggers', 'dies'], ['cast triggers', 'oncast|cast trigger'], ['attack triggers', 'attacks'], ['block triggers', 'blocks'], ['combat damage triggers', 'combat damage to a player'], ['upkeep triggers', 'upkeep'], ['end step triggers', 'end step'], ['beginning of combat', 'beginning of combat'], ['end of combat', 'end of combat'], ['delayed triggers', 'delayed'], ['reflexive triggers', 'reflexive|when you do'], ['APNAP order', 'apnap'], ['intervening if', 'intervening']]);
cat('E. Static and continuous effects', [['layer system', 'layer'], ['timestamps', 'timestamp'], ['dependency', 'dependen'], ['control-changing', 'steal|gain control'], ['type-changing', 'becomes? an? (?:artifact|creature|land)'], ['color-changing', 'colorset|becomes? (?:white|blue|black|red|green|colorless)'], ['cost reduction', 'costless|cost reduction|costs \\{1\\} less'], ['cost increase', 'costs \\{\\d\\} more|taxes?'], ['characteristic-defining', 'ptdyn|characteristic'], ['counter doublers', 'cs30|counterbonus'], ['extra turns', 'extraTurn'], ['round limit', 'maxRounds'], ['text-changing', 'textchange|sleight of mind|magical hack']]);
cat('F. Stack and priority', [['priority loop', 'priority'], ['split second', 'split second'], ['copy spell', 'copyspell'], ['copy ability', 'copyability'], ['retarget', 'new target|retarget'], ['fizzle on illegal targets', 'fizzle|illegal target']]);
cat('G. Combat', [['attack planeswalkers', 'attack.*planeswalker'], ['attack battles', 'battle'], ['multiple defenders', 'defender'], ['damage assignment order', 'assign'], ['damage prevention', 'prevent'], ['damage redirection', 'redirect'], ['damage doublers', 'moredamage']]);
cat('H. Mana', [['hybrid mana', 'hybrid'], ['phyrexian mana', 'phyrexian'], ['snow mana', 'snow'], ['mana pool and floating', 'pool'], ['spend restrictions', 'spend this mana only|spendonly|spend'], ['mana burn', 'mana burn'], ['color identity', 'identity']]);
cat('I. Zones', [['command zone', 'command'], ['face-down cards', 'facedown|face-down|face down'], ['outside the game', 'sideboard|outside the game'], ['cast from exile', 'from exile'], ['cast from graveyard', 'from your graveyard']]);
cat('K. Commander', [['commander tax', 'tax'], ['commander damage', 'cmddamage'], ['partner', 'partner'], ['friends forever', 'friends forever'], ['background', 'background'], ["doctor's companion", "doctor's companion"], ['conceding', 'concede'], ['monarch', 'monarch']]);

// Mechanics read by hand in this audit (2026-11-24): the status the code shows, with why. These override the rules.
const MANUAL = {
  'fuse': ['1', 'engine.js canFuse and the fuse casting mode (both halves from the hand; the AI uses it); tested with Wear // Tear in batch 5. (The first audit wrongly listed it as plain text: reminderOnly only skips the keyword line)'],
  'splice': ['1', 'rules 38 (batch 11): as an Arcane spell is cast, cards with splice in the hand can be revealed and their costs paid; their spell text is added after the spell\'s own with its own targets, and they stay in hand (engine.js cast; a person picks from a list, the AI the cards worth their cost); tested with Glacial Ray, Desperate Ritual and Reach Through Mists. Splice costs that aren\'t mana are unread'],
  'gift': ['1', 'rules 39 (batch 12): the gift can be promised to an opponent as the spell is cast (a person is asked; the AI when the promise adds more than the gift is worth, to the opponent it fears least); the gift (a card, Food, Treasure, tapped Fish, Octopus, extra turn) comes before an instant\'s other effects or as a permanent enters, and "if the gift was (n\'t) promised" is checked (engine.js cast, resolve.js gift39, triggers.js evalCond); tested with Into the Flood Maw, Scrapshooter and Wear Down. Some of the promised halves are unread (Wear Down\'s two targets)'],
  'banding': ['2', 'rules 36 (batch 9): attacking bands (the AI, or a person clicks the creatures), a creature blocking one member blocks the band, the attacking player divides that blocker\'s damage, and the defending player divides an attacker\'s damage among blockers with banding (combat.js formBands36, bandUnion36, combatDamage); "bands with other [quality]" read and checked. Not yet: the AI\'s attack and block plans don\'t weigh bands, "becomes blocked" by an effect (702.22i), and banding or "bands with other" granted by another permanent (Adventurers\' Guildhouse)'],
  'stun counter': ['1', 'rules 28 (batch 1): replaces untapping in the untap step and in untap effects (Game.stunned); read on Mjölnir and Unstoppable Slasher; the trigger of Lulu, Stern Guardian is still unread'],
  'shield counter': ['1', 'rules 28 (batch 1): replaces damage (resolve.damageObj) and destruction (zones.destroy, lethal-damage SBA); Titan of Industry mode, Diamond City'],
  'finality counter': ['1', 'rules 28 (batch 1): graveyard-from-battlefield becomes exile (replacements.moveDefs), tested; the Meathook Massacre II lines that give it are still unread'],
  'rad counter': ['1', 'rules 29 (batch 2): the 729.1 trigger at the precombat main phase (resolve.radiation, resolved without the stack like the monarch draw); each player / target player gets rad counters (Nuclear Fallout)'],
  'experience counter': ['1', 'rules 29 (batch 2): counted for "for each experience counter you have" (Otharri, tested); Meren of Clan Nel Toth is misread for another reason'],
  'hone counter': ['1', 'rules 29 (batch 2): +1/+0 per hone counter on an Equipment (Game.bonus), tested; no snapshot card gives hone counters yet'],
  'compleated': ['1', 'rules 32 (batch 5): two fewer loyalty per Phyrexian symbol paid with life (engine.js cast, zones.js); tested with Vraska, Betrayal\'s Sting'],
  'incubate': ['1', 'rules 32 (batch 5): an Incubator artifact token with N counters and {2}: transform (resolve.js incubate32); tested with Sunfall'],
  'casualty': ['2', 'rules 32 (batch 5): for instants and sorceries; from rules 33 its copy may choose new targets; tested with Cut Your Losses. Casualty on permanent spells is not handled'],
  'renew': ['1', 'rules 32 (batch 5): the graveyard ability (engine.js graveAbility, useGraveAbility); tested with Qarsi Revenant'],
  'bargain': ['1', 'rules 33 (batch 6): the sacrifice is offered as the spell is cast (engine.js bargainPick33), before the cost ("costs {2} less if it\'s bargained"); tested with Johann\'s Stopgap, Candy Grapple and Torch the Tower (whose bargained branch is misread, so the AI leaves it)'],
  'replicate': ['1', 'rules 33 (batch 6): paid again as many times as chosen (engine.js replicate33), a copy for each, with new targets; tested with Train of Thought'],
  'conspire': ['1', 'rules 33 (batch 6): tap two creatures sharing a color (conspire33), one copy with a new target; tested with Gleeful Sabotage'],
  'emerge': ['1', 'rules 33 (batch 6): a casting mode (mana.js castMode emerge33) when the full cost is out of reach; the creature sacrificed lowers the generic part; tested with Wretched Gryff'],
  'undaunted': ['1', 'rules 33 (batch 6): {1} less per opponent (mana.js costOf); tested with Sublime Exhalation'],
  'provoke': ['1', 'rules 35 (batch 8): as it attacks, a creature the defending player controls untaps and must block it if able (combat.js attackKeywords35 and the blocker step); tested with Brontotherium'],
  'frenzy': ['1', 'rules 35 (batch 8): +N/+0 when not blocked (combat.js blockKeywords); the only card is an Un-set card, so it is tested on Grizzly Bears given the keyword'],
  'renown': ['1', 'rules 35 (batch 8): +1/+1 counters and "renowned" the first time it deals combat damage to a player (resolve.js renown35); "is renowned" conditions read; tested with Goblin Glory Chaser. "When it becomes renowned" triggers (Relic Seeker) are unread'],
  'boast': ['1', 'rules 35 (batch 8): only if it attacked this turn and once each turn (engine.js canActivateRaw); before, boast abilities were usable any time; tested with Fearless Liberator'],
  'saddle': ['2', 'rules 35 (batch 8): saddle N as a sorcery (Game.saddle35, the AI and a person), "whenever ~ attacks while saddled" only when saddled; tested with Bulwark Ox. "Isn\'t saddled" conditions and "a creature that saddled it" (The Gitrog, Calamity) are unread'],
  'firebending': ['2', 'rules 35 (batch 8): N red mana as it attacks, kept until combat ends; tested with Zuko, Exiled Prince. Firebending X is unread'],
  'sunburst': ['1', 'rules 37 (batch 10): a +1/+1 counter (or a charge counter on a noncreature) for each color of mana spent to cast it (engine.js, from convergeOf); tested with Suntouched Myr and Pentad Prism'],
  'graft': ['1', 'rules 37 (batch 10): enters with N +1/+1 counters; another creature entering lets its controller move one (zones.js entered, resolve.js graft37; the AI moves it onto its own creature unless that would kill a creature with graft); tested with Llanowar Reborn and Simic Initiate'],
  'reinforce': ['1', 'rules 37 (batch 10): from the hand like channel, N +1/+1 counters on target creature (engine.js cycle); tested with Burrenton Bombardier'],
  'fortify': ['1', 'rules 37 (batch 10): an ability that attaches the Fortification to a land you control, as a sorcery; "fortified land has …" read; tested with Darksteel Garrison. Its "whenever fortified land becomes tapped" trigger is unread'],
  'aura swap': ['1', 'rules 37 (batch 10): exchanges the Aura with an Aura card in the hand, attached to the same object (resolve.js auraSwap37; a person picks the card); tested with Arcanum Wings and Rancor'],
  'transfigure': ['1', 'rules 37 (batch 10): sacrifice it, search for a creature card with the same mana value onto the battlefield, as a sorcery; tested with Fleshwrither'],
  'unleash': ['1', 'rules 37 (batch 10): may enter with a +1/+1 counter (a person is asked; the AI unless its life is low) and can\'t block while it has one; tested with Rakdos Cackler'],
  'exhaust': ['1', 'rules 37 (batch 10): activate only once (before, exhaust abilities had no limit: stronger than printed); tested with Riverchurn Monument. Some exhaust effects are unread (Skyserpent Seeker\'s reveal)'],
  'tiered': ['1', 'rules 37 (batch 10): one mode, its cost paid on top (a person picks it, the AI the most useful the mana pays for); before, every mode happened at once (stronger than printed); tested with Fire Magic. Some mode texts are unread (Restoration Magic\'s first mode)'],
  'increment': ['1', 'rules 37 (batch 10): a +1/+1 counter when a spell is cast with more mana than its power or toughness (an intervening if); tested with Ambitious Augmenter'],
  'power-up': ['1', 'rules 37 (batch 10): activate only once, its cost reduced by the mana cost the turn it entered; the line is now read (it wasn\'t: the hyphen); tested with Quicksilver, Brash Blur. Some power-up effects are partly read (Nick Fury\'s double-faced choice)'],
  'cipher': ['1', 'rules 41 (batch 14): the card may be exiled encoded on a creature you control (a person picks; the AI the most evasive); whenever that creature deals combat damage to a player, a copy is cast free (engine.js cipher41, combat.js, resolve.js cipherCast41); tested with Last Thoughts on Benthic Infiltrator'],
  'ingest': ['1', 'rules 41 (batch 14): combat damage to a player exiles the top card of their library (resolve.js ingest41); tested with Benthic Infiltrator'],
  'ripple': ['1', 'rules 41 (batch 14): a cast trigger: reveal the top N, cast the cards with the same name free, the rest to the bottom (resolve.js ripple41); tested with Surging Flame'],
  'demonstrate': ['1', 'rules 41 (batch 14): a copy for the caster and one for the opponent they choose (a person is asked; the AI when the spell is worth more to it than to the opponent who gains least); tested with Excavation Technique'],
  'forecast': ['1', 'rules 41 (batch 14): used from the hand during your upkeep, once each turn (Game.forecast41; a person is asked); on an instant or sorcery the forecast line was read as part of the spell (stronger than printed), kept for older games; tested with Proclamation of Rebirth and Skyscribing. Proclamation\'s own spell text (up to three cards) is unread'],
  'hidden agenda': ['4', 'conspiracy cards are used only in Conspiracy drafts, which the game doesn\'t have; not simulated (UNSUPPORTED_MECHANICS.md)'],
  'fateseal': ['1', 'rules 42 (batch 15): look at the top N of an opponent\'s library, any number to the bottom (resolve.js fateseal42; a person picks the opponent and top or bottom for each card, the AI bottoms nonland cards); tested with Spin into Myth'],
  'detain': ['1', 'rules 42 (batch 15): until the detainer\'s next turn the permanent can\'t attack, block or activate abilities (Game.detained42, cleared in their untap step); tested with Lyev Decree'],
  'behold': ['2', 'rules 42 (batch 15): "you may behold a X" and "behold a X or pay {N}" as additional costs (Game.cast; a person picks the card or permanent) and "if a X was beheld"; tested with Caustic Exhale and Dispelling Exhale. Behold-and-exile (the Champions), behold on enter (Sarkhan, Dragon Ascendant), several creatures and Molten Exhale\'s flash are unread'],
  'time travel': ['1', 'rules 42 (batch 15): add or remove a time counter on each suspended card and permanent with time counters; the last counter coming off casts a suspended card, ends impending or sacrifices a vanishing permanent (resolve.js timeTravel42; a person is asked for each); tested with Wibbly-wobbly, Timey-wimey and Rift Bolt'],
  'harness': ['1', 'rules 42 (batch 15): harness makes the permanent harnessed; its "∞ —" abilities work only then (effects.js gate harness42, triggers.js); tested with The Soul Stone'],
  'villainous choice': ['2', 'rules 42 (batch 15): the facing player picks one of the two options and only that one happens (resolve.js villain42; the AI the option that costs it less); the older reading did both or half; tested with The Dalek Emperor and Damocles Base. Options the reader can\'t read leave the choice unread (This Is How It Ends), and The Valeyard\'s extra choice is not applied'],
  'recruit': ['1', 'rules 42 (batch 15): draw, discard, and a 1/1 Human Soldier when a nonland card was discarded (resolve.js recruit42); tested with Lake-town Lookout. Sound the Trumpets\' "if that spell\'s mana value was 2 or less" is unread'],
  'empower jace': ['1', 'rules 42 (batch 15): a blue Jace planeswalker token with "−1: Surveil 1" and "−3: Draw a card" is made if you have none, then gets N loyalty (zones.js createJace42); tested with Theorist\'s Proxy. Remnants of Beleren\'s replacement is unread'],
  'assimilate': ['2', 'rules 42 (batch 15): a creature an opponent controls, or a creature card from a graveyard, becomes yours with a +1/+1 counter as a Borg artifact creature (resolve.js assimilate42); tested with Borg Queen, Perfection Manifest. Cards assimilated from among exiled or revealed cards (Borg Cube, Gift of Perfection) and Assimilate the Wounded\'s per-opponent targets are unread'],
  'living metal': ['1', 'rules 43 (batch 16): an artifact creature during its controller\'s turn (Game.refreshUB43, on each state-based check and untap step; undone by a transform); tested with Goldbug'],
  'more than meets the eye': ['1', 'rules 43 (batch 16): cast converted (back face up) for its cost when the full cost is out of reach (mana.js castMode mtmte43, Game.castMtmte43); "convert ~" transforms it back; tested with Goldbug, Humanity\'s Ally'],
  'job select': ['1', 'rules 43 (batch 16): a 1/1 colorless Hero token, then the Equipment is attached to it (the For Mirrodin! effect); tested with Paladin\'s Arms'],
  '∞ (infinity)': ['1', 'rules 42 (batch 15): "∞ — [ability]" works only while harnessed (effects.js gate harness42, triggers.js); tested with The Soul Stone'],
  'teamwork': ['1', 'rules 43 (batch 16): an optional additional cost, tapping creatures with total power N or more (Game.teamCrew43; a person is asked, the AI when those creatures couldn\'t attack anyway), and "if this spell was cast using teamwork"; tested with Heroic Teamwork. Heroic Teamwork\'s own pump and Team Tactics\' teamwork rider are unread'],
  'storied': ['1', 'rules 43 (batch 16): an enduring story once you control three artifacts, Sagas and/or legendary permanents with a storied permanent (Game.refreshUB43) and "as long as / if you have an enduring story"; tested with Ori, Keeper of Songs'],
  'beam me up': ['1', 'rules 43 (batch 16): an instant or sorcery cast from the graveyard for its cost and a creature you control returned to hand (a person picks; the AI its least valuable), then exiled; tested with Boarding Action'],
  'space sculptor': ['4', 'one card (Space Beleren, an Unfinity card); sector designations are not simulated (UNSUPPORTED_MECHANICS.md)'],
  'lander token': ['1', 'rules 43 (batch 16): "{2}, {T}, Sacrifice: search for a basic land, tapped" (zones.js createArtifactToken); tested with Galactic Wayfarer'],
  'mutagen token': ['1', 'rules 43 (batch 16): "{1}, {T}, Sacrifice: a +1/+1 counter on target creature, as a sorcery"; tested with Crustacean Commando'],
  'prepared': ['2', 'rules 43 (batch 16): a preparation card\'s prepare spell (scryfall.js prepareFace); "enters prepared" and "becomes prepared" make a copy in exile its controller may cast (Game.prepare43), which unprepares it; tested with Studious First-Year. Several conditions for becoming prepared are unread (Emeritus of Woe, Scheming Silvertongue)'],
  'expend': ['1', 'rules 43 (batch 16): "whenever you expend N" triggers when the mana spent on spells this turn reaches N (Game.expend43); tested with Bakersbane Duo'],
  'enweb': ['n/a', 'no card has it (Scryfall search, 2026-11-26); listed from a second list of mechanics by mistake'],
  'double agenda': ['4', 'a hidden agenda variant on conspiracy cards, used only in Conspiracy drafts, which the game doesn\'t have (UNSUPPORTED_MECHANICS.md)'],
  'adamant': ['1', 'rules 44 (batch 17): "if at least three [color] mana was spent to cast it" (Game.cast keeps the colors paid; a source of several colors counts for each); 5/8 sampled cards read (18 on Scryfall), 0 before; tested with Foreboding Fruit. Once and Future\'s "instead" and Outmuscle\'s fight are unread'],
  'addendum': ['1', '"if you cast this spell during your main phase" read since rules 25; "if you cast it …" (Auras) since rules 44; 6/8 sampled cards read (10 on Scryfall); tested with Sentinel\'s Mark. Unbreakable Formation and Emergency Powers have other unread text'],
  'battlefront': ['2', '4/8 sampled cards read (8 on Scryfall); "the number of opponents you attacked this turn" is not counted'],
  'bloodrush': ['4', '0/8 sampled cards read (13 on Scryfall): an ability used from the hand by discarding, against an attacking creature; abilities from the hand are only offered in main phases, so it is not simulated (UNSUPPORTED_MECHANICS.md)'],
  'celebration': ['1', 'rules 44 (batch 17): nonland permanents that entered under your control this turn (zones.js entered); 7/8 sampled cards read (11 on Scryfall), 0 before; tested with Armory Mice. Goddric\'s "is a Dragon with base power and toughness 4/4" is unread'],
  'cohort': ['7', '8/8 sampled cards read (9 on Scryfall) (its "tap an untapped Ally" cost)'],
  'council\'s dilemma': ['7', '8/8 sampled cards read (9 on Scryfall)'],
  'descend': ['1', 'rules 44 (batch 17): "if you descended this turn" (700.11, a permanent card put into your graveyard; zones.js move); "descend N" reads the graveyard count; 8/8 sampled cards read (29 on Scryfall), 5 before; tested with Enterprising Scallywag'],
  'domain': ['2', '6/8 sampled cards read (56 on Scryfall); a cost reduction per basic land type (Draco) and an attack tax (Collective Restraint) are unread'],
  'eerie': ['7', '8/8 sampled cards read (16 on Scryfall)'],
  'fathomless descent': ['2', '3/6 sampled cards read (6 on Scryfall); "the number of permanent cards in your graveyard" as a power or an amount is unread'],
  'federation': ['2', '3/7 sampled cards read (7 on Scryfall); "the number of creature types among non-Borg creatures you control" is not counted'],
  'flurry': ['7', '7/7 sampled cards read (11 on Scryfall)'],
  'grandeur': ['4', '0/7 sampled cards read (7 on Scryfall): "Discard another card named ~" as a cost is not read'],
  'infusion': ['2', '4/8 sampled cards read (12 on Scryfall); "if you gained life this turn" is read; the unread cards have other text'],
  'inspired': ['2', '5/8 sampled cards read (19 on Scryfall); "whenever ~ becomes untapped" is read; the unread cards have other text'],
  'join forces': ['2', '3/5 sampled cards read (5 on Scryfall); "each player may pay any amount of mana" is unread on some'],
  'pack tactics': ['1', 'rules 44 (batch 17): "if you attacked with creatures with total power N or greater this combat" (the audit before wrongly counted it as read); 5/8 sampled cards read (8 on Scryfall), 0 before; tested with Gnoll Hunter'],
  'paradox': ['7', '8/8 sampled cards read (9 on Scryfall)'],
  'parley': ['7', '8/8 sampled cards read (10 on Scryfall)'],
  'radiance': ['2', '4/8 sampled cards read (10 on Scryfall); "target creature and each other creature that shares a color with it" is unread'],
  'rally': ['7', '8/8 sampled cards read (16 on Scryfall)'],
  'repartee': ['7', '8/8 sampled cards read (12 on Scryfall)'],
  'rulebreaker': ['4', '0/8 sampled cards read (8 on Scryfall): Commander deck-building exceptions ("a deck with this commander can have …"), not checked by the deck rules'],
  'secret council': ['2', '4/5 sampled cards read (5 on Scryfall); Trap the Trespassers\' vote for creatures is unread'],
  'seek out': ['7', '8/8 sampled cards read (13 on Scryfall)'],
  'strange new worlds': ['2', '4/8 sampled cards read (19 on Scryfall); "the number of differently named lands you control" is not counted'],
  'undergrowth': ['7', '7/8 sampled cards read (13 on Scryfall)'],
  'valiant': ['7', '7/8 sampled cards read (11 on Scryfall); "first time each turn" read'],
  'vivid': ['2', '4/8 sampled cards read (16 on Scryfall); "the number of colors among permanents you control" is not counted'],
  'will of the council': ['2', '0/8 sampled cards read (11 on Scryfall); votes between two named choices ("if time gets more votes") are unread'],
  'battalion': ['2', '5/8 sampled cards read (22 on Scryfall); the condition is read, the unread cards have other text'],
  'spell mastery': ['2', '4/8 sampled cards read (18 on Scryfall); the condition is read, the unread cards have other text'],
  'formidable': ['2', '6/8 sampled cards read (14 on Scryfall); the condition is read, the unread cards have other text'],
  'extra turns': ['1', 'rules 45 (batch 18, 500.7): taken right after the turn they were created in, the most recent first, by whoever was given them (Game.extraTurns45); a chain of more than 40 in a row is stopped and logged as a simulator limit. Before: only the active player\'s, at most 8 in a whole game; tested'],
  'round limit': ['1', 'rules 45 (batch 18): a game stopped by the round limit says so ("round limit: highest life … (a simulator rule)") and learning doesn\'t count it as a win (learn.js); checked with a two-player game limited to one round'],
  'prowl': ['1', 'rules 46 (batch 20): an alternative cost once a source you control with one of its creature types dealt combat damage to a player this turn (combat.js records the types; mana.js castMode prowl46), and "if its prowl cost was paid"; tested with Latchkey Faerie and Stinkdrinker Bandit'],
  'freerunning': ['1', 'rules 46 (batch 20): an alternative cost once an Assassin or a commander you control dealt combat damage to a player this turn; tested with Eagle Vision and Achilles Davenport'],
  'web-slinging': ['1', 'rules 46 (batch 20): an alternative cost with a tapped creature you control returned to hand (a person picks; the AI its least valuable); tested with Spider-Man, Brooklyn Visionary. "X is the returned creature\'s mana value" (Scarlet Spider) is unread'],
  'assist': ['2', 'rules 46 (batch 20): in team games (Two-Headed Giant, Kingdoms) a teammate pays part of the generic cost (a person is asked how much; the AI pays all it can); tested with Huddle Up. Outside teams opponents never help, so no one is asked; Huddle Up\'s "two target players each draw" reads as one draw'],
  'text-changing': ['4', 'layer 3: effects that change words (Magical Hack, Sleight of Mind, Artificial Evolution) are not read or simulated (UNSUPPORTED_MECHANICS.md)'],
  'attractions': ['1', 'rules 48 (batch 19, 718): an "Attractions" section of a decklist (or any Attraction card) is an Attraction deck, shuffled in the command zone; open an Attraction (701.51), roll to visit as the precombat main phase begins and when told to (701.52, 702.159 visit abilities by lit-up number, Scryfall\'s attraction_lights), and the junkyard (718.6); tested with Deadbeat Attendant and Information Booth. The deck builder doesn\'t show the Attraction deck, and "whenever you roll to visit" triggers are unread'],
  'contraptions': ['n/a', 'Contraptions, assemble and cranking are on Unstable\'s silver-bordered cards, legal in no format the table offers'],
  'stickers': ['4', '47 Commander-legal Unfinity cards use stickers and tickets ({TK}); they need sticker sheets, which aren\'t cards in a decklist, so they are not simulated (UNSUPPORTED_MECHANICS.md)'],
  'strive': ['2', 'read (fx.strive), but a spell takes one target, so the extra cost never applies'],
  'level up': ['5', 'no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md)'],
  'squad': ['5', 'no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md)'],
  'haunt': ['5', 'no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md)'],
  'epic': ['5', 'no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md)'],
  'offering': ['5', 'no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md)'],
  'surge': ['5', 'no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md)'],
  'collect evidence': ['5', 'no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md)'],
  'chroma': ['5', 'no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md)'],
  'kinship': ['5', 'no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md)'],
  'augment': ['5', 'no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md)'],
  'sneak': ['5', 'no card among the 3,500 snapshot cards; nothing in the reader or engine (UNSUPPORTED_MECHANICS.md)'],
  'paradigm': ['1', 'rules 34 (batch 7): exiled as it resolves; from the first time, a copy may be cast free at each first main phase (engine.js paradigm34, resolve.js paradigmCast34); tested with Decorum Dissertation'],
  'disturb': ['2', 'rules 34 (batch 7): cast transformed from the graveyard (engine.js castDisturb34) and exiled instead of going to a graveyard (replacements.js moveDefs); tested with Beloved Beggar. A back face that is an Aura (Catlike Curiosity) is not tested'],
  'harmonize': ['2', 'rules 34 (batch 7): cast from the graveyard, one creature tapped lowers the generic part by its power (harmonizePick34), then exiled; tested with Unending Whisper. With {X} in the cost (Nature\'s Rhythm, Zenith Festival) the power lowers only the fixed generic part'],
  'retrace': ['1', 'rules 34 (batch 7): cast from the graveyard with a land card discarded (mana.js castMode retrace34); tested with Flame Jab'],
  'mayhem': ['2', 'rules 34 (batch 7): cast from the graveyard for the mayhem cost if discarded this turn (zones.js discard marks it); tested with Electro\'s Bolt. Mayhem without a cost (a land played from the graveyard: Oscorp Industries) is not handled'],
  'recover': ['2', 'rules 34 (batch 7): when a creature is put into your graveyard, pay to return the card or exile it (zones.js move, resolve.js recover34); tested with Sun\'s Bounty. Recover with a life cost (Garza\'s Assassin) is unread'],
  'scavenge': ['1', 'rules 34 (batch 7): a graveyard ability as a sorcery, +1/+1 counters equal to the card\'s power (engine.js graveAbility); tested with Deadbridge Goliath'],
  'soulshift': ['1', 'rules 34 (batch 7): a dies trigger returning a Spirit card with mana value N or less (each instance separately); tested with Thief of Hope'],
  'gravestorm': ['1', 'rules 34 (batch 7): a copy for each permanent put into a graveyard from the battlefield this turn, each with new targets; tested with Ominous Harvest'],
  'damage prevention': ['2', 'rules 31 (batch 4): permanents through replacements.js damageObjDefs (ordered, shields, statics); 6 cards newly read; player prevention still before-doublers and several prevention cards unread (UNSUPPORTED_MECHANICS.md)'],
  'counter doublers': ['1', 'rules 30 (batch 3): fx.cs30 per card (kinds, permanents, whose, who puts, players); moreCounters and morePlayerCounters for every kind; tested'],
  'layer system': ['2', 'rules 40 and 47 (batches 13 and 21): abilities taken away in one place (layers.js: Blood Moon, Humility, Auras); copy effects (layer 1), control changes (layer 2) and color changes (layer 5) kept with their timestamps, so one ending leaves the newest still in force (Game.ctlApply47, copy47, colorsOf); 7b by timestamp. Text-changing effects (layer 3) are not simulated, and power/toughness below 7b keep a fixed order'],
  'dependency': ['2', 'rules 40 (batch 13): a type change that removes a land\'s abilities (Blood Moon) goes before what those abilities would do (Urborg); Magus of the Moon under Humility. No general dependency ordering (613.8)'],
  'timestamps': ['1', 'rules 47 (batch 21): copy, control and color effects carry timestamps (Game.tsN), as did 7b base power and toughness and permanents entering; tested with Mirage Mirror, Threaten and Control Magic, Grand Architect and Painter\'s Servant'],
  'mana burn': ['n/a', 'not part of current rules (removed in 2010); not wanted for Commander'],
  'ongoing scheme': ['n/a', 'Archenemy schemes are not a format the table offers'],
};
const OPEN = { assist: 701, prowl: 701, 'web-slinging': 701, freerunning: 701 };

// Ability words have no rules meaning (207.2c): the reader matches the condition after them. A word found here in
// public/js means that condition has a reading (not that every card with the word is read).
const COND = { delirium: 'gytypes', domain: 'domain', 'pack tactics': 'total power of', battalion: 'two other creatures', ferocious: 'power 4 or greater', celebration: 'two or more nonland permanents entered', descend: 'permanent cards in your graveyard', hellbent: 'no cards in hand', 'spell mastery': 'two or more instant', formidable: 'total power 8', valiant: 'first time each turn', domain: 'basic land types' };

const rows = M.map(([c, name, re, ]) => {
  const esc = name.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  const rx = new RegExp(re || (/^\w/.test(name) ? `\\b${esc}` : esc), 'g');
  const code = js.filter(([, t]) => rx.test(t) || (rx.lastIndex = 0, false)).map(([f]) => f);
  js.forEach(() => (rx.lastIndex = 0));
  const codeHits = js.reduce((s, [, t]) => s + (t.match(rx) || []).length, 0);
  const testFiles = tests.filter(([, t]) => (t.match(rx) || []).length).map(([f]) => f);
  const k = kw[name] || kw[name.replace(/ counter$/, '')];
  const fullPct = k ? k.full / k.cards : null;
  let status, why;
  if (MANUAL[name]) [status, why] = MANUAL[name];
  else if (!codeHits && k && fullPct >= 0.75) { status = '7'; why = `not named in code; read through its own words (${k.full}/${k.cards} snapshot cards full)`; }
  else if (!codeHits && COND[name] && js.some(([, t]) => t.includes(COND[name]))) { status = '7'; why = `not named in code; its condition is read ("${COND[name]}" in public/js)`; }
  else if (!codeHits) { status = '5'; why = k ? `no mention in public/js; ${k.full}/${k.cards} snapshot cards full` : 'no mention in public/js'; }
  else if (k && /incorrect/.test(k.other) && fullPct < 0.75) { status = '3'; why = `some snapshot cards misread (${k.other})`; }
  else if (OPEN[name] || (k && fullPct < 0.75)) { status = '2'; why = OPEN[name] ? `open in ROADMAP item ${OPEN[name]}` : `only ${k.full}/${k.cards} snapshot cards fully read`; }
  else if (!testFiles.length) { status = '7'; why = 'handled in code, no test names it'; }
  else { status = '1'; why = 'handled and named in tests'; }
  return { category: c, mechanic: name, status, why, code: codeHits, codeFiles: code.length, tests: testFiles.length, testFiles, snapshot: k ? `${k.full}/${k.cards}` : '', roadmap: OPEN[name] || '' };
});

if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 1));
else if (process.argv.includes('--matrix')) {
  // MECHANIC_TEST_MATRIX.md: implemented (by status), tested (a test file names it), interaction-tested (a suite that
  // builds boards of real cards names it: interactions, rules, abilities, mechanics, repairs, completions, replacements,
  // stack, multiplayer, combos, attacks). A name in a test file is a lead, not proof. UI: not measured per mechanic
  const BOARD = new Set(['interactions.mjs', 'rules.mjs', 'abilities.mjs', 'mechanics.mjs', 'repairs.mjs', 'completions.mjs', 'replacements.mjs', 'stack.mjs', 'multiplayer.mjs', 'combos.mjs', 'attacks.mjs']);
  const IMPL = { 1: 'yes', 2: 'partly', 3: 'yes, some cards misread', 4: 'no (plain text)', 5: 'no', 7: 'yes', 'n/a': 'n/a' };
  let cur = '';
  for (const r of rows) {
    if (r.category !== cur) { cur = r.category; console.log(`\n### ${cur}\n\n| Mechanic | Implemented | Tested | Interaction tested | UI checked |\n|---|---|---|---|---|`); }
    const inter = r.testFiles.filter(f => BOARD.has(f));
    console.log(`| ${r.mechanic} | ${IMPL[r.status]} | ${r.tests ? `${r.tests} file${r.tests > 1 ? 's' : ''}` : 'no'} | ${inter.length ? 'yes' : 'no'} | not measured |`);
  }
}
else {
  const NAMES = { 1: 'implemented, tested', 2: 'incomplete', 3: 'incorrect on some cards', 4: 'recognised, not simulated', 5: 'missing', 6: 'not integrated', 7: 'implemented, no test names it', 'n/a': 'out of scope' };
  let cur = '';
  for (const r of rows) {
    if (r.category !== cur) { cur = r.category; console.log(`\n### ${cur}\n\n| Mechanic | Status | Code mentions (files) | Test files | Snapshot full | Roadmap | Why |\n|---|---|---|---|---|---|---|`); }
    console.log(`| ${r.mechanic} | ${r.status} ${NAMES[r.status]} | ${r.code} (${r.codeFiles}) | ${r.tests} | ${r.snapshot} | ${r.roadmap} | ${r.why} |`);
  }
  const by = {}; for (const r of rows) by[r.status] = (by[r.status] || 0) + 1;
  console.log(`\nTotals: ${Object.entries(by).map(([s, n]) => `${s} ${NAMES[s]}: ${n}`).join('; ')} (of ${rows.length})`);
}
