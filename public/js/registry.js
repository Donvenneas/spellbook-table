// The effect registry (FORGE-STUDY F1): one table where an effect kind keeps everything about itself in one place: how
// it resolves, what it may target, how it is described and what the AI thinks it is worth. The engine asks the table
// before its own long switches (resolve.js doEffect, legalTargets), so a kind added here needs no new branch anywhere.
// The kinds already handled by those switches stay there unchanged: nothing in old games or replays plays differently.
//
// A definition:
//   since      the rules version the kind plays from (older games skip it, as with every effect's `since`)
//   resolve    async (g, p, src, e, ctx, tgt, X) => void   X(v) turns 'X' or a counted amount into a number
//   targets    (g, p, e, src) => { objs?, players?, spells? }   what it may target (only when the effect targets)
//   describe   (e) => string   one line for the card's reading (describeFx, the card window)
//   aiTarget   (g, p, e, objs) => object | null   which of the legal objects the AI targets (else its most valuable own one)
//   aiWorth    (g, p, e, src, tgt) => number   rough value of resolving it now, for the AI's sequencing (ai.js)
// Card overrides (overrides.js) and later effect kinds register here.

/** @typedef {{ since?: number, resolve?: Function, targets?: Function, describe?: Function, aiWorth?: Function, aiTarget?: Function }} EffectDef */

/** @type {Map<string, EffectDef>} */
const REG = new Map();

/** @param {string} kind @param {EffectDef} def */
export function registerEffect(kind, def) {
  if (REG.has(kind)) throw new Error(`effect kind "${kind}" registered twice`);
  REG.set(kind, def);
  return def;
}

/** The definition of a kind when the game plays it (its rules version is reached), else null
 * @param {string} kind @param {number} [rules] */
export function effectDef(kind, rules = Infinity) {
  const d = REG.get(kind);
  return d && rules >= (d.since || 0) ? d : null;
}

export const registeredKinds = () => [...REG.keys()];

/** A line describing an effect from the registry, or null @param {any} e */
export function describeEffect(e) {
  const d = e && REG.get(e.k);
  try { return d?.describe ? d.describe(e) : null; } catch { return null; }
}

/** The AI's value of a registered effect, or null when the kind has no opinion
 * @param {any} g @param {any} p @param {any} e @param {any} src @param {any} [tgt] */
export function aiWorthOf(g, p, e, src, tgt) {
  const d = effectDef(e?.k, g.rules);
  if (!d?.aiWorth) return null;
  const v = Number(d.aiWorth(g, p, e, src, tgt));
  return Number.isFinite(v) ? v : null;
}
