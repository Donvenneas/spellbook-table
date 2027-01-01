// Effects resolving (rule 608): targets, the effect kinds card text is read into, damage, life, tokens and the rest.
// Split out of engine.js (Round 5, item 176): each function is one of Game's methods, with the game as `g`; Game keeps
// a one-line method that calls it, so nothing else changes.
import { parseCost, COLORS } from './basics.js';
import * as C50 from './cards50.js';
import * as C51 from './cards51.js';
import * as C65 from './cards65.js';
import * as P67 from './play67.js';
import * as P68 from './play68.js';
import * as P69 from './play69.js';
import * as P70 from './play70.js';
import * as P71 from './play71.js';
import * as P72 from './play72.js';
import * as P73 from './play73.js';
import * as P74 from './play74.js';
import * as P75 from './play75.js';
import * as P77 from './play77.js';
import { needsTarget, needsTargetIn, condText } from './effects.js';
import { shuffle, esc } from './util.js';
import * as K from './kingdomsPlay.js';
import * as R from './replacements.js';
import { tokenFx, createJace42 } from './zones.js';
import { wayMatch } from './basics.js';
import { markKeyword } from './counterkit.js';
import { effectDef } from './registry.js';
import { forbids } from './forbids.js';

/** (rules 60) does player q have hexproof against p ("you have hexproof": only opponents are kept out, 702.11c; a
 * Two-Headed Giant or Kingdoms teammate is not an opponent) @param {any} g @param {any} q @param {any} p */
export const hexPlayer60 = (g, q, p) => g.rules >= 60 && !!q && q.idx !== p.idx && g.opponents(p).includes(q) && q.battlefield.some((/** @type {any} */ s) => s.fx.hexPlayer);
/** @param {import('./engine.js').Game} g */
export function validTarget(g, t, p, src) {
  if (!t) return false;
  if (t.spell) return g.stack.includes(t.spell) && !t.spell.countered;
  // (rules 67) a card outside the battlefield that a second-reader target named (play67.js aim67 marks it)
  if (t.obj && g.rules >= 67 && t.obj.zone !== 'battlefield') return !!t.obj.tz67 && t.obj.tz67 === t.obj.zone;
  if (t.obj) return g.canTarget(p, t.obj, src);
  // (rules 13) A player with protection from everything (Teferi's Protection) can't be targeted by others (702.16j)
  if (t.player != null && g.rules >= 13 && t.player !== p?.idx && g.players[t.player]?.shield >= g.turn) return false;
  // (rules 60, coverage-auditor) a player with hexproof (Leyline of Sanctity) can't be targeted by an opponent (702.11c);
  // before, the target was allowed and the effect skipped them
  if (t.player != null && p && hexPlayer60(g, g.players[t.player], p)) return false;
  if (t.player != null && p && g.rules >= 67 && P67.youHave67(g, g.players[t.player], p)) return false;
  if (t.player != null && p && src && g.rules >= 68 && (P68.youShield68(g, g.players[t.player], p, src) || P68.youProt68(g, g.players[t.player], src))) return false;
  return t.player != null && !g.players[t.player].lost;
}
// (rules 13) Chaos Warp: the owner of the permanent shuffles it into their library (a token ceases to exist), then
// reveals the top card; a permanent card is put onto the battlefield under its owner's control (with its enter
// triggers), anything else stays on top of the library
/** @param {import('./engine.js').Game} g */
async function chaosWarp(g, p, src, o, S) {
  const q = g.players[o.owner];
  g.log(`${S}: ${g.pn(q)} shuffles ${g.cn(o)} into their library`, { kind: 'removal' });
  g.move(o, 'library');
  shuffle(q.library, g.rand);
  const top = q.library[q.library.length - 1];
  if (!top) { g.log(`${g.pn(q)}'s library is empty: nothing is revealed`, { kind: 'minor' }); return; }
  g.log(`${g.pn(q)} reveals ${g.cn(top)} from the top of their library`, { kind: 'minor', rule: '701.20' });
  if (!top.fx.type.permanent) return;
  g.move(top, 'battlefield', { under: q.idx });
  g.log(`${S} puts ${g.cn(top)} onto the battlefield under ${g.pn(q)}'s control`, { kind: 'minor' });
  g.trigger(top, 'etb');
}
// (rules 16) "Protection from the color of your choice", chosen as the effect resolves: a person is asked (the agent's
// chooseColor, when it has one); otherwise the color of the opposing spell or ability on the stack that targets the
// creature, else the most common color among opponents' creatures (what could block or fight it), else the color of
// the most opposing permanents
const COLOR_WORD = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' };
export const protName = q => COLOR_WORD[q] || q;
/** @param {import('./engine.js').Game} g */
export function protColorChoice(g, p, o) {
  const asked = p.agent.chooseProtColor?.(g, p, o);
  if (asked && COLOR_WORD[asked]) return asked;
  /** @type {Map<string, number>} */
  const count = new Map(Object.keys(COLOR_WORD).map(c => [c, 0]));
  const add = (/** @type {string} */ c, /** @type {number} */ n) => count.set(c, (count.get(c) || 0) + n);
  for (const it of g.stack) if (it.p !== p && it.targets?.some((/** @type {any} */ t) => t?.obj === o)) for (const c of g.colorsOf(it.o)) add(c, 100);
  for (const q of g.opponents(p)) for (const x of q.battlefield) for (const c of g.colorsOf(x)) add(c, x.fx.type.creature ? 3 : 1);
  return [...count].sort((a, b) => b[1] - a[1])[0][0];
}
// Does a counterspell for "what" (any, noncreature, instant or sorcery…) answer this spell card? (the AI's test,
// kept as it was for games before rules 17)
export function spellFits(what, o) {
  const t = o.fx.type;
  if (what === 'any') return true;
  if (what.includes('noncreature')) return !t.creature;
  if (what.includes('creature')) return t.creature;
  if (what.includes('instant or sorcery')) return t.instant || t.sorcery;
  if (what.includes('artifact')) return t.artifact;
  if (what.includes('enchantment')) return t.enchantment;
  return true;
}
const SPELL_TYPES = ['creature', 'artifact', 'enchantment', 'instant', 'sorcery', 'planeswalker', 'legendary'];
/** (item 208, rules 17) Is this spell on the stack a legal target for the counter effect e, and would e do anything
 * to it: every card type its words list (Swan Song: enchantment, instant or sorcery), the mana value limit (Mental
 * Misstep, Disdainful Stroke; X counts, 202.3e) and the color (Red Elemental Blast, Pyroblast).
 * Phase 2D-1: p is the counterspell's controller ("that targets a permanent you control").
 * @param {import('./engine.js').Game} g @param {any} e @param {any} item @param {any} [p] */
export function counterFits(g, e, item, p = null) {
  // (Phase 2D-1, rules 25) "counter target spell or ability that targets a permanent you control" (Not of This World):
  // a spell or ability that targets none of the counterspell's controller's permanents is not a legal target
  if (g.rules >= 25 && e.targetsMine && item && p) {
    const mine = (item.targets || []).some((/** @type {any} */ t) => t?.obj && t.obj.zone === 'battlefield' && t.obj.controller === p.idx && (e.targetsMine === 'permanent' || g.isA(t.obj, e.targetsMine)));
    if (!mine) return false;
  }
  if (!item || item.ability) return true;
  // (Phase 2D-1, rules 25) "with mana value less than or equal to the number of cards in its controller's graveyard"
  if (g.rules >= 25 && e.mv25) {
    const mv25 = (item.o.card.cmc || 0) + (item.x || 0) * (parseCost(item.o.card.manaCost).x || 0);
    if (mv25 > (g.players[item.p?.idx ?? item.o.owner]?.graveyard.length ?? 0)) return false;
  }
  const o = item.o, t = o.fx.type, w = e.what || 'any';
  if (w.includes('noncreature')) { if (t.creature) return false; } else {
    const listed = SPELL_TYPES.filter(x => w.includes(x));
    if (listed.length && !listed.some(x => t[x])) return false;
  }
  if (w.includes('multicolored') && g.colorsOf(o).length < 2) return false;
  const mv = (o.card.cmc || 0) + (item.x || 0) * (parseCost(o.card.manaCost).x || 0);
  if (e.mv && ((e.mv.min != null && mv < e.mv.min) || (e.mv.max != null && mv > e.mv.max))) return false;
  const col = e.color || e.ifColor;
  if (col && !g.colorsOf(o).includes(col)) return false;
  return true;
}
// Is the permanent o a "what" (creature, artifact or enchantment, nonland permanent…)? The words of a targeted effect.
/** @param {any} o @param {string} what @param {import('./engine.js').Game | null} [g] */
export function matchesWhat(o, what, g = null) {
  const t = o.fx.type;
  // (item 209, rules 17: the kinds read from "creature or enchantment", "artifact, creature, or planeswalker")
  if (Array.isArray(what)) return !!g && what.some(k => g.isA(o, k.replace(/nonartifact/, '').trim() || 'permanent') && !(/nonartifact/.test(k) && t.artifact) && !(/creature/.test(k) && !/noncreature/.test(k) && g.dormant(o)));
  // (rules 6: "target land" means a land, and a God below its devotion or an uncharged Spacecraft isn't a creature)
  if (g && g.rules >= 6) {
    if (what === 'land') return t.land;
    if (t.creature && g.dormant(o) && /creature/.test(what || 'creature')) return what === 'creature or planeswalker' ? t.planeswalker : false;
  }
  switch (what) {
    case 'creature': return t.creature;
    case 'artifact': return t.artifact;
    case 'enchantment': return t.enchantment;
    case 'planeswalker': return t.planeswalker;
    case 'creature or planeswalker': return t.creature || t.planeswalker;
    case 'artifact or enchantment': return t.artifact || t.enchantment;
    case 'artifact or creature': return g && g.rules >= 7 ? t.artifact || t.creature : t.creature;
    case 'nonland permanent': return !t.land;
    case 'permanent': return true;
    default: return t.creature;
  }
}
// The permanents and players a targeted effect may be aimed at, by its kind: the list a person chooses from, and from
// rules 17 (item 200) what the engine accepts when a spell is cast and when it resolves. {} for a kind with no list.
/** @param {import('./engine.js').Game} g @returns {{ objs?: any[], players?: number[] }} */
export function legalTargets(g, p, e, src) {
  e = withKinds(g, e);
  const all = g.players.flatMap(q => q.battlefield);
  switch (e.k) {
    case 'c50': return C50.targets50(g, p, e);
    case 'c51': { const prev = g.targetSrc; g.targetSrc = src; try { return C51.targets51(g, p, e); } finally { g.targetSrc = prev; } }
    case 'remove': return { objs: all.filter(o => matchesWhat(o, e.what, g) && !(e.nonbasic && g.rules >= 6 && o.fx.type.basic) && g.canTarget(p, o)) };
    case 'bounce': case 'flickerDelay': return { objs: all.filter(o => matchesWhat(o, e.what, g) && !o.fx.type.land && g.canTarget(p, o)) };
    case 'steal': return { objs: all.filter(o => (o.controller !== p.idx || g.rules >= 17) && matchesWhat(o, e.what, g) && g.canTarget(p, o)) };
    case 'pump': case 'protect': case 'counters': return { objs: all.filter(o => o.fx.type.creature && !(g.rules >= 6 && g.dormant(o)) && g.canTarget(p, o)) };
    case 'playerCounter': return e.who29?.startsWith('target') ? { players: g.alive().filter(q => e.who29 !== 'target opponent' || q !== p).map(q => q.idx) } : {};
    // (rules 32) a keyword counter's target creature (before, none was offered)
    case 'kwCounter': return g.rules >= 32 ? { objs: all.filter(o => o.fx.type.creature && g.canTarget(p, o)) } : {};
    case 'preventNext31': return { objs: all.filter(o => o.fx.type.creature && (!e.legendary || o.fx.type.legendary) && g.canTarget(p, o)) };
    case 'kindCounter28': return { objs: all.filter(o => matchesWhat(o, e.what || 'creature', g) && g.canTarget(p, o)) };
    case 'blink': return { objs: p.battlefield.filter(o => matchesWhat(o, e.what === 'creature' ? 'creature' : 'nonland permanent', g) && o !== src) };
    case 'loseLife': return { players: g.opponents(p).map(q => q.idx).concat(p.idx) };
    // (item 389, rules 24) "target player / target opponent draws … and loses … life"
    case 'drawLose': return { players: g.alive().filter(q => e.who !== 'target opponent' || q !== p).map(q => q.idx) };
    // (item 389, rules 24) a copy's target, for a person to pick (the AI picks its own); "you control" is in e.tr24
    case 'copyToken': return g.rules >= 24 ? { objs: all.filter(o => matchesWhat(o, (g.rules >= 7 && e.what7) || e.what, g) && g.canTarget(p, o)) } : {};
    case 'fight': case 'shrink': case 'minus': case 'goad': return { objs: all.filter(o => o.fx.type.creature && o.controller !== p.idx && g.canTarget(p, o)) };
    case 'tap': return { objs: all.filter(o => matchesWhat(o, e.what, g) && g.canTarget(p, o)) };
    // (rules 42) detain: a permanent an opponent controls; assimilate: an opponent's creature; a villainous choice: an opponent
    case 'detain42': return { objs: all.filter(o => o.controller !== p.idx && matchesWhat(o, e.what, g) && g.canTarget(p, o)) };
    case 'assimilate42': return e.on === 'bf' ? { objs: all.filter(o => o.controller !== p.idx && o.fx.type.creature && !(e.what === 'nonartifact creature' && o.fx.type.artifact) && g.canTarget(p, o)) } : {};
    case 'villain42': return { players: g.opponents(p).map(q => q.idx) };
    case 'grantWatch': return { objs: all.filter(o => o.fx.type.creature && g.canTarget(p, o)) };
    // (Phase 2E-1, rules 26) Chandra's Ignition: a creature you control; Gilded Drake: an opponent's creature; a punisher:
    // an opponent
    case 'ignition': return { objs: p.battlefield.filter(o => o.fx.type.creature && g.canTarget(p, o)) };
    case 'exchange': return { objs: all.filter(o => o.controller !== p.idx && matchesWhat(o, e.what, g) && g.canTarget(p, o)) };
    case 'offer': return { players: g.opponents(p).map(q => q.idx) };
    case 'regen': return { objs: p.battlefield.filter(o => o.fx.type.creature) };
    case 'damage': {
      const objs = /any|creature/.test(e.to) ? all.filter(o => (o.fx.type.creature || (/any/.test(e.to) && o.fx.type.planeswalker)) && g.canTarget(p, o)) : [];
      const players = /any|player|opponent/.test(e.to) ? g.alive().filter(q => !/opponent/.test(e.to) || q !== p).map(q => q.idx) : [];
      return { objs, players };
    }
    default: { const d = effectDef(e.k, g.rules); return d?.targets ? d.targets(g, p, e, src) : {}; }
  }
}
// (rules 58, 700.2 / 601.2c) Can this mode of a modal spell be chosen: every effect in it that targets has a legal target
// (a counter or copy of a spell needs a spell on the stack; a kind with no target list is taken as choosable)
/** @param {import('./engine.js').Game} g @param {any} p @param {any} src @param {any[]} mode */
export function modeLegal58(g, p, src, mode) {
  return mode.every(e => {
    if (!needsTargetIn(e, g.rules)) return true;
    if (['counter', 'counterAbility', 'copySpell'].includes(e.k)) return g.stack.some((/** @type {any} */ it) => it.o !== src);
    const prev = g.targetSrc;
    g.targetSrc = src;
    try {
      const l = legalTargets(g, p, e, src);
      if (!l.objs && !l.players) return true;
      return (l.objs || []).some(o => targetFits(g, p, e, o, src)) || !!l.players?.length;
    } finally { g.targetSrc = prev; }
  });
}
// (rules 58, 700.2) How many modes a modal spell takes: { n, min }. "Choose two" is exactly two (fewer only when fewer can
// be chosen legally); "one or both", "one or more", "up to one" (min58) and a commander's "you may choose both instead"
// allow fewer. same: a mode may be chosen more than once (700.2d).
/** @param {import('./engine.js').Game} g @param {any} p @param {any} o @param {any} m */
export function modeCount58(g, p, o, m) {
  const up = !!m.up && g.evalCond(p, o, m.up.cond, { kicked: o.kicked });
  const n = up ? m.up.n : m.n;
  if (m.paws68) return { n, min: m.min58 ?? 0, same: true };
  const legal = m.modes.filter((/** @type {any[]} */ x) => modeLegal58(g, p, o, x)).length;
  const most = m.same58 ? (legal ? n : 0) : Math.min(n, legal);
  const min = Math.min(most, up ? 1 : m.min58 ?? n);
  return { n: most, min, same: !!m.same58 };
}
// (item 209, rules 17) The effect with its "what" replaced by the list of kinds its words name, when they name several
/** @param {import('./engine.js').Game} g @param {any} e */
export const withKinds = (g, e) => (g.rules >= 17 && e.tr?.kinds ? { ...e, what: e.tr.kinds } : e);
const TR_COLOR = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
/** (item 209, rules 17) Does the permanent o fit what the effect's words ask of its target (e.tr, read by
 * effects.js targetWords)? The one test used when an effect resolves, by the AI when it picks a target and for the
 * list a person chooses from.
 * @param {import('./engine.js').Game} g @param {any} p the effect's controller @param {any} e @param {any} o @param {any} [src] */
// A spell on the stack that counterspells can't counter: printed "can't be countered", made uncounterable as it was cast
// (Cavern of Souls, "your next spell can't be countered"), its caster shielded this turn (Veil of Summer), a permanent
// that stops all countering, or one of its owner's permanents that protects their spells. One test, used when a counter
// resolves and by the AI before it spends a counterspell (Phase 2K).
/** @param {import('./engine.js').Game} g @param {any} item */
export function cantBeCountered(g, item) {
  if (!item || item.ability) return false;
  const o = item.o;
  if (g.rules >= 69 && P69.uncount69(g, item)) return true;
  return !!(o.fx.uncounterable || item.uncounterable || (g.rules >= 5 && item.p?.shieldTurn === g.turn) || g.alive().some(q => q.battlefield.some(x => x.fx.noCounterAll))
    || g.players[o.owner]?.battlefield.some(x => x.fx.protectsSpells && (!x.fx.costReduce?.minMv || (o.card.cmc || 0) >= x.fx.costReduce.minMv) && (g.rules < 61 || protFits61(g, o, x.fx.protects61))));
}
// (rules 61, Sprint 6) Does a "… spells you control can't be countered" line cover this spell (effects.js protWhat61)?
// Rhythm of the Wild: creature spells only; before, every spell.
/** @param {import('./engine.js').Game} g @param {any} o @param {any} w */
function protFits61(g, o, w) {
  if (!w) return true;
  const t = o.fx.type, cols = g.colorsOf(o);
  if (w.types.length && !w.types.some((/** @type {string} */ x) => t[x])) return false;
  if (w.non.some((/** @type {string} */ x) => t[x])) return false;
  if (w.colors.length && !w.colors.some((/** @type {string} */ c) => cols.includes(c))) return false;
  if (w.colorless && cols.length) return false;
  return true;
}
export function targetFits(g, p, e, o, src) {
  // (rules 65) "target creature that player controls": the player the trigger was about, while the target is chosen
  // (rules 65) Fatal Push: "if it has mana value 2 or less" (a bigger creature could be targeted, with no effect)
  if (e.maxMv65 != null && (o.card.cmc || 0) > e.maxMv65) return false;
  if (e.that65 && g.trig59 && o.zone === 'battlefield' && o.controller !== (g.trig59.target ?? g.trig59.p)) return false;
  // (item 389: a copy's restrictions are read from rules 24, e.tr24)
  const r = e.tr || (g.rules >= 24 ? e.tr24 : null);
  if (r && g.rules >= 17 && !wordsFit(g, p, r, o, src)) return false;
  // (Phase 2D-1, rules 25) words read since: graveyard targets (Persist's "nonlegendary creature card"), the creature an
  // Equipment attaches to (Mithril Coat's "legendary creature you control") and mana value limits counted on the board
  // or from X (Drown in the Loch, Kozilek's Command, Thieving Skydiver)
  if (e.tr25 && g.rules >= 25 && !wordsFit(g, p, e.tr25, o, src)) return false;
  return true;
}
// (a bound that is counted: the number of cards in the target's controller's graveyard, or the X paid for the source)
/** @param {import('./engine.js').Game} g @param {any} v @param {any} o @param {any} src */
const boundOf = (g, v, o, src) => (v && typeof v === 'object' ? (v.dyn === 'ctlGy' ? g.players[o.zone === 'battlefield' ? o.controller : o.owner]?.graveyard.length ?? 0 : v.dyn === 'castX' ? src?.castX || 0 : 0) : v);
/** @param {import('./engine.js').Game} g @param {any} p @param {any} r @param {any} o @param {any} [src] */
function wordsFit(g, p, r, o, src) {
  const t = o.fx.type, cols = g.colorsOf(o);
  for (const w of r.not || []) {
    if (w in TR_COLOR ? cols.includes(TR_COLOR[w]) : w === 'token' ? o.token : w in t ? t[w] : o.fx.subtypes.includes(w)) return false;
  }
  if (r.colors && !r.colors.some(c => cols.includes(c))) return false;
  if (r.multi && cols.length < 2) return false;
  if (r.mono && cols.length !== 1) return false;
  if (r.colorless && cols.length) return false;
  const between = (/** @type {number} */ v, /** @type {any} */ lim) => !lim || ((lim.min == null || v >= boundOf(g, lim.min, o, src)) && (lim.max == null || v <= boundOf(g, lim.max, o, src)));
  if (!between(o.card.cmc || 0, r.mv)) return false;
  if ((r.power || r.tough) && !t.creature) return false;
  if (!between(g.power(o), r.power) || !between(g.toughness(o), r.tough)) return false;
  if (r.state) {
    const att = o.attacking != null, blk = o.blocking != null;
    if (r.state === 'attacking' ? !att : r.state === 'blocking' ? !blk : !(att || blk)) return false;
  }
  if (r.tapped != null && !!o.tapped !== r.tapped) return false;
  if (r.legendary && !t.legendary) return false;
  if (r.token && !o.token) return false;
  if (r.other && o === src) return false;
  if (r.kw && !r.kw.some(k => g.has(o, k))) return false;
  if (r.noKw && g.has(o, r.noKw)) return false;
  if (r.ctl === 'you' && o.controller !== p.idx) return false;
  if (r.ctl === 'opp' && o.controller === p.idx) return false;
  // (rules 51) "target permanent you own" (Staff of Compleation)
  if (r.own51 && o.owner !== p.idx) return false;
  // (rules 62, Sprint 7) "with a counter on it" (Hidden Hideout): any kind of counter, loyalty included
  if (r.counter62 && !((o.counters || 0) !== 0 || Object.values(o.named || {}).some(v => Number(v) > 0) || (o.fx.type.planeswalker && (o.loyalty || 0) > 0))) return false;
  return true;
}
/** (items 200 and 209, rules 17) Is t a legal target for the effect e: for a permanent, one of the effect kind's
 * targets (legalTargets) that also fits the restrictions in its words (targetFits).
 * @param {import('./engine.js').Game} g @param {any} p @param {any} e @param {any} t @param {any} [src] */
export function targetLegal(g, p, e, t, src) {
  if (g.rules >= 70 && t?.spell && e?.k === 'aim67') return !!e.a.sp && P70.spells70(g, p, e, src).includes(t.spell);
  // (rules 56, rules-judge review of R30) no effect means no legal target; a player target must be one the effect allows
  // ("target opponent" is never its own caster)
  if (g.rules >= 56 && t && !t.obj && t.player != null) {
    if (!e) return false;
    const prev = g.targetSrc;
    g.targetSrc = src;
    try { const l = legalTargets(g, p, e, src); return !l.players || l.players.includes(t.player); } finally { g.targetSrc = prev; }
  }
  if (g.rules >= 56 && t?.obj && !e) return false;
  if (g.rules < 17 || !t?.obj) return true;
  if (!targetFits(g, p, e, t.obj, src)) return false;
  const prev = g.targetSrc;
  g.targetSrc = src;
  try { const l = legalTargets(g, p, e, src); return !l.objs || l.objs.includes(t.obj); } finally { g.targetSrc = prev; }
}
// (Phase 2E-2, rules 26) Can a search find this card: its card types (e.types) and its other words (e.subs26: "a Dragon
// card", "a legendary card", "an Aura or Equipment card")?
/** @param {import('./engine.js').Game} g @param {any} e @param {any} o */
export function tutorFits(g, e, o) {
  if (e.types?.length && !e.types.some((/** @type {string} */ t) => o.fx.type[t])) return false;
  // (rules 51) the search words the old reading dropped (cards51.js: mana value, mana cost, a mana ability)
  if (e.fit51 && g.rules >= 51 && !C51.fits51(e, o)) return false;
  // (rules 64, Sprint 9) the mana value limit and different names (worked out in the tutor case from e.mv64)
  if (e.mvMax64 != null && g.rules >= 64 && (o.card.cmc || 0) > e.mvMax64) return false;
  if (e.lim65 && !C65.tutorFits65(g, e.lim65, o)) return false;
  if (e.notNames64 && g.rules >= 64 && e.notNames64.includes(o.card.name)) return false;
  if (g.rules < 26 || !e.subs26) return true;
  const COL = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
  /** @param {string} w @returns {boolean} */
  const has = w => {
    if (/^non-?/.test(w)) return !has(w.replace(/^non-?/, ''));
    if (w in COL) return (o.card.colors || []).includes(COL[w]);
    if (w === 'colorless') return !(o.card.colors || []).length;
    if (w === 'multicolored') return (o.card.colors || []).length > 1;
    if (w === 'legendary') return !!o.fx.type.legendary;
    if (w === 'basic') return !!o.fx.type.basic;
    return o.fx.subtypes.includes(w) || o.fx.subtypes.includes(w.replace(/s$/, '')) || (!!o.fx.kw?.has?.('changeling') && !!o.fx.type.creature);
  };
  return e.subs26.some((/** @type {string[]} */ alt) => alt.every(has));
}
// (who controls the effect resolving now: life they make others lose counts as eliminating them, for Kingdoms)
/** @param {import('./engine.js').Game} g */
export async function runEffects(g, p, src, effects, ctx = {}) {
  const prev = g.effectP;
  g.effectP = p?.idx ?? null;
  // (Phase 2D-1) The zone changes this spell or ability makes are kept while it resolves (ctx.trail, zones.js move), for
  // "if … this way"; an "if" branch or a nested run adds to the same list
  const prevTrail = g.trail;
  if (!ctx.trail) ctx = { ...ctx, trail: [] };
  g.trail = ctx.trail;
  try { return await g.runEffects0(p, src, effects, ctx); } finally { g.effectP = prev; g.trail = prevTrail; }
}
/** @param {import('./engine.js').Game} g */
export async function runEffects0(g, p, src, effects, ctx = {}) {
  for (let i = 0; i < effects.length; i++) {
    if (g.over || p.lost) return;
    // (Phase 2F-1, rules 27) The permanents each effect created, returned, targeted or changed (g.touched27: zones.js
    // entered, the group effects below, the effect's target), for a following "those creatures …" / "untap it" (them27).
    // An effect that touched nothing leaves the last group in place; a nested run adds to the outer one.
    if (g.rules >= 27) {
      const outer = g.touched27;
      g.touched27 = []; g.lastTgt27 = null;
      try { await g.doEffect(p, src, effects[i], ctx, i); } finally {
        const got = g.touched27;
        if (g.lastTgt27?.obj) got.push(g.lastTgt27.obj);
        g.touched27 = outer; g.lastTgt27 = null;
        if (outer) outer.push(...got);
        if (effects[i].k !== 'them27' && got.length) ctx.them27 = [...new Set(got)];
      }
    } else await g.doEffect(p, src, effects[i], ctx, i);
    g.sbaPass();
  }
}
// (Phase 2F-1, rules 27) A permanent an effect just changed, for "those creatures …" (runEffects0)
/** @param {import('./engine.js').Game} g @param {any} o */
export function touch27(g, o) { if (g.touched27 && o) g.touched27.push(o); }
/** @param {import('./engine.js').Game} g */
export async function doEffect(g, p, src, e, ctx, i) {
  // X from the mana paid, or a counted amount (devotion, creatures you control) checked on resolution
  // (item 207, rules 17) "X, where X is …": the amount the clause names (e.xw), when no X was paid
  const X = v => (v === 'X' ? ctx.x || (e.xw && g.rules >= 17 ? g.dynValue(p, e.xw, { ...ctx, src }) : 0) : v && typeof v === 'object' ? g.dynValue(p, v, { ...ctx, src }) : v);
  const S = g.cn(src);
  // (item 211, rules 17) "… for each burden counter on ~": the amount is counted now
  if (e.nPer && g.rules >= 17) e = { ...e, n: e.nPer };
  // (rules 29) "… for each experience counter you have" (Otharri): counted now
  if (e.nPer29 && g.rules >= 29) e = { ...e, n: e.nPer29 };
  // (rules 64, Sprint 9) "draw a card for each …", Smuggler's Share's Treasures: counted now (effects.js each64)
  if (e.nPer64 && g.rules >= 64) e = { ...e, n: e.nPer64 };
  // (rules 65) the same for every other kind (cards65.js forEach65)
  if (e.per65) e = C65.per65(e, X);
  // (rules 6: a second reading of the same words does nothing; see readRiders in effects.js)
  if (e.dup && g.rules >= 6) return;
  // (an effect read from rules 16 on: older games and their replays play without it)
  if (e.since && g.rules < e.since) return;
  // (item 389: an older reading replaced from rules 24, kept for older games and their replays)
  if (e.until && g.rules >= e.until) return;
  let tgt = ctx.targets?.[i];
  // (item 389, rules 24) a person chose no target for "up to one target": this part does nothing
  if (tgt?.none) { if (!tgt.dropped57) g.log(`${S}: no target chosen`, { kind: 'minor' }); return; }
  // (item 389, rules 24) a further target of "up to two target …": optional, chosen now only for the AI when none was, and
  // never the same object as another target of the effect
  if (e.more) {
    const used = new Set(ctx.used || []);
    // (none chosen yet: the AI picks one now, as it does for its other targets; a person is never picked for)
    if (!tgt?.obj && tgt?.player == null && !p.agent.human && g.rules >= 24) {
      g.pickedTargets = [...used].map(o => ({ obj: o }));
      try { tgt = p.agent.chooseTarget(g, p, e, src); } finally { g.pickedTargets = null; }
    }
    if (!tgt?.obj && tgt?.player == null) return;
    if (tgt.obj && used.has(tgt.obj)) return;
    if (!g.validTarget(tgt, p, src)) { g.log(`${S}: ${g.tname(tgt)} is no longer a legal target`, { kind: 'minor', rule: '608.2b' }); return; }
  }
  if (needsTargetIn(e, g.rules) && !g.validTarget(tgt, p, src)) {
    // A spell's chosen target that became illegal is skipped, never swapped for a new one (608.2b)
    if (ctx.strict && tgt) { g.log(`${S}: ${g.tname(tgt)} is no longer a legal target`, { kind: 'minor', rule: '608.2b' }); return; }
    tgt = p.agent.chooseTarget(g, p, e, src);
  }
  const tName = t => g.tname(t);
  // (item 209, rules 17) A permanent the effect's words don't allow isn't a legal target: nothing happens to it (608.2b)
  if (tgt?.obj && needsTargetIn(e, g.rules) && !targetLegal(g, p, e, tgt, src)) { g.log(`${S}: ${g.cn(tgt.obj)} is not a legal target`, { kind: 'minor', rule: '608.2b' }); return; }
  // (item 389) what this spell or ability has targeted so far, so a further target of "up to two" is another one
  if (tgt?.obj && g.rules >= 24) (ctx.used ||= []).push(tgt.obj);
  // (Phase 2F-1, rules 27: "untap it" after this effect means its target)
  if (g.rules >= 27 && tgt?.obj && needsTargetIn(e, g.rules)) g.lastTgt27 = tgt;
  // (item 208, rules 17) "Destroy target permanent if it's blue" (Pyroblast): another color is a legal target, but nothing happens
  if (g.rules >= 17 && e.ifColor && e.k !== 'counter' && tgt?.obj && !g.colorsOf(tgt.obj).includes(e.ifColor)) { g.log(`${S}: ${g.cn(tgt.obj)} isn't ${protName(e.ifColor)}, nothing happens`, { kind: 'minor' }); return; }
  // Shalai, Leyline of Sanctity-style: an opponent with hexproof can't be targeted
  if (tgt?.player != null && tgt.player !== p.idx && g.players[tgt.player]?.battlefield.some(s => s.fx.hexPlayer)) { g.log(`${S}: ${g.pn(g.players[tgt.player])} has hexproof`, { kind: 'minor' }); return; }
  // (FORGE-STUDY F1) a kind in the effect registry resolves there (registry.js)
  { const d = effectDef(e.k, g.rules); if (d?.resolve) { await d.resolve(g, p, src, e, ctx, tgt, X); return; } }
  switch (e.k) {
    // Rhystic Study, Smothering Tithe, Esper Sentinel: the other player pays, or the watcher gets the effect
    case 'tax': {
      const payer = g.players[e.payer];
      const plan = payer && !payer.lost && g.planPayment(payer, { generic: e.tax, pips: [], x: 0 });
      const pays = plan && (await (payer.agent.payTaxAsync ? payer.agent.payTaxAsync(g, payer, src, e) : payer.agent.payTax(g, payer, src, e)));
      if (pays) {
        // (rules 61) the payment keeps back the colors a combo of the payer's still needs (Agent.comboAvoid61)
        const avoid61 = g.rules >= 61 && payer.agent.comboAvoid61 ? payer.agent.comboAvoid61(g, payer) : null;
        g.commitPayment(payer, g.planPayment(payer, { generic: e.tax, pips: [], x: 0 }, 0, null, avoid61) || plan);
        g.log(`${g.pn(payer)} pays {${e.tax}} for ${S}`, { kind: 'minor' });
      } else {
        if (payer && !payer.lost) g.log(`${g.pn(payer)} doesn't pay {${e.tax}} for ${S}`, { kind: 'minor' });
        await g.runEffects(p, src, e.effects, {});
      }
      break;
    }
    case 'mill': {
      const who = e.who === 'you' ? [p] : e.who === 'that player' ? [g.thatPlayer(p, ctx)].filter(Boolean) : e.who === 'defending player' ? [g.players[src.attacking ?? -1]].filter(q => q && !q.lost) : e.who.startsWith('target') ? (tgt?.player != null ? [g.players[tgt.player]] : []) : e.who === 'each player' ? g.alive() : g.opponents(p);
      const n = (e.n?.dyn === 'theirHand' || e.n?.dyn === 'theirGy' ? 0 : X(e.n)) * (ctx.copies || 1);
      for (const q of who) {
        // Bruvac, The Water Crystal: opponents of their controller mill more
        // (Folio of Fancies: as many as the cards in their hand)
        let n2 = e.n?.dyn === 'theirHand' ? q.hand.length * (ctx.copies || 1) : e.n?.dyn === 'theirGy' ? q.graveyard.length : n;
        for (const r of g.opponents(q)) for (const s of r.battlefield) if (s.fx.millMore) n2 = s.fx.millMore.double ? n2 * 2 : n2 + s.fx.millMore.plus;
        let k = Math.min(n2, q.library.length);
        // (rules 7) Grindstone: repeat while the two cards milled share a color (Painter's Servant makes them all share one)
        if (g.rules >= 7 && e.repeatShared) {
          k = 0;
          for (let more = true; more && q.library.length;) {
            const two = q.library.slice(-2).reverse();
            for (const c of two) g.move(c, 'graveyard');
            k += two.length;
            const [a, b] = two.map(c => g.colorsOf(c));
            more = two.length === 2 && a.some(c => b.includes(c));
          }
          g.log(`${g.pn(q)} mills ${k} card${k === 1 ? '' : 's'}${q.library.length ? '' : ', emptying their library'} (${S}, repeating while the pair shares a color)`, { kind: k >= 20 ? 'removal' : 'minor', rule: '701.13a' });
          continue;
        }
        const milled = [];
        for (let j = 0; j < k; j++) { const c = q.library[q.library.length - 1]; g.move(c, e.exile ? 'exile' : 'graveyard'); milled.push(c); }
        g.log(`${g.pn(q)} mills ${k} card${k === 1 ? '' : 's'}${q.library.length ? '' : ', emptying their library'} (${S})`, { kind: k >= 20 ? 'removal' : 'minor', rule: '701.13a' });
        if (g.rules >= 69 && milled.length && !e.exile) g.fire('milled69', { p: q.idx, os: milled });
        // (Phase 2D-5, rules 25) "Mill a card. You may play that card this turn" (Tablet of Discovery)
        if (e.play25 && g.rules >= 25) for (const c of milled) if (c.zone === 'graveyard' || c.zone === 'exile') { c.mayPlay = { p: p.idx, until: g.turn }; g.log(`${g.pn(p)} may play ${g.cn(c)} this turn`, { kind: 'minor' }); }
      }
      break;
    }
    // Dramatic Reversal and friends: untapped mana sources can be tapped again right away
    case 'untapAll': {
      const kinds = { 'nonland permanents': o => !o.fx.type.land, artifacts: o => o.fx.type.artifact, creatures: o => o.fx.type.creature, lands: o => o.fx.type.land, permanents: () => true, 'nonland permanents s': o => !o.fx.type.land };
      const ok = kinds[e.what] || (() => true);
      // "untap target …": the most useful ones (mana sources first)
      let list = p.battlefield.filter(o => o.tapped && ok(o));
      // (rules 7) the AI untaps the combo loop's engine first (Kiki-Jiki with a Deceiver Exarch copy)
      const eng = g.rules >= 7 && !p.agent.chooseCostAsync && p.agent.loopEngine?.(g, p, src);
      if (eng && list.includes(eng)) list = [eng, ...list.filter(o => o !== eng)];
      // (you choose which ones in your seat; the AI takes the best mana sources)
      if (e.n && list.length > e.n) list = p.agent.chooseCostAsync ? await p.agent.chooseCostAsync(g, p, list, e.n, `${S}: choose ${e.n === 1 ? 'a permanent' : `up to ${e.n} permanents`} to untap`)
        : eng && list[0] === eng ? list.slice(0, e.n) : list.sort((a, b) => (b.fx.mana?.amount || 0) - (a.fx.mana?.amount || 0)).slice(0, e.n);
      for (const o of list) g.untapObj(o);
      if (list.length) g.log(`${S} untaps ${list.length === 1 ? g.cn(list[0]) : `${list.length} of ${g.pn(p)}'s permanents`}`, { kind: 'minor' });
      break;
    }
    // Redirect Lightning: the targeted spell or ability gets a new single target of our choosing
    case 'redirect': {
      const it = tgt?.spell;
      if (!it) break;
      const idx = (it.targets || []).findIndex(Boolean);
      let pick = idx >= 0 && p.agent.redirectTarget?.(g, p, it, idx);
      // (rules 56, R30, 115.7a) a target can only be changed to another legal target of that spell or ability
      if (pick && g.rules >= 56 && !(g.validTarget(pick, it.p, it.o) && targetLegal(g, it.p, it.effects?.[idx], pick, it.o))) {
        g.log(`${S} can't change ${g.cn(it.o)}'s target: ${g.tname(pick)} is not a legal target for it, so the target stays`, { kind: 'minor', rule: '115.7a' });
        pick = null;
      }
      if (pick) {
        const was = g.tname(it.targets[idx]);
        it.targets[idx] = pick;
        g.log(`${S} changes ${g.cn(it.o)}'s target from ${was} to ${g.tname(pick)}`, { kind: 'removal', rule: '115.7' });
      }
      break;
    }
    case 'silence': {
      const who = e.who.startsWith('target') ? (tgt?.player != null ? [g.players[tgt.player]] : []) : g.opponents(p);
      for (const q of who) g.silenced[q.idx] = g.turn;
      if (who.length) g.log(`${who.map(q => g.pn(q)).join(', ')} can't cast spells this turn (${S})`, { kind: 'removal' });
      break;
    }
    case 'adNauseam': {
      // Keep revealing while it's safe: stop around 10 life, at 12 cards, or before the library runs out
      let n = 0, lost = 0;
      while (p.library.length > 1 && n < 12) {
        const top = p.library[p.library.length - 1];
        if (p.life - (top.card.cmc || 0) < 10) break;
        g.draw(p, 1, true);
        p.life -= top.card.cmc || 0; lost += top.card.cmc || 0; n++;
      }
      if (lost) g.emit('life', { p: p.idx, d: -lost });
      g.log(`${g.pn(p)} reveals ${n} cards into their hand and loses ${lost} life (${S})`);
      break;
    }
    case 'counter': case 'counterAbility':
      // (rules 13) What a counterspell sets up for later, whether or not the spell can be countered (608.2c: the rest
      // of the spell still happens). Mana Drain: {C} equal to the spell's mana value (X included, 202.3e) at the
      // beginning of its caster's next main phase. Arcane Denial: the spell's controller may draw up to two cards at
      // the beginning of the next turn's upkeep.
      if (g.rules >= 13 && tgt?.spell && !tgt.spell.ability) {
        const sp = tgt.spell, mv = (sp.o.card.cmc || 0) + (sp.x || 0) * (parseCost(sp.o.card.manaCost).x || 0);
        if (e.laterMana) g.addLater(p, src, 'main', mv ? [{ k: 'addManaN', n: mv, color: 'C' }] : [], `add {C} equal to ${sp.o.card.name}'s mana value (${mv})`);
        if (e.laterDraw && sp.p && !sp.p.lost) g.addLater(p, src, 'upkeep', [{ k: 'drawUpTo', n: e.laterDraw, who: sp.p.idx }], `${sp.p.name} may draw up to ${e.laterDraw} cards`);
      }
      if (tgt?.spell && !tgt.spell.ability && cantBeCountered(g, tgt.spell)) {
        g.log(`${g.cn(tgt.spell.o)} can't be countered`, { kind: 'minor' });
        break;
      }
      // (item 208, rules 17) A spell the counterspell's words don't fit isn't a legal target (608.2b), and
      // "unless its controller pays {N}": that player is asked and, paying, keeps the spell (118.12)
      if (g.rules >= 17 && tgt?.spell && !tgt.spell.ability) {
        // (rules 42) Dispelling Exhale: a higher "unless" when a Dragon was beheld as it was cast
        if (g.rules >= 42 && e.unless42 && src.beheld42) e = { ...e, unless: e.unless42 };
        if (!counterFits(g, e, tgt.spell, p)) { g.log(`${S}: ${g.cn(tgt.spell.o)} is not a legal target`, { kind: 'minor', rule: '608.2b' }); break; }
        const payer = tgt.spell.p, cost = { generic: e.unless || 0, pips: [], x: 0 };
        if (e.unless && payer && !payer.lost) {
          const pays = g.planPayment(payer, cost) && (await (payer.agent.payUnlessAsync ? payer.agent.payUnlessAsync(g, payer, src, e, tgt.spell) : payer.agent.payUnless(g, payer, src, e, tgt.spell)));
          const plan = pays && g.planPayment(payer, cost);
          if (plan) {
            g.commitPayment(payer, plan);
            g.log(`${g.pn(payer)} pays {${e.unless}} for ${S}: ${g.cn(tgt.spell.o)} is not countered`, { kind: 'minor', rule: '118.12' });
            break;
          }
          g.log(`${g.pn(payer)} doesn't pay {${e.unless}} for ${S}`, { kind: 'minor' });
        }
      }
      if (tgt?.spell) {
        tgt.spell.countered = true;
        // (Phase 2E-3, rules 26) Delay: exiled with time counters and suspended (its owner casts it when the last comes off,
        // 702.62); Render Silent: the spell's controller can't cast spells this turn
        if (g.rules >= 26 && e.suspend26 && !tgt.spell.ability && !tgt.spell.o.spellCopy) {
          const so = tgt.spell.o, owner = g.players[so.owner];
          tgt.spell.toExile = true; so.timeCounters = e.suspend26; (owner.suspended ||= []).push(so);
          g.log(`${g.cn(so)} is exiled with ${e.suspend26} time counters and suspended (${S})`, { kind: 'minor', rule: '702.62a' });
        }
        if (g.rules >= 26 && e.silenceCtl26 && tgt.spell.p) { g.silenced[tgt.spell.p.idx] = g.turn; g.log(`${g.pn(tgt.spell.p)} can't cast spells this turn (${S})`, { kind: 'removal' }); }
        if (!tgt.spell.ability) g.noteWinStopped(tgt.spell.p, tgt.spell.o, 'countered');
        // (Baral: "whenever a spell or ability you control counters a spell")
        if (!tgt.spell.ability) g.fire('countered', { p: p.idx, o: tgt.spell.o });
        // Reprieve, Remand-style: the spell goes back to its owner's hand
        if (e.toHand) tgt.spell.toHand = true;
        // (Phase 2F-5, rules 27) "If that spell is countered this way, exile it / put it on top of its owner's library instead"
        // (Force of Negation, Memory Lapse; engine.js resolveItem moves it)
        if (g.rules >= 27 && e.exile27) tgt.spell.toExile = true;
        if (g.rules >= 27 && e.top27) tgt.spell.toTop27 = true;
        g.log(`${g.cn(tgt.spell.o)}${tgt.spell.ability ? "'s ability" : ''} is countered`, { kind: 'removal', rule: '701.6a' });
        // (rules 6) Swan Song's Bird, An Offer You Can't Refuse's Treasures: for the countered spell's controller
        if (e.comp && g.rules >= 6 && tgt.spell.p && !tgt.spell.p.lost) await compensate(g, tgt.spell.p, src, e.comp, 0);
        g.emit('update');
      }
      break;
    case 'copySpell': {
      if (!tgt?.spell) break;
      const orig = tgt.spell;
      // (Phase 2D-8, rules 25) Twinning Staff: "copy it that many times plus an additional time"
      const extraCopies = g.rules >= 25 ? p.battlefield.filter(s => s.fx.copyPlus).length : 0;
      // (rules 60, S5-2) each copy of an instant or sorcery triggers the copier's magecraft (cards51.js magecraftCopy60)
      const mage60 = () => { if (g.rules >= 60 && !orig.ability) C51.magecraftCopy60(g, p, orig.o); };
      for (let k = 0; k < extraCopies; k++) { g.log(`${g.pn(p)} copies ${g.cn(orig.o)} an additional time`, { kind: 'cast', p: p.idx, rule: '707.10' }); mage60(); await g.runEffects(p, orig.o, orig.o.fx.spell.filter(x => x.k !== 'copySpell'), { x: orig.x, copy: true }); }
      g.log(`${g.pn(p)} copies ${g.cn(orig.o)}`, { kind: 'cast', p: p.idx, rule: '707.10' });
      mage60();
      await g.beat(0.8);
      const copyEffects = orig.o.fx.spell.filter(x => x.k !== 'copySpell');
      // (Phase 2D-3, rules 25: a copy wasn't cast, so no mana was spent on it: converge counts 0, 707.10)
      await g.runEffects(p, orig.o, copyEffects, { x: orig.x, ...(g.rules >= 25 ? { copy: true } : {}) });
      break;
    }
    case 'steal': {
      const o = tgt?.obj;
      // (rules 7) Zealous Conscripts on your own permanent: you already control it, but it still untaps and gains haste
      if (o && o.controller === p.idx && e.temp && g.rules >= 7 && o.zone === 'battlefield') { Object.assign(o, { tapped: false, tempKw: new Set([...(o.tempKw || []), 'haste']) }); g.log(`${S} untaps ${g.cn(o)}`, { kind: 'minor' }); break; }
      if (!o || o.controller === p.idx) break;
      const from = g.players[o.controller];
      from.battlefield.splice(from.battlefield.indexOf(o), 1);
      o.controller = p.idx;
      g.leaveCombat66(o);
      p.battlefield.push(o);
      from.grudge[p.idx] += 5;
      if (g.rules >= 75 && g.opponents(from).includes(p)) g.fire('taken75', { p: from.idx, o });
      // (rules 47) kept with its timestamp and how long it lasts (Game.ctlApply47)
      if (g.rules >= 47) g.ctlAdd47(o, p.idx, e.temp ? 'eot' : src && src !== o && (src.fx.controlAura || e.whileSrc) ? 'src' : 'perm', { src: src?.iid });
      if (e.temp) {
        // Threaten effects untap it and give it haste for the turn
        Object.assign(o, { tapped: false, sick: false, tempKw: new Set([...(o.tempKw || []), 'haste']) });
        g.tempSteals.push({ o, back: from.idx });
      } else {
        o.sick = true;
        // Control Magic, Sower of Temptation: control lasts only while the source stays on the battlefield
        if (src && src !== o && (src.fx.controlAura || e.whileSrc)) Object.assign(o, { stolenBy: src.iid, stolenFrom: from.idx });
      }
      g.log(`${g.pn(p)} gains control of ${g.cn(o)}${e.temp ? ' until end of turn' : ''}`, { kind: 'removal' });
      break;
    }
    // (Phase 2E-1, rules 26) "Exchange control of ~ and up to one target creature an opponent controls" (Gilded Drake,
    // 701.12): both must still be on the battlefield and under different controllers, or nothing is exchanged
    case 'exchange': {
      const o = tgt?.obj;
      if (!o || o.zone !== 'battlefield' || src.zone !== 'battlefield' || o.controller === src.controller) { g.log(`${S}: no exchange`, { kind: 'minor', rule: '701.12b' }); break; }
      const a = g.players[src.controller], b = g.players[o.controller];
      a.battlefield.splice(a.battlefield.indexOf(src), 1); b.battlefield.splice(b.battlefield.indexOf(o), 1);
      src.controller = b.idx; o.controller = a.idx;
      g.leaveCombat66(src); g.leaveCombat66(o);
      if (g.rules >= 47) { g.ctlAdd47(src, b.idx, 'perm'); g.ctlAdd47(o, a.idx, 'perm'); }
      b.battlefield.push(src); a.battlefield.push(o);
      src.sick = true; o.sick = true;
      b.grudge[a.idx] += 5;
      ctx.exchanged = true;
      g.log(`${g.pn(a)} exchanges control of ${S} and ${g.cn(o)} with ${g.pn(b)}`, { kind: 'removal', rule: '701.12a' });
      break;
    }
    case 'sacUnlessExchanged':
      if (!ctx.exchanged && src.zone === 'battlefield' && src.controller === p.idx) { g.log(`${S}: no exchange was made, so it is sacrificed`, { kind: 'minor' }); g.sacrifice(p, src); }
      break;
    // (Phase 2E-1, rules 26) A punisher (Combustible Gearhulk, Palantír of Orthanc): the target opponent chooses whether
    // the controller draws N cards; if they refuse, the rest happens, aimed at them ("that player")
    case 'offer': {
      const q = tgt?.player != null ? g.players[tgt.player] : null;
      if (!q || q.lost) break;
      const yes = q.agent.chooseOfferAsync ? await q.agent.chooseOfferAsync(g, q, p, src, e) : q.agent.chooseOffer ? q.agent.chooseOffer(g, q, p, src, e) : true;
      if (yes) { g.log(`${g.pn(q)} lets ${g.pn(p)} draw ${e.n} (${S})`, { kind: 'minor' }); g.draw(p, X(e.n)); break; }
      g.log(`${g.pn(q)} refuses: ${g.pn(p)} doesn't draw (${S})`, { kind: 'minor' });
      await g.runEffects(p, src, e.refuse, { ...ctx, targets: undefined, strict: false, trig: { ...(ctx.trig || {}), target: q.idx } });
      break;
    }
    case 'discard': {
      const n = X(e.n);
      const victims = e.who === 'that player' ? [g.thatPlayer(p, ctx)].filter(Boolean) : e.who.startsWith('target') ? (tgt?.player != null ? [g.players[tgt.player]] : [])
        : e.who === 'each player' ? g.alive() : g.opponents(p);
      for (const q of victims) {
        // Thoughtseize, Cabal Therapy: the caster sees the hand and picks (a name, or a card of the given type)
        if (e.named || e.chosen) {
          const pool = q.hand.filter(o => (e.chosen?.length ? e.chosen.some(t => o.fx.type[t]) : !o.fx.type.land));
          const [pick] = await g.pickCards(p, pool, 1, `${S}: choose a card from ${g.pn(q)}'s hand`);
          const cards = pick ? q.hand.filter(o => o.card.name === pick.card.name) : [];
          g.log(`${g.pn(q)} reveals their hand (${S})`, { kind: 'minor' });
          g.discard(q, e.named ? cards : cards.slice(0, 1));
          continue;
        }
        const cards = (await q.agent.chooseDiscard(g, q, Math.min(n, q.hand.length))) || [];
        g.discard(q, cards);
      }
      // (rules 7) Chain of Smog: the player who discarded may copy it, and each copy triggers magecraft
      if (g.rules >= 7 && e.chainCopy && victims.length === 1) await chainCopies(g, victims[0], src, e);
      break;
    }
    case 'copyToken':
      // "A token that's a copy of equipped creature / it" has no target
      if (e.of) tgt = { obj: e.of === '~' ? src : e.of === 'equipped creature' || e.of === 'enchanted creature' ? src.attachedTo : ctx.trig?.o || src };
      // (Phase 2E-4, rules 26) Delina's "one of those tokens": a copy of the creature chosen for the first one
      if (g.rules >= 26 && e.sameAs26 && ctx.share26) { if (ctx.share26.copyOf?.zone === 'battlefield') tgt = { obj: ctx.share26.copyOf }; else if (tgt?.obj) ctx.share26.copyOf = tgt.obj; }
      if (g.rules >= 26 && (e.attacking26 || e.endCombat26) && tgt?.obj?.zone === 'battlefield') {
        // (a tapped and attacking copy, attacking the same player as the source; exiled at end of combat)
        const copy = g.createCopy(p, tgt.obj, false);
        if (e.notLegend) copy.card = { ...copy.card, typeLine: copy.card.typeLine.replace(/^Legendary /, '') };
        if (e.notLegend && copy.fx.type.legendary) copy.fx = { ...copy.fx, type: { ...copy.fx.type, legendary: false } };
        copy.tapped = true;
        if (e.attacking26 && src.attacking != null) Object.assign(copy, { attacking: src.attacking, blockedBy: [], blocked: false });
        if (e.endCombat26) (g.endCombat26 ||= []).push(copy);
        g.log(`${g.pn(p)} creates a tapped${copy.attacking != null ? ' and attacking' : ''} token copy of ${g.cn(tgt.obj)} (${S})`, { kind: 'minor', rule: '707.2' });
        g.trigger(copy, 'etb');
        break;
      }
      // (Skyclave Relic: two tapped copies of itself)
      for (let k = 1; k < (e.n || 1) && tgt?.obj?.zone === 'battlefield'; k++) { const c2 = g.createCopy(p, tgt.obj, false); if (e.tapped) c2.tapped = true; if (g.rules >= 6) tokenCopyRiders(g, c2, e); g.trigger(c2, 'etb'); }
      if (tgt?.obj && tgt.obj.zone === 'battlefield') {
        const copy = g.createCopy(p, tgt.obj, false);
        if (e.tapped) copy.tapped = true;
        if (g.rules >= 6) tokenCopyRiders(g, copy, e);
        // Offspring: the copy is a 1/1
        if (e.small) copy.card = { ...copy.card, power: '1', toughness: '1' };
        g.log(`${g.pn(p)} creates a ${e.small ? '1/1 ' : ''}token copy of ${g.cn(tgt.obj)}`, { kind: 'minor', rule: '707.2' });
        g.trigger(copy, 'etb');
      }
      break;
    case 'addMana':
      // ("RG": one mana of either color, Orcish Lumberjack)
      // (Phase 2D-2, rules 25: "until end of turn, you don't lose this mana as steps and phases end": keepTurn)
      // (rules 50) an activated mana ability's spending restriction travels with its mana (Castle Garenbrig: e.spend50)
      for (const c of e.syms) p.pool.push({ colors: c === '*' ? [...COLORS] : c.split(''), ...(g.rules >= 7 && e.only ? { only: e.only } : {}), ...(g.rules >= 25 && e.keep25 ? { keepTurn: g.turn } : {}), ...(e.a68 ? { a68: e.a68.map((/** @type {any} */ a) => ({ ...a, s: src })) } : {}), ...(g.rules >= 50 && e.spend50 ? { spend25: [{ colors: c === '*' ? [...COLORS] : c.split(''), only: e.spend50 }] } : {}) });
      g.log(`${g.pn(p)} adds ${e.syms.map(c => (c === '*' ? '{any}' : `{${c}}`)).join('')}`, { kind: 'minor' });
      break;
    case 'sacSelf':
      if (src.zone === 'battlefield') g.sacrifice(p, src);
      break;
    case 'extraTurn':
      p.extraTurns = (p.extraTurns || 0) + (e.n || 1);
      // (rules 45, 500.7: in the order they were created, for Game.extraTurns45)
      if (g.rules >= 45) for (let k = 0; k < (e.n || 1); k++) (g.extraStack45 ||= []).push(p.idx);
      g.log(`${g.pn(p)} will take ${e.n === 2 ? 'two extra turns' : 'an extra turn'} after this one`, { kind: 'turn', rule: '500.7' });
      break;
    case 'extraCombat':
      p.extraCombats = (p.extraCombats || 0) + (e.n || 1);
      if (e.untap) for (const o of p.battlefield) if (o.fx.type.creature) g.untapObj(o);
      g.log(`${g.pn(p)} gets an additional combat phase${e.untap ? ' and untaps their creatures' : ''}`, { kind: 'turn', rule: '500.8' });
      break;
    case 'flickerDelay':
      if (tgt?.obj) {
        const o = tgt.obj;
        g.log(`${S} exiles ${tName(tgt)} until the next end step`, { kind: 'removal' });
        g.move(o, 'exile', { stay: true });
        if (!o.token) g.delayed.push(o);
      }
      break;
    case 'blink':
      if (tgt?.obj) {
        g.log(`${S} exiles ${tName(tgt)} and returns it to the battlefield`, { kind: 'minor' });
        g.blink(tgt.obj);
        await g.beat(0.5);
      }
      break;
    case 'protect': {
      const objs = e.scope === 'one' ? (tgt?.obj ? [tgt.obj] : []) : e.scope === 'self' ? [src] : e.scope === 'tokens' ? p.battlefield.filter(o => o.token && o.fx.type.creature) : p.battlefield.filter(o => !o.fx.type.land);
      // (rules 16) protection is protection (Game.protectedFrom), not hexproof; "the color of your choice" is chosen now
      // (Phase 2D-7, rules 25) "protection from colorless or from the color of your choice" (Giver of Runes): protection
      // from the color the AI fears most (or colorless when no color is a threat), not hexproof
      if (g.rules >= 25 && e.prot25) {
        const q = [protColorChoice(g, p, objs[0]) || 'colorless'];
        for (const o of objs) o.tempProt = { turn: g.turn, q: [...(o.tempProt?.turn === g.turn ? o.tempProt.q : []), ...q] };
        if (objs.length) g.log(`${g.cn(objs[0])} gains protection from ${q.map(protName).join(' and ')} until end of turn`, { kind: 'minor', rule: '702.16' });
        break;
      }
      if (g.rules >= 16 && e.prot) {
        const q = e.prot.includes('choice') ? [...e.prot.filter(x => x !== 'choice'), protColorChoice(g, p, objs[0])] : e.prot;
        for (const o of objs) { o.tempProt = { turn: g.turn, q: [...(o.tempProt?.turn === g.turn ? o.tempProt.q : []), ...q] }; if (e.kw16.length) o.tempKw = new Set([...(o.tempKw || []), ...e.kw16]); }
        if (objs.length) g.log(`${objs.length === 1 ? g.cn(objs[0]) : `${g.pn(p)}'s permanents`} gain${objs.length === 1 ? 's' : ''} ${[...e.kw16, `protection from ${q.map(protName).join(' and from ')}`].join(' and ')} until end of turn`, { kind: 'minor', rule: '702.16' });
        break;
      }
      for (const o of objs) o.tempKw = new Set([...(o.tempKw || []), ...e.kw]);
      if (objs.length) g.log(`${objs.length === 1 ? g.cn(objs[0]) : `${g.pn(p)}'s permanents`} gain${objs.length === 1 ? 's' : ''} ${e.kw.join(' and ')} until end of turn`, { kind: 'minor' });
      break;
    }
    // An X draw never decks its own caster (matters with infinite mana)
    // (rules 7) "you may draw a card" (Curiosity): nobody draws from an empty library on purpose without Laboratory Maniac
    // (rules 64, Sprint 9) Cut a Deal: "each opponent draws a card, then you draw a card for each opponent who drew a
    // card this way" (an opponent with an empty library draws nothing: 121.3)
    case 'oppsDraw64': {
      p.oppsDrew64 = 0;
      for (const q of g.opponents(p)) { if (q.library.length) p.oppsDrew64++; g.draw(q, X(e.n)); }
      break;
    }
    case 'draw': if (e.itsCtl64 && g.rules >= 64) {
      // (rules 64, Sprint 9) "Its controller draws a card": the controller of the spell or ability countered, or of the
      // permanent destroyed (as it last existed: ctx.trail)
      const t0 = (ctx.targets || []).find((/** @type {any} */ x) => x?.spell || x?.obj);
      const who = t0?.spell ? t0.spell.p : t0?.obj ? g.players[(ctx.trail || []).find((/** @type {any} */ m) => m.o === t0.obj && m.from === 'battlefield')?.ctl ?? t0.obj.controller] : null;
      if (who && !who.lost) g.draw(who, X(e.n));
      break;
    }
    if (g.rules >= 7 && e.may && !p.library.length && !p.battlefield.some(o => o.fx.labMan)) break; g.draw(p, e.n === 'X' ? Math.min(X(e.n), Math.max(0, p.library.length - 1)) : X(e.n)); break;
    case 'gain': { const n = g.lifeGain(p, X(e.n)); p.life += n; g.emit('life', { p: p.idx, d: n }); g.log(`${g.pn(p)} gains ${n} life (${S})`, { kind: 'minor' }); break; }
    case 'drain': {
      const n = X(e.n) * (e.times || 1);
      for (const q of g.opponents(p)) { q.life -= n; q.grudge[p.idx] += n; g.emit('life', { p: q.idx, d: -n }); }
      // (Debt to the Deathless: you gain what they lost)
      // (and Gray Merchant, Exsanguinate from rules 6: "you gain life equal to the life lost this way")
      if (e.gain || (e.gainLost && g.rules >= 6)) { const gained = g.lifeGain(p, n * g.opponents(p).length); p.life += gained; g.emit('life', { p: p.idx, d: gained }); }
      g.log(`${S}: each opponent loses ${n} life`); break;
    }
    case 'loseLife': if (tgt?.player != null) { const q = g.players[tgt.player]; const n = X(e.n); q.life -= n; g.emit('life', { p: q.idx, d: -n }); g.log(`${S}: ${g.pn(q)} loses ${n} life`); } break;
    case 'damage': {
      const n = X(e.n);
      if (e.to === 'defender') {
        // "the player it's attacking": the attacker that set off the trigger, or this creature
        const att = ctx.trig?.o?.attacking ?? src.attacking;
        const q = att != null ? g.players[att] : p.agent.weakestOpponent(g, p);
        if (q && !q.lost) { g.damagePlayer(q, n, src, false); g.log(`${S} deals ${n} damage to ${g.pn(q)}`); }
      } else if (e.mult && tgt) {
        // Crackle with Power: five times X to a target
        const m = n * e.mult;
        if (tgt.obj) g.damageObj(tgt.obj, m, src); else if (tgt.player != null) g.damagePlayer(g.players[tgt.player], m, src, false);
        g.log(`${S} deals ${m} damage to ${tName(tgt)}`);
      } else if (e.to === 'that player') {
        const q = g.thatPlayer(p, ctx);
        if (q) { g.damagePlayer(q, n, src, false); g.log(`${S} deals ${n} damage to ${g.pn(q)}`); }
      } else if (e.to === 'each opponent' || e.to === 'each player') {
        // (rules 62, Sprint 7) Super State, Kediss: "each other opponent" leaves out the one the combat damage hit
        const not62 = g.rules >= 62 && e.other62 ? ctx.trig?.target ?? ctx.trig?.p2 ?? null : null;
        for (const q of e.to === 'each player' ? g.alive() : g.opponents(p)) if (q.idx !== not62) g.damagePlayer(q, n, src, false);
        g.log(`${S} deals ${n} damage to ${not62 != null ? 'each other opponent' : e.to}`);
      } else if (e.divided > 1 && n > 1 && g.rules >= 5) {
        // "Divided as you choose among any number of targets" (601.2d): the caster splits it (the AI kills what it
        // can and sends the rest to the chosen target; people are asked). Chosen as it resolves here.
        const legal = x => (x.obj ? x.obj.zone === 'battlefield' && x.obj.fx.type.creature && g.canTarget(p, x.obj) : e.to === 'any target' && x.player != null && !g.players[x.player]?.lost);
        let plan = await (p.agent.divideDamageAsync ? p.agent.divideDamageAsync(g, p, src, e, n, tgt) : p.agent.divideDamage(g, p, src, e, n, tgt));
        if (!Array.isArray(plan) || plan.length > e.divided || plan.some(x => !(x.n > 0) || !legal(x)) || plan.reduce((a, x) => a + x.n, 0) !== n) plan = tgt && (tgt.obj || tgt.player != null) ? [{ ...tgt, n }] : [];
        for (const x of plan) {
          if (x.obj) g.damageObj(x.obj, x.n, src); else g.damagePlayer(g.players[x.player], x.n, src, false);
        }
        if (plan.length) g.log(`${S} deals ${plan.map(x => `${x.n} to ${x.obj ? g.cn(x.obj) : g.pn(g.players[x.player])}`).join(', ')}`, { rule: '601.2d' });
      } else if (tgt?.obj) { g.damageObj(tgt.obj, n, src); g.log(`${S} deals ${n} damage to ${tName(tgt)}`); }
      else if (tgt?.player != null) { g.damagePlayer(g.players[tgt.player], n, src, false); g.log(`${S} deals ${n} damage to ${tName(tgt)}`); }
      break;
    }
    case 'remove': {
      // (rules 6) Deathrite Shaman: "exile target land card from a graveyard" is a card, not a land on the battlefield
      if (e.gyCard && g.rules >= 6) { exileFromGraveyard(g, p, src, ['land']); break; }
      if (!tgt?.obj) { g.log(`${S} has no legal target`, { kind: 'minor' }); break; }
      // (rules 13) Chaos Warp: the owner shuffles it into their library, reveals the top card, and puts it onto the
      // battlefield if it's a permanent card (zone changes through Game.move, so its own triggers happen as usual)
      if (e.warp && g.rules >= 13) { await chaosWarp(g, p, src, tgt.obj, S); break; }
      // (what the target was as it last existed on the battlefield: its power and controller, 608.2h)
      const v = tgt.obj, q = g.players[v.controller], pow = g.power(v), mv = v.card.cmc || 0;
      if (q && q !== p) g.noteWinStopped(q, v, 'removed');
      // (item 210, rules 17) "until this leaves the battlefield": if the source already left, nothing is exiled (610.3c);
      // else the source remembers the card, which returns when the source leaves (zones.js move)
      const hold = g.rules >= 17 && e.untilLeaves;
      if (hold && hold !== 'ring' && src.zone !== 'battlefield') { g.log(`${S} has left the battlefield: ${tName(tgt)} is not exiled`, { kind: 'minor', rule: '610.3c' }); break; }
      if (e.mode === 'exile') {
        g.log(`${S} exiles ${tName(tgt)}${hold ? ` until ${S} leaves the battlefield` : ''}`, { kind: 'removal' }); g.move(v, 'exile');
        if (hold && v.zone === 'exile' && src.zone === 'battlefield') {
          src.holds = [...(src.holds || []), v.iid];
          // (Hostage Taker: its controller may cast the card for as long as it stays exiled)
          if (e.untilLeaves === 'cast') v.mayPlay = { p: p.idx, until: Infinity };
        }
      }
      else if (g.destroy(v, g.rules >= 9 && (!!e.noRegen9 || (g.rules >= 25 && !!e.noRegen25)))) g.log(`${S} destroys ${tName(tgt)}`, { kind: 'removal' });
      else g.log(`${tName(tgt)} is indestructible`, { rule: '702.12' });
      if (g.rules >= 6) {
        if (e.comp) await compensate(g, q, src, e.comp, pow);
        // Feed the Swarm: you lose life equal to its mana value
        if (e.loseMv && mv > 0) { p.life -= mv; g.emit('life', { p: p.idx, d: -mv }); g.log(`${g.pn(p)} loses ${mv} life (${S})`, { kind: 'minor' }); }
      }
      break;
    }
    case 'gyExile':
      // (rules 6) Deathrite Shaman's other abilities: they need a card of that type in a graveyard
      if (g.rules >= 6) exileFromGraveyard(g, p, src, e.types);
      break;
    case 'bounce':
      if (tgt?.obj) {
        g.log(`${S} returns ${tName(tgt)} to its owner's hand`, { kind: 'removal' }); g.move(tgt.obj, 'hand');
        // "Return two target creatures": the second one too
        if (e.n === 2 && !(g.rules >= 24 && e.upTo)) { const t2 = p.agent.chooseTarget(g, p, { ...e, n: 1 }, src); if (t2?.obj && t2.obj.zone === 'battlefield') { g.log(`${S} returns ${tName(t2)} to its owner's hand`, { kind: 'removal' }); g.move(t2.obj, 'hand'); } }
      }
      break;
    case 'wipe': {
      let n = 0;
      // (item 205, rules 17: everything goes at the same time; death watchers that go with it see the others)
      g.together(() => {
      for (const q of g.alive()) for (const o of [...q.battlefield]) {
        const t = o.fx.type;
        const theirs = q.idx !== p.idx;
        // (Wakening Sun's Avatar: all non-Dinosaur creatures)
        if (e.notTribe && g.isA(o, e.notTribe)) continue;
        // (rules 64, Sprint 9) "that aren't legendary", "nonlegendary"
        if (e.nonLegend64 && g.rules >= 64 && t.legendary) continue;
        // (Phase 2F-7, rules 27: Kindred Dominance, "creatures that aren't of the chosen type")
        if (e.notChosen27 && g.rules >= 27 && src.chosenType && g.isA(o, src.chosenType)) continue;
        const hit = { creatures: t.creature, 'other creatures': t.creature && o !== src, 'nonland permanents': !t.land, artifacts: t.artifact, enchantments: t.enchantment, 'artifacts and enchantments': t.artifact || t.enchantment,
          'nontoken creatures': t.creature && !o.token, 'nonartifact creatures': t.creature && !t.artifact, "creatures you don't control": t.creature && theirs, 'creatures your opponents control': t.creature && theirs,
          "nonland permanents you don't control": !t.land && theirs, planeswalkers: t.planeswalker, lands: t.land }[e.what];
        if (!hit) continue;
        if (e.mode === 'exile') { g.move(o, 'exile'); n++; } else if (g.destroy(o, g.rules >= 9 && (!!e.noRegen9 || (g.rules >= 25 && !!e.noRegen25)))) n++;
      }
      });
      g.log(`${S} ${e.mode === 'exile' ? 'exiles' : 'destroys'} all ${e.what} — ${n} permanent${n === 1 ? '' : 's'} gone`, { kind: 'removal' });
      await g.beat(0.8);
      break;
    }
    case 'sweep': {
      const n = X(e.n);
      for (const q of g.alive()) for (const o of q.battlefield) if (o.fx.type.creature) g.damageObj(o, n, src);
      g.log(`${S} deals ${n} damage to each creature`, { kind: 'removal' });
      break;
    }
    case 'token': {
      if (g.rules >= 77 && (e.desc === 'land elemental' || e.desc === 'orc army')) { const e77 = P77.restate77(e, src); await g.doEffect(p, src, { ...e77, ...(e.xw ? { xw: e.xw } : {}), n: X(e.p) }, ctx, i); break; }
      // (rules 14) Through the replacement-effect loop: doublers, Chatterfang's Squirrels and the like apply in the order
      // the player chooses (616.1), and the extra tokens are doubled or not depending on it
      if (g.rules >= 14) {
        // (Phase 2D-4, rules 25) "that player creates …" (the player the trigger is about, Rite of the Raging Storm) and
        // "each player creates …"; "it has … 'At the beginning of the end step, sacrifice this token'" (temp25)
        const makers = g.rules >= 25 && e.forWho25 === 'each' ? g.alive() : g.rules >= 25 && e.forWho25 === 'that' ? [ctx.trig?.p != null ? g.players[ctx.trig.p] : p].filter(q => q && !q.lost) : [p];
        for (const q of makers) {
          const made = await tokens14(g, q, [{ kind: 'creature', n: X(e.n), spec: { ...e, p: X(e.p), t: X(e.t) } }], src);
          for (const m of made) {
            if (e.attacking && src.attacking != null) Object.assign(m, { tapped: true, attacking: src.attacking, blockedBy: [], blocked: false });
            // (rules 65) "create a tapped …", "that's tapped and attacking" (Hero of Bladehold, Adeline: attWho65)
            if (e.tapped65) m.tapped = true;
            if (e.att65) { const at = e.attWho65 ?? C65.attackedBy65(g, q, src); m.tapped = true; if (at != null && g.phase === 'combat' && g.active === q.idx) Object.assign(m, { attacking: at, blockedBy: [], blocked: false }); }
            if (g.rules >= 65) (ctx.made65 ||= []).push(m);
            if (e.temp || (e.temp25 && g.rules >= 25)) (g.endSac ||= []).push(m);
          }
        }
        break;
      }
      const n = Math.min(g.tokenCount(p, X(e.n)), 40);
      let made;
      for (let k = 0; k < n; k++) {
        made = g.createToken(p, { ...e, p: X(e.p), t: X(e.t) }, src);
        // Mobilize: tapped and attacking alongside the creature, sacrificed at the end step
        if (e.attacking && src.attacking != null) Object.assign(made, { tapped: true, attacking: src.attacking, blockedBy: [], blocked: false });
        if (e.temp) (g.endSac ||= []).push(made);
      }
      if (made) g.log(`${g.pn(p)} creates ${n} ${X(e.p)}/${X(e.t)} ${esc(made.card.name)} token${n === 1 ? '' : 's'}`, { kind: 'minor' });
      if (made) g.extraTokens(p, 'creature', src);
      break;
    }
    case 'treasure': { if (g.rules >= 14) { await tokens14(g, p, [{ kind: 'treasure', n: X(e.n), ...(e.tapped && g.rules >= 64 ? { tapped64: true } : {}) }], src); break; } const n = g.tokenCount(p, X(e.n)); for (let k = 0; k < n; k++) g.createTreasure(p, src); g.log(`${g.pn(p)} creates ${n} Treasure`, { kind: 'minor' }); if (n > 0) g.extraTokens(p, 'treasure', src); break; }
    // (rules 64, Sprint 9) "search for up to X basic land cards, where X is …" (Harvest Season): X of them, not one
    case 'rampLand': await g.fetchLands(p, g.rules >= 64 && e.n === 'X' ? { ...e, n: X(e.n) } : e, src); break;
    case 'tutor': {
      // (rules 7) Demonic Consultation and Tainted Pact exile from the top instead of searching (combo audit)
      if (g.rules >= 7 && (e.consult || e.pact)) { await exileUntil(g, p, src, e); break; }
      // (rules 64, Sprint 9) the search's mana value limit, worked out now (effects.js mv64): a number, the lands you
      // control, less than its power, that Aura's mana value; and "a different name than each Aura you control"
      if (e.mv64 && g.rules >= 64) {
        const lim = e.mv64.max ?? X(e.mv64.d);
        e = { ...e, mvMax64: e.mv64.lt ? lim - 1 : lim, ...(e.mv64.diffName ? { notNames64: p.battlefield.filter((/** @type {any} */ o) => g.isA(o, e.mv64.diffName)).map((/** @type {any} */ o) => o.card.name) } : {}) };
      }
      // (rules 65) a limit on the mana value, power or toughness (cards65.js: Chord of Calling, Recruiter of the Guard)
      if (e.fit65) e = { ...e, lim65: C65.tutorLimit65(p, e, X) };
      if (g.rules >= 75 && P75.noSearch75(g, p)) break;
      g.fire('search', { p: p.idx });
      // Transmute: a card with the same mana value
      let c = e.sameMv ? (await g.pickCards(p, p.library.filter(x => (x.card.cmc || 0) === (src.card.cmc || 0) && (!e.transfig37 || x.fx.type.creature)), 1, `${S}: choose a card with mana value ${src.card.cmc || 0}`))[0]
        : p.agent.pickTutorAsync ? await p.agent.pickTutorAsync(g, p, e) : p.agent.pickTutor(g, p, e);
      // (Phase 2E-2, rules 26) only a card the search words allow ("a Dragon card"); otherwise nothing is found (701.19b)
      if (c && !tutorFits(g, e, c)) { g.log(`${S}: ${g.cn(c)} isn't a card this search can find`, { kind: 'minor' }); c = null; }
      // Aven Mindcensor: only the top four cards can be found
      if (c && g.opponents(p).some(q => q.battlefield.some(s => s.fx.searchTop4)) && !p.library.slice(-4).includes(c)) {
        c = p.agent.pickBest(g, p.library.slice(-4).filter(x => !e.types?.length || e.types.some(t => x.fx.type[t])));
        g.log(`${S}: Aven Mindcensor-style limit — only the top four cards can be searched`, { kind: 'minor' });
      }
      if (!c) { g.log(`${S}: ${g.pn(p)} finds nothing worth fetching`, { kind: 'minor' }); break; }
      // Opposition Agent: an opponent controls the search, and the card is exiled instead
      const agent = g.opponents(p).find(q => q.battlefield.some(o => o.fx.searchHate));
      if (agent) {
        shuffle(p.library, g.rand);
        g.move(c, 'exile');
        if (g.rules >= 68 && c.zone === 'exile') c.mayPlay = { p: agent.idx, until: Infinity, anyMana: true };
        g.log(`${g.pn(agent)}'s Opposition Agent controls the search: ${g.cn(c)} is exiled instead`, { kind: 'removal' });
        break;
      }
      shuffle(p.library, g.rand);
      if (e.gy) { g.move(c, 'graveyard'); g.log(`${g.pn(p)} searches for ${g.cn(c)} and puts it into their graveyard`, { kind: 'minor' }); }
      else if (e.bf && c.fx.type.permanent) { g.move(c, 'battlefield'); g.log(`${g.pn(p)} searches out ${g.cn(c)} onto the battlefield`); g.trigger(c, 'etb'); }
      else if (e.top) { g.move(c, 'library'); g.log(`${g.pn(p)} searches for a card and puts it on top of their library`, { kind: 'minor' }); }
      else { g.move(c, 'hand'); g.log(`${g.pn(p)} searches their library for a card`, { kind: 'minor' }); }
      break;
    }
    case 'teamPump':
      for (const o of p.battlefield) if (o.fx.type.creature && (!e.minPower || g.power(o) >= e.minPower) && (!e.what || g.spellIs(o, e.what))) { o.tempP += X(e.p); o.tempT += X(e.t); if (e.kw.length) o.tempKw = new Set([...(o.tempKw || []), ...e.kw]); touch27(g, o); }
      g.log(`${S}: creatures ${g.pn(p)} controls get +${X(e.p)}/+${X(e.t)}${e.kw.length ? ' and ' + e.kw.join(', ') : ''}`);
      break;
    case 'pump': if (tgt?.obj) { tgt.obj.tempP += X(e.p); tgt.obj.tempT += X(e.t); if (e.kw.length) tgt.obj.tempKw = new Set([...(tgt.obj.tempKw || []), ...e.kw]); g.log(`${tName(tgt)} gets +${X(e.p)}/+${X(e.t)}`, { kind: 'minor' }); } break;
    case 'counters': {
      const n = X(e.n);
      let objs = [];
      if (e.on === 'up to') objs = p.battlefield.filter(o => o.fx.type.creature).sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a)).slice(0, e.count || 1);
      else if (e.on.startsWith('target')) objs = tgt?.obj ? [tgt.obj] : [];
      else if (e.on === '~') objs = src.zone === 'battlefield' ? [src] : [];
      else if (e.on === 'attached') objs = src.attachedTo?.zone === 'battlefield' ? [src.attachedTo] : [];
      // "each green creature that entered this turn", "each artifact creature and/or vehicle you control"
      else if (e.on === 'each') objs = p.battlefield.filter(o => (o.fx.type.creature || /vehicle|artifact/.test(e.what)) && (!e.other || o !== src) && (!e.recent || o.enteredTurn === g.turn) && g.spellIs(o, e.what || 'creature'));
      else objs = p.battlefield.filter(o => o.fx.type.creature && (e.on.includes('other') ? o !== src : true));
      // (rules 64, Sprint 9) "on each Vampire you control": only that type (Cordial Vampire, Edgar Markov, Nazgûl)
      if (e.each64 && g.rules >= 64 && e.on.startsWith('each')) objs = objs.filter(o => g.isA(o, e.each64));
      for (const o of objs) { const k = g.moreCounters(o, n); o.counters += k; g.fire('counterPut', { o, p: o.controller, by: p.idx, n: k }); touch27(g, o); }
      if (objs.length) g.log(`${S} puts ${n} +1/+1 counter${n === 1 ? '' : 's'} on ${objs.length === 1 ? g.cn(objs[0]) : objs.length + ' creatures'}`, { kind: 'minor' });
      // (Phase 2D-7, rules 25) "It can't be blocked this turn" (Kappa Cannoneer)
      if (e.unblock25 && g.rules >= 25) for (const o of objs) { o.tempKw = new Set([...(o.tempKw || []), 'unblockable']); g.log(`${g.cn(o)} can't be blocked this turn`, { kind: 'minor' }); }
      break;
    }
    case 'reanimate': {
      // "from a graveyard" can take another player's card; the types it names (creature by default)
      const types = e.types?.length ? e.types : ['creature'];
      // (Sepulchral Primordial: one from each opponent's graveyard; Ink-Eyes: from that player's graveyard)
      const that = e.fromThat ? g.thatPlayer(p, ctx) : null;
      const yards = e.eachOpp ? g.opponents(p).map(q => [q]) : [that ? [that] : e.any ? g.alive() : [p]];
      for (const ys of yards) {
      // (Carmen, Alesha: mana value up to its power)
      const maxMv = e.maxMvPower ? Math.max(0, src.zone === 'battlefield' ? g.power(src) : 0) : e.maxMv;
      // (Phase 2D-1, rules 25: the target words, such as Persist's "nonlegendary creature card")
      const pool = ys.flatMap(q => q.graveyard).filter(o => types.some(t => o.fx.type[t]) && o !== src && (maxMv == null || (o.card.cmc || 0) <= maxMv) && (g.rules < 25 || !e.tr25 || targetFits(g, p, e, o, src)));
      const [c] = await g.pickCards(p, pool, 1, `${S}: choose a card to put onto the battlefield`);
      if (c) {
        const theirs = c.owner !== p.idx;
        g.move(c, 'battlefield', { under: p.idx });
        g.log(`${S} puts ${g.cn(c)} onto the battlefield from ${theirs ? `${g.pn(g.players[c.owner])}'s` : 'the'} graveyard`);
        // (Phase 2D-1, rules 25) "with a -1/-1 counter on it" (Persist): put on as it enters, before its enter abilities
        if (e.minus25 && g.rules >= 25 && c.zone === 'battlefield') { c.counters -= 1; c.hadMinus = true; }
        g.trigger(c, 'etb');
        // (rules 6) Reanimate: you lose life equal to its mana value
        if (e.loseMv && g.rules >= 6 && c.card.cmc) { p.life -= c.card.cmc; g.emit('life', { p: p.idx, d: -c.card.cmc }); g.log(`${g.pn(p)} loses ${c.card.cmc} life (${S})`, { kind: 'minor' }); }
      }
      }
      break;
    }
    case 'regrow': {
      // (rules 34: soulshift's "Spirit card", which may be the creature itself)
      // (rules 57, S2-2: "target card" (Eternal Witness, Regrowth) is any card, a land card too; before, lands were left out)
      const pool = p.graveyard.filter(o => (o !== src || e.sub34) && (!e.sub34 || o.fx.subtypes.includes(e.sub34)) && (e.types?.length ? e.types.some(t => o.fx.type[t]) : !o.fx.type.land || (e.anyCard57 && g.rules >= 57)) && (e.maxMv == null || (o.card.cmc || 0) <= e.maxMv) && (g.rules < 25 || !e.tr25 || targetFits(g, p, e, o, src)) && (!e.fit51 || g.rules < 51 || C51.fits51(e, o)));
      // ("at random": Exalted Flamer of Tzeentch)
      const got = e.random ? (pool.length ? [pool[Math.floor(g.rand() * pool.length)]] : []) : await g.pickCards(p, pool, e.n || 1, `${S}: choose ${e.n > 1 ? `up to ${e.n} cards` : 'a card'} to return to your hand`);
      for (const c of got) g.move(c, e.top ? 'library' : 'hand');
      if (got.length) g.log(`${S} returns ${got.map(c => g.cn(c)).join(', ')} to ${g.pn(p)}'s hand`, { kind: 'minor' });
      break;
    }
    case 'edict': {
      const victims = e.that ? [g.thatPlayer(p, ctx)].filter(Boolean) : e.all ? g.alive() : g.opponents(p);
      const what = e.what || 'creature';
      for (const q of victims) for (let k = 0; k < (e.n || 1); k++) {
        if (g.rules >= 70 && P70.noSac70(g, q, p)) { if (!k) g.log(`${g.pn(q)} can't be made to sacrifice (${S})`, { kind: 'minor' }); break; }
        const c = what === 'creature' && !e.nontoken ? q.agent.pickSacrifice(g, q)
          : q.battlefield.filter(o => g.isA(o, what.replace('nonland permanent', 'nonland')) && (!e.nontoken || !o.token)).sort((a, b) => q.agent.value(g, a) - q.agent.value(g, b))[0];
        // (rules 49) "a creature or planeswalker": the less valuable of the two; a player who sacrificed nothing is noted
        // for "each player who can't discards a card" (edictMiss49)
        let pick = c;
        if (g.rules >= 49 && e.pw49) { const pw = q.battlefield.filter(o => o.fx.type.planeswalker).sort((a, b) => q.agent.value(g, a) - q.agent.value(g, b))[0]; if (pw && (!pick || q.agent.value(g, pw) < q.agent.value(g, pick))) pick = pw; }
        // (rules 50, 701.21a "of their choice") a person picks what to sacrifice (the engine's pick if they cancel)
        if (g.rules >= 50 && q.agent.human && pick) {
          const pool = q.battlefield.filter(o => (g.isA(o, what.replace('nonland permanent', 'nonland')) || (e.pw49 && o.fx.type.planeswalker)) && (!e.nontoken || !o.token));
          if (pool.length > 1) { const [x] = await g.pickCards(q, pool, 1, `${S}: choose a ${e.pw49 ? 'creature or planeswalker' : what} to sacrifice`); if (x) pick = x; }
        }
        if (pick) g.sacrifice(q, pick);
        else if (g.rules >= 49 && !ctx.edictMiss49?.includes(q)) (ctx.edictMiss49 ||= []).push(q);
      }
      break;
    }
    default: await g.doEffectMore(p, src, e, ctx, tgt, X); break;
  }
}
// Xorn, Academy Manufactor, Peregrin Took: making tokens makes an extra artifact token too
/** @param {import('./engine.js').Game} g */
// (rules 6) What a removal spell's or counterspell's target controller gets: Swords to Plowshares' life (its power as
// it last existed), Path to Exile's basic land, Beast Within's token, An Offer You Can't Refuse's Treasures
/** @param {import('./engine.js').Game} g @param {any} q @param {any} src @param {any} comp @param {number} pow */
async function compensate(g, q, src, comp, pow) {
  if (!q || q.lost) return;
  const S = g.cn(src);
  if (comp.gain) {
    const gained = g.lifeGain(q, comp.gain === 'power' ? Math.max(0, pow) : comp.gain);
    if (gained > 0) { q.life += gained; g.emit('life', { p: q.idx, d: gained }); g.log(`${g.pn(q)} gains ${gained} life (${S})`, { kind: 'minor' }); }
  }
  if (comp.land) await g.fetchLands(q, { n: 1, basic: true, bf: true, tapped: comp.land.tapped }, src);
  // (Phase 2F-3, rules 27) Boseiju: a land card with a basic land type (dual lands too), searched by that player
  if (comp.land27 && g.rules >= 27) await g.fetchLands(q, { n: 1, bf: true, subs: ['plains', 'island', 'swamp', 'mountain', 'forest'], tapped: comp.land27.tapped }, src);
  if (comp.token) {
    const n = Math.min(g.tokenCount(q, comp.token.n), 40);
    for (let k = 0; k < n; k++) g.createToken(q, { k: 'token', ...comp.token }, src);
    if (n) g.log(`${g.pn(q)} creates ${n} ${comp.token.p}/${comp.token.t} ${comp.token.desc} token${n === 1 ? '' : 's'} (${S})`, { kind: 'minor' });
  }
  for (let k = 0; k < (comp.treasure || 0); k++) g.createTreasure(q, src);
  if (comp.treasure) g.log(`${g.pn(q)} creates ${comp.treasure} Treasure${comp.treasure === 1 ? '' : 's'} (${S})`, { kind: 'minor' });
}
// (rules 6) A token copy "except it has haste" (part of the copy, 707.9b), "isn't legendary" (Helm of the Host),
// sacrificed or exiled at the beginning of the next end step (Kiki-Jiki, Twinflame, Heat Shimmer)
/** @param {import('./engine.js').Game} g @param {any} copy @param {any} e */
function tokenCopyRiders(g, copy, e) {
  if (e.haste) copy.permKw = new Set([...(copy.permKw || []), 'haste']);
  if (e.notLegend) { copy.card = { ...copy.card, typeLine: (copy.card.typeLine || '').replace(/\bLegendary /, '') }; copy.fx = { ...copy.fx, type: { ...copy.fx.type, legendary: false } }; }
  if (e.rid65) C65.except65(copy, e.rid65);
  if (e.temp) { if (e.temp === 'exile') copy.endExile = true; (g.endSac ||= []).push(copy); }
}
// (rules 6) "Exile target <type> card from a graveyard": an opponent's card first (Deathrite Shaman)
/** @param {import('./engine.js').Game} g @param {any} p @param {any} src @param {string[]} types */
function exileFromGraveyard(g, p, src, types) {
  for (const q of [...g.opponents(p), p]) {
    const c = q.graveyard.find((/** @type {any} */ o) => types.some(t => o.fx.type[t]));
    if (c) { g.move(c, 'exile'); g.log(`${g.cn(src)} exiles ${g.cn(c)} from ${g.pn(q)}'s graveyard`, { kind: 'minor' }); return true; }
  }
  g.log(`${g.cn(src)}: no ${types.join(' or ')} card in a graveyard`, { kind: 'minor' });
  return false;
}
// (rules 7) Demonic Consultation (e.consult: the number exiled first) and Tainted Pact (e.pact): cards come off the top
// one at a time, so naming a card that isn't there (or taking none) exiles the whole library, for Thassa's Oracle,
// Laboratory Maniac and Jace. The AI only asks what it already knows: its own library's contents, never their order.
/** @param {import('./engine.js').Game} g @param {any} p @param {any} src @param {any} e */
async function exileUntil(g, p, src, e) {
  const S = g.cn(src);
  const wantEmpty = !!p.agent.wantsEmptyLibrary?.(g, p, src);
  const top = () => p.library[p.library.length - 1];
  if (e.consult) {
    // (null: a name that isn't in the library)
    const name = p.agent.chooseConsultNameAsync ? await p.agent.chooseConsultNameAsync(g, p, src, wantEmpty)
      : wantEmpty ? null : p.agent.pickTutor(g, p, { types: [] })?.card.name || null;
    g.log(`${S}: ${g.pn(p)} names ${name ? esc(name) : "a card that isn't in their library"}`, { kind: 'minor' });
    let n = 0, found = null;
    for (let k = 0; k < e.consult && p.library.length; k++) { g.move(top(), 'exile'); n++; }
    while (p.library.length) {
      if (name && top().card.name === name) { found = top(); break; }
      g.move(top(), 'exile'); n++;
    }
    if (found) g.move(found, 'hand');
    g.log(`${S} exiles ${n} card${n === 1 ? '' : 's'}${found ? ` and puts ${g.cn(found)} into ${g.pn(p)}'s hand` : ` — ${g.pn(p)}'s library is now empty`}`, { kind: found ? 'minor' : 'removal' });
    return;
  }
  const seen = new Set();
  let n = 0;
  while (p.library.length && !g.over) {
    const c = top();
    g.move(c, 'exile');
    n++;
    if (seen.has(c.card.name)) { g.log(`${S} exiles a second ${g.cn(c)} and stops (${n} cards exiled)`, { kind: 'minor' }); return; }
    seen.add(c.card.name);
    const take = p.agent.takePactCardAsync ? await p.agent.takePactCardAsync(g, p, c, wantEmpty) : !!p.agent.takePactCard?.(g, p, c, wantEmpty);
    if (take) { g.move(c, 'hand'); g.log(`${S}: ${g.pn(p)} puts ${g.cn(c)} into their hand (${n} card${n === 1 ? '' : 's'} exiled)`, { kind: 'minor' }); return; }
  }
  g.log(`${S} exiles ${n} card${n === 1 ? '' : 's'} — ${g.pn(p)}'s library is now empty`, { kind: 'removal' });
}
// (rules 7) Chain of Smog: the player who discarded may copy it (choosing a new target), again and again. Copying an
// instant or sorcery triggers magecraft (Professor Onyx, Witherbloom Apprentice), which is the combo. The player decides
// each time; the AI stops when a copy no longer changes anyone's life total.
/** @param {import('./engine.js').Game} g @param {any} q @param {any} src @param {any} e */
async function chainCopies(g, q, src, e) {
  while (!g.over && !q.lost) {
    const t = q.agent.chainCopyTarget ? await q.agent.chainCopyTarget(g, q, src, e) : null;
    if (t == null || g.players[t]?.lost) return;
    const before = g.players.map(x => x.life).join();
    g.log(`${g.pn(q)} copies ${g.cn(src)}, targeting ${g.pn(g.players[t])}`, { kind: 'cast', p: q.idx, rule: '707.10' });
    for (const s of q.battlefield) if (s.fx.onCast && ['instant or sorcery', 'any', src.fx.type.instant ? 'instant' : 'sorcery'].includes(s.fx.onCast.what) && /cast or copy/.test(s.card.text || '') && (!s.fx.onCast.turnOnce9 || g.onceOk(s, 'cast'))) g.queue.push({ o: s, effects: s.fx.onCast.effects, label: `${src.card.name} was copied`, p: q, trig: { o: src, p: q.idx } });
    await g.flushTriggers();
    await g.sba();
    const v = g.players[t];
    if (g.over || v.lost) return;
    g.discard(v, (await v.agent.chooseDiscard(g, v, Math.min(e.n, v.hand.length))) || []);
    q.chainNoProgress = g.players.map(x => x.life).join() === before;
    q = v;
  }
}
// (rules 14) Tokens about to be created, as groups ({ kind, n, spec }), through the replacement-effect loop
// (replacements.js tokenDefs; a person is asked which effect applies first when the order changes the result), then
// created as the final event says. Returns the creature tokens made from the first group's spec.
/** @param {import('./engine.js').Game} g */
async function tokens14(g, p, groups, src) {
  if (g.rules >= 73) groups = await P73.tokens73(g, p, groups, src);
  const ev = await R.replaceAsync(g, { type: 'tokens', p, groups }, R.tokenDefs(g, { p }), R.tokenScore, p, R.tokenText);
  const made = [];
  for (const x of ev.groups) {
    const n = Math.min(Math.max(0, x.n), 40);
    let last = null;
    for (let k = 0; k < n; k++) {
      if (x.kind === 'creature') made.push(last = g.createToken(p, x.spec, src));
      // (rules 64, Sprint 9) "create a tapped Treasure token" (Magda, Gala Greeters, Alchemist's Talent)
      else if (x.kind === 'treasure') { const tr = g.createTreasure(p, src); if (x.tapped64 && tr) tr.tapped = true; }
      else if (x.kind === 'squirrel') last = g.createToken(p, { p: 1, t: 1, desc: 'green squirrel', kw: [] }, src);
      else if (x.kind === 'thopter') last = g.createToken(p, x.spec, src);
      else g.createArtifactToken(p, x.kind, src);
    }
    if (n) g.log(`${g.pn(p)} creates ${n} ${x.kind === 'creature' ? `${x.spec.p}/${x.spec.t} ${esc(last?.card.name || 'creature')}` : last ? esc(last.card.name) : x.kind[0].toUpperCase() + x.kind.slice(1)} token${n === 1 ? '' : 's'}`, { kind: 'minor' });
  }
  return made;
}
export function extraTokens(g, p, kind, src) {
  for (const s of p.battlefield) {
    const k = s.fx.extraToken;
    if (!k || !(s.fx.extraTokenOn === 'any' || s.fx.extraTokenOn === kind || (s.fx.extraTokenOn === 'artifact' && kind !== 'creature') || (/clue, food, or treasure/.test(s.fx.extraTokenOn) && ['clue', 'food', 'treasure'].includes(kind)))) continue;
    if (k === 'treasure') g.createTreasure(p, s); else if (['food', 'clue', 'map', 'blood', 'powerstone'].includes(k)) g.createArtifactToken(p, k, s);
    // Stridehangar Automaton: an extra 1/1 Thopter (only for tokens that aren't its own Thopters)
    else if (s.fx.extraTokenStats && kind !== 'creature') g.createToken(p, { ...s.fx.extraTokenStats, desc: `colorless ${k} artifact` }, s);
    // Chatterfang: a 1/1 Squirrel for each creature token (only for tokens that aren't squirrels, so it doesn't feed itself)
    else if (k === 'squirrel' && kind !== 'squirrel') g.createToken(p, { p: 1, t: 1, desc: 'green squirrel', kw: [] }, s);
    else continue;
    g.log(`${g.cn(s)}: ${g.pn(p)} also creates a ${k[0].toUpperCase() + k.slice(1)} token`, { kind: 'minor' });
  }
}
// Doubling Season, Anointed Procession (twice as many tokens), and one-more effects
/** @param {import('./engine.js').Game} g */
export function tokenCount(g, p, n) {
  if (!(n > 0)) return n;
  // Primal Vigor: every player's tokens are doubled
  for (const q of g.alive()) for (const s of q.battlefield) if (s.fx.tokenBonusAll) n *= 2;
  for (const s of p.battlefield) { if (s.fx.tokenBonus === 'double') n *= 2; else if (s.fx.tokenBonus === 'triple') n *= 3; else if (s.fx.tokenBonus === 'plus') n += 1; }
  if (g.rules >= 71) n = P71.tokens71(g, p, n);
  return n;
}
// Land drops this turn: one, plus Exploration-style permanents and "play an additional land this turn"
/** @param {import('./engine.js').Game} g */
export function landDrops(g, p) {
  if (g.rules >= 68 && p.noLand68 === g.turn) return 0;
  if (g.rules >= 74 && P74.noLands74(g, p)) return 0;
  // (rules 54, Vanguard: Titania's extra land, from the command zone)
  return 1 + p.battlefield.reduce((s, o) => s + (o.fx.extraLands || 0), 0) + (p.extraLand?.turn === g.turn ? p.extraLand.n : 0) + (g.vg54 ? p.vanguard54?.fx.extraLands || 0 : 0)
    + g.alive().reduce((s, q) => s + q.battlefield.filter(o => o.fx.extraLandsAll).length, 0);
}
// Hardened Scales (one more) and Doubling Season-style (twice as many) +1/+1 counter replacements
/** @param {import('./engine.js').Game} g */
// (rules 30, 122.6 and 614.1) Counters about to be put: every replacement that covers this kind (Hardened Scales only
// +1/+1 counters; Doubling Season, Vorinclex, Winding Constrictor every kind), this object (what it is and who controls
// it) and this putter (Vorinclex and Lae'zel: "if you would put"; Vorinclex halves an opponent's). how: 'effect' (an
// effect puts them), 'cost' (a loyalty cost: Doubling Season doesn't apply, 'if an effect would put'). The affected
// object's controller orders them (616.1): the most counters, or the fewest of a harmful kind.
const HARMFUL30 = new Set(['-1/-1', 'stun', 'rad', 'poison', 'age']);
/** @param {any} o @param {string} on */
const fitsOn30 = (o, on) => on === 'permanent' || (on === 'creature' ? o.fx.type.creature : on === 'artifact or creature' ? o.fx.type.creature || o.fx.type.artifact
  : on === 'creature or planeswalker' ? o.fx.type.creature || o.fx.type.planeswalker : on === 'creature, spacecraft, or planet' ? o.fx.type.creature || ['spacecraft', 'planet'].some(t => o.fx.subtypes.includes(t)) : false);
/** @param {import('./engine.js').Game} g */
function counterOps30(g, test, kind, putter, how) {
  const ops = [];
  for (const q of g.alive()) for (const s of q.battlefield) for (const cs of s.fx.cs30 || []) {
    if (cs.kinds === 'plus1' && kind !== '+1/+1') continue;
    if (cs.effectOnly && how !== 'effect') continue;
    if (cs.by === 'you' && putter !== q.idx) continue;
    if (cs.by === 'opp' && !(putter != null && putter !== q.idx && g.opponents(q).some(x => x.idx === putter))) continue;
    if (test(cs, q, s)) ops.push(cs.op);
  }
  return ops;
}
/** @param {import('./engine.js').Game} g @param {any} o */
function moreCounters30(g, o, n, kind, how, putter = null) {
  if (n <= 0) return n;
  const by = putter ?? g.effectP ?? o.controller;
  const ops = counterOps30(g, (cs, q, s) => cs.on !== 'none' && (cs.whose !== 'yours' || o.controller === q.idx) && !(cs.other && s === o) && fitsOn30(o, cs.on), kind, by, how);
  return g.replaceInOrder(n, ops, HARMFUL30.has(kind) ? 'min' : 'max');
}
/** (rules 30) Counters a player is about to get: Vorinclex (any player), Lae'zel and Winding Constrictor (yourself)
 * @param {import('./engine.js').Game} g @param {any} q @param {number} n @param {string} kind @param {any} [putter] */
export function morePlayerCounters(g, q, n, kind, putter = null) {
  if (g.rules >= 71 && P71.noPlayerCtr71(g)) return 0;
  if (g.rules >= 72 && kind === 'energy') n = P72.energy72(g, q, n);
  if (g.rules < 30 || n <= 0) return n;
  const by = putter ?? g.effectP ?? q.idx;
  const ops = counterOps30(g, (cs, ctl) => cs.players === 'any' || (cs.players === 'self' && ctl.idx === q.idx), kind, by, 'effect');
  return g.replaceInOrder(n, ops, HARMFUL30.has(kind) ? 'min' : 'max');
}
export function moreCounters(g, o, n, kind = '+1/+1', how = 'effect', putBy = null) {
  if (g.rules >= 69 && n > 0 && P69.noCtr69(g, o, kind)) return 0;
  if (g.rules >= 72) n = P72.army72(g, o, n, kind);
  if (g.rules >= 30) return moreCounters30(g, o, n, kind, how, putBy);
  if (n <= 0 || (!o.fx.type.creature && !g.players[o.controller]?.battlefield.some(s => s.fx.counterAny))) return n;
  const ops = [];
  if (o.fx.type.creature) for (const q of g.alive()) for (const s of q.battlefield) if (s.fx.counterBonusAll) ops.push({ mul: 2 });
  // Vorinclex, Monstrous Raider: opponents put half as many
  const putter = g.effectP ?? o.controller;
  if (g.alive().some(q => q.idx !== putter && q.battlefield.some(s => s.fx.counterHalfOpp) && g.opponents(q).some(x => x.idx === putter))) ops.push({ half: true });
  for (const s of g.players[o.controller].battlefield) {
    // (Phase 2D-6, rules 25) Benevolent Hydra: one more on another creature you control
    if (g.rules >= 25 && s.fx.counterBonus25 && o.fx.type.creature && (!s.fx.counterBonus25.other || s !== o)) ops.push({ plus: s.fx.counterBonus25.plus });
    if (s.fx.counterBonus === 'plus') ops.push({ plus: 1 });
    else if (s.fx.counterBonus === 'double') ops.push({ mul: 2 });
  }
  // (Hardened Scales and Doubling Season: the permanent's controller orders them, for the most counters)
  return g.replaceInOrder(n, ops, 'max');
}
// (rules 30, 701.34a) Proliferate: choose any number of permanents and players with counters; each gets one more of
// each kind it already has, through the doublers. A person chooses the permanents (every one with counters is offered);
// the AI picks its own permanents with helpful counters and opponents' with harmful ones. Players: you for energy and
// experience, opponents for poison and rad (the same choice for a person, see UNSUPPORTED_MECHANICS.md).
/** @param {import('./engine.js').Game} g */
async function proliferate30(g, p, S) {
  const kindsOf = o => [...(o.counters > 0 ? ['+1/+1'] : o.counters < 0 ? ['-1/-1'] : []), ...(o.fx.type.planeswalker && o.loyalty > 0 ? ['loyalty'] : []), ...(o.timeCounters > 0 ? ['time'] : []),
    ...(o.fx.type.battle && o.defense > 0 ? ['defense'] : []), ...Object.entries(o.named || {}).filter(([, v]) => v > 0).map(([k]) => k)];
  const pool = g.alive().flatMap(q => q.battlefield).filter(o => kindsOf(o).length);
  const good = o => { const ks = kindsOf(o); const harm = ks.filter(k => HARMFUL30.has(k)).length, help = ks.length - harm; return o.controller === p.idx ? help > harm : harm > help; };
  // (a person picks; "Let the AI choose" with nothing picked gives the AI's choice, never every permanent)
  const asked = p.agent.human && p.agent.chooseCardsAsync && pool.length ? await p.agent.chooseCardsAsync(g, p, pool, pool.length, `${S}: proliferate: choose the permanents that get another counter of each kind`) : null;
  const chosen = asked || pool.filter(good);
  let n = 0;
  for (const o of chosen) for (const k of kindsOf(o)) {
    const m = g.moreCounters(o, 1, k);
    if (k === '+1/+1') o.counters += m; else if (k === '-1/-1') { o.counters -= m; o.hadMinus = true; } else if (k === 'loyalty') o.loyalty += m;
    else if (k === 'time') o.timeCounters += m; else if (k === 'defense') o.defense += m; else o.named[k] += m;
    n += m;
  }
  for (const q of g.alive()) for (const k of ['poison', 'rad', 'energy', 'experience']) {
    if (!(q[k] > 0) || (q === p) !== (k === 'energy' || k === 'experience')) continue;
    const m = morePlayerCounters(g, q, 1, k, p.idx); q[k] += m; n += m;
  }
  g.log(`${g.pn(p)} proliferates (${n} counter${n === 1 ? '' : 's'} added)`, { kind: 'minor', rule: '701.34a' });
}
// Several replacement effects on one event (616.1): the affected player chooses the order they apply in. Every
// choice here is about an amount, so the order that's best for that player is used (most counters or life
// gained, least damage taken). Rules 4 and earlier applied them in battlefield order.
/** @param {import('./engine.js').Game} g */
export function applyOps(g, n, ops) {
  for (const op of ops) n = op.plus != null ? n + op.plus : op.mul != null ? n * op.mul : Math.floor(n / 2);
  return n;
}
/** @param {import('./engine.js').Game} g */
export function replaceInOrder(g, n, ops, want) {
  if (ops.length < 2 || g.rules < 5) return g.applyOps(n, ops);
  // (all orders for up to 6 effects; beyond that, additions first for "max" and last for "min")
  if (ops.length > 6) {
    const plus = ops.filter(op => op.plus != null), rest = ops.filter(op => op.plus == null);
    return g.applyOps(n, want === 'max' ? [...plus, ...rest] : [...rest, ...plus]);
  }
  let best = null;
  const perm = (left, done) => {
    if (!left.length) { const v = g.applyOps(n, done); if (best == null || (want === 'max' ? v > best : v < best)) best = v; return; }
    const tried = new Set();
    left.forEach((op, i) => { const k = JSON.stringify(op); if (tried.has(k)) return; tried.add(k); perm([...left.slice(0, i), ...left.slice(i + 1)], [...done, op]); });
  };
  perm(ops, []);
  return best;
}
// Choosing cards from a zone: a human seat picks, the AI takes the most valuable
/** @param {import('./engine.js').Game} g */
export async function pickCards(g, p, cards, n, text) {
  if (!cards.length || n <= 0) return [];
  if (p.agent.chooseCardsAsync) { const r = await p.agent.chooseCardsAsync(g, p, cards, n, text); if (r) return r; }
  return [...cards].sort((a, b) => p.agent.value(g, b) + (b.card.cmc || 0) * 0.3 - p.agent.value(g, a) - (a.card.cmc || 0) * 0.3).slice(0, n);
}
// A creature p would like to grow, pump or protect (their best one)
/** @param {import('./engine.js').Game} g */
export function bestOwnCreature(g, p, filter = (/** @type {any} */ _o) => true) { return p.agent.bestOwn(g, p, o => o.fx.type.creature && filter(o)); }

// The newer effects: library manipulation, keyword actions, conditions, graveyard work
/** @param {import('./engine.js').Game} g */
export async function doEffectMore(g, p, src, e, ctx, tgt, X) {
  // (rules 16) Equip resolving: the equipment, still on the battlefield under its activator's control, attaches to the
  // target creature if that is still a creature they control (701.3b: an equipment can't be attached illegally)
  // (rules 16) Unearth resolving: the card returns if it is still in its owner's graveyard
  if (e.k === 'unearthReturn') {
    if (src.zone === 'graveyard' && src.owner === p.idx) g.unearthReturn(p, src);
    else g.log(`${g.cn(src)}: unearth does nothing (it left the graveyard)`, { kind: 'minor' });
    return;
  }
  if (e.k === 'equipAttach') {
    const o = tgt?.obj;
    if (src.zone !== 'battlefield' || src.controller !== p.idx || !o || o.zone !== 'battlefield' || o.controller !== p.idx || !o.fx.type.creature || o === src) { g.log(`${g.cn(src)}: equip does nothing`, { kind: 'minor', rule: '701.3b' }); return; }
    if (src.attachedTo === o) return;
    g.attachEquipment(p, src, o);
    return;
  }
  const S = g.cn(src);
  switch (e.k) {
    case 'if': {
      // (item 206, rules 17) resolving: coin flips are flipped now, and a condition that can't be read is not met
      let ok = g.evalCond(p, src, e.cond, g.rules >= 17 ? { ...ctx, resolving: true } : ctx);
      // (unread: no reading at all, or a game from before the reading existed)
      const unread = e.cond.c === '?' && !(g.rules >= 17 && e.cond.r) && !(g.rules >= 24 && e.cond.r24) && !(g.rules >= 25 && e.cond.r25);
      // An unreadable condition on an "instead" upgrade keeps the plain version, and never wins the game
      if (unread && (e.else || e.effects.some(x => x.k === 'win'))) ok = false;
      if (unread && g.rules >= 17 && !e.else) g.noteUnread(src, `"if ${e.cond.text}" can't be checked, so that part does nothing`);
      const branch = ok ? e.effects : e.else || [];
      if (!unread && branch.length) g.log(`${S}: ${ok ? '' : 'not '}${esc(condText(e.cond))}`, { kind: 'minor' });
      // (Phase 2D-1) "If a creature is destroyed this way, you gain life equal to its toughness": "it" is that creature
      const way = ok && g.rules >= 25 && e.cond.r25?.c === 'way' && !e.cond.r25.neg ? wayMatch(g, p, e.cond.r25, ctx) : null;
      await g.runEffects(p, src, branch, { ...ctx, targets: undefined, strict: false, ...(way ? { trig: { ...(ctx.trig || {}), o: way.o } } : {}) });
      break;
    }
    case 'scry': case 'surveil': {
      const n = Math.min(X(e.n) + (g.rules >= 73 && e.k === 'surveil' ? P73.surveil73(g, p) : 0), p.library.length);
      if (g.rules >= 67 && !e.keepAll) g.fire(e.k === 'scry' ? 'scry67' : 'surveil67', { p: p.idx, n: X(e.n) });
      if (!n) break;
      const top = p.library.slice(-n).reverse();
      let { keep, away } = await (p.agent.chooseScryAsync ? p.agent.chooseScryAsync(g, p, top, e.k) : p.agent.chooseScry(g, p, top, e.k));
      // "Put them back in any order": nothing leaves the top, only the order changes
      if (e.keepAll) { keep = [...keep, ...away]; away = []; }
      p.library.splice(p.library.length - n, n);
      for (const o of away) {
        if (e.k === 'scry') p.library.unshift(o);
        else { o.zone = 'library'; p.library.push(o); g.move(o, 'graveyard'); }
      }
      for (const o of [...keep].reverse()) p.library.push(o);
      g.log(`${g.pn(p)} ${e.k === 'scry' ? 'scries' : 'surveils'} ${n}: ${keep.length} on top, ${away.length} ${e.k === 'scry' ? 'on the bottom' : 'into the graveyard'}`, { kind: 'minor', rule: e.k === 'scry' ? '701.22a' : '701.46a' });
      break;
    }
    case 'dig': {
      const n = Math.min(X(e.n), p.library.length);
      if (!n) break;
      const seen = p.library.splice(p.library.length - n, n).reverse();
      const ok = o => (!e.types.length || e.types.some(t => o.fx.type[t])) && (!e.chosen || !src.chosenType || g.isA(o, src.chosenType));
      const take = await g.pickCards(p, seen.filter(ok), e.take >= 99 ? 99 : e.take, `${S}: choose what to take from the top ${n}`);
      for (const o of seen) { o.zone = 'library'; }
      p.library.push(...take);
      for (const o of take) g.move(o, e.bf && o.fx.type.permanent ? 'battlefield' : 'hand');
      for (const o of take) if (o.zone === 'battlefield') g.trigger(o, 'etb');
      // (rules 49) "If you don't, put it / a card from among them into your hand" (Risen Reef, Planar Genesis)
      if (g.rules >= 49 && e.elseHand49 && !take.some(o => o.zone === 'battlefield') && seen.length) {
        const pool = seen.filter(o => !take.includes(o));
        let [h] = seen.length === 1 ? seen : await g.pickCards(p, pool, 1, `${S}: choose a card to put into your hand`);
        // (not optional: a person who cancels gets the most valuable one)
        if (!h && pool.length) h = [...pool].sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a))[0];
        if (h && !take.includes(h)) { take.push(h); p.library.push(h); g.move(h, 'hand'); }
      }
      const rest = seen.filter(o => !take.includes(o));
      // (Phase 2D-5, rules 25) "… and exile one of them. You may play the exiled card this turn" (Expressive Iteration):
      // one of the rest is exiled with a permission; the others go where they were going
      if (e.exileOne25 && g.rules >= 25 && rest.length) {
        const [x] = await g.pickCards(p, rest, 1, `${S}: choose a card to exile (you may play it this turn)`);
        if (x) { rest.splice(rest.indexOf(x), 1); p.library.push(x); g.move(x, 'exile'); x.mayPlay = { p: p.idx, until: g.turn }; g.log(`${g.pn(p)} exiles ${g.cn(x)} and may play it this turn (${S})`, { kind: 'minor' }); }
      }
      if (e.gy) { p.library.push(...rest); for (const o of rest) g.move(o, 'graveyard'); } else p.library.unshift(...rest);
      // (rules 57, studio S-6) the log goes to every seat: a card taken into the hand unrevealed is counted, not named
      const taken57 = g.rules >= 57 ? [...take.filter(o => o.zone !== 'hand').map(o => g.cn(o)), ...(take.some(o => o.zone === 'hand') ? [`${take.filter(o => o.zone === 'hand').length} card${take.filter(o => o.zone === 'hand').length === 1 ? '' : 's'} into their hand`] : [])] : take.map(o => g.cn(o));
      g.log(`${g.pn(p)} looks at the top ${n} cards and takes ${take.length ? taken57.join(', ') : 'nothing'} (${S})`, { kind: 'minor' });
      break;
    }
    case 'impulse': {
      const got = [];
      for (let k = 0; k < X(e.n) && p.library.length > 1; k++) {
        const o = p.library[p.library.length - 1];
        g.move(o, 'exile');
        o.mayPlay = { p: p.idx, until: g.rules >= 25 && e.forever25 ? Infinity : g.turn + (e.next ? g.alive().length : 0), free: !!e.free };
        got.push(o);
      }
      if (got.length) g.log(`${g.pn(p)} exiles ${got.map(o => g.cn(o)).join(', ')} and may play ${got.length === 1 ? 'it' : 'them'} ${e.next ? 'until their next turn' : 'this turn'}`, { kind: 'minor' });
      break;
    }
    case 'artifactToken': { if (g.rules >= 74 && e.kind === 'clue' && X(e.n) > 0) g.fire('invest74', { p: p.idx, n: X(e.n) }); if (g.rules >= 14) { await tokens14(g, p, [{ kind: e.kind, n: X(e.n) }], src); break; } const n = g.tokenCount(p, X(e.n)); for (let k = 0; k < n; k++) g.createArtifactToken(p, e.kind, src); g.log(`${g.pn(p)} creates ${n} ${e.kind[0].toUpperCase() + e.kind.slice(1)} token${n === 1 ? '' : 's'}`, { kind: 'minor' }); if (n > 0) g.extraTokens(p, e.kind, src); break; }
    case 'fight': {
      const foe = tgt?.obj;
      const mine = src.zone === 'battlefield' && src.fx.type.creature ? src : g.bestOwnCreature(p, o => o !== foe);
      if (!foe || !mine || foe.zone !== 'battlefield') break;
      g.damageObj(foe, g.power(mine), mine);
      if (!e.bite) g.damageObj(mine, g.power(foe), foe);
      if (!e.bite && g.rules >= 72) { g.fire('fought72', { o: mine, p: mine.controller }); g.fire('fought72', { o: foe, p: foe.controller }); }
      g.log(e.bite ? `${g.cn(mine)} deals ${g.power(mine)} damage to ${g.cn(foe)}` : `${g.cn(mine)} fights ${g.cn(foe)}`, { kind: 'removal', rule: e.bite ? null : '701.14a' });
      break;
    }
    case 'goad': {
      const objs = e.all ? g.opponents(p).flatMap(q => q.battlefield.filter(o => o.fx.type.creature)) : tgt?.obj ? [tgt.obj] : [];
      for (const o of objs) o.goaded = { by: p.idx, until: g.turn + g.alive().length };
      if (objs.length) g.log(`${g.pn(p)} goads ${objs.length === 1 ? g.cn(objs[0]) : `${objs.length} creatures`}: they must attack, and not ${g.pn(p)}, if able`, { kind: 'removal', rule: '701.15' });
      break;
    }
    case 'proliferate': {
      if (g.rules >= 30) { await proliferate30(g, p, S); g.fire('proliferate', { p: p.idx }); if (!e.again && p.battlefield.some(s => s.fx.proliferateTwice)) await g.doEffectMore(p, src, { ...e, again: true }, ctx, tgt, X); break; }
      let n = 0;
      for (const o of p.battlefield) {
        if (o.counters > 0) { o.counters++; n++; }
        if (o.fx.type.planeswalker) { o.loyalty++; n++; }
        if (o.timeCounters > 0 && o.fx.kwN?.fading) { o.timeCounters++; }
      }
      for (const q of g.opponents(p)) {
        if (q.poison > 0) { q.poison++; n++; }
        for (const o of q.battlefield) if (o.counters < 0) { o.counters--; n++; }
      }
      g.log(`${g.pn(p)} proliferates (${n} counter${n === 1 ? '' : 's'} added)`, { kind: 'minor', rule: '701.27a' });
      g.fire('proliferate', { p: p.idx });
      // Tekuthal: proliferate twice
      if (!e.again && p.battlefield.some(s => s.fx.proliferateTwice)) await g.doEffectMore(p, src, { ...e, again: true }, ctx, tgt, X);
      break;
    }
    case 'populate': {
      const model = p.agent.bestOwn(g, p, o => o.token && o.fx.type.creature);
      if (model) { const c = g.createCopy(p, model, false); g.log(`${g.pn(p)} populates: a copy of ${g.cn(model)}`, { kind: 'minor', rule: '701.30a' }); g.trigger(c, 'etb'); }
      break;
    }
    case 'monstrous':
      if (src.zone === 'battlefield' && !src.monstrous) { src.monstrous = true; if (g.rules >= 67) g.fire('monstrous67', { o: src, p: p.idx, n: X(e.n) }); src.counters += X(e.n); g.fire('counterPut', { o: src, p: src.controller, by: p.idx, n: X(e.n) }); g.log(`${S} becomes monstrous (+${X(e.n)} counters)`, { kind: 'minor', rule: '701.37a' }); }
      break;
    case 'adapt':
      if (src.zone === 'battlefield' && src.counters <= 0) { src.counters += X(e.n); g.fire('counterPut', { o: src, p: src.controller, by: p.idx, n: X(e.n) }); g.log(`${S} adapts (+${X(e.n)})`, { kind: 'minor', rule: '701.46a' }); }
      break;
    case 'bolster': {
      const o = p.battlefield.filter(c => c.fx.type.creature).sort((a, b) => g.toughness(a) - g.toughness(b))[0];
      if (o) { o.counters += X(e.n); g.fire('counterPut', { o, p: o.controller, by: p.idx, n: X(e.n) }); g.log(`${g.pn(p)} bolsters ${X(e.n)}: ${g.cn(o)}`, { kind: 'minor', rule: '701.39a' }); }
      break;
    }
    case 'support': {
      const objs = p.battlefield.filter(c => c.fx.type.creature && c !== src).sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a)).slice(0, e.n);
      for (const o of objs) o.counters++;
      if (objs.length) g.log(`${S} supports ${objs.length} creature${objs.length === 1 ? '' : 's'}`, { kind: 'minor' });
      break;
    }
    case 'connive': {
      if (g.rules >= 67 && src.zone === 'battlefield') g.fire('connived67', { o: src, p: p.idx });
      g.draw(p, 1, true);
      const [d] = await p.agent.chooseDiscard(g, p, 1) || [];
      if (d) g.discard(p, [d], null);
      if (d && !d.fx.type.land && src.zone === 'battlefield' && src.fx.type.creature) src.counters++;
      g.log(`${S} connives${d ? `, discarding ${g.cn(d)}` : ''}`, { kind: 'minor', rule: '701.50a' });
      break;
    }
    case 'explore': {
      if (g.rules >= 67 && src.zone === 'battlefield') g.fire('explored67', { o: src, p: p.idx });
      const who = src.zone === 'battlefield' && src.fx.type.creature ? src : g.bestOwnCreature(p);
      const top = p.library[p.library.length - 1];
      if (!who || !top) break;
      if (g.rules >= 73) who.exLand73 = !!top.fx.type.land;
      if (top.fx.type.land) { g.move(top, 'hand'); g.log(`${g.cn(who)} explores and reveals a land (${g.cn(top)}), which goes to hand`, { kind: 'minor', rule: '701.44a' }); }
      else {
        who.counters++;
        const lands = p.battlefield.filter(o => o.fx.type.land).length;
        const keep = (top.card.cmc || 0) <= lands + 2;
        if (!keep) g.move(top, 'graveyard');
        g.log(`${g.cn(who)} explores: +1/+1 counter, ${keep ? 'keeps the top card' : `puts ${g.cn(top)} into the graveyard`}`, { kind: 'minor', rule: '701.44a' });
      }
      break;
    }
    case 'cascade': {
      // Cascade and discover: exile until a nonland card that costs less, cast it free, the rest go to the bottom
      const limit = e.discover ? e.n : (e.n ?? 99) - 1;
      const exiled = [];
      let hit = null;
      while (p.library.length) {
        const o = p.library[p.library.length - 1];
        g.move(o, 'exile');
        exiled.push(o);
        if (!o.fx.type.land && (o.card.cmc || 0) <= limit && o.card.manaCost) { hit = o; break; }
      }
      g.log(`${S}: ${e.discover ? `discover ${e.n}` : 'cascade'} reveals ${hit ? g.cn(hit) : 'nothing castable'} (${exiled.length} card${exiled.length === 1 ? '' : 's'} exiled)`, { kind: 'minor', rule: e.discover ? '701.57a' : '702.85a' });
      for (const o of exiled) if (o !== hit) { p.exile.splice(p.exile.indexOf(o), 1); o.zone = 'library'; p.library.unshift(o); }
      if (hit) await g.cast(p, hit, { mode: { alt: 'free' } });
      break;
    }
    case 'regen': {
      if (e.all) { for (const o of p.battlefield) if (o.fx.type.creature) o.regen = (o.regen || 0) + 1; g.log(`${S}: ${g.pn(p)}'s creatures get regeneration shields`, { kind: 'minor', rule: '701.15a' }); break; }
      const o = e.self ? (src.zone === 'battlefield' ? src : null) : tgt?.obj;
      if (o) { o.regen = (o.regen || 0) + 1; g.log(`${g.cn(o)} gets a regeneration shield`, { kind: 'minor', rule: '701.15a' }); }
      break;
    }
    case 'tap': if (tgt?.obj) {
      tgt.obj.tapped = true; g.log(`${S} taps ${g.tname(tgt)}`, { kind: 'minor' });
      // (Phase 2D-4, rules 25: "it doesn't untap during its controller's next untap step", kept like exert)
      if (e.lock49 && g.rules >= 49) { tgt.obj.lockTurn49 = g.turn; g.log(`${g.tname(tgt)}'s activated abilities can't be activated this turn`, { kind: 'minor' }); }
      if (e.frozen25 && g.rules >= 25) { tgt.obj.exerted = true; g.log(`${g.tname(tgt)} doesn't untap during its controller's next untap step`, { kind: 'minor' }); }
    } break;
    // (Phase 2D-4, rules 25) The target gains a triggered ability until end of turn (Hunter's Insight: "whenever that
    // creature deals combat damage to a player this turn, draw that many cards"); its controller is the spell's
    case 'grantWatch': if (tgt?.obj?.zone === 'battlefield') {
      const o = tgt.obj;
      if (o.tempWatch?.turn !== g.turn) o.tempWatch = { turn: g.turn, list: [] };
      o.tempWatch.list.push({ ev: e.ev, effects: e.effects, owner: p.idx, playerOnly: e.ev === 'selfCombat' });
      g.log(`${g.cn(o)} gains a triggered ability until end of turn (${S})`, { kind: 'minor' });
    } break;
    case 'tapAll': {
      let n = 0;
      for (const q of g.opponents(p)) for (const o of q.battlefield) if (g.isA(o, e.what.replace(/s$/, '').replace('nonland permanent', 'nonland'))) { o.tapped = true; n++; }
      g.log(`${S} taps ${n} of the opponents' ${e.what}`, { kind: 'removal' });
      break;
    }
    case 'drawEach': for (const q of g.alive()) g.draw(q, X(e.n)); break;
    // (item 389, rules 24) Sign in Blood, Damnable Pact, Stormfist Crusader: the player draws, then loses the life
    case 'drawLose': {
      // (Phase 2D-1, rules 25) "an opponent draws": an opponent its controller chooses, not a target (the one with the
      // fewest cards in hand, then the next in turn order: the same choice every time)
      const pickOpp = () => [...g.opponents(p)].sort((a, b) => a.hand.length - b.hand.length || ((a.idx - p.idx + g.players.length) % g.players.length) - ((b.idx - p.idx + g.players.length) % g.players.length))[0];
      const who = e.who === 'an opponent' ? [pickOpp()].filter(Boolean) : /^each/.test(e.who) ? g.alive().filter(q => e.who === 'each player' || q !== p) : tgt?.player != null ? [g.players[tgt.player]] : [];
      const n = X(e.n), life = e.life === 'X' ? n : X(e.life);
      for (const q of who) {
        if (!q || q.lost) continue;
        g.draw(q, n);
        if (life > 0) { q.life -= life; g.emit('life', { p: q.idx, d: -life }); g.log(`${S}: ${g.pn(q)} loses ${life} life`, { kind: 'minor' }); }
      }
      break;
    }
    case 'discardSelf': {
      // (rules 51) "discard a card at random" (Gamble, Reckless Handling)
      const rnd = g.rules >= 51 && e.random51;
      /** @type {any[]} */ let cards = [];
      if (rnd) { const pool = [...p.hand]; for (let k = 0, n = Math.min(X(e.n), pool.length); k < n; k++) cards.push(pool.splice(Math.floor(g.rand() * pool.length), 1)[0]); }
      else cards = (await p.agent.chooseDiscard(g, p, Math.min(X(e.n), p.hand.length))) || [];
      g.discard(p, cards);
      break;
    }
    case 'sacOwn': {
      const pool = p.battlefield.filter(o => o !== src && g.isA(o, e.what.replace('nonland permanent', 'nonland')));
      const cs = pool.sort((a, b) => p.agent.value(g, a) + p.agent.pieceWorth(g, p, a) - p.agent.value(g, b) - p.agent.pieceWorth(g, p, b)).slice(0, e.n || 1);
      for (const c of cs) g.sacrifice(p, c);
      break;
    }
    case 'minus': {
      const objs = e.on.startsWith('target') ? (tgt?.obj ? [tgt.obj] : [])
        : e.on.includes('opponents') || e.on.includes("don't") ? g.opponents(p).flatMap(q => q.battlefield.filter(o => o.fx.type.creature))
          : g.alive().flatMap(q => q.battlefield.filter(o => o.fx.type.creature && (e.on.includes('other') ? o !== src : true)));
      for (const o of objs) { const k50 = g.rules >= 30 ? g.moreCounters(o, X(e.n), '-1/-1') : X(e.n); o.counters -= k50; o.hadMinus = true; if (g.rules >= 50) g.fire('minusPut50', { o, by: p.idx, n: k50 }); }
      if (objs.length) g.log(`${S} puts ${X(e.n)} -1/-1 counter${X(e.n) === 1 ? '' : 's'} on ${objs.length === 1 ? g.cn(objs[0]) : objs.length + ' creatures'}`, { kind: 'removal', rule: '704.5q' });
      break;
    }
    case 'shrink': if (tgt?.obj) { tgt.obj.tempP -= X(e.p); tgt.obj.tempT -= X(e.t); g.log(`${g.tname(tgt)} gets -${X(e.p)}/-${X(e.t)}`, { kind: 'removal' }); } break;
    case 'shrinkAll': {
      // (Crippling Fear: the caster names the creature type it has most of, and those are spared)
      const keep = e.keepType ? g.bestType(p) : null;
      const objs = (e.opp ? g.opponents(p) : g.alive()).flatMap(q => q.battlefield.filter(o => o.fx.type.creature && (!e.other || o !== src) && !(keep && g.isA(o, keep)) && !(e.keepTribe && g.isA(o, e.keepTribe))));
      for (const o of objs) { o.tempP -= X(e.p); o.tempT -= X(e.t); }
      g.log(`${S}: ${e.opp ? "opponents' creatures" : 'all creatures'} get -${X(e.p)}/-${X(e.t)}`, { kind: 'removal' });
      break;
    }
    case 'addManaN': {
      // (rules 63, Sprint 8) a counting mana line activated by hand (engine.js lineAbility63): its count as it resolves;
      // "X mana of any one color": one color chosen for all of it (a person is asked; the AI takes the color its hand
      // needs most)
      if (g.rules >= 63 && e.line63) {
        const n0 = X(e.n), n = Math.max(0, Math.min(n0, 99));
        if (n0 > 99) g.log(`${S}: ${n0} mana is counted; the table adds 99 at a time (activate it again for more)`, { kind: 'minor' });
        const cols = e.line63.colors;
        let col = cols.length === 1 ? cols[0] : null;
        if (!col && e.line63.one && n) {
          const want = C51.wantColor60(p);
          col = cols.includes(want) ? want : cols[0];
          if (p.agent.human && p.agent.ui && !g.sim) {
            const r = await p.agent.ui.ask(`${g.cn(src)}: choose a color (${n} mana)`, { buttons: cols.map((/** @type {string} */ c) => ({ label: `{${c}}`, value: c })) });
            if (cols.includes(r?.button)) col = r.button;
          }
        }
        for (let k = 0; k < n; k++) p.pool.push({ colors: col ? [col] : [...cols] });
        g.log(`${g.pn(p)} adds ${n ? (col ? `{${col}}`.repeat(Math.min(n, 20)) + (n > 20 ? ` (${n})` : '') : `${n} mana`) : 'no mana'} (${S})`, { kind: 'minor' });
        break;
      }
      // (rules 7) Food Chain: X counts the exiled creature's mana value (the "1 plus" is the {any} after it),
      // and the mana is for creature spells only
      const r7 = g.rules >= 7 && e.exiledMv;
      const n = r7 ? p.lastExiledMv || 0 : Math.min(X(e.n), 30);
      // (rules 62) a spending restriction travels with the mana (Karn, Legacy Reforged: artifact spells and abilities only)
      for (let k = 0; k < n; k++) p.pool.push({ colors: e.color ? [e.color] : [...COLORS], ...(r7 && e.only ? { only: e.only } : {}), ...(g.rules >= 25 && e.keep25 ? { keepTurn: g.turn } : {}), ...(g.rules >= 62 && e.spend62 ? { spend25: [{ colors: e.color ? [e.color] : [...COLORS], only: e.spend62 }] } : {}) });
      if (n) g.log(`${g.pn(p)} adds ${n} mana (${S})`, { kind: 'minor' });
      break;
    }
    case 'drawThat': { const q = g.thatPlayer(p, ctx) || (ctx.trig?.p != null ? g.players[ctx.trig.p] : null); if (q && !q.lost) g.draw(q, X(e.n)); break; }
    case 'freeCast': {
      const pool = p.hand.filter(o => !o.fx.type.land && (o.card.cmc || 0) <= e.maxMv && (!e.types.length || e.types.some(t => o.fx.type[t])));
      const [c] = await g.pickCards(p, pool, 1, `${S}: choose a spell to cast for free`);
      if (c) await g.cast(p, c, { mode: { alt: 'free' } });
      break;
    }
    case 'namedCounter':
      // (a loyalty counter on a planeswalker is loyalty: Ral, Crackling Wit)
      if (src.zone === 'battlefield' && e.kind === 'loyalty' && src.fx.type.planeswalker) { src.loyalty += g.rules >= 30 ? g.moreCounters(src, X(e.n ?? 1), 'loyalty') : X(e.n ?? 1); g.log(`${S} gets a loyalty counter (${src.loyalty})`, { kind: 'minor' }); }
      else if (src.zone === 'battlefield') { const k = g.rules >= 30 ? g.moreCounters(src, X(e.n ?? 1), e.kind) : X(e.n ?? 1); (src.named ||= {})[e.kind] = (src.named[e.kind] || 0) + k; g.log(`${S} gets ${k === 1 ? 'a' : k} ${e.kind} counter${k === 1 ? '' : 's'} (${src.named[e.kind]})`, { kind: 'minor' }); }
      break;
    case 'grantFlashback': {
      const pool = p.graveyard.filter(o => (o.fx.type.instant || o.fx.type.sorcery) && o !== src);
      // (Phase 2F-5, rules 27: a person chooses the card; the AI picks its best one as before)
      const asked = !e.all && g.rules >= 27 && p.agent.chooseCardsAsync && pool.length ? await p.agent.chooseCardsAsync(g, p, pool, 1, `${S}: choose an instant or sorcery card to gain flashback`) : null;
      const got = e.all ? pool : asked?.length ? asked.slice(0, 1) : [p.agent.pickBest(g, pool.filter(o => o.fx.spell.length))].filter(Boolean);
      for (const o of got) o.tempFlashback = g.turn;
      if (got.length) g.log(`${S}: ${got.length === 1 ? g.cn(got[0]) + ' gains' : got.length + ' cards in ' + g.pn(p) + "'s graveyard gain"} flashback this turn`, { kind: 'minor', rule: '702.34a' });
      break;
    }
    case 'payFor': {
      // (rules 7) Nim Deathmantle: pay to return the creature that died to the battlefield, then attach to it
      if (g.rules >= 7 && e.returnTrig) {
        const card = ctx.trig?.o;
        const plan = card?.zone === 'graveyard' && g.planPayment(p, parseCost(e.cost), 0);
        if (!plan) break;
        const c = parseCost(e.cost);
        const worth = p.agent.value(g, card) + card.fx.etb.reduce((s, x) => s + p.agent.effectValue(g, p, card, x, false), 0) + (card.fx.etb.some(x => x.k === 'untapAll' && x.what === 'lands') ? 4 : 0);
        const yes = p.agent.confirmPayAsync ? await p.agent.confirmPayAsync(g, p, src, e.cost, `return ${card.card.name} to the battlefield`) : worth > (c.generic + c.pips.length) * 0.6;
        if (!yes) break;
        g.commitPayment(p, plan);
        g.log(`${g.pn(p)} pays ${esc(e.cost)} (${S})`, { kind: 'minor' });
        g.move(card, 'battlefield', { under: p.idx });
        g.log(`${S} returns ${g.cn(card)} to the battlefield`, { kind: 'minor' });
        if (src.zone === 'battlefield') { src.attachedTo = card; g.log(`${S} is attached to ${g.cn(card)}`, { kind: 'minor' }); }
        g.trigger(card, 'etb');
        break;
      }
      const plan = g.planPayment(p, parseCost(e.cost), 0);
      const worth = e.effects.reduce((s, x) => s + p.agent.effectValue(g, p, src, x, false), 0);
      const c = parseCost(e.cost);
      if (plan && worth > (c.generic + c.pips.length) * 0.6) {
        g.commitPayment(p, plan);
        g.log(`${g.pn(p)} pays ${esc(e.cost)} (${S})`, { kind: 'minor' });
        await g.runEffects(p, src, e.effects, { ...ctx, targets: undefined, strict: false });
      }
      break;
    }
    // (Phase 2D-3, rules 25) "You may discard a card / sacrifice a creature / pay {E}{E}{E}. When you do, …": the cost is
    // paid only if it can be paid in full (118.3), then the rest happens. The AI pays when what follows is worth more
    // than what it gives up; a person is asked. ("When you do" is a reflexive trigger, 603.12: it is resolved here at
    // once, with no chance to respond between paying and its effect.)
    case 'mayCost': {
      if (!g.canPayCosts(p, src, e.cost)) break;
      const gain = e.effects.reduce((s, x) => s + p.agent.effectValue(g, p, src, x, false), 0);
      const yes = p.agent.confirmPayAsync ? await p.agent.confirmPayAsync(g, p, src, e.text, 'do the rest') : gain > p.agent.costWorth(g, p, src, e.cost);
      if (!yes) { g.log(`${g.pn(p)} doesn't ${esc(e.text)} (${S})`, { kind: 'minor' }); break; }
      await g.payCosts(p, src, e.cost);
      g.log(`${g.pn(p)} chooses to ${esc(e.text)} (${S})`, { kind: 'minor' });
      await g.runEffects(p, src, e.effects, { ...ctx, targets: undefined, strict: false });
      break;
    }
    case 'modal': {
      const chosen = p.agent.chooseModes(g, p, src, e);
      await g.runEffects(p, src, chosen, { ...ctx, targets: undefined, strict: false });
      break;
    }
    case 'doubleCounters': {
      const objs = e.on === '~' ? [src] : e.on === 'enchanted creature' ? [src.attachedTo].filter(Boolean) : e.on.startsWith('target') ? [p.agent.bestOwn(g, p)].filter(Boolean) : p.battlefield.filter(o => o.fx.type.creature);
      for (const o of objs) if (o.zone === 'battlefield') {
        if (o.counters > 0) o.counters *= 2;
        // ("each kind of counter": Vorel, Zimone, Deepglow Skate)
        if (e.all && o.named) for (const k of Object.keys(o.named)) o.named[k] *= 2;
        if (e.all && o.fx.type.planeswalker) o.loyalty *= 2;
      }
      g.log(`${S} doubles the +1/+1 counters on ${objs.length === 1 ? g.cn(objs[0]) : 'your creatures'}`, { kind: 'minor' });
      break;
    }
    case 'returnSelfHand':
      if (src.zone === 'graveyard') { g.move(src, 'hand'); g.log(`${S} returns to ${g.pn(p)}'s hand`, { kind: 'minor' }); }
      break;
    case 'fog':
      g.fogTurn = g.turn;
      g.log(`${S}: all combat damage is prevented this turn`, { kind: 'removal', rule: '615.1' });
      break;
    // ---- 1.7.0
    case 'preventMe':
      p.preventTurn = g.turn;
      g.log(`${S}: all damage that would be dealt to ${g.pn(p)} this turn is prevented`, { kind: 'minor', rule: '615.1' });
      break;
    case 'millHalf': {
      const who = e.who === 'each opponent' ? g.opponents(p) : tgt?.player != null ? [g.players[tgt.player]] : [p.agent.weakestOpponent(g, p)].filter(Boolean);
      for (const q of who) {
        const k = e.up ? Math.ceil(q.library.length / 2) : Math.floor(q.library.length / 2);
        for (let j = 0; j < k; j++) g.move(q.library[q.library.length - 1], 'graveyard');
        g.log(`${g.pn(q)} mills ${k} cards, half their library (${S})`, { kind: 'removal', rule: '701.13a' });
      }
      break;
    }
    case 'doubleLife': {
      const q = tgt?.player != null ? g.players[tgt.player] : p;
      const n = g.lifeGain(q, Math.max(0, q.life));
      q.life += n; g.emit('life', { p: q.idx, d: n });
      g.log(`${S}: ${g.pn(q)}'s life total doubles to ${q.life}`, { kind: 'minor' });
      break;
    }
    case 'shuffleSelf':
      if (src.zone !== 'library') { g.move(src, 'library', { shuffle: true }); g.log(`${S} is shuffled into its owner's library`, { kind: 'minor' }); }
      break;
    case 'loseHalf': {
      const q = g.thatPlayer(p, ctx) || (ctx.trig?.p != null ? g.players[ctx.trig.p] : null);
      if (q && !q.lost && q.life > 0) { const n = Math.ceil(q.life / 2); q.life -= n; q.grudge[p.idx] += n; g.emit('life', { p: q.idx, d: -n }); g.log(`${S}: ${g.pn(q)} loses half their life (${n})`, { kind: 'damage' }); }
      break;
    }
    case 'bounceOpp': {
      const q = g.opponents(p).sort((a, b) => b.battlefield.filter(o => !o.fx.type.land).length - a.battlefield.filter(o => !o.fx.type.land).length)[0];
      if (!q) break;
      const objs = q.battlefield.filter(o => !o.fx.type.land);
      for (const o of objs) g.move(o, 'hand');
      g.log(`${S} returns ${objs.length} of ${g.pn(q)}'s nonland permanents to hand`, { kind: 'removal' });
      break;
    }
    case 'sacUnlessPay': case 'sacUnlessTap': {
      if (src.zone !== 'battlefield') break;
      if (e.k === 'sacUnlessPay') {
        const plan = g.planPayment(p, { generic: e.n, pips: [], x: 0 });
        if (plan) { g.commitPayment(p, plan); g.log(`${g.pn(p)} pays {${e.n}} to keep ${g.cn(src)}`, { kind: 'minor' }); break; }
      } else {
        const t = p.battlefield.find(o => o !== src && !o.tapped && !o.fx.mana) || p.battlefield.find(o => o !== src && !o.tapped);
        if (t) { t.tapped = true; g.log(`${g.pn(p)} taps ${g.cn(t)} to keep ${g.cn(src)}`, { kind: 'minor' }); break; }
      }
      g.sacrifice(p, src);
      break;
    }
    case 'noBlock':
      if (tgt?.obj) { tgt.obj.noBlockTurn = g.turn; if (e.attack) tgt.obj.noAttackTurn = g.turn; g.log(`${S}: ${g.tname(tgt)} can't ${e.attack ? 'attack or ' : ''}block this turn`, { kind: 'minor' }); }
      break;
    case 'keepOne': {
      const who = e.who === 'each' ? g.alive() : [g.thatPlayer(p, ctx) || (ctx.trig?.p != null ? g.players[ctx.trig.p] : null)].filter(q => q && !q.lost);
      for (const q of who) {
        const pool = q.battlefield.filter(o => o.fx.type.creature || (e.pw && o.fx.type.planeswalker)).sort((a, b) => q.agent.value(g, b) - q.agent.value(g, a));
        const gone = pool.slice(e.n);
        for (const o of gone) g.sacrifice(q, o);
        if (gone.length) g.log(`${g.pn(q)} keeps ${pool.slice(0, e.n).map(o => g.cn(o)).join(' and ')} and sacrifices ${gone.length} other${gone.length === 1 ? '' : 's'} (${S})`, { kind: 'removal' });
      }
      break;
    }
    case 'gyExileTurn':
      p.gyExileTurn = g.turn;
      break;
    case 'exploit': {
      if (src.zone !== 'battlefield') break;
      // A token or the least useful creature; itself only when nothing else will do and the payoff is worth it
      const fodder = p.battlefield.filter(o => o !== src && o.fx.type.creature && !o.isCommander).sort((a, b) => p.agent.value(g, a) - p.agent.value(g, b))[0] || (src.fx.exploitFx ? src : null);
      if (!fodder || (fodder !== src && p.agent.value(g, fodder) > 4 && !src.fx.exploitFx)) break;
      g.log(`${S} exploits ${fodder === src ? 'itself' : g.cn(fodder)}`, { kind: 'minor', rule: '702.110a' });
      g.sacrifice(p, fodder);
      if (g.rules >= 79) g.fire('exploit79', { o: src, p: p.idx, that: fodder });
      if (src.fx.exploitFx) await g.runEffects(p, src, src.fx.exploitFx, { ...ctx, targets: undefined, strict: false });
      break;
    }
    case 'nonbasicBurn':
      for (const q of g.alive()) {
        const n = q.battlefield.filter(o => o.fx.type.land && !o.fx.type.basic).length * (e.times || 1);
        if (n) { g.damagePlayer(q, n, src, false); g.log(`${S} deals ${n} damage to ${g.pn(q)}`, { kind: 'damage' }); }
      }
      break;
    case 'win':
      if (g.kingdoms) { g.log(`${S}: "win the game" does nothing in Kingdoms`, { kind: 'minor', rule: 'Kingdoms' }); break; }
      g.winNote = `${src.card.name}`;
      g.log(`🏆 ${S}: ${g.pn(p)} wins the game`, { kind: 'win', rule: '104.2b' });
      for (const q of g.opponents(p)) g.lose(q, `${src.card.name}`, '104.3');
      break;
    // (Phase 2D-1, rules 25) the spell goes into its owner's library this far from the top as it finishes resolving
    case 'libraryPos': if (src.zone === 'stack') src.toLibraryPos = e.n; break;
    // (Phase 2E-4, rules 26) "You may roll again" (Delina): the AI always does
    case 'rollAgain26': if (ctx.share26) ctx.share26.again = true; break;
    // (Phase 2E-5, rules 26) "For each permanent put into a graveyard this way, its controller creates …" (Terastodon):
    // a token for the player who controlled each permanent this ability destroyed (ctx.trail, the object as it was)
    case 'tokenPerWay26': {
      for (const m of (ctx.trail || []).filter((/** @type {any} */ x) => x.from === 'battlefield' && x.to === 'graveyard')) {
        const q = g.players[m.ctl];
        if (!q || q.lost) continue;
        if (g.rules >= 14) await tokens14(g, q, [{ kind: 'creature', n: 1, spec: { k: 'token', n: 1, p: e.p, t: e.t, desc: e.desc, kw: [] } }], src);
        else g.createToken(q, { p: e.p, t: e.t, desc: e.desc, kw: [] }, src);
        g.log(`${g.pn(q)} creates a ${e.p}/${e.t} ${e.desc} token (${S})`, { kind: 'minor' });
      }
      break;
    }
    // (Phase 2E-4, rules 26) Not Dead After All: the target gains "when this creature dies, return it …" this turn
    case 'grantDies26': if (tgt?.obj?.zone === 'battlefield') { tgt.obj.tempDies26 = { turn: g.turn, tapped: !!e.tapped, counters: e.counters || 0 }; g.log(`${g.cn(tgt.obj)} gains "when this dies, return it to the battlefield" until end of turn (${S})`, { kind: 'minor' }); } break;
    // (Phase 2D-8, rules 25) Hideaway (702.75): look at the top N, exile one face down (its owner may look at it), put the
    // rest on the bottom in a random order; the card is linked to this permanent (src.hidden25)
    case 'hideaway': {
      const n = Math.min(e.n, p.library.length);
      if (!n) break;
      const seen = p.library.slice(-n).reverse();
      const [h] = await g.pickCards(p, seen, 1, `${S}: choose a card to exile face down (hideaway)`);
      if (h) { g.move(h, 'exile'); h.hiddenExile = true; src.hidden25 = h.iid; }
      const rest = seen.filter(c => c !== h && c.zone === 'library');
      for (const c of rest) p.library.splice(p.library.indexOf(c), 1);
      for (let k = rest.length - 1; k > 0; k--) { const j = Math.floor(g.rand() * (k + 1)); [rest[k], rest[j]] = [rest[j], rest[k]]; }
      p.library.unshift(...rest);
      g.log(`${g.pn(p)} exiles a card face down with ${S} and puts ${rest.length} on the bottom`, { kind: 'minor', rule: '702.75a' });
      break;
    }
    // (Phase 2D-8, rules 25) "You may play the exiled card without paying its mana cost if …": the hidden card, if the
    // condition holds now; a land uses a land play (305.2)
    case 'playHidden': {
      const h = src.hidden25 != null ? g.objects.get(src.hidden25) : null;
      if (!h || h.zone !== 'exile') { g.log(`${S}: no hidden card`, { kind: 'minor' }); break; }
      if (e.cond && !g.evalCond(p, src, e.cond, { ...ctx, resolving: true })) { g.log(`${S}: the condition is not met (${esc(condText(e.cond))})`, { kind: 'minor' }); break; }
      h.hiddenExile = false; src.hidden25 = null;
      h.mayPlay = { p: p.idx, until: g.turn, free: true };
      if (h.fx.type.land) { if (p.landsPlayed < g.landDrops(p)) await g.playLand(p, h); else g.log(`${g.pn(p)} has no land play left for ${g.cn(h)}`, { kind: 'minor' }); }
      else await g.cast(p, h, { mode: { alt: 'free' } });
      break;
    }
    case 'exileSelf':
      if (src.zone === 'battlefield') { g.move(src, 'exile'); g.log(`${S} is exiled`, { kind: 'minor' }); }
      break;
    case 'untapSelf':
      if (src.zone === 'battlefield' && src.tapped) { g.untapObj(src); if (!src.tapped) g.log(`${S} untaps`, { kind: 'minor' }); }
      // (rules 7) Basalt Monolith + Rings of Brighthearth: with the copy resolved first, the untapped Monolith can
      // be tapped for mana again (a mana ability, while the original still waits on the stack)
      if (g.rules >= 7 && e.retap && !src.tapped && src.fx.mana && p.agent.retapForMana?.(g, p, src) !== false) g.tapForMana(p, src);
      break;
    // ---- rules 7 (combo audit)
    // ---- rules 42: keyword actions (mechanics audit batch 15)
    // (701.29a) fateseal N: look at the top N cards of an opponent's library; any number go to the bottom, the rest stay
    // on top. The opponent: a person picks; the AI takes the owner of the card this spell just put on top (Spin into
    // Myth), or else the opponent it fears most. Only the counts are logged (the cards stay hidden from the others).
    case 'fateseal42': {
      const opps = g.opponents(p);
      if (g.rules < 42 || !opps.length) break;
      const last = ctx.used?.[ctx.used.length - 1];
      let q = opps.length === 1 ? opps[0] : null;
      if (!q && p.agent.human && p.agent.ui) q = g.players[(await p.agent.ui.ask(`<b>${esc(src.card.name)}</b>: fateseal ${e.n}: look at whose library?`, { buttons: opps.map(x => ({ label: x.name, value: x.idx })) })).button] || null;
      if (!q) q = last && last.owner !== p.idx && !g.players[last.owner]?.lost ? g.players[last.owner] : [...opps].sort((a, b) => p.agent.threat(g, p, b) - p.agent.threat(g, p, a) || a.idx - b.idx)[0];
      const seen = q.library.slice(-Math.min(e.n, q.library.length)).reverse();
      if (!seen.length) break;
      const bottom = (p.agent.fateseal42Async ? await p.agent.fateseal42Async(g, p, q, seen, src) : p.agent.fateseal42 ? p.agent.fateseal42(g, p, q, seen) : []) || [];
      for (const o of seen) if (bottom.includes(o) && o.zone === 'library') { q.library.splice(q.library.indexOf(o), 1); q.library.unshift(o); }
      const down = seen.filter(o => bottom.includes(o)).length;
      g.log(`${g.pn(p)} fateseals ${seen.length}: ${down} of ${g.pn(q)}'s cards to the bottom, ${seen.length - down} left on top`, { kind: 'minor', rule: '701.29a' });
      break;
    }
    // (701.35a) detain: until the detainer's next turn it can't attack or block and its activated abilities can't be
    // activated (Game.detained42; the untap step ends it)
    case 'detain42': if (g.rules >= 42 && tgt?.obj?.zone === 'battlefield') {
      tgt.obj.detained42 = { by: p.idx, turn: g.turn };
      g.log(`${S} detains ${g.tname(tgt)}: until ${g.pn(p)}'s next turn it can't attack or block, and its activated abilities can't be activated`, { kind: 'minor', rule: '701.35a' });
    } break;
    // (701.56a) time travel: for each suspended card you own and each permanent you control with a time counter, add or
    // remove one (a person picks for each; the AI brings suspended cards and impending permanents closer and keeps its
    // vanishing permanents longer). The last counter coming off does what suspend, vanishing or impending say.
    case 'timeTravel42': {
      if (g.rules < 42) break;
      const objs = [...(p.suspended || []).filter(o => o.zone === 'exile' && o.timeCounters > 0 && o.owner === p.idx), ...p.battlefield.filter(o => (o.timeCounters > 0 && !o.fx.kwN?.fading) || o.impending > 0)];
      if (!objs.length) { g.log(`${g.pn(p)} time travels: nothing has a time counter`, { kind: 'minor', rule: '701.56a' }); break; }
      const ch = (p.agent.timeTravel42Async ? await p.agent.timeTravel42Async(g, p, objs, src) : p.agent.timeTravel42 ? p.agent.timeTravel42(g, p, objs) : null) || new Map();
      const free = [];
      for (const o of objs) {
        const d = Math.sign(ch.get(o) || 0);
        if (!d) continue;
        const imp = o.zone === 'battlefield' && o.impending > 0;
        if (imp) o.impending += d; else o.timeCounters += d;
        const left = imp ? o.impending : o.timeCounters;
        g.log(`${g.pn(p)} time travels: ${d > 0 ? 'a time counter onto' : 'a time counter off'} ${g.cn(o)} (${left} left)`, { kind: 'minor', rule: '701.56a' });
        if (left > 0) continue;
        if (imp) { o.fx = o.card.fx; g.log(`The last time counter comes off ${g.cn(o)}: it's a creature now`, { kind: 'minor', rule: '702.176a' }); }
        else if (o.zone === 'battlefield' && o.fx.kwN?.vanishing) g.sacrifice(p, o, ' (vanishing: last time counter removed)');
        else if (o.zone === 'exile') free.push(o);
      }
      // (702.62a) a suspended card whose last time counter came off is cast without paying its mana cost
      for (const o of free) {
        if (o.zone !== 'exile' || g.over || p.lost) continue;
        p.suspended.splice(p.suspended.indexOf(o), 1);
        g.log(`The last time counter comes off ${g.cn(o)}: it's cast without paying its mana cost`, { kind: 'minor', rule: '702.62a' });
        const wasCreature = o.fx.type.creature;
        await g.cast(p, o, { mode: { alt: 'free' } });
        if (wasCreature && o.zone === 'battlefield') o.permKw = new Set([...(o.permKw || []), 'haste']);
      }
      break;
    }
    // (701.64a) harness: it becomes harnessed (once), and its "∞ —" abilities work (effects.js gate harness42)
    case 'harness42': if (g.rules >= 42 && src.zone === 'battlefield' && !src.harnessed42) { src.harnessed42 = true; g.log(`${S} is harnessed: its ∞ ability is active`, { kind: 'minor', rule: '701.64a' }); } break;
    // (701.70a) recruit: draw a card, then discard a card; a nonland card discarded makes a 1/1 white Human Soldier
    case 'recruit42': {
      if (g.rules < 42) break;
      const sub = { ...ctx, targets: undefined, strict: false };
      await g.runEffects(p, src, [{ k: 'draw', n: 1 }], sub);
      const before = [...p.hand];
      await g.runEffects(p, src, [{ k: 'discardSelf', n: 1 }], sub);
      const gone = before.filter(o => !p.hand.includes(o));
      g.log(`${g.pn(p)} recruits${gone.length ? `, discarding ${gone.map(o => g.cn(o)).join(', ')}` : ''}`, { kind: 'minor', rule: '701.70a' });
      if (gone.some(o => !o.fx.type.land)) await g.runEffects(p, src, [{ k: 'token', n: 1, p: 1, t: 1, desc: 'white human soldier', kw: [] }], sub);
      break;
    }
    // (701.71a) empower Jace N: a Jace planeswalker token (made first if you have none) gets N loyalty counters
    case 'empowerJace42': {
      if (g.rules < 42) break;
      const j = p.battlefield.find(o => o.token && o.fx.type.planeswalker && o.fx.subtypes.includes('jace')) || createJace42(g, p, src);
      const n = g.moreCounters(j, X(e.n), 'loyalty', 'effect', p.idx);
      j.loyalty += n;
      g.log(`${S}: empower Jace ${X(e.n)}: ${g.cn(j)} gets ${n} loyalty`, { kind: 'minor', rule: '701.71a' });
      break;
    }
    // (701.72a, b) assimilate: gain control of the permanent, or put the card onto the battlefield under your control,
    // with a +1/+1 counter; it's a Borg artifact creature with no other creature type (zones.js: until it leaves)
    case 'assimilate42': {
      if (g.rules < 42) break;
      const borg = (/** @type {any} */ o) => { o.borg42 = true; o.fx = { ...o.fx, type: { ...o.fx.type, artifact: true, creature: true }, subtypes: ['borg'] }; o.counters += g.moreCounters(o, 1); };
      if (e.on === 'bf') {
        const o = tgt?.obj;
        if (!o || o.zone !== 'battlefield') break;
        if (o.controller !== p.idx) {
          const from = g.players[o.controller];
          from.battlefield.splice(from.battlefield.indexOf(o), 1);
          o.controller = p.idx; p.battlefield.push(o); o.sick = true;
          if (g.rules >= 47) g.ctlAdd47(o, p.idx, 'perm');
          from.grudge[p.idx] += 5;
        }
        borg(o);
        g.log(`${g.pn(p)} assimilates ${g.cn(o)}: a Borg artifact creature with a +1/+1 counter`, { kind: 'removal', rule: '701.72a' });
        break;
      }
      const yards = e.from === 'opp' ? g.opponents(p) : g.alive();
      const pool = yards.flatMap(q => q.graveyard).filter(o => o.fx.type.creature && o !== src);
      const [c] = await g.pickCards(p, pool, 1, `${S}: choose a creature card to assimilate`);
      if (!c) break;
      g.move(c, 'battlefield', { under: p.idx });
      if (c.zone !== 'battlefield') break;
      borg(c);
      g.log(`${g.pn(p)} assimilates ${g.cn(c)} from a graveyard: a Borg artifact creature with a +1/+1 counter`, { kind: 'minor', rule: '701.72b' });
      g.trigger(c, 'etb');
      break;
    }
    // (701.55a, d) a villainous choice: each player facing it, in turn order, picks one option and all of that one
    // happens ("that player" in it is the one choosing); an impossible option may be chosen (701.55b)
    case 'villain42': {
      if (g.rules < 42) break;
      const facing = e.who === 'each opponent' ? g.opponents(p) : e.who === 'target opponent' ? (tgt?.player != null ? [g.players[tgt.player]] : []) : e.who === 'defending player' ? [g.players[src.attacking ?? -1]] : [g.thatPlayer(p, ctx)];
      for (const q of facing) {
        if (!q || q.lost || g.over) continue;
        const pick = (q.agent.villain42Async ? await q.agent.villain42Async(g, q, p, src, e) : q.agent.villain42 ? q.agent.villain42(g, q, p, src, e) : 0) === 1 ? 1 : 0;
        g.log(`${g.pn(q)} faces a villainous choice (${S}) and chooses: ${esc(e.texts[pick])}`, { kind: 'minor', rule: '701.55a' });
        await g.runEffects(p, src, pick ? e.b : e.a, { ...ctx, targets: undefined, strict: false, trig: { ...(ctx.trig || {}), target: q.idx } });
      }
      break;
    }
    // (rules 41) ingest (702.115a): the damaged player exiles the top card of their library
    case 'ingest41': {
      const q = g.players[ctx.trig?.target];
      const top = q?.library[q.library.length - 1];
      if (g.rules < 41 || !top) break;
      g.move(top, 'exile');
      g.log(`${g.pn(q)} exiles the top card of their library, ${g.cn(top)} (ingest)`, { kind: 'minor', rule: '702.115a' });
      break;
    }
    // (rules 41) cipher (702.99a): copy the encoded card and cast the copy without paying its mana cost (a person may decline)
    case 'cipherCast41': {
      const c = e.card;
      if (g.rules < 41 || c?.zone !== 'exile' || c.encodedOn41 !== src) break;
      if (p.agent.human && p.agent.ui && (await p.agent.ui.ask(`<b>${esc(c.card.name)}</b> (cipher): cast a copy without paying its mana cost?`, { buttons: [{ label: 'Cast the copy', value: true, primary: true }, { label: 'No', value: false }] })).button !== true) break;
      const copy = g.mk(c.card, p, { token: true });
      copy.zone = 'copy';
      copy.spellCopy = true;
      g.log(`${g.pn(p)} casts a copy of ${g.cn(c)} encoded on ${S} (cipher)`, { kind: 'minor', rule: '702.99a' });
      await g.cast(p, copy, { mode: { alt: 'free' } });
      break;
    }
    // (rules 41) ripple N (702.60a): reveal the top N; cards with the same name may be cast free; the rest go to the bottom
    case 'ripple41': {
      if (g.rules < 41) break;
      const seen = p.library.slice(-Math.min(e.n, p.library.length)).reverse();
      if (!seen.length) break;
      g.log(`${S}: ripple ${e.n} reveals ${seen.map(o => g.cn(o)).join(', ')}`, { kind: 'minor', rule: '702.60a' });
      const hits = [];
      for (const o of seen) {
        if (o.card.name !== src.card.name) continue;
        const yes = p.agent.human && p.agent.ui ? (await p.agent.ui.ask(`Ripple: cast <b>${esc(o.card.name)}</b> without paying its mana cost?`, { buttons: [{ label: 'Cast it', value: true, primary: true }, { label: 'No', value: false }] })).button === true : true;
        if (yes) hits.push(o);
      }
      for (const o of seen) if (!hits.includes(o) && o.zone === 'library') { p.library.splice(p.library.indexOf(o), 1); p.library.unshift(o); }
      for (const o of hits) if (o.zone === 'library') await g.cast(p, o, { mode: { alt: 'free' } });
      break;
    }
    // (rules 39, 702.174d-i) the gift: the chosen opponent gets it
    case 'gift39': {
      const q = src.gift39 ? g.players[src.gift39.to] : null;
      if (g.rules < 39 || !q || q.lost) break;
      const kind = src.fx.gift;
      g.log(`${g.pn(p)} gives ${g.pn(q)} a gift: ${esc(kind)}`, { kind: 'minor', rule: '702.174' });
      const sub = { ...ctx, targets: undefined, strict: false };
      if (kind === 'card') await g.runEffects(q, src, [{ k: 'draw', n: 1 }], sub);
      else if (kind === 'food') await g.runEffects(q, src, [{ k: 'artifactToken', kind: 'food', n: 1 }], sub);
      else if (kind === 'treasure') await g.runEffects(q, src, [{ k: 'treasure', n: 1 }], sub);
      else if (kind === 'extra turn') await g.runEffects(q, src, [{ k: 'extraTurn' }], sub);
      else if (kind === 'octopus') await g.runEffects(q, src, [{ k: 'token', n: 1, p: 8, t: 8, desc: 'blue octopus', kw: [] }], sub);
      else if (kind === 'tapped fish') { const made = await tokens14(g, q, [{ kind: 'creature', n: 1, spec: { k: 'token', n: 1, p: 1, t: 1, desc: 'blue fish', kw: [] } }], src); for (const m of made || []) m.tapped = true; }
      else g.noteUnread(src, `"gift ${kind}" isn't read, so the gift does nothing`);
      g.fire('giftGiven', { p: p.idx, o: src });
      break;
    }
    // (rules 37) graft (702.58a): if it still has a +1/+1 counter, its controller may move one onto the creature that entered
    case 'graft37': {
      const to = ctx.trig?.o;
      if (g.rules < 37 || src.zone !== 'battlefield' || src.counters <= 0 || to?.zone !== 'battlefield') break;
      const yes = p.agent.graftMove37Async ? await p.agent.graftMove37Async(g, p, src, to) : p.agent.graftMove37 ? p.agent.graftMove37(g, p, src, to) : false;
      if (!yes) break;
      src.counters--; to.counters += g.moreCounters(to, 1);
      g.log(`${S} moves a +1/+1 counter onto ${g.cn(to)} (graft)`, { kind: 'minor', rule: '702.58a' });
      break;
    }
    // (rules 37) increment (702.191a), an intervening if: still more mana than its power or toughness
    case 'increment37': {
      if (g.rules < 37 || src.zone !== 'battlefield' || !src.fx.type.creature || !(e.n > g.power(src) || e.n > g.toughness(src))) break;
      src.counters += g.moreCounters(src, 1);
      g.log(`${S}: increment, a +1/+1 counter (${e.n} mana spent)`, { kind: 'minor', rule: '702.191a' });
      break;
    }
    // (rules 37) fortify (702.67a): attach this Fortification to a land you control
    case 'fortify37': {
      if (src.zone !== 'battlefield') break;
      const lands = p.battlefield.filter(x => x.fx.type.land && x !== src.attachedTo && g.canTarget(p, x, src));
      const land = p.agent.human && p.agent.chooseCardsAsync ? (await p.agent.chooseCardsAsync(g, p, lands, 1, `<b>${esc(src.card.name)}</b>: fortify which land?`))?.[0] : [...lands].sort((a, b) => (b.fx.type.basic ? 0 : 1) - (a.fx.type.basic ? 0 : 1) || p.agent.value(g, b) - p.agent.value(g, a))[0];
      if (!land) break;
      src.attachedTo = land;
      g.log(`${S} fortifies ${g.cn(land)}`, { kind: 'minor', rule: '702.67a' });
      break;
    }
    // (rules 37) aura swap (702.65a): exchange this Aura with an Aura card in your hand; the new one is attached to the same object
    case 'auraSwap37': {
      const on = src.attachedTo;
      if (src.zone !== 'battlefield' || !on || on.zone !== 'battlefield') break;
      const auras = p.hand.filter(x => x.fx.type.enchantment && x.fx.subtypes.includes('aura'));
      const pick = p.agent.human && p.agent.chooseCardsAsync ? (await p.agent.chooseCardsAsync(g, p, auras, 1, `<b>${esc(src.card.name)}</b>: aura swap with which Aura card? (Done for none)`))?.[0]
        : auras.filter(x => p.agent.value(g, x) > p.agent.value(g, src)).sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a))[0];
      if (!pick) break;
      g.move(src, 'hand');
      g.move(pick, 'battlefield');
      pick.attachedTo = on;
      g.log(`${g.pn(p)} swaps ${g.cn(src)} for ${g.cn(pick)}, attached to ${g.cn(on)} (aura swap)`, { kind: 'minor', rule: '702.65a' });
      break;
    }
    case 'renown35': {
      // (rules 35, 702.112a) intervening if: only if it isn't renowned yet
      if (g.rules < 35 || src.zone !== 'battlefield' || src.renowned35) break;
      src.counters += g.moreCounters(src, e.n);
      src.renowned35 = true;
      g.log(`${S} becomes renowned: ${e.n} +1/+1 counter${e.n === 1 ? '' : 's'}`, { kind: 'minor', rule: '702.112a' });
      break;
    }
    case 'eternal66': {
      // (rules 66) "you may put it into its owner's library third from the top", if it is still where it went
      if (g.rules < 66 || src.zone !== e.from) break;
      const yes = p.agent.eternalAsync66 ? await p.agent.eternalAsync66(g, p, src) : src.owner === p.idx;
      if (!yes || src.zone !== e.from) break;
      g.move(src, 'library', { third: true });
      if (src.zone === 'library') g.log(`${g.cn(src)} is put into its owner's library third from the top`, { kind: 'minor', rule: '603.6c' });
      break;
    }
    case 'recover34': {
      // (rules 34, 702.59a) pay the recover cost to return the card to its owner's hand; otherwise it is exiled
      if (g.rules < 34 || src.zone !== 'graveyard') break;
      const cost = parseCost(src.fx.recover);
      const want = !!g.planPayment(p, cost, 0) && (p.agent.human && p.agent.confirmPayAsync ? await p.agent.confirmPayAsync(g, p, src, src.fx.recover, `return ${src.card.name} to your hand (recover)`) : true);
      const plan = want && src.zone === 'graveyard' && g.planPayment(p, cost, 0);
      if (plan) { g.commitPayment(p, plan); g.move(src, 'hand'); g.log(`${g.pn(p)} pays ${src.fx.recover} and returns ${g.cn(src)} to their hand (recover)`, { kind: 'minor', rule: '702.59a' }); }
      else if (src.zone === 'graveyard') { g.move(src, 'exile'); g.log(`${g.cn(src)} is exiled (recover not paid)`, { kind: 'minor', rule: '702.59a' }); }
      break;
    }
    case 'paradigmCast34': {
      // (rules 34, 702.192a) paradigm: a copy of the card in exile, cast without paying its mana cost if wanted
      if (g.rules < 34) break;
      const card = src.baseCard || src.card;
      const copy = g.mk(card, p, { token: true });
      copy.zone = 'copy';
      copy.spellCopy = true;
      const worth = copy.fx.spell.reduce((/** @type {number} */ s, /** @type {any} */ x) => s + p.agent.effectValue(g, p, copy, x, true), 0);
      const want = p.agent.human && p.agent.ui?.ask ? (await p.agent.ui.ask(`<b>${esc(card.name)}</b>: paradigm: cast a copy without paying its mana cost?`, { buttons: [{ label: 'Cast the copy', value: 'yes', primary: true }, { label: 'Not now', value: 'no' }] })).button === 'yes' : worth > 0;
      if (want) g.log(`${g.pn(p)} casts a copy of ${g.cn(copy)} (paradigm)`, { kind: 'minor', rule: '702.192a' });
      if (!want || !(await g.cast(p, copy, { mode: { alt: 'free' } }))) { if (copy.zone === 'copy') { copy.zone = 'gone'; g.objects.delete(copy.iid); } }
      break;
    }
    case 'castImprint': {
      // Isochron Scepter: copy the imprinted card and cast the copy without paying its mana cost
      if (g.rules < 7) break;
      const card = src.imprintedObj?.card;
      if (!card) { g.log(`${S} has nothing imprinted`, { kind: 'minor' }); break; }
      const copy = g.mk(card, p, { token: true });
      copy.zone = 'copy';
      copy.spellCopy = true;
      g.log(`${g.pn(p)} copies ${g.cn(copy)} (${S})`, { kind: 'minor', rule: '707.12' });
      await g.cast(p, copy, { mode: { alt: 'free' } });
      break;
    }
    case 'bounceOther': {
      // Temur Sabertooth: return another creature you control to its owner's hand
      if (g.rules < 7) break;
      const pool = p.battlefield.filter(o => o !== src && g.isA(o, e.what || 'creature'));
      const pick = p.agent.chooseCardsAsync ? (await g.pickCards(p, pool, 1, `${S}: return another creature you control to its owner's hand`))[0]
        : [...pool].sort((a, b) => (b.fx.etb.length ? 1 : 0) - (a.fx.etb.length ? 1 : 0) || (a.token ? 1 : 0) - (b.token ? 1 : 0) || (a.card.cmc || 0) - (b.card.cmc || 0))[0];
      if (pick) { g.move(pick, 'hand'); g.log(`${S} returns ${g.cn(pick)} to ${pick.token ? 'nowhere (a token)' : 'its owner\'s hand'}`, { kind: 'minor' }); }
      break;
    }
    case 'returnLowPower': {
      // Reveillark: up to two creature cards with power 2 or less from your graveyard to the battlefield
      const pool = p.graveyard.filter(o => o.fx.type.creature && o !== src && g.basePower(o.card) <= e.maxPower);
      const picks = await g.pickCards(p, pool, e.n, `${S}: return up to ${e.n} creature cards with power ${e.maxPower} or less`);
      for (const o of picks) { g.move(o, 'battlefield'); g.log(`${S} returns ${g.cn(o)} to the battlefield`, { kind: 'minor' }); g.trigger(o, 'etb'); }
      break;
    }
    case 'makeColor': {
      // Grand Architect: target artifact creature becomes blue until end of turn
      const pool = p.battlefield.filter(o => g.isA(o, e.what) && !g.colorsOf(o).includes(e.color));
      const o = tgt?.obj && pool.includes(tgt.obj) ? tgt.obj : [...pool].sort((a, b) => g.abilitiesOf(b).length - g.abilitiesOf(a).length)[0];
      if (o) { o.tempColor = { turn: g.turn, color: e.color, ...(g.rules >= 47 ? { ts: ++g.tsN } : {}) }; g.log(`${g.cn(o)} becomes ${{ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' }[e.color]} until end of turn (${S})`, { kind: 'minor' }); }
      break;
    }
    case 'evade': {
      const o = e.self ? src : tgt?.obj;
      if (o?.zone === 'battlefield') { o.tempKw = new Set([...(o.tempKw || []), 'unblockable']); g.log(`${g.cn(o)} can't be blocked this turn`, { kind: 'minor' }); }
      break;
    }
    // (Phase 2F-1, rules 27) "Those creatures gain vigilance until end of turn", "Untap it", "That token attacks this
    // combat if able", "Sacrifice that token at the beginning of the next end step", "Those permanents phase out": the
    // permanents the effect before this one created, returned, targeted or changed (ctx.them27), those still here
    case 'them27': {
      const objs = (ctx.them27 || []).filter((/** @type {any} */ o) => o.zone === 'battlefield');
      if (!objs.length) { g.log(`${S}: nothing for it to affect`, { kind: 'minor' }); break; }
      const who = objs.length === 1 ? g.cn(objs[0]) : `${objs.length} permanents`;
      for (const o of objs) {
        if (e.kw?.length) o.tempKw = new Set([...(o.tempKw || []), ...e.kw]);
        if (e.p || e.t) { o.tempP += e.p || 0; o.tempT += e.t || 0; }
        if (e.untap) g.untapObj(o);
        if (e.attack) o.mustAttack27 = g.turn;
        if (e.kwc) { (o.permKw ||= new Set()).add(e.kwc); markKeyword(o, e.kwc); }
        if (e.end) (g.endLater27 ||= []).push({ o, ts: o.ts, act: e.end, mine: e.mine ? p.idx : null });
      }
      const did = [e.untap && 'untaps', (e.p || e.t) && `+${e.p || 0}/+${e.t || 0}`, e.kw?.length && `gains ${e.kw.join(', ')}`, e.attack && 'attacks this combat if able', e.kwc && `gets ${/^[aeiou]/.test(e.kwc) ? 'an' : 'a'} ${e.kwc} counter`,
        e.end && `${{ sac: 'is sacrificed', exile: 'is exiled', hand: 'returns to its owner\'s hand' }[/** @type {'sac'|'exile'|'hand'} */ (e.end)]} at the beginning of ${e.mine ? `${g.pn(p)}'s` : 'the'} next end step`].filter(Boolean);
      if (did.length) g.log(`${who} (${S}): ${did.join(', ')}`, { kind: 'minor' });
      if (e.phase) for (const q of g.players) { const mine = objs.filter((/** @type {any} */ o) => o.controller === q.idx); if (mine.length) g.phaseOut(q, mine); }
      break;
    }
    // (Phase 2F-7, rules 27) "Choose a creature type." as a spell resolves (Distant Melody, Kindred Dominance, Pact of the
    // Serpent): a person picks from the types on the battlefield; the AI picks its own commonest creature type
    case 'chooseType27': {
      const types = [...new Set(g.alive().flatMap(q => q.battlefield).filter(o => o.fx.type.creature).flatMap(o => o.fx.subtypes))].sort();
      const asked = p.agent.chooseTypeAsync && types.length ? await p.agent.chooseTypeAsync(g, p, src, types) : null;
      const t = asked || g.bestType(p) || g.bestType(p, [...p.hand, ...p.library].filter(o => o.fx.type.creature)) || types[0] || 'human';
      src.chosenType = t;
      g.log(`${S}: ${g.pn(p)} chooses ${esc(t)}`, { kind: 'minor' });
      break;
    }
    // (rules 28) stun, shield and finality counters (122.1c, 122.1d, 122.1h) on a target, a creature of yours, each of
    // your creatures, or "it": what the effect before touched (the creature it returned, the target it tapped), else
    // this permanent. Kept with the other named kinds in o.named, where the engine's replacements read them.
    case 'kindCounter28': {
      const n = Math.max(0, X(e.n ?? 1));
      let objs = [];
      if (e.on === 'target') objs = tgt?.obj ? [tgt.obj] : [];
      else if (e.on === 'own') { const [c] = await g.pickCards(p, p.battlefield.filter(o => o.fx.type.creature), 1, `${S}: choose a creature you control to get a ${e.kind} counter`); objs = c ? [c] : []; }
      else if (e.on === 'each' || e.on === 'each other') objs = p.battlefield.filter(o => o.fx.type.creature && (e.on === 'each' || o !== src));
      else objs = ctx.them27?.length ? ctx.them27 : src.zone === 'battlefield' ? [src] : [];
      for (const o of objs) {
        if (o.zone !== 'battlefield' || !n) continue;
        // (rules 30) doublers on every kind
        const k = g.rules >= 30 ? g.moreCounters(o, n, e.kind) : n;
        // ("return it to the battlefield tapped with two stun counters on it": it entered tapped)
        if (e.tap) o.tapped = true;
        (o.named ||= {})[e.kind] = (o.named[e.kind] || 0) + k;
        touch27(g, o);
        g.log(`${g.cn(o)} gets ${k === 1 ? 'a' : k} ${e.kind} counter${k === 1 ? '' : 's'} (${S})`, { kind: 'minor', rule: { stun: '122.1d', shield: '122.1c', finality: '122.1h' }[e.kind] });
      }
      break;
    }
    // (rules 32, 701.53a) Incubate N: an Incubator artifact token with N +1/+1 counters
    case 'incubate32': {
      const n = Math.max(0, X(e.n));
      const t = g.createArtifactToken(p, 'incubator', src);
      if (n) t.counters += g.moreCounters(t, n);
      touch27(g, t);
      g.log(`${g.pn(p)} incubates ${n}: an Incubator token with ${t.counters} +1/+1 counter${t.counters === 1 ? '' : 's'}`, { kind: 'minor', rule: '701.53a' });
      break;
    }
    // (rules 32) The Incubator transforms: a 0/0 Phyrexian artifact creature that keeps its counters (not a new object)
    case 'incubatorFlip32': {
      if (src.zone !== 'battlefield' || src.card.name !== 'Incubator') break;
      const card = { ...src.card, name: 'Phyrexian Token', frontName: 'Phyrexian Token', typeLine: 'Token Artifact Creature — Phyrexian', text: '', fullText: '', power: '0', toughness: '0' };
      card.fx = tokenFx(card);
      src.card = card; src.fx = card.fx;
      g.log(`The Incubator transforms into a ${g.power(src)}/${g.toughness(src)} Phyrexian artifact creature`, { kind: 'minor', rule: '701.53b' });
      break;
    }
    // (rules 31) prevention shields: Surge of Salvation's colors, Take the Bait's combat damage, Eiganjo Castle's next N
    case 'preventColors31': {
      const names = e.colors.map(c => ({ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' })[c]).join(' and/or ');
      p.preventColors31 = { turn: g.turn, colors: e.colors, label: `${S}: damage from ${names} sources` };
      g.log(`${S}: damage that ${names} sources would deal to ${g.pn(p)}'s creatures is prevented this turn`, { kind: 'minor', rule: '615.1' });
      break;
    }
    case 'preventCombat31':
      p.preventCombat31 = { turn: g.turn, pw: !!e.pw };
      g.log(`${S}: combat damage to ${g.pn(p)}${e.pw ? ' and their planeswalkers' : ''} is prevented this turn`, { kind: 'minor', rule: '615.1' });
      break;
    case 'preventNext31': {
      const o = tgt?.obj;
      if (o?.zone === 'battlefield') {
        const n = X(e.n);
        o.preventNext31 = { turn: g.turn, n: (o.preventNext31?.turn === g.turn ? o.preventNext31.n : 0) + n };
        g.log(`${S}: the next ${o.preventNext31.n} damage to ${g.cn(o)} this turn is prevented`, { kind: 'minor', rule: '615.7' });
      }
      break;
    }
    case 'kwCounter': {
      if (e.all) { for (const c of p.battlefield) if (c.fx.type.creature) { (c.permKw ||= new Set()).add(e.kw); markKeyword(c, e.kw); } g.log(`${S}: ${g.pn(p)}'s creatures get ${e.kw} counters`, { kind: 'minor', rule: '122.1b' }); break; }
      const o = e.self ? src : tgt?.obj;
      if (o?.zone === 'battlefield') {
        (o.permKw ||= new Set()).add(e.kw);
        // (Gift of the Viper: a +1/+1 counter and more keyword counters too)
        for (const k of e.also || []) o.permKw.add(k);
        markKeyword(o, e.kw, ...(e.also || []));
        if (e.plus) o.counters += g.moreCounters(o, e.plus);
        g.log(`${g.cn(o)} gets ${/^[aeiou]/.test(e.kw) ? 'an' : 'a'} ${e.kw} counter${e.also?.length || e.plus ? ' and more' : ''}`, { kind: 'minor', rule: '122.1b' });
      }
      break;
    }
    case 'topLandOrHand': {
      const top = p.library[p.library.length - 1];
      if (!top) break;
      g.move(top, top.fx.type.land ? 'battlefield' : 'hand');
      g.log(`${g.pn(p)} reveals ${g.cn(top)}: ${top.fx.type.land ? 'onto the battlefield' : 'into their hand'}`, { kind: 'minor' });
      break;
    }
    case 'animate': {
      if (src.zone !== 'battlefield') break;
      src.animPT = { p: X(e.p), t: X(e.t), turn: g.turn, ts: ++g.tsN };
      if (!src.fx.type.creature) { src.crewed = true; src.fx = { ...src.card.fx, type: { ...src.card.fx.type, creature: true } }; }
      if (e.kw.length) src.tempKw = new Set([...(src.tempKw || []), ...e.kw]);
      g.log(`${S} becomes a ${e.p}/${e.t} creature until end of turn`, { kind: 'minor' });
      break;
    }
    case 'manifest': g.manifest(p, e, ctx); break;
    case 'siegeCast': {
      // A defeated Siege: exile it, then its controller may cast it transformed without paying its mana cost (310.11b)
      if (src.zone !== 'graveyard') break;
      g.move(src, 'exile');
      g.useFace(src, src.card.backCard);
      const ok = await g.cast(p, src, { mode: { alt: 'free' } });
      if (!ok && src.zone === 'exile') g.mainFace(src);
      break;
    }
    case 'tuck': {
      // (its owner chooses top or bottom: the top, to draw it again)
      const o = tgt?.obj;
      if (!o || o.zone !== 'battlefield') break;
      g.log(`${S} puts ${g.cn(o)} on top of its owner's library`, { kind: 'removal' });
      g.move(o, 'library');
      break;
    }
    case 'suspect': if (src.zone === 'battlefield') { src.suspected = true; g.log(`${S} is suspected (menace, can't block)`, { kind: 'minor', rule: '701.60a' }); } break;
    case 'scrollRack': {
      // (the weakest cards in hand, up to three, go on top; that many come off the top first)
      const worst = [...p.hand].map(o => ({ o, v: p.agent.value(g, o) + p.agent.pieceWorth(g, p, o) * 2 + (o.fx.type.land && p.battlefield.filter(x => x.fx.type.land).length < 5 ? 3 : 0) }))
        .filter(x => x.v < 3).sort((a, b) => a.v - b.v).slice(0, Math.min(3, p.library.length)).map(x => x.o);
      if (!worst.length) { g.log(`${S}: ${g.pn(p)} keeps their hand`, { kind: 'minor' }); break; }
      for (const o of worst) g.move(o, 'exile');
      const got = p.library.splice(-worst.length).reverse();
      for (const o of got) { o.zone = 'hand'; p.hand.push(o); }
      for (const o of worst) g.move(o, 'library');
      g.log(`${S}: ${g.pn(p)} swaps ${worst.length} card${worst.length === 1 ? '' : 's'} in hand for the top of their library`, { kind: 'minor' });
      break;
    }
    case 'venture': if (g.rules >= 5) await g.venture(p); break;
    case 'initiative': if (g.rules >= 5) await g.takeInitiative(p); break;
    case 'madnessCast': {
      // (cast it now for its madness cost, or it goes to the graveyard)
      const o = src;
      if (!o.madnessPending || o.zone !== 'exile') break;
      o.madnessPending = false;
      const can = !p.lost && !!g.planPayment(p, parseCost(o.fx.madness), 0);
      const want = can && (p.agent.wantsMadnessAsync ? await p.agent.wantsMadnessAsync(g, p, o) : p.agent.wantsMadness ? p.agent.wantsMadness(g, p, o) : true);
      if (!want || !(await g.cast(p, o, { mode: { alt: 'madness' } }))) {
        if (o.zone === 'exile') { g.move(o, 'graveyard'); g.log(`${g.cn(o)} goes to the graveyard (madness not used)`, { kind: 'minor' }); }
      }
      break;
    }
    case 'attachSelf': {
      // (Phase 2D-1, rules 25) "attach it to target legendary creature you control" (Mithril Coat, Mjölnir): only a creature
      // the words allow; with none, the Equipment stays unattached
      const o = ctx.made?.zone === 'battlefield' ? ctx.made : p.agent.bestOwn(g, p, x => x.fx.type.creature && x !== src && (g.rules < 25 || !e.tr25 || (targetFits(g, p, e, x, src) && g.canTarget(p, x, src))));
      if (o && src.zone === 'battlefield') { src.attachedTo = o; g.log(`${S} is attached to ${g.cn(o)}`, { kind: 'minor' }); }
      break;
    }
    case 'loseThat': {
      const q = g.thatPlayer(p, ctx);
      if (q) { const n = X(e.n); q.life -= n; g.emit('life', { p: q.idx, d: -n }); g.log(`${S}: ${g.pn(q)} loses ${n} life`); }
      break;
    }
    case 'poison': {
      const who = e.who === 'that player' ? [g.thatPlayer(p, ctx)].filter(Boolean) : e.who.startsWith('target') ? (tgt?.player != null ? [g.players[tgt.player]] : []) : e.who === 'each player' ? g.alive() : g.opponents(p);
      for (const q of who) q.poison += g.rules >= 30 ? morePlayerCounters(g, q, X(e.n), 'poison') : X(e.n);
      if (who.length) g.log(`${S}: ${who.map(q => `${g.pn(q)} (${q.poison}/10)`).join(', ')} get${who.length === 1 ? 's' : ''} ${X(e.n)} poison`, { kind: 'damage', rule: '122.1f' });
      break;
    }
    // Pacts: free now, paid for at the next upkeep, or the game is lost (Pact of Negation)
    case 'pact':
      (p.pacts ||= []).push({ cost: e.cost, from: g.turn, name: src.card.name });
      g.log(`${g.pn(p)} must pay ${esc(e.cost)} at their next upkeep or lose the game (${S})`, { kind: 'minor' });
      break;
    case 'bounceOwn': {
      // Karoo lands and their kin: return the least useful one (a tapped land first)
      const pool = p.battlefield.filter(o => g.isA(o, e.what.replace('nonland permanent', 'nonland')));
      let c = pool.sort((a, b) => (b.tapped ? 1 : 0) - (a.tapped ? 1 : 0) || p.agent.value(g, a) - p.agent.value(g, b))[0];
      // (rules 57, S2-2) the player chooses: a person is asked; the AI keeps the land that just entered (a Karoo enters
      // tapped, so "a tapped one first" always sent it back) and returns another, a tapped one first, else its least
      // useful one. Before, the tapped Karoo itself went back every time.
      if (g.rules >= 57 && pool.length) {
        const others = pool.filter(o => o !== src);
        c = (others.length ? others : pool).sort((a, b) => (b.tapped ? 1 : 0) - (a.tapped ? 1 : 0) || p.agent.value(g, a) - p.agent.value(g, b) || a.iid - b.iid)[0];
        if (p.agent.human && !g.sim && pool.length > 1) { const [x] = await g.pickCards(p, pool, 1, `${S}: choose a ${e.what} you control to return to its owner's hand`); if (x && pool.includes(x)) c = x; }
      }
      if (c) { g.move(c, 'hand'); g.log(`${g.pn(p)} returns ${g.cn(c)} to their hand (${S})`, { kind: 'minor' }); }
      break;
    }
    case 'extraLand':
      p.extraLand = { turn: g.turn, n: (p.extraLand?.turn === g.turn ? p.extraLand.n : 0) + (e.n || 1) };
      g.log(`${g.pn(p)} may play an additional land this turn (${S})`, { kind: 'minor' });
      break;
    case 'pumpSelf':
      if (src.zone === 'battlefield') {
        src.tempP += X(e.p); src.tempT += X(e.t);
        if (e.kw.length) src.tempKw = new Set([...(src.tempKw || []), ...e.kw]);
        g.log(`${S} gets ${X(e.p) || X(e.t) ? `+${X(e.p)}/+${X(e.t)}` : ''}${e.kw.length ? ` ${e.kw.join(', ')}` : ''} until end of turn`, { kind: 'minor' });
      }
      break;
    case 'loseAll': {
      const n = X(e.n);
      for (const q of g.alive()) { q.life -= n; g.emit('life', { p: q.idx, d: -n }); }
      g.log(`${S}: each player loses ${n} life`);
      break;
    }
    case 'loseSelf': {
      // (rules 61, Sprint 6) "~ deals 1 damage to you" (City of Brass) is damage from the source: prevention, "whenever
      // you're dealt damage" and the rest see it (120.3); before, life loss
      if (e.dmg61 && g.rules >= 61) { const n = X(e.n); if (n > 0) { g.damagePlayer(p, n, src, false); g.log(`${S} deals ${n} damage to ${g.pn(p)}`, { kind: 'minor' }); } break; }
      const n = X(e.n); p.life -= n; g.emit('life', { p: p.idx, d: -n }); g.log(`${g.pn(p)} loses ${n} life (${S})`, { kind: 'minor' }); break; }
    case 'monarch': g.setMonarch(p, S); break;
    case 'fromHand': {
      const pool = p.hand.filter(o => o !== src && (e.what === 'land' ? o.fx.type.land : e.what === 'nonland permanent' ? o.fx.type.permanent && !o.fx.type.land : g.isA(o, e.what) && o.fx.type.permanent) && (!e.tribes || e.tribes.some(t => g.isA(o, t.replace(/s$/, '')))));
      // (Ghalta, Stampede Tyrant: any number of them)
      const picked = await g.pickCards(p, pool, Math.min(e.n || 1, pool.length), `${S}: choose ${e.n > 1 ? 'any number of cards' : `a ${e.what}`} to put onto the battlefield`);
      for (const c of picked) {
        g.move(c, 'battlefield');
        // Kaalia of the Vast: tapped and attacking alongside her
        if ((e.attacking || (e.attacking27 && g.rules >= 27)) && src.attacking != null) Object.assign(c, { tapped: true, attacking: src.attacking, blockedBy: [], blocked: false });
        g.log(`${g.pn(p)} puts ${g.cn(c)} onto the battlefield from their hand${c.attacking != null && (e.attacking || e.attacking27) ? ' tapped and attacking' : ''}`, { kind: 'minor' });
        g.trigger(c, 'etb');
      }
      break;
    }
    case 'reshuffle': {
      const n = p.graveyard.length;
      for (const o of [...p.graveyard]) { g.move(o, 'library'); }
      shuffle(p.library, g.rand);
      g.log(`${g.pn(p)} shuffles ${n} card${n === 1 ? '' : 's'} from their graveyard into their library`, { kind: 'minor' });
      break;
    }
    case 'exileGy': {
      if (e.all) {
        let n = 0;
        const gone = [];
        for (const q of g.opponents(p)) for (const o of [...q.graveyard]) { g.move(o, 'exile'); n++; gone.push(o); }
        // (Phase 2D-5, rules 25) "You may cast spells from among those cards this turn … At the beginning of the next end
        // step, if any of those cards remain exiled, return them to their owners' graveyards" (Mnemonic Betrayal)
        if (g.rules >= 25 && e.castFrom25) for (const o of gone) if (o.zone === 'exile') o.mayPlay = { p: p.idx, until: g.turn, castOnly: true, ...(g.rules >= 26 && e.anyMana26 ? { anyMana: true } : {}) };
        if (g.rules >= 25 && e.returnEnd25) (g.endReturn25 ||= []).push(...gone);
        g.log(`${S} exiles ${n} card${n === 1 ? '' : 's'} from the opponents' graveyards`, { kind: 'removal' });
      } else {
        const c = p.agent.pickBest(g, g.opponents(p).flatMap(q => q.graveyard));
        if (c) { g.move(c, 'exile'); g.log(`${S} exiles ${g.cn(c)} from a graveyard`, { kind: 'removal' }); }
      }
      break;
    }
    case 'massReanimate': {
      // ("artifact or enchantment", "legendary permanent", "creature … with mana value 2 or less")
      // (Bloodline Bidding: only the creature type that returns the most)
      // (Patriarch's Bidding: each player picks the type that returns the most for them)
      const pool = (e.all ? g.alive() : [p]).flatMap(q => { const bt = e.bestType ? g.bestType(q, q.graveyard.filter(o => o.fx.type.creature)) : null; return q.graveyard.filter(o => g.spellIs(o, e.what) && o.fx.type.permanent && (e.maxMv == null || (o.card.cmc || 0) <= e.maxMv) && (!e.bestType || (bt && g.isA(o, bt)))); });
      // (item 205, rules 17: they enter together and see each other enter)
      g.together(() => { for (const o of pool) { g.move(o, 'battlefield', { under: e.all && !e.mine ? o.owner : p.idx, tapped: !!e.tapped }); g.trigger(o, 'etb'); } });
      g.log(`${S} returns ${pool.length} card${pool.length === 1 ? '' : 's'} to the battlefield`, { kind: 'removal' });
      break;
    }
    case 'germ': {
      if (src.zone !== 'battlefield') break;
      const t = g.createToken(p, { p: e.p, t: e.t, desc: e.desc, kw: [] }, src);
      src.attachedTo = t;
      g.log(`${S} creates a ${e.p}/${e.t} ${esc(t.card.name)} and is attached to it`, { kind: 'minor', rule: '702.92a' });
      break;
    }
    case 'modular': {
      const n = src.lastCounters || 0;
      const o = n > 0 && p.agent.bestOwn(g, p, x => x.fx.type.artifact && x.fx.type.creature && x !== src);
      if (o) { o.counters += n; g.log(`${S}'s ${n} +1/+1 counters move to ${g.cn(o)} (modular)`, { kind: 'minor', rule: '702.43a' }); }
      break;
    }
    case 'returnSelf':
      if (src.zone === 'graveyard') {
        // (Phase 2F-5, rules 27) the Enduring cycle: it returns as an enchantment, not a creature (set before it enters, so
        // "a creature enters" abilities don't see one; zones.js move puts the card back when it leaves)
        if (e.ench27 && g.rules >= 27) { src.notCreature27 = true; src.fx = { ...src.card.fx, type: { ...src.card.fx.type, creature: false } }; }
        g.move(src, 'battlefield', { under: src.owner });
        if (src.notCreature27 && src.zone !== 'battlefield') { src.notCreature27 = false; src.fx = src.card.fx; }
        if (src.notCreature27) g.log(`${S} returns as an enchantment, not a creature`, { kind: 'minor' });
        // (Phase 2E-4, rules 26: "return it to the battlefield tapped")
        if (e.tapped26 && g.rules >= 26) src.tapped = true;
        src.counters += e.counters;
        if (e.counters < 0) src.hadMinus = true;
        if (e.counters || g.rules < 27) g.log(`${S} returns to the battlefield with a ${e.counters > 0 ? '+1/+1' : '-1/-1'} counter`, { kind: 'minor', rule: e.counters > 0 ? '702.93a' : '702.79a' });
        else g.log(`${S} returns to the battlefield`, { kind: 'minor' });
        g.trigger(src, 'etb');
      }
      break;
    // ---- 1.6.0 second batch
    case 'wheel': {
      const sizes = g.alive().map(q => q.hand.length);
      const n = e.n === 'most' ? Math.max(0, ...sizes) : e.n;
      for (const q of g.alive()) g.discard(q, [...q.hand], null);
      for (const q of g.alive()) g.draw(q, n, true);
      g.log(`${S}: each player discards their hand and draws ${n}`, { kind: 'removal' });
      break;
    }
    case 'commanderToHand': {
      const c = p.command[0];
      if (c) { g.move(c, 'hand', { stay: true }); g.log(`${g.pn(p)} puts ${g.cn(c)} into their hand from the command zone`, { kind: 'minor' }); }
      break;
    }
    case 'stripProt':
      for (const q of g.opponents(p)) for (const o of q.battlefield) o.stripped = { turn: g.turn, kws: e.kws };
      g.log(`${S}: opponents' permanents lose ${e.kws.join(' and ')} this turn`, { kind: 'minor' });
      break;
    case 'livingDeath': {
      const back = new Map();
      for (const q of g.alive()) { const cs = q.graveyard.filter(o => o.fx.type.creature); for (const o of cs) g.move(o, 'exile'); back.set(q, cs); }
      // (item 205, rules 17: the creatures are sacrificed together, and the cards enter together)
      g.together(() => { for (const q of g.alive()) for (const o of q.battlefield.filter(x => x.fx.type.creature)) g.sacrifice(q, o); });
      g.together(() => { for (const [q, cs] of back) for (const o of cs) { if (o.zone !== 'exile') continue; g.move(o, 'battlefield', { under: q.idx }); g.trigger(o, 'etb'); } });
      g.log(`${S}: every creature is swapped with the creature cards in the graveyards`, { kind: 'removal' });
      break;
    }
    case 'ignition': {
      // (Phase 2E-1, rules 26: the creature the caster targeted; before, the engine picked one)
      const mine = g.rules >= 26 ? (tgt?.obj?.zone === 'battlefield' && tgt.obj.controller === p.idx ? tgt.obj : null) : g.bestOwnCreature(p);
      if (!mine) break;
      const n = Math.max(0, g.power(mine));
      for (const q of g.alive()) for (const o of [...q.battlefield]) if (o.fx.type.creature && o !== mine) g.damageObj(o, n, mine);
      for (const q of g.opponents(p)) g.damagePlayer(q, n, mine, false);
      g.log(`${g.cn(mine)} deals ${n} damage to each other creature and each opponent (${S})`, { kind: 'removal' });
      break;
    }
    case 'exileTrigCard': {
      const o = ctx.trig?.o;
      if (o?.zone === 'graveyard') g.move(o, 'exile');
      // (Phase 2D-5, rules 25) "If you do, you may play that card this turn" (Containment Construct)
      if (e.play25 && g.rules >= 25 && o?.zone === 'exile') { o.mayPlay = { p: p.idx, until: g.turn }; g.log(`${g.pn(p)} may play ${g.cn(o)} this turn (${S})`, { kind: 'minor' }); }
      break;
    }
    case 'peek': g.log(`${g.pn(p)} looks at an opponent's hand (${S})`, { kind: 'minor' }); break;
    case 'copyAllTokens': {
      const toks = p.battlefield.filter(o => o.token);
      for (const t of toks) { const c = g.createCopy(p, t, false); g.trigger(c, 'etb'); }
      g.log(`${S}: ${g.pn(p)} copies ${toks.length} token${toks.length === 1 ? '' : 's'}`, { kind: 'minor' });
      break;
    }
    case 'maze': {
      // Maze of Ith: the biggest creature attacking us is untapped and deals no combat damage; Reconnaissance saves our own
      const o = e.own ? p.battlefield.filter(x => x.attacking != null && x.damage > 0).sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a))[0]
        : g.opponents(p).flatMap(q => q.battlefield.filter(x => x.attacking === p.idx)).sort((a, b) => g.power(b) - g.power(a))[0];
      if (o) { Object.assign(o, { attacking: null, blocked: false, blockedBy: [], tapped: false }); g.log(`${S} takes ${g.cn(o)} out of combat`, { kind: 'removal' }); }
      break;
    }
    case 'attachTrig': {
      const eq = ctx.trig?.o || src;
      const c = g.bestOwnCreature(p);
      if (eq?.zone === 'battlefield' && c) { eq.attachedTo = c; g.log(`${g.cn(eq)} is attached to ${g.cn(c)}`, { kind: 'minor' }); }
      break;
    }
    case 'oppToken': {
      const q = [...g.opponents(p)].sort((a, b) => p.agent.threat(g, p, a) - p.agent.threat(g, p, b))[0];
      if (q) { for (let k = 0; k < X(e.n); k++) g.createToken(q, { p: e.p, t: e.t, desc: e.desc, kw: [] }, src); g.log(`${g.pn(q)} creates ${X(e.n)} ${e.p}/${e.t} token${X(e.n) === 1 ? '' : 's'} (${S})`, { kind: 'minor' }); }
      break;
    }
    case 'tempLandBoost': p.tempBoost = { turn: g.turn, what: e.what, sym: e.sym }; g.log(`${S}: ${g.pn(p)}'s ${e.what}s make an extra {${e.sym}} this turn`, { kind: 'minor' }); break;
    case 'sacUnless': {
      const land = p.battlefield.filter(o => o !== src && g.isA(o, e.what)).sort((a, b) => p.agent.value(g, a) - p.agent.value(g, b))[0];
      if (land && p.agent.value(g, src) > p.agent.value(g, land)) g.sacrifice(p, land, ` to keep ${S}`);
      else if (src.zone === 'battlefield') g.sacrifice(p, src);
      break;
    }
    case 'untapAttached': if (src.attachedTo?.zone === 'battlefield') { g.untapObj(src.attachedTo); if (!src.attachedTo.tapped) g.log(`${S} untaps ${g.cn(src.attachedTo)}`, { kind: 'minor' }); } break;
    case 'insurrection': {
      const objs = g.opponents(p).flatMap(q => q.battlefield.filter(o => o.fx.type.creature).map(o => ({ o, q })));
      for (const { o, q } of objs) {
        q.battlefield.splice(q.battlefield.indexOf(o), 1); o.controller = p.idx; p.battlefield.push(o);
        g.leaveCombat66(o);
        if (g.rules >= 47) g.ctlAdd47(o, p.idx, 'eot');
        Object.assign(o, { tapped: false, sick: false, tempKw: new Set([...(o.tempKw || []), 'haste']) });
        g.tempSteals.push({ o, back: q.idx });
      }
      for (const o of p.battlefield) if (o.fx.type.creature) g.untapObj(o);
      g.log(`${S}: ${g.pn(p)} untaps every creature and takes ${objs.length} until end of turn`, { kind: 'removal' });
      break;
    }
    case 'cantLoseTurn': p.cantLoseTurn = g.turn; g.log(`${g.pn(p)} can't lose the game this turn (${S})`, { kind: 'minor' }); break;
    case 'sweepThat': {
      const q = g.thatPlayer(p, ctx);
      const n = X(e.n);
      if (q) { for (const o of [...q.battlefield]) if (o.fx.type.creature) g.damageObj(o, n, src); g.log(`${S} deals ${n} damage to each creature ${g.pn(q)} controls`, { kind: 'removal' }); }
      break;
    }
    case 'allIsDust':
      for (const q of g.alive()) for (const o of [...q.battlefield]) if ((o.card.colors || []).length) g.sacrifice(q, o);
      g.log(`${S}: every colored permanent is sacrificed`, { kind: 'removal' });
      break;
    // ---- 1.6.0 effects
    case 'wipeOpp': {
      const objs = g.opponents(p).flatMap(q => q.battlefield.filter(o => g.isA(o, (e.what || 'creature').replace(/ or .*/, ''))));
      for (const o of objs) {
        if (e.mode === 'bounce') g.move(o, 'hand');
        else if (e.mode === 'damage') g.damageObj(o, X(e.n), src);
        else if (e.mode === 'exile') g.move(o, 'exile');
        else g.destroy(o, g.rules >= 9 && (!!e.noRegen9 || (g.rules >= 25 && !!e.noRegen25)));
      }
      g.log(`${S} (overloaded) hits ${objs.length} of the opponents' ${e.what || 'creature'}s`, { kind: 'removal', rule: '702.96a' });
      break;
    }
    case 'doublePT': {
      // (Thrakkus: each Dragon's power; Two-Handed Axe: the attacking creature; Tifa: itself)
      const objs = e.all ? p.battlefield.filter(o => o.fx.type.creature && (!e.what || g.isA(o, e.what))) : e.trig ? [ctx.trig?.o].filter(o => o?.zone === 'battlefield') : e.self ? [src].filter(o => o.zone === 'battlefield') : tgt?.obj ? [tgt.obj] : [];
      for (const o of objs) {
        const pw = Math.max(0, g.power(o)), tg = Math.max(0, g.toughness(o)); o.tempP += pw; if (e.all && !e.powerOnly) o.tempT += tg; if (e.haste) o.tempKw = new Set([...(o.tempKw || []), 'haste']);
        // (rules 62, Sprint 7) Xenagos's "+X/+X, where X is that creature's power"; "double its power and toughness"; Legion
        // Leadership's "and it gains first strike"
        if (g.rules >= 62 && !e.all) { if (e.plusX62) o.tempT += pw; else if (e.pt62) o.tempT += tg; if (e.kw62?.length) o.tempKw = new Set([...(o.tempKw || []), ...e.kw62]); }
      }
      if (objs.length) g.log(`${S} doubles the power${e.all ? ' and toughness' : ''} of ${objs.length === 1 ? g.cn(objs[0]) : `${objs.length} creatures`}`, { kind: 'minor' });
      break;
    }
    case 'pumpTrig': case 'pumpAttached': {
      // (rules 61, Sprint 6) with no trigger (a spell or an activated ability: "Put a +1/+1 counter on target creature you
      // control. It gains hexproof until end of turn", Snakeskin Veil), "it" is the one permanent the effect before this
      // one targeted or changed (ctx.them27); before, nothing happened
      const them61 = g.rules >= 61 && e.k === 'pumpTrig' && !ctx.trig?.o ? (ctx.them27 || []).filter((/** @type {any} */ x) => x.zone === 'battlefield') : [];
      const o = e.k === 'pumpAttached' ? src.attachedTo : ctx.trig?.o || (them61.length === 1 ? them61[0] : null);
      if (!o || o.zone !== 'battlefield') break;
      o.tempP += X(e.p); o.tempT += X(e.t);
      if (e.kw.length) o.tempKw = new Set([...(o.tempKw || []), ...e.kw]);
      g.log(`${g.cn(o)} gets ${X(e.p) || X(e.t) ? `+${X(e.p)}/+${X(e.t)}` : ''}${e.kw.length ? ` ${e.kw.join(', ')}` : ''} until end of turn (${S})`, { kind: 'minor' });
      break;
    }
    case 'copyTrig': {
      const o = ctx.trig?.o;
      if (!o) break;
      g.log(`${g.pn(p)} copies ${g.cn(o)} (${S})`, { kind: 'cast', p: p.idx, rule: '707.10' });
      if (o.fx.type.permanent) { const c = g.createCopy(p, o, false); g.trigger(c, 'etb'); }
      else {
        // (rules 60, coverage-auditor) a copy from "copy that spell" triggers magecraft too (Double Vision, Thousand-Year Storm)
        if (g.rules >= 60) C51.magecraftCopy60(g, p, o);
        await g.runEffects(p, o, o.fx.spell.filter(x => x.k !== 'copySpell' && x.k !== 'counter'), { x: 0 });
      }
      break;
    }
    // ---- (rules 13, Phase 2E) Teferi's Protection, Arcane Denial
    case 'lifeLock':
      if (g.rules < 13) break;
      p.lifeLock = true;
      g.log(`${g.pn(p)}'s life total can't change until their next turn (${S})`, { kind: 'minor', rule: '119.7' });
      break;
    case 'phaseOut':
      if (g.rules < 13) break;
      g.phaseOut(p, [...p.battlefield]);
      break;
    case 'laterDraw':
      if (g.rules < 13) break;
      g.addLater(p, src, 'upkeep', [{ k: 'draw', n: e.n }], `${p.name} draws ${e.n === 1 ? 'a card' : `${e.n} cards`}`);
      break;
    case 'drawUpTo': {
      // "may draw up to N cards": the drawing player chooses how many
      const q = g.players[e.who ?? p.idx];
      if (!q || q.lost) break;
      const max = Math.max(0, e.n);
      const want = q.agent.drawUpToAsync ? await q.agent.drawUpToAsync(g, q, src, max) : q.agent.drawUpTo ? q.agent.drawUpTo(g, q, src, max) : max;
      const n = Math.max(0, Math.min(max, Math.floor(+want || 0)));
      g.log(`${g.pn(q)} draws ${n} of up to ${max} card${max === 1 ? '' : 's'} (${S})`, { kind: 'minor' });
      if (n) g.draw(q, n);
      break;
    }
    case 'shieldSelf':
      p.shield = g.turn + g.alive().length - 1;
      g.log(`${g.pn(p)} gains protection from everything until their next turn (${S})`, { kind: 'removal' });
      break;
    case 'ring': {
      p.ring = Math.min(4, (p.ring || 0) + 1);
      const bearer = g.bestOwnCreature(p);
      if (bearer) { p.ringBearer = bearer.iid; bearer.permKw = new Set([...(bearer.permKw || []), ...(p.ring >= 1 ? ['unblockable-bigger'] : [])]); }
      g.log(`The Ring tempts ${g.pn(p)}${bearer ? `: ${g.cn(bearer)} is the Ring-bearer` : ''} (${p.ring}/4)`, { kind: 'minor', rule: '701.54a' });
      g.fire('ring', { p: p.idx });
      break;
    }
    case 'playerCounter': {
      // (rules 29) "each player / each opponent / target player gets N rad counters" (Nuclear Fallout)
      if (e.who29) {
        const who = e.who29 === 'each player' ? g.alive() : e.who29 === 'each opponent' ? g.opponents(p) : tgt?.player != null ? [g.players[tgt.player]].filter(q => !q.lost) : [];
        const n0 = X(e.n);
        for (const q of who) { const n = morePlayerCounters(g, q, n0, e.kind); q[e.kind] = (q[e.kind] || 0) + n; g.log(`${g.pn(q)} gets ${n} ${e.kind} counter${n === 1 ? '' : 's'} (${q[e.kind]}, ${S})`, { kind: 'minor', rule: e.kind === 'rad' ? '122.1i' : undefined }); }
        break;
      }
      // (rules 30: Winding Constrictor's "you get that many plus one" and Vorinclex go through morePlayerCounters)
      const n = g.rules >= 30 ? morePlayerCounters(g, p, X(e.n), e.kind) : X(e.n) + (p.battlefield.some(s => s.fx.playerCounterPlus) ? 1 : 0);
      p[e.kind] = (p[e.kind] || 0) + n;
      g.log(`${g.pn(p)} gets ${n} ${e.kind} counter${n === 1 ? '' : 's'} (${p[e.kind]})`, { kind: 'minor' });
      break;
    }
    case 'shieldSpells': if (g.rules >= 5) { p.shieldTurn = g.turn; g.log(`${g.pn(p)}'s spells can't be countered this turn`, { kind: 'minor' }); } break;
    case 'uncounterNext': p.uncounterTurn = g.turn; p.uncounterWhat62 = g.rules >= 62 ? e.what62 || null : null; g.log(`${g.pn(p)}'s next spell this turn can't be countered`, { kind: 'minor' }); break;
    case 'bottomSelf':
      if (src.zone === 'graveyard' || src.zone === 'battlefield') { g.move(src, 'library', { bottom: true }); g.log(`${S} goes to the bottom of its owner's library`, { kind: 'minor' }); }
      break;
    case 'returnTrig': {
      const o = ctx.trig?.o;
      // (rules 62, Sprint 7) Kaya's Ghostform: "dies or is put into exile" (zones.js: trig.exile62)
      if (o && (o.zone === 'graveyard' || (g.rules >= 62 && ctx.trig?.exile62 && o.zone === 'exile'))) {
        g.move(o, 'battlefield', { under: e.kw ? o.owner : p.idx });
        // Luminous Broodmoth: it comes back with a flying counter
        if (e.kw) { o.permKw = new Set([...(o.permKw || []), e.kw]); markKeyword(o, e.kw); }
        g.log(`${S} returns ${g.cn(o)} to the battlefield${e.kw ? ` with a ${e.kw} counter` : ''}`, { kind: 'minor' });
        g.trigger(o, 'etb');
      }
      break;
    }
    // ---- rules 50: cards50.js
    case 'c50': await C50.run50(g, p, src, e, ctx, tgt, X); break;
    case 'c51': await C51.run51(g, p, src, e, ctx, tgt, X); break;
    // ---- rules 49: each player who couldn't sacrifice discards a card (Plaguecrafter)
    case 'edictMiss49':
      if (g.rules >= 49) for (const q of ctx.edictMiss49 || []) { if (q.lost || !q.hand.length) continue; const cards = (await q.agent.chooseDiscard(g, q, 1)) || []; g.discard(q, cards); }
      break;
    case 'noAttackAll49': if (g.rules >= 49) { g.noAttackAll49 = g.turn; g.log(`${S}: creatures can't attack this turn`, { kind: 'minor' }); } break;
    case 'noBlockAll49': if (g.rules >= 49) { g.noBlockAll49 = g.turn; g.log(`${S}: creatures without flying can't block this turn`, { kind: 'minor' }); } break;
    // ---- rules 48: Attractions
    case 'openAttr48': if (g.rules >= 48) g.openAttraction48(p, src); break;
    case 'visit48': if (g.rules >= 48) g.rollVisit48(p); break;
    // ---- rules 45: known approximations replaced (AUDIT-ROADMAP 214)
    // Necropotence: the top card exiled face down, into the hand at the beginning of the next end step (engine.js endSteps)
    case 'necro45': {
      const top = p.library[p.library.length - 1];
      if (g.rules < 45 || !top) break;
      g.move(top, 'exile'); top.hiddenExile = true;
      (p.necro45 ||= []).push({ o: top, turn: g.turn, phase: g.phase });
      g.log(`${g.pn(p)} exiles the top card of their library face down (${S})`, { kind: 'minor' });
      break;
    }
    // Sylvan Library: you may draw two more; then for each of two cards in your hand drawn this turn, pay 4 life or put it
    // back on top (a person picks; the AI draws, then keeps a card only when it can spare the life and the card is good)
    case 'sylvan45': {
      if (g.rules < 45) break;
      const yes = p.agent.human && p.agent.ui ? (await p.agent.ui.ask(`<b>${S}</b>: draw two additional cards?`, { buttons: [{ label: 'Draw two', value: true, primary: true }, { label: 'No', value: false }] })).button === true : p.library.length > 2;
      if (!yes) break;
      g.draw(p, 2);
      const drawn = p.hand.filter(o => o.drawnTurn45 === g.turn);
      const picked = drawn.length <= 2 ? drawn : p.agent.human && p.agent.chooseCardsAsync ? ((await p.agent.chooseCardsAsync(g, p, drawn, 2, `<b>${S}</b>: choose two cards drawn this turn (for each, pay 4 life or put it back)`)) || []).filter((/** @type {any} */ o) => drawn.includes(o)) : [...drawn].sort((a, b) => p.agent.value(g, a) - p.agent.value(g, b)).slice(0, 2);
      // (two must be chosen: a person who picks fewer gets the last ones drawn added)
      const two = [...picked, ...[...drawn].reverse().filter(o => !picked.includes(o))].slice(0, 2);
      const L = (g.startLife || 40) / 40;
      for (const o of two.slice(0, 2)) {
        if (o.zone !== 'hand') continue;
        const keep = p.life > 4 && (p.agent.human && p.agent.ui ? (await p.agent.ui.ask(`<b>${S}</b>: ${esc(o.card.name)}: pay 4 life to keep it, or put it on top of your library?`, { buttons: [{ label: 'Pay 4 life', value: true }, { label: 'Put it back', value: false, primary: true }], iid: o.iid })).button === true : p.life - 4 >= 24 * L && p.agent.value(g, o) >= 3);
        if (keep) { p.life -= 4; g.emit('life', { p: p.idx, d: -4 }); g.log(`${g.pn(p)} pays 4 life to keep a card (${S})`, { kind: 'minor' }); }
        else { g.move(o, 'library'); g.log(`${g.pn(p)} puts a card back on top of their library (${S})`, { kind: 'minor' }); }
      }
      break;
    }
    // (rules 43, 723.3a) it becomes prepared
    case 'prepare43': if (g.rules >= 43) g.prepare43(src); break;
    case 'transform': {
      // (rules 43: a card cast converted or disturbed has its front as baseCard, which it transforms back to)
      if (g.rules >= 43 && src.zone === 'battlefield' && src.altFaceOn && src.baseCard?.backCard === src.card) { g.mainFace(src); g.log(`${g.cn(src)} transforms`, { kind: 'minor', rule: '701.28a' }); break; }
      const b = src.card.backCard;
      if (g.rules >= 75 && src.zone === 'battlefield' && P75.noTurn75(g, src)) { g.log(`${S} can't transform`, { kind: 'minor' }); break; }
      if (src.zone !== 'battlefield' || !b) { g.log(`${S} would transform (it has no other face here)`, { kind: 'minor' }); break; }
      src.frontCard ||= src.card;
      src.card = src.card === src.frontCard ? b : src.frontCard;
      src.fx = src.card.fx;
      g.log(`${g.cn(src)} transforms`, { kind: 'minor', rule: '701.28a' });
      break;
    }
    case 'bounceAll': {
      const keep = e.keepType ? g.bestType(p) : null;
      // (Wave Goodbye: only creatures without +1/+1 counters)
      const hit = o => o.fx.type.creature && (e.what === 'attacking' ? o.attacking != null : e.what !== 'other creatures' || o !== src) && !(keep && g.isA(o, keep)) && !(e.noCounters && o.counters > 0);
      const objs = g.alive().flatMap(q => q.battlefield.filter(hit));
      // (Aetherspouts: to the bottom of their owners' libraries instead)
      for (const o of objs) g.move(o, e.toLibrary ? 'library' : 'hand', e.toLibrary ? { bottom: true } : {});
      g.log(`${S} returns ${objs.length} creature${objs.length === 1 ? '' : 's'} to their owners' hands`, { kind: 'removal' });
      break;
    }
    case 'roll': {
      // (Phase 2E-4, rules 26: "you may roll again" rolls again, up to 20 times; ctx.share26 carries "that creature"
      // between the rows)
      if (g.rules >= 26) ctx.share26 ||= {};
      if (g.rules >= 67) g.fire('rolled67', { p: p.idx });
      for (let again = 0; again < 20; again++) {
        const r = P72.roll72(g, p, e.d);
        // (Phase 2D-3: "where X is the result" later in the same ability)
        ctx.roll = r;
        const row = (e.table || []).find(x => r >= x.lo && r <= x.hi);
        g.log(`${g.pn(p)} rolls a d${e.d}: ${r} (${S})`, { kind: 'minor', rule: '706.2' });
        // (Round 12, item 2166) the table may show the die; nothing reads this event
        g.emit('dieRoll', { p: p.idx, d: e.d, r });
        if (row) await g.runEffects(p, src, row.effects, { ...ctx, targets: undefined, strict: false, x: r });
        if (!(g.rules >= 26 && ctx.share26?.again)) break;
        ctx.share26.again = false;
      }
      break;
    }
    case 'flashTurn': p.flashNow = true; g.log(`${g.pn(p)} may cast spells as though they had flash this turn`, { kind: 'minor' }); break;
    // ---- 1.17.0
    case 'becomeCopy': {
      // Mirage Mirror, Thespian's Stage, Shifting Woodland, Cursed Mirror, Gogo, Sarkhan
      if (src.zone !== 'battlefield') break;
      const words = e.what.split(' or ').map(w => w.trim());
      const fits = x => x !== src && words.some(w => (w === 'permanent' ? x.fx.type.permanent : g.isA(x, w.replace('nontoken ', ''))));
      const pool = e.trig ? [ctx.trig?.o].filter(Boolean) : e.gy ? p.graveyard.filter(fits) : (e.own ? p.battlefield : g.alive().flatMap(q => q.battlefield)).filter(x => fits(x) && !x.token);
      const model = p.agent.pickBest(g, pool);
      if (!model) break;
      if (!src.baseCard) src.baseCard = src.card;
      // ("except it has this ability": Thespian's Stage keeps its copy ability)
      const keep = e.keep ? src.baseCard.fx.abilities.filter(a => a.effects.some(x => x.k === 'becomeCopy')) : [];
      src.card = model.card;
      src.fx = keep.length ? { ...model.card.fx, abilities: [...model.card.fx.abilities, ...keep] } : model.card.fx;
      src.copyUntil = e.eot ? g.turn : null;
      // (rules 47, 613.1a) kept with its timestamp, so the end of an earlier copy effect doesn't undo a later one
      if (g.rules >= 47) (src.copy47 ||= []).push({ ts: ++g.tsN, card: src.card, fx: src.fx, eot: e.eot ? g.turn : null });
      if (e.haste) src.tempKw = new Set([...(src.tempKw || []), 'haste']);
      g.log(`${S} becomes a copy of ${esc(model.card.name)}${e.eot ? ' until end of turn' : ''}`, { kind: 'minor', rule: '707.2' });
      break;
    }
    case 'grantRebound': if (ctx.trig?.o?.zone === 'stack') ctx.trig.o.reboundGrant = true; break;
    case 'returnTrigHand': {
      const c = ctx.trig?.o;
      if (!c || c.zone !== 'graveyard') break;
      if (e.unlessLife) {
        // Athreos: the opponent pays life to keep it in the graveyard (if they can spare it)
        const q = p.agent.weakestOpponent(g, p);
        if (q && q.life > e.unlessLife * 4) { q.life -= e.unlessLife; g.emit('life', { p: q.idx, d: -e.unlessLife }); g.log(`${g.pn(q)} pays ${e.unlessLife} life so ${g.cn(c)} stays in the graveyard`, { kind: 'minor' }); break; }
      }
      if (e.later) { (p.handLater ||= []).push(c); g.log(`${g.cn(c)} will return to ${g.pn(p)}'s hand at the end step`, { kind: 'minor' }); break; }
      g.move(c, 'hand'); g.log(`${S} returns ${g.cn(c)} to ${g.pn(p)}'s hand`, { kind: 'minor' });
      break;
    }
    case 'teamBase': {
      const P = X(e.p), T = X(e.t);
      const objs = p.battlefield.filter(o => o.fx.type.creature && (!e.what || g.isA(o, e.what)));
      for (const o of objs) o.animPT = { p: P, t: T, turn: g.turn, ts: ++g.tsN };
      // (rules 64, Sprint 9) "… and becomes a Dinosaur in addition to its other creature types" (mana.js isA subTurn64)
      if (e.becomes64 && g.rules >= 64) for (const o of objs) o.subTurn64 = { turn: g.turn, subs: [...(o.subTurn64?.turn === g.turn ? o.subTurn64.subs : []), e.becomes64] };
      if (objs.length) g.log(`${S}: ${objs.length} creature${objs.length === 1 ? '' : 's'} have base power and toughness ${P}/${T} until end of turn`, { kind: 'minor' });
      break;
    }
    case 'animateAll': {
      const objs = p.battlefield.filter(o => o.fx.type.artifact && !o.fx.type.creature);
      for (const o of objs) { o.animPT = { p: e.p, t: e.t, turn: g.turn, ts: ++g.tsN }; o.crewed = true; o.fx = { ...o.card.fx, type: { ...o.card.fx.type, creature: true } }; }
      if (objs.length) g.log(`${S}: ${objs.length} artifact${objs.length === 1 ? ' becomes a' : 's become'} ${e.p}/${e.t} creature${objs.length === 1 ? '' : 's'} until end of turn`, { kind: 'minor' });
      break;
    }
    case 'devour': {
      // Devour: eat our own creature tokens as it enters, for +1/+1 counters
      // (rules 65: a person chooses any number of their creatures, tokens or not; 702.82a)
      const mine = p.battlefield.filter(o => o !== src && o.fx.type.creature);
      const food = g.rules >= 65 && p.agent.human ? (mine.length ? await g.pickCards(p, mine, mine.length, `${S}: choose creatures to sacrifice (devour ${e.n}), or none`) : []) : mine.filter(o => o.token);
      for (const o of food) g.sacrifice(p, o, ' (devoured)'); src.eaten78 = food;
      if (food.length && src.zone === 'battlefield') { src.counters += g.moreCounters(src, e.n * food.length); g.log(`${S} devours ${food.length} creature${food.length === 1 ? '' : 's'}`, { kind: 'minor', rule: '702.82a' }); }
      break;
    }
    case 'copyAbility': {
      // Strionic Resonator, Lithoform Engine: the topmost ability of yours on the stack happens again
      const it = [...g.stack].reverse().find(x => x.ability && x.p === p && x.o !== src && !x.countered);
      if (!it) { g.log(`${S} has no ability to copy`, { kind: 'minor' }); break; }
      g.log(`${S} copies ${g.cn(it.o)}'s ability`, { kind: 'trigger', rule: '707.10' });
      await g.runEffects(p, it.o, it.effects, { targets: it.targets, trig: it.trig });
      break;
    }
    case 'grasp': {
      // Praetor's Grasp: the best card in the richest opponent's library, exiled face down; we may play it
      const c = p.agent.pickBest(g, g.opponents(p).flatMap(q => q.library));
      if (c) { g.move(c, 'exile'); c.mayPlay = { p: p.idx, until: Infinity };
        // (rules 57, studio S-7) face down: only the player who exiled it may look at it (406.3), not its owner
        if (g.rules >= 57) { c.hiddenExile = true; c.seenBy57 = p.idx; }
        shuffle(g.players[c.owner].library, g.rand); g.log(`${S}: ${g.pn(p)} exiles a card from ${g.pn(g.players[c.owner])}'s library face down and may play it`, { kind: 'removal' }); }
      break;
    }
    case 'sacUnlessEscaped':
      if (!src.escaped && src.zone === 'battlefield') g.sacrifice(p, src, " (it didn't escape)");
      break;
    case 'gyFreeCast': {
      const pool = p.graveyard.filter(o => o !== src && e.types.some(t => o.fx.type[t]) && o.fx.spell.length);
      const c = p.agent.pickBest(g, pool);
      if (c) { c.gyOnceExile = true; await g.cast(p, c, { mode: { alt: 'free' } }); }
      break;
    }
    case 'castCommanderFree': {
      const c = p.command.find(o => !o.fx.type.land);
      if (c) await g.cast(p, c, { mode: { alt: 'free' } });
      break;
    }
    case 'reanimateTrig': {
      // It That Betrays, Tergrid: the card an opponent sacrificed or discarded comes over to us
      const c = ctx.trig?.o;
      if (c && c.zone === 'graveyard' && c.owner !== p.idx && c.fx.type.permanent && !c.token) {
        g.move(c, 'battlefield', { under: p.idx });
        g.log(`${S} puts ${g.cn(c)} onto the battlefield under ${g.pn(p)}'s control`, { kind: 'removal' });
        g.trigger(c, 'etb');
      }
      break;
    }
    case 'deadbridge': {

      if (!p.graveyard.length) break;
      const c = p.graveyard[Math.floor(g.rand() * p.graveyard.length)];
      if (c.fx.type.creature) { g.move(c, 'battlefield'); g.log(`${S} returns ${g.cn(c)} from the graveyard to the battlefield`); g.trigger(c, 'etb'); }
      else { g.move(c, 'hand'); g.log(`${S} returns ${g.cn(c)} to ${g.pn(p)}'s hand`, { kind: 'minor' }); }
      break;
    }
    case 'hermit': {
      // Hermit Druid: mill until a basic land, which goes to hand (the whole library without one)
      let k = 0, land = null;
      while (p.library.length) {
        const top = p.library[p.library.length - 1];
        if (top.fx.type.basic && top.fx.type.land) { land = top; g.move(top, 'hand'); break; }
        g.move(top, 'graveyard'); k++;
      }
      g.log(`${S}: ${g.pn(p)} reveals ${k + (land ? 1 : 0)} cards, ${land ? `takes ${g.cn(land)}` : 'finds no basic land'} and puts ${k} into the graveyard`, { kind: k >= 20 ? 'removal' : 'minor' });
      break;
    }
    case 'bribery': {
      // From the opponent with the best creature left in their library
      const opts = g.opponents(p).flatMap(q => q.library.filter(o => o.fx.type.creature));
      const c = p.agent.pickBest(g, opts);
      if (c) {
        const q = g.players[c.owner];
        g.move(c, 'battlefield', { under: p.idx });
        shuffle(q.library, g.rand);

        g.log(`${S}: ${g.pn(p)} puts ${g.cn(c)} from ${g.pn(q)}'s library onto the battlefield`, { kind: 'removal' });
        g.trigger(c, 'etb');
      }
      break;
    }
    case 'peer': {
      const q = tgt?.player != null ? g.players[tgt.player] : p;
      const n = Math.ceil(q.library.length / 2), l = Math.ceil(q.life / 2);
      g.draw(q, n);
      q.life -= l; g.emit('life', { p: q.idx, d: -l });
      g.log(`${S}: ${g.pn(q)} draws ${n} cards and loses ${l} life`, { kind: 'removal' });
      break;
    }
    case 'moveEquip': {
      // An equipment (an unattached one first) onto the best creature that doesn't have it
      const eqs = p.battlefield.filter(o => (o.fx.type.equipment || (o.fx.type.aura && o.attachedTo?.controller === p.idx)) && o !== src).sort((a, b) => (a.attachedTo ? 1 : 0) - (b.attachedTo ? 1 : 0));
      const eq = eqs[0];
      const c = eq && g.bestOwnCreature(p, x => x !== eq.attachedTo);
      if (eq && c) { eq.attachedTo = c; g.log(`${S} attaches ${g.cn(eq)} to ${g.cn(c)}`, { kind: 'minor' }); }
      break;
    }
    case 'tapAttached': if (src.attachedTo?.zone === 'battlefield') { src.attachedTo.tapped = true; g.log(`${S} taps ${g.cn(src.attachedTo)}`, { kind: 'minor' }); } break;
    case 'doublePool': {
      const add = p.pool.map(u => ({ ...u }));
      p.pool.push(...add);
      if (add.length) g.log(`${S} doubles ${g.pn(p)}'s unspent mana (${p.pool.length})`, { kind: 'minor' });
      break;
    }
    case 'halfLifeDamage':
      for (const q of g.alive()) { const n = Math.floor(Math.max(0, q.life) / 2); if (n) g.damagePlayer(q, n, src, false); }
      g.log(`${S} deals damage to each player equal to half their life`, { kind: 'removal' });
      break;
    case 'lostAgain':
      for (const q of g.opponents(p)) {
        const n = q.lostLifeTurn === g.turn ? q.lostAmt || 0 : 0;
        if (n > 0) { q.life -= n; q.grudge[p.idx] += n; g.emit('life', { p: q.idx, d: -n }); g.log(`${S}: ${g.pn(q)} loses ${n} more life`); }
      }
      break;
    case 'gyCastTurn':
      // (Phase 2D-2, rules 25) one chosen card ("target … card", Emry, Zul Ashur) or a number of spells of the kinds named
      // ("a creature spell", Chainer); the cast uses the permission up (engine.js cast)
      if (g.rules >= 25 && e.types25) {
        const fits = (/** @type {any} */ o) => !o.fx.type.land && (!e.types25.length || e.types25.some((/** @type {string} */ t) => o.fx.type[t])) && e.subs25.every((/** @type {string} */ s) => o.fx.subtypes.includes(s));
        if (e.one25) {
          const [c] = await g.pickCards(p, p.graveyard.filter(fits), 1, `${S}: choose a card you may cast from your graveyard this turn`);
          if (!c) { g.log(`${S}: no card to choose`, { kind: 'minor' }); break; }
          p.gyCast = { turn: g.turn, types: e.types25, subs: e.subs25, objs: [c.iid], n: 1 };
          g.log(`${g.pn(p)} may cast ${g.cn(c)} from their graveyard this turn`, { kind: 'minor' });
        } else {
          p.gyCast = { turn: g.turn, types: e.types25, subs: e.subs25, n: e.n25 ?? null };
          g.log(`${g.pn(p)} may cast ${e.n25 === 1 ? 'one ' : ''}${[...e.subs25, ...e.types25].join(' ') || ''} spell${e.n25 === 1 ? '' : 's'} from their graveyard this turn`, { kind: 'minor' });
        }
        break;
      }
      p.gyCast =
 { turn: g.turn, types: e.types }; g.log(`${g.pn(p)} may cast ${e.types.join('/') || ''} spells from their graveyard this turn`.replace('cast  spells', 'cast spells'), { kind: 'minor' }); break;
    case 'stealAll': {
      const q = g.thatPlayer(p, ctx);
      if (!q) break;
      const objs = q.battlefield.filter(o => g.isA(o, e.what));
      for (const o of objs) { q.battlefield.splice(q.battlefield.indexOf(o), 1); o.controller = p.idx; p.battlefield.push(o); if (g.rules >= 47) g.ctlAdd47(o, p.idx, 'perm'); }
      if (objs.length) g.log(`${g.pn(p)} gains control of ${objs.length} ${e.what}${objs.length === 1 ? '' : 's'} from ${g.pn(q)}`, { kind: 'removal' });
      break;
    }
    case 'level':
      if (src.zone === 'battlefield' && (src.level || 1) === e.n - 1) {
        src.level = e.n;
        g.log(`${S} becomes level ${e.n}`, { kind: 'minor', rule: '716.2a' });
        if (g.rules >= 68) g.fire('level68', { o: src, p: p.idx, n: e.n });
        for (const w of src.fx.watch || []) if (w.ev === 'level' && w.n === e.n) g.queue.push({ o: src, effects: w.effects, label: `level ${e.n}`, p });
      }
      break;
    case 'station': {
      const n = Math.max(0, p.lastTapPower || 0);
      (src.named ||= {}).charge = (src.named.charge || 0) + n;
      g.log(`${S} gets ${n} charge counter${n === 1 ? '' : 's'} (${src.named.charge})`, { kind: 'minor', rule: '702.184a' });
      break;
    }
    default: break;
  }
}
// "That player": whoever the trigger was about (the player dealt combat damage, whose creature died, whose upkeep it is)
/** @param {import('./engine.js').Game} g */
export function thatPlayer(g, p, ctx) {
  const t = ctx.trig;
  const i = t?.target ?? (t?.p != null && t.p !== p.idx ? t.p : null);
  const q = i != null ? g.players[i] : null;
  return q && !q.lost ? q : null;
}
/** @param {import('./engine.js').Game} g */
export function setMonarch(g, p, why = '') {
  if (g.monarch === p.idx) return;
  g.monarch = p.idx;
  g.log(`👑 ${g.pn(p)} becomes the monarch${why ? ` (${why})` : ''}`, { kind: 'politics', rule: '724.1' });
  if (g.rules >= 68) g.fire('monarch68', { p: p.idx });
}
// Boon Reflection, Rhox Faithmender: life gained is doubled
/** @param {import('./engine.js').Game} g */
export function lifeGain(g, p, n) {
  // (rules 52, FORGE-STUDY F3) "can't gain life" rules in one place (forbids.js)
  if (forbids(g, 'gainLife', { p })) return 0;
  // (rules 50) Grievous Wound
  if (C50.noGain50(g, p)) return 0;
  if (g.rules >= 68 && n > 0 && P68.noGain68(g, p)) return 0;
  if (g.rules >= 69 && (p.noGainEver69 || P69.gainLose69(g, p, n))) return 0;
  // Erebos, Sulfuric Vortex, Rampaging Ferocidon: no life is gained
  if (g.alive().some(q => q.battlefield.some(s => s.fx.noGain === 'all' || (s.fx.noGain === 'opp' && q !== p)))) return 0;
  if (n <= 0) return n;
  const ops = [];
  for (const s of p.battlefield) { if (s.fx.lifePlus) ops.push({ plus: s.fx.lifePlus }); if (s.fx.lifeDouble) ops.push({ mul: 2 }); }
  if (g.rules >= 72) for (let k = P72.gain72(g, p); k > 0; k--) ops.push({ mul: 2 });
  return g.replaceInOrder(n, ops, 'max');
}
// Committing a crime (700.13): targeting an opponent, or something an opponent controls
/** @param {import('./engine.js').Game} g */
export function noteCrime(g, p, targets) {
  if ((targets || []).some(t => (t?.player != null && t.player !== p.idx) || (t?.obj && t.obj.controller !== p.idx))) g.fire('crime', { p: p.idx });
}
// Fiery Emancipation, Torbran-style: damage from your sources to opponents and their permanents is doubled
/** @param {import('./engine.js').Game} g */
// The damage doublers, adders and halvers that apply (as amounts for replaceInOrder, or as definitions from rules 31)
/** @param {import('./engine.js').Game} g @param {any} src @param {number} victimIdx @param {number} n @returns {any[]} */
export function moreDamageOps(g, src, victimIdx, n) {
  if (!src || src.controller == null) return [];
  const ops = [];
  // Torbran: +2 from (red) sources to opponents
  if (n > 0 && victimIdx !== src.controller) for (const s of g.players[src.controller].battlefield) if (s.fx.damagePlus && (!s.fx.damagePlus.color || g.colorsOf(src).includes(s.fx.damagePlus.color))) ops.push({ plus: s.fx.damagePlus.n });
  for (const s of g.players[src.controller].battlefield) if (s.fx.damageDouble && (s.fx.damageAny || victimIdx !== src.controller) && (!s.fx.creatureDamageOnly || src.fx.type.creature) && (!s.fx.damageChosen || (s.chosenType && g.isA(src, s.chosenType))) && (!s.fx.damageCounters || src.counters > 0)) ops.push({ mul: s.fx.damageDouble === true ? 2 : s.fx.damageDouble });
  // Dictate of the Twin Gods: every source's damage is doubled
  for (const q of g.alive()) for (const s of q.battlefield) if (s.fx.damageDoubleAll) ops.push({ mul: 2 });
  // (rules 50) Lightning, Army of One's stagger
  if (n > 0) ops.push(...C50.damageOps50(g, victimIdx));
  // (rules 51) Mjölnir: double all damage the equipped creature would deal
  if (n > 0) ops.push(...C51.damageOps51(g, src));
  // Gisela: damage to her controller and their permanents is halved (rounded down)
  if (n > 0 && g.players[victimIdx]?.battlefield.some(s => s.fx.halveDamage)) ops.push({ half: true });
  return ops;
}
export function moreDamage(g, src, victimIdx, n) {
  if (!src || src.controller == null) return n;
  // (the player or the permanent's controller being dealt the damage orders them: the least damage)
  return g.replaceInOrder(n, moreDamageOps(g, src, victimIdx, n), 'min');
}
/** @param {import('./engine.js').Game} g */
export function damagePlayer(g, q, n, src, combat) {
  n = g.rules >= 69 ? g.replaceInOrder(n, [...moreDamageOps(g, src, q.idx, n), ...P69.dmgOps69(g, src, q.idx, true, !!combat), ...(g.rules >= 74 ? P74.dmgOps74(g, src, q.idx, true, !!combat) : [])], 'min') : g.moreDamage(src, q.idx, n);
  const sc = src?.controller;
  if (sc != null && sc !== q.idx && n > 0) q.lastHitBy = sc;
  // Sulfuric Vortex-style "+1 noncombat damage", Bloodletter-style double loss on its controller's turn
  if (!combat && sc != null && sc !== q.idx) for (const s of g.players[sc].battlefield) if (s.fx.burnPlus) n += s.fx.burnPlus;
  // Solphim: noncombat damage to opponents is doubled
  if (!combat && sc != null && sc !== q.idx) for (const s of g.players[sc].battlefield) if (s.fx.burnDouble) n *= 2;
  if (sc != null && sc !== q.idx && g.active === sc && g.players[sc].battlefield.some(s => s.fx.lossDouble)) n *= 2;
  if (g.rules >= 68 && !combat) n = P68.raise68(g, q, n, src);
  // Protection from everything until your next turn (Teferi's Protection); Glacial Chasm, Selfless Squire
  // (rules 14: through the replacement-effect loop, replacements.js damageDefs: prevented damage is never dealt, so nothing
  // that notices damage happens)
  const n68 = n;
  if (g.rules >= 14) { if (n > 0) n = R.replace(g, { type: 'damage', q, n, src, combat }, R.damageDefs(g, { q }), R.damageScore, q).n; }
  else if ((q.shield >= g.turn || q.preventTurn === g.turn || q.battlefield.some(s => s.fx.preventMe)) && !g.noPrevent()) n = 0;
  if (g.kingdoms && !g.has(src, 'infect') && !g.noPrevent()) n = K.damageHook(g, q, n, src, combat);
  // (rules 50) Deflecting Palm and the other cards50.js damage effects
  if (g.rules >= 50 && n > 0) n = C50.mindskinner50(g, q, n, src);
  if (g.rules >= 50 && n > 0) n = C50.pariah50(g, q, n, src);
  if (g.rules >= 50 && n > 0) n = C50.playerDamage50(g, q, n, src);
  // (rules 68) "whenever damage that would be dealt to you is prevented": the shields of replacements.js
  if (g.rules >= 68 && n68 > 0 && n === 0 && (q.shield >= g.turn || q.preventTurn === g.turn || q.battlefield.some(s => s.fx.preventMe)) && !g.noPrevent()) g.fire('prevented68', { p: q.idx, n: n68, o: src });
  if (g.rules >= 68 && n > 0 && P68.youProt68(g, q, src) && !g.noPrevent()) n = 0;
  if (g.rules >= 67 && n > 0) n = P67.prevent67(g, { q }, n, src, !!combat);
  if (n <= 0 || q.lost) return;
  if (!combat && sc != null && sc !== q.idx) g.fire('noncombat', { o: src, p: sc, n, target: q.idx });
  // (rules 7) Curiosity on Niv-Mizzet: noncombat damage to an opponent by the enchanted creature
  if (!combat && g.rules >= 7 && sc != null && sc !== q.idx && src?.zone === 'battlefield') g.fire('attachedDamage', { o: src, p: sc, n, target: q.idx, noncombat: true });
  // Infect deals damage to players as poison counters (702.90b); toxic adds poison on top (702.164)
  if (g.has(src, 'infect') || (g.rules >= 73 && P73.unlife73(g, q))) { q.poison += g.rules >= 30 ? morePlayerCounters(g, q, n, 'poison', src.controller) : n; g.log(`${g.pn(q)} gets ${n} poison counter${n === 1 ? '' : 's'} (${q.poison}/10)`, { kind: 'damage', rule: '702.90b' }); }
  else { const d68 = g.rules >= 74 && P74.noHurt74(g, q) ? 0 : g.rules >= 68 ? P68.floor68(g, q, n) : n; q.life -= d68; g.emit('life', { p: q.idx, d: -d68 }); }
  if (combat && src.fx.kwN?.toxic) { q.poison += g.rules >= 30 ? morePlayerCounters(g, q, src.fx.kwN.toxic, 'poison', src.controller) : src.fx.kwN.toxic; g.log(`${g.pn(q)} gets ${src.fx.kwN.toxic} poison (toxic, ${q.poison}/10)`, { kind: 'damage', rule: '702.164b' }); }
  q.damagedTurn = g.turn;
  // (Phase 2D-8: damage dealt to the player this turn, for Spinerock Knoll's "an opponent was dealt 7 or more damage")
  if (n > 0) { if (q.damageTurn25?.turn !== g.turn) q.damageTurn25 = { turn: g.turn, n: 0 }; q.damageTurn25.n += n; }
  const sp = g.players[src.controller];
  sp.stats.damage += n;
  q.stats.taken = (q.stats.taken || 0) + n;
  // (the biggest single hits, for the post-game report)
  if (n >= 3) (g.bigHits ||= []).push({ turn: g.turn, n, by: sp.idx, to: q.idx, src: src.card.name, combat: !!combat });
  q.grudge[src.controller] += n;
  if (combat && src.isCommander) q.cmdDamage[src.iid] = (q.cmdDamage[src.iid] || 0) + n;
  if (g.has(src, 'lifelink')) { const gained = g.lifeGain(sp, n); sp.life += gained; g.emit('life', { p: sp.idx, d: gained }); }
  // Combat damage to the monarch makes the attacker's controller the monarch (724.2)
  if (combat && g.monarch === q.idx && sp !== q) g.setMonarch(sp, `dealt combat damage to ${q.name}`);
  // (rules 50) "whenever a creature deals damage to you" (No Mercy)
  if (g.rules >= 50) g.fire('playerDamaged50', { o: src, p: sc, n, target: q.idx, combat: !!combat });
}
// (rules 29, 729.1) The inherent rad counter trigger: mill one card per rad counter; for each nonland card milled
// (wherever it went, 701.17c) lose 1 life and remove a rad counter. Resolved as the precombat main phase begins, like
// the monarch's draw (it has no source to put on the stack: see UNSUPPORTED_MECHANICS.md).
/** @param {import('./engine.js').Game} g @param {any} p */
export function radiation(g, p) {
  const n = Math.min(p.rad || 0, p.library.length);
  const milled = [];
  for (let j = 0; j < n; j++) { const c = p.library[p.library.length - 1]; g.move(c, 'graveyard'); milled.push(c); }
  const hits = milled.filter(c => !c.fx.type.land).length;
  g.log(`☢ ${g.pn(p)} mills ${milled.length} card${milled.length === 1 ? '' : 's'} for their rad counters${hits ? `, loses ${hits} life and removes ${hits} rad counter${hits === 1 ? '' : 's'}` : ', all lands: no life lost'}`, { kind: 'minor', rule: '729.1' });
  if (hits) {
    p.life -= hits; p.lostTurn = (p.lostTurn || 0); g.emit('life', { p: p.idx, d: -hits });
    p.rad -= hits;
  }
  return hits;
}
/** @param {import('./engine.js').Game} g */
export function damageObj(g, o, n, src, combat = false) {
  // (rules 31) through the replacement loop (replacements.js damageObjDefs): doublers, prevention and shield counters in
  // the order best for the permanent's controller (616.1); prevented or replaced damage is never dealt
  if (g.rules >= 31) {
    if (o.zone !== 'battlefield' || n <= 0) return false;
    const ops = moreDamageOps(g, src, o.controller, n);
    if (g.rules >= 69) ops.push(...P69.dmgOps69(g, src, o.controller, false, !!combat));
    if (g.rules >= 74) ops.push(...P74.dmgOps74(g, src, o.controller, false, !!combat));
    const ev0 = { type: 'damageObj', o, n, src, combat: !!combat, ops };
    n = R.replace(g, ev0, R.damageObjDefs(g, ev0), R.damageObjScore, g.players[o.controller]).n;
    // (rules 50) Comeuppance on your planeswalkers, Phyrexian Vindicator
    if (g.rules >= 50 && n > 0) n = C50.objDamage50(g, o, n, src);
    if (g.rules >= 67 && n > 0) n = P67.prevent67(g, { o }, n, src, !!combat);
    if (n <= 0 || o.zone !== 'battlefield') return false;
  } else {
  n = g.moreDamage(src, o.controller, n);
  // Prevent all damage to your attacking creatures; Teferi's Protection covers your permanents
  if (!g.noPrevent()) {
    if (o.attacking != null && g.players[o.controller].battlefield.some(s => s.fx.protectAttackers && (s.fx.protectAttackers !== 'artifact' || (o.fx.type.artifact && src?.fx.type.creature)))) n = 0;
    if (g.players[o.controller].shield >= g.turn) n = 0;
  }
  if (n <= 0 || o.zone !== 'battlefield') return;
  // Protection from a color prevents damage from sources of that color (702.16e)
  if (src && (g.rules >= 16 ? g.protectedFrom(o, src) : o.fx.prot?.some(c => g.colorsOf(src).includes(c)))) { g.log(`${g.cn(o)}'s protection prevents the damage`, { kind: 'minor', rule: '702.16e' }); return false; }
  // (rules 28, 122.1c) a shield counter is removed instead of the damage being dealt (a replacement, not prevention)
  if (g.shieldSaves(o, `being dealt ${n} damage`)) return false;
  }
  if (o.fx.type.planeswalker && !o.fx.type.creature) o.loyalty -= n;
  else if (o.fx.type.battle && !o.fx.type.creature) o.defense = Math.max(0, (o.defense || 0) - n);
  // Wither and infect deal damage to creatures as -1/-1 counters
  else if (src && (g.has(src, 'wither') || g.has(src, 'infect') || (g.rules >= 72 && P72.wither72(g)))) {
    const k50 = g.rules >= 30 ? g.moreCounters(o, n, '-1/-1', 'effect', src.controller) : n;
    o.counters -= k50; o.hadMinus = true;
    if (g.rules >= 50) g.fire('minusPut50', { o, by: src.controller, n: k50 });
    // (rules 16) damage dealt as -1/-1 counters is still damage: deathtouch destroys the creature (702.2b, 704.5h)
    if (g.rules >= 16 && g.has(src, 'deathtouch') && !o.deathtouched) o.deathtouched = 'counters';
  }
  else { o.damage += n; if (src && g.has(src, 'deathtouch')) o.deathtouched = true; }
  g.emit('hit', { iid: o.iid, n });
  if (g.rules >= 67 && src) o.hitBy67 = { turn: g.turn, l: [...(o.hitBy67?.turn === g.turn ? o.hitBy67.l : []), src.iid] };
  g.fire('damaged', { o, n, ...(g.rules >= 50 ? { src50: src } : {}), ...(g.rules >= 67 ? { combat: !!combat } : {}) });
  if (src && g.has(src, 'lifelink')) { const sp = g.players[src.controller]; const gained = g.lifeGain(sp, n); sp.life += gained; g.emit('life', { p: sp.idx, d: gained }); }
  return true;
}
