// Plays the words reader81.js adds (rules 81): play80.js asks here for what it does not know itself.
import { fits67, cond, num, statics67, addCounters67 } from './play67.js';
import { effects67, setV } from './reader67.js';

const onBf = (/** @type {any} */ o) => o?.zone === 'battlefield';
const all = (/** @type {any} */ g) => g.alive().flatMap((/** @type {any} */ q) => q.battlefield);
const has = (/** @type {any} */ g, /** @type {string} */ kind) => statics67(g).filter(({ s, x }) => x.s === kind && !g.abilitiesOff(s) && (!x.cond || cond(g, g.players[s.controller], s, x.cond)));
const mine = (/** @type {any} */ g, /** @type {string} */ kind, /** @type {any} */ p) => has(g, kind).filter(({ s }) => s.controller === p.idx);

/** @param {any} g @param {any} p @param {any} src @param {any} o @param {any} t @param {any} R @returns {boolean} */
export function fits81(g, p, src, o, t, R) {
  void R;
  switch (t.t) {
    case 'iid81': return o.iid === t.i && o.ts === t.ts;
    case 'mire81': return (o.named?.mire || 0) > 0;
    // (Crown of Convergence: a color in common with the creature card on top of the library)
    case 'crown81': { const c = p.library[p.library.length - 1]; return !!c?.fx.type.creature && g.colorsOf(c).some((/** @type {string} */ x) => g.colorsOf(o).includes(x)); }
    // (Empty-Shrine Kannushi: a source that has a color of a permanent you control)
    case 'kann81': { const cs = g.colorsOf(o); return cs.length > 0 && p.battlefield.some((/** @type {any} */ x) => g.colorsOf(x).some((/** @type {string} */ c) => cs.includes(c))); }
    // ("can't be the target of blue or black spells": the source is a spell, not a permanent's ability)
    case 'spl81': return o.zone !== 'battlefield';
    default: return false;
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} a @param {any} R @returns {number} */
export function num81(g, p, src, a, R) {
  void g; void p; void R;
  switch (a.n) {
    case 'shift81': return a.which === 'p' ? src?.shift81 || 0 : 7 - (src?.shift81 || 0);
    case 'own81': return src?.own81?.[a.which] || 0;
    default: return 0;
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} c @param {any} R @param {(no: any) => any} one @returns {boolean} */
export function cond81(g, p, src, c, R, one) { void g; void p; void src; void c; void R; void one; return false; }
/** @param {any} g @param {any} w @param {any} s @param {any} q @param {any} info @param {string} ev @param {any} h @returns {any[]} */
export function match81(g, w, s, q, info, ev, h) {
  void g; void s; void ev;
  if (w.ev === 'forced81') return info.p === q.idx ? h.T() : [];
  if (w.ev === 'evid81') return info.p === q.idx ? h.T() : [];
  if (w.ev === 'clash81') return info.p === q.idx && (!w.won || info.won) ? h.T({ n: info.won ? 1 : 0 }) : [];
  return [];
}
/** @param {any} g @param {string} ev @param {any} info */
export function marks81(g, ev, info) {
  const o = info.o, note = (/** @type {any} */ x, /** @type {string} */ k, /** @type {any} */ v) => { x[k] = x[k]?.turn === g.turn ? { turn: g.turn, l: [...x[k].l, v] } : { turn: g.turn, l: [v] }; };
  if (ev === 'block' && o) for (const a of all(g)) if (a.blockedBy?.includes(o)) { note(a, 'met81', o.iid); note(o, 'met81', a.iid); note(a, 'metBy81', o.iid); a.metSince81 = o.metSince81 = true; }
  if (ev === 'damaged' && o && info.src50) {
    const b = info.src50; note(o, 'hurtBy81', { i: b.iid, n: info.n || 0, name: b.card?.name });
    if (b.fx?.type?.sorcery) b.sorc81 = { turn: g.turn, n: (b.sorc81?.turn === g.turn ? b.sorc81.n : 0) + (info.n || 0) };
    if (onBf(b) && g.attachments(b).some((/** @type {any} */ a) => a.fx.st67?.some((/** @type {any} */ x) => x.s === 'kumano81'))) o.exileDies67 = g.turn;
  }
  if (ev === 'playerDamaged50' && o) {
    const q = g.players[info.target ?? info.p];
    if (o.fx?.type?.sorcery) o.sorc81 = { turn: g.turn, n: (o.sorc81?.turn === g.turn ? o.sorc81.n : 0) + (info.n || 0) };
    if (q && o.fx?.type?.artifact) q.artHit81 = { turn: g.turn, n: (q.artHit81?.turn === g.turn ? q.artHit81.n : 0) + (info.n || 0) };
  }
  // (what it had been dealt damage by as it died: Krovikan Vampire asks at the end step)
  if (ev === 'leaveBf' && o && info.to === 'graveyard') o.slain81 = { turn: g.turn, l: o.hitBy67?.turn === g.turn ? [...o.hitBy67.l] : [] };
  if (ev === 'discard' && o && g.effectP != null && g.effectP !== info.p && g.opponents(g.players[info.p]).some((/** @type {any} */ q) => q.idx === g.effectP)) {
    g.fire('forced81', { o, p: info.p });
    const q = g.players[info.p]; if (q.pure81?.turn === g.turn && o.zone === 'graveyard') own(g, q.pure81.src, q, 'pure81b', [o]);
  }
  if ((ev === 'phaseOut81' || ev === 'phaseIn81') && o) { const id = (o.fx.st67 || []).find((/** @type {any} */ x) => x.s === 'phase81')?.[ev === 'phaseOut81' ? 'out' : 'in']; if (id) own(g, o, g.players[o.controller], id, []); }
  if (ev === 'upkeep') {
    for (const x of g.players[info.p]?.battlefield || []) if (x.tele81) { x.tele81--; x.exerted = true; }
    if (g.until81) for (const k of Object.keys(g.until81)) if (g.until81[k].pl === info.p && g.until81[k].turn < g.turn) { delete g.until81[k]; g._st67 = null; }
    const left = (g.tomb81 || []).filter((/** @type {any} */ x) => x.p === info.p); for (const x of left) own(g, x.src, g.players[x.p], 'tomb81b', []);
  }
  if (ev === 'drawStep' && g.asp81?.length) { const due = g.asp81.filter((/** @type {any} */ x) => x.q === info.p && x.turn < g.turn); g.asp81 = g.asp81.filter((/** @type {any} */ x) => !due.includes(x)); for (const x of due) own(g, x.src, g.players[x.p], 'asp81b', [], x.q); }
}
/** an action of single81.js put on the stack as a trigger @param {any} g @param {any} s @param {any} q @param {string} id @param {any[]} it @param {number | null} [pl] */
function own(g, s, q, id, it, pl = null) { g.queue.push({ o: s, effects: [{ k: 'do67', since: 67, ops: [{ op: 'own', w: { k: 'you' }, id }], text: s.card.name, keep: { it: it.map(c => ({ iid: c.iid, ts: onBf(c) ? c.ts : null })), pl, n: null } }], label: 'trigger', p: q }); }
/** @param {any} g @param {any} R @param {any} op @param {any} h the tools of play67.js one67 @returns {Promise<any>} */
export async function one81(g, R, op, h) { void g; void R; void op; void h; return undefined; }
/** kept up to date whenever the state is checked @param {any} g */
export function state81(g) {
  // ("sacrifice it when you lose control of ~": Seraph, Krovikan Vampire)
  if (g.bound81?.length) for (const b of [...g.bound81]) { const o = g.objects.get(b.o), s = g.objects.get(b.s), here = onBf(o) && o.ts === b.ts; if (here && onBf(s) && s.ts === b.sts && s.controller === b.ctl) continue; g.bound81 = g.bound81.filter((/** @type {any} */ x) => x !== b); if (here && o.controller === b.ctl) g.sacrifice(g.players[o.controller], o, ' (its master is gone)'); }
  // (Ogre Geargrabber: the Equipment comes off when its borrower loses it; "came under your control this turn")
  for (const o of all(g)) { if (o.gear81 != null && o.controller !== o.gear81) { o.gear81 = null; o.attachedTo = null; g._st67 = null; } if (o.ctlWas81 !== o.controller) { if (o.ctlWas81 != null) o.gained81 = g.turn; o.ctlWas81 = o.controller; } }
  for (const o of all(g)) if (o.chosenColor && o.color67 !== o.chosenColor && o.fx.st67?.some((/** @type {any} */ x) => x.s === 'hue81')) o.color67 = o.chosenColor;
}
void fits67; void num; void addCounters67; void onBf; void all; void mine;
/** @type {Map<string, any[]>} */ const SAID81 = new Map();
/** what a sentence means, read at rules 81 (for entries that do part of their work in plain words) @param {string} t @returns {any[]} */
export function said81(t) { let l = SAID81.get(t); if (!l) { const was = setV(81); try { l = (effects67(t) || []).flatMap((/** @type {any} */ e) => e.ops || []); } finally { setV(was); } if (!l.length) throw new Error(`not read: ${t}`); SAID81.set(t, l); } return l; }

// ---------- rules other modules ask about
/** damage moved, changed or prevented (614.9, 615.1): shields of this turn (`g.redir81`) and static abilities. A shield says what it
 * covers (`o` an object, `pl` a player, `side` a player and their permanents, `cre` creatures only), from which source (`by`), how much
 * (`n`, null for all; `once` for "the next time") and what happens instead (`do`).
 * @param {any} g @param {{ o?: any, q?: any }} to @param {number} n @param {any} src @param {boolean} combat @returns {number} */
export function soft81(g, to, n, src, combat) {
  const c = to.q || (to.o ? g.players[to.o.controller] : null), say = (/** @type {string} */ x) => g.log(x, { kind: 'minor', rule: '614.9' });
  const deal = (/** @type {any} */ t, /** @type {number} */ k, /** @type {any} */ by) => (t.o != null ? g.damageObj(g.objects.get(t.o), k, by, combat) : g.damagePlayer(g.players[t.q], k, by, combat));
  const alive = (/** @type {any} */ t) => (t.o != null ? onBf(g.objects.get(t.o)) : t.q != null && !g.players[t.q]?.lost);
  for (const r of g.redir81 || []) {
    if (n <= 0) break;
    if (r.turn !== g.turn || r.n === 0 || r.busy || (r.combat && !combat) || (r.by != null && src?.iid !== r.by)) continue;
    if (r.o != null ? to.o?.iid !== r.o : r.pl != null ? to.q?.idx !== r.pl : r.side != null ? c?.idx !== r.side || (!!to.o && r.cre && !to.o.fx.type.creature) : !r.any) continue;
    const t = r.do === 'ctl' ? { q: src?.controller } : r.to; if (['hit', 'ctl'].includes(r.do) && (!t || !alive(t) || (t.o != null ? to.o?.iid === t.o : to.q?.idx === t.q))) continue;
    const k = r.n == null ? n : Math.min(n, r.n); n -= k; r.n = r.once ? 0 : r.n == null ? null : r.n - k; r.sum = (r.sum || 0) + k; r.busy = true;
    try {
      const q = g.players[r.p], s = g.objects.get(r.s);
      if (r.do === 'hit' || r.do === 'ctl') { say(`${k} damage is dealt to ${t.o != null ? g.cn(g.objects.get(t.o)) : g.pn(g.players[t.q])} instead`); deal(t, k, src); }
      else if (r.do === 'destroy') { say(`${g.cn(to.o)} is destroyed instead of ${k} damage`); g.destroy(to.o); }
      else { say(`${k} damage is prevented`); if (r.do === 'refract' && alive(t)) deal(t, k, s); if (r.do === 'bone') for (const o of q.library.slice(-k).reverse()) g.move(o, 'exile'); if (r.do === 'shadow' && src?.card && g.colorsOf(src).includes('B')) { const m = g.lifeGain(q, k); q.life += m; g.log(`${g.pn(q)} gains ${m} life`, { kind: 'minor' }); g.fire('gainLife', { p: q.idx, n: m }); } }
    } finally { r.busy = false; }
  }
  if (n > 0 && src?.card) for (const x of g.mute81 || []) if (n > 0 && x.turn === g.turn && (!x.combat || combat) && (!x.creature || src.fx?.type?.creature) && g.colorsOf(src).some((/** @type {string} */ y) => x.c.includes(y))) { say(`${n} damage from ${g.cn(src)} is prevented`); n = 0; }
  if (n > 0 && to.q && !g.judge81 && (src?.fx?.type?.instant || src?.fx?.type?.sorcery) && src.controller !== to.q.idx) { const h = mine(g, 'judge81', to.q).find((/** @type {any} */ x) => x.s.chosenColor && g.colorsOf(src).includes(x.s.chosenColor)), q = g.players[src.controller]; if (h && q && !q.lost) { say(`${g.cn(h.s)}: ${n} damage is dealt to ${g.pn(q)} instead`); g.judge81 = true; try { g.damagePlayer(q, n, src, combat); } finally { g.judge81 = false; } return 0; } }
  if (n > 0) for (const { s } of has(g, 'half81')) if (n > 0) { n = Math.floor(n / 2); say(`${g.cn(s)}: half of the damage, ${n}`); }
  if (n > 0 && to.o && g.isA(to.o, 'cleric') && to.o.fx.type.creature) for (const { s } of mine(g, 'daunt81', c)) if (n > 0) { n--; say(`${g.cn(s)} prevents 1 damage to ${g.cn(to.o)}`); }
  if (n > 0 && to.o && !g.abilitiesOff(to.o) && to.o.fx.st67?.some((/** @type {any} */ x) => x.s === 'lichen81')) { say(`${n} damage to ${g.cn(to.o)} becomes -1/-1 counters`); addCounters67(g, to.o, '-1/-1', n, c); return 0; }
  return n;
}
/** may this card not be cast now? Hand to Hand (instants in combat), Firestorm Phoenix (until its owner's next turn) @param {any} g @param {any} p @param {any} o */
export const noCast81 = (g, p, o) => (o.shy81 != null && (g.players[o.owner].turnsTaken67 || 0) <= o.shy81 && o.zone === 'hand') || (!!o.fx.type.instant && g.phase === 'combat' && has(g, 'hand81').length > 0) || (void p, false);
/** "if ~ would die, …": where it goes @param {any} g @param {any} o @returns {string | null} */
export function dieTo81(g, o) { if (o.token || !o.fx.type.creature || g.abilitiesOff(o)) return null; const x = (o.fx.st67 || []).find((/** @type {any} */ y) => y.s === 'dieTo81'); if (!x) return null; if (x.to === 'hand') o.shy81 = g.players[o.owner].turnsTaken67 || 0; g.log(`${g.cn(o)} goes to its owner's ${x.to}${x.to === 'library' ? ' (on top)' : ''} instead of dying`, { kind: 'minor', rule: '614.6' }); return x.to; }
/** landwalk of other kinds: desertwalk, legendary landwalk @param {any} g @param {any} b @param {any} a */
export function walk81(g, b, a) { const w = [...(a.walk81?.turn === g.turn ? a.walk81.l : []), ...(g.abilitiesOff(a) ? [] : (a.fx.st67 || []).filter((/** @type {any} */ x) => x.s === 'walk81').map((/** @type {any} */ x) => x.w))]; return w.length > 0 && g.players[b.controller].battlefield.some((/** @type {any} */ l) => l.fx.type.land && w.some(x => (x === 'legendary' ? !!l.fx.type.legendary : g.isA(l, x)))); }
