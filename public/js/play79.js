// Plays the words reader79.js adds (rules 79): play78.js asks here for what it does not know itself.
import { fits67, cond, num, statics67, addCounters67 } from './play67.js';
import { effects67, setV } from './reader67.js';
import * as P80 from './play80.js';

const onBf = (/** @type {any} */ o) => o?.zone === 'battlefield';
const all = (/** @type {any} */ g) => g.alive().flatMap((/** @type {any} */ q) => q.battlefield);
const has = (/** @type {any} */ g, /** @type {string} */ kind) => statics67(g).filter(({ s, x }) => x.s === kind && !g.abilitiesOff(s) && (!x.cond || cond(g, g.players[s.controller], s, x.cond)));
const mine = (/** @type {any} */ g, /** @type {string} */ kind, /** @type {any} */ p) => has(g, kind).filter(({ s }) => s.controller === p.idx);

/** @param {any} g @param {any} p @param {any} src @param {any} o @param {any} t @param {any} R @returns {boolean} */
export function fits79(g, p, src, o, t, R) {
  void g; void p; void R;
  switch (t.t) {
    case 'flies79': return o.fx.kw.has('flying');
    case 'chosen79': return src?.pick79 != null && o.iid === src.pick79;
    default: return P80.fits80(g, p, src, o, t, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} a @param {any} R @returns {number} */
export function num79(g, p, src, a, R) {
  void R;
  switch (a.n) {
    case 'theirGy79': { const q = g.players[src?.attachedTo?.controller ?? -1]; return q ? q.graveyard.filter((/** @type {any} */ o) => !a.cre || o.fx.type.creature).length : 0; }
    case 'dragonman79': return Math.max(0, ...[...p.battlefield, ...p.graveyard].filter((/** @type {any} */ o) => !o.fx.type.creature).map((/** @type {any} */ o) => o.card.cmc || 0));
    case 'claygreen79': return 3 * Math.floor((src?.spentCols44?.G || 0) / 2);
    case 'wolfdown79': return Math.floor(p.battlefield.filter((/** @type {any} */ o) => g.isA(o, 'forest')).length / 2);
    case 'wolfup79': return Math.ceil(p.battlefield.filter((/** @type {any} */ o) => g.isA(o, 'forest')).length / 2);
    default: return P80.num80(g, p, src, a, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} c @param {any} R @param {(no: any) => any} one @returns {boolean} */
export function cond79(g, p, src, c, R, one) {
  void src; void R; void one;
  switch (c.t) {
    case 'poisoned79': return g.opponents(p).some((/** @type {any} */ q) => q.poison > 0);
    case 'company79': return p.creIn79?.turn === g.turn && p.creIn79.l.some((/** @type {any} */ i) => i !== src?.iid);
    default: return P80.cond80(g, p, src, c, R, one);
  }
}
/** @param {any} g @param {any} w @param {any} s @param {any} q @param {any} info @param {string} ev @param {any} h @returns {any[]} */
export function match79(g, w, s, q, info, ev, h) {
  void ev; void g;
  if (w.ev === 'exploit79') return info.p === q.idx && (!w.self || info.o === s) && !(w.nontoken && info.that?.token) ? h.T() : [];
  return P80.match80(g, w, s, q, info, ev, h);
}
/** @param {any} g @param {string} ev @param {any} info */
export function marks79(g, ev, info) {
  if (g.rules >= 80) P80.marks80(g, ev, info);
  if (ev === 'enter' && info.o?.fx.type.creature) { const p = g.players[info.o.controller]; p.creIn79 = { turn: g.turn, l: [...(p.creIn79?.turn === g.turn ? p.creIn79.l : []), info.o.iid] }; }
  if (ev === 'leaveBf' && info.o && info.to === 'graveyard' && (info.o.fx.type.artifact || info.o.fx.type.creature)) g.scrap79 = g.turn;
  // (delayed "when that creature dies this turn, …": Burn Away)
  if (ev === 'leaveBf' && info.o && info.to === 'graveyard') for (const x of (g.dies79 || []).filter((/** @type {any} */ y) => y.turn === g.turn && y.iid === info.o.iid)) { g.dies79.splice(g.dies79.indexOf(x), 1); g.queue.push({ o: x.src, effects: [{ k: 'do67', since: 67, ops: x.ops, text: 'when that creature dies' }], label: 'delayed', p: g.players[x.p] }); }
  // (Boros Strike-Captain: cards playable in a turn you attacked with three or more creatures)
  if (ev === 'youAttack' && g.strike79?.length) { const p = g.players[info.p]; if (p && (p.attackCount25?.turn === g.turn ? p.attackCount25.n : info.n) >= 3) for (const o of g.strike79) if (o.zone === 'exile' && o.strike79 === p.idx) o.mayPlay = { p: p.idx, until: g.turn }; }
}
/** @param {any} g @param {any} R @param {any} op @param {any} h the tools of play67.js one67 @returns {Promise<any>} */
export async function one79(g, R, op, h) { void g; void R; void op; void h; return P80.one80(g, R, op, h); }
/** kept up to date whenever the state is checked @param {any} g */
export function state79(g) {
  if (g.rules >= 80) P80.state80(g);
  void g;
}
void fits67; void num; void addCounters67; void onBf; void all; void mine;
/** @type {Map<string, any[]>} */ const SAID79 = new Map();
/** what a sentence means, read at rules 79 (for entries that do part of their work in plain words) @param {string} t @returns {any[]} */
export function said79(t) { let l = SAID79.get(t); if (!l) { const was = setV(79); try { l = (effects67(t) || []).flatMap((/** @type {any} */ e) => e.ops || []); } finally { setV(was); } if (!l.length) throw new Error(`not read: ${t}`); SAID79.set(t, l); } return l; }

// ---------- rules other modules ask about
/** a color given by a static ability ("enchanted land is a 2/2 blue …") @param {any} g @param {any} o @returns {string[] | null} */
export function dye79(g, o) { const l = has(g, 'dye79'); if (!l.length) return null; const h = l.filter(({ s, x }) => (x.on.k === 'ref' ? (x.on.r === 'self' ? s === o : s.attachedTo === o) : fits67(g, g.players[s.controller], s, o, x.on.f))).pop(); return h ? h.x.c : null; }
/** nobody it attacks may cast spells (Wardscale Dragon) @param {any} g @param {any} p */
export const noCast79 = (g, p) => has(g, 'wardscale79').some(({ s }) => s.attacking === p.idx);
/** damage from spells and to players that becomes something else: Hostility, Benevolent Unicorn, Plated Pegasus, Crumbling Sanctuary @param {any} g @param {{ o?: any, q?: any }} to @param {number} n @param {any} src @returns {number} */
export function soft79(g, to, n, src) {
  if (n > 0 && src?.fx && (src.fx.type.instant || src.fx.type.sorcery)) {
    for (const { s } of has(g, 'lessSpell79')) if (n > 0) { n--; g.log(`${g.cn(s)}: 1 damage less from ${g.cn(src)}`, { kind: 'minor', rule: '615.1' }); }
    const own = g.players[src.controller ?? -1], h = to.q && own && g.opponents(own).includes(to.q) ? mine(g, 'hostility79', own)[0] : null;
    if (n > 0 && h) { g.log(`${g.cn(h.s)} prevents ${n} damage`, { kind: 'minor', rule: '615.1' }); g.queue.push({ o: h.s, effects: [{ k: 'token', n, p: 3, t: 1, desc: 'red elemental shaman', kw: ['haste'] }], label: 'damage prevented', p: own }); return 0; }
  }
  if (n >= 4 && has(g, 'divine79').length) { g.log(`Divine Presence: 3 damage instead of ${n}`, { kind: 'minor', rule: '614.1a' }); n = 3; }
  if (n > 0 && to.o) for (const { s, x } of has(g, 'lessAtt79')) if (s.attachedTo === to.o && n > 0) { const k = Math.min(n, x.n); n -= k; g.log(`${g.cn(s)} prevents ${k} damage`, { kind: 'minor', rule: '615.1' }); }
  if (n > 0 && to.q) { const h = has(g, 'sanctuary79')[0]; if (h) { const l = to.q.library.slice(-n).reverse(); for (const o of l) g.move(o, 'exile'); g.log(`${g.cn(h.s)}: ${g.pn(to.q)} exiles ${l.length} card${l.length === 1 ? '' : 's'} instead of ${n} damage`, { kind: 'minor', rule: '614.1a' }); return 0; } }
  return n;
}
