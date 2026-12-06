// Card overrides as data (FORGE-STUDY F2, rules 52). Where the Oracle-text reader gets a card wrong or leaves part of it
// unread, the card gets an entry here instead of new hand-written code. An entry corrects the reading in three ways,
// applied in this order:
//   rewrite  [[pattern, replacement], ...]  the card's text before it is read (lower-case patterns, regex source):
//            words the reader already understands in place of words it doesn't
//   set      { field: value }  fx fields replaced after reading (spell, etb, abilities, ...: a list replaces the list)
//   add      { field: [items] }  items appended to fx lists
//   unread   'clear' to drop the unread lines the override covers (else they stay reported)
// Effects in set/add use the engine's own kinds, or kinds registered in the effect registry (registry.js) below.
// Every entry has `since`: the rules version it plays from. Never change an entry in place: a changed reading is a new
// entry with a higher `since` (the old one kept with `until`), so replays stay exact.
// Game.mk swaps in the overridden reading for games at rules >= the entry's since.

import { registerEffect } from './registry.js';
import { analyzeCard } from './effects.js';

/** @typedef {{ since: number, until?: number, note: string, rewrite?: [string, string][], set?: Record<string, any>, add?: Record<string, any[]>, unread?: 'clear' }} Override */

/** @type {Record<string, Override[]>} keyed by the card's lower-case name (the front face for double-faced cards) */
export const OVERRIDES = {
  'inspiring call': [{
    since: 52, note: 'draws one card for each creature you control with a +1/+1 counter on it; those creatures gain indestructible until end of turn',
    set: { spell: [{ k: 'ovDrawCountered', kw: 'indestructible' }] }, unread: 'clear',
  }],
  'taunt from the rampart': [{
    since: 52, note: 'goads every creature your opponents control, and until your next turn those creatures can\'t block',
    set: { spell: [{ k: 'goad', all: true }, { k: 'ovNoBlockUntilNext' }] }, unread: 'clear',
  }],
  'destiny spinner': [{
    since: 52, note: '{3}{G}: target land you control becomes an X/X Elemental creature with trample and haste until end of turn (X = enchantments you control)',
    add: { abilities: [{ cost: '{3}{G}', tap: false, sorcery: false, text: 'target land you control becomes an x/x elemental creature with trample and haste until end of turn.', effects: [{ k: 'ovAnimateOwnLand', tg: true, per: 'enchantment', kw: ['trample', 'haste'] }],
      costs: { mana: '{3}{G}', tap: false, life: 0, discard: null, discardHand: false, sacSelf: false, sac: null, exileSelf: false, exileGy: 0, tapOthers: null, removeCounters: 0, bounce: null }, sacSelf: false, life: 0, discard: 0 }] },
    unread: 'clear',
  }],
};

/** The entry a game at `rules` plays for this card, or null @param {any} card @param {number} rules */
export function overrideFor(card, rules) {
  const list = OVERRIDES[String(card?.frontName || card?.name || '').toLowerCase()];
  return list?.find(o => rules >= o.since && !(o.until && rules >= o.until)) || null;
}

const READ = new WeakMap();
/** The card with its overridden reading (cached per card and entry), or the card itself
 * @param {any} card @param {number} rules */
export function withOverride(card, rules) {
  const ov = overrideFor(card, rules);
  if (!ov) return card;
  let byOv = READ.get(card);
  if (!byOv) READ.set(card, byOv = new Map());
  if (byOv.has(ov)) return byOv.get(ov);
  /** @type {any} */
  const v = Object.create(Object.getPrototypeOf(card));
  for (const k of Reflect.ownKeys(card)) Object.defineProperty(v, k, /** @type {PropertyDescriptor} */ (Object.getOwnPropertyDescriptor(card, k)));
  let fx = card.fx;
  if (ov.rewrite?.length) {
    let text = String(card.text || '');
    for (const [re, to] of ov.rewrite) text = text.replace(new RegExp(re, 'gi'), to);
    Object.defineProperty(v, 'text', { value: text, enumerable: true, writable: true, configurable: true });
    fx = analyzeCard(v);
  }
  fx = { ...fx, unread: ov.unread === 'clear' ? [] : [...(fx.unread || [])] };
  for (const [k, val] of Object.entries(ov.set || {})) fx[k] = structuredClone(val);
  for (const [k, items] of Object.entries(ov.add || {})) fx[k] = [...(fx[k] || []), ...structuredClone(items)];
  fx.ov52 = ov.note;
  Object.defineProperty(v, 'fx', { value: fx, enumerable: true, writable: true, configurable: true });
  byOv.set(ov, v);
  return v;
}

// ---------- the effect kinds the overrides above use (registry.js)
const plus = (/** @type {any} */ o) => Math.max(0, o.counters || 0);

registerEffect('ovDrawCountered', {
  since: 52,
  describe: e => `draw a card for each creature you control with a +1/+1 counter; they gain ${e.kw} until end of turn`,
  async resolve(g, p, src, e) {
    const objs = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && plus(o) > 0);
    for (const o of objs) o.tempKw = new Set([...(o.tempKw || []), e.kw]);
    if (objs.length) g.draw(p, objs.length);
    g.log(`${g.cn(src)}: ${g.pn(p)} draws ${objs.length} (creatures with +1/+1 counters), which gain ${e.kw} until end of turn`, { kind: 'minor' });
  },
  aiWorth: (g, p) => 1.5 * p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && plus(o) > 0).length,
});

registerEffect('ovNoBlockUntilNext', {
  since: 52,
  describe: () => "until your next turn, creatures your opponents control can't block",
  async resolve(g, p, src) {
    for (const q of g.opponents(p)) for (const o of q.battlefield) if (o.fx.type.creature) o.noBlock52 = { by: p.idx, until: g.turn + g.alive().length };
    g.log(`${g.cn(src)}: creatures ${g.pn(p)}'s opponents control can't block until ${g.pn(p)}'s next turn`, { kind: 'minor' });
  },
});

registerEffect('ovAnimateOwnLand', {
  since: 52,
  describe: e => `target land you control becomes an X/X creature with ${e.kw.join(' and ')} until end of turn (X = ${e.per}s you control)`,
  targets: (g, p) => ({ objs: p.battlefield.filter((/** @type {any} */ o) => o.fx.type.land && g.canTarget(p, o)) }),
  async resolve(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (!o || o.zone !== 'battlefield' || o.controller !== p.idx || !o.fx.type.land) return;
    const x = p.battlefield.filter((/** @type {any} */ c) => g.isA(c, e.per)).length;
    await g.doEffect(p, o, { k: 'animate', p: x, t: x, kw: e.kw }, {}, 0);
  },
  aiWorth: (g, p, e) => p.battlefield.filter((/** @type {any} */ c) => g.isA(c, e.per)).length,
});
