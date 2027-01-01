// Cost parts as a table (FORGE-STUDY F4). Every non-mana part of a cost (rule 118, 602.2) is one entry: whether p can
// pay it now, and a short reason when they can't. Game.canPayCosts asks the table in this order, so its answers are
// exactly the ones it gave before; costProblems gives every reason at once, for a person asking why an ability or spell
// can't be used (Game.whyCantActivate). A new kind of cost is one new entry here.
import * as C50 from './cards50.js';
import { costNow66 } from './cards66.js';
import { canParts74 } from './play74.js';
import { canCtr77 } from './play77.js';

/** @typedef {{ key: string, ok: (g: any, p: any, o: any, c: any, pool: any) => boolean, why: (c: any) => string }} CostPart */

const plural = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** @type {CostPart[]} */
export const COST_PARTS = [
  // (rules 13: a player whose life total can't change can't pay life, 119.8)
  { key: 'life', ok: (g, p, o, c) => !(p.life <= c.life || (g.rules >= 13 && p.lifeLock) || C50.everybody50(g)), why: c => `pay ${c.life} life (you need more than ${c.life}, and a life total that can change)` },
  { key: 'discard', ok: (g, p, o, c, pool) => pool.discard.length >= c.discard.n, why: c => `discard ${plural(c.discard.n, 'card')}` },
  { key: 'sac', ok: (g, p, o, c, pool) => pool.sac.length >= c.sac.n, why: c => `sacrifice ${plural(c.sac.n, 'permanent')} of the right kind` },
  { key: 'exileGy', ok: (g, p, o, c, pool) => pool.exileGy.length >= c.exileGy, why: c => `exile ${plural(c.exileGy, 'card')} from your graveyard` },
  { key: 'tapOthers', ok: (g, p, o, c, pool) => pool.tapOthers.length >= c.tapOthers.n, why: c => `tap ${c.tapOthers.n} other untapped permanent${c.tapOthers.n === 1 ? '' : 's'} of the right kind` },
  { key: 'removeCounters', ok: (g, p, o, c) => o.counters >= c.removeCounters, why: c => `remove ${plural(c.removeCounters, 'counter')} from it` },
  { key: 'removeNamed', ok: (g, p, o, c) => (g.rules >= 77 ? canCtr77(g, o, c.removeNamed) : null) ?? Math.max(o.named?.[c.removeNamed.kind] || 0, o.counters) >= c.removeNamed.n, why: c => `remove ${c.removeNamed.n} ${c.removeNamed.kind} counter${c.removeNamed.n === 1 ? '' : 's'}` },
  // {Q} (untap this permanent, Pili-Pala): it has to be tapped, and like {T} it needs no summoning sickness
  { key: 'untapSelf', ok: (g, p, o) => !!(o.tapped && o.zone === 'battlefield' && g.canTapNow(p, o)), why: () => 'untap it ({Q}: it must be tapped, and not summoning sick)' },
  { key: 'bounce', ok: (g, p, o, c, pool) => !!pool.bounce.length, why: () => 'return a permanent you control to your hand' },
  { key: 'onBattlefield', ok: (g, p, o) => o.zone === 'battlefield', why: () => 'it must be on the battlefield' },
  { key: 'mill', ok: (g, p, o, c) => p.library.length >= c.mill, why: c => `mill ${plural(c.mill, 'card')}` },
  { key: 'untapOthers', ok: (g, p, o, c, pool) => pool.untapOthers.length >= c.untapOthers.n, why: c => `untap ${c.untapOthers.n} other permanent${c.untapOthers.n === 1 ? '' : 's'}` },
  { key: 'exileOwn', ok: (g, p, o, c, pool) => !!pool.exileOwn.length, why: () => 'exile a card you own of the right kind' },
  { key: 'removeAny', ok: (g, p, o, c, pool) => pool.removeAny.reduce((/** @type {number} */ s, /** @type {any} */ x) => s + Math.max(0, x.counters) + Object.values(x.named || {}).reduce((/** @type {number} */ a, /** @type {any} */ v) => a + Math.max(0, v), 0), 0) >= c.removeAny, why: c => `remove ${plural(c.removeAny, 'counter')} from among your permanents` },
  { key: 'forage', ok: (g, p, o) => !(p.graveyard.filter((/** @type {any} */ x) => x !== o).length < 3 && !p.battlefield.some((/** @type {any} */ x) => x.card.name === 'Food')), why: () => 'forage (exile three cards from your graveyard or sacrifice a Food)' },
  { key: 'energy', ok: (g, p, o, c) => (p.energy || 0) >= c.energy, why: c => `pay ${c.energy} energy` },
  { key: 'exert', ok: (g, p, o) => !o.exerted, why: () => 'exert it (it is already exerted)' },
  { key: 'c74', ok: (g, p, o, c) => canParts74(g, p, o, c.c74), why: () => 'pay its other costs' },
];

/** Which parts of cost c apply (the same conditions canPayCosts always used) @param {any} c @param {string} key */
const applies = (c, key) => (key === 'onBattlefield' ? !!(c.sacSelf || c.exileSelf || c.removeCounters || c.removeNamed || c.bounceSelf) : !!c[key]);

/** The parts of cost c that p can't pay now (empty: all payable) @param {any} g @param {any} p @param {any} o @param {any} c @param {any} [spell] @param {boolean} [first] stop at the first */
export function costProblems(g, p, o, c, spell = null, first = false) {
  if (!c) return [];
  c = costNow66(p, c);
  const pool = g.costPools(p, o, c, spell);
  const out = [];
  for (const part of COST_PARTS) {
    if (!applies(c, part.key) || part.ok(g, p, o, c, pool)) continue;
    out.push(part.why(c));
    if (first) break;
  }
  return out;
}
