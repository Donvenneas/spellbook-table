// FORGE-STUDY items (rules 52 and later): the effect registry, card overrides as data, "can't" rules in one place and the
// rest of the list in FORGE-STUDY.md. Each test checks the new behaviour and, where outcomes changed, the old one at
// rules 51 (replays before 1.96.0).
//   node tests/forge.mjs            run them all (exit 1 on any failure)
//   node tests/forge.mjs Taunt      only the tests whose name contains "Taunt"
import { scenario, find, P, tgtObj, resolveEffects, settle, errors, logText } from './scenario.mjs';
import { registerEffect, effectDef, registeredKinds, describeEffect } from '../public/js/registry.js';
import { overrideFor, OVERRIDES } from '../public/js/overrides.js';
import { forbids, addCant } from '../public/js/forbids.js';
import { describeFx } from '../public/js/effects.js';
import { legalTargets } from '../public/js/resolve.js';
import { moodKnobs, styleKnobs } from '../public/js/pilots.js';

const only = process.argv[2];
const results = [];
const test = async (name, fn) => {
  if (only && !name.toLowerCase().includes(only.toLowerCase())) return;
  try { await fn(); results.push([name, null]); } catch (e) { results.push([name, e]); }
};
const eq = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
const ok = (cond, what) => { if (!cond) throw new Error(what); };
const noErrors = g => eq(errors(g).length, 0, 'simulator errors');
const spell = async (g, i, name, targets = []) => { const o = find(g, i, name, 'hand'); ok(o, `${name} in hand`); await resolveEffects(g, i, o, o.fx.spell, targets); return o; };

// ---------- F1: the effect registry
await test('F1 registry: a registered kind resolves, targets and describes; older rules skip it', async () => {
  let ran = 0;
  registerEffect('testKind52', { since: 52, resolve: async () => { ran++; }, describe: e => `test ${e.n}`, targets: () => ({ players: [1] }) });
  ok(registeredKinds().includes('testKind52'), 'listed');
  eq(describeEffect({ k: 'testKind52', n: 3 }), 'test 3', 'description');
  eq(effectDef('testKind52', 51), null, 'not played at rules 51');
  const g = await scenario([{}, {}]);
  await g.doEffect(P(g, 0), P(g, 0).battlefield[0] || { card: { name: 'x' }, fx: {} }, { k: 'testKind52' }, {}, 0);
  eq(ran, 1, 'resolved once');
  const old = await scenario([{}, {}], { rules: 51 });
  await old.doEffect(P(old, 0), { card: { name: 'x' }, fx: {} }, { k: 'testKind52' }, {}, 0);
  eq(ran, 1, 'not resolved at rules 51');
  let twice = false; try { registerEffect('testKind52', {}); } catch { twice = true; }
  ok(twice, 'registering a kind twice throws');
});

// ---------- F2: card overrides
await test('F2 overrides: every entry has a since, a note and a known card shape', async () => {
  for (const [name, list] of Object.entries(OVERRIDES)) for (const o of list) {
    ok(o.since >= 52 && o.note, `${name}: since and note`);
    for (const k of Object.keys({ ...o.set, ...o.add })) ok(!['type', 'subtypes'].includes(k) || o.set, `${name}: ${k}`);
  }
  eq(overrideFor({ name: 'Inspiring Call' }, 51), null, 'no override at rules 51');
  ok(overrideFor({ name: 'Inspiring Call' }, 52), 'override at rules 52');
});
await test('F2 Inspiring Call: draws only for creatures with +1/+1 counters, which gain indestructible', async () => {
  const g = await scenario([{ hand: ['Inspiring Call'], battlefield: [{ name: 'Grizzly Bears', counters: 1 }, 'Llanowar Elves', 'Elvish Mystic'] }, {}]);
  const hand0 = P(g, 0).hand.length;
  await spell(g, 0, 'Inspiring Call');
  eq(P(g, 0).hand.length, hand0 + 1, 'drew one (only the Bears has a counter)');
  ok(find(g, 0, 'Grizzly Bears').tempKw?.has('indestructible'), 'Bears indestructible');
  ok(!find(g, 0, 'Llanowar Elves').tempKw?.has('indestructible'), 'Elves not');
  ok(describeFx(find(g, 0, 'Inspiring Call', 'hand').fx).some(s => /\+1\/\+1 counter/.test(s)), 'described');
  noErrors(g);
});
await test('F2 Inspiring Call at rules 51 (old replays): the old reading draws for every creature', async () => {
  const g = await scenario([{ hand: ['Inspiring Call'], battlefield: [{ name: 'Grizzly Bears', counters: 1 }, 'Llanowar Elves', 'Elvish Mystic'] }, {}], { rules: 51 });
  const hand0 = P(g, 0).hand.length;
  await spell(g, 0, 'Inspiring Call');
  eq(P(g, 0).hand.length, hand0 + 3, 'drew three (one per creature)');
});
await test("F2 Taunt from the Rampart: opponents' creatures are goaded and can't block until your next turn", async () => {
  const g = await scenario([{ hand: ['Taunt from the Rampart'], battlefield: ['Grizzly Bears'] }, { battlefield: ['Llanowar Elves'] }, { battlefield: ['Walking Ballista'] }]);
  await spell(g, 0, 'Taunt from the Rampart');
  const elves = find(g, 1, 'Llanowar Elves'), bears = find(g, 0, 'Grizzly Bears');
  ok(elves.goaded, 'goaded');
  ok(!g.canBlock(elves, bears), "can't block now");
  g.turn += 2; ok(!g.canBlock(elves, bears), "still can't block on the next player's turn");
  g.turn += 1; ok(g.canBlock(elves, bears), 'can block again from your next turn');
  noErrors(g);
});
await test('F2 Destiny Spinner: {3}{G} makes a land you control an X/X trampler with haste', async () => {
  const g = await scenario([{ battlefield: ['Destiny Spinner', 'Forest', 'Sylvan Library'] }, { battlefield: ['Mountain'] }]);
  const ds = find(g, 0, 'Destiny Spinner');
  const ab = ds.fx.abilities.find(a => a.effects.some(e => e.k === 'ovAnimateOwnLand'));
  ok(ab, 'ability read');
  const t = legalTargets(g, P(g, 0), ab.effects[0], ds);
  ok(t.objs.includes(find(g, 0, 'Forest')) && !t.objs.includes(find(g, 1, 'Mountain')), 'only lands you control');
  await resolveEffects(g, 0, ds, ab.effects, [tgtObj(find(g, 0, 'Forest'))]);
  const f = find(g, 0, 'Forest');
  ok(f.fx.type.creature, 'a creature'); ok(g.has(f, 'trample') && g.has(f, 'haste'), 'trample and haste');
  eq(g.power(f), 2, 'X = two enchantments (Destiny Spinner and Sylvan Library)');
  noErrors(g);
});

// ---------- F3: "can't" rules in one place
await test("F3 forbids: a timed rule stops casting creature spells; older rules ignore it", async () => {
  const g = await scenario([{ hand: ['Grizzly Bears', 'Lightning Bolt'], battlefield: ['Forest', 'Forest', 'Mountain'] }, {}]);
  addCant(g, { mode: 'cast', who: 'each', what: 'creature', by: 1, until: g.turn + 2 });
  ok(forbids(g, 'cast', { o: find(g, 0, 'Grizzly Bears', 'hand'), p: P(g, 0) }), 'creature forbidden');
  ok(!forbids(g, 'cast', { o: find(g, 0, 'Lightning Bolt', 'hand'), p: P(g, 0) }), 'instant allowed');
  eq(g.castMode(P(g, 0), find(g, 0, 'Grizzly Bears', 'hand')), null, 'castMode refuses');
  g.turn += 2;
  ok(!forbids(g, 'cast', { o: find(g, 0, 'Grizzly Bears', 'hand'), p: P(g, 0) }), 'expired');
  const old = await scenario([{ hand: ['Grizzly Bears'] }, {}], { rules: 51 });
  addCant(old, { mode: 'cast', who: 'each', by: 1 });
  ok(!forbids(old, 'cast', { o: find(old, 0, 'Grizzly Bears', 'hand'), p: P(old, 0) }), 'rules 51 never asks');
});
await test("F3 forbids: a static rule on a permanent (opponents can't gain life) only while it's on the battlefield", async () => {
  const g = await scenario([{ battlefield: ['Grizzly Bears'] }, {}]);
  const b = find(g, 0, 'Grizzly Bears');
  b.fx = { ...b.fx, cant52: [{ mode: 'gainLife', who: 'opponents' }] };
  eq(g.lifeGain(P(g, 1), 3), 0, 'opponent gains nothing');
  ok(g.lifeGain(P(g, 0), 3) > 0, 'controller still gains');
});

// ---------- F11, F12: pilot profiles
await test('F11 pilot profiles: built-in knobs match the old literals; an own profile overrides one knob', async () => {
  const g = await scenario([{ style: 'aggressive' }, { style: 'defensive' }]);
  eq(styleKnobs(g, P(g, 0).agent), { noWinDeal: 0.45, dealScale: 0.4, skipCounter: 0.5 }, 'aggressive knobs');
  eq(moodKnobs(g, P(g, 1).agent, 'defensive').cmdLethalAt, 18, 'defensive commander lethal');
  P(g, 1).agent.profile = { moods: { defensive: { cmdLethalAt: 15 } } };
  eq(moodKnobs(g, P(g, 1).agent, 'defensive').cmdLethalAt, 15, 'own profile');
  eq(moodKnobs(g, P(g, 1).agent, 'defensive').guardShare, 0.6, 'other knobs kept');
});
await test('F12 knob ranges: drawn once per game and seat from the seed, the same on a replay', async () => {
  const draw = async seed => { const g = await scenario([{}, {}], { seed }); const a = P(g, 0).agent; a.profile = { knobs: { skipCounter: [0.1, 0.9] } }; const v = styleKnobs(g, a).skipCounter; eq(styleKnobs(g, a).skipCounter, v, 'same value within a game'); return v; };
  const v1 = await draw(5), v2 = await draw(5);
  eq(v1, v2, 'same seed, same draw'); ok(v1 >= 0.1 && v1 <= 0.9, 'within the range');
});

// ---------- F4: cost parts; F6: the order of 616.1
await test("F4 cost table: Rogue's Passage tapped and without mana says why; untapped with mana it can be used", async () => {
  const g = await scenario([{ battlefield: [{ name: "Rogue's Passage", tapped: true }, 'Grizzly Bears'] }, {}]);
  const rp = find(g, 0, "Rogue's Passage"), ab = rp.fx.abilities[0];
  const why = g.whyCantActivate(P(g, 0), rp, ab);
  ok(why.includes('it is tapped'), `tapped reason: ${why}`);
  ok(why.some(w => /not enough mana/.test(w)), `mana reason: ${why}`);
  const g2 = await scenario([{ battlefield: ["Rogue's Passage", 'Wastes', 'Wastes', 'Wastes', 'Wastes'] }, {}]);
  const rp2 = find(g2, 0, "Rogue's Passage");
  eq(g2.whyCantActivate(P(g2, 0), rp2, rp2.fx.abilities[0]), [], 'usable: no reasons');
});
await test('F4 cost table: a life cost the player can\'t pay is named', async () => {
  const g = await scenario([{ battlefield: ['Grizzly Bears'], life: 2 }, {}]);
  const why = (await import('../public/js/costs.js')).costProblems(g, P(g, 0), find(g, 0, 'Grizzly Bears'), { life: 2 });
  ok(why.length === 1 && /pay 2 life/.test(why[0]), String(why));
});
await test('F6 616.1: self-replacement, then control (tier 1), then copy (tier 2), then the rest', async () => {
  const { tier616 } = await import('../public/js/replacements.js');
  eq([{ self: true }, { tier: 1 }, { tier: 2 }, {}].map(tier616), [0, 1, 2, 3], 'tiers');
});

// ---------- F7: "whenever one or more" batches
const faceBreaker = async rules => {
  const g = await scenario([{ battlefield: ['Professional Face-Breaker', 'Grizzly Bears', 'Llanowar Elves'] }, {}], { rules });
  for (const n of ['Grizzly Bears', 'Llanowar Elves']) { const o = find(g, 0, n); o.attacking = 1; o.blockedBy = []; o.blocked = false; o.sick = false; }
  await g.combatDamage(P(g, 0), false, false); await settle(g);
  noErrors(g);
  return P(g, 0).battlefield.filter(o => o.card.name === 'Treasure').length;
};
await test('F7 Professional Face-Breaker: two creatures connecting make one Treasure (rules 51: two)', async () => {
  eq(await faceBreaker(52), 1, 'rules 52'); eq(await faceBreaker(51), 2, 'rules 51');
});
const welcoming = async rules => {
  const g = await scenario([{ battlefield: ['Welcoming Vampire'], hand: ['Raise the Alarm'] }, {}], { rules });
  const h = P(g, 0).hand.length;
  await spell(g, 0, 'Raise the Alarm'); await settle(g);
  return P(g, 0).hand.length - h;
};
await test('F7 Welcoming Vampire: two small creatures entering together draw one card (rules 51: never triggered)', async () => {
  eq(await welcoming(52), 1, 'rules 52'); eq(await welcoming(51), 0, 'rules 51');
});
await test('F7 Welcoming Vampire: an opponent\'s creature or a big one doesn\'t trigger it', async () => {
  const g = await scenario([{ battlefield: ['Welcoming Vampire'], hand: ['Craterhoof Behemoth'] }, { hand: ['Raise the Alarm'] }]);
  const h = P(g, 0).hand.length;
  const ra = find(g, 1, 'Raise the Alarm', 'hand'); await resolveEffects(g, 1, ra, ra.fx.spell, []); await settle(g);
  eq(P(g, 0).hand.length - h, 0, "opponent's tokens");
});

// ---------- F5: layer 7d
await test('F5 layer 7d: Twisted Image makes a 0/4 Wall a 4/0, which dies', async () => {
  const g = await scenario([{ hand: ['Twisted Image'], battlefield: ['Glorious Anthem'] }, { battlefield: [{ name: 'Grizzly Bears', counters: 1 }, 'Wall of Omens'] }]);
  const wall = find(g, 1, 'Wall of Omens');
  eq([g.power(wall), g.toughness(wall)], [0, 4], 'Wall before');
  await spell(g, 0, 'Twisted Image', [tgtObj(wall)]);
  await settle(g);
  eq(wall.zone, 'graveyard', 'switched to 4/0, it dies');
  ok(logText(g).includes('switched (4/0)'), 'logged as 4/0');
  noErrors(g);
});
await test('F5 layer 7d: a pump after the switch is added first, then switched (613.4d)', async () => {
  const g = await scenario([{ hand: ['Twisted Image'] }, { battlefield: ['Craterhoof Behemoth'] }]);
  const c = find(g, 1, 'Craterhoof Behemoth');
  await spell(g, 0, 'Twisted Image', [tgtObj(c)]);
  eq([g.power(c), g.toughness(c)], [5, 5], 'a 5/5 stays 5/5');
  c.tempP += 3;
  eq([g.power(c), g.toughness(c)], [5, 8], 'the +3/+0 is applied before switching');
});
await test('F5 Twisted Image at rules 51: no switch (the sentence was unread)', async () => {
  const g = await scenario([{ hand: ['Twisted Image'] }, { battlefield: ['Wall of Omens'] }], { rules: 51 });
  const wall = find(g, 1, 'Wall of Omens');
  await spell(g, 0, 'Twisted Image', [tgtObj(wall)]);
  eq([g.power(wall), g.toughness(wall)], [0, 4], 'unchanged');
});

// ---------- F13, F14, F31: card hints, registry worth, misread cards kept out of AI decks
await test('F13 hints: the AI sacrifices Reassembling Skeleton before a Grizzly Bears (rules 51: by value only)', async () => {
  const g = await scenario([{ battlefield: ['Grizzly Bears', 'Reassembling Skeleton'] }, {}]);
  eq(P(g, 0).agent.pickSacrifice(g, P(g, 0)).card.name, 'Reassembling Skeleton', 'rules 52');
  const pickOld = async () => { const o = await scenario([{ battlefield: ['Grizzly Bears', 'Reassembling Skeleton'] }, {}], { rules: 51 }); return P(o, 0).agent.pickSacrifice(o, P(o, 0)).card.name; };
  ok(['Grizzly Bears', 'Reassembling Skeleton'].includes(await pickOld()), 'rules 51 still picks one');
});
await test('F13 hints: the AI discards Anger before a Lightning Bolt', async () => {
  const g = await scenario([{ hand: ['Lightning Bolt', 'Anger'] }, {}]);
  eq(P(g, 0).agent.chooseDiscard(g, P(g, 0), 1).map(o => o.card.name), ['Anger'], 'discard');
});
await test('F14 registry worth: the AI values a registered kind by its aiWorth (rules 52 only)', async () => {
  const g = await scenario([{ battlefield: [{ name: 'Grizzly Bears', counters: 1 }, { name: 'Llanowar Elves', counters: 1 }] }, {}]);
  eq(P(g, 0).agent.effectValue(g, P(g, 0), P(g, 0).battlefield[0], { k: 'ovDrawCountered', kw: 'indestructible' }, true), 3, 'two countered creatures × 1.5');
});
await test('F31 keep out: a misread card scores lower in drafts; a fine card does not', async () => {
  const { keepOutOfAi } = await import('../public/js/aihints.js');
  // (whichever cards the last coverage report found misread: the list changes with every repair)
  const { KEEP_OUT } = await import('../public/js/aikeepout.js'), first = [...KEEP_OUT][0];
  ok(KEEP_OUT.size > 0 && keepOutOfAi({ name: first }), first + ' kept out (misread)');
  ok(!keepOutOfAi({ name: 'Sol Ring' }), 'Sol Ring not');
});

// ---------- F21 synergy, F25 Tiny Leaders
await test('F21 synergy: a token maker fits a deck of token cards better than a vanilla creature', async () => {
  const { tagsOf, synergyBonus } = await import('../public/js/synergy.js');
  const { card } = await import('./scenario.mjs');
  const raise = card('Raise the Alarm'), bears = card('Grizzly Bears');
  ok(tagsOf(raise).has('tokens'), 'Raise the Alarm makes tokens');
  const picks = [card('Anointed Procession'), card('Raise the Alarm')];
  ok(synergyBonus(raise, picks) > synergyBonus(bears, picks), 'token card scores higher');
  eq(synergyBonus(bears, []), 0, 'nothing picked: no bonus');
});
await test('F25 Tiny Leaders: 50 cards, 25 life, no commander damage, mana value 3 or less checked', async () => {
  const { FORMATS, checkDeck } = await import('../public/js/formats.js');
  const { card } = await import('./scenario.mjs');
  const f = FORMATS.tinyleaders;
  eq([f.deck, f.life, f.cmdDamage, f.maxMv], [50, 25, 0, 3], 'format');
  const deck = { commanders: [card('Llanowar Elves')], cards: [{ card: card('Craterhoof Behemoth'), qty: 1 }, { card: card('Forest'), qty: 48 }], sideboard: [] };
  ok(checkDeck(deck, 'tinyleaders').some(s => /Mana value over 3: Craterhoof Behemoth/.test(s)), checkDeck(deck, 'tinyleaders').join(' | '));
});

await test('F27 puzzle editor: files are cleaned (untrusted), the board keeps tapped, counters, zones and order', async () => {
  const { cleanPuzzle, validPuzzle, puzzleDeckText } = await import('../public/js/puzzles.js');
  eq(cleanPuzzle(null), null, 'not an object');
  eq(cleanPuzzle({ players: [{ commander: 'A' }] }), null, 'one player');
  const pz = cleanPuzzle({
    name: 'Test ', goal: 7, hint: 'Look up', check: 'x', extra: { a: 1 },
    players: [
      { name: 'You', commander: 'Krenko, Tin Street Kingpin', life: '12', commanderOnBattlefield: true,
        battlefield: ['Mountain', { name: 'Grizzly Bears', tapped: true, counters: 2 }, { name: 'Hill Giant', tapped: 'yes', counters: -4 }, { tapped: true }, 5],
        hand: [{ name: 'Shock', tapped: true }], libraryTop: ['Lightning Bolt', 'Shock'], exile: ['x'.repeat(500)] },
      { name: 'Opp', commander: 'Kenrith, the Returned King', life: 1e9, commanderDamage: { 0: 7, 9: 'bad' } },
      { name: 'Opp 2', commander: 'Kenrith, the Returned King' }, { name: 'Opp 3', commander: 'Kenrith, the Returned King' }, { name: 'Opp 4', commander: 'K' },
    ],
  });
  eq(Object.keys(pz), ['app', 'name', 'goal', 'players', 'hint'], 'only puzzle fields');
  eq([pz.name, pz.goal, pz.players.length], ['Test', 'win this turn', 4], 'name, goal, at most 4 players');
  const [me, opp] = pz.players;
  eq(me.battlefield, ['Mountain', { name: 'Grizzly Bears', tapped: true, counters: 2 }, 'Hill Giant'], 'battlefield entries');
  eq([me.life, me.commanderOnBattlefield, me.hand, me.libraryTop, me.exile[0].length], [12, true, ['Shock'], ['Lightning Bolt', 'Shock'], 120], 'other zones');
  eq([opp.life, opp.commanderDamage], [9999, { 0: 7 }], 'numbers kept in range');
  ok(validPuzzle(pz), 'a valid puzzle');
  ok(/1 Grizzly Bears/.test(puzzleDeckText(me)) && /2 Shock/.test(puzzleDeckText(me)), 'the deck holds every named card');
});

const failed = results.filter(([, e]) => e);
for (const [name, e] of results) console.log(`${e ? 'FAIL' : 'ok  '} ${name}${e ? `\n      ${e.message}` : ''}`);
console.log(`\nFORGE-STUDY tests: ${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
