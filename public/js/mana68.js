// Rules 68: mana abilities with conditions of their own. A source with several mana lines ("{T}: Add {C}." and "{T}: Add
// three mana of any one color. Activate only if …") uses the line that makes the most of what is being paid now, and a line
// keeps its words: what its mana may be spent on, when it may be used, what it does to the spell it pays for.
//   read68   the mana lines of a card → fx.mana.lines68 (cards67.js asks when the first reader dropped some of their words)
//   lines68  the line in use now, for mana.js units;  spent68  what the mana does to the spell it was spent on
import { filt, cond67, amount, body, V } from './reader67.js';
import { ONLY } from './reader74.js';
import { GRANT } from './reader68.js';
import { fits67, cond, num, addCounters67 } from './play67.js';
import { parseCostText } from './effects.js';

const COLORS = ['W', 'U', 'B', 'R', 'G'], NUM = /** @type {Record<string, number>} */ ({ one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 });
const env = () => /** @type {any} */ ({ aims: [], x: null, subj: null, vars: {} });

// ---------- reading
/** "vampire, cleric, and/or demon spells", "a legendary spell", "spells of the chosen type" → { f, x, gy, hand } or null @param {string} s */
function spells(s) {
  s = s.trim().replace(/^(?:an? )/, '').replace(/ and\/or | and /g, ' or ').replace(/\bspells\b/g, 'spell');
  /** @type {any} */ const r = {};
  if (/^your commander$/.test(s)) return { f: { alts: [['commander']], own: 'you' } };
  if (V >= 74) s = s.replace(/ from anywhere other than your hand$/, () => { r.from = 'nothand'; return ''; }).replace(/^spell$/, 'spell');
  s = s.replace(/ with \{x\} in (?:its|their) mana costs?$/, () => { r.x = true; return ''; }).replace(/ from your graveyard$/, () => { r.from = 'graveyard'; return ''; }).replace(/ from your hand$/, () => { r.from = 'hand'; return ''; }).replace(/ from exile$/, () => { r.from = 'exile'; return ''; });
  s = s.replace(/^(.+) spell of the chosen type$/, '$1 spell of the chosen type').replace(/^spell of that color$|^(.+) spell of that color$/, (_, a) => `${a ? a + ' ' : ''}spell of the chosen color`).replace(/ that shares a creature type with your commander$/, () => { r.cmdType = true; return ''; });
  s = s.replace(/^((?:\w+, )*\w+,? or \w+) spell$/, (_, l) => l.split(/,? or |, /).map((/** @type {string} */ w) => `${w} spell`).join(' or '));
  const f = filt(s); return f ? { ...r, f } : null;
}
/** what restricted mana may pay for: { spells: spec | 'any' | null, abs: spec | 'any' | null } @param {string} s @returns {any} */
function only(s) {
  let m;
  if (/^spend this mana only to cast spells$/.test(s)) return { spells: 'any', abs: null };
  if (/^spend this mana only to activate abilities$/.test(s)) return { spells: null, abs: 'any' };
  if (/^this mana can't be spent to cast spells$/.test(s)) return { spells: null, abs: 'any' };
  if (/^spend this mana only on costs that contain \{x\}$/.test(s)) return { x: true };
  if ((m = s.match(/^this mana can't be spent to cast (.+)$/))) { const a = spells(m[1]); return a ? { not: a, spells: 'any', abs: 'any' } : null; }
  if ((m = s.match(/^spend this mana only to cast (.+?) or (?:to )?activate (?:an ability|abilities)(?: of (.+))?$/)) || (m = s.match(/^spend this mana only to cast (.+?)(?:, and that spell can't be countered)?$/))) {
    const a = spells(m[1]), ab = m[2] ? spells(m[2].replace(/ sources?$/, '') .replace(/s$/, '')) : /activate/.test(s) ? 'any' : null; if (!a || (m[2] && !ab)) return null;
    return { spells: a, abs: ab, ...(/countered$/.test(s) ? { unc: true } : {}) };
  }
  if ((m = s.match(/^spend this mana only to activate abilities of (.+?)(?: sources)?$/))) { const a = spells(m[1].replace(/s$/, '')); return a ? { spells: null, abs: a } : null; }
  return null;
}
/** "it gains haste until end of turn", "copy that spell …", "scry 1": what the mana does to the spell it paid for @param {string} s */
function gift(s) {
  let m;
  s = s.replace(/\.$/, '');
  if (/^(?:that spell|it) can't be countered$/.test(s)) return { unc: true };
  if ((m = s.match(/^it gains (haste|trample|vigilance|lifelink|menace)( until end of turn)?$/))) return { kw: [m[1]], eot: !!m[2] };
  if ((m = s.match(/^(?:it|that creature) enters with (an|two|three) additional \+1\/\+1 counters? on it$/))) return { ctr: m[1] === 'an' ? 1 : NUM[m[1]] };
  if (/^it enters with a number of additional \+1\/\+1 counters on it equal to the number of times it's been cast from the command zone this game$/.test(s)) return { ctr: 'casts' };
  if (/^copy that spell and you may choose new targets for the copy$/.test(s)) return { ops: [{ op: 'copySpell' }] };
  if (/^scry x, where x is the number of times it's been cast from the command zone this game$/.test(s)) return { ops: [{ op: 'lib', w: { k: 'you' }, k: 'scry', n: { n: 'casts68' }, pol: 1 }] };
  const e = env(), ops = /\b(?:it|that|spell)\b/.test(s) ? null : body(s, e); return ops && !e.aims.length ? { ops } : null;
}
/** One mana line, or null when a word isn't understood @param {string} line the cleaned line @returns {any} */
export function manaLine68(line) {
  let m = line.trim().replace(/^[a-z0-9' ,-]{3,30} — (?=\{)/, '').match(/^([^":]+): add (.+)$/); if (!m) return null;
  const c = parseCostText(m[1]); if (!c || !c.tap || c.discard || c.discardHand || c.sac || c.exileSelf || c.exileGy || c.tapOthers || c.removeCounters || c.removeNamed || c.bounce || c.bounceSelf || c.removeAny || c.mill || c.untapSelf || c.minusSelf || c.untapOthers || c.exert || c.exileOwn) return null;
  if (!/^(?:\{\d+\})*$/.test(c.mana)) return null;
  /** @type {any} */ const l = { cost: [...c.mana.matchAll(/\{(\d+)\}/g)].reduce((n, x) => n + +x[1], 0), ...(c.life ? { life: c.life } : {}), ...(c.energy ? { energy: c.energy } : {}), ...(c.sacSelf ? { sac: true } : {}) };
  const ss = m[2].replace(/\.$/, '').split(/\. /);
  const what = (/** @type {string} */ t) => {
    let x; const e = env(), A = (/** @type {string} */ y) => { const a = amount(y, e); return a == null || e.aims.length ? null : a; };
    if (/^(?:\{[wubrgc]\})+$/.test(t)) { const syms = [...t.matchAll(/\{(.)\}/g)].map(y => y[1].toUpperCase()); return new Set(syms).size > 1 ? { n: syms.length, syms, colors: [...new Set(syms)] } : { n: syms.length, colors: [syms[0]] }; }
    if (/^\{[wubrgc]\}(?:(?:, |,? or )\{[wubrgc]\})+$/.test(t)) return { n: 1, colors: [...t.matchAll(/\{(.)\}/g)].map(y => y[1].toUpperCase()) };
    if ((x = t.match(/^(one|two|three|four|five) mana (of any (?:one )?color|in any combination of colors|of the chosen color)( in your commander's color identity| among legendary permanents you control)?$/))) return { n: NUM[x[1]], colors: /chosen/.test(x[2]) ? 'chosen' : x[3] ? (/commander/.test(x[3]) ? 'cid' : 'legends') : COLORS, ...(/one color/.test(x[2]) ? { one: true } : {}) };
    if ((x = t.match(/^x mana (of any one color|in any combination of colors), where x is (.+)$/))) { const n = A(x[2]); return n == null ? null : { n, colors: COLORS, ...(/one/.test(x[1]) ? { one: true } : {}) }; }
    if ((x = t.match(/^an amount of \{([wubrgc])\} equal to (.+)$/))) { const n = A(x[2]); return n == null ? null : { n, colors: [x[1].toUpperCase()] }; }
    if ((x = t.match(/^\{([wubrgc])\} for each (.+)$/))) { const n = A('the number of ' + x[2]) ?? A(`the number of ${x[2]}s`); return n == null ? null : { n, colors: [x[1].toUpperCase()] }; }
    return null;
  };
  const w = what(ss[0]); if (!w) return null; Object.assign(l, w);
  for (const s of ss.slice(1)) {
    let x;
    if (/^activate only /.test(s)) { const k = s.match(/^activate only (?:if (.+)|(during your turn|during an opponent's turn))$/); if (!k) return null; const q = k[1] ? cond67(k[1]) : { c: 'c67', t: 'turn', you: /your/.test(k[2]) }; if (!q) return null; l.cond = l.cond ? { c: 'c67', t: 'and', a: l.cond, b: q } : q; continue; }
    if ((x = s.match(/^if (.+?), add (.+?) instead$/)) && !/spen[dt]/.test(x[1])) { const q = cond67(x[1]), z = what(x[2]); if (!q || !z) return null; l.inst = { cond: q, ...z }; continue; }
    if ((x = s.match(/^(?:if|when) (?:that|this|any of that) mana is spent (?:on|to cast) (.+?), (.+)$/)) || (x = s.match(/^(?:when|if) you spend this mana to cast (.+?), (.+)$/))) { const f = spells(x[1]), g = gift(x[2]); if (!f || !g) return null; l.rider = { on: f, ...g }; continue; }
    if ((x = only(s))) { l.only = x; continue; }
    return null;
  }
  return l;
}
GRANT.read = manaLine68;
ONLY.read = s => only(s.replace(/\.$/, '').replace(/instant and sorcery spells/, 'instant or sorcery spells').replace(/ to cast (.+?), and that spell can't be countered/, ' to cast $1'));
/** @param {string[]} cl the cleaned lines @param {any} fx the reading so far @returns {{ lines: any[], read: string[] } | null} */
export function read68(cl, fx) {
  const ls = cl.filter(l => /^[^":]*\{t\}[^":]*: add /.test(l)); if (!ls.length) return null;
  const m = fx.mana; if (!m || m.gate || m.tapCreature62 || m.discardHand || m.imprintColors || m.cavern || m.stash63 || m.landTypes62 || m.tree61) return null;
  const got = ls.map(manaLine68); if (got.some(x => !x)) return null;
  // (a line that sacrifices the source, beside one that doesn't, is used by hand)
  return { lines: got, read: ls };
}

// ---------- playing
const commanders = (/** @type {any} */ p) => [...(p.commanders || []), ...p.command.filter((/** @type {any} */ o) => o.isCommander && o.owner === p.idx).map((/** @type {any} */ o) => o.card)].filter(c => c?.fx);
const identity = (/** @type {any} */ p) => { const id = new Set(commanders(p).flatMap(c => c.colorIdentity || [])); return COLORS.filter(c => id.has(c)); };
const colorsOf = (/** @type {any} */ g, /** @type {any} */ p, /** @type {any} */ s, /** @type {any} */ c) => (Array.isArray(c) ? c : c === 'chosen' ? (s.chosenColor ? [s.chosenColor] : []) : c === 'cid' ? identity(p) : [...new Set(p.battlefield.filter((/** @type {any} */ o) => o.fx.type.legendary).flatMap((/** @type {any} */ o) => g.colorsOf(o)))]);
/** does a spell fit "a creature spell with …"? @param {any} g @param {any} p @param {any} s @param {any} o @param {any} f */
function fit(g, p, s, o, f) {
  if (f === 'any') return true; if (!f || !o?.fx) return false;
  if (f.x && !/\{X\}/i.test(o.card.manaCost || '')) return false;
  if (f.from && (f.from === 'nothand' ? (o.zone === 'stack' ? o.castFrom : o.zone) === 'hand' : (o.zone === 'stack' ? o.castFrom : o.zone) !== f.from)) return false;
  if (f.cmdType) { const cs = commanders(p); if (!cs.some((/** @type {any} */ c) => c.fx.subtypes.some((/** @type {string} */ t) => o.fx.subtypes.includes(t)) || (c.fx.kw.has('changeling') && o.fx.type.creature) || (o.fx.kw.has('changeling') && c.fx.type.creature))) return false; }
  return fits67(g, p, s, o, f.f);
}
/** may this restricted mana pay for what is being paid now? @param {any} g @param {any} p @param {any} s @param {any} r */
export function pays68(g, p, s, r) {
  const f = g.payingFor; if (!r) return true; if (!f) return false; if (f.all) return true;
  if (r.x) return /\{X\}/i.test((f.ability ? f.cost68 : f.o?.card.manaCost) || '');
  if (r.not && !f.ability && fit(g, p, s, f.o, r.not)) return false;
  return fit(g, p, s, f.o, f.ability ? r.abs : r.spells);
}
/** @type {WeakMap<any, number>} the generic cost of the line in use, for the planner (a filter) */
export const COST68 = new WeakMap();
/** The line s would use now: { n, colors, one, syms, cost, alts }, or null when none can be used
 * @param {any} g @param {any} p @param {any} s @param {string[]} need the colors the cost asks for */
export function lines68(g, p, s, need) {
  const hand = !!g.payingFor?.all, out = [];
  for (const l0 of s.fx.mana.lines68) {
    let l = l0;
    if (l.sac && s.fx.mana.lines68.some((/** @type {any} */ x) => !x.sac)) continue;
    if (l.cond && !cond(g, p, s, l.cond)) continue;
    if (l.life && p.life <= l.life) continue; if (l.energy && (p.energy || 0) < l.energy) continue;
    if (!pays68(g, p, s, l.only) || (hand && l.cost)) continue;
    if (l.inst && cond(g, p, s, l.inst.cond)) l = { ...l, syms: null, one: false, ...l.inst };
    const n = Math.max(0, Math.min(99, typeof l.n === 'number' ? l.n : num(g, p, s, l.n))), colors = colorsOf(g, p, s, l.colors);
    if (n > 0 && colors.length) out.push({ n, colors, one: !!l.one, syms: l.syms || null, cost: l.cost, l: l0, net: n - l.cost, paid: +!!l.life + +!!l.energy });
  }
  if (!out.length) { COST68.delete(s); return null; }
  const all = need.filter(c => out.some(x => x.colors.includes(c)));
  const score = (/** @type {any} */ x) => x.net * 10 + all.filter(c => x.colors.includes(c)).length * 11 - x.cost - x.paid * 5 + (x.l.rider && !hand && g.payingFor?.o && fit(g, p, s, g.payingFor.o, x.l.rider.on) ? 6 : 0);
  out.sort((a, b) => score(b) - score(a));
  const top = out[0], same = out.filter(x => x.n === top.n && x.cost === top.cost && x.paid === top.paid && !x.syms === !top.syms && x.one === top.one);
  COST68.set(s, top.cost);
  return { n: top.n, colors: [...new Set(same.flatMap(x => x.colors))], one: top.one, syms: top.syms, cost: top.cost, alts: same.map(x => ({ colors: x.colors, l: x.l, s })) };
}
/** what paying with s's line costs besides mana @param {any} g @param {any} p @param {any} s @param {any[]} us its units in the plan */
export function pay68(g, p, s, us) {
  const a = us.find(u => u.a68)?.a68; if (!a) return;
  const l = a.find((/** @type {any} */ x) => x.l.life || x.l.energy)?.l; if (!l) return;
  if (l.life) { p.life -= l.life; g.emit('life', { p: p.idx, d: -l.life }); g.log(`${g.pn(p)} pays ${l.life} life for ${g.cn(s)}'s mana`, { kind: 'minor' }); }
  if (l.energy) { p.energy -= l.energy; g.log(`${g.pn(p)} pays ${l.energy} energy for ${g.cn(s)}'s mana`, { kind: 'minor' }); }
}
/** a unit of floating mana: what it can be now, or null @param {any} g @param {any} p @param {any} x */
export function pool68(g, p, x) {
  const ok = x.a68.filter((/** @type {any} */ a) => pays68(g, p, a.s, a.l.only)); if (!ok.length) return null;
  const cs = x.colors.filter((/** @type {string} */ c) => ok.some((/** @type {any} */ a) => a.colors.includes(c)));
  return cs.length ? { ref: x, colors: cs, pool: true, a68: ok } : null;
}
/** "When that mana is spent to cast …": as o is cast with the plan @param {any} g @param {any} p @param {any} o @param {any} plan */
export function spent68(g, p, o, plan) {
  o.mana68 = null; if (plan.free) return;
  const seen = new Set();
  for (const i of plan.used || []) {
    const u = plan.units[i]; if (!u?.a68 || plan.costUsed57?.has(i)) continue;
    const a = u.a68.find((/** @type {any} */ x) => (x.l.rider && fit(g, p, x.s, o, x.l.rider.on)) || x.l.only?.unc); if (!a) continue;
    const r = a.l.rider || a.l.only, k = u.ref ? a : a.s; if (seen.has(k)) continue; seen.add(k);
    const d = (o.mana68 ||= { kw: [], eot: [], ctr: 0 });
    if (r.unc) d.unc = true;
    if (r.kw) (r.eot ? d.eot : d.kw).push(...r.kw);
    if (r.ctr) d.ctr += r.ctr === 'casts' ? (p.castCount?.[o.iid] || 0) + (o.castFrom === 'command' ? 1 : 0) : r.ctr;
    if (r.ops) g.queue.push({ o: a.s, effects: [{ k: 'do67', since: 67, ops: r.ops, text: 'mana spent on this spell' }], label: 'mana spent', p, trig: { o, p: p.idx } });
  }
}
/** as it enters @param {any} g @param {any} o */
export function enter68(g, o) {
  const d = o.mana68; if (!d) return; o.mana68 = null;
  if (d.kw.length) o.permKw = new Set([...(o.permKw || []), ...d.kw]);
  if (d.eot.length) o.tempKw = new Set([...(o.tempKw || []), ...d.eot]);
  if (d.ctr && o.fx.type.permanent) addCounters67(g, o, '+1/+1', d.ctr, g.players[o.controller]);
}
