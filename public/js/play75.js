// Plays the words reader75.js adds (rules 75): play74.js asks here for what it does not know itself.
import { fits67, cond, num, statics67, addCounters67 } from './play67.js';
import { effects67, setV } from './reader67.js';
import { parseCost } from './basics.js';
import { arrives75 } from './cards50.js';
import * as P76 from './play76.js';

const onBf = (/** @type {any} */ o) => o?.zone === 'battlefield';
const all = (/** @type {any} */ g) => g.alive().flatMap((/** @type {any} */ q) => q.battlefield);
const has = (/** @type {any} */ g, /** @type {string} */ kind) => statics67(g).filter(({ s, x }) => x.s === kind && !g.abilitiesOff(s) && (!x.cond || cond(g, g.players[s.controller], s, x.cond)));
const mine = (/** @type {any} */ g, /** @type {string} */ kind, /** @type {any} */ p) => has(g, kind).filter(({ s }) => s.controller === p.idx);

/** @param {any} g @param {any} p @param {any} src @param {any} o @param {any} t @param {any} R @returns {boolean} */
export function fits75(g, p, src, o, t, R) {
  void p;
  switch (t.t) {
    case 'notOwn75': return o.owner !== (R?.p || p).idx;
    case 'armed75': return all(g).some((/** @type {any} */ e) => e.attachedTo === o && e.fx.subtypes.includes('equipment') && (!t.leg || e.fx.type.legendary));
    case 'ctrs75': return (t.kind === 'any' ? Math.abs(o.counters || 0) + (o.loyalty || 0) + (o.timeCounters || 0) + (o.lore || 0) + Object.values(o.named || {}).reduce((/** @type {number} */ s, /** @type {any} */ v) => s + (Number(v) || 0), 0) : t.kind === '+1/+1' ? o.counters || 0 : o.named?.[t.kind] || 0) >= t.n;
    case 'active75': return (o.fx.abilities || []).length > 0;
    case 'atThem75': return !!src && o.attacking != null && !o.attackingObj && o.attacking === (src.enchantsPlayer ?? src.chosenPl68);
    case 'mutate75': return !!(o.fx.mutate || o.baseCard?.fx?.mutate || /^mutate /im.test(o.card.text || ''));
    case 'plain75': return !o.faceDown && !String(o.card.text || '').replace(/\([^)]*\)/g, '').trim() && !(o.tempKw?.size) && !(o.fx.kw?.size);
    case 'onTop75': return o.zone === 'library';
    case 'fromExile75': return (o.zone === 'stack' ? o.castFrom : o.zone) === 'exile';
    default: return P76.fits76(g, p, src, o, t, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} a @param {any} R @returns {number} */
export function num75(g, p, src, a, R) {
  void R;
  switch (a.n) {
    case 'half75': { const n = num(g, p, src, a.of, R); return a.up ? Math.ceil(n / 2) : Math.floor(n / 2); }
    case 'under75': return new Set(all(g).filter((/** @type {any} */ o) => o.attacking != null && !o.attackingObj).map((/** @type {any} */ o) => o.attacking)).size;
    case 'hit75': return p.hit75?.turn === g.turn ? p.hit75.l.length : 0;
    case 'fell75': return p.fell75?.turn === g.turn ? p.fell75[a.cre ? 'c' : 'n'] : 0;
    case 'sacs75': return p.sacs75?.turn === g.turn ? p.sacs75.l.length : 0;
    default: return P76.num76(g, p, src, a, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} c @param {any} R @param {(no: any) => any} one @returns {boolean} */
export function cond75(g, p, src, c, R, one) {
  void one;
  switch (c.t) {
    case 'exiled75': return g.players.reduce((/** @type {number} */ n, /** @type {any} */ q) => n + q.exile.length, 0) >= c.n;
    case 'died75': return p.dead75?.turn === g.turn && p.dead75.l.some((/** @type {any} */ o) => fits67(g, p, src, o, { ...c.f, ctl: null }, R));
    case 'sacd75': return p.sacs75?.turn === g.turn && p.sacs75.l.some((/** @type {any} */ o) => fits67(g, p, src, o, { ...c.f, ctl: null }, R));
    case 'bearer75': return !!src && p.ringBearer === src.iid;
    case 'lost75': return onBf(src?.attachedTo) && src.attachedTo.controller !== src.controller;
    case 'only75': { const o = R?.trig?.o, it = g.stack.find((/** @type {any} */ x) => x.o === o && !x.ability), l = it ? (it.targets || []).filter(Boolean).flatMap((/** @type {any} */ t) => (Array.isArray(t) ? t : [t])).filter((/** @type {any} */ t) => t.obj || t.player != null || t.spell) : []; return l.length > 0 && l.every((/** @type {any} */ t) => t.obj === src); }
    case 'ring75': return (p.ring || 0) >= c.n;
    default: return P76.cond76(g, p, src, c, R, one);
  }
}
/** @param {any} g @param {any} w @param {any} s @param {any} q @param {any} info @param {string} ev @param {any} h @returns {any[]} */
export function match75(g, w, s, q, info, ev, h) {
  void ev;
  if (w.ev === 'hurt75') return (w.self ? info.o === s : fits67(g, q, s, info.o, w.f)) && !(w.non && info.combat) && (!w.over || info.over > 0) && !(w.batch75 && s.hurt75 === `${g.turn}:${g.steps}`) ? ((s.hurt75 = w.batch75 ? `${g.turn}:${g.steps}` : null), [{ ...info, n: w.over ? info.over : info.n }]) : [];
  if (w.ev === 'exiled75') return info.from === 'graveyard' || (w.bf && info.from === 'battlefield') ? (s.out75 === `${g.turn}:${g.steps}` ? [] : ((s.out75 = `${g.turn}:${g.steps}`), h.T())) : [];
  if (/^(?:copied75|lore75|clashed75|activated75|taken75)$/.test(w.ev)) return info.p === q.idx ? h.T() : [];
  return P76.match76(g, w, s, q, info, ev, h);
}
/** @param {any} g @param {string} ev @param {any} info */
export function marks75(g, ev, info) {
  if (g.rules >= 76) P76.marks76(g, ev, info);
  const o = info.o, day = (/** @type {any} */ q, /** @type {string} */ k, /** @type {any} */ x) => { q[k] = q[k]?.turn === g.turn ? { ...q[k], l: [...q[k].l, x] } : { turn: g.turn, l: [x] }; };
  if (ev === 'damaged' && o && info.n > 0) { const over = o.fx.type.creature ? Math.max(0, Math.min(info.n, o.damage - g.toughness(o))) : 0; g.fire('hurt75', { o, n: info.n, over, combat: !!info.combat, p: o.controller }); }
  if (ev === 'leaveBf' && o && info.to === 'graveyard' && o.fx.type.creature && g.players[info.ctl]) day(g.players[info.ctl], 'dead75', o);
  if (ev === 'allyAttacks' && g.players[info.p]) for (const a of g.players[info.p].battlefield) if (a.attacking != null && !a.attackingObj && !(g.players[info.p].hit75?.turn === g.turn && g.players[info.p].hit75.l.includes(a.attacking))) day(g.players[info.p], 'hit75', a.attacking);
  if (ev === 'mutated68' && o) o.mut75 = { ts: o.ts, n: (o.mut75?.ts === o.ts ? o.mut75.n : 0) + 1 };
  if ((ev === 'anyCast' && o?.castFrom === 'exile') || (ev === 'landPlay' && o?.from67 === 'exile')) { const q = g.players[info.p]; if (q) q.exPlay75 = g.turn; }
  if (ev === 'crewed68' && o) o.crew75 = { turn: g.turn, l: [...(o.crew75?.turn === g.turn ? o.crew75.l : []), ...(info.os || []).map((/** @type {any} */ x) => x.iid)] };
  if (ev === 'damaged' && o && info.src50 && info.n > 0) { const w = o.hitBy75?.turn === g.turn ? o.hitBy75 : { turn: g.turn, l: {} }; w.l[info.src50.controller] = (w.l[info.src50.controller] || 0) + info.n; o.hitBy75 = w; }
  if (ev === 'copied68') g.fire('copied75', { o, p: info.p });
  if (ev === 'sac' && o && g.players[info.p]) day(g.players[info.p], 'sacs75', o);
  if (ev === 'toGy' && o) { o.gyFrom75 = info.from; const q = g.players[o.owner], w = q.fell75?.turn === g.turn ? q.fell75 : { turn: g.turn, n: 0, c: 0 }; if (!o.token) q.fell75 = { turn: g.turn, n: w.n + 1, c: w.c + (o.fx.type.creature ? 1 : 0) }; }
}
/** @param {any} g @param {any} R @param {any} op @param {any} h the tools of play67.js one67 @returns {Promise<any>} */
export async function one75(g, R, op, h) {
  const { p, src } = R, { S, objs, note, who } = h, person = !!p.agent.chooseCardsAsync;
  switch (op.op) {
    case 'clash75': { const q = g.players[src.attacking ?? -1] || g.opponents(p)[0]; return clash75(g, p, q, src, R); }
    case 'endCombat75': { if (g.phase !== 'combat') return false; for (const o of all(g)) { o.attacking = null; o.attackingObj = null; o.blocking = null; o.blockedBy = []; o.blocked = false; } g.endCombat75 = g.turn; g.log(`${S} ends the combat phase`, { kind: 'combat', rule: '724.1' }); return true; }
    case 'strip75': { for (const q of who()) { const l = q.library.slice(op.n); g.together(() => { for (const o of l) g.move(o, 'exile'); }); g.log(`${S}: ${g.pn(q)} exiles ${l.length} cards from their library`, { kind: 'removal' }); } return true; }
    case 'nextHas75': { (p.nextHas75 ||= []).push({ turn: g.turn, f: op.f, kw: op.kw }); g.log(`${S}: the next such spell ${g.pn(p)} casts this turn has ${op.kw}`, { kind: 'minor' }); return true; }
    case 'saddle75': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) { o.saddled35 = g.turn; g.log(`${g.cn(o)} becomes saddled`, { kind: 'minor', rule: '702.171b' }); } note(g, R, l); return l.length > 0; }
    case 'prep75': { const l = objs(g, R, op.on).filter((/** @type {any} */ o) => onBf(o) && (o.baseCard || o.frontCard || o.card).prepareFace); for (const o of l) g.prepare43(o); return l.length > 0; }
    case 'dye75': { const l = objs(g, R, op.on).filter(onBf), N5 = ['White', 'Blue', 'Black', 'Red', 'Green'], i = p.agent.pick67Async ? await p.agent.pick67Async(g, p, src, 'Which color?', N5) : 0; for (const o of l) { await h.run(g, { ...R, ctl: new Map(), it: [o] }, said75(`it becomes ${N5[i].toLowerCase()} until end of turn.`)); } return l.length > 0; }
    case 'fogged75': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) { o.fogged75 = { turn: g.turn, long: op.long ? p.idx : null, combat: op.combat, turns: p.turnsTaken67 || 0 }; g.log(`${S}: ${op.combat ? 'combat ' : ''}damage to and from ${g.cn(o)} is prevented${op.long ? ` until ${g.pn(p)}'s next turn` : ''}`, { kind: 'minor', rule: '615.1' }); } note(g, R, l); return l.length > 0; }
    case 'gainN75': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) await h.run(g, { ...R, ctl: new Map(), it: [o] }, said75(op.kw === 'afterlife' ? `it gains "when ~ dies, create ${op.n === 1 ? 'a' : op.n} 1/1 white and black spirit creature token${op.n === 1 ? '' : 's'} with flying" until end of turn.` : `it gains ${op.kw} ${op.n} until end of turn.`)); note(g, R, l); return l.length > 0; }
    case 'faceUp75': { const l = objs(g, R, op.on).filter((/** @type {any} */ o) => onBf(o) && o.faceDown && (o.faceFx || o.trueCard?.fx || {}).type?.creature !== false); for (const o of l) { g.restoreFace(o); g.log(`${S}: ${g.cn(o)} is turned face up`, { kind: 'minor', rule: '708.8' }); if (o.fx.turnedUp?.length) g.queue.push({ o, effects: o.fx.turnedUp, label: 'turned face up', p: g.players[o.controller] }); g.fire('faceUp67', { o, p: o.controller }); } return l.length > 0; }
    case 'skip75': { for (const q of who()) { if (op.s === 'combat phase') { q.skipCombat = true; g.log(`${g.pn(q)} will skip their next combat phase (${S})`, { kind: 'minor' }); } else await h.run(g, { ...R, p: q, ctl: new Map() }, said75(op.s === 'turn' ? 'skip your next turn.' : `skip your next ${op.s}.`)); } return true; }
    default: void person; return P76.one76(g, R, op, h);
  }
}
/** kept up to date whenever the state is checked @param {any} g */
export function state75(g) {
  if (g.rules >= 76) P76.state76(g);
  // (a keyword the next spell had is gone once it is off the stack)
  if (g.had75?.length) for (const o of [...g.had75]) if (o.zone !== 'stack') { g.had75.splice(g.had75.indexOf(o), 1); if (o.fx75 && !onBf(o)) o.fx = o.fx75; o.fx75 = null; if (o.zone === 'hand' && o.next75) (g.players[o.owner].nextHas75 ||= []).push(...o.next75.filter((/** @type {any} */ x) => !x.all)); if (o.zone === 'hand' && o.less75) (g.players[o.owner].nextLess75 ||= []).push(o.less75); o.next75 = null; o.less75 = null; }
  if (g.back75?.length) for (const b of [...g.back75]) if (b.turn !== g.turn || !onBf(b.o)) { g.back75.splice(g.back75.indexOf(b), 1); if (b.o.fx === b.now) b.o.fx = b.was; }
  // (an Equipment on a creature it can't be attached to comes off, 704.5n)
  if (statics67(g).some(({ x }) => x.s === 'fitOnly75')) for (const e of all(g)) if (e.attachedTo && (e.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'fitOnly75') && !fitsOn75(g, e, e.attachedTo)) { g.log(`${g.cn(e)} becomes unattached`, { kind: 'minor', rule: '704.5n' }); e.attachedTo = null; }
}
/** @type {Map<string, any[]>} */ const SAID75 = new Map();
/** what a sentence means, read at rules 75 (for entries that do part of their work in plain words) @param {string} t @returns {any[]} */
export function said75(t) { let l = SAID75.get(t); if (!l) { const was = setV(75); try { l = (effects67(t) || []).flatMap((/** @type {any} */ e) => e.ops || []); } finally { setV(was); } if (!l.length) throw new Error(`not read: ${t}`); SAID75.set(t, l); } return l; }
/** two players clash (701.23): each reveals the top card and may put it on the bottom; the higher mana value wins
 * @param {any} g @param {any} p @param {any} q @param {any} src @param {any} R */
export async function clash75(g, p, q, src, R) {
  const mv = []; if (!q) return false;
  for (const w of [p, q]) { const o = w.library[w.library.length - 1]; mv.push(o ? o.card.cmc || 0 : -1); if (!o) continue; g.log(`${g.pn(w)} reveals ${g.cn(o)} (clash)`, { kind: 'minor', rule: '701.23' }); const keep = w.agent.confirm67Async ? await w.agent.confirm67Async(g, w, src, `leave ${o.card.name} on top of your library`) : o.fx.type.land ? w.battlefield.filter((/** @type {any} */ x) => x.fx.type.land).length < 5 : w.agent.value(g, o) > 0.8; if (!keep) g.move(o, 'library', { bottom: true }); }
  const won = mv[0] > mv[1]; R.won = won; if (g.rules >= 81) { g.fire('clash81', { p: p.idx, won }); g.fire('clash81', { p: q.idx, won: mv[1] > mv[0] }); } if (won) g.fire('clashed75', { p: p.idx }); else if (mv[1] > mv[0]) g.fire('clashed75', { p: q.idx }); return won;
}

// ---------- rules other modules ask about
/** creatures that can't attack this player (not said of their planeswalkers) @param {any} g @param {any} o @param {number} target @param {any} obj */
export const ban75 = (g, o, target, obj) => !obj && has(g, 'noAt75').some(({ s, x }) => s.controller === target && fits67(g, g.players[target], s, o, x.f));
/** what an attacker costs @param {any} g @param {any} q the player under attack */
export const tax75 = (g, q) => mine(g, 'tax75', q).reduce((n, { s, x }) => n + num(g, q, s, x.n, {}), 0);
/** @param {any} g @param {any} p may this player not search libraries now? */
export const noSearch75 = (g, p) => { const hit = has(g, 'noSearch75').find(({ s, x }) => (x.who === 'any' ? !(s.paid75?.[p.idx] === g.turn) : g.opponents(g.players[s.controller]).includes(p))); if (hit) g.log(`${g.pn(p)} can't search (${g.cn(hit.s)})`, { kind: 'minor', rule: '701.23' }); return !!hit; };
/** entering that triggers nothing @param {any} g @param {any} o */
export const noEtb75 = (g, o) => !!o && has(g, 'noEtb75').some(({ s, x }) => fits67(g, g.players[s.controller], s, o, { ...x.f, ctl: null }));
/** the fields of a reading a keyword given to a spell fills @param {any} made @param {string} k @param {string} c */
export function gift75(made, k, c) {
  if (k === 'freerunning') made.freerun46 = c; else if (k === 'prowl') made.prowl46 = c; else if (k === 'warp') { made.dash = c; made.warp62 = c; } else if (k === 'casualty') made.casualty = +c; else if (k === 'demonstrate') made.demonstrate41 = true;
  else if (k === 'offspring') { made.kicker = c; made.offspring75 = true; }
  else if (k === 'cascade') made.cascade = true; else if (k === 'storm') made.storm = true; else if (k === 'convoke') made.convoke = true; else if (k === 'affinity for artifacts') made.affinity = 'artifact'; else return false;
  return true;
}
/** the next spell of a kind has a keyword @param {any} g @param {any} p @param {any} o as it is cast */
export function nextHas75(g, p, o) {
  if (p.nextLess75?.length) { const k = p.nextLess75.findIndex((/** @type {any} */ x) => x.turn === g.turn && fits67(g, p, o, o, { ...x.f, ctl: null })); o.less75 = null; if (k >= 0) { const [x] = p.nextLess75.splice(k, 1); o.less75 = x; (g.had75 ||= []).includes(o) || g.had75.push(o); } }
  const l = (p.nextHas75 || []).filter((/** @type {any} */ x) => x.turn === g.turn), hit = l.filter((/** @type {any} */ x) => (!x.all || o.zone === 'hand') && fits67(g, p, o, o, { ...x.f, ctl: null })); if (!hit.length) return;
  p.nextHas75 = l.filter((/** @type {any} */ x) => x.all || !hit.includes(x)); const made = { ...o.fx, kw: new Set(o.fx.kw) }; for (const x of hit) { made.kw.add(x.kw); gift75(made, x.kw, ''); } o.fx75 = o.fx; o.fx = made; o.next75 = hit; (g.had75 ||= []).push(o);
}
/** as a permanent enters @param {any} g @param {any} o */
export function enters75(g, o) {
  if (o.fx.type.aura) arrives75(g, o);
  if (o.kicked && o.fx.offspring75) g.queue.push({ o, effects: [{ k: 'copyToken', what: 'creature', of: '~', small: true }], label: 'offspring', p: g.players[o.controller] });
  for (const [k, n] of o.fx.enterCtr75 || []) addCounters67(g, o, k, n, g.players[o.controller]);
}
/** damage a permanent can't be dealt or deal now, and spells kept off by Rem Karolus @param {any} g @param {any} o the damaged permanent, or null @param {any} q the damaged player, or null @param {any} src @param {boolean} combat */
export function calm75(g, o, q, src, combat) {
  const on = (/** @type {any} */ x) => { const w = x?.fogged75; if (!w || !onBf(x) || (w.combat && !combat)) return false; return w.long == null ? w.turn === g.turn : (g.players[w.long].turnsTaken67 || 0) === w.turns; };
  if (on(o) || on(src)) return true;
  const who = q || (o ? g.players[o.controller] : null); if (!who || !src?.fx || onBf(src) || src.fx.type.permanent && src.zone !== 'stack') return false;
  return (src.zone === 'stack' || src.fx.type.instant || src.fx.type.sorcery) && mine(g, 'noSpell75', who).some(({ s }) => s !== o);
}
/** @param {any} g @param {any} o a permanent that would transform */
export const noTurn75 = (g, o) => has(g, 'noTurn75').some(({ s, x }) => fits67(g, g.players[s.controller], s, o, x.f));
/** @param {any} g @param {any} p more cards for each draw */
export const plusDraw75 = (g, p) => mine(g, 'plusDraw75', p).length;
/** @param {any} g @param {any} o its power and toughness from Knight of New Alara */
export const alara75 = (g, o) => { if (g.in75 || !o.fx.type.creature) return 0; if (!statics67(g).some(({ x }) => x.s === 'alara75')) return 0; g.in75 = true; try { const c = g.colorsOf(o).filter((/** @type {string} */ x) => x !== 'C').length; return c < 2 ? 0 : has(g, 'alara75').filter(({ s }) => s !== o && s.controller === o.controller).length * c; } finally { g.in75 = false; } };
/** may this Equipment or Aura be attached to that creature? @param {any} g @param {any} e @param {any} o */
export const fitsOn75 = (g, e, o) => (e.fx.st67 || []).every((/** @type {any} */ x) => x.s !== 'fitOnly75' || fits67(g, g.players[e.controller], e, o, x.f));
/** "each mode must target a different player": no more modes than there are players to target @param {any} g @param {any} p @param {any[]} l the effects of the chosen modes @returns {any[]} */
export function apart75(g, p, l) {
  const is = (/** @type {any} */ e) => e.k === 'aim67' && e.a?.apart74; if (l.filter(is).length < 2) return l; const max = l.find(is).a.player === 'opp' ? g.opponents(p).filter((/** @type {any} */ q) => !q.lost).length : g.alive().length;
  let n = 0; return l.filter(e => { if (is(e)) n++; return n <= max; });
}
/** @param {any} g @param {any} p an enchanted player who may only use mana and loyalty abilities */
export const mum75 = (g, p) => has(g, 'mum75').some(({ s }) => s.enchantsPlayer === p.idx);
void parseCost;
/** held until a player's next turn: it can't attack, block or use its abilities (Linvala) @param {any} g @param {any} o */
export const held75 = (g, o) => !!o.held75 && !g.players[o.held75.p].lost && (g.players[o.held75.p].turnsTaken67 || 0) === o.held75.turns;
/** creatures of a player's opponents enter tapped until that player's next turn (Cone of Cold) @param {any} g @param {any} o */
export const chilled75 = (g, o) => (!!o.slow75 && o.fx.type.land) || o.fx.type.creature && g.players.some((/** @type {any} */ q) => q.coneT75 != null && !q.lost && q.coneT75 === (q.turnsTaken67 || 0) && g.opponents(q).some((/** @type {any} */ x) => x.idx === o.controller));
/** {2} more for an exiled card (Soul Partition), less for a spell that has affinity now @param {any} g @param {any} p @param {any} o */
export const more75 = (g, p, o) => (o.more75 && (o.zone === 'exile' || (o.zone === 'stack' && o.castFrom === 'exile')) ? o.more75 : 0) - ((p.nextHas75 || []).some((/** @type {any} */ x) => x.turn === g.turn && x.kw === 'affinity for artifacts' && fits67(g, p, o, o, { ...x.f, ctl: null })) ? p.battlefield.filter((/** @type {any} */ x) => x.fx.type.artifact).length : 0) - (o.less75 ? o.less75.n : (p.nextLess75 || []).find((/** @type {any} */ x) => x.turn === g.turn && fits67(g, p, o, o, { ...x.f, ctl: null }))?.n || 0);
/** @param {any} g @param {any} q */
export const noLose75 = (g, q) => mine(g, 'noLoseYou75', q).length > 0;
/** @param {any} g @param {any} p Sagas may start on a later chapter (Barbara Wright) */
export const ahead75 = (g, p) => mine(g, 'ahead75', p).length > 0;
/** copies of a permanent spell become tokens (707.10f): casualty, replicate, demonstrate @param {any} g @param {any} p @param {any} o @param {number} n @param {any} other the opponent who demonstrates too */
export function copies75(g, p, o, n, other) {
  for (const q of [...(other ? [other, p] : []), ...Array(n).fill(p)]) { const c = g.createCopy(q, o, false); if (!c) continue; g.fire('copied75', { p: q.idx, o }); if (c.fx.saga) { c.lore = 1; g.chapter(c); } if (o.attachedTo && c.fx.type.aura) c.attachedTo = o.attachedTo; g.trigger(c, 'etb'); g.log(`A copy of ${g.cn(o)} enters as a token under ${g.pn(q)}'s control`, { kind: 'minor', rule: '707.10f' }); }
}
