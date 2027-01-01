// Rules 51: cards the reader read wrongly or not at all, found by auditing a whole Commander deck (Zirda, the Dawnwaker
// artifact combo). Each fix is a corrected reading: scryfall.js normalize builds card.v51 for a card one of the lines
// below matches, with fix51 set, and effects.js analyzeCard calls fix51() at its end to correct what the usual reader
// made of that line. Game.mk uses card.v51 only at rules 51 and later, so older games and their replays keep the old
// reading. New effects are of kind 'c51' (resolved by run51); statics are fields ending in 51 that the engine asks
// through the hooks below (each checks g.rules >= 51).

import { shuffle } from './util.js';
import { tokenFx } from './zones.js';
import * as R from './replacements.js';

/** @typedef {import('./engine.js').Game} Game */

const on51 = (/** @type {Game} */ g) => g.rules >= 51;
const COLORS = ['W', 'U', 'B', 'R', 'G'];
const mv = (/** @type {any} */ o) => o?.card?.cmc || 0;
const E = (/** @type {string} */ id, extra = {}) => ({ k: 'c51', id, ...extra });
/** @param {Game} g @param {any} p @param {any[]} objs */
const best = (g, p, objs) => [...objs].sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a))[0] || null;
/** @param {Game} g @param {any} p @param {any[]} objs */
const worst = (g, p, objs) => [...objs].sort((a, b) => p.agent.value(g, a) - p.agent.value(g, b))[0] || null;
/** A person picks cards (Done for none); the AI's pick otherwise @param {Game} g */
async function pick(g, p, pool, n, text, ai) {
  if (!pool.length) return [];
  if (p.agent.human && p.agent.chooseCardsAsync && !g.sim) { const r = await p.agent.chooseCardsAsync(g, p, pool, n, text); if (r) return r.slice(0, n); }
  return ai();
}
/** A person picks a player with buttons; the AI by score @param {Game} g */
async function askPlayer(g, chooser, players, text, score) {
  if (!players.length) return null;
  if (chooser.agent.human && chooser.agent.ui && !g.sim) {
    const r = await chooser.agent.ui.ask(text, { buttons: players.map((/** @type {any} */ q) => ({ label: q.name, value: q.idx })) });
    const q = players.find((/** @type {any} */ x) => x.idx === r?.button);
    if (q) return q;
  }
  return [...players].sort((a, b) => score(b) - score(a) || a.idx - b.idx)[0];
}
const hasManaAbility = (/** @type {any} */ o) => !!o.fx.mana || (o.fx.abilities || []).some((/** @type {any} */ a) => (a.effects || []).some((/** @type {any} */ e) => e.k === 'addMana' || e.k === 'addManaN'));

// ---------- reading: [a line of the card (cleaned: lower case, its name as ~), the fix]. H: { parseEffects, parseCostText, line }
/** @type {[RegExp, (m: RegExpMatchArray, fx: any, H: any) => string][]} */
const FIX = [];
const ab = (/** @type {any} */ fx, /** @type {RegExp} */ re) => fx.abilities.find((/** @type {any} */ a) => re.test(a.text || ''));
const pwAb = (/** @type {any} */ fx, /** @type {number} */ cost) => fx.pw.find((/** @type {any} */ a) => a.cost === cost);
const newAb = (/** @type {any} */ H, /** @type {string} */ costText, /** @type {any[]} */ effects, /** @type {string} */ text, extra = {}) => {
  const costs = H.parseCostText(costText);
  return { cost: costs.mana, tap: costs.tap, effects, text, costs, sacSelf: costs.sacSelf, life: costs.life, discard: 0, ...extra };
};
const read = (/** @type {any} */ fx, /** @type {string} */ line) => { fx.unread = (fx.unread || []).filter((/** @type {string} */ l) => l !== line); };

// Tezzeret, Cruel Captain
FIX.push([/^0: untap target artifact or creature\. if it's an artifact creature, put a \+1\/\+1 counter on it\.$/, (m, fx) => { const a = pwAb(fx, 0); if (a) a.effects = [E('tezUntap', { tg: 'artOrCreature' })]; return '0: untaps an artifact or creature (an artifact creature gets a +1/+1 counter)'; }]);
FIX.push([/^−3: search your library for an artifact card with mana value 1 or less/, (m, fx) => { const a = pwAb(fx, -3); if (a) a.effects = [{ k: 'tutor', types: ['artifact'], fit51: { maxMv: 1 } }]; return '−3: finds an artifact card with mana value 1 or less'; }]);
FIX.push([/^−7: you get an emblem with "at the beginning of combat on your turn, put three \+1\/\+1 counters on target artifact you control/, (m, fx) => { const a = pwAb(fx, -7); if (a) a.effects = [E('tezEmblem')]; return '−7: an emblem that puts three +1/+1 counters on an artifact each combat'; }]);
// Oswald Fiddlebender
FIX.push([/sacrifice an artifact: search your library for an artifact card with mana value equal to 1 plus the sacrificed artifact's mana value, put it onto the battlefield/, (m, fx) => { const a = ab(fx, /1 plus the sacrificed/); if (a) a.effects = [E('oswald', { needSac: true })]; return 'finds an artifact with mana value one more than the sacrificed one'; }]);
// Metalworker: a mana ability that counts the artifact cards revealed from the hand (mana.js manaAmount)
FIX.push([/^\{t\}: reveal any number of artifact cards in your hand\. add \{c\}\{c\} for each card revealed this way\.$/, (m, fx) => { fx.abilities = fx.abilities.filter((/** @type {any} */ a) => !/revealed this way/.test(a.text || '')); fx.mana = { amount: 0, colors: ['C'], dyn: 'artHand51' }; return '{T}: {C}{C} for each artifact card in your hand'; }]);
// Staff of Compleation
FIX.push([/^\{t\}, pay 1 life: destroy target permanent you own\.$/, (m, fx) => { const a = ab(fx, /^destroy target permanent you own/); if (a) a.effects = a.effects.map((/** @type {any} */ e) => (e.k === 'remove' ? { ...e, tr: { ...(e.tr || {}), own51: true } } : e)); return 'destroys only a permanent you own'; }]);
// Remote Farm: two depletion counters; {W}{W} while it has one, sacrificed with the last (mana.js)
FIX.push([/^\{t\}, remove a depletion counter from ~: add \{w\}\{w\}\. if there are no depletion counters on ~, sacrifice it\.$/, (m, fx) => {
  fx.abilities = fx.abilities.filter((/** @type {any} */ a) => !/depletion/.test(a.text || ''));
  fx.mana = { amount: 2, colors: ['W'], depletion51: true };
  fx.entersNamed51 = { depletion: 2 };
  return 'enters with two depletion counters: {W}{W} for each, then it is sacrificed';
}]);
// Gemstone Caverns
FIX.push([/^\{t\}: add \{c\}\. if ~ has a luck counter on it, instead add one mana of any color\.$/, (m, fx) => { fx.mana = { ...(fx.mana || {}), amount: 1, colors: ['C'], luck51: true }; return '{C}, or any color with a luck counter'; }]);
FIX.push([/^if ~ is in your opening hand and you're not the starting player, you may begin the game with ~ on the battlefield with a luck counter on it\. if you do, exile a card from your hand\.$/, (m, fx) => { fx.gemstone51 = true; return 'starts on the battlefield with a luck counter (not the starting player), exiling a card from the hand'; }]);
// Talon Gates of Madara, Abstergo Entertainment: "{1}, {T}: Add one mana of any color" is a filter, not free mana
FIX.push([/^\{1\}, \{t\}: add one mana of any color\.$/, (m, fx, H) => {
  if (fx.mana) fx.mana = { ...fx.mana, colors: ['C'] };
  fx.abilities.push(newAb(H, '{1}, {t}', [{ k: 'addMana', syms: ['*'] }], 'add one mana of any color.'));
  return '{1}, {T}: one mana of any color';
}]);
FIX.push([/^when ~ enters, up to one target creature phases out\.$/, (m, fx) => { fx.etb = fx.etb.filter((/** @type {any} */ e) => e.k !== 'protect'); fx.etb.push(E('phaseOut', { tg: 'creature', upTo: 1 })); return 'up to one creature phases out'; }]);
FIX.push([/^\{4\}: put ~ from your hand onto the battlefield\.$/, (m, fx, H) => { read(fx, H.line); fx.channel = { cost: '{4}', effects: [], toBf51: true }; return '{4}: put it from your hand onto the battlefield'; }]);
// Urza's Saga: chapter I gives the land its mana ability (fx.mana, there from chapter I on), chapter II an ability, III a search
FIX.push([/^iii — search your library for an artifact card with mana cost \{0\} or \{1\}, put it onto the battlefield, then shuffle\.$/, (m, fx, H) => {
  if (fx.saga) {
    fx.saga = [[], [], [{ k: 'tutor', bf: true, types: ['artifact'], fit51: { cost01: true } }]];
    fx.abilities.push(newAb(H, '{2}, {t}', [E('karnstruct')], "create a 0/0 colorless construct artifact creature token with \"this creature gets +1/+1 for each artifact you control.\"", { gate: { kind: 'lore51', n: 2 } }));
  }
  return 'I: {T}: add {C}; II: {2}, {T}: a Construct token; III: an artifact with mana cost {0} or {1}';
}]);
// Moonsilver Key
FIX.push([/search your library for an artifact card with a mana ability or a basic land card/, (m, fx) => { const a = ab(fx, /artifact card with a mana ability/); if (a) a.effects = [{ k: 'tutor', types: ['artifact', 'land'], fit51: { manaOrBasic: true } }]; return 'finds an artifact with a mana ability or a basic land'; }]);
// Ranger-Captain of Eos
FIX.push([/^when ~ enters, you may search your library for a creature card with mana value 1 or less/, (m, fx) => { fx.etb = fx.etb.map((/** @type {any} */ e) => (e.k === 'tutor' ? { ...e, fit51: { maxMv: 1 } } : e)); return 'finds a creature with mana value 1 or less'; }]);
FIX.push([/^sacrifice ~: your opponents can't cast noncreature spells this turn\.$/, (m, fx) => { const a = ab(fx, /noncreature spells this turn/); if (a) a.effects = [E('silenceNC')]; return "opponents can't cast noncreature spells this turn"; }]);
// Wandering Archaic, Esper Sentinel: the tax
FIX.push([/^whenever an opponent casts an instant or sorcery spell, they may pay \{2\}\. if they don't, you may copy that spell/, (m, fx) => { if (fx.onOppCast) fx.onOppCast = { ...fx.onOppCast, tax: 2 }; return 'the caster may pay {2} to stop the copy'; }]);
FIX.push([/^whenever an opponent casts their first noncreature spell each turn, draw a card unless that player pays \{x\}, where x is ~'s power\.$/, (m, fx) => { if (fx.onOppCast) fx.onOppCast = { ...fx.onOppCast, taxPower51: true }; return 'the tax is its power'; }]);
// Damping Sphere
FIX.push([/^if a land is tapped for two or more mana, it produces \{c\} instead of any other type and amount\.$/, (m, fx, H) => { read(fx, H.line); fx.damping51 = true; return 'lands that tap for two or more make {C}'; }]);
FIX.push([/^each spell a player casts costs \{1\} more to cast for each other spell that player has cast this turn\.$/, (m, fx, H) => { read(fx, H.line); fx.dampingTax51 = true; return 'spells cost {1} more for each other spell cast this turn'; }]);
// Disruptor Flute
FIX.push([/^spells with the chosen name cost \{3\} more to cast\.$/, (m, fx, H) => { read(fx, H.line); fx.flute51 = true; return 'spells with the chosen name cost {3} more'; }]);
FIX.push([/^activated abilities of sources with the chosen name can't be activated unless they're mana abilities\.$/, (m, fx, H) => { read(fx, H.line); fx.fluteLock51 = true; return "the chosen name's abilities can't be activated (mana abilities can)"; }]);
// Avarice Totem
FIX.push([/^\{5\}: exchange control of ~ and target nonland permanent\.$/, (m, fx, H) => { read(fx, H.line); fx.abilities.push(newAb(H, '{5}', [{ k: 'exchange', what: 'nonland permanent', since: 26 }], 'exchange control of ~ and target nonland permanent.')); return '{5}: exchanges itself for a nonland permanent'; }]);
// Candelabra of Tawnos
FIX.push([/^\{x\}, \{t\}: untap x target lands\.$/, (m, fx, H) => { read(fx, H.line); fx.abilities.push(newAb(H, '{x}, {t}', [E('untapLandsX')], 'untap x target lands.')); return '{X}, {T}: untap X lands'; }]);
// Delivery Moogle
FIX.push([/^when ~ enters, search your library and\/or graveyard for an artifact card with mana value 2 or less, reveal it, and put it into your hand\./, (m, fx, H) => { read(fx, H.line); fx.etb.push(E('moogle')); return 'finds an artifact card with mana value 2 or less (library or graveyard)'; }]);
// Liquimetal Torque
FIX.push([/^\{t\}: target nonland permanent becomes an artifact in addition to its other types until end of turn\.$/, (m, fx, H) => { read(fx, H.line); fx.abilities.push(newAb(H, '{t}', [E('torque', { tg: 'nonland' })], 'target nonland permanent becomes an artifact until end of turn.')); return '{T}: a nonland permanent becomes an artifact this turn'; }]);
// Kozilek's Command: the second and fourth modes
FIX.push([/^• target player scries x, then draws a card\.$/, (m, fx) => {
  if (fx.modes?.modes) { fx.modes.modes[1] = [E('kozScry', { tg: 'player' })]; fx.modes.modes[3] = [E('kozExile')]; }
  return 'target player scries X and draws; exile up to X cards from graveyards';
}]);
// Liberator, Urza's Battlethopter
FIX.push([/^whenever you cast a spell, if the amount of mana spent to cast that spell is greater than ~'s power, put a \+1\/\+1 counter on ~\.$/, (m, fx) => {
  if (fx.onCast) fx.onCast = { ...fx.onCast, effects: fx.onCast.effects.map((/** @type {any} */ e) => (e.k === 'if' && e.cond?.c === '?' ? { ...e, cond: { c: 'c51', id: 'spentMore' } } : e)) };
  return 'a +1/+1 counter when more mana than its power is spent on a spell';
}]);
// Tataru Taru
FIX.push([/whenever an opponent draws a card, if it isn't that player's turn, create a tapped treasure token/, (m, fx) => {
  fx.watch = fx.watch.map((/** @type {any} */ w) => (w.ev === 'draw' ? { ...w, effects: [{ k: 'if', cond: { c: 'c51', id: 'notTheirTurn' }, effects: [E('tappedTreasure')] }] } : w));
  return "a tapped Treasure when an opponent draws outside their turn";
}]);
// Mjölnir, Hammer of Thor
FIX.push([/^when ~ enters, it deals 4 damage to up to one target creature\.$/, (m, fx, H) => { read(fx, H.line); fx.etb.push(E('damage4', { tg: 'creature', upTo: 1 })); return '4 damage to up to one creature as it enters'; }]);
FIX.push([/^double all damage equipped creature would deal\.$/, (m, fx, H) => { read(fx, H.line); fx.doubleEquipped51 = true; return 'the equipped creature deals double damage'; }]);
FIX.push([/^equip worthy \{1\}/, (m, fx) => { fx.worthy51 = true; return 'equips only a legendary non-Villain red or white creature'; }]);
// Agatha's Soul Cauldron
FIX.push([/^creatures you control with \+1\/\+1 counters on them have all activated abilities of all creature cards exiled with ~\.$/, (m, fx, H) => { read(fx, H.line); fx.cauldron51 = true; return 'your creatures with +1/+1 counters have the exiled creature cards\' activated abilities'; }]);
FIX.push([/^you may spend mana as though it were mana of any color to activate abilities of creatures you control\.$/, (m, fx, H) => { read(fx, H.line); fx.cauldronMana51 = true; return 'any mana pays for your creatures\' abilities'; }]);
FIX.push([/^\{t\}: exile target card from a graveyard\. when a creature card is exiled this way, put a \+1\/\+1 counter on target creature you control\.$/, (m, fx) => { const a = ab(fx, /when a creature card is exiled this way/); if (a) a.effects = [E('cauldron')]; return 'exiles a card from a graveyard (a creature card: a +1/+1 counter on your creature)'; }]);
// Apple of Eden, Isu Relic
FIX.push([/^\{t\}, pay 4 life, sacrifice ~: look at target opponent's hand and exile those cards face down\. you may play those cards this turn, and mana of any type can be spent to cast them\. until end of turn, whenever you play a land or cast a spell this way, its owner draws a card\. at the beginning of the next end step, return the exiled cards to their owner's hand\. activate only as a sorcery\.$/,(m, fx) => { const a = ab(fx, /look at target opponent's hand/); if (a) a.effects = [E('apple', { tg: 'opp' })]; return "exiles an opponent's hand face down; you may play those cards this turn"; }]);
// Gleaming Splendor
FIX.push([/^\{2\}\{w\}: two target players each draw a card\.$/, (m, fx) => { const a = ab(fx, /two target players each draw/); if (a) a.effects = [E('twoDraw')]; return 'two players each draw a card'; }]);
// Trouble in Pairs
FIX.push([/^whenever an opponent attacks you with two or more creatures, draws their second card each turn, or casts their second spell each turn, you draw a card\.$/, (m, fx) => {
  fx.onOppSecondDraw = [{ k: 'draw', n: 1 }];
  fx.onOppCast = { what: 'any', second: true, tax: 0, effects: [{ k: 'draw', n: 1 }] };
  return 'also draws when an opponent draws their second card or casts their second spell each turn';
}]);
// Sevinne's Reclamation
FIX.push([/if ~ was cast from a graveyard, you may copy ~ and may choose a new target for the copy\.$/, (m, fx) => { fx.spell.push(E('sevinne')); return 'cast from a graveyard: a copy returns another permanent card'; }]);
// Thran Spider
FIX.push([/^when ~ enters, you and target opponent each create a tapped powerstone token\.$/, (m, fx) => { fx.etb = [E('stones', { tg: 'opp' })]; return 'you and an opponent each get a tapped Powerstone'; }]);
FIX.push([/^\{7\}: look at the top four cards of your library\. you may reveal an artifact card from among them/, (m, fx) => { const a = ab(fx, /top four cards/); if (a) a.effects = a.effects.map((/** @type {any} */ e) => (e.k === 'dig' ? { ...e, types: ['artifact'] } : e)); return 'takes only an artifact card'; }]);
// Rite of Flame
FIX.push([/^add \{r\}\{r\}, then add \{r\} for each card named ~ in each graveyard\.$/, (m, fx) => { fx.spell.push(E('rite')); return '{R} more for each Rite of Flame in graveyards'; }]);
// Grand Abolisher
FIX.push([/^during your turn, your opponents can't cast spells or activate abilities of artifacts, creatures, or enchantments\.$/, (m, fx) => { fx.abolisher51 = true; return "opponents can't activate abilities of artifacts, creatures or enchantments during your turn"; }]);
// Command Tower, Arcane Signet
FIX.push([/^\{t\}: add one mana of any color in your commander's color identity\.$/, (m, fx) => { if (fx.mana) fx.mana = { ...fx.mana, identity51: true }; return "only your commander's colors"; }]);
// Gamble, Reckless Handling: the discard is at random (before: the caster chose)
FIX.push([/discard a card at random/, (m, fx) => { fx.spell = fx.spell.map((/** @type {any} */ e) => (e.k === 'discardSelf' ? { ...e, random51: true } : e)); return 'the discard is at random'; }]);
// Abstergo Entertainment: only a historic card
FIX.push([/^\{3\}, \{t\}, exile ~: return up to one target historic card from your graveyard to your hand, then exile all graveyards\./,(m, fx) => { const a = ab(fx, /historic card/); if (a) a.effects = a.effects.map((/** @type {any} */ e) => (e.k === 'regrow' ? { ...e, types: ['artifact', 'creature', 'enchantment', 'planeswalker', 'land', 'instant', 'sorcery', 'battle'], fit51: { historic: true } } : e)); return 'returns only a historic card'; }]);
// Manifold Key
FIX.push([/^\{1\}, \{t\}: untap another target artifact\.$/, (m, fx) => { const a = ab(fx, /^untap another target artifact/); if (a) a.effects = [E('untapOther', { tg: 'otherArtifact' })]; return 'untaps another artifact'; }]);

/** Does any line of this text have a rules 51 fix? @param {string} t the cleaned text */
export function needs51(t) {
  const lines = (t || '').split('\n').map(s => s.trim());
  return lines.some(l => FIX.some(([re]) => re.test(l)));
}
/** The corrections, applied at the end of analyzeCard to the reading of a card built with fix51 @param {any} fx @param {string} t @param {any} H */
export function fix51(fx, t, H) {
  for (const line of t.split('\n').map(s => s.trim()).filter(Boolean)) for (const [re, f] of FIX) {
    const m = line.match(re);
    if (!m) continue;
    (fx.c51 ||= []).push(f(m, fx, { ...H, line }));
  }
}

// ---------- searches (resolve.js tutorFits): the words the old reading dropped
/** @param {any} e @param {any} o */
export function fits51(e, o) {
  const f = e.fit51;
  if (!f) return true;
  if (f.maxMv != null && mv(o) > f.maxMv) return false;
  if (f.mv != null && mv(o) !== f.mv) return false;
  if (f.cost01 && !/^\{[01]\}$/.test(o.card.manaCost || '')) return false;
  if (f.historic && !(o.fx.type.artifact || o.fx.type.legendary || o.fx.subtypes.includes('saga'))) return false;
  if (f.manaOrBasic && !((o.fx.type.artifact && hasManaAbility(o)) || (o.fx.type.basic && o.fx.type.land))) return false;
  return true;
}

// ---------- targets (resolve.js legalTargets, the AI's chooseTarget)
/** @param {Game} g @param {any} p @param {any} e */
export function targets51(g, p, e) {
  const all = g.players.flatMap(q => q.battlefield);
  const src = g.targetSrc;
  if (e.tg === 'artOrCreature') return { objs: all.filter(o => (o.fx.type.artifact || o.fx.type.creature) && g.canTarget(p, o)) };
  if (e.tg === 'otherArtifact') return { objs: all.filter(o => o.fx.type.artifact && o !== src && g.canTarget(p, o)) };
  if (e.tg === 'ownArtifact') return { objs: p.battlefield.filter((/** @type {any} */ o) => o.fx.type.artifact && g.canTarget(p, o)) };
  if (e.tg === 'creature') return { objs: all.filter(o => o.fx.type.creature && g.canTarget(p, o)) };
  if (e.tg === 'nonland') return { objs: all.filter(o => !o.fx.type.land && g.canTarget(p, o)) };
  if (e.tg === 'opp') return { players: g.opponents(p).map(q => q.idx) };
  if (e.tg === 'player') return { players: g.alive().map(q => q.idx) };
  // (rules 59) the targets of the rules 59 overrides (Hullbreaker Horror, Will of the Abzan, Thraben Charm, Parapet
  // Thrasher, Charming Scoundrel)
  if (g.rules >= 59) { const t59 = targets59(g, p, e, all, src); if (t59) return t59; }
  // (rules 60) Blackblade Reforged's Equip {7}
  if (g.rules >= 60) { const t60 = targets60(g, p, e, src); if (t60) return t60; }
  // (rules 58) Glissa Sunslayer's permanent, Power Conduit's artifact
  if (e.tg === 'permanent' && g.rules >= 58) return { objs: all.filter(o => g.canTarget(p, o)) };
  if (e.tg === 'artifact' && g.rules >= 58) return { objs: all.filter(o => o.fx.type.artifact && g.canTarget(p, o)) };
  return {};
}
/** @param {Game} g @param {any} p @param {any} e @param {any} src */
export function aiTarget51(g, p, e, src) {
  const prev = g.targetSrc; g.targetSrc = src;
  let t;
  try { t = targets51(g, p, e); } finally { g.targetSrc = prev; }
  const objs = t.objs || [];
  if (g.rules >= 60) { const t60 = aiTarget60(g, p, e, objs, src); if (t60 !== undefined) return t60; }
  if (g.rules >= 59) { const t59 = aiTarget59(g, p, e, objs, src); if (t59 !== undefined) return t59; }
  if (g.rules >= 58) { const t58 = aiTarget58(g, p, e, objs); if (t58 !== undefined) return t58; }
  const manaOf = (/** @type {any} */ o) => (o.fx.mana ? g.manaAmount(p, o) : 0);
  if (e.tg === 'artOrCreature' || e.tg === 'otherArtifact') {
    // (untap: our tapped mana rock that makes the most, else our tapped creature)
    const mine = objs.filter((/** @type {any} */ o) => o.controller === p.idx && o.tapped && o !== src);
    const o = mine.sort((a, b) => manaOf(b) - manaOf(a) || p.agent.value(g, b) - p.agent.value(g, a))[0];
    return o ? { obj: o } : e.id === 'tezUntap' ? (objs.find((/** @type {any} */ x) => x.controller === p.idx && x.fx.type.artifact && x.fx.type.creature) ? { obj: objs.find((/** @type {any} */ x) => x.controller === p.idx && x.fx.type.artifact && x.fx.type.creature) } : null) : null;
  }
  if (e.tg === 'ownArtifact') {
    const cr = objs.filter((/** @type {any} */ o) => o.fx.type.creature);
    const o = best(g, p, cr) || worst(g, p, objs.filter((/** @type {any} */ x) => !hasManaAbility(x))) || worst(g, p, objs);
    return o ? { obj: o } : null;
  }
  if (e.tg === 'creature' && e.id === 'fell57') { const o = fellPick(g, p, objs).o; return o ? { obj: o } : null; }
  if (e.tg === 'creature') {
    const foes = objs.filter((/** @type {any} */ o) => o.controller !== p.idx);
    // (Mjölnir: the creature 4 damage kills; Talon Gates: the best creature an opponent has)
    const pool = e.id === 'damage4' ? foes.filter((/** @type {any} */ o) => g.toughness(o) - (o.damage || 0) <= 4) : foes;
    const o = best(g, p, pool);
    return o ? { obj: o } : (e.upTo ? { none: true } : null);
  }
  if (e.tg === 'nonland') return null;
  if (e.tg === 'opp') { const q = [...g.opponents(p)].sort((a, b) => b.hand.length - a.hand.length || a.life - b.life)[0]; return q ? { player: q.idx } : null; }
  if (e.tg === 'player') return { player: p.idx };
  return null;
}
/** @param {Game} g @param {any} p @param {any} src @param {any} e */
export function value51(g, p, src, e) {
  { const v = value60(g, p, src, e); if (v !== undefined) return v; }
  { const v = value59(g, p, src, e); if (v !== undefined) return v; }
  { const v = value58(g, p, src, e); if (v !== undefined) return v; }
  switch (e.id) {
    case 'tezUntap': return 1.5;
    case 'tezEmblem': return 8;
    case 'oswald': return 3;
    case 'karnstruct': return 2 + Math.min(4, p.battlefield.filter((/** @type {any} */ o) => o.fx.type.artifact).length) * 0.5;
    case 'silenceNC': return g.active === p.idx ? 2 : 0.5;
    case 'untapLandsX': return 0.5;
    case 'moogle': return 2.5;
    case 'torque': return 0;
    case 'kozScry': return 1.5;
    case 'kozExile': return 1;
    case 'damage4': return 2;
    case 'cauldron': return 1;
    case 'apple': return g.opponents(p).reduce((s, q) => Math.max(s, q.hand.length), 0) * 0.6;
    case 'twoDraw': return 1;
    case 'sevinne': return 1;
    case 'stones': return 0.5;
    case 'rite': return 0.3;
    case 'untapOther': return 1;
    case 'phaseOut': return 1;
    case 'tappedTreasure': return 1;
    // (rules 57) Fell the Mighty, Expel the Interlopers
    case 'fell57': return fellPick(g, p, g.players.flatMap(q => q.battlefield).filter((/** @type {any} */ o) => o.fx.type.creature && g.canTarget(p, o))).v;
    case 'expel57': return expelPick(g, p).v;
    default: return 0;
  }
}

// ---------- (rules 57, studio S2-2) wipes with a condition: overrides.js wipe57, Fell the Mighty, Expel the Interlopers
/** Destroy (or exile) every permanent that fits, all at the same time (resolve.js 'wipe'); how many went
 * @param {any} g @param {any} p @param {any} src @param {any} e @param {(o: any) => boolean} fits */
export function wipeWhere57(g, p, src, e, fits) {
  let n = 0;
  // (which ones is settled before any goes: a lord leaving doesn't change the others' power mid-way)
  const hit = g.alive().flatMap((/** @type {any} */ q) => q.battlefield).filter(fits);
  g.together(() => {
    for (const o of hit) {
      if (o.zone !== 'battlefield') continue;
      if (e.mode === 'exile') { g.move(o, 'exile'); n++; } else if (g.destroy(o, !!e.noRegen9 || !!e.noRegen25)) n++;
    }
  });
  return n;
}
/** @param {Game} g @param {any} o Fell the Mighty: the creatures with power greater than o's */
const fellFits = (g, o) => { const pw = g.power(o); return (/** @type {any} */ c) => c.fx.type.creature && g.power(c) > pw; };
/** @param {Game} g @param {number} n Expel the Interlopers: the creatures with power n or greater */
const expelFits = (g, n) => (/** @type {any} */ c) => c.fx.type.creature && g.power(c) >= n;
/** The AI's number for Expel the Interlopers (the best wipe; ties: the larger number, which takes less) @param {Game} g */
function expelPick(g, p) {
  let best = 10, bv = -Infinity;
  for (let n = 10; n >= 0; n--) { const v = wipeWorth57(g, p, expelFits(g, n)); if (v > bv) { bv = v; best = n; } }
  return { n: best, v: bv };
}
/** The AI's target for Fell the Mighty: the creature that makes the best wipe @param {Game} g */
function fellPick(g, p, objs) {
  let best = null, bv = -Infinity;
  for (const o of objs) { const v = wipeWorth57(g, p, fellFits(g, o)); if (v > bv || (v === bv && best && g.power(o) < g.power(best))) { bv = v; best = o; } }
  return { o: best, v: bv };
}
/** The AI's worth of a wipe that takes these permanents (as ai.js values 'wipe') @param {any} g @param {any} p @param {(o: any) => boolean} fits @param {string} mode */
export function wipeWorth57(g, p, fits, mode = 'destroy') {
  const dies = (/** @type {any} */ o) => fits(o) && (mode === 'exile' || !g.has(o, 'indestructible'));
  const theirs = g.opponents(p).reduce((/** @type {number} */ s, /** @type {any} */ q) => s + q.battlefield.filter(dies).reduce((/** @type {number} */ a, /** @type {any} */ o) => a + p.agent.value(g, o), 0), 0);
  const mine = p.battlefield.filter(dies).reduce((/** @type {number} */ a, /** @type {any} */ o) => a + p.agent.value(g, o), 0);
  const net = theirs - mine * 1.5;
  return net <= 8 ? -100 : net * 0.6;
}


// ---------- effects
/** @type {Record<string, (g: Game, p: any, src: any, e: any, ctx: any, tgt: any, X: (n: any) => number) => Promise<void> | void>} */
const RUN = {
  // (rules 57) Fell the Mighty: destroy all creatures with power greater than the target creature's power
  fell57(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (g.rules < 57 || !o || o.zone !== 'battlefield' || !o.fx.type.creature) return;
    const pw = g.power(o);
    const n = wipeWhere57(g, p, src, { mode: 'destroy' }, fellFits(g, o));
    g.log(`${g.cn(src)} destroys all creatures with power greater than ${pw} (${g.cn(o)}'s) — ${n} gone`, { kind: 'removal' });
  },
  // (rules 57) Expel the Interlopers: a number from 0 to 10, then destroy all creatures with at least that much power
  async expel57(g, p, src) {
    if (g.rules < 57) return;
    let n = expelPick(g, p).n;
    if (p.agent.human && p.agent.ui && !g.sim) {
      const r = await p.agent.ui.ask(`${g.cn(src)}: choose a number (creatures with that much power or more are destroyed)`, { buttons: Array.from({ length: 11 }, (_, k) => ({ label: String(k), value: k })) });
      if (Number.isInteger(r?.button) && r.button >= 0 && r.button <= 10) n = r.button;
    }
    const k = wipeWhere57(g, p, src, { mode: 'destroy' }, expelFits(g, n));
    g.log(`${g.pn(p)} chooses ${n}: ${g.cn(src)} destroys all creatures with power ${n} or greater — ${k} gone`, { kind: 'removal' });
  },
  tezUntap(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (!o || o.zone !== 'battlefield') return;
    g.untapObj(o);
    g.log(`${g.cn(src)} untaps ${g.cn(o)}`, { kind: 'minor' });
    if (o.fx.type.artifact && o.fx.type.creature) { o.counters += g.rules >= 30 ? g.moreCounters(o, 1, '+1/+1') : 1; g.log(`${g.cn(o)} gets a +1/+1 counter`, { kind: 'minor' }); }
  },
  tezEmblem(g, p, src) {
    (p.emblems51 ||= []).push({ id: 'tez', src });
    g.log(`${g.pn(p)} gets an emblem: at the beginning of combat on their turn, three +1/+1 counters on an artifact they control`, { kind: 'minor', rule: '114.1' });
  },
  tezCounters(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (!o || o.zone !== 'battlefield' || o.controller !== p.idx || !o.fx.type.artifact) return;
    if (!o.fx.type.creature) {
      // (it becomes a 0/0 Robot artifact creature for good: no duration is given, 611.2a)
      o.card = { ...o.card, power: '0', toughness: '0', typeLine: `${o.card.typeLine.split('—')[0].trim()} Creature — Robot` };
      o.fx = { ...o.fx, type: { ...o.fx.type, creature: true }, subtypes: [...o.fx.subtypes, 'robot'] };
    }
    o.counters += g.rules >= 30 ? g.moreCounters(o, 3, '+1/+1') : 3;
    g.log(`${g.cn(o)} gets three +1/+1 counters (Tezzeret's emblem)`, { kind: 'minor' });
  },
  async oswald(g, p, src, e) {
    const want = (e.sacMv ?? -99) + 1;
    g.fire('search', { p: p.idx });
    const pool = p.library.filter((/** @type {any} */ o) => o.fx.type.artifact && mv(o) === want);
    const [c] = await pick(g, p, pool, 1, `${g.cn(src)}: choose an artifact card with mana value ${want}`, () => [best(g, p, pool)].filter(Boolean));
    shuffle(p.library, g.rand);
    if (!c) { g.log(`${g.cn(src)}: ${g.pn(p)} finds no artifact with mana value ${want}`, { kind: 'minor' }); return; }
    g.move(c, 'battlefield'); g.trigger(c, 'etb');
    g.log(`${g.pn(p)} searches out ${g.cn(c)} onto the battlefield (${g.cn(src)})`);
  },
  async karnstruct(g, p, src) {
    const card = { name: 'Construct', frontName: 'Construct', typeLine: 'Token Artifact Creature — Construct', manaCost: '', cmc: 0, text: '', fullText: 'This creature gets +1/+1 for each artifact you control.', power: '0', toughness: '0', keywords: [], produced: [], art: src.card.art, colorIdentity: [], colors: [], isToken: true };
    // (its power and toughness count the artifacts you control, itself included)
    /** @type {any} */ (card).fx = { ...g.tokenFxOf(card), ptDyn: 'artifacts you control' };
    const n = g.tokenCount(p, 1);
    for (let k = 0; k < n; k++) {
      const o = g.mk(card, p, { token: true });
      o.zone = 'battlefield'; o.sick = true;
      p.battlefield.push(o);
      g.entered(o);
    }
    g.log(`${g.pn(p)} creates ${n === 1 ? 'a Construct token' : `${n} Construct tokens`} (${g.cn(src)})`, { kind: 'minor' });
  },
  silenceNC(g, p, src) {
    for (const q of g.opponents(p)) (g.ncSilenced51 ||= {})[q.idx] = g.turn;
    g.log(`${g.pn(p)}'s opponents can't cast noncreature spells this turn (${g.cn(src)})`, { kind: 'removal' });
  },
  async untapLandsX(g, p, src, e, ctx, tgt, X) {
    const n = X('X');
    const lands = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.land && o.tapped);
    const chosen = await pick(g, p, lands, n, `${g.cn(src)}: choose up to ${n} lands to untap`, () => [...lands].sort((a, b) => (b.fx.mana?.amount || 0) - (a.fx.mana?.amount || 0)).slice(0, n));
    for (const o of chosen.slice(0, n)) g.untapObj(o);
    if (chosen.length) g.log(`${g.cn(src)} untaps ${chosen.length} land${chosen.length === 1 ? '' : 's'}`, { kind: 'minor' });
  },
  async moogle(g, p, src) {
    const ok = (/** @type {any} */ o) => o.fx.type.artifact && mv(o) <= 2;
    const pool = [...p.library.filter(ok), ...p.graveyard.filter(ok)];
    const [c] = await pick(g, p, pool, 1, `${g.cn(src)}: choose an artifact card with mana value 2 or less (library or graveyard)`, () => [best(g, p, pool)].filter(Boolean));
    if (!c) return;
    const fromLib = c.zone === 'library';
    if (fromLib) g.fire('search', { p: p.idx });
    g.move(c, 'hand');
    if (fromLib) shuffle(p.library, g.rand);
    g.log(`${g.pn(p)} reveals ${g.cn(c)} and puts it into their hand (${g.cn(src)})`, { kind: 'minor' });
  },
  torque(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (!o || o.zone !== 'battlefield' || o.fx.type.artifact) return;
    o.torque51 = { fx: o.fx, turn: g.turn };
    o.fx = { ...o.fx, type: { ...o.fx.type, artifact: true } };
    (g.untilEot51 ||= []).push(o);
    g.log(`${g.cn(o)} becomes an artifact until end of turn (${g.cn(src)})`, { kind: 'minor' });
  },
  async kozScry(g, p, src, e, ctx, tgt, X) {
    const q = tgt?.player != null ? g.players[tgt.player] : null;
    if (!q || q.lost) return;
    const n = X('X');
    if (n > 0) await g.runEffects(q, src, [{ k: 'scry', n }]);
    g.draw(q, 1);
  },
  async kozExile(g, p, src, e, ctx, tgt, X) {
    const n = X('X');
    const pool = g.opponents(p).flatMap(q => q.graveyard);
    const all = g.players.flatMap(q => q.graveyard);
    const chosen = await pick(g, p, all, n, `${g.cn(src)}: choose up to ${n} cards in graveyards to exile`, () => [...pool].sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a)).slice(0, n));
    for (const o of chosen.slice(0, n)) g.move(o, 'exile');
    if (chosen.length) g.log(`${g.cn(src)} exiles ${chosen.length} card${chosen.length === 1 ? '' : 's'} from graveyards`, { kind: 'removal' });
  },
  tappedTreasure(g, p, src) {
    const o = g.createArtifactToken(p, 'treasure', src);
    if (o) o.tapped = true;
    g.log(`${g.pn(p)} creates a tapped Treasure token (${g.cn(src)})`, { kind: 'minor' });
  },
  damage4(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (!o || o.zone !== 'battlefield') return;
    g.damageObj(o, 4, src);
    g.log(`${g.cn(src)} deals 4 damage to ${g.cn(o)}`, { kind: 'removal' });
  },
  phaseOut(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (!o || o.zone !== 'battlefield') return;
    g.phaseOut(g.players[o.controller], [o]);
  },
  async cauldron(g, p, src, e) {
    const all = g.players.flatMap(q => q.graveyard);
    // (the AI takes the best creature card with an activated ability, else an opponent's best card)
    const useful = all.filter(o => o.fx.type.creature && (o.fx.abilities || []).length);
    const [c] = await pick(g, p, all, 1, `${g.cn(src)}: exile a card from a graveyard`, () => [best(g, p, useful) || best(g, p, g.opponents(p).flatMap(q => q.graveyard))].filter(Boolean));
    if (!c) return;
    g.move(c, 'exile');
    g.log(`${g.cn(src)} exiles ${g.cn(c)}`, { kind: 'minor' });
    if (!c.fx.type.creature) return;
    (src.exiled51 ||= []).push(c);
    // (the reflexive trigger: a +1/+1 counter on a creature you control)
    const mine = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && g.canTarget(p, o));
    const [t] = await pick(g, p, mine, 1, `${g.cn(src)}: put a +1/+1 counter on a creature you control`, () => [best(g, p, mine)].filter(Boolean));
    if (t) { t.counters += g.rules >= 30 ? g.moreCounters(t, 1, '+1/+1') : 1; g.log(`${g.cn(t)} gets a +1/+1 counter (${g.cn(src)})`, { kind: 'minor' }); }
  },
  apple(g, p, src, e, ctx, tgt) {
    const q = tgt?.player != null ? g.players[tgt.player] : null;
    if (!q || q.lost) return;
    const cards = [...q.hand];
    for (const o of cards) { g.move(o, 'exile'); o.hiddenExile = true; o.mayPlay = { p: p.idx, until: g.turn, anyMana: true }; o.apple51 = { p: p.idx, turn: g.turn }; }
    (g.appleBack51 ||= []).push({ turn: g.turn, cards, owner: q.idx });
    g.log(`${g.pn(p)} looks at ${g.pn(q)}'s hand and exiles ${cards.length} card${cards.length === 1 ? '' : 's'} face down (${g.cn(src)})`, { kind: 'removal' });
  },
  async twoDraw(g, p, src) {
    const players = g.alive();
    const a = await askPlayer(g, p, players, `${g.cn(src)}: the first player to draw a card`, q => (q === p ? 10 : 0));
    const rest = players.filter(q => q !== a);
    // (an opponent who has drawn exactly one card this turn: their second draw makes a Treasure)
    const drew = (/** @type {any} */ q) => (q.drawsThisTurn?.turn === g.turn ? q.drawsThisTurn.n : 0);
    const b = await askPlayer(g, p, rest, `${g.cn(src)}: the second player to draw a card`, q => (q === p ? 10 : drew(q) === 1 ? 5 : -q.hand.length));
    for (const q of [a, b]) if (q && !q.lost) g.draw(q, 1);
  },
  async sevinne(g, p, src) {
    if (src.castAlt !== 'flashback' && src.castFrom !== 'graveyard') return;
    if (!(await mayDo(g, p, `${g.cn(src)}: copy it (cast from a graveyard)?`, true))) return;
    g.log(`${g.pn(p)} copies ${g.cn(src)}`, { kind: 'minor', rule: '707.10' });
    // (rules 60, coverage-auditor) the copy triggers "cast or copy" magecraft
    if (g.rules >= 60) magecraftCopy60(g, p, src);
    await g.runEffects(p, src, [{ k: 'reanimate', types: ['creature', 'artifact', 'enchantment', 'planeswalker', 'land'], maxMv: 3, tr25: { mv: { max: 3 } } }]);
  },
  stones(g, p, src, e, ctx, tgt) {
    const q = tgt?.player != null ? g.players[tgt.player] : null;
    for (const who of [p, q]) if (who && !who.lost) { const o = g.createArtifactToken(who, 'powerstone', src); if (o) o.tapped = true; g.log(`${g.pn(who)} creates a tapped Powerstone token (${g.cn(src)})`, { kind: 'minor' }); }
  },
  rite(g, p, src) {
    const n = g.players.reduce((s, q) => s + q.graveyard.filter((/** @type {any} */ o) => o.card.name === src.card.name).length, 0);
    for (let k = 0; k < n; k++) p.pool.push({ colors: ['R'] });
    if (n) g.log(`${g.pn(p)} adds ${'{R}'.repeat(n)} more (${g.cn(src)})`, { kind: 'minor' });
  },
  untapOther(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (!o || o.zone !== 'battlefield' || o === src) return;
    g.untapObj(o);
    g.log(`${g.cn(src)} untaps ${g.cn(o)}`, { kind: 'minor' });
  },
  ...RUN58(),
  ...RUN59(),
  ...RUN60(),
};

// ---------- rules 58 (studio S3-1): the modes of modal cards the reader dropped (overrides.js entries with since: 58)
const on58 = (/** @type {Game} */ g) => g.rules >= 58;
const HARMFUL58 = new Set(['-1/-1', 'stun', 'rad', 'poison', 'age', 'time']);
/** The kinds of counters on a permanent (as resolve.js proliferate30 counts them) @param {any} o */
const counterKinds58 = o => [...(o.counters > 0 ? ['+1/+1'] : o.counters < 0 ? ['-1/-1'] : []), ...(o.fx.type.planeswalker && o.loyalty > 0 ? ['loyalty'] : []), ...(o.timeCounters > 0 ? ['time'] : []),
  ...(o.fx.type.battle && o.defense > 0 ? ['defense'] : []), ...Object.entries(o.named || {}).filter(([, v]) => Number(v) > 0).map(([k]) => k)];
/** Creatures p controls that aren't of the tribe e.not ("non-Human creatures you control") @param {Game} g @param {any} e */
const notTribe58 = (g, p, e) => p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && !(e.not && g.isA(o, e.not)));
/** Return of the Wildspeaker's draw @param {Game} g */
const maxPow58 = (g, p, e) => Math.max(0, ...notTribe58(g, p, e).map((/** @type {any} */ o) => g.power(o)));
/** The creatures attacking now other than src (Ghalta and Mavren) @param {Game} g */
const otherAttackers58 = (g, src) => g.alive().flatMap(q => q.battlefield).filter((/** @type {any} */ o) => o.fx.type.creature && o.attacking != null && o !== src);
/** What an edict58 makes q sacrifice from @param {any} q @param {string} what */
const edictPool58 = (q, what) => q.battlefield.filter((/** @type {any} */ o) => (what === 'planeswalker' ? o.fx.type.planeswalker : o.fx.type.creature && o.token));
/** Rakdos Charm: what each creature dealing 1 damage to its controller costs p's opponents, less what it costs p @param {Game} g */
const hurtWorth58 = (g, p) => g.opponents(p).reduce((s, q) => s + q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature).length * (q.life <= q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature).length ? 10 : 0.7), 0)
  - p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature).length * (p.life <= p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature).length ? 100 : 0.9);
function RUN58() {
  /** @type {Record<string, (g: Game, p: any, src: any, e: any, ctx: any, tgt: any, X: (n: any) => number) => Promise<void> | void>} */
  const R = {
    // Return of the Wildspeaker: "Draw cards equal to the greatest power among non-Human creatures you control."
    drawMaxPow58(g, p, src, e) {
      if (!on58(g)) return;
      const n = maxPow58(g, p, e);
      if (n > 0) g.draw(p, n); else g.log(`${g.cn(src)}: ${g.pn(p)} controls no non-${e.not} creature with power above 0, no cards`, { kind: 'minor' });
    },
    // Return of the Wildspeaker: "Non-Human creatures you control get +3/+3 until end of turn."
    teamPump58(g, p, src, e) {
      if (!on58(g)) return;
      const objs = notTribe58(g, p, e);
      for (const o of objs) { o.tempP += e.p; o.tempT += e.t; }
      g.log(`${g.cn(src)}: ${objs.length} non-${e.not} creature${objs.length === 1 ? '' : 's'} ${g.pn(p)} controls get +${e.p}/+${e.t} until end of turn`, { kind: 'minor' });
    },
    // Rakdos Charm: "Exile target player's graveyard."
    exileGyOf58(g, p, src, e, ctx, tgt) {
      const q = on58(g) && tgt?.player != null ? g.players[tgt.player] : null;
      if (!q || q.lost) return;
      const n = q.graveyard.length;
      for (const o of [...q.graveyard]) g.move(o, 'exile');
      g.log(`${g.cn(src)} exiles ${g.pn(q)}'s graveyard (${n} card${n === 1 ? '' : 's'})`, { kind: 'removal' });
    },
    // Rakdos Charm: "Each creature deals 1 damage to its controller." (each creature is the source: lifelink, infect)
    selfHurt58(g, p, src) {
      if (!on58(g)) return;
      const objs = g.alive().flatMap(q => q.battlefield).filter((/** @type {any} */ o) => o.fx.type.creature);
      for (const o of objs) { const q = g.players[o.controller]; if (q && !q.lost) g.damagePlayer(q, 1, o, false); }
      g.log(`${g.cn(src)}: each creature deals 1 damage to its controller (${objs.length} creature${objs.length === 1 ? '' : 's'})`, { kind: 'damage' });
    },
    // Prismari Command: "Target player draws two cards, then discards two cards."
    async loot58(g, p, src, e, ctx, tgt) {
      const q = on58(g) && tgt?.player != null ? g.players[tgt.player] : null;
      if (!q || q.lost) return;
      g.draw(q, e.n || 2);
      const cards = (await q.agent.chooseDiscard(g, q, Math.min(e.n || 2, q.hand.length))) || [];
      g.discard(q, cards);
    },
    // Prismari Command: "Target player creates a Treasure token."
    async treasureFor58(g, p, src, e, ctx, tgt) {
      const q = on58(g) && tgt?.player != null ? g.players[tgt.player] : null;
      if (!q || q.lost) return;
      await g.doEffect(q, src, { k: 'treasure', n: 1 }, {}, 0);
    },
    // Sheoldred's Edict: "Each opponent sacrifices a creature token / a planeswalker of their choice."
    async edict58(g, p, src, e) {
      if (!on58(g)) return;
      for (const q of g.opponents(p)) {
        const pool = edictPool58(q, e.what);
        const [o] = await pick(g, q, pool, 1, `${g.cn(src)}: choose a ${e.what === 'planeswalker' ? 'planeswalker' : 'creature token'} to sacrifice`, () => [worst(g, q, pool)].filter(Boolean));
        if (o) g.sacrifice(q, o);
      }
    },
    // Glissa Sunslayer: "Remove up to three counters from target permanent." (a person picks each one, or stops)
    async rmCounters58(g, p, src, e, ctx, tgt) {
      const o = on58(g) ? tgt?.obj : null;
      if (!o || o.zone !== 'battlefield') return;
      const took = [];
      for (let k = 0; k < (e.n || 3); k++) {
        const kinds = counterKinds58(o);
        if (!kinds.length) break;
        let kind = null;
        if (p.agent.human && p.agent.ui && !g.sim) {
          const r = await p.agent.ui.ask(`${g.cn(src)}: remove a counter from ${g.cn(o)} (${took.length} removed)`, { buttons: [...kinds.map(x => ({ label: `${x} counter`, value: x })), { label: 'Stop', value: '' }] });
          kind = kinds.includes(r?.button) ? r.button : null;
        } else {
          // (the AI: helpful counters off an opponent's permanent, harmful ones off its own)
          const mine = o.controller === p.idx;
          kind = (mine ? kinds.filter(x => HARMFUL58.has(x)) : ['loyalty', '+1/+1', ...kinds].filter(x => kinds.includes(x) && !HARMFUL58.has(x)))[0] || null;
        }
        if (!kind) break;
        if (kind === '+1/+1') o.counters--; else if (kind === '-1/-1') o.counters++; else if (kind === 'loyalty') o.loyalty--;
        else if (kind === 'time') o.timeCounters--; else if (kind === 'defense') o.defense--; else o.named[kind]--;
        took.push(kind);
      }
      g.log(took.length ? `${g.cn(src)} removes ${took.length} counter${took.length === 1 ? '' : 's'} from ${g.cn(o)} (${took.join(', ')})` : `${g.cn(src)}: no counters removed from ${g.cn(o)}`, { kind: 'minor' });
    },
    // Crux of Fate: "Destroy all Dragon creatures."
    async wipeTribe58(g, p, src, e) {
      if (!on58(g)) return;
      const n = wipeWhere57(g, p, src, { mode: 'destroy' }, (/** @type {any} */ o) => o.fx.type.creature && g.isA(o, e.tribe));
      g.log(`${g.cn(src)} destroys all ${e.tribe} creatures — ${n} gone`, { kind: 'removal' });
      await g.beat(0.8);
    },
    // Ghalta and Mavren: "Create a tapped and attacking X/X green Dinosaur creature token with trample, where X is the
    // greatest power among other attacking creatures." (it attacks a player or planeswalker the others attack: 508.4)
    async dino58(g, p, src) {
      if (!on58(g)) return;
      const others = otherAttackers58(g, src);
      const x = Math.max(0, ...others.map((/** @type {any} */ o) => g.power(o)));
      const before = new Set(p.battlefield);
      await g.doEffect(p, src, { k: 'token', n: 1, p: x, t: x, desc: 'green dinosaur', kw: ['trample'] }, {}, 0);
      const made = p.battlefield.filter((/** @type {any} */ o) => !before.has(o) && o.token);
      /** @type {Map<string, any>} */
      const at = new Map();
      for (const o of others) { const key = `${o.attacking}:${o.attackingObj?.iid ?? ''}`; const v = at.get(key) || { attacking: o.attacking, attackingObj: o.attackingObj || null, n: 0 }; v.n++; at.set(key, v); }
      let where = [...at.values()].sort((a, b) => b.n - a.n)[0] || null;
      if (where && at.size > 1 && p.agent.human && p.agent.ui && !g.sim) {
        const list = [...at.values()];
        const r = await p.agent.ui.ask(`${g.cn(src)}: what does the Dinosaur attack?`, { buttons: list.map((v, i) => ({ label: v.attackingObj ? g.cn(v.attackingObj) : g.pn(g.players[v.attacking]), value: i })) });
        if (Number.isInteger(r?.button) && list[r.button]) where = list[r.button];
      }
      for (const m of made) {
        if (where && m.zone === 'battlefield') Object.assign(m, { tapped: true, attacking: where.attacking, attackingObj: where.attackingObj, blockedBy: [], blocked: false });
        else if (m.zone === 'battlefield') m.tapped = true;
      }
      if (made.length) g.log(`${g.pn(p)} creates ${made.length === 1 ? 'a' : made.length} tapped${where ? ' and attacking' : ''} ${x}/${x} Dinosaur token${made.length === 1 ? '' : 's'} with trample (${g.cn(src)})`, { kind: 'minor' });
    },
    // Drown in Dreams: "Target player draws X cards."
    drawT58(g, p, src, e, ctx, tgt, X) {
      const q = on58(g) && tgt?.player != null ? g.players[tgt.player] : null;
      if (!q || q.lost) return;
      g.draw(q, Math.max(0, X(e.n)));
    },
    // Drown in Dreams: "Target player mills twice X cards." (the engine's mill: Bruvac and the like apply)
    async millT58(g, p, src, e, ctx, tgt, X) {
      if (!on58(g) || tgt?.player == null) return;
      await g.doEffect(p, src, { k: 'mill', who: 'target player', n: Math.max(0, X(e.n)) * (e.mult || 1) }, { targets: [tgt] }, 0);
    },
    // Bow of Nylea: "Put up to four target cards from your graveyard on the bottom of your library in any order." (the
    // cards are picked as it resolves, as the engine does for graveyard targets; the order picked is the order put)
    async gyBottom58(g, p, src, e) {
      if (!on58(g)) return;
      const pool = p.graveyard.filter((/** @type {any} */ o) => o !== src);
      const got = await pick(g, p, pool, e.n || 4, `${g.cn(src)}: choose up to ${e.n || 4} cards to put on the bottom of your library`, () => [...pool].sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a)).slice(0, e.n || 4));
      for (const c of got) if (c.zone === 'graveyard') g.move(c, 'library', { bottom: true });
      g.log(`${g.pn(p)} puts ${got.length} card${got.length === 1 ? '' : 's'} from their graveyard on the bottom of their library (${g.cn(src)})`, { kind: 'minor' });
    },
    // Eldrazi Confluence: "Target creature gets +3/-3 until end of turn."
    ptMod58(g, p, src, e, ctx, tgt) {
      const o = on58(g) ? tgt?.obj : null;
      if (!o || o.zone !== 'battlefield') return;
      o.tempP += e.p; o.tempT += e.t;
      g.log(`${g.cn(o)} gets ${e.p >= 0 ? '+' : ''}${e.p}/${e.t >= 0 ? '+' : ''}${e.t} until end of turn (${g.cn(src)})`, { kind: e.t < 0 ? 'removal' : 'minor' });
    },
    // Tooth and Nail: "Search your library for up to two creature cards, reveal them, put them into your hand, then
    // shuffle." (one search: Aven Mindcensor's top four and Opposition Agent apply, as for resolve.js 'tutor')
    async tutorN58(g, p, src, e) {
      if (!on58(g)) return;
      g.fire('search', { p: p.idx });
      let pool = p.library.filter((/** @type {any} */ x) => (e.types || []).some((/** @type {string} */ t) => x.fx.type[t]));
      if (g.opponents(p).some(q => q.battlefield.some((/** @type {any} */ s) => s.fx.searchTop4))) { const top = new Set(p.library.slice(-4)); pool = pool.filter((/** @type {any} */ x) => top.has(x)); }
      const got = await pick(g, p, pool, e.n || 2, `${g.cn(src)}: choose up to ${e.n || 2} ${(e.types || []).join(' or ')} cards`, () => [...pool].sort((a, b) => p.agent.value(g, b) + mv(b) * 0.3 - p.agent.value(g, a) - mv(a) * 0.3).slice(0, e.n || 2));
      const agent = g.opponents(p).find(q => q.battlefield.some((/** @type {any} */ o) => o.fx.searchHate));
      shuffle(p.library, g.rand);
      for (const c of got) g.move(c, agent ? 'exile' : 'hand');
      if (agent && got.length) g.log(`${g.pn(agent)}'s Opposition Agent controls the search: ${got.map((/** @type {any} */ c) => g.cn(c)).join(', ')} exiled instead`, { kind: 'removal' });
      else g.log(got.length ? `${g.pn(p)} searches for ${got.map((/** @type {any} */ c) => g.cn(c)).join(' and ')} and puts ${got.length === 1 ? 'it' : 'them'} into their hand` : `${g.cn(src)}: ${g.pn(p)} finds nothing`, { kind: 'minor' });
    },
    // Power Conduit: "Put a charge counter on target artifact."
    chargeOn58(g, p, src, e, ctx, tgt) {
      const o = on58(g) ? tgt?.obj : null;
      if (!o || o.zone !== 'battlefield' || !o.fx.type.artifact) return;
      const k = g.moreCounters(o, 1, 'charge');
      (o.named ||= {}).charge = (o.named.charge || 0) + k;
      g.log(`${g.cn(o)} gets ${k === 1 ? 'a' : k} charge counter${k === 1 ? '' : 's'} (${g.cn(src)})`, { kind: 'minor' });
    },
    // Tectonic Giant: "Exile the top two cards of your library. Choose one of them. Until the end of your next turn, you
    // may play that card." (the other stays exiled)
    async tectonic58(g, p, src) {
      if (!on58(g)) return;
      const got = p.library.slice(-2).reverse();
      for (const c of got) g.move(c, 'exile');
      const [c] = await pick(g, p, got, 1, `${g.cn(src)}: choose the card you may play until the end of your next turn`, () => [best(g, p, got)].filter(Boolean));
      if (c) c.mayPlay = { p: p.idx, until: g.turn + g.alive().length, free: false };
      g.log(`${g.pn(p)} exiles ${got.map((/** @type {any} */ x) => g.cn(x)).join(', ')}${c ? ` and may play ${g.cn(c)} until the end of their next turn` : ''} (${g.cn(src)})`, { kind: 'minor' });
    },
    // Naya Charm: "Return target card from a graveyard to its owner's hand." (picked as it resolves, as the engine does
    // for graveyard targets)
    async gyToHand58(g, p, src) {
      if (!on58(g)) return;
      const pool = g.players.flatMap(q => q.graveyard).filter((/** @type {any} */ o) => o !== src);
      const own = pool.filter((/** @type {any} */ o) => o.owner === p.idx);
      const [c] = await pick(g, p, pool, 1, `${g.cn(src)}: choose a card in a graveyard to return to its owner's hand`, () => [best(g, p, own.length ? own : pool)].filter(Boolean));
      if (!c || c.zone !== 'graveyard') return;
      g.move(c, 'hand');
      g.log(`${g.cn(src)} returns ${g.cn(c)} to ${g.pn(g.players[c.owner])}'s hand`, { kind: 'minor' });
    },
    // Naya Charm: "Tap all creatures target player controls." (each one that becomes tapped is a 'tapped' event)
    tapAllOf58(g, p, src, e, ctx, tgt) {
      const q = on58(g) && tgt?.player != null ? g.players[tgt.player] : null;
      if (!q || q.lost) return;
      const objs = q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && !o.tapped);
      for (const o of objs) { o.tapped = true; g.fire('tapped', { o, p: o.controller }); }
      g.log(`${g.cn(src)} taps all creatures ${g.pn(q)} controls (${objs.length})`, { kind: 'removal' });
    },
    // Kogla and Yidaro's channel: "Shuffle this card into your library from your graveyard" (only from the graveyard)
    shuffleSelf58(g, p, src) {
      if (!on58(g) || src.zone !== 'graveyard') return;
      const q = g.players[src.owner];
      g.move(src, 'library');
      shuffle(q.library, g.rand);
      g.log(`${g.pn(q)} shuffles ${g.cn(src)} into their library`, { kind: 'minor' });
    },
    // Eldrazi Confluence: "Exile target nonland permanent, then return it to the battlefield tapped under its owner's
    // control." (any player's permanent; a token exiled stays gone, 111.7)
    blinkAny58(g, p, src, e, ctx, tgt) {
      const o = on58(g) ? tgt?.obj : null;
      if (!o || o.zone !== 'battlefield' || o.fx.type.land) return;
      if (o.token) { g.move(o, 'exile'); g.log(`${g.cn(src)} exiles ${g.cn(o)} (a token: it doesn't return)`, { kind: 'removal' }); return; }
      const owner = g.players[o.owner];
      g.move(o, 'exile', { stay: true });
      if (!owner || owner.lost || o.zone !== 'exile') return;
      o.controller = owner.idx;
      g.move(o, 'battlefield', { tapped: true });
      g.log(`${g.cn(src)} exiles ${g.cn(o)} and returns it to the battlefield tapped under ${g.pn(owner)}'s control`, { kind: 'minor' });
      g.trigger(o, 'etb');
    },
  };
  return R;
}
/** (rules 58) The X the AI is weighing for an X spell (its candidate, or what its mana pays after the rest of the cost) @param {Game} g */
const x58 = (g, p, src) => p.agent.xOverride ?? g.xNow ?? Math.max(0, g.availableMana(p) - mv(src || g.targetSrc));
/** (rules 58) What the targets chosen so far for this spell already take (Game.pickedTargets) @param {Game} g */
const taken58 = g => new Set((g.pickedTargets || []).map((/** @type {any} */ t) => t?.obj).filter(Boolean));
/** (rules 58) The AI's target for a rules 58 effect, or undefined when the usual choice (aiTarget51) applies
 * @param {Game} g @param {any} p @param {any} e @param {any[]} objs */
function aiTarget58(g, p, e, objs) {
  const opps = [...g.opponents(p)];
  switch (e.id) {
    case 'exileGyOf58': { const q = opps.sort((a, b) => b.graveyard.length - a.graveyard.length || a.idx - b.idx)[0]; return q ? { player: q.idx } : null; }
    // (Drown in Dreams' draw: always itself; value58 keeps the mode out when X would empty its library)
    case 'drawT58': return { player: p.idx };
    case 'millT58': { const q = opps.sort((a, b) => a.library.length - b.library.length || a.idx - b.idx)[0]; return q ? { player: q.idx } : null; }
    case 'tapAllOf58': {
      const pow = (/** @type {any} */ q) => q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && !o.tapped).reduce((s, /** @type {any} */ o) => s + g.power(o), 0);
      const q = opps.sort((a, b) => pow(b) - pow(a) || a.idx - b.idx)[0];
      return q ? { player: q.idx } : null;
    }
    case 'blinkAny58': {
      // (an opponent's token is gone for good; else our own permanent whose enter ability is worth repeating)
      const free = objs.filter(o => !taken58(g).has(o) && o !== g.targetSrc && !o.fx.type.land);
      const tok = best(g, p, free.filter(o => o.token && o.controller !== p.idx));
      if (tok) return { obj: tok };
      const own = free.filter(o => o.controller === p.idx && !o.token && o.fx.etb?.length && !o.fx.etb.some((/** @type {any} */ x) => x.k === 'blink' || (x.k === 'c51' && x.id === 'blinkAny58')));
      const o = own.sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a))[0];
      return o ? { obj: o } : null;
    }
    case 'ptMod58': {
      // (+3/-3: a creature of an opponent's it kills, not one an earlier choice already aims at)
      const o = best(g, p, objs.filter(o => !taken58(g).has(o) && o.controller !== p.idx && g.toughness(o) - (o.damage || 0) + e.t <= 0 && !g.has(o, 'indestructible')));
      return o ? { obj: o } : null;
    }
    case 'rmCounters58': {
      const helpful = (/** @type {any} */ o) => counterKinds58(o).filter(k => !HARMFUL58.has(k)).length;
      const o = best(g, p, objs.filter(o => o.controller !== p.idx && helpful(o) > 0)) || best(g, p, objs.filter(o => o.controller === p.idx && counterKinds58(o).some(k => HARMFUL58.has(k))));
      return o ? { obj: o } : null;
    }
    case 'chargeOn58': {
      const own = objs.filter(o => o.controller === p.idx);
      const o = own.sort((a, b) => (b.named?.charge || 0) - (a.named?.charge || 0) || p.agent.value(g, b) - p.agent.value(g, a))[0];
      return o ? { obj: o } : null;
    }
    default: return undefined;
  }
}
/** (rules 58) The AI's worth of a rules 58 effect, or undefined @param {Game} g @param {any} p @param {any} src @param {any} e */
function value58(g, p, src, e) {
  if (!on58(g)) return undefined;
  const all = g.players.flatMap(q => q.battlefield);
  switch (e.id) {
    case 'drawMaxPow58': return maxPow58(g, p, e) * 0.9;
    case 'teamPump58': return notTribe58(g, p, e).length * (g.active === p.idx && g.phase === 'main1' ? 1 : 0.4);
    case 'exileGyOf58': return Math.max(0, ...g.opponents(p).map(q => q.graveyard.length * 0.15));
    case 'selfHurt58': return hurtWorth58(g, p);
    case 'loot58': return 1;
    case 'treasureFor58': return 1;
    case 'edict58': return g.opponents(p).reduce((s, q) => { const o = worst(g, q, edictPool58(q, e.what)); return s + (o ? Math.max(0.5, p.agent.value(g, o) * 0.5) : 0); }, 0) || -1;
    case 'rmCounters58': return aiTarget58(g, p, e, all.filter(o => g.canTarget(p, o))) ? 1.5 : 0;
    case 'wipeTribe58': return wipeWorth57(g, p, (/** @type {any} */ o) => o.fx.type.creature && g.isA(o, e.tribe));
    case 'dino58': return Math.max(0, ...otherAttackers58(g, src).map((/** @type {any} */ o) => g.power(o))) * 0.8;
    // (Drown in Dreams: its own draw only while X leaves a card in the library; the mill by how much of the smallest
    // opposing library it takes)
    case 'drawT58': { const x = x58(g, p, src); return x > 0 && x < p.library.length ? x * 0.8 : -5; }
    case 'millT58': { const x = x58(g, p, src) * (e.mult || 1); const lib = Math.min(...g.opponents(p).map(q => q.library.length)); return x <= 0 ? 0 : x >= lib ? 12 : x * 0.15; }
    case 'gyBottom58': return 0.05;
    case 'ptMod58': { const t = aiTarget58(g, p, e, all.filter(o => o.fx.type.creature && g.canTarget(p, o))); return t?.obj ? p.agent.value(g, t.obj) * 0.9 : 0; }
    case 'tutorN58': return 3;
    case 'chargeOn58': return p.battlefield.some((/** @type {any} */ o) => o.fx.type.artifact && (o.named?.charge || 0) > 0) ? 0.3 : 0;
    case 'tectonic58': return 1.2;
    case 'blinkAny58': { const prev = g.targetSrc; g.targetSrc = src; try { const t = aiTarget58(g, p, e, all.filter(o => !o.fx.type.land && g.canTarget(p, o))); return t?.obj ? (t.obj.token && t.obj.controller !== p.idx ? p.agent.value(g, t.obj) * 0.9 : 1) : 0; } finally { g.targetSrc = prev; } }
    case 'gyToHand58': { const o = best(g, p, p.graveyard.filter((/** @type {any} */ x) => x !== src)); return o ? Math.max(0.3, p.agent.value(g, o) * 0.4) : 0; }
    case 'tapAllOf58': {
      // (nothing to tap is worth nothing)
      if (!g.opponents(p).some(q => q.battlefield.some((/** @type {any} */ o) => o.fx.type.creature && !o.tapped))) return 0;
      return g.active === p.idx && g.phase === 'main1' ? 1.5 : 0.3;
    }
    default: return undefined;
  }
}
// ---------- rules 59 (studio S4-2): the engine pieces the last dropped modes needed (overrides.js entries with since: 59)
//   spellNotMine59  "target spell you don't control" (Hullbreaker Horror): a { spell } target, like a counterspell's
//   oppAny59 / playerAny59  "any number of target opponents / players": the effect is written once per possible target
//                   (e.i = 0, 1, …, each "up to one"); each copy offers the players the earlier copies haven't taken, and
//                   none once an earlier copy was left without one (601.2c: the number of targets is announced first)
//   slot59          "choose one that hasn't been chosen this turn" (Parapet Thrasher): a mode whose source chose it this
//                   turn has no legal target (resolve.js modeLegal58), so it can't be chosen again (700.2)
//   role59          a Role token (111.10q, 303.7) attached to target creature you control (Charming Scoundrel)
const on59 = (/** @type {Game} */ g) => g.rules >= 59;
/** The spells on the stack p doesn't control (abilities aren't spells) @param {Game} g */
const oppSpells59 = (g, p) => g.stack.filter((/** @type {any} */ it) => !it.ability && !it.countered && it.p && it.p.idx !== p.idx);
/** The players an "any number of target …" copy may still take (null: no list, the copy is free to pick anyone)
 * @param {Game} g @param {any} e @param {number[]} pool */
function anyLeft59(g, e, pool) {
  const picked = g.pickedTargets;
  if (!picked) return pool;
  // (the copy before this one was left without a target: no more targets are announced)
  if (e.i > 0) { const prev = picked[picked.length - 1]; if (!prev || prev.none || prev.player == null) return []; }
  const taken = new Set(picked.filter(t => t?.player != null).map(t => t.player));
  return pool.filter(i => !taken.has(i));
}
/** Has this mode of src's ability been chosen this turn (resolved, or still on the stack)? @param {Game} g @param {any} src @param {any} e */
function slotUsed59(g, src, e) {
  if (!src) return false;
  if (src.modes59?.turn === g.turn && src.modes59.slots.includes(e.slot59)) return true;
  return g.stack.some((/** @type {any} */ it) => it.ability && it.o === src && (it.effects || []).some((/** @type {any} */ x) => x?.k === 'c51' && x.slot59 === e.slot59));
}
/** @param {Game} g @param {any} src @param {any} e */
export function markSlot59(g, src, e) {
  if (!src) return;
  if (src.modes59?.turn !== g.turn) src.modes59 = { turn: g.turn, slots: [] };
  if (!src.modes59.slots.includes(e.slot59)) src.modes59.slots.push(e.slot59);
}
/** (rules 59) The targets of a rules 59 effect, or null when another rule applies @param {Game} g @param {any} p @param {any} e @param {any[]} all @param {any} src */
function targets59(g, p, e, all, src) {
  if (e.slot59 != null && slotUsed59(g, src, e)) return { objs: [] };
  switch (e.tg) {
    // (a spell is a { spell } target: no list for a person to click; with no such spell the mode has no legal target)
    case 'spellNotMine59': return oppSpells59(g, p).length ? {} : { objs: [] };
    case 'oppAny59': return { players: anyLeft59(g, e, g.opponents(p).map(q => q.idx)) };
    case 'playerAny59': return { players: anyLeft59(g, e, g.alive().map(q => q.idx)) };
    case 'ownCreature59': return { objs: p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && g.canTarget(p, o)) };
    // ("target artifact that opponent controls": the opponent the trigger is about, g.trig59 while its targets are
    // chosen; checked again as it resolves)
    case 'thatOppArtifact59': {
      const who = /** @type {any} */ (g).trig59?.target;
      return { objs: all.filter(o => o.fx.type.artifact && (who != null ? o.controller === who : o.controller !== p.idx) && g.canTarget(p, o)) };
    }
    // (a mode with no target of its own, only "hasn't been chosen this turn": no list, so it can be chosen)
    case 'modeFree59': return {};
    default: return null;
  }
}
/** The players an "any number" copy aims at, best first, for the AI @param {Game} g @param {any} e @param {number[]} pool @param {(q: any) => number} score */
function anyPick59(g, e, pool, score) {
  // (no new target as it resolves: the targets were announced as it was cast)
  if (!g.pickedTargets && e.i > 0) return null;
  const q = pool.map(i => g.players[i]).filter(x => x && !x.lost && !(x.shield >= g.turn) && score(x) > 0).sort((a, b) => score(b) - score(a) || a.idx - b.idx)[0];
  return q ? { player: q.idx } : null;
}
/** Will of the Abzan: the creature an opponent sacrifices (one with the greatest power; theirs to choose among those) @param {Game} g @param {any} q */
const maxPowPool59 = (g, q) => { const cr = q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature); const top = Math.max(-Infinity, ...cr.map((/** @type {any} */ o) => g.power(o))); return cr.filter((/** @type {any} */ o) => g.power(o) === top); };
/** What Will of the Abzan's first mode takes from q, for the AI @param {Game} g */
const abzanWorth59 = (g, p, q) => { const o = worst(g, q, maxPowPool59(g, q)); return (o ? Math.max(1, p.agent.value(g, o) * 0.7) : 0) + (q.life <= 3 ? 30 : 1); };
/** Thraben Charm's damage: twice the creatures p controls @param {any} p */
const twiceCreatures59 = p => 2 * p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature).length;
/** @param {Game} g @param {any} p @param {any} it */
const spellWorth59 = (g, p, it) => mv(it.o) + (it.o.fx.type.creature || it.o.fx.type.planeswalker ? 1.5 : 0) + (it.o.fx.spell || []).filter((/** @type {any} */ x) => ['counter', 'remove', 'wipe', 'win', 'steal'].includes(x.k)).length * 2;
/** (rules 59) The AI's target for a rules 59 effect, or undefined @param {Game} g @param {any} p @param {any} e @param {any[]} objs @param {any} src */
function aiTarget59(g, p, e, objs, src) {
  switch (e.id) {
    case 'bounceSpell59': { const it = [...oppSpells59(g, p)].sort((a, b) => spellWorth59(g, p, b) - spellWorth59(g, p, a))[0]; return it ? { spell: it } : null; }
    case 'abzanEdict59': return anyPick59(g, e, targets59(g, p, e, [], src)?.players || [], q => abzanWorth59(g, p, q));
    case 'exileGyAny59': return anyPick59(g, e, (targets59(g, p, e, [], src)?.players || []).filter(i => i !== p.idx), q => q.graveyard.length);
    case 'dmgTwice59': {
      const n = twiceCreatures59(p), foes = objs.filter(o => o.controller !== p.idx && g.canTarget(p, o));
      const o = best(g, p, foes.filter(o => g.toughness(o) - (o.damage || 0) <= n && !g.has(o, 'indestructible'))) || best(g, p, foes);
      return o ? { obj: o } : null;
    }
    case 'role59': {
      // (a creature of ours without a Role of ours already: a second one replaces the first, 303.7a)
      const mine = objs.filter(o => o.controller === p.idx);
      const fresh = mine.filter(o => !g.attachments(o).some((/** @type {any} */ a) => a.fx.subtypes.includes('role') && a.controller === p.idx));
      const o = best(g, p, fresh.length ? fresh : mine);
      return o ? { obj: o } : null;
    }
    case 'destroyThatArt59': { const o = best(g, p, objs.filter(o => o.controller !== p.idx)); return o ? { obj: o } : null; }
    case 'dmgOtherOpps59': case 'impulse59': return null;
    default: return undefined;
  }
}
/** (rules 59) The AI's worth of a rules 59 effect, or undefined @param {Game} g @param {any} p @param {any} src @param {any} e */
function value59(g, p, src, e) {
  if (!on59(g)) return undefined;
  switch (e.id) {
    case 'bounceSpell59': { const it = aiTarget59(g, p, e, [], src); return it?.spell ? spellWorth59(g, p, it.spell) * 0.8 : 0; }
    // (the copies share out the opponents: copy i is worth the i-th best)
    case 'abzanEdict59': { const v = g.opponents(p).filter(q => !(q.shield >= g.turn)).map(q => abzanWorth59(g, p, q)).sort((a, b) => b - a); return v[e.i] || 0; }
    case 'exileGyAny59': { const v = g.opponents(p).map(q => q.graveyard.length * 0.15).sort((a, b) => b - a); return v[e.i] || 0; }
    case 'dmgTwice59': {
      const n = twiceCreatures59(p);
      const o = best(g, p, g.players.flatMap(q => q.battlefield).filter((/** @type {any} */ x) => x.fx.type.creature && x.controller !== p.idx && g.canTarget(p, x) && g.toughness(x) - (x.damage || 0) <= n && !g.has(x, 'indestructible')));
      return o ? p.agent.value(g, o) * 0.9 : 0;
    }
    case 'untapThat59': return g.active === p.idx ? 0.8 : 0.4;
    case 'role59': return p.battlefield.some((/** @type {any} */ o) => o.fx.type.creature) ? 1.5 + g.opponents(p).length * 0.2 : 0;
    case 'destroyThatArt59': { const t = aiTarget59(g, p, e, targets59(g, p, e, g.players.flatMap(q => q.battlefield), src)?.objs || [], src); return t?.obj ? Math.max(0.5, p.agent.value(g, t.obj)) : 0; }
    case 'dmgOtherOpps59': { const who = /** @type {any} */ (g).trig59?.target; return g.opponents(p).filter(q => q.idx !== who).reduce((s, q) => s + (q.life <= 4 ? 20 : 1.6), 0); }
    case 'impulse59': return 1.2;
    default: return undefined;
  }
}
/** (rules 67) the second reader's look at a Role's text (cards67.js puts it here) @type {{ f: (card: any) => any }} */
export const roleRead = { f: c => c };
/** (rules 59) A Role token of this kind attached to the creature host, through the token replacement effects (Doubling
 * Season: two, the older put into the graveyard by 303.7a; Chatterfang: Squirrels as well) @param {Game} g */
export async function makeRole59(g, p, src, host, role) {
  const TEXT = { wicked: 'Enchant creature\nEnchanted creature gets +1/+1.\nWhen this Aura is put into a graveyard from the battlefield, each opponent loses 1 life.',
    // (rules 67: the other Roles of Wilds of Eldraine, 111.10)
    ...(g.rules >= 67 ? { cursed: 'Enchant creature\nEnchanted creature has base power and toughness 1/1.', monster: 'Enchant creature\nEnchanted creature gets +1/+1 and has trample.', royal: 'Enchant creature\nEnchanted creature gets +1/+1 and has ward {1}.',
      sorcerer: 'Enchant creature\nEnchanted creature gets +1/+1 and has "Whenever this creature attacks, scry 1."', virtuous: 'Enchant creature\nEnchanted creature gets +1/+1 for each enchantment you control.',
      'young hero': 'Enchant creature\nEnchanted creature has "Whenever this creature attacks, if its toughness is 3 or less, put a +1/+1 counter on it."' } : {}) };
  const text = /** @type {Record<string, string>} */ (TEXT)[role];
  if (!text) return;
  const name = role.replace(/\b[a-z]/g, (/** @type {string} */ c) => c.toUpperCase());
  const ev = await R.replaceAsync(g, { type: 'tokens', p, groups: [{ kind: 'role', n: 1 }] }, R.tokenDefs(g, { p }), R.tokenScore, p, R.tokenText);
  for (const x of ev.groups) {
    const n = Math.min(Math.max(0, x.n), 40);
    for (let k = 0; k < n; k++) {
      if (x.kind === 'role') {
        if (host.zone !== 'battlefield') break;
        const card = { name, frontName: name, typeLine: 'Token Enchantment — Aura Role', manaCost: '', cmc: 0, text, fullText: text, keywords: [], produced: [], art: src.card.art, isToken: true, colorIdentity: [], colors: [] };
        /** @type {any} */ (card).fx = tokenFx(card);
        const o = g.mk(g.rules >= 67 ? roleRead.f(card) : card, p, { token: true });
        o.zone = 'battlefield'; o.ts = ++g.tsN; o.attachedTo = host;
        p.battlefield.push(o);
        g.entered(o);
        g.log(`${g.pn(p)} creates a ${name} Role token attached to ${g.cn(host)} (${g.cn(src)})`, { kind: 'minor' });
        // (303.7a, 704.5z) the other Roles p controls on that permanent go to the graveyard: the newest stays
        for (const r of g.players.flatMap(q => q.battlefield).filter((/** @type {any} */ r) => r !== o && r.attachedTo === host && r.controller === p.idx && r.fx.subtypes.includes('role'))) {
          g.move(r, 'graveyard');
          g.log(`${g.cn(r)} is put into the graveyard: ${g.cn(host)} has a newer Role of ${g.pn(p)}'s`, { kind: 'minor', rule: '704.5z' });
        }
      } else if (x.kind === 'creature' || x.kind === 'thopter') g.createToken(p, x.spec, src);
      else if (x.kind === 'squirrel') g.createToken(p, { p: 1, t: 1, desc: 'green squirrel', kw: [] }, src);
      else if (x.kind === 'treasure') g.createTreasure(p, src);
      else g.createArtifactToken(p, x.kind, src);
    }
  }
}
function RUN59() {
  /** @type {Record<string, (g: Game, p: any, src: any, e: any, ctx: any, tgt: any, X: (n: any) => number) => Promise<void> | void>} */
  const R59 = {
    // Hullbreaker Horror: "Return target spell you don't control to its owner's hand." Not a counter: a spell that
    // can't be countered goes too, and nothing "counters" it. It leaves the stack as the counterspell's Remand does
    // (engine.js: countered with toHand); a spell cast with flashback is exiled instead (702.34a); a copy ceases to exist
    bounceSpell59(g, p, src, e, ctx, tgt) {
      const it = on59(g) ? tgt?.spell : null;
      if (!it || !g.stack.includes(it) || it.ability || it.countered) return;
      if (!it.p || it.p.idx === p.idx) { g.log(`${g.cn(src)}: ${g.cn(it.o)} is not a legal target (you control it)`, { kind: 'minor', rule: '608.2b' }); return; }
      const alt = it.paid?.alt;
      it.countered = true; it.bounced59 = true;
      if (alt === 'flashback' || alt === 'jumpstart' || alt === 'harmonize34' || alt === 'beam43' || it.o.castAftermath) it.toExile = true; else it.toHand = true;
      g.log(`${g.cn(src)} returns ${g.cn(it.o)} to its owner's hand${it.toExile ? ' — cast with flashback, it is exiled instead' : ''}`, { kind: 'removal' });
      g.emit('update');
    },
    // Will of the Abzan: "Any number of target opponents each sacrifice a creature with the greatest power among
    // creatures that player controls and lose 3 life." (each copy is one of those opponents; a player once only)
    async abzanEdict59(g, p, src, e, ctx, tgt) {
      const q = on59(g) && tgt?.player != null ? g.players[tgt.player] : null;
      if (!q || q.lost || q.idx === p.idx) return;
      const done = (ctx.any59 ||= {})[e.grp59 || 'abzan'] ||= [];
      if (done.includes(q.idx)) return;
      done.push(q.idx);
      const pool = maxPowPool59(g, q);
      if (pool.length) {
        const [o] = pool.length > 1 ? await pick(g, q, pool, 1, `${g.cn(src)}: choose a creature with the greatest power to sacrifice`, () => [worst(g, q, pool)].filter(Boolean)) : pool;
        const s = o || worst(g, q, pool);
        if (s) g.sacrifice(q, s);
      } else g.log(`${g.cn(src)}: ${g.pn(q)} controls no creature to sacrifice`, { kind: 'minor' });
      await g.doEffect(p, src, { k: 'loseLife', n: 3 }, { targets: [{ player: q.idx }] }, 0);
    },
    // Thraben Charm: "~ deals damage equal to twice the number of creatures you control to target creature." (counted
    // as it resolves)
    async dmgTwice59(g, p, src, e, ctx, tgt) {
      const o = on59(g) ? tgt?.obj : null;
      if (!o || o.zone !== 'battlefield' || !o.fx.type.creature) return;
      await g.doEffect(p, src, { k: 'damage', n: twiceCreatures59(p), to: 'target creature' }, { ...ctx, targets: [tgt] }, 0);
    },
    // Thraben Charm: "Exile any number of target players' graveyards." (each copy is one of those players)
    exileGyAny59(g, p, src, e, ctx, tgt) {
      const q = on59(g) && tgt?.player != null ? g.players[tgt.player] : null;
      if (!q || q.lost) return;
      const done = (ctx.any59 ||= {})[e.grp59 || 'gy'] ||= [];
      if (done.includes(q.idx)) return;
      done.push(q.idx);
      const n = q.graveyard.length;
      for (const o of [...q.graveyard]) g.move(o, 'exile');
      g.log(`${g.cn(src)} exiles ${g.pn(q)}'s graveyard (${n} card${n === 1 ? '' : 's'})`, { kind: 'removal' });
    },
    // Tiller Engine: "Untap that land." (the land that entered tapped)
    untapThat59(g, p, src, e, ctx) {
      const o = on59(g) ? ctx?.trig?.o : null;
      if (!o || o.zone !== 'battlefield' || !o.tapped) return;
      g.untapObj(o);
      g.log(`${g.cn(src)} untaps ${g.cn(o)}`, { kind: 'minor' });
    },
    // Parapet Thrasher: "Destroy target artifact that opponent controls." (the opponent the Dragons dealt damage to)
    destroyThatArt59(g, p, src, e, ctx, tgt) {
      const o = on59(g) ? tgt?.obj : null;
      if (!o || o.zone !== 'battlefield' || !o.fx.type.artifact) return;
      const who = ctx?.trig?.target;
      if (who != null ? o.controller !== who : o.controller === p.idx) { g.log(`${g.cn(src)}: ${g.cn(o)} is not a legal target (not that opponent's)`, { kind: 'minor', rule: '608.2b' }); return; }
      if (g.destroy(o)) g.log(`${g.cn(src)} destroys ${g.cn(o)}`, { kind: 'removal' });
    },
    // Parapet Thrasher: "This creature deals 4 damage to each other opponent." (other than the one dealt combat damage)
    dmgOtherOpps59(g, p, src, e, ctx) {
      if (!on59(g)) return;
      const who = ctx?.trig?.target;
      for (const q of g.opponents(p)) if (q.idx !== who && !q.lost) { g.damagePlayer(q, 4, src, false); g.log(`${g.cn(src)} deals 4 damage to ${g.pn(q)}`, { kind: 'damage' }); }
    },
    // Parapet Thrasher: "Exile the top card of your library. You may play it this turn."
    async impulse59(g, p, src, e, ctx) {
      if (!on59(g)) return;
      await g.doEffect(p, src, { k: 'impulse', n: 1 }, { ...ctx, targets: [] }, 0);
    },
    // Charming Scoundrel: "Create a Wicked Role token attached to target creature you control."
    async role59(g, p, src, e, ctx, tgt) {
      const o = on59(g) ? tgt?.obj : null;
      if (!o || o.zone !== 'battlefield' || !o.fx.type.creature || o.controller !== p.idx) return;
      await makeRole59(g, p, src, o, e.role || 'wicked');
    },
  };
  return R59;
}
/** (rules 59) A watcher that decides for itself whether its event triggers it (triggers.js watchMatches, w.m59), or false
 * @param {Game} g @param {any} w @param {any} s the watching permanent @param {any} q its controller @param {any} info */
export function match59(g, w, s, q, info) {
  if (!on59(g)) return false;
  const o = info?.o;
  switch (w.m59) {
    // Tiller Engine: "Whenever a land you control enters tapped"
    case 'enteredTapped59': return !!o && o.zone === 'battlefield' && !!o.fx.type.land && o.controller === q.idx && !!o.tapped;
    // (rules 60) Amulet of Vigor: "Whenever a permanent you control enters tapped" (any permanent, not only lands)
    case 'enteredTappedAny60': return g.rules >= 60 && !!o && o.zone === 'battlefield' && o.controller === q.idx && !!o.tapped;
    // Parapet Thrasher: "Whenever one or more Dragons you control deal combat damage to an opponent": once for each
    // opponent dealt damage by the batch (a trigger waiting for that opponent takes the rest)
    case 'dragonsHitOpp59': {
      if (!o || o.controller !== q.idx || !g.isA(o, 'dragon') || info.target == null || !(info.n > 0)) return false;
      if (!g.opponents(q).some(x => x.idx === info.target)) return false;
      if (g.queue.some((/** @type {any} */ x) => x.w === w && x.o === s && x.trig?.target === info.target)) return false;
      return { ...info };
    }
    default: return false;
  }
}
// ---------- rules 60 (studio S5-2): the misreads of the Sprint 4 coverage sample (tests/known-defects.json before)
//   mustAttackOpp60  "Creatures your opponents control attack this turn if able" (Bident of Thassa): not goad, they may
//                    attack anyone, the activator included
//   equip60          Blackblade Reforged's "Equip {7}" (any creature you control; its fx.equip is "Equip legendary
//                    creature {3}", fx.equipLegend60)
//   treeMana60       Three Tree City's "{2}, {T}: Choose a color. Add an amount of mana of that color equal to the number
//                    of creatures you control of the chosen type."
//   attachPer60      "Equipped creature gets +1/+1 for each land you control" (attachPT60, asked by cards50.js pt50)
//   onCast.copy60    magecraft: "whenever you cast or copy an instant or sorcery spell" (magecraftCopy60)
const on60 = (/** @type {Game} */ g) => g.rules >= 60;
const COLOR_NAME60 = /** @type {Record<string, string>} */ ({ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' });
/** (rules 60) The targets of a rules 60 effect, or null @param {Game} g @param {any} p @param {any} e @param {any} src */
function targets60(g, p, e, src) {
  if (e.tg === 'equipTarget60') return { objs: p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && o !== src && g.canTarget(p, o, src)) };
  return null;
}
/** (rules 60) The AI's target for a rules 60 effect, or undefined @param {Game} g @param {any} p @param {any} e @param {any[]} objs @param {any} src */
function aiTarget60(g, p, e, objs, src) {
  if (e.id !== 'equip60') return undefined;
  const o = best(g, p, objs.filter(x => x !== src?.attachedTo));
  return o ? { obj: o } : null;
}
/** (rules 60) The creatures of Three Tree City's chosen type you control @param {any} p @param {any} src */
export const treeCount60 = (p, src) => (src?.chosenType ? p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && (o.fx.subtypes.includes(src.chosenType) || o.fx.kw.has('changeling'))).length : 0);
/** (rules 60) The color the AI wants most: the colored symbols of the spells in its hand and command zone @param {any} p */
export function wantColor60(p) {
  /** @type {Record<string, number>} */ const n = { W: 0, U: 0, B: 0, R: 0, G: 0 };
  for (const c of [...p.hand, ...p.command]) if (!c.fx.type.land) for (const m of String(c.card.manaCost || '').matchAll(/\{([WUBRG])(?:\/[WUBRGP2])?\}/g)) n[m[1]]++;
  const top = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] > 0) return top[0];
  return COLORS.find(c => (p.commanders || []).some((/** @type {any} */ k) => (k.colorIdentity || []).includes(c))) || 'W';
}
/** (rules 60) The AI's worth of a rules 60 effect, or undefined @param {Game} g @param {any} p @param {any} src @param {any} e */
function value60(g, p, src, e) {
  if (!on60(g)) return undefined;
  switch (e.id) {
    // (worth something only on an opponent's turn before its attacks: they must attack, maybe into our blockers)
    case 'mustAttackOpp60': {
      const q = g.players[g.active];
      if (!q || q.idx === p.idx || !['upkeep', 'draw', 'main1', 'begCombat'].includes(g.phase)) return 0;
      return 0.3 * q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && !o.tapped).length;
    }
    case 'equip60': {
      if (src?.attachedTo?.zone === 'battlefield') return 0;
      // (a legendary creature takes the cheaper Equip legendary creature {3})
      if (p.battlefield.some((/** @type {any} */ o) => o.fx.type.creature && o.fx.type.legendary)) return 0;
      const t = aiTarget60(g, p, e, targets60(g, p, { tg: 'equipTarget60' }, src)?.objs || [], src);
      return t?.obj ? 1 + 0.4 * p.battlefield.filter((/** @type {any} */ o) => o.fx.type.land).length : 0;
    }
    case 'treeMana60': {
      // (like addManaN: worth it when the mana unlocks something in hand; the {2} and the land's own {C} are spent)
      const n = treeCount60(p, src), avail = g.availableMana(p), after = avail - 3 + n;
      if (n <= 3) return 0;
      const unlocks = [...p.hand, ...p.command].some((/** @type {any} */ o) => !o.fx.type.land && mv(o) > avail && mv(o) <= after && (p.agent.value(g, o) >= 3 || p.agent.pieceWorth?.(g, p, o)));
      return unlocks ? n : 0;
    }
    default: return undefined;
  }
}
function RUN60() {
  /** @type {Record<string, (g: Game, p: any, src: any, e: any, ctx: any, tgt: any, X: (n: any) => number) => Promise<void> | void>} */
  const R60 = {
    // Bident of Thassa: "Creatures your opponents control attack this turn if able." The creatures there as it resolves
    // (611.2c); they attack any player or planeswalker they could (combat.js mustAttack27), not only goaded away from you
    mustAttackOpp60(g, p, src) {
      if (!on60(g)) return;
      const objs = g.opponents(p).flatMap(q => q.battlefield).filter((/** @type {any} */ o) => o.fx.type.creature);
      for (const o of objs) o.mustAttack27 = g.turn;
      g.log(`${g.cn(src)}: ${objs.length} creature${objs.length === 1 ? '' : 's'} ${g.pn(p)}'s opponents control attack this turn if able`, { kind: 'minor' });
    },
    // Blackblade Reforged: "Equip {7}" (702.6a: attach to target creature you control; as equipAttach resolves)
    equip60(g, p, src, e, ctx, tgt) {
      const o = on60(g) ? tgt?.obj : null;
      if (src.zone !== 'battlefield' || src.controller !== p.idx || !o || o.zone !== 'battlefield' || o.controller !== p.idx || !o.fx.type.creature || o === src) { g.log(`${g.cn(src)}: equip does nothing`, { kind: 'minor', rule: '701.3b' }); return; }
      if (src.attachedTo === o) return;
      g.attachEquipment(p, src, o);
    },
    // Three Tree City: "Choose a color. Add an amount of mana of that color equal to the number of creatures you control
    // of the chosen type." (a person chooses the color; the AI the color its hand needs most)
    async treeMana60(g, p, src) {
      if (!on60(g)) return;
      const n = treeCount60(p, src);
      let col = wantColor60(p);
      if (p.agent.human && p.agent.ui && !g.sim) {
        const r = await p.agent.ui.ask(`${g.cn(src)}: choose a color (${n} mana)`, { buttons: COLORS.map(c => ({ label: COLOR_NAME60[c], value: c })) });
        if (COLORS.includes(r?.button)) col = r.button;
      }
      for (let k = 0; k < n; k++) p.pool.push({ colors: [col] });
      g.log(`${g.pn(p)} chooses ${COLOR_NAME60[col]} and adds ${n} ${COLOR_NAME60[col]} mana (${g.cn(src)}: ${src.chosenType || 'no creature type'})`, { kind: 'minor' });
      g.emit('update');
    },
  };
  return R60;
}
/** (rules 60) "Equipped creature gets +1/+1 for each land you control" (Blackblade Reforged): what the Equipment
 * attached to o adds ("you" is the Equipment's controller), or null @param {Game} g @param {any} o */
export function attachPT60(g, o) {
  if (!on60(g) || o.zone !== 'battlefield') return null;
  let p = 0, t = 0;
  for (const a of g.attachments(o)) {
    const per = a.fx.attachPer60;
    if (!per) continue;
    const q = g.players[a.controller];
    const k = q ? q.battlefield.filter((/** @type {any} */ x) => g.isA(x, per.what)).length : 0;
    p += per.p * k; t += per.t * k;
  }
  return p || t ? { p, t } : null;
}
/** (rules 60; magecraft is an ability word, 207.2c) Copying an instant or sorcery spell triggers "whenever you cast or copy" abilities of
 * the copier's permanents (Storm-Kiln Artist, Archmage Emeritus, Professor Onyx): one trigger per copy @param {Game} g
 * @param {any} q the player who copies @param {any} o the spell copied */
export function magecraftCopy60(g, q, o) {
  if (!on60(g) || !q || q.lost || !o?.fx || !(o.fx.type.instant || o.fx.type.sorcery)) return;
  if (g.rules >= 68) g.fire('copied68', { o, p: q.idx });
  for (const s of q.battlefield) {
    if (s === o) continue;
    for (const oc of [...(s.fx.onCast27 || []), s.fx.onCast]) {
      if (!oc?.copy60 || !(oc.what === 'instant or sorcery' || oc.what === 'any' || g.spellIs(o, oc.what))) continue;
      if (oc.turnOnce9 && !g.onceOk(s, 'cast')) continue;
      g.queue.push({ o: s, effects: oc.effects, label: `${o.card.name} was copied`, p: q, trig: { o, p: q.idx } });
    }
  }
}
/** @param {Game} g @param {any} p @param {any} src @param {any} e @param {any} ctx @param {any} tgt @param {(n: any) => number} X */
export async function run51(g, p, src, e, ctx, tgt, X) {
  if (!on51(g)) return;
  // (rules 59) "choose one that hasn't been chosen this turn": this mode of the source's ability has now been chosen
  if (g.rules >= 59 && e.slot59 != null) markSlot59(g, src, e);
  const f = RUN[e.id];
  if (f) await f(g, p, src, e, ctx, tgt, X);
}
// A yes/no for a person ("you may"); the AI says `ai`
/** @param {Game} g */
async function mayDo(g, p, text, ai) {
  if (p.agent.human && p.agent.ui && !g.sim) {
    const r = await p.agent.ui.ask(text, { buttons: [{ label: 'Yes', value: 'yes', primary: true }, { label: 'No', value: 'no' }] });
    return r?.button === 'yes';
  }
  return ai;
}

// ---------- conditions (triggers.js evalCond 'c51')
/** @param {Game} g */
export function cond51(g, p, src, c, ctx) {
  if (!on51(g)) return false;
  if (c.id === 'spentMore') { const o = ctx.trig?.o; return !!o && (o.spent37 || 0) > g.power(src); }
  if (c.id === 'notTheirTurn') { const who = ctx.trig?.p; return who != null && g.active !== who; }
  return false;
}

// ---------- statics, asked by the engine
/** The colors and amount a source makes (mana.js units): Damping Sphere, Gemstone Caverns, Command Tower @param {Game} g */
export function manaUnits51(g, p, s, n, colors) {
  if (!on51(g)) return { n, colors };
  const m = s.fx.mana;
  if (m.luck51 && (s.named?.luck || 0) > 0) colors = [...COLORS];
  if (m.identity51) {
    // (the deck's commanders, and any commander of theirs in the command zone; none: no mana, 903.4f)
    const id = new Set([...(p.commanders || []), ...p.command.filter((/** @type {any} */ o) => o.isCommander && o.owner === p.idx).map((/** @type {any} */ o) => o.card)].flatMap((/** @type {any} */ c) => c.colorIdentity || []));
    colors = colors.filter((/** @type {string} */ c) => id.has(c));
    if (!colors.length) n = 0;
  }
  if (s.fx.type.land && n >= 2 && g.alive().some(q => q.battlefield.some((/** @type {any} */ o) => o.fx.damping51))) { n = 1; colors = ['C']; }
  return { n, colors };
}
/** Can this source make mana now (mana.js sources)? Remote Farm needs a depletion counter @param {Game} g @param {any} o */
export const sourceOk51 = (g, o) => !on51(g) || !o.fx.mana?.depletion51 || (o.named?.depletion || 0) > 0;
/** Mana amounts that count something (mana.js manaAmount): Metalworker @param {Game} g */
export function manaAmount51(g, p, s) {
  if (s.fx.mana?.dyn === 'artHand51') return on51(g) ? 2 * p.hand.filter((/** @type {any} */ o) => o.fx.type.artifact && o !== p.casting).length : 0;
  return null;
}
/** After a source is tapped for mana (mana.js): Remote Farm loses a depletion counter, and is sacrificed with the last @param {Game} g */
export function tappedForMana51(g, p, s) {
  if (!on51(g) || !s.fx.mana?.depletion51) return;
  s.named = { ...(s.named || {}), depletion: Math.max(0, (s.named?.depletion || 0) - 1) };
  if (!s.named.depletion && s.zone === 'battlefield') { g.log(`${g.cn(s)} has no depletion counters left and is sacrificed`, { kind: 'minor' }); g.sacrifice(p, s); }
}
/** Extra generic cost for a spell (mana.js cost): Damping Sphere, Disruptor Flute @param {Game} g */
export function costMod51(g, p, o, c) {
  if (!on51(g)) return;
  for (const q of g.alive()) for (const s of q.battlefield) {
    if (s.fx.dampingTax51) c.generic += g.castThisTurn(p).filter((/** @type {any} */ x) => x !== o).length;
    if (s.fx.flute51 && s.chosenName51 && s.chosenName51 === o.card.name) c.generic += 3;
  }
}
/** An ability's cost (Engine.abilityCost): Agatha's Soul Cauldron lets any mana pay a creature's abilities @param {Game} g */
export function abilityCost51(g, p, o, c) {
  if (!on51(g) || !o.fx.type.creature || o.controller !== p.idx || !c.pips.length || !p.battlefield.some((/** @type {any} */ s) => s.fx.cauldronMana51)) return;
  c.generic += c.pips.filter((/** @type {any} */ x) => !x.phy).length;
  c.pips = c.pips.filter((/** @type {any} */ x) => x.phy);
}
/** A cast refused (mana.js spellCapped): Ranger-Captain of Eos @param {Game} g */
export const castBan51 = (g, p, o) => on51(g) && g.ncSilenced51?.[p.idx] === g.turn && !o.fx.type.creature;
/** An activated ability (not a mana ability) that can't be activated: Grand Abolisher, Disruptor Flute @param {Game} g */
export function abilityBan51(g, p, o, ab) {
  if (!on51(g)) return false;
  const manaAb = (ab?.effects || []).length > 0 && ab.effects.every((/** @type {any} */ e) => e.k === 'addMana' || e.k === 'addManaN' || (g.rules >= 60 && e.k === 'c51' && e.id === 'treeMana60'));
  if (g.active !== p.idx && (o.fx.type.artifact || o.fx.type.creature || o.fx.type.enchantment) && g.players[g.active]?.battlefield.some((/** @type {any} */ s) => s.fx.abolisher51)) return true;
  if (!manaAb && g.alive().some(q => q.battlefield.some((/** @type {any} */ s) => s.fx.fluteLock51 && s.chosenName51 === o.card.name))) return true;
  return false;
}
/** A mana source an opponent can't tap during Grand Abolisher's controller's turn @param {Game} g */
export const manaBan51 = (g, p, o) => on51(g) && g.active !== p.idx && (o.fx.type.artifact || o.fx.type.creature || o.fx.type.enchantment) && !!g.players[g.active]?.battlefield.some((/** @type {any} */ s) => s.fx.abolisher51);
/** Damage doubling (resolve.js moreDamageOps): Mjölnir's equipped creature @param {Game} g */
export function damageOps51(g, src) {
  if (!on51(g) || !src?.fx?.type?.creature || src.zone !== 'battlefield') return [];
  return g.attachments(src).filter((/** @type {any} */ a) => a.fx.doubleEquipped51).map(() => ({ mul: 2 }));
}
/** Equip worthy (Mjölnir): a legendary non-Villain creature that's red and/or white @param {Game} g */
export function equipOk51(g, eq, target) {
  // (rules 60) Blackblade Reforged: its equip ability (fx.equip) is "Equip legendary creature {3}"; Equip {7} is an
  // ability of its own (equip60)
  if (g.rules >= 60 && eq.fx.equipLegend60 && !target?.fx?.type?.legendary) return false;
  if (!on51(g) || !eq.fx.worthy51) return true;
  const cols = g.colorsOf(target);
  return !!target.fx.type.legendary && !target.fx.subtypes.includes('villain') && (cols.includes('R') || cols.includes('W'));
}
/** Abilities a creature is granted (Engine.abilitiesOf): Agatha's Soul Cauldron @param {Game} g */
export function granted51(g, o) {
  if (!on51(g) || o.zone !== 'battlefield' || !o.fx.type.creature || (o.counters || 0) <= 0) return [];
  const out = [];
  for (const s of g.players[o.controller].battlefield) if (s.fx.cauldron51) for (const c of s.exiled51 || []) if (c.zone === 'exile') out.push(...(c.fx.abilities || []).map((/** @type {any} */ a) => ({ ...a, granted51: true })));
  return out;
}
/** As a permanent enters (zones.js entered): named counters it enters with, the name Disruptor Flute names @param {Game} g */
export function entered51(g, o) {
  if (!on51(g)) return;
  if (o.fx.entersNamed51 && !o.namedSet51) { o.namedSet51 = true; o.named = { ...(o.named || {}), ...o.fx.entersNamed51 }; }
  if ((o.fx.flute51 || o.fx.fluteLock51) && !o.chosenName51) {
    const p = g.players[o.controller];
    // (the AI names the opponents' most valuable card it can see: a permanent, a commander)
    const seen = g.opponents(p).flatMap(q => [...q.battlefield, ...q.command]).filter((/** @type {any} */ x) => !x.token && !x.fx.type.land);
    const pickO = best(g, p, seen);
    o.chosenName51 = pickO?.card.name || g.opponents(p).flatMap(q => q.commanders || [])[0]?.name || null;
    if (o.chosenName51) g.log(`${g.cn(o)}: ${g.pn(p)} names ${o.chosenName51}`, { kind: 'minor' });
  }
}
/** Leylines at the start (Engine.start): Gemstone Caverns only for a player who isn't the starting player @param {Game} g */
export function leyline51(g, p, o) {
  if (!on51(g) || !o.fx.gemstone51) return true;
  if (p.idx === g.active) return false;
  const rest = p.hand.filter((/** @type {any} */ x) => x !== o);
  if (!rest.length) return false;
  o.afterLeyline51 = true;
  return true;
}
/** After a leyline is put onto the battlefield: Gemstone Caverns gets a luck counter and a card is exiled from the hand @param {Game} g */
export async function afterLeyline51(g, p, o) {
  if (!o.afterLeyline51) return;
  o.afterLeyline51 = false;
  o.named = { ...(o.named || {}), luck: 1 };
  const rest = p.hand.filter((/** @type {any} */ x) => x !== o);
  const [x] = await pick(g, p, rest, 1, `${g.cn(o)}: exile a card from your hand`, () => [worst(g, p, rest)].filter(Boolean));
  const ex = x || worst(g, p, rest);
  if (ex) { g.move(ex, 'exile'); g.log(`${g.pn(p)} exiles ${g.cn(ex)} from their hand (${g.cn(o)})`, { kind: 'minor' }); }
}
/** At the beginning of combat (combat.js): Tezzeret's emblem @param {Game} g */
export function begCombat51(g, p) {
  if (!on51(g)) return;
  for (const em of p.emblems51 || []) if (em.id === 'tez') g.queue.push({ o: em.src, effects: [E('tezCounters', { tg: 'ownArtifact' })], label: "Tezzeret's emblem", p });
}
/** A spell cast or a land played with Apple of Eden's permission: its owner draws a card @param {Game} g */
export function played51(g, p, o) {
  if (!on51(g) || !o.apple51 || o.apple51.p !== p.idx || o.apple51.turn !== g.turn) return;
  const owner = g.players[o.owner];
  o.apple51 = null;
  if (owner && !owner.lost) { g.log(`${g.pn(owner)} draws a card (Apple of Eden)`, { kind: 'minor' }); g.draw(owner, 1); }
}
/** At the cleanup / end of turn: Liquimetal Torque's artifacts stop being artifacts; Apple of Eden's cards go home @param {Game} g */
export function endStep51(g) {
  if (!on51(g)) return;
  for (const b of (g.appleBack51 || []).filter((/** @type {any} */ x) => x.turn <= g.turn)) {
    for (const o of b.cards) if (o.zone === 'exile') { o.mayPlay = null; o.apple51 = null; o.hiddenExile = false; g.move(o, 'hand'); }
    g.log(`${g.pn(g.players[b.owner])}'s exiled cards return to their hand (Apple of Eden)`, { kind: 'minor' });
  }
  g.appleBack51 = (g.appleBack51 || []).filter((/** @type {any} */ x) => x.turn > g.turn);
}
/** @param {Game} g */
export function cleanup51(g) {
  if (!on51(g)) return;
  for (const o of g.untilEot51 || []) if (o.torque51) { o.fx = o.torque51.fx; o.torque51 = null; }
  g.untilEot51 = [];
}
