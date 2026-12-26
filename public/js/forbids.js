// "Can't" and "must" rules in one place (FORGE-STUDY F3, rules 52). Every check that a permanent or player is forbidden
// to do something asks forbids(g, mode, ctx) besides its own older checks, so a new "can't" card needs one entry, not
// a new test in each module. Sources:
//   - marks an effect left on an object (o.noBlock52: "until your next turn, those creatures can't block")
//   - static rules on permanents, fx.cant52: [{ mode, who, what, note }] (card overrides, overrides.js), active while
//     the permanent is on the battlefield:
//       mode  'block' | 'attack' | 'cast' | 'gainLife' | 'draw'
//       who   'opponents' | 'you' | 'each'      whose creatures, spells or actions it applies to, seen from its owner
//       what  a kind for isA ('creature', 'planeswalker', ...) the object or spell must be (optional)
//   - timed rules on the game, g.cant52: [{ mode, who, what, by, until, note }] (until: the turn it ends at the start of)
// Games before rules 52 never ask, so they play as before.

/** @typedef {{ mode: string, who?: string, what?: string|string[], by?: number, until?: number, note?: string }} CantRule */

/** Does rule r (owned by player index `by`) apply to player q? @param {any} g @param {CantRule} r @param {number} by @param {any} q */
const appliesTo = (g, r, by, q) => {
  if (!q) return false;
  if (r.who === 'you') return q.idx === by;
  if (r.who === 'opponents') return g.opponents(g.players[by]).includes(q);
  return true;
};
/** @param {any} g @param {any} o @param {CantRule} r */
const fits = (g, o, r) => !r.what || !o || (Array.isArray(r.what) ? r.what.some(w => g.isA(o, w)) : g.isA(o, r.what));

/** Every active rule of a mode, with its owner @param {any} g @param {string} mode @returns {{ r: CantRule, by: number }[]} */
export function cantRules(g, mode) {
  if (!(g.rules >= 52)) return [];
  // (while the AI plans a fight the board stands still: the rules are gathered once, not for every pair of creatures)
  return g._ev ? g.evalMemo(`cant52:${mode}`, () => gather(g, mode)) : gather(g, mode);
}
/** @param {any} g @param {string} mode @returns {{ r: CantRule, by: number }[]} */
function gather(g, mode) {
  const out = [];
  for (const r of g.cant52 || []) if (r.mode === mode && !(r.until != null && g.turn >= r.until)) out.push({ r, by: /** @type {number} */ (r.by) });
  for (const q of g.players) if (!q.lost) for (const s of q.battlefield) for (const r of s.fx.cant52 || []) if (r.mode === mode) out.push({ r, by: s.controller });
  return out;
}

/** Is the action forbidden? ctx: { o (the object acting or targeted), p (the player acting), a (the attacker, for blocks) }
 * @param {any} g @param {string} mode @param {{ o?: any, p?: any, a?: any }} ctx */
export function forbids(g, mode, ctx) {
  if (!(g.rules >= 52)) return false;
  const o = ctx.o;
  if (mode === 'block' && o?.noBlock52 && g.turn < o.noBlock52.until) return true;
  const player = ctx.p || (o ? g.players[o.controller] : null);
  return cantRules(g, mode).some(({ r, by }) => appliesTo(g, r, by, player) && fits(g, o, r));
}

/** A timed rule from an effect (Single Combat: players can't cast creature spells until the end of your next turn)
 * @param {any} g @param {CantRule} r */
export function addCant(g, r) { (g.cant52 ||= []).push(r); }
