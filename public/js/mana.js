// Mana (rules 106, 601.2g–h, 605): sources, costs, cost changes, payment plans and paying.
// Split out of engine.js (Round 5, item 176): each function is one of Game's methods, with the game as `g`; Game keeps
// a one-line method that calls it, so nothing else changes.
import { OTHER_TYPES } from './subtypes67.js';
import * as P67 from './play67.js';
import * as P72 from './play72.js';
import * as P73 from './play73.js';
import * as P74 from './play74.js';
import * as M68 from './mana68.js';
import * as P68 from './play68.js';
import { noWard69 } from './play69.js';
import { plot70 } from './play70.js';
import { parseCost, COLORS } from './basics.js';
import * as C50 from './cards50.js';
import * as C65 from './cards65.js';
import { noCorpse66 } from './cards66.js';
import * as C51 from './cards51.js';
import { lkiIs } from './basics.js';
import { forbids } from './forbids.js';

/** @param {import('./engine.js').Game} g */
export function sources(g, p, exclude) {
  return p.battlefield.filter(o => o !== exclude && !o.tapped && o.fx.mana && g.canTapNow(p, o)
    // (rules 51) Remote Farm needs a depletion counter; Grand Abolisher stops artifacts and creatures on its turn
    && C51.sourceOk51(g, o) && !C51.manaBan51(g, p, o)
    && (!o.fx.mana.gate || g.gateOk(o, o.fx.mana.gate)) && (o.fx.type.land || !g.abilityLocked(p, o)) && !g.locked49(o)
    && g.spendOk(o.fx.mana.only) && landsOk(g, p, o) && (g.rules < 16 || !o.fx.mana.cond16 || manaColors16(g, p, o, o.fx.mana.colors).length > 0)
    && (g.rules < 25 || !(o.fx.mana.spend25 || o.fx.mana.cond25 || (g.rules >= 49 && o.fx.mana.cond49)) || manaColors25(g, p, o, o.fx.mana.colors).length > 0));
}
// (Phase 2D-2, rules 25) The colors a source may make for what is being paid now: a color only a restricted line adds
// ("Spend this mana only to cast a legendary spell") only when the spell or ability fits; a color only a line with an
// activation condition adds ("Activate only if you control a Dragon") only while the condition holds. Tapped by hand
// (payingFor.all) every color is offered and the restriction travels with the mana in the pool (units: spend25).
/** @param {import('./engine.js').Game} g */
export function manaColors25(g, p, o, colors) {
  const m = o.fx.mana;
  if (g.rules < 25 || !m) return colors;
  const bad = new Set();
  // (rules 49) the corrected reading of the lines' conditions (effects.js cond49), when the card has one
  for (const c of (g.rules >= 49 && m.cond49) || m.cond25 || []) if (!g.evalCond(p, o, c.cond, {})) for (const x of c.colors) bad.add(x);
  if (!g.payingFor?.all) for (const s of m.spend25 || []) if (!spendFits(g, s.only, o.chosenType)) for (const x of s.colors) bad.add(x);
  return bad.size ? colors.filter((/** @type {string} */ c) => !bad.has(c)) : colors;
}
// (Phase 2D-2) Does what is being paid now (g.payingFor) fit a spending restriction (effects.js spendWords)?
/** @param {import('./engine.js').Game} g @param {any} only @param {string} [chosenType] */
export function spendFits(g, only, chosenType) {
  const f = g.payingFor;
  if (!only || !f) return !only;
  if (f.all) return true;
  if (only.unread) return false;
  const o = f.o;
  if (!o) return false;
  const has = (/** @type {string} */ w) => {
    const t = o.fx.type, base = w.replace(/s$/, '');
    if (w === 'legendary') return !!t.legendary;
    if (w === 'colorless') return !g.colorsOf(o).length;
    if (w === 'monocolored') return g.colorsOf(o).length === 1;
    if (w === 'multicolored') return g.colorsOf(o).length > 1;
    const col = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' }[w];
    if (col) return g.colorsOf(o).includes(col);
    if (base in t || ['artifact', 'creature', 'enchantment', 'land', 'planeswalker', 'instant', 'sorcery', 'battle'].includes(base)) return !!t[base];
    return o.fx.subtypes.includes(base) || o.fx.subtypes.includes(w) || (!!o.fx.kw?.has?.('changeling') && !!t.creature);
  };
  const list = f.ability ? only.abilities : only.spells;
  if (!list) return false;
  if (only.chosen && !(chosenType && (o.fx.subtypes.includes(chosenType) || o.fx.kw?.has?.('changeling')))) return false;
  return list.some((/** @type {string[]} */ alt) => alt.every(has));
}
// (rules 13) Temple of the False God: "Activate only if you control five or more lands" (the Temple counts: it is a
// land you control)
// (rules 16) "Activate only if you control a Swamp / an artifact / three or more artifacts" (effects.js cond16): the
// colors the source may make now; colors no condition covers are always allowed (the source itself counts)
export function manaColors16(g, p, o, colors) {
  const cs = g.rules >= 16 && !(g.rules >= 49 && o.fx.mana?.cond49) && o.fx.mana?.cond16;
  if (!cs) return colors;
  const has = (/** @type {string} */ w, /** @type {number} */ n) => p.battlefield.filter(x => (w === 'legendary' ? x.fx.type.legendary : x.fx.type[w] || x.fx.subtypes.includes(w))).length >= n;
  const bad = new Set(cs.filter((/** @type {any} */ c) => !c.need.any.some((/** @type {string} */ w) => has(w, c.need.n))).flatMap((/** @type {any} */ c) => c.colors));
  return bad.size ? colors.filter((/** @type {string} */ c) => !bad.has(c)) : colors;
}
const landsOk = (g, p, o) => !(g.rules >= 13 && o.fx.mana.landsAtLeast) || p.battlefield.filter(x => x.fx.type.land).length >= o.fx.mana.landsAtLeast;
// (rules 13) Cavern of Souls: its "one mana of any color" can only pay for a creature spell of the chosen type, and
// that spell then can't be countered (Game.cast: unit.cavern). For anything else it taps for {C}.
const cavernSpell = (g, s) => cavernFor(g, s.chosenType);
const cavernFor = (g, type) => {
  const f = g.payingFor;
  const o = f && !f.ability && !f.all ? f.o : null;
  return !!o && o.fx.type.creature && !!type && (o.fx.subtypes.includes(type) || o.fx.kw.has('changeling'));
};
// A creature can use {T} abilities (mana included) once it's been under your control since your turn began,
// or with haste, or with Shang-Chi / Thousand-Year Elixir-style "as though it had haste"
/** @param {import('./engine.js').Game} g */
export function canTapNow(g, p, o) { return !o.fx.type.creature || !o.sick || g.has(o, 'haste') || p.battlefield.some(s => s.fx.hasteAbilities); }
// Mana with a spending restriction (Shang-Chi: only creature abilities) is only offered for what it may pay for
/** @param {import('./engine.js').Game} g */
export function spendOk(g, only) {
  if (!only) return true;
  const f = g.payingFor;
  if (f?.all) return true;
  if (only === 'creatureAbility') return !!f?.ability && !!f.o?.fx.type.creature;
  if (only === 'creatureSpell') return !!f && !f.ability && !!f.o?.fx.type.creature;
  return true;
}
// Mana abilities that count something: Gaea's Cradle (creatures), Bloom Tender (colors), Nykthos (devotion)
/** @param {import('./engine.js').Game} g */
export function manaAmount(g, p, s) {
  const m = s.fx.mana;
  let n;
  if (m.dyn === 'colors') n = Math.max(g.rules >= 62 ? 0 : 1, new Set(p.battlefield.flatMap(o => o.card.colors || [])).size);
  else if (m.dyn === 'devotionMax') n = Math.max(m.floor || 0, Math.max(...'WUBRG'.split('').map(c => g.dynValue(p, { dyn: 'devotion', color: c }))) - (m.less || 0));
  else if (m.dyn === 'tribeMax') {
    const k = {};
    for (const o of p.battlefield) if (o.fx.type.creature) for (const t of o.fx.subtypes) k[t] = (k[t] || 0) + 1;
    n = Math.max(m.floor || 0, Math.max(0, ...Object.values(k)) - (m.less || 0));
  } else if (m.dyn === 'charge') n = s.named?.charge || 0;
  // (rules 51) Metalworker: {C}{C} for each artifact card revealed from the hand
  else if (m.dyn === 'artHand51') n = C51.manaAmount51(g, p, s) ?? 0;
  else n = m.dyn ? g.countControlled(p, m.dyn) : m.amount;
  // (rules 62, Sprint 7) an amount that counts something (effects.js manaDyn62): Gyre Sage's +1/+1 counters, Marwyn's
  // power, Priest of Titania's Elves on the battlefield, Overgrown Battlement's creatures with defender
  if (g.rules >= 62 && m.dyn62 && !(m.dyn62.since > g.rules)) n = Math.max(0, Math.min(g.dynValue(p, m.dyn62, { src: s }), 99));
  // (Phase 2F-7, rules 27) "… add {C}{C}{C} instead" when its condition holds (effects.js cond27)
  const c27 = g.rules >= 27 ? m.cond27 : null;
  if (c27) {
    const norm = (/** @type {string} */ x) => x.toLowerCase().replace(/[^a-z']/g, '');
    const met = c27.named ? c27.named.every((/** @type {string} */ nm) => p.battlefield.some(o => norm(o.card.name) === norm(nm)))
      : c27.power ? p.battlefield.some(o => o.fx.type.creature && g.power(o) >= c27.power)
      : c27.counter ? (s.counters || 0) > 0 : false;
    if (met) n = c27.amount;
  }
  // Goldspan Dragon: Treasures make two; Nyxbloom Ancient: everything makes three times as much
  if (s.card.name === 'Treasure' && p.battlefield.some(o => o.fx.treasureTwo)) n *= 2;
  for (const o of p.battlefield) if (o.fx.manaMult && (!o.fx.manaMultBasic || (s.fx.type.basic && s.fx.type.land))) n *= o.fx.manaMult;
  return n;
}
// (rules 50) The larger amount a second mana line makes, when its condition holds and (not tapped by hand) what is being
// paid fits its spending restriction (effects.js alt50)
/** @param {import('./engine.js').Game} g */
function alt50(g, p, s) {
  const a = s.fx.mana?.alt50;
  if (!a) return null;
  if (a.cond && !g.evalCond(p, s, a.cond, {})) return null;
  if (a.spend && (g.payingFor?.all || !spendFits(g, a.spend))) return null;
  return { n: a.dyn ? g.countControlled(p, a.dyn) : a.amount, colors: a.colors };
}
/** (rules 61) the cost planReal is paying, while it asks for the units @type {any} */
let costNow61 = null;
// (rules 61) Three Tree City's {2} line as mana units: how many (creatures of the chosen type) and the one color: the color
// the cost being paid (or the spell being paid for) needs most, else the color the hand needs most (cards51.js wantColor60). null below four.
/** @param {import('./engine.js').Game} g @param {any} p @param {any} s */
function treeUnits61(g, p, s) {
  const n = C51.treeCount60(p, s);
  // (tapped by hand it is the {C} line: a person uses the {2} line as an ability, and picks the color)
  if (n < 4 || g.payingFor?.all) return null;
  /** @type {Record<string, number>} */ const want = { W: 0, U: 0, B: 0, R: 0, G: 0 };
  const o = g.payingFor && !g.payingFor.all && !g.payingFor.ability ? g.payingFor.o : null;
  for (const pip of costNow61 ? costNow61.pips : o ? parseCost(o.card?.manaCost || '').pips : []) for (const c of pip) if (c in want) want[c]++;
  const top = Object.entries(want).sort((a, b) => b[1] - a[1])[0];
  return { n, col: top && top[1] > 0 ? top[0] : C51.wantColor60(p) };
}
// (rules 62, Sprint 7) "X mana of any one color" (Kami of Whispered Hopes, Sanctum Weaver, Baldur's Gate): every unit is
// the same color, so it is chosen as the source is used: the allowed color the cost being paid (or the spell being paid
// for) needs most, else the one the hand needs most (cards51.js wantColor60), else the first allowed
/** @param {import('./engine.js').Game} g @param {any} p @param {string[]} allowed @returns {string} */
function oneColor62(g, p, allowed) {
  /** @type {Record<string, number>} */ const want = {};
  for (const c of allowed) want[c] = 0;
  const o = g.payingFor && !g.payingFor.all && !g.payingFor.ability ? g.payingFor.o : null;
  for (const pip of costNow61 ? costNow61.pips : o ? parseCost(o.card?.manaCost || '').pips : []) for (const c of pip) if (c in want) want[c]++;
  const top = Object.entries(want).sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] > 0) return top[0];
  const hand = C51.wantColor60(p);
  return allowed.includes(hand) ? hand : allowed[0];
}
// (rules 62, Sprint 7) a later mana line that counts something (effects.js line62: Baldur's Gate, Cabal Stronghold, Crypt
// of Agadeem, Arbor Adherent, The Eternity Elevator's 20+ line): how many units and their colors when it makes more than
// the first line (its cost paid from other mana, as a filter); null when the first line is better, the line isn't
// active yet (station), or the source is tapped by hand (a person uses the line as an ability: engine.js activate)
/** @param {import('./engine.js').Game} g @param {any} p @param {any} s @param {number} base */
function lineUnits62(g, p, s, base) {
  const l = s.fx.mana.line62;
  if (g.payingFor?.all || (l.gate && !g.gateOk(s, l.gate)) || l.d?.since > g.rules) return null;
  const n = Math.max(0, Math.min(g.dynValue(p, l.d, { src: s }), 99));
  if (n - l.cost <= base) return null;
  return { n, colors: l.colors, one: !!l.one, cost: l.cost };
}
// (rules 62, Sprint 7) Horizon of Progress, Reflecting Pool: "any type that a land you control could produce"; Exotic
// Orchard, Fellwar Stone: "any color that a land an opponent controls could produce" (106.7): the mana the other lands'
// own abilities make (such sources don't count each other), the colors granted to all lands, Chromatic Lantern
/** @param {import('./engine.js').Game} g @param {any} p @param {any} s @param {string[]} addCols */
// (Sprint 8, ai-evaluator S7: the planner walked every opponent's battlefield for each such source on each units() call)
// cache: one units() call's answers, by whose lands and {C}; the result doesn't depend on which source asks (sources of
// this kind are skipped)
/** @param {any} g @param {any} p @param {any} s @param {string[]} addCols @param {Map<string, string[]> | null} [cache] */
function landTypeColors62(g, p, s, addCols, cache = null) {
  const lt = s.fx.mana.landTypes62;
  const key = `${lt.who}|${lt.c ? 1 : 0}|${addCols.join('')}`;
  const hit = cache?.get(key);
  if (hit) return hit;
  const res = landTypeColors62raw(g, p, s, addCols, lt);
  cache?.set(key, res);
  return res;
}
function landTypeColors62raw(g, p, s, addCols, lt) {
  const who = lt.who === 'you' ? [p] : g.opponents(p);
  const out = new Set();
  for (const q of who) {
    const ql = q.battlefield.filter((/** @type {any} */ o) => o.fx.type.land).length;
    const any = q.battlefield.some((/** @type {any} */ o) => (o.fx.landsAnyColor && (!o.fx.landsAnyColorN || ql >= o.fx.landsAnyColorN)) || o.fx.allTypes62);
    for (const o of q.battlefield) {
      if (o === s || !o.fx.type.land || o.fx.mana?.landTypes62) continue;
      for (const c of o.fx.mana?.line62?.base || o.fx.mana?.colors || []) out.add(c);
      for (const c of o.fx.mana?.line62?.colors || []) out.add(c);
      for (const c of addCols) out.add(c);
      if (any) for (const c of COLORS) out.add(c);
    }
  }
  return [...out].filter(c => lt.c || c !== 'C');
}
/** @param {import('./engine.js').Game} g */
export function units(g, p, exclude) {
  /** @type {Map<string, string[]>} */ const ltCache63 = new Map();
  const u = p.pool.filter(x => g.spendOk(x.only)).map(x => {
    // (rules 68) mana that keeps its line's words: what it may pay for, what it does to that spell (mana68.js)
    if (x.a68) return /** @type {any} */ (M68.pool68(g, p, x) || { ref: x, colors: [], pool: true, dead68: true });
    // (Phase 2D-2, rules 25) mana tapped by hand from a restricted line: its restricted colors only for what fits
    if (x.spend25 && g.rules >= 25 && !g.payingFor?.all) {
      const bad = new Set(x.spend25.filter((/** @type {any} */ s) => !spendFits(g, s.only, x.chosenType)).flatMap((/** @type {any} */ s) => s.colors));
      return { ref: x, colors: x.colors.filter((/** @type {string} */ c) => !bad.has(c)), pool: true };
    }
    // (rules 16) Cavern of Souls mana in the pool (tapped by hand): any color for a creature spell of its chosen type,
    // which then can't be countered; {C} for anything else
    if (x.cavernType && g.rules >= 16) { const ok = cavernFor(g, x.cavernType); return { ref: x, colors: ok ? x.colors : ['C'], pool: true, ...(ok ? { cavern: true } : {}) }; }
    return { ref: x, colors: x.colors, pool: true };
  }).filter(x => !x.dead68);
  // Kinnan: nonland mana sources make one extra
  const boost = p.battlefield.some(o => o.fx.manaBoost);
  // Chromatic Lantern: lands tap for any color; Crypt Ghast, Mirari's Wake: extra mana from some sources
  const lands = p.battlefield.filter(o => o.fx.type.land).length;
  const anyColor = p.battlefield.some(o => o.fx.landsAnyColor && (!o.fx.landsAnyColorN || lands >= o.fx.landsAnyColorN));
  const boosts = p.battlefield.filter(o => o.fx.landBoost).map(o => o.fx.landBoost);
  // High Tide: islands make an extra {U} this turn
  if (p.tempBoost?.turn === g.turn) boosts.push(p.tempBoost);
  // Urborg, Yavimaya: every land also taps for another color
  const addCols = [...new Set(g.alive().flatMap(q => q.battlefield.map(o => o.fx.allLandsAdd).filter(Boolean)))];
  /** @type {Set<any>} (rules 57) the filters among the sources */
  const filters57 = new Set();
  /** @type {Set<any>} (rules 62) the creatures Springleaf Drum-style sources will tap */
  const reserved62 = new Set();
  // (is c's attack what kills q? the whole attack and each answer are worked out once for all the sources: seed 14034 spent
  // most of its minutes here. The read cache is new with rules 74.)
  /** @type {Map<any, Map<any, any>>} */ const keys62 = new Map();
  const key62 = (/** @type {any} */ q, /** @type {any} */ c) => {
    let m = keys62.get(q); if (!m) keys62.set(q, m = new Map());
    if (!m.has(c)) { const ask = () => p.agent.lethalKey(g, q, c, /** @type {any} */ (m)); m.set(c, g.rules >= 74 ? g.withEvalCache(ask) : ask()); }
    return m.get(c);
  };
  for (const s of g.sources(p, exclude)) {
    // Lion's Eye Diamond discards the hand: only worth it once the hand is (nearly) empty
    if (s.fx.mana.discardHand && p.hand.filter(c => c !== p.casting).length > 1) continue;
    // (item 211, rules 17) Chrome Mox: one mana of any of the imprinted card's colors; none with nothing imprinted,
    // a colorless card, or the card gone from exile
    const mox = g.rules >= 17 && s.fx.mana.imprintColors ? (s.imprintedObj?.zone === 'exile' ? g.colorsOf(s.imprintedObj) : []) : null;
    if (mox && !mox.length) continue;
    let n = g.manaAmount(p, s) + (boost && !s.fx.type.land ? 1 : 0);
    // (rules 50) a second line that makes more (Eldrazi Temple, Shrine, Urza's Workshop), when what is being paid fits
    const alt = g.rules >= 50 ? alt50(g, p, s) : null;
    /** @type {any} */ let plaza50 = null;
    // Blood Moon: nonbasic lands only make {R}
    const moon = s.fx.type.land && !s.fx.type.basic && g.alive().some(q => q.battlefield.some(o => o.fx.bloodMoon));
    // (rules 68) the line of this source that makes the most of what is being paid now (mana68.js)
    const l68 = g.rules >= 68 && s.fx.mana.lines68 && !moon ? M68.lines68(g, p, s, (costNow61 ? costNow61.pips : g.payingFor?.o && !g.payingFor.ability ? parseCost(g.payingFor.o.card?.manaCost || '').pips : []).flat()) : null;
    if (g.rules >= 68 && s.fx.mana.lines68 && !moon && !l68 && !(anyColor && s.fx.type.land)) continue;
    if (l68) n = l68.n * p.battlefield.reduce((/** @type {number} */ k, /** @type {any} */ o) => k * (o.fx.manaMult && (!o.fx.manaMultBasic || (s.fx.type.basic && s.fx.type.land)) ? o.fx.manaMult : 1), 1) + (boost && !s.fx.type.land ? 1 : 0);
    let colors = moon ? ['R'] : anyColor && s.fx.type.land ? COLORS : s.fx.type.land && addCols.length ? [...new Set([...s.fx.mana.colors, ...addCols])] : mox || s.fx.mana.colors;
    // (rules 62, Sprint 7) what the source's own lines make: a later line that counts something (line62) in place of the
    // first when it makes more, the first line keeping its own colors (Cabal Stronghold {C}, Baldur's Gate {C}; before,
    // every color the card can make); Horizon of Progress's "any type a land you control could produce"; Springleaf Drum's
    // creature to tap. Chromatic Lantern, Prismatic Omen, The World Tree: a land keeps its own mana ability and gains
    // "{T}: Add one mana of any color" (Wastes still makes {C}; a land whose own line makes more mana keeps that line)
    /** @type {any} */ let line62 = null, drum62 = null, mode62 = null;
    // (rules 62, 305.7, 613.1d/f) Blood Moon takes away a nonbasic land's own abilities, not the "{T}: Add one mana of any
    // color" Chromatic Lantern gives it (layer 6, after Blood Moon's layer 4): it taps for {R} or any color
    // (rules 63, Sprint 8) Prismatic Omen, Dryad: every basic land type only when newer than Blood Moon (allTypesNow63);
    // Chromatic Lantern's granted ability always (layer 6)
    if (g.rules >= 63 && moon) { if (allTypesNow63(g, s) || p.battlefield.some(o => o.fx.landsAnyColor && !o.fx.allTypes62 && (!o.fx.landsAnyColorN || lands >= o.fx.landsAnyColorN))) colors = [...COLORS]; }
    else if (g.rules >= 62 && moon && anyColor) colors = [...COLORS];
    if (l68) { colors = anyColor && s.fx.type.land && l68.n === 1 ? [...new Set([...l68.colors, ...COLORS])] : s.fx.type.land && addCols.length ? [...new Set([...l68.colors, ...addCols])] : l68.colors; if (l68.cost) filters57.add(s); }
    else if (g.rules >= 62 && !moon && !mox) {
      const m62 = s.fx.mana;
      let own = m62.line62 ? m62.line62.base : m62.colors;
      if (m62.landTypes62) own = landTypeColors62(g, p, s, addCols, ltCache63);
      if (s.fx.type.land && addCols.length) own = [...new Set([...own, ...addCols])];
      colors = anyColor && s.fx.type.land ? [...new Set([...own, ...COLORS])] : own;
      // (a land whose own line makes more than one, Ancient Tomb: its own mana or the granted one of any color, a choice
      // made as it pays: greedyPlan mode62)
      if (anyColor && s.fx.type.land && n > 1) mode62 = { mode62: s, own62: own };
      if (m62.line62) line62 = lineUnits62(g, p, s, n);
      if (m62.tapCreature62) {
        // (ai-evaluator S7) an AI seat on its turn before combat keeps back a creature whose attack is lethal (Hill Giant
        // against an opponent at 3: Agent.lethalKey)
        const pre62 = g.active === p.idx && ['untap', 'upkeep', 'draw', 'main1'].includes(g.phase) && !p.agent?.human && !!p.agent?.lethalKey && !g.sim;
        drum62 = p.battlefield.filter(c => c !== s && c !== exclude && c.fx.type.creature && !c.tapped && !reserved62.has(c)
          && !(pre62 && !c.sick && g.power(c) > 0 && g.opponents(p).some((/** @type {any} */ q) => key62(q, c))))
          .sort((a, b) => (a.fx.mana && g.canTapNow(p, a) ? 1 : 0) - (b.fx.mana && g.canTapNow(p, b) ? 1 : 0) || (b.sick ? 1 : 0) - (a.sick ? 1 : 0) || g.power(a) - g.power(b))[0] || null;
        if (!drum62) continue;
        reserved62.add(drum62);
      }
      if (!colors.length) continue;
    }
    // (rules 57, S2-2) a filter (effects.js filter57: "{1}, {T}: Add {B}{R}"): the mana it makes, each symbol its own unit;
    // its cost is paid from other mana when it is used (filterPlan57, tapForMana). Under Blood Moon it is a Mountain.
    // (rules 61, Sprint 6, 605.1a, 605.3a) Three Tree City's "{2}, {T}: Choose a color. Add an amount of mana of that color
    // equal to the number of creatures you control of the chosen type" is a mana ability: it pays costs like a filter
    // (its {2} from other mana), all of one color, offered in place of its {C} line when it makes four or more
    const tree61 = g.rules >= 61 && !moon && s.fx.mana.tree61 ? treeUnits61(g, p, s) : null;
    const f57 = g.rules >= 57 && !moon && !(s.fx.mana.tree61 && !tree61) ? s.fx.mana.filter57 : null;
    const sym57 = f57?.syms && !(anyColor && s.fx.type.land) ? f57.syms : null;
    /** @type {any} (rules 62) "X mana of any one color": the units share one color, chosen as they pay (greedyPlan ch62) */
    let one62 = null;
    if (tree61) { filters57.add(s); n = tree61.n; colors = [tree61.col]; }
    else if (line62) { if (line62.cost) filters57.add(s); n = line62.n + (boost && !s.fx.type.land ? 1 : 0); colors = line62.colors; }
    else if (f57) { filters57.add(s); if (!s.fx.mana.dyn) n = Math.round(g.manaAmount(p, s) * f57.gross / Math.max(1, s.fx.mana.amount)) + (boost && !s.fx.type.land ? 1 : 0); }
    if (alt && !moon && alt.n > n) { n = alt.n; colors = alt.colors; }
    // (rules 50) Plaza of Heroes: {C}, any color for a legendary spell, or a color among your legendary permanents
    if (g.rules >= 50 && s.fx.mana.among50 && !moon && !anyColor) {
      const leg = [...new Set(p.battlefield.filter(o => o.fx.type.legendary).flatMap(o => g.colorsOf(o)))];
      const fits = !g.payingFor?.all && spendFits(g, { spells: [['legendary']], abilities: null });
      colors = [...new Set(['C', ...leg, ...(fits || g.payingFor?.all ? ['W', 'U', 'B', 'R', 'G'] : [])])];
      // (tapped by hand: the colors only the restricted line adds keep "only for a legendary spell" in the pool)
      if (g.payingFor?.all) plaza50 = { spend25: [{ colors: ['W', 'U', 'B', 'R', 'G'].filter(c => !leg.includes(c)), only: { spells: [['legendary']], abilities: null } }] };
    }
    // (rules 51) Damping Sphere, Gemstone Caverns' luck counter, a commander's color identity (Command Tower)
    const colors0 = JSON.stringify(colors);
    ({ n, colors } = C51.manaUnits51(g, p, s, n, colors));
    // (rules-judge review of S2-2) Damping Sphere and the like change a filter land's mana: its symbols don't apply then
    const sym57x = l68?.syms ? l68.syms : sym57 && JSON.stringify(colors) === colors0 ? sym57 : null;
    if (!n) { if (drum62) reserved62.delete(drum62); continue; }
    // (rules 62, Sprint 7) Faeburrow Elder, Bloom Tender: "for each color among permanents you control, add one mana of that
    // color": one unit of each of those colors (before, each unit any color)
    const each62 = g.rules >= 62 && s.fx.mana.dyn === 'colors' && !moon && JSON.stringify(colors) === colors0 ? [...new Set(p.battlefield.flatMap(o => o.card.colors || []))].filter(c => COLORS.includes(c)) : null;
    // (rules 62, Sprint 7) "X mana of any one color" (Kami of Whispered Hopes, Sanctum Weaver): all of one color
    // (rules-judge S8 H1: a reading of a later rules version, dyn62.since, doesn't make an older game's mana one color)
    if (g.rules >= 62 && (line62 ? line62.one : s.fx.mana.one62 && !(s.fx.mana.dyn62?.since > g.rules)) && n > 1 && colors.length > 1) one62 = { one62: s, pref62: oneColor62(g, p, colors) };
    if (l68?.one && n > 1 && colors.length > 1) one62 = { one62: s, pref62: oneColor62(g, p, colors) };
    // (rules 13) Cavern of Souls: any color (and can't-be-countered) for a creature spell of the chosen type, else {C}
    // (under Blood Moon it is a Mountain, which makes {R})
    const cav = g.rules >= 13 && s.fx.mana.cavern && !moon, cavOk = cav && cavernSpell(g, s);
    // (rules 16) colors behind an unmet "activate only if you control" condition aren't offered
    if (g.rules >= 16 && s.fx.mana.cond16 && !moon) colors = manaColors16(g, p, s, colors);
    // (Phase 2D-2, rules 25) spending restrictions and activation conditions of the line that adds each color
    const r25 = g.rules >= 25 && (s.fx.mana.spend25 || s.fx.mana.cond25 || (g.rules >= 49 && s.fx.mana.cond49)) && !moon && !(anyColor && s.fx.type.land);
    if (r25) { colors = manaColors25(g, p, s, colors); if (!colors.length) continue; }
    const tag25 = plaza50 || (r25 && s.fx.mana.spend25 ? { spend25: s.fx.mana.spend25, chosenType: s.chosenType } : {});
    // (the "that spell can't be countered" rider of a line that fits what is being paid: Delighted Halfling)
    const unc25 = r25 && !g.payingFor?.all && (s.fx.mana.spend25 || []).some((/** @type {any} */ x) => x.only.uncounter && spendFits(g, x.only, s.chosenType)) ? { cavern: true } : {};
    // (rules 16: tapped by hand, it keeps both choices in the pool until the mana is spent: units() above)
    const cavHand = cav && !cavOk && g.rules >= 16 && g.payingFor?.all && !!s.chosenType;
    for (let i = 0; i < n; i++) u.push({ src: s, colors: cav ? (cavOk || cavHand ? [...COLORS, 'C'] : ['C']) : sym57x ? [sym57x[i % sym57x.length]] : each62?.length ? [each62[i % each62.length]] : colors, land: s.fx.type.land, only: s.fx.mana.only, ...(cavOk ? { cavern: true } : {}), ...(cavHand ? { cavernType: s.chosenType } : {}), ...tag25, ...(l68 ? { a68: l68.alts } : {}), ...unc25, ...(drum62 && i === 0 ? { drum62 } : {}), ...(one62 || {}), ...(mode62 ? { ...mode62, k62: i, colors: i === 0 ? colors : mode62.own62 } : {}) });
    // Utopia Sprawl, Wild Growth on this land
    if (s.fx.type.land) for (const a of g.attachments(s)) if (a.fx.auraMana) u.push({ src: s, colors: a.fx.auraMana === '*' ? COLORS : [a.fx.auraMana], land: true });
    // Abundant Growth: the enchanted land taps for any color
    if (s.fx.type.land && g.attachments(s).some(a => a.fx.auraFix)) for (const x of u) if (x.src === s) x.colors = COLORS;
    for (const b of boosts) if ((!b.monarch || g.monarch === p.idx) &&g.isA(s, b.what === 'nonland permanent' ? 'nonland' : b.what) && (!b.onlyC || s.fx.mana.colors.includes('C'))) u.push({ src: s, colors: b.sym ? [b.sym] : colors, land: s.fx.type.land });
  }
  // Cryptolith Rite, Enduring Vitality: every creature taps for any color
  if (p.battlefield.some(o => o.fx.manaAnthem || o.fx.attachMana)) {
    // (Incubation Druid-style: only creatures with a counter on them)
    const kinds = new Set(p.battlefield.map(o => o.fx.manaAnthem).filter(Boolean));
    // (Gemhide Sliver, Esika: only creatures of a kind)
    const tribal = [...kinds].filter(k => typeof k === 'object');
    for (const c of p.battlefield) {
      if (c === exclude || !c.fx.type.creature || c.fx.mana || c.tapped || !g.canTapNow(p, c) || g.locked49(c) || reserved62.has(c)) continue;
      // (Incubation Druid: creatures with counters; Jaheira: tokens; Ashaya: nontoken creatures are Forests)
      const any = kinds.has(true) || (kinds.has('counters') && c.counters > 0) || (kinds.has('tokensAny') && c.token) || g.attachments(c).some(a => a.fx.attachMana)
        || tribal.some(k => g.isA(c, k.tribe) && (!k.other || !c.fx.manaAnthem));
      const ok = any || (kinds.has('tokens') && c.token) || (kinds.has('G') && !c.token);
      if (ok) u.push({ src: c, colors: any ? COLORS : ['G'], land: false });
    }
  }
  if (g.rules >= 68) P68.grants68(g, p, u, exclude);
  // (rules 57) every unit a filter makes, its own or added to it, is made only once its cost is paid
  if (filters57.size) for (const x of u) if (x.src && !x.pool && filters57.has(x.src)) x.filter57 = true;
  // Spirit Guides: exile from hand for one mana (used last)
  // (rules 59, rules-judge: a Spirit Guide can't pay for its own casting, 601.2a: it is already on the stack)
  for (const c of p.hand) if (c.fx.handMana && !(g.rules >= 59 && c === g.payingFor?.o)) for (const col of c.fx.handMana) u.push({ guide: c, colors: [col] });
  // Chromatic Orrery: mana can be spent as though it were any color
  if (p.battlefield.some(o => o.fx.anyColorSpend) || C50.anyColorMana50(g)) for (const x of u) x.colors = [...COLORS, 'C'];
  return u;
}
// The mana one permanent would make if tapped now (restricted mana included; it keeps its restriction in the pool)
/** @param {import('./engine.js').Game} g */
export function manaUnitsOf(g, p, o) {
  const prev = g.payingFor;
  g.payingFor = { all: true };
  try { return g.units(p).filter(u => u.src === o && !u.convoke); } finally { g.payingFor = prev; }
}
// Tapping a permanent for mana by hand: the mana goes into the pool, which empties at the end of the step
/** @param {import('./engine.js').Game} g */
// (rules 63, Sprint 8, 106.1b) choice: a person's own answer when tapping by hand (HumanAgent.tapChoice63): ch63, the color
// of "X mana of any one color"; mode63, a land's own mana or the one of any color Chromatic Lantern grants
/** @param {any} [choice] */
export function tapForMana(g, p, o, choice = null) {
  const us = g.manaUnitsOf(p, o);
  if (!us.length) return false;
  // (rules 57, S2-2) a filter's cost ("{1}, {T}: Add {B}{R}") is paid first, from the pool or other sources
  const f57 = us.some(u => u.filter57) ? { cost: filterCost62(o) } : null;
  if (f57) {
    const prev = g.payingFor;
    g.payingFor = { ability: true, o };
    let plan;
    try { plan = g.planPayment(p, { generic: f57.cost, pips: [], x: 0 }, 0, o); } finally { g.payingFor = prev; }
    if (!plan) return false;
    g.commitPayment(p, plan);
    g.payingFor = prev;
  }
  const before = p.pool.length;
  const trig = g.queue.length;
  /** @type {any} */ const plan63 = { units: us, used: new Set(), srcs: [o] };
  if (g.rules >= 63 && choice) {
    const one = us.find(u => u.one62), md = us.find(u => u.mode62);
    if (one && choice.ch63 && one.colors.includes(choice.ch63)) plan63.ch62 = new Map([[one.one62, choice.ch63]]);
    if (md && (choice.mode63 === 'any' || choice.mode63 === 'own')) plan63.ch62 = new Map([[md.mode62, choice.mode63]]);
  }
  g.commitPayment(p, plan63);
  // Remember what it added, so the tap can be taken back while that mana is unspent (not a source that
  // left the battlefield or discarded a hand, nor one whose tapping set off a trigger)
  // (rules 57: nor a filter, whose cost was paid)
  // (rules 63, rules-judge S8 H2: nor a source that put a counter on itself, Glittering Stockpile's stash counter)
  o.manualTap = !f57 && !o.fx.rider67 && !(g.rules >= 62 && o.fx.mana?.tapCreature62) && !(g.rules >= 63 && o.fx.mana?.stash63) && o.zone === 'battlefield' && !o.fx.mana?.discardHand && g.queue.length === trig ? { turn: g.turn, phase: g.phase, units: p.pool.slice(before) } : null;
  const txt = us.map(u => (u.colors.length > 1 ? '{any}' : `{${u.colors[0]}}`)).join('');
  g.log(`${g.pn(p)} taps ${g.cn(o)} for ${txt}${us.some(u => u.only) ? ` (only for creature ${us[0].only === 'creatureSpell' ? 'spells' : 'abilities'})` : ''}`, { kind: 'minor' });
  g.emit('update');
  return true;
}
// Taking a tap back: a source you tapped by hand this step, whose mana is all still in your pool,
// that didn't sacrifice itself or set off a "becomes tapped" trigger
/** @param {import('./engine.js').Game} g */
export function canUntapForMana(g, p, o) {
  const t = o.manualTap;
  return !!t && o.tapped && o.zone === 'battlefield' && o.controller === p.idx && t.turn === g.turn && t.phase === g.phase && t.units.every(u => p.pool.includes(u));
}
/** @param {import('./engine.js').Game} g */
export function untapForMana(g, p, o) {
  if (!g.canUntapForMana(p, o)) return false;
  const t = o.manualTap;
  p.pool = p.pool.filter(u => !t.units.includes(u));
  o.tapped = false;
  o.manualTap = null;
  g.log(`${g.pn(p)} untaps ${g.cn(o)} and takes its mana back`, { kind: 'minor' });
  g.emit('update');
  return true;
}
/** @param {import('./engine.js').Game} g */
export function poolText(g, p) { return (p.pool || []).map(x => (x.colors.length > 1 ? '{any}' : `{${x.colors[0]}}`)).join(''); }
// A mana combo gives its controller unbounded mana for the rest of the turn
/** @param {import('./engine.js').Game} g */
export function infinite(g, p) { return p.infiniteMana === g.turn && g.active === p.idx; }
// (rules 22) The colors of the mana a loop added to the pool between two snapshots of it (p.pool before, after)
export function loopColors(before, after) {
  const was = new Set(before);
  return [...new Set(after.filter(u => !was.has(u)).flatMap(u => u.colors || []))];
}
// (rules 57) what a filter's own cost is; (rules 62) a source is a filter only through its counting line (line62)
/** @param {any} s @returns {number} */
const filterCost62 = s => M68.COST68.get(s) ?? s.fx.mana.filter57?.cost ?? s.fx.mana.line62?.cost ?? 0;
/** @param {import('./engine.js').Game} g */
export function availableMana(g, p) {
  if (g.infinite(p)) return 99;
  const us0 = g.units(p);
  // (rules 62, 118.3) a Springleaf Drum whose only creature to tap is itself a mana source: one mana for the two
  const us = g.rules >= 62 ? us0.filter(u => !(u.drum62 && us0.some(x => x.src === u.drum62))) : us0;
  if (g.rules < 57 || !us.some(u => u.filter57)) return us.length;
  // (rules 57) a filter adds what it makes less its cost, once some other mana can start paying for filters
  const plain = us.filter(u => !u.filter57).length;
  const by = new Map();
  for (const u of us) if (u.filter57) by.set(u.src, (by.get(u.src) || 0) + 1);
  const costs = [...by.keys()].map(s => filterCost62(s));
  if (!costs.length || plain < Math.min(...costs)) return plain;
  return plain + [...by].reduce((n, [s, k]) => n + Math.max(0, k - filterCost62(s)), 0);
}
// avoid: colors needed by spells still to be cast this turn, kept back when paying generic costs
// help: extra one-shot payers for this spell (convoke creatures, delve graveyard cards)
/** @param {import('./engine.js').Game} g
 * @param {any} p @param {any} cost @param {number} [extra] @param {any} [exclude] @param {Set<string> | null} [avoid] @param {any[]} [help]
 */
export function planPayment(g, p, cost, extra = 0, exclude = null, avoid = null, help = []) {
  // (rules 73) "Spend only black mana on X"
  if (extra > 0 && g.rules >= 73 && g.payingFor?.o?.fx.xOnly73) { cost = { ...cost, pips: [...cost.pips, ...Array.from({ length: extra }, () => [g.payingFor.o.fx.xOnly73])] }; extra = 0; }
  if (g.infinite(p)) {
    // (rules 22) Unbounded mana is of the colors the loop made: it pays generic mana, two-brid symbols and symbols of
    // those colors; any other colored symbol is paid from real sources, or the cost can't be paid. (Before rules 22,
    // and for the old combo shortcut, which records no colors, it paid everything.)
    const cols = g.rules >= 22 ? p.infiniteColors : null;
    if (!cols) return { free: true };
    const rest = cost.pips.filter((/** @type {any} */ x) => !x.two && !x.some((/** @type {string} */ c) => cols.includes(c)));
    if (!rest.length) return { free: true };
    const plan = planReal(g, p, { generic: 0, pips: rest, x: 0 }, 0, exclude, avoid, help);
    return plan ? { ...plan, unbounded: true } : null;
  }
  return planReal(g, p, cost, extra, exclude, avoid, help);
}
/** The payment from p's real mana: pool and untapped sources @param {import('./engine.js').Game} g */
function planReal(g, p, cost, extra, exclude, avoid, help) {
  // (rules 61: the cost being paid picks Three Tree City's color, treeUnits61)
  const prev61 = costNow61;
  costNow61 = g.rules >= 61 ? cost : null;
  let units;
  try { units = g.units(p, exclude).concat(help); } finally { costNow61 = prev61; }
  // (rules 12) Phyrexian and two-brid symbols have two ways to be paid: planTagged tries them
  if (g.rules >= 12 && cost.pips.some((/** @type {any} */ x) => x.phy || x.two)) return planTagged(g, p, units, cost, extra, avoid);
  return greedyPlan(units, cost.pips, cost.generic + extra, avoid);
}
// How many Phyrexian symbols p can pay with life: 2 life each, never going below 1 life (Phase 2D's rule; the
// Comprehensive Rules (119.4) would let a player pay down to 0)
// (rules 13: none while the player's life total can't change, 119.8; lifeLock is only ever set from rules 13)
export const lifeSymbolsMax = p => (p.lifeLock || p.noPayLife72 ? 0 : Math.max(0, Math.floor(((p.life || 0) - 1) / 2)));
// (rules 12) A cost with Phyrexian ({B/P}: its color or 2 life) or two-brid ({2/W}: its color or {2}) symbols. Every way
// of paying is checked before anything is paid; the plan says how much life (plan.life) goes with the mana.
//   g.payLife: how many Phyrexian symbols the payer chose to pay with life (Game.choosePhyrexian); unset, as few as
//   possible (mana first). Two-brid symbols: the plan that taps the fewest new sources (mana already floating first),
//   then the one using the fewest mana units, so {2/W} takes a {W} when there is one and {2} otherwise.
/** @param {import('./engine.js').Game} g */
function planTagged(g, p, units, cost, extra, avoid) {
  const phy = cost.pips.filter((/** @type {any} */ x) => x.phy);
  const two = cost.pips.filter((/** @type {any} */ x) => x.two && !x.phy);
  const plain = cost.pips.filter((/** @type {any} */ x) => !x.phy && !x.two);
  const most = Math.min(phy.length, lifeSymbolsMax(p));
  const ks = g.payLife != null ? [g.payLife] : Array.from({ length: most + 1 }, (_, k) => k);
  // (which symbols, not just how many: Reaper King with a Plains and an Island pays {2/W} and {2/U} with them and the
  // other three with {2}; every subset is tried, and costs have few such symbols)
  const subsets = n => Array.from({ length: 2 ** n }, (_, m) => m);
  const bits = m => { let c = 0; for (; m; m &= m - 1) c++; return c; };
  for (const k of ks) {
    if (k < 0 || k > most) continue;
    let best = null;
    for (const lm of subsets(phy.length)) {
      if (bits(lm) !== k) continue;
      const phyMana = phy.filter((_, i) => !(lm & (1 << i)));
      for (const tm of subsets(two.length)) {
        const generic = cost.generic + extra + two.filter((_, i) => tm & (1 << i)).reduce((/** @type {number} */ s, /** @type {any} */ x) => s + x.two, 0);
        const plan = greedyPlan(units, [...plain, ...two.filter((_, i) => !(tm & (1 << i))), ...phyMana], generic, avoid);
        if (!plan) continue;
        const fresh = [...plan.used].filter(i => !units[i].pool).length;
        if (!best || fresh < best.fresh || (fresh === best.fresh && plan.used.size < best.plan.used.size)) best = { plan, fresh };
      }
    }
    if (best) return { ...best.plan, life: 2 * k, lifeSymbols: k };
  }
  return null;
}
// (rules 12) The numbers of Phyrexian symbols that could be paid with life for this cost, each a complete payment
/** @param {import('./engine.js').Game} g */
export function phyrexianOptions(g, p, cost, extra = 0, exclude = null, help = []) {
  if (g.infinite(p)) return [0];
  const out = [];
  const prev = g.payLife;
  try {
    for (let k = 0; k <= Math.min(cost.pips.filter((/** @type {any} */ x) => x.phy).length, lifeSymbolsMax(p)); k++) { g.payLife = k; if (g.planPayment(p, cost, extra, exclude, null, help)) out.push(k); }
  } finally { g.payLife = prev; }
  return out;
}
// The greedy plan: colored pips first (the narrowest first), then generic, preferring floating mana, the same
// source again, and sources that make one color
// (rules 57) pre: units already spent on filters' costs (used) and units that can't be used (block: filters not activated)
/** @param {any[]} units @param {any[]} pips @param {number} generic @param {any} avoid @param {any} [pre] @returns {any} */
function greedyPlan(units, pips, generic, avoid, pre = null) {
  if (!pre && units.some(u => u.filter57)) return filterPlan57(units, pips, generic, avoid);
  // (rules 62, Sprint 7) sources with a choice made as they are used: "X mana of any one color" (one62: which color) and a
  // land under Chromatic Lantern whose own line makes more than one (mode62: its own mana, or one of any color). Every
  // choice is tried (the preferred first), so the result doesn't depend on the order of the battlefield
  if (!pre?.ch62) {
    /** @type {Map<any, string[]>} */ const groups = new Map();
    for (const u of units) {
      if (u.one62 && !groups.has(u.one62)) groups.set(u.one62, [u.pref62, ...u.colors.filter((/** @type {string} */ c) => c !== u.pref62)]);
      if (u.mode62 && !groups.has(u.mode62)) groups.set(u.mode62, ['own', 'any']);
    }
    if (groups.size) {
      const keys = [...groups.keys()];
      /** @type {Map<any, string>[]} */ let combos = [new Map()];
      keys.forEach((k, j) => {
        const opts = j < 3 ? /** @type {string[]} */ (groups.get(k)) : [/** @type {string[]} */ (groups.get(k))[0]];
        combos = combos.flatMap(m => opts.map(o => new Map([...m, [k, o]])));
      });
      for (const ch62 of combos) { const r = greedyPlan(units, pips, generic, avoid, { ...(pre || {}), ch62 }); if (r) return r; }
      return null;
    }
  }
  /** @type {Map<any, string>} */ const ch62 = pre?.ch62 || new Map();
  /** @type {Set<any>} (rules 62) creatures a Springleaf Drum unit in this plan taps (they can't also tap for their own mana) */
  const busy62 = new Set();
  const used = new Set(pre?.used || []);
  const block = pre?.block || null;
  const srcs = new Set(pre?.srcs || []);
  // (the units that paid a colored pip: a painland tapped for colored mana hurts, for {C} it doesn't)
  const colored = new Set();
  const colsOf = (/** @type {any} */ u) => (u.one62 ? [/** @type {string} */ (ch62.get(u.one62))] : u.mode62 ? (ch62.get(u.mode62) === 'any' ? u.colors : u.own62) : u.colors);
  const off62 = (/** @type {any} */ u) => (u.mode62 && ch62.get(u.mode62) === 'any' && u.k62 > 0) || (u.drum62 && srcs.has(u.drum62)) || (u.src && busy62.has(u.src));
  const pick = (/** @type {(u: any) => boolean} */ ok, generic = false, /** @type {string[] | null} */ pip = null) => {
    let best = -1, bs = -1e9;
    units.forEach((u, i) => {
      if (used.has(i) || block?.has(i) || off62(u) || !ok(u)) return;
      let s = 0;
      if (u.pool) s += 100;
      if (u.src && srcs.has(u.src)) s += 50;
      s -= colsOf(u).length * 2;
      if (u.land) s += 1;
      if (u.src?.fx.mana?.sac) s -= 20;
      if (u.src?.fx.type.creature) s -= 1;
      if (u.convoke || u.delve) s -= 15;
      if (u.guide) s -= 25;
      if (generic && avoid?.size && u.colors.some(c => avoid.has(c))) s -= 30;
      if (s > bs) { bs = s; best = i; }
    });
    if (best < 0) return false;
    used.add(best);
    if (!generic) colored.add(best);
    if (units[best].drum62) busy62.add(units[best].drum62);
    if (units[best].src) srcs.add(units[best].src);
    return true;
  };
  for (const pip of [...pips].sort((a, b) => a.length - b.length)) if (!pick(u => pip.some(c => colsOf(u).includes(c)), false, pip)) return null;
  for (let i = 0; i < generic; i++) if (!pick(() => true, true)) return null;
  return { units, used, srcs: [...srcs], colored, ch62 };
}
// (rules 57, S2-2, 605.1a, 106.12) Filters ("{1}, {T}: Add {B}{R}"): a filter's mana is there only after its cost is paid
// from other mana: the pool, a land, another source, or another filter whose own cost was paid first (a chain never
// pays for itself). The payment without filters is tried first, then with the fewest filters: their costs are paid
// first, from the mana the cost being paid needs least, and the cost itself from what is left.
/** @param {any[]} units @param {any[]} pips @param {number} generic @param {any} avoid */
function filterPlan57(units, pips, generic, avoid) {
  const all = units.map((_, i) => i);
  const isF = (/** @type {number} */ i) => !!units[i].filter57;
  const plain = greedyPlan(units, pips, generic, avoid, { block: new Set(all.filter(isF)) });
  if (plain) return plain;
  const filters = [...new Set(all.filter(isF).map(i => units[i].src))].slice(0, 6);
  const want = new Set(pips.flat());
  const bits = (/** @type {number} */ m) => { let c = 0; for (; m; m &= m - 1) c++; return c; };
  const masks = Array.from({ length: 2 ** filters.length - 1 }, (_, m) => m + 1).sort((a, b) => bits(a) - bits(b) || a - b);
  // (how little a unit is wanted for a filter's cost: not a color the cost needs, few colors, already floating, not
  // another filter's mana, nothing sacrificed or exiled for it)
  const spare = (/** @type {any} */ u) => (u.colors.some((/** @type {string} */ c) => want.has(c)) ? -20 : 0) - u.colors.length + (u.pool ? 3 : 0) - (u.filter57 ? 10 : 0) - (u.src?.fx.mana?.sac ? 20 : 0) - (u.guide ? 25 : 0);
  // (rules-judge review of S2-2) restricted mana can't pay a filter's cost (106.6): it was offered because it fits the
  // spell, not the filter's ability
  const free = (/** @type {any} */ u) => !u.convoke && !u.delve && !u.only && !u.spend25 && !u.cavern && !u.cavernType;
  // every order of the filters (a filter's mana may pay a later one's cost) and every way of paying each cost, within a
  // budget: one greedy choice missed payable costs ({U}{U}{B} from Dimir Signet, Island and Swamp)
  const perms = (/** @type {any[]} */ xs) => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map(r => [x, ...r])));
  const combos = (/** @type {number[]} */ xs, /** @type {number} */ k) => { /** @type {number[][]} */ const out = []; const go = (/** @type {number} */ st, /** @type {number[]} */ cur) => { if (out.length > 60) return; if (cur.length === k) { out.push(cur); return; } for (let i = st; i < xs.length; i++) go(i + 1, [...cur, xs[i]]); }; go(0, []); return out; };
  let budget = 400;
  for (const mask of masks) {
    const on = filters.filter((_, j) => mask & (1 << j));
    const block = new Set(all.filter(i => isF(i) && !on.includes(units[i].src)));
    for (const order of perms(on).slice(0, 24)) {
      /** @returns {any} */
      const assign = (/** @type {number} */ k, /** @type {Set<number>} */ used, /** @type {Set<any>} */ srcs, /** @type {Set<any>} */ paid) => {
        if (budget-- <= 0) return null;
        if (k === order.length) {
          const plan = greedyPlan(units, pips, generic, avoid, { used: new Set(used), block, srcs: new Set(srcs) });
          // (rules-judge review) the units that paid filter costs went to the filters' abilities, not to the spell
          if (plan) plan.costUsed57 = new Set(used);
          return plan;
        }
        const fl = order[k], cost = filterCost62(fl);
        const cand = all.filter(i => !used.has(i) && !block.has(i) && free(units[i]) && (!isF(i) || (paid.has(units[i].src) && units[i].src !== fl)))
          .sort((x, y) => spare(units[y]) - spare(units[x]) || x - y).slice(0, 8);
        if (cand.length < cost) return null;
        for (const pick of combos(cand, cost)) {
          const u2 = new Set(used), s2 = new Set(srcs);
          for (const i of pick) { u2.add(i); if (units[i].src) s2.add(units[i].src); }
          const r = assign(k + 1, u2, s2, new Set([...paid, fl]));
          if (r) return r;
        }
        return null;
      };
      const plan = assign(0, new Set(), new Set(on), new Set());
      if (plan) return plan;
    }
  }
  return null;
}
// (rules 62) the colors an unspent unit goes into the pool with: the color chosen for a one-color source (or its
// preferred one, tapped by hand), a Lantern land's own mana unless the plan used its any-color ability
/** @param {any} plan @param {any} u @returns {string[]} */
const poolColors62 = (plan, u) => (u.one62 ? [plan.ch62?.get(u.one62) || u.pref62] : u.mode62 ? (plan.ch62?.get(u.mode62) === 'any' ? u.colors : u.own62) : u.colors);
/** @param {import('./engine.js').Game} g */
export function commitPayment(g, p, plan) {
  if (plan.free) return;
  // (rules 12) Phyrexian symbols paid with life: paid, not dealt as damage; it is life lost (119.4, 119.3) and
  // triggers "whenever you lose life". The plan was checked whole before anything is paid.
  if (plan.life) {
    p.life -= plan.life; P73.paid73(g, p, plan.life);
    g.emit('life', { p: p.idx, d: -plan.life });
    g.log(`${g.pn(p)} pays ${plan.life} life for ${plan.lifeSymbols === 1 ? 'a Phyrexian mana symbol' : `${plan.lifeSymbols} Phyrexian mana symbols`}`, { kind: 'minor', rule: '107.4f' });
  }
  const usedPool = new Set();
  plan.units.forEach((u, i) => { if (u.pool && plan.used.has(i)) usedPool.add(u.ref); });
  p.pool = p.pool.filter(x => !usedPool.has(x));
  for (const s of plan.srcs) {
    s.tapped = true;
    // (rules 62, Sprint 7) Springleaf Drum: "Tap an untapped creature you control" is part of the cost (units: drum62)
    let noDrum62 = false;
    if (g.rules >= 62 && s.fx.mana?.tapCreature62 && plan.units.some((/** @type {any} */ u) => u.src === s && !u.convoke)) {
      const want = plan.units.find((/** @type {any} */ u) => u.src === s && u.drum62)?.drum62;
      const c = want && !want.tapped && want.zone === 'battlefield' && want.controller === p.idx ? want : p.battlefield.find(x => x !== s && x.fx.type.creature && !x.tapped);
      if (c) { c.tapped = true; g.fire('tapped', { o: c, p: p.idx }); g.log(`${g.pn(p)} taps ${g.cn(c)} for ${g.cn(s)}'s cost`, { kind: 'minor' }); }
      // (no creature left to tap: the cost can't be paid, so the Drum makes no mana; the planner never counts on it, 118.3)
      else { noDrum62 = true; s.tapped = false; g.log(`${g.cn(s)}: no untapped creature to tap, no mana`, { kind: 'minor', rule: '118.3' }); }
    }
    if (s.fx.watch?.length || p.battlefield.some(x => x.fx.watch?.some(w => w.ev === 'tapped'))) g.fire('tapped', { o: s, p: p.idx });
    // (rules 50) The Warring Triad mills a card as it is tapped for mana
    C50.manaTapped50(g, p, s);
    // (rules 51) Remote Farm: a depletion counter is removed, and it is sacrificed with the last
    C51.tappedForMana51(g, p, s);
    // (rules 63, Sprint 8) Glittering Stockpile: "{T}: Add {R}. Put a stash counter on this artifact."
    if (g.rules >= 63 && s.fx.mana?.stash63 && s.zone === 'battlefield' && plan.units.some((/** @type {any} */ u) => u.src === s && !u.convoke)) {
      const k = g.moreCounters(s, 1, 'stash', 'effect', p.idx);
      (s.named ||= {}).stash = (s.named.stash || 0) + k;
      g.log(`${g.cn(s)} gets a stash counter (${s.named.stash})`, { kind: 'minor' });
    }
    // (rules 50) "whenever a player taps a land / an artifact for mana" (Manabarbs, Treasure Nabber)
    if (g.rules >= 50 && plan.units.some((u) => u.src === s && !u.convoke)) g.fire('manaTap50', { o: s, p: p.idx });
    if (g.rules >= 67 && s.fx.rider67) P67.rider67(g, p, s, plan);
    if (g.rules >= 68 && s.fx.mana?.lines68) M68.pay68(g, p, s, plan.units.filter((/** @type {any} */ u) => u.src === s));
    plan.units.forEach((u, i) => { if (u.src === s && !noDrum62 && !plan.used.has(i) && !u.convoke && !(u.mode62 && plan.ch62?.get(u.mode62) === 'any' && u.k62 > 0)) p.pool.push({ colors: poolColors62(plan, u), only: u.only, ...(u.a68 ? { a68: u.a68 } : {}), ...(g.rules >= 68 && s.fx.subtypes.includes('treasure') ? { treasure68: true } : {}), ...(u.cavernType ? { cavernType: u.cavernType } : {}), ...(u.spend25 ? { spend25: u.spend25, chosenType: u.chosenType } : {}) }); });
    // (rules 6) Painlands, Talismans: colored mana deals damage to you; Ancient Tomb, Mana Confluence: any mana
    // (rules 62) a painland under Chromatic Lantern makes its colored mana with the granted ability: no damage
    const lands62 = p.battlefield.filter(x => x.fx.type.land).length;
    // (and a land like Ancient Tomb whose plan used the granted ability: greedyPlan mode62)
    const lantern62 = g.rules >= 62 && s.fx.type.land && ((!!s.fx.mana?.pain?.colored && p.battlefield.some(x => x.fx.landsAnyColor && (!x.fx.landsAnyColorN || lands62 >= x.fx.landsAnyColorN))) || plan.ch62?.get(s) === 'any');
    const pain = lantern62 ? null : s.fx.mana?.pain;
    if (pain && g.rules >= 6 && plan.units.some((u, i) => u.src === s && !u.convoke && (!pain.colored || !plan.used.has(i) || (plan.colored?.has(i) && u.colors.some(c => c !== 'C'))))) {
      if (pain.life) { p.life -= pain.n; g.emit('life', { p: p.idx, d: -pain.n }); g.log(`${g.pn(p)} pays ${pain.n} life for ${g.cn(s)}'s mana`, { kind: 'minor' }); }
      else { g.damagePlayer(p, pain.n, s, false); g.log(`${g.cn(s)} deals ${pain.n} damage to ${g.pn(p)}`, { kind: 'minor' }); }
    }
    if (s.fx.mana?.sac) { g.move(s, 'graveyard'); g.fire('sac', { o: s, p: p.idx }); }
    if (s.fx.mana?.discardHand) {
      const hand = p.hand.filter(c => c !== p.casting);
      g.discard(p, hand, null);
      g.log(`${g.pn(p)} discards their hand${hand.length ? ` (${hand.length} card${hand.length === 1 ? '' : 's'})` : ''} for ${g.cn(s)}'s mana`, { kind: 'minor' });
    }
  }
  const guides = [...new Set(plan.units.filter((u, i) => u.guide && plan.used.has(i)).map(u => u.guide))];
  for (const o of guides) { g.move(o, 'exile'); g.log(`${g.pn(p)} exiles ${g.cn(o)} from their hand for mana`, { kind: 'minor' }); }
  const delved = plan.units.filter((u, i) => u.delve && plan.used.has(i)).map(u => u.delve);
  for (const o of delved) g.move(o, 'exile');
  if (delved.length) g.log(`${g.pn(p)} exiles ${delved.length} card${delved.length === 1 ? '' : 's'} from their graveyard (delve)`, { kind: 'minor', rule: '702.66a' });
  g.payingFor = null;
}
// Convoke creatures and delve cards that can help pay for this spell
/** @param {import('./engine.js').Game} g */
export function helpUnits(g, p, o) {
  const out = [];
  // (Dazzling Theater, Hoarding Broodlord: some spells you cast have convoke)
  const convoke = o.fx.convoke || (g.rules >= 68 && P68.spellKw68(g, p, o, 'convoke')) || p.battlefield.some(s => s.fx.convokeGrant === 'creature' ? o.fx.type.creature : s.fx.convokeGrant === 'exile' && o.zone === 'exile');
  if (convoke) for (const c of p.battlefield) if (c.fx.type.creature && !c.tapped && !c.fx.mana) out.push({ src: c, colors: [...(c.card.colors || []), 'C'], convoke: true });
  if (o.fx.delve || (g.rules >= 68 && P68.spellKw68(g, p, o, 'delve'))) for (const c of p.graveyard) if (c !== o) out.push({ delve: c, colors: [] });
  // Improvise: tap artifacts that aren't mana sources for generic mana
  if (o.fx.kw.has('improvise') || (g.rules >= 68 && P68.spellKw68(g, p, o, 'improvise')) || (!o.fx.type.artifact && p.battlefield.some(s => s.fx.improviseAll))) for (const c of p.battlefield) if (c.fx.type.artifact && !c.tapped && !c.fx.mana) out.push({ src: c, colors: [], convoke: true });
  return out;
}
// A spell description from card text: "black", "green permanent", "aura, equipment, or vehicle", "zombie"
/** @param {import('./engine.js').Game} g */
export function spellIs(g, o, what) {
  if (!what || what === 'any') return true;
  const COLOR = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
  return what.split(/,? or |, /).some(alt => alt.trim().split(/\s+/).every(w => {
    if (COLOR[w]) return (o.card.colors || []).includes(COLOR[w]);
    if (w === 'permanent') return o.fx.type.permanent;
    if (w === 'multicolored') return (o.card.colors || []).length > 1;
    if (w === 'colorless') return !(o.card.colors || []).length;
    if (w === 'historic') return o.fx.type.artifact || o.fx.type.legendary || o.fx.subtypes.includes('saga');
    if (w === 'vehicle' || w === 'aura' || w === 'equipment') return o.fx.subtypes.includes(w) || !!o.fx.type[w];
    return g.isA(o, w);
  }));
}
// How many permanents p controls of a type or subtype ("creature", "elf", "artifact creature")
/** @param {import('./engine.js').Game} g */
export function countControlled(g, p, what) { return p.battlefield.filter(o => g.isA(o, what)).length; }
const COLOR_WORDS = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
/** (rules 61) the basic land types and their mana (305.6) @type {Record<string, string>} */
const LAND_TYPE61 = { forest: 'G', swamp: 'B', island: 'U', mountain: 'R', plains: 'W', plain: 'W' };
/** (rules 61) Does a permanent make every land that basic land type too (fx.allLandsAdd)? @param {import('./engine.js').Game} g @param {string} col */
const addedLandType61 = (g, col) => g.alive().some(q => q.battlefield.some(s => s.fx.allLandsAdd === col));
/** (rules 63, Sprint 8, 613.7, 613.8, 305.7) Prismatic Omen and Dryad of the Ilysian Grove ("lands you control are every
 * basic land type in addition to their other types") against Blood Moon and Magus of the Moon ("nonbasic lands are
 * Mountains"): both apply in layer 4 and neither depends on the other, so they apply in timestamp order. A nonbasic land
 * is every basic land type (and taps for each color, 305.6) only when an Omen is newer than the newest Blood Moon; an
 * older Omen's types are replaced by Blood Moon's Mountain. (Urborg and Yavimaya, lands themselves, lose their ability
 * to Blood Moon whatever the order, 613.8a: layers.js.) Before rules 63, any Omen applied.
 * @param {import('./engine.js').Game} g @param {any} o */
export function allTypesNow63(g, o) {
  const omens = g.players[o.controller]?.battlefield.filter((/** @type {any} */ s) => s.fx.allTypes62) || [];
  if (!omens.length) return false;
  if (g.rules < 63 || o.fx.type.basic) return true;
  let moon = -Infinity;
  for (const q of g.players) for (const s of q.battlefield) { const f = s.fxFull40 || s.fx; if (f.bloodMoon && !(f.type.land && !f.type.basic)) moon = Math.max(moon, s.ts ?? 0); }
  return omens.some((/** @type {any} */ s) => (s.ts ?? 0) > moon);
}
/** @param {import('./engine.js').Game} g */
export function isA(g, o, what) {
  if (!what || what === 'permanent' || what === 'any') return true;
  return what.split(/\s+/).every(w => {
    if (g.rules >= 74 && o.zone !== 'battlefield' && P74.also74(g, o, w)) return true;
    // (rules 50) Mycosynth Lattice: every permanent is an artifact
    if (w === 'artifact' && C50.allArtifacts50(g, o)) return true;
    if (w === 'nontoken') return !o.token;
    if (w === 'token') return o.token;
    if (w === 'nonland') return !o.fx.type.land;
    if (w === 'noncreature') return !o.fx.type.creature;
    if (w in o.fx.type) return o.fx.type[w];
    // (rules 7) colors: "blue creature" (Grand Architect), "white permanent"…
    if (g.rules >= 7 && w in COLOR_WORDS) return g.colorsOf(o).includes(COLOR_WORDS[w]);
    // (rules 61, Sprint 6, 205.1b, 305.6) "Each land is a Forest in addition to its other land types" (Yavimaya, Cradle of
    // Growth; Urborg, Tomb of Yawgmoth): every land on the battlefield has that land type too (Enchant Forest, "Forests
    // you control"); before, only the mana
    if (g.rules >= 61 && o.fx.type.land && o.zone === 'battlefield' && w.replace(/s$/, '') in LAND_TYPE61 && addedLandType61(g, LAND_TYPE61[w.replace(/s$/, '')])) return true;
    // (rules 62, Sprint 7, 305.7) Prismatic Omen, Dryad of the Ilysian Grove: "Lands you control are every basic land type
    // in addition to their other types" (Cabal Coffers, "Swamps you control"); before, only the mana
    // (rules 63: against Blood Moon, in timestamp order: allTypesNow63)
    if (g.rules >= 62 && o.fx.type.land && o.zone === 'battlefield' && w.replace(/s$/, '') in LAND_TYPE61 && allTypesNow63(g, o)) return true;
    // (rules 64, Sprint 9) a creature type it gained until end of turn (Allosaurus Shepherd: Dinosaur)
    if (g.rules >= 64 && o.subTurn64?.turn === g.turn && o.zone === 'battlefield' && (o.subTurn64.subs.includes(w) || o.subTurn64.subs.includes(w.replace(/s$/, '')))) return true;
    if (g.rules >= 67 && o.addSub67?.includes(w) && o.zone === 'battlefield') return true;
    // (rules 81) "becomes a blue Dragon Illusion": its other creature types are gone for the turn
    if (g.rules >= 81 && o.only64 === g.turn && o.subTurn64?.turn === g.turn && o.zone === 'battlefield' && !OTHER_TYPES.has(w) && !OTHER_TYPES.has(w.replace(/s$/, ''))) return false;
    if (g.rules >= 68 && o.zone !== 'battlefield' && !OTHER_TYPES.has(w) && P68.offType68(g, o, w)) return true;
    // (rules 67, 205.3g) a changeling has every creature type, not "Food" or "Equipment"
    if (g.rules >= 67 && (OTHER_TYPES.has(w) || OTHER_TYPES.has(w.replace(/s$/, '')))) return o.fx.subtypes.includes(w) || o.fx.subtypes.includes(w.replace(/s$/, ''));
    return o.fx.subtypes.includes(w) || o.fx.subtypes.includes(w.replace(/s$/, '')) || (o.fx.type.creature && (o.fx.kw.has('changeling') || o.fx.allTypes || !!g.players[o.controller]?.battlefield.some(s => s.fx.allTypesTeam)));
  });
}
// A permanent letting p cast o from their graveyard once this turn (Kess, Serra Paragon, Muldrotha)
/** @param {import('./engine.js').Game} g */
export function gyOnceSource(g, p, o) {
  if (g.active !== p.idx || o.owner !== p.idx || o.zone !== 'graveyard' || o.fx.type.land) return null;
  return p.battlefield.find(s => s.fx.gyCastOnce && s.gyOnceTurn !== g.turn && s.fx.gyCastOnce.types.some(t => o.fx.type[t]) && (s.fx.gyCastOnce.maxMv == null || (o.card.cmc || 0) <= s.fx.gyCastOnce.maxMv)) || null;
}
/** @param {import('./engine.js').Game} g */
export function handOnlyAgainst(g, p) { return g.opponents(p).some(q => q.battlefield.some(o => o.fx.handOnly)); }
// n other cards of a color in hand to exile for an alternative cost (cheapest first), or null
/** @param {import('./engine.js').Game} g */
export function pitchCards(g, p, o, color, n) {
  const pool = p.hand.filter(c => c !== o && !c.fx.type.land && (c.card.colors || []).includes(color)).sort((a, b) => (a.card.cmc || 0) - (b.card.cmc || 0));
  return pool.length >= n ? pool.slice(0, n) : null;
}
// The creature a Flare would sacrifice: the least valuable one that fits (never a commander)
/** @param {import('./engine.js').Game} g */
export function altSacFodder(g, p, o) {
  return p.battlefield.filter(x => x.fx.type.creature && !x.isCommander && g.spellIs(x, o.fx.altSac)).sort((a, b) => p.agent.value(g, a) - p.agent.value(g, b))[0] || null;
}
// A card in hand that shares a color with o, to exile for a Force of Will style pitch cost
/** @param {import('./engine.js').Game} g */
export function pitchCard(g, p, o) {
  const colors = o.card.colors || [];
  return p.hand.find(c => c !== o && !c.fx.type.land && (c.card.colors || []).some(x => colors.includes(x)));
}
/** @param {import('./engine.js').Game} g */
export function dynValue(g, p, d, ctx = {}) {
  if (d.dyn === 'devotion') return p.battlefield.reduce((s, o) => s + parseCost(o.card.manaCost).pips.filter(pip => pip.includes(d.color)).length, 0) + (g.rules >= 73 ? P73.altar73(g, p) : 0);
  if (d.dyn === 'count') return p.battlefield.filter(o => o.fx.type[d.what]).length;
  if (d.dyn === 'hand') return p.hand.length;
  if (d.dyn === 'f65') return C65.dyn65(g, p, d, ctx.src);
  if (d.dyn === 'gy') return p.graveyard.length;
  if (d.dyn === 'maxPower') return Math.max(0, ...p.battlefield.filter(o => o.fx.type.creature).map(o => g.power(o)));
  if (d.dyn === 'maxToughness') return Math.max(0, ...p.battlefield.filter(o => o.fx.type.creature).map(o => g.toughness(o)));
  if (d.dyn === 'sacPower') return p.lastSacPower || 0;
  if (d.dyn === 'sacMv') return p.lastSacMv || 0;
  if (d.dyn === 'opps') return g.opponents(p).length;
  if (d.dyn === 'oppMaxHand') return Math.max(0, ...g.opponents(p).map(q => q.hand.length));
  if (d.dyn === 'tappedCreatures') return p.battlefield.filter(o => o.fx.type.creature && o.tapped).length;
  if (d.dyn === 'maxMv') return Math.max(0, ...p.battlefield.filter(o => g.isA(o, d.what)).map(o => o.card.cmc || 0));
  if (d.dyn === 'toSeven') return Math.max(0, 7 - p.hand.length);
  if (d.dyn === 'selfPower') return ctx.src ? Math.max(0, ctx.src.zone === 'battlefield' ? g.power(ctx.src) : g.basePower(ctx.src.card) + (ctx.src.lastCounters || 0)) : 0;
  if (d.dyn === 'oppMax') return Math.max(0, ...g.opponents(p).map(q => g.countControlled(q, d.what)));
  if (d.dyn === 'devotionMax') return Math.max(...'WUBRG'.split('').map(c => g.dynValue(p, { dyn: 'devotion', color: c })));
  if (d.dyn === 'totalPower') return p.battlefield.filter(o => o.fx.type.creature).reduce((s, o) => s + Math.max(0, g.power(o)), 0);
  if (d.dyn === 'twiceX') return 2 * (ctx.x || ctx.trig?.x || 0);
  if (d.dyn === 'halfX') return Math.floor((ctx.x || ctx.trig?.x || 0) / 2);
  if (d.dyn === 'defCount') { const q = g.players[ctx.src?.attacking ?? -1]; return q ? q.battlefield.filter(o => g.isA(o, d.what)).length : 0; }
  if (d.dyn === 'halfXup') return Math.ceil((ctx.x || ctx.trig?.x || 0) / 2);
  if (d.dyn === 'attachedPower') return ctx.src?.attachedTo?.zone === 'battlefield' ? Math.max(0, g.power(ctx.src.attachedTo)) : 0;
  // Earthquake Dragon, Excalibur: the total mana value of what you control
  if (d.dyn === 'sumMv') return p.battlefield.filter(o => g.isA(o, d.what === 'historic permanent' ? 'permanent' : d.what) && (d.what !== 'historic permanent' || o.fx.type.artifact || o.fx.type.legendary || o.fx.subtypes.includes('saga'))).reduce((s, o) => s + (o.card.cmc || 0), 0);
  if (d.dyn === 'countWhere') return (d.where === 'gy' ? p.graveyard : d.where === 'all' ? g.alive().flatMap(q => q.battlefield) : p.battlefield).filter(o => g.isA(o, d.what) && (!d.kw || g.has(o, d.kw))).length;
  // (rules 62, Sprint 7) Arbor Adherent: "the greatest toughness among other creatures you control"
  if (d.dyn === 'maxToughnessOther') return Math.max(0, ...p.battlefield.filter(o => o.fx.type.creature && o !== ctx.src).map(o => g.toughness(o)));
  // (item 207, rules 17) "X, where X is …" amounts (effects.js whereX)
  if (d.dyn === 'countX') {
    const n = (d.where === 'all' ? g.alive().flatMap(q => q.battlefield) : p.battlefield).filter(o => g.isA(o, d.what) && (!d.other || o !== ctx.src) && (!d.tapped || o.tapped)).length;
    return d.half ? (d.half === 'up' ? Math.ceil(n / 2) : Math.floor(n / 2)) : n;
  }
  if (d.dyn === 'selfCounters') return ctx.src ? Math.max(0, ctx.src.zone === 'battlefield' ? ctx.src.counters || 0 : ctx.src.lastCounters || 0) : 0;
  if (d.dyn === 'namedCounters') return ctx.src?.named?.[d.kind] || 0;
  // (rules 63, Sprint 8) Rotating Fireplace: "the number of time counters on this artifact"
  if (d.dyn === 'namedLki63') return g.rules >= 63 ? (ctx.src?.zone === 'battlefield' ? ctx.src.named?.[d.kind] : ctx.src?.lastNamed63?.[d.kind]) || 0 : 0;
  if (d.dyn === 'timeCounters63') return g.rules >= 63 ? ctx.src?.timeCounters || 0 : 0;
  // (rules 63) The Core: "the number of permanent cards in your graveyard"
  if (d.dyn === 'gyPermanents63') return g.rules >= 63 ? p.graveyard.filter(o => o.fx.type.permanent).length : 0;
  // (rules 64, Sprint 9) amounts of "draw a card for each …" (effects.js each64; used through nPer64 at 64 only)
  if (d.dyn === 'colorsAmong64') return g.colorsAmong62(p);
  if (d.dyn === 'oppTapped64') return g.opponents(p).reduce((n, q) => n + q.battlefield.filter(o => o.tapped && g.isA(o, d.what)).length, 0);
  if (d.dyn === 'oppsDrewWay64') return p.oppsDrew64 || 0;
  if (d.dyn === 'oppsDrew64') return g.opponents(p).filter(q => q.drawsThisTurn?.turn === g.turn && q.drawsThisTurn.n >= d.n).length;
  if (d.dyn === 'oppsLands64') return g.opponents(p).filter(q => q.landsIn64?.turn === g.turn && q.landsIn64.n >= d.n).length;
  if (d.dyn === 'aurasOnCreatures64') return p.battlefield.filter(o => o.fx.subtypes.includes('aura') && o.attachedTo?.zone === 'battlefield' && o.attachedTo.fx.type.creature).length;
  if (d.dyn === 'wayTypes64') {
    const T = ['artifact', 'battle', 'creature', 'enchantment', 'instant', 'kindred', 'land', 'planeswalker', 'sorcery'];
    const ms = (ctx.trail || []).filter((/** @type {any} */ m) => m.from === 'hand' && m.to !== 'hand');
    return T.filter(t => ms.some((/** @type {any} */ m) => (m.lki?.types || m.o.fx.type)[t] || (t === 'kindred' && /\b(?:kindred|tribal)\b/i.test(m.o.card.typeLine || '')))).length;
  }
  if (d.dyn === 'attackers') return g.alive().flatMap(q => q.battlefield).filter(o => o.attacking != null && (!d.other || o !== ctx.src)).length;
  if (d.dyn === 'life') return Math.max(0, p.life);
  if (d.dyn === 'oppArtEnch') return g.opponents(p).reduce((n, q) => n + q.battlefield.filter(o => o.fx.type.artifact || o.fx.type.enchantment).length, 0);
  // (item 389) "X, where X is …" clauses read at rules 24: 0 in older games, as they were before
  if (d.dyn === 'r24') return g.rules >= 24 ? dynValue(g, p, d.d, ctx) : 0;
  // (Phase 2D-3, rules 25) amounts read since; 0 in older games
  if (d.dyn === 'r25') return g.rules >= 25 ? dynValue(g, p, d.d, ctx) : 0;
  if (d.dyn === 'converge') return ctx.copy ? 0 : ctx.src?.convergeN || 0;
  // (rules 64, Sprint 9: d.nontoken, Blood Money)
  if (d.dyn === 'wayCount') return (ctx.trail || []).filter((/** @type {any} */ m) => (!d.from || m.from === d.from) && (!d.to || (Array.isArray(d.to) ? d.to.includes(m.to) : m.to === d.to)) && lkiIs(m, d.what) && (!d.nontoken || !m.o.token)).length;
  // (Phase 2E-1: the total mana value of the cards this ability moved, e.g. milled: a punisher's damage)
  if (d.dyn === 'wayMv') return (ctx.trail || []).filter((/** @type {any} */ m) => (!d.from || m.from === d.from) && (!d.to || m.to === d.to)).reduce((s, m) => s + (m.o.card.cmc || 0), 0);
  if (d.dyn === 'roll') return ctx.roll || 0;
  if (d.dyn === 'maxPowerOther') return Math.max(0, ...p.battlefield.filter(o => o.fx.type.creature && o !== ctx.src).map(o => g.power(o)));
  if (d.dyn === 'chosenCount') {
    const t = (ctx.targets || []).find((/** @type {any} */ x) => x?.player != null);
    const q = t && d.who !== 'you' ? g.players[t.player] : p, type = ctx.src?.chosenType;
    // (Phase 2F-7: "each permanent you control of that type", Distant Melody: any permanent, not only creatures)
    return type ? q.battlefield.filter(o => (d.perm || o.fx.type.creature) && (o.fx.subtypes.includes(type) || o.fx.kw.has('changeling'))).length : 0;
  }
  if (d.dyn === 'attackingYou') return g.alive().flatMap(q => q.battlefield).filter(o => o.attacking === p.idx).length;
  if (d.dyn === 'attackPower') return g.alive().flatMap(q => q.battlefield).filter(o => o.attacking != null).reduce((s, o) => s + Math.max(0, g.power(o)), 0);
  if (d.dyn === 'exiledMv') return (p.lastExiledMv || 0) + (d.plus || 0);
  if (d.dyn === 'targetMv') { const t = (ctx.targets || []).find((/** @type {any} */ x) => x?.obj); return t ? t.obj.card.cmc || 0 : 0; }
  if (d.dyn === 'tokensTurn') return p.tokensTurn?.turn === g.turn ? p.tokensTurn.n : 0;
  if (d.dyn === 'playerCounter') return p[d.kind] || 0;
  if (d.dyn === 'commanderMv') return Math.max(0, ...[...p.battlefield, ...p.command].filter(o => o.isCommander && o.owner === p.idx).map(o => o.card.cmc || 0));
  if (d.dyn === 'drawnTurn') return Math.max(0, (p.drawsThisTurn?.turn === g.turn ? p.drawsThisTurn.n : 0) - (d.minus || 0));
  if (d.dyn === 'oppsWithPower') return g.opponents(p).filter(q => q.battlefield.some(o => o.fx.type.creature && g.power(o) >= d.n)).length;
  if (d.dyn === 'countAny') return (d.where === 'all' ? g.alive().flatMap(q => q.battlefield) : p.battlefield).filter(o => (!d.other || o !== ctx.src) && d.whats.some((/** @type {string} */ w) => g.isA(o, w))).length;
  if (d.dyn === 'thatPower') { const o = ctx.trig?.o; return o ? Math.max(0, o.zone === 'battlefield' ? g.power(o) : g.basePower(o.card) + (o.lastCounters || 0)) : p.lastSacPower || 0; }
  // "That many", "its power": from the event that set off the trigger
  const t = ctx.trig || {};
  if (d.dyn === 'trigN') return t.n ?? 1;
  if (d.dyn === 'trigP') return t.o ? Math.max(0, g.power(t.o)) : 0;
  // (Phase 2D-1, rules 25: a creature that has left the battlefield counts as it last existed there)
  if (d.dyn === 'trigT') return t.o ? Math.max(0, g.rules >= 25 && t.o.zone !== 'battlefield' && t.o.lki ? t.o.lki.toughness : g.toughness(t.o)) : 0;
  if (d.dyn === 'trigMV') return t.o?.card.cmc || 0;
  return 0;
}
// How p could pay for o right now: its normal cost (with convoke/delve help) or an alternative
// (what's being paid for decides which restricted mana can help: see spendOk)
/** @param {import('./engine.js').Game} g */
export function castMode(g, p, o) {
  // (rules 52, FORGE-STUDY F3) "can't cast" rules in one place (forbids.js)
  if (forbids(g, 'cast', { o, p })) return null;
  // (rules 64, Sprint 9, 205.4e) a legendary instant or sorcery is cast only while its caster controls a legendary
  // creature or planeswalker (Urza's Ruinous Blast, Jaya's Immolating Inferno)
  if (g.rules >= 64 && o.fx.type.legendary && (o.fx.type.instant || o.fx.type.sorcery) && !p.battlefield.some((/** @type {any} */ x) => x.fx.type.legendary && (x.fx.type.creature || x.fx.type.planeswalker))) return null;
  const prev = g.payingFor;
  g.payingFor = { o, ability: false };
  try { return g.castModeRaw(p, o); } finally { g.payingFor = prev; }
}
// (rules 20, item 200) The engine itself keeps casting timing (307.1, 117.1a): a spell without flash only in its
// controller's main phase with an empty stack; Teferi, Time Raveler-style locks make instants sorcery-speed too.
// Checked where a spell is actually cast (Game.cast) and by canCast ("can it be cast now?"). castMode stays a question
// about costs and permissions only, because the AI plans with it ("could I cast this later this turn?"). Before rules
// 20 the callers' own checks kept timing (the person's prompts, the AI's instantSpeed), so older replays play as they
// did. Foretelling is a special action and a miracle is cast from its trigger.
/** @param {import('./engine.js').Game} g */
export function timingRefuses(g, p, o, mode) {
  if (g.rules >= 67 && mode && o.zone !== 'stack' && !P67.castOk67(g, p, o)) return true;
  return g.rules >= 20 && !!mode && mode.alt !== 'foretell' && mode.alt !== 'miracle' && o.zone !== 'stack' && !castTimingOk(g, p, o);
}
/** Whether p may cast o now as far as timing goes (rules 20) @param {import('./engine.js').Game} g */
export function castTimingOk(g, p, o) {
  const sorceryTime = g.active === p.idx && (g.phase === 'main1' || g.phase === 'main2') && !g.stack.length;
  if (sorceryTime) return true;
  if (p.sorceryLocked) return false;
  return !!(o.fx.type.instant || (g.rules >= 67 && P67.flash67(g, p, o)) || o.fx.kw.has('flash') || g.has(o, 'flash') || o.fx.castWhen || p.flashNow
    || p.battlefield.some(x => x.fx.flashGrant === 'any' || (x.fx.flashGrant === 'noncreature' && !o.fx.type.creature))
    // (Phase 2D-2, rules 25) "You may cast green creature spells as though they had flash" (Yeva, Liberator, Sigarda's Aid)
    || (g.rules >= 25 && p.battlefield.some(x => x.fx.flash25 && spellFits(g, x.fx.flash25, o))));
}
// (Phase 2D-2) Does the spell o have every word of one of the alternatives (effects.js spendWords: [["green",
// "creature"]], [["aura"], ["equipment"]])? The same words a spending restriction uses.
/** @param {import('./engine.js').Game} g @param {any} only @param {any} o */
export function spellFits(g, only, o) {
  if (!only || only.unread || !only.spells) return false;
  const prev = g.payingFor;
  g.payingFor = { o, ability: false };
  try { return spendFits(g, only); } finally { g.payingFor = prev; }
}
// (rules 34) Harmonize: payable as it is, or with one untapped creature's power off the generic part (that creature
// isn't also tapped for mana)
/** @param {import('./engine.js').Game} g */
export function harmonizeOk34(g, p, o) {
  const c = parseCost(o.fx.harmonize);
  if (g.planPayment(p, c, 0)) return true;
  return p.battlefield.some(x => x.fx.type.creature && !x.tapped && g.power(x) > 0 && !!g.planPayment(p, { ...c, generic: Math.max(0, c.generic - g.power(x)) }, 0, x));
}
/** @param {import('./engine.js').Game} g */
export function castModeRaw(g, p, o) {
  // (rules 50) Darksteel Monolith ({0} for a colorless spell from the hand), Quilled Greatwurm (from the graveyard)
  { const m50 = C50.castMode50(g, p, o); if (m50) return m50; }
  // (rules 68) from a permission with its own price: life (Bolas's Citadel), {2} (airbend), nothing (As Foretold)
  const m68 = g.rules >= 68 && g.silenced[p.idx] !== g.turn && !g.spellCapped(p, o) ? P68.mode68(g, p, o) : undefined; if (m68 !== undefined) return m68;
  // Morph, megamorph, disguise (702.37, 702.168): cast face down as a 2/2 for {3} at sorcery speed
  const faceDownOk = g.canCastFaceDown(p, o);
  if (o.fx.type.land && faceDownOk) return { alt: 'morph' };
  if (o.fx.type.land || (!o.card.manaCost && !o.fx.altFree && !o.fx.suspend)) return null;
  // A signature spell needs its oathbreaker on the battlefield
  if (o.signature && o.zone === 'command' && !p.battlefield.some(x => x.oathbreaker)) return null;
  // Savage Beating, Take the Bait, Berserk: only at certain points of combat
  const cw = o.fx.castWhen;
  if (cw && !(cw === 'myCombat' ? g.phase === 'combat' && g.active === p.idx : cw === 'oppCombat' ? g.phase === 'combat' && g.active !== p.idx : ['upkeep', 'draw', 'main1', 'combat'].includes(g.phase))) return null;
  // Silence, Orim's Chant
  if (g.silenced[p.idx] === g.turn) return null;
  // Grand Abolisher, Dragonlord Dromoka: opponents can't cast spells during its controller's turn
  if (g.active !== p.idx && g.players[g.active]?.battlefield.some(x => x.fx.noCastMyTurn && (x.fx.noCastMyTurn !== 'attached' || x.attachedTo))) return null;
  if (o.zone !== 'hand' && o.zone !== 'stack' && g.handOnlyAgainst(p)) return null;
  if (g.spellCapped(p, o)) return null;
  if (o.zone === 'graveyard') {
    // (Phase 2D-5, rules 25) "you may play that card this turn" for a card in a graveyard (Tablet of Discovery's milled card)
    if (g.rules >= 25 && o.mayPlay?.p === p.idx && o.mayPlay.until >= g.turn && !o.fx.type.land) {
      if (o.mayPlay.free) return { alt: 'free' };
      if (g.planPayment(p, g.costOf(p, o).c, 0)) return { alt: null };
    }
    if (o.fx.flashback && g.planPayment(p, g.rules >= 74 && o.fx.flashLess74 ? P74.flashback74(g, o) : parseCost(o.fx.flashback), 0) && g.canPayCosts(p, o, o.fx.flashbackCosts, o)) return { alt: 'flashback' };
    // Past in Flames, Snapcaster Mage: flashback for its mana cost this turn
    if (o.tempFlashback === g.turn && o.card.manaCost && g.planPayment(p, parseCost(o.card.manaCost), 0)) return { alt: 'flashback', granted: true };
    // Lier, Disciple of the Drowned: instants and sorceries in your graveyard have flashback
    if ((o.fx.type.instant || o.fx.type.sorcery) && o.owner === p.idx && o.card.manaCost && p.battlefield.some(x => x.fx.gyFlashbackAll) && g.planPayment(p, parseCost(o.card.manaCost), 0)) { o.tempFlashback = g.turn; return { alt: 'flashback', granted: true }; }
    // Underworld Breach: escape for the mana cost plus exiling three other cards from the graveyard
    if (!o.fx.type.land && o.card.manaCost && p.battlefield.some(x => x.fx.breach) && p.graveyard.length >= 4 && g.planPayment(p, parseCost(o.card.manaCost), 0)) return { alt: 'escape' };
    // The card's own escape cost (702.138), and jump-start (mana cost plus a discard, 702.133)
    if (o.fx.escape && p.graveyard.length > o.fx.escape.n && g.planPayment(p, parseCost(o.fx.escape.cost), 0)) return { alt: 'escapeOwn' };
    if (o.fx.jumpstart && p.hand.length && g.planPayment(p, parseCost(o.card.manaCost), 0)) return { alt: 'jumpstart' };
    // (rules 34) retrace (702.81: its own cost and a land card discarded), mayhem (702.187: if discarded this turn),
    // harmonize (702.180: up to one creature tapped lowers it by its power), disturb (702.146: cast transformed)
    if (g.rules >= 34 && o.owner === p.idx) {
      if ((o.fx.retrace || (g.rules >= 68 && !o.fx.type.land && P68.retrace68(g, p, o))) && o.card.manaCost && p.hand.some(x => x.fx.type.land) && g.planPayment(p, g.costOf(p, o).c, 0)) return { alt: 'retrace34' };
      if (o.fx.mayhem && o.discarded34 === g.turn && g.planPayment(p, parseCost(o.fx.mayhem), 0)) return { alt: 'mayhem34' };
      if (o.fx.harmonize && harmonizeOk34(g, p, o)) return { alt: 'harmonize34' };
      if (o.fx.disturb && o.card.backCard && g.planPayment(p, parseCost(o.fx.disturb), 0)) return { alt: 'disturb34' };
    }
    // (rules 43, 702.196a) beam me up: an instant or sorcery cast from the graveyard for its cost and a creature you control
    // returned to hand (Game.cast), then exiled
    if (g.rules >= 43 && o.owner === p.idx && o.fx.beam43 && (o.fx.type.instant || o.fx.type.sorcery) && p.battlefield.some(x => x.fx.type.creature) && g.planPayment(p, parseCost(o.fx.beam43), 0)) return { alt: 'beam43' };
    // Gravecrawler, Squee: castable from the graveyard (sometimes only while a condition holds)
    if (o.fx.gyCastSelf && o.owner === p.idx && (!o.fx.gyCastSelf.cond || g.evalCond(p, o, o.fx.gyCastSelf.cond, {})) && g.planPayment(p, g.costOf(p, o).c, 0)) return { alt: null };
    // Yawgmoth's Will, Chainer: cast (some) spells from your graveyard this turn
    const gc = p.gyCast;
    if (gc?.turn === g.turn && o.owner === p.idx && !o.fx.type.land && (!gc.types.length || gc.types.some(t => o.fx.type[t]))
      // (Phase 2D-2, rules 25: one named card, subtypes, and how many spells the permission still allows)
      && (g.rules < 25 || ((!gc.objs || gc.objs.includes(o.iid)) && (gc.subs || []).every((/** @type {string} */ s) => o.fx.subtypes.includes(s)) && (gc.n == null || gc.n > 0)))
      && g.planPayment(p, g.costOf(p, o).c, 0)) return { alt: null };
    // Kess, Serra Paragon, Muldrotha: one such spell each of your turns
    const once = g.gyOnceSource(p, o);
    if (once && g.planPayment(p, g.costOf(p, o).c, 0)) return { alt: null, gyOnce: once.iid };
    return null;
  }
  // Cards that may be played from exile (impulse draw) or from the top of the library
  // Foretold and plotted cards: cast on a later turn for the foretell cost, or free at sorcery speed (plot)
  if (o.zone === 'exile' && o.foretold != null && o.owner === p.idx) {
    if (o.foretold >= g.turn) return null;
    if (o.fx.foretell) return g.planPayment(p, parseCost(o.fx.foretell), 0) ? { alt: 'foretold' } : null;
    return g.active === p.idx && (g.phase === 'main1' || g.phase === 'main2') && !g.stack.length ? { alt: 'free' } : null;
  }
  // (rules 63, Sprint 8, 702.185a) a card exiled by warp may be cast only on a later turn (not in the end step it left in)
  if (g.rules >= 63 && o.zone === 'exile' && o.mayPlay?.warp62 != null && o.mayPlay.warp62 >= g.turn) return null;
  if (o.zone === 'exile' && !(o.mayPlay && o.mayPlay.p === p.idx && o.mayPlay.until >= g.turn) && !(o.fx.gyCastSelf?.exile && o.owner === p.idx) && !(g.rules >= 7 && o.fx.exileCast && o.owner === p.idx)) return null;
  // Urza, Lord High Artificer: the exiled card may be played without paying its mana cost
  if (o.zone === 'exile' && o.mayPlay?.free && o.mayPlay.p === p.idx) return { alt: 'free' };
  // Lavinia: opponents can't cast noncreature spells costing more than their land count
  if (!o.fx.type.creature && (o.card.cmc || 0) > p.battlefield.filter(x => x.fx.type.land).length && g.opponents(p).some(q => q.battlefield.some(s => s.fx.landCap))) return null;
  // Rakdos, Lord of Riots: castable only when its condition holds
  if (o.fx.castCond && !g.evalCond(p, o, o.fx.castCond, {})) return null;
  if (o.zone === 'library' && !g.topPlayable(p, o)) return null;
  if (o.fx.lifeCost && p.life <= o.fx.lifeCost) return null;
  if (g.rules >= 66 && noCorpse66(g, o)) return null;
  // (Phase 2D-6, rules 25: Mox Diamond's discard isn't a cost; the AI still casts it only with a land to discard)
  if (o.fx.addCost && !(g.rules >= 25 && o.fx.moxDiamond25 && (p.agent.human || p.hand.some(c => c !== o && c.fx.type.land))) && !g.canPayCosts(p, o, o.fx.addCost, o)) return null;
  if (g.rules >= 67 && o.fx.or67 && !P67.orCosts67(g, p, o, g.costOf(p, o).c).length) return null;
  // An AI pilot only casts a pact it can pay for next turn (on top of pacts already owed)
  const pact = o.fx.spell.find(e => e.k === 'pact');
  if (pact && !p.agent.human) {
    const owed = (p.pacts || []).reduce((s, x) => s + parseCost(x.cost).generic + parseCost(x.cost).pips.length, 0);
    const need = parseCost(pact.cost).generic + parseCost(pact.cost).pips.length;
    // (rules 59, ai-evaluator: the old count added mana of any color and tapped Mana Vaults, which don't untap, so pilots
    // lost to their own Pact of Negation in 24 of 300 cEDH pod games) the whole debt planned as at the next upkeep
    if (g.rules >= 59) { if (!pactPayable59(g, p, [...(p.pacts || []).map((/** @type {any} */ x) => x.cost), pact.cost])) return null; }
    else if (g.sources(p).reduce((a, s) => a + (s.fx.mana?.amount || 1), 0) + p.battlefield.filter(x => x.tapped && x.fx.mana).reduce((a, s) => a + s.fx.mana.amount, 0) < owed + need) return null;
  }
  const { c, extra } = g.costOf(p, o);
  // Overload (702.96): when affordable, the "each" version is cast instead
  if (o.fx.overload && g.planPayment(p, parseCost(o.fx.overload), extra)) return { alt: 'overload' };
  // Miracle: its first draw this turn can be cast for the miracle cost
  if (o.fx.miracle && o.zone === 'hand' && o.miracleTurn === g.turn && g.planPayment(p, parseCost(o.fx.miracle), 0)) return { alt: 'miracle' };
  // (Phase 2D-2, rules 25) Omniscience: spells from your hand without paying their mana costs; Dracogenesis: Dragons
  // (chosen over paying: an alternative cost, 118.9; X is 0)
  if (g.rules >= 25 && o.card.manaCost && !(parseCost(o.card.manaCost).x) && p.battlefield.some(s => s.fx.free25 && (!s.fx.free25.hand || o.zone === 'hand') && spellFits(g, s.fx.free25, o))) return { alt: 'free' };
  if (o.card.manaCost && g.planPayment(p, c, extra, null, null, g.helpUnits(p, o))) return { alt: null };
  // (rules 46, 702.132a) assist: a teammate's mana can pay part of the generic cost (Game.cast asks them)
  if (g.rules >= 46 && o.fx.assist46 && o.card.manaCost && c.generic > 0) {
    const help = Math.max(0, ...g.alive().filter(q => q !== p && !g.opponents(p).includes(q)).map(q => g.availableMana(q)));
    if (help > 0 && g.planPayment(p, { ...c, generic: Math.max(0, c.generic - help) }, extra, null, null, g.helpUnits(p, o))) return { alt: null };
  }
  // (rules 33) "costs less if it's bargained": castable when a bargain sacrifice (not also needed as mana) makes it affordable
  if (g.rules >= 33 && o.card.manaCost && o.fx.kw?.has?.('bargain') && o.fx.selfReduce?.cond?.c === 'kicked' && !o.kicked) {
    const fodder = p.battlefield.filter(x => x !== o && (x.fx.type.artifact || x.fx.type.enchantment || x.token));
    o.kicked = true;
    try { const b = g.costOf(p, o); if (fodder.some(f => g.planPayment(p, b.c, b.extra, f, null, g.helpUnits(p, o)))) return { alt: null }; } finally { o.kicked = false; }
  }
  if (faceDownOk) return { alt: 'morph' };
  // Suspend (702.62): exiled with time counters for its suspend cost, cast free later (only on its owner's own turn, at sorcery timing)
  if (o.fx.suspend && o.zone === 'hand' && g.active === p.idx && (g.phase === 'main1' || g.phase === 'main2') && !g.stack.length && g.planPayment(p, parseCost(o.fx.suspend.cost), 0)) return { alt: 'suspend' };
  // Cheaper ways in when the full cost is out of reach: dash and blitz (haste, back at end of turn), spectacle
  // (rules 63, Sprint 8, 702.185a) warp is cast from the hand only: from exile, a warped card costs its mana cost
  if (o.fx.dash && !(g.rules >= 63 && o.fx.warp62 && o.zone !== 'hand') && g.planPayment(p, parseCost(o.fx.dash), 0)) return { alt: 'dash' };
  // (rules 46) prowl (a source with one of its creature types dealt combat damage to a player this turn), freerunning
  // (an Assassin or a commander did), web-slinging (a tapped creature you control returns to hand: Game.cast)
  if (g.rules >= 46 && o.zone === 'hand') {
    const r = p.prowl46?.turn === g.turn ? p.prowl46 : null;
    if (o.fx.prowl46 && r && (r.types.includes('*') || o.fx.kw?.has('changeling') ? r.types.length > 0 : o.fx.subtypes.some((/** @type {string} */ t) => r.types.includes(t))) && g.planPayment(p, parseCost(o.fx.prowl46), 0)) return { alt: 'prowl46' };
    if (o.fx.freerun46 && r?.free && g.planPayment(p, parseCost(o.fx.freerun46), 0)) return { alt: 'freerun46' };
    if (o.fx.web46 && p.battlefield.some(x => x.fx.type.creature && x.tapped) && g.planPayment(p, parseCost(o.fx.web46), 0)) return { alt: 'web46' };
  }
  // (rules 43, 702.162a) more than meets the eye: cast converted for its cost
  if (g.rules >= 43 && o.zone === 'hand' && o.fx.mtmte43 && o.card.backCard && g.planPayment(p, parseCost(o.fx.mtmte43), 0)) return { alt: 'mtmte43' };
  // (rules 33, 702.119a) Emerge: sacrifice a creature; the emerge cost is reduced by its mana value
  if (g.rules >= 33 && o.fx.emerge && o.zone === 'hand') {
    const most = Math.max(-1, ...p.battlefield.filter(x => x.fx.type.creature).map(x => x.card.cmc || 0));
    if (most >= 0) { const ec = parseCost(o.fx.emerge); if (g.planPayment(p, { ...ec, generic: Math.max(0, ec.generic - most) }, 0)) return { alt: 'emerge33' }; }
  }
  if (o.fx.blitz && g.planPayment(p, parseCost(o.fx.blitz), 0)) return { alt: 'blitz' };
  if (o.fx.spectacle && g.opponents(p).some(q => q.lostLifeTurn === g.turn) && g.planPayment(p, parseCost(o.fx.spectacle), 0)) return { alt: 'spectacle' };
  if (o.fx.altFree === 'commander' && p.battlefield.some(x => x.isCommander)) return { alt: 'free' };
  // Rooftop Storm: zombie creature spells are free; Invigorate: free with a Forest (an opponent gains 3 life)
  if (o.fx.type.creature && p.battlefield.some(s => s.fx.freeTribe && g.isA(o, s.fx.freeTribe))) return { alt: 'free' };
  if (o.fx.altFree === 'forestGift' && p.battlefield.some(x => x.fx.subtypes.includes('forest'))) return { alt: 'forestGift' };
  // Foretell and plot from the hand (on your own turn, at sorcery speed) when it can't be cast now
  const sorc = o.zone === 'hand' && g.active === p.idx && (g.phase === 'main1' || g.phase === 'main2') && !g.stack.length;
  if (sorc && o.fx.foretell && g.planPayment(p, { generic: 2, pips: [], x: 0 }, 0)) return { alt: 'foretell' };
  if (sorc && o.fx.plot && g.planPayment(p, g.rules >= 70 ? plot70(g, p, o, parseCost(o.fx.plot)) : parseCost(o.fx.plot), 0)) return { alt: 'plot' };
  // Impending (the Overlords): cheaper, and not a creature for a few turns
  if (o.zone === 'hand' && o.fx.impending && g.planPayment(p, parseCost(o.fx.impending.cost), 0)) return { alt: 'impending' };
  // (rules 67) surge, awaken, prototype and "you may … rather than pay ~'s mana cost" (play67.js)
  if (g.rules >= 67 && (o.fx.alt67 || g.rules >= 68)) { const a = P67.alt67(g, p, o); if (a) return { alt: 'alt67', pick: a }; }
  if (o.fx.altFree === 'pitch' && g.pitchCard(p, o)) return { alt: 'pitch' };
  // Mindbreak Trap: free once an opponent has cast three spells this turn
  if (o.fx.altFree === 'storm3' && g.opponents(p).some(q => q.turnSpells?.turn === g.turn && q.turnSpells.n >= 3)) return { alt: 'free' };
  if (o.fx.evoke && g.planPayment(p, parseCost(o.fx.evoke), 0)) return { alt: 'evoke' };
  // (1.7.0) Solitude, Fury, Endurance: evoke by exiling a card of its color; Flares, Commandeer, Daze
  if (o.zone === 'hand' && o.fx.evokePitch && g.pitchCards(p, o, o.fx.evokePitch, 1)) return { alt: 'evokePitch' };
  if (o.zone === 'hand' && o.fx.altPitch && g.pitchCards(p, o, o.fx.altPitch.color, o.fx.altPitch.n)) return { alt: 'altPitch' };
  if (o.fx.altSac && g.altSacFodder(p, o)) return { alt: 'altSac' };
  if (o.fx.altBounce && p.battlefield.some(x => x.fx.type.land && (o.fx.altBounce === 'land' || x.fx.subtypes.includes(o.fx.altBounce)))) return { alt: 'altBounce' };
  // Baleful Mastery: a cheaper alternative mana cost
  if (o.fx.altMana && (!o.fx.altManaCond || g.evalCond(p, o, o.fx.altManaCond, {})) && g.planPayment(p, parseCost(o.fx.altMana), 0)) return { alt: 'altMana' };
  // Snuff Out, Dismember-style: pay life instead of the mana cost
  const al = o.fx.altLife;
  if (al && p.life > al.n + 6 && (!al.cond || g.evalCond(p, o, al.cond, {}))) return { alt: 'life' };
  return null;
}
/** @param {import('./engine.js').Game} g */
export function costOf(g, p, o) {
  const c = parseCost(o.card.manaCost);
  // Cost reducers (Goblin Electromancer, Foundry Inspector…) only lower the generic part
  // (The Ur-Dragon's eminence also works from the command zone)
  // (rules 54, Vanguard: and the avatar's, Hanna)
  for (const s of [...p.battlefield, ...(p.command || []).filter(x => x.fx.costReduce?.cmdZone), ...(g.vg54 && p.vanguard54 ? [p.vanguard54] : [])]) {
    // (rules 65: a card with several such lines, Grand Arbiter Augustin IV)
    for (const r of s.fx.costReduces65 || [s.fx.costReduce]) {
    if (!r || s === o || !(r.what === 'chosen' ? !!s.chosenType && o.fx.type.creature && o.fx.subtypes.includes(s.chosenType) : g.reduces(r.what, o))) continue;
    if (r.minPower && !(g.basePower(o.card) >= r.minPower)) continue;
    if (r.minMv && !((o.card.cmc || 0) >= r.minMv)) continue;
    if (r.from && !r.from.includes(o.zone)) continue;
    // "The first creature spell you cast each turn"
    if (r.first && g.castThisTurn(p).some(x => g.reduces(r.what, x))) continue;
    // Alisaie: only the second spell each turn
    if (r.second && g.castThisTurn(p).length !== 1) continue;
    c.generic = Math.max(0, c.generic - r.n);
    }
  }
  // Thalia, Sphere of Resistance: spells cost more
  for (const q of g.alive()) for (const s of q.battlefield) {
    const tx = s.fx.costTax;
    if (tx && (!tx.oppOnly || q !== p) && g.reduces(tx.what, o) && (!tx.offTurn || g.active !== p.idx) && (!tx.fromGyExile || o.zone === 'graveyard' || o.zone === 'exile')) c.generic += tx.n;
    // Helm of Awakening: every spell costs less
    if (s.fx.costReduceAll) c.generic = Math.max(0, c.generic - s.fx.costReduceAll);
  }
  // Affinity for artifacts (702.41)
  if (o.fx.affinity) c.generic = Math.max(0, c.generic - p.battlefield.filter(x => x.fx.type.artifact).length);
  // (rules 33, 702.125a) Undaunted: {1} less for each opponent
  if (g.rules >= 33 && o.fx.undaunted) c.generic = Math.max(0, c.generic - g.opponents(p).length);
  // "~ costs {1} less to cast for each creature on the battlefield", "… if you control …"
  const sr = o.fx.selfReduce;
  if (sr) {
    let k = 0;
    if (sr.cond) k = g.evalCond(p, o, sr.cond, {}) ? 1 : 0;
    else if (sr.dyn) k = g.dynValue(p, sr.dyn);
    else {
      const pool = sr.where === 'gy' ? p.graveyard : sr.where === 'all' ? g.alive().flatMap(q => q.battlefield) : sr.where === 'opp' ? g.opponents(p).flatMap(q => q.battlefield) : p.battlefield;
      k = pool.filter(x => g.isA(x, sr.each.replace(/ cards?$/, ''))).length;
    }
    c.generic = Math.max(0, c.generic - sr.n * k);
  }
  // (Phase 2E-2, rules 26) "mana of any type can be spent to cast it" (Mnemonic Betrayal): every mana symbol is paid as
  // generic mana
  if (g.rules >= 26 && o.mayPlay?.anyMana && o.mayPlay.p === p.idx && o.zone === 'exile') { c.generic += c.pips.length; c.pips = []; }
  // (rules 50) cards50.js cost changes (Ancient Cellarspawn)
  { const d50 = C50.costMod50(g, p, o); if (d50) c.generic = Math.max(0, c.generic + d50); }
  // (rules 67) "~ costs {N} less if …", "red spells you cast cost {1} more" (play67.js)
  if (g.rules >= 67) { const d67 = P67.costMod67(g, p, o); if (d67) c.generic = Math.max(0, c.generic + d67); for (const s of P67.pips67(g, p, o)) c.pips.push([s]); }
  if (g.rules >= 68) {
    P68.costStatics68(g, p, o, c);
    for (const m of P68.defiled68(g, p, o)) { const i = c.pips.findIndex((/** @type {string[]} */ y) => y.length === 1 && y[0] === m); if (i >= 0) c.pips.splice(i, 1); }
    if (P68.krrik68(g, p)) c.pips = c.pips.map((/** @type {string[]} */ y) => (y.length === 1 && y[0] === 'B' ? parseCost('{B/P}').pips[0] : y));
  }
  // (rules 51) Damping Sphere, Disruptor Flute
  C51.costMod51(g, p, o, c);
  if (g.rules >= 72) { P72.tide72(g, p, o, c); P72.three72(g, c); }
  return { c, extra: o.zone === 'command' ? 2 * (p.castCount[o.iid] || 0) : 0 };
}
// The top card of p's library, when a permanent lets them play it (Courser of Kruphix, Future Sight)
/** @param {import('./engine.js').Game} g */
export function topPlayable(g, p, o) {
  if (p.library[p.library.length - 1] !== o) return false;
  // (rules 50) Gwenom: the top card of your library this turn
  if (C50.topPlay50(g, p)) return true;
  if (g.rules >= 72 && P72.top72(g, p, o)) return true;
  return p.battlefield.some(s => {
    const k = s.fx.playTop;
    if (!k) return false;
    // (Phase 2D-2, rules 25: a line that isn't about the top of the library: Crucible of Worlds, Omniscience, Yeva)
    if (g.rules >= 25 && s.fx.notTop25) return false;
    // The Reality Chip: only while attached; Augur of Autumn: only with coven
    if (s.fx.playTopAttached && !s.attachedTo) return false;
    if (s.fx.playTopCond && !g.evalCond(p, s, s.fx.playTopCond, {})) return false;
    // (rules 57, S2-2) "artifact spells and colorless spells" (Mystic Forge), "Angel spells and Human spells": either
    if (g.rules >= 57 && s.fx.playTopOr57) return !o.fx.type.land && s.fx.playTopOr57.some((/** @type {string} */ w) => (w === 'colorless' ? !g.colorsOf(o).length : g.isA(o, w)));
    if (k === 'historic') return o.fx.type.artifact || o.fx.type.legendary || o.fx.subtypes.includes('saga');
    if (k === 'all') return true;
    if (k === 'land') return o.fx.type.land;
    if (o.fx.type.land) return false;
    return k === 'spell' || g.isA(o, k);
  });
}
// The cost of an alternative way to cast (or extra costs added on top)
/** @param {import('./engine.js').Game} g */
export function altCost(g, o, alt) {
  if (alt === 'alt67') return parseCost(o.altPick67?.cost || '');
  if (alt === 'flashback' && g.rules >= 74 && o.fx.flashLess74) return P74.flashback74(g, o);
  const k = { retrace34: o.card.manaCost, mayhem34: o.fx.mayhem, harmonize34: o.fx.harmonize, disturb34: (o.baseCard?.fx || o.fx).disturb, mtmte43: (o.baseCard?.fx || o.fx).mtmte43, counters50: o.card.manaCost, beam43: o.fx.beam43, prowl46: o.fx.prowl46, freerun46: o.fx.freerun46, web46: o.fx.web46, emerge33: o.fx.emerge, morph: '{3}', bestow: o.fx.bestow, mutate: o.fx.mutate, madness: o.fx.madness, cleave: o.fx.cleave, aftermath: o.card.manaCost, fuse: o.card.altFace ? `${o.card.manaCost}${o.card.altFace.manaCost}` : null, foretold: o.fx.foretell, foretell: '{2}', plot: o.fx.plot, impending: o.fx.impending?.cost, flashback: o.tempFlashback === g.turn && !o.fx.flashback ? o.card.manaCost : o.fx.flashback, evoke: o.fx.evoke, miracle: o.fx.miracle, suspend: o.fx.suspend?.cost, overload: o.fx.overload, altMana: o.fx.altMana, escape: o.card.manaCost, escapeOwn: o.fx.escape?.cost, jumpstart: o.card.manaCost, dash: o.fx.dash, blitz: o.fx.blitz, spectacle: o.fx.spectacle }[alt];
  return k != null ? parseCost(k) : { generic: 0, pips: [], x: 0 };
}
/** @param {import('./engine.js').Game} g */
export function addCost(g, a, b) { return { generic: a.generic + b.generic, pips: [...a.pips, ...b.pips], x: a.x + b.x }; }
/** @param {import('./engine.js').Game} g */
export function reduces(g, what, o) {
  const t = o.fx.type;
  return { any: true, creature: t.creature, noncreature: !t.creature, artifact: t.artifact, enchantment: t.enchantment, 'instant and sorcery': t.instant || t.sorcery, instant: t.instant, sorcery: t.sorcery, legendary: t.legendary }[what]
    // "blue spells", "red or green", "colorless", "artifact or enchantment"
    ?? g.spellIs(o, what);
}
/** @param {import('./engine.js').Game} g */
export function canCast(g, p, o) { const m = g.castMode(p, o); return !!m && !timingRefuses(g, p, o, m); }
// The spells p has cast this turn (Rule of Law, Conduit of Ruin)
/** @param {import('./engine.js').Game} g */
export function castThisTurn(g, p) { return p.castList?.turn === g.turn ? p.castList.list : []; }
// Rule of Law, Deafening Silence, Ethersworn Canonist: one spell (of a kind) per player each turn
/** @param {import('./engine.js').Game} g */
export function spellCapped(g, p, o) {
  // (rules 50) Void Winnower and the other cards50.js casting bans
  if (C50.castBan50(g, p, o)) return true;
  // (rules 51) Ranger-Captain of Eos: no noncreature spells this turn
  if (C51.castBan51(g, p, o)) return true;
  for (const q of g.alive()) for (const s of q.battlefield) {
    const cap = s.fx.spellCap;
    if (!cap) continue;
    const kind = cap === 'any' ? () => true : cap === 'noncreature' ? x => !x.fx.type.creature : x => !x.fx.type.artifact;
    if (kind(o) && g.castThisTurn(p).some(kind)) return true;
  }
  return false;
}
// Ward on a permanent, its own or granted (Bronze Guardian, Innkeeper's Talent): { n: mana, life }
/** @param {import('./engine.js').Game} g */
export function wardOf(g, o) {
  if (g.rules >= 69 && noWard69(g, o)) return { n: 0, life: 0 };
  let n = o.fx.ward || 0, life = o.fx.wardLife || 0;
  for (const s of g.players[o.controller].battlefield) {
    const w = s.fx.wardGrant;
    if (!w || (w.other && s === o)) continue;
    if (w.counters ? !(o.counters > 0 || (o.named && Object.values(o.named).some(v => v > 0))) : !(w.what === 'commander' ? o.isCommander : g.spellIs(o, w.what))) continue;
    n = Math.max(n, w.n); life = Math.max(life, w.life);
  }
  // (rules 61, Sprint 6) ward from an Aura or Equipment on it keeps its cost (effects.js attachWard61: Winged Boots {4})
  if (g.rules >= 61 && o.zone === 'battlefield') for (const a of g.attachments(o)) { n = Math.max(n, a.fx.attachWard61 || 0); life = Math.max(life, a.fx.attachWardLife61 || 0); }
  return { n, life };
}
// (rules 62, Sprint 7; 702.21a, 113.2c) every instance of ward on the permanent, each its own trigger: its own ward, one for each
// permanent granting it (Innkeeper's Talent), one for each Aura or Equipment granting it (Winged Boots). wardOf above
// merges them into the largest, which rules 61 and earlier keep
/** @param {import('./engine.js').Game} g @returns {{ n: number, life: number, from: any }[]} */
export function wardsOf62(g, o) {
  if (g.rules >= 69 && noWard69(g, o)) return [];
  const out = [];
  if (o.fx.ward || o.fx.wardLife) out.push({ n: o.fx.ward || 0, life: o.fx.wardLife || 0, from: o });
  if (g.rules >= 73 && o.zone === 'battlefield' && P73.any73(g, o, 'minthara73')) out.push({ n: g.players[o.controller].experience || 0, life: 0, from: o });
  // (rules 65) "Ward—Sacrifice a creature" (Vein Ripper, Sauron); before, it cost {2}
  if (o.fx.wardSac65) out.push({ n: 0, life: 0, sac: o.fx.wardSac65, from: o });
  for (const s of g.players[o.controller].battlefield) {
    const w = s.fx.wardGrant;
    if (!w || (w.other && s === o)) continue;
    if (w.counters ? !(o.counters > 0 || (o.named && Object.values(o.named).some(v => v > 0))) : !(w.what === 'commander' ? o.isCommander : g.spellIs(o, w.what))) continue;
    if (w.n || w.life) out.push({ n: w.n || 0, life: w.life || 0, from: s });
  }
  if (o.zone === 'battlefield') for (const a of g.attachments(o)) if (a.fx.attachWard61 || a.fx.attachWardLife61) out.push({ n: a.fx.attachWard61 || 0, life: a.fx.attachWardLife61 || 0, from: a });
  return out;
}
// "Damage can't be prevented" (Questing Beast, Sunspine Lynx)
/** @param {import('./engine.js').Game} g */
export function noPrevent(g) { return g.alive().some(q => q.battlefield.some(s => s.fx.noPrevent)); }
// (Phase 2D-3) Converge (702.? "the number of colors of mana spent"): the most different colors the units a payment
// used can count as. A unit that could be several colors counts as one not yet counted (the payer chooses, 106.4);
// units with fewer choices are placed first.
// (rules 37) the amount of mana a payment spent (increment, 702.191a): the units it used, not cards exiled for delve
/** @param {any} plan */
/** (rules-judge review of S2-2) the units spent on the spell itself: a filter's cost is not (601.2h, 702.44a) */
const spellUsed57 = (/** @type {any} */ plan) => (plan.costUsed57 ? [...plan.used].filter((/** @type {number} */ i) => !plan.costUsed57.has(i)) : [...plan.used]);
export function spentOf37(plan) {
  if (!plan?.units || !plan.used) return 0;
  return spellUsed57(plan).filter((/** @type {number} */ i) => plan.units[i] && !plan.units[i].delve).length;
}
/** @param {any} plan */
// (rules 44) the mana spent, counted by color (W U B R G and C); a unit that could be paid as several colors counts for
// each of them (the player chooses which color it was)
export function colorsSpent44(plan) {
  /** @type {Record<string, number>} */
  const out = {};
  if (!plan?.units || !plan.used) return out;
  for (const i of spellUsed57(plan)) { const u = plan.units[i]; for (const c of new Set(u?.colors || [])) out[c] = (out[c] || 0) + 1; }
  return out;
}
export function convergeOf(plan) {
  if (!plan?.units || !plan.used) return 0;
  const us = spellUsed57(plan).map((/** @type {number} */ i) => plan.units[i]).filter(Boolean).map((/** @type {any} */ u) => (u.colors || []).filter((/** @type {string} */ c) => c !== 'C'));
  const seen = new Set();
  for (const cs of us.sort((a, b) => a.length - b.length)) { const c = cs.find(x => !seen.has(x)); if (c) seen.add(c); }
  return seen.size;
}

/** (rules 59) Can p pay these pact costs together at its next upkeep? Its permanents as they will be after its untap step
 * (all untapped, except those that don't untap: Mana Vault, Basalt Monolith), with an empty mana pool, colors included.
 * Only p's own permanents are read. @param {any} g @param {any} p @param {string[]} costs */
export function pactPayable59(g, p, costs) {
  const cost = { generic: 0, pips: /** @type {any[]} */ ([]), x: 0 };
  for (const c of costs) { const k = parseCost(c); cost.generic += k.generic; cost.pips.push(...k.pips); }
  const was = p.battlefield.map((/** @type {any} */ o) => o.tapped), pool = p.pool;
  try {
    p.pool = [];
    for (const o of p.battlefield) if (!o.fx.noUntap) o.tapped = false;
    return !!g.planPayment(p, cost);
  } finally { p.battlefield.forEach((/** @type {any} */ o, /** @type {number} */ i) => { o.tapped = was[i]; }); p.pool = pool; }
}
