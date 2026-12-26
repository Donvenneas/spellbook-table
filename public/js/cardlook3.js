// What a card should look like in play (Round 14): its colors, what kind of spell it is, what kind of creature it is and
// how its surface shines, read from the card's own type line and text. One reading covers every card, so no card needs
// effects of its own. Only words are read here; nothing in this file touches a game.

/** @typedef {'W' | 'U' | 'B' | 'R' | 'G' | 'C'} Hue */
/** @typedef {{ hues: Hue[], school: string, kind: string, shape: string, finish: string, big: boolean, legend: boolean, types: Record<string, boolean>, bolt: string }} CardLook */

const colorsIn = l => /** @type {Hue[]} */ ((l || []).filter(c => typeof c === 'string' && c.length === 1 && 'WUBRG'.includes(c)));
/** The colors of a card's magic: a land's are the mana it makes; colorless when it has none. @param {any} card @returns {Hue[]} */
export function huesOf(card) {
  const own = colorsIn(card?.colors);
  if (own.length) return own;
  const land = /\bland\b/i.test(card?.typeLine || card?.type_line || '') || card?.fx?.type?.land;
  const made = land ? colorsIn(card.fx?.mana?.colors || card.colorIdentity || card.color_identity) : [];
  return made.length ? made : ['C'];
}

// What a spell or ability does, most telling first: the first line that fits names its school.
/** @type {[string, RegExp][]} */
const SCHOOLS = [
  ['counter', /\bcounter (?:target|up to|all|that|it)\b.{0,60}?\b(?:spell|ability|abilities)\b/],
  ['time', /\btake an extra turn|end the turn\b|extra turns?\b/],
  ['wipe', /\b(?:destroy|exile|return|sacrifices?) (?:all|each)\b|deals? .{0,24}damage to (?:each|all) (?:other )?(?:creature|permanent)|(?:all|each) (?:other )?creatures? (?:gets?|deals?) (?:[-−]|.{0,20}damage)|each player sacrifices/],
  ['reanimate', /(?:return|put)s? .{0,70}(?:creature|permanent|artifact)? ?cards?.{0,50}from .{0,40}graveyards?.{0,30}(?:on)?to the battlefield/],
  ['steal', /\bgain control of\b|exchange control/],
  ['burn', /deals? (?:\d+|x|twice|that much|damage|an amount)[^.]{0,60}damage|deals damage equal/],
  ['exile', /\bexile (?:up to \w+ )?(?:other )?target (?!.{0,40}graveyard)/],
  ['destroy', /\bdestroy (?:up to \w+ )?(?:other )?target\b|target (?:player|opponent) sacrifices|each opponent sacrifices/],
  ['bounce', /return (?:up to \w+ )?(?:other )?target .{0,60}to (?:its|their) owner'?s'? hands?|put target .{0,60}(?:top|bottom) of .{0,20}library/],
  ['fight', /\bfights?\b|deals damage equal to its power/],
  ['weaken', /gets? [-−](?:\d+|x)\/[-−](?:\d+|x)|-1\/-1 counter/],
  ['token', /\bcreates? .{0,80}\btokens?\b/],
  ['regrow', /return .{0,60}cards?.{0,30}from your graveyard to your hand/],
  ['ramp', /search your library for .{0,60}(?:basic land|land|forest|plains|island|swamp|mountain).{0,80}(?:battlefield|hand)|\badd (?:\{|one|two|three|x|an amount)/],
  ['tutor', /search(?:es)? (?:your|their) library/],
  ['discard', /\bdiscards? (?!this)(?:a|an|two|three|x|their|that|\d)/],
  ['draw', /\bdraws? (?:a|two|three|four|five|six|seven|x|that many|cards?|\d)/],
  ['shield', /\b(?:gains?|have|has) (?:hexproof|indestructible|protection|shroud)|prevent (?:all|the next)|phases? out|regenerate/],
  ['pump', /gets? \+(?:\d+|x)\/\+|\+1\/\+1 counters?|double (?:its|target creature's) power|gains? (?:trample|flying|haste|double strike)/],
  ['mill', /\bmills?\b/],
  ['heal', /\bgains? (?:\d+|x|that much|life)[^.]{0,20}life|you gain life/],
  ['copy', /\bcop(?:y|ies)\b/],
  ['drain', /loses? (?:\d+|x|that much|half)[^.]{0,20}life/],
  ['sight', /\bscry\b|\bsurveil\b|look at the top/],
  // (what the lines above don't know: asked last, so nothing they name changes)
  ['counter', /\bexile (?:any number of )?target spells?\b/],
  ['bend', /change the targets? of|choose new targets for/],
  ['blink', /\bexile .{0,120}(?:return|returns) (?:it|them|that card|those cards)\b.{0,40}battlefield/],
  ['reanimate', /return from your graveyard to the battlefield|return the chosen cards to the battlefield/],
  ['regrow', /graveyard gains? flashback|cast spells from your graveyard/],
  ['wipe', /sacrifices the rest|each creature gets? twice|airbend all|attacking creature, its owner puts/],
  ['burn', /damage to each (?:player|of up to|opponent)/],
  ['destroy', /\bdestroy x target\b/], ['exile', /\bexile that creature\b/],
  ['bounce', /return (?:two|up to|any|x|those).{0,60}to their owners?'? ?s?'? hands?|into its owner's library/],
  ['tutor', /search target (?:opponent|player)'s library/],
  ['rally', /additional combat phase|\bgoads?\b|double (?:the power|strike)/],
  ['ramp', /adds? an additional|additional lands?\b|untap all nonland|put (?:all|those|x|any number of) (?:land|permanent|creature)? ?cards?.{0,60}onto the battlefield/],
  ['heal', /double target player's life/],
  ['glimpse', /\b(?:exiles?|reveals?) (?:the top|cards from the top)|exiles? cards from the top/],
  ['silence', /can't (?:cast|lose|be countered|block)|loses? all (?:other )?abilities/],
  ['pump', /\bproliferate\b|\battach\b/],
];
export const SCHOOL_NAMES = [...new Set(SCHOOLS.map(s => s[0])), 'arcane'];

// Kinds of creature, most telling type first (a Zombie Dragon is a dragon). Each kind has its own movement (creatures3.js).
/** @type {[string, string][]} */
const KINDS = [
  ['cosmic', 'eldrazi sliver praetor alien tyranid shapeshifter weird symbiote horror brainiac processor'],
  ['dragon', 'dragon drake wurm hydra sphinx'],
  ['angel', 'angel archon god demigod pegasus unicorn'],
  ['demon', 'demon devil imp nightmare minion thrull efreet tiefling balrog gorgon'],
  ['elemental', 'elemental phoenix incarnation djinn avatar salamander'],
  ['spirit', 'spirit illusion glimmer faerie siren reflection'],
  ['undead', 'zombie skeleton vampire specter wraith shade lich mummy ghoul'],
  ['construct', 'construct golem myr robot thopter servo gnome assembly-worker scarecrow wall gargoyle juggernaut cyberman dalek toy utrom equipment'],
  ['sea', 'merfolk fish kraken leviathan serpent octopus crab whale jellyfish otter squid turtle shark nautilus starfish frog salamander trilobite oyster dolphin'],
  ['plant', 'plant treefolk fungus dryad saproling ooze'],
  ['bird', 'bird bat griffin hippogriff harpy'],
  ['giant', 'giant ogre troll minotaur dinosaur cyclops mammoth elephant behemoth colossus'],
  ['swarm', 'insect spider rat squirrel scorpion slug snail worm mite pest leech nematode'],
  ['mage', 'wizard druid shaman cleric warlock sorcerer artificer bard monk advisor nymph hag witch'],
  ['beast', 'beast cat dog wolf bear snake lizard ape monkey boar goat horse elk ox fox rabbit rhino badger mole antelope camel hyena mongoose wolverine kavu chimera crocodile lhurgoyf raccoon bison echidna sheep sloth possum weasel squid basilisk cockatrice hellion baloth brushwagg'],
  ['warrior', 'human elf goblin soldier warrior knight rogue scout pirate noble ally assassin dwarf halfling orc kor vedalken ninja samurai berserker barbarian archer mercenary rebel kithkin centaur satyr aetherborn citizen peasant ranger pilot hero villain mutant viashino kobold'],
];
const KIND_OF = new Map(KINDS.flatMap(([k, words]) => words.split(' ').map(w => /** @type {[string, string]} */ ([w, k]))));
export const KIND_NAMES = KINDS.map(k => k[0]);

/** The kind of creature a type line describes ('' for no creature). @param {string} typeLine @param {boolean} [artifact] */
export function kindOf(typeLine, artifact = false) {
  const line = String(typeLine || '').split(' // ')[0], [main, sub = ''] = line.split(/\s[—-]\s/);
  if (!/creature|vehicle/i.test(main)) return '';
  const words = sub.toLowerCase().split(/\s+/);
  for (const [k] of KINDS) if (words.some(w => KIND_OF.get(w) === k)) return k;
  return /vehicle/i.test(line) || artifact || /artifact/i.test(main) ? 'construct' : 'beast';
}
/** What a piece of rules text does. @param {string} text */
export function schoolOf(text) {
  const t = String(text || '').toLowerCase().replace(/\([^)]*\)/g, '');
  for (const [k, r] of SCHOOLS) if (r.test(t)) return k;
  return 'arcane';
}

/** @type {WeakMap<object, CardLook>} */
const read = new WeakMap();
const NONE = /** @type {CardLook} */ (Object.freeze({ hues: ['C'], school: 'arcane', kind: '', shape: 'other', finish: '', big: false, legend: false, types: {}, bolt: '' }));
/** Everything about how a card looks in play; worked out once a card. @param {any} card @returns {CardLook} */
export function lookOf(card) {
  if (!card || typeof card !== 'object') return NONE;
  let l = read.get(card);
  if (l) return l;
  const line = String(card.typeLine || card.type_line || ''), main = line.split(/\s—\s/)[0], text = String(card.text ?? card.oracle_text ?? ''), name = String(card.name || '');
  const is = w => new RegExp(`\\b${w}\\b`, 'i').test(main);
  const types = { creature: is('creature'), land: is('land'), artifact: is('artifact'), enchantment: is('enchantment'), planeswalker: is('planeswalker'), instant: is('instant'), sorcery: is('sorcery'), battle: is('battle') };
  const shape = types.creature ? 'creature' : types.planeswalker ? 'planeswalker' : types.instant || types.sorcery ? 'spell' : types.land ? 'land' : types.artifact ? 'artifact' : types.enchantment ? 'enchantment' : types.battle ? 'battle' : 'other';
  const legend = is('legendary'), kind = kindOf(line, types.artifact), hues = huesOf(card), cmc = +card.cmc || 0;
  // the thing a burn spell throws: lightning, fire, or whatever its color throws
  const bolt = /lightning|thunder|shock|bolt|storm|electr|spark|galvanic|volt/i.test(name) ? 'lightning' : /fire|flame|burn|incinerat|blaze|inferno|lava|magma|char|scorch|meteor|ember/i.test(name) ? 'fire' : /\b(?:ice|icy|frost|freez\w*|snow|chill|glaci\w*|cryptic)\b/i.test(name) ? 'ice' : '';
  l = { hues, school: schoolOf(text), kind, shape, legend, types, bolt, big: types.creature && (cmc >= 7 || /\b(dragon|eldrazi|demon|angel)\b/i.test(line)),
    finish: /basic/i.test(main) ? '' : card.rarity === 'mythic' ? 'holo' : legend || card.rarity === 'rare' ? 'etched' : '' };
  read.set(card, l);
  return l;
}
