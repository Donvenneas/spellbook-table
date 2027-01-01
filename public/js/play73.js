// Plays the words reader73.js adds (rules 73): play72.js asks here for what it does not know itself. Turns played for another
// player, ward with any price, keywords given to cards in a hand or graveyard, tokens replaced by others, untap limits.
import { fits67, cond, num, statics67, addCounters67 } from './play67.js';
import { Agent } from './ai.js';
import { parseCost } from './basics.js';
import { bend69 } from './play69.js';
import * as P74 from './play74.js';
import * as P75 from './play75.js';
import { draw78 } from './play78.js';

const onBf = (/** @type {any} */ o) => o?.zone === 'battlefield';
const all = (/** @type {any} */ g) => g.alive().flatMap((/** @type {any} */ q) => q.battlefield);
const has = (/** @type {any} */ g, /** @type {string} */ kind) => statics67(g).filter(({ s, x }) => x.s === kind && !g.abilitiesOff(s) && (!x.cond || cond(g, g.players[s.controller], s, x.cond)));
const mine = (/** @type {any} */ g, /** @type {string} */ kind, /** @type {any} */ p) => has(g, kind).filter(({ s }) => s.controller === p.idx);
const ctrs = (/** @type {any} */ o) => Math.abs(o.counters || 0) + (o.timeCounters || 0) + Object.values(o.named || {}).reduce((/** @type {number} */ s, /** @type {any} */ v) => s + Math.max(0, Number(v) || 0), 0);

/** @param {any} g @param {any} p @param {any} src @param {any} o @param {any} t @param {any} R @returns {boolean} */
export function fits73(g, p, src, o, t, R) {
  void p; void src; void R;
  switch (t.t) {
    case 'flashHaste73': return o.fx.kw.has('flash') || o.fx.kw.has('haste') || (onBf(o) && (g.has(o, 'haste') || g.has(o, 'flash'))) || !!o.lki?.kw?.has?.('haste');
    case 'notOwn73': return o.owner !== o.controller;
    case 'milled73': return o.milled71 === g.turn;
    default: return P74.fits74(g, p, src, o, t, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} a @param {any} R @returns {number} */
export function num73(g, p, src, a, R) {
  switch (a.n) {
    case 'hurtN73': return src?.hurtN73?.turn === g.turn ? src.hurtN73.n : 0;
    case 'less73': return a.a - num(g, p, src, a.b, R);
    case 'topLife73': return Math.max(...g.alive().map((/** @type {any} */ q) => q.life));
    case 'desc73': return p.desc73?.turn === g.turn ? p.desc73.n : 0;
    case 'lostPl73': return g.players.filter((/** @type {any} */ q) => q.lostLifeTurn === g.turn).length;
    case 'chosenGy73': return g.players[src?.chosenPl68 ?? -1]?.graveyard.length || 0;
    case 'myDead73': return (p.dead73?.turn === g.turn ? p.dead73.l : []).filter((/** @type {any} */ o) => fits67(g, p, src, o, { ...a.f, ctl: null }, R)).length;
    default: return P74.num74(g, p, src, a, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} c @param {any} R @param {(no: any) => any} one @returns {boolean} */
export function cond73(g, p, src, c, R, one) {
  void one;
  switch (c.t) {
    case 'devo73': { const n = devo73(g, p, c.cs); return c.op === '<' ? n < c.n : n >= c.n; }
    case 'among73': return all(g).filter((/** @type {any} */ o) => fits67(g, p, src, o, c.f, R)).reduce((/** @type {number} */ s, /** @type {any} */ o) => s + (c.kind === 'loyalty' ? o.loyalty || 0 : c.kind === 'lore' ? o.lore || o.named?.lore || 0 : o.named?.[c.kind] || 0), 0) >= c.n;
    case 'worn73': return g.attachments(src).filter((/** @type {any} */ x) => x.fx.subtypes.includes(c.w) || x.fx.type[c.w]).length >= c.n;
    case 'gyCre73': return g.players.reduce((/** @type {number} */ s, /** @type {any} */ q) => s + q.graveyard.filter((/** @type {any} */ o) => o.fx.type.creature).length, 0) >= c.n;
    case 'extra73': return g.extraNow73 === g.turn;
    case 'oppSearch73': return g.opponents(p).some((/** @type {any} */ q) => q.searched73 === g.turn);
    case 'lastEnter73': return (p.entered73?.turn === g.turn - 1 ? p.entered73.l : p.entered73?.last === g.turn - 1 ? p.entered73.prev : []).some((/** @type {number} */ i) => i !== src?.iid);
    case 'evenCtr73': return (ctrs(src) % 2 === 1) === !!c.odd;
    case 'firstSpell73': return (p.casts73 || 0) <= (src?.zone === 'stack' ? 1 : 0);
    case 'oneAim73': { const o = R?.trig?.o, it = [...g.stack].reverse().find((/** @type {any} */ x) => x.o === o && !x.ability); if (!it) return false; const l = (it.targets || []).filter((/** @type {any} */ t) => t && !t.none); return l.length > 0 && l.every((/** @type {any} */ t) => t.obj && t.obj === l[0].obj) && !!l[0].obj?.fx.type.creature && l[0].obj !== src; }
    case 'attAndMore73': { const l = R?.trig?.os || []; return l.length > 1 && l.includes(src?.attachedTo); }
    case 'firstTap73': { const o = R?.trig?.o; return !!o && o.taps73?.turn === g.turn && o.taps73.n === 1 && (!c.mine || g.active === p.idx); }
    default: return P74.cond74(g, p, src, c, R, one);
  }
}
/** @param {any} g @param {any} w @param {any} s @param {any} q @param {any} info @param {string} ev @param {any} h @returns {any[]} */
export function match73(g, w, s, q, info, ev, h) { void g; void s; void ev; return w.ev === 'paid73' ? (info.p === q.idx ? h.T() : []) : P74.match74(g, w, s, q, info, ev, h); }
/** @param {any} g @param {string} ev @param {any} info */
export function marks73(g, ev, info) {
  if (g.rules >= 74) P74.marks74(g, ev, info);
  const o = info.o, bump = (/** @type {any} */ v, /** @type {any} */ x) => ({ turn: g.turn, l: [...(v?.turn === g.turn ? v.l : []), x] });
  if (ev === 'damaged' && o && info.src50?.controller != null && g.isA(info.src50, 'spider')) o.hit73 = bump(o.hit73, info.src50.controller);
  if (ev === 'damaged' && o) o.hurtN73 = { turn: g.turn, n: (o.hurtN73?.turn === g.turn ? o.hurtN73.n : 0) + info.n };
  if (ev === 'tapped' && o) o.taps73 = { turn: g.turn, n: (o.taps73?.turn === g.turn ? o.taps73.n : 0) + 1 };
  if (ev === 'search' && g.players[info.p]) g.players[info.p].searched73 = g.turn;
  if (ev === 'enter' && o?.fx.type.creature) { const q = g.players[o.controller], v = q.entered73; q.entered73 = { ...bump(v, o.iid), prev: v?.turn === g.turn ? v.prev : v?.l || [], last: v?.turn === g.turn ? v.last : v?.turn }; }
  if (ev === 'anyCast' && o) { const q = g.players[info.p]; if (q) { q.casts73 = (q.casts73 || 0) + 1; if (q.nextFlash73?.turn === g.turn && fits67(g, q, o, o, q.nextFlash73.f)) q.nextFlash73 = null; } }
  if (ev === 'leaveBf' && o?.fx.type.creature && info.to === 'exile') g.exCre73 = bump(g.exCre73, info.ctl);
  if (ev === 'leaveBf' && o && info.to === 'graveyard') o.diedT73 = g.turn;
  if ((ev === 'toGy' || (ev === 'leaveBf' && info.to === 'graveyard')) && o?.fx.type.creature && !o.token) g.players[o.owner].gyCre73 = g.turn;
  if (ev === 'leaveBf' && o?.fx.type.creature) {
    if (info.to === 'graveyard') g.diedThisTurn73 = { turn: g.turn, n: (g.diedThisTurn73?.turn === g.turn ? g.diedThisTurn73.n : 0) + 1 };
    const q = g.players[info.ctl]; if (q && info.to === 'graveyard') q.dead73 = bump(q.dead73, o);
    // "instead exile that card and create a 2/2 black Zombie", "… and put a hit counter on it"
    if (info.to === 'exile' && o.diedEx72 === g.turn && !o.then73) for (const { s, x } of has(g, 'dieExile')) if (x.then73 && g.opponents(g.players[s.controller]).some((/** @type {any} */ y) => y.idx === info.ctl) && !(o.token && x.on?.f?.alts?.[0]?.includes('nontoken'))) {
      if (x.then73.ctr) { if (!o.token) (o.named ||= {})[x.then73.ctr] = 1; } else g.queue.push({ o: s, effects: x.then73.e, label: 'exiled instead of dying', p: g.players[s.controller], trig: { o, p: info.ctl } });
      break;
    }
  }
}
/** life paid as a cost (Font of Agonies) @param {any} g @param {any} p @param {number} n */
export function paid73(g, p, n) { if (g.rules >= 73 && n > 0) g.fire('paid73', { p: p.idx, n }); }

/** @param {any} g @param {any} R @param {any} op @param {any} h the tools of play67.js one67 @returns {Promise<any>} */
export async function one73(g, R, op, h) {
  const { p, src } = R, { S, objs, note, who } = h;
  switch (op.op) {
    case 'puppet73': { let any = false; for (const q of who()) { q.control73 = { by: p.idx, src: src.card.name }; any = true; g.log(`${g.pn(p)} will control ${g.pn(q)} during their next turn (${S})`, { kind: 'politics', p: p.idx, rule: '722.1' }); } return any; }
    case 'abund73': src.pick73 = op.pick; g.log(`${S}: ${op.pick}`, { kind: 'minor' }); return true;
    case 'piles73': return piles73(g, R, h.N(op.n), op.by === 'you', op.to, S);
    case 'exileAll73': g.exAll73 = [...(g.exAll73 || []).filter((/** @type {any} */ x) => x.turn === g.turn), { turn: g.turn, by: op.opp ? p.idx : null }]; return true;
    case 'safe73': p.safe73 = (p.turnsTaken67 || 0) + (g.active === p.idx ? 1 : 1); g.log(`${S}: no damage to ${g.pn(p)} until their next turn`, { kind: 'minor' }); return true;
    case 'third73': for (const q of who()) { const n = Math.ceil(Math.max(0, q.life) / 3); if (n) h.life(g, q, -n); } return true;
    case 'puppetTurn73': for (const q of g.players) if (q.control73?.by === p.idx) q.control73.extra = true; return true;
    case 'hues73': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) o.color70 = { turn: g.turn, c: ['W', 'U', 'B', 'R', 'G'] }; note(g, R, l); return l.length > 0; }
    case 'basics73': p.basics73 = g.turn; for (const o of p.battlefield) if (o.fx.type.land) { const m = o.fx.mana; o.fx = { ...o.fx, subtypes: [...new Set([...o.fx.subtypes, 'plains', 'island', 'swamp', 'mountain', 'forest'])], mana: m ? { ...m, colors: ['W', 'U', 'B', 'R', 'G'] } : { amount: 1, colors: ['W', 'U', 'B', 'R', 'G'], sac: false } }; o.crewed = true; } g._st67 = null; g.log(`${S}: ${g.pn(p)}'s lands have every basic land type this turn`, { kind: 'minor' }); return true;
    case 'nextFlash73': p.nextFlash73 = { turn: g.turn, f: op.chosen && src.chosenType ? { ...op.f, alts: [[src.chosenType, 'spell']] } : op.f }; return true;
    default: return P74.one74(g, R, op, h);
  }
}

// ---------- turns played for another player (722)
/** q's turn, with the choices made by the player who controls it. The controller answers at this screen; an AI pilot (and a
 * friend's page, which can't show another hand) plays it so that it helps the controller @param {any} g @param {any} q @param {() => Promise<any>} turn */
export async function controlled73(g, q, turn) {
  const c = q.control73, by = g.players[c.by]; q.control73 = null;
  if (!by || by.lost) return turn();
  const was = q.agent, own = by.agent.asSeat73?.(g, q) || puppet(g, by, q);
  g.log(`${g.pn(by)} controls ${g.pn(q)} this turn (${c.src})`, { kind: 'politics', p: by.idx, rule: '722.1' });
  q.agent = own; q.played73 = by.idx;
  try {
    await turn();
    if (c.extra && !q.lost && !g.over) await g.doEffect(q, q.battlefield[0] || by.battlefield[0] || { card: { name: c.src }, fx: { type: {} }, controller: q.idx }, { k: 'extraTurn' }, { targets: [] }, 0);
  } finally { if (q.agent === own) q.agent = was; own.endSeat73?.(); q.played73 = null; }
}
/** an AI pilot that plays q's turn for its controller: no help for q, its removal on its own creatures, its creatures at the
 * controller's other opponents, its best cards discarded @param {any} g @param {any} by @param {any} q @returns {any} */
function puppet(g, by, q) {
  const a = /** @type {any} */ (new Agent('balanced')), v = (/** @type {any} */ o) => a.value(g, o);
  a.puppet73 = by.idx;
  a.keepHand = () => true;
  a.mainPhase = async (/** @type {any} */ g2, /** @type {any} */ p, /** @type {string} */ phase) => {
    if (phase !== 'main1') return;
    // (lands stay in hand; spells that hurt a creature or player are aimed at q's own side)
    for (let guard = 0; guard < 6 && !g2.over && !p.lost; guard++) {
      const l = p.hand.filter((/** @type {any} */ o) => (o.fx.type.instant || o.fx.type.sorcery) && !o.fx.modes && hurts(o) && g2.canCast(p, o)); let done = false;
      for (const o of l) {
        const effs = o.fx.spell, targets = effs.map((/** @type {any} */ e) => ownTarget(g2, by, p, e, o)); if (targets.some((/** @type {any} */ t, /** @type {number} */ i) => t === false && i >= 0)) continue;
        if (await g2.cast(p, o, { targets: targets.map((/** @type {any} */ t) => t || null) })) { done = true; break; }
      }
      if (!done) break;
    }
  };
  a.declareAttackers = () => {
    const ready = q.battlefield.filter((/** @type {any} */ o) => g.canAttack(o)), foes = g.opponents(q).filter((/** @type {any} */ x) => x !== by && !x.lost).sort((/** @type {any} */ x, /** @type {any} */ y) => y.life - x.life);
    if (foes.length) return ready.map((/** @type {any} */ o) => ({ o, target: foes[0].idx }));
    // (two players: only what dies to a blocker without killing it)
    const walls = by.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && !o.tapped);
    return ready.filter((/** @type {any} */ o) => walls.some((/** @type {any} */ w) => g.canBlock(w, o) && g.power(w) >= g.toughness(o) && g.power(o) < g.toughness(w))).slice(0, walls.length).map((/** @type {any} */ o) => ({ o, target: by.idx }));
  };
  a.chooseDiscard = (/** @type {any} */ g2, /** @type {any} */ p, /** @type {number} */ n) => [...p.hand].sort((x, y) => v(y) - v(x)).slice(0, n);
  a.pickSacrifice = (/** @type {any} */ g2, /** @type {any} */ p) => [...p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature)].sort((x, y) => v(y) - v(x))[0];
  a.respondAt = () => null; a.respond = () => null; a.combatResponse = () => null; a.endOfTurn = async () => {}; a.proposeDeal = () => null; a.ninjutsu = () => null; a.crewPlan = () => null; a.readyCombos = () => [];
  return a;
}
const HURT = /"k":"(?:damage|remove|shrink|minus|bounce|edict)"|"op":"(?:damage|destroy|exile)"/;
const hurts = (/** @type {any} */ o) => HURT.test(JSON.stringify(o.fx.spell)) && !/"k":"(?:draw|tutor)"/.test(JSON.stringify(o.fx.spell));
/** a target on q's own side: null when the effect has none, false when there is no such target @param {any} g @param {any} by @param {any} p @param {any} e @param {any} src */
function ownTarget(g, by, p, e, src) {
  const t = by.agent.chooseTarget ? Agent.prototype.chooseTarget.call(new Agent('balanced'), g, { ...by, agent: by.agent, idx: by.idx }, e, src) : null;
  if (!t || t.none) return e.k === 'aim67' || /target/.test(String(e.to || e.on || '')) || e.k === 'remove' ? false : null;
  if (t.obj) return t.obj.controller === p.idx && g.canTarget(p, t.obj, src) ? t : ((l) => (l.length ? { obj: l[0] } : false))(p.battlefield.filter((/** @type {any} */ o) => !!o.fx.type.creature === !!t.obj.fx.type.creature && g.canTarget(p, o, src)).sort((/** @type {any} */ x, /** @type {any} */ y) => by.agent.value(g, y) - by.agent.value(g, x)));
  if (t.player != null) return { player: p.idx };
  return false;
}

// ---------- keywords given to cards in a hand or graveyard
const KEEP73 = new Set(['hand', 'graveyard']);
/** @param {any} g kept up to date whenever the state is checked, and just before a drawn card is looked at */
export function cards73(g) {
  const l = has(g, 'card73'); if (!l.length && !g.given73?.size) return;
  const seen = new Set();
  for (const p of g.players) for (const z of g.rules >= 75 ? ['hand', 'graveyard', 'command'] : ['hand', 'graveyard']) {
    const my = l.filter(({ s, x }) => s.controller === p.idx && x.z === z); if (!my.length) continue;
    for (const o of p[z]) {
      const w = o.w73, base = w && o.fx === w.made ? w.base : o.fx, fit = my.filter(({ s, x }) => { const f = o.fx; o.fx = base; try { return base[x.kw73] == null && fits67(g, p, s, o, { ...x.f, ctl: null }); } finally { o.fx = f; } });
      if (!fit.length) continue; const key = fit.map(({ s, x }) => `${s.iid}:${x.kw73}:${x.cost}`).join('|'); seen.add(o);
      if (w && o.fx === w.made && w.key === key) continue;
      const made = { ...base, kw: new Set(base.kw) }; let any = false; for (const { x } of fit) { const c = costOf73(o, x); if (c == null) continue; if (g.rules >= 75 && P75.gift75(made, x.kw73, c)) { made.kw.add(x.kw73); any = true; continue; } made[x.kw73] = x.kw73 === 'cycling' ? { cost: c, land: null } : x.kw73 === 'escape' ? { cost: c, n: x.n || 0 } : x.kw73 === 'dredge' ? Number(x.cost) || 0 : c; made.kw.add(x.kw73); any = true; }
      if (!any) continue; o.fx = made; o.w73 = { base, made, key }; (g.given73 ||= new Set()).add(o);
    }
  }
  if (g.given73) for (const o of [...g.given73]) if (!seen.has(o) && o.zone !== 'stack') { if (o.w73 && o.fx === o.w73.made) o.fx = o.w73.base; o.w73 = null; g.given73.delete(o); }
  void KEEP73;
}
/** @param {any} o @param {any} x @returns {string | null} */
function costOf73(o, x) {
  if (x.cost === 'mv') return `{${o.card.cmc || 0}}`; if (x.cost !== 'own') return x.cost; if (!o.card.manaCost) return null; if (!x.less) return o.card.manaCost;
  let left = x.less === 'cmd75' ? Object.values(o.game?.players[o.owner]?.castCount || {}).reduce((/** @type {number} */ n, /** @type {any} */ v) => n + (Number(v) || 0), 0) : x.less; const t = String(o.card.manaCost).replace(/\{(\d+)\}/, (_, n) => { const k = Math.max(0, +n - left); left = 0; return k ? `{${k}}` : ''; }); return t || '{0}';
}

// ---------- tokens
/** tokens about to be made: others instead, more beside them, or copies @param {any} g @param {any} p @param {any[]} groups @param {any} src @returns {Promise<any[]>} */
export async function tokens73(g, p, groups, src) {
  let l = groups.map(x => ({ ...x })); const total = () => l.reduce((s, x) => s + Math.max(0, x.n), 0); if (!total()) return l;
  for (const { s, x } of mine(g, 'swapTok73', p)) { const isC = (/** @type {any} */ y) => ['creature', 'squirrel', 'thopter'].includes(y.kind), hit = l.filter(y => (x.of === 'creature' ? isC(y) : !isC(y) || y.kind === 'thopter' || /artifact/.test(y.spec?.desc || '')) && !(y.spec && y.spec === x.spec)); const n = hit.reduce((a, y) => a + y.n, 0); if (n) { l = [...l.filter(y => !hit.includes(y)), { kind: 'creature', n, spec: x.spec }]; g.log(`${g.cn(s)}: ${n} ${x.spec.p}/${x.spec.t} tokens instead`, { kind: 'minor', rule: '614.1a' }); } }
  // (the first tokens of a turn, as copies or as others)
  if (!g.noFirst73) for (const { s, x } of mine(g, 'first73', p)) {
    if (s.first73 === g.turn || (x.mine && g.active !== p.idx)) continue; s.first73 = g.turn;
    if (x.specs) { const i = p.agent.pick67Async ? await p.agent.pick67Async(g, p, s, 'Which tokens?', ['As they are', ...x.specs.map((/** @type {any} */ y) => y.desc)]) : 1 + x.specs.length - 1, sp = x.specs[i - 1]; s.first73 = null; if (sp) l = [{ kind: 'creature', n: total(), spec: sp }]; break; }
    const pool = x.of === 'att' ? [s.attachedTo].filter(onBf) : all(g).filter((/** @type {any} */ o) => o.fx.type.creature && o !== s), best = pool.sort((/** @type {any} */ a, /** @type {any} */ b) => p.agent.value(g, b) - p.agent.value(g, a))[0]; if (!best) continue;
    const one = l[0].spec ? (l[0].spec.p || 0) + (l[0].spec.t || 0) : 1.5; if (p.agent.confirm67Async ? !await p.agent.confirm67Async(g, p, s, `create copies of ${best.card.name} instead`) : p.agent.value(g, best) < one) continue;
    let m = best; if (x.of !== 'att' && p.agent.chooseCardsAsync) m = (await p.agent.chooseCardsAsync(g, p, pool, 1, `${g.cn(s)}: copies of which creature?`))?.[0] || best;
    const n = Math.min(40, total()); g.noFirst73 = true; try { for (let k = 0; k < n; k++) { const c = g.createCopy(p, m, false); if (c) g.trigger(c, 'etb'); } } finally { g.noFirst73 = false; }
    g.log(`${g.cn(s)}: ${n} cop${n === 1 ? 'y' : 'ies'} of ${g.cn(m)} instead`, { kind: 'minor', rule: '614.1a' }); return [];
  }
  if (!g.noPlus73) for (const { s, x } of mine(g, 'plusTok73', p)) {
    if (x.of74 && !l.some(y => y.kind === x.of74 && y.n > 0)) continue; l.push(x.kind ? { kind: x.kind, n: 1 } : { kind: 'creature', n: 1, spec: x.spec }); g.log(`${g.cn(s)}: one token more`, { kind: 'minor', rule: '614.1a' }); }
  void src; return l;
}

// ---------- rules other modules ask about
/** kept up to date whenever the state is checked @param {any} g */
export function state73(g) {
  if (g.rules >= 74) P74.state74(g);
  cards73(g);
  // (Valki, Battle at the Helvault: back when the permanent that exiled it is gone)
  if (g.valki73?.length) for (const v of [...g.valki73]) { const s = g.objects.get(v.by); if (onBf(s) && s.ts === v.ts) continue; g.valki73.splice(g.valki73.indexOf(v), 1); const o = g.objects.get(v.iid); if (o?.zone !== 'exile') continue; if (v.bf) { g.move(o, 'battlefield', { under: o.owner }); if (onBf(o)) g.trigger(o, 'etb'); } else g.move(o, 'hand'); }
}
/** @param {any} g @param {any} o @param {string} kind a static of the permanent itself */
export const any73 = (g, o, kind) => !g.abilitiesOff(o) && (o.fx.st67 || []).some((/** @type {any} */ x) => x.s === kind);
/** Cemetery Prowler: {1} less for each card type shared with the cards it exiled @param {any} g @param {any} p @param {any} o @returns {number} */
export const prowler73 = (g, p, o) => mine(g, 'prowler73', p).reduce((n, { s }) => { const l = g.players.flatMap((/** @type {any} */ q) => q.exile).filter((/** @type {any} */ x) => x.with67 === s.iid); return n + (s === o ? 0 : ['artifact', 'battle', 'creature', 'enchantment', 'instant', 'land', 'planeswalker', 'sorcery'].filter(k => o.fx.type[k] && l.some((/** @type {any} */ x) => x.fx.type[k])).length); }, 0);
/** Watchful Radstag: a copy each time it evolves @param {any} g @param {any} e */
export function evolved73(g, e) { if (any73(g, e, 'evolveCopy73')) g.queue.push({ o: e, effects: [{ k: 'do67', since: 67, ops: [{ op: 'own', w: { k: 'you' }, id: 'radstag' }], text: 'create a token copy of it' }], label: 'evolved', p: g.players[e.controller] }); }
/** attacks declared: War's Toll, Chaos Dragon, and who was attacked by an Assassin @param {any} g @param {any[]} decl @param {any} p */
export function attacks73(g, decl, p) {
  decl = decl.filter(d => !(d.o.noAt73?.turn === g.turn && d.o.noAt73.l.includes(d.target)));
  if (decl.length && has(g, 'warToll73').some(({ s }) => g.opponents(g.players[s.controller]).includes(p))) for (const o of p.battlefield) if (o.fx.type.creature && !decl.some(d => d.o === o) && g.canAttack(o)) decl.push({ o, target: decl[0].target });
  for (const d of decl) if (g.isA(d.o, 'assassin') && g.players[d.target]) (g.players[d.target].asn73 = g.players[d.target].asn73?.turn === g.turn ? g.players[d.target].asn73 : { turn: g.turn, by: [] }).by.push(p.idx);
  return decl;
}
/** can the price be paid? src: what isn't part of it @param {any} g @param {any} p who pays @param {any} o whose words these are @param {any} w @param {any} [src] @returns {any[] | null} what it can be paid with */
function wayTo73(g, p, o, w, src) {
  const f = (/** @type {any[]} */ l) => l.filter(x => x !== o && x !== src && (!w.f || fits67(g, p, o, x, { ...w.f, ctl: null }))), enough = (/** @type {any[]} */ l) => (l.length >= w.n ? l : null);
  switch (w.k) {
    case 'sac': return enough(f(p.battlefield).filter(x => !keep73(g, x)));
    case 'back': return enough(f(p.battlefield));
    case 'discard': case 'reveal': return enough(f(p.hand));
    case 'blight': return ((l) => (l.length ? l : null))(p.battlefield.filter((/** @type {any} */ x) => x.fx.type.creature));
    case 'evidence': return p.graveyard.filter((/** @type {any} */ x) => x !== src).reduce((/** @type {number} */ s, /** @type {any} */ x) => s + (x.card.cmc || 0), 0) >= w.n ? [] : null;
    case 'bend': return g.planPayment(p, { generic: w.n, pips: [], x: 0 }, 0, null, null, bend69(p, o)) ? [] : null;
    case 'poison': return (p.poison || 0) + w.n < 10 ? [] : null;
    case 'life': return p.life > w.n + (p.agent.human ? 0 : 5) && !p.noPayLife72 ? [] : null;
    case 'lifePower': return p.life > Math.max(0, g.power(o)) + (p.agent.human ? 0 : 5) && !p.noPayLife72 ? [] : null;
    default: return null;
  }
}
const least73 = (/** @type {any} */ g, /** @type {any} */ p, /** @type {any[]} */ l) => [...l].sort((a, b) => p.agent.value(g, a) - p.agent.value(g, b) || a.iid - b.iid);
/** pays it with the permanents or cards chosen @param {any} g @param {any} p @param {any} o @param {any} w @param {any[]} l @param {any} [src] */
function settle73(g, p, o, w, l, src) {
  const lose = (/** @type {number} */ n) => { if (!n) return; p.life -= n; g.emit('life', { p: p.idx, d: -n }); paid73(g, p, n); };
  switch (w.k) {
    case 'sac': for (const x of l) g.sacrifice(p, x, ` for ${g.cn(o)}`); break;
    case 'back': for (const x of l) g.move(x, 'hand'); break;
    case 'discard': g.discard(p, l, g.cn(o)); break;
    case 'reveal': g.log(`${g.pn(p)} reveals ${g.cn(l[0])}`, { kind: 'minor' }); break;
    case 'blight': addCounters67(g, l[0], '-1/-1', w.n, p); break;
    case 'evidence': { let n = 0; for (const x of least73(g, p, p.graveyard.filter((/** @type {any} */ y) => y !== src && y.card.cmc > 0))) { if (n >= w.n) break; n += x.card.cmc; g.move(x, 'exile'); } break; }
    case 'bend': g.commitPayment(p, g.planPayment(p, { generic: w.n, pips: [], x: 0 }, 0, null, null, bend69(p, o))); break;
    case 'poison': p.poison = (p.poison || 0) + w.n; break;
    case 'life': lose(w.n); break;
    case 'lifePower': lose(Math.max(0, g.power(o))); break;
  }
}
const many73 = (/** @type {any} */ w) => (['sac', 'back'].includes(w.k) ? w.n : ['discard', 'reveal', 'blight'].includes(w.k) ? 1 : 0);
/** @param {any} g @param {any} p @param {any} o @param {any} w */
export const canPay73 = (g, p, o, w) => !!wayTo73(g, p, o, w);
/** a price paid outside a spell (morph): a person chooses with what @param {any} g @param {any} p @param {any} o @param {any} w */
export async function pay73(g, p, o, w) {
  const l = wayTo73(g, p, o, w); if (!l) return; const n = many73(w), c = n && p.agent.chooseCardsAsync && l.length > n ? await p.agent.chooseCardsAsync(g, p, l, n, `${g.cn(o)}: ${w.t}`) : null;
  settle73(g, p, o, w, c?.length === n ? c : least73(g, p, l).slice(0, n));
}
/** ward with a price of its own: is it paid? Like every ward it is paid at once when it can be, with what is worth least; an AI
 * pilot lets its spell go when that is worth more than the spell @param {any} g @param {any} p who pays @param {any} o the warded permanent @param {any} src @returns {boolean} */
export function ward73(g, p, o, src) {
  const w = o.fx.ward73; if (!w || g.abilitiesOff(o)) return true;
  if (w.orPay) { const plan = g.planPayment(p, { generic: w.orPay, pips: [], x: 0 }); if (plan) { g.commitPayment(p, plan); g.log(`${g.pn(p)} pays {${w.orPay}} for ${g.cn(o)}'s ward`, { kind: 'minor', rule: '702.21a' }); return true; } }
  const l = wayTo73(g, p, o, w, src); if (!l) return false;
  const c = w.rand ? [l[Math.floor(g.rand() * l.length)]] : least73(g, p, l).slice(0, many73(w));
  if (!p.agent.human && w.k === 'sac' && c.reduce((s, x) => s + p.agent.value(g, x), 0) > p.agent.value(g, o) + 3) return false;
  settle73(g, p, o, w, c, src); g.log(`${g.pn(p)} pays for ${g.cn(o)}'s ward: ${w.t}`, { kind: 'minor', rule: '702.21a' }); return true;
}
/** may it be turned face up (another price than mana; Unable to Scream)? @param {any} g @param {any} p @param {any} o */
export const mayFaceUp73 = (g, p, o) => !g.attachments(o).some((/** @type {any} */ a) => any73(g, a, 'noFaceUp73')) && (!o.faceFx?.morph?.price73 || (!!wayTo73(g, p, o, o.faceFx.morph.price73) && (p.agent.human || !['sac', 'back'].includes(o.faceFx.morph.price73.k) || Math.min(...(wayTo73(g, p, o, o.faceFx.morph.price73) || []).map(x => p.agent.value(g, x))) < 3)));
/** what can be beheld or revealed for a cost @param {any} g @param {any} p @param {any} o @param {any} w @param {any} pool */
export const behold73 = (g, p, o, w, pool) => [...pool(g, p, o, w.reveal), ...(w.beh73 ? p.battlefield.filter((/** @type {any} */ x) => fits67(g, p, o, x, w.beh73)) : [])];
/** @param {any} g @param {any} o a creature that would die and is exiled instead */
export const exAll73 = (g, o) => !!o.fx.type.creature && (g.exAll73 || []).some((/** @type {any} */ x) => x.turn === g.turn && (x.by == null || g.opponents(g.players[x.by]).some((/** @type {any} */ q) => q.idx === o.controller)));
/** cards revealed from an opening hand (the Chancellors) @param {any} g */
export async function openings73(g) {
  for (const p of g.players) for (const o of p.hand) if (o.fx.open73 && (!p.agent.confirm67Async || await p.agent.confirm67Async(g, p, o, `reveal ${o.card.name} from your opening hand`))) { g.log(`${g.pn(p)} reveals ${g.cn(o)} from their opening hand`, { kind: 'cast', p: p.idx, rule: '103.6' }); (g.later67 ||= []).push({ p: p.idx, src: o, when: o.fx.open73.when, body: o.fx.open73.ops, it: [], pl: null, n: null, turn: g.turn - 1, phase: null }); }
}
/** two piles of the top cards of the library: one to the hand @param {any} g @param {any} R @param {number} n @param {boolean} own does the player separate them? @param {string} to @param {string} S */
async function piles73(g, R, n, own, to, S) {
  const { p } = R, l = n > 0 ? p.library.slice(-Math.min(n, p.library.length || 1)).reverse() : [], foe = g.opponents(p).filter((/** @type {any} */ q) => !q.lost)[0]; if (!l.length || !foe) return false;
  const v = (/** @type {any} */ x) => p.agent.value(g, x) + 0.5, sum = (/** @type {any[]} */ a) => a.reduce((s, x) => s + v(x), 0), by = own ? p : foe, chooser = own ? foe : p;
  let a = /** @type {any[]} */ ([]); const c = by.agent.chooseCardsAsync ? await by.agent.chooseCardsAsync(g, by, l, l.length, `${S}: choose the cards of the first pile`) : null;
  if (c) a = c; else { /** @type {any[]} */ const b = []; for (const x of [...l].sort((x, y) => v(y) - v(x))) (sum(a) <= sum(b) ? a : b).push(x); }
  const b = l.filter((/** @type {any} */ x) => !a.includes(x)), names = (/** @type {any[]} */ y) => (y.length ? y.map(x => x.card.name).join(', ') : 'no cards');
  const i = chooser.agent.pick67Async ? await chooser.agent.pick67Async(g, chooser, R.src, `Which pile goes to ${p.name}'s hand?`, [names(a), names(b)]) : (sum(a) >= sum(b)) === !own ? 0 : 1, hand = i === 0 ? a : b, rest = i === 0 ? b : a;
  p.pile73 = rest.length;
  for (const x of hand) g.move(x, 'hand'); for (const x of rest) g.move(x, to === 'graveyard' ? 'graveyard' : 'library', to === 'graveyard' ? {} : { bottom: true });
  g.log(`${S}: ${names(hand)} to ${g.pn(p)}'s hand, ${names(rest)} ${to === 'graveyard' ? 'to the graveyard' : 'to the bottom'}`, { kind: 'minor', rule: '700.3' }); return true;
}
/** devotion to one or more colors, with Altar of the Pantheon @param {any} g @param {any} p @param {string[]} cs */
export const devo73 = (g, p, cs) => p.battlefield.reduce((/** @type {number} */ s, /** @type {any} */ o) => s + parseCost(o.card.manaCost || '').pips.filter((/** @type {string[]} */ y) => y.some(c => cs.includes(c))).length, 0) + mine(g, 'altar73', p).length;
/** @param {any} g @param {any} p */
export const altar73 = (g, p) => mine(g, 'altar73', p).length;
/** not a creature now @param {any} g @param {any} o */
export function asleep73(g, o) { const x = (o.fx.st67 || []).find((/** @type {any} */ y) => y.s === 'asleep73'); if (!x || !onBf(o) || g.in73) return false; g.in73 = true; try { return cond(g, g.players[o.controller], o, x.c); } finally { g.in73 = false; } }
/** more loyalty for each loyalty ability (Carth) @param {any} g @param {any} p */
export const loyal73 = (g, p) => mine(g, 'loyal73', p).length;
/** @param {any} g @param {any} p */
export const surveil73 = (g, p) => mine(g, 'surveil73', p).reduce((s, { x }) => s + x.n, 0);
/** spells only in one's own turn (Dosan) @param {any} g @param {any} p */
export const noCast73 = (g, p) => g.active !== p.idx && has(g, 'ownTurn73').length > 0;
/** the next spell as though it had flash (Quicken) @param {any} g @param {any} p @param {any} o */
export const flash73 = (g, p, o) => p.nextFlash73?.turn === g.turn && fits67(g, p, o, o, p.nextFlash73.f);
/** at most two permanents untap (Static Orb, Smoke): the others are marked @param {any} g @param {any} p */
export async function untaps73(g, p) {
  for (const { s, x } of has(g, 'untapCap73')) {
    const l = p.battlefield.filter((/** @type {any} */ o) => o.tapped && (x.w === 'permanent' || o.fx.type[x.w])); if (l.length <= x.n) continue;
    const keep = (p.agent.chooseCardsAsync ? await p.agent.chooseCardsAsync(g, p, l, x.n, `${g.cn(s)}: which ${x.n === 1 ? x.w : `${x.n} ${x.w}s`} untap?`) : null) || [...l].sort((a, b) => p.agent.value(g, b) + (b.fx.mana ? 2 : 0) - p.agent.value(g, a) - (a.fx.mana ? 2 : 0)).slice(0, x.n);
    for (const o of l) if (!keep.slice(0, x.n).includes(o)) o.stay73 = g.turn;
  }
}
/** what a draw becomes: fewer, or cards exiled @param {any} g @param {any} p @param {number} n */
export function draw73(g, p, n) {
  if (g.rules >= 78) n = draw78(g, p, n);
  if (n <= 0) return n;
  const ex = mine(g, 'exDraw73', p)[0];
  if (ex) { for (let k = n * ex.x.n; k > 0 && p.library.length; k--) { const o = p.library[p.library.length - 1]; g.move(o, 'exile'); o.with67 = ex.s.iid; if (ex.x.play) o.mayPlay = { p: p.idx, until: g.turn }; else o.hiddenExile = true; } g.log(`${g.cn(ex.s)}: ${n * ex.x.n} card${n * ex.x.n === 1 ? '' : 's'} exiled instead of ${n} drawn`, { kind: 'minor', rule: '614.1a' }); return 0; }
  if (has(g, 'oneDraw73').length) n = Math.min(n, Math.max(0, 1 - (p.drawsThisTurn?.turn === g.turn ? p.drawsThisTurn.n : 0)));
  return n;
}
/** more prevention and replacement of damage @param {any} g @param {{ o?: any, q?: any }} to @param {number} n @param {any} src @param {boolean} combat */
export function shield73(g, to, n, src, combat) {
  if (g.rules >= 74) n = P74.shield74(g, to, n, src, combat);
  if (!to.q) return n;
  if (to.q.safe73 && (to.q.turnsTaken67 || 0) < to.q.safe73 && !g.noPrevent?.()) { g.log(`${n} damage to ${g.pn(to.q)} is prevented`, { kind: 'minor', rule: '615.1' }); return 0; }
  const l = mine(g, 'lives73', to.q)[0]; if (l) { addCounters67(g, l.s, 'incarnation', 1, to.q); g.log(`${g.cn(l.s)} prevents ${n} damage and gets an incarnation counter`, { kind: 'minor', rule: '615.1' }); return 0; }
  if (combat && src?.fx && src.controller != null && has(g, 'millHit73').some(({ s, x }) => s.controller === src.controller && fits67(g, g.players[s.controller], s, src, x.f))) { const k = Math.min(n, to.q.library.length); for (const o of to.q.library.slice(-k).reverse()) g.move(o, 'graveyard'); g.fire('milled69', { p: to.q.idx, n: k, os: to.q.graveyard.slice(-k) }); g.log(`${g.pn(to.q)} mills ${k} instead of ${n} damage from ${g.cn(src)}`, { kind: 'minor', rule: '614.1a' }); return 0; }
  return n;
}
/** @param {any} g @param {any} src @param {boolean} combat @returns {any[]} */
export const dmgOps73 = (g, src, combat) => (combat || !src?.fx || src.controller == null ? [] : has(g, 'plusDmg73').filter(({ s }) => s !== src && s.controller === src.controller).map(({ x }) => ({ plus: x.n })));
/** damage as poison at 0 or less life (Phyrexian Unlife) @param {any} g @param {any} q */
export const unlife73 = (g, q) => q.life <= 0 && mine(g, 'unlife73', q).length > 0;
/** @param {any} g @param {any} p @param {any} eq */
export const equipOther73 = (g, p, eq) => mine(g, 'equipOther73', p).filter(({ s }) => s !== eq).reduce((n, { x }) => n + x.n, 0);
/** a permanent that can't be sacrificed @param {any} g @param {any} o */
export const keep73 = (g, o) => o.keep73 === g.turn || (g.rules >= 74 && P74.keepAll74(g, o)) || !!o.keep75 || (!g.abilitiesOff(o) && (o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'keep73'));
/** @param {any} g @param {any} t @param {any} x @param {any} s @param {any} p */
export const twice73 = (g, t, x, s, p) => x.w === 'shrine73' && t.o !== s && t.o?.fx.subtypes.includes('shrine') && p.battlefield.filter((/** @type {any} */ o) => o.fx.subtypes.includes('shrine')).length >= 6;
/** counters as it enters @param {any} g @param {any} o @param {any} s @param {any} x @returns {number} */
export const more73 = (g, o, s, x) => (x.velo73 ? ((o.card.cmc || 0) <= 4 ? 1 : 3) : x.n73 != null ? num(g, g.players[s.controller], s, x.n73) : 1);
/** cumulative upkeep that isn't mana or life @param {any} g @param {any} p @param {any} o @param {any} cu @returns {Promise<boolean>} */
export async function cumulative73(g, p, o, cu) {
  if (cu.add73) { for (let k = 0; k < o.age; k++) p.pool.push({ colors: [cu.add73], pool: true }); return true; }
  const l = p.battlefield.filter((/** @type {any} */ x) => x.fx.type[cu.sac73] && x !== o).sort((/** @type {any} */ a, /** @type {any} */ b) => p.agent.value(g, a) - p.agent.value(g, b)); if (l.length < o.age) return false;
  const c = p.agent.chooseCardsAsync ? await p.agent.chooseCardsAsync(g, p, l, o.age, `${g.cn(o)}: sacrifice ${o.age}, or none to lose it`) : l.slice(0, o.age).every((/** @type {any} */ x) => p.agent.value(g, x) < p.agent.value(g, o)) ? l.slice(0, o.age) : []; if (!c || c.length < o.age) return false;
  for (const x of c.slice(0, o.age)) g.sacrifice(p, x, ' (cumulative upkeep)'); return true;
}
/** the other price of cycling: can it be paid, and pay it @param {any} g @param {any} p @param {any} o @param {boolean} [now] */
export function cycle73(g, p, o, now = false) {
  const c = o.fx.cycling; if (!c || (c.life73 == null && !c.sac73)) return true;
  if (c.life73) { if (p.life <= (p.agent.human ? c.life73 : c.life73 + 6) || p.noPayLife72) return false; if (now) { p.life -= c.life73; g.emit('life', { p: p.idx, d: -c.life73 }); paid73(g, p, c.life73); g.log(`${g.pn(p)} pays ${c.life73} life to cycle ${g.cn(o)}`, { kind: 'minor' }); } return true; }
  const l = p.battlefield.filter((/** @type {any} */ x) => x.fx.type[c.sac73]).sort((/** @type {any} */ a, /** @type {any} */ b) => p.agent.value(g, a) - p.agent.value(g, b)); if (!l.length) return false; if (now) g.sacrifice(p, l[0], ' (cycling)'); return true;
}
/** the choice Abundance asks for, set ahead: land or nonland @type {any[]} */
const ABUND = ['land', 'nonland', 'no replacement'].map(w => ({ cost: '', tap: false, sorcery: false, text: `Next draws: ${w}`, effects: [{ k: 'do67', since: 67, ops: [{ op: 'abund73', pick: w }], text: `next draws: ${w}` }], costs: {}, minRules: 73, abund73: w }));
/** @param {any} o @param {any} p @returns {any[]} */
export const abund73 = (o, p) => (onBf(o) && p.agent.human && (o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'abund73') ? ABUND.filter(a => a.abund73 !== (o.pick73 || 'nonland')) : []);
/** a token copy as it enters: starting loyalty, and the counters its own words give it @param {any} g @param {any} o */
export function copied73(g, o) {
  if (o.fx.type.planeswalker && !o.loyalty) o.loyalty = g.moreCounters(o, parseInt(o.card.loyalty, 10) || 0, 'loyalty', 'effect', o.controller);
  if (typeof o.fx.entersCounters === 'number' && o.fx.entersCounters > 0 && !o.counters) o.counters = g.moreCounters(o, o.fx.entersCounters);
  const n = o.fx.entersNamed; if (n && typeof n.n === 'number' && !o.named?.[n.kind]) (o.named ||= {})[n.kind] = g.moreCounters(o, n.n, n.kind, 'effect', o.controller);
  if (o.fx.kwN?.vanishing > 0) o.timeCounters ||= o.fx.kwN.vanishing; if (o.fx.kwN?.fading) o.timeCounters ||= o.fx.kwN.fading;
}
