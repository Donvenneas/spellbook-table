// Rules 68 (second batch of the card audit, 2026-12-27): more words for the second reader. reader67.js asks here only for
// what it could not read itself, so nothing it reads changes, and only in games at rules 68 and later (reader67.js V).
// The parts are the same (nouns, players, amounts, conditions, clauses, triggers, statics); play68.js plays what is new.
import { T, V } from './reader67.js';
import { CREATURE_TYPES, OTHER_TYPES } from './subtypes67.js';
import { parseCostText } from './effects.js';

/** @typedef {any} Env */
const C = (/** @type {string} */ t, x = {}) => ({ c: 'c67', t, ...x });
const YOU = { k: 'you' }, SELF = { k: 'ref', r: 'self' }, THAT = { k: 'ref', r: 'that' }, THOSE = { k: 'ref', r: 'those' };
const ORD = /** @type {Record<string, number>} */ ({ first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7 });
const LANDT = ['plains', 'island', 'swamp', 'mountain', 'forest'];
const not = (/** @type {any} */ a) => C('not', { a });

// ---------- nouns
/** more ends of a noun phrase (reader67.js filt) @param {any} cut @param {any} f @param {(c: any) => void} cmp @param {Env} env */
export function filt68(cut, f, cmp, env) {
  const x68 = (/** @type {any} */ t) => { (f.x68 ||= []).push(t); };
  cut(/ (?:with|that (?:has|have)|that contain) \{x\} in (?:its|their) (?:mana )?costs?$/, () => { x68({ t: 'hasX' }); });
  cut(/ in exile$/, () => { if (f.zone) return false; f.zone = 'exile'; f.zoneOf = 'any'; });
  cut(/ with the same name as the exiled card$/, () => { x68({ t: 'imprintName' }); });
  cut(/ with (?:that|the chosen) name$/, () => { x68({ t: 'chosenName' }); });
  cut(/ of (?:that|the chosen) card type$/, () => { x68({ t: 'chosenKind' }); });
  cut(/ (?:that isn't|that aren't|not) of the chosen (type|color)$/, (/** @type {any} */ m) => { x68({ t: 'notChosen', w: m[1] }); });
  cut(/ with the same name as (?:that (?:creature|card|permanent|spell|token)|it)$/, () => { x68({ t: 'sameName' }); });
  cut(/ (?:that was|that were) put (?:there|into (?:your|a|their) graveyards?)( from the battlefield| from anywhere)? this turn$/, (/** @type {any} */ m) => { x68({ t: 'gyTurn', bf: /battlefield/.test(m[1] || '') }); });
  cut(/ that didn't (attack|enter|enter the battlefield) this turn$/, (/** @type {any} */ m) => { x68({ t: 'didNot', d: m[1].split(' ')[0] }); });
  cut(/ (?:that hasn't|that haven't) (attacked|entered) this turn$/, (/** @type {any} */ m) => { x68({ t: 'didNot', d: m[1] === 'attacked' ? 'attack' : 'enter' }); });
  cut(/ dealt damage by ~ this turn$/, () => { x68({ t: 'hitBySelf' }); });
  cut(/ with no abilities$/, () => { x68({ t: 'vanilla' }); });
  cut(/ with (toxic|cascade|a mana ability|a kicker|flashback|cycling|ward|protection|morph|prowess)$/, (/** @type {any} */ m) => { x68({ t: 'kwText', w: m[1].replace(/^a /, '') }); });
  cut(/ without a mana ability$/, () => { x68({ t: 'kwText', w: 'mana ability', no: true }); });
  cut(/ with (?:(?:a|an|one or more) )?([a-z-]+) counters?$/, (/** @type {any} */ m) => { f.ctr = m[1]; });
  cut(/ (?:that player's opponents|those opponents) control$/, () => false);
  cut(/ (?:the chosen opponent|the chosen player) controls$/, () => { f.ctl = 'that'; });
  cut(/ (?:enchanted player|enchanted opponent) controls$/, () => { x68({ t: 'ctlEnch' }); });
  cut(/ (?:the active player|the player whose turn it is) controls$/, () => { x68({ t: 'ctlActive' }); });
  cut(/ (?:other than|not named) ([a-z][a-z' ,-]+)$/, (/** @type {any} */ m) => { if (/^(?:~|it|this|that)/.test(m[1])) return false; const w = T.word(m[1].replace(/^an? /, '')); if (w && !/ named /.test(m[0])) { (f.also ||= []).push('non:' + w); return; } if (/ named /.test(m[0]) || / named /.test(' ' + m[1])) x68({ t: 'notNamed', n: m[1] }); else return false; });
  cut(/ that (?:share|shares) a (creature|card|land) type with (?:that (?:creature|card|spell|permanent)|it)$/, (/** @type {any} */ m) => { x68({ t: 'shares', w: m[1] }); });
  cut(/ that's one or more colors$/, () => { (f.also ||= []).push('non:colorless'); });
  cut(/ that (?:is|are|'s) (?:both )?([a-z]+) and ([a-z]+)$/, (/** @type {any} */ m) => { const a = T.word(m[1]), b = T.word(m[2]); if (!a || !b) return false; (f.also ||= []).push(a, b); });
  cut(/ (?:in|from) (?:its|their) owner's graveyard$/, () => { f.zone = 'graveyard'; f.zoneOf = 'any'; });
  cut(/ (?:in|from) graveyards$/, () => { f.zone = 'graveyard'; f.zoneOf = 'any'; });
  cut(/ (?:in|from) (?:the )?(?:chosen|enchanted) player's (graveyard|hand)$/, () => false);
  cut(/ under your control$/, () => { f.ctl = 'you'; });
  cut(/ except (?:for )?([a-z ]+)$/, (/** @type {any} */ m) => { const l = m[1].split(/,? and |, /).map((/** @type {string} */ w) => T.word(w.trim())); if (!l.every(Boolean)) return false; (f.also ||= []).push(...l.map((/** @type {any} */ w) => 'non:' + w)); });
  cut(/ controlled by (?:that player|the player)$/, () => { f.ctl = 'that'; });
  cut(/ you've cast this turn$/, () => false);
  void env;
}
/** the front of a noun phrase: "1/1 creature", "face-down permanents" @param {string} s @param {any} f @param {(c: any) => void} cmp */
export function front68(s, f, cmp) {
  const m = s.match(/^(other |another )?(\d+)\/(\d+) (.+)$/); if (!m) return s;
  cmp({ s: 'power', op: '=', v: +m[2] }); cmp({ s: 'toughness', op: '=', v: +m[3] }); void f;
  return (m[1] || '') + m[4];
}
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function noun68(s, env, pol) {
  let m;
  if (/^that ability's source$/.test(s)) return THAT;
  if ((m = s.match(/^(up to one )?(other )?target spell or permanent$/))) return null;
  if ((m = s.match(/^target (.+?) that player controls$/)) && env.trig) { const f = T.filt(m[1] + ' that player controls', env); return f ? { k: 'slot', i: T.addAim(env, { f }, pol) } : null; }
  // "target creature and all other creatures with the same name as that creature"
  if ((m = s.match(/^(target .+?) and (?:all|each) other (.+?) with the same name as (?:that (?:creature|permanent|token|land)|it)$/))) {
    const a = T.noun(m[1], env, pol), f = a?.k === 'slot' && T.filt(m[2], env); return f ? { k: 'named68', a, f } : null;
  }
  if ((m = s.match(/^enchanted (?:creature|permanent) and (?:all|each) other (.+?) with the same name as (?:that (?:creature|permanent)|it)$/))) { const f = T.filt(m[1], env); return f ? { k: 'named68', a: { k: 'ref', r: 'att' }, f } : null; }
  if (/^(?:that (?:creature|permanent) and ~|~ and that (?:creature|permanent))$/.test(s)) return { k: 'many', l: [SELF, THAT] };
  if (/^(?:the creature|the permanent|the token) (?:it|~) (?:blocked|was attached to)$/.test(s)) return null;
  return null;
}
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function who68(s, env, pol) {
  if (s === 'the chosen player' || s === 'the chosen opponent') return { k: 'chosen68' };
  if (/^(?:the|that) attacking player$/.test(s)) return { k: 'atkPl68' };
  if (/^that [a-z]+'s controller$/.test(s) && T.word(s.slice(5).split("'")[0])) return { k: 'ctl' };
  if (s === "that source's controller" || s === "that ability's controller" || s === "that enchantment's controller" || s === "that planeswalker's controller" || s === "that token's controller") return { k: 'ctl' };
  if (s === 'the monarch') return { k: 'monarch68' };
  if (s === 'the player to your left' || s === 'the player to your right') return { k: /left/.test(s) ? 'left68' : 'right68' };
  if (s === 'up to one target opponent') return { k: 'slot', i: T.addAim(env, { player: 'opp', up: true }, pol) };
  if (s === 'one or two target players' || s === 'two target players') { const l = [0, 1].map(i => T.addAim(env, { player: 'any', pgrp: true, ...(i && /^one/.test(s) ? { up: true } : {}) }, pol)); return { k: 'slots', i: l }; }
  return null;
}
// ---------- amounts
/** @param {string} s @param {Env} env @returns {any} */
export function amount68(s, env) {
  let m;
  s = s.replace(/^the /, '');
  if (/^(?:total )?amount of (?:noncombat )?damage dealt to your opponents this turn$/.test(s)) return null;
  if (/^total mana value of other spells you've cast this turn$/.test(s)) return { n: 'castMv68' };
  if (/^(?:amount of )?damage prevented this way$/.test(s)) return { n: 'that' };
  if ((m = s.match(/^(?:amount of )?excess damage(?: dealt)?(?: to (?:it|that creature|those creatures))?(?: this way)?$/))) return { n: 'excess' };
  if ((m = s.match(/^(?:amount of )?mana spent to cast (?:it|~|that spell)$/))) return { n: 'spent', it: !/~/.test(s) };
  if ((m = s.match(/^total (power|toughness|mana value) of (?:the )?(?:sacrificed|exiled|destroyed|discarded|milled) (?:cards|creatures|permanents|artifacts)$/))) return { n: 'sum', s: m[1], of: THOSE };
  if ((m = s.match(/^(power|toughness|mana value) of (.+)$/))) { const no = T.noun(m[2], env); return no ? { n: 'stat', s: m[1], of: no } : null; }
  if ((m = s.match(/^(greatest|highest) (power|toughness|mana value) among (.+)$/))) { const f = T.filt(m[3], env); return f ? { n: 'max', s: m[2], f } : null; }
  if ((m = s.match(/^greatest number of cards (?:a|any) player(?: has)? discarded(?: this way)?$/))) return null;
  if (/^number of cards in the hand of the opponent with the most cards in hand$/.test(s)) return { n: 'mostHand68' };
  if (/^number of times (?:this ability has resolved|~ has been kicked)(?: this turn)?$/.test(s)) return null;
  if ((m = s.match(/^(\d+) minus (.+)$/))) { const a = T.amount('the ' + m[2], env) ?? T.amount(m[2], env); return a == null ? null : { n: 'max0', a: { n: 'add', a: +m[1], b: { n: 'mul', k: -1, a } } }; }
  if ((m = s.match(/^(?:the )?difference$/))) return null;
  if ((m = s.match(/^(?:your|their) starting life total$/))) return { n: 'start68' };
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function count68(s, env) {
  let m;
  if ((m = s.match(/^differently named (.+)$/))) { const f = T.filt(m[1], env); return f ? { n: 'diff68', by: 'name', f } : null; }
  if ((m = s.match(/^different (powers|mana values|names|toughnesses) among (.+)$/))) { const f = T.filt(m[2], env); return f ? { n: 'diff68', by: m[1] === 'names' ? 'name' : m[1] === 'powers' ? 'power' : m[1] === 'toughnesses' ? 'toughness' : 'mana value', f } : null; }
  if (/^times you've cast your commander from the command zone this game$/.test(s) || /^times you've cast a commander from the command zone this game$/.test(s)) return { n: 'cmdCasts68' };
  if ((m = s.match(/^opponents? (?:who|that) (.+)$/))) { const c = T.cond('that player ' + m[1], env); return c ? { n: 'oppsWho68', c } : null; }
  if ((m = s.match(/^players? (?:who|that) (.+)$/))) { const c = T.cond('that player ' + m[1], env); return c ? { n: 'oppsWho68', c, all: true } : null; }
  if (/^cards? in (?:enchanted player's|the chosen player's) hand$/.test(s)) return { n: 'hand', w: { k: /chosen/.test(s) ? 'chosen68' : 'attpl' } };
  if (/^cards? in (?:its|that creature's) owner's hand$/.test(s)) return { n: 'hand', w: { k: 'own' } };
  if (/^cards? in an opponent's hand$/.test(s)) return { n: 'mostHand68' };
  if (/^cards? in (?:that player's|their) (?:library|graveyard)$/.test(s)) return /library/.test(s) ? { n: 'lib', w: { k: 'that' } } : { n: 'gy68', w: { k: 'that' } };
  if (/^cards? in your graveyard$/.test(s)) return { n: 'gy68', w: YOU };
  if (/^cards? you've (?:discarded|cycled or discarded) this turn$/.test(s)) return { n: 'turnN68', key: 'disc68' };
  if (/^lands? you've played this turn$/.test(s)) return null;
  if ((m = s.match(/^([a-z ]+?) you've sacrificed this turn$/))) { const f = T.filt(m[1], env); return f ? { n: 'sacN68', f } : null; }
  if ((m = s.match(/^mana symbols? in (?:its|that spell's|that card's) mana cost$/))) return null;
  if ((m = s.match(/^(\w+) mana symbols? in the mana costs of (?:permanents|cards) you control$/))) return null;
  if ((m = s.match(/^(.+?) (?:that entered|that have entered)(?: the battlefield)? under your control this turn$/))) { const f = T.filt(m[1], env); return f ? { n: 'count', f: { ...f, ctl: 'you', entered: true } } : null; }
  return null;
}
// ---------- conditions
/** @param {string} s @param {Env} env @returns {any} */
export function cond68(s, env) {
  let m; const N = (/** @type {string} */ w) => { const n = T.num(w); return typeof n === 'number' ? n : null; };
  const op = (/** @type {string | undefined} */ w) => (w === 'more' || w === 'greater' ? '>=' : w ? '<=' : '=');
  if (/^(?:it|~) was bargained$|^(?:the )?gift was promised$|^~'s additional cost was paid$|^(?:it|~) was cast using teamwork$|^evidence was collected$/.test(s)) return C('extra68', { w: /bargain/.test(s) ? 'kicked' : /gift/.test(s) ? 'gift' : /teamwork/.test(s) ? 'team' : /evidence/.test(s) ? 'evidence' : 'cost' });
  if ((m = s.match(/^(?:it|~) was cast from (a graveyard|your graveyard|exile|anywhere other than your hand|your hand)$/)) || (m = s.match(/^you cast (?:it|~) from (your graveyard|exile|anywhere other than your hand)$/))) return m[1].startsWith('anywhere') ? C('and', { a: C('youCast'), b: not(C('youCast', { hand: true })) }) : C('castZone', { z: /graveyard/.test(m[1]) ? 'graveyard' : m[1] === 'exile' ? 'exile' : 'hand' });
  if ((m = s.match(/^mana from a treasure was spent to (?:cast (?:it|~|that spell)|activate this ability)$/))) return /activate/.test(s) ? null : C('treasure68', { it: !/~/.test(s) });
  if (/^no mana was spent to cast (?:it|that spell)$/.test(s)) return not(C('spent', { n: 1, it: true }));
  if (/^you weren't the starting player$/.test(s)) return C('notFirst68');
  if (/^you haven't cast a spell from your hand this turn$/.test(s)) return not(C('castHand68'));
  if ((m = s.match(/^you control (\w+) or more creatures with different powers$/)) && N(m[1])) return C('cmp', { a: { n: 'diff68', by: 'power', f: { ctl: 'you', alts: [['creature']] } }, op: '>=', b: N(m[1]) });
  if ((m = s.match(/^you control (\w+) or more (.+?) with the same name$/)) && N(m[1])) { const f = T.filt(m[2], env); return f ? C('sameN68', { f, n: N(m[1]) }) : null; }
  if (/^you(?:'ve)? discarded a card this turn$/.test(s)) return C('cmp', { a: { n: 'turnN68', key: 'disc68' }, op: '>=', b: 1 });
  if ((m = s.match(/^you(?:'ve)? sacrificed (?:(\w+) or more|an?) (.+?) this turn$/))) { const f = T.filt(m[2], env); return f ? C('cmp', { a: { n: 'sacN68', f }, op: '>=', b: m[1] ? N(m[1]) || 1 : 1 }) : null; }
  if ((m = s.match(/^(an opponent|you|that player|they|defending player) (?:has|have) (\w+) or (more|fewer) cards in (?:your|their) (graveyard|library)$/)) && N(m[2]) != null) return C('zoneN68', { w: m[1], z: m[4], n: N(m[2]), op: op(m[3]) });
  if ((m = s.match(/^(\w+) or more cards are in your graveyard$/)) && N(m[1]) != null) return C('zoneN68', { w: 'you', z: 'graveyard', n: N(m[1]), op: '>=' });
  if ((m = s.match(/^(\w+) or more (.+?) cards are in your graveyard$/)) && N(m[1]) != null) { const f = T.filt(m[2] + ' card in your graveyard', env); return f ? C('cmp', { a: { n: 'count', f }, op: '>=', b: N(m[1]) }) : null; }
  if ((m = s.match(/^there's an? (.+? card) in your graveyard$/))) { const f = T.filt(m[1] + ' in your graveyard', env); return f ? C('cmp', { a: { n: 'count', f }, op: '>=', b: 1 }) : null; }
  if ((m = s.match(/^your library has (\w+) or (more|fewer) cards(?: in it)?$/)) && N(m[1]) != null) return C('zoneN68', { w: 'you', z: 'library', n: N(m[1]), op: op(m[2]) });
  if (/^no creatures attacked this turn$/.test(s)) return not(C('anyAtk68'));
  if (/^you didn't attack(?: with a creature)? this turn$/.test(s)) return not(C('attacked'));
  if ((m = s.match(/^(~|it|that creature) (?:didn't attack|hasn't attacked) this turn$/))) return not(C('didTurn', { of: T.noun(m[1], env), d: 'attacked' }));
  if ((m = s.match(/^(\w+) or more creatures are attacking( you)?$/)) && N(m[1])) return C('cmp', { a: { n: 'count', f: { alts: [['attacking', 'creature']], ...(m[2] ? { atkYou: true } : {}) } }, op: '>=', b: N(m[1]) });
  if (/^an? (?:creature is|one or more creatures are) attacking you$/.test(s)) return C('atkMe');
  if ((m = s.match(/^you have exactly (\d+) life$/))) return C('life', { w: 'you', n: +m[1], op: '=' });
  if (/^it's your combat phase$|^it's combat on your turn$/.test(s)) return C('step', { s: 'combat', you: true });
  if (/^you(?:'ve)? played a land this turn$/.test(s)) return C('landPlayed68');
  if ((m = s.match(/^(?:(\w+) or more|another|an?) (.+?) (?:entered|entered the battlefield) under your control this turn$/))) { const f = T.filt((/^another/.test(s) ? 'other ' : '') + m[2], env); return f ? C('ctl', { w: 'you', f: { ...f, entered: true }, op: '>=', n: m[1] ? N(m[1]) || 1 : 1 }) : null; }
  if (/^you've cast both a creature spell and a noncreature spell this turn$/.test(s)) return C('and', { a: C('castF', { f: { alts: [['creature', 'spell']] }, n: 1 }), b: C('castF', { f: { alts: [['non:creature', 'spell']] }, n: 1 }) });
  if ((m = s.match(/^you've cast (\w+) or more (.+? spells) this turn$/)) && N(m[1])) { const f = T.filt(m[2], env); return f ? C('castF', { f, n: N(m[1]) }) : null; }
  if ((m = s.match(/^creatures you control have total (power|toughness) (\d+) or (greater|less)$/)) || (m = s.match(/^the total (power|toughness) of creatures you control is (\d+) or (greater|less)$/))) return C('cmp', { a: { n: 'sum', s: m[1], of: { k: 'all', f: { ctl: 'you', alts: [['creature']] } } }, op: op(m[3]), b: +m[2] });
  if (/^you've completed a dungeon$/.test(s)) return C('old', { o: { c: 'dungeonDone' } });
  if (/^(?:~|it) is paired with another creature$/.test(s)) return C('paired');
  if ((m = s.match(/^(an opponent|you|that player|a player|defending player) (?:has|have) (\w+) or more (poison|energy|experience|rad) counters$/)) && N(m[2]) != null) return C('pctr68', { w: m[1], kind: m[3], n: N(m[2]) });
  if (/^(?:it's|it is) not a token$|^it isn't a token$/.test(s)) return C('is', { of: { k: 'ref', r: 'it' }, f: { alts: [['nontoken']] } });
  if ((m = s.match(/^(~|it|that creature|enchanted creature|equipped creature|that land|that permanent|that card|that spell) (?:is|was|'s) (?:both )?(?:an? )?([a-z -]+?)(?: card| permanent)?$/))) { const f = T.filt(m[2] + (T.isNoun(m[2].split(' ').pop() || '') ? '' : ' permanent'), env), of = T.noun(m[1], env); return f && of ? C('is', { of, f }) : null; }
  if ((m = s.match(/^(~|it|that creature) (?:is|was) (?:an? )?(.+)$/)) && m[2].split(/ or (?:an? )?/).length > 1) { const l = m[2].split(/ or (?:an? )?/).map(w => T.word(w)); const of = T.noun(m[1], env); return l.every(Boolean) && of ? C('is', { of, f: { alts: l.map(w => [w]) } }) : null; }
  if (/^~ is in your graveyard$/.test(s)) return C('zone', { of: SELF, z: 'graveyard' });
  if (/^~ is in exile$/.test(s)) return C('zone', { of: SELF, z: 'exile' });
  if (/^~ is your commander$/.test(s)) return C('is', { of: SELF, f: { alts: [['commander']], own: 'you' } });
  if (/^a card is exiled with (?:~|it)$|^there is a card exiled with ~$/.test(s)) return C('cmp', { a: { n: 'count', f: { alts: [['card']], zone: 'exile', zoneOf: 'any', with: true } }, op: '>=', b: 1 });
  if (/^it isn't a mana ability$/.test(s)) return C('true68');
  if (/^this is the first time this ability has resolved this turn$/.test(s)) return C('firstTime68');
  if ((m = s.match(/^this ability has been activated (\w+) or more times this turn$/)) && N(m[1])) return C('acts68', { n: N(m[1]) });
  if ((m = s.match(/^that player controls (?:more|fewer) .+ than you$/))) return null;
  if ((m = s.match(/^you (?:exiled|returned|destroyed|sacrificed|milled|discarded|revealed) (?:an?|one or more) (.+?) (?:card )?this way$/))) { const f = T.filt(m[1], env); return f ? C('cmp', { a: { n: 'way2', f }, op: '>=', b: 1 }) : null; }
  if ((m = s.match(/^an? (.+?) (?:card |permanent )?(?:was|is|were) (?:discarded|sacrificed|destroyed|returned|exiled|milled|put onto the battlefield|put into your hand) this way$/))) { const f = T.filt(m[1].replace(/ card$/, ''), env); return f ? C('cmp', { a: { n: 'way2', f }, op: '>=', b: 1 }) : null; }
  if (/^(?:a player|that player|an opponent) was dealt damage this way$|^a player is dealt damage this way$/.test(s)) return C('plHit68');
  if ((m = s.match(/^(~|it|that creature) dealt damage to an opponent this turn$/))) return C('hitOpp68', { of: T.noun(m[1], env) });
  if ((m = s.match(/^no opponent has (\w+) or more cards in hand$/)) && N(m[1])) return not(C('hand', { w: 'an opponent', n: N(m[1]), op: '>=' }));
  if (/^you're not the monarch$/.test(s)) return not(C('monarch'));
  if ((m = s.match(/^(?:it|that card|that spell|the exiled card|the revealed card)(?:'s mana value is| has mana value) (?:less than or equal to|(\d+) or (less|greater)|)(.*)$/)) && (m[1] || m[3])) { const v = m[1] ? +m[1] : T.amount(m[3], env); return v == null ? null : C('stat', { of: THAT, s: 'mana value', op: m[1] ? op(m[2]) : '<=', v }); }
  if ((m = s.match(/^(?:that spell|the spell cast this way)(?:'s mana value is) (\d+) or less$/))) return C('stat', { of: THAT, s: 'mana value', op: '<=', v: +m[1] });
  if (/^the two creatures? (?:have|has) the same controller$/.test(s)) return null;
  if ((m = s.match(/^you control (.+?) and (.+)$/))) { const a = T.cond('you control ' + m[1], env), b = a && T.cond('you control ' + m[2], env); return a && b ? C('and', { a, b }) : null; }
  if ((m = s.match(/^you don't control (?:an? |any )?(.+)$/))) { const f = T.filt(m[1], env); return f ? C('ctl', { w: 'you', f, op: '=', n: 0 }) : null; }
  if ((m = s.match(/^(an opponent|each opponent|that player|a player|defending player) (?:doesn't|don't) control (?:an? |any )?(.+)$/))) { const f = T.filt(m[2], env); return f ? C('ctl', { w: m[1], f, op: '=', n: 0 }) : null; }
  if (/^its controller has no cards in hand$/.test(s)) return C('hand', { w: 'its controller', n: 0, op: '=' });
  if ((m = s.match(/^you control the (.+?) with the greatest (power|toughness|mana value)(?: or tied for the greatest \2)?$/))) { const f = T.filt(m[1], env); return f ? C('greatest', { f, s: m[2] }) : null; }
  if ((m = s.match(/^you've put (?:a|one or more) counters? on a creature this turn$|^you put a counter on a creature this turn$/))) return C('putCtr68');
  return null;
}
// ---------- triggers
const PL = /** @type {Record<string, string>} */ ({ you: 'you', 'an opponent': 'opp', 'a player': 'any', 'each opponent': 'opp', 'each player': 'any', 'enchanted player': 'attpl', 'another player': 'opp', 'one or more opponents': 'opp', 'the chosen player': 'chosen' });
/** @param {string} s @param {Env} env @returns {any[] | null} */
export function trigger68(s, env) {
  let m; const E = (/** @type {string} */ ev, x = {}) => [{ ev, ...x }];
  // the ends any event can have: a turn, a state, the first time
  if (!env.vars.in68) {
    env.vars.in68 = true;
    try {
      if ((m = s.match(/^(.+?) for the first time each turn$/))) { const t = T.trigger(m[1], env); return t && t.map(x => ({ ...x, first68: true })); }
      if ((m = s.match(/^(.+?) during your turn$/))) { const t = T.trigger(m[1], env); return t && t.map(x => ({ ...x, iff68: C('turn', { you: true }) })); }
      if ((m = s.match(/^(.+?) during (?:each of your turns)$/))) { const t = T.trigger(m[1] + ' each turn', env); return t && t.map(x => ({ ...x, iff68: C('turn', { you: true }) })); }
      if ((m = s.match(/^(.+?) during (?:an|each) opponent's turn$/))) { const t = T.trigger(m[1], env) || T.trigger(m[1] + ' each turn', env); return t && t.map(x => ({ ...x, iff68: C('turn', { you: false }) })); }
      if ((m = s.match(/^(.+?) during combat$/))) { const t = T.trigger(m[1], env); return t && t.map(x => ({ ...x, iff68: C('step', { s: 'combat' }) })); }
      if ((m = s.match(/^(.+?) during your main phase$/))) { const t = T.trigger(m[1], env); return t && t.map(x => ({ ...x, iff68: C('main') })); }
      if ((m = s.match(/^(.+?),? while (.+)$/)) && (m[2] !== 'saddled')) { const c = T.cond(m[2], env), t = c && T.trigger(m[1], env); return t && t.map(x => ({ ...x, iff68: c })); }
      if ((m = s.match(/^(when|whenever) (.+?) (enters?|attacks?|dies|blocks) or (?:is |becomes )?(turned face up|attacks|enters|dies|leaves the battlefield|is turned face up|becomes tapped|becomes the target of a spell|deals damage)$/))) { const sg = (/** @type {string} */ v) => v.replace(/^(enter|attack)$/, '$1s'), a = T.trigger(`when ${m[2]} ${sg(m[3])}`, env), b = a && T.trigger(`when ${m[2]} ${m[4] === 'turned face up' ? 'is turned face up' : m[4]}`, env); return a && b ? [...a, ...b] : null; }
      // (a team's names, "Aang and Katara": "whenever ~ enter or attack")
      if (/^(?:when|whenever) ~ (?:enter|attack|die)\b/.test(s)) { const t = T.trigger(s.replace(/\b(enter|attack|die)\b/g, '$1s'), env); if (t) return t; }
    } finally { env.vars.in68 = false; }
  }
  if ((m = s.match(/^((?:when|whenever) ~ .+?) and (when|whenever) it (.+)$/))) { const a = T.trigger(m[1], env), b = a && T.trigger(`${m[2]} ~ ${m[3]}`, env); return a && b ? [...a, ...b] : null; }
  if ((m = s.match(/^whenever ~ attacks while saddled$/))) return E('attack', { self: true, iff68: C('is', { of: SELF, f: { alts: [['saddled']] } }) });
  if ((m = s.match(/^when ~ becomes level (\d)$/))) return E('level', { self: true, n: +m[1] });
  if (/^when you unlock this door$/.test(s)) return E('door', { self: true });
  if (/^(?:whenever )?you fully unlock a room$|^whenever you fully unlock a room$/.test(s)) return E('unlocked', { who: 'you' });
  if ((m = s.match(/^at (?:the )?end of combat( on your turn)?$/))) return E('endCombat', { whose: m[1] ? 'you' : 'any' });
  if ((m = s.match(/^at the beginning of (.+)$/))) {
    const t = m[1], st = (/** @type {string} */ ev, /** @type {string} */ whose) => E(ev, { whose });
    if (/^the chosen player's upkeep$/.test(t)) return st('upkeep', 'chosen');
    if (/^the upkeep of enchanted (?:enchantment|planeswalker|vehicle)'s controller$/.test(t)) return st('upkeep', 'attctl');
    if (/^the end step of enchanted (?:creature|permanent|land|artifact)'s controller$/.test(t)) return st('endStep', 'attctl');
    if (/^the draw step of enchanted (?:creature|permanent|land|artifact)'s controller$/.test(t)) return st('drawStep', 'attctl');
    if (/^enchanted (?:player|opponent)'s end step$/.test(t)) return st('endStep', 'attpl');
    if (/^enchanted (?:player|opponent)'s draw step$/.test(t)) return st('drawStep', 'attpl');
    if (/^combat on enchanted (?:player|opponent)'s turn$/.test(t)) return st('begCombat', 'attpl');
    if (/^each of enchanted player's postcombat main phases$/.test(t)) return st('main2', 'attpl');
    if (/^combat on each player's turn$/.test(t)) return st('begCombat', 'any');
    if (/^each postcombat main phase$/.test(t)) return st('main2', 'any');
    if (/^each other player's draw step$/.test(t)) return st('drawStep', 'opp');
    if (/^each main phase$/.test(t)) return [...st('main1', 'any'), ...st('main2', 'any')];
    if (/^the monarch's end step$/.test(t)) return st('endStep', 'monarch');
    return null;
  }
  s = s.replace(/^(?:when|whenever) /, '');
  const F = (/** @type {string} */ x) => T.filt(x.replace(/^(?:one or more|an?|another) /, a => (a === 'another ' ? 'other ' : '')), env);
  const O = (/** @type {string} */ x) => { if (x === '~') return { self: true }; if (/^(?:enchanted|equipped|fortified) (?:creature|permanent|land|artifact|planeswalker|enchantment|vehicle)$/.test(x)) return { att: true }; const q = x.match(/^~ (?:or|and\/or) (?:another|one or more other) (.+)$/); if (q) { const f = F(q[1]); return f ? { f: { ...f, other: false }, orSelf: true, ...(/one or more/.test(x) ? { once: true } : {}) } : null; } if (!/^(?:an?|another|one or more) /.test(x)) return null; const f = F(x); return f ? { f, once: /^one or more /.test(x) } : null; };
  if ((m = s.match(/^(one or more creatures.*?|an? .+?) attack(?:s)? you and (?:aren't|isn't) blocked$/))) { const o = O(m[1]); return o ? E('unblocked', { ...o, how68: 'you' }) : null; }
  if ((m = s.match(/^you cast or copy (.+)$/))) { const t = T.trigger('whenever you cast ' + m[1], env); return t && [...t, ...t.map(x => ({ ...x, ev: 'copied' }))]; }
  if ((m = s.match(/^you cast (?:an?|your) kicked spell$/))) return E('cast', { who: 'you', f: { alts: [['spell']], x68: [{ t: 'kicked' }] } });
  if (/^~ mutates$/.test(s)) return E('mutated', { self: true });
  if ((m = s.match(/^~ and at least (one|two|three|four|five) other (.*?)creatures? attacks?$/))) { const n = T.num(m[1]), f = m[2].trim() ? T.filt(m[2] + 'creature', env) : null; if (m[2].trim() && !f) return null; return E('youAttack', { n: Number(n) + (f ? 0 : 1), selfIn: true, ...(f ? { f: { ...f, other: true } } : {}) }); }
  if ((m = s.match(/^(?:enchanted land|(a|an) (.+?)) is tapped for mana$/))) { if (!m[1]) return E('manaTap', { att: true }); const f = T.filt(m[2], env); return f ? E('manaTap', { f }) : null; }
  if ((m = s.match(/^(you|an opponent|a player|enchanted player) taps? (enchanted land|~|an? (.+?)) for mana$/))) { const f = m[3] ? T.filt(m[3], env) : null; if (m[3] && !f) return null; return E('manaTap', { who: PL[m[1]], ...(f ? { f } : m[2] === '~' ? { self: true } : { att: true }) }); }
  if ((m = s.match(/^enchanted player is attacked$|^a player attacks enchanted player(?: with one or more creatures)?$/))) return E('youAttack', { who: 'any', at68: 'attpl' });
  if ((m = s.match(/^(you|an opponent|a player|enchanted player) attacks? (you|one of your opponents|enchanted player|enchanted opponent|one or more of your opponents|a player|one or more planeswalkers you control)(?: with (?:one or more (.+?)|an? (.+?)))?$/))) { if (/planes/.test(m[2])) return null; const f = m[3] || m[4] ? T.filt((m[3] || m[4]).replace(/^creatures?$/, 'creature'), env) : null; if ((m[3] || m[4]) && !f) return null; return E('youAttack', { who: PL[m[1]], at68: m[2] === 'you' ? 'you' : /enchanted/.test(m[2]) ? 'attpl' : m[2] === 'a player' ? 'any' : 'opp', ...(f ? { f, n: 1 } : {}) }); }
  if (/^one or more of your opponents are attacked$/.test(s)) return E('youAttack', { who: 'any', at68: 'opp' });
  if ((m = s.match(/^(.+?) becomes (unattached from|attached to) an? (?:permanent|creature)$/))) { const o = O(m[1]); return o?.self ? E(m[2][0] === 'u' ? 'unattached' : 'attached', o) : null; }
  if ((m = s.match(/^(.+?) becomes the target of (?:a|an) (spell or ability|spell|ability|aura spell)( an opponent controls| you control| your opponents control)?$/))) { const o = O(m[1]); if (!o || /^a/.test(m[2])) return null; return E('targeted', { ...o, spell: m[2] === 'spell', opp: /oppon/.test(m[3] || ''), mine68: / you control/.test(m[3] || '') }); }
  if ((m = s.match(/^~ (crews a vehicle|saddles a mount|saddles a mount or crews a vehicle|becomes crewed)$/))) return E(/becomes/.test(m[1]) ? 'crewed' : 'crews', { self: true, how68: /saddles a mount or/.test(m[1]) ? 'both' : /saddles/.test(m[1]) ? 'saddle' : 'crew' });
  if ((m = s.match(/^(?:~|(an? .+?)) is put into (?:a|your) graveyard from (anywhere|your library)$/)) && !m[1]) return E('toGySelf', { from: m[2] });
  if ((m = s.match(/^(.+?) deals? combat damage to (a player or battle|a player or planeswalker|one or more of your opponents|your opponents|one or more players|an opponent or battle|enchanted player|defending player|a player alone)$/))) { const o = O(m[1]); return o ? E('dmg', { ...o, combat: true, to: m[2] === 'enchanted player' ? 'attpl' : /oppon/.test(m[2]) ? 'opp' : 'player' }) : null; }
  if ((m = s.match(/^(.+?) deals? damage to (your opponents|one or more of your opponents|a creature or opponent|enchanted player)$/)) && !/creature or/.test(m[2])) { const o = O(m[1]); return o ? E('dmg', { ...o, combat: false, to: m[2] === 'enchanted player' ? 'attpl' : 'opp' }) : null; }
  if ((m = s.match(/^(.+?) deals? combat damage to a player who (.+)$/))) { const o = O(m[1]), c = o && T.cond('that player ' + m[2], env); return c ? E('dmg', { ...o, combat: true, to: 'player', iff68: c }) : null; }
  if ((m = s.match(/^~ or another (.+?) is turned face up$/))) { const o = O(`~ or another ${m[1]}`); return o ? E('faceUp', o) : null; }
  if ((m = s.match(/^another (.+?) is turned face up$/))) { const o = O(`another ${m[1]}`); return o ? E('faceUp', o) : null; }
  if ((m = s.match(/^an ability of equipped creature is activated$/))) return E('activated', { att: true });
  if ((m = s.match(/^(you|an opponent|a player) activates? an ability(?: of (?:an? )?(.+?))?(?:(?:,)? (?:if it isn't|that isn't) a mana ability)?$/))) { const f = m[2] ? T.filt(m[2], env) : null; return m[2] && !f ? null : E('activated', { who: PL[m[1]], ...(f ? { f } : {}) }); }
  if ((m = s.match(/^~ (?:dies|is put into a graveyard from the battlefield) or is put into exile from the battlefield$/))) return E('leave', { self: true, tos68: ['graveyard', 'exile'] });
  if ((m = s.match(/^you roll (?:a|an) (\d+)( or higher)?$/)) || (m = s.match(/^you roll a natural (20)()$/))) return E('rolled', { roll68: +m[1], up68: !!m[2] });
  if ((m = s.match(/^(you|an opponent|another player|a player) becomes? the monarch$/))) return E('monarch', { who: PL[m[1]] });
  if ((m = s.match(/^a creature dealt damage by equipped creature this turn dies$/))) return E('die', { f: { alts: [['creature']] }, bySelf: true, byAtt68: true });
  if ((m = s.match(/^(.+?) attacks a player alone$/))) { const o = O(m[1]); return o ? E('attack', { ...o, how: 'alone' }) : null; }
  if ((m = s.match(/^you sacrifice ~ or another (.+)$/))) { const f = T.filt(m[1], env); return f ? E('sac', { who: 'you', f }) : null; }
  if ((m = s.match(/^an? (.*?)cards? leaves your graveyard$/))) { const f = T.filt((m[1] || '') + 'card', env); return f ? E('gyLeave', { f }) : null; }
  if ((m = s.match(/^(you|an opponent) sacrifices? an? (.+?) or discards? an? (.+?)$/))) { const a = T.filt(m[2], env), b = T.filt(m[3], env); return a && b ? [...E('sac', { who: PL[m[1]], f: a }), ...E('discard', { who: PL[m[1]], f: b })] : null; }
  if ((m = s.match(/^an? (.+?) an opponent owns enters(?: the battlefield)? under your control$/))) { const f = T.filt(m[1], env); return f ? E('enter', { f: { ...f, ctl: 'you', own: 'notyou' } }) : null; }
  if ((m = s.match(/^(you|an opponent|a player|enchanted player) draws? (?:your|their) (\w+) card each turn$/)) && ORD[m[2]]) return E('draw', { who: PL[m[1]], nth: ORD[m[2]] });
  if ((m = s.match(/^(one or more opponents|an opponent|one or more players) loses? life$/))) return E('loseLife', { who: /oppon/.test(m[1]) ? 'opp' : 'any', once: true, any68: true });
  if ((m = s.match(/^(?:a counter is|one or more counters are) put on (.+)$/)) || (m = s.match(/^you put (?:a counter|one or more counters) on (.+)$/))) { const o = O(m[1]); return o ? E('ctrPut', { ...o, any68: true, by: /^you/.test(s) ? 'you' : null }) : null; }
  if ((m = s.match(/^(?:one or more )?([a-z-]+) counters? (?:is|are) put on (.+)$/))) { const o = O(m[2]); return o ? E('ctrPut', { ...o, any68: true, kind68: m[1], by: null }) : null; }
  if ((m = s.match(/^you put one or more ([+-]\d\/[+-]\d|[a-z]+) counters on (.+)$/))) { const o = O(m[2]); return o ? E('ctrPut', { ...o, any68: true, kind68: m[1], by: 'you' }) : null; }
  if ((m = s.match(/^damage that would be dealt to you is prevented$/))) return E('prevented', { who: 'you' });
  if ((m = s.match(/^(an opponent|a player) casts a spell during their turn$/))) return E('cast', { who: PL[m[1]], f: { alts: [['spell']] }, own68: true });
  if ((m = s.match(/^a player wins a coin flip$/))) return E('wonFlip', { any68: true });
  if ((m = s.match(/^(an opponent|a player) loses the game$/))) return E('lostGame', { who: PL[m[1]] });
  if ((m = s.match(/^you cast (.+?) that targets only ~$/)) || (m = s.match(/^you cast (.+?) that targets only an? (.+)$/)) || (m = s.match(/^you cast (.+?) that targets only a single (.+)$/))) { const f = T.filt(m[1].replace(/^an? /, ''), env), f2 = m[2] ? T.filt(m[2].replace(/^single /, ''), env) : null; if (!f || (m[2] && !f2)) return null; return E('heroic', { ...(f2 ? { f: f2 } : { self: true }), f2: f, only68: true }); }
  if ((m = s.match(/^you activate a loyalty ability(?: of (.+))?$/))) { if (!m[1]) return E('loyalty', { who: 'you' }); const f = m[1] === 'enchanted planeswalker' ? null : T.filt(m[1].replace(/^an? /, ''), env); return m[1] === 'enchanted planeswalker' ? E('loyalty', { who: 'you', att: true }) : f ? E('loyalty', { who: 'you', f }) : null; }
  if ((m = s.match(/^(~|.+?) becomes untapped$/))) { const o = O(m[1]); return o ? E('untapped', o) : null; }
  if ((m = s.match(/^one or more (.+?) are returned to (?:their owners' hands?|hand)$/)) || (m = s.match(/^an? (.+?) is returned to (?:your|its owner's|a player's|an opponent's) hand$/))) return null;
  if ((m = s.match(/^you attack with creatures with total power (\d+) or greater$/)) || (m = s.match(/^you attack while creatures you control have total power (\d+) or greater$/))) return E('youAttack', { iff68: C('cmp', { a: { n: 'sum', s: 'power', of: { k: 'all', f: { ctl: 'you', alts: [/ with total/.test(s) ? ['attacking', 'creature'] : ['creature']] } } }, op: '>=', b: +m[1] }) });
  if ((m = s.match(/^(.+?) (?:is|are) dealt (?:excess )(noncombat |combat )?damage$/))) return null;
  if ((m = s.match(/^another player (gains|loses) life$/))) return E(m[1] === 'gains' ? 'gainLife' : 'loseLife', { who: 'opp' });
  if ((m = s.match(/^one or more (.+?) you control enter(?: the battlefield)?(?: under your control)?$/))) { const f = T.filt(m[1] + ' you control', env); return f ? E('enter', { f, once: true }) : null; }
  return null;
}
// ---------- actions
/** a sentence that belongs to the one before it: true when it is taken in, a list of actions, or null
 * @param {string} s @param {Env} env @param {any[]} ops @param {string[]} ss @param {number} i @returns {any} */
export function rider68(s, env, ops, ss, i) {
  let m; const prev = ops[ops.length - 1]; if (!prev) return null;
  const has = (/** @type {string[]} */ k) => T.findOp(prev, k), old = ops.findLast(o => o.op === 'oldfx');
  if (prev.op === 'multi68' && !prev.to && (m = s.match(/^(?:reveal (?:them|those cards)(?:,| and)?(?: and)? )?(?:then )?put (?:them|those cards) (into your hand|onto the battlefield( tapped)?)(?:,? (?:then|and) shuffle)?$/))) { prev.to = /hand/.test(m[1]) ? 'hand' : 'battlefield'; prev.tapped = !!m[2]; return true; }
  if (/^the flashback cost is equal to (?:its|that card's) mana cost$/.test(s)) return T.findOp(prev, ['flashback68']) || (old && /lashback/.test(JSON.stringify(old.e))) ? true : null;
  if (/^if (?:it|that card) doesn't have suspend, it gains suspend$/.test(s)) { const d = has(['time68', 'timeCtr68']); if (!d) return null; d.suspend = true; return true; }
  if (/^exile the rest$/.test(s) && ops.some(o => T.findOp(o, ['look', 'among']))) return [{ op: 'rest68', to: 'exile' }];
  // "if that spell would be put into a graveyard, exile it instead"
  if (/^if (?:that spell|it|that card|a spell cast this way|an instant or sorcery spell cast this way|the spell|a card cast this way) would be put into (?:a|your|its owner's) graveyard(?: this turn| this way)?, exile it instead$/.test(s)) { const d = has(['castFree', 'mayPlay', 'castAmong', 'castHand', 'castSlot']) || ops.map(o => T.findOp(o, ['castFree', 'mayPlay', 'castAmong', 'castHand', 'castSlot'])).find(Boolean); if (!d) return null; d.gone68 = true; return true; }
  if (/^you may choose new targets for (?:the copy|that copy|the copies|those copies|it|them|the additional copy)$/.test(s) && old && /cop(?:y|ies)/i.test(JSON.stringify(old.e))) return true;
  if (/^you may choose new targets for (?:the copy|the copies|those copies|it)$/.test(s) && (has(['copyN68', 'copyThat68', 'copyAb68']) || (prev.op === 'watch68' && /"copyN68"|"copySpell"/.test(JSON.stringify(prev))))) return true;
  // "you may spend mana as though it were mana of any color to cast it"
  if (/^(?:(?:if you cast a spell this way|and),? )?(?:you may spend mana as though it were mana of any (?:color|type)|mana of any type can be spent) to cast (?:it|them|that spell|those spells|that card|spells this way|spells from among those cards|the exiled card)$/.test(s)) { const d = has(['mayPlay']); if (!d) return null; d.any68 = true; return true; }
  if (/^you may look at (?:it|that card|those cards|the exiled cards?|them) for as long as (?:it remains|they remain|that card remains) exiled$/.test(s)) return true;
  if (/^(?:it|they|that creature|those creatures) can't be regenerated(?: this turn)?$/.test(s) && old) return null;
  if (/^(?:if (?:that creature|it|a creature dealt damage this way) would die this turn, exile it instead)$/.test(s) && old) return [{ op: 'oldT' }, { op: 'exileIfDies' }];
  if (/^the damage can't be prevented$/.test(s)) { const d = has(['damage']); if (!d) return null; d.noPrev68 = true; return true; }
  if (/^until end of turn, you don't lose this mana as steps and phases end$/.test(s)) { const d = has(['mana']); if (!d) return null; d.keep68 = true; return true; }
  if (/^(?:repeat this process once|then repeat this process once)$/.test(s)) return null;
  // "… put the rest on the bottom of your library in a random order" after some were taken
  if ((m = s.match(/^(?:then )?(?:put|shuffle) (?:the rest|the other(?: cards?)?|all other cards revealed this way|the remaining cards|those cards|the cards not cast this way|all cards exiled this way that weren't cast|the exiled cards that weren't cast|the rest of the exiled cards|the rest of the revealed cards|the rest of those cards) (on the bottom of (?:your|their) library(?: in (?:a random|any) order)?|into (?:your|their) graveyard|into (?:your|their) hand|into (?:your|their) library|on top of (?:your|their) library in any order)$/)) && ops.some(o => T.findOp(o, ['look', 'among', 'castAmong', 'exTop', 'castFree', 'until', 'mill']))) return [{ op: 'rest68', to: /bottom/.test(m[1]) ? 'bottom' : /graveyard/.test(m[1]) ? 'graveyard' : /hand/.test(m[1]) ? 'hand' : /on top/.test(m[1]) ? 'top' : 'shuffle' }];
  if ((m = s.match(/^if you don't(?: cast (?:it|that card|the card|that spell)(?: this way)?)?, (?:you )?put (?:it|that card|the exiled card) into your hand$/)) && has(['castFree', 'may', 'until'])) return [{ op: 'handIf68' }];
  if (/^then those creatures fight each other$|^those creatures fight each other$/.test(s) && (env.aims.length >= 2)) return [{ op: 'fight', a: { k: 'slot', i: env.aims.length - 2 }, b: { k: 'slot', i: env.aims.length - 1 } }];
  if (/^each of those creatures? deals damage equal to its power to the other$/.test(s) && env.aims.length >= 2) return [{ op: 'fight', a: { k: 'slot', i: env.aims.length - 2 }, b: { k: 'slot', i: env.aims.length - 1 } }];
  if (/^then each player who searched their library this way shuffles$|^(?:each player|that player|they|its controller|those players) shuffles?(?: their library)?$/.test(s)) return [{ op: 'nop' }];
  // "it gains haste": the token or creature just made, for good; "they gain haste until end of turn"
  void ss; void i;
  return null;
}
/** "when you next cast an instant or sorcery spell this turn, …", "until your next turn, whenever …": a trigger that lasts a while
 * @param {string} s @param {Env} env @returns {any} */
export function watch68(s, env) {
  let m, next = false, once = false, at = '', rest = '', bind = false; const eot = /^until end of turn, when/.test(s);
  if ((m = s.match(/^until your next turn, (when(?:ever)? .+)$/))) { next = true; s = m[1]; } else if ((m = s.match(/^until end of turn, (when(?:ever)? .+)$/))) s = m[1];
  else if (!/^when(?:ever)? .*\bthis turn, /.test(s)) return null;
  for (const x of s.matchAll(/, /g)) {
    at = s.slice(0, x.index); rest = s.slice(/** @type {number} */ (x.index) + 2);
    if (!next && !eot && !/ this turn$/.test(at) && !/^until end/.test(s) && !/this turn/.test(at)) continue;
    at = at.replace(/ this turn$/, ''); once = /^when |\byou next\b/.test(at) && !/^whenever /.test(at);
    let t = at.replace(/^when you next cast /, 'whenever you cast ').replace(/^when you next (attack|activate)/, 'whenever you $1');
    const cast = /^whenever you cast /.test(t); bind = false;
    if (/^when(?:ever)? (?:that (?:creature|permanent|token|planeswalker)|it|the chosen creature)\b/.test(t)) { bind = true; t = t.replace(/^(when(?:ever)?) (?:that (?:creature|permanent|token|planeswalker)|it|the chosen creature)\b/, '$1 ~'); }
    const e0 = T.newEnv(), ev = T.trigger(t, e0); if (!ev || e0.aims.length) continue;
    let iff = null, r = rest; if (r.startsWith('if ')) for (const y of r.matchAll(/, /g)) { const c = T.cond(r.slice(3, y.index)); if (c) { iff = c; r = r.slice(/** @type {number} */ (y.index) + 2); break; } }
    const e2 = { ...T.newEnv(), trig: ev, vars: { nextCast: cast } }, ops = T.body(r, e2); if (!ops) continue;
    if (bind && !env.vars.named && !env.aims.length) return null;
    return { op: 'watch68', bind, once, next, l: ev.map((/** @type {any} */ w) => ({ ev: 'w67', w: { ...w, ...(bind ? { self: false } : {}) }, ...(iff ? { iff } : {}), effects: T.pack(e2, ops, rest) })) };
  }
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function clause68(s, env) {
  let m;
  { const w = watch68(s, env); if (w) return w; }
  if ((m = s.match(/^(you|each opponent|target opponent|that player) gets? an emblem with "(.+)"$/))) {
    const w = T.who(m[1], env, m[1] === 'you' ? 1 : -1), t = m[2].replace(/this emblem/g, '~'), q = /^you have no maximum hand size\.?$/.test(t) ? null : T.quoted(t); if (!w) return null;
    if (!q) return /^you have no maximum/.test(t) ? { op: 'noMaxEver', w } : null; if (q.ab) return null; return { op: 'emblem68', w, fx: q };
  }
  if ((m = s.match(/^(target player|target opponent|each player|each opponent|that player)'s life total becomes (.+)$/))) { const w = T.who(m[1], env, 0), n = w && T.amount(m[2].replace(/ they control$/, ' that player controls'), env); return n == null || !w ? null : { op: 'setLife', w, n }; }
  if ((m = s.match(/^(?:that creature|it|that spell) enters with (an|a|two|three|x) additional \+1\/\+1 counters? on it$/)) && env.trig) { const n = T.amount(m[1], env); return n == null ? null : { op: 'gift68', ctr: n }; }
  if ((m = s.match(/^(?:that spell|it) gains (haste|trample|vigilance|lifelink)(?: until end of turn)?$/)) && env.vars.nextCast) return { op: 'gift68', kw: [m[1]] };
  if ((m = s.match(/^(?:that creature|it|~|target .+?|enchanted creature) (?:gains|has) flashback until end of turn$|^(target .+?|each .+?|it|that card) gains? flashback until end of turn$/))) { const no = T.noun((m[1] || s).replace(/ gains? flashback.*/, ''), env, 1); return no ? { op: 'flashback68', on: no } : null; }
  if ((m = s.match(/^choose (artifact|creature|enchantment|land|planeswalker|instant|sorcery)(?:, (\w+))*(?:,? or (\w+))$/))) { const l = s.slice(7).split(/,? or |, /); return l.every(x => ['artifact', 'creature', 'enchantment', 'land', 'planeswalker', 'instant', 'sorcery'].includes(x)) ? { op: 'kind68', l } : null; }
  if (/^choose a card type$/.test(s)) return { op: 'kind68', l: ['creature', 'instant', 'sorcery', 'artifact', 'enchantment', 'planeswalker', 'land'] };
  if ((m = s.match(/^choose a (nonland |creature |)card name(?: other than a basic land card name)?$/))) return { op: 'name68', what: m[1].trim() };
  if ((m = s.match(/^search (target player|target opponent|that player|its controller|each opponent)'s graveyard, hand, and library for (?:(any number of|up to \w+|all) )?cards? with (?:that|the chosen) name and exile them$/))) { const w = T.who(m[1], env, -1); return w ? { op: 'extract68', w, n: /^up to/.test(m[2] || '') ? T.num(/** @type {string} */ (m[2]).slice(6)) : 99 } : null; }
  if ((m = s.match(/^search (its controller|that player|its owner)'s graveyard, hand, and library for (?:any number of|all) cards with the same name as (?:that (?:card|spell|creature|permanent|land)|it) and exile them$/))) { const w = T.who(m[1], env, -1); return w ? { op: 'extract68', w, n: 99, same: true } : null; }
  if ((m = s.match(/^(target .+?|~|it) becomes an? (artifact|enchantment)( creature)?(?: in addition to its other types)? until end of turn$/))) { const on = T.noun(m[1], env, 0); return on ? { op: 'kindTurn68', on, w: [m[2], ...(m[3] ? ['creature'] : [])] } : null; }
  if (/^choose any number of target (?:opponents|players)$/.test(s)) { const w = T.who(s.slice(7), env, -1); return w ? { op: 'choosePls68', w } : null; }
  if (/^take two extra turns after this one$/.test(s)) return { op: 'old', w: YOU, e: { k: 'extraTurn', n: 2 } };
  if ((m = s.match(/^exile (.+?) with (an?|two|three|four|five|\w+) time counters on it$/))) { const on = T.noun(m[1], env, -1), n = T.num(m[2]); return on && n != null ? { op: 'time68', on, n } : null; }
  if (/^put (?:a|two|three|four) time counters? on (?:it|that card)$/.test(s)) return { op: 'timeCtr68', n: T.num(s.split(' ')[1]) };
  if ((m = s.match(/^the next (.*?)spell you cast this turn has (convoke|improvise|delve)$/))) { const f = m[1].trim() ? T.filt(m[1] + 'spell', env) : null; return m[1].trim() && !f ? null : { op: 'nextKw68', kw: m[2], ...(f ? { f } : {}) }; }
  if ((m = s.match(/^airbend (.+)$/))) { const on = T.noun(m[1], env, 0); return on ? { op: 'airbend68', on } : null; }
  if (/^copy that ability$/.test(s) && env.trig) return { op: 'copyAb68' };
  if ((m = s.match(/^create ([a-z][a-z' ]+), a legendary (.+)$/))) return T.clause(`create a legendary ${m[2].replace(/ tokens?\b/, (/** @type {string} */ x) => `${x} named ${/** @type {any} */ (m)[1]}`)}`, env);
  if ((m = s.match(/^counter that spell or ability(?: unless (?:its controller|that player) pays (\{\d+\}))?$/))) return { op: 'ward68', ...(m[1] ? { cost: m[1] } : {}) };
  // "until the end of your next turn, you may play that card": the time said first
  if ((m = s.match(/^(until the end of your next turn|until end of turn|this turn|until your next end step|for as long as (?:it remains|they remain|that card remains|those cards remain|the card remains|the cards remain) exiled), (you may (?:play|cast) .+)$/))) return T.clause(`${m[2]} ${m[1]}`, env);
  if ((m = s.match(/^for as long as (?:it|that card|the card) remains exiled, its owner may (?:play|cast) it$/))) return { op: 'mayPlay', w: YOU, owner68: true, until: 'ever' };
  if ((m = s.match(/^you may (play|cast) (it|that card|those cards|them|one of those cards|one of them|(?:the )?cards? exiled this way|the exiled cards?|the revealed card|lands and cast spells from among (?:them|those cards|cards exiled this way)|spells from among (?:them|those cards|cards exiled this way)|cards exiled this way|that spell|any number of spells from among (?:them|those cards))( without paying (?:its|their) mana costs?)?(?: (this turn|until end of turn|until the end of your next turn|until your next end step|for as long as (?:it remains|they remain|that card remains|those cards remain|the card remains|the cards remain) exiled))(?:,? and (?:you may spend mana as though it were mana of any (?:color|type)|mana of any type can be spent) to cast (?:it|them|that spell|those spells))?$/)))
    return { op: 'mayPlay', w: YOU, cast: m[1] === 'cast' && !/lands and/.test(m[2]), until: /next turn/.test(m[4]) ? 'next' : /next end step/.test(m[4]) ? 'nextEnd' : /as long/.test(m[4]) ? 'ever' : 'turn', free: !!m[3], ...(/one of/.test(m[2]) ? { one68: true } : {}), ...(/mana of any/.test(s) ? { any68: true } : {}) };
  // copies of a card, cast at once
  if ((m = s.match(/^copy (that card|it|the exiled card|those cards|them|each of those cards|the exiled cards)$/)) && env.vars.named) return { op: 'copyCard68' };
  if ((m = s.match(/^you may cast (?:the|that) cop(?:y|ies)( without paying (?:its|their) mana costs?)?$/))) return { op: 'castCopy68', free: !!m[1] };
  if ((m = s.match(/^you may cast (target .+?|up to one target .+?)( without paying its mana cost)?$/))) { const no = T.noun(m[1], env, 1); return no?.k === 'slot' ? { op: 'castSlot', on: no, free: !!m[2] } : null; }
  if ((m = s.match(/^you may cast (target .+?) this turn(, and mana of any type can be spent to cast that spell| without paying its mana cost)?$/)) || (m = s.match(/^until end of turn, you may cast (target .+?)( without paying its mana cost)?$/))) { const no = T.noun(m[1], env, 1); return no?.k === 'slot' ? [{ op: 'choose', on: no }, { op: 'mayPlay', w: YOU, cast: true, until: 'turn', free: /without/.test(m[2] || ''), ...(/any type/.test(m[2] || '') ? { any68: true } : {}) }] : null; }
  if ((m = s.match(/^copy (?:it|~|this spell) for each (.+)$/))) { const n = T.count(m[1], env) || T.count(m[1].replace(/^time /, 'times '), env); return n ? { op: 'copyN68', n } : null; }
  if ((m = s.match(/^all creatures able to block (target creature|that creature|it) this turn do so$/))) { const on = T.noun(m[1], env, 1); return on ? { op: 'lureAll68', on } : null; }
  if ((m = s.match(/^(target .+?|~|it|that land|up to one target .+?) becomes the basic land type of your choice until end of turn$/))) { const on = T.noun(m[1], env, 0); return on ? { op: 'landType68', on, to: 'pick' } : null; }
  if ((m = s.match(/^(target .+?|~|it|that land|up to one target .+?|enchanted land) becomes an? (plains|island|swamp|mountain|forest) until end of turn$/))) { const on = T.noun(m[1], env, 0); return on ? { op: 'landType68', on, to: m[2] } : null; }
  if ((m = s.match(/^(target .+?|~) becomes an artifact creature with (?:base )?power and toughness each equal to its mana value until end of turn$/))) { const on = T.noun(m[1], env, 1); return on ? { op: 'golem68', on } : null; }
  if ((m = s.match(/^choose two target (.+?)(?: controlled by the same (?:player|opponent))?$/)) && !/ controlled by/.test(s)) { const f = T.filt(m[1], env); if (!f) return null; const g = env.aims.length, i = [0, 1].map(() => T.addAim(env, { f, grp: g }, 0)); return { op: 'choose', on: { k: 'slots', i } }; }
  // costs that change for a while: "Armor Wars", "Elspeth Conquers Death"
  if ((m = s.match(/^(?:(the next) )?(.*?)spells? (you cast|your opponents cast)(?: this turn)? costs? \{(\d+)\} (less|more) to cast( until your next turn| this turn)?$/)) && (/ this turn/.test(s) || m[6])) { const f = m[2].trim() ? T.filt(m[2] + 'spell', env) : { alts: [['spell']] }; return f ? { op: 'turnCost68', f, n: (m[5] === 'more' ? 1 : -1) * +m[4], who: /you cast/.test(m[3]) ? 'you' : 'opp', once: !!m[1], next: /next turn/.test(m[6] || '') } : null; }
  if (/^exchange control of two target /.test(s)) { const f = T.filt(s.replace('exchange control of two target ', ''), env); if (!f) return null; const g = env.aims.length, i = [0, 1].map(() => T.addAim(env, { f, grp: g }, 0)); return { op: 'swap68', a: { k: 'slot', i: i[0] }, b: { k: 'slot', i: i[1] } }; }
  if ((m = s.match(/^exchange control of (target .+?) and (target .+?|~|another target .+?)$/)) || (m = s.match(/^exchange control of (~) and (target .+?)$/))) { const a = T.noun(m[1], env, 1), b = a && T.noun(m[2], env, -1); return a && b ? { op: 'swap68', a, b } : null; }
  if ((m = s.match(/^(?:the )?owner of (target .+?|that .+?) (shuffles it into their library|puts it on their choice of the top or bottom of their library|puts it on the bottom of their library|puts it on top of their library)$/))) return T.clause(`${m[1]}'s owner ${m[2]}`, env);
  if ((m = s.match(/^its owner puts it on their choice of the top or bottom of their library$/))) return { op: 'move', on: THAT, to: 'bottom', w: YOU, choice: true };
  if ((m = s.match(/^choose target creature$|^choose target permanent$/))) { const no = T.noun(s.slice(7), env, 0); return no ? { op: 'choose', on: no } : null; }
  if (/^two target players exchange life totals$/.test(s)) { const w = T.who('two target players', env, 0); return { op: 'swapLife68', a: { k: 'slot', i: w.i[0] }, b: { k: 'slot', i: w.i[1] } }; }
  if ((m = s.match(/^excess damage is dealt to that creature's controller instead$/))) return { op: 'spill68' };
  if ((m = s.match(/^(?:it|they|that (?:creature|token|permanent)|those (?:creatures|tokens)|the tokens?) enters? (?:the battlefield )?(tapped and attacking|tapped|attacking)$/))) return { op: 'state68', tapped: /tapped/.test(m[1]), att: /attack/.test(m[1]) };
  if ((m = s.match(/^(~|it|that creature|enchanted creature|target .+?) attacks (that player|target player|target opponent|enchanted player) this (?:turn|combat) if able$/))) { const on = T.noun(m[1], env, 0), w = on && T.who(m[2], env, -1); return on && w ? { op: 'mustAt68', on, w } : null; }
  if ((m = s.match(/^~ deals (\d+|x|that much) damage to each of (up to )?(one or two|two|three|x|any number of|one, two, or three|four)( other)? (?:targets|target (.+))$/))) {
    const n = T.amount(m[1], env), f = m[5] ? T.filt(m[5], env) : null, k = /^one or/.test(m[3]) ? 2 : /three$/.test(m[3]) ? 3 : m[3] === 'any number of' || m[3] === 'x' ? 5 : Number(T.num(m[3])); if (n == null || (m[5] && !f)) return null;
    const g = env.aims.length, i = Array.from({ length: k }, (_, j) => T.addAim(env, { ...(f ? { f } : { any: true }), grp: g, ...(m[2] || /^any|^one/.test(m[3]) && (j > 0 || /^any/.test(m[3])) ? { up: true } : {}), ...(m[3] === 'x' ? { up: true, xth: j } : {}) }, -1));
    return { op: 'damage', from: SELF, n, to: [{ k: 'slots', i }], who: [], each68: true };
  }
  if ((m = s.match(/^~ deals (.+?) damage to (?:the player or planeswalker (?:that creature|it) is attacking|the player that creature is attacking)$/))) { const n = T.amount(m[1], env); return n == null ? null : { op: 'damage', from: SELF, n, to: [], who: [{ k: 'def' }] }; }
  // "damage to each creature without flying and each player": both, and "each creature and each player"
  if ((m = s.match(/^(~|it) deals (\d+|x|that much) damage to each (.+?) and each (player|opponent|other player)$/))) { const f = T.filt(m[3], env), n = T.amount(m[2], env), w = T.who('each ' + m[4], env); return f && n != null && w ? { op: 'damage', from: m[1] === '~' ? SELF : { k: 'ref', r: 'it' }, n, to: [{ k: 'all', f }], who: [w] } : null; }
  if ((m = s.match(/^(~|it) deals that much damage to (.+)$/))) { const t = T.target(m[2], env); return t ? { op: 'damage', from: m[1] === '~' ? SELF : { k: 'ref', r: 'it' }, n: { n: 'that' }, ...t } : null; }
  if ((m = s.match(/^(?:target .+?|that player|target player|target opponent) can't gain life (?:this turn|for the rest of the game)$/)) || /^(?:your opponents|players) can't gain life this turn$/.test(s)) { const w = T.who(s.replace(/ can't gain life.*/, ''), env, -1); return w && !/rest of/.test(s) ? { op: 'noGain68', w } : null; }
  if ((m = s.match(/^return (?:all|each) (?:cards?|creature cards?|permanent cards?) exiled with (?:~|it) to the battlefield(?: under (their owners'|their owner's|your) control)?$/))) return { op: 'move', on: { k: 'all', f: { alts: [['card']], zone: 'exile', zoneOf: 'any', with: true } }, to: 'battlefield', w: YOU, under: /your/.test(m[1] || '') ? 'you' : 'owner' };
  if ((m = s.match(/^creature spells you (?:cast|control)(?: this turn)? can't be countered(?: this turn)?$|^spells you (?:cast|control) (?:this turn )?can't be countered(?: this turn)?$/))) return { op: 'uncounter68', w: YOU, creature: /^creature/.test(s) };
  if ((m = s.match(/^(you|you and permanents you control|permanents you control|you and creatures you control|target .+?|~|it) gains? hexproof from (.+?) until end of turn$/))) {
    const l = m[2].split(/,? and from |,? and |, from |, /).map(w => T.filt(w.replace(/^from /, '') + ' source')); if (l.some(x => !x)) return null;
    const on = /^you$/.test(m[1]) ? null : /^you and/.test(m[1]) ? T.noun(m[1].slice(8), env) : T.noun(m[1], env, 1); return { op: 'hexFrom68', you: /^you/.test(m[1]), on, l };
  }
  if (/^you and (.+?) gain (.+)$/.test(s) && (m = s.match(/^you and (.+?) gain (hexproof)( until .+)$/))) { const b = T.clause(`${m[1]} gain ${m[2]}${m[3]}`, env); return b ? [{ op: 'hexYou68' }, b].flat() : null; }
  if (/^you gain hexproof until end of turn$/.test(s)) return { op: 'hexYou68' };
  if ((m = s.match(/^you may put any number of (.+?) from your hand onto the battlefield( tapped)?$/)) || (m = s.match(/^you may put (up to two .+?|up to three .+?|an? .+?) from your hand (?:and\/or graveyard )?onto the battlefield( tapped)?$/))) { const no = T.noun(`${/^you may put any/.test(s) ? 'any number of ' : ''}${m[1]} from your hand`, env); return no?.k === 'pick' ? { op: 'may', w: YOU, yes: [{ op: 'move', on: no, to: 'battlefield', w: YOU, under: 'you', ...(m[2] ? { tapped: true } : {}), ...(/graveyard/.test(s) ? { gyToo68: true } : {}) }] } : null; }
  if ((m = s.match(/^each (player|opponent) chooses? (an? .+?|two .+?) they control, then sacrifices the rest$/))) return null;
  if ((m = s.match(/^damage that would reduce your life total to less than (\d+) reduces it to \1 instead(?: this turn)?$/)) || (m = s.match(/^until end of turn, damage that would reduce your life total to less than (\d+) reduces it to \1 instead$/))) return { op: 'floor68', n: +m[1] };
  if ((m = s.match(/^(~|it|that creature|enchanted creature|equipped creature|target .+?) (?:gains|has) (?:haste|vigilance|trample|flying) and attacks this turn if able$/))) return null;
  if ((m = s.match(/^(.+?) become(?:s)? the target of .+$/))) return null;
  if ((m = s.match(/^(.+?) loses? all other (?:card types|types|creature types)$/))) return null;
  if ((m = s.match(/^for each (.+?), (its controller|that player|you) (.+)$/))) { const f = T.filt(m[1], env); if (!f || f.zone) return null; const b = T.body(`${m[2]} ${m[3]}`, { ...T.newEnv(), trig: true }); return b ? { op: 'forEach68', f, body: b } : null; }
  if ((m = s.match(/^for each (land|creature|artifact|enchantment|permanent)([^,]*), (destroy|exile|tap|untap) that \1( .+)?$/))) { const f = T.filt(m[1] + m[2], env); if (!f || f.zone) return null; const b = T.body(`${m[3]} it${m[4] || ''}`, { ...T.newEnv(), trig: true }); return b ? { op: 'forEach68', f, body: b } : null; }
  if ((m = s.match(/^for each (opponent|player), (.+)$/)) && !/target/.test(m[2])) { const b = T.body(m[2], { ...T.newEnv(), trig: true }); return b ? { op: 'forPl68', w: { k: m[1] === 'player' ? 'each' : 'opps' }, body: b } : null; }
  if ((m = s.match(/^(?:its|that creature's|that permanent's|that land's) controller may (search their library for .+?),? then shuffles?$/))) { const w = { k: 'ctl' }, b = T.does(m[1], w, env); return b ? { op: 'may', w, yes: [b].flat() } : null; }
  return null;
}
/** @param {string} s @param {any} w @param {Env} env @returns {any} */
export function does68(s, w, env) {
  let m; const NW = T.NW;
  if (/^skip your next turn$/.test(s)) return { op: 'skipTurn68', w, pol: -1 };
  if ((m = s.match(/^skip (?:your|their) next (draw|untap) step$/))) return { op: 'skipStep68', w, s: m[1], pol: -1 };
  if (/^can't gain life this turn$/.test(s)) return { op: 'noGain68', w, pol: -1 };
  if (/^can't play lands this turn$/.test(s)) return { op: 'noLand68', w, pol: -1 };
  if (/^have no maximum hand size until your next turn$/.test(s)) return { op: 'noMaxTurn68', w };
  if (/^discard any number of cards$/.test(s)) return { op: 'discAny68', w };
  if ((m = s.match(/^discard up to (\w+) cards$/))) { const n = T.num(m[1]); return n == null ? null : { op: 'discAny68', w, max: n }; }
  if ((m = s.match(/^discard (?:all the cards in|the cards in) (?:your|their) hand$/))) return { op: 'discard', w, n: 'all', pol: -1 };
  if ((m = s.match(/^draw that many cards (plus|minus) (one|two|\d+)$/))) { const n = T.num(m[2]); return { op: 'draw', w, n: { n: 'add', a: { n: 'that' }, b: m[1] === 'plus' ? n : -Number(n) }, pol: 1 }; }
  if (/^discard (?:those cards|them|the chosen cards?|the revealed cards?|that card)$/.test(s)) return { op: 'discardIt', w };
  if ((m = s.match(new RegExp(`^reveal (${NW}) cards? at random from (?:your|their) hand$`)))) return { op: 'revRand68', w, n: T.num(m[1]), pol: -1 };
  if (/^reveal a card at random from (?:your|their) hand$/.test(s)) return { op: 'revRand68', w, n: 1, pol: -1 };
  if ((m = s.match(/^choose (an?|one|two|up to one|up to two) (.*?)cards?(?: with (.+?))? from (?:it|among them|those cards)$/)) || (m = s.match(/^choose (one|two|an?) of (?:them|those cards)()$/))) { const f = T.filt(`${m[2] || ''}card${m[3] ? ` with ${m[3]}` : ''}`, env); return f ? { op: 'fromHand', f, n68: /two/.test(m[1]) ? 2 : 1, ...(/up to/.test(m[1]) ? { up68: true } : {}) } : null; }
  if ((m = s.match(/^exile (an?|one|two) (.*?)cards?(?: with (.+?))? from (?:it|among them|their hand)$/)) && /it$|them$/.test(s)) { const f = T.filt(`${m[2] || ''}card${m[3] ? ` with ${m[3]}` : ''}`, env); return f ? [{ op: 'fromHand', f, n68: m[1] === 'two' ? 2 : 1 }, { op: 'exile', on: THOSE, w: YOU }] : null; }
  if ((m = s.match(/^put (an?|one|two|up to one|up to two|any number of) (.+?) from among (?:them|the milled cards|the cards milled this way|cards milled this way|those cards|the revealed cards|the cards revealed this way) into your hand$/))) { const f = T.filt(m[2], env); return f ? { op: 'among', f, n: /any/.test(m[1]) ? 99 : /two/.test(m[1]) ? 2 : 1, up: /up|any/.test(m[1]), to: 'hand' } : null; }
  if ((m = s.match(/^exchange life totals with (.+)$/))) { const q = T.who(m[1], env, 0); return q ? { op: 'swapLife68', a: w, b: q } : null; }
  if ((m = s.match(/^add (one|two|three|x|that much|an amount of) mana (of any one color|in any combination of colors)?(?:, where x is (.+))?$/)) && w.k !== 'none') { const n = m[3] ? T.amount(m[3], env) : T.amount(m[1], env); return n == null ? null : { op: 'mana', w, any: true, n }; }
  if ((m = s.match(/^add ((?:\{[wubrgc]\})+)$/))) return { op: 'mana', w, syms: [...m[1].matchAll(/\{(.)\}/g)].map(x => x[1].toUpperCase()) };
  if ((m = s.match(/^add an additional ((?:\{[wubrgc]\})+)$/))) return { op: 'mana', w, syms: [...m[1].matchAll(/\{(.)\}/g)].map(x => x[1].toUpperCase()) };
  if (/^add (?:an additional )?one mana of any color$/.test(s)) return { op: 'mana', w, any: true, n: 1 };
  if (/^add (?:an additional )?one mana of the chosen color$/.test(s)) return { op: 'mana', w, chosen68: true, n: 1 };
  if (/^add (?:one|an additional one) mana of any type (?:that land|it|that artifact token|that permanent) produced$/.test(s)) return { op: 'mana', w, same68: true, n: 1 };
  if (/^add an additional two mana in any combination of colors$/.test(s)) return { op: 'mana', w, any: true, n: 2 };
  if ((m = s.match(/^sacrifice (an?|two|three|that many) (.+?) of (?:their|your) choice$/))) return T.does(`sacrifice ${m[1]} ${m[2]}`, w, env);
  if ((m = s.match(/^sacrifice half (?:the|their|your) (.+?)(?: they control| you control)?,? rounded (up|down)$/))) { const f = T.filt(m[1], env); return f ? { op: 'sacHalf68', w, f, up: m[2] === 'up', pol: -1 } : null; }
  if ((m = s.match(/^exile (?:the )?(?:top )?(.+?) cards? of (?:your|their) library face down$/))) return null;
  if ((m = s.match(new RegExp(`^exile (?:that many|x) cards from the top of (?:your|their) library$`)))) return { op: 'exTop', w, n: T.amount(/that many/.test(s) ? 'that many' : 'x', env) };
  if ((m = s.match(new RegExp(`^(?:exile|mill) cards equal to (.+?) from the top of (?:your|their) library$`)))) { const n = T.amount(m[1], env); return n == null ? null : { op: 'exTop', w, n }; }
  if ((m = s.match(/^look at (that many|x) cards from the top of your library$/)) || (m = s.match(/^reveal (that many|x) cards from the top of your library$/))) return { op: 'look', w, n: T.amount(m[1], env), ...(/^reveal/.test(s) ? { rev: true } : {}) };
  if ((m = s.match(/^look at the top (that many|\w+) cards of your library$/))) { const n = T.amount(m[1], env); return n == null ? null : { op: 'look', w, n }; }
  if ((m = s.match(/^end the turn$/))) return { op: 'endTurn68' };
  if ((m = s.match(/^gain control of (~|it)$/))) return { op: 'steal', on: m[1] === '~' ? SELF : { k: 'ref', r: 'it' }, w, dur: 'perm' };
  if ((m = s.match(/^put (?:all|each) (.+?) on the bottom of (?:its owner's library|their owners' libraries)(?: in (?:any|a random) order)?$/))) { const f = T.filt(m[1], env); return f ? { op: 'move', on: { k: 'all', f }, to: 'bottom', w } : null; }
  if ((m = s.match(/^return (?:all|each) (.+?) to (?:its|their) owners?'s? hands?$/))) { const f = T.filt(m[1], env); return f && !f.zone ? { op: 'move', on: { k: 'all', f }, to: 'hand', w } : null; }
  if ((m = s.match(/^return (up to \w+ |any number of )?target (.+?) with total (mana value|power) (\d+|x) or less from your graveyard to the battlefield( tapped)?$/))) { const f = T.filt(`${m[2]} from your graveyard`, env), v = T.amount(m[4], env); if (!f || v == null) return null; const k = /any/.test(m[1] || '') ? 6 : Number(T.num((m[1] || 'one').replace('up to ', '').trim())) || 2, g = env.aims.length, i = Array.from({ length: k }, () => T.addAim(env, { f, grp: g, up: true, tot68: { s: m[3], v } }, 1)); return { op: 'move', on: { k: 'slots', i }, to: 'battlefield', w, ...(m[5] ? { tapped: true } : {}) }; }
  if ((m = s.match(/^(destroy|exile|return) (up to \w+ |any number of )target (.+?) with total (mana value|power) (\d+|x) or less(?: to (?:its owner's hand|their owners' hands))?$/))) { const f = T.filt(m[3], env), v = T.amount(m[5], env); if (!f || v == null) return null; const k = /any/.test(m[2]) ? 6 : Number(T.num(m[2].replace('up to ', '').trim())) || 2, g = env.aims.length, i = Array.from({ length: k }, () => T.addAim(env, { f, grp: g, up: true, tot68: { s: m[4], v } }, -1)); return m[1] === 'return' ? { op: 'move', on: { k: 'slots', i }, to: 'hand', w } : { op: m[1], on: { k: 'slots', i }, w }; }
  if ((m = s.match(/^transform target incubator token you control$/))) { const no = T.noun('target incubator token you control', env, 1); return no ? { op: 'transform', on: no } : null; }
  if ((m = s.match(/^conjure |^seek |^draft /))) return null;
  if ((m = s.match(/^double (?:your|their) life total$/))) return { op: 'setLife', w, n: { n: 'mul', k: 2, a: { n: 'life', w: { k: 'self' } } } };
  if ((m = s.match(/^double (?:the power|~'s power|its power|target creature's power|the power of (.+?))( and toughness)?(?: of (.+?))? until end of turn$/))) { const no = T.noun(m[1] || m[3] || (/~/.test(s) ? '~' : /target/.test(s) ? 'target creature' : 'it'), env, 1); return no ? { op: 'dblPow68', on: no, t: !!m[2] } : null; }
  if ((m = s.match(/^double the power(?: and toughness)? of each creature you control until end of turn$/))) return { op: 'dblPow68', on: { k: 'all', f: { ctl: 'you', alts: [['creature']] } }, t: /toughness/.test(s) };
  if ((m = s.match(/^create (a|an|one|two|x|that many) tapped (.+)$/)) && /tokens? that(?:'s| are)/.test(m[2])) { const t = T.token(m[2], env), n = T.amount(m[1], env); return t && n != null ? { op: 'token', w, n, ...t, tapped: true, pol: 1 } : null; }
  if ((m = s.match(/^create (.+?), where x is (.+)$/)) && /\bx\b/.test(m[1])) { const n0 = env.aims.length, a = T.amount(m[2], env), b = a != null && T.does('create ' + m[1], w, env); if (b) return { op: 'xw', a, for: [b].flat() }; env.aims.length = n0; }
  if ((m = s.match(/^regenerate (each|all) (.+)$/))) { const f = T.filt(m[2], env); return f ? { op: 'regen', on: { k: 'all', f } } : null; }
  if ((m = s.match(/^attach (it|~|that equipment|target .+?) to (?:it|that creature|target .+?|a creature you control)$/))) return null;
  if ((m = s.match(/^attach any number of (.+?) you control to (.+)$/))) { const f = T.filt(m[1] + ' you control', env), b = f && T.noun(m[2], env, 1); return b ? { op: 'attachAll68', f, b } : null; }
  if ((m = s.match(/^choose (one|two) of them$/))) return { op: 'fromHand', f: { alts: [['card']] }, n68: m[1] === 'two' ? 2 : 1, of68: true };
  if ((m = s.match(/^put your choice of (?:an? )?(.+?) counters? on (.+)$/))) { const l = m[1].split(/ counter,? or (?:an? )?| counter, (?:or )?(?:an? )?|,? or (?:an? )?|, (?:an? )?/).map(x => x.trim()), no = T.noun(m[2], env, 1); return no && l.length > 1 && l.every(x => T.KW67.includes(x) || x === '+1/+1') ? { op: 'ctr', on: no, kinds: l, kind: l[0], n: 1, w } : null; }
  if ((m = s.match(/^put a \+1\/\+1 counter and a counter from among (.+?) on (.+)$/))) { const l = m[1].split(/,? or |, /), no = T.noun(m[2], env, 1); return no && l.every(x => T.KW67.includes(x)) ? [{ op: 'ctr', on: no, kind: '+1/+1', n: 1, w }, { op: 'ctr', on: THOSE, kinds: l, kind: l[0], n: 1, w }] : null; }
  if ((m = s.match(/^search (?:your|their) library for (.+?), exile (?:it|them|that card|those cards)( face down)?(?:,? (?:then|and) shuffle)?$/))) { const x = m[1].match(new RegExp(`^(up to )?(${NW}|any number of) (.+)$`)), f = x && T.filt(x[3], env), n = x && (x[2] === 'any number of' ? 99 : T.num(x[2])); return f && !f.zone && n != null ? { op: 'search', w, n, f, to: 'exile', ...(m[2] ? { hide68: true } : {}), pol: 1 } : null; }
  if ((m = s.match(/^look at the top card of (that player's|target player's|target opponent's|each player's|each opponent's) library,? (?:and|then) exile it face down$/))) { const q = T.who(m[1].replace(/'s$/, ''), env, -1); return q ? { op: 'exTop', w: q, n: 1, hide68: true } : null; }
  if ((m = s.match(/^exile the top (?:(\w+) )?cards? of (your|their|that player's|target opponent's|target player's|each opponent's|each player's) library face down$/))) { const q = /your|their/.test(m[2]) ? w : T.who(m[2].replace(/'s$/, ''), env, -1), n = m[1] ? T.num(m[1]) : 1; return q && n != null ? { op: 'exTop', w: q, n, hide68: true } : null; }
  if ((m = s.match(/^exile the top half of (?:your|their) library,? rounded (up|down)$/))) return { op: 'exTop', w, n: { n: 'half', up: m[1] === 'up', a: { n: 'lib', w: { k: 'self' } } }, pol: -1 };
  if ((m = s.match(/^discover (\d+|x)$/))) return { op: 'disc68', w, n: T.num(m[1]) };
  if ((m = s.match(/^put one of them onto the battlefield(?: under your control)?( tapped)?$/)) && env.trig) return [{ op: 'those68' }, { op: 'among', f: { alts: [['permanent']] }, n: 1, up: false, to: 'battlefield', tapped: !!m[1] }];
  if ((m = s.match(/^create (a|an|one|two|three|four|five|fourteen|x|that many) (.+)$/))) { const c = cardToken(m[2]), n = T.amount(m[1], env); if (c && n != null) return { op: 'cardToken68', w, n, card: c.card, ...(c.tapped ? { tapped: true } : {}), pol: 1 }; }
  if ((m = s.match(/^create (a|an|x|that many) (.+? tokens?) with (?:base )?power and toughness each equal to (.+)$/))) { const n0 = env.aims.length, a = T.amount(m[3], env), n = T.amount(m[1], env), t = a != null && T.token(m[2].replace(/^(tapped |legendary )?/, '$11/1 '), env); if (t && n != null) return { op: 'token', w, n, ...t, p: a, t: a, pol: 1 }; env.aims.length = n0; }
  if ((m = s.match(/^search (?:your|their) library for (.+?)(?:,? (?:and )?(?:reveal (?:them|those cards)(?:,| and)?(?: and)? )?put (?:them|those cards) (into (?:your|their) hand|onto the battlefield( tapped)?))?(?:,? (?:then|and) shuffle)?$/))) {
    const parts = m[1].replace(/^up to one (.+)$/, 'a $1').split(/,? and (?=an? |one |up to )|, (?=an? |one |up to )/), l = []; if (parts.length < 2) return null;
    for (const q of parts) { const x = q.match(new RegExp(`^(?:up to )?(${NW}) (.+)$`)), f = x && T.filt(x[2], env), n = x && T.num(x[1]); if (!f || f.zone || typeof n !== 'number') return null; l.push({ f, n }); }
    return { op: 'multi68', w, l, to: !m[2] ? null : /hand/.test(m[2]) ? 'hand' : 'battlefield', tapped: !!m[3], pol: 1 };
  }
  if ((m = s.match(/^choose a number between (\d+) and (\d+)$/))) return { op: 'number68', lo: +m[1], hi: +m[2] };
  if ((m = s.match(/^manifest the top (\w+) cards of your library$/))) return { op: 'old', w, e: { k: 'manifest', n: T.num(m[1]) } };
  if ((m = s.match(/^roll (two|three) (?:six-sided dice|d6s?)$/))) return { op: 'roll', d: 6, k68: m[1] === 'two' ? 2 : 3 };
  if (/^untap (?:it|that creature|that permanent|them|those creatures|those permanents)$/.test(s)) return { op: 'untap', on: THOSE };
  if ((m = s.match(/^venture into (?:undercity|the dungeon)$/))) return { op: 'old', w, e: { k: 'venture' } };
  if ((m = s.match(new RegExp(`^(?:proliferate) (twice|${NW} times)$`)))) return { op: 'repeat', n: m[1] === 'twice' ? 2 : T.num(m[1].replace(' times', '')), body: [{ op: 'lib', w, k: 'proliferate', n: 1, pol: 1 }] };
  if ((m = s.match(/^unattach (?:all equipment|~) from (.+)$/))) { const no = T.noun(m[1], env); return no ? { op: 'unattach68', on: no } : null; }
  return null;
}
/** @param {any} on @param {string} s @param {Env} env @returns {any} */
export function acts68(on, s, env) {
  let m;
  // "it becomes a 0/0 Elemental creature with vigilance and haste that's still a land", for good
  if (/^becomes? /.test(s) && !/until|copy of|for as long|loses|the (?:target|monarch)/.test(s) && (on.k === 'ref' || on.k === 'slot')) { const op = T.predicate(on, s.replace(/ that's still an? (?:land|artifact|enchantment|planeswalker)$/, ''), env); if (op?.become && !op.dur) { op.dur = 'perm'; T.markPol(env, on, 1); return op; } }
  if ((m = s.match(/^connives (\d+|x|that many)$/))) { const n = T.amount(m[1], env); return n == null ? null : { op: 'connive', on, n }; }
  if ((m = s.match(/^endures (x|that much)(?:, where x is (.+))?$/))) { const n = T.amount(m[2] || m[1], env); return n == null ? null : { op: 'endure', on, n }; }
  if (/^explores?, then (?:it )?explores? again$/.test(s)) return { op: 'repeat', n: 2, body: [{ op: 'old1', on, e: { k: 'explore' } }] };
  if ((m = s.match(/^becomes? the target of/))) return null;
  if (/^becomes? suspected$/.test(s)) return { op: 'suspect', on };
  if (/^becomes? goaded$|^is goaded$|^are goaded$/.test(s)) return { op: 'goad', on };
  if (/^becomes? untapped$/.test(s)) return { op: 'untap', on };
  if (/^can't attack or block until your next turn$/.test(s)) return null;
  if (/^(?:doesn't|don't) untap during (?:your|its controller's|their controllers?'s?|their controller's) next(?: two)? untap steps?$/.test(s) && !/two/.test(s)) { T.markPol(env, on, -1); return { op: 'freeze', on }; }
  if (/^must be blocked each combat this turn if able$|^must be blocked if able this turn$/.test(s)) return { op: 'lureNow', on };
  if (/^gains? riot$/.test(s)) return null;
  if ((m = s.match(/^gets? (\+\d+\/\+\d+) for each time you've cast (?:your|a) commander.*$/))) return null;
  // "gains flying until your next turn" on several, "gains vigilance and reach": no end said on something just made
  if (/^(?:gain|gains|has|have) haste$/.test(s) && (on.k === 'ref')) return { op: 'mod', on, kw: ['haste'], dur: 'stay', good: 1 };
  return null;
}
/** one more part of "gets …, gains … and …": fills op, or null @param {any} op @param {string} q @param {Env} env @param {string[]} qs @returns {{ good?: number, dur?: string } | null} */
export function pred68(op, q, env, qs) {
  let m; void qs;
  if ((m = q.match(/^(becomes? .+?) that's still (?:a|an) (?:land|planeswalker|artifact|enchantment)$/))) return null;
  if ((m = q.match(/^gets? ([+-])x\/([+-])x$/))) return null;
  if ((m = q.match(/^gets? ([+-]\d+)\/([+-]x)$/)) || (m = q.match(/^gets? ([+-]x)\/([+-]\d+)$/))) return null;
  if ((m = q.match(/^(?:gains?|has|have) (menace|flying|trample|haste|vigilance|lifelink|first strike|deathtouch|hexproof|indestructible|[a-z ]+?),? (?:and )?(ward \{(\d+)\}|firebending (\d+)|toxic (\d+)|annihilator (\d+)|afflict (\d+)|bushido (\d+))$/))) { const k = T.kwords(m[1]); if (!k) return null; const g = give(m[2]); if (!g) return null; op.kw = [...(op.kw || []), ...k]; op.give = [...(op.give || []), g]; return { good: 1 }; }
  if ((m = q.match(/^(?:gains?|has|have) (ward \{\d+\}|ward—pay \d+ life|firebending \d+|toxic \d+|annihilator \d+|afflict \d+|bushido \d+|prowess|exalted|renown \d+)$/))) { const g = give(m[1]); if (!g) return null; op.give = [...(op.give || []), g]; return { good: 1 }; }
  if ((m = q.match(/^(?:has|have) (?:hexproof) from (.+)$/))) { const l = m[1].split(/,? and from |,? and |, /).map(w => T.filt(w.replace(/^from /, '') + ' source')); if (l.some(x => !x)) return null; op.hexFrom = l; return { good: 1 }; }
  if ((m = q.match(/^can't be the targets? of (.+?) spells or abilities(?: from (.+?) sources)?$/)) || (m = q.match(/^can't be the targets? of abilities from (.+?) sources$/))) { const f = T.filt(m[1] + ' source'); if (!f) return null; op.hexFrom = [f]; op.hexAll = true; return { good: 1 }; }
  if (/^can't be the targets? of spells or abilities your opponents control$/.test(q)) { op.kw = [...(op.kw || []), 'hexproof']; return { good: 1 }; }
  if (/^can't be the targets? of spells or abilities$/.test(q)) { op.kw = [...(op.kw || []), 'shroud']; return { good: 1 }; }
  if ((m = q.match(/^(?:has|have) base (toughness) (\d+)$/))) { op.baseT = +m[2]; return { good: 0 }; }
  return null;
}
/** a keyword with a number, as the triggers it stands for @param {string} t @returns {any} */
export function give(t) {
  let m;
  const w = (/** @type {any} */ e, /** @type {any[]} */ ops, /** @type {string} */ text) => ({ w67: [{ ev: 'w67', w: e, effects: [{ k: 'do67', since: 67, ops, text }] }] });
  if ((m = t.match(/^firebending (\d+)$/))) return w({ ev: 'attack', self: true }, [{ op: 'mana', w: YOU, syms: ['R'], n: +m[1], keep68: true }], t);
  if ((m = t.match(/^toxic (\d+)$/))) return w({ ev: 'dmg', self: true, combat: true, to: 'player' }, [{ op: 'pctr', w: { k: 'that' }, kind: 'poison', n: +m[1], pol: -1 }], t);
  if ((m = t.match(/^annihilator (\d+)$/))) return w({ ev: 'attack', self: true }, [{ op: 'sac', w: { k: 'def' }, on: { k: 'pick', min: +m[1], max: +m[1], f: { alts: [['permanent']] } }, pol: -1 }], t);
  if ((m = t.match(/^afflict (\d+)$/))) return w({ ev: 'blocked', self: true }, [{ op: 'lose', w: { k: 'def' }, n: +m[1], pol: -1 }], t);
  if ((m = t.match(/^bushido (\d+)$/))) { const b = w({ ev: 'block', self: true }, [{ op: 'mod', on: SELF, p: +m[1], t: +m[1], dur: 'eot', good: 1 }], t); return { w67: [...b.w67, { ...b.w67[0], w: { ev: 'blocked', self: true } }] }; }
  if (/^prowess$/.test(t)) return w({ ev: 'cast', who: 'you', f: { alts: [['non:creature', 'spell']] } }, [{ op: 'mod', on: SELF, p: 1, t: 1, dur: 'eot', good: 1 }], t);
  if (/^exalted$/.test(t)) return w({ ev: 'attack', f: { alts: [['creature']], ctl: 'you' }, how: 'alone' }, [{ op: 'mod', on: { k: 'ref', r: 'trig' }, p: 1, t: 1, dur: 'eot', good: 1 }], t);
  if ((m = t.match(/^ward (\{\d+\})$/))) return w({ ev: 'targeted', self: true, opp: true }, [{ op: 'ward68', cost: m[1] }], t);
  if ((m = t.match(/^ward—pay (\d+) life$/))) return w({ ev: 'targeted', self: true, opp: true }, [{ op: 'ward68', life: +m[1] }], t);
  return null;
}
// ---------- static abilities
/** words that make types: "a food artifact", "an island", "every basic land type" → { types, subs } @param {string} s @returns {string[] | null} */
function typesOf(s) {
  s = s.replace(/^(?:an? |all )/, '').replace(/,? and /g, ' ').replace(/,/g, '');
  if (/^every basic land types?$/.test(s)) return [...LANDT];
  if (/^every creature type$/.test(s)) return ['changeling'];
  const l = s.split(' ').map(w => T.word(w)); return l.every(w => w && !w.startsWith('non') && (CREATURE_TYPES.has(w) || OTHER_TYPES.has(w) || ['artifact', 'creature', 'enchantment', 'land', 'legendary', 'snow', 'basic'].includes(w))) ? /** @type {string[]} */ (l) : null;
}
/** @param {string} s @param {any} type @returns {any} */
export function static68(s, type) {
  let m; const env = T.newEnv();
  s = s.replace(/^(as long as (enchanted|equipped) (\w+) .+?, )it's /, '$1$2 $3 is ').replace(/^(as long as .+?, )it's /, '$1~ is ').replace(/\bthis (?:saga|class|case)\b/g, '~');
  const one = (/** @type {any} */ x) => ({ statics: [x] });
  const strip = s.replace(/\. this effect doesn't remove (?:~|this aura|auras?(?: and equipment)?(?: you control)?(?: that are already attached)?.*)$/, '');
  if (strip !== s) return T.statics(strip, type);
  // "…. Otherwise, it gets …": both halves
  if ((m = s.match(/^as long as (.+?), (enchanted creature|equipped creature|~) (.+?)\. otherwise, it (.+)$/))) { const c = T.cond(m[1], env), a = c && T.statics(`${m[2]} ${m[3]}`, type), b = a && T.statics(`${m[2]} ${m[4]}`, type); return a?.statics && b?.statics && !env.aims.length ? { statics: [...a.statics.map((/** @type {any} */ x) => ({ ...x, cond: c })), ...b.statics.map((/** @type {any} */ x) => ({ ...x, cond: not(c) }))] } : null; }
  // "as long as equipped creature is a Human, it gets an additional +1/+0"
  if ((m = s.match(/^as long as (enchanted|equipped) creature (.+?), it (.+)$/))) return T.statics(`as long as ${m[1]} creature ${m[2]}, ${m[1]} creature ${m[3].replace('gets an additional ', 'gets ')}`, type);
  if ((m = s.match(/^(.+?) gets? an additional ([+-]\d+\/[+-]\d+.*)$/))) return T.statics(`${m[1]} gets ${m[2]}`, type);
  if ((m = s.match(/^as long as (.+?), (.+)$/))) { for (const x of s.slice(11).matchAll(/, /g)) { const c = T.cond(s.slice(11, 11 + /** @type {number} */ (x.index)), env); if (!c || env.aims.length) { env.aims.length = 0; continue; } const r = static68(s.slice(11 + /** @type {number} */ (x.index) + 2).replace(/^it /, '~ '), type); if (r?.statics && r.statics.every((/** @type {any} */ y) => !y.cond)) return { statics: r.statics.map((/** @type {any} */ y) => ({ ...y, cond: c })) }; } }
  // types
  if ((m = s.match(/^(?:as long as (.+?), )?(.+?) (?:is|are) (.+?)( in addition to (?:its|their) other (?:types|land types|creature types|colors and types|card types))?(?:,? and (?:has|have) (.+))?$/)) && !/^each /.test(m[2] || '')) {
    const c = m[1] ? T.cond(m[1], env) : null, on = T.group(m[2], env); const w = on ? typesOf(m[3]) : null;
    if (w && !(m[1] && !c) && (m[4] || LANDT.includes(w[0]) || w[0] === 'land') && !env.aims.length) {
      const out = [{ s: 'types', on, words: w, ...(m[4] ? {} : { only: true }), ...(c ? { cond: c } : {}) }];
      if (m[5]) { const r = T.statics(`${m[2]} ${/s$/.test(m[2]) ? 'have' : 'has'} ${m[5]}`, type); if (!r?.statics) return null; out.push(...r.statics.map((/** @type {any} */ x) => ({ ...x, ...(c ? { cond: c } : {}) }))); }
      return { statics: out };
    }
    env.aims.length = 0;
  }
  if ((m = s.match(/^~ is also an? (.+)$/))) { const w = typesOf(m[1]); return w ? one({ s: 'types', on: SELF, words: w }) : null; }
  if ((m = s.match(/^~ is the chosen type in addition to its other types$/))) return one({ s: 'types', on: SELF, words: ['§chosen'] });
  if ((m = s.match(/^(creatures you control|other creatures you control) are the chosen type in addition to their other types(\. the same is true for .+)?$/)) || (m = s.match(/^(creatures you control|other creatures you control) are every creature type(\. the same is true for .+)?$/))) return /every/.test(s) ? one({ s: 'types', on: T.group(m[1], env), words: ['changeling'], ...(m[2] ? { off68: true } : {}) }) : one({ s: 'types', on: T.group(m[1], env), words: ['§chosen'], ...(m[2] ? { off68: true } : {}) });
  if ((m = s.match(/^(each other |each |other )?(.+?) (?:is|are) (?:an? )?creatures? (?:in addition to (?:its|their) other types (?:and has|with|and have) |with )base power and (?:base )?toughness (?:(\d+)\/(\d+)|each equal to its mana value)(?: in addition to (?:its|their) other types)?$/))) {
    const on = T.group((m[1] === 'each other ' ? 'other ' : m[1] === 'other ' ? 'other ' : '') + m[2], env) || (m[1] ? null : T.group(m[2], env)); if (!on || env.aims.length) return null;
    const v = m[3] ? { p: +m[3], t: +m[4] } : { p: 'mv', t: 'mv' };
    return { statics: [{ s: 'types', on, words: ['creature'] }, { s: 'base68', on, ...v }] };
  }
  if ((m = s.match(/^(.+?) as long as (.+)$/))) { const c = T.cond(m[2], env), r = c && !env.aims.length ? static68(m[1], type) : null; if (r?.statics && r.statics.every((/** @type {any} */ y) => !y.cond)) return { statics: r.statics.map((/** @type {any} */ y) => ({ ...y, cond: c })) }; env.aims.length = 0; }
  // casting
  if ((m = s.match(/^you may cast ~ as though it had flash if you pay (\{\d+\}) more to cast it$/))) return one({ s: 'flashPay', n: +m[1].slice(1, -1) });
  if (/^you may cast ~ as though it had flash\. if you cast it any time a sorcery couldn't have been cast, the controller of the permanent it becomes sacrifices it at the beginning of the next cleanup step$/.test(s)) return one({ s: 'flashSac' });
  if ((m = s.match(/^you may pay ((?:\{[^}]+\})+) rather than pay the mana cost for (.*?)spells you cast$/))) { const f = m[2].trim() ? T.filt(m[2] + 'spell', env) : { alts: [['spell']] }; return f ? one({ s: 'altAll', f, cost: m[1].toUpperCase() }) : null; }
  if ((m = s.match(/^(.+?) (?:spells )?you cast cost ((?:\{[wubrg]\})+|\{(\d+)\}) less to cast(\. this effect (?:reduces only the amount of colored mana you pay|can't reduce the mana in that cost to less than one mana))?$/))) { const f = T.filt(m[1].replace(/ spells?( |$)/, ' spell$1').trim() + (/spell/.test(m[1]) ? '' : ' spell'), env); return f && !env.aims.length ? one(m[3] ? { s: 'cost', f, n: -m[3], who: 'you' } : { s: 'cost', f, n: 0, minus68: [...m[2].matchAll(/\{(.)\}/g)].map(x => x[1].toUpperCase()), who: 'you' }) : null; }
  if ((m = s.match(/^the (first|second) (.*?)spell (you cast|each opponent casts|each player casts) each turn costs \{(\d+)\} (less|more) to cast$/))) { const f = m[2].trim() ? T.filt(m[2] + 'spell', env) : { alts: [['spell']] }; return f ? one({ s: 'cost', f, n: (m[5] === 'more' ? 1 : -1) * +m[4], who: /you/.test(m[3]) ? 'you' : /opp/.test(m[3]) ? 'opp' : 'any', nth68: m[1] === 'first' ? 1 : 2 }) : null; }
  if ((m = s.match(/^(.*?)spells you cast have (affinity for (.+)|convoke|improvise|cascade|storm|delve)$/)) || (m = s.match(/^((?:the first |the next )?.+? )spell(?:s)? you cast (?:each turn )?has (convoke|improvise)()$/))) { const f = m[1].trim() ? T.filt(m[1] + 'spell', env) : { alts: [['spell']] }; if (!f) return null; if (m[3]) { const c = T.filt(m[3], env); return c ? one({ s: 'cost', f, n: 0, less68: { n: 'count', f: { ...c, ctl: 'you' } }, who: 'you' }) : null; } return /convoke|improvise|delve/.test(m[2]) ? one({ s: 'spellKw', f, kw: m[2] }) : null; }
  if ((m = s.match(/^(~|artifact spells you cast|.+? spells you cast) (?:costs?|cost) \{x\} less to cast, where x is (.+)$/)) && m[1] !== '~') { const f = T.filt(m[1].replace(/ spells you cast$/, ' spell'), env), a = T.amount(m[2], env); return f && a != null && !env.aims.length ? one({ s: 'cost', f, n: 0, less68: a, who: 'you' }) : null; }
  if ((m = s.match(/^your opponents can't cast spells (?:during combat|from anywhere other than their hands?)$/))) return one({ s: 'noCast68', who: 'opp', ...(/combat/.test(s) ? { step: 'combat' } : { from: 'nothand' }) });
  if ((m = s.match(/^(you|your opponents|players|each player|each opponent) can't cast (.*?)spells?( during your turn)?$/))) { const f = m[2].trim() ? T.filt(m[2] + 'spell', env) : { alts: [['spell']] }; return f && !env.aims.length ? one({ s: 'noCast68', who: m[1] === 'you' ? 'you' : /opp/.test(m[1]) ? 'opp' : 'any', f, ...(m[3] ? { mine: true } : {}) }) : null; }
  if (/^x can't be 0$/.test(s)) return one({ s: 'xMin68' });
  if ((m = s.match(/^spells (you|your opponents) cast from (?:your )?(graveyards?|exile) or (?:from )?(?:your )?(graveyards?|exile) cost \{(\d+)\} (less|more) to cast$/))) return one({ s: 'cost', f: { alts: [['spell']] }, n: (m[5] === 'more' ? 1 : -1) * +m[4], who: m[1] === 'you' ? 'you' : 'opp', from: 'gyexile' });
  if ((m = s.match(/^(.*?)spells you cast from exile have (convoke|improvise|delve)$/))) { const f = m[1].trim() ? T.filt(m[1] + 'spell', env) : { alts: [['spell']] }; return f ? one({ s: 'spellKw', f, kw: m[2], from: 'exile' }) : null; }
  if ((m = s.match(/^(?:during your turn, )?(.+? cards) in your graveyard have retrace$/))) { const f = T.filt(m[1], env); return f ? one({ s: 'retrace68', f, ...(/^during/.test(s) ? { cond: C('turn', { you: true }) } : {}) }) : null; }
  if ((m = s.match(/^if (.+?) causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time$/))) {
    let x; const w = m[1]; if (/^you casting or copying an instant or sorcery spell$/.test(w)) return one({ s: 'twice68', w: 'cast', f: { alts: [['instant', 'spell'], ['sorcery', 'spell']] } });
    if (/^a creature attacking$/.test(w)) return one({ s: 'twice68', w: 'attack' });
    if ((x = w.match(/^an? (.+?) (entering or leaving the battlefield|entering the battlefield|entering|dying|leaving the battlefield)$/))) { const f = T.filt(x[1], env); return f ? one({ s: 'twice68', w: /or leaving/.test(x[2]) ? 'both' : /enter/.test(x[2]) ? 'enter' : x[2] === 'dying' ? 'die' : 'leave', f: { ...f, ...(/you control/.test(x[1]) ? {} : {}) } }) : null; }
    return null;
  }
  if ((m = s.match(/^(.+?) (?:have|has) "(\{t\}: add [^"]+?)\.?"$/))) { const on = T.group(m[1], env), l = GRANT.read?.(m[2] + '.'); return on && l && !env.aims.length ? one({ s: 'mana68', on, l }) : null; }
  if ((m = s.match(/^(.+?) (?:have|has) (.+?) and "(\{t\}: add [^"]+?)\.?"$/))) { const a = static68(`${m[1]} has "${m[3]}."`, type), b = T.statics(`${m[1]} ${/s$/.test(m[1]) ? 'have' : 'has'} ${m[2]}`, type) || T.statics(`${m[1]} have ${m[2]}`, type); return a && b?.statics ? { statics: [...a.statics, ...b.statics] } : null; }
  if ((m = s.match(/^~ has all activated abilities of all (.+?)(\. you may spend mana as though it were mana of any color to activate those abilities)?$/))) { const f = T.filt(m[1], env); return f && !env.aims.length ? one({ s: 'borrow68', on: SELF, f, ...(m[2] ? { any: true } : {}) }) : null; }
  if ((m = s.match(/^(.+?) have all activated abilities of all (.+)$/))) { const on = T.group(m[1], env), f = T.filt(m[2], env); return on && f && !env.aims.length ? one({ s: 'borrow68', on, f }) : null; }
  if ((m = s.match(/^you and (.+?) have protection from the chosen card type$/))) { const on = T.group(m[1], env); return on ? one({ s: 'protKind68', on, you: true }) : null; }
  if ((m = s.match(/^spells you cast that share a card type with the exiled card cost \{(\d+)\} less to cast$/))) return one({ s: 'cost', f: { alts: [['spell']], x68: [{ t: 'sharesImprint' }] }, n: -m[1], who: 'you' });
  if (/^each creature you control assigns combat damage equal to its toughness rather than its power$/.test(s)) return one({ s: 'tough68', on: { k: 'all', f: { ctl: 'you', alts: [['creature']] } } });
  if ((m = s.match(/^your opponents can't cast spells and (.+)$/))) return null;
  // protection by words
  if (/^cards in graveyards can't be the targets of spells or abilities$/.test(s)) return one({ s: 'gyShroud68' });
  if ((m = s.match(/^damage that would reduce your life total to less than (\d+) reduces it to \1 instead$/))) return one({ s: 'floor68', n: +m[1] });
  if ((m = s.match(/^(players|your opponents|you|each opponent) can't gain life$/))) return one({ s: 'noGain68', who: m[1] === 'players' ? 'any' : m[1] === 'you' ? 'you' : 'opp' });
  if (/^if you would lose unspent mana, that mana becomes colorless instead$/.test(s)) return one({ s: 'keepMana68' });
  if ((m = s.match(/^(.+?) (?:can't be blocked by more than one creature)(?: each combat)?$/))) { const on = T.group(m[1].replace(/^each /, '').replace(/^creature /, 'creatures ').replace(/^creatures (.+)$/, 'creatures $1'), env) || T.group(m[1], env); return on && !env.aims.length ? one({ s: 'oneBlk68', on }) : null; }
  if ((m = s.match(/^(~|enchanted creature|equipped creature) can't be blocked except by (two|three|four) or more creatures$/))) return one({ s: 'minBlk68', on: T.noun(m[1], env), n: T.num(m[2]) });
  if ((m = s.match(/^(.+?) lose (.+?) and can't have or gain \2$/))) { const on = T.group(m[1], env), k = T.kwords(m[2]); return on && k ? one({ s: 'mod', on, lose: k }) : null; }
  if ((m = s.match(/^(.+?) attack(?:s)? each combat if able and attack a player other than you if able$/))) return null;
  if ((m = s.match(/^equip abilities you activate(?: that target (~|legendary creatures|enchanted creature|.+?))? cost \{(\d+)\} less to activate$/))) return m[1] ? null : one({ s: 'abLess', equip: true, n: +m[2] });
  if ((m = s.match(/^(~|enchanted creature|equipped creature) (?:crews vehicles|saddles mounts and crews vehicles) as though its power were (\d+) greater$/))) return one({ s: 'crewPow68', on: T.noun(m[1], env), n: +m[2] });
  if ((m = s.match(/^(~|enchanted creature|equipped creature) (?:crews vehicles|saddles mounts and crews vehicles) using its toughness rather than its power$/))) return one({ s: 'crewPow68', on: T.noun(m[1], env), tough: true });
  if ((m = s.match(/^each (.+?) (?:assigns|assign) combat damage equal to its toughness rather than its power$/))) return null;
  if ((m = s.match(/^(?:players|your opponents) play with (?:their hands|the top card of their libraries) revealed$/))) return one({ s: 'open68', who: /oppon/.test(s) ? 'opp' : 'any', z: /hands/.test(s) ? 'hand' : 'library' });
  if ((m = s.match(/^play with your hand revealed$/))) return one({ s: 'open68', who: 'you', z: 'hand' });
  if ((m = s.match(/^skip your (draw|untap|upkeep) step$/))) return one({ s: 'skip68', step: m[1] });
  if ((m = s.match(/^if (?:an? )?(.+?) would die, exile it instead$/))) { const f = T.filt(m[1], env); return f && !env.aims.length ? one({ s: 'dieExile', on: { k: 'all', f } }) : null; }
  if ((m = s.match(/^enchanted (land|creature) has "(.+)"$/)) && /\badd\b/.test(m[2])) return null;
  if ((m = s.match(/^~ enters under the control of an opponent of your choice$/))) return one({ s: 'enterOpp68' });
  // a group by its power: "each creature you control with power 4 or greater …"
  if ((m = s.match(/^each (.+?) (gets?|has|can't|is) (.+)$/))) { const a = T.group(m[1], env); if (a && !env.aims.length) { const op = T.predicate(a, `${m[2]} ${m[3]}`, env); if (op && !op.dur && !op.become && !op.must && !op.color && !op.kwPick) { delete op.op; delete op.good; delete op.dur; return one({ s: 'mod', ...op }); } } env.aims.length = 0; }
  // "gets +X/+X, where X is …"
  if ((m = s.match(/^(.+?) gets? ([+-])x\/([+-])(x|\d+)(?:,? and (?:has|have) (.+?))?, where x is (.+)$/))) { const on = T.group(m[1], env), a = T.amount(m[6].replace(/\bits\b(?= (?:power|toughness|mana value))/, "~'s"), env), k = m[5] ? T.kwords(m[5]) : []; if (!on || a == null || !k || env.aims.length) return null; const v = (/** @type {string} */ sg) => (sg === '-' ? { n: 'mul', k: -1, a } : a); return one({ s: 'mod', on, p: v(m[2]), t: m[4] === 'x' ? v(m[3]) : +(m[3] + m[4]), ...(k.length ? { kw: k } : {}) }); }
  if ((m = s.match(/^~ enters with a number of ([+-]1\/[+-]1|[a-z]+) counters on it equal to (.+)$/))) { const a = T.amount(m[2], env); return a != null && !env.aims.length ? one({ s: 'enterCtr', kind: m[1], n: a }) : null; }
  return null;
}
// ---------- whole lines
/** @param {string} s @param {any} type @returns {any} */
export function line68(s, type) {
  let m;
  const cut = (/** @type {string} */ x) => T.line(x, type);
  // "max speed — ABILITY": only while your speed is 4 (702.179)
  if ((m = s.match(/^max speed — (.+)$/))) { const r = cut(m[1]), c = C('cmp', { a: { n: 'speed' }, op: '>=', b: 4 }); if (!r) return null; const and = (/** @type {any} */ d) => (d ? C('and', { a: c, b: d }) : c); const out = {}; for (const [k, v] of Object.entries(r)) { if (k === 'watch') out.watch = v.map((/** @type {any} */ w) => ({ ...w, iff: and(w.iff) })); else if (k === 'statics') out.statics = v.map((/** @type {any} */ x) => ({ ...x, cond: and(x.cond) })); else if (k === 'abilities') out.abilities = v.map((/** @type {any} */ a) => ({ ...a, only49: and(a.only49) })); else if (k === 'gy') out.gy = { ...v, only: and(v.only) }; else return null; } return out; }
  if ((m = s.match(/^power-up — (.+)$/))) { const r = cut(m[1]); return r?.abilities ? { abilities: r.abilities.map((/** @type {any} */ a) => ({ ...a, ever67: true })) } : null; }
  if ((m = s.match(/^exhaust — (.+)$/))) { const r = cut(m[1]); return r?.abilities ? { abilities: r.abilities.map((/** @type {any} */ a) => ({ ...a, ever67: true })) } : null; }
  if ((m = s.match(/^\+ ((?:\{[^}]+\})+) — (.+)$/))) { const e = T.effects(m[2]) || HELP.old?.(m[2]); return e ? { spree68: { cost: m[1].toUpperCase(), effects: e, text: m[2] } } : null; }
  if ((m = s.match(/^whenever you cast (an? .+? spell|a spell) using mana produced by ~, (.+?)\.?$/))) { const f = T.filt(m[1].replace(/^an? /, '')), env = { ...T.newEnv(), trig: [{ ev: 'cast' }] }, ops = f && T.body(m[2], env); return ops && !env.aims.length ? { using68: { on: { f }, ops } } : null; }
  if (/^partner—/.test(s) || /^play with the top card of your library revealed\.?$/.test(s) && type.none) return {};
  if ((m = s.match(/^affinity for (.+?)\.?$/))) { const f = T.filt(m[1]); return f ? { statics: [{ s: 'selfCost', n: 1, per: { n: 'count', f: { ...f, ctl: 'you' } } }] } : null; }
  if ((m = s.match(/^as an additional cost to cast (white|blue|black|red|green) permanent spells, you may pay 2 life\. those spells cost \{[wubrg]\} less to cast if you paid life this way\. this effect reduces only the amount of \1 mana you pay\.?$/))) return { statics: [{ s: 'defiler68', c: T.COL[m[1]], f: { alts: [[m[1], 'permanent', 'spell']] } }] };
  if (/^for each \{b\} in a cost, you may pay 2 life rather than pay that mana\.?$/.test(s)) return { statics: [{ s: 'krrik68' }] };
  // limits this reader adds
  if ((m = s.match(/^(.+?)\.? (?:x can't be 0)\.?$/)) && /: /.test(m[1])) { const r = cut(m[1] + '.'); return r?.abilities ? { abilities: r.abilities.map((/** @type {any} */ a) => ({ ...a, minX68: 1 })) } : null; }
  if ((m = s.match(/^(.+?\.) this ability triggers only once\.?$/))) { const r = cut(m[1]); return r?.watch ? { watch: r.watch.map((/** @type {any} */ w) => ({ ...w, everOnce68: true })) } : null; }
  if ((m = s.match(/^(.+?\.) (?:if this ability has been activated (\w+) or more times this turn, )(sacrifice (?:~|this creature) at the beginning of the next end step)\.?$/))) { const r = cut(m[1]); if (!r?.abilities) return null; const b = T.body('sacrifice ~ at the beginning of the next end step', T.newEnv()); return b ? { abilities: r.abilities.map((/** @type {any} */ a) => ({ ...a, max67: 999, effects: [...a.effects, { k: 'do67', since: 67, keep0: true, text: m?.[3], ops: [{ op: 'if', c: C('acts68', { n: T.num(/** @type {any} */ (m)[2]) }), then: b }] }] })) } : null; }
  // a condition before the event: "whenever ~ attacks, if …, …" read by the first half only
  if ((m = s.match(/^(?:tap two untapped artifacts and\/or creatures you control): (.+)$/))) return null;
  // costs parseCostText does not know, as actions paid first
  if ((m = s.match(/^([^":]+?): (.+)$/)) && !type.instant && !type.sorcery && !parseCostText(m[1])) {
    const parts = m[1].split(/, (?![^{]*\})/), odd = parts.filter(x => !parseCostText(x)), ok = parts.filter(x => parseCostText(x));
    if (V >= 74 && /^remove all /.test(odd[0] || '')) return null;
    if (odd.length !== 1 || /\bx\b|any number|one or more|from your hand|named/.test(odd[0])) return null;
    const env = T.newEnv(), ops = T.clauses(odd[0], env); if (!ops || env.aims.length || ops.some((/** @type {any} */ o) => !(['sac', 'discard', 'tap', 'exile', 'move', 'unctr', 'ctr'].includes(o.op) && (!o.on || ['pick', 'ref'].includes(o.on.k))))) return null;
    if (ops.some((/** @type {any} */ o) => o.on?.k === 'ref' && o.on.r !== 'self' && o.on.r !== 'att')) return null;
    const r = cut(`${ok.length ? ok.join(', ') : '{0}'}: ${m[2]}`); if (!r?.abilities) return null;
    return { abilities: r.abilities.map((/** @type {any} */ a) => ({ ...a, pay68: ops, costText68: odd[0] })) };
  }
  return null;
}
/** a unit the older code could not read: a loyalty ability that costs X, chapters with several @param {string[]} ls @param {any} type @param {any} h @returns {any} */
export function unit68(ls, type, h) {
  HELP.old = h.old;
  if (ls[0] === 'tiered') { const l = ls.slice(1).map(b => b.match(/^• ([^—]+?) — ((?:\{[^}]+\})+) — (.*)$/)).map(m => (m ? { name: m[1].replace(/\b[a-z]/g, x => x.toUpperCase()), cost: m[2].toUpperCase(), effects: h.effect(m[3]) } : null)); return l.length && l.every(x => x?.effects) ? { tiered68: l } : null; }
  if (ls.length > 1) return null;
  const l = ls[0]; let m;
  if (type.planeswalker && (m = l.match(/^([−-])x: (.+)$/))) { const e = h.effect(m[2]); return e ? { pw: { cost: 0, x68: true, e, text: m[2] } } : null; }
  // a keyword line with other keywords the first reader knows
  return null;
}
const COUNT = /** @type {Record<string, { n: number, min?: number }>} */ ({ one: { n: 1 }, two: { n: 2 }, three: { n: 3 }, 'one or both': { n: 2, min: 1 }, 'one or more': { n: 99, min: 1 }, 'any number': { n: 99, min: 0 }, both: { n: 2 } });
/** "Choose one —" with the seasons' pawprints, and modes that need a different player each @param {string[]} ls @param {any} type @param {any} h @returns {any} */
export function modal68(ls, type, h) {
  let m; const head = ls[0];
  if (type.saga && (m = head.match(/^((?:i|ii|iii|iv|v|vi)(?:, (?:i|ii|iii|iv|v|vi))*) — choose one —$/))) { const modes = ls.slice(1).map(b => h.effect(b.replace(/^•\s*/, '').replace(/^[a-z][a-z0-9',!?. -]{1,40} — (?=[a-z~{])/, ''))); return modes.every(Boolean) ? { saga: { at: m[1].split(', '), e: [{ k: 'modal', n: 1, modes }] } } : null; }
  if ((m = head.match(/^choose up to (\w+) \{p\} worth of modes\. you may choose the same mode more than once\.$/))) {
    const modes = [], cost = [];
    for (const b of ls.slice(1)) { const x = b.replace(/^•\s*/, '').match(/^((?:\{p\})+) — (.+)$/); if (!x) return null; const e = h.effect(x[2]); if (!e) return null; modes.push(e); cost.push(x[1].length / 3); }
    return { modes: { n: T.num(m[1]), modes, min58: 0, same58: true, paws68: cost } };
  }
  if ((m = head.match(/^choose (one|two)\. if (.+?), (?:you may )?choose (both|any number|one or more|two)(?: of them)? instead\.?$/))) return null;
  if ((m = head.match(/^(.*?)choose (one|two|three)\. you may choose the same mode more than once\.$/)) && !m[1]) {
    const modes = []; for (const b of ls.slice(1)) { const e = h.effect(b.replace(/^•\s*/, '')); if (!e) return null; modes.push(e); }
    return type.instant || type.sorcery ? { modes: { n: COUNT[m[2]].n, modes, same58: true } } : null;
  }
  return null;
}
/** a token with words of its own, as a card: "tapped colorless land token named Everywhere that is every basic land type",
 * "colorless artifact token named Munitions with "…"", "colorless Equipment artifact token named Axe with "…" and equip {2}"
 * @param {string} s @returns {{ card: any, tapped: boolean } | null} */
function cardToken(s) {
  const every = / that is every basic land type$/.test(s); let m, text = '', name = '', p = null; s = s.trim();
  const tapped = /^tapped /.test(s); s = s.replace(/^tapped /, '');
  if (/^mutavault token$/.test(s)) return { tapped, card: { name: 'Mutavault', typeLine: 'Token Land', text: '{T}: Add {C}.\n{1}: This land becomes a 2/2 creature with all creature types until end of turn. It\'s still a land.', colors: [] } };
  if (/^junk tokens?$/.test(s)) return { tapped, card: { name: 'Junk', typeLine: 'Token Artifact — Junk', text: '{T}, Sacrifice this artifact: Exile the top card of your library. You may play that card this turn. Activate only as a sorcery.', colors: [] } };
  if (/^vibranium tokens?$/.test(s)) return { tapped, card: { name: 'Vibranium', typeLine: 'Token Artifact — Vibranium', text: 'Indestructible\n{T}: Add {C}. This mana can\'t be spent to cast nonartifact spells.', colors: [] } };
  const lines = [];
  s = s.replace(/,? (?:and )?equip (\{\d+\})$/, (_, c) => { lines.push(`Equip ${c}`); return ''; });
  s = s.replace(/"([^"]+)"/g, (_, q) => { lines.unshift(q.trim().replace(/~/g, 'this token').replace(/^([a-z])/, (/** @type {string} */ x) => x.toUpperCase()).replace(/\.?$/, '.')); return '§'; });
  if (!lines.length && !/ that is every basic land type$/.test(s)) return null;
  s = s.replace(/ that is every basic land type$/, '');
  let kw = []; if ((m = s.match(/^(.*?) (?:with|that has|and it has) (.+)$/))) { s = m[1]; const w = m[2].split(/,? and |, /).map((/** @type {string} */ x) => x.trim()).filter(Boolean); for (const x of w) { if (x === '§') continue; if (!T.KW67.includes(x)) return null; kw.push(x); } }
  if ((m = s.match(/^(.+? tokens?) named (.+)$/))) { s = m[1]; name = m[2]; }
  if (!(m = s.match(/^(legendary )?(?:(\d+)\/(\d+) )?(.+?) tokens?$/))) return null;
  if (m[2]) p = [m[2], m[3]];
  const ws = m[4].split(/ and | /), cols = ws.filter((/** @type {string} */ w) => T.COLORS.includes(w)), ty = ws.filter((/** @type {string} */ w) => ['artifact', 'enchantment', 'land', 'creature'].includes(w)), rest = ws.filter((/** @type {string} */ w) => ![...cols, ...ty, 'colorless'].includes(w)), subs = rest.map((/** @type {string} */ w) => T.word(w));
  if (!ty.length || !subs.every((/** @type {any} */ w) => w && (CREATURE_TYPES.has(w) || OTHER_TYPES.has(w) || w === 'equipment' || w === 'planet'))) { if (!(ty.length && rest.length === 1 && rest[0] === 'planet')) return null; subs[0] = 'planet'; }
  const up = (/** @type {string} */ x) => x.replace(/(^|[ -])[a-z]/g, y => y.toUpperCase());
  if (kw.length) lines.unshift(up(kw.join(', ')[0]) + kw.join(', ').slice(1));
  if (every) subs.push(...LANDT);
  const nm = name ? up(name) : up(subs.join(' ')) || 'Token';
  return { tapped, card: { name: nm, typeLine: `Token ${m[1] ? 'Legendary ' : ''}${ty.map(up).join(' ')}${subs.length ? ` — ${subs.map(up).join(' ')}` : ''}`, text: lines.join('\n'), colors: cols.map((/** @type {string} */ c) => T.COL[c]), ...(ty.includes('creature') ? { power: p ? p[0] : '0', toughness: p ? p[1] : '0' } : {}) } };
}
/** (set by mana68.js and cards67.js: a mana line's reader, the first reader) @type {{ read?: (l: string) => any }} */
export const GRANT = {};
/** @type {{ old?: (t: string) => any }} */ const HELP = {};
/** last changes to a reading: what several lines say together @param {any} fx @param {any[]} rs the readings of its lines @param {string[]} cl */
export function finish68(fx, rs, cl) {
  for (const r of rs) if (r.pw?.x68) { const a = fx.pw?.find((/** @type {any} */ x) => x.text === r.pw.text); if (a) { a.cost = 0; a.x68 = true; } }
  const sp = rs.filter(r => r.spree68).map(r => r.spree68); if (sp.length) fx.spree = [...(fx.spree || []), ...sp];
  for (const r of rs) if (r.tiered68) fx.tiered37 = r.tiered68;
  if (fx.escalateCost25) delete fx.escalate;
  const us = rs.filter(r => r.using68).map(r => r.using68); if (us.length && fx.mana?.lines68) fx.mana = { ...fx.mana, lines68: fx.mana.lines68.map((/** @type {any} */ l) => ({ ...l, rider: us[0] })) };
  // a restriction on mana an ability adds ("{T}, Sacrifice another creature: Add {B}{B}{B}. Spend this mana only …") stays with mana68.js
  void cl;
}

/** "X unless Y": Y as what a player pays or does instead. An effect on each player of a group is each one's own choice, and
 * its loss then falls only on the players who refused @param {string} s @param {any} env @param {(x: string) => any[] | null} read
 * @returns {any[] | null} */
export function unless68(s, env, read) {
  const m = s.match(/^(.+?),? unless (.+)$/), m2 = m ? null : s.match(/^unless (.+? pays? (?:\{[^}]+\})+), (.+)$/); if (!m && !m2) return null;
  const what = m ? m[1] : /** @type {any} */ (m2)[2], way = m ? m[2] : /** @type {any} */ (m2)[1];
  if (/\bcan't\b|^counter |^for each |enters? tapped/.test(what)) return null;
  const b = read(what); if (!b?.length) return null;
  const w = way.match(/^(any player|an opponent|you|they|that player|he or she|its controller|that creature's controller|that permanent's controller) (.+)$/); if (!w) return null;
  const any = w[1] === 'any player' ? { k: 'each' } : w[1] === 'an opponent' ? { k: 'opps' } : null, act = T.imper(w[2]);
  const pay = T.payment(act);
  if (any) return pay ? [{ op: 'pay', w: any, any: true, pay, no: b, tax: true }] : null;
  let by = T.who(w[1] === 'he or she' ? 'they' : w[1], env, 0); if (!by) return null;
  const g = b.length === 1 && ['they', 'that'].includes(by.k) && (b[0].w && ['each', 'opps', 'others', 'oppsBut'].includes(b[0].w.k) ? b[0].w : b[0].op === 'damage' && b[0].who?.length === 1 && !b[0].to?.length && ['each', 'opps', 'others'].includes(b[0].who[0].k) ? b[0].who[0] : null);
  if (g) { by = g; if (b[0].op === 'damage') b[0] = { ...b[0], who: [{ k: 'that' }] }; else b[0] = { ...b[0], w: { k: 'that' } }; }
  if (by.k === 'ctl' && b[0].on?.k === 'slot') by = { ...by, of: b[0].on };
  if (pay) return [{ op: 'pay', w: by, pay, no: b, tax: true }];
  const n0 = env.aims.length;
  const one = (/** @type {string} */ x0) => {
    const x = T.imper(x0), p = T.payment(x); let k;
    if (p) return p.cost.life && !p.cost.mana ? { op: 'lose', w: { k: 'that' }, n: p.cost.life, pol: -1 } : null;
    if ((k = x.match(/^pay life equal to (.+)$/))) { const n = T.amount('equal to ' + k[1], env) || T.amount(k[1], env); if (n?.of?.r === 'it' && b[0].on) n.of = b[0].on; return n ? { op: 'lose', w: { k: 'that' }, n, pol: -1 } : null; }
    if ((k = x.match(/^(?:has|have) (~|it) deals? (\d+ damage|damage equal to .+?) to them$/)) || (k = x.match(/^(?:has|have) (~|it) deals? (damage) to them (equal to .+)$/))) { const r = T.sentence(`~ deals ${k[3] ? 'damage ' + k[3].replace(/\b(?:his|her)\b/, 'its') : k[2]} to that player`, env, []); const n = r?.[0]?.n; return r?.length === 1 && r[0].op === 'damage' ? { ...r[0], who: [{ k: 'that' }], ...(n?.of?.r === 'it' ? { n: { ...n, of: { k: 'ref', r: 'self' } } } : {}) } : null; }
    const r = T.does(x, by, env); return r && !Array.isArray(r) && ['sac', 'discard', 'move', 'exile', 'tap', 'lose', 'own', 'mill', 'unctr'].includes(r.op) ? r : null;
  };
  const whole = one(act); if (whole && env.aims.length === n0) return [{ op: 'pay', w: by, alt: [whole], no: b, tax: true }];
  env.aims.length = n0;
  const parts = act.split(/ or (?=(?:sacrifices?|discards?|pays?|exiles?|returns?|mills?|loses?|taps?|has|have) )/); if (parts.length < 2) return null;
  const l = parts.map(one); if (l.some((/** @type {any} */ x) => !x) || env.aims.length !== n0) return null;
  return [{ op: 'pay', w: by, alt: [{ op: 'or', w: by, l: l.map((/** @type {any} */ x) => [x]) }], no: b, tax: true }];
}
