// Small shared pieces the engine's section modules need, kept in a module that imports nothing, so that combat.js,
// mana.js, resolve.js, triggers.js and zones.js don't import engine.js back, and resolve.js doesn't import
// triggers.js (ARCHITECTURE_AUDIT A-1). engine.js re-exports COLORS, Abort, parseCost and hasPhyrexian, and triggers.js
// re-exports lkiIs and wayMatch, so older imports keep working.

export const COLORS = ['W', 'U', 'B', 'R', 'G'];

export class Abort extends Error { constructor() { super('aborted'); this.name = 'Abort'; } }

// A mana cost as { generic, pips, x }: each pip lists the colors that can pay it ({W/U} → [W, U], {C} → [C]).
// Two kinds of pip are tagged (Phase 2D), and the planner uses the tags from rules 12 on (mana.js planPayment):
//   phy: true   a Phyrexian symbol ({B/P}, {G/W/P}): one mana of a listed color, or 2 life (107.4f)
//   two: 2      a two-brid symbol ({2/W}): one mana of that color, or two generic mana (107.4e)
// Before rules 12 a tagged pip is just its colors (so {B/P} was {B} and {2/W} was {W}), which old replays keep.
export function parseCost(str) {
  /** @type {{ generic: number, pips: any[], x: number }} */
  const cost = { generic: 0, pips: [], x: 0 };
  for (const [, s] of (str || '').matchAll(/\{([^}]+)\}/g)) {
    const u = s.toUpperCase();
    if (/^\d+$/.test(u)) cost.generic += +u;
    else if (u === 'X') cost.x++;
    else if (u === 'C' || COLORS.includes(u)) cost.pips.push([u]);
    else if (u.includes('/')) {
      const parts = u.split('/');
      /** @type {any} */
      let pip;
      if (parts[1] === 'P') pip = [parts[0]];
      else if (/^\d$/.test(parts[0])) { pip = [parts[1]]; pip.two = +parts[0]; }
      else pip = parts.filter(c => COLORS.includes(c));
      if (parts.includes('P')) pip.phy = true;
      cost.pips.push(pip);
    } else cost.generic += 1;
  }
  return cost;
}
/** Does a cost have a Phyrexian symbol? */
export const hasPhyrexian = cost => !!cost?.pips?.some(x => x.phy);

// (Phase 2D-1) Was the moved object (with the facts kept as it moved: m.lki) a "what": land, nonland, creature, a
// Desert, legendary…
/** @param {any} m @param {string} what @returns {boolean} */
export function lkiIs(m, what) {
  const k = m.lki, o = m.o;
  const types = k?.types || o.fx.type, subs = k?.subtypes || o.fx.subtypes || [];
  if (/^non-?/.test(what)) return !lkiIs(m, what.replace(/^non-?/, ''));
  if (what === 'permanent') return !!(types.artifact || types.creature || types.enchantment || types.land || types.planeswalker || types.battle);
  if (what === 'card') return true;
  if (['artifact', 'creature', 'enchantment', 'land', 'planeswalker', 'instant', 'sorcery', 'battle', 'legendary', 'basic'].includes(what)) return !!types[what];
  return subs.includes(what) || subs.includes(what.replace(/s$/, ''));
}
// (Phase 2D-1) The zone change this ability made that a "this way" condition asks about (or null): the first one from
// the zone and to the zone it names, of the kind it names (and of the ability's controller's for "if you can't")
/** @param {any} g @param {any} p @param {any} c @param {any} ctx */
export function wayMatch(g, p, c, ctx) {
  for (const m of ctx.trail || []) {
    if (c.from && m.from !== c.from) continue;
    if (c.to && !(Array.isArray(c.to) ? c.to.includes(m.to) : m.to === c.to)) continue;
    if (c.mine && m.ctl !== p.idx) continue;
    if (!lkiIs(m, c.what)) continue;
    return m;
  }
  return null;
}
