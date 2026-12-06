// Layered characteristics (rule 613), rules 40 (mechanics audit batch 13).
//
// Most of the engine reads a permanent's abilities from `o.fx`. Effects that take abilities away are applied here, in
// one place, by swapping in a stripped reading of the card while they apply and putting the full one back as soon as
// they stop (or the permanent leaves the battlefield):
// - layer 4 with 305.7: Blood Moon / Magus of the Moon make nonbasic lands Mountains: the land loses the abilities its
//   rules text gives it and has "{T}: Add {R}". A land's own abilities are gone before they could apply, so Urborg,
//   Tomb of Yawgmoth under Blood Moon makes no land a Swamp (613.8 dependency: the type change goes first).
// - layer 4 and 6: Auras that make the permanent a land with one mana ability (Song of the Dryads, Imprisoned in the
//   Moon) or a creature that loses all abilities (Kenrith's Transformation).
// - layer 6: Humility-style effects: creatures have no abilities (their base power and toughness stay in layer 7b,
//   Game.setLayer).
// Under Blood Moon a Magus of the Moon keeps applying even when Humility removes its ability: its effect started in layer
// 4, before layer 6 (613.6). The full reading is kept in `o.fxFull40`; anything that replaces `o.fx` while it is stripped
// (a copy, a face change) becomes the new full reading.
import { analyzeCard } from './effects.js';

const LAND_TYPES = new Set(['plains', 'island', 'swamp', 'mountain', 'forest', 'desert', 'gate', 'lair', 'locus', 'mine', 'power-plant', 'tower', "urza's", 'cave', 'sphere', 'town', 'cloud', 'planet']);
/** @type {WeakSet<object>} the stripped readings made here */
const STRIPPED = new WeakSet();
/** @type {WeakMap<object, Map<string, any>>} full reading -> kind -> stripped reading */
const CACHE = new WeakMap();

/** @param {any} o @param {any} f @param {string} kind */
function build(o, f, kind) {
  let m = CACHE.get(f);
  if (!m) { m = new Map(); CACHE.set(f, m); }
  const hit = m.get(kind);
  if (hit) return hit;
  const land = { moon: ['Mountain', 'R'], forest: ['Forest', 'G'], wastes: ['', 'C'] }[kind];
  const base = analyzeCard({
    name: o.card.name, typeLine: land ? `Land${land[0] ? ` — ${land[0]}` : ''}` : (o.card.typeLine || ''), text: land ? `{T}: Add {${land[1]}}.` : '',
    manaCost: o.card.manaCost || '', power: o.card.power, toughness: o.card.toughness, keywords: [], produced: land ? [land[1]] : [],
  });
  let fx;
  if (kind === 'moon') fx = { ...base, type: { ...f.type }, subtypes: [...f.subtypes.filter((/** @type {string} */ s) => !LAND_TYPES.has(s)), 'mountain'] };
  else if (kind === 'forest' || kind === 'wastes') fx = { ...base, type: { ...base.type, legendary: !!f.type.legendary } };
  else fx = { ...base, type: { ...f.type }, subtypes: [...f.subtypes] };
  STRIPPED.add(fx);
  m.set(kind, fx);
  return fx;
}

// Which stripped reading o needs now (null: its full one)
/** @param {import('./engine.js').Game} g @param {any} o @param {boolean} moon @param {boolean} hum */
function want(g, o, moon, hum) {
  const f = o.fxFull40 || o.fx;
  let set = null, ts = -1;
  for (const a of g.attachments(o)) { const af = a.fxFull40 || a.fx; if (af.attachSet && (a.ts ?? 0) > ts) { set = af.attachSet; ts = a.ts ?? 0; } }
  if (set?.land) return set.forest ? 'forest' : 'wastes';
  if (set?.lose && f.type.creature) return 'blank';
  if (moon && f.type.land && !f.type.basic) return 'moon';
  if (hum && f.type.creature) return 'blank';
  return null;
}

/** @param {import('./engine.js').Game} g */
export function refreshLayers40(g) {
  if (g.rules < 40) return;
  const all = g.players.flatMap(q => q.battlefield);
  const full = (/** @type {any} */ o) => o.fxFull40 || o.fx;
  // (a reading replaced from outside while stripped is the new full one)
  for (const o of all) if (o.fxFull40 && !STRIPPED.has(o.fx)) o.fxFull40 = null;
  const moon = all.some(s => full(s).bloodMoon && !(full(s).type.land && !full(s).type.basic));
  const hum = all.some(s => full(s).allLoseAbilities);
  // (nothing that removes abilities, and nothing stripped: the usual case, left at once)
  if (!moon && !hum && !all.some(s => s.fxFull40 || full(s).attachSet)) return;
  for (const o of all) {
    const kind = want(g, o, moon, hum);
    if (!kind) { if (o.fxFull40) { o.fx = o.fxFull40; o.fxFull40 = null; } continue; }
    const f = full(o);
    const fx = build(o, f, kind);
    if (o.fx !== fx) { o.fxFull40 = f; o.fx = fx; }
  }
}

// A permanent leaving the battlefield is its whole card again
/** @param {any} o */
export function restoreLayers40(o) {
  if (o.fxFull40) { if (STRIPPED.has(o.fx)) o.fx = o.fxFull40; o.fxFull40 = null; }
}

// ---------- layer 7d (FORGE-STUDY F5, rules 52): switching power and toughness (613.4d) comes after every other power
// and toughness effect, whatever their timestamps: base or set values (7a, 7b), then pumps, anthems and counters (7c)
// add up first, and only the result is switched. Two switches the same turn cancel out.
import { registerEffect } from './registry.js';

/** Is o's power and toughness switched now? @param {any} g @param {any} o */
export const switched52 = (g, o) => g.rules >= 52 && o.zone === 'battlefield' && o.switch52?.turn === g.turn && o.switch52.n % 2 === 1;

registerEffect('switchPT', {
  since: 52,
  describe: () => "switch target creature's power and toughness until end of turn",
  targets: (g, p) => ({ objs: g.players.flatMap((/** @type {any} */ q) => q.battlefield).filter((/** @type {any} */ o) => o.fx.type.creature && g.canTarget(p, o)) }),
  async resolve(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (!o || o.zone !== 'battlefield' || !o.fx.type.creature) return;
    o.switch52 = { turn: g.turn, n: (o.switch52?.turn === g.turn ? o.switch52.n : 0) + 1 };
    g.log(`${g.cn(src)}: ${g.cn(o)}'s power and toughness are switched (${g.power(o)}/${g.toughness(o)})`, { kind: 'minor', rule: '613.4d' });
  },
  // (worth something against a creature with more power than toughness: it may die)
  aiWorth: (g, p, e, src, tgt) => { const o = tgt?.obj; return o && o.controller !== p.idx ? Math.max(0, g.power(o) - g.toughness(o)) : 0; },
});

// (rules 55, ROADMAP 755) "target creature you control assigns combat damage equal to its toughness rather than its power
// this turn" (Plagon, Lord of the Beach; Bill the Pony): Game.toughDamage55 reads the mark
registerEffect('toughDmg55', {
  since: 55,
  describe: () => 'target creature you control assigns combat damage equal to its toughness this turn',
  targets: (g, p) => ({ objs: p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && g.canTarget(p, o)) }),
  async resolve(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (!o || o.zone !== 'battlefield' || !o.fx.type.creature) return;
    o.tDmgTurn55 = g.turn;
    g.log(`${g.cn(src)}: ${g.cn(o)} assigns combat damage equal to its toughness this turn (${g.toughness(o)})`, { kind: 'minor', rule: '510.1a' });
  },
  aiWorth: (g, p, e, src, tgt) => { const o = tgt?.obj; return o && o.controller === p.idx ? Math.max(0, g.toughness(o) - g.power(o)) * 0.5 : 0; },
});
