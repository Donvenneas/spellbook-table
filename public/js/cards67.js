// Rules 67 (card audit, 2026-12-27): which lines of a card the second reader (reader67.js) reads instead of the first.
// Only lines the first reader skipped, read in part, or got wrong (misread.js) are asked for; the second reader takes a
// line only when it understands every word, so a card is never made worse. Applied by overrides.js withOverride in games
// at rules 67 and later, always on a copy of the reading.
//   fx.w67   triggers, fx.st67  static abilities (both played by play67.js), fx.read67  the lines read this way
import { analyzeCard, cleanText, droppedSentences } from './effects.js';
import { misreads } from './misread.js';
import { line67, effects67, trigger67, cond67, pack67, filt, setOld, setV, V } from './reader67.js';
import { read68 } from './mana68.js';
import { CARDS68 } from './single68.js';
import { CARDS69 } from './single69.js';
import { CARDS70 } from './single70.js';
import { CARDS71 } from './single71.js';
import { CARDS72 } from './single72.js';
import { CARDS73 } from './single73.js';
import { CARDS74 } from './single74.js';
import { CARDS75 } from './single75.js';
import { CARDS76 } from './single76.js';
import { CARDS77 } from './single77.js';
import { CARDS78 } from './single78.js';
import { CARDS79 } from './single79.js';
import { CARDS80 } from './single80.js';
import { CARDS81 } from './single81.js';
import { norm73, fix73 } from './reader73.js';
import { norm74 } from './reader74.js';
import { norm75 } from './reader75.js';
import { norm76, short76 } from './reader76.js';
import { norm77 } from './reader77.js';
import { norm78 } from './reader78.js';
import { norm79 } from './reader79.js';
import { norm80 } from './reader80.js';
import { norm81 } from './reader81.js';
import { level71 } from './reader71.js';
import { modal68, unit68, finish68 } from './reader68.js';
import { parseCostText } from './effects.js';
import { has65 } from './cards65.js';
import { roleRead } from './cards51.js';
import './play67.js';
import { CARDS67 } from './single67.js';

/** The first reader's reading of one effect, taken only when it reads all of it, or null @param {string} text @returns {any[] | null} */
function old(text) {
  const tax = V >= 68 && /^counter target [^.]*unless its controller pays (?:\{\d+\}|\{x\})\.?$/.test(text);
  // (a list, a limit or an amount is where the first reader drops words without noticing)
  if (/\bsearch\b|\bequal to\b|\bfor each\b|\bexcept\b|(?<!^counter target .*)\bunless\b|\bwhere\b|\bgreatest\b|\binstead\b|\bnamed\b/.test(text)) return null;
  if (V >= 68 && /attacking player|that attacker/.test(text)) return null;
  if (V >= 74 && /^destroy all [a-z]+ and [a-z]+\.?$/.test(text)) return null;
  // (rules 72) the first reader plays an emblem's words once, at once
  if (V >= 72 && /\bemblem\b|\broll a d\d|\bblocking\b|\bblocked by\b|from among them/.test(text)) return null;
  if (!tax && /\b(?:that player|that creature|its controller|its owner|they|those|instead|otherwise)\b|~ or/.test(text)) return null;
  /** @type {any} */ const c = { name: 'Zzyx Effect', frontName: 'Zzyx Effect', typeLine: 'Instant', manaCost: '', cmc: 0, text: text.replace(/this (?:creature|permanent)/g, '~'), keywords: [], produced: [], colors: [], colorIdentity: [] };
  c.fx = analyzeCard(c);
  if (c.fx.unread.length || !c.fx.spell.length || c.fx.modes || droppedSentences(c).length || misreads(text, c).length) return null;
  const extra = Object.entries(c.fx).some(([k, v]) => !['type', 'subtypes', 'kw', 'spell', 'unread', 'kwN'].includes(k) && v && !(Array.isArray(v) && !v.length) && !(typeof v === 'object' && !Object.keys(v).length));
  return extra ? null : c.fx.spell;
}
setOld(old);
roleRead.f = c => refine67(c, (/** @type {any} */ x) => x);
/** An effect read by either reader @param {string} t */
export const effect = t => effects67(t) || old(t);

const HOW = /** @type {Record<string, { n: number, min?: number }>} */ ({ one: { n: 1 }, two: { n: 2 }, three: { n: 3 }, four: { n: 4 }, 'one or both': { n: 2, min: 1 }, 'one or more': { n: 99, min: 1 }, 'any number': { n: 99, min: 0 }, 'up to one': { n: 1, min: 0 }, 'up to two': { n: 2, min: 0 }, 'up to three': { n: 3, min: 0 } });
/** "As ~ enters, choose Khans or Dragons.": each half works only while its name is the chosen one @param {string[]} ls @param {any} type @returns {any} */
function siege(ls, type) {
  const m = ls[0].match(/^as ~ enters, choose ([\w' ]+) or ([\w' ]+)\.?$/); if (!m || ls.length !== 3) return null;
  /** @type {any} */ const out = { choose: [m[1], m[2]], watch: [], statics: [] };
  for (const l of ls.slice(1)) {
    const b = l.match(/^• ([\w' ]+) — (.+)$/); if (!b || !out.choose.includes(b[1])) return null;
    const r = line67(b[2], type), c = { c: 'c67', t: 'chose', v: b[1] }; if (!r) return null;
    const both = (/** @type {any} */ d) => (d ? { c: 'c67', t: 'and', a: c, b: d } : c);
    for (const w of r.watch || []) out.watch.push({ ...w, iff: both(w.iff) });
    for (const s of r.statics || []) out.statics.push({ ...s, cond: both(s.cond) });
    if (Object.keys(r).some(k => k !== 'watch' && k !== 'statics')) return null;
  }
  return out;
}
/** "Choose one —" with its modes @param {string[]} ls the cleaned lines: the head, then the modes @param {any} type @returns {any} */
function modal(ls, type) {
  const r = modal0(ls, type); return r || V < 68 ? r : modal68(ls, type, { effect, old, mixed });
}
/** @param {string[]} ls @param {any} type @returns {any} */
function modal0(ls, type) {
  let head = ls[0].replace(/^(?!choose )[a-z0-9',! ]{3,34} — (?=[{a-z~+])/, ''), m, up = null;
  if ((m = head.match(/^(.*?)choose (one|two)\. if (.+?), (?:you may )?choose (both|two|any number|one or more|two or more|three|all)(?: instead)?\.?(?: —)?$/))) {
    const c = cond67(m[3].replace(/ as you cast ~$/, '')); if (!c) return null;
    up = { cond: c, n: /both|^two$/.test(m[4]) ? 2 : m[4] === 'three' ? 3 : 99 }; head = `${m[1]}choose ${m[2]} —`;
  }
  if (!(m = head.match(/^(.*?)choose (one or both|one or more|any number|up to one|up to two|up to three|one|two|three|four)(?: that hasn't been chosen( this turn)?)? —$/))) return null;
  if (/you may choose the same mode/.test(ls[0])) return null;
  const how = HOW[m[2]], modes = [];
  for (const b of ls.slice(1)) {
    const t = b.replace(/^•\s*/, ''), x = t.replace(/^[a-z0-9',!?:&. -]{2,40} — (?=[a-z~{])/, '');
    if (/^(?:\{[^}]+\})+ — /.test(t) || /^\+ /.test(t)) return null;
    const e = V >= 74 && x !== t ? effects67(x) || effect(t) || effect(x) : effect(t) || (x !== t ? effect(x) : null); if (!e) return null;
    modes.push(e);
  }
  if (!modes.length) return null;
  const M = { n: how.n, modes, ...(how.min != null ? { min58: how.min } : {}), ...(up ? { up } : {}) };
  const pre = m[1].trim();
  if (!pre) return (type.instant || type.sorcery) && !m[3] && !/hasn't/.test(head) ? { modes: M } : null;
  const eff = [{ k: 'modal', ...M, ...(/hasn't been chosen/.test(head) ? { once65: m[3] ? 'turn' : 'stay' } : {}) }];
  if (/^(?:when|whenever|at) /.test(pre)) {
    const env = /** @type {any} */ ({ aims: [], x: null, subj: null, vars: {} });
    let at = pre.replace(/,$/, ''), iff = null, may = false;
    if (/, you may$/.test(at)) { at = at.replace(/, you may$/, ''); may = true; }
    const q = at.match(/^(.+?), if (.+)$/); if (q) { iff = cond67(q[2]); if (!iff) return null; at = q[1]; }
    const ev = trigger67(at, env); if (!ev || env.aims.length) return null;
    return { watch: ev.map(e => ({ ev: 'w67', w: e, ...(iff ? { iff } : {}), effects: [{ ...eff[0], ...(may ? { min58: 0 } : {}) }] })) };
  }
  if ((m = pre.match(/^([^:"]+):$/))) {
    const costs = parseCostText(m[1]); if (!costs || /\{x\}/.test(m[1])) return null;
    return { abilities: [{ cost: costs.mana, tap: !!costs.tap, sorcery: false, text: ls.join(' '), effects: eff, costs, sacSelf: !!costs.sacSelf, life: costs.life || 0, discard: costs.discard?.n || 0, minRules: 67 }] };
  }
  return null;
}

/** The first reader's triggers, with an effect only it can read behind a trigger only the second can @param {string} l */
function mixed(l) {
  l = l.replace(/^(?!choose |max speed|visit|∞|forecast|channel|boast|exhaust|cohort|solved|to solve|renew|level)[a-z0-9',!. ]{3,34} — (?=[{a-z~+])/, '');
  if (!/^(?:when|whenever|at the beginning of) /.test(l) || /triggers only|only once each turn/.test(l)) return null;
  for (const x of l.matchAll(/, /g)) {
    const env = /** @type {any} */ ({ aims: [], x: null, subj: null, vars: {} }), ev = trigger67(l.slice(0, x.index), env);
    if (!ev || env.aims.length) continue;
    let rest = l.slice(/** @type {number} */ (x.index) + 2), iff = null;
    if (rest.startsWith('if ')) for (const y of rest.matchAll(/, /g)) { const c = cond67(rest.slice(3, y.index)); if (c) { iff = c; rest = rest.slice(/** @type {number} */ (y.index) + 2); break; } }
    if (/^if /.test(rest)) continue;
    const e = effect(rest); if (!e) continue;
    return { watch: ev.map(w => ({ ev: 'w67', w, ...(iff ? { iff } : {}), effects: e })) };
  }
  return null;
}
/** (rules 72) a row of a die-roll table: "10—19 | Draw two cards." (706.3) */
const ROW = /^(\d+)(?:[—–-](\d+)|(\+))? \| /;
/** @param {string[]} ls @param {any} type @returns {any} */
function dice72(ls, type) {
  const rows = ls.slice(1).map(l => { const m = /** @type {RegExpMatchArray} */ (l.match(ROW)), end = m[3] ? 999 : m[2] ? +m[2] : +m[1]; return `row72 ${m[1]} ${end}: ${l.slice(m[0].length).replace(/^[a-z]+! — /, '').replace(/\.$/, '').replace(/\. /g, '¶ ')}.`; });
  return unit0([`${ls[0]} ${rows.join(' ')}`], type);
}
/** One unit of text (a line, or a "choose" line with its modes) @param {string[]} ls @param {any} type @returns {any} */
export function unit67(ls, type) {
  // (rules 73: an ability word with a hyphen in it, "Rapid-fire Battle Cannon — …")
  if (V >= 73 && /^(?!choose |power-up|max speed)[a-z][a-z',!. ]*-[a-z',!. -]* — (?=[a-z{~])/.test(ls[0])) ls = [ls[0].replace(/^[^—]+ — /, ''), ...ls.slice(1)];
  if (V >= 73) ls = ls.map(fix73);
  const r = unit1(ls, type); if (r || V < 73) return r;
  const l = ls.map(norm73); return l.some((x, i) => x !== ls[i]) && unit1(l, type) || (V >= 74 ? again74(l, type) : null) || (V >= 75 ? again75(l, type) : null) || (V >= 76 ? again76(l, type) : null) || (V >= 77 ? again77(l, type) : null) || (V >= 78 ? again78(l, type) : null) || (V >= 79 ? again79(l, type) : null) || (V >= 80 ? again80(l, type) : null) || (V >= 81 ? again81(l, type) : null);
}
/** (rules 74) once more with the words in another order @param {string[]} l @param {any} type @returns {any} */
function again74(l, type) { const k = l.map(norm74); const r = k.some((x, i) => x !== l[i]) ? unit1(k, type) : null; return r && /each mode must target a different player/.test(l[0]) ? apart74(r) : r; }
/** "each mode must target a different player": the player targets are marked @param {any} r @returns {any} */
function apart74(r) { const go = (/** @type {any} */ x) => { if (Array.isArray(x)) { for (const y of x) go(y); return; } if (!x || typeof x !== 'object') return; if (x.k === 'aim67' && x.a?.player) x.a = { ...x.a, apart74: true }; for (const v of Object.values(x)) go(v); }; go(r); return r; }
/** (rules 75) the same with the words of reader75.js @param {string[]} l @param {any} type @returns {any} */
function again75(l, type) { const k = l.map(norm75); return k.some((x, i) => x !== l[i]) ? unit1(k, type) || again74(k, type) : null; }
/** (rules 76) the same with the words of reader76.js @param {string[]} l @param {any} type @returns {any} */
function again76(l, type) { const k = l.map(norm76); return k.some((x, i) => x !== l[i]) ? unit1(k, type) || again75(k, type) || again74(k, type) : null; }
/** (rules 77) the same with the words of reader77.js @param {string[]} l @param {any} type @returns {any} */
function again77(l, type) { const k = l.map(norm77); return k.some((x, i) => x !== l[i]) ? unit1(k, type) || again76(k, type) || again75(k, type) || again74(k, type) : null; }
/** (rules 78) the same with the words of reader78.js @param {string[]} l @param {any} type @returns {any} */
function again78(l, type) { const k = l.map(norm78); return k.some((x, i) => x !== l[i]) ? unit1(k, type) || again77(k, type) || again76(k, type) || again75(k, type) || again74(k, type) : null; }
/** (rules 79) the same with the words of reader79.js @param {string[]} l @param {any} type @returns {any} */
function again79(l, type) { const k = l.map(norm79); return k.some((x, i) => x !== l[i]) ? unit1(k, type) || again78(k, type) || again77(k, type) || again76(k, type) || again75(k, type) || again74(k, type) : null; }
/** (rules 80) the same with the words of reader80.js @param {string[]} l @param {any} type @returns {any} */
function again80(l, type) { const k = l.map(norm80); return k.some((x, i) => x !== l[i]) ? unit1(k, type) || again79(k, type) || again78(k, type) || again77(k, type) || again76(k, type) || again75(k, type) || again74(k, type) : null; }
/** (rules 81) the same with the words of reader81.js @param {string[]} l @param {any} type @returns {any} */
function again81(l, type) { const k = l.map(norm81); return k.some((x, i) => x !== l[i]) ? unit1(k, type) || again80(k, type) || again79(k, type) || again78(k, type) || again77(k, type) || again76(k, type) || again75(k, type) || again74(k, type) : null; }
/** @param {string[]} ls @param {any} type @returns {any} */
function unit1(ls, type) {
  const r = unit0(ls, type); return r || V < 68 ? r : unit68(ls, type, { effect, old });
}
/** @param {string[]} ls @param {any} type @returns {any} */
function unit0(ls, type) {
  if (V >= 71 && /^level \d+(?:-\d+|\+)$/.test(ls[0])) return level71(ls, type);
  if (V >= 72 && ROW.test(ls[1] || '')) return dice72(ls, type);
  if (ls.length > 1) return siege(ls, type) || modal(ls, type);
  const l = ls[0];
  let m;
  // Saga chapters and loyalty abilities: the effect alone
  if (type.saga && (m = l.match(/^((?:i|ii|iii|iv|v|vi)(?:, (?:i|ii|iii|iv|v|vi))*) — (.*)$/))) { const e = effect(m[2].replace(/^[a-z][a-z',! ]{2,40} — /, '')); return e ? { saga: { at: m[1].split(', '), e } } : null; }
  if (type.planeswalker && (m = l.match(/^([+\-−]?(?:\d+|x)): (.+)$/))) { if (/x/.test(m[1])) return null; const e = effect(m[2]); return e ? { pw: { cost: m[1].replace('−', '-'), e, text: m[2] } } : null; }
  return line67(l, type) || mixed(l) || ((type.instant || type.sorcery) ? (e => (e ? { spell: e } : null))(old(l)) : null);
}
const ROMAN = /** @type {Record<string, number>} */ ({ i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6 });

/** the log and the questions show the printed words, not the rewritten ones @param {any} r @param {string} line @returns {any} */
function asPrinted(r, line) {
  const go = (/** @type {any} */ x) => {
    if (Array.isArray(x)) return x.map(go);
    if (!x || typeof x !== 'object') return x;
    const c = { ...x }; for (const k of Object.keys(c)) c[k] = go(c[k]);
    if (c.k === 'aim67' || c.k === 'do67') { c.uid67 = c.text; c.text = line; } else if (c.costs && c.effects) c.text = line.replace(/^[^:]+: /, '');
    return c;
  };
  const out = go(r); if (out.pw) out.pw.text = line; return out;
}
/** entries of single67.js the reader could not read (tests/single67.mjs wants none) @type {string[]} */
export const fails67 = [];
/** @param {any} card @param {(c: any) => any} again the corrections of rules 65 and 66, for a reading made anew @param {number} [ver] @returns {any} */
export function refine67(card, again, ver = 67) {
  const was = setV(ver);
  try { return refine0(card, again, ver); } finally { setV(was); }
}
const TEAM = /^(?:each other |other |each )?[a-z -]*creatures? you control gets? [+-]\d\/[+-]\d/;
/** @param {any} card @param {(c: any) => any} again @param {number} ver @returns {any} */
function refine0(card, again, ver) {
  const name = String(card.frontName || card.name || '').toLowerCase(), one = /** @type {any} */ ((ver >= 81 && CARDS81[name]) || (ver >= 80 && CARDS80[name]) || (ver >= 79 && CARDS79[name]) || (ver >= 78 && CARDS78[name]) || (ver >= 77 && CARDS77[name]) || (ver >= 76 && CARDS76[name]) || (ver >= 75 && CARDS75[name]) || (ver >= 74 && CARDS74[name]) || (ver >= 73 && CARDS73[name]) || (ver >= 72 && CARDS72[name]) || (ver >= 71 && CARDS71[name]) || (ver >= 70 && CARDS70[name]) || (ver >= 69 && CARDS69[name]) || (ver >= 68 && CARDS68[name]) || CARDS67[name]);
  const text = String(card.text || '');
  if (!text && !one) return card;
  const type = { ...card.fx.type, saga: card.fx.subtypes.includes('saga') };
  const nm = card.frontName || card.name;
  const raw = text.replace(/\([^)]*\)/g, '').split('\n').map(s => s.trim()).filter(Boolean);
  const cl = raw.map(l => cleanText(l, nm, !!card.noShort26).trim());
  if (ver >= 76) short76(nm, !!card.fx.type?.legendary);
  const unread = new Set(card.fx.unread || []);
  // ("as an additional cost …, X or Y": the first reader kept one of the two, or lost the choice)
  for (const l of cl) if (/^as an additional cost to cast (?:~|this spell), .+ or (?:pay|sacrifice|discard|reveal|blight|forage)\b/.test(l) && !/behold/.test(l)) unread.add(l);
  const dropped = droppedSentences(card), wrong = misreads(cl.join('\n'), card, card.fx, ver);
  // (rules 69: of two lines "… creatures you control get +1/+1" the first reader kept only the last, the Lieges)
  const team69 = ver >= 69 && cl.filter(l => TEAM.test(l)).length > 1;
  if (!one && !unread.size && !dropped.length && !wrong.length && !team69 && !(ver >= 70 && cl.some(l => /exiled with (?:~|it)\b/.test(l)))) return card;
  // (rules 68) mana lines with conditions of their own (mana68.js)
  const m68 = ver >= 68 && !one?.noMana && cl.some(l => /^[^":]*\{t\}[^":]*: add /.test(l) && (cl.some(y => /using mana produced by ~/.test(y)) || unread.has(l) || dropped.some(d => raw[cl.indexOf(l)].includes(d)) || wrong.length || one?.mana)) ? read68(cl, card.fx) : null;
  // the units: a "choose" line keeps its bullets
  /** @type {number[][]} */ const units = [];
  for (let i = 0; i < cl.length; i++) {
    const u = [i];
    // (rules 71) a leveler card: everything from its first "level" line on is one unit
    if (ver >= 71 && /^level \d+(?:-\d+|\+)$/.test(cl[i])) { while (i + 1 < cl.length) u.push(++i); units.push(u); continue; }
    if (ver >= 72 && ROW.test(cl[i + 1] || '') && !ROW.test(cl[i])) { while (ROW.test(cl[i + 1] || '')) u.push(++i); units.push(u); continue; }
    while (cl[i + 1]?.startsWith('•') || (ver >= 68 && /\{p\} worth of modes/.test(cl[u[0]]) && /^\{p\}/.test(cl[i + 1] || ''))) u.push(++i);
    units.push(u);
  }
  // (a card with a hand-written entry keeps it: only lines nothing read are added)
  const fixed = (!!card.fx.ov52 || has65(name)) && !one?.all;
  const got = [];
  for (const u of units) {
    if (m68 && m68.read.includes(cl[u[0]])) { got.push({ u, r: {}, nothing: true }); continue; }
    // (a card of its own, single67.js: this line in words the reader knows)
    const own = one?.rw?.find((/** @type {any} */ x) => x[0].test(cl[u[0]]));
    if (own) {
      /** @type {any} */ const all = {};
      for (const t of [own[1]].flat()) { if (t === '§§') continue; const r = Array.isArray(t) ? null : unit67(t.split(' ⏎ '), type); if (!r) { all.failed = t; break; } for (const [k, v] of Object.entries(r)) all[k] = Array.isArray(v) && all[k] ? [...all[k], ...v] : v; }
      if (all.failed) { fails67.push(`${card.name}: ${all.failed}`); continue; }
      got.push({ u, r: asPrinted(all, cl[u[0]].replace(/^[+\-−]?\d+: /, '')), nothing: fixed });
      continue;
    }
    // (rules 70: a line the first reader plays right, whose reading only looks incomplete)
    if (one?.ok?.test(cl[u[0]])) { got.push({ u, r: {}, nothing: true }); continue; }
    const ls = u.map(i => cl[i]), nothing = ls.some(l => unread.has(l));
    let bad = nothing || (ver >= 72 && u.length > 1 && ROW.test(ls[1])) || (ver >= 71 && /the creature (?:~|it) haunts dies/.test(ls[0])) || (ver >= 71 && /^level \d+(?:-\d+|\+)$/.test(ls[0])) || !!one?.all || (ver >= 70 && /\bexile\b/.test(ls[0]) && !/exiled with (?:~|it)\b/.test(ls[0]) && cl.some(l => /exiled with (?:~|it)\b/.test(l)) && !/"op":"exile"/.test(JSON.stringify(card.fx))) || (team69 && TEAM.test(cl[u[0]])) || dropped.some(d => u.some(i => raw[i].includes(d)));
    if (!bad && wrong.length) {
      const alone = { ...card, text: u.map(i => raw[i]).join('\n') };
      alone.fx = analyzeCard(alone);
      bad = misreads(ls.join('\n'), alone, alone.fx, ver).length > 0;
    }
    if (card.fx.allLoseAbilities && /^all creatures lose all abilities/.test(ls[0])) { got.push({ u, r: {}, nothing: true }); continue; }
    if (!bad || (fixed && !(nothing && u.length === 1))) continue;
    let r = null;
    try { r = unit67(ls, type); } catch { r = null; }
    if (r) got.push({ u, r, nothing });
  }
  if (!got.length && !one) return card;
  /** @type {any} */ let fx;
  // lines the first reader read wrong are taken out of its text; lines it read nothing of can stay
  const cut = new Set(got.filter(x => !x.nothing || x.r.or || x.u.length > 1 || x.r.keep || (team69 && x.r.statics && TEAM.test(cl[x.u[0]]))).flatMap(x => x.u));
  // (of a mana ability with a rider, the mana part stays in the text)
  const keep = new Map(got.filter(x => x.r.keep).map(x => [x.u[0], raw[x.u[0]].slice(0, raw[x.u[0]].search(/\.(?= )/) + 1)]));
  if (cut.size) {
    const less = Object.create(Object.getPrototypeOf(card));
    for (const k of Reflect.ownKeys(card)) Object.defineProperty(less, k, /** @type {PropertyDescriptor} */ (Object.getOwnPropertyDescriptor(card, k)));
    Object.defineProperty(less, 'text', { value: raw.map((l, i) => (keep.has(i) ? keep.get(i) : cut.has(i) ? null : l)).filter(l => l != null).join('\n'), enumerable: true, writable: true, configurable: true });
    Object.defineProperty(less, 'fx', { value: analyzeCard(less), enumerable: true, writable: true, configurable: true });
    fx = { ...again(less).fx };
  } else fx = { ...card.fx };
  const read = got.flatMap(x => x.u.map(i => cl[i]));
  fx.unread = (fx.unread || []).filter((/** @type {string} */ l) => !read.includes(l));
  fx.read67 = read;
  for (const { r } of got) {
    if (r.watch) fx.w67 = [...(fx.w67 || []), ...r.watch];
    if (r.statics) fx.st67 = [...(fx.st67 || []), ...r.statics];
    if (r.abilities) fx.abilities = [...(fx.abilities || []), ...r.abilities];
    if (r.spell) fx.spell = [...(fx.spell || []), ...r.spell];
    if (r.modes) fx.modes = r.modes;
    if (r.rider) fx.rider67 = { ops: r.rider, colored: cl.some(l => /^\{t\}: add \{c\}\.?$/.test(l)) };
    if (r.kws) fx.kw = new Set([...fx.kw, ...r.kws]);
    if (r.alt) fx.alt67 = [...(fx.alt67 || []), r.alt];
    if (r.or) fx.or67 = r.or;
    if (r.choose) { const names = r.choose.map((/** @type {string} */ n) => raw.join('\n').match(new RegExp(`\\b${n}\\b`, 'i'))?.[0] || n); fx.etb = [{ k: 'choose65', since: 65, opts: names, ai: names[0], ask: `choose ${names.join(' or ')}` }, ...(fx.etb || [])]; }
    if (r.squad) { fx.squad67 = r.squad; fx.w67 = [...(fx.w67 || []), { ev: 'w67', w: { ev: 'enter', self: true }, effects: [{ k: 'do67', since: 67, text: 'create a token copy for each time its squad cost was paid', ops: [{ op: 'token', w: { k: 'you' }, n: { n: 'squad' }, copy: { k: 'ref', r: 'self' } }] }] }]; }
    if (r.set69) Object.assign(fx, r.set69);
    if (r.hand74) { fx.hand74 = [...(fx.hand74 || []), r.hand74]; fx.channel ||= r.hand74; }
    if (r.top71) fx.levelTop71 = r.top71;
    if (r.mana71) fx.mana = { amount: 1, colors: [...new Set(r.mana71.flatMap((/** @type {any} */ l) => l.colors))], sac: false, lines68: r.mana71 };
    // (rules 69: a storage land that only makes mana from its counters)
    if (r.noMana69 && !cl.some(l => /^\{t\}: add /.test(l))) fx.mana = null;
    if (r.gy) fx.gy67 = [...(fx.gy67 || []), r.gy];
    if (r.channel && !fx.channel && !fx.cycling) fx.channel = r.channel;
    if (r.saga) { fx.saga = [...(fx.saga || [])]; for (const k of r.saga.at) fx.saga[ROMAN[k] - 1] = r.saga.e; for (let i = 0; i < fx.saga.length; i++) fx.saga[i] ||= []; }
    if (r.pw) fx.pw = [...(fx.pw || []).filter((/** @type {any} */ a) => a.text !== r.pw.text), { cost: Number(r.pw.cost), effects: r.pw.e, text: r.pw.text }].sort((a, b) => cl.findIndex(l => l.includes(a.text || '\0')) - cl.findIndex(l => l.includes(b.text || '\0')));
  }
  // (an instant or sorcery follows its text in the order written, 608.2c: the lines each reader read are put in that order)
  if ((type.instant || type.sorcery) && got.some(x => x.r.spell) && units.length > 1 && !fx.modes) {
    const parts = units.map(u => { const m = got.find(x => x.u === u); if (m) return m.r.spell || []; const a = { ...card, text: u.map(i => raw[i]).join('\n') }; a.fx = analyzeCard(a); return again(a).fx.spell || []; });
    const all = parts.flat(); if (JSON.stringify([...all].map(x => JSON.stringify(x)).sort()) === JSON.stringify([...fx.spell].map(x => JSON.stringify(x)).sort())) fx.spell = all;
  }
  // (rules 74: every channel ability of the card in one list)
  if (fx.hand74 && fx.channel && !fx.hand74.includes(fx.channel)) { fx.hand74 = [{ ...fx.channel, costs: {}, how: 'discard', text: cl.find(l => l.startsWith('channel') && !read.includes(l)) || 'channel' }, ...fx.hand74].sort((a, b) => cl.findIndex(l => l.includes(a.text)) - cl.findIndex(l => l.includes(b.text))); }
  if (m68) { fx.mana = { amount: typeof m68.lines[0].n === 'number' ? m68.lines[0].n : 1, colors: fx.mana?.colors || card.fx.mana.colors, sac: m68.lines.every(l => l.sac), lines68: m68.lines, ...(fx.mana?.depletion51 ? { depletion51: fx.mana.depletion51 } : {}) }; fx.abilities = (fx.abilities || []).filter((/** @type {any} */ a) => !(a.effects?.length && a.effects.every((/** @type {any} */ e) => e.k === 'addMana' || e.k === 'addManaN' || e.k === 'if'))); }
  if (one?.lines68 && fx.mana) fx.mana = { ...fx.mana, lines68: one.lines68 };
  if (ver >= 68) finish68(fx, got.map(x => x.r), cl);
  if (fx.w67?.some((/** @type {any} */ w) => w.w.gy)) fx.gyw67 = true;
  if (one?.fx) one.fx(fx, { read, cl, effect, line67, trigger67, cond67, pack67, filt });
  /** @type {any} */ const v = Object.create(Object.getPrototypeOf(card));
  for (const k of Reflect.ownKeys(card)) Object.defineProperty(v, k, /** @type {PropertyDescriptor} */ (Object.getOwnPropertyDescriptor(card, k)));
  Object.defineProperty(v, 'fx', { value: fx, enumerable: true, writable: true, configurable: true });
  return v;
}
