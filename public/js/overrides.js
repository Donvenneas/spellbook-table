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
import { wipeWhere57, wipeWorth57 } from './cards51.js';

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
  // ---------- rules 57 (studio S2-2): misreadings found by the S1-3 coverage sample (tests/known-defects.json before)
  'untimely malfunction': [{
    since: 57, note: 'third mode: one or two target creatures can\'t block this turn (before, the mode was dropped)',
    set: { modes: { n: 1, modes: [[{ k: 'remove', mode: 'destroy', what: 'artifact' }], [{ k: 'redirect' }], [{ k: 'noBlock' }, { k: 'noBlock', upTo: 1, more: true }]] } },
  }],
  "vanquisher's banner": [{
    since: 57, note: 'draws only for a creature spell of the chosen type (before, every creature spell)',
    set: { onCast: { what: 'chosen', creature57: true, effects: [{ k: 'ifCreatureSpell57', effects: [{ k: 'draw', n: 1 }] }] } },
  }],
  'selvala, heart of the wilds': [{
    since: 57, note: "the entering creature's controller may draw, only if its power is greater than each other creature's (before, Selvala's controller always drew)",
    set: { watch: [{ ev: 'enter', what: 'creature', nontoken: false, other: true, ctl: 'any', effects: [{ k: 'selvala57' }] }] },
  }],
  'fell the mighty': [{
    since: 57, note: "destroys only the creatures with power greater than the target creature's (before, every creature)",
    set: { spell: [{ k: 'c51', id: 'fell57', tg: 'creature', since: 57 }] }, unread: 'clear',
  }],
  'expel the interlopers': [{
    since: 57, note: 'a number from 0 to 10 is chosen; destroys only the creatures with at least that much power (before, every creature)',
    set: { spell: [{ k: 'c51', id: 'expel57', since: 57 }] }, unread: 'clear',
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

// ---------- rules 57 (studio S2-2): kinds the reader (effects.js) and the overrides above use
/** @param {any} w */
const withText = w => (w.noCounters ? 'no counters on them' : `${w.stat === 'mv' ? 'mana value' : w.stat} ${w.n} or ${w.cmp === 'le' ? 'less' : 'greater'}`);
/** Does a permanent fit a wipe's "with …" words (effects.js wipeWith57)? @param {any} g @param {any} o @param {any} w */
function withFits(g, o, w) {
  if (w.noCounters) return !(o.counters > 0) && !(o.counters < 0) && !Object.values(o.named || {}).some(v => Number(v) > 0);
  const v = w.stat === 'mv' ? o.card.cmc || 0 : w.stat === 'power' ? g.power(o) : g.toughness(o);
  return w.cmp === 'le' ? v <= w.n : v >= w.n;
}
/** @param {any} o @param {any} src @param {string} what */
const wipeHit = (o, src, what) => {
  const t = o.fx.type;
  return { creatures: t.creature, 'other creatures': t.creature && o !== src, 'nonland permanents': !t.land, artifacts: t.artifact, enchantments: t.enchantment, 'artifacts and enchantments': t.artifact || t.enchantment }[what] || false;
};
// "Destroy all creatures with mana value 3 or less" (Austere Command), "with power 4 or greater" (Elspeth, Sun's Champion)
registerEffect('wipe57', {
  since: 57,
  describe: e => `${e.mode} all ${e.what} with ${withText(e.with)}`,
  async resolve(g, p, src, e) {
    const n = wipeWhere57(g, p, src, e, o => wipeHit(o, src, e.what) && withFits(g, o, e.with));
    g.log(`${g.cn(src)} ${e.mode === 'exile' ? 'exiles' : 'destroys'} all ${e.what} with ${withText(e.with)} — ${n} permanent${n === 1 ? '' : 's'} gone`, { kind: 'removal' });
    await g.beat(0.8);
  },
  aiWorth: (g, p, e, src) => wipeWorth57(g, p, o => wipeHit(o, src, e.what) && withFits(g, o, e.with), e.mode),
});

// Mystic Forge: "Exile the top card of your library." (no permission to play it)
registerEffect('exileTop57', {
  since: 57,
  describe: e => `exile the top ${e.n === 1 ? 'card' : `${e.n} cards`} of your library`,
  async resolve(g, p, src, e) {
    const got = [];
    for (let k = 0; k < (e.n || 1) && p.library.length; k++) { const c = p.library[p.library.length - 1]; g.move(c, 'exile'); got.push(c); }
    if (got.length) g.log(`${g.pn(p)} exiles ${got.map(c => g.cn(c)).join(', ')} from the top of their library (${g.cn(src)})`, { kind: 'minor' });
  },
  aiWorth: () => -0.5,
});

// Sensei's Divining Top: "…, then put ~ on top of its owner's library"
registerEffect('topSelf57', {
  since: 57,
  describe: () => "put it on top of its owner's library",
  async resolve(g, p, src) {
    if (src.zone !== 'battlefield') return;
    g.move(src, 'library');
    g.log(`${g.cn(src)} is put on top of its owner's library`, { kind: 'minor' });
  },
  aiWorth: () => -0.3,
});

// Vanquisher's Banner: the cast trigger's words "a creature spell of the chosen type" (the engine's 'chosen' checks the type)
registerEffect('ifCreatureSpell57', {
  since: 57,
  describe: e => `if it's a creature spell: ${e.effects.map((/** @type {any} */ x) => x.k).join(', ')}`,
  async resolve(g, p, src, e, ctx) {
    const o = ctx?.trig?.o;
    if (!o?.fx?.type?.creature) return;
    for (const [i, x] of e.effects.entries()) await g.doEffect(p, src, x, ctx, i);
  },
  aiWorth: () => 1,
});

// Selvala, Heart of the Wilds: "Whenever another creature enters, its controller may draw a card if its power is greater
// than each other creature's power" (checked as it resolves; the creature's last known power if it has left)
registerEffect('selvala57', {
  since: 57,
  describe: () => "the entering creature's controller may draw a card if its power is greater than each other creature's power",
  async resolve(g, p, src, e, ctx) {
    const o = ctx?.trig?.o;
    if (!o) return;
    const on = o.zone === 'battlefield';
    const pow = on ? g.power(o) : o.lki?.power;
    const q = g.players[on ? o.controller : o.lki?.controller ?? o.controller];
    if (pow == null || !q || q.lost) return;
    const bigger = g.alive().flatMap((/** @type {any} */ r) => r.battlefield).filter((/** @type {any} */ c) => c !== o && c.fx.type.creature).every((/** @type {any} */ c) => g.power(c) < pow);
    if (!bigger) { g.log(`${g.cn(src)}: ${g.cn(o)}'s power isn't greater than each other creature's, no card`, { kind: 'minor' }); return; }
    // (an AI seat with an empty library doesn't draw itself out of the game: 704.5b)
    let yes = q.library.length > 0;
    if (q.agent.human && q.agent.ui && !g.sim) {
      const r = await q.agent.ui.ask(`${g.cn(src)}: draw a card?`, { buttons: [{ label: 'Draw', value: 'yes', primary: true }, { label: 'No', value: 'no' }] });
      yes = r?.button === 'yes';
    }
    if (yes) { g.draw(q, 1); g.log(`${g.pn(q)} draws a card (${g.cn(src)})`, { kind: 'minor' }); }
  },
  aiWorth: () => 0.5,
});
