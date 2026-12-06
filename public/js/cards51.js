// Rules 51: cards the reader read wrongly or not at all, found by auditing a whole Commander deck (Zirda, the Dawnwaker
// artifact combo). Each fix is a corrected reading: scryfall.js normalize builds card.v51 for a card one of the lines
// below matches, with fix51 set, and effects.js analyzeCard calls fix51() at its end to correct what the usual reader
// made of that line. Game.mk uses card.v51 only at rules 51 and later, so older games and their replays keep the old
// reading. New effects are of kind 'c51' (resolved by run51); statics are fields ending in 51 that the engine asks
// through the hooks below (each checks g.rules >= 51).

import { shuffle } from './util.js';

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
  return {};
}
/** @param {Game} g @param {any} p @param {any} e @param {any} src */
export function aiTarget51(g, p, e, src) {
  const prev = g.targetSrc; g.targetSrc = src;
  let t;
  try { t = targets51(g, p, e); } finally { g.targetSrc = prev; }
  const objs = t.objs || [];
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
};
/** @param {Game} g @param {any} p @param {any} src @param {any} e @param {any} ctx @param {any} tgt @param {(n: any) => number} X */
export async function run51(g, p, src, e, ctx, tgt, X) {
  if (!on51(g)) return;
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
  const manaAb = (ab?.effects || []).length > 0 && ab.effects.every((/** @type {any} */ e) => e.k === 'addMana' || e.k === 'addManaN');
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
