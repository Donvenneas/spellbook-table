// Rules 70 (fourth batch of the card audit, 2026-12-27): more words for the second reader, asked only for what reader67.js,
// reader68.js and reader69.js could not read, and only in games at rules 70 and later. play70.js plays what is new.
import { T } from './reader67.js';
import { give } from './reader68.js';

/** @typedef {any} Env */
const C = (/** @type {string} */ t, x = {}) => ({ c: 'c67', t, ...x });
const YOU = { k: 'you' }, SELF = { k: 'ref', r: 'self' }, THAT = { k: 'ref', r: 'that' }, IT = { k: 'ref', r: 'it' };
const N = (/** @type {string} */ w) => { const n = T.num(w); return typeof n === 'number' ? n : null; };

/** more ends of a noun phrase @param {any} cut @param {any} f @param {(c: any) => void} cmp @param {Env} env */
export function filt70(cut, f, cmp, env) {
  const x68 = (/** @type {any} */ t) => { (f.x68 ||= []).push(t); };
  cut(/ attacking your opponents$| (?:that's |that are )?attacking one of your opponents$/, () => { (f.also ||= []).push('attacking'); x68({ t: 'atkOpp70' }); });
  cut(/ (?:that isn't|that aren't|that's not) an? ([a-z]+(?:, [a-z]+)*,? or [a-z]+)$/, (/** @type {any} */ m) => { const l = m[1].split(/,? or |, /).map((/** @type {string} */ w) => T.word(w)); if (!l.every(Boolean)) return false; (f.also ||= []).push(...l.map((/** @type {string} */ w) => 'non:' + w)); });
  cut(/ exiled with (?:it|~)$/, () => { if (f.zone) return false; f.zone = 'exile'; f.zoneOf = 'any'; f.with = true; });
  cut(/ attached to an? creature you control$/, () => { x68({ t: 'onMine70' }); });
  cut(/ that targets (?:only )?(?:a|an) (.+?)$/, (/** @type {any} */ m) => { if (!f.alts && !/creature|permanent|player|commander/.test(m[1])) return false; const g = T.filt(m[1]); if (!g) return false; x68({ t: 'aimsAt70', f: g }); });
  cut(/ each$/, () => {});
  void cmp; void env;
}
/** @param {string} s */
export function front70(s) { return s; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function noun70(s, env, pol) {
  if (/^(?:the chosen spell|that spell|the spell)$/.test(s)) return THAT;
  void env; void pol; return null;
}
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function who70(s, env, pol) {
  if (s === 'any number of target players' || s === 'any number of target opponents') { const g = env.aims.length, one = /oppon/.test(s) ? 'opp' : 'any'; return { k: 'slots', i: [0, 1, 2, 3].map(() => T.addAim(env, { player: one, pgrp: true, grp: g, up: true }, pol)) }; }
  if (s === 'each opponent who lost life this turn') return { k: 'lostOpps70' };
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function amount70(s, env) {
  let m;
  if ((m = s.match(/^(?:the )?greatest (power|toughness|mana value) among creatures (?:sacrificed|destroyed|exiled) this way$/))) return { n: 'maxOf70', s: m[1] };
  if ((m = s.match(/^(?:the )?damage dealt to (target opponent|target player|that player) this turn$/))) { const w = T.who(m[1], env, 0); return w ? { n: 'hitT70', w } : null; }
  if (/^(?:the )?difference between (?:that creature's|its) power and (?:its )?toughness$/.test(s)) return { n: 'ptDiff70' };
  if (/^(?:the )?(?:amount of )?life you(?:'ve)? lost this turn$/.test(s)) return { n: 'lostMe70' };
  if ((m = s.match(/^(?:the )?sacrificed creature's (power|toughness|mana value)$/))) return T.amount(`the ${m[1]} of the sacrificed creature`, env);
  if ((m = s.match(/^(?:the )?amount of mana spent to cast that spell$/))) return { n: 'spent', it: true };
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function count70(s, env) {
  let m;
  if ((m = s.match(/^(.+?) you controlled that (?:were|was) (?:destroyed|exiled|sacrificed) this way$/))) return { n: 'mineWay70' };
  if (/^creatures? attacking (?:them|that player)$/.test(s)) return { n: 'atkThem70' };
  if (/^cards? (?:that player has|they've|that player's) drawn this turn$/.test(s)) return { n: 'drawn70' };
  if (/^\{e\} you have$/.test(s)) return { n: 'pctr', kind: 'energy', w: YOU };
  if ((m = s.match(/^(.+? you control) named ~$/))) { const f = T.filt(m[1], env); return f ? { n: 'count', f: { ...f, x68: [...(f.x68 || []), { t: 'selfName69' }] } } : null; }
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function cond70(s, env) {
  let m;
  if (/^one or more players being attacked are poisoned$/.test(s)) return C('poisonAtk70');
  if (/^it isn't being declared as an attacker$/.test(s)) return C('notAtk70');
  if ((m = s.match(/^(an opponent controls .+?) and (you control .+)$/))) { const a = T.cond(m[1], env), b = a && T.cond(m[2], env); return b ? C('and', { a, b }) : null; }
  if (/^~ is in the command zone or on the battlefield$/.test(s)) return C('cmd70');
  if (/^you cast ~ during your main phase$/.test(s)) return C('castMain70');
  if ((m = s.match(/^you have (\w+) or more unspent mana$/)) && N(m[1])) return C('cmp', { a: { n: 'pool69' }, op: '>=', b: N(m[1]) });
  if ((m = s.match(/^an opponent was dealt combat damage by an? (.+?) this turn$/))) { const f = T.filt(m[1], env); return f ? C('plHitBy69', { f }) : null; }
  if ((m = s.match(/^that (?:token|artifact|creature|land|permanent|card) is (an? .+)$/))) return T.cond(`it is ${m[1]}`, env);
  if ((m = s.match(/^an? (.+?) spell is countered this way$/))) { const f = T.filt(m[1] + ' card', env); return f ? C('countered70', { f }) : null; }
  if (/^you controlled (?:an? )?(.+?) that was destroyed this way$|^a creature you controlled was destroyed this way$/.test(s)) return C('mineGone70');
  if ((m = s.match(/^x is (\d+) or more$/))) return C('cmp', { a: T.amount('x', env), op: '>=', b: +m[1] });
  return null;
}
/** @param {string} s @param {Env} env @returns {any[] | null} */
export function trigger70(s, env) {
  let m; const E = (/** @type {string} */ ev, x = {}) => [{ ev, ...x }];
  s = s.replace(/^(?:when|whenever) /, '');
  if (/^you cast an instant or sorcery spell that targets only a single creature$/.test(s)) return null;
  if ((m = s.match(/^another source you control deals exactly (\d+) damage to a permanent or player$/))) { const c = C('trigN69', { op: '=', n: +m[1] }); return [{ ev: 'dmg', f: { ctl: 'you', other: true, alts: [['source']] }, to: 'player', iff68: c }, { ev: 'dmg', f: { ctl: 'you', other: true, alts: [['source']] }, to: 'creature', iff68: c }, { ev: 'dmg', f: { ctl: 'you', other: true, alts: [['source']] }, to: 'pw', iff68: c }]; }
  if (/^you activate a ninjutsu ability$/.test(s)) return null;
  void E; void env; return null;
}
/** @param {string} s @param {Env} env @param {any[]} ops @param {string[]} ss @param {number} i @returns {any} */
export function rider70(s, env, ops, ss, i) {
  let m; const prev = ops[ops.length - 1]; if (!prev) return null; void ss; void i;
  const ctr = T.findOp(prev, ['counter70']);
  if (/\balso (?:discards?|draws?|gains?|loses?|gets?|mills?|creates?)\b/.test(s)) { const r = T.sentence(s.replace(/\balso /, ''), env, ops); if (r) return r; }
  if (prev.op === 'keep70' && !prev.act && (m = s.match(/^(destroy|exile|sacrifice) the rest$|^return all (.+?) not chosen this way to their owners' hands$/))) { prev.act = m[1] || 'hand'; if (m[2]) { const f = T.filt(m[2], env); if (!f) return null; prev.all = f; } return true; }
  if (ctr && /^if (?:that|the) spell is countered this way, exile it instead of putting it into its owner's graveyard$/.test(s)) { ctr.exile = true; return true; }
  if (ctr && (m = s.match(/^if an? (.+?) spell is countered this way, put that card onto the battlefield under your control instead of into its owner's graveyard$/))) { const f = T.filt(m[1].replace(/ or /, ' card or ') + ' card', env); if (!f) return null; ctr.take = f; return true; }
  if (/^you may choose new targets for (?:the copy|the copies|that copy)$/.test(s) && T.findOp(prev, ['copySp70'])) return true;
  if (/^you may choose new targets for (?:it|that spell|that spell or ability)$/.test(s)) return [{ op: 'newAim70' }];
  if (/^(?:then )?copy (?:that spell|it)$/.test(s) && !env.trig) return [{ op: 'copySp70', on: IT, n: 1 }];
  if ((m = s.match(/^if (.+?), it enters with (an|two|three) additional \+1\/\+1 counters? on it$/)) && prev.op === 'later') { const c = T.cond(m[1], env); if (!c) return null; prev.body.push({ op: 'if', c, then: [{ op: 'ctr', on: IT, kind: '+1/+1', n: T.num(m[2] === 'an' ? 'a' : m[2]), w: YOU }] }); return true; }
  if ((m = s.match(/^exile one of those cards and put the rest on the bottom of your library in a random order$/)) && prev.op === 'look') return [{ op: 'among', f: { alts: [['card']], card: true }, n: 1, up: false, to: 'exile' }, { op: 'rest68', to: 'bottom' }];
  if (prev.op === 'look' && !prev.take && (m = s.match(/^you may cast (an?|up to two|any number of) (.*?)spells? (with mana value .+? )?from among (?:them|those cards) without paying (?:its|their) mana costs?$/))) { const f = T.filt(`${m[2]}spell${m[3] ? ' ' + m[3].trim() : ''}`, env); return f ? [{ op: 'castAmong', f, n: m[1] === 'up to two' ? 2 : /any/.test(m[1]) ? 99 : 1 }] : null; }
  if (/^you may exile one of them from your graveyard$/.test(s)) return [{ op: 'among', f: { alts: [['card']], card: true }, n: 1, up: true, to: 'exile' }];
  if (/^(?:it|that card|that creature|the creature) gains "(.+)"$/.test(s) && (m = s.match(/"(.+)"/))) { const q = T.quoted(m[1]); return q ? [{ op: 'mod', on: IT, give: [q], dur: 'stay', good: 1 }] : null; }
  if ((m = s.match(/^if that token is (an? .+?), instead create two tokens that are copies of it$/)) && prev.op === 'token') { const c = T.cond(`it is ${m[1]}`, env); return c ? [{ op: 'if', c, then: [{ ...prev, copy: IT, n: 1 }] }] : null; }
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function clause70(s, env) {
  let m;
  if ((m = s.match(/^each player chooses an? (.+?) (?:they control|from among (?:the )?(.+?) they control)$/)) && !/graveyard|hand/.test(s)) { const f = T.filt(m[1], env); return f ? { op: 'keep70', f } : null; }
  if (/^the "legend rule" doesn't apply to permanents you control this turn$/.test(s)) return { op: 'legend70' };
  if ((m = s.match(/^(target .+?|~|it) can't be the target of spells or abilities your opponents control this turn$/))) return T.clause(`${m[1]} gains hexproof until end of turn`, env);
  if ((m = s.match(/^(any number of target (?:players|opponents)) each (.+)$/))) { const w = T.who(m[1], env, -1); if (!w) return null; const l = m[2].split(/ and (?=lose|discard|mill|draw|sacrifice)/).map(x => T.does(x, w, env)); return l.every(Boolean) ? l.flat() : null; }
  if ((m = s.match(/^(?:until end of turn, )?(~|it|target .+?) becomes an? ([a-z ]+?) with base power and toughness (\d+)\/(\d+)(?: and (?:gains|has) (.+?))?(?: until end of turn)?$/)) ) { const r = T.clause(`until end of turn, ${m[1]} becomes a ${m[3]}/${m[4]} ${m[2].replace(/ creature$/, '')} creature${m[5] ? ` with ${m[5]}` : ''}`, env), l = [r].flat(); if (/until end of turn/.test(s)) return r; const x = l.find((/** @type {any} */ e) => e?.op === 'mod' && e.become); if (!x) return null; x.dur = 'perm'; return r; }
  if ((m = s.match(/^(target .+?|it|~) becomes a creature in addition to its other types and has base power and (?:base )?toughness each equal to its mana value$/))) { const on = T.noun(m[1], env, 1); return on ? { op: 'body70', on } : null; }
  if ((m = s.match(/^(it|~) deals damage equal to (.+?) to the player or planeswalker it's attacking$/))) { const n = T.amount(m[2], env); return n == null ? null : { op: 'damage', from: m[1] === '~' ? SELF : IT, n, to: [], who: [{ k: 'def' }] }; }
  if ((m = s.match(/^you and (that opponent|target opponent) each gain control of all creatures the other controls until end of turn$/))) { const w = T.who(m[1], env, -1); return w ? { op: 'reins70', w } : null; }
  // spells as targets
  if ((m = s.match(/^counter (target .+?|up to one target .+?|that spell|the chosen spell|the spell|it) unless (?:its controller|that player) pays (?:(\{\d+\})|\{(\d+)\} for each (.+)|mana equal to (.+))$/))) {
    const on = T.noun(m[1], env, -1), per = m[4] ? T.count(m[4], env) : m[5] ? T.amount(m[5].replace(/^(?!the )/, 'the '), env) : null; if (!on || (!m[2] && per == null)) return null;
    return { op: 'counter70', on, pay: m[2] ? +m[2].slice(1, -1) : +(m[3] || 1) === 1 ? per : { n: 'mul', k: +m[3], a: per } };
  }
  if ((m = s.match(/^counter (target .+? spell(?: .+)?|up to one target .+? spell(?: .+)?|(?:up to one )?target spell(?: .+)?|the chosen spell|the spell|that spell)$/)) && !(/that spell$/.test(s) && env.trig) && !/ability/.test(m[1])) { const on = T.noun(m[1], env, -1); return on ? { op: 'counter70', on } : null; }
  if ((m = s.match(/^copy (target .+?)(?: (twice|three times))?$/)) && /spell/.test(m[1]) && !/ability/.test(m[1])) { const on = T.noun(m[1], env, 1); return on ? { op: 'copySp70', on, n: m[2] ? (m[2] === 'twice' ? 2 : 3) : 1 } : null; }
  if (/^you may choose new targets for target (.+? spell(?: .+)?|spell)$/.test(s) && (m = s.match(/for (target .+)$/))) { const on = T.noun(m[1], env, 0); return on ? [{ op: 'choose', on }, { op: 'newAim70' }] : null; }
  if ((m = s.match(/^choose ((?:up to one )?target .*spell(?: .+)?)$/)) && !/ability/.test(s)) { const on = T.noun(m[1], env, -1); return on ? { op: 'choose', on } : null; }
  if ((m = s.match(/^gain control of that spell(?: and you may choose new targets for it)?$/))) return [{ op: 'stealSp70', on: THAT }, ...(/choose/.test(s) ? [{ op: 'newAim70' }] : [])];
  if ((m = s.match(/^gain control of (target .+)$/)) && /spell/.test(m[1])) { const on = T.noun(m[1], env, -1); return on ? { op: 'stealSp70', on } : null; }
  if ((m = s.match(/^(target .+?|that spell|it) can't be countered(?: this turn)?$/))) { const on = T.noun(m[1], env, 1); return on ? { op: 'uncSp70', on } : null; }
  if ((m = s.match(/^(target .+?|it|that spell or permanent) becomes? (white|blue|black|red|green|colorless|the color of your choice)( until end of turn)?$/))) { const on = T.noun(m[1], env, 0); return on ? { op: 'color70', on, c: m[2], eot: !!m[3] } : null; }
  if ((m = s.match(/^exchange control of (target .+? spell) and (target .+)$/))) return null;
  // cards put from two zones
  if ((m = s.match(/^you may put (an? .+? cards?) from your hand (?:or|and\/or) graveyard onto the battlefield( tapped)?(?: with an? (.+?) counter on it)?$/))) { const f = T.filt(m[1].replace(/^an? /, ''), env); return f ? { op: 'putFrom70', f, tapped: !!m[2], ...(m[3] ? { ctr: m[3] } : {}) } : null; }
  if ((m = s.match(/^you may play (\w+) additional lands? this turn$/))) { const n = T.amount(m[1], env); return n == null ? null : { op: 'lands70', n }; }
  if ((m = s.match(/^return (?:an?|one) (.+? card) put into (?:a|your) graveyard this way to the battlefield( under your control)?( tapped)?$/))) { const f = T.filt(m[1], env); return f ? { op: 'backFrom70', f, mine: /into your graveyard/.test(s) } : null; }
  if ((m = s.match(/^return that card under your control(.*)$/))) return T.clause(`return that card to the battlefield under your control${m[1]}`, env);
  if ((m = s.match(/^return it to its owner's hand$/)) && false) return null;
  if ((m = s.match(/^each opponent can't block with more than one creature this (?:combat|turn)$/))) return { op: 'oneBlock70' };
  if ((m = s.match(/^for each (.+?) with power greater than that creature's base power, put a number of \+1\/\+1 counters on that creature equal to the difference$/))) { const f = T.filt(m[1], env); return f ? { op: 'ahau70', f } : null; }
  if (/^you may have (?:that player|target player) shuffle$/.test(s)) { const w = T.who(s.match(/have (.+) shuffle/)?.[1] || '', env, 0); return w ? { op: 'may', w: YOU, yes: [{ op: 'shuffle', w }] } : null; }
  if ((m = s.match(/^exile a card at random from each opponent's graveyard$/))) return { op: 'randGy70', w: { k: 'opps' } };
  if ((m = s.match(/^~ loses this ability and becomes an aura enchantment with enchant creature$/))) return { op: 'licid70' };
  if ((m = s.match(/^choose any target, then choose another target for each time ~ was kicked$/))) { const g = env.aims.length; return { op: 'choose', on: { k: 'slots', i: [0, 1, 2, 3, 4, 5].map(k => T.addAim(env, { any: true, grp: g, ...(k ? { up: true, kth70: k } : {}) }, -1)) } }; }
  if ((m = s.match(/^~ deals (x|\d+) damage to each of them$/)) && env.aims.length > 1 && env.aims.every((/** @type {any} */ a) => a.any)) return { op: 'damage', from: SELF, n: T.amount(m[1], env), to: [{ k: 'slots', i: env.aims.map((/** @type {any} */ _, /** @type {number} */ i) => i) }], who: [], each68: true };
  if ((m = s.match(/^you may attach (target .+?) to (target .+)$/)) || (m = s.match(/^attach (target .+?) to (target .+)$/))) { const a = T.noun(m[1], env, 1), b = a && T.noun(m[2], env, 1); return b ? { op: 'attach', a, b, ...(/^you may/.test(s) ? { may70: true } : {}) } : null; }
  return null;
}
/** @param {string} s @param {any} w @param {Env} env @returns {any} */
export function does70(s, w, env) {
  let m;
  if ((m = s.match(/^get a number of ([a-z]+) counters equal to (.+)$/))) { const n = T.amount(m[2], env); return n == null ? null : { op: 'pctr', w, kind: m[1], n, pol: -1 }; }
  if ((m = s.match(/^sacrifice half the (.+?) they control of their choice,? rounded (up|down)$/))) return T.does(`sacrifice half the ${m[1]} they control, rounded ${m[2]}`, w, env);
  if ((m = s.match(/^(discard|draw|mill) cards equal to (.+)$/))) { const n = T.amount(m[2].replace(/^its /, "the sacrificed creature's "), env); return n == null ? null : { op: m[1], w, n, ...(m[1] === 'discard' ? { rand: false } : {}), pol: m[1] === 'draw' ? 1 : -1 }; }
  if ((m = s.match(/^gain twice x life$/))) return { op: 'gain', w, n: { n: 'mul', k: 2, a: T.amount('x', env) }, pol: 1 };
  return null;
}
/** @param {any} on @param {string} s @param {Env} env @returns {any} */
export function acts70(on, s, env) { void on; void s; void env; return null; }
/** one more part of "gets …, gains … and …" @param {any} op @param {string} q @param {Env} env @param {string[]} qs @returns {any} */
export function pred70(op, q, env, qs) {
  void env; void qs;
  // "gains trample, annihilator 2, and haste": keywords and abilities with a number together
  const m = q.replace(/protection from instant spells and from sorcery spells/, 'protection from instants or sorceries').match(/^(?:gains?|has|have) (.+)$/); if (!m || /"/.test(q)) return null;
  const l = m[1].split(/,? and |, /).map(x => x.trim()), kw = [], gv = [];
  for (const x of l) { const p = x.match(/^protection from (.+)$/); if (p) { const f = protOf(p[1]); if (!f) return null; (op.prot70 ||= []).push(f); continue; } if (T.KW67.includes(x)) { kw.push(x); continue; } const g = give(x); if (!g) return null; gv.push(g); }
  if (!gv.length && !op.prot70) return null;
  if (kw.length) op.kw = [...(op.kw || []), ...kw]; if (gv.length) op.give = [...(op.give || []), ...gv]; return { good: 1 };
}
/** what a protection covers, as a filter of sources @param {string} t @returns {any} */
function protOf(t) {
  let m;
  if (/^the chosen color$/.test(t)) return { alts: [['source']], chosen: 'color' };
  if ((m = t.match(/^(white|blue|black|red|green)$/))) return { alts: [[m[1], 'source']] };
  if (/^each of your opponents$/.test(t)) return { alts: [['source']], ctl: 'opp' };
  if ((m = t.match(/^mana value (\d+) or (less|greater)$/))) return { alts: [['source']], cmp: [{ s: 'mana value', op: m[2] === 'less' ? '<=' : '>=', v: +m[1] }] };
  if (/^ring-bearers$/.test(t)) return { alts: [['source']], x68: [{ t: 'ringB70' }] };
  if (/^creatures your opponents control$/.test(t)) return { alts: [['creature']], ctl: 'opp' };
  if (/^instants or sorceries$/.test(t)) return { alts: [['instant'], ['sorcery']] };
  return null;
}
/** @param {string} s @param {any} type @returns {any} */
export function static70(s, type) {
  let m; const env = T.newEnv(), one = (/** @type {any} */ x) => ({ statics: [x] });
  const both = (/** @type {string[]} */ l) => { const r = l.map(x => T.statics(x, type)); return r.every(x => x?.statics) ? { statics: r.flatMap(x => x.statics) } : null; };
  if ((m = s.match(/^((?:equipped|enchanted) creature) has ([a-z, ]+?) and (can't be blocked)$/))) return both([`${m[1]} has ${m[2]}`, `${m[1]} ${m[3]}`]);
  if ((m = s.match(/^(.+?)\. this effect doesn't remove (?:~|this aura)$/))) return T.statics(m[1], type);
  if ((m = s.match(/^~ and enchanted creature each get \+x\/\+x, where x is (.+)$/))) return both([`~ gets +x/+x, where x is ${m[1]}`, `enchanted creature gets +x/+x, where x is ${m[1]}`]);
  if ((m = s.match(/^(creature|artifact|enchantment|land|planeswalker) cards you own that aren't on the battlefield have flash$/))) return T.statics(`you may cast ${m[1]} spells as though they had flash`, type);
  if (/^if an opponent would draw two or more cards, instead you and that player each draw a card$/.test(s)) return one({ s: 'alms70' });
  if ((m = s.match(/^((?:during your turn|as long as .+?), )?~ and (other )?(.+? you control) (?:each )?(have|has|gets?) (.+)$/))) { const pre = m[1] || '', get = /get/.test(m[4]); return both([`${pre}~ ${get ? 'gets' : 'has'} ${m[5]}`, `${pre}${m[2] || ''}${m[3]} ${get ? 'get' : 'have'} ${m[5]}`]); }
  if ((m = s.match(/^(as long as .+?), ~ (gets? .+?|has .+?) and ((?:other )?(?:creatures|permanents|lands|artifacts) you control (?:have|get) .+)$/))) return both([`${m[1]}, ~ ${m[2]}`, `${m[1]}, ${m[3]}`]);
  if ((m = s.match(/^(each creature you control) has ((?:[a-z ]+ if it's (?:white|blue|black|red|green),? ?(?:and )?)+)$/))) { const l = m[2].split(/,? and |, /).map(x => x.trim().match(/^([a-z ]+) if it's ([a-z]+)$/)); if (l.some(x => !x)) return null; return both(l.map(x => `${/** @type {any} */ (x)[2]} creatures you control have ${/** @type {any} */ (x)[1]}`)); }
  if ((m = s.match(/^(.+?) have base power and toughness (\d+)\/(\d+) and are (.+?) in addition to their other types$/))) return both([`${m[1]} have base power and toughness ${m[2]}/${m[3]}`, `${m[1]} are ${m[4]} in addition to their other types`]);
  if ((m = s.match(/^(enchanted creature|equipped creature|~|.+? you control) (?:has|have) base power and toughness x\/x, where x is (.+)$/))) { const on = m[1] === '~' ? SELF : T.group(m[1], env), a = T.amount(m[2], env); return on && a != null ? one({ s: 'base68', on, p: a, t: a }) : null; }
  if ((m = s.match(/^~ and enchanted creature each get (\+\d+\/\+\d+) for each (.+?)(?: and (\+\d+\/\+\d+) for each (.+))?$/))) { const l = [[m[1], m[2]], ...(m[3] ? [[m[3], m[4]]] : [])]; return both(l.flatMap(([a, b]) => [`~ gets ${a} for each ${b}`, `enchanted creature gets ${a} for each ${b}`])); }
  if ((m = s.match(/^(enchanted creature is|equipped creature is|creatures .+? are) goaded$/))) { const on = T.group(m[1].replace(/ (?:is|are)$/, ''), env); return on ? one({ s: 'goad70', on }) : null; }
  if ((m = s.match(/^if (~|equipped creature|enchanted creature) would deal (combat )?damage, it deals (double|triple) that damage instead$/))) return T.statics(`if ${m[1]} would deal ${m[2] || ''}damage to a permanent or player, it deals ${m[3]} that damage instead`, type);
  if ((m = s.match(/^if (.+?) would deal (combat )?damage to (.+?), it deals that much damage plus an amount of damage equal to (.+?) instead$/))) { const r = T.statics(`if ${m[1]} would deal ${m[2] || ''}damage to ${m[3]}, it deals that much damage plus 1 instead`, type), a = T.amount(m[4], env); return r?.statics && a != null ? { statics: r.statics.map((/** @type {any} */ x) => ({ ...x, plus: a })) } : null; }
  if ((m = s.match(/^if damage would be dealt to ~, prevent that damage and put that many \+1\/\+1 counters on (?:him|her|it|~)$/))) return one({ s: 'prevCtr70' });
  if ((m = s.match(/^once during each of your turns, you may cast an? (.+? spell) from your graveyard$/))) { const f = T.filt(m[1], env); return f ? one({ s: 'gyOnce70', f }) : null; }
  if ((m = s.match(/^you may play (.+?) from your graveyard$/)) && !/lands|cards|~/.test(m[1])) { const f = T.filt(m[1], env); return f ? one({ s: 'gyLand70', f }) : null; }
  if (/^spells and abilities your opponents control can't cause you to sacrifice permanents$/.test(s)) return one({ s: 'noSac70' });
  if (/^plotting cards from your hand costs \{(\d+)\} less$/.test(s)) return one({ s: 'plotLess70', n: +/** @type {any} */ (s.match(/\d+/))[0] });
  if (/^~ can't be copied$/.test(s)) return one({ s: 'noCopy70' });
  if ((m = s.match(/^counters can't be put on (.+)$/))) { const l = m[1].split(/,? or |, /).map(x => T.filt(x, env)); return l.every(Boolean) ? one({ s: 'noCtrs69', on: { k: 'all', f: { alts: l.flatMap(x => x.alts) } }, kind: '*' }) : null; }
  if ((m = s.match(/^each other (.+? you control) enters with an additional \+1\/\+1 counter on it$/))) { const f = T.filt('other ' + m[1], env); return f ? one({ s: 'moreIn70', f }) : null; }
  if ((m = s.match(/^protection from (.+)$/)) || (m = s.match(/^(?:you have protection from each of your opponents)()$/))) { if (/^you/.test(s)) return one({ s: 'youProt70' }); const f = protOf(m[1]); return f ? one({ s: 'mod', on: SELF, prot70: [f] }) : null; }
  return null;
}
/** @param {string} s @param {any} type @returns {any} */
export function line70(s, type) {
  let m; const cut = (/** @type {string} */ x) => T.line(x, type);
  // "Any player may activate this ability", "… but only during their turn"
  if (/any player may activate this ability/.test(s)) { if (/~'s controller/.test(s)) { const r = line70(s.replace(/~'s controller/g, 'that player'), type); return r && JSON.parse(JSON.stringify(r).replace(/\{"k":"that"\}/g, '{"k":"srcCtl70"}')); } }
  if ((m = s.match(/^(.+?:.+?\.) any player may activate this ability( but only (.+?))?\.?$/))) { const r = cut(m[1] + (m[3] ? ` activate only ${m[3].replace('their turn', 'your turn').replace('they', 'you')}.` : '')); return r?.abilities ? { abilities: r.abilities.map((/** @type {any} */ a) => ({ ...a, any70: true })) } : null; }
  if ((m = s.match(/^mobilize x, where x is (.+?)\.?$/))) return cut(`whenever ~ attacks, create x tapped and attacking 1/1 red warrior creature tokens, where x is ${m[1]}. sacrifice them at the beginning of the next end step.`);
  // Kozilek, the Great Distortion: the card discarded has the mana value of the spell it counters
  if (/^discard a card with the mana value of the spell: counter target spell\.?$/.test(s)) { const r = cut('discard a card: counter target spell.'); const ab = r?.abilities?.[0], a = ab?.effects.find((/** @type {any} */ e) => e.k === 'aim67'); if (!a?.a.sp) return null; a.a = { ...a.a, sp: { ...a.a.sp, hand70: true } }; ab.costs = { ...ab.costs, discard: { ...ab.costs.discard, mv70: true } }; ab.answer70 = true; return r; }
  if ((m = s.match(/^equip—(.+?)\.?$/))) return cut(`${m[1]}: attach ~ to target creature you control. activate only as a sorcery.`);
  if ((m = s.match(/^((?:\{[^}]+\})+: )put ~ onto the battlefield from the command zone\.?$/))) return { abilities: [{ cost: m[1].slice(0, -2).toUpperCase(), tap: false, sorcery: false, sacSelf: false, life: 0, discard: 0, minRules: 70, cmd70: true, text: 'put ~ onto the battlefield from the command zone', effects: [{ k: 'do67', since: 67, ops: [{ op: 'fromCmd70' }], text: 'put it onto the battlefield from the command zone' }] }] };
  // licids: the way back is a payment of the player who made it an Aura
  if ((m = s.match(/^((?:\{[^}]+\})+), \{t\}: ~ loses this ability and becomes an aura enchantment with enchant creature\. attach it to target creature\. you may pay ((?:\{[^}]+\})+) to end this effect\.?$/))) return { abilities: [{ cost: m[1].toUpperCase(), tap: true, sorcery: false, sacSelf: false, life: 0, discard: 0, minRules: 70, text: s, effects: [{ k: 'aim67', since: 67, tg: true, i: 0, a: { f: { alts: [['creature']], other: true }, pol: /gets \+|has |gains /.test('') ? 1 : 0 }, text: 'attach it to target creature' }, { k: 'do67', since: 67, ops: [{ op: 'licid70', on: { k: 'slot', i: 0 }, back: m[2].toUpperCase() }], text: 'attach it to target creature' }] }] };
  // a keyword line that mixes plain keywords with one that has a number
  if (/^[a-z0-9 ,'-]+$/.test(s) && /,/.test(s) && /\d/.test(s)) { const l = s.replace(/\.$/, '').split(/, ?/).map(x => x.trim()), kws = [], w = []; for (const x of l) { if (T.KW67.includes(x)) { kws.push(x); continue; } const g = give(x); if (!g) return null; w.push(...g.w67); } return w.length ? { kws, watch: w } : null; }
  return null;
}
