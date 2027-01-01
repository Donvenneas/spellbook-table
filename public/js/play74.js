// Plays the words reader74.js adds (rules 74): play73.js asks here for what it does not know itself. Sneak (and ninjutsu for a
// person), abilities used from the hand, costs that are neither mana nor sacrifice, damage dealt to something else instead.
import { fits67, cond, num, statics67, addCounters67, pool67 } from './play67.js';
import { parseCost } from './basics.js';
import { needsTargetIn } from './effects.js';
import * as P73 from './play73.js';
import { effects67, setV } from './reader67.js';
import * as P75 from './play75.js';

const onBf = (/** @type {any} */ o) => o?.zone === 'battlefield';
const all = (/** @type {any} */ g) => g.alive().flatMap((/** @type {any} */ q) => q.battlefield);
const has = (/** @type {any} */ g, /** @type {string} */ kind) => statics67(g).filter(({ s, x }) => x.s === kind && !g.abilitiesOff(s) && (!x.cond || cond(g, g.players[s.controller], s, x.cond)));
const mine = (/** @type {any} */ g, /** @type {string} */ kind, /** @type {any} */ p) => has(g, kind).filter(({ s }) => s.controller === p.idx);
const own = (/** @type {any} */ g, /** @type {any} */ o, /** @type {string} */ kind) => !g.abilitiesOff(o) && (o.fx.st67 || []).find((/** @type {any} */ x) => x.s === kind && (!x.cond || cond(g, g.players[o.controller], o, x.cond)));
const least = (/** @type {any} */ g, /** @type {any} */ p, /** @type {any[]} */ l) => [...l].sort((a, b) => p.agent.value(g, a) - p.agent.value(g, b) || a.iid - b.iid);
const colorIs = (/** @type {any} */ g, /** @type {any} */ o, /** @type {string} */ c) => (c === 'artifact' ? !!o.fx.type.artifact : c === 'colorless' ? !g.colorsOf(o).some((/** @type {string} */ x) => x !== 'C') : g.colorsOf(o).includes({ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' }[/** @type {'white'} */ (c)] || c));

/** @param {any} g @param {any} p @param {any} src @param {any} o @param {any} t @param {any} R @returns {boolean} */
export function fits74(g, p, src, o, t, R) {
  void p; void R;
  switch (t.t) {
    case 'namesake74': return !!src && o.card.name === src.card.name;
    case 'morph74': return !!(o.faceDown ? o.faceFx?.morph : o.fx.morph);
    case 'fellNow74': return o.diedT73 === g.turn;
    case 'self74': return o === src;
    case 'grew74': return o.grew74?.turn === g.turn && o.grew74.by === p?.idx;
    case 'tided74': return !!src?.tide74?.includes(o.iid);
    case 'xcost74': return /\{X\}/i.test(o.card.manaCost || '');
    case 'toxic74': return !!o.fx.kwN?.toxic;
    case 'bpow74': return g.basePower(o.card) === t.n;
    case 'binned74': return o.gyT74 === g.turn;
    default: return P75.fits75(g, p, src, o, t, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} a @param {any} R @returns {number} */
export function num74(g, p, src, a, R) {
  switch (a.n) {
    case 'lifeEdge74': { const l = (a.opp ? g.opponents(p) : g.alive()).map((/** @type {any} */ q) => q.life); return l.length ? (a.low ? Math.min(...l) : Math.max(...l)) : 0; }
    case 'oppExile74': return g.opponents(p).reduce((/** @type {number} */ n, /** @type {any} */ q) => n + q.exile.length, 0);
    case 'mvs74': return new Set(pool67(g, p, src, a.f, R).map((/** @type {any} */ o) => o.card.cmc || 0)).size;
    case 'castElse74': return g.castThisTurn(p).filter((/** @type {any} */ o) => o.castFrom && o.castFrom !== 'hand').length;
    case 'cmdCasts74': return Object.values(p.castCount || {}).reduce((/** @type {number} */ s, /** @type {any} */ v) => s + (Number(v) || 0), 0);
    case 'rads74': return g.alive().reduce((/** @type {number} */ n, /** @type {any} */ q) => n + (q.rad || 0), 0);
    default: return P75.num75(g, p, src, a, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} c @param {any} R @param {(no: any) => any} one @returns {boolean} */
export function cond74(g, p, src, c, R, one) {
  void one;
  switch (c.t) {
    case 'lostLast74': return !!p.lost74?.includes(g.turn - 1);
    case 'maxSpeed74': return (p.speed || 0) >= 4;
    case 'creLeft74': return p.creLeft74 === g.turn;
    case 'oppCastN74': return g.opponents(p).some((/** @type {any} */ q) => g.castThisTurn(q).length >= c.n);
    case 'gyCre74': return p.gyCre73 === g.turn;
    case 'bounced74': return p.bounced74 === g.turn;
    case 'firstX74': return g.castThisTurn(p).filter((/** @type {any} */ o) => /\{X\}/i.test(o.card.manaCost || '')).length === 1;
    case 'chalice74': return !!R?.trig?.o && (R.trig.o.card.cmc || 0) + (R.trig.o.castX || 0) * (parseCost(R.trig.o.card.manaCost || '').x || 0) === (src.named?.[c.kind] || 0);
    case 'else74': return p.else74 === g.turn;
    case 'anyHand74': return g.alive().some((/** @type {any} */ q) => q.hand.length <= c.n);
    case 'oppCast74': return g.opponents(p).some((/** @type {any} */ q) => g.castThisTurn(q).some((/** @type {any} */ o) => fits67(g, p, src, o, c.f, R)));
    case 'spentE74': return p.spentE74?.turn === g.turn && p.spentE74.n >= c.n;
    case 'prep74': return !!src?.prepared43;
    case 'topLife74': { const l = g.alive().map((/** @type {any} */ q) => q.life).sort((/** @type {number} */ a, /** @type {number} */ b) => b - a); return l.length > 1 && l[0] > l[1]; }
    default: return P75.cond75(g, p, src, c, R, one);
  }
}
/** @param {any} g @param {any} w @param {any} s @param {any} q @param {any} info @param {string} ev @param {any} h @returns {any[]} */
export function match74(g, w, s, q, info, ev, h) {
  void ev;
  if (w.ev === 'invest74') return info.p === q.idx ? h.T() : [];
  if (w.ev === 'gotE74') return info.p === q.idx ? h.T() : [];
  if (w.ev === 'tapBy74') return info.p === q.idx && fits67(g, q, s, info.o, w.f) ? h.T() : [];
  return P75.match75(g, w, s, q, info, ev, h);
}
/** @param {any} g @param {string} ev @param {any} info */
export function marks74(g, ev, info) {
  if (g.rules >= 75) P75.marks75(g, ev, info);
  const o = info.o, q = g.players[info.p];
  if (ev === 'anyCast' && o && q && o.castFrom && o.castFrom !== 'hand') q.else74 = g.turn;
  if (ev === 'landPlay' && o && q && o.from67 !== 'hand') q.else74 = g.turn;
  if (ev === 'toGy' && o) o.gyT74 = g.turn;
  if (ev === 'counterPut' && o) o.grew74 = { turn: g.turn, by: info.by ?? info.p };
  if ((ev === 'discard' || ev === 'cycled67') && o) o.disc74 = g.turn;
  if ((ev === 'anyCast' || ev === 'landPlay') && o?.ex74) { const s = g.objects.get(o.ex74.s); if (s && o.ex74.once) s.exUsed74 = g.turn; o.final74 = !!o.ex74.final; o.ex74 = null; }
  if (ev === 'leaveBf' && o?.fx.type.creature && info.to === 'graveyard') g.deadN74 = { turn: g.turn, l: [...(g.deadN74?.turn === g.turn ? g.deadN74.l : []), o.card.name] };
  if (ev === 'leaveBf' && o) { const w = g.players[info.ctl]; if (w && o.fx.type.creature) w.creLeft74 = g.turn; if (info.to === 'hand' && !o.token) g.players[o.owner].bounced74 = g.turn; o.mute74 = false; if (o.fx.type.artifact && info.to === 'graveyard') g.artDead74 = { turn: g.turn, n: (g.artDead74?.turn === g.turn ? g.artDead74.n : 0) + 1 }; }
  if (ev === 'damaged' && info.src50 && o?.fx.type.creature && info.src50 !== o) info.src50.bit74 = g.turn;
  if (ev === 'tick74' && o) for (const w of o.fx.w67 || []) if (w.w.ev === 'tick74') g.queue.push({ o, effects: w.effects, label: 'a time counter was removed', p: q, trig: { o, p: info.p } });
  if (ev === 'anyCast' && o && q?.nextCtr74?.turn === g.turn && o.fx.type.creature) { (o.mana68 ||= { kw: [], eot: [], ctr: 0 }).ctr += q.nextCtr74.n; q.nextCtr74 = null; }
}
/** kept up to date whenever the state is checked @param {any} g */
export function state74(g) {
  if (g.rules >= 75) P75.state75(g);
  for (const q of g.players) { const e = q.energy || 0; if (e > (q.lastE74 || 0)) g.fire('gotE74', { p: q.idx, n: e - (q.lastE74 || 0) }); if (e < (q.lastE74 || 0)) q.spentE74 = { turn: g.turn, n: (q.spentE74?.turn === g.turn ? q.spentE74.n : 0) + q.lastE74 - e }; q.lastE74 = e; }
  plays74(g); gifts74(g);
  for (const q of g.players) if (q.lostLifeTurn === g.turn && !q.lost74?.includes(g.turn)) q.lost74 = [...(q.lost74 || []).slice(-2), g.turn];
}
/** as a permanent enters @param {any} g @param {any} o */
export function enters74(g, o) {
  if (g.rules >= 75) P75.enters75(g, o);
  const p = g.players[o.controller];
  if (o.fx.type.creature && p?.moreNow74?.turn === g.turn) addCounters67(g, o, '+1/+1', p.moreNow74.n, p);
  if (o.final74) { o.final74 = false; if (o.fx.type.creature) (o.named ||= {}).finality = 1; }
  if (o.token && (o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'plainTok74')) o.fx = { ...o.fx, type: { ...o.fx.type, legendary: false } };
  if (o.wasCast && o.castFrom === 'graveyard' && (o.fx.st67 || []).some((/** @type {any} */ x) => x.final74)) (o.named ||= {}).finality = 1;
  const a = o.sneakAt74; o.sneakAt74 = null;
  if (a && a.turn === g.turn && g.phase === 'combat' && o.fx.type.creature) { o.tapped = true; Object.assign(o, { attacking: a.target, attackingObj: a.obj, blockedBy: [], blocked: false }); g.log(`${g.cn(o)} enters tapped and attacking`, { kind: 'combat' }); }
}

/** @param {any} g @param {any} R @param {any} op @param {any} h the tools of play67.js one67 @returns {Promise<any>} */
export async function one74(g, R, op, h) {
  const { p, src } = R, { S, objs, note, who, get, pick, old } = h, person = !!p.agent.chooseCardsAsync;
  switch (op.op) {
    case 'second74': {
      const l = objs(g, R, op.on).filter(onBf);
      for (const o of l) {
        const q = g.players[o.owner], i = q.agent.pick67Async ? await q.agent.pick67Async(g, q, src, `${o.card.name}: where in your library?`, ['Second from the top', 'On the bottom']) : o.token || q.agent.value(g, o) > 1 ? 0 : 1;
        g.move(o, 'library', i ? { bottom: true } : {}); if (!i && o.zone === 'library' && q.library.length > 1) { q.library.splice(q.library.indexOf(o), 1); q.library.splice(q.library.length - 1, 0, o); }
        g.log(`${g.pn(q)} puts ${g.cn(o)} ${i ? 'on the bottom of' : 'second from the top of'} their library (${S})`, { kind: 'removal' });
      }
      return l.length > 0;
    }
    case 'down74': { const l = objs(g, R, op.on).filter((/** @type {any} */ o) => onBf(o) && !o.faceDown && !o.card.backCard); for (const o of l) { g.makeFaceDown(o, 'morph'); g.log(`${S}: ${g.cn(o)} is turned face down`, { kind: 'minor', rule: '708.2' }); } g._st67 = null; note(g, R, l); return l.length > 0; }
    case 'veh74': {
      const made = []; for (const q of who()) { const from = g.touched27 ? g.touched27.length : 0; await old({ k: 'token', n: h.N(op.n), p: op.p, t: op.t, desc: op.desc, kw: op.kw }, q); made.push(...(g.touched27 || []).slice(from).filter((/** @type {any} */ o) => o.token && !made.includes(o))); }
      for (const o of made) { o.card = { ...o.card, name: 'Vehicle', typeLine: 'Token Artifact — Vehicle' }; o.fx = { ...o.fx, type: { ...o.fx.type, creature: false, artifact: true }, subtypes: ['vehicle'], crew: op.crew }; o.sick = true; if (op.tapped) o.tapped = true; }
      g._st67 = null; note(g, R, made); return made.length > 0;
    }
    case 'xlib74': {
      const got = []; for (const q of who()) { const n = h.N(op.n), l = q.library.filter((/** @type {any} */ o) => !op.f || fits67(g, p, src, o, { ...op.f, ctl: null }, R)); if (g.rules >= 75 && P75.noSearch75(g, p)) return false; g.fire('search', { p: p.idx }); const c = n > 0 ? await pick(g, p, l, op.up ? 0 : n, n, `${S}: ${op.up ? 'up to ' : ''}${n} card${n === 1 ? '' : 's'} to exile from ${q.name}'s library`, 1) : []; for (const o of c) { g.move(o, 'exile'); o.with67 = src.iid; } got.push(...c); if (c.length) g.log(`${S} exiles ${c.length > 5 ? `${c.length} cards` : c.map((/** @type {any} */ o) => g.cn(o)).join(', ')} from ${g.pn(q)}'s library`, { kind: 'removal' }); R.pl = q.idx; }
      note(g, R, got); R.n = got.length; return got.length > 0;
    }
    case 'divide74': {
      let left = h.N(op.n); const to = new Map(); const pool = [p, ...p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && g.canTarget(p, o, src))];
      if (!person) { const hit = all(g).filter((/** @type {any} */ o) => o.attacking === p.idx); to.set(hit.length || pool.length < 2 ? p : pool.slice(1).sort((/** @type {any} */ a, /** @type {any} */ b) => p.agent.value(g, b) - p.agent.value(g, a))[0], left); left = 0; }
      const qs = person ? [p, ...g.opponents(p), ...all(g).filter((/** @type {any} */ o) => o.fx.type.creature && g.canTarget(p, o, src))] : [];
      while (left > 0) { const i = await p.agent.pick67Async(g, p, src, `Protect whom? (${left} damage left to prevent)`, qs.map((/** @type {any} */ x) => x.card?.name || x.name)), x = qs[i], n = left > 1 ? 1 + await p.agent.pick67Async(g, p, src, `How much for ${x.card?.name || x.name}?`, Array.from({ length: left }, (_, k) => String(k + 1))) : 1; to.set(x, (to.get(x) || 0) + n); left -= n; }
      for (const [x, n] of to) g.prev67 = [...(g.prev67 || []).filter((/** @type {any} */ y) => y.turn === g.turn), { turn: g.turn, p: p.idx, src: src.iid, n, ...(x.card ? { to: x.iid } : { pl: x.idx }) }];
      g.log(`${S}: ${[...to].map(([x, n]) => `the next ${n} damage to ${x.card ? g.cn(x) : g.pn(x)}`).join(', ')} is prevented`, { kind: 'minor', rule: '615.1' }); return to.size > 0;
    }
    case 'mute74': {
      /** @type {any[]} */ let l = [];
      if (op.pick) {
        const c = op.chosen ? src.chosenColor : op.c; const pool = [...g.stack.map((/** @type {any} */ it) => it.o), ...all(g)].filter((o, i, a) => o !== src && a.indexOf(o) === i && (!c || colorIs(g, o, c)) && (person || o.controller !== p.idx));
        const w = (/** @type {any} */ o) => (o.zone === 'stack' ? 6 : 0) + (o.attacking === p.idx ? 4 : 0) + (onBf(o) && o.fx.type.creature ? g.power(o) : 0); l = person ? await pick(g, p, pool, 1, 1, `${S}: choose a source`, 1) : [...pool].sort((a, b) => w(b) - w(a)).slice(0, 1);
      } else l = objs(g, R, op.on).filter((/** @type {any} */ o) => onBf(o) || o.zone === 'stack');
      for (const o of l) g.prev67 = [...(g.prev67 || []).filter((/** @type {any} */ y) => y.turn === g.turn), { turn: g.turn, p: p.idx, src: src.iid, n: null, by: o.iid, ...(op.next ? { once: true, of: o.iid } : {}), ...(op.you ? { pl: p.idx } : {}) }];
      if (l.length) g.log(`${S}: ${op.next ? 'the next damage' : 'all damage'} ${l.map((/** @type {any} */ o) => g.cn(o)).join(', ')} would deal${op.you ? ` to ${g.pn(p)}` : ''} this turn is prevented`, { kind: 'minor', rule: '615.1' }); note(g, R, l); return l.length > 0;
    }
    case 'random74': { const l = (R.it || []).filter(onBf); if (!l.length) return false; const o = l[Math.floor(g.rand() * l.length)]; if (g.destroy(o)) g.log(`${S} destroys ${g.cn(o)} at random`, { kind: 'removal' }); return true; }
    case 'blk74': { const a = objs(g, R, op.a)[0], b = objs(g, R, op.b)[0]; if (!onBf(a) || !onBf(b)) return false; a.provoked35 = b.iid; a.provokedTurn35 = g.turn; g.log(`${S}: ${g.cn(a)} blocks ${g.cn(b)} this turn if able`, { kind: 'minor' }); return true; }
    case 'moreNow74': p.moreNow74 = { turn: g.turn, n: (p.moreNow74?.turn === g.turn ? p.moreNow74.n : 0) + 1 }; g.log(`${S}: ${g.pn(p)}'s creatures enter with an additional +1/+1 counter this turn`, { kind: 'minor' }); return true;
    case 'ctrIn74': { const o = (R.it || [])[0] || R.trig?.o; if (onBf(o)) { addCounters67(g, o, '+1/+1', op.n, p); return true; } if (o && (o.zone === 'stack' || R.trig?.o === o)) { (o.mana68 ||= { kw: [], eot: [], ctr: 0 }).ctr += op.n; return true; } if (R.trig?.o || !p.nextFlash73) return false; p.nextCtr74 = { turn: g.turn, n: op.n }; return true; }
    case 'peek74': { const l = objs(g, R, op.on); for (const o of l) { if (p.agent.human) { o.seenBy57 = p.idx; o.seenBy67 = p.idx; } g.log(`${g.pn(p)} looks at a face-down creature (${S})`, { kind: 'minor' }); if (p.agent.confirm67Async) await p.agent.pick67Async(g, p, src, `It is ${(o.faceCard || o.baseCard || o.card).name}`, ['OK']); } return l.length > 0; }
    case 'giveUp74': { const got = []; for (const q of who()) { let l = pool67(g, q, src, { ...op.f, ctl: 'you' }, R); if (op.f.max && l.length) { const m = Math.max(...l.map((/** @type {any} */ o) => o.card.cmc || 0)); l = l.filter((/** @type {any} */ o) => (o.card.cmc || 0) === m); } const [o] = await pick(g, q, l, 1, 1, `${S}: exile one of yours`, -1); if (o) { g.move(o, 'exile'); g.log(`${g.pn(q)} exiles ${g.cn(o)} (${S})`, { kind: 'removal' }); got.push(o); } } note(g, R, got); return got.length > 0; }
    case 'mana74': {
      const n = op.n == null ? 1 : h.N(op.n), syms = op.any ? ['*'] : op.syms || ['C']; if (n <= 0) return false; const l = Array.from({ length: Math.min(n, 60) }, () => syms).flat();
      for (const c of l) { const colors = c === '*' ? ['W', 'U', 'B', 'R', 'G'] : [c]; p.pool.push({ colors, pool: true, ...(op.keep68 ? { keepTurn: g.turn } : {}), ...(op.only ? { a68: [{ colors, l: { only: op.only }, s: src }] } : {}) }); }
      g.log(`${S}: ${g.pn(p)} adds ${l.length} mana${op.only ? ' (for certain costs only)' : ''}`, { kind: 'minor' }); return true;
    }
    case 'nextFree74': p.nextFree74 = { turn: g.turn, f: op.f }; g.log(`${S}: the next such spell ${g.pn(p)} casts this turn is free`, { kind: 'minor' }); return true;
    case 'dblTurn74': p.dblTurn74 = g.turn; g.log(`${S}: damage from ${g.pn(p)}'s sources is doubled this turn`, { kind: 'minor' }); return true;
    case 'thing74': {
      const made = []; for (const q of who()) { const from = g.touched27 ? g.touched27.length : 0; await old({ k: 'token', n: h.N(op.n), p: 1, t: 1, desc: 'colorless artifact', kw: [], text26: op.text.split('\n').map((/** @type {string} */ x) => x[0].toUpperCase() + x.slice(1)).join('\n').replace(/~/g, 'this artifact'), name25: op.name }, q); made.push(...(g.touched27 || []).slice(from).filter((/** @type {any} */ o) => o.token && !made.includes(o))); }
      for (const o of made) { o.card = { ...o.card, typeLine: 'Token Artifact', power: undefined, toughness: undefined }; o.fx = { ...o.fx, type: { ...o.fx.type, creature: false, artifact: true }, subtypes: [] }; if (op.tapped) o.tapped = true; }
      g._st67 = null; note(g, R, made); return made.length > 0;
    }
    default: void get; return P75.one75(g, R, op, h);
  }
}

// ---------- sneak (702.190) and ninjutsu for a person
/** After blocks: a person may use ninjutsu, anyone may cast a spell for its sneak cost by returning an unblocked attacker
 * @param {any} g @param {any} p @param {() => any[]} attackers */
export async function sneak74(g, p, attackers) {
  for (let guard = 0; guard < 8 && !g.over && !p.lost; guard++) {
    const free = attackers().filter(a => !a.blocked && a.controller === p.idx); if (!free.length) return;
    const sn = [...p.hand, ...p.graveyard].filter((/** @type {any} */ o) => sneakOf74(g, p, o) && g.planPayment(p, parseCost(sneakOf74(g, p, o)), 0));
    if (p.agent.human) {
      const cost = (/** @type {any} */ o) => o.fx.ninjutsu || (o.zone === 'command' ? o.fx.cmdNinjutsu50 : null), nj = [...p.hand, ...p.command].filter((/** @type {any} */ o) => cost(o) && g.planPayment(p, parseCost(cost(o)), 0)), l = [...nj, ...sn.filter((/** @type {any} */ o) => !nj.includes(o))];
      if (!l.length || !p.agent.pick67Async) return;
      const i = await p.agent.pick67Async(g, p, free[0], 'An attacker is unblocked. Return one to your hand for…', ['Nothing', ...l.map((/** @type {any} */ o) => `${o.card.name} (${nj.includes(o) ? 'ninjutsu' : 'sneak'} ${nj.includes(o) ? cost(o) : sneakOf74(g, p, o)})`)]), o = l[i - 1]; if (!o) return;
      const [out] = free.length > 1 ? await p.agent.chooseCardsAsync(g, p, free, 1, `${o.card.name}: return which unblocked attacker?`) || [] : free; if (!out) return;
      if (nj.includes(o)) { if (!await g.ninjutsu(p, o, out)) return; } else if (!await cast74(g, p, o, out)) return;
      continue;
    }
    const a = p.agent, out = least(g, p, free)[0], lost = g.power(out) * 0.6 + (out.token ? 0.5 : 0) + (out.fx.combatDamage?.length ? 1.5 : 0) - (out.fx.etb.length ? 1 : 0);
    const worth = (/** @type {any} */ o) => (o.fx.type.creature ? Math.max(0, g.basePower(o.card)) * 0.8 + a.value(g, o) * 0.4 : (o.fx.spell || []).reduce((/** @type {number} */ s, /** @type {any} */ e) => s + a.effectValue(g, p, o, e, true), 0)) - lost;
    const o = sn.filter((/** @type {any} */ x) => worth(x) > 0.8).sort((/** @type {any} */ x, /** @type {any} */ y) => worth(y) - worth(x))[0]; if (!o || !await cast74(g, p, o, out)) return;
  }
}
/** the sneak cost of a card: its own, or one given to creature cards in the graveyard (Ninja Teen) @param {any} g @param {any} p @param {any} o @returns {string | null} */
function sneakOf74(g, p, o) {
  if (o.zone === 'hand') return o.fx.sneak74 || null; if (o.zone !== 'graveyard' || !o.fx.type.creature) return null;
  return mine(g, 'gySneak74', p)[0]?.x.cost || null;
}
/** @param {any} g @param {any} p @param {any} o @param {any} out */
async function cast74(g, p, o, out) {
  const cost = sneakOf74(g, p, o), at = { turn: g.turn, target: out.attacking, obj: out.attackingObj || null }; if (!cost) return false;
  g.move(out, 'hand'); g.log(`${g.pn(p)} returns ${g.cn(out)} to hand to cast ${g.cn(o)} for its sneak cost`, { kind: 'combat', p: p.idx, rule: '702.190a' });
  o.sneakAt74 = at; const ok = await g.cast(p, o, { mode: { alt: 'alt67', pick: { cost, tag: 'sneak' } } }); if (!ok) o.sneakAt74 = null; return ok;
}

// ---------- abilities used from the hand (channel with more words, "exile this card from your hand")
const sorceryTime = (/** @type {any} */ g, /** @type {any} */ p) => g.active === p.idx && (g.phase === 'main1' || g.phase === 'main2') && !g.stack.length;
/** those that can be paid for now @param {any} g @param {any} p @param {any} o @returns {any[]} */
export const hand74 = (g, p, o) => (o.zone !== 'hand' ? [] : o.fx.hand74.filter((/** @type {any} */ a) => (!a.sorcery || sorceryTime(g, p)) && (!a.only || cond(g, p, o, a.only)) && !!g.planPayment(p, parseCost(a.cost), 0) && g.canPayCosts(p, o, a.costs)));
/** @param {any} g @param {any} p @param {any} o */
export async function useHand74(g, p, o) {
  const l = hand74(g, p, o), v = (/** @type {any} */ a) => a.effects.reduce((/** @type {number} */ s, /** @type {any} */ e) => s + p.agent.effectValue(g, p, o, e, true), 0); if (!l.length) return false;
  const a = l.length > 1 ? p.agent.pick67Async ? l[await p.agent.pick67Async(g, p, o, 'Which ability?', l.map((/** @type {any} */ x) => `${x.cost}: ${x.text}`))] : [...l].sort((x, y) => v(y) - v(x))[0] : l[0];
  const c = parseCost(a.cost); let x = 0;
  if (c.x) { let max = 0; while (max < 20 && g.planPayment(p, c, (max + 1) * c.x)) max++; x = p.agent.pickNumberAsync ? await p.agent.pickNumberAsync(g, p, o, `${o.card.name}: X`, max) : max; if (!x) return false; }
  g.xNow = x || null; const pre = /** @type {any[]} */ ([]); g.pickedTargets = pre;
  try { for (const e of a.effects) pre.push(needsTargetIn(e, g.rules) ? await (p.agent.chooseTargetAsync?.(g, p, e, o) ?? p.agent.chooseTarget(g, p, e, o)) : null); } finally { g.xNow = null; g.pickedTargets = null; }
  if (a.effects.some((/** @type {any} */ e, /** @type {number} */ i) => needsTargetIn(e, g.rules) && !pre[i] && !e.a?.up)) return false;
  const plan = g.planPayment(p, c, x * (c.x || 0)); if (!plan) return false;
  g.commitPayment(p, plan); await g.payCosts(p, o, a.costs);
  if (a.how === 'exile') g.move(o, 'exile'); else if (a.how !== 'stay') g.discard(p, [o], null);
  g.log(`${g.pn(p)} ${a.how === 'exile' ? 'exiles' : 'channels'} ${g.cn(o)}`, { kind: 'cast', p: p.idx, rule: '113.6' });
  await g.stackAbility(p, o, a.effects, a.how === 'exile' ? 'from the hand' : 'channel', 'ability', null, x, pre); await g.sba(); return true;
}

// ---------- costs (part74 in reader74.js)
/** what one part can be paid with, or null when it can't @param {any} g @param {any} p @param {any} o @param {any} w @returns {any[] | null} */
function way74(g, p, o, w) {
  const f = (/** @type {any[]} */ l) => l.filter(x => x !== o && (!w.f || fits67(g, p, o, x, { ...w.f, ctl: null, zone: null, zoneOf: null }))), n = w.x ? 1 : w.n || 1, enough = (/** @type {any[]} */ l) => (l.length >= n ? l : null);
  switch (w.k) {
    case 'top': { const z = p[w.z], l = w.cre ? z.filter((/** @type {any} */ x) => x.fx.type.creature).slice(-1) : z.slice(-n).reverse(); return l.length >= n ? l : null; }
    case 'handOut': return enough(f(p.hand)); case 'revealX': return f(p.hand); case 'handX': return f(p.hand);
    case 'tapAtt': return onBf(o.attachedTo) && !o.attachedTo.tapped ? [o.attachedTo] : null;
    case 'unctr': return ctr74(o, w.kind) >= (w.all ? 0 : 1) ? [o] : null;
    case 'ctr': return onBf(o) ? [o] : null;
    case 'blight': return enough([...p.battlefield].filter(x => x.fx.type.creature).slice(0, 99).concat(Array(n).fill(null)).filter(Boolean)).length ? p.battlefield.filter((/** @type {any} */ x) => x.fx.type.creature) : null;
    case 'process': return ((/** @type {any[]} */ l) => (l.length ? l : null))(g.opponents(p).flatMap((/** @type {any} */ q) => q.exile));
    case 'back': case 'fieldOut': return enough(f(p.battlefield));
    case 'sac': return enough((w.other ? f(p.battlefield) : p.battlefield.filter((/** @type {any} */ x) => fits67(g, p, o, x, { ...w.f, ctl: null }))).filter((/** @type {any} */ x) => !P73.keep73(g, x)));
    case 'tapThem': return enough(p.battlefield.filter((/** @type {any} */ x) => !x.tapped && (x !== o || !w.f.other) && fits67(g, p, o, x, { ...w.f, ctl: null })));
    case 'gyOut': return enough(f(p.graveyard));
    default: return null;
  }
}
const ctr74 = (/** @type {any} */ o, /** @type {string} */ k) => (k === '+1/+1' ? Math.max(0, o.counters) : k === '-1/-1' ? Math.max(0, -o.counters) : k === 'time' ? o.timeCounters || o.named?.time || 0 : o.named?.[k] || 0);
/** @param {any} g @param {any} p @param {any} o @param {any[]} parts */
export const canParts74 = (g, p, o, parts) => parts.every(w => (w.k === 'blight' ? p.battlefield.some((/** @type {any} */ x) => x.fx.type.creature) : !!way74(g, p, o, w)));
/** the most X can be @param {any} g @param {any} p @param {any} o @param {any} ab @returns {number} */
export const maxX74 = (g, p, o, ab) => Math.min(...(ab.costs?.c74 || []).filter((/** @type {any} */ w) => w.x || w.all || w.k === 'revealX' || w.k === 'handX').map((/** @type {any} */ w) => (w.k === 'unctr' ? ctr74(o, w.kind) : (way74(g, p, o, w) || []).length)), 99);
/** is X fixed ("remove all …")? @param {any} ab */
export const fixedX74 = ab => (ab.costs?.c74 || []).some((/** @type {any} */ w) => w.all);
const WORDS = /** @type {Record<string, string>} */ ({ handOut: 'choose from your hand', handX: 'discard', revealX: 'reveal', blight: 'put -1/-1 counters on', process: "put into its owner's graveyard", back: 'return to hand', fieldOut: 'exile', sac: 'sacrifice', tapThem: 'tap', gyOut: 'exile from your graveyard' });
/** pays the parts @param {any} g @param {any} p @param {any} o @param {any[]} parts @param {number} x @param {(cards: any[], n: number, text: string) => Promise<any[]>} worst */
export async function payParts74(g, p, o, parts, x, worst) {
  const why = ` (cost of ${g.cn(o)})`;
  for (const w of parts) {
    const l = way74(g, p, o, w) || [], n = w.x || w.k === 'revealX' || w.k === 'handX' ? x : w.n || 1;
    if (w.k === 'unctr') { const m = w.all ? ctr74(o, w.kind) : x; if (w.kind === '+1/+1') o.counters -= m; else if (w.kind === '-1/-1') o.counters += m; else if (w.kind === 'time' && o.timeCounters) o.timeCounters -= m; else if (o.named?.[w.kind]) o.named[w.kind] -= m; g.log(`${m} ${w.kind} counter${m === 1 ? '' : 's'} removed from ${g.cn(o)}`, { kind: 'minor' }); continue; }
    if (w.k === 'ctr') { addCounters67(g, o, w.kind, w.n, p); continue; }
    if (w.k === 'tapAtt') { o.attachedTo.tapped = true; g.fire('tapped', { o: o.attachedTo, p: p.idx }); continue; }
    if (w.k === 'blight') { const c = p.battlefield.filter((/** @type {any} */ y) => y.fx.type.creature), [t] = p.agent.chooseCardsAsync ? await worst(c, 1, `Blight ${w.n}: which creature gets the counters?`) : [...c].sort((/** @type {any} */ a, /** @type {any} */ b) => +(g.toughness(b) > w.n) - +(g.toughness(a) > w.n) || p.agent.value(g, a) - p.agent.value(g, b)); if (t) addCounters67(g, t, '-1/-1', w.n, p); continue; }
    if (w.k === 'top') { for (const y of l) g.move(y, 'exile'); for (const y of l) y.with67 = o.iid; g.log(`${g.pn(p)} exiles ${l.map((/** @type {any} */ y) => g.cn(y)).slice(0, 5).join(', ')}${why}`, { kind: 'minor' }); continue; }
    const c = !n ? [] : w.rand ? [...l].sort(() => g.rand() - 0.5).slice(0, n) : l.length <= n ? l : await worst(l, n, `${WORDS[w.k] || 'choose'}: ${n}${why}`);
    if (w.k === 'revealX') { g.log(`${g.pn(p)} reveals ${c.map((/** @type {any} */ y) => g.cn(y)).join(', ') || 'no cards'}${why}`, { kind: 'minor' }); continue; }
    if (w.k === 'handX' || (w.k === 'handOut' && w.to === 'graveyard')) g.discard(p, c, why);
    else if (w.k === 'sac') for (const y of c) g.sacrifice(p, y, why);
    else if (w.k === 'tapThem') { for (const y of c) { y.tapped = true; g.fire('tapped', { o: y, p: p.idx }); } }
    else for (const y of c) { g.move(y, w.k === 'back' ? 'hand' : w.k === 'process' ? 'graveyard' : 'exile'); if (y.zone === 'exile') y.with67 = o.iid; }
    if (c.length && w.k !== 'sac') g.log(`${g.pn(p)}: ${WORDS[w.k]} ${c.map((/** @type {any} */ y) => g.cn(y)).slice(0, 6).join(', ')}${why}`, { kind: 'minor' });
  }
}
/** more to pay as a spell is cast; what the alternative cost used up; from the graveyard (Me, the Immortal) @param {any} g @param {any} p @param {any} o */
export async function castCosts74(g, p, o, mode = null) {
  const k = mode?.alt === 'alt67' ? mode.pick : null; if (k?.mark74) k.mark74.alt74 = g.turn; if (k?.next74) p.nextFree74 = null;
  const x = o.castFrom === 'graveyard' ? (o.fx.st67 || []).find((/** @type {any} */ y) => y.disc74) : null; if (!x) return;
  if (x.life74) { p.life -= x.life74; g.emit('life', { p: p.idx, d: -x.life74 }); P73.paid73(g, p, x.life74); }
  const l = p.hand.filter((/** @type {any} */ y) => y !== o), c = l.length <= x.disc74 ? l : (await p.agent.chooseDiscard(g, p, x.disc74) || []).filter((/** @type {any} */ y) => l.includes(y)); g.discard(p, c, ` to cast ${g.cn(o)}`);
}
/** echo with another price @param {any} g @param {any} p @param {any} o @returns {Promise<boolean>} */
export async function echo74(g, p, o) { const w = o.fx.echo74; if (!P73.canPay73(g, p, o, w)) return false; if (p.agent.confirm67Async ? !await p.agent.confirm67Async(g, p, o, `pay its echo: ${w.t}`) : p.agent.value(g, o) < 2.5) return false; await P73.pay73(g, p, o, w); return true; }

// ---------- rules other modules ask about
/** may b block a? false when a creature with flying may only block those with flying @param {any} g @param {any} b @param {any} a */
export const noBlock74 = (g, b, a) => has(g, 'onlyBlk74').some(({ s, x }) => (!x.on ? g.has(b, x.w) : x.on.r === 'self' ? s === b : s.attachedTo === b) && !g.has(a, x.w));
/** @param {any} g @param {string} k "islandwalk": does it not matter? */
export const noWalk74 = (g, k) => has(g, 'noWalk74').some(({ x }) => x.w === 'all' || x.w === k);
/** @param {any} g @param {any} b */
export const seeShadow74 = (g, b) => !!own(g, b, 'seeShadow74');
/** @param {any} g @param {any} [p] */
export const noLands74 = (g, p) => has(g, 'noLands74').some(({ s, x }) => !x.you || s.controller === p?.idx);
/** @param {any} g @param {any} o @param {any} src */
export const noAura74 = (g, o, src) => !!src?.fx?.subtypes?.includes('aura') && src.zone !== 'battlefield' && !!own(g, o, 'noAura74');
/** damage stays on creatures an opponent of the permanent's controller controls @param {any} g @param {any} o */
export const fester74 = (g, o) => o.fx.type.creature && has(g, 'fester74').some(({ s }) => g.opponents(g.players[s.controller]).some((/** @type {any} */ q) => q.idx === o.controller));
/** @param {any} g @param {any} p @param {any} o a spell with the name of a card exiled with an opponent's permanent */
export const barred74 = (g, p, o) => has(g, 'barred74').some(({ s }) => g.opponents(g.players[s.controller]).includes(p) && g.players.some((/** @type {any} */ q) => q.exile.some((/** @type {any} */ c) => c.with67 === s.iid && c.card.name === o.card.name)));
/** a color a static ability gives the permanent itself @param {any} g @param {any} o @returns {string | null} */
export function color74(g, o) { if (g.in74 || !(o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'color74')) return null; g.in74 = true; try { return own(g, o, 'color74')?.c || null; } finally { g.in74 = false; } }
/** damage dealt to something else instead, or prevented @param {any} g @param {{ o?: any, q?: any }} to @param {number} n @param {any} src @param {boolean} combat */
export function shield74(g, to, n, src, combat) {
  if (n <= 0) return n;
  if (src?.hallow74?.turn === g.turn && !g.noPrevent?.()) { const q = g.players[src.hallow74.p], k = g.lifeGain(q, n); q.life += k; g.emit('life', { p: q.idx, d: k }); g.log(`${n} damage from ${g.cn(src)} is prevented; ${g.pn(q)} gains ${k} life`, { kind: 'minor', rule: '615.1' }); return 0; }
  if (to.o && to.o.counters > 0 && own(g, to.o, 'hydra74') && !g.noPrevent?.()) { const o = to.o, k = Math.min(n, o.counters); o.counters -= k; (g.later67 ||= []).push({ p: o.controller, src: o, when: 'the next end step', body: [{ op: 'ctr', on: { k: 'ref', r: 'self' }, kind: '+1/+1', n: 2 * k, w: { k: 'you' } }], it: [], pl: null, n: null, turn: g.turn, phase: g.phase }); g.log(`${n} damage to ${g.cn(o)} is prevented: ${k} +1/+1 counters are removed`, { kind: 'minor', rule: '615.1' }); return 0; }
  if (to.q) { const l = mine(g, 'pariah74', to.q)[0]; if (l) { g.log(`${n} damage is dealt to ${g.cn(l.s)} instead of ${g.pn(to.q)}`, { kind: 'minor', rule: '614.9' }); g.damageObj(l.s, n, src, combat); return 0; } return n; }
  const o = to.o; if (!o) return n;
  if (own(g, o, 'phyto74')) { addCounters67(g, o, '+1/+1', n, g.players[o.controller]); g.log(`${g.cn(o)} gets ${n} +1/+1 counters instead of the damage`, { kind: 'minor', rule: '614.1a' }); return 0; }
  const x = own(g, o, 'guard74'); if (x && src?.fx && onBf(src) && !g.noPrevent?.() && fits67(g, g.players[o.controller], o, src, { ...x.f, ctl: null }) && (!x.blk || src.blockedBy?.includes(o))) { g.log(`${n} damage from ${g.cn(src)} to ${g.cn(o)} is prevented`, { kind: 'minor', rule: '615.1' }); return 0; }
  return n;
}
void num;
/** triggers that happen again: the words of play68.js twice68 @param {any} g @param {any} t @param {any} x @param {any} s @param {any} p */
export function twice74(g, t, x, s, p) {
  const i = t.trig || {}, ev = t.kind || t.ev || '', w = t.w?.w?.ev || '', o = t.o;
  // (Firebender Ascension: each attack trigger of the attacker itself; from four quest counters on it happens again)
  if (x.w === 'ascend74') { if (o?.attacking == null || !o.fx.type.creature || !(ev === 'attack' || (w === 'attack' && (!i.o || i.o === o)))) return false; addCounters67(g, s, 'quest', 1, p); return (s.named?.quest || 0) >= 4; }
  if (x.w === 'masamune74') return o === s.attachedTo && !!i.o?.fx.type.creature && (/^(?:die|leave)$/.test(w) || /^(?:dies|leaveBf)$/.test(ev));
  return false;
}
/** counters like +1/+0 and -0/-1 (122.1a: +1/+1 and -1/-1 are kept apart) @param {any} o */
export function odd74(o) { let p = 0, t = 0; for (const [k, n] of Object.entries(o.named)) { const m = n > 0 && k.match(/^([+-]\d+)\/([+-]\d+)$/); if (m) { p += +m[1] * n; t += +m[2] * n; } } return { p, t }; }
// ---------- cards exiled with a permanent, played from there
/** @param {any} g */
function plays74(g) {
  const l = has(g, 'exPlay74'); if (!l.length && !g.any74) return; g.any74 = l.length > 0;
  for (const q of g.players) for (const o of q.exile) {
    if (o.ex74 && !l.some(({ s }) => s.iid === o.ex74.s)) { if (o.mayPlay?.by74) o.mayPlay = null; o.ex74 = null; }
    const h = l.find(({ s, x }) => o.with67 === s.iid && (!x.mine || g.active === s.controller) && !(x.once && s.exUsed74 === g.turn) && (o.fx.type.land ? x.lands : !x.f || fits67(g, g.players[s.controller], s, o, { ...x.f, ctl: null })) && !(x.final && o.owner !== s.controller));
    if (!h) { if (o.ex74 && o.mayPlay?.by74) { o.mayPlay = null; o.ex74 = null; } continue; }
    if (o.mayPlay?.until >= g.turn && !o.mayPlay.by74) continue;
    o.mayPlay = { p: h.s.controller, until: g.turn, by74: true, castOnly: !o.fx.type.land, ...(h.x.any ? { anyMana: true } : {}) }; o.ex74 = { s: h.s.iid, once: !!h.x.once, final: !!h.x.final, flash: !!h.x.flash };
  }
}
/** a land that has another mana ability until the card that gave it is cast from exile (Shattered Seraph) @param {any} g */
function gifts74(g) { for (const o of [...(g.gifts74 || [])]) { const x = o.gift74, c = x && g.objects.get(x.by); if (x && onBf(o) && c?.zone === 'exile' && o.ts === x.ts) continue; g.gifts74.splice(g.gifts74.indexOf(o), 1); if (x && o.fx === x.made) { o.fx = x.base; g._st67 = null; } o.gift74 = null; } }
/** another way to pay a permanent offers for spells: life, energy, nothing once a turn @param {any} g @param {any} p @param {any} o @returns {any} */
export function alt74(g, p, o) {
  if (!o.card.manaCost || o.fx.type.land) return null;
  if (p.nextFree74?.turn === g.turn && fits67(g, p, o, o, p.nextFree74.f)) return { cost: '', tag: 'instead', next74: true };
  const rich = !!g.planPayment(p, parseCost(o.card.manaCost), 0);
  for (const { s, x } of mine(g, 'alt74', p)) {
    if ((x.once && s.alt74 === g.turn) || (x.from && o.zone !== x.from) || !fits67(g, p, s, o, { ...x.f, ctl: null })) continue; const mv = o.card.cmc || 0;
    const costs = x.life ? { life: mv } : x.costs || null; if (!mv) continue;
    if (x.life && (rich || (!p.agent.human && p.life < mv + 8))) continue; if (x.costs?.energy && rich && mv < 5) continue;
    if (costs && !g.canPayCosts(p, o, costs, o)) continue; return { cost: x.cost || '', ...(costs ? { costs } : {}), tag: 'instead', mark74: s };
  }
  return null;
}
/** @param {any} g @param {any} p @param {any} o may it be cast as though it had flash? */
export const flash74 = (g, p, o) => (p.flashCre74 === g.turn && o.fx.type.creature) || (o.ex74?.flash && o.zone === 'exile') || mine(g, 'flash74', p).some(({ s, x }) => fits67(g, p, s, o, { ...x.f, ctl: null }) && !(x.first && g.castThisTurn(p).some((/** @type {any} */ y) => y !== o && fits67(g, p, s, y, { ...x.f, ctl: null }))));
/** no more spells this turn (Irencrag Feat) @param {any} g @param {any} p */
export const capped74 = (g, p) => p.castCap74?.turn === g.turn && g.castThisTurn(p).length >= p.castCap74.n;
/** the flashback cost of the Visions: less the greatest mana value of a commander @param {any} g @param {any} o */
export function flashback74(g, o) { const p = g.players[o.owner], c = parseCost(o.fx.flashback), n = Math.max(0, ...[...p.battlefield, ...p.command].filter((/** @type {any} */ x) => x.isCommander && x.owner === p.idx).map((/** @type {any} */ x) => x.card.cmc || 0)); return { ...c, generic: Math.max(0, c.generic - n) }; }
/** damage doubled or raised @param {any} g @param {any} src @param {number} idx whose player or permanent is hurt @param {boolean} pl is it the player? @param {boolean} combat @returns {any[]} */
export function dmgOps74(g, src, idx, pl, combat) {
  const out = /** @type {any[]} */ ([]); if (!src?.fx) return out; const c = src.controller;
  if (c != null && g.players[c]?.dblTurn74 === g.turn) out.push({ mul: 2 });
  if (g.rules >= 76 && pl && g.plus76?.turn === g.turn) out.push({ plus: g.plus76.n });
  for (const { s, x } of has(g, 'dbl74')) { const q = x.to ? (x.to === 'chosen' ? s.chosenPl68 : s.enchantsPlayer) : null; if (x.self ? src === s : x.worn ? s.attachedTo === src : x.to ? q === idx && (pl || x.perms) : c === s.controller && fits67(g, g.players[s.controller], s, src, x.f)) out.push({ mul: 2 }); }
  if (!combat && c != null) for (const { s, x } of has(g, 'burn74')) if (s.controller === c && g.opponents(g.players[c]).some((/** @type {any} */ q) => q.idx === idx)) { const n = num(g, g.players[c], s, x.n); if (n > 0) out.push({ plus: n }); }
  return out;
}
/** @param {any} g @param {any} q an opponent of a player who can't let anyone lose (Abyssal Persecutor) */
export const noLose74 = (g, q) => has(g, 'noLose74').some(({ s }) => g.opponents(g.players[s.controller]).includes(q));
/** @param {any} g @param {any} q */
export const noHurt74 = (g, q) => mine(g, 'noHurt74', q).length > 0;
/** @param {any} g @param {any} o */
export const keepAll74 = (g, o) => !g.in74k && (() => { g.in74k = true; try { return has(g, 'keepAll74').some(({ s, x }) => fits67(g, g.players[s.controller], s, o, x.f)); } finally { g.in74k = false; } })();
/** cards that aren't on the battlefield are of a kind too (Biotransference, Conspiracy) @param {any} g @param {any} o @param {string} w */
export function also74(g, o, w) {
  if (g.in74e || onBf(o) || w === 'creature') return false; g.in74e = true;
  try { const c = o.zone === 'stack' ? o.controller : o.owner; return has(g, 'every74').some(({ s, x }) => s.controller === c && (x.w === '§chosen' ? s.chosenType === w : x.w === w) && (!x.spells || o.zone === 'stack') && fits67(g, g.players[c], s, o, { ...x.f, ctl: null })); } finally { g.in74e = false; }
}
const SAID74 = new Map();
/** the actions of a sentence the reader knows @param {string} t @returns {any[]} */
export function said74(t) { let l = SAID74.get(t); if (!l) { const was = setV(74); try { l = (effects67(t) || []).flatMap((/** @type {any} */ e) => e.ops || []); } finally { setV(was); } if (!l.length) throw new Error(`not read: ${t}`); SAID74.set(t, l); } return l; }
/** @param {any} g @param {any} q a player who can't win the game (Abyssal Persecutor) */
export const noWin74 = (g, q) => mine(g, 'noLose74', q).length > 0;
/** casting this player may not do now: from a graveyard (Ashes of the Abhorrent), such a spell (Gaddock Teeg), a second one @param {any} g @param {any} p @param {any} o */
export const noCast74 = (g, p, o) => (['graveyard', 'library', 'exile'].includes(o.zone) && has(g, 'noFrom74').some(({ x }) => x.z.includes(o.zone))) || has(g, 'noCastF74').some(({ s, x }) => fits67(g, p, s, o, { ...x.f, ctl: null })) || (g.castThisTurn(p).length > 0 && has(g, 'oneSpell74').some(({ s }) => s.enchantsPlayer === p.idx));
/** @param {any} g */
export const noLegends74 = g => has(g, 'noLegends74').length > 0;
/** @param {any} g */
export const noUntap74 = g => has(g, 'noUntap74').length > 0;
/** @param {any} g @param {any} p */
export const cycleLess74 = (g, p) => mine(g, 'cycleLess74', p).reduce((n, { x }) => n + x.n, 0);
/** abilities cost more for its controller's opponents (Tithe Taker) @param {any} g @param {any} p @returns {number} */
export const abMore74 = (g, p) => has(g, 'abMore74').filter(({ s }) => g.opponents(g.players[s.controller]).includes(p)).reduce((n, { x }) => n + x.n, 0);
