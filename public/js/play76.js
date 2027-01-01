// Plays the words reader76.js adds (rules 76): play75.js asks here for what it does not know itself.
import { fits67, cond, num, statics67, addCounters67 } from './play67.js';
import { effects67, setV } from './reader67.js';
import { shuffle } from './util.js';
import * as P77 from './play77.js';

const onBf = (/** @type {any} */ o) => o?.zone === 'battlefield';
const all = (/** @type {any} */ g) => g.alive().flatMap((/** @type {any} */ q) => q.battlefield);
const has = (/** @type {any} */ g, /** @type {string} */ kind) => statics67(g).filter(({ s, x }) => x.s === kind && !g.abilitiesOff(s) && (!x.cond || cond(g, g.players[s.controller], s, x.cond)));
const mine = (/** @type {any} */ g, /** @type {string} */ kind, /** @type {any} */ p) => has(g, kind).filter(({ s }) => s.controller === p.idx);

/** @param {any} g @param {any} p @param {any} src @param {any} o @param {any} t @param {any} R @returns {boolean} */
export function fits76(g, p, src, o, t, R) { void g; void p; void src; void o; void R; void t; return P77.fits77(g, p, src, o, t, R); }
/** @param {any} g @param {any} p @param {any} src @param {any} a @param {any} R @returns {number} */
export function num76(g, p, src, a, R) { void g; void p; void src; void a; void R; return P77.num77(g, p, src, a, R); }
/** @param {any} g @param {any} p @param {any} src @param {any} c @param {any} R @param {(no: any) => any} one @returns {boolean} */
export function cond76(g, p, src, c, R, one) {
  void src; void R; void one;
  switch (c.t) {
    case 'landsLess76': { const n = (/** @type {any} */ q) => q.battlefield.filter((/** @type {any} */ o) => o.fx.type.land).length; return g.opponents(p).some((/** @type {any} */ q) => n(q) >= n(p) + c.n); }
    default: return P77.cond77(g, p, src, c, R, one);
  }
}
/** @param {any} g @param {any} w @param {any} s @param {any} q @param {any} info @param {string} ev @param {any} h @returns {any[]} */
export function match76(g, w, s, q, info, ev, h) {
  void ev;
  if (w.ev === 'fought76') return fits67(g, q, s, info.o, w.f) ? h.T() : [];
  return P77.match77(g, w, s, q, info, ev, h);
}
/** @param {any} g @param {string} ev @param {any} info */
export function marks76(g, ev, info) {
  if (g.rules >= 77) P77.marks77(g, ev, info);
  const o = info.o;
  if (ev === 'fought72') g.fire('fought76', { o, p: info.p });
  if (ev === 'allyAttacks' && o && (o.fx.subtypes.includes('rogue') || o.fx.kw.has('changeling')) && g.players[info.p]) g.players[info.p].rogueAtk76 = g.turn;
}
/** @param {any} g @param {any} R @param {any} op @param {any} h the tools of play67.js one67 @returns {Promise<any>} */
export async function one76(g, R, op, h) { void g; void R; void op; void h; return P77.one77(g, R, op, h); }
/** kept up to date whenever the state is checked @param {any} g */
export function state76(g) {
  if (g.rules >= 77) P77.state77(g);
  // (Robber of the Rich: its cards may be cast in any turn its player attacked with a Rogue)
  if (g.rogues76?.length) for (const o of [...g.rogues76]) { if (o.zone !== 'exile') { g.rogues76.splice(g.rogues76.indexOf(o), 1); continue; } const q = g.players[o.rogue76]; if (q.rogueAtk76 === g.turn && (!o.mayPlay || o.mayPlay.until < g.turn)) o.mayPlay = { p: q.idx, until: g.turn, anyMana: true, castOnly: true }; }
}
void fits67; void num; void addCounters67; void onBf; void all; void mine;
/** @type {Map<string, any[]>} */ const SAID76 = new Map();
/** what a sentence means, read at rules 76 (for entries that do part of their work in plain words) @param {string} t @returns {any[]} */
export function said76(t) { let l = SAID76.get(t); if (!l) { const was = setV(76); try { l = (effects67(t) || []).flatMap((/** @type {any} */ e) => e.ops || []); } finally { setV(was); } if (!l.length) throw new Error(`not read: ${t}`); SAID76.set(t, l); } return l; }

// ---------- rules other modules ask about
/** an attack that may not be: on its owner (Elrond), on somebody a card was accepted from (Willie Lumpkin) @param {any} g @param {any} o @param {number} target */
export function ban76(g, o, target) {
  if (o.owner === target && !g.abilitiesOff(o) && (o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'noOwner76')) return true;
  return (g.truce76 || []).some((/** @type {any} */ x) => x.q === o.controller && x.p === target && (g.players[x.q].turnsTaken67 || 0) === x.turns);
}
/** a creature the Weeping Angel would deal combat damage to is shuffled away instead @param {any} g @param {any} o @param {any} src @param {boolean} combat */
export function weeping76(g, o, src, combat) {
  if (!combat || !o?.fx?.type.creature || !src?.fx || g.abilitiesOff(src) || !(src.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'weeping76')) return false;
  const q = g.players[o.owner]; if (onBf(o)) { g.move(o, 'library'); shuffle(q.library, g.rand); g.log(`${g.cn(o)} is shuffled into ${g.pn(q)}'s library (${g.cn(src)})`, { kind: 'removal' }); } return true;
}
/** evolve given by another permanent (Tyranid Prime) @param {any} g @param {any} e */
export const evolves76 = (g, e) => has(g, 'evolve76').some(({ s, x }) => fits67(g, g.players[s.controller], s, e, x.f));
/** did an Aura change a creature's size since the last look? (play71.js state71 marks it) @param {any} g */
export function again76(g) { const y = !!g.again76; g.again76 = false; return y; }
