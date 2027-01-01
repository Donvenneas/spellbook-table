// Plays what the second reader read (reader67.js, rules 67): the targets (aim67), the actions (do67), the triggers
// (fx.w67, fx.etb67) and the static abilities (fx.st67). Everything an action needs to remember while a spell or ability
// resolves ("it", "that player", "that much") is in one small state object, R.
import { registerEffect } from './registry.js';
import { parseCost } from './basics.js';
import { esc, shuffle } from './util.js';
import { OTHER_TYPES } from './subtypes67.js';
import { filt } from './reader67.js';
import { makeRole59 } from './cards51.js';
import * as P68 from './play68.js';
import * as P75 from './play75.js';
import * as P76 from './play76.js';
import * as P77 from './play77.js';
import * as P69 from './play69.js';
import * as P70 from './play70.js';
import * as P71 from './play71.js';
import * as P72 from './play72.js';
import * as P73 from './play73.js';
import * as P74 from './play74.js';
import { markKeyword } from './counterkit.js';
import { enter68 } from './mana68.js';

const COL = /** @type {Record<string, string>} */ ({ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' });
const onBf = (/** @type {any} */ o) => o?.zone === 'battlefield';
const all = (/** @type {any} */ g) => g.alive().flatMap((/** @type {any} */ q) => q.battlefield);
const KWC = new Set(['flying', 'first strike', 'double strike', 'deathtouch', 'haste', 'hexproof', 'indestructible', 'lifelink', 'menace', 'reach', 'trample', 'vigilance', 'shadow', 'decayed']);

// ---------- looking at objects: an object that has left the battlefield counts as it last was there (608.2h)
const was = (/** @type {any} */ o) => (onBf(o) || o.zone === 'stack' ? null : o.lki);
export function stat67(/** @type {any} */ g, /** @type {any} */ o, /** @type {string} */ s) {
  if (!o) return 0;
  const l = was(o);
  if (s === 'mana value') return (o.card.cmc || 0) + (o.zone === 'stack' ? (o.castX || 0) * (parseCost(o.card.manaCost).x || 0) : 0);
  if (s === 'power') return l?.power ?? (onBf(o) ? g.power(o) : g.basePower(o.card));
  if (s === 'toughness') return l?.toughness ?? (onBf(o) ? g.toughness(o) : g.baseToughness(o.card));
  if (s === 'base power') return g.basePower(o.card);
  if (s === 'base toughness') return g.baseToughness(o.card);
  return 0;
}
/** how many counters of a kind @param {any} g @param {any} o @param {string} kind */
export function counters67(g, o, kind) {
  if (!o) return 0;
  const l = was(o), c = l ? l.counters || 0 : o.counters || 0, named = (l ? l.named : o.named) || {};
  if (kind === '+1/+1') return Math.max(0, c);
  if (kind === '-1/-1') return Math.max(0, -c);
  if (kind === 'loyalty') return o.loyalty || 0;
  if (kind === 'time') return (l ? l.time : o.timeCounters) || 0;
  if (kind === 'lore') return o.lore || 0;
  if (kind === 'any') return Math.abs(c) + Object.values(named).reduce((s, v) => s + Math.max(0, Number(v)), 0) + (o.fx.type.planeswalker ? o.loyalty || 0 : 0) + (o.timeCounters || 0);
  if (KWC.has(kind)) return o.permKw?.has(kind) ? 1 : 0;
  return named[kind] || 0;
}
/** one word of a filter @param {any} g @param {any} o @param {string} w @returns {boolean} */
function wordOk(g, o, w) {
  if (w.startsWith('non:')) return !wordOk(g, o, w.slice(4));
  const t = o.fx.type, bf = onBf(o), l = was(o);
  if (!bf && g.rules >= 74 && P74.also74(g, o, w)) return true;
  switch (w) {
    case 'card': return !o.token;
    case 'spell': case 'source': return true;
    case 'permanent': return !!t.permanent;
    case 'creature': return l && !t.creature ? !!l.types?.creature : !!t.creature && !(bf && g.dormant(o));
    case 'token': return !!o.token;
    case 'nontoken': return !o.token;
    case 'commander': return !!o.isCommander;
    case 'tapped': return !!o.tapped;
    case 'untapped': return !o.tapped;
    case 'attacking': return o.attacking != null;
    case 'blocking': return o.blocking != null;
    case 'blocked': return o.attacking != null && !!o.blocked;
    case 'unblocked': return o.attacking != null && !o.blocked;
    case 'enchanted': return g.attachments(o).some((/** @type {any} */ a) => a.fx.type.aura);
    case 'equipped': return g.attachments(o).some((/** @type {any} */ a) => a.fx.type.equipment);
    case 'modified': return o.counters !== 0 || Object.values(o.named || {}).some(v => Number(v) > 0) || g.attachments(o).some((/** @type {any} */ a) => a.fx.type.equipment || (a.fx.type.aura && a.controller === o.controller));
    case 'historic': return !!(t.artifact || t.legendary || o.fx.subtypes.includes('saga'));
    case 'outlaw': return ['assassin', 'mercenary', 'pirate', 'rogue', 'warlock'].some(x => wordOk(g, o, x));
    case 'snow': return /\bsnow\b/i.test(o.card.typeLine || '');
    case 'kindred': return /\b(?:kindred|tribal)\b/i.test(o.card.typeLine || '');
    case 'suspected': return !!o.suspected;
    case 'goaded': return !!(o.goaded && o.goaded.until >= g.turn);
    case 'face-down': return !!o.faceDown;
    case 'monstrous': return !!o.monstrous;
    case 'renowned': return !!o.renowned35;
    case 'saddled': return o.saddled35 === g.turn;
    case 'colorless': return !g.colorsOf(o).length;
    case 'multicolored': return g.colorsOf(o).length > 1;
    case 'monocolored': return g.colorsOf(o).length === 1;
    default:
      if (w in COL) return g.colorsOf(o).includes(COL[w]);
      if (w in t) return !!t[w];
      if (bf) return OTHER_TYPES.has(w) ? o.fx.subtypes.includes(w) || (!!o.fx.type.land && g.isA(o, w)) : g.isA(o, w);
      return o.fx.subtypes.includes(w) || !!l?.subtypes?.includes(w) || (!OTHER_TYPES.has(w) && o.fx.kw.has('changeling'));
  }
}
const cmpOk = (/** @type {number} */ a, /** @type {string} */ op, /** @type {any} */ b) => (op === '<=' ? a <= b : op === '>=' ? a >= b : op === '<' ? a < b : op === '>' ? a > b : op === 'in' ? b.includes(a) : a === b);
/** Does o fit a filter, seen by player p for the source src? R: what "it" and "that player" are
 * @param {any} g @param {any} p @param {any} src @param {any} o @param {any} f @param {any} [R] @returns {boolean} */
export function fits67(g, p, src, o, f, R = {}) {
  const bf = onBf(o), who = bf || o.zone === 'stack' || o.ctl67 == null ? (bf ? o.controller : o.ctl67 ?? o.controller ?? o.owner) : o.ctl67;
  if (f.other && o === src) return false;
  switch (f.ctl) {
    case 'you': if (who !== p.idx) return false; break;
    case 'notyou': if (who === p.idx) return false; break;
    case 'opp': if (!g.opponents(p).some((/** @type {any} */ q) => q.idx === who)) return false; break;
    case 'that': { const q = thatPl(g, p, src, R); if (!q || who !== q.idx) return false; break; }
    case 'itsctl': { const q = ctlOf(g, R, itOf(g, src, R, 'that')[0]); if (!q || who !== q.idx) return false; break; }
    case 'def': { const d = src?.attacking ?? R.trig?.target; if (d == null || who !== d) return false; break; }
    case 'pl': { const t = R.aim?.(f.pl); if (!t || t.player !== who) return false; break; }
  }
  if (f.own === 'you' && o.owner !== p.idx) return false;
  if (f.own === 'notyou' && o.owner === p.idx) return false;
  if (!f.alts.some((/** @type {string[]} */ a) => a.every(w => wordOk(g, o, w)))) return false;
  if (f.also && !f.also.every((/** @type {string} */ w) => wordOk(g, o, w))) return false;
  if (f.alsoAny && !f.alsoAny.every((/** @type {string[]} */ a) => a.some(w => wordOk(g, o, w)))) return false;
  if (f.kw && !f.kw.some((/** @type {string} */ k) => g.has(o, k))) return false;
  if (f.kwAll && !f.kwAll.every((/** @type {string} */ k) => g.has(o, k))) return false;
  if (f.noKw && f.noKw.some((/** @type {string} */ k) => g.has(o, k))) return false;
  if (f.ctr && counters67(g, o, f.ctr) <= 0) return false;
  if (f.noCtr && counters67(g, o, f.noCtr) > 0) return false;
  if (f.cmp) for (const c of f.cmp) if (!cmpOk(stat67(g, o, c.s), c.op, Array.isArray(c.v) ? c.v : num(g, p, src, c.v, R))) return false;
  if (f.pot && !cmpOk(stat67(g, o, 'power'), f.pot.op, f.pot.n) && !cmpOk(stat67(g, o, 'toughness'), f.pot.op, f.pot.n)) return false;
  if (f.parity && ((o.card.cmc || 0) % 2 === 0) !== (f.parity === 'even')) return false;
  if (f.tgtp && !(stat67(g, o, 'toughness') > stat67(g, o, 'power'))) return false;
  if (f.boosted && !(g.power(o) > g.basePower(o.card))) return false;
  if (f.entered && o.enteredTurn !== g.turn) return false;
  if (f.did && !((/attacked/.test(f.did) && o.attackedTurn35 === g.turn) || (/blocked/.test(f.did) && o.blocked67 === g.turn))) return false;
  if (f.hurt && !(o.damage > 0 || o.hurt67 === g.turn)) return false;
  if (f.atkYou && o.attacking !== p.idx) return false;
  if (f.blkSelf && !(src && src.blockedBy?.includes(o))) return false;
  if (f.blkBySelf && !(src && o.blockedBy?.includes(src))) return false;
  if (f.on && o.attachedTo !== (f.on === 'self' ? src : itOf(g, src, R, 'it')[0])) return false;
  if (f.onAny && !o.attachedTo?.fx?.type.creature) return false;
  if (f.chosen === 'type' && src?.chosenKind68 && !src.chosenType) { if (!o.fx.type[src.chosenKind68]) return false; } else if (f.chosen === 'type' && !(src?.chosenType && g.isA(o, src.chosenType))) return false;
  if (f.chosen === 'color' && !(src?.chosenColor && g.colorsOf(o).includes(src.chosenColor))) return false;
  if (f.named && o.card.name.toLowerCase() !== f.named && (o.card.frontName || '').toLowerCase() !== f.named) return false;
  if (f.with && o.with67 !== src?.iid) return false;
  if (f.x68 && !P68.fits68(g, p, src, o, f.x68, R)) return false;
  return true;
}
/** Every object a filter covers @param {any} g @param {any} p @param {any} src @param {any} f @param {any} [R] @returns {any[]} */
export function pool67(g, p, src, f, R = {}) {
  let qs = g.alive();
  if (f.zoneOf === 'you') qs = [p]; else if (f.zoneOf === 'opp') qs = g.opponents(p);
  else if (f.zoneOf === 'that') { const q = thatPl(g, p, src, R); qs = q ? [q] : []; }
  else if (f.zoneOf === 'def') qs = [g.players[src?.attacking ?? -1]].filter(Boolean);
  else if (f.zoneOf === 'pl') { const t = R.aim?.(f.pl); qs = t?.player != null ? [g.players[t.player]] : []; }
  let l = qs.flatMap((/** @type {any} */ q) => q[f.zone || 'battlefield']).filter((/** @type {any} */ o) => fits67(g, p, src, o, f.zone ? { ...f, ctl: null } : f, R));
  if (f.max && l.length) { const m = Math.max(...l.map((/** @type {any} */ o) => stat67(g, o, f.max))); l = l.filter((/** @type {any} */ o) => stat67(g, o, f.max) === m); }
  return l;
}

// ---------- "it", "that player", "that much"
const ctlOf = (/** @type {any} */ g, /** @type {any} */ R, /** @type {any} */ o) => { if (!o) return null; const i = R.ctl?.get(o.iid) ?? (onBf(o) || o.zone === 'stack' ? o.controller : o.ctl67 ?? o.controller); return g.players[i] || null; };
/** @param {any} g @param {any} src @param {any} R @param {string} r @returns {any[]} */
function itOf(g, src, R, r) {
  const t = R.trig;
  if (r === 'trig') return t?.o ? [t.o] : src ? [src] : [];
  if (r === 'that') {
    if (R.it?.length && !(R.it.length === 1 && R.it[0] === src && (t?.that || (t?.o && t.o !== src)))) return R.it;
    if (t?.that || t?.o) return [t.that || t.o];
    // ("the exiled card's power": the card its cost moved)
    const c = (src?.costMoves67 || src?.costMoves || []).map((/** @type {any} */ m) => m.o).filter((/** @type {any} */ o) => o && o !== src);
    return c.length ? [c[c.length - 1]] : src ? [src] : [];
  }
  if (R.it?.length) return R.it;
  return t?.o ? [t.o] : src ? [src] : [];
}
/** @param {any} g @param {any} p @param {any} src @param {any} R */
function thatPl(g, p, src, R) {
  if (R.pl != null) return g.players[R.pl];
  const t = R.trig;
  if (t?.target != null) return g.players[t.target];
  if (t?.p != null) return g.players[t.p];
  const o = R.it?.[0];
  return o ? ctlOf(g, R, o) : null;
}
/** The players a word names @param {any} g @param {any} p @param {any} src @param {any} w @param {any} R @returns {any[]} */
export function players67(g, p, src, w, R) {
  if (w.cond) return players67(g, p, src, { ...w, cond: null }, R).filter(q => cond(g, p, src, w.cond, { ...R, pl: q.idx }));
  const live = (/** @type {any[]} */ l) => l.filter(q => q && !q.lost);
  switch (w.k) {
    case 'you': return [p];
    case 'self': return live([g.players[R.me ?? p.idx]]);
    case 'each': return g.order(g.active).filter((/** @type {any} */ q) => !q.lost);
    case 'opps': return g.order(g.active).filter((/** @type {any} */ q) => g.opponents(p).includes(q));
    case 'others': return g.order(g.active).filter((/** @type {any} */ q) => !q.lost && q !== p);
    case 'oppsBut': { const x = thatPl(g, p, src, R); return g.opponents(p).filter((/** @type {any} */ q) => q !== x); }
    case 'that': return live([thatPl(g, p, src, R)]);
    case 'they': { if (R.pls?.length) return live(R.pls.map((/** @type {number} */ i) => g.players[i])); return live([R.pl != null || !R.it?.length ? thatPl(g, p, src, R) : ctlOf(g, R, R.it[0])]); }
    case 'ctl': {
      // (rules 68) "… unless its controller pays {1}": the target's controller, not the caster
      if (w.of) return live([ctlOf(g, R, objs(g, { ...R, p, src }, w.of)[0])]);
      if (g.rules >= 68 && !R.it?.length && !R.trig?.that && !R.trig?.o && R.aim) { const t = R.aim(0); if (t?.obj) return live([ctlOf(g, R, t.obj)]); }
      return live([ctlOf(g, R, itOf(g, src, R, 'that')[0])]);
    }
    case 'own': { const o = itOf(g, src, R, 'that')[0]; return live([o && g.players[o.owner]]); }
    case 'def': return live([g.players[R.trig?.o?.attacking ?? src?.attacking ?? R.trig?.target ?? -1]]);
    case 'attctl': return live([src?.attachedTo ? g.players[src.attachedTo.controller] : R.trig?.o ? ctlOf(g, R, R.trig.o) : null]);
    case 'attpl': return live([g.players[src?.enchantsPlayer ?? -1]]);
    case 'active': return live([g.players[g.active]]);
    case 'opp1': return live([p.agent.weakestOpponent(g, p)]);
    case 'slots': return live(w.i.map((/** @type {number} */ i) => R.aim?.(i)).filter((/** @type {any} */ t) => t?.player != null).map((/** @type {any} */ t) => g.players[t.player]));
    case 'slot': { const t = R.aim?.(w.i); return t?.player != null ? live([g.players[t.player]]) : []; }
    default: return P68.players68(g, p, src, w, R);
  }
}
/** The objects a noun names (a pick is made by who, or the controller) @param {any} g @param {any} R @param {any} no @returns {any[]} */
function objs(g, R, no) {
  const { p, src } = R;
  if (!no) return [];
  const tgt70 = (/** @type {any} */ t) => t?.obj || (g.rules >= 70 && t?.spell?.o) || null;
  if (g.rules >= 70 && src?.over70?.[no.i]?.f && no.k === 'slot') return pool67(g, p, src, src.over70[no.i].f, R);
  if (no.k === 'slot') { const o = tgt70(R.aim(no.i)); return o ? [o] : []; }
  if (no.k === 'slots') return no.i.map((/** @type {number} */ i) => tgt70(R.aim(i))).filter(Boolean);
  if (no.k === 'ref') {
    if (no.r === 'revealed69') { const o = g.objects.get(src?.revealed69 ?? -1); return o ? [o] : []; }
    if (no.r === 'self') return src && (!no.z || src.zone === no.z) ? [src] : [];
    if (no.r === 'chosen') return R.chosen || R.it || [];
    if (no.r === 'att') return src?.attachedTo ? [src.attachedTo] : R.trig?.o && R.trig.att ? [R.trig.o] : [];
    if (no.r === 'sacd') { const o = g.objects.get(p.lastSac67); return o ? [o] : []; }
    if (no.r === 'those') return R.it?.length ? R.it : R.trig?.os?.length ? R.trig.os : itOf(g, src, R, 'that');
    return itOf(g, src, R, no.r).slice(0, 1);
  }
  if (no.k === 'all') return pool67(g, p, src, no.f, R);
  if (no.k === 'many') return [...new Set(no.l.flatMap((/** @type {any} */ x) => objs(g, R, x)))];
  if (no.k === 'topGy69') { const o = [...p.graveyard].reverse().find((/** @type {any} */ x) => x.fx.type.creature); return o ? [o] : []; }
  if (no.k === 'named68') { const a = objs(g, R, no.a)[0]; return a ? [a, ...pool67(g, p, src, no.f, R).filter(o => o !== a && o.card.name === a.card.name)] : []; }
  return [];
}

// ---------- amounts and conditions
/** @param {any} g @param {any} p @param {any} src @param {any} a @param {any} [R] @returns {number} */
export function num(g, p, src, a, R = {}) {
  if (a == null) return 0;
  if (typeof a === 'number') return a;
  if (a.x) return R.xw != null ? num(g, p, src, R.xw, { ...R, xw: null }) : R.x ?? R.ctx?.x ?? (g.rules >= 72 && g.xNow != null && src?.zone !== 'battlefield' ? g.xNow : src?.castX) ?? 0;
  const S = { ...R, p, src };
  const one = (/** @type {any} */ no) => objs(g, S, no)[0];
  const ppl = (/** @type {any} */ w) => players67(g, p, src, w, R);
  switch (a.n) {
    case 'that': return R.n ?? R.trig?.n ?? 1;
    case 'mul': return a.k * num(g, p, src, a.a, R);
    case 'prod': return num(g, p, src, a.a, R) * num(g, p, src, a.b, R);
    case 'half': { const v = num(g, p, src, a.a, R) / 2; return a.up ? Math.ceil(v) : Math.floor(v); }
    case 'add': return num(g, p, src, a.a, R) + num(g, p, src, a.b, R);
    case 'count': return pool67(g, p, src, a.f, R).length;
    case 'max': return Math.max(0, ...pool67(g, p, src, a.f, R).map(o => stat67(g, o, a.s)));
    case 'sum': return objs(g, S, a.of).reduce((s, o) => s + Math.max(0, stat67(g, o, a.s)), 0);
    case 'stat': return Math.max(0, stat67(g, one(a.of), a.s));
    case 'ctr': return objs(g, S, a.of).reduce((s, o) => s + counters67(g, o, a.kind), 0);
    case 'hand': return ppl(a.w).reduce((s, q) => s + q.hand.length, 0);
    case 'lib': return ppl(a.w).reduce((s, q) => s + q.library.length, 0);
    case 'life': return Math.max(0, ...ppl(a.w).map(q => q.life));
    case 'lifeWay': return R.lost || 0;
    case 'dealt': return R.dealt || R.trig?.n || 0;
    case 'turn': return a.w === 'gained' ? (p.gainedTurn === g.turn ? p.gainedAmt || 0 : 0) : p.lostLifeTurn === g.turn ? p.lostAmt || 0 : 0;
    case 'opps': return g.opponents(p).length;
    case 'pls': return g.alive().length;
    case 'cast': { const l = g.castThisTurn(p).filter((/** @type {any} */ o) => !a.f || fits67(g, p, src, o, a.f, R)); return Math.max(0, l.length - (a.other && l.includes(src) ? 1 : 0)); }
    case 'died': return g.diedTurn === g.turn ? g.died65?.turn === g.turn ? g.died65.n : 1 : 0;
    case 'drawn': return p.drawsThisTurn?.turn === g.turn ? p.drawsThisTurn.n : 0;
    case 'converge': return src?.convergeN || 0;
    case 'domain': return ['plains', 'island', 'swamp', 'mountain', 'forest'].filter(t => p.battlefield.some((/** @type {any} */ o) => o.fx.type.land && g.isA(o, t))).length;
    case 'gyTypes': return new Set(ppl(a.w).flatMap(q => q.graveyard).flatMap((/** @type {any} */ o) => ['creature', 'artifact', 'enchantment', 'instant', 'sorcery', 'planeswalker', 'land', 'battle'].filter(t => o.fx.type[t]))).size;
    case 'colors': return g.colorsAmong62(p);
    case 'kicked': return Math.max(g.rules >= 69 ? src?.kicks69?.length || 0 : 0, Number(src?.kicked) || 0);
    case 'spent': return ((a.it && R.trig?.o) || src)?.spent37 || 0;
    case 'excess': return R.excess || 0;
    case 'squad': return src?.squadN67 || 0;
    case 'blockers': return (one({ k: 'ref', r: 'it' })?.blockedBy || []).filter(onBf).length;
    case 'dev': return g.dynValue(p, { dyn: 'devotion', color: a.c });
    case 'speed': return p.speed || 0;
    case 'pctr': return ppl(a.w).reduce((s, q) => s + (q[a.kind] || 0), 0);
    case 'party': { const l = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature); return Math.min(4, ['cleric', 'rogue', 'warrior', 'wizard'].filter(t => l.some((/** @type {any} */ o) => g.isA(o, t))).length); }
    case 'attached': { const o = one(a.of); return o ? g.attachments(o).filter((/** @type {any} */ x) => x.fx.type.aura || x.fx.type.equipment).length : 0; }
    case 'way2': return (g.rules >= 68 ? [...(R.ctx?.trail || []), ...(src?.costMoves67 || [])] : R.ctx?.trail || []).filter((/** @type {any} */ m) => m.from !== m.to && fits67(g, p, src, m.o, a.f, R)).length || (R.it || []).filter((/** @type {any} */ o) => fits67(g, p, src, o, a.f, R)).length;
    case 'way': { if (g.rules >= 69 && !(R.ctx?.trail || []).length && R.trig?.os) return R.trig.os.filter((/** @type {any} */ o) => fits67(g, p, src, o, { ...a.f, ctl: null })).length; const l = (R.ctx?.trail || []).filter((/** @type {any} */ m) => m.from !== m.to && m.from !== 'stack').map((/** @type {any} */ m) => m.o).filter((/** @type {any} */ o) => fits67(g, p, src, o, { ...a.f, ctl: null, card: false, alts: a.f.alts.map((/** @type {string[]} */ x) => x.filter(w => w !== 'card' && w !== 'permanent')) }, R)); return l.length || (R.did ? R.it?.length || 0 : 0); }
    default: return P68.num68(g, p, src, a, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} c @param {any} [R] @returns {boolean} */
export function cond(g, p, src, c, R = {}) {
  const S = { ...R, p, src }, bf = (/** @type {any} */ q) => q.battlefield;
  const one = (/** @type {any} */ no) => objs(g, S, no)[0];
  /** @param {string} w @returns {any[]} */
  const ps = w => (w === 'you' || w === 'your' ? [p] : /^(?:an opponent|your opponents|an opponent's)$/.test(w) ? g.opponents(p) : /^(?:that player|they|that player's)$/.test(w) ? [thatPl(g, p, src, R)].filter(Boolean) : /^defending player/.test(w) ? players67(g, p, src, { k: 'def' }, R)
    : w === 'its controller' ? players67(g, p, src, { k: 'ctl' }, R) : w === 'enchanted player' ? players67(g, p, src, { k: 'attpl' }, R) : /^each player|^a player/.test(w) ? g.alive() : /^each opponent|^no opponent/.test(w) ? g.opponents(p) : []);
  const some = (/** @type {string} */ w, /** @type {(q: any) => boolean} */ t) => (/^each /.test(w) ? ps(w).every(t) : ps(w).some(t));
  switch (c.t) {
    case 'and': return cond(g, p, src, c.a, R) && cond(g, p, src, c.b, R);
    case 'or': return cond(g, p, src, c.a, R) || cond(g, p, src, c.b, R);
    case 'not': return !cond(g, p, src, c.a, R);
    case 'old': return g.evalCond(p, src, c.o, { ...(R.ctx || {}), trig: R.trig, resolving: true });
    case 'ctl': {
      const n = typeof c.n === 'number' ? c.n : num(g, p, src, c.n, R);
      const k = (/** @type {any} */ q) => { const l = bf(q).filter((/** @type {any} */ o) => fits67(g, p, src, o, { ...c.f, ctl: null }, R)); return c.dn ? new Set(l.map((/** @type {any} */ o) => o.card.name)).size : l.length; };
      return c.w === 'no opponent' ? !ps(c.w).some(q => cmpOk(k(q), c.op, n)) : c.w === 'your opponents' ? cmpOk(ps(c.w).reduce((s, q) => s + k(q), 0), c.op, n) : some(c.w, q => cmpOk(k(q), c.op, n));
    }
    case 'more': { const k = (/** @type {any} */ q) => bf(q).filter((/** @type {any} */ o) => fits67(g, p, src, o, { ...c.f, ctl: null }, R)).length; const b = ps(c.than); return ps(c.w).some(q => (/^each/.test(c.than) ? b.every(x => x === q || k(q) > k(x)) : b.some(x => x !== q && k(q) > k(x)))); }
    case 'cmdr': return bf(p).some((/** @type {any} */ o) => o.isCommander && o.owner === p.idx);
    case 'life': return some(c.w, q => cmpOk(q.life, c.op, c.n));
    case 'lifeMore': return g.opponents(p).some((/** @type {any} */ q) => p.life > q.life);
    case 'lifeLess': return g.opponents(p).some((/** @type {any} */ q) => q.life > p.life);
    case 'lifeOver': return p.life >= (g.startLife ?? 40) + c.n;
    case 'hand': return some(c.w, q => cmpOk(q.hand.length, c.op, c.n));
    case 'handMore': return g.opponents(p)[c.all ? 'every' : 'some']((/** @type {any} */ q) => p.hand.length > q.hand.length);
    case 'turn': return (g.active === p.idx) === !!c.you;
    case 'turnThat': return thatPl(g, p, src, R)?.idx === g.active;
    case 'main': return g.active === p.idx && /^main/.test(g.phase);
    case 'step': return g.phase === c.s && (!c.you || g.active === p.idx);
    case 'preAtk': return g.active === p.idx && ['untap', 'upkeep', 'draw', 'main1'].includes(g.phase);
    case 'attacked': return p.attackedTurn === g.turn;
    case 'attackedN': return p.attackCount25?.turn === g.turn && p.attackCount25.n >= c.n;
    case 'died': return c.mine ? p.died67 === g.turn : g.diedTurn === g.turn;
    case 'gained': return p.gainedTurn === g.turn && (p.gainedAmt || 0) >= c.n;
    case 'oppLost': return g.opponents(p).some((/** @type {any} */ q) => q.lostLifeTurn === g.turn);
    case 'lost': return p.lostLifeTurn === g.turn;
    case 'oppHurt': return g.opponents(p).some((/** @type {any} */ q) => q.damagedTurn === g.turn);
    case 'castN': return g.castThisTurn(p).length >= c.n;
    case 'castF': return g.castThisTurn(p).filter((/** @type {any} */ o) => fits67(g, p, src, o, c.f, R)).length >= c.n;
    case 'desc': return p.descended44 === g.turn;
    case 'drawn': return p.drawsThisTurn?.turn === g.turn && p.drawsThisTurn.n >= c.n;
    case 'kicked': return !!(src?.kicked || R.ctx?.kicked);
    case 'zone': { const o = one(c.of); return !!o && o.zone === c.z && (!c.mine || o.owner === p.idx); }
    case 'is': { const o = one(c.of); return !!o && fits67(g, p, src, o, c.f, R); }
    case 'kw': { const o = one(c.of); return !!o && (was(o)?.kws ? was(o).kws.includes(c.kw) : g.has(o, c.kw)); }
    case 'ctr': return cmpOk(counters67(g, one(c.of), c.kind), c.op, c.n);
    case 'stat': { const o = one(c.of); return !!o && cmpOk(stat67(g, o, c.s), c.op, num(g, p, src, c.v, R)); }
    case 'didTurn': { const o = one(c.of); return !!o && (c.d === 'entered' ? o.enteredTurn === g.turn : c.d === 'attacked' ? o.attackedTurn35 === g.turn || o.attacking != null : o.blocked67 === g.turn || o.blocking != null); }
    case 'wasCast': return !!one(c.of)?.wasCast;
    case 'youCast': return !!src?.wasCast && (!c.hand || src.castFrom === 'hand');
    case 'castZone': return !!src?.wasCast && src.castFrom === c.z;
    case 'cmp': return cmpOk(num(g, p, src, c.a, R), c.op, num(g, p, src, c.b, R));
    case 'did': return !!R.did;
    case 'own': return !!OWNC67[c.id]?.(g, p, src, { ...R, it: R.it, one: R.trig?.o, k: c.w, n: c.n });
    case 'greatest': { const l = all(g).filter((/** @type {any} */ o) => fits67(g, p, src, o, { ...c.f, ctl: null }, R)), m = Math.max(...l.map((/** @type {any} */ o) => stat67(g, o, c.s))); return l.some((/** @type {any} */ o) => o.controller === p.idx && stat67(g, o, c.s) === m); }
    case 'altTag': return !!src?.wasCast && src.altPick67?.tag === c.tag;
    case 'chose': return String(src?.chose65 || '').toLowerCase() === c.v;
    case 'noTribute': return !src?.tribute67;
    case 'shares': { const o = one(c.of), b = src; if (!o || !b) return false; return c.what === 'creature' ? o.fx.type.creature && (o.fx.subtypes.some((/** @type {string} */ t) => !OTHER_TYPES.has(t) && wordOk(g, b, t)) || (o.fx.kw.has('changeling') && b.fx.type.creature)) : ['creature', 'artifact', 'enchantment', 'instant', 'sorcery', 'planeswalker', 'land', 'battle'].some(t => o.fx.type[t] && b.fx.type[t]); }
    case 'monarch': return g.monarch === p.idx;
    case 'noMonarch': return g.monarch == null;
    case 'lastTurn': { const l = g.players.map((/** @type {any} */ q) => (q.turnSpells?.turn === g.turn - 1 ? q.turnSpells.n : 0)); return c.one ? l.some((/** @type {number} */ n) => n >= c.n) : cmpOk(l.reduce((/** @type {number} */ a, /** @type {number} */ b) => a + b, 0), c.op, c.n); }
    case 'left': return p.leftTurn === g.turn;
    case 'void': return g.void67 === g.turn;
    case 'spent': return (((c.it && R.trig?.o) || src)?.spent37 || 0) >= c.n;
    case 'spentCol': return c.syms.every((/** @type {string} */ s) => (src?.spentCols44?.[s] || 0) >= c.syms.filter((/** @type {string} */ x) => x === s).length);
    case 'excess': return (R.excess || 0) > 0;
    case 'gyLeft': return p.gyLeft67 === g.turn;
    case 'handLess': return g.opponents(p).some((/** @type {any} */ q) => q.hand.length > p.hand.length);
    case 'lifeHalf': return p.life <= (g.startLife ?? 40) / 2;
    case 'hadIt': return R.it?.[0] ? R.ctl?.get(R.it[0].iid) === p.idx : false;
    case 'firstCombat': return g.combats65?.turn === g.turn && g.combats65.n === 1;
    case 'paired': return !!src?.pair50;
    case 'targets': { const ch = g.castChoice50; return ch?.o === src && (ch.targets || []).some((/** @type {any} */ t) => t?.obj && fits67(g, p, src, t.obj, c.f, R)); }
    case 'atkMe': return all(g).some((/** @type {any} */ o) => o.attacking === p.idx);
    case 'atkStep': return g.phase === 'combat' && g.step67 === 'atk';
    case 'blkStep': return g.phase === 'combat' && g.step67 === 'blk';
    case 'preAtkAny': return ['untap', 'upkeep', 'draw', 'main1'].includes(g.phase);
    case 'preDmg': return ['untap', 'upkeep', 'draw', 'main1', 'combat'].includes(g.phase);
    case 'init': return g.initiative === p.idx;
    case 'won': return !!R.won;
    case 'day': return g.dayNight === c.d;
    default: return P68.cond68(g, p, src, c, R, one);
  }
}

// ---------- choices
/** @param {any} g @param {any} q @param {any} src @param {string} text @param {() => boolean} ai */
async function yes(g, q, src, text, ai) {
  if (q.agent.confirm67Async) return q.agent.confirm67Async(g, q, src, text);
  return !!ai();
}
/** good > 0: the chooser wants the best of them, else gives up the least @param {any} g @param {any} q @param {any[]} pool @param {number} min @param {number} max @param {string} text @param {number} good */
async function pick(g, q, pool, min, max, text, good) {
  max = Math.min(max, pool.length); min = Math.min(min, max);
  if (!pool.length || max <= 0) return [];
  if (min === pool.length && min === max) return pool;
  if (q.agent.chooseCardsAsync) {
    const r = await q.agent.chooseCardsAsync(g, q, pool, max, text);
    if (r) { const got = r.filter((/** @type {any} */ o) => pool.includes(o)); return got.length >= min ? got : [...got, ...pool.filter(o => !got.includes(o))].slice(0, min); }
  }
  const v = (/** @type {any} */ o) => q.agent.value(g, o) + (onBf(o) ? q.agent.pieceWorth?.(g, q, o) || 0 : (o.card.cmc || 0) * 0.3);
  const l = [...pool].sort((a, b) => (good > 0 ? v(b) - v(a) : v(a) - v(b)) || a.iid - b.iid);
  return l.slice(0, good > 0 ? max : min);
}

// ---------- what the AI thinks of an action, for the player it belongs to
/** @param {any} g @param {any} p @param {any} src @param {any[]} ops @param {any} [R] @returns {number} */
export function worth67(g, p, src, ops, R = {}) {
  const S = { ...R, p, src, aim: R.aim || (() => null) };
  const N = (/** @type {any} */ a) => { try { return a?.x ? Math.max(1, S.x ?? S.ctx?.x ?? 2) : num(g, p, src, a, S); } catch { return 1; } };
  const V = (/** @type {any} */ o) => (o ? p.agent.value(g, o) : 0);
  const side = (/** @type {any} */ w, /** @type {number} */ v) => { // v: worth to the player it happens to
    if (!w || w.k === 'you') return v;
    if (/^(?:opps|opp1|def|oppsBut)$/.test(w.k)) return -v * (w.k === 'opps' ? Math.max(1, g.opponents(p).length * 0.6) : 1);
    if (w.k === 'each') return v * -0.15;
    if (w.k === 'slot') return Math.abs(v);
    const q = players67(g, p, src, w, S)[0]; return q === p ? v : q ? -v : -v * 0.5;
  };
  const on = (/** @type {any} */ no, /** @type {(o: any, mine: boolean) => number} */ f, /** @type {number} */ guess) => {
    if (!no) return 0;
    if (no.k === 'slot' || no.k === 'slots') return guess * (no.k === 'slots' ? 1.4 : 1);
    if (no.k === 'pick') return guess;
    return objs(g, S, no).reduce((s, o) => s + f(o, o.controller === p.idx), 0);
  };
  let t = 0;
  for (const o of ops) {
    switch (o.op) {
      case 'draw': t += side(o.w, 2 * N(o.n)); break;
      case 'discard': t += side(o.w, o.n === 'all' ? -4 : -1.4 * N(o.n)); break;
      case 'gain': t += side(o.w, 0.15 * N(o.n)); break;
      case 'lose': t += side(o.w, -0.3 * N(o.n)); break;
      case 'mill': t += side(o.w, -0.1 * N(o.n)); break;
      case 'win': t += side(o.w, 1000); break;
      case 'loseGame': t += side(o.w, -1000); break;
      case 'token': t += side(o.w, o.copy ? 4 : o.kind ? (o.kind === 'treasure' ? 1.6 : 1.1) * N(o.n) : N(o.n) * (0.4 + 0.45 * (N(o.p) + N(o.t)))); break;
      case 'ctr': t += on(o.on, (x, mine) => (/^-|^stun$/.test(o.kind) ? -1 : 1) * (mine ? 1 : -1) * N(o.n) * 0.9, N(o.n) * 1.1); break;
      case 'mod': { const v = ((N(o.p) || 0) + (N(o.t) || 0)) * 0.3 * (o.per ? N(o.per) : 1) + (o.kw?.length || 0) * 0.5 - (o.cant ? 1.2 : 0) - (o.loseAll ? 1.5 : 0) + (o.become ? 1 : 0); t += on(o.on, (x, mine) => (mine ? v : -v), Math.abs(v) + 0.2); break; }
      case 'destroy': case 'exile': t += on(o.on, (x, mine) => (mine ? -1 : 1) * V(x), 4); break;
      case 'damage': t += (o.to || []).reduce((/** @type {number} */ s, /** @type {any} */ no) => s + on(no, (x, mine) => (g.toughness(x) - x.damage <= N(o.n) ? (mine ? -1 : 1) * V(x) : 0), 1 + N(o.n) * 0.6), 0) + (o.who || []).reduce((/** @type {number} */ s, /** @type {any} */ w) => s + side(w, -0.35 * N(o.n)), 0); break;
      case 'sac': t += o.w.k === 'you' ? -on(o.on, x => Math.max(0.5, V(x)), 1.5) : side(o.w, -3); break;
      case 'move': t += o.to === 'battlefield' ? 4 : o.to === 'hand' ? on(o.on, (x, mine) => (onBf(x) ? (mine ? -1 : 1) * V(x) * 0.6 : mine ? 2 : -2), 2) : on(o.on, (x, mine) => (onBf(x) ? (mine ? -1 : 1) * V(x) : (x.owner === p.idx) === (o.to !== 'graveyard') ? 0.6 : -0.3), 1.5); break;
      case 'tap': t += on(o.on, (x, mine) => (mine ? -0.6 : 0.8), 0.8); break;
      case 'freeze': t += on(o.on, (x, mine) => (mine ? -1 : 1), 1); break;
      case 'untap': if (o.on.k === 'slot') { const e = p.agent.loopEngine?.(g, p, src); if (e?.tapped) { t += 4; break; } } t += on(o.on, (x, mine) => (mine && x.tapped ? 0.8 : 0), 0.7); break;
      case 'steal': t += 6; break;
      case 'fight': t += 2; break;
      case 'search': t += side(o.w, 2.5 * Math.min(3, N(o.n))); break;
      case 'look': t += o.take ? 2 * N(o.take.n) : 0.4; break;
      case 'lib': t += side(o.w, (o.k === 'investigate' ? 1.3 : o.k === 'proliferate' ? 1 : o.k === 'populate' ? 2 : 0.5) * Math.max(1, N(o.n) * 0.6)); break;
      case 'pctr': t += side(o.w, (o.kind === 'poison' || o.kind === 'rad' ? -1.2 : 0.6) * N(o.n)); break;
      case 'exTop': t += o.w.k === 'you' ? 0.2 : 0.3; break;
      case 'mayPlay': case 'castFree': t += o.free || o.op === 'castFree' ? 3 : 1.6; break;
      case 'mana': t += 1; break;
      case 'extraTurn': t += side(o.w, 15); break;
      case 'emblem68': t += g.rules >= 72 ? side(o.w, 12) : 0.6; break;
      case 'monarch': t += side(o.w, 4); break;
      case 'if': { let c = true; try { c = cond(g, p, src, o.c, S); } catch { c = false; } t += worth67(g, p, src, (c ? o.then : o.no) || [], S); break; }
      case 'ifdid': t += worth67(g, p, src, o.then, S); break;
      case 'may': t += Math.max(0, worth67(g, p, src, [...o.yes, ...(o.then || [])], S)) * (o.w.k === 'you' ? 1 : 0); break;
      case 'pay': t += o.tax ? worth67(g, p, src, o.no, S) * 0.6 : Math.max(0, worth67(g, p, src, o.then || [], S) - 1); break;
      case 'xw': t += worth67(g, p, src, o.for, { ...S, xw: o.a }); break;
      case 'repeat': t += worth67(g, p, src, o.body, S) * Math.min(6, N(o.n)); break;
      case 'later': t += worth67(g, p, src, o.body, S) * 0.8; break;
      case 'coin': case 'clash': case 'nop': case 'chooseType': case 'choosePl': break;
      case 'oldfx': t += o.e.reduce((/** @type {number} */ s, /** @type {any} */ e) => s + (Number(p.agent.effectValue?.(g, p, src, e, false)) || 0), 0); break;
      case 'own': case 'payMany': case 'backOn': t += 2; break;
      case 'setLife': t += (N(o.n) - p.life) * 0.2 * (o.w.k === 'you' ? 1 : -1); break;
      case 'role': t += on(o.on, (/** @type {any} */ x, /** @type {boolean} */ mine) => (mine ? 1 : -1) * (o.good || 1) * 1.4, 1.2); break;
      case 'or': t += Math.max(...o.l.map((/** @type {any[]} */ l) => worth67(g, p, src, l, S))); break;
      case 'castAmong': case 'castHand': t += 4; break;
      case 'among': t += o.to === 'battlefield' ? 3.5 : 1.8; break;
      case 'noDmg': t -= 1; break;
      case 'until': t += o.to === 'cast' ? 4 : o.to === 'battlefield' ? 4 : o.to ? 2 : 0.3; break;
      case 'prevent': t += g.phase === 'combat' ? 1 : 0.1; break;
      default: t += 0.6;
    }
  }
  return t;
}

// ---------- the actions
/** @param {any} g @param {any} o @param {string} kind @param {number} n @param {any} p who puts them */
export function addCounters67(g, o, kind, n, p) {
  if (!onBf(o) && !(o.zone === 'exile')) return 0;
  if (n <= 0) return 0;
  const k = g.moreCounters(o, n, kind, 'effect', p?.idx);
  if (kind === '+1/+1') { o.counters += k; if (onBf(o)) g.fire('counterPut', { o, p: o.controller, by: p?.idx, n: k }); }
  else if (kind === '-1/-1') { o.counters -= k; if (k > 0) o.hadMinus = true; if (k > 0) g.fire('minusPut50', { o, by: p?.idx, n: k }); }
  else if (kind === 'loyalty') o.loyalty = (o.loyalty || 0) + k;
  else if (kind === 'defense') o.defense = (o.defense || 0) + k;
  else if (kind === 'time') o.timeCounters = (o.timeCounters || 0) + k;
  else if (KWC.has(kind)) { (o.permKw ||= new Set()).add(kind); markKeyword(o, kind); }
  else (o.named ||= {})[kind] = (o.named[kind] || 0) + k;
  if (g.rules >= 68 && k > 0 && kind !== '+1/+1' && onBf(o)) g.fire('anyCtr68', { o, p: o.controller, by: p?.idx, n: k, kind });
  g.touched27?.push(o);
  return k;
}
/** takes counters away; returns how many @param {any} o @param {string} kind @param {number} n */
export function takeCounters(o, kind, n) {
  let left = n;
  const cut = (/** @type {number} */ has) => { const k = Math.min(left, Math.max(0, has)); left -= k; return k; };
  if (kind === '+1/+1' || kind === 'any') o.counters -= o.counters > 0 ? cut(o.counters) : 0;
  if (kind === '-1/-1' || (kind === 'any' && o.counters < 0)) o.counters += cut(-o.counters);
  if (kind === 'loyalty') o.loyalty -= cut(o.loyalty);
  if (kind === 'time' || (kind === 'any' && o.timeCounters)) o.timeCounters -= cut(o.timeCounters || 0);
  for (const k of kind === 'any' ? Object.keys(o.named || {}) : [kind]) if (o.named?.[k] > 0) o.named = { ...o.named, [k]: o.named[k] - cut(o.named[k]) };
  if (KWC.has(kind) && o.permKw?.has(kind)) { o.permKw = new Set([...o.permKw].filter(x => x !== kind)); left--; }
  return n - left;
}
const life = (/** @type {any} */ g, /** @type {any} */ q, /** @type {number} */ d) => { if (!d) return; q.life += d; g.emit('life', { p: q.idx, d }); };
const note = (/** @type {any} */ g, /** @type {any} */ R, /** @type {any[]} */ l) => { R.it = l; for (const o of l) if (onBf(o) || o.zone === 'stack') R.ctl.set(o.iid, o.controller); };

/** what "until end of turn" and the other durations do to a permanent @param {any} g @param {any} R @param {any} o @param {any} op */
async function modify(g, R, o, op) {
  const { p, src } = R;
  if (op.prot70) o.prot70t = { turn: g.turn, l: op.prot70 };
  if (!onBf(o) && op.dur !== 'perp') return false;
  const per = op.per ? num(g, p, src, op.per, R) : 1;
  const P = num(g, p, src, op.p, R) * per, T = num(g, p, src, op.t, R) * per;
  let kw = op.kw || [];
  if (op.kwPick) { const i = p.agent.pick67Async ? await p.agent.pick67Async(g, p, src, 'Choose a keyword', op.kwPick) : 0; kw = [...kw, op.kwPick[i] || op.kwPick[0]]; }
  if (op.dur === 'hold') { (o.next67 ||= []).push({ hold: { iid: src.iid, ts: src.ts, ...op.hold }, p: P, t: T, kw, cant: op.cant || null, lose: op.lose || null, noUntap: !!op.noUntap }); return true; }
  if (op.typePick) { const ts = await typeOf(g, p, src); o.subTurn64 = { turn: g.turn, subs: [ts] }; }
  if (op.dur === 'stay') { o.permKw = new Set([...(o.permKw || []), ...kw]); return true; }
  if (op.give) { const t = o.temp67?.turn === g.turn ? o.temp67 : (o.temp67 = { turn: g.turn, w67: [], ab: [], st67: [] }); for (const u of op.give) { t.w67.push(...(u.w67 || [])); t.ab.push(...(u.ab || [])); t.st67.push(...(u.st67 || [])); } g._st67 = null; }
  if (op.dur === 'perp') { const was0 = o.perp67 || { p: 0, t: 0, kw: [] }; o.perp67 = { p: was0.p + P, t: was0.t + T, kw: [...new Set([...was0.kw, ...kw])] }; return true; }
  if (op.dur === 'next') { (o.next67 ||= []).push({ by: p.idx, p: P, t: T, kw, cant: op.cant || null, lose: op.lose || null }); return true; }
  o.tempP += P; o.tempT += T;
  if (kw.length) o.tempKw = new Set([...(o.tempKw || []), ...kw]);
  if (op.prot) {
    const q = op.prot === 'the color of your choice' ? [await colorPick(g, p, src, () => protColor(g, p))] : op.prot === 'the chosen color' ? [src.chosenColor || 'W'] : op.prot === 'all colors' ? ['W', 'U', 'B', 'R', 'G'] : [COL[op.prot] || op.prot.replace(/s$/, '')];
    o.tempProt = { turn: g.turn, q: [...(o.tempProt?.turn === g.turn ? o.tempProt.q : []), ...q] };
  }
  if (op.lose) o.stripped = { turn: g.turn, kws: [...(o.stripped?.turn === g.turn ? o.stripped.kws : []), ...op.lose] };
  if (op.loseAll) o.loseAll67 = g.turn;
  if (op.cant) { if (/block/.test(op.cant)) o.noBlockTurn = g.turn; if (/attack/.test(op.cant)) o.noAttackTurn = g.turn; }
  if (op.evade) (o.evade67 = o.evade67?.turn === g.turn ? o.evade67 : { turn: g.turn, l: [] }).l.push({ ...op.evade, by: p.idx });
  if (op.must) o.mustAttack27 = g.turn;
  if (op.unDefend) o.defenderAttackTurn55 = g.turn;
  if (op.noRegen && g.rules >= 74) o.noRegen74 = g.turn;
  if (op.base) o.animPT = { p: num(g, p, src, op.base.p, R), t: num(g, p, src, op.base.t, R), turn: g.turn, ts: ++g.tsN };
  if (op.baseP != null) o.animPT = { p: op.baseP, t: g.setLayer(o)?.t ?? g.baseToughness(o.card), turn: g.turn, ts: ++g.tsN };
  if (op.color) { const c = op.color === 'pick' ? await colorPick(g, p, src, () => 'U') : COL[op.color]; if (c) o.tempColor = { turn: g.turn, color: c, ts: ++g.tsN }; }
  if (op.become) {
    const w = op.become.words, own = op.become.p == null, P2 = own ? g.basePower(o.card) : num(g, p, src, op.become.p, R), T2 = own ? g.baseToughness(o.card) : num(g, p, src, op.become.t, R);
    const subs = w.filter((/** @type {string} */ x) => !(x in COL) && !['colorless', 'artifact', 'creature', 'enchantment', 'land'].includes(x));
    const fx = { ...o.fx, type: { ...o.fx.type, creature: true, ...(w.includes('artifact') ? { artifact: true } : {}), ...(w.includes('enchantment') ? { enchantment: true } : {}) }, subtypes: [...new Set([...o.fx.subtypes, ...subs])] };
    if (own && o.fx.type.creature) { if (subs.length) o.subTurn64 = { turn: g.turn, subs }; }
    else if (op.dur === 'perm') { o.set50 = { p: P2, t: T2, ts: ++g.tsN }; o.fx = fx; o.fxMod67 = true; if (kw.length) o.permKw = new Set([...(o.permKw || []), ...kw]); }
    else { o.animPT = { p: P2, t: T2, turn: g.turn, ts: ++g.tsN }; if (!o.fx.type.creature) { o.fx = fx; o.crewed = true; } else if (subs.length) o.subTurn64 = { turn: g.turn, subs }; }
    const c = w.find((/** @type {string} */ x) => x in COL); if (c) o.tempColor = { turn: g.turn, color: COL[c], ts: ++g.tsN };
    g._st67 = null;
  }
  return true;
}
/** the creature type a player names @param {any} g @param {any} p @param {any} src @returns {Promise<string>} */
async function typeOf(g, p, src) {
  /** @type {Record<string, number>} */ const n = {};
  for (const o of [...p.battlefield, ...p.hand, ...p.library]) if (o.fx.type.creature) for (const t of o.fx.subtypes) n[t] = (n[t] || 0) + 1;
  const ts = Object.entries(n).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  return (p.agent.chooseTypeAsync ? await p.agent.chooseTypeAsync(g, p, src, ts) : null) || ts[0] || 'human';
}
const protColor = (/** @type {any} */ g, /** @type {any} */ p) => { /** @type {Record<string, number>} */ const n = {}; for (const q of g.opponents(p)) for (const o of q.battlefield) for (const c of g.colorsOf(o)) n[c] = (n[c] || 0) + (o.fx.type.creature ? 3 : 1); return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || 'W'; };
async function colorPick(/** @type {any} */ g, /** @type {any} */ p, /** @type {any} */ src, /** @type {() => string} */ ai) {
  if (p.agent.pick67Async) { const cs = Object.keys(COL); return COL[cs[await p.agent.pick67Async(g, p, src, 'Choose a color', cs)] || cs[0]]; }
  return ai();
}
/** a cost inside an effect: can q pay it, and pay it @param {any} g @param {any} q @param {any} pay */
const payPlan = (g, q, pay) => (pay.cost?.energy ? (q.energy || 0) >= pay.cost.energy : pay.cost?.mana && pay.cost.life ? q.life > pay.cost.life && g.planPayment(q, parseCost(pay.cost.mana)) : payPlan0(g, q, pay));
/** @param {any} g @param {any} q @param {any} pay */
const payPlan0 = (g, q, pay) => (pay.cost?.mana ? g.planPayment(q, parseCost(pay.cost.mana)) : pay.cost?.life ? q.life > pay.cost.life : null);

/** @param {any} g @param {any} R @param {any[]} ops */
export async function run67(g, R, ops) {
  for (const op of ops) {
    if (g.over) return;
    const d = await one67(g, R, op);
    if (g.handlers.do67) g.emit('do67', { src: R.src, op, did: d });
    // (state-based actions wait until the whole ability has resolved, 704.4: "if it would die this turn, exile it instead")
    if (d !== undefined) R.did = d;
  }
}
/** One action. Returns whether it did anything ("if you do"), or undefined when that isn't a question
 * @param {any} g @param {any} R @param {any} op @returns {Promise<boolean | undefined>} */
async function one67(g, R, op) {
  const { p, src, ctx } = R, S = g.cn(src);
  // ("each opponent loses life equal to the number of creatures they control": counted for each player)
  const N = (/** @type {any} */ a, /** @type {any} */ me = null) => num(g, p, src, a, me ? { ...R, me: me.idx, ...(me !== p || /^(?:each|others)$/.test(op.w?.k || '') || (op.who || []).some((/** @type {any} */ w) => /^(?:each|others)$/.test(w.k)) ? { pl: me.idx } : {}) } : R);
  const who = () => { const l = players67(g, p, src, op.w || { k: 'you' }, R); if (op.w && op.w.k !== 'you' && op.w.k !== 'they' && op.w.k !== 'that') { if (l.length === 1) R.pl = l[0].idx; R.pls = l.map(q => q.idx); } return l; };
  const old = (/** @type {any} */ e, /** @type {any} */ q = p, /** @type {any} */ from = src, /** @type {any[]} */ targets = []) => g.doEffect(q, from, e, { ...ctx, targets, trig: R.trig, strict: true }, 0);
  /** the objects of a noun, chosen now if it is a choice @param {any} no @param {number} good @param {string} verb @param {any} [q] */
  const get = async (no, good, verb, q = p) => {
    if (no?.k !== 'pick') return objs(g, R, no);
    const f = q === p ? no.f : no.f;
    const pool = pool67(g, q, src, f.zone || f.ctl ? f : f, R).filter(o => verb !== 'sacrifice' || o.controller === q.idx);
    const n = typeof no.max === 'number' ? no.max : N(no.max), min = typeof no.min === 'number' ? no.min : N(no.min);
    return pick(g, q, pool, min, n, `${S}: choose what to ${verb}`, good);
  };
  switch (op.op) {
    case 'nop': return undefined;
    case 'noPrevent': g.noPrevent67 = g.turn; return true;
    case 'setLife': for (const q of who()) { const n = N(op.n, q); if (n > q.life) life(g, q, g.lifeGain(q, n - q.life)); else life(g, q, n - q.life); g.log(`${g.pn(q)}'s life total becomes ${q.life} (${S})`, { kind: 'minor', rule: '119.5' }); } return true;
    case 'revealN': { let n = 0; for (const q of who()) { const l = q.hand.filter((/** @type {any} */ o) => o !== src && fits67(g, q, src, o, op.f, R)); n = l.length; if (n) g.log(`${g.pn(q)} reveals ${l.map((/** @type {any} */ o) => g.cn(o)).join(', ')} (${S})`, { kind: 'minor' }); } R.n = n; return n > 0; }
    case 'flipUntil': { let n = 0; while (n < 100 && P72.flip72(g, p)) { n++; g.fire('wonFlip67', { p: p.idx }); } R.n = n; g.log(`${g.pn(p)} flips coins and wins ${n} before losing one (${S})`, { kind: 'minor', rule: '705.2' }); return n > 0; }
    case 'flipN': { let n = 0; for (let k = N(op.n); k > 0; k--) if (P72.flip72(g, p)) { n++; g.fire('wonFlip67', { p: p.idx }); } R.n = n; R.won = n > 0; g.log(`${g.pn(p)} flips ${N(op.n)} coins: ${n} won (${S})`, { kind: 'minor', rule: '705.2' }); return n > 0; }
    case 'backOn': { const h = objs(g, R, op.on)[0]; if (src.zone !== 'graveyard' || !onBf(h)) return false; g.move(src, 'battlefield', { under: p.idx }); if (onBf(src)) { src.attachedTo = h; g.trigger(src, 'etb'); g.log(`${S} returns attached to ${g.cn(h)}`, { kind: 'minor' }); } return onBf(src); }
    case 'payMany': { let k = 0; for (const q of who()) { while (k < 10) { const plan = payPlan(g, q, op.pay); if (!plan || !await yes(g, q, src, `pay ${op.pay.text}${k ? ` again (${k} so far)` : ''}`, () => true)) break; if (op.pay.cost.mana) g.commitPayment(q, g.planPayment(q, parseCost(op.pay.cost.mana))); else life(g, q, -op.pay.cost.life); k++; if (g.infinite(q) && k >= 5) break; } } R.n = k; if (k && op.then) await run67(g, R, op.then); if (k) g.log(`${g.pn(p)} pays ${esc(op.pay.text)} ${k} time${k === 1 ? '' : 's'} (${S})`, { kind: 'minor' }); return k > 0; }
    case 'gyBottom': for (const q of who()) { const l = [...q.graveyard]; shuffle(l, g.rand); for (const o of l) g.move(o, 'library', { bottom: true }); g.log(`${g.pn(q)} puts ${l.length} card${l.length === 1 ? '' : 's'} from their graveyard on the bottom of their library (${S})`, { kind: 'minor' }); } return true;
    case 'allShuffle': for (const q of who()) { for (const o of [...q.hand, ...q.graveyard]) if (o !== src) g.move(o, 'library'); shuffle(q.library, g.rand); g.log(`${g.pn(q)} shuffles their hand and graveyard into their library (${S})`, { kind: 'minor' }); } return true;
    case 'eachOf': { const l = [...(R.it?.length || g.rules < 68 ? R.it || [] : R.trig?.os || [R.trig?.o].filter(Boolean))], made = []; for (const o of l) { R.it = [o]; await run67(g, R, op.body); made.push(...(R.it || []).filter((/** @type {any} */ x) => x !== o)); } R.it = made; R.n = made.length; return made.length > 0; }
    case 'copyOf': {
      const m = (await get(op.a, 1, 'copy'))[0], l = objs(g, R, op.on).filter(onBf); if (!m) return false;
      const card = m.baseCard && !onBf(m) ? m.baseCard : m.card, x = op.ex || {};
      for (const o of l) if (o !== m) {
        if (!o.baseCard) o.baseCard = o.card;
        const kept = x.keep ? (o.fxCopy67 || o.fx).abilities.filter((/** @type {any} */ a) => JSON.stringify(a.effects).includes('copyOf')) : [];
        o.fxCopy67 ||= o.fx;
        o.card = x.name ? { ...card, name: o.baseCard.name, frontName: o.baseCard.frontName } : card; if (x.name) Object.defineProperty(o.card, 'fx', { value: card.fx, configurable: true, writable: true, enumerable: true });
        const w0 = m.card.fx === m.fx || onBf(m) ? m.fx : card.fx;
        o.fx = { ...w0, abilities: [...(w0.abilities || []), ...kept], kw: new Set([...w0.kw, ...(x.kw || [])]), type: { ...w0.type, ...(x.notLegend ? { legendary: false } : {}) } };
        if (x.give) { if (op.eot) { const t = gave(x.give); o.temp67 = { turn: g.turn, ...t }; } else o.give67 = gave(x.give); }
        if (x.words) { const ty = x.words.filter((/** @type {string} */ w) => w in o.fx.type), sb = x.words.filter((/** @type {string} */ w) => !(w in o.fx.type) && !(w in COL)); o.fx.type = { ...o.fx.type, ...Object.fromEntries(ty.map((/** @type {string} */ t) => [t, true])) }; o.fx.subtypes = x.only && sb.length ? sb : [...new Set([...o.fx.subtypes, ...sb])]; }
        if (x.p != null) o.animPT = { p: x.p, t: x.t, turn: op.eot ? g.turn : Infinity, ts: ++g.tsN };
        o.copyUntil = op.eot ? g.turn : null;
        (o.copy47 ||= []).push({ ts: ++g.tsN, card: o.card, fx: o.fx, eot: op.eot ? g.turn : null });
        g.log(`${g.cn(o)} becomes a copy of ${esc(card.name)}${op.eot ? ' until end of turn' : ''}`, { kind: 'minor', rule: '707.2' });
      }
      g._st67 = null; note(g, R, l); return l.length > 0;
    }
    case 'own': { const f = OWN67[op.id]; if (!f) { g.log(`${S}: ${op.id} isn't played`, { kind: 'minor' }); return false; } let any = false; for (const q of who()) any = !!(await f(g, R, { q, S, num: N, pick, yes, note, objs, addCounters: addCounters67, takeCounters, life, old, onBf, fits: fits67, pool: pool67, stat: stat67, run: run67, worth: worth67, trigger: queueNow, offStack: P70.offStack70 })) || any; return any; }
    case 'noMaxEver': for (const q of who()) q.noMax67 = true; return true;
    case 'or': { let any = false; for (const q of who()) { const R2 = { ...R, pl: q.idx, did: false }, mine = (/** @type {any[]} */ l) => l.map(o => (o.w ? { ...o, w: { k: 'that' } } : o)), can = op.l.filter((/** @type {any[]} */ l) => l.every(o => canDo(g, R2, o, q))); if (!can.length) continue; const w = can.map((/** @type {any[]} */ l) => worth67(g, q, src, l.map(o => (o.w ? { ...o, w: { k: 'you' } } : o)), { ...R2, p: q })); let i = w.indexOf(Math.max(...w)); if (can.length > 1 && q.agent.pick67Async) i = await q.agent.pick67Async(g, q, src, 'Choose one', can.map(words67)); await run67(g, R2, mine(can[i])); any ||= !!R2.did; R.it = R2.it; R.n = R2.n; } return any; }
    case 'addType': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) { o.addSub67 = [...new Set([...(o.addSub67 || []), ...op.words.filter((/** @type {string} */ w) => !(w in COL) && !(w in o.fx.type))])]; const ty = op.words.filter((/** @type {string} */ w) => w in o.fx.type); if (ty.length) { o.fx = { ...o.fx, type: { ...o.fx.type, ...Object.fromEntries(ty.map((/** @type {string} */ t) => [t, true])) } }; o.fxMod67 = true; } } note(g, R, l); return l.length > 0; }
    case 'noDmg': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) o.noDmg67 = g.turn; return l.length > 0; }
    case 'lureNow': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) o.lure67 = g.turn; return l.length > 0; }
    case 'moreBlk': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) o.moreBlk67 = { turn: g.turn, n: op.n }; return l.length > 0; }
    case 'flip': if (!onBf(src) || !src.card.backCard || src.frontCard) return false; await old({ k: 'transform' }); g._st67 = null; return true;
    case 'flipBack': { if (!onBf(src) || src.token) { if (src.token && onBf(src)) g.move(src, 'exile'); return false; } const back = (src.frontCard || src.card).backCard; g.move(src, 'exile'); if (src.zone !== 'exile' || !back) return false; g.move(src, 'battlefield', { under: src.owner }); if (onBf(src)) { src.frontCard ||= src.card; src.card = back; src.fx = back.fx; if (back.loyalty != null || src.fx.type.planeswalker) src.loyalty = Number(back.loyalty) || src.loyalty || 0; g._st67 = null; g.log(`${g.cn(src)} returns transformed`, { kind: 'minor', rule: '701.28a' }); g.trigger(src, 'etb'); } return onBf(src); }
    case 'roll': { R.n = P72.roll72(g, p, op.d); for (let k = (op.k68 || 1) - 1; k > 0; k--) R.n += 1 + Math.floor(g.rand() * op.d); R.roll75 = R.n; g.fire('rolled67', { p: p.idx, n: R.n }); g.log(`${g.pn(p)} rolls a d${op.d}: ${R.n} (${S})`, { kind: 'minor', rule: '706.2' }); return true; }
    case 'castAmong': case 'castHand': {
      let n = 0;
      const from = op.op === 'castHand' ? p.hand : (R.pile || R.it || []);
      for (let k = op.n || 1; k > 0; k--) {
        const pool = from.filter((/** @type {any} */ o) => !o.fx.type.land && ['exile', 'hand', 'library', 'graveyard'].includes(o.zone) && fits67(g, p, src, o, op.f, R));
        const [c] = await pick(g, p, pool, 0, 1, `${S}: choose a spell to cast without paying its mana cost`, 1);
        if (!c) break;
        if (c.zone === 'library') { g.move(c, 'exile'); c.with67 = src.iid; }
        if (op.gone68) c.gone68 = true;
        if (await g.cast(p, c, { mode: { alt: 'free' } })) n++; else break;
      }
      return n > 0;
    }
    case 'among': {
      const pile = (R.pile || R.it || []).filter((/** @type {any} */ o) => !onBf(o)), pool = pile.filter((/** @type {any} */ o) => fits67(g, p, src, o, op.f, R));
      const l = await pick(g, p, pool, op.up ? 0 : Math.min(op.n, pool.length), op.n, `${S}: choose ${op.n === 1 ? 'a card' : 'cards'} to ${op.to === 'hand' ? 'put into your hand' : op.to === 'exile' ? 'exile' : 'put onto the battlefield'}`, 1);
      for (const o of l) { g.move(o, op.to, op.to === 'battlefield' ? { under: p.idx, tapped: op.tapped } : {}); if (onBf(o)) g.trigger(o, 'etb'); }
      if (l.length) g.log(`${S}: ${l.map((/** @type {any} */ o) => g.cn(o)).join(', ')} ${op.to === 'hand' ? 'to hand' : op.to === 'exile' ? 'exiled' : 'onto the battlefield'}`, { kind: 'minor' });
      R.pile = pile.filter((/** @type {any} */ o) => !l.includes(o)); R.it = l; R.n = l.length; return l.length > 0;
    }
    case 'doubleTeam': { if (src.token || !onBf(src) || src.noTeam67) return false; const o = g.mk(src.card, g.players[src.owner]); o.zone = 'hand'; g.players[src.owner].hand.push(o); o.noTeam67 = src.noTeam67 = true; g.log(`${S}: a duplicate is conjured into ${g.pn(g.players[src.owner])}'s hand (double team)`, { kind: 'minor' }); return true; }
    case 'oldT': { const t = (R.ctx?.targets || []).find((/** @type {any} */ x) => x?.spell || x?.obj), o = t?.obj || t?.spell?.o; if (o) { R.it = [o]; R.ctl.set(o.iid, t.spell ? t.spell.p?.idx ?? o.controller : (R.ctx.trail || []).find((/** @type {any} */ m) => m.o === o && m.from === 'battlefield')?.ctl ?? o.controller); } return false; }
    case 'oldfx': await g.runEffects(p, src, op.e, { ...ctx, targets: undefined, strict: false, trig: R.trig }); return true;
    case 'until': {
      let any = false;
      for (const q of who()) {
        const seen = []; let hit = null;
        while (q.library.length && !hit) { const o = q.library.pop(); seen.push(o); o.zone = 'library'; if (fits67(g, p, src, o, op.f, R)) hit = o; if (seen.length > 400) break; }
        for (const o of [...seen].reverse()) q.library.push(o);
        g.log(`${S}: ${g.pn(q)} ${op.how}s ${seen.length} card${seen.length === 1 ? '' : 's'}${hit ? `, down to ${g.cn(hit)}` : ''}`, { kind: 'minor' });
        if (op.how === 'exile') for (const o of seen) g.move(o, 'exile');
        const rest = seen.filter(o => o !== hit); let took = false;
        if (hit && op.to && (!op.may || await yes(g, p, src, `put ${hit.card.name} ${op.to === 'hand' ? 'into your hand' : 'onto the battlefield'}`, () => true))) {
          took = true;
          if (op.to === 'cast') { if (hit.zone !== 'exile') g.move(hit, 'exile'); if (!(await yes(g, p, src, `cast ${hit.card.name} without paying its mana cost`, () => true)) || !(await g.cast(p, hit, { mode: { alt: 'free' } }))) took = false; }
          else if (hit.zone !== op.to) { g.move(hit, op.to, op.to === 'battlefield' ? { under: w0(op) === 'you' ? p.idx : q.idx, tapped: op.tapped } : {}); if (onBf(hit)) g.trigger(hit, 'etb'); }
        }
        const away = took || !hit ? rest : [...rest, ...(op.to ? [hit] : [])];
        if (op.rest) { shuffle(away, g.rand); for (const o of away) { if (op.rest === 'graveyard') g.move(o, 'graveyard'); else { if (o.zone === 'library') q.library.splice(q.library.indexOf(o), 1); else { g.move(o, 'library'); q.library.splice(q.library.indexOf(o), 1); } q.library.unshift(o); } } if (op.rest === 'shuffle') shuffle(q.library, g.rand); }
        R.it = hit ? [hit] : []; R.n = seen.length; any ||= !!hit;
      }
      return any;
    }
    case 'chooseType': { const ts = Object.entries((g.rules >= 71 && /from your graveyard/i.test(src.card.text || '') && p.graveyard.some((/** @type {any} */ o) => o.fx.type.creature) ? p.graveyard : p.battlefield.concat(p.hand, p.library)).filter((/** @type {any} */ o) => o.fx.type.creature).flatMap((/** @type {any} */ o) => o.fx.subtypes).reduce((/** @type {any} */ n, /** @type {string} */ t) => { n[t] = (n[t] || 0) + 1; return n; }, {})).sort((a, b) => Number(b[1]) - Number(a[1])).map(x => x[0]); src.chosenType = (p.agent.chooseTypeAsync ? await p.agent.chooseTypeAsync(g, p, src, ts) : null) || ts[0] || 'human'; g.log(`${g.pn(p)} chooses ${esc(src.chosenType)} (${S})`, { kind: 'minor' }); return true; }
    case 'choosePl': { let l = players67(g, p, src, op.w, R); if (op.rand) { const o = op.all68 ? g.alive() : g.opponents(p); l = o.length ? [o[Math.floor(g.rand() * o.length)]] : []; } if (l[0]) R.pl = l[0].idx; return l.length > 0; }
    case 'fromHand': { const q = thatPl(g, p, src, R) || (op.n68 ? p : null); if (!q) return false; const n68 = op.n68 || 1, from68 = op.n68 && (R.it || []).length && !(R.it || []).some(onBf) ? (R.pile?.length ? R.pile : R.it) : q.hand, pool = from68.filter((/** @type {any} */ o) => fits67(g, p, src, o, op.f, R)), l = await pick(g, p, pool, op.up68 ? 0 : Math.min(n68, pool.length), n68, `${S}: choose ${n68 === 1 ? 'a card' : `${n68} cards`} from ${esc(q.name)}'s hand`, 1); R.it = l; return l.length > 0; }
    case 'prevent': {
      // ("a source of your choice": what is about to hurt most, a spell or ability on the stack or an attacker; a person says which)
      let from67 = null;
      if (op.once) { const l = [...g.stack.filter((/** @type {any} */ it) => it.o !== src).map((/** @type {any} */ it) => it.o), ...all(g).filter((/** @type {any} */ o) => o.controller !== p.idx && o.fx.type.creature)].filter((o, i, a) => a.indexOf(o) === i && fits67(g, p, src, o, op.src, R)); const [c] = p.agent.chooseCardsAsync ? await pick(g, p, l, 1, 1, `${S}: choose a source`, 1) : [...l].sort((a, b) => +(b.attacking === p.idx) - +(a.attacking === p.idx) || (onBf(b) ? g.power(b) : 5) - (onBf(a) ? g.power(a) : 5)); if (!c) return false; from67 = c.iid; }
      const add = (/** @type {any} */ x) => (g.prev67 = [...(g.prev67 || []).filter((/** @type {any} */ y) => y.turn === g.turn), { turn: g.turn, p: p.idx, src: src.iid, n: op.n == null ? null : N(op.n), ...(op.once ? { once: true, of: from67 } : {}), combat: !!op.combat, byF: op.byF || null, ...x }]);
      if (op.all) { add({ any: true }); g.log(`${S}: damage is prevented this turn`, { kind: 'minor', rule: '615.1' }); return true; }
      if (op.by) { for (const o of objs(g, R, op.by)) add({ by: o.iid }); }
      const pls = []; const os = [];
      if (op.to) { for (const no of op.to.to) { for (const o of await get(no, 1, 'protect')) os.push(o); if (no.k === 'slot') { const t = R.aim(no.i); if (t?.player != null) pls.push(g.players[t.player]); } } for (const w of op.to.who) pls.push(...players67(g, p, src, w, R)); }
      for (const o of os) { add({ to: o.iid }); if (op.both) add({ by: o.iid }); } for (const q of pls) add({ pl: q.idx });
      g.log(`${S}: ${op.n == null ? 'all' : `the next ${N(op.n)}`}${op.combat ? ' combat' : ''} damage is prevented`, { kind: 'minor', rule: '615.1' });
      if (os.length) note(g, R, os); return true;
    }
    case 'giveCtr': { const to = (await get(op.on, 1, 'put the counters on'))[0], from = R.trig?.o && !onBf(R.trig.o) ? R.trig.o : src, l = onBf(from) ? { counters: from.counters, named: from.named || {} } : from?.lki; if (!onBf(to) || !l) return false; let k = 0; if (l.counters > 0) k += addCounters67(g, to, '+1/+1', l.counters, p); if (l.counters < 0) k += addCounters67(g, to, '-1/-1', -l.counters, p); for (const [kind, n] of Object.entries(l.named || {})) if (Number(n) > 0) k += addCounters67(g, to, kind, Number(n), p); return k > 0; }
    case 'moveCtr': { const a = (await get(op.a, 1, 'take counters from'))[0], b = (await get(op.b, 1, 'put counters on'))[0]; if (!onBf(a) || !onBf(b) || a === b) return false; let k = 0; for (const kind of op.kind === 'any' ? ['+1/+1', ...Object.keys(a.named || {})] : [op.kind]) { const n = Math.min(op.n === 999 ? 999 : N(op.n) - k, counters67(g, a, kind)); if (n > 0) { takeCounters(a, kind, n); addCounters67(g, b, kind, n, p); k += n; } } R.n = k; return k > 0; }
    case 'switch': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) { o.switch52 = o.switch52?.turn === g.turn ? { turn: g.turn, n: o.switch52.n + 1 } : { turn: g.turn, n: 1 }; g.log(`${g.cn(o)}: power and toughness are switched`, { kind: 'minor', rule: '613.4d' }); } note(g, R, l); return l.length > 0; }
    case 'copySpell': { if (!R.trig?.o) return false; await old({ k: 'copyTrig' }); return true; }
    case 'exert': { if (!onBf(src)) return false; src.exerted = true; g.log(`${g.pn(p)} exerts ${S}`, { kind: 'minor', rule: '701.43a' }); g.fire('exerted67', { o: src, p: p.idx }); return true; }
    case 'outCombat': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) { for (const a of all(g)) if (a.blockedBy?.includes(o)) a.blockedBy = a.blockedBy.filter((/** @type {any} */ b) => b !== o); Object.assign(o, { attacking: null, attackingObj: null, blocking: null, blockedBy: [], blocked: false }); } return l.length > 0; }
    case 'noBlockMe': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) (o.noBlk67 = o.noBlk67?.turn === g.turn ? o.noBlk67 : { turn: g.turn, l: [] }).l.push(src.iid); return l.length > 0; }
    case 'xw': { const w = R.xw; R.xw = op.a; await run67(g, R, op.for); R.xw = w; return undefined; }
    case 'if': { const c = cond(g, p, src, op.c, R); if (g.rules >= 68 && c && op.c.a?.n === 'way2' && !R.it?.length) { const m = (src?.costMoves67 || []).map((/** @type {any} */ x) => x.o).filter((/** @type {any} */ o) => fits67(g, p, src, o, op.c.a.f, R)); if (m.length) R.it = m; } await run67(g, R, (c ? op.then : op.no) || []); return undefined; }
    case 'ifdid': if (R.did) await run67(g, R, op.then); return undefined;
    case 'repeat': { const n = Math.min(100, N(op.n)); for (let k = 0; k < n && !g.over; k++) await run67(g, R, op.body); return n > 0; }
    case 'later': { (g.later67 ||= []).push({ p: p.idx, src, when: op.when, body: op.body, it: (R.it || itOf(g, src, R, 'that')).map((/** @type {any} */ o) => ({ iid: o.iid, ts: onBf(o) ? o.ts : null })), pl: R.pl ?? null, n: R.n ?? null, turn: g.turn, phase: g.phase }); return undefined; }
    case 'may': {
      let any = false;
      for (const q of who()) {
        const w = worth67(g, q, src, [...op.yes, ...(op.then || [])], { ...R, p: q });
        const go = await yes(g, q, src, op.text || words67([...op.yes]), () => w > 0);
        if (!go) { if (op.no) await run67(g, R, op.no); continue; }
        const keep = R.p; if (q !== p) R.pl = q.idx;
        R.did = true;
        const yesOps = q === p ? (g.rules >= 68 && op.w.k !== 'you' ? op.yes.map((/** @type {any} */ o) => (o.w && o.w.k === op.w.k ? { ...o, w: { k: 'you' } } : o)) : op.yes) : op.yes.map((/** @type {any} */ o) => (o.w ? { ...o, w: { k: 'that' } } : o));
        await run67(g, R, yesOps); R.p = keep;
        if (R.did) { any = true; if (op.then) await run67(g, R, op.then); } else if (op.no) await run67(g, R, op.no);
      }
      return any;
    }
    case 'pay': {
      let paid = false;
      for (const q of who()) {
        if (g.rules >= 68 && !op.any) paid = false;
        const w0 = op.no ? worth67(g, p, src, op.no, R) : 0, w1 = op.then ? worth67(g, p, src, op.then, R) : 0;
        const gain = q === p ? w1 - w0 : w0 - w1;
        if (op.pay) {
          const plan = payPlan(g, q, op.pay), c = op.pay.cost, cst = c.mana ? parseCost(c.mana) : null;
          const price = c.energy ? c.energy * 0.5 : cst ? (cst.generic + cst.pips.length) * 0.55 + (c.life || 0) * 0.3 : c.life * (q.life > 15 ? 0.2 : 0.6);
          if (plan && (op.also || []).every((/** @type {any} */ o) => canDo(g, R, o, q)) && await yes(g, q, src, `pay ${op.pay.text}${op.also ? ` and ${words67(op.also)}` : ''}`, () => gain > price)) {
            if (c.energy) q.energy -= c.energy;
            else if (cst) { if (c.life) life(g, q, -c.life); const again = g.planPayment(q, cst); if (again) g.commitPayment(q, again); } else life(g, q, -c.life);
            g.log(`${g.pn(q)} pays ${esc(op.pay.text)} (${S})`, { kind: 'minor' }); paid = true;
            if (op.also) await run67(g, R, op.also);
          }
        } else {
          const R2 = { ...R, pl: q.idx, did: false }, mine = op.alt.map((/** @type {any} */ o) => ({ ...o, w: { k: 'that' } }));
          const can = op.alt.every((/** @type {any} */ o) => canDo(g, R2, o, q));
          if (can && await yes(g, q, src, words67(op.alt), () => gain > -worth67(g, q, src, op.alt.map((/** @type {any} */ o) => ({ ...o, w: { k: 'you' } })), { ...R2, p: q }))) { await run67(g, R2, mine); paid = !!R2.did; }
        }
        // (rules 68, "unless any player pays": the first who pays ends it, and it happens when nobody did)
        if (op.any) { if (paid) break; continue; }
        R.pl = q.idx;
        await run67(g, R, (paid ? op.then : op.no) || []);
      }
      if (op.any && !paid) await run67(g, R, op.no || []);
      return paid;
    }
    case 'draw': { let n = 0; for (const q of who()) { const k = N(op.n, q); n = k; if (k > 0) g.draw(q, k); } R.n = n; return n > 0; }
    case 'gain': { let n = 0; for (const q of who()) { n = N(op.n, q); const k = g.lifeGain(q, n); life(g, q, k); if (k) g.log(`${g.pn(q)} gains ${k} life (${S})`, { kind: 'minor' }); } R.n = n; return n > 0; }
    case 'lose': { let n = 0; R.lost = 0; for (const q of who()) { n = N(op.n, q); if (n > 0) { life(g, q, -n); R.lost += n; g.log(`${S}: ${g.pn(q)} loses ${n} life`); } } R.n = n; return n > 0; }
    case 'mill': { const moved = []; for (const q of who()) { const n = Math.min(N(op.n, q), q.library.length); const l = []; for (let k = 0; k < n; k++) { const c = q.library[q.library.length - 1]; g.move(c, 'graveyard'); l.push(c); } moved.push(...l); g.log(`${g.pn(q)} mills ${n} card${n === 1 ? '' : 's'} (${S})`, { kind: 'minor', rule: '701.13a' }); if (g.rules >= 69 && l.length) g.fire('milled69', { p: q.idx, os: l }); } R.it = moved; R.pile = moved; R.n = moved.length; return moved.length > 0; }
    case 'discard': {
      const gone = [];
      for (const q of who()) {
        const pool = q.hand.filter((/** @type {any} */ o) => !op.f || fits67(g, q, src, o, op.f, R));
        const n = op.n === 'all' ? pool.length : Math.min(N(op.n, q), pool.length);
        if (!n) continue;
        let l = pool;
        if (n < pool.length) {
          if (op.rand) { l = []; const r = [...pool]; for (let k = 0; k < n; k++) l.push(...r.splice(Math.floor(g.rand() * r.length), 1)); }
          else if (op.f) l = await pick(g, q, pool, n, n, `${S}: discard`, -1);
          else { l = ((await q.agent.chooseDiscard(g, q, n)) || []).filter((/** @type {any} */ o) => pool.includes(o)); if (l.length < n) l = [...l, ...pool.filter((/** @type {any} */ o) => !l.includes(o))].slice(0, n); }
        }
        gone.push(...l); g.discard(q, l, ` (${S})`);
      }
      R.it = gone; R.n = gone.length; return gone.length > 0;
    }
    case 'discardIt': { const l = objs(g, R, { k: 'ref', r: 'those' }).filter(o => o.zone === 'hand'); for (const o of l) g.discard(g.players[o.owner], [o], ` (${S})`); return l.length > 0; }
    case 'pctr': { for (const q of who()) { const n = g.morePlayerCounters67(q, N(op.n, q), op.kind, p.idx); q[op.kind] = (q[op.kind] || 0) + n; g.log(`${g.pn(q)} gets ${n} ${op.kind} counter${n === 1 ? '' : 's'} (${S})`, { kind: 'minor' }); } return true; }
    case 'lib': { const n = N(op.n); if (n <= 0) return false; for (const q of who()) { if (op.k === 'investigate') await old({ k: 'artifactToken', kind: 'clue', n }, q); else await old({ k: op.k, n }, q); } R.n = n; return true; }
    case 'old': for (const q of who()) await old(op.e, q); return true;
    case 'old1': { const l = await get(op.on, 1, 'choose'); for (const o of l) if (onBf(o)) await old(op.e, g.players[o.controller], o); note(g, R, l); return l.length > 0; }
    case 'connive': { const l = await get(op.on, 1, 'connive'); for (const o of l) if (onBf(o)) await old({ k: 'connive', n: op.n }, g.players[o.controller], o); note(g, R, l); return l.length > 0; }
    case 'monarch': for (const q of who()) g.setMonarch(q, S); return true;
    case 'win': for (const q of who()) if (!(g.rules >= 74 && P74.noWin74(g, q))) for (const x of g.opponents(q)) if (!g.over) g.lose(x, `${g.players[q.idx].name} wins the game (${src.card.name})`, '104.2b'); return true;
    case 'loseGame': for (const q of who()) if (!g.cantLose(q)) g.lose(q, `loses the game (${src.card.name})`, '104.3e'); return true;
    case 'shuffle': for (const q of who()) shuffle(q.library, g.rand); return undefined;
    case 'gyShuffle': for (const q of who()) { const l = [...q.graveyard]; for (const o of l) g.move(o, 'library'); shuffle(q.library, g.rand); g.log(`${g.pn(q)} shuffles ${l.length} card${l.length === 1 ? '' : 's'} from their graveyard into their library (${S})`, { kind: 'minor' }); } return true;
    case 'exileGy': { let n = 0; for (const q of who()) for (const o of [...q.graveyard]) { g.move(o, 'exile'); n++; } g.log(`${S} exiles ${n} card${n === 1 ? '' : 's'} from graveyards`, { kind: 'minor' }); R.n = n; return n > 0; }
    case 'extraTurn': for (const q of who()) await old({ k: 'extraTurn' }, q); return true;
    case 'silence': for (const q of who()) { g.silenced[q.idx] = g.turn; g.log(`${g.pn(q)} can't cast spells this turn (${S})`, { kind: 'removal' }); } return true;
    case 'peek': for (const q of who()) { g.log(`${g.pn(p)} looks at ${g.pn(q)}'s hand (${S})`, { kind: 'minor' }); if (q !== p && p.agent.human) for (const o of q.hand) o.seenBy67 = p.idx; } return true;
    case 'exTop': { const l = []; for (const q of who()) for (let k = g.rules >= 68 ? N(op.n, q) : N(op.n); k > 0 && q.library.length; k--) { const o = q.library[q.library.length - 1]; g.move(o, 'exile'); o.with67 = src.iid; if (op.hide68) { o.hiddenExile = true; o.seenBy57 = p.idx; } l.push(o); } if (l.length && op.hide68) g.log(`${S} exiles ${l.length} card${l.length === 1 ? '' : 's'} face down`, { kind: 'minor' }); else if (l.length) g.log(`${S} exiles ${l.map(o => g.cn(o)).join(', ')}`, { kind: 'minor' }); R.it = l; R.pile = l; R.n = l.length; return l.length > 0; }
    case 'mayPlay': { const l = objs(g, R, { k: 'ref', r: 'those' }).filter(o => o.zone !== 'battlefield' && o.zone !== 'library' && !(op.cast && o.fx.type.land)); for (const o of l) o.mayPlay = { p: p.idx, until: op.until === 'turn' ? g.turn : op.until === 'next' ? g.turn + g.alive().length : Infinity, ...(op.free ? { free: true } : {}), ...(op.cast ? { castOnly: true } : {}), ...(op.any68 ? { anyMana: true } : {}), ...(op.one68 ? { one68: `${src.iid}:${g.steps}` } : {}), ...(op.until === 'nextEnd' ? { until: g.turn + g.alive().length, end68: { p: p.idx, turn: g.turn, end: g.phase === 'end' } } : {}), ...(op.owner68 ? { p: o.owner } : {}) }; if (op.gone68) for (const o of l) o.gone68 = true; if (l.length) g.log(`${g.pn(p)} may play ${l.map(o => g.cn(o)).join(', ')} (${S})`, { kind: 'minor' }); return l.length > 0; }
    case 'castFree': { let n = 0; for (const o of objs(g, R, { k: 'ref', r: 'those' })) if (!o.fx.type.land && ['exile', 'graveyard', 'hand'].includes(o.zone)) { if (op.gone68) o.gone68 = true; if (await g.cast(p, o, { mode: { alt: 'free' } })) n++; else o.gone68 = false; } return n > 0; }
    case 'mana': { const n = op.n == null ? 1 : N(op.n), syms = op.chosen68 || op.same68 ? P68.symsOf(g, src, op, R.trig) : op.any ? ['*'] : op.syms; if (n > 0) for (const q of g.rules >= 68 && op.w ? who() : [p]) await old({ ...(op.keep68 ? { keep25: true } : {}), ...(op.only68 ? { a68: op.only68 } : {}), k: 'addMana', syms: Array.from({ length: Math.min(n, 99) }, () => syms).flat() }, q); return n > 0; }
    case 'token': return makeTokens(g, R, op, who(), N, old, get);
    case 'ctr': { const n = N(op.n), l = await get(op.on, /^-|^stun$/.test(op.kind) ? -1 : 1, 'put counters on'); let k = 0;
      if (op.kinds) op = { ...op, kind: op.kinds[p.agent.pick67Async ? await p.agent.pick67Async(g, p, src, 'Choose a counter', op.kinds) : 0] || op.kinds[0] };
      const share = op.div ? await divide(g, p, src, n, l) : null;
      for (const o of l) k += addCounters67(g, o, op.kind, share ? share.get(o) || 0 : n, p); if (k) g.log(`${S} puts ${n} ${op.kind} counter${n === 1 ? '' : 's'} on ${l.map(o => g.cn(o)).slice(0, 6).join(', ')}`, { kind: 'minor' }); note(g, R, l); R.n = n; return k > 0; }
    case 'unctr': { const l = await get(op.on, 1, 'take counters from'); let k = 0; for (const o of l) k += takeCounters(o, op.kind, op.n === 999 ? 999 : N(op.n)); note(g, R, l); R.n = k; if (k) g.log(`${S}: ${k} counter${k === 1 ? ' is' : 's are'} removed`, { kind: 'minor' }); return k > 0; }
    case 'dblCtr': { const l = await get(op.on, 1, 'double counters on'); for (const o of l) for (const k of op.kind ? [op.kind] : ['+1/+1', '-1/-1', 'loyalty', ...Object.keys(o.named || {})]) { const c = counters67(g, o, k); if (c > 0) addCounters67(g, o, k, c, p); } note(g, R, l); return l.length > 0; }
    case 'mod': { const l = await get(op.on, op.good, op.good < 0 ? 'weaken' : 'strengthen'); let n = 0; for (const o of [...l]) if (await modify(g, R, o, op)) n++; if (n) g.log(`${S}: ${l.length > 4 ? `${l.length} permanents` : l.map(o => g.cn(o)).join(', ')} ${words67([op])}`, { kind: op.good < 0 ? 'removal' : 'minor' }); note(g, R, l); return n > 0; }
    case 'damage': {
      const from = objs(g, R, op.from)[0] || src, n = g.rules >= 68 && op.from.k === 'slot' && op.n && typeof op.n === 'object' ? num(g, p, src, op.n, { ...R, it: [from] }) : N(op.n); let any = 0;
      const got = [];
      if (op.div) {
        const ts = op.to[0].i.map((/** @type {number} */ i) => R.aim(i)).filter((/** @type {any} */ t) => t && !t.none), keys = ts.map((/** @type {any} */ t) => t.obj || g.players[t.player]), share = await divide(g, p, src, n, keys);
        for (const k of keys) { const d = share.get(k) || 0; if (!d) continue; if (k.hand) g.damagePlayer(k, d, from, false); else if (onBf(k)) { R.ctl.set(k.iid, k.controller); g.damageObj(k, d, from); got.push(k); } any += d; g.log(`${g.cn(from)} deals ${d} damage to ${k.hand ? g.pn(k) : g.cn(k)}`, { kind: 'damage' }); }
        if (got.length) R.it = got; R.n = n; R.dealt = any; return any > 0;
      }
      for (const no of op.to) for (const o of await get(no, -1, 'deal damage to')) if (onBf(o)) { R.ctl.set(o.iid, o.controller); const left = Math.max(0, g.toughness(o) - o.damage); if (op.noPrev68) g.noPrevent67 = g.turn; if (g.damageObj(o, n, from) !== false) { any += n; if (o.fx.type.creature && n > left) R.excess = (R.excess || 0) + n - left; } o.hurt67 = g.turn; if (op.noRegen) o.regen = 0; got.push(o); }
      const pls = [];
      for (const no of op.to) if (no.k === 'slot') { const t = R.aim(no.i); if (t?.player != null) pls.push(g.players[t.player]); } else if (op.each68 && no.k === 'slots') for (const i of no.i) { const t = R.aim(i); if (t?.player != null) pls.push(g.players[t.player]); }
      for (const w of op.who) pls.push(...players67(g, p, src, w, R));
      for (const q of pls) if (!q.lost) { const k = pls.length > 1 ? N(op.n, q) : n; if (k <= 0) continue; g.damagePlayer(q, k, from, false); any += k; g.log(`${g.cn(from)} deals ${k} damage to ${g.pn(q)}`, { kind: 'damage' }); }
      if (got.length) g.log(`${g.cn(from)} deals ${n} damage to ${got.length > 4 ? `${got.length} creatures` : got.map(o => g.cn(o)).join(', ')}`, { kind: 'damage' });
      if (got.length) R.it = got; if (pls.length === 1) R.pl = pls[0].idx; R.n = n; R.dealt = any; return any > 0;
    }
    case 'exileIfDies': for (const o of R.it || []) o.exileDies67 = g.turn; return undefined;
    case 'fight': { const a = objs(g, R, op.a)[0], b = (await get(op.b, -1, 'fight'))[0]; if (!onBf(a) || !onBf(b) || a === b) return false; note(g, R, [b]); const pa = g.power(a), pb = g.power(b); g.damageObj(b, pa, a); g.damageObj(a, pb, b); if (g.rules >= 72) { g.fire('fought72', { o: a, p: a.controller }); g.fire('fought72', { o: b, p: b.controller }); } g.log(`${g.cn(a)} fights ${g.cn(b)}`, { kind: 'removal', rule: '701.14a' }); return true; }
    case 'destroy': { const l = (await get(op.on, -1, 'destroy')).filter(onBf); note(g, R, l); let n = 0; g.together(() => { for (const o of [...l]) if (g.destroy(o, op.noRegen)) { n++; g.log(`${S} destroys ${g.cn(o)}`, { kind: 'removal' }); } }); R.n = n; return n > 0; }
    case 'exile': {
      if (g.rules >= 74 && op.on.k === 'ref' && op.on.r === 'self' && src.zone === 'stack') { src.gone68 = true; return true; }
      // (rules 70) "each opponent exiles a card from their graveyard": each picks their own
      if (g.rules >= 70 && op.w && op.w.k !== 'you' && op.on.k === 'pick' && op.on.f.zone) { const got = []; for (const q of who()) { const pool = pool67(g, p, src, op.on.f, { ...R, pl: q.idx }); for (const o of await pick(g, q, pool, Math.min(pool.length, N(op.on.min)), N(op.on.max), `${S}: exile a card`, -1)) { g.move(o, 'exile'); o.with67 = src.iid; got.push(o); g.log(`${g.pn(q)} exiles ${g.cn(o)} (${S})`, { kind: 'minor' }); } } note(g, R, got); R.n = got.length; return got.length > 0; }
      const l = await get(op.on, op.w?.k === 'you' && op.on.k === 'pick' && !op.on.f.zone && op.on.f.ctl !== 'opp' ? -1 : 1, 'exile'); note(g, R, l); let n = 0;
      g.together(() => { for (const o of [...l]) { if (o.zone === 'exile' || (o.zone === 'stack' && !(g.rules >= 70 && o !== src && P70.offStack70(g, o)))) continue; g.move(o, 'exile'); o.with67 = src.iid; n++; if (op.until && !o.token) (src.holds ||= []).push(o.iid); g.log(`${S} exiles ${g.cn(o)}`, { kind: 'removal' }); } });
      R.n = n; return n > 0;
    }
    case 'sac': {
      const gone = [];
      for (const q of who()) {
        let l;
        if (g.rules >= 70 && P70.noSac70(g, q, p)) { g.log(`${g.pn(q)} can't be made to sacrifice (${S})`, { kind: 'minor' }); continue; }
        if (op.on.k === 'pick') { const pool = pool67(g, q, src, { ...op.on.f, ctl: null }, R).filter(o => o.controller === q.idx); const n = typeof op.on.min === 'number' ? op.on.min : N(op.on.min); l = await pick(g, q, pool, n, Math.max(n, op.on.max === 99 ? (op.on.min === 0 ? 0 : n) : typeof op.on.max === 'number' ? op.on.max : n), `${S}: choose what to sacrifice`, -1); if (l.length < n && op.w.k === 'you' && l.length === 0) continue; }
        else l = objs(g, R, op.on).filter(o => onBf(o) && (op.on.k !== 'all' || o.controller === q.idx || op.w.k === 'you'));
        for (const o of l) if (onBf(o) && !gone.includes(o)) { R.ctl.set(o.iid, o.controller); g.sacrifice(g.players[o.controller], o, ` (${S})`); gone.push(o); }
      }
      R.it = gone; R.n = gone.length; return gone.length > 0;
    }
    case 'tap': { const l = (await get(op.on, -1, 'tap')).filter(onBf); let n = 0; for (const o of l) if (!o.tapped) { o.tapped = true; n++; g.fire('tapped', { o, p: o.controller }); if (g.rules >= 74) g.fire('tapBy74', { o, p: p.idx }); } if (l.length) g.log(`${S} taps ${l.length > 4 ? `${l.length} permanents` : l.map(o => g.cn(o)).join(', ')}`, { kind: 'minor' }); note(g, R, l); return l.length > 0; }
    case 'untap': { const l = (await get(op.on, 1, 'untap')).filter(onBf); for (const o of l) g.untapObj(o); if (l.length) g.log(`${S} untaps ${l.length > 4 ? `${l.length} permanents` : l.map(o => g.cn(o)).join(', ')}`, { kind: 'minor' }); note(g, R, l); return l.length > 0; }
    case 'tapOrUntap': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) { const un = p.agent.pick67Async ? (await p.agent.pick67Async(g, p, src, `Tap or untap ${o.card.name}?`, ['Tap', 'Untap'])) === 1 : o.controller === p.idx; if (un) g.untapObj(o); else if (!o.tapped) { o.tapped = true; g.fire('tapped', { o, p: o.controller }); } } note(g, R, l); return l.length > 0; }
    case 'freeze': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) o.exerted = true; if (l.length) g.log(`${l.map(o => g.cn(o)).slice(0, 5).join(', ')}: doesn't untap during the next untap step (${S})`, { kind: 'minor' }); return l.length > 0; }
    case 'regen': { const l = (await get(op.on, 1, 'regenerate')).filter(onBf); for (const o of l) o.regen = (o.regen || 0) + 1; if (l.length) g.log(`${l.map(o => g.cn(o)).join(', ')}: regeneration shield (${S})`, { kind: 'minor', rule: '701.19a' }); note(g, R, l); return l.length > 0; }
    case 'goad': { const l = (await get(op.on, -1, 'goad')).filter(onBf); for (const o of l) o.goaded = { by: p.idx, until: g.turn + g.alive().length }; if (l.length) g.log(`${g.pn(p)} goads ${l.map(o => g.cn(o)).slice(0, 6).join(', ')}`, { kind: 'removal', rule: '701.15' }); note(g, R, l); return l.length > 0; }
    case 'mustBlock': { const l = objs(g, R, op.on).filter(onBf), a = src; for (const o of l) if (a?.attacking != null || op.me) { o.provoked35 = a.iid; o.provokedTurn35 = g.turn; } note(g, R, l); return l.length > 0; }
    case 'suspect': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) { o.suspected = true; g.log(`${g.cn(o)} is suspected (menace, can't block)`, { kind: 'minor', rule: '701.60a' }); } note(g, R, l); return l.length > 0; }
    case 'transform': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) await old({ k: 'transform' }, p, o); g._st67 = null; note(g, R, l); return l.length > 0; }
    case 'phase': { const l = objs(g, R, op.on).filter(onBf); for (const q of g.players) { const m = l.filter(o => o.controller === q.idx); if (m.length) g.phaseOut(q, m); } return l.length > 0; }
    case 'endure': { const o = objs(g, R, op.on)[0]; if (onBf(o) && await yes(g, p, src, `put ${op.n} +1/+1 counters on ${o.card.name} (else a ${op.n}/${op.n} Spirit)`, () => false)) addCounters67(g, o, '+1/+1', op.n, p); else await old({ k: 'token', n: 1, p: op.n, t: op.n, desc: 'white spirit', kw: [] }); return true; }
    // (rules 74) "each player returns a card from their graveyard": each from their own
    case 'move': if (g.rules >= 74 && op.w && op.w.k !== 'you' && /"zoneOf":"you"/.test(JSON.stringify(op.on))) { let any = false; const l = []; for (const q of who()) { const R2 = { ...R, p: q, it: null }; await run67(g, R2, [{ ...op, w: { k: 'you' } }]); any = any || !!R2.did; l.push(...(R2.it || [])); } R.it = l; return any || l.length > 0; } return moveCards(g, R, op, N, get);
    case 'steal': { if (g.rules >= 70 && objs(g, R, op.on).some((/** @type {any} */ o) => o.zone === 'stack')) return one67(g, R, { ...op, op: 'stealSp70' }); const l = objs(g, R, op.on).filter(onBf); note(g, R, l); let n = 0; for (const q of who()) for (const o of l) if (o.controller !== q.idx || op.dur === 'eot') { await old({ k: 'steal', what: 'permanent', ...(op.dur === 'eot' ? { temp: true } : op.dur === 'src' ? { whileSrc: true } : {}) }, q, src, [{ obj: o }]); if (o.controller === q.idx) n++; } return n > 0; }
    case 'role': { let n = 0; for (const o of [...await get(op.on, op.good, 'put a Role on')]) if (onBf(o)) { await makeRole59(g, p, src, o, op.role); n++; } return n > 0; }
    case 'attach': { if (op.may70 && !await yes(g, p, src, 'attach it', () => { const x = objs(g, R, op.a)[0], y = objs(g, R, op.b)[0]; return !!x && !!y && x.attachedTo !== y && p.agent.value(g, y) > (x.attachedTo ? p.agent.value(g, x.attachedTo) : 0); })) return false; const a = (await get(op.a, 1, 'attach'))[0], b = (await get(op.b, 1, 'attach it to'))[0]; if (!onBf(a) || !onBf(b) || a === b || g.protectedFrom(b, a) || (a.fx.type.equipment && !b.fx.type.creature)) return false; a.attachedTo = b; g.log(`${g.cn(a)} is attached to ${g.cn(b)}`, { kind: 'minor', rule: '701.3a' }); return true; }
    case 'look': return look(g, R, op, who(), N);
    case 'search': {
      let any = false;
      for (const q of who()) {
        if (g.rules >= 75 && P75.noSearch75(g, q)) continue;
        g.fire('search', { p: q.idx });
        let pool = [...q.library, ...(op.gy ? q.graveyard : []), ...(op.hand ? q.hand : [])].filter((/** @type {any} */ o) => fits67(g, q, src, o, op.f, R));
        if (g.opponents(q).some((/** @type {any} */ x) => x.battlefield.some((/** @type {any} */ s) => s.fx.searchTop4))) pool = pool.filter((/** @type {any} */ o) => q.library.slice(-4).includes(o));
        const l = await pick(g, q, pool, 0, N(op.n), `<b>Search your library</b> (${src.card.name})`, 1); if (op.hide68) for (const o of l) o.seenBy57 = q.idx;
        const thief = g.opponents(q).find((/** @type {any} */ x) => x.battlefield.some((/** @type {any} */ s) => s.fx.searchHate));
        op = op.to ? op : { ...op, to: 'hand' };
        for (const o of l) { if (thief) { g.move(o, 'exile'); o.mayPlay = { p: thief.idx, until: Infinity, ...(g.rules >= 68 ? { anyMana: true } : {}) }; continue; } if (op.to !== 'top') g.move(o, op.to, op.to === 'battlefield' ? { under: q.idx, tapped: op.tapped } : {}); if (op.to === 'exile') { o.with67 = src.iid; if (op.hide68) o.hiddenExile = true; } if (op.to === 'battlefield' && onBf(o)) g.trigger(o, 'etb'); }
        shuffle(q.library, g.rand);
        if (op.to === 'top' && !thief) for (const o of l) { q.library.splice(q.library.indexOf(o), 1); q.library.push(o); }
        g.log(`${g.pn(q)} searches their library${l.length ? `: ${op.to === 'battlefield' || op.to === 'graveyard' || q.idx === p.idx ? l.map(o => g.cn(o)).join(', ') : `${l.length} card${l.length === 1 ? '' : 's'}`}` : ' and finds nothing'} (${S})`, { kind: 'minor' });
        R.it = l; any ||= l.length > 0;
      }
      return any;
    }
    case 'choose': { const l = await get(op.on, op.on.k === 'pick' && op.on.f?.ctl === 'opp' ? 1 : 1, 'choose'); note(g, R, l); R.chosen = l; return l.length > 0; }
    case 'chooseColor': src.chosenColor = await colorPick(g, p, src, () => protColor(g, p)); g.log(`${g.pn(p)} chooses a color: ${src.chosenColor} (${S})`, { kind: 'minor' }); return true;
    case 'coin': R.won = P72.flip72(g, p); if (R.won) g.fire('wonFlip67', { p: p.idx }); g.log(`${g.pn(p)} flips a coin and ${R.won ? 'wins' : 'loses'} the flip (${S})`, { kind: 'minor', rule: '705.2' }); return R.won;
    case 'clash': { if (g.rules >= 75) return P75.clash75(g, p, p.agent.weakestOpponent(g, p), src, R); const q = p.agent.weakestOpponent(g, p), a = p.library[p.library.length - 1], b = q?.library[q.library.length - 1]; R.won = (a?.card.cmc ?? -1) > (b?.card.cmc ?? -1); g.log(`${g.pn(p)} clashes with ${q ? g.pn(q) : 'nobody'}: ${a ? g.cn(a) : 'nothing'} against ${b ? g.cn(b) : 'nothing'}${R.won ? ', and wins' : ''}`, { kind: 'minor', rule: '701.30a' }); for (const [x, o] of [[p, a], [q, b]]) if (o && !x.agent.human && o.fx.type.land && x.battlefield.filter((/** @type {any} */ l) => l.fx.type.land).length > 5) { x.library.pop(); x.library.unshift(o); } return R.won; }
    case 'counterIt': { const o = objs(g, R, { k: 'ref', r: 'that' })[0], it = g.stack.find((/** @type {any} */ x) => x.o === o && !x.ability); if (!it) return false; await old({ k: 'counter', what: 'any' }, p, src, [{ spell: it }]); return !!it.countered; }
    default: { const r = await P68.one68(g, R, op, { S, N, who, old, get, fits: fits67, objs, note, life, yes, pick, run: run67 }); if (r !== undefined) return r; g.log(`${S}: ${esc(op.op)} isn't played`, { kind: 'minor' }); return false; }
  }
}
const w0 = (/** @type {any} */ op) => op.w?.k || 'you';
/** a delayed trigger made by a card of its own @param {any} g @param {any} p @param {any} src @param {any[]} ops @param {string} label */
const queueNow = (g, p, src, ops, label) => g.queue.push({ o: src, effects: [{ k: 'do67', since: 67, ops, text: label }], label, p });
/** actions only one card has (single67.js registers them) @type {Record<string, (g: any, R: any, t: any) => any>} */
export const OWN67 = {};
/** conditions only one card has @type {Record<string, (g: any, p: any, src: any, R: any) => any>} */
export const OWNC67 = {};
/** a number divided among targets, at least one each: a person says how much, the AI kills what it can @param {any} g @param {any} p @param {any} src @param {number} n @param {any[]} l @returns {Promise<Map<any, number>>} */
async function divide(g, p, src, n, l) {
  const out = new Map(); let left = n;
  for (const [i, x] of l.entries()) {
    const after = l.length - i - 1, most = Math.max(0, left - after); if (!most) break;
    let k = most;
    if (after) {
      if (p.agent.pick67Async && most > 1) k = 1 + await p.agent.pick67Async(g, p, src, `How much to ${x.hand ? x.name : x.card.name}? (${left} left)`, Array.from({ length: most }, (_, j) => String(j + 1)));
      else k = x.hand ? 1 : Math.min(most, Math.max(1, g.toughness(x) - x.damage));
    }
    out.set(x, k); left -= k;
  }
  return out;
}
/** can the player do this to pay for something? @param {any} g @param {any} R @param {any} o @param {any} q */
function canDo(g, R, o, q) {
  if (g.rules >= 69) { const v = P69.canDo69(g, q, R.src, o); if (v !== undefined) return v; }
  if (o.op === 'or') return o.l.some((/** @type {any[]} */ l) => l.every(x => canDo(g, R, x, q)));
  if (o.op === 'lose') return q.life > (typeof o.n === 'number' ? o.n : 0);
  if (o.op === 'own') return true;
  if (g.rules >= 68 && o.op === 'lose' && typeof o.n !== 'number') return q.life >= Number(num(g, R.p, R.src, o.n, R));
  if (g.rules >= 68 && o.op === 'mill') return q.library.length >= (typeof o.n === 'number' ? o.n : 1);
  if (g.rules >= 68 && o.op === 'unctr' && o.on?.k === 'ref') return onBf(R.src) && num(g, R.p, R.src, { n: 'ctr', kind: o.kind, of: o.on }, R) >= (typeof o.n === 'number' ? o.n : 1);
  if (o.op === 'discard') return q.hand.length >= (typeof o.n === 'number' ? o.n : 1);
  if (o.on?.k === 'pick') return pool67(g, q, R.src, { ...o.on.f, ...(o.op === 'sac' ? { ctl: null } : {}) }, R).filter(x => o.op !== 'sac' || x.controller === q.idx).length >= (typeof o.on.min === 'number' ? o.on.min : 1);
  return true;
}
/** abilities in quotes, together @param {any[]} l @returns {any} */
const gave = l => ({ w67: l.flatMap(u => u.w67 || []), ab: l.flatMap(u => u.ab || []), st67: l.flatMap(u => u.st67 || []) });
/** @param {any} g @param {any} R @param {any} op @param {any[]} makers @param {Function} N @param {Function} old @param {Function} get */
async function makeTokens(g, R, op, makers, N, old, get) {
  const { p, src } = R; const n = N(op.n); const made = [];
  if (n <= 0) { R.n = 0; return false; }
  const model = op.copy ? (await get(op.copy, 1, 'copy'))[0] : null;
  if (op.copy && !model) return false;
  for (const q of makers) {
    const from = g.touched27 ? g.touched27.length : 0;
    if (op.kind) await old({ k: 'artifactToken', kind: op.kind, n }, q);
    else if (op.copy) {
      for (let k = g.tokenCount(q, n); k > 0; k--) {
        const c = g.createCopy(q, model, false), x = op.ex;
        if (x) { c.fx = { ...c.fx, kw: new Set([...c.fx.kw, ...(x.kw || [])]), type: { ...c.fx.type, ...(x.notLegend ? { legendary: false } : {}) } }; if (x.words) { const ty = x.words.filter((/** @type {string} */ w) => w in c.fx.type), sb = x.words.filter((/** @type {string} */ w) => !(w in c.fx.type) && !(w in COL)), cl = x.words.find((/** @type {string} */ w) => w in COL); c.fx = { ...c.fx, type: { ...c.fx.type, ...Object.fromEntries(ty.map((/** @type {string} */ t) => [t, true])) }, subtypes: x.only && sb.length ? sb : [...new Set([...c.fx.subtypes, ...sb])] }; if (cl) c.color67 = COL[cl]; } if (x.p != null) c.set50 = { p: x.p, t: x.t, ts: ++g.tsN }; if (x.kw?.includes('haste')) c.sick = false; if (x.give) c.give67 = gave(x.give); }
        g.trigger(c, 'etb');
      }
      g.log(`${g.pn(q)} creates ${n === 1 ? 'a token copy' : `${n} token copies`} of ${g.cn(model)} (${g.cn(src)})`, { kind: 'minor', rule: '707.2' });
    } else if (op.plain) await old({ k: 'token', n, p: N(op.p), t: N(op.t), desc: op.desc, kw: op.kw || [] }, q);
    else await old({ k: 'token', n, p: N(op.p), t: N(op.t), desc: op.desc, kw: op.kw || [], ...(op.text ? { text26: op.text[0].toUpperCase() + op.text.slice(1).replace(/~/g, 'this creature') } : {}), ...(op.name ? { name25: op.name } : {}) }, q);
    made.push(...(g.touched27 || []).slice(from).filter((/** @type {any} */ o) => o.token && !made.includes(o)));
  }
  for (const o of made) {
    if (op.tapped || op.att) o.tapped = true;
    if (op.att && g.phase === 'combat' && g.active === o.controller) { const at = src.attacking ?? R.trig?.o?.attacking ?? R.trig?.target ?? g.opponents(p)[0]?.idx; if (at != null) Object.assign(o, { attacking: at, blockedBy: [], blocked: false }); }
  }
  note(g, R, made); R.n = made.length;
  return made.length > 0;
}
/** @param {any} g @param {any} R @param {any} op @param {Function} N @param {Function} get */
async function moveCards(g, R, op, N, get) {
  const { p, src } = R, S = g.cn(src);
  const l = (await get(op.on, 1, op.to === 'battlefield' ? 'put onto the battlefield' : op.to === 'hand' ? 'return' : 'move')).filter((/** @type {any} */ o) => o.zone !== op.to && (o.zone !== 'stack' || (g.rules >= 70 && o !== src && P70.offStack70(g, o))) && !(o.token && !onBf(o)) && !(op.to === 'battlefield' && !o.fx.type.permanent));
  note(g, R, l); let n = 0;
  const go = () => {
    for (const o of [...l]) {
      const owner = g.players[o.owner];
      if (op.to === 'battlefield') {
        const under = op.under === 'you' || (op.put && op.under !== 'owner') ? p.idx : o.owner;
        if (onBf(o)) continue;
        g.move(o, 'battlefield', { under, tapped: op.tapped });
        if (!onBf(o)) continue;
        if (op.ctr) addCounters67(g, o, op.ctr.kind, N(op.ctr.n), p);
        if (op.att && src.attacking != null) Object.assign(o, { attacking: src.attacking, blockedBy: [], blocked: false });
        g.trigger(o, 'etb');
      } else if (op.to === 'second' || op.to === 'third') { g.move(o, 'library'); const L = owner.library, i = L.indexOf(o); if (i >= 0) { L.splice(i, 1); L.splice(Math.max(0, L.length - (op.to === 'second' ? 1 : 2)), 0, o); } }
      else if (op.to === 'top' || op.to === 'bottom' || op.to === 'shuffle') { g.move(o, 'library', op.to === 'bottom' ? { bottom: true } : {}); if (op.to === 'shuffle') shuffle(owner.library, g.rand); }
      else g.move(o, op.to);
      n++;
    }
  };
  g.together(go);
  if (n) g.log(`${S}: ${l.map((/** @type {any} */ o) => g.cn(o)).slice(0, 6).join(', ')} ${op.to === 'battlefield' ? 'onto the battlefield' : op.to === 'hand' ? "to its owner's hand" : op.to === 'graveyard' ? 'into the graveyard' : 'into the library'}`, { kind: 'minor' });
  R.n = n;
  return n > 0;
}
/** the top cards of a library: some taken, the rest put somewhere @param {any} g @param {any} R @param {any} op @param {any[]} qs @param {Function} N */
async function look(g, R, op, qs, N) {
  const { p, src } = R, S = g.cn(src);
  let any = false;
  for (const q of qs) {
    const top = q.library.slice(-Math.min(N(op.n), q.library.length)).reverse();
    if (!top.length || !N(op.n)) continue;
    if (op.rev) g.log(`${g.pn(q)} reveals ${top.map((/** @type {any} */ o) => g.cn(o)).join(', ')} (${S})`, { kind: 'minor' });
    let got = /** @type {any[]} */ ([]);
    if (op.take) {
      const pool = top.filter((/** @type {any} */ o) => !op.take.f || fits67(g, p, src, o, op.take.f, R)), n = Math.min(N(op.take.n), pool.length);
      got = await pick(g, p, pool, op.take.up ? 0 : n, n, `${S}: choose ${n === 1 ? 'a card' : `up to ${n} cards`} (${top.map((/** @type {any} */ o) => o.card.name).join(', ')})`, 1);
      for (const o of got) { g.move(o, op.take.to, op.take.to === 'battlefield' ? { under: p.idx, tapped: op.take.tapped } : {}); if (onBf(o)) g.trigger(o, 'etb'); }
      if (got.length) g.log(`${g.pn(p)} puts ${op.take.f || op.rev || op.take.to === 'battlefield' ? got.map(o => g.cn(o)).join(', ') : `${got.length} card${got.length === 1 ? '' : 's'}`} ${op.take.to === 'hand' ? 'into their hand' : 'onto the battlefield'} (${S})`, { kind: 'minor' });
    }
    const rest = top.filter((/** @type {any} */ o) => !got.includes(o));
    if (op.rest && op.rest !== 'top' && rest.length) {
      const away = !op.restMay || await yes(g, p, src, `put ${rest[0].card.name} ${op.rest === 'bottom' ? 'on the bottom' : 'into the graveyard'}`, () => p.agent.chooseScry(g, p, rest, 'scry').away.length > 0);
      if (away) { if (op.rest === 'bottom') { shuffle(rest, g.rand); for (const o of rest) { q.library.splice(q.library.indexOf(o), 1); q.library.unshift(o); } } else for (const o of rest) g.move(o, op.rest); }
    }
    if (!op.rest || op.rest === 'top') R.pile = top.filter((/** @type {any} */ o) => !got.includes(o)); else R.pile = rest;
    R.it = got.length ? got : op.take ? [] : top; R.n = got.length; any ||= got.length > 0 || !op.take;
  }
  return any;
}

/** a short description of actions, for the log and the questions a person is asked @param {any[]} ops @returns {string} */
export function words67(ops) {
  const W = (/** @type {any} */ a) => (typeof a === 'number' ? a : a?.x ? 'X' : 'some');
  return ops.map(o => {
    switch (o.op) {
      case 'draw': return `draw ${W(o.n)}`; case 'gain': return `gain ${W(o.n)} life`; case 'lose': return `lose ${W(o.n)} life`;
      case 'discard': return o.n === 'all' ? 'discard the hand' : `discard ${W(o.n)}`; case 'sac': return 'sacrifice';
      case 'mod': return [o.p != null && `gets ${o.p < 0 ? '' : '+'}${W(o.p)}/${o.t < 0 ? '' : '+'}${W(o.t)}${o.per ? ' for each' : ''}`, o.kw?.length && `gains ${o.kw.join(', ')}`, o.kwPick && `gains ${o.kwPick.join(' or ')}`, o.lose && `loses ${o.lose.join(', ')}`, o.loseAll && 'loses all abilities', o.cant && `can't ${o.cant}`, o.prot && `gains protection from ${o.prot}`, o.evade && "can't be blocked by some creatures", o.become && `becomes a ${W(o.become.p)}/${W(o.become.t)} creature`, o.base && `has base power and toughness ${W(o.base.p)}/${W(o.base.t)}`, o.color && 'changes color', o.must && 'must attack'].filter(Boolean).join(', ') || 'changes';
      case 'damage': return `deal ${W(o.n)} damage`; case 'ctr': return `put ${W(o.n)} ${o.kind} counter${o.n === 1 ? '' : 's'}`; case 'token': return `create ${o.copy ? 'a token copy' : `${W(o.n)} ${o.kind || `${W(o.p)}/${W(o.t)} ${o.desc}`} token${o.n === 1 ? '' : 's'}`}`;
      case 'move': return o.to === 'hand' ? 'return to hand' : o.to === 'battlefield' ? 'put onto the battlefield' : `put into the ${o.to}`;
      case 'may': return `you may ${words67(o.yes)}`; case 'pay': return `pay ${o.pay?.text || words67(o.alt || [])}`; case 'if': return words67(o.then); case 'xw': return words67(o.for);
      default: return o.op;
    }
  }).join(', ');
}

// ---------- the two effect kinds the engine sees
const key = (/** @type {any} */ e, /** @type {number} */ i) => `${e.uid67 || e.text}|${i}`;
registerEffect('aim67', {
  since: 67, describe: e => (e.i === 0 ? '' : ''),
  targets(/** @type {any} */ g, /** @type {any} */ p, /** @type {any} */ e, /** @type {any} */ src) {
    const a = e.a, had = g.pickedTargets || [];
    const mine = a.grp != null || a.second ? had.map((/** @type {any} */ t) => t?.obj).filter(Boolean) : a.f?.other || a.other ? had.map((/** @type {any} */ t) => t?.obj).filter(Boolean) : [];
    if (a.when69 && !cond(g, p, src, a.when69, { trig: g.trig59, ctx: {}, aim: () => null })) return { objs: [] };
    if (a.xw69 && a.xth >= num(g, p, src, a.xw69, { trig: g.trig59, ctx: {}, aim: () => null })) return { objs: [] };
    if (a.xth != null && g.xNow != null && a.xth >= g.xNow) return { objs: [] };
    const one = a.single && mine.length ? mine[0].owner : null;
    if (a.kth70 && a.kth70 > (Number(src?.kicked) || 0)) return { objs: [] };
    // (rules 70) "target spell", "target spell or permanent"
    if (a.sp && !a.f) return { objs: [], spells: P70.spells70(g, p, e, src) };
    if (a.player) return { players: g.alive().filter((/** @type {any} */ q) => (a.player === 'opp' ? g.opponents(p).includes(q) : true) && !(a.pgrp && had.some((/** @type {any} */ t) => t?.player === q.idx)) && !had.some((/** @type {any} */ t) => (a.player === 'other' || a.apart74) && t?.player === q.idx)).map((/** @type {any} */ q) => q.idx) };
    if (a.any) return { objs: a.noCreature ? all(g).filter((/** @type {any} */ o) => o.fx.type.planeswalker && g.canTarget(p, o, src)) : all(g).filter((/** @type {any} */ o) => (wordOk(g, o, 'creature') || o.fx.type.planeswalker || o.fx.type.battle) && (!a.other || o !== src) && !mine.includes(o) && g.canTarget(p, o, src)), players: (a.opp ? g.opponents(p) : g.alive()).map((/** @type {any} */ q) => q.idx) };
    const f = a.alt69 && cond(g, p, src, a.alt69.c, { trig: g.trig59, ctx: {}, aim: () => null }) ? a.alt69.f : a.f, R = { trig: g.trig59, ctx: {}, aim: (/** @type {number} */ i) => had[i] || null, x: g.xNow ?? undefined };
    if (f.zone && g.rules >= 68 && P68.gySafe68(g)) return { objs: [] };
    const l = (f.zone ? pool67(g, p, src, f, R) : all(g).filter((/** @type {any} */ o) => fits67(g, p, src, o, f, R) && g.canTarget(p, o, src))).filter((/** @type {any} */ o) => !mine.includes(o) && !(a.tot68 && mine.reduce((/** @type {number} */ s, /** @type {any} */ x) => s + stat67(g, x, a.tot68.s), 0) + stat67(g, o, a.tot68.s) > (typeof a.tot68.v === 'number' ? a.tot68.v : num(g, p, src, a.tot68.v, R))));
    // (a card in a graveyard or in exile can be a target too: Game.validTarget knows it by this mark)
    if (f.zone) for (const o of l) o.tz67 = f.zone;
    if (a.share69 && mine.length) { const x = mine[0], cl = (/** @type {any} */ y) => y.fx.kw.has('changeling'); return { objs: l.filter((/** @type {any} */ o) => (cl(o) && cl(x)) || (cl(o) && x.fx.subtypes.length) || (cl(x) && o.fx.subtypes.length) || o.fx.subtypes.some((/** @type {string} */ t) => x.fx.subtypes.includes(t))) }; }
    if (a.same69 && mine.length) return { objs: l.filter((/** @type {any} */ o) => o.controller === mine[0].controller) };
    if (a.opp != null) { const q = g.opponents(p)[a.opp]; return { objs: q ? l.filter((/** @type {any} */ o) => (f.zone ? o.owner : o.controller) === q.idx) : [] }; }
    return { objs: one == null ? l : l.filter((/** @type {any} */ o) => o.owner === one) };
  },
  resolve(/** @type {any} */ g, /** @type {any} */ p, /** @type {any} */ src, /** @type {any} */ e, /** @type {any} */ ctx, /** @type {any} */ tgt) { (ctx.aim67 ||= {})[key(e, e.i)] = tgt || null; if (tgt?.obj && !onBf(tgt.obj)) return; },
  aiWorth: () => 0,
});
registerEffect('do67', {
  since: 67, describe: e => e.text,
  async resolve(/** @type {any} */ g, /** @type {any} */ p, /** @type {any} */ src, /** @type {any} */ e, /** @type {any} */ ctx) {
    /** @type {any} */ const R = e.keep ? null : ctx.R67;
    if (R) { await run67(g, R, e.ops); return; }
    await play({ p, src, ctx, trig: ctx.trig, x: ctx.x || undefined, ctl: new Map(), it: null, pl: null, n: null, did: false, aim: (/** @type {number} */ i) => ctx.aim67?.[key(e, i)] || null });
    /** @param {any} R */ async function play(R) {
    if (!e.keep) ctx.R67 = R;
    if (e.keep) { const l = e.keep.it.map((/** @type {any} */ k) => { const o = g.objects.get(k.iid); return o && (k.ts == null || (onBf(o) && o.ts === k.ts)) ? o : null; }).filter(Boolean); if (e.keep.it.length && !l.length) return; R.it = l; R.pl = e.keep.pl; R.n = e.keep.n; }
    await run67(g, R, e.ops);
    }
  },
  aiWorth: (/** @type {any} */ g, /** @type {any} */ p, /** @type {any} */ e, /** @type {any} */ src) => { try { return worth67(g, p, src, e.ops, { x: p.agent.xOverride ?? g.xNow ?? undefined, trig: g.trig59 }); } catch { return 0.5; } },
});
/** The AI's choice for an Aura whose words the first reader doesn't cover: what its "enchant" line allows, an opponent's when it
 * hurts and its own when it helps. Undefined: the older choice stands @param {any} ai @param {any} g @param {any} p @param {any} aura @returns {any} */
export function auraTarget67(ai, g, p, aura) {
  const text = String(aura.card.text || '').toLowerCase(), line = text.match(/^enchant ([^\n(]+)/m)?.[1]?.trim();
  if (!line || (/^creature$/.test(line) && !aura.fx.read67) || /player|opponent|graveyard/.test(line)) return undefined;
  const f = filt(line); if (!f) return undefined;
  const pool = all(g).filter((/** @type {any} */ o) => o !== aura && fits67(g, p, aura, o, f) && g.canTarget(p, o, aura));
  const bad = !!aura.fx.pacify || !!aura.fx.controlAura || (aura.fx.attachBuff && aura.fx.attachBuff.p + aura.fx.attachBuff.t < 0) || !!aura.fx.attachSet?.lose
    || /can't attack|can't block|doesn't untap|loses all abilities|enchanted [a-z]+ gets -|gain control of enchanted|you control enchanted|damage to (?:that|enchanted)|controller loses|its controller sacrifices|enchanted [a-z]+'s controller, |can't be activated|destroy enchanted/.test(text);
  const side = pool.filter((/** @type {any} */ o) => (o.controller === p.idx) !== bad), v = (/** @type {any} */ o) => ai.value(g, o) + (o.fx.type.creature ? 0.01 * g.power(o) : 0);
  return [...side].sort((a, b) => v(b) - v(a) || a.iid - b.iid)[0] || null;
}
/** the AI's target for an aim (ai.js chooseTarget0) @param {any} ai @param {any} g @param {any} p @param {any} e @param {any} src @returns {any} */
export function aim67(ai, g, p, e, src) {
  const a = e.a, d = kinds.targets(g, p, e, src), none = a.up ? { none: true } : null, pol = a.pol;
  if (a.sp) { const t = P70.aimSpell70(ai, g, p, e, src); if (t || !a.f) return t || none; }
  if (a.up && a.grp != null && a.grp !== e.i && (src?.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'strive')) return none;
  const objsL = (d.objs || []).filter((/** @type {any} */ o) => g.validTarget({ obj: o }, p, src));
  const pls = (d.players || []).map((/** @type {number} */ i) => g.players[i]).filter((/** @type {any} */ q) => g.validTarget({ player: q.idx }, p, src));
  const foes = pls.filter((/** @type {any} */ q) => q !== p && g.opponents(p).includes(q)).sort((/** @type {any} */ x, /** @type {any} */ y) => x.life - y.life || x.idx - y.idx);
  if (a.player) { if (pol > 0) return pls.includes(p) ? { player: p.idx } : pls[0] ? { player: pls[0].idx } : none; return foes[0] ? { player: foes[0].idx } : !a.up && pls[0] ? { player: pls[0].idx } : none; }
  const v = (/** @type {any} */ o) => ai.value(g, o) + (o.fx.type.creature && onBf(o) ? 0.01 * g.power(o) : 0);
  const best = (/** @type {any[]} */ l) => [...l].sort((x, y) => v(y) - v(x) || x.iid - y.iid)[0];
  const off = (/** @type {any} */ o) => o.zone !== 'battlefield' ? o.owner !== p.idx : !(o.controller === p.idx);
  const mine = objsL.filter((/** @type {any} */ o) => !off(o)), theirs = objsL.filter(off);
  if (a.any) { const kill = best(theirs.filter((/** @type {any} */ o) => o.fx.type.creature && g.toughness(o) - o.damage <= 3)); return foes[0] && foes[0].life <= 5 ? { player: foes[0].idx } : kill && v(kill) > 2 ? { obj: kill } : foes[0] ? { player: foes[0].idx } : kill ? { obj: kill } : none; }
  if (a.f?.zone) { const o = best(objsL); return o ? { obj: o } : none; }
  if (pol < 0) { const o = best(theirs.filter((/** @type {any} */ x) => !g.has(x, 'indestructible'))) || best(theirs); if (o) return { obj: o }; if (a.up) return none; const m = [...mine].sort((x, y) => v(x) - v(y))[0]; return m ? { obj: m } : null; }
  // (untapping: a loop's engine first, else the best permanent that is tapped)
  if (a.act === 'untap') { const e0 = ai.loopEngine?.(g, p, src), o = e0 && mine.includes(e0) ? e0 : best(mine.filter((/** @type {any} */ x) => x.tapped)); if (o) return { obj: o }; }
  if (pol > 0) { const o = best(mine); if (o) return { obj: o }; if (a.up) return none; const t = [...theirs].sort((x, y) => v(x) - v(y))[0]; return t ? { obj: t } : null; }
  const o = best(theirs) || best(mine); return o ? { obj: o } : none;
}
const kinds = { targets: /** @type {Function} */ ((/** @type {any[]} */ ...a) => AIM.targets(...a)) };
import { effectDef } from './registry.js';
import * as P78 from './play78.js';
import * as P79 from './play79.js';
import * as P80 from './play80.js';
import * as P81 from './play81.js';
const AIM = /** @type {any} */ (effectDef('aim67'));

// ---------- triggers (triggers.js fire calls this for every event)
const EVMAP = /** @type {Record<string, string[]>} */ ({ enter: ['enter'], leaveBf: ['die', 'leave', 'hauntDie71'], allyAttacks: ['attack'], youAttack: ['youAttack'], block: ['block'], blocked: ['blocked'], unblocked67: ['unblocked'], playerDamaged50: ['dmg', 'plHurt'], damaged: ['dmg', 'hurt'], gainLife: ['gainLife'], loseLife: ['loseLife'], draw: ['draw'], discard: ['discard', 'discardSelf'], sac: ['sac', 'sacSelf'], anyCast: ['cast', 'castSelf'], tapped: ['tapped'], untapped50: ['untapped'], targeted: ['targeted'], counterPut: ['ctrPut'], toGy: ['toGy'], gyLeave: ['gyLeave'], tokenMade: ['tokenMade'], crime: ['crime'], proliferate: ['proliferate'], ring: ['ring'], upkeep: ['upkeep'], endStep: ['endStep'], begCombat: ['begCombat'], main1: ['main1'], main2: ['main2'], drawStep: ['drawStep'], scry67: ['scry'], surveil67: ['surveil'], cycled67: ['cycle', 'cycleSelf'], faceUp67: ['faceUp'], monstrous67: ['monstrous'], daynight67: ['daynight'], rolled67: ['rolled'], heroic: ['heroic'], noncombat: [], explored67: ['explored'], connived67: ['connived'], exerted67: ['exerted'], wonFlip67: ['wonFlip'], dungeon67: ['dungeon'], endCombat67: [] });
const EV2 = { ...EVMAP, ...P68.EV68 };
/** @param {any} g @param {string} ev @param {any} info */
export function fire67(g, ev, info) {
  if (g.later67?.length) later67(g, ev, info);
  if (g.rules >= 68) P68.marks68(g, ev, info);
  const evs = (g.rules >= 74 && /^(?:landPlay|gotE74|tapBy74|invest74)$/.test(ev)) || /(?:7[5-9]|8[0-9])$/.test(ev) ? [ev] : (g.rules >= 68 ? EV2 : EVMAP)[ev];
  if (!evs || g.over) return;
  if (ev === 'leaveBf') { info.o.ctl67 = info.ctl; if (info.to === 'graveyard' && info.o.fx.type.creature) { const q = g.players[info.ctl]; if (q) q.died67 = g.turn; } }
  if (ev === 'leaveBf' && !info.o.fx.type.land) g.void67 = g.turn;
  if (ev === 'anyCast' && /warp/.test(info.o.castAlt || '')) g.void67 = g.turn;
  if (ev === 'gyLeave' && g.players[info.p]) g.players[info.p].gyLeft67 = g.turn;
  if (ev === 'damaged') info.o.hurt67 = g.turn;
  if (ev === 'block') info.o.blocked67 = g.turn;
  const board = ev === 'leaveBf' && g.batch?.board ? g.batch.board : null;
  const see = (/** @type {any} */ s, /** @type {any} */ q, /** @type {any} */ fx) => {
    if (!q || q.lost) return;
    const more = grants67(g, s, 'w67');
    if ((!fx?.w67 && !more.length) || (onBf(s) && g.abilitiesOff(s))) return;
    [...(fx.w67 || []), ...more].forEach((/** @type {any} */ w, /** @type {number} */ i) => { if (!!w.w.gy !== (s.zone === 'graveyard') && onGy(w, s)) return; if (evs.includes(w.w.ev)) for (const t of match67(g, w.w, s, q, info, ev)) queue(g, w, s, q, t, i); });
  };
  if (g.rules >= 68) P68.extra68(g, ev, evs, info, see, (/** @type {any} */ w, /** @type {any} */ s, /** @type {any} */ q) => match67(g, w.w, s, q, info, ev), (/** @type {any} */ w, /** @type {any} */ s, /** @type {any} */ q, /** @type {any} */ t, /** @type {number} */ i) => queue(g, w, s, q, t, i));
  if (board) { for (const b of board) see(b.s, g.players[b.q], b.fx); if (!board.some((/** @type {any} */ b) => b.s === info.o)) see(info.o, g.players[info.ctl], info.o.fx); return; }
  for (const q of g.alive()) for (const s of [...q.battlefield]) see(s, q, s.fx);
  { const pl = g.planar?.kind === 'planechase' ? g.planar.plane : null; if (pl?.fx.w67) { pl.controller = g.active; see(pl, g.players[g.active], pl.fx); } }
  // (abilities that work from the graveyard, 113.6k)
  for (const q of g.alive()) for (const s of [...q.graveyard]) if (s.fx.gyw67) see(s, q, s.fx);
  // (the card itself, where it is: leaving, cast, cycled)
  // (as it leaves it is off the battlefield's list but not yet in its new zone)
  if (info.o && (ev === 'leaveBf' || !onBf(info.o)) && ['leaveBf', 'anyCast', 'cycled67', 'sac', 'discard', ...(g.rules >= 68 ? ['toGy'] : [])].includes(ev) && !(info.o.zone === 'graveyard' && info.o.fx.gyw67)) see(info.o, g.players[ev === 'leaveBf' ? info.ctl : info.p], info.o.fx);
}
/** a watcher and a card in a graveyard: only an ability that says so works there @param {any} w @param {any} s */
const onGy = (w, s) => (w.w.gy ? s.zone !== 'graveyard' : s.zone === 'graveyard' && !/^(?:die|leave|sacSelf|discardSelf|cycleSelf|castSelf|sac|toGySelf)$/.test(w.w.ev));
/** @param {any} g @param {any} w @param {any} s @param {any} q @param {any} trig @param {number} i */
function queue(g, w, s, q, trig, i) {
  if (w.w.iff68 && !cond(g, q, s, w.w.iff68, { trig, ctx: { trig } })) return;
  if (w.w.first68 && !g.onceOk(s, `f68:${w.w.ev}:${i}`)) return;
  if (w.everOnce68) { if (s.ever68?.includes(i)) return; s.ever68 = [...(s.ever68 || []), i]; }
  if (w.w.ev === 'manaTap' && P68.manaNow68(g, w, s, q, trig)) return;
  if (w.w.once) { const it = g.queue.find((/** @type {any} */ x) => x.w === w && x.o === s && (w.w.ev !== 'dmg' || x.trig?.target === trig.target)); if (it) { it.trig = { ...it.trig, n: (it.trig.n || 0) + (trig.n || 1), os: [...(it.trig.os || [it.trig.o]), trig.o] }; return; } }
  if (w.iff && !cond(g, q, s, w.iff, { trig, ctx: { trig } })) return;
  if (w.turnOnce9 && !g.onceOk(s, `r67:${i}`)) return;
  g.queue.push({ o: s, effects: w.effects, label: label67(w.w.ev), p: q, trig: w.w.once ? { n: 1, ...trig } : trig, w, ev: 'r67' });
}
const label67 = (/** @type {string} */ ev) => (({ enter: 'enters trigger', die: 'dies trigger', leave: 'leaves the battlefield', attack: 'attack trigger', youAttack: 'attack trigger', block: 'block trigger', blocked: 'blocked trigger', dmg: 'damage trigger', hurt: 'was dealt damage', cast: 'cast trigger', castSelf: 'cast trigger', upkeep: 'upkeep trigger', endStep: 'end step trigger', begCombat: 'beginning of combat', targeted: 'became a target', state: 'state trigger' })[ev] || `${ev} trigger`);
/** the events a watcher answers to: none, or one entry for each time it triggers @param {any} g @param {any} w @param {any} s @param {any} q @param {any} info @param {string} ev @returns {any[]} */
function match67(g, w, s, q, info, ev) {
  const R = { trig: { o: info.o, p: info.p, target: info.target } };
  const whoOk = (/** @type {string} */ x, /** @type {number} */ i) => (x === 'you' ? i === q.idx : x === 'opp' ? i !== q.idx && g.opponents(q).some((/** @type {any} */ z) => z.idx === i) : x === 'attpl' ? s.enchantsPlayer === i : x === 'chosen' ? s.chosenPl68 === i : true);
  const obj = (/** @type {any} */ o) => {
    if (w.it68 != null) return o?.iid === w.it68;
    if (w.self) return o === s;
    if (w.att) return s.attachedTo === o || (ev === 'leaveBf' && s.lastAtt67 === o.iid);
    if (w.orSelf && o === s) return true;
    return !!w.f && fits67(g, q, s, o, w.f, R);
  };
  const T = (x = {}) => [{ o: info.o, p: info.p, n: info.n, target: info.target, ...(w.att ? { att: true } : {}), ...x }];
  switch (w.ev) {
    case 'upkeep': case 'endStep': case 'begCombat': case 'main1': case 'main2': case 'drawStep': {
      const x = w.whose || 'you', a = info.p;
      return (x === 'you' ? a === q.idx : x === 'opp' ? g.opponents(q).some((/** @type {any} */ z) => z.idx === a) : x === 'attctl' ? s.attachedTo?.controller === a : x === 'attpl' ? s.enchantsPlayer === a : x === 'chosen' ? s.chosenPl68 === a : x === 'monarch' ? g.monarch === a : true) ? [{ p: a, ...(x === 'attctl' ? { o: s.attachedTo, att: true } : {}) }] : [];
    }
    case 'enter': return !g.etbSuppressed(q) && obj(info.o) && (!w.from || (w.from === 'nothand' ? info.o.from67 !== 'hand' && !(info.o.from67 === 'stack' && info.o.castFrom === 'hand') : info.o.from67 === w.from) && (!w.mine || info.o.owner === q.idx)) ? T({ n: undefined }) : [];
    case 'landPlay': return whoOk(w.who, info.p) && (!w.from || (w.from === 'nothand' ? info.o.from67 !== 'hand' : info.o.from67 === w.from)) ? T() : [];
    case 'die': { if (info.to !== 'graveyard' || (w.creature !== false && !info.o.fx.type.creature)) return []; if (g.rules >= 6 && info.o.fx.type.creature && g.alive().some((/** @type {any} */ x) => x.battlefield.some((/** @type {any} */ y) => y.fx.noDieCreature))) return []; if (w.bySelf && !(info.o.hitBy67?.turn === g.turn && info.o.hitBy67.l.includes(w.byAtt68 ? s.attachedTo?.iid : s.iid))) return []; return obj(info.o) ? T({ p: info.ctl }) : []; }
    case 'leave': return obj(info.o) && (!w.tos68 || w.tos68.includes(info.to)) && !(w.noDie && info.to === 'graveyard' && info.o.fx.type.creature) ? T({ p: info.ctl }) : [];
    case 'attack': {
      if (!obj(info.o)) return [];
      const at = info.o.attacking;
      if (w.how === 'alone' && all(g).filter((/** @type {any} */ x) => x.attacking != null).length !== 1) return [];
      if (/^you/.test(w.how || '') && (at !== q.idx || (w.how === 'you' && info.o.attackingObj))) return [];
      if (/opponent/.test(w.how || '') && !g.opponents(q).some((/** @type {any} */ x) => x.idx === at)) return [];
      return T({ target: at });
    }
    case 'unblocked': return obj(info.o) && (!w.how68 || info.o.attacking === q.idx) ? T({ target: info.o.attacking }) : [];
    case 'youAttack': { if (!whoOk(w.who || 'you', info.p) || (w.selfIn && s.attacking == null)) return [];
      if (w.at68) { const l = (info.os || []).filter((/** @type {any} */ o) => (w.at68 === 'you' ? o.attacking === q.idx : w.at68 === 'attpl' ? o.attacking === s.enchantsPlayer : w.at68 === 'opp' ? g.opponents(q).some((/** @type {any} */ x) => x.idx === o.attacking) : true) && (!w.f || fits67(g, q, s, o, w.f, R))); return l.length ? [{ os: l, n: l.length, p: info.p, target: l[0].attacking }] : []; } if (w.atMe) { const l = (info.os || []).filter((/** @type {any} */ o) => o.attacking === q.idx); return l.length ? [{ os: l, n: l.length, p: info.p }] : []; } const l = (info.os || []).filter((/** @type {any} */ o) => !w.f || fits67(g, q, s, o, w.f, R)); return l.length >= (w.n || 1) ? [{ o: undefined, os: l, n: l.length, p: info.p }] : []; }
    case 'block': case 'blocked': {
      if (!obj(info.o)) return [];
      const others = w.ev === 'block' ? all(g).filter((/** @type {any} */ x) => x.blockedBy?.includes(info.o)) : (info.o.blockedBy || []).filter(onBf);
      if (w.f2) return others.filter((/** @type {any} */ x) => fits67(g, q, s, x, w.f2, R)).map((/** @type {any} */ x) => ({ o: info.o, that: x, p: x.controller, n: 1 }));
      return T({ that: others[0], target: w.ev === 'blocked' ? info.o.attacking : undefined });
    }
    case 'dmg': {
      const by = ev === 'damaged' ? info.src50 : info.o; if (!by || !obj(by) || (w.combat && !info.combat) || (w.non && info.combat)) return [];
      if (ev === 'damaged') { if (!(w.to === 'any' || (w.to === 'creature' && info.o.fx.type.creature) || (w.to === 'pw' && info.o.fx.type.planeswalker))) return []; return [{ o: by, that: info.o, p: info.o.controller, n: info.n, ...(w.att ? { att: true } : {}) }]; }
      if (w.to === 'attpl' && info.target !== s.enchantsPlayer) return [];
      if (w.to === 'creature' || w.to === 'pw' || (w.to === 'you' && info.target !== q.idx) || (w.to === 'opp' && !g.opponents(q).some((/** @type {any} */ x) => x.idx === info.target))) return [];
      return T({ o: by });
    }
    case 'hurt': return obj(info.o) && (!w.combat || info.combat) ? [{ o: info.o, that: info.src50, p: info.src50?.controller, n: info.n }] : [];
    case 'plHurt': return whoOk(w.who, info.target) && (!w.combat || info.combat) && !(w.non && info.combat) ? [{ that: info.o, o: info.o, p: info.p, target: info.target, n: info.n }] : [];
    case 'loseLife': return whoOk(w.who, info.p) ? T() : [];
    case 'gainLife': case 'tokenMade': return whoOk(w.who, info.p) ? T() : [];
    case 'draw': return whoOk(w.who, info.p) && (!w.nth || info.nth === w.nth) ? T({ n: 1 }) : [];
    case 'discard': return whoOk(w.who, info.p) && (!w.f || fits67(g, q, s, info.o, w.f, R)) ? T() : [];
    case 'sac': return whoOk(w.who, info.p) && !(w.f.other && info.o === s) && fits67(g, q, s, info.o, { ...w.f, ctl: null }, R) ? T() : [];
    case 'cast': {
      if (!whoOk(w.who, info.p) || info.o === s || !fits67(g, q, s, info.o, w.f, R)) return [];
      if (w.own68 && g.active !== info.p) return [];
      if (w.whoseTurn && (w.whoseTurn === 'you') !== (g.active === q.idx)) return [];
      if (w.from && !(w.from === 'nothand' ? info.from !== 'hand' : info.from === w.from)) return [];
      if (w.nth) { const l = g.castThisTurn(g.players[info.p]).filter((/** @type {any} */ o) => fits67(g, q, s, o, w.f, R)); if (l.length !== w.nth) return []; }
      return T();
    }
    case 'castSelf': case 'sacSelf': return info.o === s ? T() : [];
    case 'discardSelf': return info.o === s && !(w.opp && !(g.effectP != null && g.effectP !== info.p)) ? T() : [];
    case 'heroic': { if (!(obj(info.o) && info.p === q.idx)) return []; if (w.only68) { const it = [...g.stack].reverse().find((/** @type {any} */ x) => !x.ability && x.p?.idx === info.p && (x.targets || []).some((/** @type {any} */ t) => t?.obj === info.o)); if (!it || (it.targets || []).some((/** @type {any} */ t) => t && !t.none && t.obj !== info.o) || (w.f2 && !fits67(g, q, s, it.o, w.f2, R))) return []; return T({ o: it.o, that: info.o }); } return T(); }
    case 'explored': case 'connived': case 'exerted': return obj(info.o) ? T() : [];
    case 'wonFlip': if (w.any68) return T();
    // falls through
    case 'dungeon': return info.p === q.idx ? T() : [];
    case 'tapped': case 'untapped': return obj(info.o) ? T() : [];
    case 'targeted': return obj(info.o) && !(w.spell && !info.spell59) && !(w.inst74 && !(info.by74?.fx.type.instant || info.by74?.fx.type.sorcery)) && !(w.opp && !g.opponents(q).some((/** @type {any} */ x) => x.idx === info.p)) && !(w.mine68 && info.p !== q.idx) ? T() : [];
    case 'ctrPut': return (ev === 'counterPut' ? !w.kind68 || w.kind68 === '+1/+1' : !!w.any68 && (!w.kind68 || w.kind68 === info.kind)) && obj(info.o) && !(w.by === 'you' && info.by !== q.idx) ? T() : [];
    case 'toGy': return whoOk(w.whose, info.p) && !(w.from === 'your library' && info.from !== 'library') && !(/other than/.test(w.from) && info.from === 'battlefield') && fits67(g, q, s, info.o, { ...w.f, ctl: null }, R) ? T() : [];
    case 'gyLeave': return info.p === q.idx && fits67(g, q, s, info.o, w.f, R) ? T() : [];
    case 'cycle': return whoOk(w.who, info.p) && info.o !== s ? T() : [];
    case 'cycleSelf': return info.o === s ? T() : [];
    case 'faceUp': return obj(info.o) ? T() : [];
    case 'monstrous': return info.o === s ? T() : [];
    case 'daynight': return [{}];
    case 'rolled': return info.p === q.idx && (w.roll68 == null || (w.up68 ? info.n >= w.roll68 : info.n === w.roll68)) ? T() : [];
    case 'scry': case 'surveil': case 'crime': case 'proliferate': case 'ring': return info.p === q.idx ? T() : [];
    default: return P68.match68(g, w, s, q, info, ev, { whoOk, obj, T });
  }
}
/** delayed triggers: "at the beginning of the next end step, …" @param {any} g @param {string} ev @param {any} info */
function later67(g, ev, info) {
  if (!['endStep', 'upkeep', 'main1', 'main2', 'endCombat67', 'begCombat'].includes(ev)) return;
  const due = g.later67.filter((/** @type {any} */ d) => {
    const mine = info.p === d.p, later = g.turn > d.turn;
    switch (d.when) {
      case 'the next combat': return ev === 'begCombat';
      case 'end of combat': return ev === 'endCombat67';
      case 'the next end step': return ev === 'endStep' && (later || d.phase !== 'end');
      case 'your next end step': return ev === 'endStep' && mine && (later || d.phase !== 'end');
      case 'your next upkeep': return ev === 'upkeep' && mine && later;
      case "the next turn's upkeep": return ev === 'upkeep' && later;
      case "that turn's end step": case 'the end step of that turn': return ev === 'endStep' && mine && later;
      default: return /^main/.test(ev) && mine && (later || d.phase !== g.phase);
    }
  });
  if (!due.length) return;
  g.later67 = g.later67.filter((/** @type {any} */ d) => !due.includes(d));
  for (const d of due) if (!g.players[d.p].lost) g.queue.push({ o: d.src, effects: [{ k: 'do67', since: 67, ops: d.body, text: words67(d.body), keep: { it: d.it, pl: d.pl, n: d.n } }], label: 'delayed trigger', p: g.players[d.p] });
}
/** state triggers ("when you control no Islands, sacrifice this"), checked with state-based actions (603.8) @param {any} g */
export function states67(g) {
  let any = false;
  if (g.rules >= 68) { P68.types68(g); P68.attach68(g); }
  for (const q of g.alive()) for (const s of q.battlefield) if (s.fx.w67) for (const w of s.fx.w67) {
    if (w.w.ev !== 'state' || g.queue.some((/** @type {any} */ x) => x.w === w && x.o === s) || g.stack.some((/** @type {any} */ x) => x.o === s && x.effects === w.effects)) continue;
    if (w.w.c ? !cond(g, q, s, w.w.c) : q.battlefield.some((/** @type {any} */ o) => fits67(g, q, s, o, { ...w.w.f, ctl: null }))) continue;
    g.queue.push({ o: s, effects: w.effects, label: 'state trigger', p: q, trig: { o: s }, w }); any = true;
  }
  return any;
}

// ---------- static abilities
/** @type {any[]} */ const NONE = [];
/** every static ability on the battlefield, read again only when something came, went or changed @param {any} g @returns {{ s: any, x: any }[]} */
export function statics67(g) {
  let n = 0; for (const q of g.players) n += q.battlefield.length;
  // (numbers compared one by one, not a piece of text: this is asked for every creature in every state check)
  const c = g._st67, pi = g.planar?.plane?.iid || 0;
  if (c && c.game === g && c.ts === g.tsN && c.n === n && c.steps === g.steps && c.pi === pi) return c.l;
  const l = [];
  for (const q of g.players) if (!q.lost) for (const s of q.battlefield) { if (s.fx.st67) for (const x of s.fx.st67) l.push({ s, x }); if (s.temp67?.turn === g.turn) for (const x of s.temp67.st67) l.push({ s, x }); if (s.give67) for (const x of s.give67.st67) l.push({ s, x }); }
  // (rules 68) emblems, in the command zone (114)
  for (const q of g.players) if (!q.lost && q.emblems68) for (const s of q.emblems68) for (const x of s.fx.st67) l.push({ s, x });
  if (g.perm72) for (const y of g.perm72) l.push({ s: y.s, x: y.x });
  // (the plane everybody is on, 901.6: its controller is the planar controller, the active player)
  const pl = g.planar?.kind === 'planechase' ? g.planar.plane : null; if (pl?.fx.st67) { pl.controller = g.active; for (const x of pl.fx.st67) l.push({ s: pl, x }); }
  g._st67 = { ts: g.tsN, n, steps: g.steps, pi, l, game: g, gives: l.some((/** @type {any} */ y) => y.x.give) };
  return l;
}
/** does the static x of s cover o now? @param {any} g @param {any} s @param {any} x @param {any} o */
function covers(g, s, x, o) {
  if (!onBf(s) && s.zone !== 'planar' && s.zone !== 'emblem68') return false;
  const on = x.on;
  if (on?.k === 'pair') { if (s !== o && s.pair50 !== o.iid) return false; }
  if (on) { if (on.k === 'ref') { if (on.r === 'self' ? s !== o : s.attachedTo !== o) return false; } }
  const deep = g.in67; if (deep) return false;
  g.in67 = true;
  try {
    const p = g.players[s.controller];
    if (g.abilitiesOff(s)) return false;
    if (on?.k === 'all' && !fits67(g, p, s, o, on.f)) return false;
    return !x.cond || cond(g, p, s, x.cond);
  } finally { g.in67 = false; }
}
const amt = (/** @type {any} */ g, /** @type {any} */ s, /** @type {any} */ a) => { if (typeof a === 'number' || a == null) return a || 0; const was0 = g.in67; g.in67 = true; try { return num(g, g.players[s.controller], s, a); } finally { g.in67 = was0; } };
/** does an effect with a duration of its own still last? ("for as long as ~ remains tapped") @param {any} g @param {any} x @param {any} o */
function holds(g, x, o) { const h = x.hold; if (!h) return true; if (h.ctr) return counters67(g, o, h.ctr) > 0; const s = g.objects.get(h.iid); return onBf(s) && s.ts === h.ts && (!h.tapped || !!s.tapped); }
/** kept tapped by such an effect @param {any} g @param {any} o */
export const kept67 = (g, o) => !!o.next67?.some((/** @type {any} */ x) => x.noUntap && holds(g, x, o));
/** @param {any} g @param {any} o @returns {{ p: number, t: number } | null} */
export function bonus67(g, o) {
  let p = 0, t = 0;
  if (g.rules >= 68 && !g.in67) { p += P68.atkPump68(g, o); const b = P68.base68(g, o); if (b) { p += b.p - g.basePower(o.card); t += b.t - g.baseToughness(o.card); } }
  if (o.perp67) { p += o.perp67.p; t += o.perp67.t; }
  if (g.rules >= 74 && o.named) { const x = P74.odd74(o); p += x.p; t += x.t; }
  if (g.rules >= 75) { const n = P75.alara75(g, o); p += n; t += n; }
  if (o.next67) for (const x of o.next67) if (holds(g, x, o)) { p += x.p; t += x.t; }
  for (const { s, x } of statics67(g)) {
    if (x.s === 'pt') { if (s !== o || g.setLayer(o) || !covers(g, s, x, o)) continue; const v = amt(g, s, x.a); if (x.which !== 't') p += v - g.basePower(o.card); if (x.which !== 'p') t += v - g.baseToughness(o.card); continue; }
    if (x.s !== 'mod' || (x.p == null && !x.base && x.baseP == null && x.baseT == null) || !covers(g, s, x, o)) continue;
    const k = x.per ? amt(g, s, x.per) : 1;
    p += amt(g, s, x.p) * k; t += amt(g, s, x.t) * k;
    if (x.base) { p += amt(g, s, x.base.p) - g.basePower(o.card); t += amt(g, s, x.base.t) - g.baseToughness(o.card); }
    if (x.baseP != null) p += x.baseP - g.basePower(o.card);
    if (x.baseT != null) t += x.baseT - g.baseToughness(o.card);
  }
  return p || t ? { p, t } : null;
}
/** true, false (it loses the keyword) or null (nothing to say) @param {any} g @param {any} o @param {string} kw @returns {boolean | null} */
export function has67(g, o, kw) {
  let r = null;
  if (o.perp67?.kw.includes(kw)) r = true;
  if (o.next67) for (const x of o.next67) if (holds(g, x, o)) { if (x.kw.includes(kw)) r = true; if (x.lose?.includes(kw)) return false; }
  if (!onBf(o)) return r;
  for (const { s, x } of statics67(g)) {
    if (x.s !== 'mod') continue;
    if (x.lose?.includes(kw) && covers(g, s, x, o)) return false;
    if (r == null && x.kw?.includes(kw) && covers(g, s, x, o)) r = true;
  }
  return r;
}
/** protection given by statics @param {any} g @param {any} o @returns {string[]} */
export const prot67 = (g, o) => [...(g.rules >= 68 ? P68.protKind68(g, o) : []), ...statics67(g).filter(({ s, x }) => x.s === 'mod' && x.prot && covers(g, s, x, o)).map(({ x }) => COL[x.prot] || x.prot.replace(/s$/, ''))];
/** @param {any} g @param {any} o @param {'attack' | 'block'} what */
export function cant67(g, o, what) {
  if (o.held75 && P75.held75(g, o)) return true;
  if (o.next67?.some((/** @type {any} */ x) => x.cant && x.cant.includes(what) && holds(g, x, o))) return true;
  return statics67(g).some(({ s, x }) => ((x.s === 'cant' && x.what.includes(what)) || (x.s === 'mod' && x.cant?.includes(what))) && covers(g, s, x, o));
}
/** has it lost all its abilities? @param {any} g @param {any} o */
export const bare67 = (g, o) => !!o && (o.loseAll67 === g.turn || !!o.mute74 || (!!g.mute72 && P72.mute72(g, o)) || (onBf(o) && !g.in67 && statics67(g).some(({ s, x }) => x.loseAll && s !== o && covers(g, s, x, o))));
/** can't b block a, because of what a can't be blocked by? @param {any} g @param {any} b @param {any} a */
export function evades67(g, b, a) {
  const hit = (/** @type {any} */ e, /** @type {any} */ p, /** @type {any} */ s) => fits67(g, p, s, b, e.f) === !e.except;
  if (b.noBlk67?.turn === g.turn && b.noBlk67.l.includes(a.iid)) return true;
  if (a.evade67?.turn === g.turn && a.evade67.l.some((/** @type {any} */ e) => hit(e, g.players[e.by], a))) return true;
  return statics67(g).some(({ s, x }) => x.s === 'mod' && x.evade && covers(g, s, x, a) && hit(x.evade, g.players[s.controller], s));
}
/** the abilities in quotes o has now: 'w67' triggers or 'ab' activated @param {any} g @param {any} o @param {'w67' | 'ab'} what @returns {any[]} */
export const grants67 = (g, o, what) => { if (!o.temp67 && !o.give67 && (!statics67(g).length || !g._st67.gives)) return what === 'ab' && g.rules >= 68 && onBf(o) && g._st67?.l.length ? P68.borrowed68(g, o) : NONE; const l = o.temp67?.turn === g.turn ? [...o.temp67[what]] : []; if (o.give67) l.push(...o.give67[what]); if (what === 'ab' && g.rules >= 68 && onBf(o)) l.push(...P68.borrowed68(g, o)); if (onBf(o)) for (const { s, x } of statics67(g)) if (x.give && covers(g, s, x, o)) for (const u of x.give) if (u[what]) l.push(...u[what]); return l; };
/** any static of a kind covering o @param {any} g @param {any} o @param {string} kind */
export const any67 = (g, o, kind) => statics67(g).find(({ s, x }) => x.s === kind && (x.on ? covers(g, s, x, o) : s === o && covers(g, s, x, o)))?.x || null;
/** what casting o costs more or less @param {any} g @param {any} p @param {any} o */
export function costMod67(g, p, o) {
  let d = g.rules >= 75 ? P75.more75(g, p, o) : 0;
  for (const x of o.fx.st67 || []) if (x.s === 'strive' && g.castChoice50?.o === o) { const c = parseCost(x.cost), k = Math.max(0, (g.castChoice50.targets || []).filter((/** @type {any} */ t) => t && !t.none).length - 1); d += (c.generic + c.pips.length) * k; }
  for (const x of o.fx.st67 || []) if (x.s === 'selfCost') { if (x.cond ? cond(g, p, o, x.cond) : true) d -= x.n * (x.per ? num(g, p, o, x.per) : 1); }
  for (const { s, x } of statics67(g)) if (x.s === 'cost' && s !== o && (x.who === 'any' || (x.who === 'you') === (s.controller === p.idx)) && fits67(g, g.players[s.controller], s, o, x.f) && (!x.cond || cond(g, g.players[s.controller], s, x.cond)) && fromOk(x, o) && tgOk(g, s, x, o) && P68.nth68(g, p, s, x, o)) d += x.n;
  if (g.rules >= 68) d += P68.costMod68(g, p, o);
  if (g.rules >= 73) d -= P73.prowler73(g, p, o);
  return d;
}
const fromOk = (/** @type {any} */ x, /** @type {any} */ o) => !x.from || (x.from === 'gyexile' ? ['graveyard', 'exile'].includes(o.zone === 'stack' ? o.castFrom : o.zone) : x.from === 'nothand' ? !['hand', 'stack'].includes(o.zone) : o.zone === x.from);
/** "spells … that target ~": the targets given with the spell @param {any} g @param {any} s @param {any} x @param {any} o */
const tgOk = (g, s, x, o) => !x.tg || (g.castChoice50?.o === o && (g.castChoice50.targets || []).some((/** @type {any} */ t) => t?.obj && covers(g, s, { on: x.tg }, t.obj)));
/** colored mana added to a spell's cost @param {any} g @param {any} p @param {any} o @returns {string[]} */
export const pips67 = (g, p, o) => statics67(g).filter(({ s, x }) => x.s === 'cost' && x.pips && s !== o && (x.who === 'any' || (x.who === 'you') === (s.controller === p.idx)) && fits67(g, g.players[s.controller], s, o, x.f)).flatMap(({ x }) => x.pips);
/** what changes a player's maximum hand size, as a difference @param {any} g @param {any} p */
export const handSize67 = (g, p) => statics67(g).filter(({ s, x }) => x.s === 'handSize' && (x.who === 'any' || (x.who === 'you') === (s.controller === p.idx))).reduce((n, { x }) => (x.to != null ? x.to - 7 : n + x.by), 0);
/** "you have shroud / hexproof" @param {any} g @param {any} q @param {any} by */
export const youHave67 = (g, q, by) => (q.hex67 === g.turn && by?.idx !== q.idx) || statics67(g).some(({ s, x }) => x.s === 'youHave' && s.controller === q.idx && (x.kw === 'shroud' || by?.idx !== q.idx));
/** may p cast o now, by the words on it ("cast this spell only during combat")? @param {any} g @param {any} p @param {any} o */
export const castOk67 = (g, p, o) => !(g.rules >= 81 && P81.noCast81(g, p, o)) && !(g.rules >= 79 && P79.noCast79(g, p)) && !(g.rules >= 77 && P77.noCast77(g, p)) && !(g.rules >= 76 && g.calm76 === g.turn && !o.fx.type.creature && !o.fx.type.land) && !(g.rules >= 74 && (P74.barred74(g, p, o) || P74.capped74(g, p) || P74.noCast74(g, p, o))) && !(g.rules >= 73 && P73.noCast73(g, p)) && !(g.rules >= 72 && P72.noCast72(g, p)) && !(g.rules >= 71 && P71.named71(g, p, o)) && !(g.rules >= 68 && P68.noCast68(g, p, o)) && !statics67(g).some(({ s, x }) => x.s === 'castCap' && (x.who === 'any' || (x.who === 'you') === (s.controller === p.idx)) && fits67(g, p, s, o, x.f) && g.castThisTurn(p).some((/** @type {any} */ c) => fits67(g, p, s, c, x.f))) && !(o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'castIf' && !cond(g, p, o, x.cond));
/** as though it had flash @param {any} g @param {any} p @param {any} o */
export const flash67 = (g, p, o) => (g.rules >= 74 && P74.flash74(g, p, o)) || (g.rules >= 73 && P73.flash73(g, p, o)) || (g.rules >= 72 && P72.flash72(g, p, o)) || (g.rules >= 68 && P68.flash68(g, p, o)) || (o.fx.type.sorcery && !!p.sorcFlash67 && p.sorcFlash67.turns === p.turnsTaken67) || (o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'flashIf' && cond(g, p, o, x.cond)) || statics67(g).some(({ s, x }) => x.s === 'flashFor' && s.controller === p.idx && fits67(g, p, s, o, x.f));
/** are o's activated abilities locked? @param {any} g @param {any} o */
export const abMod67 = (g, p, o, ab) => { let d = 0, min1 = false; for (const { s, x } of statics67(g)) if (x.s === 'abLess' && s.controller === p.idx && (x.equip ? !!ab?.equip67 : fits67(g, p, s, o, x.f))) { d += x.n; min1 ||= !!x.min1; } return { d, min1 }; };
export const allColors67 = (g, o) => statics67(g).some(({ s, x }) => x.s === 'allColors' && onBf(o) && fits67(g, g.players[s.controller], s, o, x.f));
export const locked67 = (g, o) => statics67(g).some(({ s, x }) => x.s === 'lockAb' && !x.mana && covers(g, s, x, o));

// ---------- prevention (615): shields until end of turn (g.prev67) and static abilities
/** the damage left after prevention @param {any} g @param {{ o?: any, q?: any }} to @param {number} n @param {any} src @param {boolean} combat @returns {number} */
export function prevent67(g, to, n, src, combat) {
  if (n <= 0 || g.noPrevent() || g.noPrevent67 === g.turn) return n;
  if (g.rules >= 76 && P76.weeping76(g, to.o, src, combat)) return 0;
  if (g.rules >= 80 && (n = P80.soft80(g, to, n, src, !!combat)) <= 0) return 0;
  if (g.rules >= 79 && (n = P79.soft79(g, to, n, src)) <= 0) return 0;
  if (g.rules >= 78 && (n = P78.soft78(g, to, n, src, !!combat)) <= 0) return 0;
  if (g.rules >= 77 && (to.o ? P77.shed77(g, to.o, n, src, !!combat) : to.q && P77.bank77(g, to.q, n))) return 0;
  if (g.rules >= 75 && P75.calm75(g, to.o, to.q, src, combat)) { g.log(`${n} damage is prevented`, { kind: 'minor', rule: '615.1' }); return 0; }
  const hits = (/** @type {any} */ f, /** @type {any} */ p, /** @type {any} */ s) => !!src?.fx && fits67(g, p, s || src, src, f);
  for (const x of g.prev67 || []) {
    if (n <= 0) break;
    if (x.turn !== g.turn || (x.combat && !combat) || x.n === 0) continue;
    if (x.by != null && src?.iid !== x.by) continue;
    if (x.once && (x.used || src?.iid !== x.of)) continue;
    if (x.to != null && to.o?.iid !== x.to) continue;
    if (x.pl != null && to.q?.idx !== x.pl) continue;
    if (x.byF && !hits(x.byF, g.players[x.p], g.objects.get(x.src))) continue;
    const k = x.n == null ? n : Math.min(n, x.n); n -= k; if (x.n != null) x.n -= k; if (x.once) x.used = true;
    if (x.then) { const s = g.objects.get(x.src), q = g.players[x.p]; if (s && k > 0) queueNow(g, q, s, [{ op: 'token', w: { k: 'you' }, n: k, ...x.then }], 'damage prevented'); }
    g.log(`${k} damage from ${src?.card ? g.cn(src) : 'a source'} is prevented`, { kind: 'minor', rule: '615.1' });
    if (g.rules >= 68 && to.q && k > 0) g.fire('prevented68', { p: to.q.idx, n: k, o: src });
  }
  for (const { s, x } of n > 0 ? statics67(g) : []) {
    if (x.s !== 'prevent' || n <= 0 || (x.combat && !combat) || (x.non && combat)) continue;
    const p = g.players[s.controller], onTo = x.you ? to.q?.idx === s.controller || (x.mine && to.o?.controller === s.controller) : x.to ? !!to.o && covers(g, s, { on: x.to, cond: x.cond }, to.o) : true;
    const onBy = x.by ? !!src && onBf(src) && covers(g, s, { on: x.by, cond: x.cond }, src) : true;
    if (x.either ? !(onTo || onBy) : !(onTo && onBy)) continue;
    if (x.cond && !cond(g, p, s, x.cond)) continue;
    if (x.byF && !hits(x.byF, p, s)) continue;
    const k = x.n == null ? n : Math.min(n, x.n); n -= k;
    g.log(`${g.cn(s)} prevents ${k} damage`, { kind: 'minor', rule: '615.1' });
    if (g.rules >= 68 && to.q && k > 0) g.fire('prevented68', { p: to.q.idx, n: k, o: src });
    if (x.then && to.o) { const c = x.then.many ? k : 1; if (x.then.put) addCounters67(g, to.o, x.then.kind, c, p); else takeCounters(to.o, x.then.kind, c); }
  }
  if (g.rules >= 72 && n > 0) n = P72.shield72(g, to, n, src, combat);
  return n;
}
/** "if it would die, exile it instead" @param {any} g @param {any} o */
export const dieExile67 = (g, o) => statics67(g).some(({ s, x }) => x.s === 'dieExile' && (x.hit ? o.hitBy67?.turn === g.turn && o.hitBy67.l.includes(s.iid) && covers(g, s, {}, o) : covers(g, s, x, o)));
/** "must be blocked", "can't attack alone" @param {any} g @param {any[]} decl */
export const alone67 = (g, decl) => (decl.length === 1 && statics67(g).some(({ s, x }) => x.s === 'alone' && /attack/.test(x.what) && covers(g, s, x, decl[0].o)) ? [] : decl);
/** as a permanent enters: its counters, and tapped @param {any} g @param {any} o */
export function enters67(g, o) {
  const p = g.players[o.controller];
  if (g.rules >= 68) { enter68(g, o); P68.enters68(g, o); }
  // (prototype, 718: cast for its prototype cost, it has those characteristics)
  if (o.altPick67?.pt && o.wasCast) { o.set50 = { ...o.altPick67.pt, ts: ++g.tsN }; const c = Object.values(COL).find(x => o.altPick67.cost.includes(x)); if (c) o.color67 = c; }
  for (const x of o.fx.st67 || []) {
    if (x.s === 'amplify') { const n = p.hand.filter((/** @type {any} */ c) => c.fx.type.creature && c.fx.subtypes.some((/** @type {string} */ t) => o.fx.subtypes.includes(t))).length; if (n) { addCounters67(g, o, '+1/+1', n * x.n, p); g.log(`${g.cn(o)}: ${n} card${n === 1 ? '' : 's'} revealed (amplify)`, { kind: 'minor', rule: '702.38a' }); } }
    if (x.s === 'tribute') { const q = p.agent.weakestOpponent(g, p), w = (o.fx.w67 || []).find((/** @type {any} */ y) => y.iff?.t === 'noTribute' || JSON.stringify(y).includes('noTribute')); o.tribute67 = !!q && (w ? worth67(g, p, o, w.effects.flatMap((/** @type {any} */ e) => e.ops || []).flatMap((/** @type {any} */ y) => y.then || [y]), {}) : 2) > x.n * 0.9; if (o.tribute67) { addCounters67(g, o, '+1/+1', x.n, q); g.log(`${g.pn(q)} pays tribute: ${x.n} +1/+1 counters on ${g.cn(o)}`, { kind: 'minor', rule: '702.104a' }); } }
    if (x.s === 'dayInit' && !g.dayNight) g.setDayNight(x.d);
    if (x.s === 'enterCtr' && x.kinds) { addCounters67(g, o, x.kinds[0], 1, p); continue; }
    if (x.s === 'enterCtr' && (!x.cond || cond(g, p, o, x.cond))) { const n = num(g, p, o, x.n, { x: o.castX || 0 }); addCounters67(g, o, x.kind, n, p); if (x.kw) o.permKw = new Set([...(o.permKw || []), ...x.kw]); }
    if (x.s === 'enterTapped' && cond(g, p, o, x.cond)) o.tapped = true;
  }
  if (!o.tapped) for (const { s, x } of statics67(g)) if (x.s === 'othersTapped' && s !== o && covers(g, s, { ...x, on: { k: 'all', f: x.f } }, o)) o.tapped = true;
}
/** "attacks each combat if able" on it or given to it @param {any} g @param {any} o */
export const must67 = (g, o) => !!any67(g, o, 'mustAttack');

/** what else a mana ability does as it is used ("You gain 2 life", "This land doesn't untap …"): at once, off the stack; more than
 * that goes on the stack @param {any} g @param {any} p @param {any} s @param {any} plan */
export function rider67(g, p, s, plan) {
  const r = s.fx.rider67; if (!r || !onBf(s)) return;
  const mine = plan.units.map((/** @type {any} */ u, /** @type {number} */ i) => ({ u, i })).filter((/** @type {any} */ x) => x.u.src === s && !x.u.convoke);
  if (!mine.length || (r.colored && !mine.some((/** @type {any} */ x) => !plan.used.has(x.i) ? x.u.colors.some((/** @type {string} */ c) => c !== 'C') : plan.colored?.has(x.i)))) return;
  const later = [];
  for (const o of r.ops) {
    if (later.length) { later.push(o); continue; }
    const R = { p, src: s, ctl: new Map(), trig: { o: s, p: p.idx } }, n = o.n != null && typeof o.n !== 'string' ? num(g, p, s, o.n, R) : 0, self = o.on?.k === 'ref';
    if (o.op === 'gain' && o.w.k === 'you') life(g, p, g.lifeGain(p, n)); else if (o.op === 'lose' && o.w.k === 'you') life(g, p, -n);
    else if (o.op === 'freeze' && self) s.exerted = true; else if (o.op === 'ctr' && self) addCounters67(g, s, o.kind, n, p); else if (o.op === 'unctr' && self) takeCounters(s, o.kind, n);
    else later.push(o);
  }
  if (later.length) g.queue.push({ o: s, effects: [{ k: 'do67', since: 67, ops: later, text: words67(later) }], label: 'mana ability', p, trig: { o: s, p: p.idx } });
}
/** how much less an ability costs ("this ability costs {1} less to activate for each …") @param {any} g @param {any} p @param {any} o @param {any} l */
export const abLess67 = (g, p, o, l) => (l.cond && !cond(g, p, o, l.cond) ? 0 : l.n * (l.per != null ? num(g, p, o, l.per) : 1));
// ---------- casting for another cost (surge, awaken, prototype, "you may … rather than pay ~'s mana cost")
/** the alternative cost p can pay for o now, or null @param {any} g @param {any} p @param {any} o */
export function alt67(g, p, o) {
  if (g.rules >= 74) { const a = P74.alt74(g, p, o); if (a) return a; }
  if (o.zone !== 'hand') return null;
  const a68 = g.rules >= 68 ? P68.altAll68(g, p, o) : null; if (a68 && !o.fx.alt67) return a68;
  return (o.fx.alt67 || []).find((/** @type {any} */ a) => (!a.cond || cond(g, p, o, a.cond)) && !!g.planPayment(p, parseCost(a.cost || '')) && (!a.costs || g.canPayCosts(p, o, a.costs, o)) && (a.ops || []).every((/** @type {any} */ x) => canDo(g, { p, src: o }, noSelf(x), p)) && !(a.costs?.life && !p.agent.human && p.life < a.costs.life + 6)) || null;
}
/** "X or Y" additional costs: the ways p can pay now, the best for an AI pilot first; c: the mana cost so far @param {any} g @param {any} p @param {any} o @param {any} c @returns {any[]} */
export function orCosts67(g, p, o, c) {
  const rank = (/** @type {any} */ w) => (w.reveal ? 0 : w.costs?.life ? (p.life > w.costs.life + 12 ? 1 : 9) : w.mana ? 2 : w.costs ? 3 : w.ops[0].op === 'discard' ? 4 : 5);
  return o.fx.or67.filter((/** @type {any} */ w) => (w.mana ? !!g.planPayment(p, g.addCost(c, parseCost(w.mana)), 0, null, null, g.helpUnits(p, o))
    : w.reveal ? P73.behold73(g, p, o, w, pool67).some(x => x !== o)
      : w.costs ? (!w.costs.life || p.life > w.costs.life) && g.canPayCosts(p, o, w.costs, o)
        : w.ops.every((/** @type {any} */ x) => (x.op === 'discard' ? p.hand.filter((/** @type {any} */ h) => h !== o).length >= (typeof x.n === 'number' ? x.n : 1) : canDo(g, { p, src: o }, noSelf(x), p)))))
    .sort((/** @type {any} */ a, /** @type {any} */ b) => rank(a) - rank(b));
}
/** the way chosen as the spell is cast, or null @param {any} g @param {any} p @param {any} o @param {any} c */
export async function pickOr67(g, p, o, c) {
  const l = orCosts67(g, p, o, c); if (!l.length) return null;
  if (l.length < 2 || !p.agent.pick67Async) return l[0];
  return l[await p.agent.pick67Async(g, p, o, 'Choose its additional cost', l.map(w => w.text))] || l[0];
}
/** pays it (its mana was added to the spell's cost) @param {any} g @param {any} p @param {any} o @param {any} w */
export async function payOr67(g, p, o, w) {
  if (w.costs) await g.payCosts(p, o, w.costs, o);
  if (w.reveal) { const x = g.rules >= 69 ? P73.behold73(g, p, o, w, pool67).filter(y => y !== o).sort((a, b) => (b.card.cmc || 0) - (a.card.cmc || 0))[0] : P73.behold73(g, p, o, w, pool67).find(y => y !== o); if (x) o.revealed69 = x.iid; if (x && w.exile73) { g.move(x, 'exile'); x.with67 = o.iid; } if (x) g.log(`${g.pn(p)} reveals ${g.cn(x)} for ${g.cn(o)}`, { kind: 'minor', rule: '601.2b' }); }
  if (w.ops) await run67(g, { p, src: o, ctx: {}, trig: null, ctl: new Map(), it: null, pl: null, n: null, did: false, aim: () => null }, w.ops.map(noSelf));
}
/** (the card being cast can't be part of its own cost) @param {any} x */
const noSelf = x => (x.on?.f ? { ...x, on: { ...x.on, f: { ...x.on.f, other: true } } } : x);
/** (rules 68) a cost of an ability said as actions: can it be paid, and pay it @param {any} g @param {any} p @param {any} o @param {any[]} ops */
export const canOps68 = (g, p, o, ops) => ops.every((/** @type {any} */ x) => canDo(g, { p, src: o }, x, p));
/** @param {any} g @param {any} p @param {any} o @param {any[]} ops */
export const payOps68 = (g, p, o, ops) => run67(g, { p, src: o, ctx: {}, trig: null, ctl: new Map(), it: null, pl: null, n: null, did: false, aim: () => null }, ops);
/** pays the part of an alternative cost that isn't mana @param {any} g @param {any} p @param {any} o @param {any} a */
export async function payAlt67(g, p, o, a) {
  if (a.costs) await g.payCosts(p, o, a.costs, o);
  if (a.ops) await run67(g, { p, src: o, ctx: {}, trig: null, ctl: new Map(), it: null, pl: null, n: null, did: false, aim: () => null }, a.ops.map(noSelf));
  g.log(`${g.pn(p)} casts ${g.cn(o)} for its ${a.tag === 'instead' ? 'alternative' : a.tag} cost`, { kind: 'minor', rule: '118.9' });
}
/** squad (702.157): how many times it is paid @param {any} g @param {any} p @param {any} o */
export async function squad67(g, p, o) {
  const c = parseCost(o.fx.squad67), times = (/** @type {number} */ k) => ({ generic: c.generic * k, pips: Array.from({ length: k }, () => c.pips).flat(), x: 0 });
  let most = 0; while (most < 5 && g.planPayment(p, times(most + 1))) most++;
  if (!most) return 0;
  const k = p.agent.pick67Async ? await p.agent.pick67Async(g, p, o, `Pay its squad cost ${o.fx.squad67} how many times?`, Array.from({ length: most + 1 }, (_, i) => String(i))) : most;
  const plan = k && g.planPayment(p, times(k)); if (!plan) return 0;
  g.commitPayment(p, plan); g.log(`${g.pn(p)} pays the squad cost of ${g.cn(o)} ${k} time${k === 1 ? '' : 's'}`, { kind: 'minor', rule: '702.157a' });
  return k;
}

// ---------- combat and the untap step
/** "you may choose not to untap": the AI keeps it tapped while it holds something @param {any} g @param {any} p @param {any} o */
export async function stay67(g, p, o) {
  const holds = all(g).some((/** @type {any} */ x) => x.stolenBy === o.iid || x.ctl47?.some((/** @type {any} */ c) => c.src === o.iid && c.kind === 'src'));
  return !(await yes(g, p, o, `untap ${o.card.name}`, () => !holds));
}
/** creatures that must be blocked: every creature able to (all), or at least one @param {any} g @param {any} q @param {any[]} mine */
export function lure67(g, q, mine) {
  // ("~ blocks each combat if able")
  for (const b of q.battlefield) if (b.blocking == null && b.fx.type.creature && any67(g, b, 'mustBlock')) { const a = mine.find(x => g.canBlock(b, x) && !(g.has(x, 'menace') && !x.blockedBy.length)); if (a) { b.blocking = a.iid; a.blockedBy.push(b); } }
  for (const a of mine) {
    const x = any67(g, a, 'lure') || (a.lure67 === g.turn ? { all: a.lureAll68 === g.turn } : null); if (!x) continue;
    const free = q.battlefield.filter((/** @type {any} */ b) => g.canBlock(b, a) && b.blocking !== a.iid && !(b.blocking != null && mine.some(m => m.iid === b.blocking && any67(g, m, 'lure'))));
    const put = (/** @type {any} */ b) => { const w = mine.find(m => m.iid === b.blocking); if (w) w.blockedBy = w.blockedBy.filter((/** @type {any} */ y) => y !== b); b.blocking = a.iid; a.blockedBy.push(b); };
    if (x.all) free.forEach(put);
    else if (!a.blockedBy.length && free.length) { const need = g.has(a, 'menace') ? 2 : 1; if (free.length >= need) free.sort((/** @type {any} */ s, /** @type {any} */ t) => +(s.blocking != null) - +(t.blocking != null) || q.agent.value(g, s) - q.agent.value(g, t)).slice(0, need).forEach(put); }
  }
}
/** "can block an additional creature each combat" @param {any} g @param {any} q @param {any[]} mine */
export async function moreBlocks67(g, q, mine) {
  for (const b of q.battlefield) {
    const x = b.blocking != null && (any67(g, b, 'blockMore') || (b.moreBlk67?.turn === g.turn ? b.moreBlk67 : null)); if (!x) continue;
    for (let k = 0; k < x.n; k++) {
      const on = mine.filter(a => a.blockedBy.includes(b)), open = mine.filter(a => !a.blockedBy.includes(b) && g.canBlock(b, a) && !(g.has(a, 'menace') && !a.blockedBy.length));
      if (!open.length) break;
      let a = null;
      if (q.agent.chooseCardsAsync) { if (!await yes(g, q, b, `block another attacker with ${b.card.name}`, () => false)) break; [a] = await pick(g, q, open, 0, 1, `${g.cn(b)}: choose another attacker to block`, 1); }
      else { const taken = on.reduce((s, y) => s + g.power(y), 0); a = open.filter(y => !y.blockedBy.length && !g.has(y, 'deathtouch') && taken + g.power(y) < g.toughness(b) - b.damage).sort((y, z) => g.power(z) - g.power(y))[0] || null; }
      if (!a) break;
      a.blockedBy.push(b);
      g.log(`${g.cn(b)} also blocks ${g.cn(a)}`, { kind: 'combat', rule: '509.1b' });
    }
  }
}
/** "you may have it assign its combat damage as though it weren't blocked" @param {any} g @param {any} p @param {any} a */
export const through67 = (g, p, a) => yes(g, p, a, 'assign its combat damage as though it weren\'t blocked', () => true);
/** an action of a single card run now, outside a spell or ability (rules 78: choices made as a permanent enters) @param {any} g @param {any} p @param {any} src @param {string} id */
export const own67 = (g, p, src, id) => run67(g, { p, src, ctl: new Map(), ctx: {}, aim: () => null, it: [] }, [{ op: 'own', w: { k: 'you' }, id }]);
