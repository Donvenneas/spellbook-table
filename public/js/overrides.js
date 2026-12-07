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

/** (rules 58) a cards51.js effect of the rules 58 overrides below @param {string} id @param {Record<string, any>} [extra] */
const M58 = (id, extra = {}) => ({ k: 'c51', id, since: 58, ...extra });
// (rules 58) reported as unread, so coverage counts the card partial: a modal triggered or activated ability whose modes
// the engine chooses on resolution
const RESOLVE_MODES58 = 'modes are chosen as the ability resolves, not as it is put on the stack (700.2b): a known gap';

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
  // ---------- rules 58 (studio S3-1): modal cards whose reading had fewer modes than the "•" modes printed (a mode the
  // reader couldn't read was dropped without a word; coverage.mjs family check). Every printed mode, in printed order;
  // new effects are cards51.js kinds ending in 58.
  'return of the wildspeaker': [{
    since: 58, note: 'first mode: draw cards equal to the greatest power among non-Human creatures you control; the +3/+3 is for non-Human creatures only (before, the draw mode was dropped and Humans got +3/+3 too)',
    set: { modes: { n: 1, modes: [[M58('drawMaxPow58', { not: 'human' })], [M58('teamPump58', { p: 3, t: 3, not: 'human' })]] } },
  }],
  'rakdos charm': [{
    since: 58, note: "exiles target player's graveyard (before, every opponent's); third mode: each creature deals 1 damage to its controller (before, dropped)",
    set: { modes: { n: 1, modes: [[M58('exileGyOf58', { tg: 'player' })], [{ k: 'remove', mode: 'destroy', what: 'artifact' }], [M58('selfHurt58')]] } },
  }],
  'prismari command': [{
    since: 58, note: 'target player draws two cards, then discards two (before, you drew two); third mode: target player creates a Treasure (before, dropped)',
    set: { modes: { n: 2, modes: [[{ k: 'damage', n: 2, to: 'any target' }], [M58('loot58', { tg: 'player', n: 2 })], [M58('treasureFor58', { tg: 'player' })], [{ k: 'remove', mode: 'destroy', what: 'artifact' }]] } },
  }],
  "sheoldred's edict": [{
    since: 58, note: 'second mode: each opponent sacrifices a creature token (before, any creature); third mode: a planeswalker (before, dropped)',
    set: { modes: { n: 1, modes: [[{ k: 'edict', n: 1, nontoken: true, what: 'creature', that: false }], [M58('edict58', { what: 'token' })], [M58('edict58', { what: 'planeswalker' })]] } },
  }],
  'glissa sunslayer': [{
    since: 58, note: 'third mode: remove up to three counters from target permanent (before, dropped)',
    set: { combatDamage: [{ k: 'modal', n: 1, modes: [[{ k: 'draw', n: 1 }, { k: 'loseSelf', n: 1, since: 16 }], [{ k: 'remove', mode: 'destroy', what: 'enchantment' }], [M58('rmCounters58', { tg: 'permanent', n: 3 })]] }] },
    add: { unread: [RESOLVE_MODES58] },
  }],
  'aether channeler': [{
    since: 58, note: 'second mode: return another target nonland permanent to its owner\'s hand (before, dropped)',
    set: { etbModes: { n: 1, modes: [[{ k: 'token', n: 1, p: 1, t: 1, desc: 'white bird', kw: ['flying'] }], [{ k: 'bounce', what: 'nonland permanent', tr: { other: true } }], [{ k: 'draw', n: 1 }]] } },
  }],
  'crux of fate': [{
    since: 58, note: 'first mode: destroy all Dragon creatures (before, dropped)',
    set: { modes: { n: 1, modes: [[M58('wipeTribe58', { tribe: 'dragon' })], [{ k: 'wipe', mode: 'destroy', what: 'creatures', notTribe: 'dragon' }]] } },
  }],
  'ghalta and mavren': [{
    since: 58, note: 'first mode: a tapped and attacking X/X Dinosaur with trample, X the greatest power among other attacking creatures (before, dropped)',
    set: { watch: [{ ev: 'youAttack', effects: [{ k: 'modal', n: 1, modes: [[M58('dino58')], [{ k: 'token', n: 'X', p: 1, t: 1, desc: 'white vampire', kw: ['lifelink'], xw: { dyn: 'attackers', other: true } }]] }] }] },
    add: { unread: [RESOLVE_MODES58] },
  }],
  'drown in dreams': [{
    since: 58, note: 'target player draws X (before, you drew X); second mode: target player mills twice X cards (before, dropped)',
    set: { modes: { n: 1, modes: [[M58('drawT58', { tg: 'player', n: 'X' })], [M58('millT58', { tg: 'player', n: 'X', mult: 2 })]], up: { cond: { c: 'commander' }, n: 2 } } },
  }],
  'bow of nylea': [{
    since: 58, note: 'fourth mode: put up to four cards from your graveyard on the bottom of your library (before, dropped)',
    set: { abilities: [{ cost: '{1}{G}', tap: true, sorcery: false, text: 'modalx.', sacSelf: false, life: 0, discard: 0,
      costs: { mana: '{1}{G}', tap: true, life: 0, discard: null, discardHand: false, sacSelf: false, sac: null, exileSelf: false, exileGy: 0, tapOthers: null, removeCounters: 0, bounce: null },
      effects: [{ k: 'modal', n: 1, modes: [[{ k: 'counters', n: 1, on: 'target creature' }], [{ k: 'damage', n: 2, to: 'target creature', tr: { kw: ['flying'] } }], [{ k: 'gain', n: 3 }], [M58('gyBottom58', { n: 4 })]] }] }] },
    add: { unread: [RESOLVE_MODES58] },
  }],
  'eldrazi confluence': [{
    since: 58, note: 'first mode: target creature gets +3/-3 until end of turn (before, dropped); the same mode may be chosen more than once; the exile mode takes any nonland permanent and returns it tapped under its owner\'s control',
    set: { modes: { n: 3, same58: true, modes: [[M58('ptMod58', { tg: 'creature', p: 3, t: -3 })], [M58('blinkAny58', { tg: 'nonland' })],
      [{ k: 'token', n: 1, p: 1, t: 1, desc: 'colorless eldrazi scion', kw: [], text26: 'sacrifice this creature: add {c}.' }, { k: 'addMana', syms: ['C'], until: 26 }]] } },
  }],
  'kogla and yidaro': [{
    since: 58, note: 'first mode: it gains trample and haste until end of turn (before, dropped); channel shuffles the card into the library before the draw (before, it stayed in the graveyard)',
    set: { etbModes: { n: 1, modes: [[{ k: 'pumpSelf', p: 0, t: 0, kw: ['trample', 'haste'] }], [{ k: 'fight' }]] },
      channel: { cost: '{2}{R}{G}', effects: [{ k: 'remove', mode: 'destroy', what: 'artifact or enchantment', tr: { kinds: ['artifact', 'enchantment'] }, upTo: 1 }, { k: 'remove', mode: 'destroy', what: 'artifact or enchantment', dup: true }, M58('shuffleSelf58'), { k: 'draw', n: 1 }] } },
  }],
  'tooth and nail': [{
    since: 58, note: 'first mode finds up to two creature cards (before, one); second mode: put up to two creature cards from your hand onto the battlefield (before, dropped)',
    set: { modes: { n: 1, modes: [[M58('tutorN58', { n: 2, types: ['creature'] })], [{ k: 'fromHand', what: 'creature', n: 2 }]] } },
  }],
  "archenemy's charm": [{
    since: 58, note: 'second mode: return one or two creature and/or planeswalker cards from your graveyard to your hand (before, dropped); the third mode\'s lifelink goes on the target creature',
    set: { modes: { n: 1, modes: [[{ k: 'remove', mode: 'exile', what: 'creature or planeswalker', tr: { kinds: ['creature', 'planeswalker'] } }], [{ k: 'regrow', n: 2, types: ['creature', 'planeswalker'] }],
      [{ k: 'counters', n: 2, on: 'target creature', tr: { ctl: 'you' } }, { k: 'them27', kw: ['lifelink'] }]] } },
  }],
  'power conduit': [{
    since: 58, note: 'first mode: put a charge counter on target artifact (before, dropped)',
    set: { abilities: [{ cost: '', tap: true, sorcery: false, text: 'modalx.', sacSelf: false, life: 0, discard: 0,
      costs: { mana: '', tap: true, life: 0, discard: null, discardHand: false, sacSelf: false, sac: null, exileSelf: false, exileGy: 0, tapOthers: null, removeCounters: 0, bounce: null, removeAny: 1 },
      effects: [{ k: 'modal', n: 1, modes: [[M58('chargeOn58', { tg: 'artifact' })], [{ k: 'counters', n: 1, on: 'target creature' }]] }] }] },
    add: { unread: [RESOLVE_MODES58] },
  }],
  'tectonic giant': [{
    since: 58, note: 'second mode: exile the top two cards, choose one, you may play it until the end of your next turn (before, dropped)',
    set: { attack: [{ k: 'modal', n: 1, modes: [[{ k: 'damage', n: 3, to: 'each opponent' }], [M58('tectonic58')]] }] },
    add: { unread: [RESOLVE_MODES58] },
  }],
  'naya charm': [{
    since: 58, note: 'second mode: return target card from a graveyard to its owner\'s hand (before, dropped); the third taps the creatures of one target player (before, every opponent\'s)',
    set: { modes: { n: 1, modes: [[{ k: 'damage', n: 3, to: 'target creature' }], [M58('gyToHand58')], [M58('tapAllOf58', { tg: 'player' })]] } },
    add: { unread: ['the graveyard card is chosen as the mode resolves, not targeted as the spell is cast (601.2c): a known gap'] },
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
