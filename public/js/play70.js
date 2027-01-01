// Plays the words reader70.js adds (rules 70): play69.js asks here for what it does not know itself. Spells on the stack as
// targets of the second reader, abilities any player may activate, abilities used from the command zone, licids.
import { parseCost } from './basics.js';
import { fits67, cond, num, statics67, addCounters67, players67, stat67 } from './play67.js';
import { on68 } from './play68.js';
import * as P71 from './play71.js';
import * as P72 from './play72.js';
import * as P73 from './play73.js';

const onBf = (/** @type {any} */ o) => o?.zone === 'battlefield';
const all = (/** @type {any} */ g) => g.alive().flatMap((/** @type {any} */ q) => q.battlefield);
const has = (/** @type {any} */ g, /** @type {string} */ kind) => statics67(g).filter(({ s, x }) => x.s === kind && !g.abilitiesOff(s));
const tN = (/** @type {any} */ g, /** @type {any} */ v) => (v?.turn === g.turn ? v.n : 0);
/** the stack item of a spell @param {any} g @param {any} o */
export const item70 = (g, o) => g.stack.find((/** @type {any} */ x) => x.o === o && !x.ability && !x.countered);

// ---------- filters, players, amounts, conditions, events
/** @param {any} g @param {any} p @param {any} src @param {any} o @param {any} t @param {any} R @returns {boolean} */
export function fits70(g, p, src, o, t, R) {
  switch (t.t) {
    case 'atkOpp70': return o.attacking != null && g.opponents(p).some((/** @type {any} */ q) => q.idx === o.attacking);
    case 'onMine70': return onBf(o.attachedTo) && o.attachedTo.controller === p.idx && !!o.attachedTo.fx.type.creature;
    case 'aimsAt70': { const it = item70(g, o); return !!it && (it.targets || []).some((/** @type {any} */ x) => x?.obj && onBf(x.obj) && fits67(g, p, src, x.obj, t.f, R)); }
    case 'ringB70': return g.players.some((/** @type {any} */ q) => q.ringBearer != null && q.ringBearer === o.iid);
    default: return P71.fits71(g, p, src, o, t, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} w @param {any} R @returns {any[]} */
export function players70(g, p, src, w, R) {
  void R;
  if (w.k === 'srcCtl70') return src && !g.players[src.controller].lost ? [g.players[src.controller]] : [];
  if (w.k === 'lostOpps70') return g.opponents(p).filter((/** @type {any} */ q) => tN(g, q.lost69) > 0);
  return P71.players71(g, p, src, w, R);
}
/** @param {any} g @param {any} p @param {any} src @param {any} a @param {any} R @returns {number} */
export function num70(g, p, src, a, R) {
  void src; const me = g.players[R.me ?? p.idx];
  switch (a.n) {
    case 'ptDiff70': { const o = R.trig?.that || R.it?.[0] || R.trig?.o; if (!o) return 0; const w = onBf(o) ? g.power(o) : o.lki?.power ?? 0, t = onBf(o) ? g.toughness(o) : o.lki?.toughness ?? 0; return Math.abs(w - t); }
    case 'maxOf70': return Math.max(0, ...(R.it || []).map((/** @type {any} */ o) => stat67(g, o, a.s)));
    case 'hitT70': { const q = players67(g, p, src, a.w, R)[0]; return tN(g, q?.allHit69); }
    case 'mineWay70': return (R.it || []).filter((/** @type {any} */ o) => R.ctl?.get(o.iid) === p.idx).length;
    case 'lostMe70': return tN(g, p.lost69);
    case 'atkThem70': return all(g).filter((/** @type {any} */ o) => o.attacking === me.idx && !o.attackingObj).length;
    case 'drawn70': return tN(g, me.drawsThisTurn);
    default: return P71.num71(g, p, src, a, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} c @param {any} R @param {(no: any) => any} one @returns {boolean} */
export function cond70(g, p, src, c, R, one) {
  void one;
  switch (c.t) {
    case 'cmd70': return !!src && (onBf(src) || src.zone === 'command');
    case 'poisonAtk70': return all(g).some((/** @type {any} */ o) => o.attacking != null && (g.players[o.attacking]?.poison || 0) > 0);
    case 'notAtk70': return (R.trig?.o || R.it?.[0])?.attacking == null;
    case 'castMain70': return !!src?.castMain70;
    case 'countered70': return !!R.countered70 && fits67(g, p, src, R.countered70, c.f, R);
    case 'mineGone70': return (R.it || []).some((/** @type {any} */ o) => !onBf(o) && R.ctl?.get(o.iid) === p.idx);
    default: return P71.cond71(g, p, src, c, R, one);
  }
}
/** @param {any} g @param {any} w @param {any} s @param {any} q @param {any} info @param {string} ev @param {any} h @returns {any[]} */
export function match70(g, w, s, q, info, ev, h) { return P71.match71(g, w, s, q, info, ev, h); }
/** @param {any} g @param {string} ev @param {any} info */
export function marks70(g, ev, info) { if (g.rules >= 71) P71.marks71(g, ev, info); if (ev === 'anyCast' && info.o) info.o.castMain70 = g.active === info.p && (g.phase === 'main1' || g.phase === 'main2'); }

// ---------- spells as targets
/** the spells an aim allows @param {any} g @param {any} p @param {any} e @param {any} src @returns {any[]} */
export const spells70 = (g, p, e, src) => g.stack.filter((/** @type {any} */ it) => !it.ability && !it.countered && it.o !== src && it.p && fits67(g, p, src, it.o, { ...e.a.sp, ctl: null, ...(g.xNow == null && it.o && !src?.castX && xAim(e) ? { cmp: e.a.sp.cmp.filter((/** @type {any} */ k) => !k.v?.x) } : {}) }, g.xNow != null ? { x: g.xNow } : {}) && (!e.a.sp.hand70 || p.hand.some((/** @type {any} */ c) => c !== src && (c.card.cmc || 0) === (it.o.card.cmc || 0) + (it.o.castX || 0) * (parseCost(it.o.card.manaCost || '').x || 0))) && (!e.a.sp.ctl || e.a.sp.ctl === 'any' || (e.a.sp.ctl === 'you' ? it.p === p : e.a.sp.ctl === 'opp' ? g.opponents(p).includes(it.p) : it.p !== p)));
/** the mana value of a spell on the stack, with its X @param {any} o @returns {number} */
export const mvOf70 = o => (o?.card.cmc || 0) + (o?.castX || 0) * (parseCost(o?.card.manaCost || '').x || 0);
const xAim = (/** @type {any} */ e) => e?.k === 'aim67' && (e.a.sp?.cmp || []).some((/** @type {any} */ k) => k.v?.x && k.op === '=');
/** X where the target says it (Spell Burst) @param {any} o @param {any} targets @returns {number | null} */
export function xOf70(o, targets) { const i = (o.fx.spell || []).findIndex(xAim); return i >= 0 && targets?.[i]?.spell ? mvOf70(targets[i].spell.o) : null; }
/** the AI's choice: an opponent's spell when it hurts, its own when it helps, the last one cast @param {any} ai @param {any} g @param {any} p @param {any} e @param {any} src */
export function aimSpell70(ai, g, p, e, src) { const l = spells70(g, p, e, src).filter(it => (e.a.pol > 0 ? it.p === p : it.p !== p)).reverse(); const it = l.includes(ai.spellHint) ? ai.spellHint : l[0]; return it ? { spell: it } : null; }
/** a card that only answers spells @param {any} o */
export const reactive70 = o => { const l = (o.fx.spell || []).filter((/** @type {any} */ e) => e.k === 'aim67'); return l.length > 0 && l.every((/** @type {any} */ e) => e.a.sp && !e.a.f && !e.a.up); };
/** an AI pilot's answer with such a card @param {any} ai @param {any} g @param {any} q @param {any} item @returns {any} */
export function answer70(ai, g, q, item) {
  // (Spell Burst: X is the mana value of the spell it answers)
  const mv = mvOf70(item.o), byX = (/** @type {any} */ c) => c.fx.spell.some(xAim), prev = g.xNow; g.xNow = mv;
  try { const r = answer0(ai, g, q, item); return r?.card && byX(r.card) ? (g.planPayment(q, g.costOf(q, r.card).c, g.costOf(q, r.card).extra + mv) ? { ...r, x: mv } : null) : r; } finally { g.xNow = prev; }
}
/** @param {any} ai @param {any} g @param {any} q @param {any} item @returns {any} */
function answer0(ai, g, q, item) {
  if (item.ability || item.p === q || !ai.wantCountered(g, q, item)) return null;
  const card = q.hand.find((/** @type {any} */ c) => (c.fx.type.instant || c.fx.kw.has('flash')) && reactive70(c) && c.fx.spell.filter((/** @type {any} */ e) => e.k === 'aim67').every((/** @type {any} */ e) => e.a.pol < 0 && spells70(g, q, e, c).includes(item)) && !!g.castMode(q, c));
  if (card) return { kind: 'cast', card, targets: card.fx.spell.map((/** @type {any} */ e) => (e.k === 'aim67' ? { spell: item } : null)) };
  for (const o of q.battlefield) for (const ab of g.abilitiesOf(o)) if (ab.answer70 && spells70(g, q, ab.effects.find((/** @type {any} */ e) => e.k === 'aim67'), o).includes(item) && g.canActivate(q, o, ab)) return { kind: 'activate', o, ab, spell: item };
  return null;
}
/** takes a spell off the stack, so that it can be moved @param {any} g @param {any} o @returns {boolean} */
export function offStack70(g, o) { const it = item70(g, o); if (!it) return false; g.stack.splice(g.stack.indexOf(it), 1); it.status = 'removed'; it.off70 = it.countered = true; return true; }

// ---------- actions
/** @param {any} g @param {any} R @param {any} op @param {any} h the tools of play67.js one67 @returns {Promise<any>} */
export async function one70(g, R, op, h) {
  const { p, src } = R, { S, N, who, get, objs, note, yes, pick, old } = h;
  const sp = () => (op.on ? objs(g, R, op.on) : R.it || []).map((/** @type {any} */ o) => item70(g, o)).filter(Boolean);
  switch (op.op) {
    case 'counter70': {
      let n = 0;
      for (const it of sp()) {
        const so = it.o, q = it.p; R.ctl.set(so.iid, q.idx); R.it = [so]; R.pl = q.idx;
        if (op.pay != null) {
          const c = { generic: Math.max(0, N(op.pay)), pips: [], x: 0 }, plan = g.planPayment(q, c);
          if (plan && await yes(g, q, src, `pay {${c.generic}} so that ${so.card.name} is not countered`, () => true)) { g.commitPayment(q, g.planPayment(q, c)); g.log(`${g.pn(q)} pays {${c.generic}} for ${S}: ${g.cn(so)} is not countered`, { kind: 'minor', rule: '118.12' }); continue; }
        }
        await old({ k: 'counter', what: 'any' }, p, src, [{ spell: it }]); if (!it.countered) continue;
        n++; R.countered70 = so; if (op.toHand) it.toHand = true; if (op.exile || (op.take && fits67(g, p, src, so, op.take))) it.toExile = true;
        if (op.take && fits67(g, p, src, so, op.take)) { it.take70 = p.idx; (g.take70 ||= []).push({ o: so.iid, p: p.idx, src: src.card.name }); }
      }
      return n > 0;
    }
    case 'copySp70': {
      let any = false;
      for (const it of sp()) for (let k = 0; k < N(op.n); k++) {
        if ((it.o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'noCopy70')) { g.log(`${g.cn(it.o)} can't be copied`, { kind: 'minor' }); break; }
        if (it.o.fx.type.permanent) { g.log(`${g.pn(p)} copies ${g.cn(it.o)} (${S})`, { kind: 'cast', p: p.idx, rule: '707.10f' }); const c = g.createCopy(p, it.o, false); g.trigger(c, 'etb'); } else await old({ k: 'copySpell' }, p, src, [{ spell: it }]);
        any = true;
      }
      return any;
    }
    case 'newAim70': { let any = false; for (const it of sp()) if ((it.targets || []).some(Boolean)) { await old({ k: 'redirect' }, p, src, [{ spell: it }]); any = true; } return any; }
    case 'stealSp70': { const l = sp(); for (const it of l) { it.p = p; it.o.controller = p.idx; g.log(`${g.pn(p)} gains control of ${g.cn(it.o)} on the stack (${S})`, { kind: 'removal', rule: '608.2' }); } R.it = l.map((/** @type {any} */ x) => x.o); return l.length > 0; }
    case 'uncSp70': { const l = sp(); for (const it of l) { it.uncounterable = true; g.log(`${g.cn(it.o)} can't be countered (${S})`, { kind: 'minor' }); } return l.length > 0; }
    case 'color70': {
      const l = objs(g, R, op.on), COL = /** @type {Record<string, string[]>} */ ({ white: ['W'], blue: ['U'], black: ['B'], red: ['R'], green: ['G'], colorless: [] }), names = Object.keys(COL).slice(0, 5);
      const c = COL[op.c] || COL[p.agent.pick67Async ? names[await p.agent.pick67Async(g, p, src, 'Choose a color', names)] : names[0]];
      for (const o of l) { o.color70 = { turn: op.eot ? g.turn : Infinity, c }; g.log(`${g.cn(o)} becomes ${c.length ? names[['W', 'U', 'B', 'R', 'G'].indexOf(c[0])] : 'colorless'} (${S})`, { kind: 'minor', rule: '105.3' }); }
      return l.length > 0;
    }
    case 'putFrom70': {
      const l = await pick(g, p, [...p.hand, ...p.graveyard].filter((/** @type {any} */ o) => o !== src && fits67(g, p, src, o, { ...op.f, ctl: null }, R)), 0, 1, `${S}: put a card onto the battlefield`, 1);
      for (const o of l) { g.move(o, 'battlefield', { under: p.idx, tapped: op.tapped }); if (!onBf(o)) continue; if (op.ctr) addCounters67(g, o, op.ctr, 1, p); g.trigger(o, 'etb'); g.log(`${S} puts ${g.cn(o)} onto the battlefield`, { kind: 'minor' }); } note(g, R, l); return l.length > 0;
    }
    case 'lands70': { const n = N(op.n); for (let k = 0; k < Math.min(20, n); k++) await old({ k: 'extraLand' }); return n > 0; }
    case 'backFrom70': {
      const pool = (R.it || []).filter((/** @type {any} */ o) => o.zone === 'graveyard' && (!op.mine || o.owner === p.idx) && fits67(g, p, src, o, { ...op.f, ctl: null }, R)), [o] = await pick(g, p, pool, 1, 1, `${S}: choose a card to return`, 1);
      if (!o) return false; g.move(o, 'battlefield', { under: p.idx }); if (onBf(o)) g.trigger(o, 'etb'); g.log(`${S} returns ${g.cn(o)} to the battlefield`, { kind: 'minor' }); R.it = [o]; return true;
    }
    case 'keep70': {
      const keep = new Set(), pool = (/** @type {any} */ q, /** @type {any} */ f) => q.battlefield.filter((/** @type {any} */ o) => fits67(g, q, src, o, { ...f, ctl: null }, R));
      for (const q of g.order(g.active)) if (!q.lost) { const [o] = await pick(g, q, pool(q, op.f), 1, 1, `${S}: choose one to keep`, 1); if (o) { keep.add(o); g.log(`${g.pn(q)} keeps ${g.cn(o)} (${S})`, { kind: 'minor' }); } }
      const gone = g.alive().flatMap((/** @type {any} */ q) => pool(q, op.all || op.f)).filter((/** @type {any} */ o) => !keep.has(o)); for (const o of gone) R.ctl.set(o.iid, o.controller);
      g.together(() => { for (const o of gone) if (onBf(o)) { if (op.act === 'destroy') g.destroy(o); else if (op.act === 'sacrifice') g.sacrifice(g.players[o.controller], o, ` (${S})`); else if (op.act) g.move(o, op.act); } });
      if (gone.length && op.act) g.log(`${S}: ${gone.length} permanent${gone.length === 1 ? '' : 's'} ${op.act === 'hand' ? 'returned to hand' : op.act === 'destroy' ? 'destroyed' : op.act === 'exile' ? 'exiled' : 'sacrificed'}`, { kind: 'removal' }); R.it = op.act ? gone : [...keep]; R.n = R.it.length; return true;
    }
    case 'legend70': p.legend70 = g.turn; g.log(`${S}: the legend rule doesn't apply to ${g.pn(p)}'s permanents this turn`, { kind: 'minor' }); return true;
    case 'body70': { const l = objs(g, R, op.on).filter(onBf); for (const o of l) { const v = o.card.cmc || 0; o.fx = { ...o.fx, type: { ...o.fx.type, creature: true } }; o.set50 = { p: v, t: v, ts: ++g.tsN }; o.fxMod67 = true; g.log(`${g.cn(o)} is a ${v}/${v} creature too (${S})`, { kind: 'minor' }); } g._st67 = null; note(g, R, l); return l.length > 0; }
    case 'reins70': {
      const q = players67(g, p, src, op.w, R)[0]; if (!q) return false; const a = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature), b = q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature);
      g.swap69 = true; try { for (const o of a) await old({ k: 'steal', what: 'permanent', temp: true }, q, src, [{ obj: o }]); for (const o of b) await old({ k: 'steal', what: 'permanent', temp: true }, p, src, [{ obj: o }]); } finally { g.swap69 = false; } note(g, R, [...a, ...b]); return a.length + b.length > 0;
    }
    case 'oneBlock70': for (const q of g.opponents(p)) q.oneBlock70 = g.turn; g.log(`${S}: each opponent can't block with more than one creature`, { kind: 'minor' }); return true;
    case 'ahau70': { let n = 0; for (const o of [...p.battlefield]) if (fits67(g, p, src, o, op.f, R)) { const d = g.power(o) - (o.animPT?.p ?? g.basePower?.(o) ?? (Number(o.card.power) || 0)); if (d > 0) { addCounters67(g, o, '+1/+1', d, p); n++; } } return n > 0; }
    case 'randGy70': { const l = []; for (const q of who()) { const o = q.graveyard[Math.floor(g.rand() * q.graveyard.length)]; if (o) { g.move(o, 'exile'); o.with67 = src.iid; l.push(o); g.log(`${S} exiles ${g.cn(o)} at random`, { kind: 'minor' }); } } R.it = l; R.pile = l; R.n = l.length; return l.length > 0; }
    case 'licid70': {
      const t = objs(g, R, op.on)[0]; if (!onBf(src) || !onBf(t) || t === src || !t.fx.type.creature) return false;
      const was = src.fx; src.licid70 = was;
      src.fx = { ...was, type: { ...was.type, creature: false, enchantment: true, aura: true }, subtypes: ['aura'], abilities: [{ cost: op.back, tap: false, sorcery: false, sacSelf: false, life: 0, discard: 0, minRules: 70, text: 'end this effect: it is a creature again', effects: [{ k: 'do67', since: 67, ops: [{ op: 'unlicid70' }], text: 'it is a creature again' }] }] };
      src.attachedTo = t; src.ts = ++g.tsN; g._st67 = null; g.log(`${S} becomes an Aura attached to ${g.cn(t)}`, { kind: 'minor', rule: '613.1d' }); return true;
    }
    case 'unlicid70': { if (!onBf(src) || !src.licid70) return false; src.fx = src.licid70; src.licid70 = null; src.attachedTo = null; src.ts = ++g.tsN; g._st67 = null; g.log(`${S} is a creature again`, { kind: 'minor' }); return true; }
    case 'fromCmd70': { if (src.zone !== 'command') return false; g.move(src, 'battlefield', { under: p.idx }); if (onBf(src)) { g.trigger(src, 'etb'); g.log(`${S} enters from the command zone`, { kind: 'cast', p: p.idx }); } return onBf(src); }
    default: void get; return P71.one71(g, R, op, h);
  }
}

// ---------- rules other modules ask about
/** may p use this ability of o? Another player's permanent only when any player may, a commander's only from where it says
 * @param {any} p @param {any} o @param {any} ab */
export const mayUse70 = (p, o, ab) => (ab.cmd70 ? o.zone === 'command' && o.owner === p.idx : o.zone === 'command' && o.isCommander ? false : onBf(o) && o.controller !== p.idx ? !!ab.any70 : !ab.opp74);
/** permanents and cards beside its own battlefield whose abilities p may use @param {any} g @param {any} p @returns {any[]} */
export const others70 = (g, p) => (g.rules < 70 ? [] : [...g.opponents(p).flatMap((/** @type {any} */ q) => q.battlefield).filter((/** @type {any} */ o) => (o.fx.abilities || []).some((/** @type {any} */ a) => a.any70)), ...p.command.filter((/** @type {any} */ o) => (o.fx.abilities || []).some((/** @type {any} */ a) => a.cmd70))]);
/** eminence: triggers from the command zone @param {any} g @param {(s: any, q: any, fx: any) => void} see */
export function cmdSee70(g, see) { if (g.rules >= 71) P71.exileSee71(g, see); for (const q of g.alive()) for (const s of q.command) if (s.fx?.w67) { const l = s.fx.w67.filter((/** @type {any} */ w) => /"cmd70"/.test(JSON.stringify(w.iff || ''))); if (l.length) see(s, q, { w67: l }); } }
/** kept up to date whenever the state is checked: permissions for the graveyard, goaded creatures @param {any} g */
export function state70(g) {
  if (g.rules >= 71) P71.state71(g);
  for (const o of all(g)) if (o.karn70 && (g.players[o.karn70.by].lost || (g.players[o.karn70.by].turnsTaken67 || 0) >= o.karn70.n)) { if (o.fx === o.karn70.made) o.fx = o.karn70.fx; o.karn70 = null; o.set50 = null; g._st67 = null; }
  for (const { s, x } of has(g, 'gyOnce70')) if (g.active === s.controller && s.gyUsed70 !== g.turn) for (const o of g.players[s.controller].graveyard) if ((!o.mayPlay || (g.rules >= 72 && o.mayPlay.until < g.turn)) && fits67(g, g.players[s.controller], s, o, { ...x.f, ctl: null })) { o.mayPlay = { p: s.controller, until: g.turn, castOnly: !(x.lands72 && o.fx.type.land), one68: `gy70:${s.iid}` }; if (x.lands72) P72.par72(g, o); }
  for (const { s, x } of has(g, 'gyLand70')) if (g.active === s.controller) for (const o of g.players[s.controller].graveyard) if ((!o.mayPlay || (g.rules >= 72 && o.mayPlay.until < g.turn)) && o.fx.type.land && fits67(g, g.players[s.controller], s, o, { ...x.f, ctl: null })) o.mayPlay = { p: s.controller, until: g.turn };
  if (has(g, 'goad70').length) for (const o of all(g)) if (o.fx.type.creature) { const l = on68(g, o, 'goad70'); if (l.length) o.goaded = { by: l[0].s.controller, until: g.turn }; }
  if (g.take70?.length) for (const t of [...g.take70]) { const o = g.objects.get(t.o); if (o?.zone === 'stack') continue; g.take70.splice(g.take70.indexOf(t), 1); if (o?.zone === 'exile') { g.move(o, 'battlefield', { under: t.p }); if (onBf(o)) { g.trigger(o, 'etb'); g.log(`${g.pn(g.players[t.p])} puts ${g.cn(o)} onto the battlefield (${t.src})`, { kind: 'minor' }); } } }
}
/** a permission of a permanent was used this turn @param {any} g @param {string} key */
export function used70(g, key) { const m = /^gy70:(\d+)$/.exec(key || ''); const s = m && g.objects.get(+m[1]); if (s) s.gyUsed70 = g.turn; }
/** its controller can't be made to sacrifice @param {any} g @param {any} q @param {any} by */
export const noSac70 = (g, q, by) => !!by && by.idx !== q.idx && has(g, 'noSac70').some(({ s }) => s.controller === q.idx);
/** damage to it becomes +1/+1 counters @param {any} g @param {any} o @param {number} n @returns {boolean} */
export function prevCtr70(g, o, n) { if (g.noPrevent() || g.abilitiesOff(o) || !(o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'prevCtr70')) return false; g.log(`${n} damage to ${g.cn(o)} is prevented: ${n} +1/+1 counter${n === 1 ? '' : 's'}`, { kind: 'minor', rule: '615.1' }); addCounters67(g, o, '+1/+1', n, g.players[o.controller]); return true; }
/** plot costs less from the hand @param {any} g @param {any} p @param {any} o @param {any} c @returns {any} */
export const plot70 = (g, p, o, c) => { const n = has(g, 'plotLess70').filter(({ s }) => s.controller === p.idx && s !== o).reduce((a, { x }) => a + x.n, 0); return n ? { ...c, generic: Math.max(0, c.generic - n) } : c; };
/** counters others enter with (Tromell) @param {any} g @param {any} o */
export function enters70(g, o) { if (g.rules >= 72) P72.enters72(g, o); for (const { s, x } of has(g, 'moreIn70')) if (s !== o && fits67(g, g.players[s.controller], s, o, x.f) && (!x.cond || cond(g, g.players[s.controller], s, x.cond))) addCounters67(g, o, x.kind73 || '+1/+1', x.tre72 ? o.treN72 || 0 : g.rules >= 73 ? P73.more73(g, o, s, x) : 1, g.players[s.controller]); }
/** protection by words: from a mana value, from each opponent, from Ring-bearers @param {any} g @param {any} o @param {any} src */
export function prot70(g, o, src) {
  if (!src?.fx || g.in67) return false; const p = g.players[o.controller];
  if (o.prot70t?.turn === g.turn && o.prot70t.l.some((/** @type {any} */ f) => fits67(g, p, o, src, f))) return true;
  return statics67(g).some(({ x }) => x.prot70) && statics67(g).some(({ s, x }) => x.prot70 && covers70(g, s, x, o) && x.prot70.some((/** @type {any} */ f) => src !== s && fits67(g, g.players[s.controller], s, src, f)));
}
const covers70 = (/** @type {any} */ g, /** @type {any} */ s, /** @type {any} */ x, /** @type {any} */ o) => !g.abilitiesOff(s) && (x.on.k === 'ref' ? (x.on.r === 'self' ? s === o : s.attachedTo === o) : x.on.k === 'all' && fits67(g, g.players[s.controller], s, o, x.on.f)) && (!x.cond || cond(g, g.players[s.controller], s, x.cond));
/** a player's protection from each opponent (Absolute Virtue) @param {any} g @param {any} q @param {any} src */
export const youProt70 = (g, q, src) => src?.controller != null && src.controller !== q.idx && has(g, 'youProt70').some(({ s }) => s.controller === q.idx && g.opponents(q).some((/** @type {any} */ x) => x.idx === src.controller));
/** one blocker for each player this turn (Mirri) @param {any} g @param {any[]} mine the attackers */
export function blocks70(g, mine) { const seen = new Set(); for (const a of mine) for (const b of [...a.blockedBy]) { const q = g.players[b.controller]; if (q.oneBlock70 !== g.turn) continue; if (!seen.has(q.idx)) { seen.add(q.idx); continue; } b.blocking = null; a.blockedBy = a.blockedBy.filter((/** @type {any} */ x) => x !== b); g.log(`${g.cn(b)} can't block: one creature only`, { kind: 'minor' }); } }
/** an amount as a base power @param {any} g @param {any} s @param {any} a */
export const base70 = (g, s, a) => Math.max(0, num(g, g.players[s.controller], s, a));
void parseCost;
/** Alms Collector: two or more cards become one for each @param {any} g @param {any} p @param {number} n @returns {number} */
export function alms70(g, p, n) { if (g.rules >= 71) n = P71.empty71(g, p, n); if (n < 2 || g.alms70) return n; const h = has(g, 'alms70').find(({ s }) => g.opponents(p).some((/** @type {any} */ q) => q.idx === s.controller)); if (!h) return n; g.alms70 = true; try { g.log(`${g.cn(h.s)}: ${g.pn(g.players[h.s.controller])} and ${g.pn(p)} draw a card each instead of ${n}`, { kind: 'minor', rule: '614.1a' }); g.draw(g.players[h.s.controller], 1); } finally { g.alms70 = false; } return 1; }
