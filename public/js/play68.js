// Plays the words reader68.js adds (rules 68): play67.js asks here for an action, a condition, an amount, an event or a
// static ability it does not know. The state while something resolves (R) is play67.js's own.
import { parseCost } from './basics.js';
import { analyzeCard } from './effects.js';
import { pays68 } from './mana68.js';
import { esc, shuffle } from './util.js';
import { fits67, cond, num, players67, pool67, stat67, statics67 } from './play67.js';
import * as P69 from './play69.js';
import * as P70 from './play70.js';
import * as P72 from './play72.js';
import * as P73 from './play73.js';
import * as P74 from './play74.js';
import * as P77 from './play77.js';

const onBf = (/** @type {any} */ o) => o?.zone === 'battlefield';
const all = (/** @type {any} */ g) => g.alive().flatMap((/** @type {any} */ q) => q.battlefield);
const cmp = (/** @type {number} */ a, /** @type {string} */ op, /** @type {number} */ b) => (op === '<=' ? a <= b : op === '>=' ? a >= b : a === b);
const COL = /** @type {Record<string, string>} */ ({ W: 'plains', U: 'island', B: 'swamp', R: 'mountain', G: 'forest' });
const LANDC = /** @type {Record<string, string>} */ ({ plains: 'W', island: 'U', swamp: 'B', mountain: 'R', forest: 'G' });
/** a count of something a player did this turn @param {any} g @param {any} p @param {string} k */
export const turnN = (g, p, k) => (p[k]?.turn === g.turn ? p[k].n : 0);
/** @param {any} g @param {any} p @param {string} k */
const bump = (g, p, k) => { p[k] = { turn: g.turn, n: turnN(g, p, k) + 1 }; };

// ---------- filters, players, amounts, conditions
/** the ends of a noun phrase reader68.js adds @param {any} g @param {any} p @param {any} src @param {any} o @param {any[]} l @param {any} R @returns {boolean} */
export function fits68(g, p, src, o, l, R) {
  const it = () => R.trig?.that || R.it?.[0] || R.trig?.o;
  return l.every(t => {
    switch (t.t) {
      case 'hasX': return /\{X\}/i.test(o.card.manaCost || '');
      case 'chosenName': return !!(src?.chosenName68 || src?.chosenName51) && o.card.name === (src.chosenName68 || src.chosenName51);
      case 'chosenKind': return !!src?.chosenKind68 && !!o.fx.type[src.chosenKind68];
      case 'notChosen': return t.w === 'type' ? !(src?.chosenType && g.isA(o, src.chosenType)) : !(src?.chosenColor && g.colorsOf(o).includes(src.chosenColor));
      case 'sameName': { const x = it(); return !!x && x.card.name === o.card.name; }
      case 'gyTurn': return o.gy68?.turn === g.turn && (!t.bf || o.gy68.from === 'battlefield');
      case 'didNot': return t.d === 'attack' ? o.attackedTurn35 !== g.turn : o.enteredTurn !== g.turn;
      case 'sharesImprint': return g.players.some((/** @type {any} */ q) => q.exile.some((/** @type {any} */ x) => x.with67 === src?.iid && ['creature', 'artifact', 'enchantment', 'instant', 'sorcery', 'planeswalker', 'land', 'battle'].some(k => o.fx.type[k] && x.fx.type[k])));
      case 'notIid': return o.iid !== t.iid;
      case 'imprintName': return g.players.some((/** @type {any} */ q) => q.exile.some((/** @type {any} */ x) => x.with67 === src?.iid && x.card.name === o.card.name));
      case 'hitBySelf': return o.hitBy67?.turn === g.turn && o.hitBy67.l.includes(src?.iid);
      case 'vanilla': return !String(o.card.text || '').replace(/\([^)]*\)/g, '').trim();
      case 'kwText': { const w = t.w === 'mana ability' ? !!o.fx.mana || (o.fx.abilities || []).some((/** @type {any} */ a) => a.effects?.some((/** @type {any} */ e) => e.k === 'addMana')) : new RegExp(`\\b${t.w}\\b`, 'i').test(String(o.card.text || '').replace(/\([^)]*\)/g, '')); return w === !t.no; }
      case 'notNamed': return o.card.name.toLowerCase() !== t.n;
      case 'ctlEnch': return o.controller === src?.enchantsPlayer;
      case 'ctlActive': return o.controller === g.active;
      case 'kicked': return !!o.kicked;
      case 'shares': { const x = it(); return !!x && x !== o && (t.w === 'creature' ? !!o.fx.type.creature && !!x.fx.type.creature && (o.fx.kw.has('changeling') || x.fx.kw.has('changeling') || o.fx.subtypes.some((/** @type {string} */ s) => x.fx.subtypes.includes(s))) : ['creature', 'artifact', 'enchantment', 'instant', 'sorcery', 'planeswalker', 'land', 'battle'].some(k => o.fx.type[k] && x.fx.type[k])); }
      default: return P69.fits69(g, p, src, o, t, R);
    }
  });
}
/** @param {any} g @param {any} p @param {any} src @param {any} w @param {any} R @returns {any[]} */
export function players68(g, p, src, w, R) {
  const L = (/** @type {any} */ q) => (q && !q.lost ? [q] : []);
  if (w.k === 'chosen68') return L(g.players[src?.chosenPl68 ?? -1]);
  if (w.k === 'atkPl68') return L(g.players[R?.trig?.p ?? g.active]);
  if (w.k === 'monarch68') return L(g.players[g.monarch ?? -1]);
  if (w.k === 'left68') return L(g.order(p.idx).filter((/** @type {any} */ q) => !q.lost && q !== p)[0]);
  if (w.k === 'right68') return L(g.order(p.idx).filter((/** @type {any} */ q) => !q.lost && q !== p).pop());
  return P69.players69(g, p, src, w, R);
}
/** @param {any} g @param {any} p @param {any} src @param {any} a @param {any} R @returns {number} */
export function num68(g, p, src, a, R) {
  switch (a.n) {
    case 'shatter68': { const x = R.x ?? R.ctx?.x ?? src?.castX ?? 0; return x >= 6 ? 2 * x : x; }
    case 'castMv68': return g.castThisTurn(p).filter((/** @type {any} */ o) => o !== src).reduce((/** @type {number} */ n, /** @type {any} */ o) => n + (o.card.cmc || 0), 0);
    case 'max0': return Math.max(0, num(g, p, src, a.a, R));
    case 'mostHand68': return Math.max(0, ...g.opponents(p).map((/** @type {any} */ q) => q.hand.length));
    case 'start68': return g.startLife ?? 40;
    case 'diff68': return new Set(pool67(g, p, src, a.f, R).map(o => (a.by === 'name' ? o.card.name : stat67(g, o, a.by)))).size;
    case 'cmdCasts68': return Object.values(p.castCount || {}).reduce((s, n) => s + Number(n), 0);
    case 'casts68': return R.trig?.o ? (p.castCount?.[R.trig.o.iid] || 0) : 0;
    case 'oppsWho68': return (a.all ? g.alive() : g.opponents(p)).filter((/** @type {any} */ q) => cond(g, p, src, a.c, { ...R, pl: q.idx })).length;
    case 'gy68': return players67(g, p, src, a.w, R).reduce((s, q) => s + q.graveyard.length, 0);
    case 'turnN68': return turnN(g, p, a.key);
    case 'sacN68': return (p.sacs68?.turn === g.turn ? p.sacs68.l : []).filter((/** @type {any} */ o) => fits67(g, p, src, o, { ...a.f, ctl: null }, R)).length;
    default: return P69.num69(g, p, src, a, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} c @param {any} R @param {(no: any) => any} one @returns {boolean} */
export function cond68(g, p, src, c, R, one) {
  const ps = (/** @type {string} */ w) => (w === 'you' ? [p] : /opponent/.test(w) ? g.opponents(p) : w === 'a player' ? g.alive() : players67(g, p, src, { k: /defending/.test(w) ? 'def' : 'that' }, R));
  switch (c.t) {
    case 'true68': return true;
    case 'extra68': return c.w === 'gift' ? !!src?.gift39 : c.w === 'team' ? !!src?.teamwork43 : !!(src?.kicked || R.ctx?.kicked);
    case 'treasure68': return !!((c.it && R.trig?.o) || src)?.treasure68;
    case 'notFirst68': return g.firstPlayer != null && g.firstPlayer !== p.idx;
    case 'castHand68': return g.castThisTurn(p).some((/** @type {any} */ o) => o.castFrom === 'hand');
    case 'sameN68': { /** @type {Record<string, number>} */ const n = {}; for (const o of p.battlefield) if (fits67(g, p, src, o, c.f, R)) n[o.card.name] = (n[o.card.name] || 0) + 1; return Object.values(n).some(x => x >= c.n); }
    case 'zoneN68': return ps(c.w).some((/** @type {any} */ q) => cmp(q[c.z].length, c.op, c.n));
    case 'anyAtk68': return g.players.some((/** @type {any} */ q) => q.attackedTurn === g.turn);
    case 'landPlayed68': return g.active === p.idx ? p.landsPlayed > 0 : false;
    case 'pctr68': return ps(c.w).some((/** @type {any} */ q) => (q[c.kind] || 0) >= c.n);
    case 'acts68': return (src?.used67?.turn === g.turn ? Math.max(0, ...Object.values(src.used67.n).map(Number)) : 0) >= c.n;
    case 'firstTime68': { if (!src) return false; const k = src.res68; src.res68 = { turn: g.turn }; return k?.turn !== g.turn; }
    case 'plHit68': return (R.dealt || 0) > 0 && R.pl != null;
    case 'hitOpp68': return one(c.of)?.hitPl68 === g.turn;
    case 'putCtr68': return p.putCtr68 === g.turn;
    default: return P69.cond69(g, p, src, c, R, one);
  }
}

// ---------- events
/** more events: which watchers they wake (play67.js EVMAP) @type {Record<string, string[]>} */
export const EV68 = { minusPut50: ['minus69'], milled69: ['milled69', 'milled72'], youTarget69: ['youTarget69'], damaged: ['dmg', 'hurt', 'hurtBy69'], copied68: ['copied'], mutated68: ['mutated'], manaTap50: ['manaTap'], attached68: ['attached'], unattached68: ['unattached'], crews68: ['crews'], crewed68: ['crewed'], activated50: ['activated'], monarch68: ['monarch'], loyalty68: ['loyalty'], prevented68: ['prevented'], lostGame68: ['lostGame'], anyCtr68: ['ctrPut'], level68: ['level'], paid73: ['paid73'], final72: ['final72'], foretold72: ['foretold72'], ninja72: ['ninja72'], untapStep72: ['untapStep72'], fought72: ['fought72'], door68: ['door'], unlocked68: ['unlocked'], endCombat67: ['endCombat'], toGy: ['toGy', 'toGySelf'] };
/** @param {any} g @param {any} w @param {any} s @param {any} q @param {any} info @param {string} ev @param {any} h { whoOk, obj, T } @returns {any[]} */
export function match68(g, w, s, q, info, ev, h) {
  switch (w.ev) {
    case 'copied': return h.whoOk(w.who, info.p) && fits67(g, q, s, info.o, w.f, { trig: info }) ? h.T() : [];
    case 'mutated': return info.o === s ? h.T() : [];
    case 'manaTap': return (!w.who || h.whoOk(w.who, info.p)) && h.obj(info.o) ? h.T() : [];
    case 'attached': return info.o === s ? [{ o: s, that: info.that, p: info.that?.controller }] : [];
    case 'unattached': return info.o === s ? [{ o: s, that: info.that, p: info.that?.controller }] : [];
    case 'crews': return info.o === s && (w.how68 === 'both' || w.how68 === (info.how || 'crew')) ? [{ o: s, that: info.that, p: info.p }] : [];
    case 'crewed': return info.o === s ? h.T() : [];
    case 'activated': return (!w.who || h.whoOk(w.who, info.p)) && (!(w.f || w.att) || h.obj(info.o)) ? h.T() : [];
    case 'monarch': case 'lostGame': return h.whoOk(w.who, info.p) && !(w.ev === 'monarch' && w.who === 'opp' && info.p === q.idx) ? h.T() : [];
    case 'loyalty': return h.whoOk(w.who, info.p) && (!(w.f || w.att) || h.obj(info.o)) ? h.T() : [];
    case 'prevented': return h.whoOk(w.who, info.p) ? h.T() : [];
    case 'level': return info.o === s && info.n === w.n ? h.T() : [];
    case 'door': return info.o === s && info.fx.w67?.some((/** @type {any} */ y) => y.w === w) ? h.T() : [];
    case 'unlocked': return h.whoOk(w.who, info.p) ? h.T() : [];
    case 'endCombat': return w.whose === 'any' || info.p === q.idx ? [{ p: info.p }] : [];
    case 'toGySelf': return info.o === s && (w.from !== 'your library' || info.from === 'library') ? h.T() : [];
    default: return P69.match69(g, w, s, q, info, ev, h);
  }
}
/** a trigger that only adds mana when something is tapped for mana is a mana ability itself (605.1b): it adds it at once
 * @param {any} g @param {any} w @param {any} s @param {any} q @param {any} trig @returns {boolean} */
export function manaNow68(g, w, s, q, trig) {
  const ops = w.effects.length === 1 && w.effects[0].k === 'do67' ? w.effects[0].ops : null;
  if (w.w.ev !== 'manaTap' || !ops || !ops.every((/** @type {any} */ o) => o.op === 'mana')) return false;
  for (const o of ops) {
    const R = { p: q, src: s, trig, it: null, ctl: new Map() }, who = players67(g, q, s, o.w || { k: 'you' }, R), n = o.n == null ? 1 : num(g, q, s, o.n, R);
    for (const t of who) for (let k = 0; k < Math.min(99, n); k++) for (const c of symsOf(g, s, o, trig)) t.pool.push({ colors: c === '*' ? ['W', 'U', 'B', 'R', 'G'] : c.split('') });
  }
  return true;
}
/** @param {any} g @param {any} s @param {any} o @param {any} trig @returns {string[]} */
export function symsOf(g, s, o, trig) {
  if (o.chosen68) return [s.chosenColor || 'C'];
  if (o.same68) { const c = trig?.o?.fx.mana?.colors || trig?.o?.lki?.mana || ['C']; return [c.join('')]; }
  void g; return o.any ? ['*'] : o.syms;
}

// ---------- actions
/** @param {any} g @param {any} R @param {any} op @param {any} h the tools of play67.js one67 @returns {Promise<any>} undefined: not an action of this file */
export async function one68(g, R, op, h) {
  const { p, src } = R, { S, N, who, old, get, objs, note, life } = h;
  switch (op.op) {
    case 'rest68': {
      const l = (R.pile || []).filter((/** @type {any} */ o) => ['library', 'exile', 'graveyard'].includes(o.zone) && !onBf(o) && !(op.to === 'graveyard' && o.zone === 'graveyard'));
      if (op.to === 'top') return l.length > 0;
      if (op.to === 'hand' || op.to === 'exile') { for (const o of l) if (o.zone !== op.to) g.move(o, op.to); return l.length > 0; }
      if (op.to === 'graveyard') { for (const o of l) g.move(o, 'graveyard'); return l.length > 0; }
      shuffle(l, g.rand);
      for (const o of l) { const q = g.players[o.owner]; if (o.zone !== 'library') g.move(o, 'library'); const i = q.library.indexOf(o); if (i >= 0) { q.library.splice(i, 1); q.library.unshift(o); } if (op.to === 'shuffle') shuffle(q.library, g.rand); }
      return l.length > 0;
    }
    case 'handIf68': { const l = (R.it || []).filter((/** @type {any} */ o) => o.zone === 'exile'); for (const o of l) g.move(o, 'hand'); return l.length > 0; }
    case 'copyCard68': {
      const l = []; for (const o of R.it || []) { if (o.fx.type.land) continue; const c = g.mk(o.card, p, { token: true }); c.zone = 'exile'; c.spellCopy = true; c.copy68 = true; p.exile.push(c); l.push(c); }
      if (l.length) g.log(`${g.pn(p)} copies ${l.map(o => g.cn(o)).join(', ')} (${S})`, { kind: 'minor', rule: '707.12' }); R.copies68 = l; return l.length > 0;
    }
    case 'castCopy68': {
      let n = 0;
      for (const o of R.copies68 || []) {
        if (o.zone !== 'exile') continue; if (!op.free) o.mayPlay = { p: p.idx, until: g.turn, castOnly: true };
        if (await h.yes(g, p, o, `cast the copy of ${o.card.name}${op.free ? ' without paying its mana cost' : ''}`, () => true) && await g.cast(p, o, { mode: op.free ? { alt: 'free' } : g.castMode(p, o) || { alt: null } })) n++;
        else if (o.zone === 'exile') { const i = p.exile.indexOf(o); if (i >= 0) p.exile.splice(i, 1); o.zone = 'gone'; }
      }
      return n > 0;
    }
    case 'castSlot': { const o = objs(g, R, op.on)[0]; if (!o || o.fx.type.land || !['graveyard', 'exile', 'hand'].includes(o.zone)) return false; if (!op.free) o.mayPlay = { p: p.idx, until: g.turn, castOnly: true }; if (!await h.yes(g, p, o, `cast ${o.card.name}${op.free ? ' without paying its mana cost' : ''}`, () => true)) return false; R.it = [o]; if (op.gone68) o.gone68 = true; const r = await g.cast(p, o, { mode: op.free ? { alt: 'free' } : g.castMode(p, o) || { alt: null } }); if (!r) o.gone68 = false; return !!r; }
    case 'copyN68': { const n = Math.min(40, N(op.n)); for (let k = 0; k < n && !g.over; k++) await old({ k: 'copyTrig' }); return n > 0; }
    case 'lureAll68': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) o.lure67 = o.lureAll68 = g.turn; return l.length > 0; }
    case 'landType68': {
      const l = objs(g, R, op.on).filter((/** @type {any} */ o) => onBf(o) && o.fx.type.land); if (!l.length) return false; let t = op.to;
      if (t === 'pick') { const L = Object.values(COL); t = p.agent.pick67Async ? L[await p.agent.pick67Async(g, p, src, 'Choose a basic land type', L)] || L[0] : l[0].controller === p.idx ? L.find(x => p.hand.some((/** @type {any} */ c) => (c.card.manaCost || '').includes(`{${LANDC[x]}}`)) && !p.battlefield.some((/** @type {any} */ y) => y.fx.type.land && g.isA(y, x))) || 'island' : 'island'; }
      for (const o of l) { o.fx = { ...o.fx, subtypes: [t], mana: { amount: 1, colors: [LANDC[t]], sac: false }, abilities: [] }; o.crewed = true; g.log(`${g.cn(o)} becomes ${/^i/.test(t) ? 'an' : 'a'} ${t} until end of turn (${S})`, { kind: 'minor', rule: '305.7' }); }
      note(g, R, l); return true;
    }
    case 'golem68': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) { const v = o.card.cmc || 0; if (!o.fx.type.creature) { o.fx = { ...o.fx, type: { ...o.fx.type, creature: true, artifact: true } }; o.crewed = true; } o.animPT = { p: v, t: v, turn: g.turn, ts: ++g.tsN }; } g._st67 = null; note(g, R, l); return l.length > 0; }
    case 'swap68': { const a = objs(g, R, op.a)[0], b = (await get(op.b, -1, 'exchange'))[0]; if (!onBf(a) || !onBf(b) || a.controller === b.controller) return false; const x = a.controller, y = b.controller; g.swap69 = g.rules >= 69; try { await old({ k: 'steal', what: 'permanent' }, g.players[y], src, [{ obj: a }]); await old({ k: 'steal', what: 'permanent' }, g.players[x], src, [{ obj: b }]); } finally { g.swap69 = false; } g.log(`${g.pn(g.players[x])} and ${g.pn(g.players[y])} exchange control of ${g.cn(a)} and ${g.cn(b)}`, { kind: 'removal', rule: '701.12a' }); note(g, R, [a, b]); return true; }
    case 'spill68': { const o = R.it?.[0], n = R.excess || 0, q = o && g.players[R.ctl.get(o.iid) ?? o.owner]; if (!q || q.lost || n <= 0) return false; g.damagePlayer(q, n, src, false); g.log(`${S}: ${n} excess damage is dealt to ${g.pn(q)}`, { kind: 'damage' }); return true; }
    case 'state68': { const l = (R.it || []).filter(onBf); for (const o of l) { if (op.tapped) o.tapped = true; if (op.att && g.phase === 'combat' && g.active === o.controller) { const at = src?.attacking ?? R.trig?.target ?? g.opponents(p)[0]?.idx; if (at != null) Object.assign(o, { attacking: at, blockedBy: [], blocked: false }); } } return l.length > 0; }
    case 'mustAt68': { const q = players67(g, p, src, op.w, R)[0], l = objs(g, R, op.on).filter(onBf); for (const o of l) { o.mustAttack27 = g.turn; if (q) o.mustAt68 = { turn: g.turn, p: q.idx }; } return l.length > 0; }
    case 'noGain68': for (const q of who()) { q.noGain68 = g.turn; g.log(`${g.pn(q)} can't gain life this turn (${S})`, { kind: 'minor' }); } return true;
    case 'noLand68': for (const q of who()) { q.noLand68 = g.turn; g.log(`${g.pn(q)} can't play lands this turn (${S})`, { kind: 'minor' }); } return true;
    case 'skipTurn68': for (const q of who()) { q.skipTurn68 = (q.skipTurn68 || 0) + 1; g.log(`${g.pn(q)} will skip their next turn (${S})`, { kind: 'turn', rule: '500.11' }); } return true;
    case 'skipStep68': for (const q of who()) { (q.skipStep68 ||= {})[op.s] = (q.skipStep68[op.s] || 0) + 1; g.log(`${g.pn(q)} will skip their next ${op.s} step (${S})`, { kind: 'minor', rule: '500.11' }); } return true;
    case 'noMaxTurn68': for (const q of who()) q.noMaxTurn68 = (q.turnsTaken67 || 0) + 1; return true;
    case 'uncounter68': for (const q of who()) q.uncount68 = { turn: g.turn, creature: op.creature }; return true;
    case 'hexYou68': p.hex67 = g.turn; g.log(`${g.pn(p)} has hexproof this turn (${S})`, { kind: 'minor' }); return true;
    case 'hexFrom68': { if (op.you) p.hexFrom68 = { turn: g.turn, l: op.l }; const l = op.on ? objs(g, R, op.on).filter(onBf) : []; for (const o of l) o.hexFrom68 = { turn: g.turn, l: [...(o.hexFrom68?.turn === g.turn ? o.hexFrom68.l : []), ...op.l] }; if (l.length) note(g, R, l); g.log(`${S}: hexproof from ${op.l.map((/** @type {any} */ f) => f.alts[0][0]).join(' and ')} this turn`, { kind: 'minor', rule: '702.11d' }); return true; }
    case 'floor68': p.floor68 = { turn: g.turn, n: op.n }; g.log(`${g.pn(p)}'s life total can't be reduced below ${op.n} by damage this turn (${S})`, { kind: 'minor' }); return true;
    case 'forEach68': { const l = pool67(g, p, src, op.f, R); let any = false; for (const o of l) { const R2 = { ...R, it: [o], pl: null, trig: { ...(R.trig || {}), o, that: o }, ctl: new Map([...R.ctl, [o.iid, o.controller]]) }; await h.run(g, R2, op.body); any ||= !!R2.did; } R.n = l.length; return any; }
    case 'forPl68': { const l = players67(g, p, src, op.w, R); for (const q of l) { const R2 = { ...R, pl: q.idx, it: null, trig: { ...(R.trig || {}), target: q.idx } }; await h.run(g, R2, op.body); } return l.length > 0; }
    case 'discAny68': { let n = 0; const gone = []; for (const q of who()) { const l = await h.pick(g, q, q.hand.filter((/** @type {any} */ o) => o !== src), 0, op.max ? N(op.max) : 99, `${S}: discard ${op.max ? `up to ${N(op.max)}` : 'any number of'} cards`, -1), k = q.agent.chooseCardsAsync ? l : [...q.hand].filter((/** @type {any} */ o) => o !== src && q.agent.value(g, o) < 1.2).slice(0, op.max ? N(op.max) : 99); if (k.length) g.discard(q, k, ` (${S})`); n += k.length; gone.push(...k); } R.n = n; R.it = gone; return n > 0; }
    case 'revRand68': { const got = []; for (const q of who()) { const h2 = [...q.hand]; for (let k = N(op.n); k > 0 && h2.length; k--) got.push(...h2.splice(Math.floor(g.rand() * h2.length), 1)); if (got.length) g.log(`${g.pn(q)} reveals ${got.map(o => g.cn(o)).join(', ')} at random (${S})`, { kind: 'minor' }); R.pl = q.idx; } R.it = got; R.n = got.length; return got.length > 0; }
    case 'swapLife68': { const a = players67(g, p, src, op.a, R)[0], b = players67(g, p, src, op.b, R)[0]; if (!a || !b || a === b) return false; const x = a.life, y = b.life; for (const [q, v] of [[a, y], [b, x]]) { const d = v - q.life; life(g, q, d > 0 ? g.lifeGain(q, d) : d); } g.log(`${g.pn(a)} and ${g.pn(b)} exchange life totals: ${a.life} and ${b.life} (${S})`, { kind: 'minor', rule: '119.7' }); return true; }
    case 'sacHalf68': { const gone = []; for (const q of who()) { const l = q.battlefield.filter((/** @type {any} */ o) => fits67(g, p, src, o, { ...op.f, ctl: null }, R)), n = op.up ? Math.ceil(l.length / 2) : Math.floor(l.length / 2), k = await h.pick(g, q, l, n, n, `${S}: choose ${n} to sacrifice`, -1); for (const o of k) { g.sacrifice(q, o, ` (${S})`); gone.push(o); } } R.it = gone; R.n = gone.length; return gone.length > 0; }
    case 'endTurn68': await old({ k: 'c50', id: 'endTurn', since: 50 }); return true;
    case 'dblPow68': { const l = (await get(op.on, 1, 'double')).filter(onBf); for (const o of l) { const a = Math.max(0, g.power(o)), b = Math.max(0, g.toughness(o)); o.tempP += a; if (op.t) o.tempT += b; } if (l.length) g.log(`${S}: ${l.map((/** @type {any} */ o) => g.cn(o)).slice(0, 5).join(', ')} doubled until end of turn`, { kind: 'minor' }); note(g, R, l); return l.length > 0; }
    case 'attachAll68': { const b = objs(g, R, op.b)[0]; if (!onBf(b)) return false; const l = await h.pick(g, p, pool67(g, p, src, op.f, R).filter(o => o.attachedTo !== b && o !== b && !g.protectedFrom(b, o)), 0, 99, `${S}: choose what to attach to ${g.cn(b)}`, 1); for (const o of l) o.attachedTo = b; if (l.length) g.log(`${l.map((/** @type {any} */ o) => g.cn(o)).join(', ')} attached to ${g.cn(b)} (${S})`, { kind: 'minor', rule: '701.3a' }); return l.length > 0; }
    case 'unattach68': { const b = objs(g, R, op.on)[0], l = b ? g.attachments(b).filter((/** @type {any} */ a) => a.fx.type.equipment) : []; for (const a of l) a.attachedTo = null; return l.length > 0; }
    case 'number68': { const l = Array.from({ length: op.hi - op.lo + 1 }, (_, i) => op.lo + i); R.xw = p.agent.pick67Async ? l[await p.agent.pick67Async(g, p, src, 'Choose a number', l.map(String))] ?? op.lo : op.hi; R.n = R.xw; return true; }
    case 'ward68': {
      // (rules 69, Unsettled Mariner: what was targeted is its controller or another permanent)
      const hit = (/** @type {any} */ t) => t?.obj === src || (g.rules >= 69 && ((t?.obj && t.obj === R.trig?.o) || t?.player === p.idx));
      const it = g.stack.find((/** @type {any} */ x) => (x.targets || []).some(hit) && x.p?.idx === R.trig?.p), q = g.players[R.trig?.p ?? -1]; if (!it || !q) return false;
      const plan = op.cost ? g.planPayment(q, parseCost(op.cost)) : q.life > op.life;
      if (plan && await h.yes(g, q, src, `pay ${op.cost || `${op.life} life`} for ward`, () => true)) { if (op.cost) g.commitPayment(q, plan); else life(g, q, -op.life); g.log(`${g.pn(q)} pays ${op.cost || `${op.life} life`} for ward (${S})`, { kind: 'minor', rule: '702.21a' }); return true; }
      if (it.ability) { const i = g.stack.indexOf(it); if (i >= 0) g.stack.splice(i, 1); g.log(`${S}: ward counters the ability`, { kind: 'removal', rule: '702.21a' }); } else await old({ k: 'counter', what: 'any' }, p, src, [{ spell: it }]);
      return true;
    }
    case 'choosePls68': { const l = players67(g, p, src, op.w, R); R.pls = l.map((/** @type {any} */ q) => q.idx); return l.length > 0; }
    case 'those68': { R.it = (R.trig?.os || [R.trig?.o]).filter((/** @type {any} */ o) => o && !onBf(o)); R.pile = R.it; return R.it.length > 0; }
    case 'cardToken68': {
      const c = { ...op.card, frontName: op.card.name, manaCost: '', cmc: 0, keywords: [], colorIdentity: op.card.colors, produced: [], legalities: {}, isToken: true }; c.fx = analyzeCard(c); const made = [];
      { const ts = c.fx.type.land ? c.fx.subtypes.filter((/** @type {string} */ x) => x in LANDC) : []; if (ts.length && !c.fx.mana) c.fx.mana = { amount: 1, colors: ts.map((/** @type {string} */ x) => LANDC[x]), sac: false }; }
      for (const q of who()) for (let k = g.tokenCount(q, Math.min(100, N(op.n))); k > 0; k--) { const o = g.createCopy(q, { card: c }, false); if (op.tapped) o.tapped = true; g.trigger(o, 'etb'); made.push(o); }
      if (made.length) g.log(`${S}: ${made.length === 1 ? `${/^[AEIOU]/.test(c.name) ? 'an' : 'a'} ${esc(c.name)} token` : `${made.length} ${esc(c.name)} tokens`}`, { kind: 'minor', rule: '111.1' }); note(g, R, made); R.n = made.length; return made.length > 0;
    }
    case 'disc68': for (const q of who()) await old({ k: 'cascade', n: N(op.n), discover: true }, q); return true;
    case 'nextKw68': p.nextKw68 = { turn: g.turn, kw: op.kw, f: op.f || null, src: src.iid }; g.log(`${g.pn(p)}: the next ${op.f ? 'such ' : ''}spell this turn has ${op.kw} (${S})`, { kind: 'minor' }); return true;
    case 'airbend68': { const l = await get(op.on, -1, 'airbend'); let n = 0; g.together(() => { for (const o of [...l]) { if (o.zone === 'stack') { const it = g.stack.find((/** @type {any} */ x) => x.o === o && !x.ability); if (!it) continue; g.stack.splice(g.stack.indexOf(it), 1); it.status = 'removed'; if (g.rules >= 74) it.off70 = it.countered = true; } g.move(o, 'exile'); if (o.zone === 'exile') { o.mayPlay = { p: o.owner, until: Infinity, castOnly: true, cost68: '{2}' }; n++; } } }); if (n) g.log(`${S} airbends ${l.map((/** @type {any} */ o) => g.cn(o)).slice(0, 5).join(', ')}: exiled, and castable for {2} by the owner`, { kind: 'removal' }); note(g, R, l); return n > 0; }
    case 'copyAb68': { const o = R.trig?.o, it = [...g.stack].reverse().find((/** @type {any} */ x) => x.o === o && x.ability && !x.copied68); if (!it) return false; await g.stackAbility(it.p || p, o, it.effects, `${it.label || 'ability'} (copy)`, 'ability', it.trig || null, it.x || 0, it.targets || null); const top = g.stack[g.stack.length - 1]; if (top) top.copied68 = true; g.log(`${S} copies ${g.cn(o)}'s ability`, { kind: 'minor', rule: '707.10' }); return true; }
    case 'turnCost68': (g.turnCost68 ||= []).push({ by: p.idx, f: op.f, n: op.n, who: op.who, once: op.once, turn: g.turn, next: op.next ? p.turnsTaken67 || 0 : null, src: src.iid, from: g.castThisTurn(p).length }); g.log(`${S}: ${op.who === 'you' ? 'your' : "opponents'"} ${op.once ? 'next such spell costs' : 'such spells cost'} {${Math.abs(op.n)}} ${op.n < 0 ? 'less' : 'more'}`, { kind: 'minor' }); return true;
    case 'emblem68': for (const q of who()) emblem(g, q, src, op.fx); return true;
    case 'watch68': {
      const it = op.bind ? (R.it || []).filter(onBf) : [null]; if (!it.length) return false;
      for (const o of it) for (const w of op.l) (g.watch68 ||= []).push({ that: w.w.self ? R.it?.[0] || R.aim?.(0)?.obj || null : null, s: src, p: p.idx, once: op.once, turn: g.turn, next: op.next ? (p.turnsTaken67 || 0) : null, w: o ? { ...w, w: { ...w.w, it68: o.iid } } : w });
      return true;
    }
    case 'gift68': { const o = R.trig?.o; if (!o) return false; const d = (o.mana68 ||= { kw: [], eot: [], ctr: 0 }); if (op.ctr) d.ctr += N(op.ctr); if (op.kw) d.kw.push(...op.kw); return true; }
    case 'flashback68': { const l = objs(g, R, op.on).filter((/** @type {any} */ o) => o.zone === 'graveyard'); for (const o of l) { o.tempFlashback = g.turn; g.log(`${g.cn(o)} gains flashback until end of turn (${S})`, { kind: 'minor', rule: '702.34a' }); } note(g, R, l); return l.length > 0; }
    case 'kind68': { const v = (/** @type {string} */ k) => all(g).reduce((/** @type {number} */ s, /** @type {any} */ o) => s + (o.fx.type[k] ? (o.controller === p.idx ? -1 : 1) * p.agent.value(g, o) : 0), 0); src.chosenType = null; src.chosenKind68 = p.agent.pick67Async ? op.l[await p.agent.pick67Async(g, p, src, 'Choose a card type', op.l)] || op.l[0] : [...op.l].sort((a, b) => v(b) - v(a))[0]; g.log(`${g.pn(p)} chooses ${src.chosenKind68} (${S})`, { kind: 'minor' }); return true; }
    case 'name68': { const save = src.pick68; if (p.agent.pick67Async) await asks68(g, p, { ...src, fx: { chooses: op.what === 'nonland' ? 'a nonland card name' : 'a card name' }, set pick68(/** @type {any} */ v) { src.pick68 = v; } }); src.chosenName68 = src.pick68?.name || nameOf68(g, p, op.what === 'nonland'); src.pick68 = save; if (src.chosenName68) g.log(`${g.pn(p)} names ${esc(src.chosenName68)} (${S})`, { kind: 'minor' }); return !!src.chosenName68; }
    case 'extract68': {
      const gone = []; for (const q of who()) { const n = op.same ? (R.it?.[0] || R.trig?.o)?.card.name : src.chosenName68, l = n ? [...q.graveyard, ...q.hand, ...q.library].filter((/** @type {any} */ o) => o.card.name === n).slice(0, op.n) : []; for (const o of l) g.move(o, 'exile'); shuffle(q.library, g.rand); gone.push(...l); g.log(`${S}: ${l.length} card${l.length === 1 ? '' : 's'} named ${esc(n || '')} exiled from ${g.pn(q)}'s graveyard, hand and library`, { kind: 'removal' }); }
      R.it = gone; R.n = gone.length; return gone.length > 0;
    }
    case 'kindTurn68': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) { o.fx = { ...o.fx, type: { ...o.fx.type, ...Object.fromEntries(op.w.map((/** @type {string} */ w) => [w, true])) } }; o.crewed = true; } g._st67 = null; note(g, R, l); return l.length > 0; }
    case 'multi68': {
      const got = []; for (const q of who()) { g.fire('search', { p: q.idx }); for (const x of op.l) { const l = await h.pick(g, q, q.library.filter((/** @type {any} */ o) => !got.includes(o) && fits67(g, q, src, o, x.f, R)), 0, x.n, `<b>Search your library</b> (${src.card.name})`, 1); got.push(...l); }
        for (const o of got) if (o.zone === 'library') { g.move(o, op.to || 'hand', op.to === 'battlefield' ? { under: q.idx, tapped: op.tapped } : {}); if (onBf(o)) g.trigger(o, 'etb'); } shuffle(q.library, g.rand); g.log(`${g.pn(q)} searches their library: ${got.map(o => g.cn(o)).join(', ') || 'nothing'} (${S})`, { kind: 'minor' }); }
      R.it = got; R.n = got.length; return got.length > 0;
    }
    case 'time68': { const l = await get(op.on, -1, 'exile'); let n = 0; for (const o of l) { if (o === src && o.zone === 'stack') { o.time68 = { n: N(op.n) }; n++; continue; } const q = g.players[o.owner]; if (o.token) { g.move(o, 'exile'); continue; } if (o.zone !== 'exile') g.move(o, 'exile'); if (o.zone !== 'exile') continue; o.timeCounters = N(op.n); if (!o.fx.type.land && !(q.suspended || []).includes(o)) (q.suspended ||= []).push(o); g.log(`${g.cn(o)} is exiled with ${o.timeCounters} time counters (${S})`, { kind: 'minor', rule: '702.62a' }); n++; } note(g, R, l); return n > 0; }
    case 'timeCtr68': { let n = 0; for (const o of R.it || []) if (o.zone === 'exile') { o.timeCounters = (o.timeCounters || 0) + N(op.n); const q = g.players[o.owner]; if (op.suspend && !o.fx.type.land && !(q.suspended || []).includes(o)) (q.suspended ||= []).push(o); n++; } return n > 0; }
    default: return P69.one69(g, R, op, h);
  }
}
/** an emblem: abilities in the command zone for the rest of the game (114.4) @param {any} g @param {any} p @param {any} src @param {any} fx */
function emblem(g, p, src, fx) {
  const e = g.mk(src.card, p, { token: true });
  e.card = { ...src.card, name: `${src.card.name} emblem`, typeLine: 'Emblem', text: '' };
  e.fx = { type: {}, subtypes: [], kw: new Set(), abilities: [], unread: [], w67: fx.w67 || [], st67: fx.st67 || [] };
  e.zone = 'emblem68'; e.ts = ++g.tsN; (p.emblems68 ||= []).push(e); g._st67 = null;
  g.log(`${g.pn(p)} gets an emblem (${g.cn(src)})`, { kind: 'minor', rule: '114.1' });
}
/** triggers that aren't on the battlefield: emblems, and "whenever … this turn" @param {any} g @param {string} ev @param {string[]} evs @param {any} info @param {any} see @param {any} match @param {any} queue */
export function extra68(g, ev, evs, info, see, match, queue) {
  for (const q of g.alive()) for (const s of q.emblems68 || []) see(s, q, s.fx);
  if (g.rules >= 69) P69.suspended69(g, see);
  if (g.rules >= 70) P70.cmdSee70(g, see);
  if (!g.watch68?.length) return;
  g.watch68 = g.watch68.filter((/** @type {any} */ x) => (x.next != null ? (g.players[x.p].turnsTaken67 || 0) <= x.next : x.turn === g.turn) && !x.done && !g.players[x.p].lost);
  for (const [i, x] of [...g.watch68].entries()) if (evs.includes(x.w.w.ev) && !x.done) for (const t of match(x.w, x.s, g.players[x.p])) { if (x.that && !t.that) t.that = x.that; queue(x.w, x.s, g.players[x.p], t, 900 + i); if (x.once) { x.done = true; break; } }
  void ev;
}

/** "during your turn, you may play cards exiled with ~" for life (Valgavoth): the permission, kept up to date @param {any} g */
function exilePlays(g) {
  if (g.rules >= 69) P69.plays69(g);
  if (g.rules >= 70) P70.state70(g);
  for (const { s, x } of statics67(g)) if (x.s === 'perm68' && x.w === 'exileLife') for (const q of g.players) for (const o of q.exile) if (o.with67 === s.iid) {
    if (g.active === s.controller) { if (!o.mayPlay || o.mayPlay.until < g.turn) o.mayPlay = { p: s.controller, until: g.turn, life68: true }; }
  }
}
// ---------- what a permanent is: "enchanted land is an Island", "other creatures are Food artifacts too" (613.1d)
/** Card types and subtypes given by static abilities, set again whenever the state is checked @param {any} g */
export function types68(g) {
  exilePlays(g);
  const l = statics67(g).filter(({ x }) => x.s === 'types' || x.s === 'base68'), live = l.length > 0;
  if (!live && !g.typed68) return;
  g.typed68 = live;
  for (const q of g.alive()) for (const o of q.battlefield) {
    const mine = l.filter(({ s, x }) => x.s === 'types' && reach(g, s, x, o)), was = o.t68;
    const key = mine.map(({ s, x }) => `${s.iid}:${x.words.join()}${x.with72 ? JSON.stringify(x.with72) : ''}:${s.chosenType || ''}:${!!s.loseAll67}`).join('|');
    if (was && o.fx === was.made && was.key === key) continue;
    const base = was && o.fx === was.made ? was.base : o.fx;
    if (!key) { if (was) { if (o.fx === was.made) o.fx = was.base; o.t68 = null; g._st67 = null; } continue; }
    let type = { ...base.type }, subs = [...base.subtypes], kw = base.kw, mana = base.mana, ab = base.abilities, land = false;
    for (const { s, x } of mine) {
      const words = x.words.flatMap((/** @type {string} */ w) => (w === '§chosen' ? (s.chosenType ? [s.chosenType] : []) : [w])), ts = words.filter((/** @type {string} */ w) => w in LANDC);
      if (x.only && ts.length) { subs = [...ts]; ab = []; mana = null; land = true; }
      for (const w of words) { if (w === 'changeling') kw = new Set([...kw, 'changeling']); else if (['artifact', 'creature', 'enchantment', 'land', 'legendary'].includes(w)) type[w] = true; else if (!subs.includes(w)) subs.push(w); }
      if (x.drop74) for (const w of x.drop74) type[w] = false; if (x.only74) subs = [...words]; if (x.subs74) subs = [...x.subs74];
      if (x.only && words.includes('land')) { type = { ...type, creature: false, artifact: false, enchantment: false, land: true }; }
      if (ts.length) { const cs = [...new Set([...(mana?.colors || []), ...ts.map((/** @type {string} */ t) => LANDC[t])])]; mana = mana ? { ...mana, colors: cs } : { amount: 1, colors: cs, sac: false }; if (mana.lines68) mana = { ...mana, lines68: [...mana.lines68, { cost: 0, n: 1, colors: ts.map((/** @type {string} */ t) => LANDC[t]) }] }; }
    }
    const with72 = Object.assign({}, ...mine.map(({ x }) => x.with72 || {}));
    const made = { ...base, ...with72, type, subtypes: subs, kw, mana, abilities: ab, ...(land ? { w67: [], st67: [], etb: [], upkeep: [] } : {}) };
    o.t68 = { key, base, made }; o.fx = made; o.fxMod67 = true; g._st67 = null;
  }
}
/** (its own condition is asked too; what it covers is read from what the permanent is without it) @param {any} g @param {any} s @param {any} x @param {any} o */
function reach(g, s, x, o) {
  if (!(onBf(s) || s.zone === 'emblem68') || g.abilitiesOff(s)) return false;
  const p = g.players[s.controller], on = x.on;
  if (on.k === 'ref' ? (on.r === 'self' ? s !== o : s.attachedTo !== o) : false) return false;
  if (x.cond && !cond(g, p, s, x.cond)) return false;
  if (on.k !== 'all') return true;
  if (!o.t68 || o.fx !== o.t68.made) return fits67(g, p, s, o, on.f);
  const f = o.fx; o.fx = o.t68.base; try { return fits67(g, p, s, o, on.f); } finally { o.fx = f; }
}
/** the statics of one kind that reach o @param {any} g @param {any} o @param {string} kind @returns {{ s: any, x: any }[]} */
export const on68 = (g, o, kind) => statics67(g).filter(({ s, x }) => x.s === kind && reach(g, s, x, o));
/** base power and toughness from a static ("each other enchantment is a creature with … equal to its mana value") @param {any} g @param {any} o */
export function base68(g, o) {
  const l = statics67(g).filter(({ x }) => x.s === 'base68'); if (!l.length) return null;
  const hit = l.filter(({ s, x }) => reach(g, s, x, o)).pop(); if (!hit) return null; const v = o.card.cmc || 0;
  if (typeof hit.x.p === 'object') return { p: P70.base70(g, hit.s, hit.x.p), t: P70.base70(g, hit.s, hit.x.t) };
  return { p: hit.x.p === 'mv' ? v : hit.x.p, t: hit.x.t === 'mv' ? v : hit.x.t };
}

// ---------- rules other modules ask about
/** can't p target o with src, by "hexproof from …" or "can't be the target of …"? @param {any} g @param {any} p @param {any} o @param {any} src */
export function shielded68(g, p, o, src) {
  if (!src?.fx) return false;
  const hit = (/** @type {any[]} */ l) => l.some(f => fits67(g, p, src, src, f));
  if (o.controller !== p.idx && o.hexFrom68?.turn === g.turn && hit(o.hexFrom68.l)) return true;
  if (g.in67) return false;
  return statics67(g).some(({ s, x }) => x.hexFrom && (x.hexAll || o.controller !== p.idx) && reach(g, s, x, o) && hit(x.hexFrom));
}
/** a player's own shield @param {any} g @param {any} q @param {any} p @param {any} src */
export const youShield68 = (g, q, p, src) => q !== p && q.hexFrom68?.turn === g.turn && !!src?.fx && q.hexFrom68.l.some((/** @type {any} */ f) => fits67(g, p, src, src, f));
/** cards in graveyards can't be targeted @param {any} g */
export const gySafe68 = g => statics67(g).some(({ x }) => x.s === 'gyShroud68');
/** "your opponents can't cast …" @param {any} g @param {any} p @param {any} o */
export const noCast68 = (g, p, o) => (g.bans68 || []).some((/** @type {any} */ b) => { const q = g.players[b.by]; return !q.lost && (q.turnsTaken67 || 0) <= b.turns && (b.who === 'any' || g.opponents(q).includes(p)) && !(b.from && ['hand', 'stack'].includes(o.zone)) && (!b.kinds || b.kinds.some((/** @type {string} */ k) => o.fx.type[k])); }) || statics67(g).some(({ s, x }) => x.s === 'noCast68' && (x.who === 'any' || (x.who === 'you') === (s.controller === p.idx)) && !(x.step && g.phase !== x.step) && !(x.from && ['hand', 'stack'].includes(o.zone)) && !(x.mine && g.active !== s.controller) && (!x.f || fits67(g, g.players[s.controller], s, o, { ...x.f, ctl: null })) && (!x.cond || cond(g, g.players[s.controller], s, x.cond)));
/** convoke or improvise from a static @param {any} g @param {any} p @param {any} o @param {string} kw */
export const spellKw68 = (g, p, o, kw) => (p.nextKw68?.turn === g.turn && p.nextKw68.kw === kw && (!p.nextKw68.f || fits67(g, p, o, o, p.nextKw68.f))) || statics67(g).some(({ s, x }) => x.s === 'spellKw' && x.kw === kw && (!x.from || (o.zone === 'stack' ? o.castFrom : o.zone) === x.from) && s.controller === p.idx && s !== o && fits67(g, p, s, o, x.f));
const sorcTime = (/** @type {any} */ g, /** @type {any} */ p) => g.active === p.idx && (g.phase === 'main1' || g.phase === 'main2') && !g.stack.length;
/** flash with a price: more mana, or a sacrifice at cleanup @param {any} g @param {any} p @param {any} o */
export const flash68 = (g, p, o) => (o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'flashPay' || x.s === 'flashSac') && !sorcTime(g, p);
/** @param {any} g @param {any} p @param {any} o */
export function costMod68(g, p, o) {
  let d = 0;
  for (const c of g.turnCost68 || []) { const q = g.players[c.by]; if ((c.next != null ? (q.turnsTaken67 || 0) > c.next : c.turn !== g.turn) || (c.who === 'you' ? p !== q : !g.opponents(q).includes(p)) || !fits67(g, q, g.objects.get(c.src) || o, o, { ...c.f, ctl: null })) continue; if (c.once && g.castThisTurn(p).slice(c.from).some((/** @type {any} */ y) => y !== o && fits67(g, q, y, y, { ...c.f, ctl: null }))) continue; d += c.n; }
  for (const x of o.fx.st67 || []) if (x.s === 'flashPay' && o.zone !== 'stack' && !sorcTime(g, p)) d += x.n;
  return d;
}
/** what a cost static takes off that isn't a plain number: a count, colored mana, only the first spell of a turn
 * @param {any} g @param {any} p @param {any} o @param {any} c the cost, changed in place */
export function costStatics68(g, p, o, c) {
  for (const { s, x } of statics67(g)) {
    if (g.rules >= 69 && x.s === 'cost' && x.cond && !cond(g, g.players[s.controller], s, x.cond)) continue;
    if (x.s !== 'cost' || !(x.less68 || x.minus68) || s === o || !(x.who === 'any' || (x.who === 'you') === (s.controller === p.idx)) || !fits67(g, g.players[s.controller], s, o, x.f)) continue;
    if (x.less68) c.generic = Math.max(0, c.generic - num(g, g.players[s.controller], s, x.less68));
    for (const m of x.minus68 || []) { const i = c.pips.findIndex((/** @type {string[]} */ y) => y.length === 1 && y[0] === m); if (i >= 0) c.pips.splice(i, 1); }
  }
}
/** the first or second such spell this turn @param {any} g @param {any} p @param {any} s @param {any} x @param {any} o */
export const nth68 = (g, p, s, x, o) => !x.nth68 || g.castThisTurn(p).filter((/** @type {any} */ y) => y !== o && fits67(g, g.players[s.controller], s, y, x.f)).length === x.nth68 - 1;
/** "you may pay {W}{U}{B}{R}{G} rather than pay the mana cost for spells you cast" @param {any} g @param {any} p @param {any} o */
export function altAll68(g, p, o) {
  if (!o.card.manaCost || o.fx.type.land) return null;
  for (const { s, x } of statics67(g)) if (x.s === 'altAll' && s.controller === p.idx && fits67(g, p, s, o, x.f) && (o.card.cmc || 0) > parseCost(x.cost).generic + parseCost(x.cost).pips.length && g.planPayment(p, parseCost(x.cost))) return { cost: x.cost, tag: 'instead' };
  return null;
}
/** no life gained @param {any} g @param {any} p */
export const noGain68 = (g, p) => p.noGain68 === g.turn || statics67(g).some(({ s, x }) => x.s === 'noGain68' && (x.who === 'any' || (x.who === 'you') === (s.controller === p.idx)));
/** damage can't take the life total under this @param {any} g @param {any} q @param {number} n the damage @returns {number} what the life total loses */
export function floor68(g, q, n) {
  const l = [...(q.floor68?.turn === g.turn ? [q.floor68.n] : []), ...statics67(g).filter(({ s, x }) => x.s === 'floor68' && s.controller === q.idx && (!x.cond || cond(g, q, s, x.cond))).map(({ x }) => x.n)];
  if (!l.length || q.life - n >= Math.max(...l)) return n; const m = Math.max(...l);
  g.log(`${g.pn(q)}'s life total stays at ${Math.min(q.life, m)}`, { kind: 'minor' }); return Math.max(0, q.life - m);
}
/** blocks: at most one blocker, or at least three @param {any} g @param {any[]} mine */
export function blocks68(g, mine) {
  if (g.rules >= 70) P70.blocks70(g, mine);
  for (const a of mine) {
    if (a.blockedBy.length > 1 && on68(g, a, 'oneBlk68').length) { for (const b of a.blockedBy.slice(1)) b.blocking = null; a.blockedBy = a.blockedBy.slice(0, 1); }
    const n = Math.max(0, ...on68(g, a, 'minBlk68').map(({ x }) => x.n)); if (n && a.blockedBy.length && a.blockedBy.length < n) { for (const b of a.blockedBy) b.blocking = null; a.blockedBy = []; }
  }
}
/** the power a creature crews with @param {any} g @param {any} c */
export const crew68 = (g, c) => { const l = on68(g, c, 'crewPow68'); return ((g.rules >= 72 && c.pilot72) || 0) + (l.some(({ x }) => x.tough) ? Math.max(g.power(c), g.toughness(c)) : Math.max(0, g.power(c)) + l.reduce((n, { x }) => n + (x.n || 0), 0)); };
/** attached and unattached, seen as the state is checked @param {any} g */
export function attach68(g) {
  for (const q of g.alive()) for (const s of q.battlefield) if (s.fx.w67?.some((/** @type {any} */ w) => w.w.ev === 'attached' || w.w.ev === 'unattached')) {
    const now = s.attachedTo && onBf(s.attachedTo) ? s.attachedTo.iid : null, was = s.att68 ?? null; if (now === was) continue; s.att68 = now;
    if (was != null) g.fire('unattached68', { o: s, p: s.controller, that: g.objects.get(was) }); if (now != null) g.fire('attached68', { o: s, p: s.controller, that: s.attachedTo });
  }
}
/** noncombat damage dealt by red sources (Temple of Power) @param {any} g @param {any} o @param {number} n */
const redHit = (g, o, n) => { const q = g.players[o.controller]; if (q && n > 0 && g.colorsOf(o).includes('R')) q.redDmg68 = { turn: g.turn, n: (q.redDmg68?.turn === g.turn ? q.redDmg68.n : 0) + n }; };
/** marks kept for later questions, from the events @param {any} g @param {string} ev @param {any} info */
export function marks68(g, ev, info) {
  if (g.rules >= 69) P69.marks69(g, ev, info);
  if (ev === 'toGy') info.o.gy68 = { turn: g.turn, from: info.from };
  else if (ev === 'discard') bump(g, g.players[info.p], 'disc68');
  else if (ev === 'sac') { const q = g.players[info.p]; if (q.sacs68?.turn !== g.turn) q.sacs68 = { turn: g.turn, l: [] }; q.sacs68.l.push(info.o); }
  else if (ev === 'playerDamaged50' && info.o) {
    if (info.target !== info.o.controller) info.o.hitPl68 = g.turn;
    if (info.combat) { if (info.o.hits68?.turn !== g.turn) info.o.hits68 = { turn: g.turn, l: [] }; info.o.hits68.l.push(info.target); } else redHit(g, info.o, info.n);
  } else if (ev === 'damaged' && info.src50 && !info.combat) redHit(g, info.src50, info.n);
  else if (ev === 'allyAttacks') info.o.atk68 = { turn: g.turn, n: (info.o.atk68?.turn === g.turn ? info.o.atk68.n : 0) + 1 };
  else if ((ev === 'counterPut' || ev === 'anyCtr68') && info.by != null) { const q = g.players[info.by]; if (q && info.o.fx.type.creature) q.putCtr68 = g.turn; }
}
/** after a spell was paid for: was a Treasure part of it? @param {any} o @param {any} plan */
export function paid68(o, plan) { o.snow72 = plan.free ? 0 : [...(plan.used || [])].filter(i => /\bsnow\b/i.test(plan.units[i]?.src?.card?.typeLine || '')).length; o.treN72 = plan.free ? 0 : [...(plan.used || [])].filter(i => plan.units[i]?.src?.fx.subtypes?.includes('treasure')).length; o.treasure68 = !plan.free && [...(plan.used || [])].some(i => { const u = plan.units[i]; return !!(u?.src?.fx.subtypes?.includes('treasure') || u?.ref?.treasure68); }); }
/** as it enters: under an opponent's control, "choose a player", flash with a price @param {any} g @param {any} o */
export function enters68(g, o) {
  if (g.rules >= 70) P70.enters70(g, o);
  if (g.rules >= 74) P74.enters74(g, o);
  if (o.flashed68) { o.flashed68 = false; o.sacEnd68 = g.turn; }
  const p = g.players[o.controller], c = o.fx.chooses;
  // "as ~ enters, choose a player / a card type / a card name": the AI's choice; a person is asked before it resolves (asks68)
  if (/^(?:a player|an opponent)$/.test(c || '') && o.chosenPl68 == null) { const q = o.pick68?.pl != null ? g.players[o.pick68.pl] : p.agent.weakestOpponent(g, p); if (q) { o.chosenPl68 = q.idx; g.log(`${g.cn(o)}: ${g.pn(p)} chooses ${g.pn(q)}`, { kind: 'minor', rule: '614.12' }); } }
  if (c === 'a card type' && !o.chosenKind68) { o.chosenKind68 = o.pick68?.kind || bestKind(g, p); g.log(`${g.cn(o)}: ${g.pn(p)} chooses ${o.chosenKind68}`, { kind: 'minor' }); }
  if (/card name$/.test(c || '') && !o.chosenName68) { const n = o.pick68?.name || nameOf68(g, p, /nonland/.test(c)); if (n) { o.chosenName68 = n; g.log(`${g.cn(o)}: ${g.pn(p)} names ${esc(n)}`, { kind: 'minor' }); } }
  o.pick68 = null;
  if ((o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'enterOpp68')) {
    const q = o.controller === o.owner ? p.agent.weakestOpponent(g, p) : null;
    if (q) { p.battlefield.splice(p.battlefield.indexOf(o), 1); o.controller = q.idx; q.battlefield.push(o); o.enteredUnder = q.idx; if (g.rules >= 72) g.ctlAdd47(o, q.idx, 'perm'); g.log(`${g.cn(o)} enters under ${g.pn(q)}'s control`, { kind: 'minor' }); }
  }
}
const KINDS = ['creature', 'instant', 'sorcery', 'artifact', 'enchantment', 'planeswalker', 'land'];
/** the card type an AI pilot names: the one opponents show most (their battlefields and graveyards, never hidden cards) @param {any} g @param {any} p */
function bestKind(g, p) { const l = g.opponents(p).flatMap((/** @type {any} */ q) => [...q.battlefield, ...q.graveyard]), n = (/** @type {string} */ k) => l.filter((/** @type {any} */ o) => o.fx.type[k]).length; return KINDS.slice(0, 6).sort((a, b) => n(b) - n(a))[0]; }
/** the card name an AI pilot names: an opponent's commander, else their best card in sight @param {any} g @param {any} p @param {boolean} nonland */
export function nameOf68(g, p, nonland) { const l = g.opponents(p).flatMap((/** @type {any} */ q) => [...(q.commanders || []), ...q.battlefield.map((/** @type {any} */ o) => o.card), ...q.graveyard.map((/** @type {any} */ o) => o.card)]).filter((/** @type {any} */ c) => c?.fx && !(nonland && c.fx.type.land)); return l[0]?.name || null; }
/** what a person chooses as a permanent of theirs enters, asked while the spell resolves @param {any} g @param {any} p @param {any} o */
export async function asks68(g, p, o) {
  const c = o.fx.chooses; if (!c || !p.agent.pick67Async) return;
  const ask = async (/** @type {string} */ t, /** @type {string[]} */ l) => l[await p.agent.pick67Async(g, p, o, t, l)] ?? l[0];
  if (/^(?:a player|an opponent)$/.test(c)) { const l = c === 'a player' ? g.alive() : g.opponents(p), n = await ask(`Choose ${c}`, l.map((/** @type {any} */ q) => q.name)); o.pick68 = { pl: l.find((/** @type {any} */ q) => q.name === n)?.idx }; }
  else if (c === 'a card type') o.pick68 = { kind: await ask('Choose a card type', KINDS) };
  else if (/card name$/.test(c)) { const l = [...new Set(g.players.flatMap((/** @type {any} */ q) => [...(q.commanders || []), ...q.battlefield.map((/** @type {any} */ x) => x.card), ...q.graveyard.map((/** @type {any} */ x) => x.card), ...q.exile.map((/** @type {any} */ x) => x.card)]).concat(p.hand.map((/** @type {any} */ x) => x.card)).filter((/** @type {any} */ x) => x?.fx && !(/nonland/.test(c) && x.fx.type.land)).map((/** @type {any} */ x) => x.name))].slice(0, 60); if (l.length) o.pick68 = { name: await ask('Choose a card name', l) }; }
}
/** X can't be 0 @param {any} o */
export const xMin68 = o => (o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'xMin68');
/** unspent mana becomes colorless and stays (Kruphix, Horizon Stone) @param {any} g @param {any} p */
export const keepMana68 = (g, p) => statics67(g).some(({ s, x }) => x.s === 'keepMana68' && s.controller === p.idx && (!x.cond || cond(g, p, s, x.cond)));
/** hands or library tops everybody may see @param {any} g @param {any} q @param {'hand' | 'library'} z */
export const open68 = (g, q, z) => statics67(g).some(({ s, x }) => x.s === 'open68' && x.z === z && (x.who === 'any' || (x.who === 'you') === (s.controller === q.idx)));
/** "you may play one of those cards": the others can't be any more @param {any} g @param {any} o */
export function oneOf68(g, o) { const k = o.mayPlay?.one68; if (g.rules >= 70 && k) P70.used70(g, k); if (k) for (const q of g.players) for (const x of [...q.exile, ...q.graveyard]) if (x !== o && x.mayPlay?.one68 === k) x.mayPlay = null; }
/** a player's next draw or untap step is skipped @param {any} g @param {any} p @param {string} s @returns {boolean} */
export function skipStep68(g, p, s) { if (g.rules >= 74 && s === 'untap' && P74.noUntap74(g)) return true; if (statics67(g).some(({ s: x, x: y }) => y.s === 'skip68' && y.step === s && x.controller === p.idx)) return true; if (!(p.skipStep68?.[s] > 0)) return false; p.skipStep68 = { ...p.skipStep68, [s]: p.skipStep68[s] - 1 }; g.log(`${g.pn(p)} skips their ${s} step`, { kind: 'minor', rule: '500.11' }); return true; }
/** "until your next end step, you may play …" is over as that step begins @param {any} g @param {any} p */
export function endPlay68(g, p) { for (const q of g.players) for (const o of q.exile) { const e = o.mayPlay?.end68; if (e && e.p === p.idx && !(e.turn === g.turn && e.end)) o.mayPlay = null; } }
/** cleanup: permanents cast as though they had flash for a sacrifice @param {any} g */
export function cleanup68(g) { for (const q of g.alive()) for (const o of [...q.battlefield]) if (o.sacEnd68 === g.turn) { o.sacEnd68 = null; g.sacrifice(q, o, ' (it was cast as though it had flash)'); } }

/** Defilers: "you may pay 2 life. Those spells cost {G} less": the colored symbols p's life could pay @param {any} g @param {any} p @param {any} o @returns {string[]} */
export const defiled68 = (g, p, o) => (o.noDef68 ? [] : statics67(g).filter(({ s, x }) => x.s === 'defiler68' && s.controller === p.idx && s !== o && fits67(g, p, s, o, x.f)).map(({ x }) => x.c).slice(0, p.agent.human ? Math.floor((p.life - 1) / 2) : p.life > 14 ? 2 : 0));
/** K'rrik: {B} may be paid with 2 life @param {any} g @param {any} p */
export const krrik68 = (g, p) => statics67(g).some(({ s, x }) => x.s === 'krrik68' && s.controller === p.idx);
/** read ahead (702.155): the chapter a Saga starts on @param {any} g @param {any} p @param {any} o @returns {Promise<number>} */
export async function readAhead68(g, p, o) { const n = o.fx.saga.length; return p.agent.pick67Async ? 1 + await p.agent.pick67Async(g, p, o, 'Read ahead: start on which chapter?', Array.from({ length: n }, (_, i) => `Chapter ${i + 1}`)) : 1; }

/** a triggered ability that triggers an additional time (Veyran, Gandalf): how many more @param {any} g @param {any} t */
export function twice68(g, t) {
  if (!statics67(g).some(({ x }) => x.s === 'twice68')) return 0;
  const { o, p } = t, i = t.trig || {}; if (!o || !p || t.saga || !onBf(o)) return 0; let n = 0;
  const ev = t.kind || t.ev || '', w = t.w?.w?.ev || '';
  for (const { s, x } of statics67(g)) {
    if (x.s !== 'twice68' || s.controller !== p.idx || (x.cond && !cond(g, p, s, x.cond))) continue;
    if (/72$/.test(x.w)) { if (P72.twice72(g, t, x, s, p)) n++; continue; }
    if (/74$/.test(x.w)) { if (P74.twice74(g, t, x, s, p)) n++; continue; }
    if (/73$/.test(x.w)) { if (P73.twice73(g, t, x, s, p)) n++; continue; }
    if (x.w === 'cast' && (/cast|copied|heroic/i.test(w + ev + (t.label || ''))) && (!i.o || fits67(g, p, s, i.o, x.f))) n++;
    else if (x.w === 'attack' && (ev === 'attack' || ev === 'allyAttacks' || ev === 'youAttack' || w === 'attack' || w === 'youAttack')) n++;
    else if (/^(?:enter|both)$/.test(x.w) && (ev === 'etb' || ev === 'enter' || w === 'enter') && fits67(g, p, s, ev === 'etb' ? o : i.o || o, x.f)) n++;
    else if (/^(?:leave|die|both)$/.test(x.w) && (/^(?:die|leave)$/.test(w) || /^(?:dies|leaveBf)$/.test(ev)) && fits67(g, p, s, i.o || o, x.f)) n++;
  }
  return Math.min(n, 3);
}
/** mana abilities a static gives to permanents ("Foods you control have \"{T}: Add {G}.\""): units for mana.js
 * @param {any} g @param {any} p @param {any[]} u the units so far, added to in place @param {any} exclude */
export function grants68(g, p, u, exclude) {
  const l = statics67(g).filter(({ x }) => x.s === 'mana68'); if (!l.length) return;
  for (const c of p.battlefield) {
    if (c === exclude || c.tapped || !g.canTapNow(p, c) || g.locked49(c) || c.fx.mana?.sac) continue;
    for (const { s, x } of l) {
      if (!reach(g, s, x, c) || !pays68(g, p, c, x.l.only)) continue;
      const n = typeof x.l.n === 'number' ? x.l.n : num(g, p, c, x.l.n), cs = Array.isArray(x.l.colors) ? x.l.colors : []; if (!cs.length || n < 1 || x.l.cost) continue;
      const mine = u.filter(y => y.src === c && !y.convoke), a68 = [{ colors: cs, l: x.l, s: c }];
      if (mine.length > n) continue;
      if (mine.length === n && !x.l.only) { for (const y of mine) y.colors = [...new Set([...y.colors, ...cs])]; continue; }
      if (mine.length) { if (mine.length === n) { for (const y of mine) y.colors = [...new Set([...y.colors, ...cs])]; continue; } for (const y of mine) u.splice(u.indexOf(y), 1); }
      for (let k = 0; k < n; k++) u.push({ src: c, colors: x.l.syms ? [x.l.syms[k % x.l.syms.length]] : cs, land: !!c.fx.type.land, a68, ...(x.l.one && n > 1 && cs.length > 1 ? { one62: c, pref62: cs[0] } : {}) });
    }
  }
}
/** the activated abilities o has from other cards (Drana and Linvala, Hazel's Brewmaster) @param {any} g @param {any} o @returns {any[]} */
export function borrowed68(g, o) {
  const l = statics67(g).filter(({ s, x }) => x.s === 'borrow68' && reach(g, s, x, o)); if (!l.length || g.in68) return [];
  g.in68 = true; try { return l.flatMap(({ s, x }) => pool67(g, g.players[s.controller], s, x.f).filter(y => y !== o).flatMap(y => (y.fx.abilities || []).filter((/** @type {any} */ a) => !a.levelTo).map((/** @type {any} */ a) => (x.any ? { ...a, any68: true } : a)))); } finally { g.in68 = false; }
}
/** protection from the chosen card type, for its controller too (Serra's Emissary) @param {any} g @param {any} o @returns {string[]} */
export const protKind68 = (g, o) => on68(g, o, 'protKind68').map(({ s }) => s.chosenKind68).filter(Boolean);
/** @param {any} g @param {any} q @param {any} src */
export const youProt68 = (g, q, src) => (g.rules >= 77 && P77.youProt77(g, q, src)) || (g.rules >= 70 && P70.youProt70(g, q, src)) || !!src?.fx && statics67(g).some(({ s, x }) => x.s === 'protKind68' && x.you && s.controller === q.idx && s.chosenKind68 && !!src.fx.type[s.chosenKind68]);
/** a way of casting some cards have from a permission: for life, for {2}, for {0} @param {any} g @param {any} p @param {any} o @returns {any} a mode, null (it can't be cast now), or undefined: nothing to say */
export function mode68(g, p, o) {
  if (o.fx.type.land) return undefined;
  const alt = (/** @type {any} */ pick) => ({ alt: 'alt67', pick }), mv = o.card.cmc || 0;
  const life = () => (p.life > mv + (p.agent.human ? 0 : 7) ? alt({ cost: '', costs: { life: mv }, tag: 'instead' }) : null);
  if (o.zone === 'exile' && o.mayPlay?.p === p.idx && o.mayPlay.until >= g.turn) { if (o.mayPlay.cost68) return g.planPayment(p, parseCost(o.mayPlay.cost68)) ? alt({ cost: o.mayPlay.cost68, tag: 'instead' }) : null; if (o.mayPlay.life68) return life(); }
  if (g.rules >= 73 && p.free73 === g.turn && o.zone === 'hand' && o.card.manaCost) return { alt: 'free' };
  const st = statics67(g).filter(({ s, x }) => x.s === 'perm68' && s.controller === p.idx && s !== o);
  for (const { s, x } of st) {
    if (x.w === 'topLife' && o.zone === 'library' && p.library[p.library.length - 1] === o && !p.battlefield.some((/** @type {any} */ y) => y !== s && y.fx.playTop)) return life();
    if (x.w === 'foretold' && s.used68 !== g.turn && ['hand', 'exile', 'graveyard', 'library', 'command'].includes(o.zone) && o.zone === 'hand' && mv <= (s.timeCounters || s.named?.time || 0) && o.card.manaCost && !parseCost(o.card.manaCost).x) return { ...alt({ cost: '', tag: 'instead' }), once68: s.iid };
    if (x.w === 'freeAll69' && o.zone === 'hand' && o.card.manaCost) return { alt: 'free' };
    if (x.w === 'freeOnce' && s.used68 !== g.turn && g.active === p.idx && o.card.manaCost && !parseCost(o.card.manaCost).x && (o.zone === 'hand' || (o.zone === 'library' && p.library[p.library.length - 1] === o)) && mv >= 3) return { ...alt({ cost: '', tag: 'instead' }), once68: s.iid };
  }
  return undefined;
}
/** retrace from a static (Six) @param {any} g @param {any} p @param {any} o */
export const retrace68 = (g, p, o) => statics67(g).some(({ s, x }) => x.s === 'retrace68' && s.controller === p.idx && fits67(g, p, s, o, x.f) && (!x.cond || cond(g, p, s, x.cond)));

/** what attacking q costs more until their next turn (Summon: Yojimbo) @param {any} q */
export const tax68 = q => (q.tax68 && (q.turnsTaken67 || 0) <= q.tax68.turns ? q.tax68.n : 0);
/** Ojer Axonil: noncombat damage by a red source to an opponent is at least its power @param {any} g @param {any} q @param {number} n @param {any} src */
export function raise68(g, q, n, src) { if (n > 0 && src?.controller != null && src.controller !== q.idx) for (const { s, x } of statics67(g)) if (x.s === 'raise68' && s.controller === src.controller && g.opponents(g.players[s.controller]).includes(q) && g.colorsOf(src).includes('R') && g.power(s) > n) { n = g.power(s); g.log(`${g.cn(s)}: that damage becomes ${n}`, { kind: 'minor' }); } return n; }
/** Rain of Riches: the first spell each turn a Treasure helped to pay for has cascade @param {any} g @param {any} p @param {any} o */
export function casc68(g, p, o) { if (g.rules >= 72) { const n = P72.casc72(g, p, o); if (n) return n; } if (!o.treasure68) return 0; const l = statics67(g).filter(({ s, x }) => x.s === 'casc68' && s.controller === p.idx && s.casc68 !== g.turn); for (const { s } of l) s.casc68 = g.turn; return l.length; }
/** Moraug: +1/+0 for each time it attacked this turn @param {any} g @param {any} o */
export const atkPump68 = (g, o) => (o.atk68?.turn === g.turn && o.fx.type.creature ? o.atk68.n * statics67(g).filter(({ s, x }) => x.s === 'atkPump68' && s.controller === o.controller && !g.abilitiesOff(s)).length : 0);
/** creature cards and spells off the battlefield that share a type given to creatures you control (Maskwood Nexus, Arcane Adaptation) @param {any} g @param {any} o @param {string} w */
export const offType68 = (g, o, w) => o.fx.type.creature && statics67(g).some(({ s, x }) => x.off68 && s.controller === o.owner && (x.words.includes('changeling') ? true : s.chosenType === w));
/** boasting twice a turn (Birgi) @param {any} g @param {any} p */
export const boasts68 = (g, p) => (g.rules >= 68 && p.battlefield.some((/** @type {any} */ s) => s.fx.boast68) ? 2 : 1);
/** an additional cost that varies ("you may exile any number of blue cards … costs {2} less for each"): a person says how many;
 * the AI pays none, which is always allowed @param {any} g @param {any} p @param {any} o @returns {Promise<any[]>} */
export async function var68(g, p, o) {
  const v = o.fx.var68; if (!v || !p.agent.chooseCardsAsync) return [];
  const pool = v.do === 'exile' ? p.hand.filter((/** @type {any} */ x) => x !== o && g.colorsOf(x).includes(v.c)) : pool67(g, p, o, v.f).filter(x => x !== o);
  return pool.length ? (await p.agent.chooseCardsAsync(g, p, pool, 99, `${g.cn(o)}: choose any number to ${v.do === 'exile' ? 'exile from your hand' : 'sacrifice'}${v.less ? ` (it costs {${v.less}} less for each)` : ' (it is copied for each)'}`)) || [] : [];
}
/** pays it, and copies the spell when its words say so @param {any} g @param {any} p @param {any} o @param {any[]} l */
export function payVar68(g, p, o, l) {
  const v = o.fx.var68; for (const x of l) { if (v.do === 'exile') g.move(x, 'exile'); else if (onBf(x)) g.sacrifice(p, x, ` (for ${o.card.name})`); }
  if (l.length) g.log(`${g.pn(p)} ${v.do === 'exile' ? 'exiles' : 'sacrifices'} ${l.map(x => g.cn(x)).join(', ')} for ${g.cn(o)}`, { kind: 'minor', rule: '601.2f' });
  if (v.copies) for (let k = 0; k < l.length; k++) g.queue.push({ o, effects: [{ k: 'copyTrig' }], label: 'copied for each creature sacrificed', p, trig: { o, p: p.idx } });
}
/** a clone's own words on top of what it copies @param {any} g @param {any} o @param {any} r */
export function cloned68(g, o, r) {
  if (r.subs68) { o.card = { ...o.card, typeLine: (/ — /.test(o.card.typeLine) ? o.card.typeLine + ' ' : o.card.typeLine + ' — ') + r.subs68.join(' ') }; o.fx = { ...o.fx, subtypes: [...o.fx.subtypes, ...r.subs68.map((/** @type {string} */ x) => x.toLowerCase())] }; o.card.fx = o.fx; }
  if (r.give68) o.give67 = r.give68;
  if (r.vehicle68) { o.fx = { ...o.fx, type: { ...o.fx.type, creature: false, enchantment: false, planeswalker: false, artifact: true, vehicle: true }, subtypes: ['vehicle'], crew: r.vehicle68 }; o.card = { ...o.card, typeLine: 'Artifact — Vehicle', fx: o.fx }; }
  g._st67 = null;
}
