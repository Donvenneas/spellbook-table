// Rules 75 (ninth batch of the card audit, 2026-12-28): more words for the second reader, asked only for what the readers
// before it could not read, and only in games at rules 75 and later. play75.js plays what is new.
import { T } from './reader67.js';
import { GRANT } from './reader68.js';

/** @typedef {any} Env */
const C = (/** @type {string} */ t, x = {}) => ({ c: 'c67', t, ...x });
const YOU = { k: 'you' }, SELF = { k: 'ref', r: 'self' }, ATT = { k: 'ref', r: 'att' }, TURN = { c: 'c67', t: 'turn', you: true };
const N = (/** @type {string} */ w) => { const n = T.num(w); return typeof n === 'number' ? n : null; };
const all = (/** @type {any} */ f) => ({ k: 'all', f });

/** the same words in the order the readers know (used on whole lines that can't be read as they are) @param {string} s @returns {string} */
export function norm75(s) {
  // "until end of turn, ~ becomes a 6/6 …" is "~ becomes a 6/6 … until end of turn"
  s = s.replace(/(^|: |, |\. )until end of turn, ((?:~|it|target [^.,"]+?) (?:becomes|has base power|gains?|gets?) [^."]+?)(?=\.(?: it's still an? [a-z]+\.?)?$)/, '$1$2 until end of turn');
  s = s.replace(/(^|: |, |\. )until end of turn, ((?:~|it) becomes [^."]+? creature) with (".+?")\.? ?(it's still an? land)?\.?$/, (_, a, b, c, d) => a + b + ' with ' + c + ' until end of turn.' + (d ? ' ' + d + '.' : ''));
  s = s.replace(/^if you control two or more other lands, ~ enters tapped/, '~ enters tapped if you control two or more other lands');
  s = s.replace(/ when you do, copy it and you may choose/, ' when you do, copy it. you may choose').replace(/, copy it and you may choose new targets for the copy/, ', copy it. you may choose new targets for the copy');
  s = s.replace(/^whenever ~ and at least one other creature attack,/, 'whenever ~ attacks, if you control another attacking creature,').replace(/put (.+?) on (?:him|her)\b/g, 'put $1 on ~');
  s = s.replace(/\bwhenever one or more creatures you control become the target\b/, 'whenever a creature you control becomes the target');
  s = s.replace(/^(when(?:ever)? ~ (?:enters|dies|attacks)[^,]*, )look at (target opponent|target player)'s hand\. you may exile (an? .+? card) from it until ~ leaves the battlefield/, '$1$2 reveals their hand. you may choose $3 from it and exile that card until ~ leaves the battlefield');
  s = s.replace(/\bchoose target (.+?)\. until end of turn, (it|that creature) (gains?|gets) /, 'target $1 $3 ').replace(/^flip a coin\. if you win the flip, (.+?)\. if you lose the flip, (.+)$/, 'flip a coin. if you win the flip, $1. otherwise, $2');
  return s;
}
/** more ends of a noun phrase @param {any} cut @param {any} f @param {(c: any) => void} cmp @param {Env} env */
export function filt75(cut, f, cmp, env) {
  const x68 = (/** @type {any} */ t) => { (f.x68 ||= []).push(t); };
  cut(/ (?:but |that )?you don't own$/, () => { x68({ t: 'notOwn75' }); });
  cut(/ with (?:an? )?(legendary )?equipment attached to (?:it|them)$/, (/** @type {any} */ m) => { x68({ t: 'armed75', leg: !!m[1] }); });
  cut(/ with (two|three|four|five|six|seven) or more (?:(\+1\/\+1|[a-z]+) )?counters on (?:it|them|him|her)$/, (/** @type {any} */ m) => { x68({ t: 'ctrs75', n: N(m[1]), kind: m[2] || 'any' }); });
  cut(/ with the same name as ~$/, () => { x68({ t: 'namesake74' }); });
  cut(/ that shares? a name with ~$/, () => { x68({ t: 'namesake74' }); });
  cut(/ with (?:an? )?activated abilit(?:y|ies)$/, () => { x68({ t: 'active75' }); });
  cut(/ dealt damage (?:by ~ )?this turn$/, () => { f.hurt = true; });
  void cmp; void env;
}
/** @param {string} s */
export function front75(s) {
  return s;
}
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function noun75(s, env, pol) {
  void s; void env; void pol; return null;
}
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function who75(s, env, pol) {
  void s; void env; void pol; return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function amount75(s, env) {
  let m;
  if ((m = s.match(/^half the number of (.+?)(?:, rounded (up|down))?$/))) { const c = T.count(m[1], env); return c ? { n: 'half75', of: c, up: m[2] === 'up' } : null; }
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function count75(s, env) {
  void env;
  if (/^opponents? you attacked this turn$/.test(s)) return { n: 'hit75' };
  if (/^players? being attacked$/.test(s)) return { n: 'under75' };
  if (/^creature cards? put into your graveyard(?: from anywhere)? this turn$/.test(s)) return { n: 'fell75', cre: true };
  if (/^cards? (?:that were )?put into your graveyard(?: from anywhere)? this turn$/.test(s)) return { n: 'fell75' };
  if (/^(?:permanents|creatures) you(?:'ve)? sacrificed this turn$/.test(s)) return { n: 'sacs75' };
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function cond75(s, env) {
  let m;
  if ((m = s.match(/^you(?:'ve)? dr(?:ew|awn) (\w+) or more cards this turn$/)) && N(m[1])) return C('drawn', { n: N(m[1]) });
  if ((m = s.match(/^(?:~|it) has fewer than (\w+) ([a-z]+|\+1\/\+1) counters on it$/)) && N(m[1])) return C('ctr', { of: SELF, kind: m[2], op: '<', n: N(m[1]) });
  if ((m = s.match(/^there are (\w+) or more cards in exile$/)) && N(m[1])) return C('exiled75', { n: N(m[1]) });
  if ((m = s.match(/^an? (.+?) died under your control this turn$/))) { const f = T.filt(m[1], env); return f ? C('died75', { f }) : null; }
  if ((m = s.match(/^you control (\w+) or more permanents you don't own$/)) && N(m[1])) return C('cmp', { a: { n: 'count', f: { ctl: 'you', alts: [['permanent']], x68: [{ t: 'notOwn75' }] } }, op: '>=', b: N(m[1]) });
  if (/^~ is your ring-bearer$/.test(s)) return C('bearer75');
  if (/^another player controls enchanted creature$/.test(s)) return C('lost75');
  if (/^you control another attacking creature$/.test(s)) return C('cmp', { a: { n: 'count', f: { ctl: 'you', other: true, alts: [['attacking', 'creature']] } }, op: '>=', b: 1 });
  if ((m = s.match(/^you sacrificed an? (.+?) this turn$/))) { const f = T.filt(m[1], env); return f ? C('sacd75', { f }) : null; }
  if (/^the ring has tempted you (\w+) or more times this game$/.test(s)) { m = s.match(/you (\w+) or/); return m && N(m[1]) ? C('ring75', { n: N(m[1]) }) : null; }
  return null;
}
/** @param {string} s @param {Env} env @returns {any[] | null} */
export function trigger75(s, env) {
  s = s.replace(/^(?:when|whenever) /, ''); let m;
  // damage outside combat, and what goes past the toughness (120.4a)
  if ((m = s.match(/^(~|(?:an?|one or more) .+?) (?:is|are) dealt (excess )?(noncombat )?damage$/)) && (m[2] || m[3])) { const f = m[1] === '~' ? null : T.filt(m[1].replace(/^(?:an?|one or more) /, ''), env); return m[1] === '~' || f ? [{ ev: 'hurt75', ...(f ? { f } : { self: true }), ...(m[2] ? { over: true } : {}), ...(m[3] ? { non: true } : {}), ...(/^one or more/.test(m[1]) ? { batch75: true } : {}) }] : null; }
  if (/^you copy a spell$/.test(s)) return [{ ev: 'copied75' }];
  if (/^you put (?:a|one or more) lore counters? on a saga you control$/.test(s)) return [{ ev: 'lore75' }];
  if (/^you win a clash$/.test(s)) return [{ ev: 'clashed75' }];
  if ((m = s.match(/^a player casts an? (.+?) that targets only ~$/))) { const f = T.filt(m[1], env); return f ? [{ ev: 'cast', who: 'any', f, iff68: C('only75') }] : null; }
  if ((m = s.match(/^you activate an ability that targets an? creature or player$/))) return [{ ev: 'activated75' }];
  if (/^one or more (?:other )?cards are put into exile from (?:graveyards and\/or the battlefield|graveyards) during your turn$/.test(s)) return [{ ev: 'exiled75', bf: /battlefield/.test(s), iff68: TURN }];
  if (/^an opponent gains control of a permanent from you$/.test(s)) return [{ ev: 'taken75' }];
  return null;
}
/** @param {string} s @param {Env} env @param {any[]} ops @param {string[]} ss @param {number} i @returns {any} */
export function rider75(s, env, ops, ss, i) {
  void s; void env; void ops; void ss; void i; return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function clause75(s, env) {
  let m;
  if (/^clash with defending player$/.test(s)) return { op: 'clash75' };
  if (/^if a source you control would deal damage this turn, it deals double that damage instead$/.test(s)) return { op: 'dblTurn74' };
  if (/^end the combat phase$/.test(s)) return { op: 'endCombat75' };
  if ((m = s.match(/^exile all but the bottom( \w+)? cards? of (each opponent|target opponent|target player)'s library$/))) { const w = T.who(m[2], env, -1), n = m[1] ? N(m[1].trim()) : 1; return w && n ? { op: 'strip75', w, n } : null; }
  if ((m = s.match(/^the next (.+? spell|spell) you cast this turn has (cascade|storm|demonstrate|convoke|affinity for artifacts)$/))) { const f = m[1] === 'spell' ? { alts: [['spell']] } : T.filt(m[1], env); return f ? { op: 'nextHas75', f, kw: m[2] } : null; }
  if ((m = s.match(/^(target .+?|it|~) becomes saddled until end of turn$/))) { const on = T.noun(m[1], env, 1); return on ? { op: 'saddle75', on } : null; }
  if ((m = s.match(/^(target .+?) becomes prepared$/))) { const on = T.noun(m[1], env, 1); return on ? { op: 'prep75', on } : null; }
  if ((m = s.match(/^(target .+?|it) becomes the colors? (?:or colors )?of your choice until end of turn$/))) { const on = T.noun(m[1], env, 0); return on ? { op: 'dye75', on } : null; }
  if ((m = s.match(/^(until your next turn, )?prevent all (combat )?damage that would be dealt to and dealt by (target .+?)( this turn)?$/)) && !!m[1] !== !!m[4]) { const on = T.noun(m[3], env, m[1] ? -1 : 0); return on ? { op: 'fogged75', on, combat: !!m[2], long: !!m[1] } : null; }
  if ((m = s.match(/^(target .+?|it|those creatures|creatures you control) (?:gains?|gain) (afterlife|annihilator|toxic|bushido) (\d) until end of turn$/))) { const on = /^creatures you control$/.test(m[1]) ? all({ ctl: 'you', alts: [['creature']] }) : T.noun(m[1], env, 1); return on ? { op: 'gainN75', on, kw: m[2], n: +m[3] } : null; }
  if (/^untap those creatures$/.test(s) && env.aims.length === 0) return null;
  if ((m = s.match(/^turn (target .+?|it) face up$/))) { const on = T.noun(m[1], env, 1); return on ? { op: 'faceUp75', on } : null; }
  if ((m = s.match(/^(target opponent|target player|that player|each opponent) skips? their next (combat phase|draw step|untap step|turn)$/))) { const w = T.who(m[1], env, -1); return w ? { op: 'skip75', w, s: m[2] } : null; }
  return null;
}
/** @param {string} s @param {any} w @param {Env} env @returns {any} */
export function does75(s, w, env) {
  void s; void w; void env; return null;
}
/** @param {any} on @param {string} s @param {Env} env @returns {any} */
export function acts75(on, s, env) {
  void on; void s; void env; return null;
}
/** @param {any} op @param {string} q @param {Env} env @param {string[]} qs @returns {any} */
export function pred75(op, q, env, qs) {
  void op; void q; void env; void qs; return null;
}
/** @param {string} s @param {any} type @returns {any} */
export function static75(s, type) {
  let m; const env = T.newEnv(), one = (/** @type {any} */ x) => ({ statics: [x] });
  if ((m = s.match(/^((?:each creature|creatures?|[a-z]+s)(?: .+?)?) can't attack you$/))) { const f = T.filt(m[1].replace(/^each /, ''), env); return f ? one({ s: 'noAt75', f }) : null; }
  if ((m = s.match(/^(?:as long as (.+?), )?creatures can't attack you(?: or planeswalkers you control)? unless their controller pays \{(\d+|x)\} for each (?:of those creatures|creature they control that's attacking you)(?:, where x is (.+))?$/))) {
    const c = m[1] ? T.cond(m[1], env) : null, n = m[3] ? T.amount(m[3], env) : m[2] === 'x' ? null : +m[2]; return n == null || (m[1] && !c) ? null : one({ s: 'tax75', n, ...(c ? { cond: c } : {}) }); }
  if ((m = s.match(/^(your opponents|players) can't search libraries$/))) return one({ s: 'noSearch75', who: m[1] === 'players' ? 'any' : 'opp' });
  if ((m = s.match(/^(.+?) entering(?: the battlefield)? don't cause abilities to trigger$/))) { const f = T.filt(m[1].replace(/ and /, ' or '), env); return f ? one({ s: 'noEtb75', f }) : null; }
  // keywords with a cost given to the spells you cast
  if ((m = s.match(/^(each |the first )?(.+?) spells? you cast( from your hand)?( from anywhere other than your hand)?( each turn)? (?:has|have|gains?) (evoke|emerge|replicate|blitz|freerunning|prowl|offspring|warp|casualty|demonstrate|cascade|storm|convoke)( (?:\{[^}]+\})+| \d+)?(?: as you cast (?:it|them))?(?:\. the \6 cost is equal to its mana cost)?$/))) {
    const need = !/^(?:demonstrate|cascade|storm|convoke)$/.test(m[6]), own = /is equal to its mana cost$/.test(s); if (need ? !m[7] && !own : !!m[7]) return null; if (m[4] || /first/.test(m[1] || '')) return null;
    const f = T.filt(m[2].replace(/^spells?$/, '') + ' card', env); return f ? { statics: ['hand', 'command'].filter(z => z === 'hand' || !m[3]).map(z => ({ s: 'card73', z, f, kw73: m[6], cost: need ? (own ? 'own' : m[7].trim().toUpperCase()) : '', own75: own })) } : null; }
  if ((m = s.match(/^(.+?) cards? in your hand (?:has|have) (warp) ((?:\{[^}]+\})+)$/))) { const f = T.filt(m[1].replace(/ cards and /, ' card or ').replace(/ cards$/, '') + ' card', env); return f ? one({ s: 'card73', z: 'hand', f, kw73: 'warp', cost: m[3].toUpperCase() }) : null; }
  if ((m = s.match(/^(.+?) you control have (read ahead)$/))) return one({ s: 'ahead75' });
  if ((m = s.match(/^(.+?) can't transform$/))) { const f = T.filt(m[1], env); return f ? one({ s: 'noTurn75', f }) : null; }
  if ((m = s.match(/^you may play (.+?) lands from your graveyard$/))) { const f = T.filt(m[1] + ' land', env); return f ? one({ s: 'gyLand70', f }) : null; }
  if ((m = s.match(/^~ isn't a creature unless (.+)$/))) { const c = T.cond(m[1], env); return c ? one({ s: 'types', on: SELF, words: [], drop74: ['creature'], cond: C('not', { a: c }) }) : null; }
  if ((m = s.match(/^(?:as long as|if) (.+?), if you would draw (?:one or more cards|a card), (?:instead )?you draw that many cards plus one(?: instead)?$/))) { const c = T.cond(m[1], env); return c ? one({ s: 'plusDraw75', cond: c }) : null; }
  if (/^if a spell would deal damage to you or another permanent you control, prevent that damage$/.test(s)) return one({ s: 'noSpell75' });
  if ((m = s.match(/^creatures attacking (enchanted player|the chosen player) have ([a-z ]+)$/))) { const k = T.kwords(m[2]); return k ? one({ s: 'mod', on: all({ alts: [['attacking', 'creature']], x68: [{ t: 'atThem75' }] }), kw: k }) : null; }
  if ((m = s.match(/^each other multicolored creature you control gets \+1\/\+1 for each of its colors$/))) return one({ s: 'alara75' });
  if ((m = s.match(/^~ can be attached only to an? creature with (.+)$/))) { const f = T.filt('creature with ' + m[1], env); return f ? one({ s: 'fitOnly75', f }) : null; }
  if ((m = s.match(/^~ can't attack or block unless (.+)$/))) { const c = T.cond(m[1], env); return c ? one({ s: 'mod', on: SELF, cant: ['attack', 'block'], cond: C('not', { a: c }) }) : null; }
  if ((m = s.match(/^as long as (.+?), it can't attack or block$/)) && /enchanted/.test(m[1])) { const c = T.cond(m[1], env); return c ? one({ s: 'mod', on: ATT, cant: ['attack', 'block'], cond: c }) : null; }
  if (/^enchanted player can't activate abilities that aren't mana abilities or loyalty abilities$/.test(s)) return one({ s: 'mum75' });
  void type; return null;
}
/** @param {string} s @param {any} type @returns {any} */
export function line75(s, type) {
  let m; const cut = (/** @type {string} */ x) => T.line(x, type);
  // a keyword and its cost line can be two sentences: "Each creature spell you cast has emerge. The emerge cost is equal to its mana cost."
  if (/ spells? you cast(?: with [^.]+)? has? ?(?:s|ve)? ?[a-z]+\. the [a-z]+ cost is equal to its mana cost\.?$/.test(s)) { const r = T.statics(s.replace(/\.$/, '').replace(/^(each .+? spell) you cast (with [^.]+?) (has)/, '$1 $2 you cast $3').replace(/ spell with (.+?) you cast/, ' with $1 spell you cast'), type); if (r) return r; }
  if ((m = s.match(/^~ enters with (.+? counters?(?:, .+? counters?)*,? and .+? counters?) on it\.?$/))) { const l = m[1].split(/,? and |, /).map((/** @type {string} */ x) => x.match(/^(an?|two|three|four|five|six) ([a-z ]+|\+1\/\+1) counters?$/)); return l.every(Boolean) ? { set69: { enterCtr75: l.map((/** @type {any} */ x) => [x[2], x[1].startsWith('a') ? 1 : N(x[1])]) } } : null; }
  if ((m = s.match(/^buyback—(discard (?:a|two|three) cards?|sacrifice (?:an?|two|three) [a-z]+|pay \d life)\.?$/))) { const c = T.parseCostText(m[1]); return c ? { set69: { buyCost75: c } } : null; }
  if ((m = s.match(/^((?:\{\d\})+), exile ~ from your hand: target land gains "\{t\}: (add [^"]+)" until ~ is cast from exile\. you may cast ~ for as long as it remains exiled\.?$/))) {
    const l = GRANT.read?.('{t}: ' + m[2] + '.'), e = l && T.effects('choose target land. §giftland.'); return l && e ? { set69: { giftMana75: l }, hand74: { cost: m[1], costs: { ...T.parseCostText('{0}'), mana: '' }, effects: e, how: 'exile', text: 'target land gains a mana ability' } } : null; }
  void cut; return null;
}
void YOU;
