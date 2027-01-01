// Plays the words reader80.js adds (rules 80): play79.js asks here for what it does not know itself.
import { fits67, cond, num, statics67, addCounters67 } from './play67.js';
import { effects67, setV } from './reader67.js';
import * as P81 from './play81.js';

const onBf = (/** @type {any} */ o) => o?.zone === 'battlefield';
const all = (/** @type {any} */ g) => g.alive().flatMap((/** @type {any} */ q) => q.battlefield);
const has = (/** @type {any} */ g, /** @type {string} */ kind) => statics67(g).filter(({ s, x }) => x.s === kind && !g.abilitiesOff(s) && (!x.cond || cond(g, g.players[s.controller], s, x.cond)));
const mine = (/** @type {any} */ g, /** @type {string} */ kind, /** @type {any} */ p) => has(g, kind).filter(({ s }) => s.controller === p.idx);

/** @param {any} g @param {any} p @param {any} src @param {any} o @param {any} t @param {any} R @returns {boolean} */
export function fits80(g, p, src, o, t, R) {
  void g; void p; void R;
  switch (t.t) {
    case 'parity80': return src?.parity80 != null && (o.card?.cmc || 0) % 2 === src.parity80;
    default: return P81.fits81(g, p, src, o, t, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} a @param {any} R @returns {number} */
export function num80(g, p, src, a, R) {
  void R;
  const pips = (/** @type {any[]} */ l, /** @type {string} */ c) => l.reduce((n, o) => n + (String(o.card.manaCost || '').match(/\{[^}]+\}/g) || []).filter(x => x.includes(c)).length, 0);
  switch (a.n) {
    case 'paid80': return src?.paid80 || 0;
    case 'mob80': return 2 + (g.active === p.idx ? g.opponents(p).reduce((/** @type {number} */ n, /** @type {any} */ q) => n + q.battlefield.filter((/** @type {any} */ o) => g.isA(o, 'swamp')).length, 0) : 0);
    case 'foehands80': return g.opponents(p).reduce((/** @type {number} */ n, /** @type {any} */ q) => n + q.hand.length, 0);
    case 'ghoul80': return p.exile.filter((/** @type {any} */ o) => o.ghoul80 === src?.iid).reduce((/** @type {number} */ n, /** @type {any} */ o) => n + (Number(o.card[a.which]) || 0), 0);
    case 'adam80': return Math.max(0, ...Object.entries(src?.spentCols44 || {}).filter(([k]) => 'WUBRG'.includes(k)).map(([, v]) => Number(v))) >= 3 ? 1 : 0;
    case 'umbra80': return pips(p.graveyard, 'B');
    case 'primal80': return pips(p.battlefield, 'G');
    default: return P81.num81(g, p, src, a, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} c @param {any} R @param {(no: any) => any} one @returns {boolean} */
export function cond80(g, p, src, c, R, one) { void g; void p; void src; void c; void R; void one; return P81.cond81(g, p, src, c, R, one); }
/** @param {any} g @param {any} w @param {any} s @param {any} q @param {any} info @param {string} ev @param {any} h @returns {any[]} */
export function match80(g, w, s, q, info, ev, h) {
  void g; void ev;
  if (w.ev === 'aura80') return info.that === s ? h.T() : [];
  if (w.ev === 'bounce80') return !w.you || info.p === q.idx ? h.T() : [];
  if (w.ev === 'scrap80') return h.T();
  if (w.ev === 'stopped80') return info.p === q.idx ? h.T() : [];
  return P81.match81(g, w, s, q, info, ev, h);
}
/** @param {any} g @param {string} ev @param {any} info */
export function marks80(g, ev, info) {
  if (g.rules >= 81) P81.marks81(g, ev, info);
  const o = info.o;
  if (ev === 'youAttack') g.attacked80 = g.turn;
  if (ev === 'damaged' && o && !info.combat) o.nc80 = g.turn;
  if (ev === 'playerDamaged50' && o) o.hit80 = g.turn;
  if (ev === 'damaged' && info.src50) info.src50.hit80 = g.turn;
  if (ev === 'leaveBf' && o) {
    if (info.to === 'graveyard' && o.fx.type.land) { const q = g.players[info.ctl]; if (q) q.landGone80 = g.turn; }
    if (info.to === 'hand') g.fire('bounce80', { o, p: o.owner });
    if (info.to === 'graveyard' && !o.token) g.fire('scrap80', { o, p: o.owner });
  }
}
/** @param {any} g @param {any} R @param {any} op @param {any} h the tools of play67.js one67 @returns {Promise<any>} */
export async function one80(g, R, op, h) { void g; void R; void op; void h; return P81.one81(g, R, op, h); }
/** kept up to date whenever the state is checked @param {any} g */
export function state80(g) {
  if (g.rules >= 81) P81.state81(g);
  // ("whenever an Aura becomes attached to ~": Bramble Elemental)
  const l = all(g).filter((/** @type {any} */ o) => o.fx.w67?.some((/** @type {any} */ w) => w.w.ev === 'aura80'));
  for (const o of l) { const now = g.attachments(o).filter((/** @type {any} */ a) => a.fx.type.aura), was = o.auras80 || []; o.auras80 = now.map((/** @type {any} */ a) => a.iid); for (const a of now) if (!was.includes(a.iid)) g.fire('aura80', { o: a, p: a.controller, that: o }); }
}
void fits67; void num; void addCounters67; void onBf; void all; void mine;
/** @type {Map<string, any[]>} */ const SAID80 = new Map();
/** what a sentence means, read at rules 80 (for entries that do part of their work in plain words) @param {string} t @returns {any[]} */
export function said80(t) { let l = SAID80.get(t); if (!l) { const was = setV(80); try { l = (effects67(t) || []).flatMap((/** @type {any} */ e) => e.ops || []); } finally { setV(was); } if (!l.length) throw new Error(`not read: ${t}`); SAID80.set(t, l); } return l; }

// ---------- rules other modules ask about
/** damage changed: Force Bubble, Lashknife Barrier, Chameleon Blur @param {any} g @param {{ o?: any, q?: any }} to @param {number} n @param {any} src @param {boolean} combat @returns {number} */
export function soft80(g, to, n, src, combat) {
  if (g.rules >= 81 && (n = P81.soft81(g, to, n, src, combat)) <= 0) return 0;
  const c = to.q || (to.o ? g.players[to.o.controller] : null);
  if (n > 0 && c?.endure80 === g.turn) { g.log(`${n} damage is prevented`, { kind: 'minor', rule: '615.1' }); return 0; }
  if (n > 0 && to.o && combat && !g.abilitiesOff(to.o) && to.o.fx.st67?.some((/** @type {any} */ x) => x.s === 'gloom80')) { for (const o of c.library.slice(-n).reverse()) g.move(o, 'exile'); g.log(`${n} damage to ${g.cn(to.o)} is prevented: that many cards are exiled`, { kind: 'minor', rule: '615.1' }); return 0; }
  if (n > 0 && to.q && g.blur80 === g.turn && src?.fx?.type?.creature) { g.log(`${n} damage from ${g.cn(src)} is prevented`, { kind: 'minor', rule: '615.1' }); return 0; }
  if (n > 0 && to.q) { const h = mine(g, 'bubble80', to.q)[0]; if (h) { addCounters67(g, h.s, 'depletion', n, to.q); g.log(`${n} damage to ${g.pn(to.q)} becomes depletion counters`, { kind: 'minor', rule: '614.1a' }); return 0; } }
  if (n > 0 && to.o?.fx.type.creature) for (const { s } of mine(g, 'barrier80', g.players[to.o.controller])) if (n > 0) { n--; g.log(`${g.cn(s)}: 1 damage less to ${g.cn(to.o)}`, { kind: 'minor', rule: '614.1a' }); }
  return n;
}
