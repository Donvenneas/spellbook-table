// Plays the words reader78.js adds (rules 78): play77.js asks here for what it does not know itself.
import { fits67, cond, num, statics67, addCounters67 } from './play67.js';
import { effects67, setV } from './reader67.js';
import * as P79 from './play79.js';

const onBf = (/** @type {any} */ o) => o?.zone === 'battlefield';
const all = (/** @type {any} */ g) => g.alive().flatMap((/** @type {any} */ q) => q.battlefield);
const has = (/** @type {any} */ g, /** @type {string} */ kind) => statics67(g).filter(({ s, x }) => x.s === kind && !g.abilitiesOff(s) && (!x.cond || cond(g, g.players[s.controller], s, x.cond)));
const mine = (/** @type {any} */ g, /** @type {string} */ kind, /** @type {any} */ p) => has(g, kind).filter(({ s }) => s.controller === p.idx);

/** @param {any} g @param {any} p @param {any} src @param {any} o @param {any} t @param {any} R @returns {boolean} */
export function fits78(g, p, src, o, t, R) {
  void g; void p; void src; void R;
  switch (t.t) {
    case 'plus78': return o.counters > 0;
    case 'monster78': return o === src && !!o.monstrous;
    default: return P79.fits79(g, p, src, o, t, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} a @param {any} R @returns {number} */
export function num78(g, p, src, a, R) {
  void R;
  switch (a.n) {
    case 'hues78': return src?.attachedTo ? g.colorsOf(src.attachedTo).length : 0;
    case 'eaten78': return src?.eaten78?.length || 0;
    case 'sponge78': return Math.max(0, ...g.opponents(p).map((/** @type {any} */ q) => (q.drawsThisTurn?.turn === g.turn ? q.drawsThisTurn.n : 0)));
    case 'bled78': return g.opponents(p).reduce((/** @type {number} */ n, /** @type {any} */ q) => n + (q.lostLifeTurn === g.turn ? q.lostAmt || 0 : 0), 0);
    case 'foods78': return Math.floor(p.battlefield.filter((/** @type {any} */ o) => g.isA(o, 'food')).length / 7);
    case 'gyseven78': return g.players.filter((/** @type {any} */ q) => q.graveyard.length >= 7).length;
    case 'mosthand78': return Math.max(0, ...g.opponents(p).map((/** @type {any} */ q) => q.hand.length));
    case 'ctr78': return src?.named?.[a.kind] || 0;
    default: return P79.num79(g, p, src, a, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} c @param {any} R @param {(no: any) => any} one @returns {boolean} */
export function cond78(g, p, src, c, R, one) {
  void R; void one;
  switch (c.t) {
    case 'fewCre78': return p.graveyard.filter((/** @type {any} */ o) => o.fx.type.creature).length < c.n;
    case 'names78': return new Set(p.battlefield.filter((/** @type {any} */ o) => o.fx.type.land).map((/** @type {any} */ o) => o.card.name)).size >= c.n;
    case 'binned78': return p.graveyard.filter((/** @type {any} */ o) => o.gy68?.turn === g.turn && o.gy68.from !== 'battlefield').length >= c.n;
    case 'barren78': return p.battlefield.every((/** @type {any} */ o) => o === src) && !p.hand.length;
    case 'burned78': return g.opponents(p).some((/** @type {any} */ q) => q.nonHit69?.turn === g.turn - 1);
    case 'merfolk78': return p.atk78?.turn === g.turn && new Set(p.atk78.l.filter((/** @type {any} */ o) => g.isA(o, 'merfolk'))).size >= 3;
    default: return P79.cond79(g, p, src, c, R, one);
  }
}
/** @param {any} g @param {any} w @param {any} s @param {any} q @param {any} info @param {string} ev @param {any} h @returns {any[]} */
export function match78(g, w, s, q, info, ev, h) { return w.ev === 'plotted78' ? (info.o === s ? h.T() : []) : P79.match79(g, w, s, q, info, ev, h); }
/** @param {any} g @param {string} ev @param {any} info */
export function marks78(g, ev, info) {
  if (g.rules >= 79) P79.marks79(g, ev, info);
  if (ev === 'youAttack') { const p = g.players[info.p]; if (p) p.atk78 = { turn: g.turn, l: [...(p.atk78?.turn === g.turn ? p.atk78.l : []), ...(info.os || [])] }; }
  if ((ev === 'block' || ev === 'blocked') && info.o) { if (g.met78?.turn !== g.turn) g.met78 = { turn: g.turn, l: [] }; g.met78.l.push(info.o); }
  if (ev === 'sac' && info.o) { const p = g.players[info.p]; if (p) p.sacd78 = { turn: g.turn, l: [...(p.sacd78?.turn === g.turn ? p.sacd78.l : []), info.o.card] }; }
  if (ev === 'discard') { const p = g.players[info.p]; if (p) p.tossed78 = { turn: g.turn, n: (p.tossed78?.turn === g.turn ? p.tossed78.n : 0) + (info.os?.length || info.n || 1) }; }
  if (ev === 'leaveBf' && info.o && info.to === 'graveyard') {
    if (g.isA(info.o, 'zubera')) g.zub78 = { turn: g.turn, n: (g.zub78?.turn === g.turn ? g.zub78.n : 0) + 1 };
    // (Reincarnation: "when that creature dies this turn")
    for (const x of (g.reinc78 || []).filter((/** @type {any} */ y) => y.turn === g.turn && y.iid === info.o.iid)) { g.reinc78.splice(g.reinc78.indexOf(x), 1); x.src.reincOf78 = info.o; g.queue.push({ o: x.src, effects: [{ k: 'do67', since: 67, ops: x.ops, text: 'return a creature card from its owner\'s graveyard to the battlefield' }], label: 'reincarnation', p: g.players[x.p] }); }
  }
  if (ev === 'crews68' && info.o && info.that) { const v = info.that; v.crew78 = v.crew78?.turn === g.turn ? { turn: g.turn, l: [...v.crew78.l, info.o] } : { turn: g.turn, l: [info.o] }; }
}
/** @param {any} g @param {any} R @param {any} op @param {any} h the tools of play67.js one67 @returns {Promise<any>} */
export async function one78(g, R, op, h) { void g; void R; void op; void h; return P79.one79(g, R, op, h); }
/** kept up to date whenever the state is checked @param {any} g */
export function state78(g) {
  if (g.rules >= 79) P79.state79(g);
  // (loyalty abilities given to planeswalkers: Way of the Wildspeaker, Liliana's Talent)
  const l = has(g, 'pw78');
  if (l.length || g.pw78) {
    g.pw78 = l.length > 0;
    for (const o of all(g)) {
      if (!o.fx.type.planeswalker) continue;
      const got = l.filter(({ s, x }) => (x.on.k === 'ref' ? s.attachedTo === o : s.controller === o.controller)), key = got.map(({ s }) => s.iid).join();
      if ((o.pwGot78?.key || '') === key && (!key || o.fx === o.pwGot78.fx)) continue;
      const base = (o.fx.pw || []).filter((/** @type {any} */ a) => !a.given78);
      o.fx = { ...o.fx, pw: [...base, ...got.map(({ x }) => ({ cost: x.cost, text: x.text, effects: granted78(x.text), given78: true }))] }; o.fxMod67 = true; o.pwGot78 = key ? { key, fx: o.fx } : null;
    }
  }
}
void fits67; void num; void addCounters67; void onBf; void all; void mine;
/** @type {Map<string, any[]>} */ const SAID78 = new Map();
/** what a sentence means, read at rules 78 (for entries that do part of their work in plain words) @param {string} t @returns {any[]} */
export function said78(t) { let l = SAID78.get(t); if (!l) { const was = setV(78); try { l = (effects67(t) || []).flatMap((/** @type {any} */ e) => e.ops || []); } finally { setV(was); } if (!l.length) throw new Error(`not read: ${t}`); SAID78.set(t, l); } return l; }
/** @type {Map<string, any[]>} */ const GRANT78 = new Map();
/** the effects of a loyalty ability in quotes @param {string} t @returns {any[]} */
function granted78(t) { let l = GRANT78.get(t); if (!l) { const was = setV(78); try { l = effects67(t) || []; } finally { setV(was); } GRANT78.set(t, l); } return l; }

// ---------- rules other modules ask about
/** the choices cards ask for as they enter (`as78` names the action) @param {any} g @param {any} p @param {any} o @param {(id: string) => any} own */
export async function asks78(g, p, o, own) { for (const x of o.fx.st67 || []) if (x.s === 'as78') await own(x.id); void g; void p; }
/** a creature that can't crew @param {any} g @param {any} o */
export const noCrew78 = (g, o) => has(g, 'noCrew78').some(({ s }) => s.attachedTo === o);
/** no combat phase for this player now: Empty City Ruse, Moment of Silence @param {any} g @param {any} p */
export function skipComb78(g, p) {
  const x = p.noComb78; if (!x) return false;
  if (x.turn != null) { if (x.turn !== g.turn) { p.noComb78 = null; return false; } p.noComb78 = null; }
  else if ((p.turnsTaken67 || 0) <= x.after) return false; else if ((p.turnsTaken67 || 0) > x.after + 1) { p.noComb78 = null; return false; }
  g.log(`${g.pn(p)} skips this combat phase`, { kind: 'minor', rule: '500.11' }); return true;
}
/** damage made smaller or none: Purity, Battletide Alchemist, Hyperion @param {any} g @param {{ o?: any, q?: any }} to @param {number} n @param {any} src @param {boolean} combat @returns {number} */
export function soft78(g, to, n, src, combat) {
  const c = to.q || (to.o ? g.players[to.o.controller] : null); if (!c) return n; void src;
  const less = (/** @type {any} */ s, /** @type {number} */ k) => { g.log(`${g.cn(s)} prevents ${n - k} damage`, { kind: 'minor', rule: '615.1' }); n = k; };
  if (to.q && !combat && n > 0) { const h = mine(g, 'purity78', c)[0]; if (h) { const k = n; less(h.s, 0); c.life += g.lifeGain(c, k); g.emit('life', { p: c.idx, d: k }); } }
  if (to.q && n > 0) { const h = mine(g, 'alchemist78', c)[0]; if (h) { const k = c.battlefield.filter((/** @type {any} */ o) => g.isA(o, 'cleric')).length; if (k) less(h.s, Math.max(0, n - k)); } }
  if (n > 1 && (to.q || g.isA(to.o, 'hero'))) { const h = mine(g, 'hyperion78', c)[0]; if (h) less(h.s, 1); }
  // (Szadek: counters and milling instead of combat damage; Stormwild Capridor: counters instead of noncombat damage)
  if (n > 0 && to.q && combat && src?.fx?.st67?.some((/** @type {any} */ x) => x.s === 'szadek78') && !g.abilitiesOff(src)) { addCounters67(g, src, '+1/+1', n, g.players[src.controller]); const l = to.q.library.slice(-n).reverse(); for (const o of l) g.move(o, 'graveyard'); g.fire('milled69', { p: to.q.idx, n: l.length, os: l }); g.log(`${g.pn(to.q)} mills ${l.length} instead of ${n} damage from ${g.cn(src)}`, { kind: 'minor', rule: '614.1a' }); return 0; }
  if (n > 0 && to.o && !combat && to.o.fx.st67?.some((/** @type {any} */ x) => x.s === 'capridor78') && !g.abilitiesOff(to.o)) { const k = n; less(to.o, 0); addCounters67(g, to.o, '+1/+1', k, c); return 0; }
  // (Acolyte's Reward: the damage prevented goes to any target)
  for (const x of g.guard78 || []) if (n > 0 && to.o && x.turn === g.turn && x.o === to.o.iid && x.n > 0) { const k = Math.min(n, x.n); x.n -= k; less(x.src, n - k); const q = g.players[x.p], f = q.agent.weakestOpponent(g, q); if (f) g.damagePlayer(f, k, x.src, false); }
  return n;
}
/** draws replaced: Blood Scrivener, Enduring Renewal, Tomorrow, Living Conundrum @param {any} g @param {any} p @param {number} n @returns {number} */
export function draw78(g, p, n) {
  if (n <= 0 || g.draw78) return n;
  const h = mine(g, 'draw78', p)[0]; if (!h) return n; const { s, x } = h;
  if (x.how === 'scrivener') { if (p.hand.length) return n; g.life78?.(p); p.life -= 1; g.emit('life', { p: p.idx, d: -1 }); g.fire('loseLife', { p: p.idx, n: 1 }); g.log(`${g.cn(s)}: ${g.pn(p)} draws one more card and loses 1 life`, { kind: 'minor', rule: '614.1a' }); return n + 1; }
  if (x.how === 'conundrum') return Math.min(n, p.library.length);
  if (x.how === 'renewal') { let k = 0; for (let i = 0; i < n && p.library.length > k; i++) { const o = p.library[p.library.length - 1 - k]; g.log(`${g.cn(s)}: ${g.pn(p)} reveals ${g.cn(o)}`, { kind: 'minor' }); if (o.fx.type.creature) g.move(o, 'graveyard'); else k++; } return k || (p.library.length ? 0 : n); }
  if (x.how === 'sages') { for (let i = 0; i < n && p.library.length; i++) { const l = p.library.slice(-3).reverse(); g.log(`${g.cn(s)}: ${g.pn(p)} reveals ${l.map((/** @type {any} */ o) => g.cn(o)).join(', ')}`, { kind: 'minor', rule: '614.1a' }); for (const o of l) g.move(o, o.fx.type.creature ? 'hand' : 'library', o.fx.type.creature ? {} : { bottom: true }); } return 0; }
  if (x.how === 'tomorrow') { for (let i = 0; i < n && p.library.length; i++) { const l = p.library.slice(-3).reverse(), o = p.agent.pickBest?.(g, l) || l[0]; g.move(o, 'hand'); for (const y of l) if (y !== o) g.move(y, 'library', { bottom: true }); } g.log(`${g.cn(s)}: ${g.pn(p)} takes the best of three cards instead of drawing`, { kind: 'minor', rule: '614.1a' }); return 0; }
  return n;
}
/** "When this card becomes plotted, …": it triggers from exile (Aloe Alchemist) @param {any} g @param {any} p @param {any} o */
export function plotted78(g, p, o) { const x = (o.fx.st67 || []).find((/** @type {any} */ y) => y.s === 'onPlot78'); if (x) g.queue.push({ o, effects: granted78(x.text), label: 'plotted', p }); }
/** Dryad Militant: instants and sorceries are exiled instead of reaching a graveyard @param {any} g @param {any} o */
export const militant78 = (g, o) => (o.fx.type.instant || o.fx.type.sorcery) && has(g, 'militant78').length > 0;
