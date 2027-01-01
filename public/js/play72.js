// Plays the words reader72.js adds (rules 72): play71.js asks here for what it does not know itself. Loyalty and equip
// abilities at instant speed, die-roll tables, extra dice and coins, more energy, triggers that happen again, spells from the
// top of the library, flood counters.
import { fits67, cond, num, statics67, addCounters67 } from './play67.js';
import { effects67, setV, T } from './reader67.js';
import { CREATURE_TYPES } from './subtypes67.js';
import { parseCost } from './basics.js';
import * as P73 from './play73.js';

const onBf = (/** @type {any} */ o) => o?.zone === 'battlefield';
const all = (/** @type {any} */ g) => g.alive().flatMap((/** @type {any} */ q) => q.battlefield);
const has = (/** @type {any} */ g, /** @type {string} */ kind) => statics67(g).filter(({ s, x }) => x.s === kind && !g.abilitiesOff(s) && (!x.cond || cond(g, g.players[s.controller], s, x.cond)));
const mine = (/** @type {any} */ g, /** @type {string} */ kind, /** @type {any} */ p) => has(g, kind).filter(({ s }) => s.controller === p.idx);
const main = (/** @type {any} */ g, /** @type {any} */ p) => g.active === p.idx && (g.phase === 'main1' || g.phase === 'main2') && !g.stack.length;
/** the counters on a permanent, of every kind @param {any} o @returns {number} */
export const allCtrs = o => Math.abs(o.counters || 0) + (o.fx.type.planeswalker ? o.loyalty || 0 : 0) + (o.timeCounters || 0) + (o.fx.saga ? o.lore || 0 : 0) + Object.values(o.named || {}).reduce((/** @type {number} */ s, /** @type {any} */ v) => s + Math.max(0, Number(v) || 0), 0);

/** @param {any} g @param {any} p @param {any} src @param {any} o @param {any} t @param {any} R @returns {boolean} */
export function fits72(g, p, src, o, t, R) {
  void p; void src; void R;
  switch (t.t) {
    case 'flooded72': return (o.named?.flood || 0) > 0;
    case 'fightMe72': return !!src && ((o.blockedBy || []).includes(src) || (src.blockedBy || []).includes(o));
    case 'oneName72': return !p.battlefield.some((/** @type {any} */ x) => x !== o && x.card.name === o.card.name);
    case 'new72': return o.enteredTurn === g.turn;
    case 'thick72': { const pw = onBf(o) ? g.power(o) : Number(o.card.power) || 0, to = onBf(o) ? g.toughness(o) : Number(o.card.toughness) || 0; return to > pw; }
    default: return P73.fits73(g, p, src, o, t, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} w @param {any} R @returns {any[]} */
export function players72(g, p, src, w, R) { void g; void p; void src; void w; void R; return []; }
/** @param {any} g @param {any} p @param {any} src @param {any} a @param {any} R @returns {number} */
export function num72(g, p, src, a, R) {
  switch (a.n) {
    case 'max72': return Math.max(num(g, p, src, a.a, R), num(g, p, src, a.b, R));
    case 'lostPl72': return g.players.filter((/** @type {any} */ q) => q.lost).length;
    case 'lifeGap72': return Math.max(0, (g.startLife || 20) - p.life);
    case 'cmdMv72': return Math.max(0, ...[...p.battlefield, ...p.command].filter((/** @type {any} */ o) => o.isCommander).map((/** @type {any} */ o) => o.card.cmc || 0));
    default: return P73.num73(g, p, src, a, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} c @param {any} R @param {(no: any) => any} one @returns {boolean} */
export function cond72(g, p, src, c, R, one) {
  void one; void src;
  switch (c.t) {
    // (rules 75: the number rolled itself; before, a row that lost 3 life made the row for 3 happen too)
    case 'roll72': { const n = g.rules >= 75 ? R?.roll75 ?? R?.n : R?.n; return n >= c.lo && n <= c.hi; }
    case 'ctrs72': return p.battlefield.filter((/** @type {any} */ o) => fits67(g, p, src, o, c.f, R)).reduce((/** @type {number} */ s, /** @type {any} */ o) => s + allCtrs(o), 0) >= c.n;
    case 'delirium72': return new Set(p.graveyard.flatMap((/** @type {any} */ o) => ['artifact', 'battle', 'creature', 'enchantment', 'instant', 'land', 'planeswalker', 'sorcery'].filter(k => o.fx.type[k]))).size >= 4;
    case 'life72': { const d = p.life - (g.startLife || 20) - c.by; return c.op === '<' ? d < 0 : c.op === '>' ? d > 0 : d >= 0; }
    case 'atkStep72': { const l = all(g).filter((/** @type {any} */ o) => o.attacking != null); return g.phase === 'combat' && l.length > 0 && !l.some((/** @type {any} */ o) => o.blocked); }
    case 'spellKw72': { const o = R?.trig?.o; return !!o && (o.fx.kw.has(c.kw) || !!o.fx[c.kw]); }
    default: return P73.cond73(g, p, src, c, R, one);
  }
}
/** @param {any} g @param {any} w @param {any} s @param {any} q @param {any} info @param {string} ev @param {any} h @returns {any[]} */
export function match72(g, w, s, q, info, ev, h) {
  void ev; void s;
  switch (w.ev) {
    case 'final72': case 'foretold72': case 'ninja72': case 'untapStep72': return info.p === q.idx ? h.T() : [];
    case 'fought72': return h.obj(info.o) ? h.T() : [];
    case 'milled72': return (info.os || []).filter((/** @type {any} */ o) => !o.fx.type.land && o.owner !== q.idx && g.opponents(q).some((/** @type {any} */ x) => x.idx === o.owner)).map((/** @type {any} */ o) => ({ o, p: o.owner, n: 1 }));
    default: return P73.match73(g, w, s, q, info, ev, h);
  }
}
/** @param {any} g @param {string} ev @param {any} info */
export function marks72(g, ev, info) {
  if (g.rules >= 73) P73.marks73(g, ev, info);
  if (ev === 'damaged' && info.o) {
    const o = info.o, x = o.fx.type.creature ? Math.min(info.n, o.damage - g.toughness(o)) : o.fx.type.planeswalker ? Math.min(info.n, -(o.loyalty || 0)) : 0;
    o.excess72 = x > 0 ? { turn: g.turn, n: x, combat: !!info.combat } : null;
    if (x > 0) for (const q of g.opponents(g.players[o.controller])) q.excess72 = g.turn;
  }
  if (ev === 'counterPut' && info.by != null && info.o?.fx.type.creature && info.o.controller === info.by) { const q = g.players[info.by]; q.put72 = { turn: g.turn, n: (q.put72?.turn === g.turn ? q.put72.n : 0) + (info.n || 0) }; }
  if (ev === 'gainLife') { const q = g.players[info.p]; if (q) q.gained72 = { turn: g.turn, n: (q.gained72?.turn === g.turn ? q.gained72.n : 0) + (info.n || 0) }; }
  if (ev === 'playerDamaged50' && info.combat && info.o?.card.name === 'Gollum, Obsessed Stalker') g.players[info.target].gollum72 = true;
  if (ev === 'leaveBf' && info.o) info.o.eqs72 = all(g).filter((/** @type {any} */ e) => e.fx.type.equipment && (e.attachedTo === info.o || e.lastAtt72 === info.o.iid)).map((/** @type {any} */ e) => e.iid);
  if (ev === 'leaveBf' && info.o?.doom72) { info.o.doom72 = false; if (info.to === 'graveyard') { const q = g.players[info.o.owner]; if (!q.lost) g.lose(q, 'The Deck of Many Things', '104.3e'); } }
  if (ev === 'youAttack') { const q = g.players[info.p]; if (q) { q.atkTurn72 = g.turn; const t = q.turnsTaken67 || 0; q.atk72 = { t, l: [...(q.atk72?.t === t ? q.atk72.l : []), ...(info.os || []).map((/** @type {any} */ o) => o.attacking)] }; } }
  if (ev === 'anyCast' && info.o) {
    const p = g.players[info.p];
    if (info.from === 'library' || info.o.castFrom === 'library') {
      const l = mine(g, 'top72', p).filter(({ s, x }) => fits67(g, p, s, info.o, { ...x.f, ctl: null })), one = l.every(({ x }) => x.once) ? l.find(({ s }) => s.top72 !== g.turn) : null;
      if (one) one.s.top72 = g.turn; if (l.some(({ x }) => x.haste) && info.o.fx.type.creature) info.o.haste72 = g.turn;
    }
    if (p?.nextIn72?.turn === g.turn && fits67(g, p, info.o, info.o, p.nextIn72.f)) { if (p.nextIn72.sun) info.o.fx = { ...info.o.fx, sunburst37: (Number(info.o.fx.sunburst37) || 0) + 1 }; else info.o.moreIn72 = p.nextIn72; p.nextIn72 = null; }
  }
  if (ev === 'discard' && info.o?.zone === 'graveyard' && info.o.fx.type.land && (info.o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'mayhem72')) info.o.mayPlay = { p: info.p, until: g.turn };
}

/** a sentence run now by a card with words of its own (single72.js) @type {Map<string, any[]>} */
const SAID = new Map();
/** @param {string} t @returns {any[]} its actions, read once */
export function said72(t) { let l = SAID.get(t); if (!l) { const was = setV(72); try { l = (effects67(t) || []).flatMap((/** @type {any} */ e) => e.ops || []); } finally { setV(was); } if (!l.length) throw new Error(`not read: ${t}`); SAID.set(t, l); } return l; }
/** @param {string} t the effects of an ability with targets, read once */
const eff72 = t => { let l = SAID.get('e:' + t); if (!l) { const was = setV(72); try { l = effects67(t) || []; } finally { setV(was); } SAID.set('e:' + t, l); } return l; };

/** a hidden rule for the rest of the game, not shown as an emblem ("for as long as it has a flood counter") @param {any} g @param {any} src @param {any} x */
export function rule72(g, src, x) { const key = JSON.stringify(x); if (g.perm72?.some((/** @type {any} */ y) => y.key === key)) return; (g.perm72 ||= []).push({ key, s: { iid: -72 - (g.perm72?.length || 0), zone: 'emblem68', controller: src.controller, owner: src.owner, card: src.card, fx: { type: {}, subtypes: [], kw: new Set(), abilities: [], st67: [x] }, ts: ++g.tsN }, x }); g._st67 = null; }

/** @param {any} g @param {any} R @param {any} op @param {any} h the tools of play67.js one67 @returns {Promise<any>} */
export async function one72(g, R, op, h) {
  const { p, src } = R, { S, objs, note, pick } = h;
  switch (op.op) {
    case 'bareOpps72': {
      for (const q of g.opponents(p)) for (const o of q.battlefield) { o.stripped = { turn: g.turn, kws: [...(o.stripped?.turn === g.turn ? o.stripped.kws : []), 'hexproof', 'indestructible', 'shroud', 'ward'] }; o.bare72 = g.turn; }
      g.log(`${S}: the opponents' permanents lose hexproof, indestructible, protection, shroud and ward`, { kind: 'minor' }); return true;
    }
    case 'types72': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) { if (op.all) o.subTurn64 = { turn: g.turn, subs: [...CREATURE_TYPES] }; else { o.subTurn64 = null; o.fx = { ...o.fx, subtypes: o.fx.subtypes.filter((/** @type {string} */ x) => !CREATURE_TYPES.has(x)), kw: new Set([...o.fx.kw].filter(x => x !== 'changeling')) }; o.crewed = true; g._st67 = null; } } note(g, R, l); return l.length > 0; }
    case 'flood72': {
      rule72(g, src, { s: 'types', on: { k: 'all', f: { alts: [['land']], x68: [{ t: 'flooded72' }] } }, words: ['island'] }); return true;
    }
    case 'even72': {
      const l = op.i.map((/** @type {number} */ i) => R.aim(i)).filter((/** @type {any} */ y) => y && !y.none && (onBf(y.obj) || y.player != null)), n = l.length ? Math.floor((R.x ?? R.ctx?.x ?? src.castX ?? 0) / l.length) : 0; if (n <= 0) return false;
      g.together(() => { for (const y of l) if (y.obj) g.damageObj(y.obj, n, src); else g.damagePlayer(g.players[y.player], n, src, false); }); g.log(`${S} deals ${n} damage to each of ${l.length} target${l.length === 1 ? '' : 's'}`, { kind: 'damage' }); return true;
    }
    case 'devour72': {
      const l = p.battlefield.filter((/** @type {any} */ o) => o !== src && (op.w === 'food' ? o.fx.subtypes.includes('food') : o.fx.type[op.w]));
      const c = await pick(g, p, l, 0, p.agent.chooseCardsAsync ? 99 : op.w === 'land' ? 0 : l.filter((/** @type {any} */ o) => o.token).length, `${S}: sacrifice any number (devour ${op.n})`, 1);
      for (const o of c) g.sacrifice(p, o, ' (devoured)'); src.eaten78 = c; if (c.length && onBf(src)) addCounters67(g, src, '+1/+1', op.n * c.length, p); if (c.length) g.log(`${S} devours ${c.length}`, { kind: 'minor', rule: '702.82a' }); return c.length > 0;
    }
    default: return P73.one73(g, R, op, h);
  }
}

// ---------- rules other modules ask about
/** kept up to date whenever the state is checked @param {any} g */
export function state72(g) {
  if (g.rules >= 73) P73.state73(g);
  const kinds = new Set(); for (const { x } of statics67(g)) kinds.add(x.s);
  { const p = g.players[g.active]; if (p) { for (const o of p.graveyard) for (const x of o.fx.st67 || []) if (x.s === 'gySelf72' && (!o.mayPlay || o.mayPlay.until < g.turn) && cond(g, p, o, x.c)) o.mayPlay = { p: p.idx, until: g.turn, castOnly: true, self72: x }; for (const o of p.graveyard) if (o.mayPlay?.self72 && !cond(g, p, o, o.mayPlay.self72.c)) o.mayPlay = null; } }
  if (kinds.has('gyAll72')) for (const { s } of has(g, 'gyAll72')) if (g.active === s.controller) for (const o of g.players[s.controller].graveyard) if ((!o.mayPlay || o.mayPlay.until < g.turn) && !o.fx.type.instant && !o.fx.type.sorcery) o.mayPlay = { p: s.controller, until: g.turn, castOnly: !o.fx.type.land };
  const np = kinds.has('noPay72') && has(g, 'noPay72').length > 0; if (np || g.noPay72) { g.noPay72 = np; for (const q of g.players) q.noPayLife72 = np; }
  // (what lasts until a player's next turn, or as long as a permanent stays)
  const at = (/** @type {any} */ x) => { const o = g.objects.get(x.iid); return onBf(o) && o.ts === x.ts ? o : null; }, over = (/** @type {any} */ x) => g.players[x.by].lost || (g.players[x.by].turnsTaken67 || 0) >= x.n;
  if (g.mute72?.length) { for (const x of g.mute72) { const o = at(x); if (o && x.small && x.was === undefined) { x.was = o.set50 || null; o.set50 = { p: 2, t: 2, ts: ++g.tsN }; } if (o && over(x) && x.small) o.set50 = x.was; } const n = g.mute72.length; g.mute72 = g.mute72.filter((/** @type {any} */ x) => at(x) && !over(x)); if (g.mute72.length !== n) { g.tsN++; g._st67 = null; } }
  if (g.anim72?.length) g.anim72 = g.anim72.filter((/** @type {any} */ x) => { const o = at(x); if (!o) return false; if (!over(x)) return true; o.set50 = x.was.set50; o.fx = x.was.fx; g._st67 = null; return false; });
  if (g.gold72?.length) g.gold72 = g.gold72.filter((/** @type {any} */ x) => { const o = at(x), s = g.objects.get(x.by); if (!o) return false; if (onBf(s) && s.ts === x.byTs) return true; o.fx = x.was; g.tsN++; g._st67 = null; return false; });
  for (const o of all(g)) if (o.fx.w67?.some((/** @type {any} */ w) => w.w.ev === 'lostCtl72')) {
    if (o.ctl72?.ts === o.ts && o.ctl72.p !== o.controller && !g.players[o.ctl72.p].lost) for (const w of o.fx.w67) if (w.w.ev === 'lostCtl72') g.queue.push({ o, effects: w.effects, label: 'lost control', p: g.players[o.ctl72.p], w, trig: { o, p: o.controller } });
    o.ctl72 = { ts: o.ts, p: o.controller };
  }
}
/** the abilities a permanent has only now: loyalty abilities and equip any time you could cast an instant (Teferi, Forge Anew)
 * @type {WeakMap<any, any[]>} */
const FAST = new WeakMap(), /** @type {Map<string, any>} */ EQ = new Map();
/** @param {any} g @param {any} o @returns {any[]} */
export function fast72(g, o) {
  if (onBf(o) && o.fx.st67?.length) { const k = o.fx.st67.find((/** @type {any} */ x) => x.s === 'snoop72'); if (k) { const t = g.players[o.controller].library.at(-1); return t && (t.fx.subtypes.includes(k.w) || t.fx.kw.has('changeling')) ? (t.fx.abilities || []).filter((/** @type {any} */ a) => !a.levelTo) : []; } }
  if (!onBf(o) || !(o.fx.type.planeswalker || o.fx.equip)) return [];
  const st = statics67(g); if (!st.some(({ x }) => x.s === 'loyFast72' || x.s === 'equipFast72')) return [];
  const p = g.players[o.controller]; if (main(g, p)) return [];
  if (o.fx.type.planeswalker && o.fx.pw?.length && mine(g, 'loyFast72', p).some(({ s, x }) => (x.self ? s === o : true) && (!x.fresh || o.enteredTurn === g.turn))) {
    let l = FAST.get(o.fx.pw); if (!l) FAST.set(o.fx.pw, l = o.fx.pw.filter((/** @type {any} */ a) => !a.x68).map((/** @type {any} */ a) => ({ cost: '', tap: false, sorcery: false, text: `${a.cost > 0 ? '+' : ''}${a.cost}: ${a.text}`, effects: a.effects, costs: {}, minRules: 72, loy72: a.cost }))); return l;
  }
  if (o.fx.equip && !o.fx.reconfigure && g.active === p.idx && mine(g, 'equipFast72', p).length) {
    const c = g.equipCost(p, o, null), k = `{${c.generic}}${c.pips.map((/** @type {string[]} */ y) => `{${y.join('/')}}`).join('')}`; let a = EQ.get(k);
    if (!a) EQ.set(k, a = { cost: k, tap: false, sorcery: false, text: `Equip ${k}`, effects: eff72('attach ~ to target creature you control.'), costs: {}, minRules: 72, equip67: true, eq72: true }); return [a];
  }
  return [];
}
/** may a loyalty ability be used now (once each turn, enough loyalty)? @param {any} g @param {any} o @param {any} ab */
export const loyOk72 = (g, o, ab) => o.loyTurn72 !== g.turn && !(g.active === o.controller && o.usedPW) && !g.loyaltyLocked() && (o.loyalty || 0) + ab.loy72 >= 0;
/** after an ability's costs are paid @param {any} g @param {any} p @param {any} o @param {any} ab */
export function paidAb72(g, p, o, ab) {
  if (ab.loy72 != null) { o.loyalty += ab.loy72 > 0 ? g.moreCounters(o, ab.loy72, 'loyalty', 'cost', p.idx) : ab.loy72; o.loyTurn72 = g.turn; if (g.active === p.idx) o.usedPW = true; g.fire('loyalty68', { o, p: p.idx }); }
  if (ab.eq72 && freeEquip72(g, p)) p.eqFree72 = g.turn;
  for (const { s, x } of mine(g, 'abLess72', p)) if (x.first && fits67(g, p, s, o, x.f)) s.used72 = g.turn;
}
/** the first equip each turn is free (Forge Anew) @param {any} g @param {any} p */
export const freeEquip72 = (g, p) => p.eqFree72 !== g.turn && p.freeEquip50 !== g.turn && g.active === p.idx && mine(g, 'equipFree72', p).length > 0;
/** equip costs from other cards: equip {1} for all (Astor), or for some creatures @param {any} g @param {any} p @param {any} eq @param {any} target @param {any} c */
export function equip72(g, p, eq, target, c) {
  const l = mine(g, 'equipAll72', p).map(({ x }) => x.cost); for (const x of eq.fx.st67 || []) if (x.s === 'equipFor72' && (target ? [target] : p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && o !== eq)).some((/** @type {any} */ t) => fits67(g, p, eq, t, x.f))) l.push(x.cost);
  if (g.rules >= 73) { const n = P73.equipOther73(g, p, eq); if (n) c = { ...c, generic: Math.max(0, c.generic - n) }; }
  if (eq.eqLess72) c = { ...c, generic: Math.max(0, c.generic - eq.eqLess72) };
  const size = (/** @type {any} */ k) => k.generic + k.pips.length; return [c, ...l.map(parseCost)].sort((a, b) => size(a) - size(b))[0];
}
/** what an activated ability costs less @param {any} g @param {any} p @param {any} o @param {any} ab @param {any} c changed in place */
export function abMod72(g, p, o, ab, c) {
  if (ab.effects?.some((/** @type {any} */ e) => e.k === 'addMana')) return;
  for (const { s, x } of mine(g, 'abLess72', p)) {
    if (!fits67(g, p, s, o, x.f) || (x.first && s.used72 === g.turn)) continue;
    const n = x.by === 'power' ? Math.max(0, g.power(s)) : x.n, was = c.generic + c.pips.length; c.generic = Math.max(0, c.generic - n);
    if (x.by && was > 0 && c.generic + c.pips.length < 1) c.generic = 1;
  }
}
/** life and creatures (or nonland permanents) can't be paid (Angel of Jubilation, Yasharn) @param {any} g @param {any} p @param {any} o @param {any} c */
export function noPay72(g, p, o, c) {
  if (!g.noPay72) return false; void p; const l = has(g, 'noPay72'); if (!l.length) return false;
  if (c.life > 0) return true;
  const bad = (/** @type {any} */ y) => l.some(({ x }) => (x.w === 'creature' ? y.fx.type.creature : !y.fx.type.land));
  if (c.sacSelf && o && onBf(o) && bad(o)) return true;
  if (c.sac) { const pool = g.costPools(p, o, c).sac.filter((/** @type {any} */ y) => !bad(y)); return pool.length < (Number(c.sac.n) || 1); }
  return false;
}
/** as though it had flash @param {any} g @param {any} p @param {any} o */
export const flash72 = (g, p, o) => has(g, 'flashAll72').some(({ s, x }) => fits67(g, g.players[s.controller], s, o, { ...x.f, ctl: null })) || (o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'flashAim72' && all(g).some((/** @type {any} */ t) => fits67(g, p, o, t, x.f)));
/** cast with that flash, only those are targets @param {any} g @param {any} p @param {any} o the target @param {any} src */
export const aimOk72 = (g, p, o, src) => { const l = src?.zone !== 'stack' && src?.zone !== 'battlefield' && src?.fx?.st67?.filter((/** @type {any} */ x) => x.s === 'flashAim72'); return !l || !l.length || main(g, p) || l.some((/** @type {any} */ x) => fits67(g, p, src, o, x.f)); };
/** hexproof from each of its colors (Tam) @param {any} g @param {any} p @param {any} o @param {any} src */
export const hexOwn72 = (g, p, o, src) => o.controller !== p.idx && !!src?.fx && !!o.fx.type.creature && has(g, 'hexOwn72').some(({ s }) => s !== o && s.controller === o.controller) && g.colorsOf(o).some((/** @type {string} */ c) => c !== 'C' && g.colorsOf(src).includes(c));
/** a spell that can't be cast: its player attacked this turn (Angelic Arbiter) @param {any} g @param {any} p */
export const noCast72 = (g, p) => p.atkTurn72 === g.turn && has(g, 'atkNoCast72').some(({ s }) => g.opponents(p).some((/** @type {any} */ q) => q.idx === s.controller));
/** a creature that can't attack: its player cast a spell this turn @param {any} g @param {any} o */
export const noAtk72 = (g, o) => { const q = g.players[o.controller]; return has(g, 'bridge72').some(({ s }) => g.power(o) > g.players[s.controller].hand.length) || has(g, 'castNoAtk72').some(({ s }) => g.opponents(q).some((/** @type {any} */ x) => x.idx === s.controller)) && g.castThisTurn(q).length > 0; };
/** a defender that may attack only those who attacked its player (Weathered Sentinels) @param {any} g @param {any} o */
export const sentinel72 = (g, o) => { const p = g.players[o.controller]; return !g.abilitiesOff(o) && (o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'sentinel72') && g.opponents(p).some((/** @type {any} */ q) => atkMe(q, p)); };
const atkMe = (/** @type {any} */ q, /** @type {any} */ p) => !!q.atk72 && q.atk72.t === (q.turnsTaken67 || 0) && q.atk72.l.includes(p.idx);
/** @param {any} g @param {any[]} decl the attacks declared, without those not allowed or not paid for @param {any} p */
export function attacks72(g, decl, p) {
  for (const d of decl) if (d.obj && safe72(g, d.obj)) d.obj = null;
  if (has(g, 'sentinel72').length) decl = decl.filter(d => !(d.o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'sentinel72') || !g.has(d.o, 'defender') || atkMe(g.players[d.target], p));
  const l = has(g, 'nils72'); if (l.length) decl = decl.filter(d => { const n = allCtrs(d.o) * l.filter(({ s }) => s.controller === d.target).length; if (!n) return true; const plan = g.planPayment(p, { generic: n, pips: [], x: 0 }); if (!plan) { g.log(`${g.cn(d.o)} stays home: {${n}} to attack ${g.pn(g.players[d.target])}`, { kind: 'minor' }); return false; } g.commitPayment(p, plan); g.log(`${g.pn(p)} pays {${n}} to attack with ${g.cn(d.o)}`, { kind: 'minor' }); return true; });
  return g.rules >= 73 ? P73.attacks73(g, decl, p) : decl;
}
/** the top card of the library may be cast @param {any} g @param {any} p @param {any} o */
export const top72 = (g, p, o) => mine(g, 'top72', p).some(({ s, x }) => (o.fx.type.land ? !!x.lands : fits67(g, p, s, o, { ...x.f, ctl: null })) && !(x.once && s.top72 === g.turn) && !(x.cast && !g.castThisTurn(p).length));
/** Trinisphere: at least three mana (a cost with {X} is left as it is) @param {any} g @param {any} c */
export const three72 = (g, c) => { const n = c.generic + c.pips.length; if (n < 3 && !c.x && has(g, 'three72').length) c.generic += 3 - n; };
/** Maelstrom Nexus @param {any} g @param {any} p @param {any} o */
export const casc72 = (g, p, o) => { const l = g.castThisTurn(p); return l.filter((/** @type {any} */ x) => x !== o).length ? 0 : mine(g, 'casc72', p).length; };
/** a die with every extra die of "roll that many plus one and ignore the lowest" @param {any} g @param {any} p @param {number} d */
export function roll72(g, p, d) { const one = () => 1 + Math.floor(g.rand() * d); let n = one(); for (let k = g.rules >= 72 ? mine(g, 'dice72', p).length : 0; k > 0; k--) n = Math.max(n, one()); g.lastRoll72 = n; return n; }
/** a coin: did p win it (Krark's Thumb: the better of two)? @param {any} g @param {any} p */
export function flip72(g, p) { let w = g.rand() < 0.5; for (let k = g.rules >= 72 ? mine(g, 'coins72', p).length : 0; k > 0; k--) w = g.rand() < 0.5 || w; g.lastFlip73 = w; return w; }
/** more energy @param {any} g @param {any} q @param {number} n */
export function energy72(g, q, n) { const l = mine(g, 'energy72', q); if (n > 0) for (const { x } of [...l].sort((a, b) => +a.x.x2 - +b.x.x2)) n = x.x2 ? n * 2 : n + 1; return n; }
/** how often life gained is doubled @param {any} g @param {any} p */
export const gain72 = (g, p) => mine(g, 'gain72', p).filter(({ x }) => p.life <= x.n).length;
/** draws with an empty hand, and the draw Urabrask turns into an exiled card @param {any} g @param {any} p @param {number} n */
export function draw72(g, p, n) {
  if (g.rules >= 73) n = P73.draw73(g, p, n);
  if (n > 0 && p.nextEx72?.turn === g.turn) { p.nextEx72 = null; const o = p.library[p.library.length - 1]; if (o) { g.move(o, 'exile'); o.mayPlay = { p: p.idx, until: g.turn }; g.log(`${g.pn(p)} exiles ${g.cn(o)} instead of drawing it, and may play it this turn`, { kind: 'minor', rule: '614.1a' }); } n--; }
  return n > 0 && !p.hand.length ? n + mine(g, 'draw72', p).length : n;
}
/** more prevention @param {any} g @param {{ o?: any, q?: any }} to @param {number} n @param {any} src @param {boolean} combat */
export function shield72(g, to, n, src, combat) {
  void combat;
  if (g.gideon72?.turn === g.turn && !g.inGid72 && (to.q?.idx === g.gideon72.p || (to.o?.controller === g.gideon72.p && to.o.iid !== g.gideon72.iid))) { const o = g.objects.get(g.gideon72.iid); if (onBf(o)) { g.inGid72 = true; try { g.log(`${n} damage is dealt to ${g.cn(o)} instead`, { kind: 'minor', rule: '614.9' }); g.damageObj(o, n, src, combat); } finally { g.inGid72 = false; } return 0; } }
  if (to.q && to.q.noHurt72 > (to.q.turnsTaken67 || 0)) { g.log(`${n} damage to ${g.pn(to.q)} is prevented`, { kind: 'minor', rule: '615.1' }); return 0; }
  if (to.q) {
    const m = mine(g, 'millFor72', to.q)[0]; if (m) { const k = Math.min(n * 2, to.q.library.length); g.log(`${g.cn(m.s)} prevents ${n} damage: ${g.pn(to.q)} mills ${k}`, { kind: 'minor', rule: '615.1' }); for (const o of to.q.library.slice(-k).reverse()) g.move(o, 'graveyard'); return 0; }
  }
  const own = to.q || (to.o?.fx.type.planeswalker ? g.players[to.o.controller] : null);
  if (n > 1 && own && mine(g, 'but172', own).length) { g.log(`All but 1 of ${n} damage is prevented`, { kind: 'minor', rule: '615.1' }); return 1; }
  if (to.o) {
    if (to.o.grow72?.turn === g.turn) { addCounters67(g, to.o, '+1/+1', n, g.players[to.o.controller]); g.log(`${n} damage to ${g.cn(to.o)} is prevented: that many +1/+1 counters`, { kind: 'minor', rule: '615.1' }); return 0; }
    const f = (to.o.fx.st67 || []).find((/** @type {any} */ x) => x.s === 'swarm72' || x.s === 'kharn72');
    if (f && !g.abilitiesOff(to.o)) {
      if (f.s === 'swarm72' && to.o.counters > 0) { const k = Math.min(n, to.o.counters); to.o.counters -= k; for (const q of g.alive()) q.rad = (q.rad || 0) + k; g.log(`${g.cn(to.o)} loses ${k} +1/+1 counters: each player gets ${k} rad counters`, { kind: 'minor' }); return 0; }
      if (f.s === 'kharn72') { const p = g.players[to.o.controller]; g.queue.push({ o: to.o, effects: [{ k: 'do67', since: 67, ops: [{ op: 'own', id: 'kharn' }], text: 'an opponent of your choice gains control of it' }], label: 'damage prevented', p }); return 0; }
    }
  }
  void src; return g.rules >= 73 ? P73.shield73(g, to, n, src, combat) : n;
}
/** damage dealt more than once over @param {any} g @param {any} src @param {number} victim @param {boolean} toPlayer @param {boolean} combat @returns {any[]} */
export function dmgOps72(g, src, victim, toPlayer, combat) {
  /** @type {any[]} */ const out = g.rules >= 73 ? P73.dmgOps73(g, src, combat) : []; if (!src?.fx || src.controller == null) return out;
  if (src.fx.type.creature && src.enteredTurn === g.turn) for (const { s } of has(g, 'fresh72')) if (s.controller === src.controller) out.push({ mul: 2 });
  if (!combat) for (const { s } of has(g, 'x2non72')) if (s.controller === src.controller) out.push({ mul: 2 });
  if (g.trip72?.turn === g.turn && src.controller === g.trip72.p && g.opponents(g.players[g.trip72.p]).some((/** @type {any} */ q) => q.idx === victim)) for (let k = g.trip72.n; k > 0; k--) out.push({ mul: 3 });
  if (toPlayer && combat && src.trip72 && !g.players[src.trip72.p].lost && (g.players[src.trip72.p].turnsTaken67 || 0) < src.trip72.n && g.opponents(g.players[src.trip72.p]).some((/** @type {any} */ q) => q.idx === victim)) out.push({ mul: 3 });
  return out;
}
/** @param {any} g */
export const wither72 = g => has(g, 'wither72').length > 0;
/** a stun counter that stays (Fear of Sleep Paralysis) @param {any} g @param {any} o */
export const stunStay72 = (g, o) => has(g, 'stunStay72').some(({ s }) => g.opponents(g.players[s.controller]).some((/** @type {any} */ q) => q.idx === o.controller));
/** damage that stays marked (Ancient Adamantoise) @param {any} g @param {any} o */
export const scar72 = (g, o) => !g.abilitiesOff(o) && (o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'scar72');
/** an Aura with umbra armor from Umbra Mystic @param {any} g @param {any} a @param {any} o */
export const umbra72 = (g, a, o) => !!a.fx.type.aura && has(g, 'umbra72').some(({ s }) => s.controller === o.controller);
/** the ninjutsu cost of a card, or null @param {any} g @param {any} p @param {any} o @returns {any} */
export function ninja72(g, p, o) {
  const own = o.fx.ninjutsu || (g.rules >= 50 ? o.fx.cmdNinjutsu50 : null), all1 = o.zone === 'hand' && o.fx.type.creature ? mine(g, 'ninjaAll72', p)[0]?.x.cost : null;
  const size = (/** @type {string} */ k) => { const c = parseCost(k); return c.generic + c.pips.length; }, k = own && all1 ? (size(own) <= size(all1) ? own : all1) : own || all1; if (!k) return null;
  const c = parseCost(k); c.generic = Math.max(0, c.generic - mine(g, 'ninjaLess72', p).reduce((s, { x }) => s + x.n, 0)); return c;
}
/** the cost of unlocking a door @param {any} g @param {any} p @param {any} c */
export function unlock72(g, p, c) { c.generic = Math.max(0, c.generic - mine(g, 'unlockLess72', p).reduce((s, { x }) => s + x.n, 0)); return c; }
/** triggers that happen again: the words of play68.js twice68 @param {any} g @param {any} t @param {any} x @param {any} s @param {any} p */
export function twice72(g, t, x, s, p) {
  const i = t.trig || {}, ev = t.kind || t.ev || '', w = t.w?.w?.ev || '';
  if (x.w === 'atk72') return ev === 'attack' ? t.o.controller === p.idx : /^(?:allyAttacks|youAttack)$/.test(ev) || /^(?:attack|youAttack)$/.test(w) ? (i.o ? i.o.controller === p.idx : i.p === p.idx) : false;
  if (x.w === 'dmg72') return i.target != null && (/combatDamage|playerDamaged|dealsCombat/i.test(ev) || (w === 'dmg' && !t.w.w.non)) && (i.o || t.o)?.controller === p.idx && g.phase === 'combat';
  if (x.w === 'draw72') return /draw/i.test(ev) || w === 'draw';
  if (x.w === 'dies72') return s.attachedTo === t.o && (w === 'die' || ev === 'dies');
  return false;
}
/** as it enters: haste, extra counters @param {any} g @param {any} o */
export function enters72(g, o) {
  if (o.haste72 === g.turn) { o.haste72 = null; o.tempKw = new Set([...(o.tempKw || []), 'haste']); }
  if ((o.fx.type.artifact || o.fx.type.legendary || o.fx.subtypes.includes('saga')) && mine(g, 'dino72', g.players[o.controller]).some(({ s }) => s !== o)) { o.set50 = { p: 7, t: 7, ts: ++g.tsN }; o.fx = { ...o.fx, type: { ...o.fx.type, creature: true }, subtypes: [...new Set([...o.fx.subtypes, 'dinosaur'])] }; o.fxMod67 = true; g._st67 = null; }
  { const l = mine(g, 'paragon72', g.players[o.controller]); if (l.length && (o.castFrom === 'graveyard' || o.from67 === 'graveyard') && o.par72 === g.turn) { o.par72 = null; const q = T.quoted('when ~ is put into a graveyard from the battlefield, exile it and you gain 2 life.'); if (q) o.give67 = { w67: [...(o.give67?.w67 || []), ...(q.w67 || [])], ab: [...(o.give67?.ab || [])], st67: [...(o.give67?.st67 || [])] }; } }
  if (o.moreIn72) { const m = o.moreIn72; o.moreIn72 = null; if (m.n) addCounters67(g, o, '+1/+1', m.n, g.players[o.controller]); }
}
/** a Saga's last chapter ability has resolved @param {any} g @param {any} t */
export function chapter72(g, t) { if (t.o?.fx?.saga && t.o.lore >= t.o.fx.saga.length && t.p) g.fire('final72', { o: t.o, p: t.p.idx }); }
/** abilities lost until a player's next turn (Azure Beastbinder) @param {any} g @param {any} o */
export const mute72 = (g, o) => g.mute72.some((/** @type {any} */ x) => x.iid === o.iid && x.ts === o.ts && !g.players[x.by].lost && (g.players[x.by].turnsTaken67 || 0) < x.n);
/** Eluge: {U} less for each flooded land, for the first instant or sorcery each turn (118.7c: blue first, then generic) @param {any} g @param {any} p @param {any} o @param {any} c */
export function tide72(g, p, o, c) {
  if (!(o.fx.type.instant || o.fx.type.sorcery)) return; const l = mine(g, 'tide72', p); if (!l.length || g.castThisTurn(p).some((/** @type {any} */ x) => x !== o && (x.fx.type.instant || x.fx.type.sorcery))) return;
  let n = l.length * p.battlefield.filter((/** @type {any} */ x) => x.fx.type.land && x.named?.flood > 0).length;
  for (; n > 0; n--) { const i = c.pips.findIndex((/** @type {string[]} */ y) => y.length === 1 && y[0] === 'U'); if (i >= 0) c.pips.splice(i, 1); else if (c.generic > 0) c.generic--; else break; }
}
/** a spell with X of 5 or more can't be countered or its damage prevented (Banefire) @param {any} o */
export const bane72 = o => (o?.castX || 0) >= 5 && !!o.fx?.st67?.some((/** @type {any} */ x) => x.s === 'bane72');
/** Cosmic Intervention: exiled instead, back at the next end step @param {any} g @param {any} o */
export const cosmic72 = (g, o) => g.players[o.controller]?.cosmic72?.turn === g.turn;
/** @param {any} g @param {any} o just exiled that way @param {number} by */
export function cosmicBack72(g, o, by) { if (o.token || o.zone !== 'exile') return; (g.later67 ||= []).push({ p: by, src: g.players[by].cosmic72.src, when: 'the next end step', body: [{ op: 'move', on: { k: 'ref', r: 'those' }, to: 'battlefield', w: { k: 'you' }, under: 'owner' }], it: [{ iid: o.iid, ts: null }], pl: null, n: null, turn: g.turn, phase: g.phase }); }
/** The Book of Exalted Deeds' Angel @param {any} g @param {any} q */
export const angel72 = (g, q) => has(g, 'angel72').some(({ s }) => s.controller === q.idx);
/** The Golden Throne: exiled instead of losing, and the life total becomes 1 @param {any} g @param {any} q @returns {boolean} */
export function throne72(g, q) { const h = mine(g, 'throne72', q)[0]; if (!h) return false; g.move(h.s, 'exile'); const d = 1 - q.life; q.life = 1; q.drewFromEmpty = false; g.emit('life', { p: q.idx, d }); g.log(`${g.pn(q)} would lose the game: ${g.cn(h.s)} is exiled and their life total becomes 1`, { kind: 'minor', rule: '614.1a' }); return true; }
/** one more +1/+1 counter on an Army, Goblin or Orc (Mauhúr) @param {any} g @param {any} o @param {number} n @param {string} kind */
export const army72 = (g, o, n, kind) => (n > 0 && kind === '+1/+1' && ['army', 'goblin', 'orc'].some(w => g.isA(o, w)) ? n + has(g, 'army72').filter(({ s }) => s.controller === o.controller).length : n);
/** a planeswalker that can't be attacked now @param {any} g @param {any} o */
export const safe72 = (g, o) => !!o?.attachedTo && onBf(o) && (o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'safe72') && !g.abilitiesOff(o);
/** land and permanent cards playable from the graveyard once a turn (Serra Paragon): marked, so they get its words @param {any} o @param {any} g */
export const par72 = (g, o) => { o.par72 = g.turn; };
/** leaves the battlefield to exile only: a creature that is exiled as it dies (Rivaz), a land (Realmbreaker) @param {any} o @param {string} to */
export const only72 = (o, to) => (to === 'graveyard' && !!o.exDies72) || (!!o.exLeaves72 && to !== 'battlefield' && to !== 'phased');
/** destroyed by an opponent's spell or ability (Karmic Justice) @param {any} g @param {any} o @param {number} ctl */
export function killed72(g, o, ctl) { const by = g.effectP; if (by == null || by === ctl || o.fx.type.creature) return; for (const { s } of has(g, 'karmic72')) if (s.controller === ctl) g.queue.push({ o: s, effects: [{ k: 'do67', since: 67, ops: [{ op: 'own', id: 'karmic', by }], text: 'destroy a permanent of that opponent' }], label: 'destroyed', p: g.players[ctl], trig: { o, p: by } }); }
/** Equipment on something that has just stopped being a creature @param {any} g */
export const stray72 = g => all(g).some((/** @type {any} */ o) => o.attachedTo && o.fx.type.equipment && onBf(o.attachedTo) && !o.attachedTo.fx.type.creature);
