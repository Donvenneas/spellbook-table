// Plays the words reader71.js adds (rules 71): play70.js asks here for what it does not know itself. Haunt, odd or even,
// attacks turned to another player, level counters.
import { fits67, cond, num, statics67, addCounters67, players67, stat67 } from './play67.js';
import * as P72 from './play72.js';

const onBf = (/** @type {any} */ o) => o?.zone === 'battlefield';
const all = (/** @type {any} */ g) => g.alive().flatMap((/** @type {any} */ q) => q.battlefield);
const has = (/** @type {any} */ g, /** @type {string} */ kind) => statics67(g).filter(({ s, x }) => x.s === kind && !g.abilitiesOff(s));
const tN = (/** @type {any} */ g, /** @type {any} */ v) => (v?.turn === g.turn ? v.n : 0);

/** @param {any} g @param {any} p @param {any} src @param {any} o @param {any} t @param {any} R @returns {boolean} */
export function fits71(g, p, src, o, t, R) {
  void R;
  switch (t.t) {
    case 'parity71': return src?.parity71 != null && Math.abs(stat67(g, o, t.s)) % 2 === src.parity71;
    case 'more71': return !!src && stat67(g, o, t.s) > stat67(g, src, t.s);
    case 'base71': { const b = (/** @type {'power' | 'toughness'} */ k) => o.set50?.[k === 'power' ? 'p' : 't'] ?? (Number(o.card[k]) || 0); return b('power') === t.n || b('toughness') === t.n; }
    case 'myAura71': return g.attachments(o).some((/** @type {any} */ a) => a.fx.type.aura && a.controller === p.idx);
    default: return P72.fits72(g, p, src, o, t, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} w @param {any} R @returns {any[]} */
export function players71(g, p, src, w, R) {
  void src;
  if (w.k === 'notCtl71') { const o = R.it?.[0], c = o && (R.ctl?.get(o.iid) ?? o.controller); return g.order(g.active).filter((/** @type {any} */ q) => !q.lost && q.idx !== c); }
  return P72.players72(g, p, src, w, R);
}
/** @param {any} g @param {any} p @param {any} src @param {any} a @param {any} R @returns {number} */
export function num71(g, p, src, a, R) {
  const opps = () => g.opponents(p);
  switch (a.n) {
    case 'sum71': return num(g, p, src, a.a, R) + num(g, p, src, a.b, R);
    case 'sumPT71': return p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && !(a.other && o === src)).reduce((/** @type {number} */ s, /** @type {any} */ o) => s + Math.max(0, stat67(g, o, a.s)), 0);
    case 'lostOpps71': return opps().reduce((/** @type {number} */ s, /** @type {any} */ q) => s + tN(g, q.lost69), 0);
    case 'lostOppsN71': return opps().filter((/** @type {any} */ q) => tN(g, q.lost69) > 0).length;
    case 'moreHand71': return opps().filter((/** @type {any} */ q) => q.hand.length > p.hand.length).length;
    case 'hitOpps71': return opps().filter((/** @type {any} */ q) => q.combatHit69 === g.turn).length;
    case 'hadCtr71': { const o = R.trig?.o; return o ? Math.max(0, o.lki?.counters ?? o.lastCtr71 ?? 0) : 0; }
    case 'castMv71': return g.castThisTurn(p).filter((/** @type {any} */ o) => o !== src).reduce((/** @type {number} */ s, /** @type {any} */ o) => s + (o.card.cmc || 0), 0);
    default: return P72.num72(g, p, src, a, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} c @param {any} R @param {(no: any) => any} one @returns {boolean} */
export function cond71(g, p, src, c, R, one) {
  void g; void p; void R; void one;
  switch (c.t) {
    case 'foretold71': return (src?.castAlt === 'foretold') !== !!c.no;
    default: return P72.cond72(g, p, src, c, R, one);
  }
}
/** @param {any} g @param {any} w @param {any} s @param {any} q @param {any} info @param {string} ev @param {any} h @returns {any[]} */
export function match71(g, w, s, q, info, ev, h) {
  void g; void q; void ev; void h;
  if (w.ev === 'hauntDie71') return s.zone === 'exile' && s.haunts71 != null && s.haunts71.iid === info.o?.iid && info.to === 'graveyard' ? [{ o: info.o, p: info.ctl }] : [];
  return P72.match72(g, w, s, q, info, ev, h);
}
/** @param {any} g @param {string} ev @param {any} info */
export function marks71(g, ev, info) {
  if (g.rules >= 72) P72.marks72(g, ev, info);
  if (ev === 'youAttack' && (info.os || []).some((/** @type {any} */ o) => o.token) && g.players[info.p]) g.players[info.p].tokAtk71 = g.turn;
  if (ev === 'milled69') for (const o of info.os || []) o.milled71 = g.turn;
  if (ev === 'leaveBf' && info.o) info.o.lastKinds71 = { ...(info.o.counters > 0 ? { '+1/+1': info.o.counters } : {}), ...Object.fromEntries(Object.entries(info.o.named || {}).filter(([, v]) => Number(v) > 0)) };
  if (ev === 'leaveBf' && info.o) info.o.lastCtr71 = Math.max(0, info.o.counters || 0) + Object.values(info.o.named || {}).reduce((/** @type {number} */ s, /** @type {any} */ v) => s + (Number(v) || 0), 0);
}
/** beginning phases added after the main phase (Shadow of the Second Sun) @param {any} g @param {any} p */
export const begins71 = (g, p) => has(g, 'begin71').filter(({ s }) => s.enchantsPlayer === p.idx).length;
/** combat damage to an equipped creature doubled (Inquisitor's Flail) @param {any} g @param {any} o @param {number} n @param {any} src @param {boolean} combat */
export const hurt71 = (g, o, n, src, combat) => (still71(g, src, combat) ? 0 : combat && src && src !== o && src.fx?.type.creature && has(g, 'hurtDbl71').some(({ s }) => s.attachedTo === o) ? n * 2 : n);
/** cards in exile that haunt a creature see it die (702.55c) @param {any} g @param {(s: any, q: any, fx: any) => void} see */
export function exileSee71(g, see) { for (const q of g.alive()) for (const s of q.exile) if (s.haunts71 != null && s.fx?.w67) see(s, q, { w67: s.fx.w67.filter((/** @type {any} */ w) => w.w.ev === 'hauntDie71') }); }

/** @param {any} g @param {any} R @param {any} op @param {any} h the tools of play67.js one67 @returns {Promise<any>} */
export async function one71(g, R, op, h) {
  const { p, src } = R, { S, objs, note, yes, pick } = h;
  switch (op.op) {
    case 'parity71': {
      // (an AI pilot takes the one that hits its opponents harder than itself)
      const score = (/** @type {number} */ k) => all(g).filter((/** @type {any} */ o) => o.fx.type.creature && (o.card.cmc || 0) % 2 === k).reduce((/** @type {number} */ s, /** @type {any} */ o) => s + (o.controller === p.idx ? -1 : 1) * p.agent.value(g, o), 0);
      const i = p.agent.pick67Async ? await p.agent.pick67Async(g, p, src, 'Choose odd or even', ['Even', 'Odd']) : score(1) > score(0) ? 1 : 0;
      src.parity71 = i === 1 ? 1 : 0; g.log(`${g.pn(p)} chooses ${i === 1 ? 'odd' : 'even'} (${S})`, { kind: 'minor' }); return true;
    }
    case 'haunt71': {
      if (src.token || src.spellCopy) return false;
      let t = op.on ? objs(g, R, op.on)[0] : null;
      if (!op.on) [t] = await pick(g, p, all(g).filter((/** @type {any} */ o) => o.fx.type.creature && g.canTarget(p, o, src)), 1, 1, `${S}: choose the creature it haunts`, -1);
      if (!onBf(t)) return false;
      src.haunts71 = null;
      if (op.on) { if (src.zone !== 'graveyard') return false; g.move(src, 'exile'); src.haunts71 = { iid: t.iid }; } else src.exile71 = { iid: t.iid };
      g.log(`${S} haunts ${g.cn(t)}`, { kind: 'minor', rule: '702.55a' }); return true;
    }
    case 'blocked71': { const l = objs(g, R, op.on).filter((/** @type {any} */ o) => onBf(o) && o.attacking != null && !o.blocked); for (const o of l) { o.blocked = true; g.log(`${g.cn(o)} becomes blocked (${S})`, { kind: 'minor', rule: '509.1h' }); } note(g, R, l); return l.length > 0; }
    case 'reaim71': {
      const o = objs(g, R, op.on)[0]; if (!onBf(o) || o.attacking == null) return false;
      const own = g.players[o.controller], l = g.opponents(own).filter((/** @type {any} */ q) => !q.lost); if (l.length < 2) return false;
      const want = p.agent.pick67Async ? l[await p.agent.pick67Async(g, p, src, `Which player does ${o.card.name} attack?`, l.map((/** @type {any} */ q) => q.name))] : o.attacking === p.idx ? l.filter((/** @type {any} */ q) => q !== p).sort((/** @type {any} */ a, /** @type {any} */ b) => b.life - a.life)[0] : null;
      if (!want || want.idx === o.attacking) return false; o.attacking = want.idx; o.attackingObj = null; g.log(`${g.cn(o)} now attacks ${g.pn(want)} (${S})`, { kind: 'minor' }); return true;
    }
    case 'fightMana71': for (const u of p.pool || []) if (u.keepTurn === g.turn) u.fight71 = true; return true;
    case 'subEot71': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) { const add = op.words.filter((/** @type {string} */ w) => !(o.addSub67 || []).includes(w)); o.addSub67 = [...(o.addSub67 || []), ...add]; (g.subs71 ||= []).push({ o, turn: g.turn, add }); } note(g, R, l); return l.length > 0; }
    case 'phaseHold71': {
      const o = objs(g, R, op.on)[0]; if (!onBf(o) || !onBf(src)) return false; const q = g.players[o.controller]; g.phaseOut(q, [o]); const i = q.phasedOut.indexOf(o); if (i < 0) return false;
      const with71 = q.phasedOut.filter((/** @type {any} */ x) => x === o || x.attachedTo === o); q.phasedOut = q.phasedOut.filter((/** @type {any} */ x) => !with71.includes(x)); (g.held71 ||= []).push({ s: src.iid, ts: src.ts, p: q.idx, l: with71, tap: o }); return true;
    }
    case 'tokDbl71': p.tokDbl71 = g.turn; g.log(`${S}: twice as many tokens for ${g.pn(p)} this turn`, { kind: 'minor' }); return true;
    default: void yes; return P72.one72(g, R, op, h);
  }
}

// ---------- rules other modules ask about
/** kept up to date whenever the state is checked @param {any} g */
export function state71(g) {
  if (g.rules >= 72) P72.state72(g);
  // (asked after every change: one look at the statics, and nothing more when none of them is one of these)
  const kinds = new Set(); for (const { x } of statics67(g)) kinds.add(x.s);
  if (kinds.has('exPlay71')) for (const { s, x } of has(g, 'exPlay71')) if (g.active === s.controller && cond(g, g.players[s.controller], s, x.c)) for (const q of g.players) for (const o of q.exile) if (o.with67 === s.iid && !(o.mayPlay?.until >= g.turn)) o.mayPlay = { p: s.controller, until: g.turn };
  if (kinds.has('lifeFix71') || g.players.some((/** @type {any} */ q) => q.lifeFix71)) for (const q of g.players) { const on = has(g, 'lifeFix71').some(({ s }) => s.controller === q.idx); if (on && !q.lifeLock) { q.lifeLock = true; q.lifeFix71 = true; } else if (!on && q.lifeFix71) { q.lifeFix71 = false; q.lifeLock = false; } else if (!on) q.lifeFix71 = false; }
  if (g.subs71?.length) g.subs71 = g.subs71.filter((/** @type {any} */ x) => { if (x.turn === g.turn) return true; x.o.addSub67 = (x.o.addSub67 || []).filter((/** @type {string} */ w) => !x.add.includes(w)); return false; });
  if (g.held71?.length) g.held71 = g.held71.filter((/** @type {any} */ h) => { const s = g.objects.get(h.s); if (onBf(s) && s.ts === h.ts) return true; const q = g.players[h.p]; if (q.lost) return false; const keep = q.phasedOut; q.phasedOut = h.l; g.phaseIn(q); q.phasedOut = [...keep, ...q.phasedOut]; if (onBf(h.tap)) h.tap.tapped = true; g.tsN++; return false; });
  for (const q of g.players) if (q.exile.length) for (const o of q.exile) if (o.ney71 != null && g.players[o.ney71].tokAtk71 === g.turn && !(o.mayPlay?.until >= g.turn)) o.mayPlay = { p: o.ney71, until: g.turn };
  for (const q of g.players) for (const o of [...q.graveyard]) if (o.exile71) { const t = o.exile71; o.exile71 = null; g.move(o, 'exile'); o.haunts71 = t; }
  if (kinds.has('skin71') || g.skinned71) { g.skinned71 = kinds.has('skin71'); for (const o of all(g)) { const l = statics67(g).filter(({ s, x }) => x.s === 'skin71' && s.attachedTo === o && !g.abilitiesOff(s)), k = l.at(-1); if (k) { if (o.skin71?.iid !== k.s.iid) { o.skin71 = { iid: k.s.iid, was: o.set50, col: o.color70 }; o.set50 = { p: k.x.p, t: k.x.t, ts: k.s.ts }; o.color70 = { turn: Infinity, c: [k.x.color] }; o.addSub67 = [...(o.addSub67 || []), k.x.sub]; g._st67 = null; g.again76 = true; } } else if (o.skin71) { o.set50 = o.skin71.was; o.color70 = o.skin71.col; o.addSub67 = (o.addSub67 || []).slice(0, -1); o.skin71 = null; g._st67 = null; g.again76 = true; } } }
  if (kinds.has('allPw71')) for (const { s } of has(g, 'allPw71')) {
    const own = s.pwOwn71 || (s.pwOwn71 = s.fx.pw), more = all(g).filter((/** @type {any} */ o) => o !== s && o.fx.type.planeswalker && !(o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'allPw71')).flatMap((/** @type {any} */ o) => o.fx.pw || []), key = more.map((/** @type {any} */ a) => a.text).join('|');
    if (s.pwKey71 !== key) { s.pwKey71 = key; s.fx = { ...s.fx, pw: [...own, ...more] }; }
  }
}
/** "can only attack alone": with others declared it stays home @param {any} g @param {any[]} decl */
export const alone71 = (g, decl) => (decl.length < 2 ? decl : decl.filter(d => !(d.o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'onlyAlone71') || g.abilitiesOff(d.o)));
/** may o not attack this player? @param {any} g @param {any} o @param {number} target */
export function ban71(g, o, target) {
  const t = g.players[target]; if (!t) return false;
  if (has(g, 'noAtYou71').some(({ s, x }) => s.controller === target && fits67(g, g.players[s.controller], s, o, { ...x.f, ctl: null }) && (g.rules < 78 || !x.cond || cond(g, g.players[s.controller], s, x.cond)))) return true;
  const q = g.players[o.controller]; return (q?.noAt71 || []).some((/** @type {any} */ b) => b.by === target && b.turn === (q.turnsTaken67 || 0));
}
/** "Only land creatures can attack during that combat phase" @param {any} g @param {any} o */
export const land71 = (g, o) => g.landFight71 === g.turn && !o.fx.type.land;
/** tokens of the turn doubled (Kaya, Geist Hunter) @param {any} g @param {any} p @param {number} n */
export const tokens71 = (g, p, n) => (p.tokDbl71 === g.turn ? n * 2 : n);
/** counters a player can't get (Solemnity) @param {any} g */
export const noPlayerCtr71 = g => has(g, 'noPCtr71').length > 0;
/** a draw with no cards left (Out of the Tombs): creature cards return instead @param {any} g @param {any} p @param {number} n @returns {number} cards still drawn */
export function empty71(g, p, n) {
  if (n <= p.library.length || g.tomb71) return n; const h = has(g, 'tombs71').find(({ s }) => s.controller === p.idx); if (!h) return n;
  const left = p.library.length; g.tomb71 = true;
  try { for (let k = n - left; k > 0; k--) { const o = p.graveyard.filter((/** @type {any} */ x) => x.fx.type.creature).sort((/** @type {any} */ a, /** @type {any} */ b) => p.agent.value(g, b) - p.agent.value(g, a))[0]; if (!o) { g.log(`${g.cn(h.s)}: no creature card to return`, { kind: 'minor' }); return Math.max(n, left + 1); } g.move(o, 'battlefield', { under: p.idx }); if (onBf(o)) g.trigger(o, 'etb'); g.log(`${g.cn(h.s)} returns ${g.cn(o)} instead of a draw`, { kind: 'minor', rule: '614.1a' }); } } finally { g.tomb71 = false; }
  return left;
}
void cond; void addCounters67; void players67;
/** lands enter tapped this turn (Nahiri's Lithoforming) @param {any} g @param {any} o */
export const tapIn71 = (g, o) => !!o.fx.type.land && g.players[o.controller]?.landsTapped71 === g.turn;
/** a creature that wasn't cast is exiled instead (Containment Priest) @param {any} g @param {any} o */
export const notCast71 = (g, o) => !o.token && o.zone !== 'stack' && o.zone !== 'battlefield' && o.zone !== 'phased' && !!o.fx.type.creature && !o.faceDown && has(g, 'priest71').length > 0;
/** split second from a permanent (Samut) @param {any} g @param {any} item */
export const split71 = (g, item) => !!(item.o.fx.type.instant || item.o.fx.type.sorcery) && has(g, 'split71').some(({ s }) => s.controller === item.p?.idx);
/** a creature that deals no combat damage this turn (Moonmist) @param {any} g @param {any} src @param {boolean} combat */
export const still71 = (g, src, combat) => !!combat && src?.noCombatDmg71 === g.turn && !g.noPrevent();
/** a card its owner can't cast by name for now (Reflector Mage) @param {any} g @param {any} p @param {any} o */
export const named71 = (g, p, o) => !!g.noName71?.some((/** @type {any} */ x) => x.p === p.idx && x.name === o.card.name && !g.players[x.by].lost && (g.players[x.by].turnsTaken67 || 0) < x.n);
/** mana kept only until combat ends (Fire Lord Ozai) @param {any} g @param {string} ph */
export function phase71(g, ph) { if (ph !== 'combat' && ph !== 'begCombat') for (const p of g.players) if (p.pool?.some((/** @type {any} */ u) => u.fight71)) p.pool = p.pool.filter((/** @type {any} */ u) => !u.fight71); }
