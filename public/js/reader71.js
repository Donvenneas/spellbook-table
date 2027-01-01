// Rules 71 (fifth batch of the card audit, 2026-12-27): more words for the second reader, asked only for what the readers
// before it could not read, and only in games at rules 71 and later. play71.js plays what is new.
import { T } from './reader67.js';
import { manaLine68 } from './mana68.js';

/** @typedef {any} Env */
const C = (/** @type {string} */ t, x = {}) => ({ c: 'c67', t, ...x });
const YOU = { k: 'you' }, SELF = { k: 'ref', r: 'self' }, THAT = { k: 'ref', r: 'that' }, IT = { k: 'ref', r: 'it' };

/** more ends of a noun phrase @param {any} cut @param {any} f @param {(c: any) => void} cmp @param {Env} env */
export function filt71(cut, f, cmp, env) {
  const x68 = (/** @type {any} */ t) => { (f.x68 ||= []).push(t); };
  cut(/ with greater (power|toughness)$/, (/** @type {any} */ m) => { x68({ t: 'more71', s: m[1] }); });
  cut(/ with base power or toughness (\d+)$/, (/** @type {any} */ m) => { x68({ t: 'base71', n: +m[1] }); });
  cut(/ with (mana value|power|toughness) of (?:the chosen|that) quality$/, (/** @type {any} */ m) => { x68({ t: 'parity71', s: m[1] }); });
  cut(/ (?:that's|that is|that are) enchanted by an aura you control$/, () => { x68({ t: 'myAura71' }); });
  cut(/ with (power|toughness) greater than hand71$/, (/** @type {any} */ m) => { cmp({ s: m[1], op: '>', v: T.amount('the number of cards in your hand', T.newEnv()) }); });
  cut(/ with (power|toughness|mana value) greater than (the number of .+)$/, (/** @type {any} */ m) => { const v = T.amount(m[2], env); if (v == null) return false; cmp({ s: m[1], op: '>', v }); });
}
/** @param {string} s */
export function front71(s) {
  return s.replace(/^equipped attacking creatures?/, 'attacking equipped creature').replace(/greater than the number of cards in your hand$/, 'greater than hand71');
  return s;
}
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function noun71(s, env, pol) { void s; void env; void pol; return null; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function who71(s, env, pol) {
  if (/^each player other than (?:its|that permanent's|that creature's) controller$/.test(s)) return { k: 'notCtl71' };
  void s; void env; void pol; return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function amount71(s, env) {
  let m;
  if ((m = s.match(/^(?:the )?total (power|toughness) of (other )?creatures you control$/))) return { n: 'sumPT71', s: m[1], other: !!m[2] };
  if (/^~'s loyalty$/.test(s)) return { n: 'ctr', kind: 'loyalty', of: SELF };
  if ((m = s.match(/^(one|two|three|four|five) plus (.+)$/))) { const b = T.amount(m[2], env); return b == null ? null : { n: 'sum71', a: T.num(m[1]), b }; }
  if (/^the (?:total )?(?:amount of )?life your opponents (?:have )?lost this turn$|^the total amount of life your opponents (?:have )?lost this turn$/.test(s)) return { n: 'lostOpps71' };
  if (/^the total mana value of other spells you've cast this turn$/.test(s)) return { n: 'castMv71' };
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function count71(s, env) {
  void env;
  if (/^opponents? who has more cards in (?:their )?hand than you$/.test(s)) return { n: 'moreHand71' };
  if (/^opponents? that (?:were|was) dealt combat damage this turn$/.test(s)) return { n: 'hitOpps71' };
  if (/^equipped attacking creatures? you control$/.test(s)) return T.count('attacking equipped creatures you control', env);
  if (/^opponents? who lost life this turn$/.test(s)) return { n: 'lostOppsN71' };
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function cond71(s, env) {
  void env;
  if (/^~ was foretold$/.test(s)) return C('foretold71');
  if (/^~ wasn't foretold$/.test(s)) return C('foretold71', { no: true });
  if (/^you (?:haven't|have not) been dealt damage this turn$/.test(s)) return null;
  return null;
}
/** @param {string} s @param {Env} env @returns {any[] | null} */
export function trigger71(s, env) {
  let m; s = s.replace(/^(?:when|whenever) /, '');
  if ((m = s.match(/^an? (.+?) dies or is put into exile$/))) { const f = T.filt(m[1], env); return f ? [{ ev: 'leave', f, tos68: ['graveyard', 'exile'] }] : null; }
  if (/^you play a legendary land$/.test(s)) return [{ ev: 'enter', f: { ctl: 'you', alts: [['legendary', 'land']] } }];
  if (/^a player is dealt damage$/.test(s)) return [{ ev: 'plHurt', who: 'any' }];
  if (/^at the beginning of each of your postcombat main phases$/.test(s)) return [{ ev: 'main2', whose: 'you' }];
  // haunt (702.55): the card in exile watches the creature it haunts
  if ((m = s.match(/^(~ enters or )?(?:the creature (?:~|it) haunts) dies$/))) return [...(m[1] ? [{ ev: 'enter', self: true }] : []), { ev: 'hauntDie71' }];
  void env; return null;
}
/** @param {string} s @param {Env} env @param {any[]} ops @param {string[]} ss @param {number} i @returns {any} */
export function rider71(s, env, ops, ss, i) {
  let m; const prev = ops[ops.length - 1]; if (!prev) return null; void ss; void i;
  if ((m = s.match(/^you may cast (?:a|an) (.*?)spell from among (?:those cards|them)$/)) && 0) return null;
  if ((m = s.match(/^they're (.+?) in addition to their other types$/))) { const w = m[1].replace(/s$/, '').split(' ').map(x => T.word(x)); return w.every(Boolean) ? [{ op: 'addType', on: { k: 'ref', r: 'those' }, words: w }] : null; }
  if (/^if (?:that|the) spell is countered this way, put it into its owner's hand instead of into that player's graveyard$/.test(s)) { const c = T.findOp(prev, ['counter70']); if (!c) return null; c.toHand = true; return true; }
  if (/^until end of combat, (?:you|they) don't lose this mana as steps end$/.test(s)) { const d = T.findOp(prev, ['mana']); if (!d) return null; d.keep68 = true; return [{ op: 'fightMana71' }]; }
  // "~ becomes a 4/4 Human Soldier creature that's still a planeswalker. Prevent all damage that would be dealt to him this turn."
  if (/^prevent all damage that would be dealt to (?:him|her|it|~) this turn$/.test(s) && T.findOp(prev, ['mod'])?.on?.r === 'self') return [{ op: 'prevent', n: null, to: { to: [SELF], who: [] } }];
  if ((m = s.match(/^you may put any number of (.+? cards) from among them onto the battlefield( tapped)?$/)) && (prev.op === 'exTop' || prev.op === 'look')) { const f = T.filt(m[1], env); return f ? [{ op: 'among', f: { ...f, card: true }, n: 99, up: true, to: 'battlefield', ...(m[2] ? { tapped: true } : {}) }] : null; }
  if (/^those creatures lose flying until end of turn$/.test(s)) return null;
  if (/^(?:its controller|they|that player) may cast it without paying its mana cost$/.test(s)) return null;
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function clause71(s, env) {
  let m;
  if ((m = s.match(/^(?:until end of turn, )?(target .+?|it|~) becomes an? ([a-z]+) in addition to its other types(?: and gains (.+?))?(?: until end of turn)?$/)) && /until end of turn/.test(s)) { const on = T.noun(m[1], env, 1); if (!on) return null; const x = { op: 'subEot71', on, words: [m[2]] }; if (!m[3]) return x; const g = T.clause(`it gains ${m[3]} until end of turn`, env); return g ? [x, ...[g].flat()] : null; }
  if ((m = s.match(/^(target .+?) phases out until ~ leaves the battlefield$/))) { const on = T.noun(m[1], env, -1); return on ? { op: 'phaseHold71', on } : null; }
  if ((m = s.match(/^put a number of \+1\/\+1 counters equal to the number of counters it had on (target .+)$/))) { const on = T.noun(m[1], env, 1); return on ? { op: 'ctr', on, kind: '+1/+1', n: { n: 'hadCtr71' }, w: YOU } : null; }
  if (/^choose odd or even$/.test(s)) return { op: 'parity71' };
  if ((m = s.match(/^(target .+?|it|~) becomes blocked$/))) { const on = T.noun(m[1], env, -1); return on ? { op: 'blocked71', on } : null; }
  if ((m = s.match(/^you may reselect which player or permanent (target .+?) is attacking$/))) { const on = T.noun(m[1], env, -1); return on ? { op: 'reaim71', on } : null; }
  if ((m = s.match(/^until end of turn, (~|it|target .+?) becomes an? (.+?) that's still a planeswalker$/))) return T.clause(`until end of turn, ${m[1]} becomes a ${m[2]}`, env);
  if ((m = s.match(/^until end of turn, if one or more tokens would be created under your control, twice that many of those tokens are created instead$/))) return { op: 'tokDbl71' };
  if ((m = s.match(/^(?:then )?exile (target .+?), then return it to the battlefield under its owner's control$/))) return null;
  return null;
}
/** @param {string} s @param {any} w @param {Env} env @returns {any} */
export function does71(s, w, env) { void s; void w; void env; return null; }
/** @param {any} on @param {string} s @param {Env} env @returns {any} */
export function acts71(on, s, env) { void on; void s; void env; return null; }
/** @param {any} op @param {string} q @param {Env} env @param {string[]} qs @returns {any} */
export function pred71(op, q, env, qs) { void op; void q; void env; void qs; return null; }
/** @param {string} s @param {any} type @returns {any} */
export function static71(s, type) {
  let m; const env = T.newEnv(), one = (/** @type {any} */ x) => ({ statics: [x] });
  const both = (/** @type {string[]} */ l) => { const r = l.map(x => T.statics(x, type)); return r.every(x => x?.statics) ? { statics: r.flatMap(x => x.statics) } : null; };
  if ((m = s.match(/^protection from (instants|sorceries|everything|each color)$/))) return one({ s: 'mod', on: SELF, prot70: [/instants/.test(m[1]) ? { alts: [['instant']] } : /sorc/.test(m[1]) ? { alts: [['sorcery']] } : /color/.test(m[1]) ? { alts: ['white', 'blue', 'black', 'red', 'green'].map(c => [c, 'source']) } : { alts: [['source']] }] });
  if ((m = s.match(/^((?:during your turn|as long as .+?), )?(.+?) are (\d+)\/(\d+) ([a-z ]*?)creatures in addition to their other types$/))) { const c = m[1] ? T.statics(`${m[1]}creatures you control have flying`, type)?.statics?.[0]?.cond : null, on = T.group(m[2], env); if (!on || (m[1] && !c)) return null; const w = m[5].trim() ? m[5].trim().split(' ') : []; return { statics: [{ s: 'types', on, words: [...w, 'creature'], ...(c ? { cond: c } : {}) }, { s: 'base68', on, p: +m[3], t: +m[4], ...(c ? { cond: c } : {}) }] }; }
  if ((m = s.match(/^enchanted creature is an? (white|blue|black|red|green) ([a-z]+) with base power and toughness (\d+)\/(\d+)$/))) return one({ s: 'skin71', color: { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' }[m[1]], sub: m[2], p: +m[3], t: +m[4] });
  if ((m = s.match(/^(~|enchanted creature|equipped creature) must be blocked if able$/))) return null;
  if (/^at the beginning of each of enchanted player's postcombat main phases, there is an additional beginning phase after this phase$/.test(s)) return one({ s: 'begin71' });
  if (/^if you would draw a card while your library has no cards in it, instead return a creature card from your graveyard to the battlefield\. if you can't, you lose the game$/.test(s)) return one({ s: 'tombs71' });
  if (/^~ has all loyalty abilities of all other planeswalkers on the battlefield$/.test(s)) return one({ s: 'allPw71' });
  if (/^triggered abilities you control can't cause you to sacrifice or exile creature tokens you control$/.test(s)) return null;
  if (/^~ can only attack alone$/.test(s)) return one({ s: 'onlyAlone71' });
  if (/^instant and sorcery spells you control have split second$/.test(s)) return one({ s: 'split71' });
  if ((m = s.match(/^~ enters with x \+1\/\+1 counters on it, where x is (.+)$/))) { const a = T.amount(m[1], env); return a != null && !env.aims.length ? one({ s: 'enterCtr', kind: '+1/+1', n: a }) : null; }
  if (/^your life total can't change$/.test(s)) return one({ s: 'lifeFix71' });
  if (/^if a nontoken creature would enter and it wasn't cast, exile it instead$/.test(s)) return one({ s: 'priest71' });
  if ((m = s.match(/^during your turn, (?:if|as long as) (.+?), you may play (?:lands and cast spells from among )?cards exiled with ~$/))) { const c = T.cond(m[1], env); return c ? one({ s: 'exPlay71', c }) : null; }
  if ((m = s.match(/^((?:each creature|[a-z]+s) ?.*?) can't attack you or planeswalkers you control$/))) { const f = T.filt(m[1].replace(/^each /, ''), env); return f ? one({ s: 'noAtYou71', f }) : null; }
  if (/^players can't get counters$/.test(s)) return one({ s: 'noPCtr71' });
  if ((m = s.match(/^you may play lands and cast permanent spells from your graveyard$/))) return both(['you may play lands from your graveyard', 'you may cast permanent spells from your graveyard']);
  if ((m = s.match(/^(~|enchanted creature|equipped creature) can't be blocked by creatures with greater power$/))) return null;
  if ((m = s.match(/^if another creature would deal combat damage to equipped creature, it deals double that damage to equipped creature instead$/))) return one({ s: 'hurtDbl71' });
  if (/^if one or more creature tokens would be created under your control, those tokens plus a 1\/1 white soldier creature token are created instead$/.test(s)) return one({ s: 'plusSoldier71' });
  return null;
}
/** @param {string} s @param {any} type @returns {any} */
export function line71(s, type) {
  let m; const cut = (/** @type {string} */ x) => T.line(x, type);
  if (/^~'s controller .*$/.test(s) && 0) return null;
  if (/^at the beginning of each of enchanted player's postcombat main phases/.test(s)) { const r = static71(s.replace(/\.$/, ''), type); if (r) return r; }
  // leveler cards (702.87): a sorcery-speed ability that puts a level counter on it
  if ((m = s.match(/^level up ((?:\{[^}]+\})+)$/))) { const r = cut(`${m[1]}: put a level counter on ~. activate only as a sorcery.`); return r?.abilities ? { abilities: r.abilities.map((/** @type {any} */ a) => ({ ...a, lvl71: true })) } : null; }
  if (/^haunt$/.test(s)) return type.creature ? { watch: [{ ev: 'w67', w: { ev: 'die', self: true, creature: false }, effects: [{ k: 'aim67', since: 67, tg: true, i: 0, a: { f: { alts: [['creature']] }, pol: 0 }, text: 'exile it haunting target creature' }, { k: 'do67', since: 67, ops: [{ op: 'haunt71', on: { k: 'slot', i: 0 } }], text: 'exile it haunting target creature' }] }] } : { spell: [{ k: 'do67', since: 67, ops: [{ op: 'haunt71' }], text: 'exile it haunting a creature' }] };
  if (/^this ability can't be copied/.test(s)) return null;
  return null;
}
const lineOf = (/** @type {string} */ x, /** @type {any} */ type) => T.line(x, type);
/** "LEVEL 1-4", its power and toughness, its abilities, "LEVEL 5+" and so on (711): all of it works only with that many level
 * counters @param {string[]} ls @param {any} type @returns {any} */
export function level71(ls, type) {
  /** @type {any} */ const out = { statics: [], watch: [], abilities: [] }; let cond = null, first = false, top = 0;
  for (const l of ls) {
    const h = l.match(/^level (\d+)(?:-(\d+)|\+)$/);
    if (h) { const lo = C('ctr', { of: SELF, kind: 'level', op: '>=', n: +h[1] }); cond = h[2] ? C('and', { a: lo, b: C('ctr', { of: SELF, kind: 'level', op: '<=', n: +h[2] }) }) : lo; first = true; top = Math.max(top, +h[1]); continue; }
    if (!cond) return null;
    const both = (/** @type {any} */ d) => (d ? C('and', { a: cond, b: d }) : cond), p = l.match(/^(\d+)\/(\d+)$/);
    if (first && p) { out.statics.push({ s: 'base68', on: SELF, p: +p[1], t: +p[2], cond }); first = false; continue; }
    if (/^\{t\}: add /.test(l)) { const x = manaLine68(l); if (!x) return null; (out.mana71 ||= []).push({ ...x, cond }); continue; }
    const r = lineOf(l, type); if (!r || Object.keys(r).some(k => !['kws', 'statics', 'watch', 'abilities'].includes(k))) return null;
    if (r.kws) out.statics.push({ s: 'mod', on: SELF, kw: r.kws, cond });
    for (const x of r.statics || []) out.statics.push({ ...x, cond: both(x.cond) });
    for (const x of r.watch || []) out.watch.push({ ...x, iff: both(x.iff) });
    for (const x of r.abilities || []) out.abilities.push({ ...x, only49: both(x.only49) });
  }
  out.top71 = top; return out;
}
void THAT; void IT; void YOU;
