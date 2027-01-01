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
import { refine65 } from './cards65.js';
import { refine66 } from './cards66.js';
import { refine67 } from './cards67.js';
import { wipeWhere57, wipeWorth57 } from './cards51.js';
import { pactPayable59 } from './mana.js';

/** (rules 58) a cards51.js effect of the rules 58 overrides below @param {string} id @param {Record<string, any>} [extra] */
const M58 = (id, extra = {}) => ({ k: 'c51', id, since: 58, ...extra });
/** (rules 59) a cards51.js effect of the rules 59 overrides below @param {string} id @param {Record<string, any>} [extra] */
const M59 = (id, extra = {}) => ({ k: 'c51', id, since: 59, ...extra });
/** (rules 60) a cards51.js effect of the rules 60 overrides below @param {string} id @param {Record<string, any>} [extra] */
const M60 = (id, extra = {}) => ({ k: 'c51', id, since: 60, ...extra });
/** (rules 60) an activated ability for set / add (the shape effects.js gives one) @param {string} cost @param {boolean} tap @param {string} text @param {any[]} effects @param {Record<string, any>} [extra] */
const AB60 = (cost, tap, text, effects, extra = {}) => ({ cost, tap, sorcery: false, text, effects, ...extra,
  costs: { mana: cost, tap, life: 0, discard: null, discardHand: false, sacSelf: false, sac: null, exileSelf: false, exileGy: 0, tapOthers: null, removeCounters: 0, bounce: null }, sacSelf: false, life: 0, discard: 0 });
/** (rules 59) "any number of target players / opponents": the effect once per possible target (a game has at most nine
 * players), each "up to one" (cards51.js anyLeft59) @param {string} id @param {string} tg @param {number} n @param {string} grp59 */
const ANY59 = (id, tg, n, grp59) => Array.from({ length: n }, (_, i) => M59(id, { tg, i, upTo: 1, grp59 }));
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
  // ---------- rules 59 (studio S4-2): the modal cards S3-1 left, which needed engine pieces (cards51.js kinds ending in
  // 59): a spell as the target of an effect other than a counter, "any number of target players", "choose one that
  // hasn't been chosen this turn", triggers that decide for themselves (w.m59), Role tokens
  'hullbreaker horror': [{
    since: 59, note: "choose up to one (before, exactly one); first mode: return target spell you don't control to its owner's hand (before, dropped)",
    set: { onCast: { what: 'any', effects: [{ k: 'modal', n: 1, min58: 0, modes: [[M59('bounceSpell59', { tg: 'spellNotMine59' })], [{ k: 'bounce', what: 'nonland permanent' }]] }] } },
  }],
  'will of the abzan': [{
    since: 59, note: 'first mode: any number of target opponents each sacrifice a creature with the greatest power among their creatures and lose 3 life (before, dropped)',
    set: { modes: { n: 1, modes: [ANY59('abzanEdict59', 'oppAny59', 8, 'abzan'), [{ k: 'reanimate', types: ['creature'] }]], up: { cond: { c: 'commander' }, n: 2 } } },
  }],
  'thraben charm': [{
    since: 59, note: "first mode: damage equal to twice the number of creatures you control to target creature; third: exile any number of target players' graveyards (before, both dropped)",
    set: { modes: { n: 1, modes: [[M59('dmgTwice59', { tg: 'creature' })], [{ k: 'remove', mode: 'destroy', what: 'enchantment' }], ANY59('exileGyAny59', 'playerAny59', 9, 'gy')] } },
  }],
  'tiller engine': [{
    since: 59, note: 'triggers only for a land you control that enters tapped (before, any land); first mode: untap that land (before, dropped)',
    set: { landfallModes: null },
    add: { watch: [{ ev: 'enter', what: 'land', ctl: 'you', m59: 'enteredTapped59', effects: [{ k: 'modal', n: 1, modes: [[M59('untapThat59')], [{ k: 'tap', what: 'nonland permanent', n: 1, tr: { ctl: 'opp' } }]] }] }] },
  }],
  'parapet thrasher': [{
    since: 59, until: 63, note: "Dragons dealing combat damage to an opponent, once for each opponent; a mode can't be chosen twice in a turn; the artifact is that opponent's; second mode: 4 damage to each other opponent (before, dropped)",
    set: { watch: [{ ev: 'allyCombat', what: 'dragon', m59: 'dragonsHitOpp59', effects: [{ k: 'modal', n: 1, modes: [[M59('destroyThatArt59', { tg: 'thatOppArtifact59', slot59: 0 })], [M59('dmgOtherOpps59', { tg: 'modeFree59', slot59: 1 })], [M59('impulse59', { tg: 'modeFree59', slot59: 2 })]] }] }] },
  }, {
    // (rules 63, Sprint 8) the same play; the second mode is marked "other" (other62) for the coverage MISREAD check only
    since: 63, note: "Dragons dealing combat damage to an opponent, once for each opponent; a mode can't be chosen twice in a turn; the artifact is that opponent's; second mode: 4 damage to each other opponent (before, dropped)",
    set: { watch: [{ ev: 'allyCombat', what: 'dragon', m59: 'dragonsHitOpp59', effects: [{ k: 'modal', n: 1, modes: [[M59('destroyThatArt59', { tg: 'thatOppArtifact59', slot59: 0 })], [M59('dmgOtherOpps59', { tg: 'modeFree59', slot59: 1, other62: true })], [M59('impulse59', { tg: 'modeFree59', slot59: 2 })]] }] }] },
  }],
  'charming scoundrel': [{
    since: 59, note: 'third mode: a Wicked Role token attached to target creature you control (before, dropped)',
    set: { etbModes: { n: 1, modes: [[{ k: 'draw', n: 1, until: 26 }, { k: 'discardSelf', n: 1, since: 26 }, { k: 'draw', n: 1, since: 26 }], [{ k: 'treasure', n: 1 }], [M59('role59', { tg: 'ownCreature59', role: 'wicked' })]] } },
  }],
  // ---------- rules 60 (studio S5-2): misreads the Sprint 4 coverage sample found (tests/known-defects.json before).
  // Bident of Thassa, Bojuka Bog and Storm-Kiln Artist are read right by effects.js itself from rules 60 (their
  // families: "attack this turn if able", "exile target player's graveyard", magecraft on copies)
  'amulet of vigor': [{
    since: 60, note: "a trigger: whenever a permanent you control enters tapped, untap it (before, a replacement: lands you control enter untapped, which enters-tapped triggers such as Tiller Engine's never saw)",
    set: { landsUntapped: null },
    add: { watch: [{ ev: 'enter', m59: 'enteredTappedAny60', effects: [M60('untapThat59')] }] },
  }],
  'blackblade reforged': [{
    since: 60, until: 61, note: 'equipped creature gets +1/+1 for each land you control (before, +1/+1); Equip legendary creature {3} (before, any creature); Equip {7} (before, unread)',
    set: { attachBuff: { p: 0, t: 0, kw: [] }, attachPer60: { p: 1, t: 1, what: 'land' }, equip: '{3}', equipLegend60: true },
    add: {
      abilities: [AB60('{7}', false, 'equip {7}', [M60('equip60', { tg: 'equipTarget60' })], { sorcery: true })],
      // (the {7} line is an ability of its own: what changes equip costs, Puresteel Paladin, Bruenor Battlehammer, the
      // AI's equip planning, sees only the legendary {3} line)
      unread: ["Equip {7} is not seen as an equip ability by effects that change equip costs (Bruenor Battlehammer), and Puresteel Paladin's Equip {0} keeps the legendary-only restriction (702.6d): a known gap"],
    },
  }, {
    since: 61, note: "equipped creature gets +1/+1 for each land you control; two equip lines, Equip legendary creature {3} and Equip {7}: Game.equipCost takes the cheapest the target allows, and Puresteel Paladin's Equip {0}, Bruenor Battlehammer and Zirda apply to each (before, the {7} line was an ability of its own they didn't see)",
    set: { attachBuff: { p: 0, t: 0, kw: [] }, attachPer60: { p: 1, t: 1, what: 'land' }, equip: '{3}', equipLegend61: '{3}', equipAny61: '{7}' }, unread: 'clear',
  }],
  'three tree city': [{
    since: 60, until: 61, note: '{T}: Add {C} (before, any color); {2}, {T}: choose a color, add that much of it for each creature of the chosen type you control (before, merged into the first line, free)',
    set: { mana: { amount: 1, colors: ['C'], sac: false } },
    add: { abilities: [AB60('{2}', true, 'choose a color. add an amount of mana of that color equal to the number of creatures you control of the chosen type.', [M60('treeMana60')])] },
  }, {
    since: 61, note: "{T}: Add {C}; {2}, {T}: choose a color, add that much of it for each creature of the chosen type you control: a mana ability (605.1a): it doesn't use the stack and pays costs (mana.js treeUnits61, four or more creatures); before, it went on the stack",
    set: { mana: { amount: 1, colors: ['C'], sac: false, tree61: true, filter57: { cost: 2, gross: 1 } } },
    add: { abilities: [AB60('{2}', true, 'choose a color. add an amount of mana of that color equal to the number of creatures you control of the chosen type.', [M60('treeMana60')], { mana61: true })] },
  }],
  // ---------- rules 61 (studio Sprint 6): misreads the Sprint 5 sample found (tests/known-defects.json before). Warren
  // Soultrader, Snakeskin Veil, Utopia Sprawl, Yavimaya, City of Brass and Rhythm of the Wild's "creature spells" are read
  // or played right by the engine itself from rules 61 (sacOutlet.life61, pumpTrig after a target, zones.js enchantOk61,
  // mana.js isA land types, loseSelf.dmg61, effects.js protWhat61)
  'phyrexian tower': [{
    since: 61, note: '{T}: Add {C} (before, one mana of {B} or {C}); the sacrifice line still adds {B}{B}',
    set: { mana: { amount: 1, colors: ['C'], sac: false } },
  }],
  dispatch: [{
    since: 61, note: 'metalcraft exiles that creature, the one it tapped (before, a second creature chosen as it resolved)',
    set: { spell: [{ k: 'tap', what: 'creature', n: 1 }, { k: 'if', cond: { c: 'control', n: 3, what: 'artifact' }, effects: [{ k: 'exileThat61', since: 61 }] }] },
  }],
  'rhythm of the wild': [{
    since: 61, note: 'riot is a choice as each nontoken creature enters under your control: a +1/+1 counter or haste (zones.js riot61; before, an anthem keyword that did nothing); only creature spells can\'t be countered (before, every spell)',
    set: { anthem: null, teamRiot: true },
  }],
  'ashling, flame dancer': [{
    since: 61, note: 'the second resolution each turn deals 2 damage to each opponent and each creature they control (before, the opponents only); the third adds {R}{R}{R}{R} (before, every resolution)',
    set: { onCast: { what: 'instant or sorcery', copy60: true, effects: [{ k: 'discardSelf', n: 1 }, { k: 'draw', n: 1 }, { k: 'ashling61', since: 61 }] } },
  }],
  'charismatic conqueror': [{
    since: 61, note: "triggers only for an artifact or creature an opponent controls that enters untapped; its controller may tap it, and only if they don't you create the Vampire (before, the words didn't match and it never triggered)",
    set: { watch: [{ ev: 'enter', what: 'artifact or creature', nontoken: false, other: false, ctl: 'opp', untapped61: true, effects: [{ k: 'conqueror61', since: 61 }] }] },
  }],
  'galvanic iteration': [{
    since: 61, note: 'a delayed trigger: when you next cast an instant or sorcery spell this turn, copy that spell (before, an immediate copy of nothing)',
    set: { spell: [{ k: 'nextCopy61', since: 61 }] },
  }],
  // ---------- rules 62 (studio Sprint 7): misreads the Sprint 6 family check found (tests/known-defects.json before).
  // Variable mana amounts, Springleaf Drum, Horizon of Progress, Chromatic Lantern, Prismatic Omen, Overmaster, Xenagos,
  // Legion Leadership and Kaya's Ghostform are read or played right by the reader and the engine themselves from rules 62
  // (effects.js manaDyn62, line62, tapCreature62, landTypes62, allTypes62, uncounterNext what62, doublePT plusX62 / kw62,
  // attachedDies exile62; mana.js units)
  'the world tree': [{
    since: 62, note: '{T}: Add {G} (before, any color); with six or more lands, lands you control (this one too) also tap for any color',
    set: { mana: { amount: 1, colors: ['G'], sac: false } },
  }],
  twinferno: [{
    since: 62, note: 'first mode: a delayed trigger, when you next cast an instant or sorcery spell this turn, copy that spell (before, a copy of nothing)',
    set: { modes: { n: 1, modes: [[{ k: 'nextCopy61', since: 61 }], [{ k: 'pump', p: 0, t: 0, kw: ['double strike'], tr: { ctl: 'you' } }]] } },
  }],
  'herd heirloom': [{
    since: 62, note: '{T}: until end of turn, target creature you control with power 4 or greater gains trample and "Whenever this creature deals combat damage to a player, draw a card" (before, it drew a card at once)',
    set: { abilities: [AB60('', true, 'until end of turn, target creature you control with power 4 or greater gains trample and "whenever ~ deals combat damage to a player, draw a card."', [{ k: 'heirloom62', tg: true, since: 62 }])] },
  }],
  'hidden hideout': [{
    since: 62, note: "{2}, {T}: only a creature you control with a counter on it can be the target (before, any creature you control)",
    set: { abilities: [AB60('{2}', true, 'target creature you control with a counter on it gains lifelink until end of turn.', [{ k: 'pump', p: 0, t: 0, kw: ['lifelink'], tr: { ctl: 'you', counter62: true } }])] },
  }],
  'kazuul, tyrant of the cliffs': [{
    since: 62, note: "the Ogre comes only if the attacking creature's controller doesn't pay {3} (118.12; before, it always came)",
    set: { watch: [{ ev: 'allyAttacks', who: 'opp', atMe: true, effects: [{ k: 'kazuul62', since: 62 }] }] },
  }],
  'gift of immortality': [{
    since: 62, note: "the creature returns under its owner's control; the Aura returns attached to it at the beginning of the next end step (before, at once, unattached, and straight to the graveyard)",
    set: { watch: [{ ev: 'attachedDies', effects: [{ k: 'gift62', since: 62 }] }] },
  }],
  'super state': [{
    since: 62, note: 'enchanted creature has base power and toughness 9/9 (layer 7b) and flying, first strike, trample and haste (before, nothing)',
    set: { attachSet: { p: 9, t: 9 }, attachBuff: { p: 0, t: 0, kw: ['flying', 'first strike', 'trample', 'haste'] } },
  }],
  'mechanized production': [{
    since: 62, note: 'each upkeep, a token copy of the enchanted artifact; then you win with eight or more artifacts that share a name (before, no token, and any eight artifacts won)',
    set: { upkeep: [{ k: 'mechProd62', since: 62 }] },
  }],
  'etali, primal storm': [{
    since: 62, note: "exiles the top card of each player's library, then you may cast any number of spells from among them without paying their mana costs (before, only your own top card, cast by paying)",
    set: { attack: [{ k: 'etali62', since: 62 }] },
  }],
  "jeska's will": [{
    since: 62, note: "first mode: {R} for each card in target opponent's hand: the opponent is a target (player hexproof is checked; before, the biggest hand, no target)",
    set: { modes: { n: 1, modes: [[{ k: 'jeska62', tg: true, since: 62 }], [{ k: 'impulse', n: 3, next: false }]], up: { cond: { c: 'commander' }, n: 2 } } },
  }],
  // ---------- rules 63 (studio Sprint 8)
  'glittering stockpile': [{
    since: 63, note: '{T}: Add {R} and put a stash counter on it (before, one mana of any color and no counter); {T}, Sacrifice it: X mana of any one color, X its stash counters (before, unread). The payment planner taps it for {R} only; the sacrifice line is an ability to activate',
    set: { mana: { amount: 1, colors: ['R'], sac: false, stash63: true } },
    add: { abilities: [((/** @type {any} */ ab) => ({ ...ab, sacSelf: true, costs: { ...ab.costs, sacSelf: true } }))(AB60('', true, 'add x mana of any one color, where x is the number of stash counters on ~.', [{ k: 'addManaN', n: { dyn: 'namedLki63', kind: 'stash' }, line63: { colors: ['W', 'U', 'B', 'R', 'G'], one: true } }]))] },
  }],
  "conqueror's flail": [{
    since: 62, note: 'equipped creature gets +1/+1 for each color among permanents you control (before, a flat +1/+1); the "opponents can\'t cast spells during your turn" line as before',
    set: { attachBuff: { p: 0, t: 0, kw: [] }, attachColors62: true },
  }],
  'heaped harvest': [{
    since: 62, note: '"and when you sacrifice it": the basic land search happens when it is sacrificed too (before, only as it entered)',
    set: { selfSac62: [{ k: 'rampLand', n: 1, bf: true, tapped: true, split: false, basic: true, subs: null }] },
  }],
  'thran power suit': [{
    since: 62, note: 'equipped creature gets +1/+1 for each Aura and Equipment attached to it (before, a flat +1/+1); ward {2} as before',
    set: { attachBuff: { p: 0, t: 0, kw: [] }, attachEach62: true },
  }],
};

// (rules 59, 700.2b) modal triggered and activated abilities choose their modes as they go on the stack
// (triggers.js modesNow59): the rules 58 entries that reported the gap end at 59, and the same reading follows without it
for (const list of Object.values(OVERRIDES)) {
  const old = list.find(e => e.since === 58 && e.add?.unread?.includes(RESOLVE_MODES58));
  if (!old) continue;
  old.until = 59;
  const { add, until, ...rest } = old;
  /** @type {Override} */ const next = { ...rest, since: 59, note: `${old.note}; its modes are chosen as it goes on the stack (700.2b)` };
  // (coverage-auditor) Tectonic Giant also triggers when it becomes the target of a spell an opponent controls
  if (list === OVERRIDES['tectonic giant']) next.add = { watch: [{ ev: 'targeted', self: true, oppSpell59: true, effects: old.set?.attack }] };
  // (coverage-auditor) Bow of Nylea's fourth mode picks its graveyard cards as it resolves, like Naya Charm's
  if (list === OVERRIDES['bow of nylea']) next.add = { unread: ["the fourth mode's graveyard cards are chosen as it resolves, not targeted as the ability is activated (601.2c): a known gap"] };
  list.push(next);
}

/** The entry a game at `rules` plays for this card, or null @param {any} card @param {number} rules */
export function overrideFor(card, rules) {
  const list = OVERRIDES[String(card?.frontName || card?.name || '').toLowerCase()];
  return list?.find(o => rules >= o.since && !(o.until && rules >= o.until)) || null;
}

const READ = new WeakMap(), FACES74 = /** @type {Map<number, WeakMap<any, any>>} */ (new Map());
/** a copy with every property, hidden ones too, and some of them changed @param {any} card @param {[string, any][]} own */
function clone74(card, own) {
  const v = Object.create(Object.getPrototypeOf(card)), m = new Map(own);
  for (const k of Reflect.ownKeys(card)) if (!m.has(/** @type {string} */ (k))) Object.defineProperty(v, k, /** @type {PropertyDescriptor} */ (Object.getOwnPropertyDescriptor(card, k)));
  for (const [k, b] of m) Object.defineProperty(v, k, { value: b, enumerable: false, configurable: true, writable: true });
  return v;
}
/** (rules 74) the card whose other faces (back, adventure, second half, the first half of a split card) have their corrected
 * readings too; before, only the front as a whole had
 * @param {any} card a card withOverride has seen @param {number} rules */
export function withFaces74(card, rules) {
  let seen = FACES74.get(rules); if (!seen) FACES74.set(rules, seen = new WeakMap());
  let v = seen.get(card); if (v) return v;
  const better = (/** @type {any} */ c) => withOverride(c.v51 || c.v26 || c, rules);
  const read = /** @type {[string, any][]} */ (['backCard', 'altFace', 'prepareFace'].filter(k => card[k]?.fx).map(k => [k, better(card[k])]).filter(([k, b]) => b !== card[k]));
  const half = card.frontHalf, half1 = half && better(half);
  v = read.length || (half && (half1 !== half)) ? clone74(card, half ? [...read, ['frontHalf', half1]] : read) : card;
  if (v !== card && half) v.frontHalf = clone74(half1, [['altFace', v.altFace], ['wholeCard', v]]);
  seen.set(card, v); return v;
}
/** The card with its overridden reading (cached per card and entry), or the card itself
 * @param {any} card @param {number} rules */
export function withOverride(card, rules) {
  const v = withOverride0(card, rules);
  if (rules < 65) return v;
  // (rules 65) then the corrections of cards65.js, cached like the entries
  let r = REFINED.get(v);
  if (!r) REFINED.set(v, r = refine65(v));
  if (rules < 66) return r;
  // (rules 66) and those of cards66.js
  let r66 = REFINED66.get(r);
  if (!r66) REFINED66.set(r, r66 = refine66(r));
  if (rules < 67) return r66;
  // (rules 67) and the lines the second reader reads (cards67.js)
  let r67 = REFINED67.get(r66);
  if (rules < 68) { if (!r67) REFINED67.set(r66, r67 = refine67(r66, c => refine66(refine65(c)))); return r67; }
  // (rules 68) and the words reader68.js adds, read together with it
  if (rules >= 81) { let r81 = REFINED81.get(r66); if (!r81) REFINED81.set(r66, r81 = refine67(r66, c => refine66(refine65(c)), 81)); return r81; }
  if (rules >= 80) { let r80 = REFINED80.get(r66); if (!r80) REFINED80.set(r66, r80 = refine67(r66, c => refine66(refine65(c)), 80)); return r80; }
  if (rules >= 79) { let r79 = REFINED79.get(r66); if (!r79) REFINED79.set(r66, r79 = refine67(r66, c => refine66(refine65(c)), 79)); return r79; }
  if (rules >= 78) { let r78 = REFINED78.get(r66); if (!r78) REFINED78.set(r66, r78 = refine67(r66, c => refine66(refine65(c)), 78)); return r78; }
  if (rules >= 77) { let r77 = REFINED77.get(r66); if (!r77) REFINED77.set(r66, r77 = refine67(r66, c => refine66(refine65(c)), 77)); return r77; }
  if (rules >= 76) { let r76 = REFINED76.get(r66); if (!r76) REFINED76.set(r66, r76 = refine67(r66, c => refine66(refine65(c)), 76)); return r76; }
  if (rules >= 75) { let r75 = REFINED75.get(r66); if (!r75) REFINED75.set(r66, r75 = refine67(r66, c => refine66(refine65(c)), 75)); return r75; }
  if (rules >= 74) { let r74 = REFINED74.get(r66); if (!r74) REFINED74.set(r66, r74 = refine67(r66, c => refine66(refine65(c)), 74)); return r74; }
  if (rules >= 73) { let r73 = REFINED73.get(r66); if (!r73) REFINED73.set(r66, r73 = refine67(r66, c => refine66(refine65(c)), 73)); return r73; }
  if (rules >= 72) { let r72 = REFINED72.get(r66); if (!r72) REFINED72.set(r66, r72 = refine67(r66, c => refine66(refine65(c)), 72)); return r72; }
  if (rules >= 71) { let r71 = REFINED71.get(r66); if (!r71) REFINED71.set(r66, r71 = refine67(r66, c => refine66(refine65(c)), 71)); return r71; }
  if (rules >= 70) { let r70 = REFINED70.get(r66); if (!r70) REFINED70.set(r66, r70 = refine67(r66, c => refine66(refine65(c)), 70)); return r70; }
  if (rules >= 69) { let r69 = REFINED69.get(r66); if (!r69) REFINED69.set(r66, r69 = refine67(r66, c => refine66(refine65(c)), 69)); return r69; }
  let r68 = REFINED68.get(r66);
  if (!r68) REFINED68.set(r66, r68 = refine67(r66, c => refine66(refine65(c)), 68));
  return r68;
}
const REFINED67 = new WeakMap(), REFINED68 = new WeakMap(), REFINED69 = new WeakMap(), REFINED70 = new WeakMap(), REFINED71 = new WeakMap(), REFINED72 = new WeakMap(), REFINED73 = new WeakMap(), REFINED74 = new WeakMap(), REFINED75 = new WeakMap(), REFINED76 = new WeakMap(), REFINED77 = new WeakMap(), REFINED78 = new WeakMap(), REFINED79 = new WeakMap(), REFINED80 = new WeakMap(), REFINED81 = new WeakMap();
const REFINED = new WeakMap(), REFINED66 = new WeakMap();
/** @param {any} card @param {number} rules */
function withOverride0(card, rules) {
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

// ---------- rules 61 (studio Sprint 6): kinds the overrides above use
// Ashling, Flame Dancer: "If this is the second time this ability has resolved this turn, Ashling deals 2 damage to each
// opponent and each creature they control. If it's the third time, add {R}{R}{R}{R}." One count per resolution (the
// last part of the ability); the damage is dealt at once, then state-based actions
registerEffect('ashling61', {
  since: 61,
  describe: () => 'second time this turn: 2 damage to each opponent and each creature they control; third time: add {R}{R}{R}{R}',
  async resolve(g, p, src, e, ctx) {
    const r = src.ashling61?.turn === g.turn ? src.ashling61 : (src.ashling61 = { turn: g.turn, n: 0 });
    r.n++;
    if (r.n === 2) {
      const opps = g.opponents(p), objs = opps.flatMap((/** @type {any} */ q) => q.battlefield).filter((/** @type {any} */ o) => o.fx.type.creature);
      for (const q of opps) g.damagePlayer(q, 2, src, false);
      for (const o of objs) g.damageObj(o, 2, src);
      g.log(`${g.cn(src)} deals 2 damage to each opponent and each creature they control (the second time this turn)`, { kind: 'damage' });
    } else if (r.n === 3) await g.doEffect(p, src, { k: 'addMana', syms: ['R', 'R', 'R', 'R'] }, ctx, 0);
  },
  aiWorth: (g, p, e, src) => {
    const n = src?.ashling61?.turn === g.turn ? src.ashling61.n : 0;
    return n === 1 ? 1 + g.opponents(p).length : n === 2 ? 2 : 0;
  },
});

// Galvanic Iteration: "When you next cast an instant or sorcery spell this turn, copy that spell." A delayed trigger
// (603.7): Game.castTriggers copies the next one (copyTrig) and the trigger is gone
registerEffect('nextCopy61', {
  since: 61,
  describe: () => 'when you next cast an instant or sorcery spell this turn, copy that spell',
  resolve(g, p, src) {
    (p.nextCopy61 ||= []).push({ turn: g.turn, src });
    g.log(`${g.cn(src)}: ${g.pn(p)}'s next instant or sorcery spell this turn will be copied`, { kind: 'minor', rule: '603.7' });
  },
  aiWorth: (g, p, e, src) => (p.hand.some((/** @type {any} */ o) => o !== src && (o.fx.type.instant || o.fx.type.sorcery)) ? 1 : -0.5),
});

// Dispatch: "Metalcraft — If you control three or more artifacts, exile that creature." The creature the spell tapped
// (ctx.them27, the permanent the effect before this one targeted)
registerEffect('exileThat61', {
  since: 61,
  describe: () => 'exile that creature',
  resolve(g, p, src, e, ctx) {
    for (const o of (ctx?.them27 || []).filter((/** @type {any} */ x) => x.zone === 'battlefield')) {
      g.log(`${g.cn(src)} exiles ${g.cn(o)}`, { kind: 'removal' });
      g.move(o, 'exile');
    }
  },
  aiWorth: () => 3,
});

// Charismatic Conqueror: "they may tap that permanent. If they don't, you create a 1/1 white Vampire creature token with
// lifelink." The permanent's controller decides (a person is asked; the AI keeps a mana source or, off its own turn, a
// creature that may block untapped, and taps anything else)
registerEffect('conqueror61', {
  since: 61,
  describe: () => "its controller may tap that permanent; if they don't, create a 1/1 white Vampire with lifelink",
  async resolve(g, p, src, e, ctx) {
    const o = ctx?.trig?.o;
    const q = o ? g.players[o.controller] : null;
    let tap = false;
    if (o && q && o.zone === 'battlefield' && !o.tapped) {
      // (the AI keeps untapped: mana sources, artifacts with a {T} ability (Birthing Pod), a creature off its own turn
      // (a blocker) and a creature with haste before combat on its turn (an attacker) — ai-evaluator S6)
      const early = g.active === q.idx && ['untap', 'upkeep', 'draw', 'main1'].includes(g.phase);
      tap = !(o.fx.mana || g.abilitiesOf(o).some(ab => ab.tap) || (o.fx.type.creature && (g.active !== q.idx || (early && g.has(o, 'haste') && g.power(o) > 0))));
      if (q.agent.human && q.agent.ui && !g.sim) {
        const r = await q.agent.ui.ask(`${g.cn(src)}: tap ${g.cn(o)}? If you don't, ${g.pn(p)} creates a 1/1 Vampire with lifelink.`, { buttons: [{ label: 'Tap it', value: 'tap', primary: true }, { label: "Don't", value: 'no' }] });
        tap = r?.button === 'tap';
      }
    }
    if (tap && o) { o.tapped = true; g.fire('tapped', { o, p: o.controller }); g.log(`${g.pn(q)} taps ${g.cn(o)} (${g.cn(src)})`, { kind: 'minor' }); return; }
    await g.doEffect(p, src, { k: 'token', n: 1, p: 1, t: 1, desc: 'white vampire', kw: ['lifelink'] }, ctx, 0);
  },
  aiWorth: () => 1,
});

// ---------- rules 62 (studio Sprint 7): kinds the overrides above use
// Herd Heirloom: "Until end of turn, target creature you control with power 4 or greater gains trample and 'Whenever this
// creature deals combat damage to a player, draw a card.'" One target for both parts (resolve.js pump, grantWatch)
registerEffect('heirloom62', {
  since: 62,
  describe: () => 'target creature you control with power 4 or greater gains trample and "whenever it deals combat damage to a player, draw a card" until end of turn',
  targets: (g, p) => ({ objs: p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && g.power(o) >= 4 && g.canTarget(p, o)) }),
  async resolve(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (!o || o.zone !== 'battlefield' || o.controller !== p.idx || !o.fx.type.creature || g.power(o) < 4) { g.log(`${g.cn(src)}: the target is no longer legal`, { kind: 'minor', rule: '608.2b' }); return; }
    await g.doEffect(p, src, { k: 'pump', p: 0, t: 0, kw: ['trample'] }, { ...ctx, targets: [{ obj: o }] }, 0);
    await g.doEffect(p, src, { k: 'grantWatch', ev: 'selfCombat', effects: [{ k: 'draw', n: 1 }] }, { ...ctx, targets: [{ obj: o }] }, 0);
  },
  // (ai-evaluator S7) worth using only on its controller's turn before combat damage, on a creature that can attack
  aiWorth: (g, p) => (g.active === p.idx && ['upkeep', 'draw', 'main1', 'combat'].includes(g.phase) && p.battlefield.some((/** @type {any} */ o) => o.fx.type.creature && g.power(o) >= 4 && !o.tapped && !o.sick) ? 3 : -1),
});

// Kazuul, Tyrant of the Cliffs: "create a 3/3 red Ogre creature token unless that creature's controller pays {3}" (118.12):
// the attacking creature's controller decides (a person is asked; the AI pays when it can)
registerEffect('kazuul62', {
  since: 62,
  describe: () => "create a 3/3 red Ogre unless that creature's controller pays {3}",
  async resolve(g, p, src, e, ctx) {
    const o = ctx?.trig?.o;
    const q = o ? g.players[o.zone === 'battlefield' ? o.controller : o.owner] : null;
    const plan = q && !q.lost && q !== p ? g.planPayment(q, { generic: 3, pips: [], x: 0 }, 0) : null;
    // (the AI weighs the {3} like a punisher tax, the Ogre being what the opponent gets: Agent.payTax keeps the mana for a
    // held counterspell or a combo — ai-evaluator S7)
    let pay = !!plan && (!q?.agent.payTax || q.agent.human || q.agent.payTax(g, q, src, { tax: 3, effects: [{ k: 'token' }] }));
    if (plan && q.agent.human && q.agent.ui && !g.sim) {
      const r = await q.agent.ui.ask(`${g.cn(src)}: pay {3}? If you don't, ${g.pn(p)} creates a 3/3 Ogre.`, { buttons: [{ label: 'Pay {3}', value: 'pay', primary: true }, { label: "Don't", value: 'no' }] });
      pay = r?.button === 'pay';
    }
    if (pay && plan && q) {
      // (the plan was made before the question: made again, as the board can't have changed but the pool may be read anew)
      const now = g.planPayment(q, { generic: 3, pips: [], x: 0 }, 0);
      if (now) { g.commitPayment(q, now); g.log(`${g.pn(q)} pays {3} (${g.cn(src)}): no Ogre`, { kind: 'minor', rule: '118.12' }); return; }
    }
    await g.doEffect(p, src, { k: 'token', n: 1, p: 3, t: 3, desc: 'red ogre', kw: [] }, ctx, 0);
  },
  aiWorth: () => 1,
});

// Gift of Immortality: "When enchanted creature dies, return that card to the battlefield under its owner's control. Return
// this card to the battlefield attached to that creature at the beginning of the next end step." (603.7: a delayed
// trigger, engine.js endSteps endGift62; the Aura comes back only from the graveyard, and only onto the same creature)
registerEffect('gift62', {
  since: 62,
  describe: () => "return that card to the battlefield under its owner's control; return this Aura attached to it at the beginning of the next end step",
  resolve(g, p, src, e, ctx) {
    const o = ctx?.trig?.o;
    if (!o || o.zone !== 'graveyard') return;
    g.move(o, 'battlefield', { under: o.owner });
    if (o.zone !== 'battlefield') return;
    g.log(`${g.cn(src)} returns ${g.cn(o)} to the battlefield`, { kind: 'minor' });
    g.trigger(o, 'etb');
    (g.endGift62 ||= []).push({ aura: src, o, ts: o.ts, turn: g.turn, phase: g.phase, p: p.idx });
    g.log(`${g.cn(src)} will return attached to ${g.cn(o)} at the beginning of the next end step`, { kind: 'minor', rule: '603.7' });
  },
  aiWorth: () => 3,
});

// Mechanized Production: "At the beginning of your upkeep, create a token that's a copy of enchanted artifact. Then if you
// control eight or more artifacts with the same name as one another, you win the game."
registerEffect('mechProd62', {
  since: 62,
  describe: () => 'create a token copy of the enchanted artifact; then win with eight or more artifacts that share a name',
  async resolve(g, p, src, e, ctx) {
    const a = src.attachedTo;
    if (a?.zone === 'battlefield') await g.doEffect(p, src, { k: 'copyToken', what: 'artifact', of: 'enchanted creature' }, ctx, 0);
    /** @type {Record<string, number>} */ const by = {};
    for (const o of p.battlefield) if (g.isA(o, 'artifact')) by[o.card.name] = (by[o.card.name] || 0) + 1;
    const top = Math.max(0, ...Object.values(by));
    if (top >= 8) await g.doEffect(p, src, { k: 'win' }, ctx, 0);
  },
  aiWorth: () => 3,
});

// Etali, Primal Storm: "exile the top card of each player's library, then you may cast any number of spells from among
// those cards without paying their mana costs" (a person is asked card by card; the AI casts each spell it can)
registerEffect('etali62', {
  since: 62,
  describe: () => "exile the top card of each player's library; you may cast any of those spells without paying their mana costs",
  async resolve(g, p, src) {
    const order = [p, ...g.opponents(p)].filter((/** @type {any} */ q) => !q.lost);
    /** @type {any[]} */ const got = [];
    for (const q of order) { const c = q.library[q.library.length - 1]; if (c) { g.move(c, 'exile'); got.push(c); } }
    if (got.length) g.log(`${g.cn(src)} exiles ${got.map((/** @type {any} */ c) => g.cn(c)).join(', ')}`, { kind: 'minor' });
    for (const c of got.filter((/** @type {any} */ c) => !c.fx.type.land)) {
      if (c.zone !== 'exile' || p.lost || g.over) continue;
      // (the AI casts a spell only when it scores it above nothing for itself: not an opponent's board wipe that hurts it
      // more, nor a card like Ad Nauseam or Doomsday it doesn't want: ai.js scoreCast)
      let yes = true;
      if (!p.agent.human || !p.agent.ui || g.sim) { try { yes = (p.agent.scoreCast?.(g, p, c, g.phase) ?? 1) > 0; } catch { yes = false; } }
      // (ai-evaluator S7) never a Pact whose debt it can't pay at its next upkeep
      const pact62 = (c.fx.spell || []).find((/** @type {any} */ x) => x.k === 'pact');
      if (yes && pact62 && (!p.agent.human || g.sim) && !pactPayable59(g, p, [...(p.pacts || []).map((/** @type {any} */ x) => x.cost), pact62.cost || c.fx.pact?.cost || '{9}'])) yes = false;
      if (p.agent.human && p.agent.ui && !g.sim) {
        const r = await p.agent.ui.ask(`${g.cn(src)}: cast ${g.cn(c)} without paying its mana cost?`, { buttons: [{ label: 'Cast', value: 'yes', primary: true }, { label: 'No', value: 'no' }] });
        yes = r?.button === 'yes';
      }
      if (yes) await g.cast(p, c, { mode: { alt: 'free' } });
    }
  },
  aiWorth: (g, p) => g.alive().length,
});

// Jeska's Will: "Add {R} for each card in target opponent's hand." The opponent is a target (resolve.js checks player
// hexproof as the effect resolves)
registerEffect('jeska62', {
  since: 62,
  describe: () => "add {R} for each card in target opponent's hand",
  targets: (g, p) => ({ players: g.opponents(p).map((/** @type {any} */ q) => q.idx) }),
  async resolve(g, p, src, e, ctx, tgt) {
    const q = tgt?.player != null ? g.players[tgt.player] : null;
    if (!q || q.lost) return;
    await g.doEffect(p, src, { k: 'addManaN', n: q.hand.length, color: 'R' }, ctx, 0);
  },
  aiWorth: (g, p) => Math.max(0, ...g.opponents(p).map((/** @type {any} */ q) => q.hand.length)) / 2,
});

// "… then return it to the battlefield transformed under your / its owner's control" (712.14): the card exiled by the
// effect before this one comes back with its back face up (it enters as that face: no Saga lore counter, the back face's
// "enters" abilities); it turns back to its front as it leaves (zones.js leaveBattlefield, baseCard)
registerEffect('returnXf62', {
  since: 62,
  describe: () => 'return it to the battlefield transformed',
  resolve(g, p, src, e) {
    const back = (src.baseCard || src.card).backCard;
    if (src.zone !== 'exile' || !back) return;
    g.useFace(src, back);
    g.move(src, 'battlefield', { under: e.owner ? src.owner : p.idx });
    if (src.zone !== 'battlefield') { if (src.baseCard) { src.card = src.baseCard; src.fx = src.baseCard.fx; src.baseCard = null; } return; }
    g.log(`${g.cn(src)} returns to the battlefield transformed`, { kind: 'minor', rule: '712.14' });
    g.trigger(src, 'etb');
  },
  aiWorth: () => 3,
});

// Gift of Immortality's delayed trigger (engine.js endSteps): "Return this card to the battlefield attached to that
// creature": only from the graveyard, and only onto the same creature (same object, still a creature); else it stays
registerEffect('giftBack62', {
  since: 62,
  describe: () => 'return this card to the battlefield attached to that creature',
  resolve(g, p, src, e, ctx) {
    const o = ctx?.trig?.o;
    if (src.zone !== 'graveyard') return;
    if (!o || o.zone !== 'battlefield' || o.ts !== ctx.trig.ts || !o.fx.type.creature) { g.log(`${g.cn(src)} stays in the graveyard: the creature is gone`, { kind: 'minor', rule: '303.4g' }); return; }
    g.move(src, 'battlefield', { under: src.owner });
    if (src.zone === 'battlefield') { src.attachedTo = o; g.log(`${g.cn(src)} returns to the battlefield attached to ${g.cn(o)}`, { kind: 'minor', rule: '603.7' }); }
  },
  aiWorth: () => 2,
});
