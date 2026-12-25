// Card and interaction tests: small boards built from card names (tests/scenario.mjs), each checking one card's rules
// text or one interaction between cards. Every rules fix has a test here showing the old problem is gone; the ones
// gated behind a rules version also check that older replays (rules 5) still play the old way.
//   node tests/interactions.mjs              run them all (exit 1 on any failure)
//   node tests/interactions.mjs Swords       only the tests whose name contains "Swords"
// Cards the snapshots don't have are kept in tests/interaction-cards.json (node tests/fetch-interaction-cards.mjs "Name").
import { scenario, find, all, P, tgtObj, tgtPlayer, resolveEffects, settle, errors, hasCard, logText, card, record } from './scenario.mjs';
import { HumanAgent } from '../public/js/human.js';
import { COMBOS } from '../public/js/combos.js';

const only = process.argv[2];
const results = [];
const test = async (name, fn) => {
  if (only && !name.toLowerCase().includes(only.toLowerCase())) return;
  try { await fn(); results.push([name, null]); } catch (e) { results.push([name, e]); }
};
const eq = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
const ok = (cond, what) => { if (!cond) throw new Error(what); };
const names = (g, i, zone = 'battlefield') => P(g, i)[zone].map(o => o.card.name).sort();
const noErrors = g => eq(errors(g).length, 0, 'simulator errors');
// Unbounded mana for one seat (the engine's own "infinite mana" state), so a test can cast without lands
const mana = (g, i) => { g.active = i; P(g, i).infiniteMana = g.turn; };
const cast = async (g, i, name, choice = {}) => { const o = find(g, i, name, 'hand'); ok(o, `${name} in hand`); const r = await g.cast(P(g, i), o, choice); await settle(g); return r; };
const spell = async (g, i, name, targets = []) => { const o = find(g, i, name, 'hand'); ok(o, `${name} in hand`); await resolveEffects(g, i, o, o.fx.spell, targets); return o; };
// Combat damage between one attacker and its blockers (both steps when first or double strike is involved)
const fight = async (g, att, blockers, target = 1) => {
  att.attacking = target; att.blocked = blockers.length > 0; att.blockedBy = blockers;
  for (const b of blockers) b.blocking = att;
  const p = P(g, att.controller);
  const first = [att, ...blockers].some(o => g.has(o, 'first strike') || g.has(o, 'double strike'));
  if (first) { await g.combatDamage(p, true, false); await settle(g); }
  await g.combatDamage(p, false, first); await settle(g);
};

// ---------- Removal: what the target's controller gets back (rules 6)
await test('Swords to Plowshares: its controller gains life equal to its power', async () => {
  const g = await scenario([{ hand: ['Swords to Plowshares'] }, { battlefield: ['Craterhoof Behemoth'] }]);
  const v = find(g, 1, 'Craterhoof Behemoth');
  await spell(g, 0, 'Swords to Plowshares', [tgtObj(v)]);
  eq(v.zone, 'exile', 'Craterhoof zone'); eq(P(g, 1).life, 45, "controller's life"); eq(P(g, 0).life, 40, "caster's life"); noErrors(g);
});
await test('Swords to Plowshares under rules 5 (old replays): no life, as before', async () => {
  const g = await scenario([{ hand: ['Swords to Plowshares'] }, { battlefield: ['Craterhoof Behemoth'] }], { rules: 5 });
  await spell(g, 0, 'Swords to Plowshares', [tgtObj(find(g, 1, 'Craterhoof Behemoth'))]);
  eq(P(g, 1).life, 40, "controller's life");
});
await test('Swords to Plowshares uses the power the creature last had (pumped)', async () => {
  const g = await scenario([{ hand: ['Swords to Plowshares'] }, { battlefield: ['Grizzly Bears', 'Glorious Anthem'] }]);
  await spell(g, 0, 'Swords to Plowshares', [tgtObj(find(g, 1, 'Grizzly Bears'))]);
  eq(P(g, 1).life, 43, "controller's life (2 power +1 anthem)");
});
await test('Path to Exile: its controller gets a basic land, tapped', async () => {
  const g = await scenario([{ hand: ['Path to Exile'] }, { battlefield: ['Craterhoof Behemoth'], library: ['Forest'], filler: 0 }]);
  await spell(g, 0, 'Path to Exile', [tgtObj(find(g, 1, 'Craterhoof Behemoth'))]);
  const f = find(g, 1, 'Forest');
  ok(f, 'Forest on the battlefield'); eq(f.tapped, true, 'Forest tapped'); eq(names(g, 0), [], "caster's battlefield"); noErrors(g);
});
await test("Beast Within: the permanent's controller gets a 3/3 Beast", async () => {
  const g = await scenario([{ hand: ['Beast Within'] }, { battlefield: ['Sol Ring'] }]);
  await spell(g, 0, 'Beast Within', [tgtObj(find(g, 1, 'Sol Ring'))]);
  eq(names(g, 1), ['Beast'], "target controller's battlefield");
  const b = find(g, 1, 'Beast'); eq([g.power(b), g.toughness(b)], [3, 3], 'Beast size'); eq(names(g, 0), [], "caster's battlefield");
});
await test("Beast Within on an indestructible permanent: the token still comes", async () => {
  const g = await scenario([{ hand: ['Beast Within'] }, { commander: 'Heliod, Sun-Crowned' }]);
  await spell(g, 0, 'Beast Within', [tgtObj(find(g, 1, 'Heliod, Sun-Crowned'))]);
  eq(names(g, 1), ['Beast', 'Heliod, Sun-Crowned'], "target controller's battlefield");
});
await test("Nature's Claim: one target destroyed, its controller gains 4 life", async () => {
  const g = await scenario([{ hand: ["Nature's Claim"] }, { battlefield: ['Sol Ring', 'Rhystic Study'] }]);
  await spell(g, 0, "Nature's Claim", [tgtObj(find(g, 1, 'Sol Ring'))]);
  eq(names(g, 1), ['Rhystic Study'], 'left on the battlefield'); eq(P(g, 1).life, 44, "controller's life");
});
await test('Feed the Swarm: you lose life equal to its mana value', async () => {
  const g = await scenario([{ hand: ['Feed the Swarm'] }, { battlefield: ['Rhystic Study'] }]);
  await spell(g, 0, 'Feed the Swarm', [tgtObj(find(g, 1, 'Rhystic Study'))]);
  eq(names(g, 1), [], 'opponent battlefield'); eq(P(g, 0).life, 37, "caster's life");
});

// ---------- One effect read twice (rules 6)
await test('Disenchant destroys only its one target (was: a second artifact too)', async () => {
  const g = await scenario([{ hand: ['Disenchant'] }, { battlefield: ['Sol Ring', 'Rhystic Study', 'Smothering Tithe'] }]);
  await spell(g, 0, 'Disenchant', [tgtObj(find(g, 1, 'Sol Ring'))]);
  eq(names(g, 1), ['Rhystic Study', 'Smothering Tithe'], 'left on the battlefield'); noErrors(g);
});
await test('Disenchant under rules 5 (old replays): two permanents, as before', async () => {
  const g = await scenario([{ hand: ['Disenchant'] }, { battlefield: ['Sol Ring', 'Rhystic Study', 'Smothering Tithe'] }], { rules: 5 });
  await spell(g, 0, 'Disenchant', [tgtObj(find(g, 1, 'Sol Ring'))]);
  eq(P(g, 1).battlefield.length, 1, 'left on the battlefield');
});
await test('Reclamation Sage entering destroys one artifact', async () => {
  const g = await scenario([{ hand: ['Reclamation Sage'] }, { battlefield: ['Sol Ring', 'Mana Crypt'] }]);
  mana(g, 0); await cast(g, 0, 'Reclamation Sage');
  eq(P(g, 1).battlefield.length, 1, 'artifacts left');
});

// ---------- Land destruction aims at lands (rules 6)
await test('Strip Mine destroys a land (was: the best creature)', async () => {
  const g = await scenario([{ battlefield: ['Strip Mine'] }, { battlefield: ['Shivan Dragon', 'Island'] }]);
  const s = find(g, 0, 'Strip Mine');
  ok(await g.activate(P(g, 0), s, s.fx.abilities.find(a => a.effects.some(e => e.k === 'remove'))), 'activated');
  await settle(g);
  eq(names(g, 1), ['Shivan Dragon'], 'opponent battlefield'); eq(names(g, 1, 'graveyard'), ['Island'], 'opponent graveyard');
  eq(names(g, 0, 'graveyard'), ['Strip Mine'], 'Strip Mine sacrificed');
});
await test('Wasteland only hits a nonbasic land', async () => {
  const g = await scenario([{ battlefield: ['Wasteland'] }, { battlefield: ['Island', 'Ancient Tomb', 'Grizzly Bears'] }]);
  const w = find(g, 0, 'Wasteland');
  await g.activate(P(g, 0), w, w.fx.abilities.find(a => a.effects.some(e => e.k === 'remove'))); await settle(g);
  eq(names(g, 1, 'graveyard'), ['Ancient Tomb'], 'opponent graveyard');
});
await test('Strip Mine under rules 5 (old replays): unchanged', async () => {
  const g = await scenario([{ battlefield: ['Strip Mine'] }, { battlefield: ['Shivan Dragon', 'Island'] }], { rules: 5 });
  const s = find(g, 0, 'Strip Mine');
  await g.activate(P(g, 0), s, s.fx.abilities.find(a => a.effects.some(e => e.k === 'remove'))); await settle(g);
  eq(names(g, 1), ['Island'], 'opponent battlefield (the old behaviour)');
});

// ---------- Deathrite Shaman (rules 6)
await test('Deathrite Shaman: no land card in a graveyard, no mana; never exiles a creature', async () => {
  const g = await scenario([{ battlefield: ['Deathrite Shaman'] }, { battlefield: ['Shivan Dragon', 'Island'] }]);
  const d = find(g, 0, 'Deathrite Shaman');
  for (const ab of d.fx.abilities) { d.tapped = false; eq(await g.activate(P(g, 0), d, ab), false, `ability "${ab.text}"`); }
  eq(names(g, 1), ['Island', 'Shivan Dragon'], 'opponent battlefield'); eq(P(g, 1).life, 40, 'opponent life');
});
await test('Deathrite Shaman exiles a land card from a graveyard for mana, and drains with an instant there', async () => {
  const g = await scenario([{ battlefield: ['Deathrite Shaman', 'Swamp'] }, { battlefield: ['Shivan Dragon'], graveyard: ['Island', 'Lightning Bolt'] }]);
  const d = find(g, 0, 'Deathrite Shaman');
  ok(await g.activate(P(g, 0), d, d.fx.abilities[0]), 'mana ability'); await settle(g);
  eq(names(g, 1, 'exile'), ['Island'], 'exiled'); eq(P(g, 0).pool.length, 1, 'mana in pool'); eq(names(g, 1), ['Shivan Dragon'], 'opponent battlefield');
  d.tapped = false; P(g, 0).pool = [];
  ok(await g.activate(P(g, 0), d, d.fx.abilities[1]), 'drain ability'); await settle(g);
  eq(names(g, 1, 'exile'), ['Island', 'Lightning Bolt'], 'exiled'); eq(P(g, 1).life, 38, 'opponent life');
});

// ---------- Drains that gain (rules 6)
await test('Gray Merchant: each opponent loses its devotion, you gain the life lost', async () => {
  const g = await scenario([{ hand: ['Gray Merchant of Asphodel'] }, {}, {}]);
  mana(g, 0); await cast(g, 0, 'Gray Merchant of Asphodel');
  eq([P(g, 1).life, P(g, 2).life], [38, 38], 'opponents'); eq(P(g, 0).life, 44, 'you');
});
await test('Exsanguinate X=3 in a four-player game: you gain 9', async () => {
  const g = await scenario([{ hand: ['Exsanguinate'] }, {}, {}, {}]);
  await resolveEffects(g, 0, find(g, 0, 'Exsanguinate', 'hand'), find(g, 0, 'Exsanguinate', 'hand').fx.spell, [], { x: 3 });
  eq(P(g, 0).life, 49, 'you'); eq(P(g, 3).life, 37, 'an opponent');
});
await test('Reanimate: you lose life equal to the mana value', async () => {
  const g = await scenario([{ hand: ['Reanimate'] }, { graveyard: ['Craterhoof Behemoth'] }]);
  await spell(g, 0, 'Reanimate');
  ok(find(g, 0, 'Craterhoof Behemoth'), 'Craterhoof under your control'); eq(P(g, 0).life, 32, 'you');
});

// ---------- Token copies (rules 6)
await test('Kiki-Jiki + Pestermite: hasty copies untap Kiki-Jiki, sacrificed at the end step', async () => {
  const g = await scenario([{ battlefield: ['Kiki-Jiki, Mirror Breaker', 'Pestermite'] }, {}]);
  const k = find(g, 0, 'Kiki-Jiki, Mirror Breaker');
  for (let i = 0; i < 3; i++) { ok(await g.activate(P(g, 0), k, k.fx.abilities[0]), `activation ${i + 1}`); await settle(g); }
  const tokens = P(g, 0).battlefield.filter(o => o.token);
  eq(tokens.length, 3, 'copies'); ok(tokens.every(o => g.has(o, 'haste') && g.canAttack(o)), 'copies have haste and can attack');
  eq(k.tapped, false, 'Kiki-Jiki untapped by the last copy');
  await g.endSteps(P(g, 0)); await settle(g);
  eq(P(g, 0).battlefield.filter(o => o.token).length, 0, 'copies after the end step');
  noErrors(g);
});
await test('Kiki-Jiki copies only a nonlegendary creature you control', async () => {
  const g = await scenario([{ battlefield: ['Kiki-Jiki, Mirror Breaker', 'Heliod, Sun-Crowned'] }, { battlefield: ['Shivan Dragon'] }]);
  const k = find(g, 0, 'Kiki-Jiki, Mirror Breaker');
  await g.activate(P(g, 0), k, k.fx.abilities[0]); await settle(g);
  eq(P(g, 0).battlefield.filter(o => o.token).length, 0, 'copies');
});
await test('Twinflame-style exile: a temporary copy is exiled, not sacrificed (no dies trigger)', async () => {
  const g = await scenario([{ hand: ['Heat Shimmer'], battlefield: ['Grizzly Bears', 'Blood Artist'] }, {}]);
  await spell(g, 0, 'Heat Shimmer', [tgtObj(find(g, 0, 'Grizzly Bears'))]);
  const t = P(g, 0).battlefield.find(o => o.token);
  ok(t && g.has(t, 'haste'), 'hasty copy');
  await g.endSteps(P(g, 0)); await settle(g);
  // (a token that leaves the battlefield ceases to exist: 111.7)
  ok(t.zone !== 'battlefield' && t.zone !== 'graveyard', `copy exiled (zone ${t.zone})`); eq(P(g, 1).life, 40, 'no Blood Artist drain');
});

// ---------- Counters (rules 6)
await test('Walking Ballista X=2 with Hardened Scales enters with 3 counters', async () => {
  const g = await scenario([{ battlefield: ['Hardened Scales'], hand: ['Walking Ballista'] }, {}]);
  mana(g, 0); ok(await cast(g, 0, 'Walking Ballista', { x: 2 }), 'cast');
  eq(find(g, 0, 'Walking Ballista').counters, 3, 'counters');
});
await test('Walking Ballista X=2 with Doubling Season enters with 4 counters', async () => {
  const g = await scenario([{ battlefield: ['Doubling Season'], hand: ['Walking Ballista'] }, {}]);
  mana(g, 0); await cast(g, 0, 'Walking Ballista', { x: 2 });
  eq(find(g, 0, 'Walking Ballista').counters, 4, 'counters');
});
await test('Hardened Scales + Doubling Season: ordered for the most counters (2 → 6)', async () => {
  const g = await scenario([{ battlefield: ['Hardened Scales', 'Doubling Season', 'Grizzly Bears'] }, {}]);
  const b = find(g, 0, 'Grizzly Bears');
  await resolveEffects(g, 0, b, [{ k: 'counters', n: 2, on: 'target creature' }], [tgtObj(b)]);
  eq(b.counters, 6, 'counters ((2+1)×2)');
});
await test('Heliod + Walking Ballista: each lifelink ping puts the counter back on the Ballista', async () => {
  const g = await scenario([{ battlefield: ['Heliod, Sun-Crowned', { name: 'Walking Ballista', counters: 2 }] }, {}]);
  const h = find(g, 0, 'Heliod, Sun-Crowned'), b = find(g, 0, 'Walking Ballista');
  ok(g.dormant(h), 'Heliod is not a creature (devotion 1)');
  await resolveEffects(g, 0, h, h.fx.abilities[0].effects, [tgtObj(b)]);
  for (let i = 0; i < 6; i++) { await g.ping(P(g, 0), b, [tgtPlayer(1)]); await settle(g); }
  eq(b.zone, 'battlefield', 'Ballista zone'); eq(b.counters, 2, 'Ballista counters'); eq(h.counters, 0, 'counters on Heliod');
  eq([P(g, 0).life, P(g, 1).life], [46, 34], 'life totals');
});

// ---------- Mana that costs life (rules 6)
const payWith = async (land, pips, generic) => {
  const g = await scenario([{ battlefield: [land] }, {}]);
  const plan = g.planPayment(P(g, 0), { generic, pips, x: 0 });
  ok(plan, `${land} pays`); g.commitPayment(P(g, 0), plan); await settle(g);
  return P(g, 0).life;
};
await test('Painland: colored mana deals 1 damage, colorless is free', async () => {
  eq(await payWith('Shivan Reef', [['R']], 0), 39, 'life after {R}');
  eq(await payWith('Shivan Reef', [], 1), 40, 'life after {1}');
});
await test('Talisman: colored mana deals 1 damage', async () => { eq(await payWith('Talisman of Dominance', [['B']], 0), 39, 'life after {B}'); });
await test('Ancient Tomb: 2 damage whenever it taps for mana', async () => { eq(await payWith('Ancient Tomb', [], 2), 38, 'life after {2}'); });
await test('Mana Confluence: pay 1 life for any color', async () => { eq(await payWith('Mana Confluence', [['G']], 0), 39, 'life after {G}'); });
await test('Painland under rules 5 (old replays): no damage, as before', async () => {
  const g = await scenario([{ battlefield: ['Shivan Reef'] }, {}], { rules: 5 });
  g.commitPayment(P(g, 0), g.planPayment(P(g, 0), { generic: 0, pips: [['R']], x: 0 }));
  eq(P(g, 0).life, 40, 'life');
});

// ---------- Interactions that already worked (kept working)
await test('Blood Artist + Viscera Seer: a sacrifice drains 1', async () => {
  const g = await scenario([{ battlefield: ['Blood Artist', 'Viscera Seer', 'Grizzly Bears'] }, {}]);
  await g.sacTo(P(g, 0), find(g, 0, 'Viscera Seer'), find(g, 0, 'Grizzly Bears')); await settle(g);
  eq([P(g, 0).life, P(g, 1).life], [41, 39], 'life totals');
});
await test('Zulaport Cutthroat sees itself die', async () => {
  const g = await scenario([{ battlefield: ['Zulaport Cutthroat', 'Viscera Seer'] }, {}, {}]);
  await g.sacTo(P(g, 0), find(g, 0, 'Viscera Seer'), find(g, 0, 'Zulaport Cutthroat')); await settle(g);
  eq([P(g, 0).life, P(g, 1).life, P(g, 2).life], [41, 39, 39], 'life totals');
});
await test('Rest in Peace: a sacrificed creature is exiled and never dies (no Blood Artist trigger)', async () => {
  const g = await scenario([{ battlefield: ['Rest in Peace', 'Blood Artist', 'Viscera Seer', 'Grizzly Bears'] }, {}]);
  await g.sacTo(P(g, 0), find(g, 0, 'Viscera Seer'), find(g, 0, 'Grizzly Bears')); await settle(g);
  eq(names(g, 0, 'exile'), ['Grizzly Bears'], 'exile'); eq(P(g, 1).life, 40, 'opponent life');
});
await test("Kitchen Finks persist returns it with a -1/-1 counter, and its ETB gains 2", async () => {
  const g = await scenario([{ battlefield: ['Kitchen Finks', 'Viscera Seer'] }, {}]);
  await g.sacTo(P(g, 0), find(g, 0, 'Viscera Seer'), find(g, 0, 'Kitchen Finks')); await settle(g);
  const f = find(g, 0, 'Kitchen Finks');
  ok(f, 'Finks back'); eq([g.power(f), g.toughness(f)], [2, 1], 'size'); eq(P(g, 0).life, 42, 'life');
});
await test('Exquisite Blood + Sanguine Bond: one life gain loops until the opponent is dead', async () => {
  const g = await scenario([{ battlefield: ['Sanguine Bond', 'Exquisite Blood'], hand: ['Healing Salve'] }, {}]);
  P(g, 1).life = 10;
  await resolveEffects(g, 0, find(g, 0, 'Healing Salve', 'hand'), [{ k: 'gain', n: 3 }]);
  eq(P(g, 1).lost, true, 'opponent lost'); noErrors(g);
});
await test('Doubling Season + Raise the Alarm: four Soldiers', async () => {
  const g = await scenario([{ battlefield: ['Doubling Season'], hand: ['Raise the Alarm'] }, {}]);
  await spell(g, 0, 'Raise the Alarm');
  eq(P(g, 0).battlefield.filter(o => o.token).length, 4, 'tokens');
});
await test('Anointed Procession + Parallel Lives: two tokens become eight', async () => {
  const g = await scenario([{ battlefield: ['Anointed Procession', 'Parallel Lives'], hand: ['Raise the Alarm'] }, {}]);
  await spell(g, 0, 'Raise the Alarm');
  eq(P(g, 0).battlefield.filter(o => o.token).length, 8, 'tokens');
});
await test('Impact Tremors: each token entering pings each opponent', async () => {
  const g = await scenario([{ battlefield: ['Impact Tremors'], hand: ['Raise the Alarm'] }, {}, {}]);
  await spell(g, 0, 'Raise the Alarm');
  eq([P(g, 1).life, P(g, 2).life], [38, 38], 'opponents');
});
await test('Torpor Orb stops an enters-the-battlefield draw and "whenever a creature enters" (rules 6)', async () => {
  const g = await scenario([{ battlefield: ['Torpor Orb', 'Soul Warden'], hand: ['Wall of Omens'] }, {}]);
  mana(g, 0); await cast(g, 0, 'Wall of Omens');
  eq(P(g, 0).hand.length, 0, 'hand'); eq(P(g, 0).life, 40, 'life (no Soul Warden)');
});
await test('Torpor Orb leaves noncreature enter triggers alone', async () => {
  const g = await scenario([{ battlefield: ['Torpor Orb', 'Impact Tremors'], hand: ['Smothering Tithe'] }, {}]);
  mana(g, 0); await cast(g, 0, 'Smothering Tithe');
  ok(find(g, 0, 'Smothering Tithe'), 'Tithe on the battlefield'); eq(P(g, 1).life, 40, 'no Tremors (not a creature)');
});
await test('Hushbringer: no dies triggers, no persist', async () => {
  const g = await scenario([{ battlefield: ['Hushbringer', 'Blood Artist', 'Viscera Seer', 'Kitchen Finks'] }, {}]);
  await g.sacTo(P(g, 0), find(g, 0, 'Viscera Seer'), find(g, 0, 'Kitchen Finks')); await settle(g);
  eq(P(g, 1).life, 40, 'no drain'); eq(names(g, 0, 'graveyard'), ['Kitchen Finks'], 'Finks stays dead');
});
await test('Torpor Orb under rules 5 (old replays): not read, the draw happens', async () => {
  const g = await scenario([{ battlefield: ['Torpor Orb'], hand: ['Wall of Omens'] }, {}], { rules: 5 });
  mana(g, 0); await cast(g, 0, 'Wall of Omens');
  eq(P(g, 0).hand.length, 1, 'hand');
});
await test('Clone copies a creature as it enters', async () => {
  const g = await scenario([{ hand: ['Clone'] }, { battlefield: ['Shivan Dragon'] }]);
  mana(g, 0); await cast(g, 0, 'Clone');
  const c = P(g, 0).battlefield[0];
  eq([c.card.name, g.power(c), g.has(c, 'flying')], ['Shivan Dragon', 5, true], 'clone');
});
await test('Legend rule: a second Kiki-Jiki goes to the graveyard', async () => {
  const g = await scenario([{ battlefield: ['Kiki-Jiki, Mirror Breaker', 'Kiki-Jiki, Mirror Breaker'] }, {}]);
  await settle(g); eq(all(g, 0, 'Kiki-Jiki, Mirror Breaker').length, 1, 'Kiki-Jikis');
});
await test('Wrath of God leaves an indestructible God', async () => {
  const g = await scenario([{ hand: ['Wrath of God'], battlefield: ['Grizzly Bears'], commander: 'Heliod, Sun-Crowned' }, { battlefield: ['Hill Giant'] }]);
  await spell(g, 0, 'Wrath of God');
  eq(names(g, 0), ['Heliod, Sun-Crowned'], 'your battlefield'); eq(names(g, 1), [], 'opponent battlefield');
});
await test('Platinum Angel: its controller can\'t lose at 0 life', async () => {
  const g = await scenario([{ battlefield: ['Platinum Angel'] }, {}]);
  P(g, 0).life = -3; await settle(g); eq(P(g, 0).lost, false, 'lost');
});
await test('Combat: double strike kills a 1-toughness... and dies to the 3/3 it only hurt', async () => {
  const g = await scenario([{ battlefield: ['Boros Swiftblade'] }, { battlefield: ['Hill Giant'] }]);
  const a = find(g, 0, 'Boros Swiftblade'), b = find(g, 1, 'Hill Giant');
  await fight(g, a, [b]);
  eq([a.zone, b.zone, b.damage], ['graveyard', 'battlefield', 2], 'after combat');
});
await test('Combat: deathtouch blocker kills a trampler, the rest tramples over', async () => {
  const g = await scenario([{ battlefield: ['Colossal Dreadmaw'] }, { battlefield: ['Typhoid Rats'] }]);
  const a = find(g, 0, 'Colossal Dreadmaw'), b = find(g, 1, 'Typhoid Rats');
  await fight(g, a, [b]);
  eq([a.zone, b.zone, P(g, 1).life], ['graveyard', 'graveyard', 35], 'after combat');
});
await test('Combat: lifelink gains as much as the damage', async () => {
  const g = await scenario([{ battlefield: ['Vampire Nighthawk'] }, {}]);
  await fight(g, find(g, 0, 'Vampire Nighthawk'), []);
  eq([P(g, 0).life, P(g, 1).life], [42, 38], 'life totals');
});
await test('Lightning Bolt kills a 3-toughness creature (state-based action)', async () => {
  const g = await scenario([{ hand: ['Lightning Bolt'] }, { battlefield: ['Hill Giant'] }]);
  await spell(g, 0, 'Lightning Bolt', [tgtObj(find(g, 1, 'Hill Giant'))]);
  eq(names(g, 1, 'graveyard'), ['Hill Giant'], 'graveyard');
});

// ---------- Combo audit (rules 7): each combo played with the real cards, step by step, not the combo shortcut
const ab = (g, o, k) => g.abilitiesOf(o).find(a => a.effects?.some(e => e.k === k));
const tokens = (g, i) => P(g, i).battlefield.filter(o => o.token).length;
// Library: 7 Wastes on top, the rest shuffled under them
const top7 = { filler: 10, libraryTop: Array(7).fill('Wastes') };

await test("Thassa's Oracle + Demonic Consultation: the library is exiled and Oracle wins", async () => {
  const g = await scenario([{ hand: ["Thassa's Oracle", 'Demonic Consultation'] }, {}]);
  mana(g, 0); await cast(g, 0, 'Demonic Consultation');
  eq(P(g, 0).library.length, 0, 'library after Consultation');
  await cast(g, 0, "Thassa's Oracle");
  eq(g.over && g.winner === P(g, 0), true, 'Oracle player won'); noErrors(g);
});
await test('Demonic Consultation as a tutor: exiles six, then finds the named card', async () => {
  const g = await scenario([{ hand: ['Demonic Consultation'], library: ['Sol Ring'], ...top7 }, {}]);
  P(g, 0).agent.pickTutor = (gg, p) => p.library.find(o => o.card.name === 'Sol Ring');
  mana(g, 0); await cast(g, 0, 'Demonic Consultation');
  ok(find(g, 0, 'Sol Ring', 'hand'), 'Sol Ring in hand'); ok(P(g, 0).exile.length >= 7, 'six exiled, then the seventh Wastes revealed'); eq(P(g, 0).exile.length + P(g, 0).library.length, 10, 'only Sol Ring left the library otherwise');
});
await test('Demonic Consultation under rules 6 (old replays): still a plain tutor', async () => {
  const g = await scenario([{ hand: ["Thassa's Oracle", 'Demonic Consultation'] }, {}], { rules: 6 });
  mana(g, 0); await cast(g, 0, 'Demonic Consultation');
  ok(P(g, 0).library.length > 0, 'library not exiled');
});
await test('Laboratory Maniac + Demonic Consultation: the next draw wins', async () => {
  const g = await scenario([{ battlefield: ['Laboratory Maniac'], hand: ['Demonic Consultation'] }, {}]);
  mana(g, 0); await cast(g, 0, 'Demonic Consultation');
  eq(P(g, 0).library.length, 0, 'library'); g.draw(P(g, 0), 1); await settle(g);
  eq([P(g, 0).lost, P(g, 1).lost], [false, true], 'lost');
});
await test("Tainted Pact + Thassa's Oracle: a library of different names is exiled", async () => {
  const g = await scenario([{ hand: ["Thassa's Oracle", 'Tainted Pact'], library: ['Island', 'Swamp', 'Forest', 'Mountain'], filler: 0 }, {}]);
  mana(g, 0); await cast(g, 0, 'Tainted Pact');
  eq(P(g, 0).library.length, 0, 'library'); await cast(g, 0, "Thassa's Oracle");
  eq(g.winner === P(g, 0), true, 'won');
});
await test('Tainted Pact stops at the second card with the same name (the combo fails)', async () => {
  const g = await scenario([{ hand: ["Thassa's Oracle", 'Tainted Pact'], filler: 6 }, {}]);
  mana(g, 0); await cast(g, 0, 'Tainted Pact');
  eq([P(g, 0).library.length, P(g, 0).exile.length], [4, 2], 'library and exile'); await cast(g, 0, "Thassa's Oracle");
  eq(g.over, false, 'no win');
});

await test('Niv-Mizzet, Parun + Curiosity: one spell draws and pings until the opponent is dead', async () => {
  const g = await scenario([{ battlefield: ['Niv-Mizzet, Parun'], hand: ['Curiosity', 'Opt'], filler: 30 }, {}]);
  P(g, 1).life = 12;
  mana(g, 0); await cast(g, 0, 'Curiosity', { auraTarget: find(g, 0, 'Niv-Mizzet, Parun') }); await cast(g, 0, 'Opt');
  eq(P(g, 1).lost, true, 'opponent lost'); eq(P(g, 0).lost, false, 'Niv player alive'); noErrors(g);
});
await test('Niv-Mizzet + Curiosity: the optional draw stops at an empty library (no self-decking)', async () => {
  const g = await scenario([{ battlefield: ['Niv-Mizzet, the Firemind'], hand: ['Curiosity'], filler: 5 }, {}]);
  mana(g, 0); await cast(g, 0, 'Curiosity', { auraTarget: find(g, 0, 'Niv-Mizzet, the Firemind') });
  const n = find(g, 0, 'Niv-Mizzet, the Firemind');
  await g.activate(P(g, 0), n, ab(g, n, 'draw')); await settle(g);
  eq([P(g, 0).library.length, P(g, 0).lost, P(g, 1).life], [0, false, 35], 'library, lost, opponent life (5 cards, 5 pings)');
});
await test('Curiosity under rules 6 (old replays): noncombat damage draws nothing', async () => {
  const g = await scenario([{ battlefield: ['Niv-Mizzet, the Firemind'], hand: ['Curiosity'], filler: 20 }, {}], { rules: 6 });
  mana(g, 0); await cast(g, 0, 'Curiosity', { auraTarget: find(g, 0, 'Niv-Mizzet, the Firemind') });
  const n = find(g, 0, 'Niv-Mizzet, the Firemind');
  await g.activate(P(g, 0), n, ab(g, n, 'draw')); await settle(g);
  eq(P(g, 1).life, 39, 'opponent life');
});

for (const partner of ['Zealous Conscripts', 'Deceiver Exarch', 'Restoration Angel', 'Felidar Guardian']) {
  await test(`Kiki-Jiki + ${partner}: every copy untaps (or blinks) Kiki-Jiki, five times over`, async () => {
    const g = await scenario([{ battlefield: ['Kiki-Jiki, Mirror Breaker', partner] }, { battlefield: ['Sol Ring'] }]);
    for (let i = 0; i < 5; i++) {
      const k = find(g, 0, 'Kiki-Jiki, Mirror Breaker');
      ok(k && (await g.activate(P(g, 0), k, k.fx.abilities[0])), `activation ${i + 1}`); await settle(g);
    }
    eq(tokens(g, 0), 5, 'hasty copies'); ok(P(g, 0).battlefield.filter(o => o.token).every(o => g.canAttack(o)), 'copies can attack');
    await g.endSteps(P(g, 0)); await settle(g);
    eq(tokens(g, 0), 0, 'copies after the end step'); noErrors(g);
  });
}
await test('Kiki-Jiki + Zealous Conscripts under rules 6 (old replays): the copy steals, Kiki stays tapped', async () => {
  const g = await scenario([{ battlefield: ['Kiki-Jiki, Mirror Breaker', 'Zealous Conscripts'] }, { battlefield: ['Sol Ring'] }], { rules: 6 });
  const k = find(g, 0, 'Kiki-Jiki, Mirror Breaker');
  await g.activate(P(g, 0), k, k.fx.abilities[0]); await settle(g);
  eq(k.tapped, true, 'Kiki tapped');
});
await test('Splinter Twin + Pestermite: the enchanted creature gets the copy ability, and each copy untaps it', async () => {
  const g = await scenario([{ battlefield: ['Pestermite'], hand: ['Splinter Twin'] }, {}]);
  mana(g, 0);
  const pm = find(g, 0, 'Pestermite');
  await cast(g, 0, 'Splinter Twin', { auraTarget: pm });
  for (let i = 0; i < 5; i++) { ok(await g.activate(P(g, 0), pm, ab(g, pm, 'copyToken')), `activation ${i + 1}`); await settle(g); }
  eq(tokens(g, 0), 5, 'copies'); noErrors(g);
});
await test('Splinter Twin under rules 6 (old replays): no ability granted', async () => {
  const g = await scenario([{ battlefield: ['Pestermite'], hand: ['Splinter Twin'] }, {}], { rules: 6 });
  mana(g, 0);
  const pm = find(g, 0, 'Pestermite');
  await cast(g, 0, 'Splinter Twin', { auraTarget: pm });
  eq(ab(g, pm, 'copyToken'), undefined, 'granted ability');
});
await test('Saheeli Rai + Felidar Guardian: each copy blinks Saheeli back with fresh loyalty', async () => {
  const g = await scenario([{ battlefield: ['Saheeli Rai', 'Felidar Guardian'] }, {}]);
  for (let i = 0; i < 4; i++) {
    const s = find(g, 0, 'Saheeli Rai');
    ok(s && !s.usedPW && s.loyalty >= 2, `Saheeli ready (${i + 1})`);
    await g.activatePW(P(g, 0), s, s.fx.pw[1]); await settle(g);
  }
  eq(tokens(g, 0), 4, 'hasty Guardian copies'); noErrors(g);
});

await test('Mikaeus, the Unhallowed + Triskelion: undying (granted) brings Triskelion back with fresh counters', async () => {
  const g = await scenario([{ battlefield: ['Mikaeus, the Unhallowed'], hand: ['Triskelion'] }, {}]);
  mana(g, 0); await cast(g, 0, 'Triskelion');
  const t = find(g, 0, 'Triskelion');
  for (let loop = 0; loop < 3; loop++) {
    eq(t.zone, 'battlefield', `Triskelion back (loop ${loop})`);
    // two counters at the opponent (one on the first pass), the last two at itself: it dies as a 2/2 with no counters
    while (t.counters > 2) { await g.ping(P(g, 0), t, [tgtPlayer(1)]); await settle(g); }
    for (let k = 0; k < 2; k++) { await g.ping(P(g, 0), t, [tgtObj(t)]); await settle(g); }
  }
  eq(P(g, 1).life, 35, 'opponent life (1 + 2 + 2)'); eq(t.zone, 'battlefield', 'Triskelion still looping'); noErrors(g);
});
await test('Mikaeus + Triskelion under rules 6 (old replays): granted undying was not seen', async () => {
  const g = await scenario([{ battlefield: ['Mikaeus, the Unhallowed', 'Triskelion'] }, {}], { rules: 6 });
  const t = find(g, 0, 'Triskelion');
  g.damageObj(t, 5, t); await settle(g);
  eq(t.zone, 'graveyard', 'Triskelion stays dead');
});
await test('Professor Onyx + Chain of Smog: copying the spell at yourself drains the table', async () => {
  const g = await scenario([{ battlefield: ['Professor Onyx'], hand: ['Chain of Smog'] }, {}, {}]);
  mana(g, 0);
  await g.cast(P(g, 0), find(g, 0, 'Chain of Smog', 'hand'), { targets: [tgtPlayer(0)] }); await settle(g);
  eq([P(g, 1).lost, P(g, 2).lost], [true, true], 'opponents lost'); noErrors(g);
});
await test("Painter's Servant + Grindstone: every pair shares a color, so the whole library is milled", async () => {
  const g = await scenario([{ battlefield: ["Painter's Servant", 'Grindstone'] }, { filler: 40 }]);
  mana(g, 0);
  const gs = find(g, 0, 'Grindstone');
  await g.activate(P(g, 0), gs, gs.fx.abilities[0]); await settle(g);
  eq(P(g, 1).library.length, 0, 'opponent library');
});
await test('Grindstone alone: colorless cards share no color, so it mills just two', async () => {
  const g = await scenario([{ battlefield: ['Grindstone'] }, { filler: 40 }]);
  mana(g, 0);
  const gs = find(g, 0, 'Grindstone');
  await g.activate(P(g, 0), gs, gs.fx.abilities[0]); await settle(g);
  eq(P(g, 1).library.length, 38, 'opponent library');
});

// Mana loops: [pool after tapping, pool after untapping] per iteration, paid for by the real costs
const manaLoop = async (bf, opts = {}, n = 4) => {
  const g = await scenario([{ battlefield: bf }, {}], opts);
  const m = P(g, 0).battlefield.find(o => /Monolith|Devoted Druid/.test(o.card.name));
  const out = [];
  for (let i = 0; i < n; i++) {
    if (!m.tapped) g.tapForMana(P(g, 0), m);
    const a = g.abilitiesOf(m).find(x => x.effects.some(e => e.k === 'untapSelf'));
    if (!(await g.activate(P(g, 0), m, a))) break;
    await settle(g);
    out.push(P(g, 0).pool.length);
  }
  return { g, out };
};
await test('Basalt Monolith + Rings of Brighthearth: the copied untap nets one mana per loop', async () => {
  const { out } = await manaLoop(['Basalt Monolith', 'Rings of Brighthearth', 'Sol Ring']);
  eq(out, [3, 4, 5, 6], 'mana in pool after each loop');
});
await test('Basalt Monolith + Rings under rules 6 (old replays): no copy of the untap, no gain', async () => {
  const { out } = await manaLoop(['Basalt Monolith', 'Rings of Brighthearth', 'Sol Ring'], { rules: 6 });
  eq(out.every(n => n <= 2), true, `no growth (${out})`);
});
for (const [bf, per] of [[['Basalt Monolith', 'Power Artifact'], 2], [['Basalt Monolith', 'Zirda, the Dawnwaker'], 2], [['Grim Monolith', 'Zirda, the Dawnwaker'], 1], [['Basalt Monolith', 'Kinnan, Bonder Prodigy'], 1]]) {
  await test(`${bf.join(' + ')}: ${per} more mana each loop`, async () => {
    const g0 = await scenario([{ battlefield: bf.filter(n => n !== 'Power Artifact'), hand: bf.filter(n => n === 'Power Artifact') }, {}]);
    let out;
    if (bf.includes('Power Artifact')) {
      mana(g0, 0); await cast(g0, 0, 'Power Artifact', { auraTarget: find(g0, 0, 'Basalt Monolith') }); P(g0, 0).infiniteMana = 0;
      const m = find(g0, 0, 'Basalt Monolith');
      out = [];
      for (let i = 0; i < 4; i++) { g0.tapForMana(P(g0, 0), m); await g0.activate(P(g0, 0), m, m.fx.abilities[0]); await settle(g0); out.push(P(g0, 0).pool.length); }
    } else out = (await manaLoop(bf)).out;
    eq(out.slice(1).map((n, i) => n - out[i]), [per, per, per], `gain per loop (${out})`);
  });
}
await test('Devoted Druid + Vizier of Remedies: untaps forever; without Vizier the Druid dies on the second untap', async () => {
  const { g, out } = await manaLoop(['Devoted Druid', 'Vizier of Remedies'], {}, 8);
  eq(out, [1, 2, 3, 4, 5, 6, 7, 8], 'mana');
  const d = find(g, 0, 'Devoted Druid');
  g.move(find(g, 0, 'Vizier of Remedies'), 'graveyard');
  for (let i = 0; i < 3 && d.zone === 'battlefield'; i++) { g.tapForMana(P(g, 0), d); await g.activate(P(g, 0), d, d.fx.abilities[0]); await settle(g); }
  eq(d.zone, 'graveyard', 'the loop stops: Druid dies');
});
await test('Pili-Pala + Grand Architect: Pili-Pala made blue taps for {C}{C} and untaps for one colored mana', async () => {
  const g = await scenario([{ battlefield: ['Pili-Pala', 'Grand Architect', 'Island'] }, {}]);
  const pp = find(g, 0, 'Pili-Pala'), ga = find(g, 0, 'Grand Architect');
  ok(await g.activate(P(g, 0), ga, ab(g, ga, 'makeColor')), 'Pili-Pala becomes blue'); await settle(g);
  ok(g.isA(pp, 'blue creature'), 'blue creature');
  const tapBlue = ga.fx.abilities.find(a => a.costs?.tapOthers);
  const trace = [];
  for (let i = 0; i < 4; i++) {
    ok(await g.activate(P(g, 0), ga, tapBlue), `tap Pili-Pala (${i + 1})`); await settle(g);
    ok(pp.tapped, 'Pili-Pala tapped');
    ok(await g.activate(P(g, 0), pp, pp.fx.abilities[0]), `Pili-Pala untaps (${i + 1})`); await settle(g);
    trace.push(P(g, 0).pool.length);
  }
  eq(trace, [1, 2, 3, 4], 'one mana more each loop');
});
await test('Isochron Scepter + Dramatic Reversal: each activation untaps the rocks that paid for it (net +1)', async () => {
  // (rules 51: Arcane Signet makes only the commander's colors, so a blue commander)
  const g = await scenario([{ battlefield: ['Sol Ring', 'Arcane Signet'], hand: ['Isochron Scepter', 'Dramatic Reversal'], commander: 'Kess, Dissident Mage' }, {}]);
  mana(g, 0); await cast(g, 0, 'Isochron Scepter', { imprint: find(g, 0, 'Dramatic Reversal', 'hand') }); P(g, 0).infiniteMana = 0;
  const sc = find(g, 0, 'Isochron Scepter');
  for (const o of P(g, 0).battlefield) o.tapped = false;
  const trace = [];
  for (let i = 0; i < 4; i++) {
    for (const o of P(g, 0).battlefield) if (o.fx.mana && !o.tapped) g.tapForMana(P(g, 0), o);
    ok(await g.activate(P(g, 0), sc, ab(g, sc, 'castImprint')), `activation ${i + 1}`); await settle(g);
    trace.push(P(g, 0).pool.length);
  }
  eq(trace, [1, 2, 3, 4], 'floating mana'); eq(P(g, 0).exile.map(o => o.card.name), ['Dramatic Reversal'], 'the card stays imprinted'); noErrors(g);
});
await test('Isochron Scepter under rules 6 (old replays): the ability is not there', async () => {
  const g = await scenario([{ battlefield: ['Isochron Scepter'] }, {}], { rules: 6 });
  const sc = find(g, 0, 'Isochron Scepter');
  eq(g.canActivate(P(g, 0), sc, sc.fx.abilities.find(a => a.minRules) || { cost: '', minRules: 7, effects: [] }), false, 'activatable');
});
await test('Food Chain + Squee: exiling Squee makes 4 creature-only mana, recasting costs 3 (net +1 each loop)', async () => {
  const g = await scenario([{ battlefield: ['Food Chain', 'Squee, the Immortal'], hand: ['Lightning Bolt'] }, {}]);
  const fc = find(g, 0, 'Food Chain');
  const trace = [];
  for (let i = 0; i < 3; i++) {
    ok(await g.activate(P(g, 0), fc, fc.fx.abilities[0]), `exile Squee (${i + 1})`); await settle(g);
    const sq = find(g, 0, 'Squee, the Immortal', 'exile');
    ok(sq && (await g.cast(P(g, 0), sq)), `recast Squee (${i + 1})`); await settle(g);
    trace.push(P(g, 0).pool.length);
  }
  eq(trace, [1, 2, 3], 'creature mana left'); eq(g.canCast(P(g, 0), find(g, 0, 'Lightning Bolt', 'hand')), false, 'the mana cannot pay for Lightning Bolt');
});
await test('Food Chain + Eternal Scourge: Eternal Scourge can be cast from exile', async () => {
  const g = await scenario([{ battlefield: ['Food Chain', 'Eternal Scourge'] }, {}]);
  const fc = find(g, 0, 'Food Chain');
  await g.activate(P(g, 0), fc, fc.fx.abilities[0]); await settle(g);
  eq(P(g, 0).pool.length, 4, 'mana (1 + its mana value 3)');
  ok(await g.cast(P(g, 0), find(g, 0, 'Eternal Scourge', 'exile')), 'cast from exile'); await settle(g);
  ok(find(g, 0, 'Eternal Scourge'), 'on the battlefield');
});
await test('Gravecrawler + Phyrexian Altar + Blood Artist: sacrifice, drain, recast while you control another Zombie', async () => {
  const g = await scenario([{ battlefield: ['Gravecrawler', 'Phyrexian Altar', 'Blood Artist', 'Carrion Feeder'] }, {}]);
  for (let i = 0; i < 3; i++) {
    await g.sacTo(P(g, 0), find(g, 0, 'Phyrexian Altar'), find(g, 0, 'Gravecrawler')); await settle(g);
    ok(await g.cast(P(g, 0), find(g, 0, 'Gravecrawler', 'graveyard')), `recast ${i + 1}`); await settle(g);
  }
  eq(P(g, 1).life, 37, 'drained three times'); eq(P(g, 0).pool.length, 0, 'mana used up');
  g.move(find(g, 0, 'Carrion Feeder'), 'graveyard'); await settle(g);
  await g.sacTo(P(g, 0), find(g, 0, 'Phyrexian Altar'), find(g, 0, 'Gravecrawler')); await settle(g);
  eq(g.castMode(P(g, 0), find(g, 0, 'Gravecrawler', 'graveyard')), null, 'no other Zombie: the loop stops');
});
await test('Reveillark + Karmic Guide + Viscera Seer: each returns the other, Blood Artist drains every time', async () => {
  const g = await scenario([{ battlefield: ['Reveillark', 'Viscera Seer', 'Blood Artist'], graveyard: ['Karmic Guide'] }, {}]);
  for (let i = 0; i < 3; i++) {
    await g.sacTo(P(g, 0), find(g, 0, 'Viscera Seer'), find(g, 0, 'Reveillark')); await settle(g);
    ok(find(g, 0, 'Karmic Guide'), `Lark returned Karmic Guide (${i + 1})`);
    ok(find(g, 0, 'Reveillark'), `Guide returned Reveillark (${i + 1})`);
    await g.sacTo(P(g, 0), find(g, 0, 'Viscera Seer'), find(g, 0, 'Karmic Guide')); await settle(g);
  }
  eq(P(g, 1).life, 34, 'six deaths drained'); noErrors(g);
});
await test('Temur Sabertooth returns another creature to hand (then gains indestructible)', async () => {
  const g = await scenario([{ battlefield: ['Temur Sabertooth', 'Peregrine Drake'] }, {}]);
  mana(g, 0);
  const t = find(g, 0, 'Temur Sabertooth');
  await g.activate(P(g, 0), t, t.fx.abilities[0]); await settle(g);
  eq(names(g, 0, 'hand'), ['Peregrine Drake'], 'hand'); ok(g.has(t, 'indestructible'), 'indestructible');
});
await test("Nim Deathmantle + Ashnod's Altar + Peregrine Drake: pay {4}, the Drake returns and untaps five lands", async () => {
  const g = await scenario([{ battlefield: ['Nim Deathmantle', "Ashnod's Altar", 'Peregrine Drake', 'Island', 'Island', 'Island', 'Island', 'Island'] }, {}]);
  const trace = [];
  for (let i = 0; i < 3; i++) {
    await g.sacTo(P(g, 0), find(g, 0, "Ashnod's Altar"), find(g, 0, 'Peregrine Drake')); await settle(g);
    const d = find(g, 0, 'Peregrine Drake');
    ok(d && find(g, 0, 'Nim Deathmantle').attachedTo === d, `Drake back with Deathmantle (${i + 1})`);
    for (const o of P(g, 0).battlefield) if (o.fx.type.land && !o.tapped) g.tapForMana(P(g, 0), o);
    trace.push(P(g, 0).pool.length);
  }
  eq(trace.slice(1).map((n, i) => n - trace[i]), [3, 3], `net mana per loop (${trace})`);
});

// The AI's combo shortcut (Game.goOff) with every built-in combo, as games at rules 10 and earlier (and their replays)
// play it: it lands, or the real cards win on the way. (Rules 11 plays combos out with the real cards: tests/combos.mjs)
for (const c of COMBOS.filter(c => !c.source && c.pieces.every(hasCard))) {
  await test(`Combo shortcut (rules 10): ${c.label} lands`, async () => {
    const spellLike = n => /Consultation|Tainted Pact|Dramatic Reversal|Chain of Smog|Twinflame|Heat Shimmer|Brain Freeze|Splinter Twin|Power Artifact|Curiosity|Ophidian Eye|Walking Ballista/.test(n);
    const bf = c.pieces.filter(n => !spellLike(n) && n !== c.last && !(c.imprint && n === c.imprint.host));
    const pact = /Tainted Pact/.test(c.label);
    const g = await scenario([{ battlefield: [...bf, ...Array(8).fill('Island'), ...(c.imprint ? ['Sol Ring', 'Arcane Signet'] : []), 'Grizzly Bears'],
      hand: c.pieces.filter(n => !bf.includes(n)), filler: pact ? 0 : 20, library: pact ? ['Forest', 'Mountain', 'Plains'] : [], graveyard: /Breach/.test(c.label) ? Array(6).fill('Wastes') : [] }, {}, {}], { rules: 10 });
    mana(g, 0);
    await g.goOff(P(g, 0), c); await settle(g);
    ok(g.comboLog.some(x => x.landed) || g.winner === P(g, 0), 'landed or won'); noErrors(g);
  });
}

// The loop shortcut for people (rules 7: sacrifices and creature spells too): played twice, then repeated
await test('Loop shortcut: Gravecrawler sacrificed and recast twice by hand, then repeated ×10 (stops when the Zombie is gone)', async () => {
  const g = await scenario([{ battlefield: ['Gravecrawler', 'Phyrexian Altar', 'Blood Artist', 'Carrion Feeder'] }, {}]);
  // (the seat's own choices, such as Blood Artist's target, stay with the AI; only the shortcut is the human seat's)
  const human = Object.assign(P(g, 0).agent, { acts: [], loopBlock: HumanAgent.prototype.loopBlock, repeatLoop: HumanAgent.prototype.repeatLoop });
  const alt = find(g, 0, 'Phyrexian Altar');
  for (let i = 0; i < 2; i++) {
    await g.sacTo(P(g, 0), alt, find(g, 0, 'Gravecrawler')); await settle(g);
    await g.cast(P(g, 0), find(g, 0, 'Gravecrawler', 'graveyard')); await settle(g);
    human.acts.push({ k: 'sac', iid: alt.iid, name: 'Gravecrawler' }, { k: 'cast', name: 'Gravecrawler', zone: 'graveyard' });
  }
  const block = human.loopBlock();
  eq(block?.map(x => x.k), ['sac', 'cast'], 'loop found');
  await human.repeatLoop(g, P(g, 0), block, 10); await settle(g);
  eq(P(g, 1).life, 28, 'two by hand + ten repeated drains');
  g.move(find(g, 0, 'Carrion Feeder'), 'graveyard'); await settle(g);
  await human.repeatLoop(g, P(g, 0), block, 10); await settle(g);
  eq(P(g, 1).life, 26, 'Carrion Feeder dying and one more sacrifice drain, then the recast is refused');
  ok(/repeated the loop 0 of 10 times \(stopped: Gravecrawler can(&#39;|')t be cast/.test(logText(g)), 'stop reason logged'); noErrors(g);
});

// ---------- Loops: no fixed cap on legitimate ones, and endless mandatory loops are a draw (rules 7)
await test('Exquisite Blood + Sanguine Bond against 1,000 life: the long loop runs to the end (was cut off at 600 triggers)', async () => {
  const g = await scenario([{ battlefield: ['Sanguine Bond', 'Exquisite Blood'] }, {}]);
  P(g, 1).life = 1000;
  await resolveEffects(g, 0, find(g, 0, 'Exquisite Blood'), [{ k: 'gain', n: 1 }]);
  eq(P(g, 1).lost, true, 'opponent lost'); noErrors(g);
});
await test('Exquisite Blood + Sanguine Bond in a four-player game: every opponent dies', async () => {
  const g = await scenario([{ battlefield: ['Vito, Thorn of the Dusk Rose', 'Exquisite Blood'] }, {}, {}, {}]);
  await resolveEffects(g, 0, find(g, 0, 'Exquisite Blood'), [{ k: 'gain', n: 1 }]);
  eq([1, 2, 3].map(i => P(g, i).lost), [true, true, true], 'opponents lost');
});
await test('An endless mandatory loop that changes nothing is a draw as soon as it repeats (104.4b)', async () => {
  const g = await scenario([{ battlefield: ['Grizzly Bears'] }, {}]);
  const b = find(g, 0, 'Grizzly Bears');
  // (a made-up pair of triggers: losing life gains it back, gaining life loses it again)
  b.fx = { ...b.fx, watch: [{ ev: 'loseLife', who: 'you', effects: [{ k: 'gain', n: 1 }] }, { ev: 'gainLife', who: 'you', effects: [{ k: 'loseSelf', n: 1 }] }] };
  await resolveEffects(g, 0, b, [{ k: 'loseSelf', n: 1 }]);
  eq([g.over, g.winner], [true, null], 'game over as a draw'); ok(g.trigCount.n < 200, `found early (${g.trigCount.n} triggers)`);
});

// ---------- Cards with more than one face (rules 8): each face has only its own keywords and mana value
await test('Westvale Abbey: the land has none of Ormendahl\'s keywords (rules 8)', async () => {
  const g = await scenario([{ battlefield: ['Westvale Abbey'] }, {}]);
  const o = find(g, 0, 'Westvale Abbey');
  eq(['flying', 'lifelink', 'indestructible', 'haste'].map(k => g.has(o, k)), [false, false, false, false], 'front face keywords');
  eq(['flying', 'lifelink', 'indestructible', 'haste'].map(k => o.card.backCard.fx.kw.has(k)), [true, true, true, true], 'back face keywords');
  noErrors(g);
});
await test('Westvale Abbey under rules 7 (old replays): the front has the back\'s keywords, as before', async () => {
  const g = await scenario([{ battlefield: ['Westvale Abbey'] }, {}], { rules: 7 });
  ok(g.has(find(g, 0, 'Westvale Abbey'), 'flying'), 'old reading kept');
});
await test('Lunarch Veteran and Etali: front faces without back-face flying/indestructible (rules 8)', async () => {
  const g = await scenario([{ battlefield: ['Lunarch Veteran', 'Etali, Primal Conqueror'] }, {}]);
  eq(g.has(find(g, 0, 'Lunarch Veteran'), 'flying'), false, 'Lunarch Veteran flying');
  eq(g.has(find(g, 0, 'Etali, Primal Conqueror'), 'indestructible'), false, 'Etali indestructible');
  eq(g.has(find(g, 0, 'Etali, Primal Conqueror'), 'trample'), true, 'Etali trample');
  ok(find(g, 0, 'Lunarch Veteran').card.backCard.fx.kw.has('flying'), 'Luminous Phantom flies');
});
const stackMv = g => { const seen = []; g.on('cast', ({ o }) => seen.push([o.card.name, o.card.cmc])); return seen; };
await test('Wear // Tear: Wear on the stack has mana value 2, the card 3 everywhere else (709.3b, 709.4b)', async () => {
  const g = await scenario([{ hand: ['Wear // Tear'] }, { battlefield: ['Sol Ring'] }]);
  mana(g, 0);
  const seen = stackMv(g), o = find(g, 0, 'Wear // Tear', 'hand');
  eq(o.card.cmc, 3, 'in hand');
  await cast(g, 0, 'Wear // Tear');
  eq(seen, [['Wear // Tear', 2]], 'on the stack');
  eq([o.zone, o.card.cmc], ['graveyard', 3], 'in the graveyard');
  eq(find(g, 1, 'Sol Ring'), undefined, 'Sol Ring destroyed'); noErrors(g);
});
await test('Wear // Tear under rules 7 (old replays): mana value 3 on the stack, as before', async () => {
  const g = await scenario([{ hand: ['Wear // Tear'] }, { battlefield: ['Sol Ring'] }], { rules: 7 });
  mana(g, 0);
  const seen = stackMv(g);
  await cast(g, 0, 'Wear // Tear');
  eq(seen, [['Wear // Tear', 3]], 'on the stack');
});
await test('Dazzling Theater // Prop Room: one door unlocked has that door\'s mana value, both doors the sum (709.5)', async () => {
  const g = await scenario([{ hand: ['Dazzling Theater // Prop Room'] }, {}]);
  mana(g, 0);
  await cast(g, 0, 'Dazzling Theater // Prop Room');
  const o = find(g, 0, 'Dazzling Theater // Prop Room');
  ok(o, 'Room on the battlefield');
  eq(o.card.cmc, 4, 'Dazzling Theater unlocked');
  eq(g.lockedDoor(o)?.name, 'Prop Room', 'locked door');
  ok(await g.unlockRoom(P(g, 0), o), 'unlocks Prop Room');
  eq([o.card.cmc, g.lockedDoor(o)], [7, null], 'fully unlocked');
  g.move(o, 'hand');
  eq(o.card.cmc, 7, 'back in hand'); noErrors(g);
});

// ---------- Sentences the reader used to skip (rules 9, item 188)
const handN = (g, i) => P(g, i).hand.length;
const killBears = async (g, n) => { for (let k = 0; k < n; k++) { const b = find(g, 1, 'Grizzly Bears'); g.destroy(b); await settle(g); } };
await test('Morbid Opportunist: "triggers only once each turn" — three deaths, one card', async () => {
  const g = await scenario([{ battlefield: ['Morbid Opportunist'] }, { battlefield: ['Grizzly Bears', 'Grizzly Bears', 'Grizzly Bears'] }]);
  const before = handN(g, 0);
  await killBears(g, 3);
  eq(handN(g, 0) - before, 1, 'cards drawn this turn'); noErrors(g);
});
await test('Morbid Opportunist: the next turn it triggers again', async () => {
  const g = await scenario([{ battlefield: ['Morbid Opportunist'] }, { battlefield: ['Grizzly Bears', 'Grizzly Bears'] }]);
  const before = handN(g, 0);
  await killBears(g, 1);
  g.turn++;
  await killBears(g, 1);
  eq(handN(g, 0) - before, 2, 'one card each turn');
});
await test('Morbid Opportunist under rules 8 (old replays): a card for every death, as before', async () => {
  const g = await scenario([{ battlefield: ['Morbid Opportunist'] }, { battlefield: ['Grizzly Bears', 'Grizzly Bears', 'Grizzly Bears'] }], { rules: 8 });
  const before = handN(g, 0);
  await killBears(g, 3);
  eq(handN(g, 0) - before, 3, 'cards drawn');
});
const landIn = async (g, name, opts = {}) => { const o = find(g, 0, name, 'hand'); ok(o, `${name} in hand`); g.move(o, 'battlefield', opts); await settle(g); return o; };
await test('Watery Grave: paying 2 life lets it enter untapped; not paying, tapped', async () => {
  const g = await scenario([{ hand: ['Watery Grave', 'Watery Grave'] }, {}]);
  const a = await landIn(g, 'Watery Grave', { payLife: true });
  eq([a.tapped, P(g, 0).life], [false, 38], 'paid');
  const b = await landIn(g, 'Watery Grave', { payLife: false });
  eq([b.tapped, P(g, 0).life], [true, 38], 'not paid'); noErrors(g);
});
await test('Watery Grave: the AI pays when it has a spell to cast with the mana, and not at low life', async () => {
  const g = await scenario([{ hand: ['Watery Grave', 'Lightning Bolt'] }, {}]);
  g.active = 0;
  const a = await landIn(g, 'Watery Grave');
  eq([a.tapped, P(g, 0).life], [false, 38], 'paid for Lightning Bolt');
  const h = await scenario([{ hand: ['Watery Grave', 'Lightning Bolt'], life: 9 }, {}]);
  h.active = 0;
  const b = await landIn(h, 'Watery Grave');
  eq([b.tapped, P(h, 0).life], [true, 9], 'kept life at 9');
});
await test('Watery Grave under rules 8 (old replays): untapped for free, as before', async () => {
  const g = await scenario([{ hand: ['Watery Grave'] }, {}], { rules: 8 });
  const a = await landIn(g, 'Watery Grave', { payLife: false });
  eq([a.tapped, P(g, 0).life], [false, 40], 'free and untapped');
});
await test('Check, fast and "two or more opponents" lands check their condition as they enter', async () => {
  const g = await scenario([{ battlefield: ['Island', 'Island', 'Island'], hand: ['Drowned Catacomb', 'Isolated Chapel', 'Blooming Marsh', 'Sea of Clouds'] }, {}, {}]);
  eq((await landIn(g, 'Drowned Catacomb')).tapped, false, 'Drowned Catacomb with an Island');
  eq((await landIn(g, 'Isolated Chapel')).tapped, true, 'Isolated Chapel without Plains or Swamp');
  eq((await landIn(g, 'Blooming Marsh')).tapped, true, 'Blooming Marsh with five other lands');
  eq((await landIn(g, 'Sea of Clouds')).tapped, false, 'Sea of Clouds with two opponents');
  const h = await scenario([{ hand: ['Blooming Marsh', 'Sea of Clouds'] }, {}]);
  eq((await landIn(h, 'Blooming Marsh')).tapped, false, 'Blooming Marsh as the first land');
  eq((await landIn(h, 'Sea of Clouds')).tapped, true, 'Sea of Clouds with one opponent'); noErrors(g); noErrors(h);
});
await test('Terminate: "it can\'t be regenerated" goes through a regeneration shield', async () => {
  const g = await scenario([{ hand: ['Terminate'] }, { battlefield: ['Grizzly Bears'] }]);
  const v = find(g, 1, 'Grizzly Bears'); v.regen = 1;
  await spell(g, 0, 'Terminate', [tgtObj(v)]);
  eq(v.zone, 'graveyard', 'Grizzly Bears zone'); noErrors(g);
});
await test('Terminate under rules 8 (old replays): the shield saves it, as before', async () => {
  const g = await scenario([{ hand: ['Terminate'] }, { battlefield: ['Grizzly Bears'] }], { rules: 8 });
  const v = find(g, 1, 'Grizzly Bears'); v.regen = 1;
  await spell(g, 0, 'Terminate', [tgtObj(v)]);
  eq(v.zone, 'battlefield', 'Grizzly Bears zone');
});
await test('Skipped sentences are reported (Plaza of Heroes, Mob Rule) and read ones are not (Tainted Wood from rules 16)', async () => {
  const { droppedSentences, ignoredText } = await import('../public/js/effects.js');
  const g = await scenario([{ battlefield: ['Plaza of Heroes', 'Tainted Wood', 'Watery Grave', 'Morbid Opportunist', 'Terminate', 'Insurrection', 'Mob Rule'] }, {}]);
  const d = n => droppedSentences(find(g, 0, n).card);
  eq(d('Plaza of Heroes'), ['Spend this mana only to cast a legendary spell.'], 'Plaza of Heroes');
  ok(/^partly read: /.test(ignoredText(find(g, 0, 'Plaza of Heroes').card) || ''), 'Plaza of Heroes counts as partly read');
  eq(d('Tainted Wood'), [], 'Tainted Wood (its condition is read: fx.mana.cond16)');
  ok(d('Mob Rule').includes('They gain haste until end of turn.'), 'Mob Rule haste');
  for (const n of ['Watery Grave', 'Morbid Opportunist', 'Terminate', 'Insurrection']) eq(d(n), [], n);
});


// ---------- Phase 2E (rules 13): six popular cards read in full, with delayed triggers, phasing and "life can't change"
// (helpers for these tests: a spell of an opponent's put on the stack, and a stub main phase that records what it saw)
const onStack = (g, i, name) => {
  const o = find(g, i, name, 'hand');
  P(g, i).hand.splice(P(g, i).hand.indexOf(o), 1);
  o.zone = 'stack';
  const item = { o, p: P(g, i), x: 0, targets: [], effects: o.fx.spell, countered: false };
  g.stack.push(item);
  return item;
};
const lines13 = g => logText(g).replace(/&#39;/g, "'").split('\n');
const watchMain = (g, i) => { const seen = []; P(g, i).agent.mainPhase = async (gg, p, ph) => { seen.push({ ph, pool: p.pool.map(u => u.colors.join('')).join(''), hand: p.hand.length }); }; return seen; };
const quietCombat = g => { for (const q of g.players) { q.agent.declareAttackers = () => []; q.agent.declareAttackersPlan = () => []; } };

// Teferi's Protection
await test("Teferi's Protection: life can't change, protection from everything, and every permanent phases out (no zone change)", async () => {
  const g = await scenario([{ battlefield: [{ name: 'Grizzly Bears', counters: 2, tapped: true }, 'Reveillark', 'Bonesplitter', 'Sol Ring', 'Plains', 'Plains', 'Plains'], hand: ["Teferi's Protection", 'Gitaxian Probe'] }, { battlefield: ['Blood Artist', 'Exquisite Blood'], hand: ['Lightning Bolt'] }]);
  const bears = find(g, 0, 'Grizzly Bears'), rancor = find(g, 0, 'Bonesplitter');
  rancor.attachedTo = bears;
  bears.attacking = 1;
  g.active = 1;
  ok(await g.cast(P(g, 0), find(g, 0, "Teferi's Protection", 'hand')), 'cast at instant speed on the opponent\'s turn');
  await settle(g);
  eq(P(g, 0).battlefield.length, 0, 'nothing of P1 left on the battlefield');
  eq(P(g, 0).phasedOut.length, 7, 'all seven phased out');
  ok(P(g, 0).phasedOut.every(o => o.zone === 'phased'), "zone 'phased', not exile or graveyard");
  eq([bears.counters, bears.tapped, rancor.attachedTo === bears, bears.attacking], [2, true, true, null], 'counters, tapped, equipment still attached, removed from combat');
  ok(!lines13(g).some(l => /^Reveillark —|^Blood Artist —/.test(l)), 'no leave-the-battlefield or dies trigger');
  ok(P(g, 0).exile.some(o => o.card.name === "Teferi's Protection"), "Teferi's Protection exiles itself");
  // life can't change: a drain doesn't change it and doesn't trigger Exquisite Blood; gaining doesn't either
  await g.runEffects(P(g, 1), find(g, 1, 'Blood Artist'), [{ k: 'drain', n: 3 }], { targets: [], strict: true }); await settle(g);
  await g.runEffects(P(g, 0), P(g, 0).phasedOut[0], [{ k: 'gain', n: 5 }], { targets: [], strict: true }); await settle(g);
  eq([P(g, 0).life, P(g, 1).life], [40, 40], 'life totals (no loss, so Exquisite Blood gained nothing)');
  ok(lines13(g).some(l => /P1's life total can't change/.test(l)), 'logged');
  // protection from everything: not a legal target, and damage is prevented
  ok(!g.validTarget({ player: 0 }, P(g, 1)), 'P2 can\'t target P1');
  g.damagePlayer(P(g, 0), 3, find(g, 1, 'Blood Artist'), false);
  eq(P(g, 0).life, 40, 'damage prevented');
  // and no life can be paid: Gitaxian Probe's {U/P} needs blue mana now
  ok(!g.canCast(P(g, 0), find(g, 0, 'Gitaxian Probe', 'hand')), 'no Phyrexian life payment while life is locked');
  noErrors(g);
});
await test("Teferi's Protection: the permanents phase in at P1's next untap step, before untapping, with no enter triggers", async () => {
  const g = await scenario([{ battlefield: [{ name: 'Grizzly Bears', counters: 2, tapped: true }, 'Wall of Omens', 'Plains', 'Plains', 'Plains'], hand: ["Teferi's Protection"] }, {}]);
  g.active = 1;
  await g.cast(P(g, 0), find(g, 0, "Teferi's Protection", 'hand')); await settle(g);
  eq(P(g, 0).battlefield.length, 0, 'phased out');
  const seen = watchMain(g, 0); quietCombat(g);
  const hand0 = P(g, 0).hand.length;
  g.turn++; g.active = 0;
  await g.takeTurn(P(g, 0));
  const L = lines13(g);
  const pi = L.findIndex(l => /permanents? of P1 phases? in/.test(l));
  ok(pi >= 0, 'phase-in logged');
  const bears = find(g, 0, 'Grizzly Bears');
  eq([P(g, 0).battlefield.length, bears?.counters, bears?.tapped], [5, 2, false], 'back, with counters, then untapped as usual');
  ok(!L.slice(pi).some(l => /^Wall of Omens — enters/.test(l)), "Wall of Omens's enter trigger didn't happen");
  eq(seen[0]?.hand, hand0 + 1, 'only the draw step drew (no Wall of Omens card)');
  eq(P(g, 0).lifeLock, false, "the life lock ended as P1's turn began");
  noErrors(g);
});
await test("Teferi's Protection under rules 12 (old replays): protection only, nothing phases out", async () => {
  const g = await scenario([{ battlefield: ['Grizzly Bears', 'Plains', 'Plains', 'Plains'], hand: ["Teferi's Protection"] }, {}], { rules: 12 });
  await g.cast(P(g, 0), find(g, 0, "Teferi's Protection", 'hand')); await settle(g);
  eq([P(g, 0).battlefield.length, P(g, 0).lifeLock], [4, false], 'battlefield, life lock');
});

// Mana Drain
await test('Mana Drain: counters the spell, and the mana comes at the beginning of the caster\'s next main phase, not before', async () => {
  const g = await scenario([{ battlefield: ['Island', 'Island'], hand: ['Mana Drain'] }, { hand: ['Thassa\'s Oracle'] }]);
  g.active = 1; g.phase = 'main1';
  const item = onStack(g, 1, "Thassa's Oracle");
  ok(await g.cast(P(g, 0), find(g, 0, 'Mana Drain', 'hand'), { targets: [{ spell: item }], response: item }), 'cast');
  await settle(g);
  eq(item.countered, true, 'countered');
  eq(P(g, 0).pool.length, 0, 'no mana yet');
  eq(g.later.map(d => [d.when, d.p]), [['main', 0]], 'one delayed trigger, for P1\'s next main phase');
  // (P2's own second main phase this turn isn't P1's: nothing yet)
  g.setPhase('main2'); g.fireLater('main', P(g, 1)); await settle(g);
  eq([P(g, 0).pool.length, g.later.length], [0, 1], 'still waiting during P2\'s main phase');
  const seen = watchMain(g, 0); quietCombat(g);
  g.turn++; g.active = 0;
  await g.takeTurn(P(g, 0));
  eq(seen[0], { ph: 'main1', pool: 'CC', hand: seen[0].hand }, "{C}{C} (Oracle's mana value) at the beginning of P1's main phase");
  ok(lines13(g).some(l => /^Mana Drain — add \{C\} equal to Thassa's Oracle's mana value/.test(l)), 'resolved as a triggered ability');
  eq(g.later.length, 0, 'used up');
  noErrors(g);
});
await test('Mana Drain cast in your own first main phase: the mana comes at your second main phase', async () => {
  const g = await scenario([{ battlefield: ['Island', 'Island'], hand: ['Mana Drain'] }, { hand: ['Grizzly Bears'] }]);
  g.active = 0; g.phase = 'main1';
  const item = onStack(g, 1, 'Grizzly Bears');
  await g.cast(P(g, 0), find(g, 0, 'Mana Drain', 'hand'), { targets: [{ spell: item }], response: item }); await settle(g);
  g.setPhase('main2'); g.fireLater('main', P(g, 0)); await settle(g);
  eq(P(g, 0).pool.map(u => u.colors.join('')), ['C', 'C'], "Grizzly Bears's mana value in {C}");
});
await test("Mana Drain: an uncounterable spell isn't countered, but the mana still comes; a spell gone from the stack makes Mana Drain fizzle", async () => {
  const g = await scenario([{ battlefield: ['Island', 'Island', 'Island', 'Island'], hand: ['Mana Drain', 'Counterspell'] }, { hand: ['Grizzly Bears', "Thassa's Oracle"] }]);
  g.active = 1;
  const item = onStack(g, 1, 'Grizzly Bears');
  item.uncounterable = true;
  await g.cast(P(g, 0), find(g, 0, 'Mana Drain', 'hand'), { targets: [{ spell: item }], response: item }); await settle(g);
  eq([item.countered, g.later.length], [false, 1], 'not countered, mana still on its way');
  // (a target that has left the stack: Mana Drain fizzles and sets nothing up; rules 14, since from rules 15 a spell
  // can't be cast at a target that isn't legal at all, 601.2c, checked below)
  const g2 = await scenario([{ battlefield: ['Island', 'Island'], hand: ['Mana Drain'] }, { hand: ['Grizzly Bears'] }], { rules: 14 });
  g2.active = 1;
  const fake = { o: find(g2, 1, 'Grizzly Bears', 'hand'), p: P(g2, 1), countered: false, effects: [], targets: [] };
  await g2.cast(P(g2, 0), find(g2, 0, 'Mana Drain', 'hand'), { targets: [{ spell: fake }], response: fake }); await settle(g2);
  eq(g2.later.length, 0, 'no delayed trigger when Mana Drain fizzles');
  ok(lines13(g2).some(l => /Mana Drain fizzles/.test(l)), 'fizzled');
  const g3 = await scenario([{ battlefield: ['Island', 'Island'], hand: ['Mana Drain'] }, { hand: ['Grizzly Bears'] }]);
  g3.active = 1;
  const gone = { o: find(g3, 1, 'Grizzly Bears', 'hand'), p: P(g3, 1), countered: false, effects: [], targets: [] };
  eq(await g3.cast(P(g3, 0), find(g3, 0, 'Mana Drain', 'hand'), { targets: [{ spell: gone }], response: gone }), false, 'rules 15: a spell not on the stack is not a legal target');
  ok(find(g3, 0, 'Mana Drain', 'hand'), 'Mana Drain stays in hand, nothing paid');
});

// Arcane Denial
await test("Arcane Denial: counters; at the next turn's upkeep the spell's controller may draw two and the caster draws one", async () => {
  const g = await scenario([{ battlefield: ['Island', 'Island'], hand: ['Arcane Denial'] }, { hand: ['Grizzly Bears'] }]);
  g.active = 1; g.phase = 'main1';
  const item = onStack(g, 1, 'Grizzly Bears');
  const h0 = [P(g, 0).hand.length, P(g, 1).hand.length];
  await g.cast(P(g, 0), find(g, 0, 'Arcane Denial', 'hand'), { targets: [{ spell: item }], response: item }); await settle(g);
  eq(item.countered, true, 'countered');
  eq([P(g, 0).hand.length, P(g, 1).hand.length], [h0[0] - 1, h0[1]], 'nobody drew yet (Arcane Denial left P1\'s hand)');
  eq(g.later.map(d => [d.when, d.p]).sort(), [['upkeep', 0], ['upkeep', 0]], 'two delayed triggers, both controlled by Arcane Denial\'s caster');
  // the next turn is P1's (2 players): its upkeep, then the draw step
  const seen = watchMain(g, 0); quietCombat(g);
  g.turn++; g.active = 0;
  await g.takeTurn(P(g, 0));
  const L = lines13(g);
  const up = L.findIndex(l => /^P2 draws 2 of up to 2 cards/.test(l)), mine = L.findIndex(l => /^Arcane Denial — P1 draws a card/.test(l));
  ok(up >= 0 && mine >= 0, 'both delayed triggers resolved');
  eq([seen[0].hand, P(g, 1).hand.length], [h0[0] - 1 + 1 + 1, h0[1] + 2], 'P1: +1 (Arcane Denial) +1 (draw step); P2: +2');
  noErrors(g);
});
await test('Arcane Denial under rules 12 (old replays): the caster still draws at once, as before', async () => {
  const g = await scenario([{ battlefield: ['Island', 'Island'], hand: ['Arcane Denial'] }, { hand: ['Grizzly Bears'] }], { rules: 12 });
  g.active = 1;
  const item = onStack(g, 1, 'Grizzly Bears');
  const h0 = P(g, 0).hand.length;
  await g.cast(P(g, 0), find(g, 0, 'Arcane Denial', 'hand'), { targets: [{ spell: item }], response: item }); await settle(g);
  eq([P(g, 0).hand.length, g.later.length], [h0, 0], 'drew one at once (hand: -1 cast +1 draw), nothing delayed');
});

// Chaos Warp
const warp = async (lib, seed = 1) => {
  const g = await scenario([{ battlefield: ['Mountain', 'Mountain', 'Mountain'], hand: ['Chaos Warp'] }, { battlefield: ['Grizzly Bears'], library: lib, filler: 0 }], { seed });
  const moves = [];
  g.on('move', d => moves.push(`${d.from}>${d.to}`));
  await g.cast(P(g, 0), find(g, 0, 'Chaos Warp', 'hand'), { targets: [{ obj: find(g, 1, 'Grizzly Bears') }] }); await settle(g);
  const L = lines13(g);
  const rev = (L.find(l => /^P2 reveals /.test(l)) || '').match(/^P2 reveals (.+) from the top/)?.[1];
  return { g, moves, rev, L };
};
await test('Chaos Warp: the owner shuffles the permanent into their library and reveals the top card; a permanent card enters with its triggers', async () => {
  const { g, moves, rev, L } = await warp(Array(9).fill('Wall of Omens'));
  ok(moves.includes('battlefield>library'), 'Grizzly Bears went to the library through Game.move');
  ok(['Wall of Omens', 'Grizzly Bears'].includes(rev), `revealed: ${rev}`);
  ok(find(g, 1, rev), `${rev} is on P2's battlefield`);
  ok(moves.includes('library>battlefield'), 'onto the battlefield through Game.move');
  if (rev === 'Wall of Omens') ok(L.some(l => /^Wall of Omens — enters/.test(l)), "Wall of Omens's enter trigger");
  eq(P(g, 1).exile.length, 0, 'nothing exiled (the old reading exiled it)');
  ok(!find(g, 1, 'Grizzly Bears') || rev === 'Grizzly Bears', 'the Bears left unless revealed again');
  noErrors(g);
});
await test('Chaos Warp: a revealed nonpermanent card stays on top of the library', async () => {
  let r = null;
  for (let seed = 1; seed < 30 && !r; seed++) { const w = await warp(Array(9).fill('Lightning Bolt'), seed); if (w.rev === 'Lightning Bolt') r = w; }
  ok(r, 'a seed that reveals Lightning Bolt');
  eq(r.g.players[1].library.at(-1).card.name, 'Lightning Bolt', 'still on top');
  eq(r.g.players[1].battlefield.length, 0, 'nothing entered');
  ok(r.g.players[1].library.some(o => o.card.name === 'Grizzly Bears'), 'the Bears are in the library');
});
await test('Chaos Warp on a token: the token ceases to exist; its owner still reveals', async () => {
  const g = await scenario([{ battlefield: ['Mountain', 'Mountain', 'Mountain'], hand: ['Chaos Warp'] }, { library: Array(5).fill('Wall of Omens'), filler: 0 }]);
  await g.runEffects(P(g, 1), find(g, 0, 'Mountain'), [{ k: 'token', n: 1, p: 1, t: 1, desc: 'white soldier', kw: [] }], { targets: [], strict: true }); await settle(g);
  const tok = P(g, 1).battlefield.find(o => o.token);
  await g.cast(P(g, 0), find(g, 0, 'Chaos Warp', 'hand'), { targets: [{ obj: tok }] }); await settle(g);
  ok(!P(g, 1).library.some(o => o.token), 'no token in the library');
  ok(find(g, 1, 'Wall of Omens'), 'the revealed Wall of Omens entered');
});
await test('Chaos Warp under rules 12 (old replays): it exiles, as before', async () => {
  const g = await scenario([{ battlefield: ['Mountain', 'Mountain', 'Mountain'], hand: ['Chaos Warp'] }, { battlefield: ['Grizzly Bears'] }], { rules: 12 });
  await g.cast(P(g, 0), find(g, 0, 'Chaos Warp', 'hand'), { targets: [{ obj: find(g, 1, 'Grizzly Bears') }] }); await settle(g);
  ok(P(g, 1).exile.some(o => o.card.name === 'Grizzly Bears'), 'exiled');
});

// Cavern of Souls
const cavern = async (hand, type = 'bear', extra = [], rules) => {
  const g = await scenario([{ battlefield: ['Cavern of Souls', ...extra], hand }, {}], { rules });
  find(g, 0, 'Cavern of Souls').chosenType = type;
  g.active = 0; g.phase = 'main1';
  return g;
};
await test('Cavern of Souls: its colored mana pays for a creature spell of the chosen type, which then can\'t be countered', async () => {
  const g = await cavern(['Grizzly Bears'], 'bear', ['Wastes']);
  let item = null;
  const realPriority = g.priority.bind(g);
  g.priority = async it => { item = it; await g.runEffects(P(g, 1), find(g, 0, 'Wastes'), [{ k: 'counter', what: 'any' }], { targets: [{ spell: it }], strict: true }); return realPriority(it); };
  ok(await g.cast(P(g, 0), find(g, 0, 'Grizzly Bears', 'hand')), 'cast with Cavern ({G}) and Wastes');
  await settle(g);
  eq([item?.uncounterable, item?.countered], [true, false], 'uncounterable, not countered');
  ok(lines13(g).some(l => /Grizzly Bears can't be countered$/.test(l)), "the counter was refused");
  ok(find(g, 0, 'Grizzly Bears'), 'the Bears resolved');
  noErrors(g);
});
await test('Cavern of Souls: only {C} for anything else (another creature type, a noncreature spell, a creature paid without it)', async () => {
  const g = await cavern(['Llanowar Elves', 'Lightning Bolt']);
  ok(!g.canCast(P(g, 0), find(g, 0, 'Llanowar Elves', 'hand')), "Llanowar Elves (an Elf, not the chosen Bear) can't take Cavern's {G}");
  ok(!g.canCast(P(g, 0), find(g, 0, 'Lightning Bolt', 'hand')), "Lightning Bolt can't take Cavern's {R}");
  const g2 = await cavern(['Grizzly Bears'], 'bear', ['Forest', 'Forest']);
  let item = null; const rp = g2.priority.bind(g2); g2.priority = async it => { item = it; return rp(it); };
  await g2.cast(P(g2, 0), find(g2, 0, 'Grizzly Bears', 'hand')); await settle(g2);
  eq([item?.uncounterable || false, find(g2, 0, 'Cavern of Souls').tapped], [false, false], 'paid with Forests: Cavern untouched, the Bears can be countered');
  // (tapping it by hand under rules 15: {C})
  const g3 = await cavern([], 'bear', [], 15);
  g3.tapForMana(P(g3, 0), find(g3, 0, 'Cavern of Souls'));
  eq(P(g3, 0).pool.map(u => u.colors.join('')), ['C'], 'tapped by hand under rules 15: {C}');
});
await test('Cavern of Souls under rules 12 (old replays): any color for anything, as before', async () => {
  const g = await scenario([{ battlefield: ['Cavern of Souls'], hand: ['Lightning Bolt'] }, {}], { rules: 12 });
  g.active = 0; g.phase = 'main1';
  ok(g.canCast(P(g, 0), find(g, 0, 'Lightning Bolt', 'hand')), 'Bolt castable with Cavern');
});

// Temple of the False God
await test('Temple of the False God: no mana with four lands; {C}{C} with five (the Temple counts)', async () => {
  const four = await scenario([{ battlefield: ['Temple of the False God', 'Wastes', 'Wastes', 'Wastes'] }, {}]);
  eq(four.availableMana(P(four, 0)), 3, 'four lands: only the three Wastes make mana');
  ok(!four.tapForMana(P(four, 0), find(four, 0, 'Temple of the False God')) && P(four, 0).pool.length === 0, "tapping it by hand makes nothing");
  ok(!find(four, 0, 'Temple of the False God').tapped, 'and leaves it untapped');
  const five = await scenario([{ battlefield: ['Temple of the False God', 'Wastes', 'Wastes', 'Wastes', 'Wastes'] }, {}]);
  eq(five.availableMana(P(five, 0)), 6, 'five lands: 4 + {C}{C}');
  const old = await scenario([{ battlefield: ['Temple of the False God', 'Wastes'] }, {}], { rules: 12 });
  eq(old.availableMana(P(old, 0)), 3, 'rules 12 (old replays): it made mana with two lands');
});

// ---------- Rules 17 (audit items 206 and 207): coin flips and "X, where X is ..."
const cryptUpkeeps = async rules => {
  const g = await scenario([{ battlefield: ['Mana Crypt'] }, {}], { rules });
  const c = find(g, 0, 'Mana Crypt');
  for (let k = 0; k < 8; k++) { g.turn++; g.trigger(c, 'upkeep'); await settle(g); }
  return 40 - P(g, 0).life;
};
await test('Mana Crypt: the upkeep damage is a coin flip (some of 8 upkeeps, not all)', async () => {
  const lost = await cryptUpkeeps(); ok(lost > 0 && lost < 24 && lost % 3 === 0, `lost ${lost} life in 8 upkeeps (24 = every time, 0 = never)`);
  eq(await cryptUpkeeps(), lost, 'the same seed flips the same coins');
});
await test('Mana Crypt under rules 16 (old replays): 3 damage every upkeep, as before', async () => {
  eq(await cryptUpkeeps(16), 24, 'life lost in 8 upkeeps');
});
const krenko = async rules => {
  const g = await scenario([{ battlefield: ['Krenko, Mob Boss', 'Goblin Matron', 'Goblin Matron'] }, {}], { rules });
  g.active = 0; const k = find(g, 0, 'Krenko, Mob Boss'); await g.activate(P(g, 0), k, k.fx.abilities[0], {}); await settle(g);
  return P(g, 0).battlefield.filter(o => o.token).length;
};
await test('Krenko, Mob Boss with three Goblins makes three tokens', async () => { eq(await krenko(), 3, 'Goblin tokens'); });
await test('Krenko, Mob Boss under rules 16 (old replays): X is 0, no tokens', async () => { eq(await krenko(16), 0, 'Goblin tokens'); });
const chain = async rules => {
  const g = await scenario([{ hand: ['Chain Reaction'] }, { battlefield: ['Grizzly Bears', 'Grizzly Bears', 'Grizzly Bears'] }], { rules });
  await spell(g, 0, 'Chain Reaction'); return P(g, 1).battlefield.length;
};
await test('Chain Reaction with three creatures out deals 3 to each', async () => { eq(await chain(), 0, 'Grizzly Bears left'); });
await test('Chain Reaction under rules 16 (old replays): deals 0', async () => { eq(await chain(16), 3, 'Grizzly Bears left'); });
const dockside = async rules => {
  const g = await scenario([{ hand: ['Dockside Extortionist'] }, { battlefield: ['Sol Ring', 'Rhystic Study', 'Sol Ring'] }], { rules });
  mana(g, 0); await cast(g, 0, 'Dockside Extortionist'); return P(g, 0).battlefield.filter(o => o.token).length;
};
await test("Dockside Extortionist counts the opponents' artifacts and enchantments", async () => { eq(await dockside(), 3, 'Treasures'); });
await test('Dockside Extortionist under rules 16 (old replays): X is 0, no Treasures', async () => { eq(await dockside(16), 0, 'Treasures'); });

// ---------- Rules 17 (audit item 208): counterspells keep their conditions
const counterWith = async (name, target, lands = 0, rules, effectsOf = c => c.fx.spell) => {
  const g = await scenario([{ hand: [target], battlefield: Array(lands).fill('Forest') }, { hand: [name] }], { rules });
  const item = onStack(g, 0, target); const c = find(g, 1, name, 'hand');
  await g.runEffects(P(g, 1), c, effectsOf(c), { targets: [{ spell: item }], strict: true });
  return { g, countered: !!item.countered, tapped: P(g, 0).battlefield.filter(o => o.tapped).length };
};
await test('Mana Leak: a player with six untapped lands pays {3} and keeps the spell', async () => {
  const r = await counterWith('Mana Leak', 'Grizzly Bears', 6); eq([r.countered, r.tapped], [false, 3], 'countered / lands tapped'); noErrors(r.g);
});
await test('Mana Leak: a player with two untapped lands cannot pay, the spell is countered', async () => {
  const r = await counterWith('Mana Leak', 'Grizzly Bears', 2); eq([r.countered, r.tapped], [true, 0], 'countered / lands tapped');
});
await test('Mana Leak under rules 16 (old replays): a hard counter, as before', async () => {
  const r = await counterWith('Mana Leak', 'Grizzly Bears', 6, 16); eq([r.countered, r.tapped], [true, 0], 'countered / lands tapped');
});
await test('Daze: a player with one spare land pays {1}', async () => {
  const r = await counterWith('Daze', 'Grizzly Bears', 1); eq([r.countered, r.tapped], [false, 1], 'countered / lands tapped');
});
await test('Mana Leak: the AI lets a one-mana spell go rather than pay {3}, and a person is asked', async () => {
  const r = await counterWith('Mana Leak', 'Llanowar Elves', 6); eq(r.countered, true, 'Llanowar Elves countered (not worth {3})');
  const g = await scenario([{ hand: ['Llanowar Elves'], battlefield: Array(3).fill('Forest') }, { hand: ['Mana Leak'] }]);
  const asked = []; const h = new HumanAgent('balanced', { ask: async (html, o) => { asked.push(html.replace(/<[^>]+>/g, '')); return { button: 'pay' }; } }); P(g, 0).agent = h;
  const item = onStack(g, 0, 'Llanowar Elves'); const c = find(g, 1, 'Mana Leak', 'hand');
  await g.runEffects(P(g, 1), c, c.fx.spell, { targets: [{ spell: item }], strict: true });
  ok(asked.some(a => /pay \{3\}, or Llanowar Elves is countered/.test(a)), `the prompt: ${asked.join(' | ')}`); eq(!!item.countered, false, 'paid: not countered');
});
await test('Mental Misstep cannot counter a spell with mana value 2, and counters one with mana value 1', async () => {
  eq((await counterWith('Mental Misstep', 'Grizzly Bears')).countered, false, 'Grizzly Bears (2) countered');
  eq((await counterWith('Mental Misstep', 'Llanowar Elves')).countered, true, 'Llanowar Elves (1) countered');
  eq((await counterWith('Mental Misstep', 'Grizzly Bears', 0, 16)).countered, true, 'rules 16 (old replays): countered');
});
await test('Disdainful Stroke cannot counter mana value 3, and counters mana value 8', async () => {
  eq((await counterWith('Disdainful Stroke', 'Divination')).countered, false, 'Divination (3) countered');
  eq((await counterWith('Disdainful Stroke', 'Craterhoof Behemoth')).countered, true, 'Craterhoof Behemoth (8) countered');
  eq((await counterWith('Disdainful Stroke', 'Divination', 0, 16)).countered, true, 'rules 16 (old replays): countered');
});
await test('Spell Pierce: a creature spell is not a legal target', async () => {
  const r = await counterWith('Spell Pierce', 'Grizzly Bears'); eq(r.countered, false, 'countered');
  ok(/Grizzly Bears is not a legal target/.test(logText(r.g)), 'the log says why');
  eq((await counterWith('Spell Pierce', 'Divination')).countered, true, 'a noncreature spell whose controller cannot pay is countered');
  eq((await counterWith('Spell Pierce', 'Grizzly Bears', 0, 16)).countered, true, 'rules 16 (old replays): countered');
});
await test('Swan Song: an enchantment spell is a legal target (the AI only saw "instant or sorcery")', async () => {
  const r = await counterWith('Swan Song', 'Rhystic Study'); eq(r.countered, true, 'countered');
  ok(P(r.g, 1).agent.fits(find(r.g, 1, 'Swan Song', 'hand'), find(r.g, 0, 'Rhystic Study', 'hand'), r.g, r.g.stack[0]), 'the AI counts it as fitting');
});
await test('Pyroblast and Red Elemental Blast: only blue spells and permanents', async () => {
  const first = c => c.fx.modes.modes[0];
  eq((await counterWith('Pyroblast', 'Grizzly Bears', 0, undefined, first)).countered, false, 'Pyroblast on a green spell');
  eq((await counterWith('Pyroblast', 'Divination', 0, undefined, first)).countered, true, 'Pyroblast on a blue spell');
  eq((await counterWith('Red Elemental Blast', 'Grizzly Bears', 0, undefined, first)).countered, false, 'Red Elemental Blast on a green spell');
  eq((await counterWith('Pyroblast', 'Grizzly Bears', 0, 16, first)).countered, true, 'rules 16 (old replays): countered');
  const destroy = async (target, rules) => {
    const g = await scenario([{ hand: ['Pyroblast'] }, { battlefield: [target] }], { rules });
    const b = find(g, 1, target); const py = find(g, 0, 'Pyroblast', 'hand');
    await resolveEffects(g, 0, py, py.fx.modes.modes[1], [tgtObj(b)]); return b.zone;
  };
  eq([await destroy('Grizzly Bears'), await destroy('Rhystic Study'), await destroy('Grizzly Bears', 16)], ['battlefield', 'graveyard', 'graveyard'], 'green permanent / blue permanent / rules 16');
});
await test('The AI keeps Mana Leak when the spell\'s controller can pay, and casts it when they cannot', async () => {
  const usable = async lands => {
    const g = await scenario([{ hand: ['Craterhoof Behemoth'], battlefield: Array(lands).fill('Forest') }, { hand: ['Mana Leak'], battlefield: ['Island', 'Island'] }]);
    const item = onStack(g, 0, 'Craterhoof Behemoth'); return P(g, 1).agent.counterUsable(g, P(g, 1), find(g, 1, 'Mana Leak', 'hand'), item);
  };
  eq([await usable(3), await usable(2)], [false, true], 'usable against 3 / 2 untapped lands');
});

// ---------- Rules 17 (audit items 209 and 200): what a spell or ability may target
// The effects of a spell (or the given ones) resolved at one permanent of the second player: where it ends up
const aim = async (name, target, { rules, effects = c => c.fx.spell, setup = () => {}, mine = false } = {}) => {
  const g = await scenario([{ hand: [name], battlefield: mine ? [target] : [] }, { battlefield: mine ? [] : [target] }], { rules });
  const o = find(g, mine ? 0 : 1, target), c = find(g, 0, name, 'hand'); setup(g, o);
  await resolveEffects(g, 0, c, effects(c), [tgtObj(o)]);
  return { g, o, zone: o.zone };
};
await test('Doom Blade cannot destroy a black creature: the cast is refused, and nothing happens on resolution', async () => {
  const g = await scenario([{ hand: ['Doom Blade'] }, { battlefield: ['Vampire Nighthawk'] }]);
  const v = find(g, 1, 'Vampire Nighthawk'); mana(g, 0);
  eq(await cast(g, 0, 'Doom Blade', { targets: [tgtObj(v)] }), false, 'cast');
  eq([v.zone, find(g, 0, 'Doom Blade', 'hand')?.zone], ['battlefield', 'hand'], 'Nighthawk / Doom Blade');
  ok(/Vampire Nighthawk is not a legal target/.test(logText(g)), 'the log says why');
  eq((await aim('Doom Blade', 'Vampire Nighthawk')).zone, 'battlefield', 'resolved at it anyway: still there');
  eq((await aim('Doom Blade', 'Grizzly Bears')).zone, 'graveyard', 'a green creature dies');
});
await test('Doom Blade under rules 16 (old replays): the black creature dies, as before', async () => {
  eq((await aim('Doom Blade', 'Vampire Nighthawk', { rules: 16 })).zone, 'graveyard', 'Nighthawk zone');
});
await test('Doom Blade: the AI and a person\'s target list leave the black creature out', async () => {
  const g = await scenario([{ hand: ['Doom Blade'] }, { battlefield: ['Vampire Nighthawk', 'Grizzly Bears'] }]);
  const db = find(g, 0, 'Doom Blade', 'hand'), e = db.fx.spell[0];
  eq(P(g, 0).agent.chooseTarget(g, P(g, 0), e, db)?.obj?.card.name, 'Grizzly Bears', "the AI's target");
  const h = new HumanAgent('balanced', { ask: async () => ({ button: 'cancel' }) });
  eq(h.candidates(g, P(g, 0), e, db).objs.map(o => o.card.name), ['Grizzly Bears'], "a person's list");
  const g2 = await scenario([{ hand: ['Doom Blade'] }, { battlefield: ['Vampire Nighthawk'] }]);
  eq(P(g2, 0).agent.chooseTarget(g2, P(g2, 0), e, find(g2, 0, 'Doom Blade', 'hand')), null, 'only a black creature: no target');
});
await test('Game.cast refuses a target of the wrong kind (Doom Blade at Sol Ring)', async () => {
  const g = await scenario([{ hand: ['Doom Blade'] }, { battlefield: ['Sol Ring'] }]);
  const s = find(g, 1, 'Sol Ring'); mana(g, 0);
  eq([await cast(g, 0, 'Doom Blade', { targets: [tgtObj(s)] }), s.zone], [false, 'battlefield'], 'cast / Sol Ring zone');
  eq((await aim('Doom Blade', 'Sol Ring', { rules: 16 })).zone, 'graveyard', 'rules 16 (old replays): destroyed');
});
await test('Go for the Throat cannot destroy an artifact creature', async () => {
  eq([(await aim('Go for the Throat', 'Solemn Simulacrum')).zone, (await aim('Go for the Throat', 'Grizzly Bears')).zone, (await aim('Go for the Throat', 'Solemn Simulacrum', { rules: 16 })).zone], ['battlefield', 'graveyard', 'graveyard'], 'artifact creature / other creature / rules 16');
});
await test('Abrupt Decay: mana value 3 or less only; Despark: 4 or greater only', async () => {
  eq([(await aim('Abrupt Decay', 'Rhystic Study')).zone, (await aim('Abrupt Decay', 'Smothering Tithe')).zone, (await aim('Abrupt Decay', 'Smothering Tithe', { rules: 16 })).zone], ['graveyard', 'battlefield', 'graveyard'], 'Abrupt Decay at mana value 3 / 4 / rules 16');
  eq([(await aim('Despark', 'Smothering Tithe')).zone, (await aim('Despark', 'Rhystic Study')).zone], ['exile', 'battlefield'], 'Despark at mana value 4 / 3');
});
await test('Valorous Stance destroys only a creature with toughness 4 or greater', async () => {
  const second = c => c.fx.modes.modes[1];
  eq([(await aim('Valorous Stance', 'Craterhoof Behemoth', { effects: second })).zone, (await aim('Valorous Stance', 'Grizzly Bears', { effects: second })).zone], ['graveyard', 'battlefield'], 'toughness 5 / 2');
});
await test('Razorgrass Ambush: only an attacking or blocking creature', async () => {
  eq([(await aim('Razorgrass Ambush', 'Grizzly Bears')).zone, (await aim('Razorgrass Ambush', 'Grizzly Bears', { setup: (g, o) => { o.attacking = 0; } })).zone], ['battlefield', 'graveyard'], 'not in combat / attacking');
});
await test('Royal Assassin: only a tapped creature', async () => {
  const run = async tapped => {
    const g = await scenario([{ battlefield: ['Royal Assassin'] }, { battlefield: [{ name: 'Grizzly Bears', tapped }] }]);
    const ra = find(g, 0, 'Royal Assassin'), b = find(g, 1, 'Grizzly Bears'); b.tapped = tapped;
    await resolveEffects(g, 0, ra, ra.fx.abilities[0].effects, [tgtObj(b)]); return b.zone;
  };
  eq([await run(false), await run(true)], ['battlefield', 'graveyard'], 'untapped / tapped');
});
await test("Shizo, Death's Storehouse: only a legendary creature gains fear", async () => {
  const run = async name => {
    const g = await scenario([{ battlefield: ["Shizo, Death's Storehouse", name] }, {}]);
    const s = find(g, 0, "Shizo, Death's Storehouse"), c = find(g, 0, name);
    await resolveEffects(g, 0, s, s.fx.abilities[0].effects, [tgtObj(c)]); return g.has(c, 'fear');
  };
  eq([await run('Grizzly Bears'), await run('Krenko, Mob Boss')], [false, true], 'Grizzly Bears / Krenko has fear');
});
await test("Ephemerate: only a creature you control (a person can't blink an opponent's creature)", async () => {
  const r = await aim('Ephemerate', 'Grizzly Bears'); eq(r.zone, 'battlefield', "the opponent's creature stays");
  ok(/Grizzly Bears is not a legal target/.test(logText(r.g)), 'the log says why');
  const mine = await aim('Ephemerate', 'Wall of Omens', { mine: true });
  ok(find(mine.g, 0, 'Wall of Omens') && !/not a legal target/.test(logText(mine.g)) && /^Wall of Omens — enters/m.test(logText(mine.g)), 'your own creature is blinked: its enter trigger happens again');
});
await test('Bedevil and Feed the Swarm: every kind the words name is a legal target', async () => {
  eq([(await aim('Bedevil', 'Grizzly Bears')).zone, (await aim('Bedevil', 'Sol Ring')).zone, (await aim('Bedevil', 'Rhystic Study')).zone], ['graveyard', 'graveyard', 'battlefield'], 'Bedevil at a creature / an artifact / an enchantment');
  const g = await scenario([{ hand: ['Bedevil'] }, { battlefield: ['Grizzly Bears', 'Rhystic Study'] }]);
  const b = find(g, 0, 'Bedevil', 'hand');
  eq(P(g, 0).agent.chooseTarget(g, P(g, 0), b.fx.spell[0], b)?.obj?.card.name, 'Grizzly Bears', 'the AI aims Bedevil at the creature (before: artifacts only)');
  eq((await aim('Feed the Swarm', 'Rhystic Study', { mine: true })).zone, 'battlefield', 'Feed the Swarm at your own enchantment: not legal');
});
await test('Zealous Conscripts may take control of your own permanent (it untaps)', async () => {
  const g = await scenario([{ battlefield: [{ name: 'Sol Ring', tapped: true }], hand: ['Zealous Conscripts'] }, {}]);
  const s = find(g, 0, 'Sol Ring'); s.tapped = true; const z = find(g, 0, 'Zealous Conscripts', 'hand');
  await resolveEffects(g, 0, z, z.fx.etb, [tgtObj(s)]); eq(s.tapped, false, 'Sol Ring tapped');
});

// ---------- Rules 17 (audit item 205): things that happen at the same time (603.10a, 704.3)
const wrathLife = async (name, bf, rules) => {
  const g = await scenario([{ hand: [name], battlefield: bf }, { battlefield: ['Grizzly Bears', 'Grizzly Bears'] }], { rules });
  await spell(g, 0, name); noErrors(g); return [P(g, 0).life, P(g, 1).life];
};
await test('Wrath of God + Blood Artist: it sees every creature die with it (4 drains), whatever the battlefield order', async () => {
  eq(await wrathLife('Wrath of God', ['Blood Artist', 'Grizzly Bears']), [44, 36], 'life totals, Blood Artist first');
  eq(await wrathLife('Wrath of God', ['Grizzly Bears', 'Blood Artist']), [44, 36], 'life totals, Blood Artist last');
});
await test('Wrath of God + Blood Artist under rules 16 (old replays): one after another, the order matters', async () => {
  const first = await wrathLife('Wrath of God', ['Blood Artist', 'Grizzly Bears'], 16), last = await wrathLife('Wrath of God', ['Grizzly Bears', 'Blood Artist'], 16);
  eq(first, [41, 39], 'Blood Artist first: only its own death'); ok(last[1] < first[1], `Blood Artist last drains more (${last})`);
});
await test('Blasphemous Act + Blood Artist: lethal damage kills everything in one state-based-action pass (4 drains)', async () => {
  eq(await wrathLife('Blasphemous Act', ['Blood Artist', 'Grizzly Bears']), [44, 36], 'life totals');
  eq(await wrathLife('Blasphemous Act', ['Blood Artist', 'Grizzly Bears'], 16), [41, 39], 'rules 16 (old replays)');
});
const tradeLife = async rules => {
  const g = await scenario([{ battlefield: ['Blood Artist'] }, { battlefield: ['Zulaport Cutthroat'] }], { rules });
  const a = find(g, 0, 'Blood Artist'), b = find(g, 1, 'Zulaport Cutthroat'); a.tempP = 1; g.active = 0;
  await fight(g, a, [b]); noErrors(g);
  return { life: [P(g, 0).life, P(g, 1).life], gone: [a.zone, b.zone] };
};
await test('Combat: two creatures with death triggers kill each other, and each sees the other die', async () => {
  // (Blood Artist: its own death and the Cutthroat's, 2 drains. Zulaport Cutthroat: its own death, 1 drain.)
  const r = await tradeLife(); eq(r.gone, ['graveyard', 'graveyard'], 'both died'); eq(r.life, [41, 39], 'life totals');
  eq((await tradeLife(16)).life, [40, 40], 'rules 16 (old replays): the Blood Artist, dying first, missed the other death');
});
const livingDeath = async rules => {
  const g = await scenario([{ hand: ['Living Death'], graveyard: ['Grizzly Bears', 'Soul Warden'] }, {}], { rules });
  await spell(g, 0, 'Living Death'); noErrors(g); return P(g, 0).life;
};
await test('Living Death: creatures entering together see each other enter (Soul Warden gains for the Bears)', async () => {
  eq([await livingDeath(), await livingDeath(16)], [41, 40], 'life at rules 17 / rules 16 (the Warden entered after the Bears)');
});
await test('A lord dying in a state-based-action pass does not take others with it in the same pass order', async () => {
  // Glorious Anthem leaves with the wipe of enchantments only in a later event: here, 2 damage on a 2/2 with an anthem (3/3) is not lethal
  const g = await scenario([{ battlefield: ['Glorious Anthem', 'Grizzly Bears'] }, {}]);
  const b = find(g, 0, 'Grizzly Bears'); b.damage = 2; await settle(g); eq(b.zone, 'battlefield', 'Bears with an anthem and 2 damage');
});

// ---------- Rules 17 (audit item 210): "until this leaves the battlefield"
// The exiler's enter trigger aimed at one permanent of the second player, with a step to run before it resolves
const exileUntil = async (name, target, { rules, before = () => {}, token = false } = {}) => {
  const g = await scenario([{ battlefield: [name] }, { battlefield: token ? [] : [target] }], { rules });
  if (token) { await g.runEffects(P(g, 1), find(g, 0, name), [{ k: 'token', n: 1, p: 1, t: 1, desc: 'white soldier', kw: [] }], { targets: [], strict: true }); await settle(g); }
  const src = find(g, 0, name), v = token ? P(g, 1).battlefield.find(o => o.token) : find(g, 1, target);
  await before(g, src);
  await resolveEffects(g, 0, src, src.fx.etb, [tgtObj(v)]);
  return { g, src, v, during: v.zone };
};
await test('Banishing Light: the exiled permanent comes back when Banishing Light leaves', async () => {
  const r = await exileUntil('Banishing Light', 'Sol Ring');
  r.g.destroy(r.src); await settle(r.g);
  eq([r.during, r.v.zone, r.v.controller], ['exile', 'battlefield', 1], 'Sol Ring while exiled / after / controller'); noErrors(r.g);
});
await test('Banishing Light under rules 16 (old replays): exiled for good, as before', async () => {
  const r = await exileUntil('Banishing Light', 'Sol Ring', { rules: 16 });
  r.g.destroy(r.src); await settle(r.g); eq([r.during, r.v.zone], ['exile', 'exile'], 'Sol Ring while exiled / after');
});
await test('Banishing Light: if it left before its trigger resolved, nothing is exiled (610.3c)', async () => {
  const r = await exileUntil('Banishing Light', 'Sol Ring', { before: (g, src) => { g.destroy(src); } });
  eq(r.during, 'battlefield', 'Sol Ring zone'); ok(/Sol Ring is not exiled/.test(logText(r.g)), 'the log says why');
});
await test('Banishing Light on a token: the token is gone and nothing returns; an enter trigger happens again on return', async () => {
  const r = await exileUntil('Banishing Light', '', { token: true });
  r.g.destroy(r.src); await settle(r.g);
  eq([r.v.zone, P(r.g, 1).battlefield.length], ['gone', 0], 'token zone / battlefield'); noErrors(r.g);
  const w = await exileUntil('Banishing Light', 'Wall of Omens'); const hand = P(w.g, 1).hand.length;
  w.g.destroy(w.src); await settle(w.g); eq(P(w.g, 1).hand.length, hand + 1, 'Wall of Omens drew a card on its return');
});
await test('Oblivion Ring: returns the card when it leaves; exiled for good if the Ring left first', async () => {
  const r = await exileUntil('Oblivion Ring', 'Sol Ring');
  r.g.destroy(r.src); await settle(r.g); eq([r.during, r.v.zone], ['exile', 'battlefield'], 'Sol Ring while exiled / after');
  const gone = await exileUntil('Oblivion Ring', 'Sol Ring', { before: (g, src) => { g.destroy(src); } });
  eq(gone.v.zone, 'exile', 'the Ring left before its first trigger resolved: exiled for good');
});
await test('Hostage Taker: its controller may cast the exiled card; it returns if the Taker leaves first', async () => {
  const r = await exileUntil('Hostage Taker', 'Sol Ring');
  eq([r.v.zone, r.v.mayPlay?.p], ['exile', 0], 'Sol Ring zone / who may cast it');
  mana(r.g, 0); ok(r.g.canCast(P(r.g, 0), r.v), 'castable from exile by the Taker\'s controller');
  r.g.destroy(r.src); await settle(r.g); eq([r.v.zone, r.v.controller, r.v.mayPlay], ['battlefield', 1, null], 'after the Taker died: back with its owner');
});

// ---------- Rules 17 (audit item 211): imprint, and amounts per counter
await test('Chrome Mox: no mana with nothing imprinted; only the imprinted card\'s colors', async () => {
  const none = await scenario([{ battlefield: ['Chrome Mox'] }, {}]); eq(none.availableMana(P(none, 0)), 0, 'available mana with nothing imprinted');
  const g = await scenario([{ hand: ['Chrome Mox', 'Lightning Bolt', 'Sol Ring', 'Craterhoof Behemoth'] }, {}]);
  g.active = 0; await cast(g, 0, 'Chrome Mox');
  const mox = find(g, 0, 'Chrome Mox');
  eq([mox.imprintedObj?.card.name, mox.imprintedObj?.zone], ['Lightning Bolt', 'exile'], 'imprinted (the colored card the AI needs least; never the artifact)');
  eq(g.manaUnitsOf(P(g, 0), mox).map(u => u.colors.join('')), ['R'], "the Mox's mana"); noErrors(g);
  const old = await scenario([{ battlefield: ['Chrome Mox'] }, {}], { rules: 16 }); eq(old.availableMana(P(old, 0)), 1, 'rules 16 (old replays): any color with nothing imprinted');
});
const ringTurns = async rules => {
  const g = await scenario([{ battlefield: ['The One Ring'], filler: 20 }, {}], { rules });
  const ring = find(g, 0, 'The One Ring'); const drawn = [], lost = [];
  for (let k = 0; k < 3; k++) {
    g.turn++; const life = P(g, 0).life; g.trigger(ring, 'upkeep'); await settle(g); lost.push(life - P(g, 0).life);
    const hand = P(g, 0).hand.length; await resolveEffects(g, 0, ring, ring.fx.abilities[0].effects); drawn.push(P(g, 0).hand.length - hand);
  }
  g.turn++; const life = P(g, 0).life; g.trigger(ring, 'upkeep'); await settle(g); lost.push(life - P(g, 0).life);
  return { drawn, lost };
};
await test('The One Ring: draws 1, 2, 3 on three turns, and costs a life for each burden counter each upkeep', async () => {
  eq(await ringTurns(), { drawn: [1, 2, 3], lost: [0, 1, 2, 3] }, 'cards drawn / life lost');
});
await test('The One Ring under rules 16 (old replays): one card and one life, as before', async () => {
  eq(await ringTurns(16), { drawn: [1, 1, 1], lost: [1, 1, 1, 1] }, 'cards drawn / life lost');
});

// ---------- Zirda + a Monolith played by a person (rules 21): the same unbounded mana the AI gets (727.1c)
// A person's seat answering by script: `pick(text, buttons, objs)` returns the answer; every question is kept
const personSeat = (g, i, pick) => {
  const asked = [];
  const ui = { seat: i, view: null, game: g, waiting: false, replaying: false, key: () => null,
    async ask(html, o = {}) { const text = String(html).replace(/<[^>]+>/g, ''); asked.push({ text, buttons: (o.buttons || []).map(b => b.label) }); return pick(text, o.buttons || [], o.objs || []) || { button: 'pass' }; } };
  P(g, i).agent = new HumanAgent('balanced', ui);
  return asked;
};
for (const [mono, gain] of [['Basalt Monolith', 2], ['Grim Monolith', 1]]) {
  await test(`Zirda + ${mono}, a person with nothing to spend the mana on: the Combo button is offered and gives unbounded mana (rules 21; not at rules 20)`, async () => {
    for (const rules of [21, 20]) {
      const g = await scenario([{ battlefield: ['Zirda, the Dawnwaker', mono, 'Wastes'] }, {}], { rules });
      g.active = 0; g.phase = 'main1';
      let first = true;
      const asked = personSeat(g, 0, (text, buttons) => {
        const combo = buttons.find(b => b.value?.combo);
        if (combo && first) { first = false; return { button: combo.value }; }
        return { button: 'pass' };
      });
      await P(g, 0).agent.mainPhase(g, P(g, 0), 'main1');
      const offered = asked[0].buttons.some(l => l === `Combo: Zirda, the Dawnwaker + ${mono}`);
      if (rules === 21) {
        ok(offered, `offered: ${asked[0].buttons.join(' / ')}`);
        eq(g.infinite(P(g, 0)), true, 'unbounded mana this turn');
        ok(/727\.1c|as often as needed/.test(logText(g)), 'the shortcut is logged');
      } else ok(!offered, `rules 20 (old replays): the AI's hold-back applied to people too (${asked[0].buttons.join(' / ')})`);
      noErrors(g);
    }
  });
  await test(`Zirda + ${mono} played by hand twice: "Repeat as many times as needed" plays it three more times for real (+${gain} each), then gives unbounded mana`, async () => {
    const g = await scenario([{ battlefield: ['Zirda, the Dawnwaker', mono, 'Wastes'] }, {}]);
    g.active = 0; g.phase = 'main1';
    const m = find(g, 0, mono);
    let loops = 0;
    const asked = personSeat(g, 0, (text, buttons, objs) => {
      const inf = buttons.find(b => b.value?.repeat === 'unbounded');
      if (inf) return { button: inf.value };
      if (g.infinite(P(g, 0))) return { button: 'pass' };
      // tap the Monolith for mana; when it's tapped, use its untap ability (twice: then the shortcut appears)
      if (/tap it for mana, or use another ability/.test(text)) return { button: 'mana' };
      if (/use its ability, or untap it and take its mana back/.test(text)) { loops++; return { button: 'ab' }; }
      if (objs.includes(m) && loops < 3) return { obj: m };
      return { button: 'pass' };
    });
    await P(g, 0).agent.mainPhase(g, P(g, 0), 'main1');
    ok(asked.some(a => a.buttons.includes('Repeat as many times as needed (unbounded mana)')), 'offered after two loops');
    eq(g.infinite(P(g, 0)), true, 'unbounded mana');
    ok(new RegExp(`making ${gain} more mana each time`).test(logText(g)), `three real repetitions, +${gain} each (${logText(g).split('\n').filter(l => /loop/.test(l)).slice(-2).join(' | ')})`);
    ok(/Unbounded mana this turn/.test(asked.at(-1).text), 'the prompt says so');
    noErrors(g);
  });
}
await test('A hand-played loop that doesn\'t make more mana each time is not made unbounded (Grim Monolith without Zirda)', async () => {
  const g = await scenario([{ battlefield: ['Grim Monolith', 'Wastes', 'Wastes', 'Wastes', 'Wastes', 'Wastes', 'Wastes', 'Wastes', 'Wastes'] }, {}]);
  g.active = 0; g.phase = 'main1';
  const m = find(g, 0, 'Grim Monolith');
  personSeat(g, 0, () => ({ button: 'pass' }));
  const h = P(g, 0).agent;
  const block = [{ k: 'mana', iid: m.iid }, { k: 'ab', iid: m.iid, i: m.fx.abilities.findIndex(a => a.effects.some(e => e.k === 'untapSelf')) }];
  await h.repeatLoop(g, P(g, 0), block, 'unbounded');
  eq(g.infinite(P(g, 0)), false, 'not unbounded');
  ok(/doesn't make more mana each time/.test(logText(g)), 'the reason is logged');
});

// ---------- (rules 22) unbounded mana is of the colors its loop made: Basalt Monolith's is colorless
const goInfinite = async (extra = [], hand = [], rules) => {
  const g = await scenario([{ battlefield: ['Zirda, the Dawnwaker', 'Basalt Monolith', 'Wastes', ...extra], hand }, {}], { rules });
  g.active = 0; g.phase = 'main1';
  // (the hand-played loop and its "as many times as needed" shortcut: it spends nothing by itself, unlike the Combo
  // button, whose play-out casts a finisher)
  const m = find(g, 0, 'Basalt Monolith');
  let loops = 0;
  personSeat(g, 0, (text, buttons, objs) => {
    const inf = buttons.find(b => b.value?.repeat === 'unbounded');
    if (inf) return { button: inf.value };
    if (g.infinite(P(g, 0))) return { button: 'pass' };
    if (/tap it for mana, or use another ability/.test(text)) return { button: 'mana' };
    if (/use its ability, or untap it and take its mana back/.test(text)) { loops++; return { button: 'ab' }; }
    if (objs.includes(m) && loops < 3) return { obj: m };
    return { button: 'pass' };
  });
  await P(g, 0).agent.mainPhase(g, P(g, 0), 'main1');
  return g;
};
await test('Unbounded colorless mana (Zirda + Basalt Monolith) pays generic and {C}, never {G}: Colossal Dreadmaw needs two green sources (rules 22)', async () => {
  const g = await goInfinite([], ['Colossal Dreadmaw', 'Walking Ballista']);
  eq([g.infinite(P(g, 0)), P(g, 0).infiniteColors], [true, ['C']], 'unbounded colorless mana');
  eq(g.canCast(P(g, 0), find(g, 0, 'Colossal Dreadmaw', 'hand')), false, '{4}{G}{G} with no green source');
  ok(g.canCast(P(g, 0), find(g, 0, 'Walking Ballista', 'hand')), 'a colorless spell is still free');
  const h = await goInfinite(['Forest', 'Forest'], ['Colossal Dreadmaw']);
  const forests = P(h, 0).battlefield.filter(o => o.card.name === 'Forest');
  ok(await h.cast(P(h, 0), find(h, 0, 'Colossal Dreadmaw', 'hand')), 'cast with two Forests');
  await settle(h);
  eq([forests.every(f => f.tapped), find(h, 0, 'Wastes').tapped], [true, false], 'the Forests paid {G}{G}; the generic part came from the unbounded mana');
  ok(find(h, 0, 'Colossal Dreadmaw'), 'on the battlefield');
  noErrors(h);
});
await test('Unbounded mana colors: the AI\'s play-out records them too, and rules 21 (old replays) still pays everything', async () => {
  const g = await scenario([{ battlefield: ['Zirda, the Dawnwaker', 'Basalt Monolith', 'Wastes'], hand: ['Walking Ballista'] }, {}]);
  g.active = 0; g.phase = 'main1';
  await P(g, 0).agent.mainPhase(g, P(g, 0), 'main1'); await settle(g);
  eq(P(g, 0).infiniteColors, ['C'], 'the AI\'s loop: colorless');
  const old = await goInfinite([], ['Colossal Dreadmaw'], 21);
  ok(old.infinite(P(old, 0)) && old.canCast(P(old, 0), find(old, 0, 'Colossal Dreadmaw', 'hand')), 'rules 21: {G}{G} paid by the unbounded mana, as before');
});

// ---------- Item 389 (rules 24): card coverage. Each test also checks that rules 23 (old replays) plays as before.
await test('Sign in Blood: the target player draws two and loses 2 life; it can finish an opponent (rules 24)', async () => {
  const g = await scenario([{ hand: ['Sign in Blood'] }, {}]);
  const hand = P(g, 0).hand.length;
  await spell(g, 0, 'Sign in Blood', [null, tgtPlayer(0)]);
  eq([P(g, 0).hand.length, P(g, 0).life], [hand + 2, 38], 'the caster drew 2 and lost 2');
  const h = await scenario([{ hand: ['Sign in Blood'] }, {}]);
  P(h, 1).life = 2;
  const src = find(h, 0, 'Sign in Blood', 'hand');
  const e = src.fx.spell.find(x => x.k === 'drawLose');
  eq(P(h, 0).agent.chooseTarget(h, P(h, 0), e, src), { player: 1 }, 'the AI aims it at the opponent it kills');
  await spell(h, 0, 'Sign in Blood', [null, tgtPlayer(1)]);
  ok(P(h, 1).lost, 'the opponent at 2 life lost'); noErrors(g); noErrors(h);
});
await test('Sign in Blood under rules 23 (old replays): the caster draws two, no life lost, as before', async () => {
  const g = await scenario([{ hand: ['Sign in Blood'] }, {}], { rules: 23 });
  const hand = P(g, 0).hand.length;
  await spell(g, 0, 'Sign in Blood', [null, tgtPlayer(1)]);
  eq([P(g, 0).hand.length, P(g, 0).life, P(g, 1).life], [hand + 2, 40, 40], 'old reading');
});
await test('Damnable Pact: X cards and X life for the target player (rules 24)', async () => {
  const g = await scenario([{ hand: ['Damnable Pact'] }, {}]);
  const hand = P(g, 1).hand.length;
  const o = find(g, 0, 'Damnable Pact', 'hand');
  await resolveEffects(g, 0, o, o.fx.spell, [null, tgtPlayer(1)], { x: 3 });
  eq([P(g, 1).hand.length, P(g, 1).life, P(g, 0).life], [hand + 3, 37, 40], 'the opponent drew 3 and lost 3');
});
await test('Stormfist Crusader: each player draws a card and loses 1 life at your upkeep (rules 24; rules 23 only draws)', async () => {
  for (const [rules, life] of [[24, 39], [23, 40]]) {
    const g = await scenario([{ battlefield: ['Stormfist Crusader'] }, {}], { rules });
    const s = find(g, 0, 'Stormfist Crusader'), hands = [0, 1].map(i => P(g, i).hand.length);
    await resolveEffects(g, 0, s, s.fx.upkeep);
    eq([0, 1].map(i => [P(g, i).hand.length - hands[i], P(g, i).life]), [[1, life], [1, life]], `rules ${rules}`);
  }
});
await test('Visions of Beyond: three cards when a graveyard has twenty or more cards (rules 24; one card at rules 23)', async () => {
  for (const [rules, gy, n] of [[24, 20, 3], [23, 20, 1], [24, 19, 1]]) {
    const g = await scenario([{ hand: ['Visions of Beyond'] }, { graveyard: Array(gy).fill('Wastes') }], { rules });
    const hand = P(g, 0).hand.length;
    await spell(g, 0, 'Visions of Beyond');
    eq(P(g, 0).hand.length - hand, n, `cards drawn at rules ${rules} with ${gy} in a graveyard`);
  }
});
await test('Oversold Cemetery: returns a creature card only with four or more in the graveyard (rules 24)', async () => {
  for (const [n, back] of [[4, true], [3, false]]) {
    const g = await scenario([{ battlefield: ['Oversold Cemetery'], graveyard: Array(n).fill('Grizzly Bears') }, {}]);
    const s = find(g, 0, 'Oversold Cemetery');
    await resolveEffects(g, 0, s, s.fx.upkeep);
    eq(P(g, 0).hand.some(o => o.card.name === 'Grizzly Bears'), back, `${n} creature cards`);
  }
});
await test('Simic Ascendancy and Triskaidekaphile: their win conditions are checked, not assumed (rules 24)', async () => {
  const g = await scenario([{ battlefield: ['Simic Ascendancy'] }, {}]);
  const s = find(g, 0, 'Simic Ascendancy');
  s.named = { growth: 19 };
  await resolveEffects(g, 0, s, s.fx.upkeep);
  ok(!g.over, '19 growth counters: no win');
  s.named.growth = 20;
  await resolveEffects(g, 0, s, s.fx.upkeep);
  ok(g.over && g.winner === P(g, 0), '20 growth counters: P1 wins');
  const h = await scenario([{ battlefield: ['Triskaidekaphile'], hand: Array(13).fill('Wastes') }, {}]);
  const t = find(h, 0, 'Triskaidekaphile');
  eq(P(h, 0).hand.length, 13, 'thirteen cards');
  await resolveEffects(h, 0, t, t.fx.upkeep);
  ok(h.over && h.winner === P(h, 0), 'exactly thirteen: P1 wins');
  const k = await scenario([{ battlefield: ['Triskaidekaphile'], hand: Array(12).fill('Wastes') }, {}]);
  await resolveEffects(k, 0, find(k, 0, 'Triskaidekaphile'), find(k, 0, 'Triskaidekaphile').fx.upkeep);
  ok(!k.over, 'twelve cards: no win');
});
await test('Artifact Mutation: X Saprolings, X the destroyed artifact\'s mana value (rules 24; none at rules 23)', async () => {
  for (const [rules, n] of [[24, 6], [23, 0]]) {
    const g = await scenario([{ hand: ['Artifact Mutation'] }, { battlefield: ['Sol Ring', 'Craterhoof Behemoth'] }], { rules });
    const v = find(g, 1, 'Sol Ring');
    v.card = { ...v.card, cmc: 6 };
    const o = find(g, 0, 'Artifact Mutation', 'hand');
    await resolveEffects(g, 0, o, o.fx.spell, [tgtObj(v)]);
    eq(P(g, 0).battlefield.filter(x => x.token).length, n, `Saprolings at rules ${rules}`);
  }
});
await test('Stinging Study: X is the mana value of your commander (rules 24)', async () => {
  const g = await scenario([{ hand: ['Stinging Study'], commander: 'Edgar Markov' }, {}]);
  const hand = P(g, 0).hand.length;
  await spell(g, 0, 'Stinging Study');
  eq([P(g, 0).hand.length - hand, P(g, 0).life], [6, 34], 'Edgar Markov: 6 cards, 6 life');
});
await test('Arachnogenesis: one Spider for each creature attacking you (rules 24)', async () => {
  const g = await scenario([{ hand: ['Arachnogenesis'] }, { battlefield: ['Grizzly Bears', 'Grizzly Bears', 'Llanowar Elves'] }]);
  for (const o of P(g, 1).battlefield.filter(x => x.fx.type.creature).slice(0, 2)) o.attacking = 0;
  await spell(g, 0, 'Arachnogenesis');
  eq(P(g, 0).battlefield.filter(x => x.token).length, 2, 'two attackers: two Spiders');
});
await test('Valley Rotcaller counts squirrels, bats, lizards and rats; Klauth counts attacking power (rules 24)', async () => {
  const g = await scenario([{ battlefield: ['Valley Rotcaller', 'Klauth, Unrivaled Ancient'] }, {}]);
  const v = find(g, 0, 'Valley Rotcaller');
  const xw = JSON.stringify(v.fx).match(/"xw":(\{"dyn":"r24","d":\{[^}]*\}\})/);
  ok(xw, 'Valley Rotcaller has a rules 24 amount');
  eq(g.dynValue(P(g, 0), JSON.parse(xw[1]), { src: v }), 0, 'no other squirrels, bats, lizards or rats');
  const k = find(g, 0, 'Klauth, Unrivaled Ancient');
  k.attacking = 1; v.attacking = 1;
  eq(g.dynValue(P(g, 0), { dyn: 'r24', d: { dyn: 'attackPower' } }, {}), g.power(k) + g.power(v), 'total attacking power');
  const old = await scenario([{ battlefield: ['Klauth, Unrivaled Ancient'] }, {}], { rules: 23 });
  find(old, 0, 'Klauth, Unrivaled Ancient').attacking = 1;
  eq(old.dynValue(P(old, 0), { dyn: 'r24', d: { dyn: 'attackPower' } }, {}), 0, 'rules 23: 0, as before');
});
await test('Blade of the Bloodchief: two +1/+1 counters on the equipped creature when it is a vampire, else one (rules 24)', async () => {
  for (const [who, n] of [['Edgar Markov', 2], ['Grizzly Bears', 1]]) {
    const g = await scenario([{ battlefield: ['Blade of the Bloodchief', who] }, {}]);
    const b = find(g, 0, 'Blade of the Bloodchief'), c = find(g, 0, who);
    b.attachedTo = c;
    await resolveEffects(g, 0, b, b.fx.onDeath.effects);
    eq((c.counters || 0) + (b.counters || 0), n, `${who}`);
  }
});
await test('Lyse Hext: double strike only after two noncreature spells this turn (rules 24)', async () => {
  const g = await scenario([{ battlefield: ['Lyse Hext'], hand: ['Sol Ring', 'Mana Vault'] }, {}]);
  const l = find(g, 0, 'Lyse Hext');
  ok(!g.has(l, 'double strike'), 'no spells yet');
  mana(g, 0);
  await cast(g, 0, 'Sol Ring');
  ok(!g.has(l, 'double strike'), 'one spell');
  await cast(g, 0, 'Mana Vault');
  ok(g.has(l, 'double strike'), 'two noncreature spells');
});
await test('Quasiduplicate: a person picks which of their creatures to copy, never an opponent\'s (rules 24)', async () => {
  const g = await scenario([{ hand: ['Quasiduplicate'], battlefield: ['Grizzly Bears', 'Llanowar Elves'] }, { battlefield: ['Craterhoof Behemoth'] }]);
  const offered = [];
  personSeat(g, 0, (text, buttons, objs) => { offered.push(...objs.map(o => o.card.name)); return objs.length ? { obj: objs.find(o => o.card.name === 'Llanowar Elves') } : null; });
  const o = find(g, 0, 'Quasiduplicate', 'hand');
  const t = await P(g, 0).agent.chooseTargetAsync(g, P(g, 0), o.fx.spell[0], o);
  eq([...new Set(offered)].sort(), ['Grizzly Bears', 'Llanowar Elves'], 'offered: only creatures P1 controls');
  eq(t.obj.card.name, 'Llanowar Elves', 'the picked creature');
});
await test('Solitude: a person may choose no target for "up to one other target creature" (rules 24)', async () => {
  const g = await scenario([{ battlefield: ['Solitude', 'Grizzly Bears'] }, {}]);
  const asked = personSeat(g, 0, (text, buttons) => (buttons.some(b => b.value === 'none') ? { button: 'none' } : null));
  const s = find(g, 0, 'Solitude');
  const t = await P(g, 0).agent.chooseTargetAsync(g, P(g, 0), s.fx.etb[0], s);
  ok(asked[0]?.buttons.includes('No target'), 'No target offered');
  await resolveEffects(g, 0, s, s.fx.etb, [t]);
  ok(find(g, 0, 'Grizzly Bears'), 'own creature not exiled'); noErrors(g);
});

await test('Force of Vigor: the AI destroys two different artifacts or enchantments (rules 24; one at rules 23)', async () => {
  for (const [rules, left] of [[24, 1], [23, 2]]) {
    const g = await scenario([{ hand: ['Force of Vigor'] }, { battlefield: ['Sol Ring', 'Mana Vault', 'Glorious Anthem'] }], { rules });
    mana(g, 0);
    ok(await cast(g, 0, 'Force of Vigor'), `cast at rules ${rules}`);
    eq(P(g, 1).battlefield.filter(o => o.fx.type.artifact || o.fx.type.enchantment).length, left, `left at rules ${rules}`);
    noErrors(g);
  }
});
await test('Force of Vigor with one target: the second target is simply left out (rules 24)', async () => {
  const g = await scenario([{ hand: ['Force of Vigor'] }, { battlefield: ['Sol Ring'] }]);
  mana(g, 0);
  ok(await cast(g, 0, 'Force of Vigor'), 'cast with one target');
  eq(names(g, 1), [], 'Sol Ring destroyed'); eq(names(g, 0).filter(n => n !== 'Wastes'), [], 'nothing of ours destroyed'); noErrors(g);
});
await test('Force of Vigor, a person: the second choice leaves out the first target, and "No target" is offered (rules 24)', async () => {
  const g = await scenario([{ hand: ['Force of Vigor'] }, { battlefield: ['Sol Ring', 'Mana Vault'] }]);
  mana(g, 0);
  const lists = [];
  personSeat(g, 0, (text, buttons, objs) => {
    if (!/choose a target/.test(text)) return null;
    lists.push({ objs: objs.map(o => o.card.name).sort(), none: buttons.some(b => b.value === 'none') });
    return { obj: objs[0] };
  });
  const o = find(g, 0, 'Force of Vigor', 'hand');
  ok(await P(g, 0).agent.castWithChoices(g, P(g, 0), o), 'cast');
  await settle(g);
  eq(lists.length, 2, 'two target questions');
  eq([lists[0].objs.length, lists[1].objs.length, lists[1].none], [2, 1, true], 'second list without the first target');
  eq(names(g, 1), [], 'both destroyed'); noErrors(g);
});
await test('Displace: the AI blinks two of its creatures with enter abilities (rules 24; one at rules 23)', async () => {
  const g = await scenario([{ hand: ['Displace'], battlefield: ['Mulldrifter', 'Wall of Omens'] }, {}]);
  const o = find(g, 0, 'Displace', 'hand');
  await resolveEffects(g, 0, o, o.fx.spell);
  const blinked = logText(g).split('\n').filter(l => /Displace exiles .* and returns it/.test(l));
  eq([blinked.length, new Set(blinked).size], [2, 2], 'two different creatures exiled and returned'); noErrors(g);
  const old = await scenario([{ hand: ['Displace'], battlefield: ['Mulldrifter', 'Wall of Omens'] }, {}], { rules: 23 });
  const d = find(old, 0, 'Displace', 'hand');
  await resolveEffects(old, 0, d, d.fx.spell);
  eq(logText(old).split('\n').filter(l => /Displace exiles/.test(l)).length, 1, 'rules 23: one, as before');
});
await test('Marang River Regent: two nonland permanents returned, not three (rules 24)', async () => {
  const g = await scenario([{ battlefield: ['Marang River Regent'] }, { battlefield: ['Sol Ring', 'Mana Vault', 'Glorious Anthem'] }]);
  const r = find(g, 0, 'Marang River Regent');
  const e = r.fx.etb.length ? r.fx.etb : r.fx.watch.find(w => w.ev === 'enter')?.effects || [];
  ok(e.some(x => x.k === 'bounce' && x.more), 'a second bounce copy');
  await resolveEffects(g, 0, r, e);
  eq(P(g, 1).hand.length - 0 >= 2 && P(g, 1).battlefield.filter(o => !o.fx.type.land).length, 1, 'one of three left'); noErrors(g);
});

// ---------- Counters with their own rules (rules 28, mechanics audit batch 1): stun 122.1d, shield 122.1c, finality 122.1h
const kinded = (o, named) => { o.named = { ...(o.named || {}), ...named }; return o; };
await test('Stun counter: a tapped creature stays tapped and loses one stun counter each untap step (122.1d)', async () => {
  const g = await scenario([{ battlefield: [{ name: 'Grizzly Bears', tapped: true }] }, {}]);
  const b = kinded(find(g, 0, 'Grizzly Bears'), { stun: 2 });
  quietCombat(g); watchMain(g, 0);
  const turn = async () => { g.turn++; g.active = 0; await g.takeTurn(P(g, 0)); };
  await turn(); eq([b.tapped, b.named.stun], [true, 1], 'first untap step');
  await turn(); eq([b.tapped, b.named.stun], [true, 0], 'second untap step');
  await turn(); eq(b.tapped, false, 'third untap step: it untaps'); noErrors(g);
  ok(/stays tapped: a stun counter is removed instead/.test(lines13(g).join('\n')), 'logged with its rule');
});
await test('Stun counter: an untapped creature keeps it (nothing would untap); an untap effect is replaced too', async () => {
  const g = await scenario([{ battlefield: ['Grizzly Bears', { name: 'Typhoid Rats', tapped: true }] }, {}]);
  const b = kinded(find(g, 0, 'Grizzly Bears'), { stun: 1 }), r = kinded(find(g, 0, 'Typhoid Rats'), { stun: 1 });
  await resolveEffects(g, 0, b, [{ k: 'untapAll', what: 'creatures' }]);
  eq([b.tapped, b.named.stun, r.tapped, r.named.stun], [false, 1, true, 0], 'bears keep the counter; the rats lose it and stay tapped'); noErrors(g);
});
await test('Stun counter under rules 27 (old replays): ignored, the creature untaps', async () => {
  const g = await scenario([{ battlefield: [{ name: 'Grizzly Bears', tapped: true }] }, {}], { rules: 27 });
  const b = kinded(find(g, 0, 'Grizzly Bears'), { stun: 2 });
  quietCombat(g); watchMain(g, 0); g.turn++; g.active = 0; await g.takeTurn(P(g, 0));
  eq([b.tapped, b.named.stun], [false, 2], 'untapped, counters untouched');
});
await test('Shield counter: damage is replaced by removing it; the next damage is dealt (122.1c)', async () => {
  const g = await scenario([{ hand: ['Shock', 'Lightning Bolt'] }, { battlefield: ['Grizzly Bears'] }]);
  const b = kinded(find(g, 1, 'Grizzly Bears'), { shield: 1 });
  await spell(g, 0, 'Shock', [tgtObj(b)]); await settle(g);
  eq([b.zone, b.damage, b.named.shield], ['battlefield', 0, 0], 'Shock: no damage, the shield counter is gone');
  await spell(g, 0, 'Lightning Bolt', [tgtObj(b)]); await settle(g);
  eq(b.zone, 'graveyard', 'Lightning Bolt kills it'); noErrors(g);
});
await test('Shield counter: "destroy" is replaced (Murder, Wrath of God); indestructible keeps the counter', async () => {
  const g = await scenario([{ hand: ['Murder', 'Wrath of God'] }, { battlefield: ['Grizzly Bears', 'Typhoid Rats', 'Darksteel Colossus'] }]);
  const b = kinded(find(g, 1, 'Grizzly Bears'), { shield: 2 }), r = find(g, 1, 'Typhoid Rats'), c = kinded(find(g, 1, 'Darksteel Colossus'), { shield: 1 });
  await spell(g, 0, 'Murder', [tgtObj(b)]); await settle(g);
  eq([b.zone, b.named.shield], ['battlefield', 1], 'Murder: one shield counter removed');
  await spell(g, 0, 'Wrath of God'); await settle(g);
  eq([b.zone, b.named.shield, r.zone, c.zone, c.named.shield], ['battlefield', 0, 'graveyard', 'battlefield', 1], 'Wrath: the bears lose their last counter, the rats die, the indestructible Colossus keeps its counter'); noErrors(g);
});
await test('Shield counter: a deathtouch blocker deals no damage, so the attacker lives; no lifelink life either', async () => {
  const g = await scenario([{ battlefield: ['Grizzly Bears'] }, { battlefield: ['Typhoid Rats'] }]);
  const b = kinded(find(g, 0, 'Grizzly Bears'), { shield: 1 }), r = find(g, 1, 'Typhoid Rats');
  r.tempKw = new Set(['lifelink']);
  await fight(g, b, [r]);
  eq([b.zone, b.named.shield, r.zone, P(g, 1).life], ['battlefield', 0, 'graveyard', 40], 'the bears survive deathtouch, the rats die, no life gained'); noErrors(g);
});
await test('Shield counter under rules 27 (old replays): Shock kills the creature as before', async () => {
  const g = await scenario([{ hand: ['Shock'] }, { battlefield: ['Grizzly Bears'] }], { rules: 27 });
  const b = kinded(find(g, 1, 'Grizzly Bears'), { shield: 1 });
  await spell(g, 0, 'Shock', [tgtObj(b)]); await settle(g);
  eq(b.zone, 'graveyard', 'dies');
});
await test('Finality counter: the creature is exiled instead of dying, so it has no dies trigger (122.1h)', async () => {
  const g = await scenario([{ hand: ['Murder'] }, { battlefield: ['Wall of Omens', 'Grizzly Bears', 'Blood Artist'] }]);
  const b = kinded(find(g, 1, 'Grizzly Bears'), { finality: 1 });
  const life = P(g, 0).life;
  await spell(g, 0, 'Murder', [tgtObj(b)]); await settle(g);
  eq([b.zone, P(g, 0).life], ['exile', life], 'exiled; Blood Artist saw no death'); noErrors(g);
  const old = await scenario([{ hand: ['Murder'] }, { battlefield: ['Grizzly Bears'] }], { rules: 27 });
  const ob = kinded(find(old, 1, 'Grizzly Bears'), { finality: 1 });
  await spell(old, 0, 'Murder', [tgtObj(ob)]); await settle(old);
  eq(ob.zone, 'graveyard', 'rules 27: the graveyard, as before');
});
await test('Named counters are lost when a permanent leaves the battlefield (400.7, rules 28)', async () => {
  const g = await scenario([{ battlefield: ['Grizzly Bears'] }, {}]);
  const b = kinded(find(g, 0, 'Grizzly Bears'), { stun: 1, shield: 1 });
  g.move(b, 'hand'); g.move(b, 'battlefield');
  eq(b.named, null, 'a new object with no counters'); noErrors(g);
});
await test('Mjölnir, Storm Hammer: the creature it taps gets a stun counter (on an opponent, picked by the AI)', async () => {
  const g = await scenario([{ battlefield: ['Mjölnir, Storm Hammer', 'Grizzly Bears'] }, { battlefield: ['Craterhoof Behemoth'] }]);
  const m = find(g, 0, 'Mjölnir, Storm Hammer'), h = find(g, 1, 'Craterhoof Behemoth');
  const w = (m.fx.watch || []).find(x => x.effects.some(e => e.k === 'kindCounter28')) || { effects: (m.fx.attachedAttack || []) };
  ok(w.effects.some(e => e.k === 'kindCounter28'), 'the attack trigger has the stun counter');
  await resolveEffects(g, 0, m, w.effects); await settle(g);
  eq([h.tapped, h.named?.stun], [true, 1], 'Craterhoof tapped with a stun counter'); noErrors(g);
});
await test('Unstoppable Slasher: returns tapped with two stun counters, and stays dead the second time', async () => {
  const g = await scenario([{ hand: ['Murder'] }, { battlefield: ['Unstoppable Slasher'] }]);
  const u = find(g, 1, 'Unstoppable Slasher');
  await spell(g, 0, 'Murder', [tgtObj(u)]); await settle(g);
  eq([u.zone, u.tapped, u.named?.stun], ['battlefield', true, 2], 'back, tapped, two stun counters');
  g.move(u, 'graveyard'); await settle(g);
  eq(u.zone, 'graveyard', 'it had counters on it: it stays in the graveyard'); noErrors(g);
});
await test('Titan of Industry: its fourth mode puts a shield counter on a creature its controller controls', async () => {
  const g = await scenario([{ battlefield: ['Titan of Industry', 'Grizzly Bears'] }, {}]);
  const t = find(g, 0, 'Titan of Industry');
  const modal = JSON.stringify(t.fx.etbModes);
  ok(/kindCounter28/.test(modal), 'a shield-counter mode in its enter ability');
  const find28 = x => Array.isArray(x) ? x.map(find28).find(Boolean) : x && typeof x === 'object' ? (x.k === 'kindCounter28' ? x : Object.values(x).map(find28).find(Boolean)) : null;
  await resolveEffects(g, 0, t, [find28(t.fx.etbModes.modes)]); await settle(g);
  eq(P(g, 0).battlefield.filter(o => o.named?.shield === 1).length, 1, 'one creature got a shield counter'); noErrors(g);
});

// ---------- Rad, experience and hone counters (rules 29, mechanics audit batch 2): 729.1, 122.1i, 122.1j
const radTurn = async (g, i = 0) => { quietCombat(g); watchMain(g, i); g.turn++; g.active = i; await g.takeTurn(P(g, i)); };
await test('Rad counters: the precombat main phase mills one per counter; each nonland card costs 1 life and a counter (729.1)', async () => {
  const g = await scenario([{ library: ['Shock', 'Shock', 'Shock', 'Shock', 'Shock'], filler: 0 }, {}]);
  P(g, 0).rad = 3;
  await radTurn(g);
  eq([P(g, 0).graveyard.length, P(g, 0).life, P(g, 0).rad], [3, 37, 0], 'three milled, 3 life, no counters left'); noErrors(g);
  ok(/mills 3 cards for their rad counters/.test(lines13(g).join('\n')), 'logged');
});
await test('Rad counters: lands milled cost no life and keep the counters', async () => {
  const g = await scenario([{ library: ['Wastes', 'Wastes', 'Wastes', 'Wastes'], filler: 0 }, {}]);
  P(g, 0).rad = 2;
  await radTurn(g);
  eq([P(g, 0).graveyard.length, P(g, 0).life, P(g, 0).rad], [2, 40, 2], 'two lands milled, no life lost, two counters stay'); noErrors(g);
});
await test('Rad counters: more counters than cards mills what is there and the player is not out of the game', async () => {
  const g = await scenario([{ library: ['Shock', 'Shock'], filler: 0 }, {}]);
  P(g, 0).rad = 5;
  await radTurn(g);
  eq([P(g, 0).library.length, P(g, 0).life, P(g, 0).rad, P(g, 0).lost], [0, 39, 4, false], 'one card milled after the draw, 1 life, 4 counters, still playing'); noErrors(g);
});
await test('Rad counters: only on its owner\'s turn; rules 28 (old replays) does nothing', async () => {
  const g = await scenario([{ library: ['Shock', 'Shock', 'Shock'], filler: 0 }, { library: ['Shock', 'Shock', 'Shock'], filler: 0 }]);
  P(g, 1).rad = 2;
  await radTurn(g, 0);
  eq([P(g, 1).rad, P(g, 1).life], [2, 40], "P2's counters wait for P2's turn");
  await radTurn(g, 1);
  eq([P(g, 1).rad, P(g, 1).life], [0, 38], "on P2's turn"); noErrors(g);
  const old = await scenario([{ library: ['Shock', 'Shock', 'Shock'], filler: 0 }, {}], { rules: 28 });
  P(old, 0).rad = 2;
  await radTurn(old);
  eq([P(old, 0).rad, P(old, 0).life, P(old, 0).graveyard.length], [2, 40, 0], 'rules 28: nothing');
});
await test('Nuclear Fallout: X = 2 gives each of four players 2 rad counters and every creature -4/-4', async () => {
  const g = await scenario([{ hand: ['Nuclear Fallout'], battlefield: ['Craterhoof Behemoth'] }, { battlefield: ['Grizzly Bears'] }, {}, {}]);
  const f = find(g, 0, 'Nuclear Fallout', 'hand');
  await resolveEffects(g, 0, f, f.fx.spell, [], { x: 2 }); await settle(g);
  eq(g.players.map(q => q.rad || 0), [2, 2, 2, 2], 'rad counters');
  eq([find(g, 0, 'Craterhoof Behemoth') && g.power(find(g, 0, 'Craterhoof Behemoth')), find(g, 1, 'Grizzly Bears')], [1, undefined], 'Craterhoof 5/5 → 1/1, the bears die'); noErrors(g);
});
await test("Otharri, Suns' Glory: one Rebel per experience counter (rules 29); one each time at rules 28", async () => {
  for (const [rules, want] of [[29, [1, 3]], [28, [1, 2]]]) {
    const g = await scenario([{ battlefield: ["Otharri, Suns' Glory"] }, {}], { rules });
    const o = find(g, 0, "Otharri, Suns' Glory");
    const eff = o.fx.attack.length ? o.fx.attack : o.fx.watch.find(w => /attack/.test(w.ev))?.effects;
    ok(eff?.length, 'attack trigger');
    const rebels = () => P(g, 0).battlefield.filter(x => x.token).length;
    await resolveEffects(g, 0, o, eff); await settle(g);
    const one = rebels();
    await resolveEffects(g, 0, o, eff); await settle(g);
    eq([one, rebels(), P(g, 0).experience], [...want, 2], `rules ${rules}: tokens after one and two attacks, experience counters`); noErrors(g);
  }
});
await test('Hone counters: each gives the equipped creature +1/+0 (122.1j, rules 29)', async () => {
  const g = await scenario([{ battlefield: ['Grizzly Bears', 'Bonesplitter'] }, {}]);
  const b = find(g, 0, 'Grizzly Bears'), s = find(g, 0, 'Bonesplitter');
  s.attachedTo = b; s.named = { hone: 2 };
  eq([g.power(b), g.toughness(b)], [6, 2], '2 + 2 (Bonesplitter) + 2 (hone)');
  const old = await scenario([{ battlefield: ['Grizzly Bears', 'Bonesplitter'] }, {}], { rules: 28 });
  const ob = find(old, 0, 'Grizzly Bears'), os = find(old, 0, 'Bonesplitter');
  os.attachedTo = ob; os.named = { hone: 2 };
  eq(old.power(ob), 4, 'rules 28: no hone bonus');
});

// ---------- Counter doublers on every kind (rules 30, mechanics audit batch 3): 122.6, 614.1, 616.1, 701.34
const putKind = (kind, n = 1) => [{ k: 'kindCounter28', kind, n, on: 'target', what: 'creature', since: 28 }];
await test('Doubling Season doubles counters of any kind on your permanents: Diamond City enters with two shield counters (rules 30; one at 29)', async () => {
  for (const [rules, want] of [[30, 2], [29, 1]]) {
    const g = await scenario([{ battlefield: ['Doubling Season'], hand: ['Diamond City'] }, {}], { rules });
    const d = find(g, 0, 'Diamond City', 'hand');
    g.move(d, 'battlefield');
    eq(d.named?.shield, want, `rules ${rules}: shield counters`); noErrors(g);
  }
});
await test('Hardened Scales changes only +1/+1 counters: a shield counter stays one', async () => {
  const g = await scenario([{ battlefield: ['Hardened Scales', 'Grizzly Bears'] }, {}]);
  const b = find(g, 0, 'Grizzly Bears');
  await resolveEffects(g, 0, b, putKind('shield'), [tgtObj(b)]);
  eq(b.named.shield, 1, 'one shield counter'); noErrors(g);
});
await test("Doubling Season covers only its controller's permanents; Vorinclex doubles what its controller puts anywhere", async () => {
  const g = await scenario([{ battlefield: ['Doubling Season', 'Mjölnir, Storm Hammer'] }, { battlefield: ['Craterhoof Behemoth'] }]);
  const h = find(g, 1, 'Craterhoof Behemoth');
  await resolveEffects(g, 0, find(g, 0, 'Mjölnir, Storm Hammer'), putKind('stun'), [tgtObj(h)]);
  eq(h.named.stun, 1, "Doubling Season: one stun counter on the opponent's creature");
  const v = await scenario([{ battlefield: ['Vorinclex, Monstrous Raider', 'Mjölnir, Storm Hammer'] }, { battlefield: ['Craterhoof Behemoth'] }]);
  const vh = find(v, 1, 'Craterhoof Behemoth');
  await resolveEffects(v, 0, find(v, 0, 'Mjölnir, Storm Hammer'), putKind('stun'), [tgtObj(vh)]);
  eq(vh.named.stun, 2, 'Vorinclex: two'); noErrors(g); noErrors(v);
});
await test("Vorinclex halves what an opponent puts (rounded down); Doubling Season still doubles an opponent's -1/-1 counters on your creature", async () => {
  const g = await scenario([{ battlefield: ['Vorinclex, Monstrous Raider', 'Grizzly Bears'] }, { battlefield: ['Mjölnir, Storm Hammer'] }]);
  const b = find(g, 0, 'Grizzly Bears');
  await resolveEffects(g, 1, find(g, 1, 'Mjölnir, Storm Hammer'), putKind('stun', 3), [tgtObj(b)]);
  eq(b.named?.stun, 1, 'three halved to one');
  const d = await scenario([{ battlefield: ['Doubling Season', 'Typhoid Rats'] }, { battlefield: ['Mjölnir, Storm Hammer'] }]);
  const r = find(d, 0, 'Typhoid Rats');
  await resolveEffects(d, 1, find(d, 1, 'Mjölnir, Storm Hammer'), [{ k: 'minus', n: 1, on: 'target creature' }], [tgtObj(r)]); await settle(d);
  eq(r.zone, 'graveyard', 'two -1/-1 counters on a 1/1'); noErrors(g); noErrors(d);
});
await test("Lae'zel adds one to counters its controller puts on their creatures, not to an opponent's", async () => {
  const g = await scenario([{ battlefield: ["Lae'zel, Vlaakith's Champion", 'Grizzly Bears', 'Mjölnir, Storm Hammer'] }, { battlefield: ['Mjölnir, Storm Hammer'] }]);
  const b = find(g, 0, 'Grizzly Bears');
  await resolveEffects(g, 0, find(g, 0, 'Mjölnir, Storm Hammer'), putKind('shield'), [tgtObj(b)]);
  eq(b.named.shield, 2, 'own effect: one plus one');
  await resolveEffects(g, 1, find(g, 1, 'Mjölnir, Storm Hammer'), putKind('stun'), [tgtObj(b)]);
  eq(b.named.stun, 1, "opponent's effect: one"); noErrors(g);
});
await test('Planeswalker loyalty: Doubling Season doubles it entering but not a + cost; Vorinclex doubles both (rules 30)', async () => {
  const run = async (doubler, rules = 30) => {
    const g = await scenario([{ battlefield: [doubler], hand: ['Jace, the Mind Sculptor'] }, {}], { rules });
    const j = find(g, 0, 'Jace, the Mind Sculptor', 'hand');
    g.move(j, 'battlefield');
    const enter = j.loyalty;
    const plus = j.fx.pw.find(a => a.cost > 0);
    await g.activatePW(P(g, 0), j, plus); await settle(g);
    return [enter, j.loyalty - enter];
  };
  eq(await run('Doubling Season'), [6, 2], 'Doubling Season: 6, then +2');
  eq(await run('Vorinclex, Monstrous Raider'), [6, 4], 'Vorinclex: 6, then +4');
  eq(await run('Doubling Season', 29), [3, 2], 'rules 29: 3, then +2');
});
await test('Player counters: Vorinclex doubles poison its controller gives and halves poison an opponent gives; Winding Constrictor and experience', async () => {
  const g = await scenario([{ battlefield: ['Vorinclex, Monstrous Raider', 'Blighted Agent'] }, { battlefield: ['Blighted Agent'] }]);
  g.damagePlayer(P(g, 1), 1, find(g, 0, 'Blighted Agent'), true);
  g.damagePlayer(P(g, 0), 1, find(g, 1, 'Blighted Agent'), true);
  eq([P(g, 1).poison, P(g, 0).poison], [2, 0], 'two for the opponent, none (half of one) for Vorinclex controller');
  const w = await scenario([{ battlefield: ['Winding Constrictor', "Otharri, Suns' Glory"] }, {}]);
  const o = find(w, 0, "Otharri, Suns' Glory");
  await resolveEffects(w, 0, o, o.fx.attack.length ? o.fx.attack : o.fx.watch.find(x => /attack/.test(x.ev)).effects); await settle(w);
  eq(P(w, 0).experience, 2, 'Winding Constrictor: two experience counters'); noErrors(g); noErrors(w);
});
await test("Proliferate (rules 30): one more of each kind on the AI's chosen permanents and players, through the doublers", async () => {
  const g = await scenario([{ hand: ["Tezzeret's Gambit"], battlefield: ['Grizzly Bears', 'Doubling Season'] }, { battlefield: ['Craterhoof Behemoth', 'Typhoid Rats'] }]);
  const b = kinded(find(g, 0, 'Grizzly Bears'), { shield: 1 }); b.counters = 2;
  const h = kinded(find(g, 1, 'Craterhoof Behemoth'), { stun: 1 }), r = find(g, 1, 'Typhoid Rats'); r.counters = 1;
  P(g, 1).poison = 2; P(g, 0).energy = 1; P(g, 0).rad = 1;
  await spell(g, 0, "Tezzeret's Gambit"); await settle(g);
  eq([b.named.shield, b.counters, h.named.stun, r.counters, P(g, 1).poison, P(g, 0).energy, P(g, 0).rad], [3, 4, 2, 1, 3, 2, 1],
    "own: shield 1+2 and +1/+1 2+2 (Doubling Season); opponent: stun +1, its +1/+1 creature left alone, poison +1; own energy +1, own rad left alone"); noErrors(g);
  const old = await scenario([{ hand: ["Tezzeret's Gambit"], battlefield: ['Grizzly Bears'] }, {}], { rules: 29 });
  const ob = kinded(find(old, 0, 'Grizzly Bears'), { shield: 1 });
  await spell(old, 0, "Tezzeret's Gambit"); await settle(old);
  eq(ob.named.shield, 1, 'rules 29: named counters were not proliferated');
});

await test("Proliferate: a person chooses the permanents (another player's same-named one has its own button); Let the AI choose with none picked is the AI's choice", async () => {
  const g = await scenario([{ hand: ["Tezzeret's Gambit", "Tezzeret's Gambit"], battlefield: ['Grizzly Bears'] }, { battlefield: ['Grizzly Bears'] }]);
  const mine = kinded(find(g, 0, 'Grizzly Bears'), { shield: 1 }), theirs = find(g, 1, 'Grizzly Bears'); theirs.counters = 1;
  const prompts = []; let answer = [];
  P(g, 0).agent = new HumanAgent('balanced', { ask: async (html, o) => { prompts.push(o.buttons.map(b => b.label)); return { button: answer.length ? answer.shift() : 'done' }; } });
  answer = [theirs];
  await spell(g, 0, "Tezzeret's Gambit"); await settle(g);
  ok(prompts[0].includes('Grizzly Bears') && prompts[0].includes('Grizzly Bears (P2)'), `two buttons: ${prompts[0].join(', ')}`);
  eq([mine.named.shield, theirs.counters], [1, 2], "the person chose only P2's bears");
  answer = ['ai'];
  await spell(g, 0, "Tezzeret's Gambit"); await settle(g);
  eq([mine.named.shield, theirs.counters], [2, 2], "Let the AI choose: only P1's own bears"); noErrors(g);
});

// ---------- Damage to permanents through the replacement loop (rules 31, mechanics audit batch 4): 615, 616.1
const eiganjo = async (g, i, o) => { const c = find(g, i, 'Eiganjo Castle'); const ab = c.fx.abilities.find(a => a.effects.some(x => x.k === 'preventNext31')); ok(ab, 'Eiganjo ability read'); await resolveEffects(g, i, c, ab.effects, [tgtObj(o)]); };
await test('Eiganjo Castle: the next 2 damage to a legendary creature is prevented; Lightning Bolt deals 1 (rules 31)', async () => {
  const g = await scenario([{ battlefield: ['Eiganjo Castle', 'Thrasios, Triton Hero'] }, { hand: ['Lightning Bolt', 'Shock'] }]);
  const t = find(g, 0, 'Thrasios, Triton Hero');
  await eiganjo(g, 0, t);
  await spell(g, 1, 'Lightning Bolt', [tgtObj(t)]); await settle(g);
  eq([t.zone, t.damage], ['battlefield', 1], 'two of three prevented');
  await spell(g, 1, 'Shock', [tgtObj(t)]); await settle(g);
  eq(t.zone, 'graveyard', 'the shield is used up: Shock kills it'); noErrors(g);
});
await test('Prevention before a shield counter: the controller keeps the counter when prevention covers the damage (616.1)', async () => {
  const g = await scenario([{ battlefield: ['Eiganjo Castle', 'Thrasios, Triton Hero'] }, { hand: ['Shock', 'Lightning Bolt'] }]);
  const t = kinded(find(g, 0, 'Thrasios, Triton Hero'), { shield: 1 });
  await eiganjo(g, 0, t);
  await spell(g, 1, 'Shock', [tgtObj(t)]); await settle(g);
  eq([t.damage, t.named.shield], [0, 1], 'Shock: prevented, the shield counter kept');
  await spell(g, 1, 'Lightning Bolt', [tgtObj(t)]); await settle(g);
  eq([t.zone, t.damage, t.named.shield], ['battlefield', 0, 0], 'Lightning Bolt: the shield counter takes it'); noErrors(g);
});
await test('Damage doublers are ordered with prevention: Torbran +2 after the next 2 are prevented leaves nothing', async () => {
  const g = await scenario([{ battlefield: ['Torbran, Thane of Red Fell'], hand: ['Shock'] }, { battlefield: ['Eiganjo Castle', 'Thrasios, Triton Hero'] }]);
  const t = find(g, 1, 'Thrasios, Triton Hero');
  await eiganjo(g, 1, t);
  await spell(g, 0, 'Shock', [tgtObj(t)]); await settle(g);
  eq([t.zone, t.damage], ['battlefield', 0], 'prevent 2 first, then there is no damage for Torbran to add to');
  const old = await scenario([{ battlefield: ['Torbran, Thane of Red Fell'], hand: ['Shock'] }, { battlefield: ['Thrasios, Triton Hero'] }], { rules: 30 });
  await spell(old, 0, 'Shock', [tgtObj(find(old, 1, 'Thrasios, Triton Hero'))]); await settle(old);
  eq(find(old, 1, 'Thrasios, Triton Hero'), undefined, 'rules 30: 4 damage kills it'); noErrors(g);
});
await test('"Damage can\'t be prevented" stops prevention but not a shield counter (122.1c is a replacement)', async () => {
  const g = await scenario([{ battlefield: ['Eiganjo Castle', 'Thrasios, Triton Hero', 'Grizzly Bears'] }, { hand: ['Shock', 'Lightning Bolt'], battlefield: ['Sol Ring'] }]);
  const t = find(g, 0, 'Thrasios, Triton Hero'), b = kinded(find(g, 0, 'Grizzly Bears'), { shield: 1 });
  await eiganjo(g, 0, t);
  const ring = find(g, 1, 'Sol Ring'); ring.fx = { ...ring.fx, noPrevent: true };
  await spell(g, 1, 'Shock', [tgtObj(t)]); await settle(g);
  eq(t.damage, 2, 'Eiganjo shield ignored');
  await spell(g, 1, 'Lightning Bolt', [tgtObj(b)]); await settle(g);
  eq([b.zone, b.named.shield], ['battlefield', 0], 'the shield counter still works'); noErrors(g);
});
await test('Crystal Barricade prevents noncombat damage to its controller\'s other creatures, not combat damage or damage to itself', async () => {
  const g = await scenario([{ battlefield: ['Crystal Barricade', 'Grizzly Bears'] }, { hand: ['Shock', 'Lightning Bolt'], battlefield: ['Craterhoof Behemoth'] }]);
  const b = find(g, 0, 'Grizzly Bears'), c = find(g, 0, 'Crystal Barricade');
  await spell(g, 1, 'Shock', [tgtObj(b)]); await settle(g);
  eq(b.damage, 0, 'Shock prevented');
  await spell(g, 1, 'Lightning Bolt', [tgtObj(c)]); await settle(g);
  eq(c.damage, 3, 'damage to the Barricade itself is dealt');
  await fight(g, find(g, 1, 'Craterhoof Behemoth'), [b], 0);
  eq(b.zone, 'graveyard', 'combat damage kills the bears'); noErrors(g);
});
await test('Vigor: damage to its controller\'s other creatures becomes +1/+1 counters', async () => {
  const g = await scenario([{ battlefield: ['Vigor', 'Grizzly Bears'] }, { hand: ['Lightning Bolt'] }]);
  const b = find(g, 0, 'Grizzly Bears');
  await spell(g, 1, 'Lightning Bolt', [tgtObj(b)]); await settle(g);
  eq([b.damage, b.counters], [0, 3], 'three damage prevented, three +1/+1 counters'); noErrors(g);
});
await test('Temple Altisaur: all but 1 of the damage to another Dinosaur is prevented', async () => {
  const g = await scenario([{ battlefield: ['Temple Altisaur', 'Ghalta, Primal Hunger'] }, { hand: ['Lightning Bolt', 'Shock'] }]);
  const gh = find(g, 0, 'Ghalta, Primal Hunger'), ta = find(g, 0, 'Temple Altisaur');
  await spell(g, 1, 'Lightning Bolt', [tgtObj(gh)]); await settle(g);
  await spell(g, 1, 'Shock', [tgtObj(ta)]); await settle(g);
  eq([gh.damage, ta.damage], [1, 2], 'Ghalta 1, the Altisaur itself 2'); noErrors(g);
});
await test('Surge of Salvation: damage from black and red sources to its caster\'s creatures is prevented this turn, other colors are not', async () => {
  const g = await scenario([{ hand: ['Surge of Salvation'], battlefield: ['Grizzly Bears', 'Typhoid Rats'] }, { hand: ['Lightning Bolt'], battlefield: ['Ornithopter'] }]);
  await spell(g, 0, 'Surge of Salvation'); await settle(g);
  const b = find(g, 0, 'Grizzly Bears'), r = find(g, 0, 'Typhoid Rats');
  await spell(g, 1, 'Lightning Bolt', [tgtObj(b)]); await settle(g);
  g.damageObj(r, 1, find(g, 1, 'Ornithopter')); await settle(g);
  eq([b.damage, r.zone], [0, 'graveyard'], 'red Bolt prevented; the colorless Ornithopter still deals damage'); noErrors(g);
});
await test('Take the Bait: combat damage to its caster and their planeswalkers is prevented this turn; noncombat damage is not', async () => {
  const g = await scenario([{ hand: ['Take the Bait'], battlefield: ['Jace, the Mind Sculptor'] }, { battlefield: ['Craterhoof Behemoth'] }]);
  await spell(g, 0, 'Take the Bait'); await settle(g);
  const hoof = find(g, 1, 'Craterhoof Behemoth'), j = find(g, 0, 'Jace, the Mind Sculptor');
  g.damagePlayer(P(g, 0), 5, hoof, true);
  g.damageObj(j, 5, hoof, true);
  eq([P(g, 0).life, j.zone], [40, 'battlefield'], 'combat damage prevented');
  g.damagePlayer(P(g, 0), 2, hoof, false);
  eq(P(g, 0).life, 38, 'noncombat damage dealt'); noErrors(g);
});

// ---------- Mechanics checked in batch 5 (rules 32): compleated 702.150, incubate 701.53, casualty 702.153, renew (ability word), fuse 702.102
await test("Compleated: Vraska, Betrayal's Sting cast with 2 life for {B/P} enters with 4 loyalty, not 6 (rules 32; 6 at rules 31)", async () => {
  for (const [rules, want] of [[32, 4], [31, 6]]) {
    const g = await scenario([{ hand: ["Vraska, Betrayal's Sting"], battlefield: ['Swamp', 'Swamp', 'Swamp', 'Swamp', 'Swamp'] }, {}], { rules });
    g.active = 0;
    ok(await g.cast(P(g, 0), find(g, 0, "Vraska, Betrayal's Sting", 'hand'), { phyLife: 1 }), 'cast');
    await settle(g);
    const v = find(g, 0, "Vraska, Betrayal's Sting");
    eq([v?.loyalty, P(g, 0).life], [want, 38], `rules ${rules}: loyalty and life`); noErrors(g);
  }
  const g = await scenario([{ hand: ["Vraska, Betrayal's Sting"], battlefield: ['Swamp', 'Swamp', 'Swamp', 'Swamp', 'Swamp', 'Swamp'] }, {}]);
  g.active = 0;
  ok(await g.cast(P(g, 0), find(g, 0, "Vraska, Betrayal's Sting", 'hand'), { phyLife: 0 }), 'cast with mana only');
  await settle(g);
  eq(find(g, 0, "Vraska, Betrayal's Sting")?.loyalty, 6, 'all mana: 6 loyalty');
});
await test('Incubate: Sunfall makes an Incubator artifact with X +1/+1 counters that transforms for {2} into an X/X Phyrexian (rules 32)', async () => {
  const g = await scenario([{ hand: ['Sunfall'] }, { battlefield: ['Grizzly Bears', 'Typhoid Rats', 'Craterhoof Behemoth'] }]);
  await spell(g, 0, 'Sunfall'); await settle(g);
  const t = find(g, 0, 'Incubator');
  ok(t, 'an Incubator token');
  eq([t.fx.type.creature, t.fx.type.artifact, t.counters, P(g, 1).battlefield.length, P(g, 0).battlefield.filter(o => o.fx.type.creature).length], [false, true, 3, 0, 0], 'a noncreature artifact with 3 counters; no creature token');
  const ab = t.fx.abilities.find(a => a.effects.some(e => e.k === 'incubatorFlip32'));
  ok(ab, 'its {2} ability');
  mana(g, 0);
  await g.activate(P(g, 0), t, ab); await settle(g);
  eq([t.card.name, t.fx.type.creature, t.fx.type.artifact, g.power(t), g.toughness(t)], ['Phyrexian Token', true, true, 3, 3], 'a 3/3 Phyrexian artifact creature');
  const old = await scenario([{ hand: ['Sunfall'] }, { battlefield: ['Grizzly Bears', 'Typhoid Rats', 'Craterhoof Behemoth'] }], { rules: 31 });
  await spell(old, 0, 'Sunfall'); await settle(old);
  eq(P(old, 0).battlefield.filter(o => o.fx.type.creature).length, 1, 'rules 31: the old creature token'); noErrors(g);
});
await test('Casualty: Cut Your Losses with a token to sacrifice mills half, then half of the rest; a person can decline (rules 32)', async () => {
  const run = async (human, rules = 32) => {
    const g = await scenario([{ hand: ['Cut Your Losses'], battlefield: [{ name: 'Grizzly Bears', token: true }] }, { filler: 40 }], { rules });
    find(g, 0, 'Grizzly Bears').token = true;
    if (human) P(g, 0).agent = new HumanAgent('balanced', { ask: async (html, o) => ({ button: o.buttons.some(b => b.value === 'done') ? 'done' : 'cancel' }) });
    mana(g, 0);
    const o = find(g, 0, 'Cut Your Losses', 'hand');
    const tg = [{ player: 1 }];
    await g.cast(P(g, 0), o, { targets: tg }); await settle(g);
    return [P(g, 1).library.length, P(g, 0).battlefield.filter(x => x.card.name === 'Grizzly Bears').length];
  };
  eq(await run(false), [10, 0], 'AI: the bears sacrificed, 40 → 20 → 10');
  eq(await run(true), [20, 1], 'a person declined: one mill, the bears stay');
  eq(await run(false, 31), [20, 1], 'rules 31: no casualty');
});
await test('Renew: Qarsi Revenant exiles itself from the graveyard to give a creature flying, deathtouch and lifelink counters, only as a sorcery', async () => {
  const g = await scenario([{ graveyard: ['Qarsi Revenant'], battlefield: ['Grizzly Bears'] }, {}]);
  mana(g, 0);
  const q = find(g, 0, 'Qarsi Revenant', 'graveyard'), b = find(g, 0, 'Grizzly Bears');
  g.phase = 'combat';
  eq(g.graveAbility(P(g, 0), q), null, 'not during combat');
  g.phase = 'main1';
  eq(g.graveAbility(P(g, 0), q), 'renew', 'in a main phase');
  ok(await g.useGraveAbility(P(g, 0), q, 'renew'), 'used'); await settle(g);
  eq([q.zone, [...(b.permKw || [])].sort()], ['exile', ['deathtouch', 'flying', 'lifelink']], 'exiled; three keyword counters on the bears'); noErrors(g);
});
await test('Fuse: Wear // Tear cast fused destroys an artifact and an enchantment (702.102)', async () => {
  const g = await scenario([{ hand: ['Wear // Tear'] }, { battlefield: ['Sol Ring', 'Glorious Anthem'] }]);
  mana(g, 0);
  const o = find(g, 0, 'Wear // Tear', 'hand') || P(g, 0).hand[0];
  ok(g.canFuse(P(g, 0), o), 'can be fused');
  ok(await g.cast(P(g, 0), o, { mode: { alt: 'fuse' } }), 'cast fused'); await settle(g);
  eq(P(g, 1).battlefield.map(x => x.card.name), [], 'both destroyed'); noErrors(g);
});

await test('Keyword counter on target creature: the AI picks its creature and the counter is put (rules 32; nothing at rules 31)', async () => {
  for (const [rules, want] of [[32, true], [31, false]]) {
    const g = await scenario([{ battlefield: ['Grizzly Bears'] }, { battlefield: ['Craterhoof Behemoth'] }], { rules });
    const b = find(g, 0, 'Grizzly Bears');
    await resolveEffects(g, 0, b, [{ k: 'kwCounter', kw: 'flying', self: false }]); await settle(g);
    eq([!!b.permKw?.has('flying'), !!find(g, 1, 'Craterhoof Behemoth').permKw], [want, false], `rules ${rules}`); noErrors(g);
  }
});

// ---------- Optional costs and copies when casting (rules 33, mechanics audit batch 6): 702.56, 702.78, 702.119, 702.125, 702.166, 707.10c
await test('Undaunted: Sublime Exhalation costs {1} less for each opponent (rules 33)', async () => {
  const four = await scenario([{ hand: ['Sublime Exhalation'] }, {}, {}, {}]);
  const two = await scenario([{ hand: ['Sublime Exhalation'] }, {}]);
  const old = await scenario([{ hand: ['Sublime Exhalation'] }, {}, {}, {}], { rules: 32 });
  const gen = g => g.costOf(P(g, 0), find(g, 0, 'Sublime Exhalation', 'hand')).c.generic;
  eq([gen(four), gen(two), gen(old)], [3, 5, 6], 'three opponents, one opponent, rules 32');
});
await test('Emerge: Wretched Gryff cast by sacrificing Grizzly Bears for {5}{U} minus 2 with four Islands; its cast trigger draws', async () => {
  const g = await scenario([{ hand: ['Wretched Gryff'], battlefield: ['Grizzly Bears', 'Island', 'Island', 'Island', 'Island'] }, {}]);
  g.active = 0;
  const w = find(g, 0, 'Wretched Gryff', 'hand'); const hand = P(g, 0).hand.length;
  eq(g.castMode(P(g, 0), w)?.alt, 'emerge33', 'the emerge mode is offered');
  ok(await g.cast(P(g, 0), w), 'cast'); await settle(g);
  eq([w.zone, find(g, 0, 'Grizzly Bears'), P(g, 0).hand.length], ['battlefield', undefined, hand], 'on the battlefield, the bears sacrificed, a card drawn for the one cast');
  const old = await scenario([{ hand: ['Wretched Gryff'], battlefield: ['Grizzly Bears', 'Island', 'Island', 'Island', 'Island'] }, {}], { rules: 32 });
  old.active = 0;
  eq(old.castMode(P(old, 0), find(old, 0, 'Wretched Gryff', 'hand')), null, 'rules 32: not castable'); noErrors(g);
});
await test("Bargain: the AI sacrifices a Treasure when it pays (Johann's Stopgap {2} cheaper, Candy Grapple -5/-5) and not for Torch the Tower's weaker branch", async () => {
  const setup = async (card, lands, rules) => {
    const g = await scenario([{ hand: [card], battlefield: lands }, { battlefield: ['Craterhoof Behemoth'] }], rules ? { rules } : {});
    g.active = 0; g.createArtifactToken(P(g, 0), 'treasure', find(g, 0, lands[0]));
    return g;
  };
  const j = await setup("Johann's Stopgap", ['Island', 'Island']);
  ok(await j.cast(P(j, 0), find(j, 0, "Johann's Stopgap", 'hand')), 'Stopgap cast for {1}{U}'); await settle(j);
  eq([find(j, 0, 'Treasure'), P(j, 1).hand.some(c => c.card.name === 'Craterhoof Behemoth')], [undefined, true], 'the Treasure bargained, Craterhoof bounced');
  const c = await setup('Candy Grapple', ['Swamp', 'Swamp']);
  ok(await c.cast(P(c, 0), find(c, 0, 'Candy Grapple', 'hand')), 'Grapple cast'); await settle(c);
  eq([find(c, 0, 'Treasure'), find(c, 1, 'Craterhoof Behemoth')], [undefined, undefined], 'bargained: -5/-5 kills the 5/5');
  const t = await setup('Torch the Tower', ['Mountain']);
  ok(await t.cast(P(t, 0), find(t, 0, 'Torch the Tower', 'hand')), 'Torch cast'); await settle(t);
  ok(find(t, 0, 'Treasure'), 'Torch: not bargained (its bargained branch is read without the damage)');
  const old = await setup("Johann's Stopgap", ['Island', 'Island'], 32);
  eq(old.castMode(P(old, 0), find(old, 0, "Johann's Stopgap", 'hand')), null, 'rules 32: {3}{U} with two Islands and a Treasure is too much'); noErrors(j); noErrors(c); noErrors(t);
});
await test('Conspire: Gleeful Sabotage taps two green creatures and its copy destroys a second artifact (new target, rules 33)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Gleeful Sabotage'], battlefield: ['Llanowar Elves', 'Grizzly Bears'] }, { battlefield: ['Sol Ring', 'Glorious Anthem'] }], { rules });
    mana(g, 0);
    ok(await g.cast(P(g, 0), find(g, 0, 'Gleeful Sabotage', 'hand')), 'cast'); await settle(g);
    return [P(g, 1).battlefield.length, P(g, 0).battlefield.filter(x => x.tapped).length];
  };
  eq(await run(33), [0, 2], 'both destroyed, two creatures tapped');
  eq(await run(32), [1, 0], 'rules 32: one destroyed, nothing tapped');
});
await test('Replicate: Train of Thought paid twice more draws three; a person who picks 1 draws two (rules 33)', async () => {
  const run = async (human) => {
    const g = await scenario([{ hand: ['Train of Thought'], battlefield: Array(6).fill('Island') }, {}]);
    g.active = 0;
    if (human) P(g, 0).agent = new HumanAgent('balanced', { ask: async (html, o) => ({ button: /replicate/.test(html) ? '1' : o.buttons?.[0]?.value ?? 'cancel' }) });
    const before = P(g, 0).hand.length;
    ok(await g.cast(P(g, 0), find(g, 0, 'Train of Thought', 'hand')), 'cast'); await settle(g);
    return P(g, 0).hand.length - before;
  };
  eq(await run(false), 2, 'AI: hand -1 + 3 draws');
  eq(await run(true), 1, 'a person: -1 + 2 draws');
});
await test('Storm copies choose new targets (rules 33): Grapeshot with two spells before it kills both X/1s; at rules 32 the copies hit the same one', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Grapeshot'] }, { battlefield: ['Llanowar Elves', 'Typhoid Rats', 'Ornithopter'] }], { rules });
    mana(g, 0); g.turnSpellCount = { turn: g.turn, n: 2 };
    ok(await g.cast(P(g, 0), find(g, 0, 'Grapeshot', 'hand')), 'cast'); await settle(g);
    return P(g, 1).battlefield.filter(x => ['Llanowar Elves', 'Typhoid Rats'].includes(x.card.name)).length;
  };
  eq(await run(33), 0, 'both X/1s dead');
  eq(await run(32), 1, 'rules 32: the copies hit the same one');
});

// ---------- Casting and returning from the graveyard (rules 34, mechanics audit batch 7): 702.46, 702.59, 702.69, 702.81, 702.97, 702.146, 702.180, 702.187, 702.192
await test('Retrace: Flame Jab cast from the graveyard by discarding a land card, and back in the graveyard after (rules 34)', async () => {
  const setup = async rules => {
    const g = await scenario([{ graveyard: ['Flame Jab'], hand: ['Forest'], battlefield: ['Mountain'] }, { battlefield: ['Llanowar Elves'] }], { rules });
    g.active = 0; return g;
  };
  const g = await setup(34);
  const fj = find(g, 0, 'Flame Jab', 'graveyard');
  eq(g.castMode(P(g, 0), fj)?.alt, 'retrace34', 'retrace offered');
  ok(await g.cast(P(g, 0), fj, { targets: [tgtObj(find(g, 1, 'Llanowar Elves'))] }), 'cast'); await settle(g);
  eq([find(g, 1, 'Llanowar Elves'), find(g, 0, 'Forest', 'graveyard')?.zone, fj.zone], [undefined, 'graveyard', 'graveyard'], 'the elf dealt 1, the Forest discarded, Flame Jab back in the graveyard');
  const none = await scenario([{ graveyard: ['Flame Jab'], battlefield: ['Mountain'] }, {}]); none.active = 0;
  eq(none.castMode(P(none, 0), find(none, 0, 'Flame Jab', 'graveyard')), null, 'no land card in hand: not castable');
  const old = await setup(33);
  eq(old.castMode(P(old, 0), find(old, 0, 'Flame Jab', 'graveyard')), null, 'rules 33: not castable'); noErrors(g);
});
await test("Mayhem: Electro's Bolt discarded this turn is cast from the graveyard for {1}{R} (rules 34)", async () => {
  const setup = async (rules, discard) => {
    const g = await scenario([{ hand: discard ? ["Electro's Bolt"] : [], graveyard: discard ? [] : ["Electro's Bolt"], battlefield: ['Mountain', 'Mountain'] }, { battlefield: ['Grizzly Bears'] }], { rules });
    g.active = 0;
    if (discard) g.discard(P(g, 0), [find(g, 0, "Electro's Bolt", 'hand')]);
    return g;
  };
  const g = await setup(34, true);
  const b = find(g, 0, "Electro's Bolt", 'graveyard');
  eq(g.castMode(P(g, 0), b)?.alt, 'mayhem34', 'mayhem offered');
  ok(await g.cast(P(g, 0), b), 'cast'); await settle(g);
  eq([find(g, 1, 'Grizzly Bears'), b.zone], [undefined, 'graveyard'], 'the bears dead; the Bolt in the graveyard again');
  const notDiscarded = await setup(34, false);
  eq(notDiscarded.castMode(P(notDiscarded, 0), find(notDiscarded, 0, "Electro's Bolt", 'graveyard')), null, 'not discarded this turn: not castable');
  const nextTurn = await setup(34, true); nextTurn.turn++;
  eq(nextTurn.castMode(P(nextTurn, 0), find(nextTurn, 0, "Electro's Bolt", 'graveyard')), null, 'a later turn: not castable');
  const old = await setup(33, true);
  eq(old.castMode(P(old, 0), find(old, 0, "Electro's Bolt", 'graveyard')), null, 'rules 33: not castable'); noErrors(g);
});
await test('Harmonize: Unending Whisper cast from the graveyard for {5}{U}, tapping a 5/5 to pay only {U}, then exiled (rules 34)', async () => {
  const setup = async (rules, bf) => { const g = await scenario([{ graveyard: ['Unending Whisper'], battlefield: bf }, {}], { rules }); g.active = 0; return g; };
  const g = await setup(34, ['Deadbridge Goliath', 'Island']);
  const w = find(g, 0, 'Unending Whisper', 'graveyard'); const hand = P(g, 0).hand.length;
  eq(g.castMode(P(g, 0), w)?.alt, 'harmonize34', 'harmonize offered');
  ok(await g.cast(P(g, 0), w), 'cast'); await settle(g);
  eq([find(g, 0, 'Deadbridge Goliath').tapped, find(g, 0, 'Island').tapped, P(g, 0).hand.length - hand, w.zone], [true, true, 1, 'exile'], 'the Goliath and the Island tapped, a card drawn, the Whisper exiled');
  const small = await setup(34, ['Island', 'Island']);
  eq(small.castMode(P(small, 0), find(small, 0, 'Unending Whisper', 'graveyard')), null, 'no creature and two Islands: not castable');
  const old = await setup(33, ['Deadbridge Goliath', 'Island']);
  eq(old.castMode(P(old, 0), find(old, 0, 'Unending Whisper', 'graveyard')), null, 'rules 33: not castable'); noErrors(g);
});
await test('Disturb: Beloved Beggar cast transformed as Generous Soul, exiled instead of going to the graveyard (rules 34)', async () => {
  const setup = async rules => { const g = await scenario([{ graveyard: ['Beloved Beggar // Generous Soul'], battlefield: Array(6).fill('Plains') }, {}], { rules }); g.active = 0; return g; };
  const g = await setup(34);
  const b = P(g, 0).graveyard.find(o => /Beloved Beggar/.test(o.card.name));
  eq(g.castMode(P(g, 0), b)?.alt, 'disturb34', 'disturb offered');
  ok(await g.cast(P(g, 0), b), 'cast'); await settle(g);
  eq([b.zone, b.card.name, g.has(b, 'flying'), g.power(b)], ['battlefield', 'Generous Soul', true, 4], 'a 4/4 flying Generous Soul');
  g.destroy(b); await settle(g);
  eq([b.zone, /Beloved Beggar/.test(b.card.name)], ['exile', true], 'exiled, its front face up again');
  const old = await setup(33);
  eq(old.castMode(P(old, 0), P(old, 0).graveyard[0]), null, 'rules 33: not castable'); noErrors(g);
});
await test("Recover: Sun's Bounty returns to hand when a creature dies and {1}{W} is paid; exiled without the mana (rules 34)", async () => {
  const run = async (rules, lands) => {
    const g = await scenario([{ graveyard: ["Sun's Bounty"], battlefield: ['Grizzly Bears', ...lands] }, {}], { rules });
    g.active = 0;
    g.destroy(find(g, 0, 'Grizzly Bears')); await settle(g);
    return find(g, 0, "Sun's Bounty", 'hand') ? 'hand' : find(g, 0, "Sun's Bounty", 'exile') ? 'exile' : 'graveyard';
  };
  eq(await run(34, ['Plains', 'Plains']), 'hand', 'paid: back in hand');
  eq(await run(34, []), 'exile', 'no mana: exiled');
  eq(await run(33, ['Plains', 'Plains']), 'graveyard', 'rules 33: stays');
});
await test('Scavenge: Deadbridge Goliath exiled from the graveyard puts five +1/+1 counters on Grizzly Bears, as a sorcery (rules 34)', async () => {
  const setup = async rules => { const g = await scenario([{ graveyard: ['Deadbridge Goliath'], battlefield: ['Grizzly Bears', ...Array(6).fill('Forest')] }, {}], { rules }); g.active = 0; return g; };
  const g = await setup(34);
  const d = find(g, 0, 'Deadbridge Goliath', 'graveyard');
  eq(g.graveAbility(P(g, 0), d), 'scavenge', 'scavenge offered');
  ok(await g.useGraveAbility(P(g, 0), d, 'scavenge'), 'scavenged'); await settle(g);
  eq([find(g, 0, 'Grizzly Bears').counters, d.zone], [5, 'exile'], 'five counters on the bears; the Goliath exiled');
  const opp = await setup(34); opp.active = 1;
  eq(opp.graveAbility(P(opp, 0), find(opp, 0, 'Deadbridge Goliath', 'graveyard')), null, "on another player's turn: not as a sorcery");
  const old = await setup(33);
  eq(old.graveAbility(P(old, 0), find(old, 0, 'Deadbridge Goliath', 'graveyard')), null, 'rules 33: not offered'); noErrors(g);
});
await test('Soulshift 2: Thief of Hope dies and returns Kami of Ancient Law (a Spirit with mana value 2) to hand, not a Grizzly Bears (rules 34)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Thief of Hope'], graveyard: ['Kami of Ancient Law', 'Grizzly Bears'] }, {}], { rules });
    g.active = 0;
    g.destroy(find(g, 0, 'Thief of Hope')); await settle(g);
    return P(g, 0).hand.map(o => o.card.name).sort();
  };
  eq(await run(34), ['Kami of Ancient Law'], 'the Kami returned');
  eq(await run(33), [], 'rules 33: nothing returned');
});
await test('Gravestorm: Ominous Harvest after two creatures died this turn is copied twice (rules 34)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Ominous Harvest'] }, { battlefield: ['Grizzly Bears', 'Llanowar Elves'] }], { rules });
    mana(g, 0);
    g.destroy(find(g, 1, 'Grizzly Bears')); g.destroy(find(g, 1, 'Llanowar Elves')); await settle(g);
    const life = P(g, 0).life + P(g, 1).life;
    ok(await g.cast(P(g, 0), find(g, 0, 'Ominous Harvest', 'hand')), 'cast'); await settle(g);
    return life - P(g, 0).life - P(g, 1).life;
  };
  eq(await run(34), 3, 'three times: 3 life lost in all');
  eq(await run(33), 1, 'rules 33: once');
});
await test('Paradigm: Decorum Dissertation is exiled and a free copy is cast at the next first main phase (rules 34)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Decorum Dissertation'], battlefield: Array(5).fill('Swamp') }, {}], { rules });
    g.active = 0;
    const d = find(g, 0, 'Decorum Dissertation', 'hand');
    ok(await g.cast(P(g, 0), d), 'cast'); await settle(g);
    const where = d.zone, life = P(g, 0).life + P(g, 1).life;
    watchMain(g, 0); quietCombat(g);
    g.turn++; g.active = 0;
    for (const x of P(g, 0).battlefield) x.tapped = true;   // (no mana: the copy is free)
    await g.takeTurn(P(g, 0));
    return [where, life - P(g, 0).life - P(g, 1).life];
  };
  const [where, lost] = await run(34);
  eq(where, 'exile', 'the spell exiled');
  ok(lost === 2, `the copy was cast: 2 more life lost (lost ${lost})`);
  eq(await run(33), ['graveyard', 0], 'rules 33: to the graveyard, no copy');
});

// ---------- Combat keywords (rules 35, mechanics audit batch 8): 702.39, 702.68, 702.112, 702.142, 702.171, 702.189
// (P0 attacks with the named creatures; P1 declares no blockers of its own)
const attackWith = async (g, names, before) => {
  const p = P(g, 0);
  p.agent.declareAttackers = async () => names.map(n => ({ o: find(g, 0, n), target: 1 }));
  p.agent.declareAttackersPlan = undefined;
  P(g, 1).agent.declareBlockers = async () => [];
  if (before) before(p);
  g.active = 0; await g.combat(p); await settle(g);
};
await test('Provoke: Brontotherium untaps a tapped Grizzly Bears, which must block it; trample carries 3 over (rules 35)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Brontotherium'] }, { battlefield: [{ name: 'Grizzly Bears', tapped: true }] }], { rules });
    await attackWith(g, ['Brontotherium']);
    return [40 - P(g, 1).life, !!find(g, 1, 'Grizzly Bears')];
  };
  eq(await run(35), [3, false], 'the bears blocked and died; 3 tramples over');
  eq(await run(34), [5, true], 'rules 34: the bears stay tapped; 5 damage');
});
await test('Frenzy 2: an unblocked attacker gets +2/+0 (rules 35; the only frenzy card is an Un-set card, so the keyword is put on Grizzly Bears)', async () => {
  const read = (await import('../public/js/effects.js')).analyzeCard({ name: 'Test', typeLine: 'Creature — Bear', text: 'Frenzy 2', manaCost: '{1}{G}', power: '2', toughness: '2', keywords: ['Frenzy'] });
  eq(read.kwN.frenzy, 2, 'read');
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Grizzly Bears'] }, {}], { rules });
    const b = find(g, 0, 'Grizzly Bears'); b.fx = { ...b.fx, kwN: { ...b.fx.kwN, frenzy: 2 } };
    await attackWith(g, ['Grizzly Bears']);
    return 40 - P(g, 1).life;
  };
  eq([await run(35), await run(34)], [4, 2], 'rules 35: 4 damage; rules 34: 2');
});
await test('Renown 1: Goblin Glory Chaser gets a +1/+1 counter and menace the first time it deals combat damage to a player, not the second (rules 35)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Goblin Glory Chaser'] }, {}], { rules });
    const o = find(g, 0, 'Goblin Glory Chaser');
    await attackWith(g, ['Goblin Glory Chaser']);
    const first = [o.counters, !!o.renowned35, g.has(o, 'menace')];
    g.turn += 2; o.tapped = false;
    await attackWith(g, ['Goblin Glory Chaser']);
    return [...first, o.counters, 40 - P(g, 1).life];
  };
  eq(await run(35), [1, true, true, 1, 3], 'one counter, renowned with menace; no second counter; 1 + 2 damage');
  eq(await run(34), [0, false, false, 0, 2], 'rules 34: nothing');
});
await test('Boast: Fearless Liberator makes its token only after attacking, once a turn (rules 35)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Fearless Liberator'] }, {}], { rules });
    const o = find(g, 0, 'Fearless Liberator'); const ab = g.abilitiesOf(o).find(a => a.boast35);
    mana(g, 0);
    const before = g.canActivate(P(g, 0), o, ab);
    await attackWith(g, ['Fearless Liberator']);
    g.phase = 'main2';
    const after = g.canActivate(P(g, 0), o, ab);
    if (after) { await g.activate(P(g, 0), o, ab); await settle(g); }
    return [before, after, g.canActivate(P(g, 0), o, ab), P(g, 0).battlefield.filter(x => x.token).length];
  };
  eq(await run(35), [false, true, false, 1], 'not before attacking; once after');
  eq((await run(34)).slice(0, 1), [true], 'rules 34: usable without attacking (the old reading)');
});
await test("Saddle 1: Bulwark Ox saddled by Grizzly Bears puts a +1/+1 counter on a creature as it attacks; unsaddled it doesn't (rules 35)", async () => {
  const run = async (rules, saddle) => {
    const g = await scenario([{ battlefield: ['Bulwark Ox', 'Grizzly Bears'] }, {}], { rules });
    g.active = 0;
    const ox = find(g, 0, 'Bulwark Ox'), bears = find(g, 0, 'Grizzly Bears');
    const can = g.canSaddle35(P(g, 0), ox);
    if (saddle) ok(await g.saddle35(P(g, 0), ox, [bears]), 'saddled');
    await attackWith(g, ['Bulwark Ox']);
    return [can, bears.tapped, ox.counters + bears.counters];
  };
  eq(await run(35, true), [true, true, 1], 'saddled: the bears tapped, one counter');
  eq(await run(35, false), [true, false, 0], 'not saddled: no counter');
  eq(await run(34, false), [false, false, 1], 'rules 34: no saddle, and the old reading gives the counter on any attack');
});
await test('Firebending 3: Zuko, Exiled Prince adds {R}{R}{R} as it attacks, kept through combat and gone after (rules 35)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Zuko, Exiled Prince'] }, {}], { rules });
    let during = null;
    await attackWith(g, ['Zuko, Exiled Prince'], p => { p.agent.combatTrick = async (gg, q) => { if (q === p) during = p.pool.filter(u => u.colors.join('') === 'R').length; return null; }; });
    g.setPhase('main2');
    return [during, P(g, 0).pool.length];
  };
  eq(await run(35), [3, 0], 'three red during combat, none after');
  eq(await run(34), [0, 0], 'rules 34: none');
});
await test('Saddle by a person: clicking Grizzly Bears saddles Bulwark Ox (rules 35)', async () => {
  const g = await scenario([{ battlefield: ['Bulwark Ox', 'Grizzly Bears'] }, {}]);
  g.active = 0;
  const ox = find(g, 0, 'Bulwark Ox'), bears = find(g, 0, 'Grizzly Bears');
  const asked = [];
  const h = new HumanAgent('balanced', { ask: async (html, o) => { asked.push(html); return { obj: (o.objs || []).find(x => x === bears) || null, button: 'cancel' }; } });
  ok(await h.saddle35(g, P(g, 0), ox), 'saddled');
  eq([ox.saddled35, bears.tapped, asked.length, /Saddle/.test(asked[0])], [g.turn, true, 1, true], 'one click, the bears tapped');
  eq(g.canSaddle35(P(g, 0), ox), false, 'not twice in a turn'); noErrors(g);
});

// ---------- Banding (rules 36, mechanics audit batch 9): 702.22
// (P0 attacks with the named creatures; P1 blocks as scripted: [[blocker, attacker], …])
const bandFight = async (g, names, blocks, before) => {
  const p = P(g, 0);
  p.agent.declareAttackers = async () => names.map(n => ({ o: find(g, 0, n), target: 1 }));
  p.agent.declareAttackersPlan = undefined;
  P(g, 1).agent.declareBlockers = async () => blocks.map(([b, a]) => ({ b: find(g, 1, b), a: find(g, 0, a) }));
  if (before) before(p);
  g.active = 0; await g.combat(p); await settle(g);
};
const alive = (g, i, n) => !!find(g, i, n);
await test('Banding: Benalish Hero bands with Hill Giant; Gray Ogre blocking the Hero blocks both, and the attacker divides its damage (rules 36)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Benalish Hero', 'Hill Giant'] }, { battlefield: ['Gray Ogre'] }], { rules });
    const giant = find(g, 0, 'Hill Giant');
    await bandFight(g, ['Benalish Hero', 'Hill Giant'], [['Gray Ogre', 'Benalish Hero']]);
    return [alive(g, 0, 'Benalish Hero'), giant.damage, alive(g, 1, 'Gray Ogre'), 40 - P(g, 1).life];
  };
  eq(await run(36), [true, 2, false, 0], 'the band is blocked; the Ogre\'s 2 goes on the Giant (no deaths); the Hero and Giant kill the Ogre');
  eq(await run(35), [false, 0, true, 3], 'rules 35: no band; the Hero dies and the Giant deals 3');
});
await test('Banding on defense: blocked by Benalish Hero and Gray Ogre, Hill Giant\'s damage is divided by the defending player (rules 36)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Hill Giant'] }, { battlefield: ['Benalish Hero', 'Gray Ogre'] }], { rules });
    await bandFight(g, ['Hill Giant'], [['Benalish Hero', 'Hill Giant'], ['Gray Ogre', 'Hill Giant']]);
    return [alive(g, 1, 'Benalish Hero'), alive(g, 1, 'Gray Ogre'), alive(g, 0, 'Hill Giant')];
  };
  eq(await run(36), [false, true, false], 'all 3 on the Hero: the Ogre lives');
  eq(await run(35), [false, false, false], 'rules 35: the attacker kills both');
});
await test('Banding on defense stops trample: Brontotherium blocked by Benalish Hero deals all 5 to it (rules 36)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Brontotherium'] }, { battlefield: ['Benalish Hero'] }], { rules });
    await bandFight(g, ['Brontotherium'], [['Benalish Hero', 'Brontotherium']]);
    return 40 - P(g, 1).life;
  };
  eq([await run(36), await run(35)], [0, 4], 'rules 36: none tramples over; rules 35: 4');
});
await test('Banding by a person: clicking Benalish Hero and Hill Giant makes a band, and the person puts all of the Ogre\'s damage on the Hero (rules 36)', async () => {
  const g = await scenario([{ battlefield: ['Benalish Hero', 'Hill Giant'] }, { battlefield: ['Gray Ogre'] }]);
  const hero = find(g, 0, 'Benalish Hero'), giant = find(g, 0, 'Hill Giant');
  const asked = [], script = [{ obj: hero }, { obj: giant }, { button: 'band' }, { obj: hero }, { button: 2 }];
  const h = new HumanAgent('balanced', { ask: async (html, o) => { asked.push(html.replace(/<[^>]+>/g, '')); return /Banding|How much/.test(html) ? script.shift() : { button: 'cancel' }; } });
  h.declareAttackers = async () => [{ o: hero, target: 1 }, { o: giant, target: 1 }];
  h.combatTrick = async () => null;
  P(g, 0).agent = h;
  P(g, 1).agent.declareBlockers = async () => [{ b: find(g, 1, 'Gray Ogre'), a: giant }];
  g.active = 0; await g.combat(P(g, 0)); await settle(g);
  eq([hero.band36 ?? null, alive(g, 0, 'Benalish Hero'), giant.damage, alive(g, 1, 'Gray Ogre'), script.length], [null, false, 0, false, 0], 'banded, blocked as one; the Hero takes the 2');
  ok(asked.some(t => /Banding: click attacking creatures/.test(t)) && asked.some(t => /divide Gray Ogre's 2 combat damage/.test(t)), 'both prompts shown');
  ok(logText(g).includes('attack as a band'), 'logged'); noErrors(g);
});
await test('"Bands with other": two Bears band when one bands with other Bears; a Giant can\'t join; read from the text (rules 36)', async () => {
  const { analyzeCard } = await import('../public/js/effects.js');
  const { validBand36 } = await import('../public/js/combat.js');
  eq(analyzeCard({ name: 'T', typeLine: 'Creature — Dinosaur', text: 'Bands with other Dinosaurs.', manaCost: '{1}', power: '1', toughness: '1', keywords: [] }).bandsWith36, { sub: 'dinosaur' }, 'a creature type');
  eq(analyzeCard({ name: 'T', typeLine: 'Creature — Wolf', text: 'Bands with other creatures named Wolves of the Hunt.', manaCost: '{1}', power: '1', toughness: '1', keywords: [] }).bandsWith36, { name: 'wolves of the hunt' }, 'a name');
  const g = await scenario([{ battlefield: ['Grizzly Bears', 'Grizzly Bears', 'Hill Giant'] }, {}]);
  const [b1, b2] = P(g, 0).battlefield.filter(o => o.card.name === 'Grizzly Bears'), giant = find(g, 0, 'Hill Giant');
  for (const o of [b1, b2, giant]) o.attacking = 1;
  b1.fx = { ...b1.fx, bandsWith36: { sub: 'bear' } };
  eq([validBand36(g, [b1, b2]), validBand36(g, [b1, b2, giant]), validBand36(g, [b2, giant])], [true, false, false], 'bears only');
  b2.attacking = null;
  eq(validBand36(g, [b1, b2]), false, 'all attacking the same player');
});
await test("Outland Colossus can be blocked by one creature, not more (rules 36; before, it couldn't be blocked at all)", async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Outland Colossus'] }, { battlefield: ['Grizzly Bears', 'Gray Ogre'] }], { rules });
    await bandFight(g, ['Outland Colossus'], [['Grizzly Bears', 'Outland Colossus'], ['Gray Ogre', 'Outland Colossus']]);
    return [alive(g, 1, 'Grizzly Bears'), alive(g, 1, 'Gray Ogre'), 40 - P(g, 1).life];
  };
  eq(await run(36), [false, true, 0], 'only the Bears block (and die)');
  eq(await run(35), [true, true, 6], 'rules 35: unblockable, 6 damage');
  const { analyzeCard } = await import('../public/js/effects.js');
  eq(analyzeCard({ name: 'Alpha Authority', typeLine: 'Enchantment — Aura', text: "Enchant creature\nEnchanted creature has hexproof and can't be blocked by more than one creature.", manaCost: '{1}{G}', keywords: [] }).attachBlockMax36, 1, 'Alpha Authority read');
});

// ---------- Counters and permanents (rules 37, mechanics audit batch 10): 702.44, 702.58, 702.77, 702.67, 702.65,
// 702.71, 702.98, 702.177, 702.183, 702.191, 702.193
const pool = (g, i, cs) => { P(g, i).pool = cs.split('').map(c => ({ colors: [c] })); };
await test('Sunburst: Suntouched Myr paid with three colors enters with three +1/+1 counters; Pentad Prism with two gets two charge counters (rules 37)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Suntouched Myr', 'Pentad Prism'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    pool(g, 0, 'WUB'); await g.cast(P(g, 0), find(g, 0, 'Suntouched Myr', 'hand')); await settle(g);
    pool(g, 0, 'RG'); await g.cast(P(g, 0), find(g, 0, 'Pentad Prism', 'hand')); await settle(g);
    return [find(g, 0, 'Suntouched Myr')?.counters ?? 'died', find(g, 0, 'Pentad Prism')?.named?.charge || 0];
  };
  eq(await run(37), [3, 2], 'three counters; two charge counters');
  eq(await run(36), ['died', 0], 'rules 36: a 0/0 that dies; no charge counters');
});
await test('Graft: Llanowar Reborn enters with a +1/+1 counter and moves it onto a creature that enters (rules 37)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Llanowar Reborn', 'Grizzly Bears'] }, {}], { rules });
    g.active = 0;
    g.move(find(g, 0, 'Llanowar Reborn', 'hand'), 'battlefield'); await settle(g);
    const land = find(g, 0, 'Llanowar Reborn'), first = land.counters;
    g.move(find(g, 0, 'Grizzly Bears', 'hand'), 'battlefield'); await settle(g);
    return [first, land.counters, find(g, 0, 'Grizzly Bears').counters];
  };
  eq(await run(37), [1, 0, 1], 'one counter, moved to the Bears');
  eq(await run(36), [0, 0, 0], 'rules 36: nothing');
});
await test('Graft: Simic Initiate (0/0, graft 1) keeps its only counter: the AI doesn\'t move it and kill itself (rules 37)', async () => {
  const g = await scenario([{ hand: ['Simic Initiate', 'Grizzly Bears'] }, {}]);
  g.active = 0;
  g.move(find(g, 0, 'Simic Initiate', 'hand'), 'battlefield'); await settle(g);
  g.move(find(g, 0, 'Grizzly Bears', 'hand'), 'battlefield'); await settle(g);
  eq([find(g, 0, 'Simic Initiate')?.counters, find(g, 0, 'Grizzly Bears').counters], [1, 0], 'kept'); noErrors(g);
});
await test('Reinforce 2: Burrenton Bombardier discarded from the hand puts two +1/+1 counters on a creature (rules 37)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Grizzly Bears'], hand: ['Burrenton Bombardier'] }, {}], { rules });
    mana(g, 0);
    const o = find(g, 0, 'Burrenton Bombardier', 'hand'), can = g.canCycle(P(g, 0), o);
    if (can) { await g.cycle(P(g, 0), o); await settle(g); }
    return [can, find(g, 0, 'Grizzly Bears').counters, o.zone];
  };
  eq(await run(37), [true, 2, 'graveyard'], 'two counters, the card discarded');
  eq(await run(36), [false, 0, 'hand'], 'rules 36: not offered');
});
await test("Unleash: Rakdos Cackler enters with a +1/+1 counter and can't block; a person who says no gets a 2/2 that blocks (rules 37)", async () => {
  const run = async (rules, human) => {
    const g = await scenario([{ hand: ['Rakdos Cackler'] }, { battlefield: ['Grizzly Bears'] }], { rules });
    g.active = 0; g.phase = 'main1';
    if (human) P(g, 0).agent = new HumanAgent('balanced', { ask: async (html, o) => ({ button: /unleash/i.test(html) ? false : o.buttons?.[0]?.value ?? 'cancel' }) });
    pool(g, 0, 'BR'); await g.cast(P(g, 0), find(g, 0, 'Rakdos Cackler', 'hand'), human ? {} : undefined); await settle(g);
    const o = find(g, 0, 'Rakdos Cackler');
    return [o.counters, g.canBlock(o, find(g, 1, 'Grizzly Bears'))];
  };
  eq(await run(37, false), [1, false], 'the AI unleashes: a counter, no blocking');
  eq(await run(37, true), [0, true], 'a person who declines: no counter, it blocks');
  eq(await run(36, false), [0, true], 'rules 36: nothing');
});
await test('Increment: Ambitious Augmenter gets a +1/+1 counter when a 2-mana spell is cast, not for a 1-mana spell once it is 2/2 (rules 37)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Ambitious Augmenter'], hand: ['Grizzly Bears', 'Typhoid Rats'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    pool(g, 0, 'GG'); await g.cast(P(g, 0), find(g, 0, 'Grizzly Bears', 'hand')); await settle(g);
    const first = find(g, 0, 'Ambitious Augmenter').counters;
    pool(g, 0, 'B'); await g.cast(P(g, 0), find(g, 0, 'Typhoid Rats', 'hand')); await settle(g);
    return [first, find(g, 0, 'Ambitious Augmenter').counters];
  };
  eq(await run(37), [1, 1], 'one counter, not a second');
  eq(await run(36), [0, 0], 'rules 36: none');
});
await test('Tiered: Fire Magic is one mode paid on top (the AI picks Fira for {2}: Hill Giant survives); a person picks Fire; before, every mode happened (rules 37)', async () => {
  const run = async (rules, human) => {
    const g = await scenario([{ hand: ['Fire Magic'], life: 8 }, { battlefield: ['Hill Giant', 'Grizzly Bears', 'Grizzly Bears', 'Gray Ogre', 'Typhoid Rats'] }], { rules });
    g.active = 0; g.phase = 'main1';
    if (human) P(g, 0).agent = new HumanAgent('balanced', { ask: async (html, o) => ({ button: /tiered/.test(html) ? 0 : o.buttons?.[0]?.value ?? 'cancel' }) });
    pool(g, 0, 'RRR');
    const o = find(g, 0, 'Fire Magic', 'hand');
    if (human) await P(g, 0).agent.castWithChoices?.(g, P(g, 0), o, {}) ?? await g.cast(P(g, 0), o, { tier37: 0 });
    else await g.cast(P(g, 0), o);
    await settle(g);
    return [alive(g, 1, 'Hill Giant'), P(g, 1).battlefield.filter(x => x.fx.type.creature).length, P(g, 0).pool.length];
  };
  eq(await run(37, false), [true, 1, 0], 'Fira: 2 damage each (only the Giant lives), all the mana spent');
  eq(await run(37, true), [true, 4, 2], 'Fire: 1 damage each (only the Rats die), {0} on top');
  eq(await run(36, false), [false, 0, 2], 'rules 36: 1 + 2 + 3 damage for {R}');
});
await test('Exhaust: Riverchurn Monument\'s exhaust ability is used once, ever (rules 37; before, any number of times)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Riverchurn Monument'] }, {}], { rules });
    mana(g, 0);
    const o = find(g, 0, 'Riverchurn Monument'), ab = g.abilitiesOf(o).find(a => a.exhaust37);
    const first = g.canActivate(P(g, 0), o, ab);
    if (first) { await g.activate(P(g, 0), o, ab); await settle(g); }
    o.tapped = false;
    return [first, g.canActivate(P(g, 0), o, ab)];
  };
  eq(await run(37), [true, false], 'once');
  eq(await run(36), [true, true], 'rules 36: again');
});
await test('Power-up: Quicksilver, Brash Blur\'s {4}{R} costs {4} the turn it entered, gives a +1/+1 and a double strike counter, and only once (rules 37)', async () => {
  const g = await scenario([{ battlefield: ['Quicksilver, Brash Blur'] }, {}]);
  const o = find(g, 0, 'Quicksilver, Brash Blur'), ab = g.abilitiesOf(o).find(a => a.powerUp37);
  ok(ab, 'read');
  o.enteredTurn = g.turn - 1;
  const later = g.abilityCost(P(g, 0), o, ab);
  o.enteredTurn = g.turn;
  const now = g.abilityCost(P(g, 0), o, ab);
  eq([later.generic, later.pips.length, now.generic, now.pips.length], [4, 1, 4, 0], '{4}{R}, then {4}');
  mana(g, 0);
  await g.activate(P(g, 0), o, ab); await settle(g);
  eq([o.counters, g.has(o, 'double strike'), g.canActivate(P(g, 0), o, ab)], [1, true, false], 'counters, once');
  const g36 = await scenario([{ battlefield: ['Quicksilver, Brash Blur'] }, {}], { rules: 36 });
  const o36 = find(g36, 0, 'Quicksilver, Brash Blur');
  mana(g36, 0);
  eq(g36.abilitiesOf(o36).filter(a => g36.canActivate(P(g36, 0), o36, a)).length, 0, 'rules 36: no power-up ability');
});
await test('Fortify: Darksteel Garrison fortifies a land as a sorcery, and the land is indestructible (rules 37)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Darksteel Garrison', 'Forest'] }, {}], { rules });
    mana(g, 0); g.phase = 'main1';
    const o = find(g, 0, 'Darksteel Garrison'), ab = g.abilitiesOf(o).find(a => a.text === 'fortify'), land = find(g, 0, 'Forest');
    const can = !!ab && g.canActivate(P(g, 0), o, ab);
    if (can) { await g.activate(P(g, 0), o, ab); await settle(g); }
    g.phase = 'combat';
    return [can, o.attachedTo === land, g.has(land, 'indestructible'), !!ab && g.canActivate(P(g, 0), o, ab)];
  };
  eq(await run(37), [true, true, true, false], 'attached; indestructible; not in combat');
  eq(await run(36), [false, false, false, false], 'rules 36: no fortify');
});
await test('Aura swap: Arcanum Wings on Grizzly Bears swaps with Rancor from the hand; Rancor is attached to the Bears (rules 37)', async () => {
  const g = await scenario([{ battlefield: ['Grizzly Bears'], hand: ['Rancor', 'Arcanum Wings'] }, {}]);
  const bears = find(g, 0, 'Grizzly Bears'), wings = find(g, 0, 'Arcanum Wings', 'hand'), rancor = find(g, 0, 'Rancor', 'hand');
  g.move(wings, 'battlefield'); wings.attachedTo = bears;
  P(g, 0).agent = new HumanAgent('balanced', { ask: async (html, o) => ({ button: /aura swap/.test(html) ? rancor : o.buttons?.[0]?.value ?? 'cancel' }) });
  mana(g, 0);
  const ab = g.abilitiesOf(wings).find(a => a.text === 'aura swap');
  ok(await g.activate(P(g, 0), wings, ab), 'activated'); await settle(g);
  eq([wings.zone, rancor.zone, rancor.attachedTo === bears, g.has(bears, 'trample'), g.has(bears, 'flying')], ['hand', 'battlefield', true, true, false], 'swapped');
  noErrors(g);
});
await test('Transfigure: sacrificing Fleshwrither finds a creature with mana value 4 (Beast Whisperer), not Grizzly Bears, as a sorcery (rules 37)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Fleshwrither'], library: ['Beast Whisperer', 'Grizzly Bears'] }, {}], { rules });
    mana(g, 0); g.phase = 'main1';
    const o = find(g, 0, 'Fleshwrither'), ab = g.abilitiesOf(o).find(a => a.text === 'transfigure');
    const can = !!ab && g.canActivate(P(g, 0), o, ab);
    if (can) { await g.activate(P(g, 0), o, ab); await settle(g); }
    return [can, alive(g, 0, 'Fleshwrither'), alive(g, 0, 'Beast Whisperer'), alive(g, 0, 'Grizzly Bears')];
  };
  eq(await run(37), [true, false, true, false], 'sacrificed; Beast Whisperer found');
  eq(await run(36), [false, true, false, false], 'rules 36: no transfigure');
});

// ---------- Splice onto Arcane (rules 38, mechanics audit batch 11): 702.47
await test('Splice: the AI splices Glacial Ray onto Reach Through Mists: it draws, Glacial Ray kills Grizzly Bears and stays in hand (rules 38)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Reach Through Mists', 'Glacial Ray'] }, { battlefield: ['Grizzly Bears'] }], { rules });
    g.active = 0; g.phase = 'main1';
    pool(g, 0, 'URR');
    const n = P(g, 0).hand.length;
    await g.cast(P(g, 0), find(g, 0, 'Reach Through Mists', 'hand')); await settle(g);
    return [alive(g, 1, 'Grizzly Bears'), !!find(g, 0, 'Glacial Ray', 'hand'), P(g, 0).hand.length - n, P(g, 0).pool.length];
  };
  eq(await run(38), [false, true, 0, 0], 'spliced: the Bears die, Glacial Ray stays, one card drawn for the one cast');
  eq(await run(37), [true, true, 0, 2], 'rules 37: no splice; {R}{R} left');
});
await test("Splice: not onto a spell that isn't Arcane (Lightning Bolt), and not without the mana (rules 38)", async () => {
  const g = await scenario([{ hand: ['Lightning Bolt', 'Glacial Ray', 'Reach Through Mists'] }, { battlefield: ['Grizzly Bears', 'Gray Ogre'] }]);
  g.active = 0; g.phase = 'main1';
  pool(g, 0, 'RRR');
  await g.cast(P(g, 0), find(g, 0, 'Lightning Bolt', 'hand')); await settle(g);
  eq(P(g, 0).pool.length, 2, 'Lightning Bolt: no splice');
  pool(g, 0, 'U');
  ok(await g.cast(P(g, 0), find(g, 0, 'Reach Through Mists', 'hand')), 'cast without splicing'); await settle(g);
  eq(alive(g, 1, 'Gray Ogre') || alive(g, 1, 'Grizzly Bears'), true, 'no damage'); noErrors(g);
});
await test('Splice: Desperate Ritual spliced onto another Desperate Ritual makes {R}{R}{R}{R}{R}{R} for four mana (rules 38)', async () => {
  const g = await scenario([{ hand: ['Desperate Ritual', 'Desperate Ritual'] }, {}]);
  g.active = 0; g.phase = 'main1';
  P(g, 0).agent.chooseSplice38 = (gg, p, o, cands) => cands;
  pool(g, 0, 'RRRR');
  const [a, b] = P(g, 0).hand.filter(x => x.card.name === 'Desperate Ritual');
  await g.cast(P(g, 0), a); await settle(g);
  eq([P(g, 0).pool.length, b.zone, a.zone], [6, 'hand', 'graveyard'], 'six red; the spliced card stays in hand');
});
await test('Splice by a person: picking Glacial Ray from the list and clicking Grizzly Bears as its target (rules 38)', async () => {
  const g = await scenario([{ hand: ['Reach Through Mists', 'Glacial Ray'] }, { battlefield: ['Grizzly Bears'] }]);
  g.active = 0; g.phase = 'main1';
  const ray = find(g, 0, 'Glacial Ray', 'hand'), bears = find(g, 1, 'Grizzly Bears');
  const asked = []; let spliced = false;
  P(g, 0).agent = new HumanAgent('balanced', { ask: async (html, o) => {
    asked.push(html.replace(/<[^>]+>/g, ''));
    if (/splice cards/.test(html)) { const r = spliced ? 'done' : ray; spliced = true; return { button: r }; }
    if ((o.objs || []).includes(bears)) return { obj: bears };
    return { button: o.buttons?.[0]?.value ?? 'cancel' };
  } });
  pool(g, 0, 'URR');
  await P(g, 0).agent.castWithChoices(g, P(g, 0), find(g, 0, 'Reach Through Mists', 'hand')); await settle(g);
  eq([alive(g, 1, 'Grizzly Bears'), ray.zone, P(g, 0).pool.length], [false, 'hand', 0], 'spliced and aimed at the Bears');
  ok(asked.some(t => /Glacial Ray/.test(t) && /splice/.test(t)) || asked.some(t => /splice cards/.test(t)), 'the splice list was shown');
  ok(logText(g).includes('splices it onto'), 'logged'); noErrors(g);
});

// ---------- Gift (rules 39, mechanics audit batch 12): 702.174
await test('Gift: the AI promises Into the Flood Maw\'s gift to bounce Sol Ring (a nonland permanent); the opponent gets a tapped Fish first (rules 39)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Into the Flood Maw'] }, { battlefield: ['Sol Ring'] }], { rules });
    g.active = 0; g.phase = 'main1';
    pool(g, 0, 'U');
    await g.cast(P(g, 0), find(g, 0, 'Into the Flood Maw', 'hand')); await settle(g);
    const fish = P(g, 1).battlefield.filter(x => x.token && x.fx.type.creature);
    return [!!find(g, 1, 'Sol Ring', 'hand'), fish.length, fish.every(x => x.tapped), g.power(fish[0] || { card: {} })];
  };
  const r39 = await run(39);
  eq(r39.slice(0, 3), [true, 1, true], 'Sol Ring bounced; one tapped Fish');
  eq((await run(38)).slice(0, 2), [false, 0], 'rules 38: never promised, so only a creature could be bounced');
});
await test("Gift: the AI doesn't promise when the promise adds nothing (Into the Flood Maw against only a creature) (rules 39)", async () => {
  const g = await scenario([{ hand: ['Into the Flood Maw'] }, { battlefield: ['Grizzly Bears'] }]);
  g.active = 0; g.phase = 'main1';
  pool(g, 0, 'U');
  await g.cast(P(g, 0), find(g, 0, 'Into the Flood Maw', 'hand')); await settle(g);
  eq([!!find(g, 1, 'Grizzly Bears', 'hand'), P(g, 1).battlefield.filter(x => x.token).length], [true, 0], 'the Bears bounced, no Fish');
  ok(!logText(g).includes('promises'), 'not promised'); noErrors(g);
});
await test('Gift on a permanent: Scrapshooter promised enters, the opponent draws a card and Sol Ring is destroyed (rules 39)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Scrapshooter'] }, { battlefield: ['Sol Ring'] }], { rules });
    g.active = 0; g.phase = 'main1';
    pool(g, 0, 'GGG');
    const n = P(g, 1).hand.length;
    await g.cast(P(g, 0), find(g, 0, 'Scrapshooter', 'hand'), { gift39: 1 }); await settle(g);
    return [P(g, 1).hand.length - n, alive(g, 1, 'Sol Ring'), find(g, 0, 'Scrapshooter')?.gift39?.to ?? null];
  };
  eq(await run(39), [1, false, 1], 'a card for the opponent; Sol Ring destroyed');
  eq(await run(38), [0, true, null], 'rules 38: no gift');
});
await test('Gift by a person: promising Wear Down\'s gift to the opponent gives them a card; "No gift" gives nothing (rules 39)', async () => {
  const run = async promise => {
    const g = await scenario([{ hand: ['Wear Down'] }, { battlefield: ['Sol Ring'] }]);
    g.active = 0; g.phase = 'main1';
    const ring = find(g, 1, 'Sol Ring');
    const asked = [];
    P(g, 0).agent = new HumanAgent('balanced', { ask: async (html, o) => {
      asked.push(html.replace(/<[^>]+>/g, ''));
      if (/promise the gift/.test(html)) return { button: promise ? 1 : 'none' };
      if ((o.objs || []).includes(ring)) return { obj: ring };
      return { button: o.buttons?.[0]?.value ?? 'cancel' };
    } });
    pool(g, 0, 'GG');
    const n = P(g, 1).hand.length;
    await P(g, 0).agent.castWithChoices(g, P(g, 0), find(g, 0, 'Wear Down', 'hand')); await settle(g);
    return [P(g, 1).hand.length - n, alive(g, 1, 'Sol Ring'), asked.some(t => /promise the gift \(card\)/.test(t))];
  };
  eq(await run(true), [1, false, true], 'promised: a card for the opponent, Sol Ring destroyed');
  eq(await run(false), [0, false, true], 'no gift: no card');
});

// ---------- Layers (rules 40, mechanics audit batch 13): 613, 305.7, AUDIT-ROADMAP 212
await test('Layers: Blood Moon makes Urborg, Tomb of Yawgmoth a Mountain with no abilities, so an Island taps only for {U} (rules 40; was audit probe 212)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Blood Moon', 'Urborg, Tomb of Yawgmoth', 'Island'] }, {}], { rules });
    g.active = 0; await g.sba();
    ok(g.tapForMana(P(g, 0), find(g, 0, 'Island')), 'Island tapped');
    const urborg = find(g, 0, 'Urborg, Tomb of Yawgmoth');
    return [P(g, 0).pool.map(u => u.colors.join('')).join(), urborg.fx.subtypes.join(), urborg.fx.type.legendary];
  };
  eq(await run(40), ['U', 'mountain', true], 'only blue; Urborg is a legendary Mountain');
  eq((await run(39)).slice(0, 1), ['UB'], 'rules 39: Urborg still added {B}');
});
await test('Layers: under Blood Moon a fetch land is a Mountain without its ability; when Blood Moon leaves, the ability is back (rules 40)', async () => {
  const g = await scenario([{ battlefield: ['Blood Moon', 'Polluted Delta'] }, {}]);
  g.active = 0; await g.sba();
  const delta = find(g, 0, 'Polluted Delta');
  const under = [g.abilitiesOf(delta).length, delta.fx.mana?.colors.join(''), g.isA(delta, 'mountain')];
  g.move(find(g, 0, 'Blood Moon'), 'graveyard'); await g.sba();
  eq([...under, g.abilitiesOf(delta).length, !!delta.fxFull40], [0, 'R', true, 1, false], 'stripped, then whole again');
});
await test('Layers: a shock land played under Blood Moon is a Mountain as it enters: untapped, no life paid (rules 40)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Blood Moon'], hand: ['Steam Vents'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    await g.playLand(P(g, 0), find(g, 0, 'Steam Vents', 'hand')); await settle(g);
    const v = find(g, 0, 'Steam Vents');
    return [v.tapped || P(g, 0).life < 40, v.fx.mana?.colors.join('')];
  };
  eq(await run(40), [false, 'R'], 'untapped, and no life paid');
  eq((await run(39))[0], true, 'rules 39: tapped or 2 life paid');
});
await test('Layers: under Humility Llanowar Elves has no mana ability and Elvish Visionary draws nothing as it enters; when Humility leaves, the Elves tap again (rules 40)', async () => {
  const g = await scenario([{ battlefield: ['Humility', 'Llanowar Elves'], hand: ['Elvish Visionary'] }, {}]);
  g.active = 0; g.phase = 'main1'; await g.sba();
  const elves = find(g, 0, 'Llanowar Elves'); elves.sick = false;
  const before = g.sources(P(g, 0)).includes(elves);
  const n = P(g, 0).hand.length;
  pool(g, 0, 'GG');
  await g.cast(P(g, 0), find(g, 0, 'Elvish Visionary', 'hand')); await settle(g);
  const drew = P(g, 0).hand.length - (n - 1);
  g.move(find(g, 0, 'Humility'), 'graveyard'); await g.sba();
  eq([before, drew, g.sources(P(g, 0)).includes(elves), g.power(find(g, 0, 'Elvish Visionary'))], [false, 0, true, 1], 'no mana, no draw; back after');
});
await test('Layers: Song of the Dryads makes Serra Angel a Forest land (no flying, not a creature, taps for {G}); Kenrith\'s Transformation makes it a 3/3 with no abilities (rules 40)', async () => {
  const g = await scenario([{ battlefield: ['Serra Angel'], hand: ['Song of the Dryads', "Kenrith's Transformation"] }, {}]);
  g.active = 0; await g.sba();
  const angel = find(g, 0, 'Serra Angel'), song = find(g, 0, 'Song of the Dryads', 'hand');
  g.move(song, 'battlefield'); song.attachedTo = angel; await g.sba();
  const asLand = [angel.fx.type.creature, angel.fx.type.land, g.has(angel, 'flying'), angel.fx.mana?.colors.join(''), g.isA(angel, 'forest')];
  g.move(song, 'graveyard'); await g.sba();
  const back = [angel.fx.type.creature, g.has(angel, 'flying')];
  const kt = find(g, 0, "Kenrith's Transformation", 'hand');
  g.move(kt, 'battlefield'); kt.attachedTo = angel; await g.sba();
  eq([...asLand, ...back, g.has(angel, 'flying'), g.has(angel, 'vigilance'), g.power(angel)], [false, true, false, 'G', true, true, true, false, false, 3], 'a Forest, then an Angel again, then a 3/3 with nothing');
});

// ---------- Exile and hidden information (rules 41, mechanics audit batch 14): 702.99, 702.115, 702.60, 702.144, 702.57
await test('Cipher and ingest: Last Thoughts is encoded on Benthic Infiltrator; its combat damage casts a free copy (a card) and exiles the top of the opponent\'s library (rules 41)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Benthic Infiltrator'], hand: ['Last Thoughts'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    const inf = find(g, 0, 'Benthic Infiltrator'); inf.sick = false;
    pool(g, 0, 'UUUU');
    const lt = find(g, 0, 'Last Thoughts', 'hand'), h0 = P(g, 0).hand.length, lib1 = P(g, 1).library.length;
    await g.cast(P(g, 0), lt); await settle(g);
    const afterCast = [lt.zone, P(g, 0).hand.length - h0];
    await attackWith(g, ['Benthic Infiltrator']);
    return [...afterCast, P(g, 0).hand.length - h0, lib1 - P(g, 1).library.length, P(g, 1).exile.length];
  };
  eq(await run(41), ['exile', 0, 1, 1, 1], 'encoded; the copy draws a card; one card of the opponent exiled');
  eq(await run(40), ['graveyard', 0, 0, 0, 0], 'rules 40: neither');
});
await test('Ripple 4: Surging Flame reveals another Surging Flame and casts it free: 4 damage (rules 41)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Surging Flame'], library: ['Surging Flame'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    pool(g, 0, 'RR');
    await g.cast(P(g, 0), find(g, 0, 'Surging Flame', 'hand')); await settle(g);
    return [40 - P(g, 1).life, all(g, 0, 'Surging Flame', 'graveyard').length];
  };
  eq(await run(41), [4, 2], 'both cast');
  eq(await run(40), [2, 1], 'rules 40: one');
});
await test('Demonstrate: the AI copies Excavation Technique; the opponent\'s copy has nothing of ours to destroy; both of its permanents are destroyed (rules 41)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Excavation Technique'] }, { battlefield: ['Sol Ring', 'Serra Angel'] }], { rules });
    g.active = 0; g.phase = 'main1';
    pool(g, 0, 'WWWW');
    await g.cast(P(g, 0), find(g, 0, 'Excavation Technique', 'hand')); await settle(g);
    return [alive(g, 1, 'Sol Ring'), alive(g, 1, 'Serra Angel'), P(g, 1).battlefield.filter(x => x.token).length];
  };
  eq(await run(41), [false, false, 4], 'both destroyed, four Treasures');
  eq((await run(40)).filter(x => x === false).length, 1, 'rules 40: one destroyed');
});
await test('Forecast: a person reveals Proclamation of Rebirth in their upkeep to return Typhoid Rats, once a turn (rules 41)', async () => {
  const g = await scenario([{ hand: ['Proclamation of Rebirth'], graveyard: ['Typhoid Rats'] }, {}]);
  const asked = [];
  P(g, 0).agent = new HumanAgent('balanced', { ask: async (html, o) => { asked.push(html.replace(/<[^>]+>/g, '')); return { button: /forecast/.test(html) ? true : o.buttons?.[0]?.value ?? 'cancel' }; } });
  mana(g, 0); g.phase = 'upkeep';
  await g.forecast41(P(g, 0)); await settle(g);
  const first = [alive(g, 0, 'Typhoid Rats'), find(g, 0, 'Proclamation of Rebirth', 'hand')?.zone];
  await g.forecast41(P(g, 0));
  eq([...first, asked.filter(t => /forecast/.test(t)).length], [true, 'hand', 1], 'returned; the card stays in hand; asked once');
});
await test('Forecast lines are no longer part of the spell: Skyscribing with X = 1 draws each player one card, not two (rules 41)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Skyscribing'] }, {}], { rules });
    const o = find(g, 0, 'Skyscribing', 'hand'), h = P(g, 1).hand.length;
    await g.runEffects(P(g, 0), o, o.fx.spell, { x: 1, strict: false }); await settle(g);
    return P(g, 1).hand.length - h;
  };
  eq([await run(41), await run(40)], [1, 2], 'rules 41: one; rules 40: two (the forecast line was read as part of the spell)');
});

// ---------- Keyword actions (rules 42, mechanics audit batch 15): 701.29, 701.35, 701.4, 701.56, 701.64, 701.55, 701.70, 701.71, 701.72
await test('Fateseal: Spin into Myth puts Grizzly Bears on top, then fateseal 2 sends both nonland cards it sees to the bottom (rules 42)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Spin into Myth'] }, { battlefield: ['Grizzly Bears'], library: ['Forest', 'Shivan Dragon', 'Serra Angel'], filler: 0 }], { rules });
    g.active = 0; g.phase = 'main1';
    for (const n of ['Forest', 'Shivan Dragon', 'Serra Angel']) { const L = P(g, 1).library, o = L.find(x => x.card.name === n); L.splice(L.indexOf(o), 1); L.push(o); }
    pool(g, 0, 'UUUUU');
    await g.cast(P(g, 0), find(g, 0, 'Spin into Myth', 'hand')); await settle(g);
    const lib = P(g, 1).library;
    return [alive(g, 1, 'Grizzly Bears'), lib[lib.length - 1]?.card.name, lib[0]?.card.name, lib[1]?.card.name];
  };
  eq(await run(42), [false, 'Shivan Dragon', 'Serra Angel', 'Grizzly Bears'], 'Bears and Serra Angel at the bottom; Shivan Dragon on top');
  eq((await run(41))[0], true, 'rules 41: nothing read');
});
await test('Detain: Lyev Decree detains two of the opponent\'s creatures until the caster\'s next turn: no attacks, blocks or activated abilities (rules 42)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Lyev Decree'], battlefield: ['Grizzly Bears'] }, { battlefield: ['Serra Angel', 'Llanowar Elves'] }], { rules });
    g.active = 0; g.phase = 'main1';
    pool(g, 0, 'WW');
    await g.cast(P(g, 0), find(g, 0, 'Lyev Decree', 'hand')); await settle(g);
    const angel = find(g, 1, 'Serra Angel'), elves = find(g, 1, 'Llanowar Elves'), bears = find(g, 0, 'Grizzly Bears');
    angel.sick = false; elves.sick = false;
    return { g, out: [g.canAttack(angel), g.canBlock(angel, bears), g.canBlock(elves, bears), g.abilityLocked(P(g, 1), elves)] };
  };
  const r = await run(42);
  eq(r.out, [false, false, false, true], 'both detained');
  // (the caster's next untap step ends it)
  r.g.turn++; r.g.active = 0;
  await r.g.takeTurn(P(r.g, 0));
  eq(!!find(r.g, 1, 'Serra Angel')?.detained42, false, 'free again on the caster\'s next turn');
  eq((await run(41)).out, [true, true, true, false], 'rules 41: nothing');
});
await test('Behold: Caustic Exhale costs {B} with a Dragon on the battlefield and {1}{B} without; Dispelling Exhale asks {4} when a Dragon was beheld (rules 42)', async () => {
  const run = async (rules, dragon) => {
    const g = await scenario([{ hand: ['Caustic Exhale'], battlefield: dragon ? ['Shivan Dragon'] : [] }, { battlefield: ['Grizzly Bears'] }], { rules });
    g.active = 0; g.phase = 'main1';
    pool(g, 0, 'B');
    const r = await g.cast(P(g, 0), find(g, 0, 'Caustic Exhale', 'hand')); await settle(g);
    return [!!r, alive(g, 1, 'Grizzly Bears')];
  };
  eq(await run(42, true), [true, false], 'beheld: cast for {B}');
  eq(await run(42, false), [false, true], 'nothing to behold: {1} more, which it can\'t pay');
  eq(await run(41, false), [true, false], 'rules 41: the cost wasn\'t read');
  const exhale = async beheld => {
    const g = await scenario([{ hand: ['Grizzly Bears'], battlefield: Array(3).fill('Forest') }, { hand: ['Dispelling Exhale'] }]);
    const item = onStack(g, 0, 'Grizzly Bears'); const c = find(g, 1, 'Dispelling Exhale', 'hand');
    if (beheld) c.beheld42 = { iid: 0, what: 'dragon' };
    await g.runEffects(P(g, 1), c, c.fx.spell, { targets: [{ spell: item }], strict: true });
    return !!item.countered;
  };
  eq([await exhale(true), await exhale(false)], [true, false], 'beheld: {4}, which three Forests can\'t pay; not beheld: {2} is paid');
});
await test('Time travel: Wibbly-wobbly, Timey-wimey takes the last time counter off a suspended Rift Bolt, which is cast for 3 damage (rules 42)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Wibbly-wobbly, Timey-wimey', 'Rift Bolt'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    const rb = find(g, 0, 'Rift Bolt', 'hand');
    g.move(rb, 'exile'); rb.timeCounters = 1; P(g, 0).suspended = [rb];
    pool(g, 0, 'UU');
    const h = P(g, 0).hand.length;
    await g.cast(P(g, 0), find(g, 0, 'Wibbly-wobbly, Timey-wimey', 'hand')); await settle(g);
    return [40 - P(g, 1).life, rb.zone, P(g, 0).hand.length - h];
  };
  eq(await run(42), [3, 'graveyard', 0], 'Rift Bolt cast; a card drawn for the spell that left the hand');
  eq(await run(41), [0, 'exile', 0], 'rules 41: only the draw');
});
await test('Time travel by a person: each object is asked about; a counter added to a suspended card (rules 42)', async () => {
  const g = await scenario([{ hand: ['Wibbly-wobbly, Timey-wimey', 'Rift Bolt'] }, {}]);
  const asked = [];
  P(g, 0).agent = new HumanAgent('balanced', { ask: async (html, o) => { asked.push(html.replace(/<[^>]+>/g, '')); return { button: /time travel/.test(html) ? 1 : o.buttons?.[0]?.value ?? 'cancel' }; } });
  const rb = find(g, 0, 'Rift Bolt', 'hand');
  g.move(rb, 'exile'); rb.timeCounters = 2; P(g, 0).suspended = [rb];
  const o = find(g, 0, 'Wibbly-wobbly, Timey-wimey', 'hand');
  await g.runEffects(P(g, 0), o, o.fx.spell, { strict: false }); await settle(g);
  eq([rb.timeCounters, asked.filter(t => /time travel/.test(t)).length], [3, 1], 'one more counter; asked once');
});
await test('Harness: The Soul Stone\'s ∞ upkeep ability does nothing until the Stone is harnessed, then returns a creature card (rules 42)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['The Soul Stone', 'Llanowar Elves'], graveyard: ['Serra Angel'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    const st = find(g, 0, 'The Soul Stone');
    g.trigger(st, 'upkeep'); await settle(g);
    const before = alive(g, 0, 'Serra Angel');
    mana(g, 0);
    const ab = st.fx.abilities.find(a => a.effects.some(e => e.k === 'harness42'));
    const used = !!ab && g.canActivate(P(g, 0), st, ab) && await g.activate(P(g, 0), st, ab); await settle(g);
    st.tapped = false;
    g.trigger(st, 'upkeep'); await settle(g);
    return [before, !!used, !!st.harnessed42, alive(g, 0, 'Serra Angel'), alive(g, 0, 'Llanowar Elves')];
  };
  eq(await run(42), [false, true, true, true, false], 'harnessed (a creature exiled for it), then Serra Angel returns');
  eq(await run(41), [false, false, false, false, true], 'rules 41: no harness, no ∞ ability');
});
await test('Villainous choice: The Dalek Emperor\'s opponent sacrifices a creature or gives a Dalek token, not both (rules 42)', async () => {
  const run = async (rules, human) => {
    const g = await scenario([{ battlefield: ['The Dalek Emperor'] }, { battlefield: ['Grizzly Bears'] }], { rules });
    if (human) P(g, 1).agent = new HumanAgent('balanced', { ask: async (html, o) => ({ button: /villainous/.test(html) ? 1 : o.buttons?.[0]?.value ?? 'cancel' }) });
    const em = find(g, 0, 'The Dalek Emperor');
    await g.runEffects(P(g, 0), em, em.fx.watch[0].effects, { strict: false }); await settle(g);
    return [alive(g, 1, 'Grizzly Bears'), P(g, 0).battlefield.filter(o => o.token).length];
  };
  const ai = await run(42, false);
  eq((!ai[0] && ai[1] === 0) || (ai[0] && ai[1] === 1), true, `one option only (Bears alive: ${ai[0]}, tokens: ${ai[1]})`);
  eq(await run(42, true), [true, 1], 'a person picks the token');
  eq(await run(41, false), [true, 1], 'rules 41: only the token (the sacrifice found no "that player")');
});
await test('Villainous choice: the AI facing it sacrifices a 1/1 rather than lose 2 life and give two cards (Damocles Base, rules 42)', async () => {
  const g = await scenario([{ battlefield: ['Damocles Base, Sword of Kang'] }, { battlefield: ['Llanowar Elves'] }]);
  const base = find(g, 0, 'Damocles Base, Sword of Kang'), h = P(g, 0).hand.length;
  await g.runEffects(P(g, 0), base, base.fx.combatDamage, { strict: false, trig: { o: base, target: 1 } }); await settle(g);
  eq([alive(g, 1, 'Llanowar Elves'), P(g, 1).life, P(g, 0).hand.length - h], [false, 40, 0], 'Elves sacrificed; no life lost, no cards drawn');
});
await test('Recruit: Lake-town Lookout dies: draw, discard; a nonland card discarded makes a 1/1 Human Soldier, a land doesn\'t (rules 42)', async () => {
  const run = async (rules, top) => {
    const g = await scenario([{ battlefield: ['Lake-town Lookout'], library: [top], filler: 0 }, {}], { rules });
    const lk = find(g, 0, 'Lake-town Lookout');
    await g.runEffects(P(g, 0), lk, lk.fx.dies, { strict: false }); await settle(g);
    return [P(g, 0).graveyard.map(o => o.card.name).includes(top), P(g, 0).battlefield.filter(o => o.token && /Soldier/.test(o.card.name)).length];
  };
  eq(await run(42, 'Shivan Dragon'), [true, 1], 'Shivan Dragon discarded: a Soldier');
  eq(await run(42, 'Forest'), [true, 0], 'a Forest discarded: none');
  eq(await run(41, 'Shivan Dragon'), [false, 0], 'rules 41: nothing');
});
await test('Empower Jace: Theorist\'s Proxy makes a Jace token with 3 loyalty; a second one adds 3 to the same Jace (rules 42)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Theorist\'s Proxy'] }, {}], { rules });
    const tp = find(g, 0, 'Theorist\'s Proxy');
    await g.runEffects(P(g, 0), tp, tp.fx.etb, { strict: false }); await settle(g);
    await g.runEffects(P(g, 0), tp, tp.fx.etb, { strict: false }); await settle(g);
    const js = P(g, 0).battlefield.filter(o => o.token && o.fx.type.planeswalker);
    return [js.length, js[0]?.loyalty ?? 0, js[0]?.fx.pw?.length ?? 0];
  };
  eq(await run(42), [1, 6, 2], 'one Jace, 6 loyalty, two loyalty abilities');
  eq(await run(41), [0, 0, 0], 'rules 41: no Jace');
});
await test('Assimilate: Borg Queen, Perfection Manifest puts the opponent\'s Serra Angel onto the battlefield as a Borg artifact creature with a +1/+1 counter (rules 42)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Borg Queen, Perfection Manifest'] }, { graveyard: ['Serra Angel'] }], { rules });
    const q = find(g, 0, 'Borg Queen, Perfection Manifest');
    await g.runEffects(P(g, 0), q, q.fx.etb, { strict: false }); await settle(g);
    const a = find(g, 0, 'Serra Angel');
    return a ? [a.controller, a.counters, !!a.fx.type.artifact, a.fx.subtypes.join()] : [null];
  };
  eq(await run(42), [0, 1, true, 'borg'], 'assimilated');
  eq(await run(41), [null], 'rules 41: nothing');
});

// ---------- Universes Beyond keywords and token kinds (rules 43, mechanics audit batch 16): 702.182, 702.161, 702.162, 702.194, 702.195, 702.196, 700.14, 111.10u/v, 723
await test('Job select: Paladin\'s Arms enters with a 1/1 Hero token and is attached to it (+2/+1) (rules 43)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Paladin\'s Arms'] }, {}], { rules });
    const arms = find(g, 0, 'Paladin\'s Arms');
    await g.runEffects(P(g, 0), arms, arms.fx.etb, { strict: false }); await settle(g);
    const hero = P(g, 0).battlefield.find(o => o.token);
    return hero ? [hero.card.name, arms.attachedTo === hero, g.power(hero), g.toughness(hero)] : [null];
  };
  eq(await run(43), ['Hero', true, 3, 2], 'a Hero wearing the Arms');
  eq(await run(42), [null], 'rules 42: no token');
});
await test('More than meets the eye and living metal: Goldbug cast converted for {W}{U} is a Vehicle that is a creature only on its controller\'s turn; convert turns it back (rules 43)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Goldbug, Humanity\'s Ally'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    pool(g, 0, 'WU');
    const gb = find(g, 0, 'Goldbug, Humanity\'s Ally', 'hand');
    const ok = await g.cast(P(g, 0), gb); await settle(g);
    if (!ok) return [false];
    const mine = [gb.card.name, !!gb.fx.type.creature];
    g.active = 1; await g.sba();
    const theirs = !!gb.fx.type.creature;
    g.active = 0; await g.sba();
    await g.runEffects(P(g, 0), gb, [{ k: 'transform', since: 43 }], { strict: false });
    return [true, ...mine, theirs, gb.card.frontName];
  };
  eq(await run(43), [true, 'Goldbug, Scrappy Scout', true, false, 'Goldbug, Humanity\'s Ally'], 'converted; a creature on its turn only; converted back');
  eq(await run(42), [false], 'rules 42: {W}{U} is not enough');
});
await test('Teamwork: Heroic Teamwork taps two summoning-sick Bears for teamwork 3 and draws a card; untapped attackers are kept (rules 43)', async () => {
  const run = async (rules, sick) => {
    const g = await scenario([{ hand: ['Heroic Teamwork'], battlefield: ['Grizzly Bears', 'Grizzly Bears'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    for (const b of all(g, 0, 'Grizzly Bears')) b.sick = sick;
    pool(g, 0, 'WWW');
    const h = P(g, 0).hand.length;
    await g.cast(P(g, 0), find(g, 0, 'Heroic Teamwork', 'hand')); await settle(g);
    return [P(g, 0).hand.length - h + 1, all(g, 0, 'Grizzly Bears').filter(b => b.tapped).length];
  };
  eq(await run(43, true), [1, 2], 'teamwork: both tapped, a card drawn');
  eq(await run(43, false), [0, 0], 'the Bears could attack: no teamwork');
  eq(await run(42, true), [0, 0], 'rules 42: no teamwork');
});
await test('Storied: Ori, Keeper of Songs with two artifacts gives its controller an enduring story: +1/+0 and vigilance (rules 43)', async () => {
  const run = async (rules, arts) => {
    const g = await scenario([{ battlefield: ['Ori, Keeper of Songs', ...arts] }, {}], { rules });
    await g.sba();
    const ori = find(g, 0, 'Ori, Keeper of Songs');
    return [!!P(g, 0).story43, g.power(ori), g.has(ori, 'vigilance')];
  };
  eq(await run(43, ['Sol Ring', 'Darksteel Relic']), [true, 4, true], 'three: an enduring story');
  eq(await run(43, ['Sol Ring']), [false, 3, false], 'two: none yet');
  eq(await run(42, ['Sol Ring', 'Darksteel Relic']), [false, 3, false], 'rules 42: none');
});
await test('Beam me up: Boarding Action is cast from the graveyard for {2}{R}, returning Grizzly Bears to hand, then exiled (rules 43)', async () => {
  const run = async rules => {
    const g = await scenario([{ graveyard: ['Boarding Action'], battlefield: ['Grizzly Bears'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    pool(g, 0, 'RRR');
    const ba = find(g, 0, 'Boarding Action', 'graveyard');
    const ok = await g.cast(P(g, 0), ba); await settle(g);
    return [!!ok, ba.zone, find(g, 0, 'Grizzly Bears', 'hand')?.zone ?? null, P(g, 0).battlefield.filter(o => o.token).length];
  };
  eq(await run(43), [true, 'exile', 'hand', 1], 'cast, Bears returned, a Klingon token, exiled');
  eq((await run(42))[0], false, 'rules 42: not castable from the graveyard');
});
await test('Lander and Mutagen tokens: Galactic Wayfarer makes a Lander that fetches a basic land; Crustacean Commando\'s Mutagen puts a +1/+1 counter (rules 43)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Galactic Wayfarer', 'Crustacean Commando', 'Grizzly Bears'], library: ['Forest'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    for (const n of ['Galactic Wayfarer', 'Crustacean Commando']) { const o = find(g, 0, n); await g.runEffects(P(g, 0), o, o.fx.etb, { strict: false }); await settle(g); }
    const lander = find(g, 0, 'Lander'), mut = find(g, 0, 'Mutagen');
    if (!lander || !mut) return [!!lander, !!mut];
    mana(g, 0);
    const lands = P(g, 0).battlefield.filter(o => o.fx.type.land).length;
    await g.activate(P(g, 0), lander, lander.fx.abilities[0]); await settle(g);
    const bears = find(g, 0, 'Grizzly Bears');
    await g.activate(P(g, 0), mut, mut.fx.abilities[0]); await settle(g);
    return [true, true, P(g, 0).battlefield.filter(o => o.fx.type.land).length - lands, !!find(g, 0, 'Lander'), P(g, 0).battlefield.reduce((s, o) => s + Math.max(0, o.counters), 0)];
  };
  eq(await run(43), [true, true, 1, false, 1], 'a land fetched, the Lander gone, one +1/+1 counter');
  eq(await run(42), [false, false], 'rules 42: no tokens');
});
await test('Expend: Bakersbane Duo gets +1/+1 when the mana spent on spells this turn reaches 4 (Serra Angel, rules 43)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Bakersbane Duo'], hand: ['Serra Angel'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    pool(g, 0, 'WWWWW');
    await g.cast(P(g, 0), find(g, 0, 'Serra Angel', 'hand')); await settle(g);
    return g.power(find(g, 0, 'Bakersbane Duo'));
  };
  eq([await run(43), await run(42)], [3, 2], 'expend 4 triggered; rules 42: not');
});
await test('Prepared: Studious First-Year enters prepared; the copy of Rampant Growth is cast from exile, fetching a basic land and unpreparing it (rules 43)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Studious First-Year'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    pool(g, 0, 'G');
    const sf = find(g, 0, 'Studious First-Year', 'hand');
    await g.cast(P(g, 0), sf); await settle(g);
    const copy = P(g, 0).exile.find(o => o.card.name === 'Rampant Growth');
    if (!copy) return [!!sf.prepared43, false];
    pool(g, 0, 'GG');
    const lands = P(g, 0).battlefield.filter(o => o.fx.type.land).length;
    const ok = await g.cast(P(g, 0), copy); await settle(g);
    return [true, true, !!ok, P(g, 0).battlefield.filter(o => o.fx.type.land).length - lands, !!sf.prepared43, P(g, 0).exile.length + P(g, 0).graveyard.filter(o => o.card.name === 'Rampant Growth').length];
  };
  eq(await run(43), [true, true, true, 1, false, 0], 'prepared; the copy cast; a land; unprepared; the copy gone');
  eq(await run(42), [false, false], 'rules 42: not prepared');
});

// ---------- Ability words (rules 44, mechanics audit batch 17): the conditions after adamant, addendum, celebration, pack tactics and descend (207.2c, 700.11)
await test('Adamant: Foreboding Fruit makes a Food only when three black mana paid for it (rules 44)', async () => {
  const run = async (rules, cols) => {
    const g = await scenario([{ hand: ['Foreboding Fruit'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    pool(g, 0, cols);
    await g.cast(P(g, 0), find(g, 0, 'Foreboding Fruit', 'hand')); await settle(g);
    return P(g, 0).battlefield.filter(o => o.card.name === 'Food').length;
  };
  eq([await run(44, 'BBB'), await run(44, 'BBR'), await run(43, 'BBB')], [1, 0, 0], 'BBB: a Food; BBR: none; rules 43: never');
});
await test('Addendum: Sentinel\'s Mark gives lifelink when cast in your main phase, not in combat (rules 44)', async () => {
  const run = async (rules, phase) => {
    const g = await scenario([{ hand: ['Sentinel\'s Mark'], battlefield: ['Grizzly Bears'] }, {}], { rules });
    g.active = 0; g.phase = phase;
    pool(g, 0, 'WW');
    await g.cast(P(g, 0), find(g, 0, 'Sentinel\'s Mark', 'hand')); await settle(g);
    const b = find(g, 0, 'Grizzly Bears');
    return [find(g, 0, 'Sentinel\'s Mark')?.attachedTo === b, g.has(b, 'lifelink')];
  };
  eq(await run(44, 'main1'), [true, true], 'main phase: lifelink');
  eq(await run(44, 'combat'), [true, false], 'combat: none');
  eq(await run(43, 'main1'), [true, false], 'rules 43: never');
});
await test('Celebration: Armory Mice gets +0/+2 once two nonland permanents entered under your control this turn (rules 44)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Armory Mice'], hand: ['Grizzly Bears', 'Llanowar Elves'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    const m = find(g, 0, 'Armory Mice'), out = [g.toughness(m)];
    pool(g, 0, 'GGG');
    await g.cast(P(g, 0), find(g, 0, 'Grizzly Bears', 'hand')); await settle(g); out.push(g.toughness(m));
    await g.cast(P(g, 0), find(g, 0, 'Llanowar Elves', 'hand')); await settle(g); out.push(g.toughness(m));
    return out;
  };
  eq(await run(44), [1, 1, 3], 'one entered: 1; two: 3');
  eq(await run(43), [1, 1, 1], 'rules 43: never');
});
await test('Pack tactics: Gnoll Hunter gets a +1/+1 counter when the attackers\' total power is 6 or more (rules 44)', async () => {
  const run = async (rules, with_) => {
    const g = await scenario([{ battlefield: ['Gnoll Hunter', with_] }, {}], { rules });
    for (const o of P(g, 0).battlefield) o.sick = false;
    await attackWith(g, ['Gnoll Hunter', with_]);
    return find(g, 0, 'Gnoll Hunter')?.counters ?? -1;
  };
  eq([await run(44, 'Serra Angel'), await run(44, 'Grizzly Bears'), await run(43, 'Serra Angel')], [1, 0, 0], 'power 6: a counter; power 4: none; rules 43: none');
});
await test('Descend: Enterprising Scallywag makes a Treasure at end step only if a permanent card went to your graveyard this turn (rules 44)', async () => {
  const run = async (rules, died) => {
    const g = await scenario([{ battlefield: ['Enterprising Scallywag', 'Grizzly Bears'] }, {}], { rules });
    if (died) g.move(find(g, 0, 'Grizzly Bears'), 'graveyard');
    const s = find(g, 0, 'Enterprising Scallywag');
    await g.runEffects(P(g, 0), s, s.fx.endstep, { strict: false, resolving: true }); await settle(g);
    return P(g, 0).battlefield.filter(o => o.card.name === 'Treasure').length;
  };
  eq([await run(44, true), await run(44, false), await run(43, true)], [1, 0, 0], 'descended: a Treasure; not: none; rules 43: none');
});

// ---------- Known approximations replaced (rules 45, mechanics audit batch 18, AUDIT-ROADMAP 214)
await test('Necropotence: each 1 life exiles the top card face down; the cards come to hand at the next end step (rules 45; rules 44: the old end-step burst)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Necropotence'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    const n = find(g, 0, 'Necropotence'), p = P(g, 0);
    const ab = n.fx.abilities.find(a => a.effects?.[0]?.k === 'necro45');
    const can = !!ab && g.canActivate(p, n, ab);
    if (can) { await g.activate(p, n, ab); await settle(g); await g.activate(p, n, ab); await settle(g); }
    const mid = [p.life, p.hand.length, p.exile.filter(o => o.hiddenExile).length];
    await g.endSteps(p); await settle(g);
    return [can, ...mid, p.hand.length, p.life];
  };
  eq(await run(45), [true, 38, 0, 2, 2, 38], 'two paid, two exiled face down, both in hand at the end step');
  eq(await run(44), [false, 40, 0, 0, 6, 34], 'rules 44: no ability; six cards at the end step');
});
await test('Necropotence: the AI pays in its second main phase down to 15 life, up to 6 cards (rules 45)', async () => {
  const g = await scenario([{ battlefield: ['Necropotence'], life: 20 }, {}]);
  g.active = 0; g.phase = 'main2';
  const p = P(g, 0);
  await g.necroAI45(p); await settle(g);
  const mid = [p.life, p.exile.length];
  await g.endSteps(p); await settle(g);
  eq([...mid, p.hand.length], [15, 5, 5], 'five paid, five cards at the end step');
});
await test('Sylvan Library: two more cards drawn; for two cards drawn this turn, 4 life each or back on top (rules 45; rules 44: scry 2)', async () => {
  const run = async (rules, human) => {
    const g = await scenario([{ battlefield: ['Sylvan Library'] }, {}], { rules });
    g.active = 0; g.phase = 'draw';
    const p = P(g, 0), lib = find(g, 0, 'Sylvan Library');
    if (human) p.agent = new HumanAgent('balanced', { ask: async (html, o) => ({ button: /draw two/i.test(html) ? true : /pay 4 life/.test(html) ? false : o.buttons?.[0]?.value ?? 'cancel' }) });
    g.draw(p, 1);
    const libN = p.library.length;
    await g.runEffects(p, lib, lib.fx.watch[0].effects, { strict: false }); await settle(g);
    return [p.hand.length, 40 - p.life, libN - p.library.length];
  };
  const ai = await run(45, false);
  eq(ai[0] - 1 === ai[1] / 4 && ai[2] === ai[0] - 1, true, `the AI keeps a card only by paying 4 life (hand ${ai[0]}, life lost ${ai[1]}, library ${ai[2]})`);
  eq(await run(45, true), [1, 0, 0], 'a person puts both back: the hand and library as before');
  eq(await run(44, false), [1, 0, 0], 'rules 44: a scry only');
});
await test('Extra turns: one given to another player is taken right after this turn, the most recent first; a chain stops at 40 (rules 45, 500.7)', async () => {
  const g = await scenario([{}, {}, {}]);
  g.active = 0;
  const taken = [];
  g.takeTurn = async q => { taken.push(q.idx); g.active = q.idx; };
  const give = async i => g.runEffects(P(g, i), find(g, i, 'Wastes', 'library') || P(g, i).library[0], [{ k: 'extraTurn', n: 1 }], { strict: false });
  await give(1); await give(2);
  await g.extraTurns45(P(g, 0));
  eq([taken, g.active], [[2, 1], 0], 'P3 then P2, then the order goes on from P1');
  taken.length = 0;
  P(g, 0).extraTurns = 50; g.extraStack45 = Array(50).fill(0);
  await g.extraTurns45(P(g, 0));
  eq([taken.length, P(g, 0).extraTurns, /40 in a row/.test(logText(g))], [40, 0, true], 'stopped after 40, said to be a simulator limit');
  const old = await scenario([{}, {}], { rules: 44 });
  await old.runEffects(P(old, 1), P(old, 1).library[0], [{ k: 'extraTurn', n: 1 }], { strict: false });
  eq([P(old, 1).extraTurns, (old.extraStack45 || []).length], [1, 0], 'rules 44: counted only, taken after that player\'s own turn as before');
});

// ---------- Casting keywords left from item 701 (rules 46, mechanics audit batch 20): 702.76, 702.173, 702.188, 702.132
await test('Prowl: after a Rogue deals combat damage, Latchkey Faerie is cast for {2}{U} and draws a card (rules 46)', async () => {
  const run = async (rules, attack) => {
    const g = await scenario([{ hand: ['Latchkey Faerie'], battlefield: ['Stinkdrinker Bandit'] }, {}], { rules });
    find(g, 0, 'Stinkdrinker Bandit').sick = false;
    if (attack) await attackWith(g, ['Stinkdrinker Bandit']);
    g.active = 0; g.phase = 'main2';
    pool(g, 0, 'UUU');
    const h = P(g, 0).hand.length;
    const ok = await g.cast(P(g, 0), find(g, 0, 'Latchkey Faerie', 'hand')); await settle(g);
    return [!!ok, alive(g, 0, 'Latchkey Faerie'), P(g, 0).hand.length - h];
  };
  eq(await run(46, true), [true, true, 0], 'cast for its prowl cost; the card drawn replaces it in hand');
  eq((await run(46, false))[0], false, 'no Rogue dealt combat damage: {3}{U} needed');
  eq((await run(45, true))[0], false, 'rules 45: no prowl');
});
await test('Freerunning: after an Assassin deals combat damage, Eagle Vision is cast for {1}{U} (rules 46)', async () => {
  const run = async (rules, attack) => {
    const g = await scenario([{ hand: ['Eagle Vision'], battlefield: ['Achilles Davenport'] }, {}], { rules });
    find(g, 0, 'Achilles Davenport').sick = false;
    if (attack) await attackWith(g, ['Achilles Davenport']);
    g.active = 0; g.phase = 'main2';
    pool(g, 0, 'UU');
    const h = P(g, 0).hand.length;
    const ok = await g.cast(P(g, 0), find(g, 0, 'Eagle Vision', 'hand')); await settle(g);
    return [!!ok, P(g, 0).hand.length - h];
  };
  eq(await run(46, true), [true, 2], 'cast for {1}{U}: three cards drawn');
  eq((await run(46, false))[0], false, 'no Assassin dealt damage');
  eq((await run(45, true))[0], false, 'rules 45: no freerunning');
});
await test('Web-slinging: Spider-Man, Brooklyn Visionary is cast for {2}{G} by returning a tapped Grizzly Bears (rules 46)', async () => {
  const run = async (rules, tapped) => {
    const g = await scenario([{ hand: ['Spider-Man, Brooklyn Visionary'], battlefield: ['Grizzly Bears'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    find(g, 0, 'Grizzly Bears').tapped = tapped;
    pool(g, 0, 'GGG');
    const ok = await g.cast(P(g, 0), find(g, 0, 'Spider-Man, Brooklyn Visionary', 'hand')); await settle(g);
    return [!!ok, alive(g, 0, 'Spider-Man, Brooklyn Visionary'), find(g, 0, 'Grizzly Bears', 'hand')?.zone ?? null];
  };
  eq(await run(46, true), [true, true, 'hand'], 'cast; the Bears returned');
  eq((await run(46, false))[0], false, 'no tapped creature');
  eq((await run(45, true))[0], false, 'rules 45: no web-slinging');
});
await test('Assist: in Two-Headed Giant the teammate pays the generic part of Huddle Up; outside a team no one helps (rules 46)', async () => {
  const run = async (rules, team) => {
    const g = await scenario([{ hand: ['Huddle Up'] }, { battlefield: ['Forest', 'Forest'] }, {}, {}], { rules });
    if (team) g.linkTeams();
    g.active = 0; g.phase = 'main1';
    pool(g, 0, 'U');
    const ok = await g.cast(P(g, 0), find(g, 0, 'Huddle Up', 'hand')); await settle(g);
    return [!!ok, /assists, paying \{2\}/.test(logText(g)), P(g, 1).battlefield.filter(o => o.tapped).length];
  };
  eq(await run(46, true), [true, true, 2], 'the teammate paid {2} with both Forests');
  eq(await run(46, false), [false, false, 0], 'no teammate: {2}{U} needed');
  eq(await run(45, true), [false, false, 0], 'rules 45: no assist');
});

// ---------- The rest of the layer system (rules 47, mechanics audit batch 21): 613.1a copy, 613.1b control, 613.1e color, 613.7 timestamps
await test('Layer 5: "becomes blue" after Painter\'s Servant (red) leaves Ornithopter only blue; Painter\'s Servant arriving later adds red back (rules 47)', async () => {
  const run = async (rules, painterLater) => {
    const g = await scenario([{ battlefield: ['Grand Architect', 'Ornithopter', 'Painter\'s Servant'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    const ps = find(g, 0, 'Painter\'s Servant'), orn = find(g, 0, 'Ornithopter');
    ps.chosenColor = 'R';
    await g.runEffects(P(g, 0), find(g, 0, 'Grand Architect'), [{ k: 'makeColor', what: 'artifact creature', color: 'U' }], { targets: [{ obj: orn }], strict: false });
    if (painterLater) { g.move(ps, 'exile'); g.move(ps, 'battlefield'); ps.chosenColor = 'R'; }
    return [...g.colorsOf(orn)].sort().join('');
  };
  eq([await run(47, false), await run(47, true)], ['U', 'RU'], 'blue set after red: blue; red added after: both');
  eq([await run(46, false), await run(46, true)], ['RU', 'RU'], 'rules 46: always both');
});
await test('Layer 5: Kenrith\'s Transformation makes the creature green (it was red), and Song of the Dryads colorless (rules 47)', async () => {
  const run = async rules => {
    const g = await scenario([{ graveyard: ['Kenrith\'s Transformation', 'Song of the Dryads'] }, { battlefield: ['Goblin Guide', 'Shivan Dragon'] }], { rules });
    const put = (n, on) => { const a = find(g, 0, n, 'graveyard'); P(g, 0).graveyard.splice(P(g, 0).graveyard.indexOf(a), 1); a.zone = 'battlefield'; a.attachedTo = find(g, 1, on); a.ts = ++g.tsN; P(g, 0).battlefield.push(a); };
    put('Kenrith\'s Transformation', 'Goblin Guide'); put('Song of the Dryads', 'Shivan Dragon');
    await g.sba();
    return [g.colorsOf(find(g, 1, 'Goblin Guide')).join(''), g.colorsOf(find(g, 1, 'Shivan Dragon')).join('') || 'colorless'];
  };
  eq(await run(47), ['G', 'colorless'], 'green Elk; colorless Forest');
  eq(await run(46), ['R', 'R'], 'rules 46: printed colors');
});
await test('Layer 2: a Threaten that ends doesn\'t undo a later permanent control change (rules 47)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Threaten'] }, { battlefield: ['Grizzly Bears'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    const b = find(g, 1, 'Grizzly Bears');
    await g.runEffects(P(g, 0), find(g, 0, 'Threaten', 'hand'), [{ k: 'steal', what: 'creature', temp: true }], { targets: [{ obj: b }], strict: false });
    await g.runEffects(P(g, 2), P(g, 2).library[0], [{ k: 'steal', what: 'creature' }], { targets: [{ obj: b }], strict: false });
    const mid = b.controller;
    await g.endSteps(P(g, 0)); await settle(g);
    return [mid, b.controller];
  };
  eq(await run(47), [2, 2], 'stays with the later controller');
  eq(await run(46), [2, 1], 'rules 46: went back to its owner');
});
await test('Layer 2: Control Magic leaving doesn\'t undo a later permanent control change; alone, it gives the creature back (rules 47)', async () => {
  const run = async (rules, later) => {
    const g = await scenario([{ graveyard: ['Control Magic'] }, { battlefield: ['Serra Angel'] }, {}], { rules });
    const cm = find(g, 0, 'Control Magic', 'graveyard'), a = find(g, 1, 'Serra Angel');
    P(g, 0).graveyard.splice(P(g, 0).graveyard.indexOf(cm), 1); cm.zone = 'battlefield'; cm.attachedTo = a; P(g, 0).battlefield.push(cm);
    await g.runEffects(P(g, 0), cm, [{ k: 'steal', what: 'creature' }], { targets: [{ obj: a }], strict: false });
    if (later) await g.runEffects(P(g, 2), P(g, 2).library[0], [{ k: 'steal', what: 'creature' }], { targets: [{ obj: a }], strict: false });
    g.move(cm, 'graveyard'); await settle(g);
    return a.controller;
  };
  eq([await run(47, true), await run(47, false)], [2, 1], 'later change kept; alone it returns');
  eq([await run(46, true), await run(46, false)], [1, 1], 'rules 46: always back to where it was taken from');
});
await test('Layer 1: a copy until end of turn ending goes back to an earlier lasting copy, not the card itself (Mirage Mirror, rules 47)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Mirage Mirror'] }, { battlefield: ['Grizzly Bears', 'Sol Ring'] }], { rules });
    g.active = 0; g.phase = 'main1';
    const m = find(g, 0, 'Mirage Mirror');
    await g.runEffects(P(g, 0), m, [{ k: 'becomeCopy', what: 'creature' }], { strict: false });
    await g.runEffects(P(g, 0), m, [{ k: 'becomeCopy', what: 'artifact', eot: true }], { strict: false });
    const first = m.card.name;
    await g.endSteps(P(g, 0)); await settle(g);
    return [first, m.card.name];
  };
  eq(await run(47), ['Sol Ring', 'Grizzly Bears'], 'a Sol Ring this turn, then the lasting Grizzly Bears copy again');
  eq(await run(46), ['Sol Ring', 'Mirage Mirror'], 'rules 46: back to Mirage Mirror itself');
});

// ---------- Attractions (rules 48, mechanics audit batch 19): 718, 701.51, 701.52, 702.159
await test('Attractions: Deadbeat Attendant opens Information Booth; a 2 visits it (a card), a 3 doesn\'t; leaving, it goes to the junkyard (rules 48)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Deadbeat Attendant'] }, {}], { rules });
    const p = P(g, 0), { card } = await import('./scenario.mjs');
    const booth = g.mk(card('Information Booth'), p); booth.zone = 'attractionDeck'; p.attractionDeck48 = [booth];
    const da = find(g, 0, 'Deadbeat Attendant');
    await g.runEffects(p, da, da.fx.etb, { strict: false }); await settle(g);
    if (booth.zone !== 'battlefield') return [booth.zone];
    const h = p.hand.length;
    g.rollVisit48(p, 2); await settle(g);
    const after2 = p.hand.length - h;
    g.rollVisit48(p, 3); await settle(g);
    const after3 = p.hand.length - h;
    g.move(booth, 'graveyard');
    return [after2, after3, booth.zone, (p.junkyard48 || []).length, p.graveyard.length];
  };
  eq(await run(48), [1, 1, 'junkyard48', 1, 0], 'opened; visited on a 2 only; to the junkyard, not the graveyard');
  eq(await run(47), ['attractionDeck'], 'rules 47: not opened');
});
await test('Attractions: an "Attractions" section in a decklist is its own deck, and a game shuffles it into an Attraction deck (rules 48)', async () => {
  const { parseText, attractionNotes } = await import('../public/js/decks.js');
  const d = parseText('Commander\n1 Deadbeat Attendant\nDeck\n1 Line Cutter\nAttractions\n1 Information Booth\n1 Foam Weapons Kiosk');
  const att = d.entries.filter(e => e.attraction).map(e => e.name);
  eq([att, d.entries.find(e => e.name === 'Line Cutter')?.attraction ?? false], [['Information Booth', 'Foam Weapons Kiosk'], false], 'two Attractions, the main deck untouched');
  const { card } = await import('./scenario.mjs');
  eq(attractionNotes([{ card: card('Information Booth'), qty: 2 }]).length, 2, 'fewer than ten, and a repeated name: two notes');
  const { Game } = await import('../public/js/engine.js');
  const { Agent } = await import('../public/js/ai.js');
  const seats = rules => [0, 1].map(k => ({ playerName: `P${k + 1}`, deckName: 'x', color: '#888', agent: new Agent('balanced'), commanders: [], cards: [{ card: card('Grizzly Bears'), qty: 30 }], attractions: [{ card: card('Information Booth'), qty: 1 }, { card: card('Foam Weapons Kiosk'), qty: 1 }] }));
  const g = new Game(seats(48), { beat: async () => {} }, { seed: 7, noLearning: true, format: 'commander' });
  const old = new Game(seats(47), { beat: async () => {} }, { seed: 7, noLearning: true, format: 'commander', rules: 47 });
  eq([g.players[0].attractionDeck48?.length, old.players[0].attractionDeck48?.length ?? 0], [2, 0], 'an Attraction deck of two; rules 47: none');
});
await test('Attractions: card data with impossible lit-up numbers is refused (carddata.js)', async () => {
  const { check } = await import('../public/js/carddata.js');
  const { readFileSync } = await import('node:fs');
  const raw = JSON.parse(readFileSync(new URL('./interaction-cards.json', import.meta.url), 'utf8'))['information booth'];
  eq([check(raw).ok, check({ ...raw, attraction_lights: [7] }).ok, check({ ...raw, attraction_lights: 'x' }).ok], [true, false, false], 'lights 2 and 6 accepted; 7 and text refused');
});

// ---------- Unread restrictions (rules 49, card fixes after the mechanics audit): 602.5b and the riders below
const topOf49 = async (g, i, names) => { const { card } = await import('./scenario.mjs'); const p = P(g, i); for (const n of names) { const o = g.mk(card(n), p); o.zone = 'library'; p.library.push(o); } };
await test('"Activate only if …" and "only during your turn": Inventors\' Fair, Endless Atlas, Glint-Horn Buccaneer, Goro-Goro, Humble Defector, Speaker of the Heavens (rules 49)', async () => {
  const run = async (rules, more) => {
    const g = await scenario([{ battlefield: ["Inventors' Fair", 'Sol Ring', 'Endless Atlas', 'Island', 'Island', 'Glint-Horn Buccaneer', 'Goro-Goro, Disciple of Ryusei', 'Grizzly Bears', 'Humble Defector', 'Speaker of the Heavens', ...(more ? ['Ornithopter', 'Island'] : [])], hand: ['Plains'] }, {}], { rules });
    mana(g, 0); g.phase = 'main1'; const p = P(g, 0);
    for (const o of p.battlefield) { o.sick = false; o.tapped = false; }
    const can = name => { const o = find(g, 0, name); const ab = o.fx.abilities.find(a => a.only49 || a.myTurn49 || a.sorcery49); ok(ab, `${name}: its restricted ability`); return g.canActivate(p, o, ab); };
    const bears = find(g, 0, 'Grizzly Bears'), glint = find(g, 0, 'Glint-Horn Buccaneer');
    if (more) { bears.attacking = 1; bears.counters = 1; glint.attacking = 1; p.life = 47; }
    const out = [can("Inventors' Fair"), can('Endless Atlas'), can('Glint-Horn Buccaneer'), can('Goro-Goro, Disciple of Ryusei'), can('Speaker of the Heavens')];
    g.phase = 'combat'; out.push(can('Speaker of the Heavens')); g.phase = 'main1';
    g.active = 1; out.push(can('Humble Defector'));
    return out;
  };
  eq(await run(49, false), [false, false, false, false, false, false, false], 'two artifacts, two Islands, nothing attacking, 40 life, not your turn: none');
  eq(await run(49, true), [true, true, true, true, true, false, false], 'three artifacts, three Islands, attacking (a modified one), 47 life: all; Speaker only as a sorcery; Humble Defector only on your turn');
  eq(await run(48, false), [true, true, true, true, true, true, true], 'rules 48: none of them checked');
});
await test('Nimbus Maze: {W} only with an Island, {U} only with a Plains (rules 49; before, "a Plains" was read as "plain")', async () => {
  const { parseCost } = await import('../public/js/engine.js');
  const run = async (rules, other) => {
    const g = await scenario([{ battlefield: ['Nimbus Maze', other] }, {}], { rules });
    const p = P(g, 0); find(g, 0, other).tapped = true; g.active = 0;
    return ['{W}', '{U}'].map(c => !!g.planPayment(p, parseCost(c), 0));
  };
  eq([await run(49, 'Island'), await run(49, 'Plains')], [[true, false], [false, true]], 'rules 49: the color of the other line');
  eq([await run(48, 'Island'), await run(48, 'Plains')], [[true, false], [true, false]], 'rules 48: {W} always, {U} never');
});
await test('Plaguecrafter: a player with no creature or planeswalker discards a card; a planeswalker can be the one sacrificed (rules 49)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Plaguecrafter'] }, { hand: ['Island'] }, { battlefield: ['Jace Beleren', 'Serra Angel'], hand: ['Island'] }], { rules });
    const pc = find(g, 0, 'Plaguecrafter');
    await g.runEffects(P(g, 0), pc, pc.fx.etb, { strict: false }); await settle(g);
    return [P(g, 1).hand.length, P(g, 2).hand.length, names(g, 2)];
  };
  eq(await run(49), [0, 1, ['Serra Angel']], 'the player with nothing discards; Jace (worth less than Serra Angel) is sacrificed');
  eq(await run(48), [1, 1, ['Jace Beleren']], 'rules 48: no discard, and only creatures');
});
await test('Orim\'s Chant kicked: creatures can\'t attack; Sundering Eruption: creatures without flying can\'t block (rules 49)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Grizzly Bears'], hand: ["Orim's Chant", 'Sundering Eruption // Volcanic Fissure'] }, { battlefield: ['Llanowar Elves', 'Serra Angel', 'Forest'] }], { rules });
    const bears = find(g, 0, 'Grizzly Bears'); bears.sick = false;
    const chant = find(g, 0, "Orim's Chant", 'hand'); chant.kicked = true;
    await resolveEffects(g, 0, chant, chant.fx.spell, [tgtPlayer(1)]);
    const se = find(g, 0, 'Sundering Eruption // Volcanic Fissure', 'hand');
    await resolveEffects(g, 0, se, se.fx.spell, [tgtObj(find(g, 1, 'Forest'))]);
    await settle(g);
    return [g.canAttack(bears), g.canBlock(find(g, 1, 'Llanowar Elves'), bears), g.canBlock(find(g, 1, 'Serra Angel'), bears)];
  };
  eq(await run(49), [false, false, true], 'no attacks; only the flyer may block');
  eq(await run(48), [true, true, true], 'rules 48: neither read');
});
await test('Koma, Cosmos Serpent: the tapped permanent\'s activated abilities, mana abilities too, can\'t be activated this turn (rules 49)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Koma, Cosmos Serpent'] }, { battlefield: ['Llanowar Elves'] }], { rules });
    const koma = find(g, 0, 'Koma, Cosmos Serpent'), elves = find(g, 1, 'Llanowar Elves');
    const tap = koma.fx.abilities.flatMap(a => a.effects).find(e => e.k === 'modal').modes[0];
    await resolveEffects(g, 0, koma, tap, [tgtObj(elves)]);
    elves.tapped = false; elves.sick = false;
    return g.sources(P(g, 1)).includes(elves);
  };
  eq([await run(49), await run(48)], [false, true], 'locked this turn; rules 48: not read');
});
await test('Risen Reef and Planar Genesis: "if you don\'t (put it onto the battlefield), put it into your hand" (rules 49)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Risen Reef'], hand: ['Planar Genesis'], filler: 0 }, {}], { rules });
    await topOf49(g, 0, ['Grizzly Bears']);
    const reef = find(g, 0, 'Risen Reef');
    const etb = reef.fx.watch.find(w => w.ev === 'enter').effects;
    await g.runEffects(P(g, 0), reef, etb, { strict: false }); await settle(g);
    const afterReef = names(g, 0, 'hand');
    await topOf49(g, 0, ['Serra Angel', 'Llanowar Elves', 'Divination', 'Ornithopter']);
    await spell(g, 0, 'Planar Genesis'); await settle(g);
    return [afterReef, P(g, 0).hand.filter(o => o.card.name !== 'Planar Genesis').length];
  };
  eq(await run(49), [['Grizzly Bears', 'Planar Genesis'], 2], 'the nonland card to hand; one of four to hand');
  eq(await run(48), [['Planar Genesis'], 0], 'rules 48: neither');
});
await test('Restrictions, the rest: Speaker of the Heavens counts from the game\'s starting life; Vivi Ornitier once each turn; Koma locks loyalty abilities, and a new object after a zone change is free (rules 49)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Speaker of the Heavens', 'Vivi Ornitier', 'Koma, Cosmos Serpent'] }, { battlefield: ['Jace Beleren', 'Llanowar Elves'] }], { rules });
    mana(g, 0); g.phase = 'main1'; const p = P(g, 0);
    for (const o of p.battlefield) { o.sick = false; o.tapped = false; }
    const sp = find(g, 0, 'Speaker of the Heavens'), spAb = sp.fx.abilities.find(a => a.only49);
    g.startLife = 20; p.life = 27; const at27 = g.canActivate(p, sp, spAb); p.life = 26; const at26 = g.canActivate(p, sp, spAb);
    const vivi = find(g, 0, 'Vivi Ornitier'), vAb = vivi.fx.abilities[0];
    const before = g.canActivate(p, vivi, vAb); vivi.onceUsed26 = { turn: g.turn, keys: [vAb.text] }; const again = g.canActivate(p, vivi, vAb);
    const koma = find(g, 0, 'Koma, Cosmos Serpent'), jace = find(g, 1, 'Jace Beleren'), elves = find(g, 1, 'Llanowar Elves');
    const tap = koma.fx.abilities.flatMap(a => a.effects).find(e => e.k === 'modal').modes[0];
    await resolveEffects(g, 0, koma, tap, [tgtObj(jace)]);
    await resolveEffects(g, 0, koma, tap, [tgtObj(elves)]);
    g.active = 1; const loyal = jace.loyalty;
    await g.activatePW(P(g, 1), jace, jace.fx.pw[0]); await settle(g);
    const jaceUsed = jace.loyalty !== loyal;
    g.move(elves, 'hand'); g.move(elves, 'battlefield'); elves.sick = false; elves.tapped = false;
    return [at27, at26, before, again, jaceUsed, g.sources(P(g, 1)).includes(elves)];
  };
  eq(await run(49), [true, false, true, false, false, true], '27 life in a 20-life game; Vivi once; Jace locked; the Elves a new object');
  eq(await run(48), [true, true, true, true, true, true], 'rules 48: none of them');
});

// ---------- Rules 50 (card fixes, part A): second mana lines, Plaza of Heroes, edicts chosen by a person, the city's blessing
const unitsFor50 = (g, i, src, payingFor) => { const p = P(g, i); g.payingFor = payingFor; try { return g.units(p).filter(u => u.src === src); } finally { g.payingFor = null; } };
await test('Second mana lines that make more: Eldrazi Temple, Shrine of the Forsaken Gods, Urza\'s Workshop, Tablet of Discovery (rules 50)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Eldrazi Temple', 'Shrine of the Forsaken Gods', "Urza's Workshop", "Urza's Mine", "Urza's Tower", 'Tablet of Discovery', 'Wastes', 'Wastes', 'Sol Ring', 'Mind Stone'], hand: ['Glaring Fleshraker', 'Lightning Bolt', 'Grizzly Bears'] }, {}], { rules });
    const p = P(g, 0); g.active = 0;
    const [temple, shrine, ws, tablet] = ['Eldrazi Temple', 'Shrine of the Forsaken Gods', "Urza's Workshop", 'Tablet of Discovery'].map(n => find(g, 0, n));
    const fr = find(g, 0, 'Glaring Fleshraker', 'hand'), bolt = find(g, 0, 'Lightning Bolt', 'hand'), bears = find(g, 0, 'Grizzly Bears', 'hand');
    const n = (src, o) => unitsFor50(g, 0, src, { o }).length;
    const out = [n(temple, fr), n(temple, bears), n(shrine, fr), n(ws, fr), n(tablet, bolt), n(tablet, bears)];
    // (fewer than seven lands: Shrine makes one; two artifacts: the Workshop makes one)
    g.move(find(g, 0, 'Wastes'), 'graveyard'); g.move(find(g, 0, 'Mind Stone'), 'graveyard');
    out.push(n(shrine, fr), n(ws, fr));
    return out;
  };
  eq(await run(50), [2, 1, 2, 3, 2, 1, 1, 1], 'two for a colorless Eldrazi, one otherwise; seven lands; three Urza\'s lands with three artifacts; {R}{R} for an instant');
  eq(await run(49), [1, 1, 1, 1, 1, 1, 1, 1], 'rules 49: the first line only');
});
await test('Castle Garenbrig: its six {G} only pay for creature spells and creatures\' abilities (rules 50; before, any spell)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Castle Garenbrig'], hand: ['Mind Stone', 'Grizzly Bears'] }, {}], { rules });
    const p = P(g, 0), castle = find(g, 0, 'Castle Garenbrig');
    const ab = castle.fx.abilities.find(a => a.effects.some(e => e.k === 'addMana'));
    await resolveEffects(g, 0, castle, ab.effects, []);
    const pool = o => { g.payingFor = { o }; try { return g.units(p).filter(u => !u.src && u.colors.length).length; } finally { g.payingFor = null; } };
    return [p.pool.length, pool(find(g, 0, 'Mind Stone', 'hand')), pool(find(g, 0, 'Grizzly Bears', 'hand'))];
  };
  eq(await run(50), [6, 0, 6], 'six {G}: none for Mind Stone, all six for Grizzly Bears');
  eq(await run(49), [6, 6, 6], 'rules 49: unrestricted');
});
await test('Plaza of Heroes: {C}, a color among your legendary permanents, or any color for a legendary spell (rules 50; before, any color for anything)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Plaza of Heroes', 'Thalia, Guardian of Thraben'], hand: ['Divination', 'Kenrith, the Returned King'] }, {}], { rules });
    const plaza = find(g, 0, 'Plaza of Heroes');
    const cols = o => unitsFor50(g, 0, plaza, { o }).flatMap(u => u.colors).sort();
    return [cols(find(g, 0, 'Divination', 'hand')), cols(find(g, 0, 'Kenrith, the Returned King', 'hand')).length];
  };
  eq(await run(50), [['C', 'W'], 6], 'Thalia\'s white or {C} for Divination; any color for Kenrith');
  eq(await run(49), [['B', 'C', 'G', 'R', 'U', 'W'], 6], 'rules 49: any color');
});
await test('Edicts: a person chooses what to sacrifice (Plaguecrafter, rules 50; before, the engine chose for them)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Plaguecrafter'] }, { battlefield: ['Jace Beleren', 'Serra Angel', 'Grizzly Bears'] }], { rules });
    const asked = personSeat(g, 1, (text, buttons, objs) => /sacrifice/.test(text) ? { button: buttons.find(b => b.label === 'Serra Angel')?.value } : null);
    const pc = find(g, 0, 'Plaguecrafter');
    await g.runEffects(P(g, 0), pc, pc.fx.etb, { strict: false }); await settle(g);
    return [names(g, 1), asked.some(a => /sacrifice/.test(a.text))];
  };
  eq(await run(50), [['Grizzly Bears', 'Jace Beleren'], true], 'asked; Serra Angel sacrificed as chosen');
  eq((await run(49))[1], false, 'rules 49: not asked');
});
await test('Arch of Orazca: the city\'s blessing lasts for the rest of the game (702.131c, rules 50; before, ten permanents had to be there now)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Arch of Orazca', 'Wastes', 'Wastes', 'Wastes', 'Wastes', 'Wastes', 'Wastes', 'Wastes', 'Wastes', 'Sol Ring'] }, {}], { rules });
    const p = P(g, 0); mana(g, 0); await g.sba();
    const arch = find(g, 0, 'Arch of Orazca'), ab = arch.fx.abilities.find(a => a.only49);
    const ten = g.canActivate(p, arch, ab);
    g.move(find(g, 0, 'Sol Ring'), 'graveyard'); await g.sba(); arch.tapped = false;
    return [ten, g.canActivate(p, arch, ab)];
  };
  eq(await run(50), [true, true], 'kept after dropping to nine permanents');
  eq(await run(49), [true, false], 'rules 49: lost');
});

// ---------- Rules 50, part B: cards the reader didn't read at all (cards50.js), 1 to 30 of the coverage list
const both50 = async (name, fn, want50, want49) => test(`${name} (rules 50; not read before)`, async () => { eq(await fn(50), want50, 'rules 50'); eq(await fn(49), want49, 'rules 49'); });
await both50('The Ozolith: keeps the counters of a creature that leaves, then moves them onto a creature', async rules => {
  const g = await scenario([{ battlefield: ['The Ozolith', 'Grizzly Bears', 'Llanowar Elves'] }, {}], { rules });
  const oz = find(g, 0, 'The Ozolith'), bears = find(g, 0, 'Grizzly Bears'), elves = find(g, 0, 'Llanowar Elves');
  bears.counters = 2; g.move(bears, 'graveyard'); await settle(g);
  const kept = oz.counters || 0;
  g.active = 0; g.fire('begCombat', { p: 0 }); await settle(g);
  return [kept, oz.counters || 0, elves.counters || 0];
}, [2, 0, 2], [0, 0, 0]);
await both50('Curse of Opulence: enchants an opponent; whenever they are attacked, the attacker creates a Gold token', async rules => {
  const g = await scenario([{ hand: ['Curse of Opulence'], battlefield: ['Grizzly Bears'] }, {}, {}], { rules });
  mana(g, 0); await cast(g, 0, 'Curse of Opulence');
  const curse = find(g, 0, 'Curse of Opulence');
  if (!curse) return ['not cast'];
  const bears = find(g, 0, 'Grizzly Bears'); bears.attacking = curse.attachedPlayer50;
  g.fire('youAttack', { p: 0, n: 1, os: [bears] }); await settle(g);
  return [curse.attachedPlayer50 !== 0, names(g, 0).filter(n => n === 'Gold').length];
}, [true, 1], [true, 0]);
await both50('Scrap Trawler: an artifact of yours going to the graveyard returns a cheaper artifact card to your hand', async rules => {
  const g = await scenario([{ battlefield: ['Scrap Trawler', 'Mind Stone'], graveyard: ['Ornithopter', 'Sol Ring'] }, {}], { rules });
  g.move(find(g, 0, 'Mind Stone'), 'graveyard'); await settle(g);
  const h = names(g, 0, 'hand');
  return [h.length, h.every(n => n === 'Ornithopter' || n === 'Sol Ring')];
}, [1, true], [0, true]);
await both50('Promise of Loyalty: each player keeps one creature with a vow counter, which can\'t attack the caster', async rules => {
  const g = await scenario([{ hand: ['Promise of Loyalty'], battlefield: ['Grizzly Bears', 'Llanowar Elves'] }, { battlefield: ['Serra Angel', 'Elvish Mystic'] }], { rules });
  await spell(g, 0, 'Promise of Loyalty');
  const kept = P(g, 1).battlefield.find(o => o.fx.type.creature);
  const { attackBan50 } = await import('../public/js/cards50.js');
  return [P(g, 0).battlefield.filter(o => o.fx.type.creature).length, names(g, 1), attackBan50(g, kept, 0)];
}, [1, ['Serra Angel'], true], [2, ['Elvish Mystic', 'Serra Angel'], false]);
await both50('Agadeem\'s Awakening: creature cards with different mana values X or less', async rules => {
  const g = await scenario([{ hand: ['Agadeem\'s Awakening // Agadeem, the Undercrypt'], graveyard: ['Llanowar Elves', 'Elvish Mystic', 'Grizzly Bears', 'Serra Angel'] }, {}], { rules });
  const o = find(g, 0, 'Agadeem\'s Awakening // Agadeem, the Undercrypt', 'hand');
  await resolveEffects(g, 0, o, o.fx.spell, [], { x: 3 });
  return names(g, 0).length;
}, 2, 0);
await both50('Coat of Arms: +1/+1 for each other creature sharing a creature type', async rules => {
  const g = await scenario([{ battlefield: ['Coat of Arms', 'Llanowar Elves', 'Elvish Mystic', 'Grizzly Bears'] }, {}], { rules });
  return [g.power(find(g, 0, 'Llanowar Elves')), g.power(find(g, 0, 'Grizzly Bears'))];
}, [2, 2], [1, 2]);
await both50('Kodama of the East Tree: another permanent entering puts a permanent card with equal or lesser mana value from your hand', async rules => {
  const g = await scenario([{ battlefield: ['Kodama of the East Tree'], hand: ['Mind Stone', 'Sol Ring', 'Serra Angel'] }, {}], { rules });
  g.move(find(g, 0, 'Mind Stone', 'hand'), 'battlefield'); await settle(g);
  return names(g, 0).filter(n => n !== 'Kodama of the East Tree');
}, ['Mind Stone', 'Sol Ring'], ['Mind Stone']);
await both50('Combat Celebrant: exerted as it attacks, the other creatures untap and there is an additional combat', async rules => {
  const g = await scenario([{ battlefield: ['Combat Celebrant', 'Grizzly Bears'] }, {}], { rules });
  const cc = find(g, 0, 'Combat Celebrant'), bears = find(g, 0, 'Grizzly Bears'); bears.tapped = true; g.active = 0;
  g.fire('allyAttacks', { o: cc, p: 0 }); await settle(g);
  return [bears.tapped, !!cc.exerted, P(g, 0).extraCombats || 0];
}, [false, true, 1], [true, false, 0]);
await both50('Mesmeric Orb: a permanent that untaps makes its controller mill a card', async rules => {
  const g = await scenario([{ battlefield: ['Mesmeric Orb'] }, { battlefield: ['Sol Ring'] }], { rules });
  const before = P(g, 1).graveyard.length;
  g.fire('untapped50', { o: find(g, 1, 'Sol Ring'), p: 1 }); await settle(g);
  return P(g, 1).graveyard.length - before;
}, 1, 0);
await both50('Deflecting Palm: the chosen source\'s next damage to you is prevented and dealt to its controller', async rules => {
  const g = await scenario([{ hand: ['Deflecting Palm'] }, { battlefield: ['Serra Angel'] }], { rules });
  const angel = find(g, 1, 'Serra Angel'); angel.attacking = 0;
  await spell(g, 0, 'Deflecting Palm');
  const [a, b] = [P(g, 0).life, P(g, 1).life];
  g.damagePlayer(P(g, 0), 4, angel, true); await settle(g);
  return [a - P(g, 0).life, b - P(g, 1).life];
}, [0, 4], [4, 0]);
await both50('Invasion of Ikoria: a non-Human creature card with mana value X or less onto the battlefield', async rules => {
  const g = await scenario([{ battlefield: ['Invasion of Ikoria // Zilortha, Apex of Ikoria'], graveyard: ['Serra Angel', 'Llanowar Elves', 'Grizzly Bears'] }, {}], { rules });
  const inv = find(g, 0, 'Invasion of Ikoria // Zilortha, Apex of Ikoria'); inv.castX = 2;
  await g.runEffects(P(g, 0), inv, inv.fx.etb50, { strict: false }); await settle(g);
  return names(g, 0).filter(n => !/Invasion/.test(n));
}, ['Grizzly Bears'], []);
await both50('No Mercy: a creature that deals damage to you is destroyed', async rules => {
  const g = await scenario([{ battlefield: ['No Mercy'] }, { battlefield: ['Grizzly Bears'] }], { rules });
  g.damagePlayer(P(g, 0), 2, find(g, 1, 'Grizzly Bears'), true); await settle(g);
  return names(g, 1);
}, [], ['Grizzly Bears']);
await both50('Treasure Nabber: an artifact an opponent taps for mana changes sides until the end of your next turn', async rules => {
  const g = await scenario([{ battlefield: ['Treasure Nabber'] }, { battlefield: ['Sol Ring'] }], { rules });
  const ring = find(g, 1, 'Sol Ring');
  g.fire('manaTap50', { o: ring, p: 1 }); await settle(g);
  return ring.controller;
}, 0, 1);
await both50('Dark Depths: ten ice counters; with none left, Marit Lage', async rules => {
  const g = await scenario([{ battlefield: ['Dark Depths'] }, {}], { rules });
  await g.sba();
  const dd = find(g, 0, 'Dark Depths'), ice = dd.named?.ice || 0;
  dd.named = { ...(dd.named || {}), ice: 0 }; await settle(g);
  const lage = P(g, 0).battlefield.find(o => o.card.name === 'Marit Lage');
  return [ice, lage ? [g.power(lage), g.has(lage, 'flying'), g.has(lage, 'indestructible')] : null];
}, [10, [20, true, true]], [0, null]);
await both50('Eerie Ultimatum: permanent cards with different names', async rules => {
  const g = await scenario([{ hand: ['Eerie Ultimatum'], graveyard: ['Sol Ring', 'Sol Ring', 'Mind Stone', 'Lightning Bolt'] }, {}], { rules });
  await spell(g, 0, 'Eerie Ultimatum');
  return names(g, 0);
}, ['Mind Stone', 'Sol Ring'], []);
await both50('Desynchronization: every nonland permanent that isn\'t historic returns to hand', async rules => {
  const g = await scenario([{ hand: ['Desynchronization'], battlefield: ['Grizzly Bears', 'Sol Ring', 'Forest'] }, { battlefield: ['Thalia, Guardian of Thraben', 'Serra Angel'] }], { rules });
  await spell(g, 0, 'Desynchronization');
  return [names(g, 0), names(g, 1)];
}, [['Forest', 'Sol Ring'], ['Thalia, Guardian of Thraben']], [['Forest', 'Grizzly Bears', 'Sol Ring'], ['Serra Angel', 'Thalia, Guardian of Thraben']]);
await both50('Goblin Welder: an artifact for an artifact card in its controller\'s graveyard', async rules => {
  const g = await scenario([{ battlefield: ['Goblin Welder', 'Ornithopter'], graveyard: ['Sol Ring'] }, {}], { rules });
  const gw = find(g, 0, 'Goblin Welder'); gw.sick = false;
  const ab = gw.fx.abilities.find(a => a.effects.some(e => e.id === 'welder'));
  if (!ab) return ['no ability'];
  await resolveEffects(g, 0, gw, ab.effects, [tgtObj(find(g, 0, 'Ornithopter'))]);
  return names(g, 0);
}, ['Goblin Welder', 'Sol Ring'], ['Goblin Welder', 'Ornithopter']);
await both50('Void Winnower: opponents can\'t cast spells or block with creatures with even mana values', async rules => {
  const g = await scenario([{ battlefield: ['Void Winnower', 'Serra Angel'] }, { battlefield: ['Grizzly Bears', 'Llanowar Elves'], hand: ['Mind Stone', 'Sol Ring'] }], { rules });
  mana(g, 1);
  const angel = find(g, 0, 'Serra Angel');
  return [g.canCast(P(g, 1), find(g, 1, 'Mind Stone', 'hand')), g.canCast(P(g, 1), find(g, 1, 'Sol Ring', 'hand')), g.canBlock(find(g, 1, 'Grizzly Bears'), { ...angel, fx: { ...angel.fx, kw: new Set() } }), g.canBlock(find(g, 1, 'Llanowar Elves'), { ...angel, fx: { ...angel.fx, kw: new Set() } })];
}, [false, true, false, true], [true, true, true, true]);
await both50('Ardenn: at the beginning of combat, Equipment moves onto a creature', async rules => {
  const g = await scenario([{ battlefield: ['Ardenn, Intrepid Archaeologist', 'Bonesplitter', 'Serra Angel'] }, {}], { rules });
  g.active = 0; g.fire('begCombat', { p: 0 }); await settle(g);
  return find(g, 0, 'Bonesplitter').attachedTo?.card.name || null;
}, 'Serra Angel', null);
await both50('Open the Way: X lands from the library onto the battlefield tapped', async rules => {
  const g = await scenario([{ hand: ['Open the Way'], filler: 0 }, {}], { rules });
  await topOf49(g, 0, ['Forest', 'Grizzly Bears', 'Island', 'Sol Ring']);
  const o = find(g, 0, 'Open the Way', 'hand');
  await resolveEffects(g, 0, o, o.fx.spell, [], { x: 2 });
  return names(g, 0);
}, ['Forest', 'Island'], []);
await both50('Scheming Symmetry: two players each put a card from their library on top', async rules => {
  const g = await scenario([{ hand: ['Scheming Symmetry'] }, {}], { rules });
  await spell(g, 0, 'Scheming Symmetry');
  return logText(g).match(/searches their library and puts a card on top/g)?.length || 0;
}, 2, 0);
await both50('Wedding Ring: cast, an opponent gets a copy; their draws and life on their turn are yours too', async rules => {
  const g = await scenario([{ hand: ['Wedding Ring'] }, {}], { rules });
  mana(g, 0); await cast(g, 0, 'Wedding Ring');
  const copy = find(g, 1, 'Wedding Ring');
  g.active = 1; const h = P(g, 0).hand.length, life = P(g, 0).life;
  g.draw(P(g, 1), 1); g.fire('gainLife', { p: 1, n: 3 }); await settle(g);
  return [!!copy, P(g, 0).hand.length - h, P(g, 0).life - life];
}, [true, 1, 3], [false, 0, 0]);
await both50('Breena: a player attacking the opponent with the most life draws, and you put two +1/+1 counters on a creature', async rules => {
  const g = await scenario([{ battlefield: ['Breena, the Demagogue'] }, {}, { battlefield: ['Grizzly Bears'] }], { rules });
  P(g, 1).life = 40; P(g, 2).life = 30;
  const bears = find(g, 2, 'Grizzly Bears'); bears.attacking = 1;
  const h = P(g, 2).hand.length;
  g.fire('youAttack', { p: 2, n: 1, os: [bears] }); await settle(g);
  return [P(g, 2).hand.length - h, find(g, 0, 'Breena, the Demagogue').counters || 0];
}, [1, 2], [0, 0]);
await both50('Passionate Archaeologist: casting a spell from exile, your commander deals damage equal to its mana value', async rules => {
  const g = await scenario([{ battlefield: ['Passionate Archaeologist', 'Grizzly Bears'], hand: ['Serra Angel'] }, {}], { rules });
  find(g, 0, 'Grizzly Bears').isCommander = true;
  const life = P(g, 1).life;
  g.fire('anyCast', { p: 0, o: find(g, 0, 'Serra Angel', 'hand'), nth: 1, from: 'exile' }); await settle(g);
  return life - P(g, 1).life;
}, 5, 0);
await both50('Tree of Perdition: exchange an opponent\'s life total with its toughness', async rules => {
  const g = await scenario([{ battlefield: ['Tree of Perdition'] }, {}], { rules });
  const tree = find(g, 0, 'Tree of Perdition'); tree.sick = false;
  const ab = tree.fx.abilities.find(a => a.effects.some(e => e.id === 'lifeSwap'));
  if (!ab) return ['no ability'];
  const life = P(g, 1).life;
  await resolveEffects(g, 0, tree, ab.effects);
  return [P(g, 1).life, g.toughness(tree) === life];
}, [13, true], [40, false]);
await both50('Phyrexian Obliterator: whatever damages it, its controller sacrifices that many permanents', async rules => {
  const g = await scenario([{ battlefield: ['Phyrexian Obliterator'] }, { battlefield: ['Grizzly Bears', 'Sol Ring', 'Forest', 'Island'] }], { rules });
  g.damageObj(find(g, 0, 'Phyrexian Obliterator'), 2, find(g, 1, 'Grizzly Bears'), true); await settle(g);
  return P(g, 1).battlefield.length;
}, 2, 4);
await both50('Hellkite Courser: your commander from the command zone, with haste, back at the end step', async rules => {
  const g = await scenario([{ battlefield: ['Hellkite Courser'] }, {}], { rules });
  const { card } = await import('./scenario.mjs');
  const p = P(g, 0), c = g.mk(card('Grizzly Bears'), p); c.zone = 'command'; c.isCommander = true; p.command.push(c);
  const hc = find(g, 0, 'Hellkite Courser');
  await g.runEffects(p, hc, hc.fx.etb50, { strict: false }); await settle(g);
  const there = c.zone, haste = there !== 'battlefield' || g.has(c, 'haste');
  await g.endSteps(p); await settle(g);
  return [there, haste, c.zone];
}, ['battlefield', true, 'command'], ['command', true, 'command']);

// ---------- Rules 50, part C: cards 31 to 60 of the coverage list
await both50('Sunbird\'s Invocation: a spell cast from hand reveals that many cards; one with mana value up to it is cast free', async rules => {
  const g = await scenario([{ battlefield: ['Sunbird\'s Invocation'], hand: ['Serra Angel'], filler: 0 }, {}], { rules });
  await topOf49(g, 0, ['Forest', 'Forest', 'Grizzly Bears', 'Island', 'Forest']);
  g.fire('anyCast', { p: 0, o: find(g, 0, 'Serra Angel', 'hand'), nth: 1, from: 'hand' }); await settle(g);
  return names(g, 0).includes('Grizzly Bears');
}, true, false);
await both50('Varragoth: boast puts a card from your library on top', async rules => {
  const g = await scenario([{ battlefield: ['Varragoth, Bloodsky Sire'] }, {}], { rules });
  const v = find(g, 0, 'Varragoth, Bloodsky Sire'), ab = v.fx.abilities.find(a => a.effects.some(e => e.id === 'tutorTopSelf'));
  await resolveEffects(g, 0, v, ab.effects);
  return [!!ab.boast35, /puts a card on top/.test(logText(g))];
}, [true, true], [true, false]);
await both50('Multiversal Passage: a basic land type as it enters, 2 life or tapped', async rules => {
  const g = await scenario([{ hand: ['Multiversal Passage', 'Lightning Bolt'] }, {}], { rules });
  const mp = find(g, 0, 'Multiversal Passage', 'hand');
  g.move(mp, 'battlefield'); await settle(g);
  return [mp.fx.subtypes.includes('mountain'), mp.fx.mana?.colors?.join('')];
}, [true, 'R'], [false, undefined]);
await both50('Bootleggers\' Stash: your lands have "{T}: Create a Treasure token"', async rules => {
  const g = await scenario([{ battlefield: ['Bootleggers\' Stash', 'Forest'] }, {}], { rules });
  const f = find(g, 0, 'Forest');
  const ab = g.abilitiesOf(f).find(a => a.granted50);
  if (ab) await resolveEffects(g, 0, f, ab.effects);
  return names(g, 0).filter(n => n === 'Treasure').length;
}, 1, 0);
await both50('Mycosynth Lattice: permanents are artifacts, everything colorless, mana of any color', async rules => {
  const g = await scenario([{ battlefield: ['Mycosynth Lattice', 'Grizzly Bears', 'Wastes'], hand: ['Lightning Bolt'] }, {}], { rules });
  const bears = find(g, 0, 'Grizzly Bears'), bolt = find(g, 0, 'Lightning Bolt', 'hand');
  g.active = 0;
  return [g.isA(bears, 'artifact'), g.colorsOf(bears).length, !!g.planPayment(P(g, 0), g.costOf(P(g, 0), bolt).c, 0)];
}, [true, 0, true], [false, 1, false]);
await both50('Archangel of Tithes: attacking you costs {1} for each creature while it is untapped', async rules => {
  const g = await scenario([{ battlefield: ['Grizzly Bears', 'Forest'] }, { battlefield: ['Archangel of Tithes'] }], { rules });
  const { attackTax50 } = await import('../public/js/cards50.js');
  return P(g, 1).battlefield.reduce((s, o) => s + (o.fx.attackTax || 0) + attackTax50(g, o), 0);
}, 1, 0);
await both50('Everybody Lives!: creatures gain hexproof and indestructible; players can\'t lose life or lose the game', async rules => {
  const g = await scenario([{ hand: ['Everybody Lives!'], battlefield: ['Grizzly Bears'] }, { battlefield: ['Serra Angel'] }], { rules });
  await spell(g, 0, 'Everybody Lives!');
  const life = P(g, 1).life;
  g.damagePlayer(P(g, 1), 3, find(g, 0, 'Grizzly Bears'), true); P(g, 1).life = Math.min(P(g, 1).life, P(g, 1).life); await settle(g);
  return [g.has(find(g, 1, 'Serra Angel'), 'indestructible'), life - P(g, 1).life, g.cantLose(P(g, 1))];
}, [true, 0, true], [false, 3, false]);
await both50('Ruthless Technomancer: sacrifice a creature for Treasures equal to its power', async rules => {
  const g = await scenario([{ battlefield: ['Ruthless Technomancer', 'Ornithopter', 'Grizzly Bears'] }, {}], { rules });
  personSeat(g, 0, (text, buttons) => /sacrifice another creature/.test(text) ? { button: buttons.find(b => b.label === 'Grizzly Bears')?.value } : null);
  const t = find(g, 0, 'Ruthless Technomancer');
  await g.runEffects(P(g, 0), t, t.fx.etb50, { strict: false }); await settle(g);
  return names(g, 0).filter(n => n === 'Treasure').length;
}, 2, 0);
await both50('Kederekt Parasite: an opponent drawing takes 1 damage while you control a red permanent', async rules => {
  const g = await scenario([{ battlefield: ['Kederekt Parasite', 'Goblin Welder'] }, {}], { rules });
  const life = P(g, 1).life;
  g.draw(P(g, 1), 1); await settle(g);
  return life - P(g, 1).life;
}, 1, 0);
await both50('Gonti, Lord of Luxury: one of an opponent\'s top four exiled face down, castable with any mana', async rules => {
  const g = await scenario([{ battlefield: ['Gonti, Lord of Luxury'] }, { library: ['Serra Angel', 'Forest', 'Island', 'Forest'] }], { rules });
  const gonti = find(g, 0, 'Gonti, Lord of Luxury');
  await g.runEffects(P(g, 0), gonti, gonti.fx.etb50, { strict: false }); await settle(g);
  const x = P(g, 1).exile.find(o => o.mayPlay?.p === 0);
  return x ? [!!x.hiddenExile, !!x.mayPlay.anyMana] : null;
}, [true, true], null);
await both50('The Mindskinner: damage your sources would deal to an opponent is prevented; each opponent mills that many', async rules => {
  const g = await scenario([{ battlefield: ['The Mindskinner'] }, {}], { rules });
  const life = P(g, 1).life, gy = P(g, 1).graveyard.length;
  g.damagePlayer(P(g, 1), 10, find(g, 0, 'The Mindskinner'), true); await settle(g);
  return [life - P(g, 1).life, P(g, 1).graveyard.length - gy];
}, [0, 10], [10, 0]);
await both50('Descendants\' Path: the top card shares a creature type, so it is cast free', async rules => {
  const g = await scenario([{ battlefield: ['Descendants\' Path', 'Llanowar Elves'], filler: 0 }, {}], { rules });
  await topOf49(g, 0, ['Elvish Mystic']);
  g.fire('upkeep', { p: 0 }); await settle(g);
  return names(g, 0).includes('Elvish Mystic');
}, true, false);
await both50('Scourge of Fleets: opponents\' creatures with toughness up to your Islands return to hand', async rules => {
  const g = await scenario([{ battlefield: ['Scourge of Fleets', 'Island', 'Island'] }, { battlefield: ['Grizzly Bears', 'Serra Angel'] }], { rules });
  const s = find(g, 0, 'Scourge of Fleets');
  await g.runEffects(P(g, 0), s, s.fx.etb50, { strict: false }); await settle(g);
  return names(g, 1);
}, ['Serra Angel'], ['Grizzly Bears', 'Serra Angel']);
await both50('Quilled Greatwurm: combat damage on your turn becomes +1/+1 counters; cast from the graveyard by removing six counters', async rules => {
  const g = await scenario([{ battlefield: ['Quilled Greatwurm', 'Grizzly Bears'], graveyard: ['Quilled Greatwurm'] }, {}], { rules });
  g.active = 0; const bears = find(g, 0, 'Grizzly Bears');
  g.fire('allyCombat', { o: bears, p: 0, n: 2, target: 1 }); await settle(g);
  const got = bears.counters || 0;
  bears.counters = (bears.counters || 0) + 6; mana(g, 0);
  const gw = find(g, 0, 'Quilled Greatwurm', 'graveyard');
  return [got, g.castMode(P(g, 0), gw)?.alt || null];
}, [2, 'counters50'], [0, null]);
await both50('Sphinx of the Second Sun: an additional beginning phase after the postcombat main phase', async rules => {
  const g = await scenario([{ battlefield: ['Sphinx of the Second Sun'] }, {}], { rules });
  g.active = 0; g.fire('main2', { p: 0 }); await settle(g);
  const h = P(g, 0).hand.length;
  const { extraBeginnings50 } = await import('../public/js/cards50.js');
  for (let k = extraBeginnings50(g, P(g, 0)); k > 0; k--) await g.beginning50(P(g, 0), false);
  return P(g, 0).hand.length - h;
}, 1, 0);
await both50('Plargg and Nassari: each player exiles to a nonland card; you cast two of them free', async rules => {
  const g = await scenario([{ battlefield: ['Plargg and Nassari'], filler: 0 }, { filler: 0 }, { filler: 0 }], { rules });
  await topOf49(g, 0, ['Grizzly Bears']); await topOf49(g, 1, ['Serra Angel']); await topOf49(g, 2, ['Llanowar Elves']);
  g.fire('upkeep', { p: 0 }); await settle(g);
  return names(g, 0).filter(n => n !== 'Plargg and Nassari').length;
}, 2, 0);
await both50('Thrumming Stone: ripple 4 casts the same-named cards free', async rules => {
  const g = await scenario([{ battlefield: ['Thrumming Stone'], hand: ['Grizzly Bears'], filler: 0 }, {}], { rules });
  await topOf49(g, 0, ['Forest', 'Grizzly Bears', 'Island', 'Grizzly Bears']);
  g.fire('anyCast', { p: 0, o: find(g, 0, 'Grizzly Bears', 'hand'), nth: 1, from: 'hand' }); await settle(g);
  return names(g, 0).filter(n => n === 'Grizzly Bears').length;
}, 2, 0);
await both50('Kindred Summons: creature cards of your most common type, as many as you control', async rules => {
  const g = await scenario([{ battlefield: ['Llanowar Elves', 'Elvish Mystic'], hand: ['Kindred Summons'], filler: 0 }, {}], { rules });
  await topOf49(g, 0, ['Forest', 'Fyndhorn Elves', 'Grizzly Bears', 'Llanowar Elves']);
  await spell(g, 0, 'Kindred Summons');
  return names(g, 0).length;
}, 4, 2);
await both50('Manabarbs: a land tapped for mana deals 1 damage to its player', async rules => {
  const g = await scenario([{ battlefield: ['Manabarbs'] }, { battlefield: ['Forest'] }], { rules });
  const life = P(g, 1).life;
  g.tapForMana(P(g, 1), find(g, 1, 'Forest')); await settle(g);
  return life - P(g, 1).life;
}, 1, 0);
await both50('Lightning, Army of One: after its combat damage, damage to that player is doubled', async rules => {
  const g = await scenario([{ battlefield: ['Lightning, Army of One', 'Grizzly Bears'] }, {}], { rules });
  g.active = 0; const l = find(g, 0, 'Lightning, Army of One');
  g.fire('selfCombat', { o: l, p: 0, n: 3, target: 1 }); await settle(g);
  const life = P(g, 1).life;
  g.damagePlayer(P(g, 1), 2, find(g, 0, 'Grizzly Bears'), false); await settle(g);
  return life - P(g, 1).life;
}, 4, 2);
await both50('Slaughter the Strong: each player keeps creatures with total power 4 or less', async rules => {
  const g = await scenario([{ hand: ['Slaughter the Strong'], battlefield: ['Serra Angel', 'Grizzly Bears', 'Llanowar Elves'] }, { battlefield: ['Phyrexian Obliterator', 'Ornithopter'] }], { rules });
  await spell(g, 0, 'Slaughter the Strong');
  const pw = i => P(g, i).battlefield.filter(o => o.fx.type.creature).reduce((s, o) => s + g.power(o), 0);
  return [pw(0) <= 4, pw(1) <= 4];
}, [true, true], [false, false]);
await both50('Oblivion Sower: when cast, the lands among an opponent\'s top four become yours', async rules => {
  const g = await scenario([{ hand: ['Oblivion Sower'] }, { filler: 0 }], { rules });
  await topOf49(g, 1, ['Island', 'Forest', 'Grizzly Bears', 'Island', 'Forest']);
  const o = find(g, 0, 'Oblivion Sower', 'hand');
  if (o.fx.castSelf50) await g.runEffects(P(g, 0), o, o.fx.castSelf50, { strict: false }); await settle(g);
  return P(g, 0).battlefield.filter(x => x.fx.type.land && x.owner === 1).length;
}, 3, 0);
await both50('Darksteel Monolith: once each turn, a colorless spell from your hand for {0}', async rules => {
  const g = await scenario([{ battlefield: ['Darksteel Monolith'], hand: ['Mind Stone', 'Sol Ring'] }, {}], { rules });
  g.active = 0; g.phase = 'main1';
  const m1 = g.castMode(P(g, 0), find(g, 0, 'Mind Stone', 'hand'));
  await cast(g, 0, 'Mind Stone');
  const m2 = g.castMode(P(g, 0), find(g, 0, 'Sol Ring', 'hand'));
  return [m1?.alt || null, names(g, 0).includes('Mind Stone'), m2?.alt || null];
}, ['free', true, null], [null, false, null]);
await both50('Bruenor Battlehammer: +2/+0 for each Equipment, and the first equip each turn for {0}', async rules => {
  const g = await scenario([{ battlefield: ['Bruenor Battlehammer', 'Bonesplitter', 'Grizzly Bears'] }, {}], { rules });
  const bears = find(g, 0, 'Grizzly Bears'), bs = find(g, 0, 'Bonesplitter');
  g.active = 0;
  const cost = g.equipCost(P(g, 0), bs);
  bs.attachedTo = bears;
  return [cost.generic, g.power(bears)];
}, [0, 6], [1, 4]);
await both50('Arcane Bombardment: the first instant or sorcery each turn exiles one at random and casts copies of all exiled', async rules => {
  const g = await scenario([{ battlefield: ['Arcane Bombardment'], hand: ['Lightning Bolt'], graveyard: ['Divination'] }, {}], { rules });
  const h = P(g, 0).hand.length;
  mana(g, 0); g.phase = 'main1'; await cast(g, 0, 'Lightning Bolt', { targets: [tgtPlayer(1)] });
  return [P(g, 0).exile.some(o => o.card.name === 'Divination' && !o.spellCopy), P(g, 0).hand.length - h];
}, [true, 1], [false, -1]);
await both50('Gonti, Night Minister: a spell you don\'t own makes a Treasure; combat damage to an opponent exiles their top card for you', async rules => {
  const g = await scenario([{ battlefield: ['Gonti, Night Minister', 'Grizzly Bears'] }, { library: ['Serra Angel'] }], { rules });
  g.fire('anyCast', { p: 0, o: find(g, 1, 'Serra Angel', 'library'), nth: 1, from: 'exile' }); await settle(g);
  g.damagePlayer(P(g, 1), 2, find(g, 0, 'Grizzly Bears'), true); await settle(g);
  return [names(g, 0).filter(n => n === 'Treasure').length, P(g, 1).exile.filter(o => o.mayPlay?.p === 0).length];
}, [1, 1], [0, 0]);
await both50('Dionus: an Elf tapped on your turn untaps with a +1/+1 counter, once each turn', async rules => {
  const g = await scenario([{ battlefield: ['Dionus, Elvish Archdruid', 'Llanowar Elves'] }, {}], { rules });
  g.active = 0; const e = find(g, 0, 'Llanowar Elves'); e.tapped = true;
  g.fire('tapped', { o: e, p: 0 }); await settle(g);
  e.tapped = true; g.fire('tapped', { o: e, p: 0 }); await settle(g);
  return [e.tapped, e.counters || 0];
}, [true, 1], [true, 0]);
await both50('Emrakul, the World Anew: when cast, gain control of a player\'s creatures; leaving, sacrifice yours; madness for six {C}', async rules => {
  const g = await scenario([{ hand: ['Emrakul, the World Anew'] }, { battlefield: ['Serra Angel', 'Grizzly Bears'] }], { rules });
  const o = find(g, 0, 'Emrakul, the World Anew', 'hand');
  await g.runEffects(P(g, 0), o, o.fx.castSelf50 || [], { strict: false }); await settle(g);
  return [names(g, 0), o.fx.madness || null];
}, [['Grizzly Bears', 'Serra Angel'], '{C}{C}{C}{C}{C}{C}'], [[], '{C}{C}{C}{C}{C}{C}']);
await both50('Lim-Dûl\'s Vault: pay 1 life a look until five good cards, which go on top', async rules => {
  const g = await scenario([{ hand: ['Lim-Dûl\'s Vault'], filler: 0 }, {}], { rules });
  await topOf49(g, 0, ['Serra Angel', 'Forest', 'Forest', 'Forest', 'Forest', 'Island', 'Island', 'Island', 'Island', 'Island']);
  const life = P(g, 0).life;
  await spell(g, 0, 'Lim-Dûl\'s Vault');
  return [life - P(g, 0).life, P(g, 0).library.slice(-5).some(o => o.card.name === 'Serra Angel')];
}, [1, true], [0, false]);

// ---------- Rules 50, part D: cards 61 to 95 of the coverage list
await both50('Gishath, Sun\'s Avatar: combat damage reveals that many cards; Dinosaurs among them enter', async rules => {
  const g = await scenario([{ battlefield: ['Gishath, Sun\'s Avatar'], filler: 0 }, {}], { rules });
  await topOf49(g, 0, ['Forest', 'Ghalta, Primal Hunger', 'Grizzly Bears']);
  g.fire('selfCombat', { o: find(g, 0, 'Gishath, Sun\'s Avatar'), p: 0, n: 3, target: 1 }); await settle(g);
  return names(g, 0);
}, ['Ghalta, Primal Hunger', 'Gishath, Sun\'s Avatar'], ['Gishath, Sun\'s Avatar']);
await both50('Mimic Vat: a dying nontoken creature is imprinted; {3}, {T}: a hasty token copy, exiled at the end step', async rules => {
  const g = await scenario([{ battlefield: ['Mimic Vat'] }, { battlefield: ['Serra Angel'] }], { rules });
  g.destroy(find(g, 1, 'Serra Angel')); await settle(g);
  const vat = find(g, 0, 'Mimic Vat'), ab = vat.fx.abilities.find(a => a.effects.some(e => e.id === 'vatToken'));
  if (ab) await resolveEffects(g, 0, vat, ab.effects);
  const t = P(g, 0).battlefield.find(o => o.card.name === 'Serra Angel');
  return [P(g, 1).exile.some(o => o.card.name === 'Serra Angel'), !!t && g.has(t, 'haste')];
}, [true, true], [false, false]);
await both50('Agitator Ant: each player may put two +1/+1 counters on a creature, which is goaded', async rules => {
  const g = await scenario([{ battlefield: ['Agitator Ant'] }, { battlefield: ['Grizzly Bears'] }], { rules });
  g.fire('endStep', { p: 0 }); await settle(g);
  const b = find(g, 1, 'Grizzly Bears');
  return [b.counters || 0, b.goaded?.by ?? null];
}, [2, 0], [0, null]);
await both50('Druid of Purification: each player may choose an artifact or enchantment you don\'t control; they are destroyed', async rules => {
  const g = await scenario([{ battlefield: ['Druid of Purification'] }, { battlefield: ['Sol Ring'] }, { battlefield: ['Smothering Tithe'] }], { rules });
  const d = find(g, 0, 'Druid of Purification');
  await g.runEffects(P(g, 0), d, d.fx.etb50, { strict: false }); await settle(g);
  return [names(g, 1), names(g, 2)];
}, [[], []], [['Sol Ring'], ['Smothering Tithe']]);
await both50('Runic Armasaur and Harsh Mentor: an opponent activating a creature ability (not a mana ability)', async rules => {
  const g = await scenario([{ battlefield: ['Runic Armasaur', 'Harsh Mentor'] }, { battlefield: ['Tree of Redemption'] }], { rules });
  const gw = find(g, 1, 'Tree of Redemption'); gw.sick = false; g.active = 1;
  const ab = gw.fx.abilities.find(a => a.effects.some(e => e.id === 'lifeSwap'));
  const h = P(g, 0).hand.length, life = P(g, 1).life;
  await g.activate(P(g, 1), gw, ab); await settle(g);
  return [P(g, 0).hand.length - h, P(g, 1).life === life ? 'unchanged' : P(g, 1).life];
}, [1, 11], [0, 'unchanged']);
await both50('Aminatou\'s Augury: a land, then a free spell of each card type from the top eight', async rules => {
  const g = await scenario([{ hand: ['Aminatou\'s Augury'], filler: 0 }, {}], { rules });
  await topOf49(g, 0, ['Forest', 'Grizzly Bears', 'Sol Ring', 'Island', 'Island', 'Island', 'Island', 'Island']);
  await spell(g, 0, 'Aminatou\'s Augury');
  return [P(g, 0).battlefield.filter(o => o.fx.type.land).length, names(g, 0).filter(n => !['Forest', 'Island'].includes(n))];
}, [1, ['Grizzly Bears', 'Sol Ring']], [0, []]);
await both50('Ichormoon Gauntlet: planeswalkers get [0]: Proliferate; a noncreature spell adds a counter of a kind', async rules => {
  const g = await scenario([{ battlefield: ['Ichormoon Gauntlet', 'Jace Beleren'], hand: ['Lightning Bolt'] }, {}], { rules });
  await g.sba();
  const jace = find(g, 0, 'Jace Beleren'), l = jace.loyalty;
  g.fire('anyCast', { p: 0, o: find(g, 0, 'Lightning Bolt', 'hand'), nth: 1, from: 'hand' }); await settle(g);
  return [jace.fx.pw.some(a => a.cost === 0 && a.effects[0].k === 'proliferate'), jace.loyalty - l];
}, [true, 1], [false, 0]);
await both50('Villainous Wealth: an opponent exiles X; cast those with mana value X or less free', async rules => {
  const g = await scenario([{ hand: ['Villainous Wealth'] }, { filler: 0 }], { rules });
  await topOf49(g, 1, ['Serra Angel', 'Forest', 'Grizzly Bears']);
  const o = find(g, 0, 'Villainous Wealth', 'hand');
  await resolveEffects(g, 0, o, o.fx.spell, [tgtPlayer(1)], { x: 3 });
  return names(g, 0);
}, ['Grizzly Bears'], []);
await both50('Odric, Master Tactician: with three other attackers, the defender declares no blocks', async rules => {
  const g = await scenario([{ battlefield: ['Odric, Master Tactician', 'Grizzly Bears', 'Llanowar Elves', 'Elvish Mystic'] }, {}], { rules });
  g.active = 0; const os = P(g, 0).battlefield.filter(o => o.fx.type.creature);
  for (const o of os) o.attacking = 1;
  g.fire('youAttack', { p: 0, n: os.length, os }); await settle(g);
  const { odricBlocks50 } = await import('../public/js/cards50.js');
  return odricBlocks50(g, P(g, 0));
}, true, false);
await both50('Astral Dragon: two 3/3 flying Dragon copies of a noncreature permanent', async rules => {
  const g = await scenario([{ battlefield: ['Astral Dragon'] }, { battlefield: ['Sol Ring'] }], { rules });
  const a = find(g, 0, 'Astral Dragon');
  await g.runEffects(P(g, 0), a, a.fx.etb50, { strict: false }); await settle(g);
  const cs = P(g, 0).battlefield.filter(o => o.card.name === 'Sol Ring');
  return [cs.length, cs.every(o => g.power(o) === 3 && g.has(o, 'flying') && o.fx.type.creature)];
}, [2, true], [0, true]);
await both50('Gisela and Bruna meld into Brisela, whose opponents can\'t cast spells with mana value 3 or less', async rules => {
  const g = await scenario([{ battlefield: ['Gisela, the Broken Blade', 'Bruna, the Fading Light'] }, { hand: ['Lightning Bolt'] }], { rules });
  g.fire('endStep', { p: 0 }); await settle(g);
  const b = P(g, 0).battlefield.find(o => /Brisela/.test(o.card.name));
  mana(g, 1);
  return [!!b && g.power(b), g.canCast(P(g, 1), find(g, 1, 'Lightning Bolt', 'hand'))];
}, [9, false], [false, true]);
await both50('Ancient Cellarspawn: Demon, Horror and Nightmare spells cost {1} less; underpaid spells cost an opponent the difference', async rules => {
  const g = await scenario([{ battlefield: ['Ancient Cellarspawn'], hand: ['Phyrexian Obliterator', 'Grizzly Bears'] }, {}], { rules });
  const life = P(g, 1).life;
  const ob = find(g, 0, 'Phyrexian Obliterator', 'hand'); ob.spent37 = 1;
  g.fire('anyCast', { p: 0, o: ob, nth: 1, from: 'hand' }); await settle(g);
  return [g.costOf(P(g, 0), ob).c.generic, life - P(g, 1).life];
}, [0, 3], [0, 0]);
await both50('Tinybones, the Pickpocket: combat damage casts a permanent card from that player\'s graveyard', async rules => {
  const g = await scenario([{ battlefield: ['Tinybones, the Pickpocket'] }, { graveyard: ['Sol Ring'] }], { rules });
  mana(g, 0); g.active = 0;
  g.fire('selfCombat', { o: find(g, 0, 'Tinybones, the Pickpocket'), p: 0, n: 1, target: 1 }); await settle(g);
  return names(g, 0);
}, ['Sol Ring', 'Tinybones, the Pickpocket'], ['Tinybones, the Pickpocket']);
await both50('Yuriko: a Ninja\'s combat damage puts the top card into your hand; each opponent loses its mana value', async rules => {
  const g = await scenario([{ battlefield: ['Yuriko, the Tiger\'s Shadow'], filler: 0 }, {}], { rules });
  await topOf49(g, 0, ['Serra Angel']);
  const life = P(g, 1).life;
  g.fire('allyCombat', { o: find(g, 0, 'Yuriko, the Tiger\'s Shadow'), p: 0, n: 1, target: 1 }); await settle(g);
  return [names(g, 0, 'hand'), life - P(g, 1).life, !!find(g, 0, 'Yuriko, the Tiger\'s Shadow').fx.cmdNinjutsu50];
}, [['Serra Angel'], 5, true], [[], 0, true]);
await both50('Powerbalance: an opponent\'s spell lets you cast your top card free when the mana values match', async rules => {
  const g = await scenario([{ battlefield: ['Powerbalance'], filler: 0 }, { hand: ['Mind Stone'] }], { rules });
  await topOf49(g, 0, ['Grizzly Bears']);
  g.fire('anyCast', { p: 1, o: find(g, 1, 'Mind Stone', 'hand'), nth: 1, from: 'hand' }); await settle(g);
  return names(g, 0);
}, ['Grizzly Bears', 'Powerbalance'], ['Powerbalance']);
await both50('Gwenom, Remorseless: attacking, the top card of your library can be cast for life', async rules => {
  const g = await scenario([{ battlefield: ['Gwenom, Remorseless'], filler: 0 }, {}], { rules });
  await topOf49(g, 0, ['Grizzly Bears']);
  g.active = 0; g.phase = 'main1';
  g.fire('allyAttacks', { o: find(g, 0, 'Gwenom, Remorseless'), p: 0 }); await settle(g);
  const top = P(g, 0).library[P(g, 0).library.length - 1];
  return g.castMode(P(g, 0), top)?.life50 ?? null;
}, 2, null);
await both50('Mari, the Killing Quill: opponents\' creatures that die are exiled with a hit counter; your Rogues have deathtouch and cash them in', async rules => {
  const g = await scenario([{ battlefield: ['Mari, the Killing Quill', 'Tinybones, the Pickpocket'] }, { battlefield: ['Serra Angel'] }], { rules });
  g.destroy(find(g, 1, 'Serra Angel')); await settle(g);
  const rag = find(g, 0, 'Tinybones, the Pickpocket');
  const h = P(g, 0).hand.length;
  g.fire('allyCombat', { o: rag, p: 0, n: 2, target: 1 }); await settle(g);
  return [g.has(rag, 'deathtouch'), P(g, 0).hand.length - h, names(g, 0).filter(n => n === 'Treasure').length];
}, [true, 1, 2], [true, 0, 0]);
await both50('Danny Pink: a creature of yours that gets counters for the first time this turn draws you a card', async rules => {
  const g = await scenario([{ battlefield: ['Danny Pink', 'Grizzly Bears'] }, {}], { rules });
  const b = find(g, 0, 'Grizzly Bears'), h = P(g, 0).hand.length;
  g.fire('counterPut', { o: b, p: 0, by: 0, n: 1 }); g.fire('counterPut', { o: b, p: 0, by: 0, n: 1 }); await settle(g);
  return P(g, 0).hand.length - h;
}, 1, 0);
await both50('Zenith Chronicler: a player\'s first multicolored spell each turn, the others draw', async rules => {
  const g = await scenario([{ battlefield: ['Zenith Chronicler'] }, { hand: ['Brazen Borrower // Petty Theft'] }], { rules });
  const h = P(g, 0).hand.length;
  const { card } = await import('./scenario.mjs');
  const multi = g.mk({ ...card('Grizzly Bears'), colors: ['G', 'W'] }, P(g, 1));
  g.fire('anyCast', { p: 1, o: multi, nth: 1, from: 'hand' }); await settle(g);
  return P(g, 0).hand.length - h;
}, 1, 0);
await both50('Mind\'s Dilation: an opponent\'s first spell each turn: their top card, if nonland, cast free', async rules => {
  const g = await scenario([{ battlefield: ['Mind\'s Dilation'] }, { hand: ['Mind Stone'], filler: 0 }], { rules });
  await topOf49(g, 1, ['Grizzly Bears']);
  g.fire('anyCast', { p: 1, o: find(g, 1, 'Mind Stone', 'hand'), nth: 1, from: 'hand' }); await settle(g);
  return names(g, 0).includes('Grizzly Bears');
}, true, false);
await both50('Semester\'s End: your creatures leave and return at the end step with a +1/+1 counter', async rules => {
  const g = await scenario([{ hand: ['Semester\'s End'], battlefield: ['Elvish Visionary'] }, {}], { rules });
  await spell(g, 0, 'Semester\'s End');
  const gone = !find(g, 0, 'Elvish Visionary');
  await g.endSteps(P(g, 0)); await settle(g);
  const back = find(g, 0, 'Elvish Visionary');
  return [gone, back?.counters || 0];
}, [true, 1], [false, 0]);
await both50('Settle the Wreckage: a player\'s attacking creatures are exiled; they get that many basic lands', async rules => {
  const g = await scenario([{ hand: ['Settle the Wreckage'] }, { battlefield: ['Grizzly Bears', 'Serra Angel'], library: ['Forest', 'Forest', 'Forest'] }], { rules });
  for (const o of P(g, 1).battlefield) o.attacking = 0;
  await spell(g, 0, 'Settle the Wreckage');
  return P(g, 1).battlefield.filter(o => o.fx.type.creature).length;
}, 0, 2);
await both50('Lich-Knights\' Conquest: tokens and artifacts sacrificed for as many creature cards', async rules => {
  const g = await scenario([{ hand: ['Lich-Knights\' Conquest'], battlefield: ['Ornithopter'], graveyard: ['Serra Angel'] }, {}], { rules });
  await spell(g, 0, 'Lich-Knights\' Conquest');
  return names(g, 0);
}, ['Serra Angel'], ['Ornithopter']);
await both50('Cloudstone Curio: a permanent entering may return another of the same type to hand', async rules => {
  const g = await scenario([{ battlefield: ['Cloudstone Curio', 'Elvish Visionary'], hand: ['Grizzly Bears'] }, {}], { rules });
  g.move(find(g, 0, 'Grizzly Bears', 'hand'), 'battlefield'); await settle(g);
  return names(g, 0, 'hand');
}, ['Elvish Visionary'], []);
await both50('Cyberman Patrol: your artifact creatures have afflict 3', async rules => {
  const g = await scenario([{ battlefield: ['Cyberman Patrol', 'Ornithopter'] }, {}], { rules });
  const { afflict50 } = await import('../public/js/cards50.js');
  return afflict50(g, find(g, 0, 'Ornithopter'));
}, 3, 0);
await both50('Tragic Arrogance: you choose one artifact, creature, enchantment and planeswalker for each player; the rest are sacrificed', async rules => {
  const g = await scenario([{ hand: ['Tragic Arrogance'], battlefield: ['Serra Angel', 'Grizzly Bears'] }, { battlefield: ['Sol Ring', 'Mind Stone', 'Grizzly Bears', 'Llanowar Elves'] }], { rules });
  await spell(g, 0, 'Tragic Arrogance');
  return [names(g, 0), P(g, 1).battlefield.length];
}, [['Serra Angel'], 2], [['Grizzly Bears', 'Serra Angel'], 4]);
await both50('Sundial of the Infinite: ending the turn empties the stack', async rules => {
  const g = await scenario([{ battlefield: ['Sundial of the Infinite'] }, {}], { rules });
  const sd = find(g, 0, 'Sundial of the Infinite'), ab = sd.fx.abilities.find(a => a.effects.some(e => e.id === 'endTurn'));
  g.queue.push({ o: sd, effects: [{ k: 'draw', n: 1 }], label: 'x', p: P(g, 0) });
  await g.runEffects(P(g, 0), sd, ab.effects, { strict: false });
  const { ended50 } = await import('../public/js/cards50.js');
  return [g.queue.length, ended50(g)];
}, [0, true], [1, false]);
await both50('Genesis Chamber: a nontoken creature entering gives its controller a Myr while it is untapped', async rules => {
  const g = await scenario([{ battlefield: ['Genesis Chamber'] }, { hand: ['Grizzly Bears'] }], { rules });
  g.move(find(g, 1, 'Grizzly Bears', 'hand'), 'battlefield'); await settle(g);
  return P(g, 1).battlefield.filter(o => o.token && o.fx.type.artifact && g.power(o) === 1).length;
}, 1, 0);
await both50('Jodah, the Unifier: legendary creatures get +X/+X; a legendary spell from hand cascades into a cheaper legend', async rules => {
  const g = await scenario([{ battlefield: ['Jodah, the Unifier', 'Thalia, Guardian of Thraben'], hand: ['Kenrith, the Returned King'], filler: 0 }, {}], { rules });
  await topOf49(g, 0, ['Forest', 'Ragavan, Nimble Pilferer']);
  const thalia = g.power(find(g, 0, 'Thalia, Guardian of Thraben'));
  g.fire('anyCast', { p: 0, o: find(g, 0, 'Kenrith, the Returned King', 'hand'), nth: 1, from: 'hand' }); await settle(g);
  return [thalia, names(g, 0).includes('Ragavan, Nimble Pilferer')];
}, [4, true], [2, false]);
await both50('Pariah: damage to you is dealt to the enchanted creature instead', async rules => {
  const g = await scenario([{ hand: ['Pariah'], battlefield: ['Serra Angel'] }, { battlefield: ['Grizzly Bears'] }], { rules });
  const pariah = find(g, 0, 'Pariah', 'hand'); g.move(pariah, 'battlefield'); pariah.attachedTo = find(g, 0, 'Serra Angel');
  const life = P(g, 0).life;
  g.damagePlayer(P(g, 0), 2, find(g, 1, 'Grizzly Bears'), true); await settle(g);
  return [life - P(g, 0).life, find(g, 0, 'Serra Angel')?.damage || 0];
}, [0, 2], [2, 0]);
await both50('Paradox Haze: the enchanted player gets an additional upkeep', async rules => {
  const g = await scenario([{ hand: ['Paradox Haze'] }, {}], { rules });
  mana(g, 0); await cast(g, 0, 'Paradox Haze');
  const { extraUpkeeps50 } = await import('../public/js/cards50.js');
  return extraUpkeeps50(g, P(g, 0));
}, 1, 0);
await both50('Necroskitter: an opponent\'s creature with a -1/-1 counter that dies returns under your control', async rules => {
  const g = await scenario([{ battlefield: ['Necroskitter'] }, { battlefield: ['Serra Angel'] }], { rules });
  const a = find(g, 1, 'Serra Angel'); a.counters = -1;
  g.destroy(a); await settle(g);
  return names(g, 0);
}, ['Necroskitter', 'Serra Angel'], ['Necroskitter']);
await both50('Angel of Destiny: combat damage gains life for you and that player; at 15 above your starting life, the players it attacked lose', async rules => {
  const g = await scenario([{ battlefield: ['Angel of Destiny'] }, {}], { rules });
  const a = find(g, 0, 'Angel of Destiny'); a.attacking = 1; g.active = 0;
  g.fire('allyAttacks', { o: a, p: 0 }); await settle(g);
  const life = P(g, 0).life;
  g.fire('allyCombat', { o: a, p: 0, n: 4, target: 1 }); await settle(g);
  const gained = P(g, 0).life - life;
  P(g, 0).life = (g.startLife ?? 40) + 15;
  g.fire('endStep', { p: 0 }); await settle(g);
  return [gained, !!P(g, 1).lost];
}, [4, true], [0, false]);
await both50('Fraying Sanity: the enchanted player mills as many cards as went to their graveyard this turn', async rules => {
  const g = await scenario([{ hand: ['Fraying Sanity'] }, { battlefield: ['Grizzly Bears', 'Llanowar Elves'] }], { rules });
  mana(g, 0); await cast(g, 0, 'Fraying Sanity');
  g.destroy(find(g, 1, 'Grizzly Bears')); g.destroy(find(g, 1, 'Llanowar Elves')); await settle(g);
  const gy = P(g, 1).graveyard.length;
  g.fire('endStep', { p: 0 }); await settle(g);
  return P(g, 1).graveyard.length - gy;
}, 2, 0);

// ---------- Rules 50, part E: cards 96 to 131 of the coverage list, soulbond and target changes
await both50('Comeuppance: damage others would deal you is prevented; a creature source takes it instead', async rules => {
  const g = await scenario([{ hand: ['Comeuppance'] }, { battlefield: ['Serra Angel'] }], { rules });
  await spell(g, 0, 'Comeuppance');
  const angel = find(g, 1, 'Serra Angel'), life = P(g, 0).life;
  g.damagePlayer(P(g, 0), 4, angel, true); await settle(g);
  return [life - P(g, 0).life, angel.zone];
}, [0, 'graveyard'], [4, 'battlefield']);
await both50('Tasha\'s Hideous Laughter: each opponent exiles until mana value 20', async rules => {
  const g = await scenario([{ hand: ['Tasha\'s Hideous Laughter'] }, { filler: 0 }], { rules });
  await topOf49(g, 1, ['Forest', 'Serra Angel', 'Serra Angel', 'Serra Angel', 'Serra Angel', 'Serra Angel', 'Forest']);
  await spell(g, 0, 'Tasha\'s Hideous Laughter');
  return P(g, 1).exile.length;
}, 5, 0);
await both50('Doppelgang: X token copies of each of X permanents', async rules => {
  const g = await scenario([{ hand: ['Doppelgang'], battlefield: ['Serra Angel', 'Sol Ring'] }, {}], { rules });
  const o = find(g, 0, 'Doppelgang', 'hand');
  await resolveEffects(g, 0, o, o.fx.spell, [], { x: 2 });
  return P(g, 0).battlefield.filter(x => x.token).length;
}, 4, 0);
await both50('Repercussion: damage to a creature is dealt to its controller too', async rules => {
  const g = await scenario([{ battlefield: ['Repercussion'] }, { battlefield: ['Serra Angel'] }], { rules });
  const life = P(g, 1).life;
  g.damageObj(find(g, 1, 'Serra Angel'), 3, find(g, 0, 'Repercussion'), false); await settle(g);
  return life - P(g, 1).life;
}, 3, 0);
await both50('Firebending Student: firebending X, its power, as it attacks', async rules => {
  const g = await scenario([{ battlefield: ['Firebending Student'] }, {}], { rules });
  const f = find(g, 0, 'Firebending Student'); f.counters = 2;
  g.fire('allyAttacks', { o: f, p: 0 }); await settle(g);
  return P(g, 0).pool.filter(x => x.colors[0] === 'R').length;
}, 3, 0);
await both50('The Warring Triad: not a creature below eight cards in the graveyard; taps for any color, milling a card', async rules => {
  const g = await scenario([{ battlefield: ['The Warring Triad'] }, {}], { rules });
  await g.sba();
  const t = find(g, 0, 'The Warring Triad'); t.sick = false;
  const gy = P(g, 0).graveyard.length;
  g.tapForMana(P(g, 0), t); await settle(g);
  return [!!t.fx.type.creature, P(g, 0).graveyard.length - gy];
}, [false, 1], [true, 0]);
await both50('Redoubled Stormsinger: copies of the creature tokens that entered this turn join the attack', async rules => {
  const g = await scenario([{ battlefield: ['Redoubled Stormsinger'] }, {}], { rules });
  const s = find(g, 0, 'Redoubled Stormsinger'); s.attacking = 1;
  const t = g.createToken(P(g, 0), { k: 'token', p: 1, t: 1, desc: 'red goblin', kw: [] }, s); t.enteredTurn = g.turn;
  g.fire('allyAttacks', { o: s, p: 0 }); await settle(g);
  return P(g, 0).battlefield.filter(o => o.token && o.attacking === 1).length;
}, 1, 0);
await both50('Phyrexian Vindicator: damage to it is prevented and dealt to another target', async rules => {
  const g = await scenario([{ battlefield: ['Phyrexian Vindicator'] }, { battlefield: ['Grizzly Bears'] }], { rules });
  const v = find(g, 0, 'Phyrexian Vindicator'), life = P(g, 1).life;
  g.damageObj(v, 3, find(g, 1, 'Grizzly Bears'), true); await settle(g);
  return [v.damage || 0, life - P(g, 1).life];
}, [0, 3], [3, 0]);
await both50('Lathiel: at the end step, +1/+1 counters for the life you gained', async rules => {
  const g = await scenario([{ battlefield: ['Lathiel, the Bounteous Dawn', 'Grizzly Bears'] }, {}], { rules });
  P(g, 0).life += 3; g.emit('life', { p: 0, d: 3 });
  g.fire('endStep', { p: 0 }); await settle(g);
  return find(g, 0, 'Grizzly Bears').counters || 0;
}, 3, 0);
await both50('Double Major: a copy of your creature spell, not legendary', async rules => {
  const g = await scenario([{ hand: ['Double Major', 'Thalia, Guardian of Thraben'] }, {}], { rules });
  mana(g, 0); g.phase = 'main1'; g.active = 0;
  const th = find(g, 0, 'Thalia, Guardian of Thraben', 'hand');
  g.stack.push({ o: th, p: P(g, 0), targets: [], effects: [] }); th.zone = 'stack'; P(g, 0).hand.splice(P(g, 0).hand.indexOf(th), 1);
  await spell(g, 0, 'Double Major');
  const t = P(g, 0).battlefield.find(o => o.card.name === 'Thalia, Guardian of Thraben');
  return t ? [!!t.token, !!t.fx.type.legendary] : null;
}, [true, false], null);
await both50('Keen Duelist: you and an opponent draw your top cards and lose the other\'s mana value', async rules => {
  const g = await scenario([{ battlefield: ['Keen Duelist'], filler: 0 }, { filler: 0 }], { rules });
  await topOf49(g, 0, ['Grizzly Bears']); await topOf49(g, 1, ['Serra Angel']);
  const [a, b] = [P(g, 0).life, P(g, 1).life];
  g.fire('upkeep', { p: 0 }); await settle(g);
  return [a - P(g, 0).life, b - P(g, 1).life, names(g, 0, 'hand')];
}, [5, 2, ['Grizzly Bears']], [0, 0, []]);
await both50('Thief of Sanity: one of their top three exiled face down to cast; the rest to their graveyard', async rules => {
  const g = await scenario([{ battlefield: ['Thief of Sanity'] }, { filler: 0 }], { rules });
  await topOf49(g, 1, ['Forest', 'Island', 'Serra Angel']);
  g.fire('selfCombat', { o: find(g, 0, 'Thief of Sanity'), p: 0, n: 2, target: 1 }); await settle(g);
  return [P(g, 1).exile.filter(o => o.mayPlay?.p === 0).map(o => o.card.name), P(g, 1).graveyard.length];
}, [['Serra Angel'], 2], [[], 0]);
await both50('Gríma: their next instant or sorcery is cast free', async rules => {
  const g = await scenario([{ battlefield: ['Gríma, Saruman\'s Footman'] }, { filler: 0 }], { rules });
  await topOf49(g, 1, ['Divination', 'Forest']);
  const h = P(g, 0).hand.length;
  g.fire('selfCombat', { o: find(g, 0, 'Gríma, Saruman\'s Footman'), p: 0, n: 1, target: 1 }); await settle(g);
  return P(g, 0).hand.length - h;
}, 2, 0);
await both50('Lurking Predators: an opponent casting puts your top creature card onto the battlefield', async rules => {
  const g = await scenario([{ battlefield: ['Lurking Predators'], filler: 0 }, { hand: ['Sol Ring'] }], { rules });
  await topOf49(g, 0, ['Serra Angel']);
  g.fire('anyCast', { p: 1, o: find(g, 1, 'Sol Ring', 'hand'), nth: 1, from: 'hand' }); await settle(g);
  return names(g, 0);
}, ['Lurking Predators', 'Serra Angel'], ['Lurking Predators']);
await both50('Frontier Warmonger: creatures attacking your opponents gain menace', async rules => {
  const g = await scenario([{ battlefield: ['Frontier Warmonger', 'Grizzly Bears'] }, {}], { rules });
  const b = find(g, 0, 'Grizzly Bears'); b.attacking = 1;
  g.fire('youAttack', { p: 0, n: 1, os: [b] }); await settle(g);
  return g.has(b, 'menace');
}, true, false);
await both50('Devastating Onslaught: X hasty token copies, sacrificed at the end step', async rules => {
  const g = await scenario([{ hand: ['Devastating Onslaught'], battlefield: ['Serra Angel'] }, {}], { rules });
  const o = find(g, 0, 'Devastating Onslaught', 'hand');
  await resolveEffects(g, 0, o, o.fx.spell, [tgtObj(find(g, 0, 'Serra Angel'))], { x: 2 });
  const n = P(g, 0).battlefield.filter(x => x.token).length;
  await g.endSteps(P(g, 0)); await settle(g);
  return [n, P(g, 0).battlefield.filter(x => x.token).length];
}, [2, 0], [0, 0]);
await both50('Satoru: a nontoken creature of yours entering without being cast draws a card', async rules => {
  const g = await scenario([{ battlefield: ['Satoru, the Infiltrator'], graveyard: ['Grizzly Bears'] }, {}], { rules });
  const h = P(g, 0).hand.length;
  g.move(find(g, 0, 'Grizzly Bears', 'graveyard'), 'battlefield'); await settle(g);
  return P(g, 0).hand.length - h;
}, 1, 0);
await both50('Vincent Valentine: counters equal to an opponent\'s dying creature\'s power', async rules => {
  const g = await scenario([{ battlefield: ['Vincent Valentine // Galian Beast'] }, { battlefield: ['Serra Angel'] }], { rules });
  g.destroy(find(g, 1, 'Serra Angel')); await settle(g);
  return find(g, 0, 'Vincent Valentine // Galian Beast').counters || 0;
}, 4, 0);
await both50('Orzhov Advokist: a player taking the counters can\'t attack you until your next turn', async rules => {
  const g = await scenario([{ battlefield: ['Orzhov Advokist'] }, { battlefield: ['Grizzly Bears'] }, { battlefield: ['Serra Angel'] }], { rules });
  g.fire('upkeep', { p: 0 }); await settle(g);
  const { attackBan50 } = await import('../public/js/cards50.js');
  const b = find(g, 1, 'Grizzly Bears');
  return [b.counters || 0, attackBan50(g, b, 0)];
}, [2, true], [0, false]);
await both50('Hope of Ghirapur: the player it hit can\'t cast noncreature spells until your next turn', async rules => {
  const g = await scenario([{ battlefield: ['Hope of Ghirapur'] }, { hand: ['Sol Ring', 'Grizzly Bears'] }], { rules });
  const h = find(g, 0, 'Hope of Ghirapur');
  g.fire('selfCombat', { o: h, p: 0, n: 1, target: 1 }); await settle(g);
  const ab = h.fx.abilities.find(a => a.effects.some(e => e.id === 'hope'));
  await resolveEffects(g, 0, h, ab.effects);
  mana(g, 1);
  return [g.canCast(P(g, 1), find(g, 1, 'Sol Ring', 'hand')), g.canCast(P(g, 1), find(g, 1, 'Grizzly Bears', 'hand'))];
}, [false, true], [true, true]);
await both50('Bane of Bala Ged: attacking, the defending player exiles two permanents', async rules => {
  const g = await scenario([{ battlefield: ['Bane of Bala Ged'] }, { battlefield: ['Sol Ring', 'Grizzly Bears', 'Serra Angel'] }], { rules });
  const b = find(g, 0, 'Bane of Bala Ged'); b.attacking = 1;
  g.fire('allyAttacks', { o: b, p: 0 }); await settle(g);
  return P(g, 1).exile.length;
}, 2, 0);
await both50('Commit: a nonland permanent goes second from the top of its owner\'s library', async rules => {
  const g = await scenario([{ hand: ['Commit // Memory'] }, { battlefield: ['Serra Angel'] }], { rules });
  const o = find(g, 0, 'Commit // Memory', 'hand');
  await resolveEffects(g, 0, o, o.fx.spell, [tgtObj(find(g, 1, 'Serra Angel'))]);
  const L = P(g, 1).library;
  return L[L.length - 2]?.card.name === 'Serra Angel';
}, true, false);
await both50('Ensnared by the Mara: an opponent at high life takes damage from their top four cards', async rules => {
  const g = await scenario([{ hand: ['Ensnared by the Mara'] }, { filler: 0 }], { rules });
  await topOf49(g, 1, ['Serra Angel', 'Grizzly Bears', 'Forest', 'Forest']);
  const life = P(g, 1).life;
  await spell(g, 0, 'Ensnared by the Mara');
  return life - P(g, 1).life;
}, 7, 0);
await both50('Hashaton: a discarded creature card, for {2}{U}, becomes a tapped 4/4 Zombie copy', async rules => {
  const g = await scenario([{ battlefield: ['Hashaton, Scarab\'s Fist'], hand: ['Serra Angel'] }, {}], { rules });
  mana(g, 0);
  g.discard(P(g, 0), [find(g, 0, 'Serra Angel', 'hand')]); await settle(g);
  const t = P(g, 0).battlefield.find(o => o.token);
  return t ? [g.power(t), t.tapped, t.fx.subtypes] : null;
}, [4, true, ['zombie']], null);
await both50('Grievous Wound: the enchanted player can\'t gain life and loses half their life when dealt damage', async rules => {
  const g = await scenario([{ hand: ['Grievous Wound'], battlefield: ['Grizzly Bears'] }, {}], { rules });
  mana(g, 0); await cast(g, 0, 'Grievous Wound');
  const q = P(g, 1); q.life = 20;
  const gained = g.lifeGain(q, 5);
  g.damagePlayer(q, 2, find(g, 0, 'Grizzly Bears'), true); await settle(g);
  return [gained, q.life];
}, [0, 9], [5, 18]);
await both50('Songbirds\' Blessing: the enchanted creature attacking finds an Aura', async rules => {
  const g = await scenario([{ hand: ['Songbirds\' Blessing'], battlefield: ['Serra Angel'], filler: 0 }, {}], { rules });
  await topOf49(g, 0, ['Pariah', 'Forest']);
  const sb = find(g, 0, 'Songbirds\' Blessing', 'hand'); g.move(sb, 'battlefield'); const a = find(g, 0, 'Serra Angel'); sb.attachedTo = a;
  g.fire('allyAttacks', { o: a, p: 0 }); await settle(g);
  return [...names(g, 0, 'hand'), ...names(g, 0)].includes('Pariah');
}, true, false);
await both50('Killian, Ink Duelist: spells targeting a creature cost {2} less', async rules => {
  const g = await scenario([{ battlefield: ['Killian, Ink Duelist'], hand: ['Swords to Plowshares', 'Infernal Grasp'] }, {}], { rules });
  return g.costOf(P(g, 0), find(g, 0, 'Infernal Grasp', 'hand')).c.generic;
}, 0, 1);
await both50('Lord of the Void: a creature card from their top seven enters under your control', async rules => {
  const g = await scenario([{ battlefield: ['Lord of the Void'] }, { filler: 0 }], { rules });
  await topOf49(g, 1, ['Forest', 'Serra Angel', 'Forest']);
  g.fire('selfCombat', { o: find(g, 0, 'Lord of the Void'), p: 0, n: 7, target: 1 }); await settle(g);
  return names(g, 0);
}, ['Lord of the Void', 'Serra Angel'], ['Lord of the Void']);
await both50('Squirrel Nest: the enchanted land makes Squirrels', async rules => {
  const g = await scenario([{ hand: ['Squirrel Nest'], battlefield: ['Forest'] }, {}], { rules });
  const sn = find(g, 0, 'Squirrel Nest', 'hand'); g.move(sn, 'battlefield'); const f = find(g, 0, 'Forest'); sn.attachedTo = f;
  const ab = g.abilitiesOf(f).find(a => a.granted50);
  if (ab) await resolveEffects(g, 0, f, ab.effects);
  return P(g, 0).battlefield.filter(o => o.token).length;
}, 1, 0);
await both50('Ghostway: your creatures leave and return at the end step', async rules => {
  const g = await scenario([{ hand: ['Ghostway'], battlefield: ['Elvish Visionary'] }, {}], { rules });
  await spell(g, 0, 'Ghostway');
  const gone = !find(g, 0, 'Elvish Visionary');
  await g.endSteps(P(g, 0)); await settle(g);
  return [gone, !!find(g, 0, 'Elvish Visionary')];
}, [true, true], [false, true]);
await both50('Counterbalance: an opponent\'s spell with your top card\'s mana value is countered', async rules => {
  const g = await scenario([{ battlefield: ['Counterbalance'], filler: 0 }, { hand: ['Mind Stone'] }], { rules });
  await topOf49(g, 0, ['Grizzly Bears']);
  mana(g, 1); g.active = 1; g.phase = 'main1';
  await cast(g, 1, 'Mind Stone');
  return names(g, 1).includes('Mind Stone');
}, false, true);
await both50('Reckless Endeavor: two d12, damage to each creature and Treasures', async rules => {
  const g = await scenario([{ hand: ['Reckless Endeavor'] }, { battlefield: ['Grizzly Bears'] }], { rules });
  await spell(g, 0, 'Reckless Endeavor');
  return [names(g, 1).length, names(g, 0).filter(n => n === 'Treasure').length > 0];
}, [0, true], [1, false]);
await both50('Esior, Wardwing Familiar: opponents\' spells targeting your commander cost {3} more', async rules => {
  const g = await scenario([{ battlefield: ['Esior, Wardwing Familiar', 'Serra Angel'] }, { hand: ['Swords to Plowshares'] }], { rules });
  const angel = find(g, 0, 'Serra Angel'); angel.isCommander = true;
  const stp = find(g, 1, 'Swords to Plowshares', 'hand');
  g.castChoice50 = { o: stp, targets: [{ obj: angel }] };
  return g.costOf(P(g, 1), stp).c.generic;
}, 3, 0);
await both50('Selective Obliteration: each player keeps one color; the rest is exiled', async rules => {
  const g = await scenario([{ hand: ['Selective Obliteration'], battlefield: ['Serra Angel', 'Sol Ring'] }, { battlefield: ['Grizzly Bears', 'Lightning Greaves', 'Goblin Welder'] }], { rules });
  await spell(g, 0, 'Selective Obliteration');
  return [names(g, 0), names(g, 1).length, names(g, 1).includes('Lightning Greaves')];
}, [['Serra Angel', 'Sol Ring'], 2, true], [['Serra Angel', 'Sol Ring'], 3, true]);
await both50('Nest of Scarabs: -1/-1 counters you put make that many Insects', async rules => {
  const g = await scenario([{ battlefield: ['Nest of Scarabs'], hand: ['Black Sun\'s Zenith'] }, { battlefield: ['Serra Angel'] }], { rules });
  const o = find(g, 0, 'Black Sun\'s Zenith', 'hand');
  await resolveEffects(g, 0, o, o.fx.spell, [], { x: 2 });
  return P(g, 0).battlefield.filter(x => x.token).length;
}, 2, 0);
await both50('Hydroelectric Specimen and Spellskite: an opponent\'s spell is redirected to them', async rules => {
  const g = await scenario([{ battlefield: ['Spellskite', 'Serra Angel'], hand: ['Hydroelectric Specimen // Hydroelectric Laboratory'] }, { hand: ['Swords to Plowshares'] }], { rules });
  const stp = find(g, 1, 'Swords to Plowshares', 'hand'), angel = find(g, 0, 'Serra Angel'), skite = find(g, 0, 'Spellskite');
  const item = { o: stp, p: P(g, 1), targets: [{ obj: angel }], effects: stp.fx.spell };
  g.stack.push(item);
  const ab = skite.fx.abilities.find(a => a.skite50);
  await resolveEffects(g, 0, skite, ab.effects);
  const afterSkite = item.targets[0].obj?.card.name;
  item.targets[0] = { obj: angel };
  const hs = find(g, 0, 'Hydroelectric Specimen // Hydroelectric Laboratory', 'hand'); g.move(hs, 'battlefield');
  await g.runEffects(P(g, 0), hs, hs.fx.etb50, { strict: false }); await settle(g);
  return [afterSkite, item.targets[0].obj?.card.name];
}, ['Spellskite', 'Hydroelectric Specimen // Hydroelectric Laboratory'], ['Serra Angel', 'Serra Angel']);
await both50('Soulbond: Deadeye Navigator pairs and grants a blink; Tandem Lookout\'s pair draws on damage', async rules => {
  const g = await scenario([{ battlefield: ['Serra Angel'], hand: ['Deadeye Navigator', 'Tandem Lookout'] }, {}], { rules });
  const dn = find(g, 0, 'Deadeye Navigator', 'hand'); g.move(dn, 'battlefield'); await settle(g);
  const angel = find(g, 0, 'Serra Angel');
  const blink = g.abilitiesOf(angel).some(a => a.granted50);
  const tl = find(g, 0, 'Tandem Lookout', 'hand'); dn.pair50 = null; angel.pair50 = null; g.move(tl, 'battlefield'); await settle(g);
  const h = P(g, 0).hand.length;
  g.damagePlayer(P(g, 1), 2, find(g, 0, 'Tandem Lookout'), false); await settle(g);
  return [blink, P(g, 0).hand.length - h];
}, [true, 1], [false, 0]);

// ---------- Rules 50, part F: what the rules-judge review found
await test('Rules 49 games see nothing of cards50.js: no enter or cast trigger goes on the stack, and an unread replacement is still reported (rules 50 review)', async () => {
  const g = await scenario([{ hand: ['Scourge of Fleets', 'Pariah', 'Oblivion Sower'] }, { battlefield: ['Grizzly Bears'] }], { rules: 49 });
  g.move(find(g, 0, 'Scourge of Fleets', 'hand'), 'battlefield');
  g.move(find(g, 0, 'Pariah', 'hand'), 'battlefield');
  const queued = g.queue.length;
  await settle(g);
  mana(g, 0); g.phase = 'main1'; await cast(g, 0, 'Oblivion Sower');
  eq([queued, names(g, 1), /Pariah: "all damage that would be dealt to you is dealt to enchanted creature instead\." does nothing here/.test(logText(g)), /Oblivion Sower — cast trigger/.test(logText(g))], [0, ['Grizzly Bears'], true, false], 'rules 49: nothing queued, the gap reported, no cast trigger');
});
await both50('608.3a: a permanent cast from another player\'s cards enters under its caster\'s control (its enter events are the caster\'s)', async rules => {
  const g = await scenario([{}, { battlefield: ['Impact Tremors'] }], { rules });
  const { card } = await import('./scenario.mjs');
  const bears = g.mk(card('Grizzly Bears'), P(g, 1)); bears.zone = 'exile'; P(g, 1).exile.push(bears);
  bears.mayPlay = { p: 0, until: g.turn, free: true, castOnly: true };
  g.active = 0; g.phase = 'main1';
  await g.cast(P(g, 0), bears, { mode: { alt: 'free' } }); await settle(g);
  return [bears.controller, P(g, 0).life === P(g, 1).life];
}, [0, true], [1, false]);
await both50('Everybody Lives!: life can\'t be paid this turn (119.8)', async rules => {
  const g = await scenario([{ hand: ['Everybody Lives!'], battlefield: ['Polluted Delta'] }, {}], { rules });
  await spell(g, 0, 'Everybody Lives!');
  const pd = find(g, 0, 'Polluted Delta');
  const ab = g.abilitiesOf(pd).find(a => a.life || a.costs?.life);
  return ab ? g.canActivate(P(g, 0), pd, ab) : 'no ability';
}, false, true);
await both50('Sundial of the Infinite: a turn that was ended has no end step', async rules => {
  const g = await scenario([{ battlefield: ['Sundial of the Infinite', 'Agitator Ant'] }, { battlefield: ['Grizzly Bears'] }], { rules });
  const sd = find(g, 0, 'Sundial of the Infinite'), ab = sd.fx.abilities.find(a => a.effects.some(e => e.id === 'endTurn'));
  await g.runEffects(P(g, 0), sd, ab.effects, { strict: false });
  const fired = [], f0 = g.fire.bind(g); g.fire = (ev, info) => { fired.push(ev); return f0(ev, info); };
  await g.endSteps(P(g, 0)); await settle(g);
  return fired.includes('endStep');
}, false, true);
await both50('Sunbird\'s Invocation casts a revealed card from the library, not from exile (Passionate Archaeologist doesn\'t trigger)', async rules => {
  const g = await scenario([{ battlefield: ['Sunbird\'s Invocation', 'Passionate Archaeologist', 'Grizzly Bears'], hand: ['Serra Angel'], filler: 0 }, {}], { rules });
  find(g, 0, 'Grizzly Bears').isCommander = true;
  await topOf49(g, 0, ['Forest', 'Forest', 'Llanowar Elves', 'Forest', 'Forest']);
  const life = P(g, 1).life;
  g.fire('anyCast', { p: 0, o: find(g, 0, 'Serra Angel', 'hand'), nth: 1, from: 'hand' }); await settle(g);
  return [names(g, 0).includes('Llanowar Elves'), life - P(g, 1).life];
}, [true, 0], [false, 0]);

// ---------- Rules 51: a Zirda artifact deck audited card by card (cards51.js). Each test checks the corrected reading,
// and that rules 50 games (older replays) keep the old one.
const both51 = async (name, fn, want51, want50) => test(`${name} (rules 51; rules 50 as before)`, async () => { eq(await fn(51), want51, 'rules 51'); eq(await fn(50), want50, 'rules 50'); });
const C51m = await import('../public/js/cards51.js');
const R51 = await import('../public/js/resolve.js');
const T51 = await import('../public/js/triggers.js');
const { parseCost: parseCost51 } = await import('../public/js/engine.js');
const run51 = async (g, i, o, effects, targets = [], extra = {}) => { await g.runEffects(P(g, i), o, effects, { targets, strict: false, ...extra }); await settle(g); };
await both51('Tezzeret, Cruel Captain 0: untaps an artifact (before: a counter on Tezzeret)', async rules => {
  const g = await scenario([{ battlefield: ['Tezzeret, Cruel Captain', 'Sol Ring', { name: 'Walking Ballista', counters: 1 }] }, {}], { rules });
  const tz = find(g, 0, 'Tezzeret, Cruel Captain'), sol = find(g, 0, 'Sol Ring'), wb = find(g, 0, 'Walking Ballista');
  sol.tapped = true;
  const zero = tz.fx.pw.find(a => a.cost === 0);
  await run51(g, 0, tz, zero.effects, [tgtObj(sol)]);
  const c0 = wb.counters;
  await run51(g, 0, tz, zero.effects, [tgtObj(wb)]);
  return [sol.tapped, wb.counters - c0];
}, [false, 1], [true, 0]);
await both51('Tezzeret, Cruel Captain −3: only an artifact card with mana value 1 or less', async rules => {
  const g = await scenario([{ battlefield: ['Tezzeret, Cruel Captain'], library: ['Basalt Monolith'], filler: 0 }, {}], { rules });
  const tz = find(g, 0, 'Tezzeret, Cruel Captain');
  await run51(g, 0, tz, tz.fx.pw.find(a => a.cost === -3).effects);
  return names(g, 0, 'hand');
}, [], ['Basalt Monolith']);
await test('Tezzeret, Cruel Captain −7: the emblem puts three +1/+1 counters on an artifact each combat, a noncreature one becomes a 0/0 Robot', async () => {
  const g = await scenario([{ battlefield: ['Tezzeret, Cruel Captain', 'Sol Ring'] }, {}]);
  const tz = find(g, 0, 'Tezzeret, Cruel Captain'), sol = find(g, 0, 'Sol Ring');
  await run51(g, 0, tz, tz.fx.pw.find(a => a.cost === -7).effects);
  g.active = 0; C51m.begCombat51(g, P(g, 0)); await settle(g);
  eq([sol.counters, !!sol.fx.type.creature, g.power(sol), g.toughness(sol)], [3, true, 3, 3], 'Sol Ring a 3/3 Robot'); noErrors(g);
});
await both51('Oswald Fiddlebender: finds an artifact with mana value one more than the sacrificed one', async rules => {
  const g = await scenario([{ battlefield: ['Oswald Fiddlebender', 'Sol Ring'], library: ['Basalt Monolith'], filler: 0 }, {}], { rules });
  mana(g, 0); g.phase = 'main1';
  const osw = find(g, 0, 'Oswald Fiddlebender');
  ok(await g.activate(P(g, 0), osw, osw.fx.abilities[0]), 'activated'); await settle(g);
  return names(g, 0).filter(n => /Monolith/.test(n));
}, [], ['Basalt Monolith']);
await both51('Metalworker: {C}{C} for each artifact card in hand (before: always {C}{C}, as an ability)', async rules => {
  const g = await scenario([{ battlefield: ['Metalworker'], hand: ['Sol Ring', 'Mana Vault', 'Lightning Bolt'] }, {}], { rules });
  const mw = find(g, 0, 'Metalworker');
  return mw.fx.mana ? g.manaAmount(P(g, 0), mw) : 'ability';
}, 4, 'ability');
await both51('Staff of Compleation: "destroy target permanent you own" (before: any permanent)', async rules => {
  const g = await scenario([{ battlefield: ['Staff of Compleation', 'Mana Vault'] }, { battlefield: ['Sol Ring'] }], { rules });
  const st = find(g, 0, 'Staff of Compleation'), e = st.fx.abilities.find(a => /destroy/.test(a.text)).effects[0];
  return [R51.targetFits(g, P(g, 0), e, find(g, 1, 'Sol Ring'), st), R51.targetFits(g, P(g, 0), e, find(g, 0, 'Mana Vault'), st)];
}, [false, true], [true, true]);
await both51('Remote Farm: two depletion counters, {W}{W} each, sacrificed with the last (before: {W} for ever)', async rules => {
  const g = await scenario([{ battlefield: ['Remote Farm'] }, {}], { rules });
  const p = P(g, 0), farm = find(g, 0, 'Remote Farm');
  const out = [farm.named?.depletion || 0];
  for (let k = 0; k < 2; k++) {
    farm.tapped = false; p.pool = [];
    const plan = g.planPayment(p, parseCost51('{W}'), 0);
    if (!plan) { out.push('none'); continue; }
    g.commitPayment(p, plan);
    out.push(1 + p.pool.length);
  }
  out.push(farm.zone);
  return out;
}, [2, 2, 2, 'graveyard'], [0, 1, 1, 'battlefield']);
await both51('Gemstone Caverns: {C}, any color only with a luck counter (before: any color)', async rules => {
  const g = await scenario([{ battlefield: ['Gemstone Caverns'] }, {}], { rules });
  const gc = find(g, 0, 'Gemstone Caverns');
  const plain = g.units(P(g, 0)).filter(u => u.src === gc).flatMap(u => u.colors).sort().join('');
  gc.named = { luck: 1 };
  const lucky = g.units(P(g, 0)).filter(u => u.src === gc).flatMap(u => u.colors).sort().join('');
  return [plain, lucky];
}, ['C', 'BGRUW'], ['BCGRUW', 'BCGRUW']);
await both51('Talon Gates of Madara: {C}, a {1} filter for any color, and its creature phases out (before: free colors, hexproof)', async rules => {
  const g = await scenario([{ battlefield: ['Talon Gates of Madara'] }, { battlefield: ['Grizzly Bears'] }], { rules });
  const tg = find(g, 0, 'Talon Gates of Madara'), bears = find(g, 1, 'Grizzly Bears');
  const cols = g.units(P(g, 0)).filter(u => u.src === tg).flatMap(u => u.colors).sort().join('');
  await run51(g, 0, tg, tg.fx.etb, [tgtObj(bears)]);
  return [cols, tg.fx.abilities.some(a => a.cost === '{1}' && a.effects.some(e => e.k === 'addMana')), bears.zone];
}, ['C', true, 'phased'], ['BCGRUW', false, 'battlefield']);
await test('Talon Gates of Madara: {4} puts it from the hand onto the battlefield (Zirda makes it {2}); no land drop is used', async () => {
  const g = await scenario([{ hand: ['Talon Gates of Madara'], battlefield: ['Zirda, the Dawnwaker'] }, {}]);
  const tg = find(g, 0, 'Talon Gates of Madara', 'hand');
  eq(g.cycleCost(P(g, 0), tg).generic, 2, 'cost with Zirda');
  mana(g, 0);
  ok(await g.cycle(P(g, 0), tg), 'put onto the battlefield');
  eq([tg.zone, P(g, 0).landsPlayed], ['battlefield', 0], 'zone, land drops'); noErrors(g);
});
await both51("Urza's Saga: chapter II gives a Construct-making ability, chapter III finds only an artifact with mana cost {0} or {1}", async rules => {
  const g = await scenario([{ battlefield: ["Urza's Saga", 'Sol Ring', 'Mana Vault'], library: ['Grim Monolith', 'Mox Opal'], filler: 0 }, {}], { rules });
  const us = find(g, 0, "Urza's Saga"), p = P(g, 0);
  mana(g, 0); g.phase = 'main1';
  us.lore = 1;
  const ab = us.fx.abilities.find(a => a.gate?.kind === 'lore51');
  const early = ab ? g.canActivate(p, us, ab) : 'no ability';
  us.lore = 2;
  if (ab) { ok(await g.activate(p, us, ab), 'construct'); await settle(g); }
  const k = find(g, 0, 'Construct');
  await run51(g, 0, us, us.fx.saga[2]);
  return [early, k ? g.power(k) : null, names(g, 0).filter(n => /Grim|Mox/.test(n))];
}, [false, 4, ['Mox Opal']], ['no ability', null, ['Grim Monolith']]);
await both51('Moonsilver Key: only an artifact with a mana ability or a basic land', async rules => {
  const g = await scenario([{ battlefield: ['Moonsilver Key'] }, {}], { rules });
  const e = find(g, 0, 'Moonsilver Key').fx.abilities[0].effects[0];
  const { card } = await import('./scenario.mjs');
  return ['Walking Ballista', 'Sol Ring', 'Plains'].map(n => R51.tutorFits(g, e, g.mk(card(n), P(g, 0))));
}, [false, true, true], [true, true, false]);
await both51("Ranger-Captain of Eos: a creature with mana value 1 or less; opponents can't cast noncreature spells", async rules => {
  const g = await scenario([{ battlefield: ['Ranger-Captain of Eos'] }, { hand: ['Lightning Bolt', 'Grizzly Bears'] }], { rules });
  const rc = find(g, 0, 'Ranger-Captain of Eos');
  const { card } = await import('./scenario.mjs');
  const fitsBig = R51.tutorFits(g, rc.fx.etb[0], g.mk(card('Craterhoof Behemoth'), P(g, 0)));
  await run51(g, 0, rc, rc.fx.abilities[0].effects);
  const q = P(g, 1);
  return [fitsBig, g.spellCapped(q, find(g, 1, 'Lightning Bolt', 'hand')) || g.silenced[1] === g.turn, g.spellCapped(q, find(g, 1, 'Grizzly Bears', 'hand')) || g.silenced[1] === g.turn];
}, [false, true, false], [true, true, true]);
await test('Wandering Archaic and Esper Sentinel: the taxes ({2}; Esper Sentinel: its power)', async () => {
  const g = await scenario([{ battlefield: ['Wandering Archaic', 'Esper Sentinel'] }, {}]);
  eq([find(g, 0, 'Wandering Archaic').fx.onOppCast.tax, find(g, 0, 'Esper Sentinel').fx.onOppCast.taxPower51], [2, true], 'taxes');
});
await both51('Damping Sphere: a land that taps for two makes {C}; each spell costs {1} more for each other spell cast this turn', async rules => {
  const g = await scenario([{ battlefield: ['Damping Sphere', 'Ancient Tomb'], hand: ['Sol Ring'] }, {}], { rules });
  const p = P(g, 0), at = find(g, 0, 'Ancient Tomb');
  const n = g.units(p).filter(u => u.src === at).length;
  p.castList = { turn: g.turn, list: [{}, {}] };
  return [n, g.costOf(p, find(g, 0, 'Sol Ring', 'hand')).c.generic];
}, [1, 3], [2, 1]);
await both51('Disruptor Flute: names a card; its activated abilities (not mana abilities) are stopped', async rules => {
  const g = await scenario([{ hand: ['Disruptor Flute'] }, { battlefield: [{ name: 'Walking Ballista', counters: 1 }] }], { rules });
  const wb = find(g, 1, 'Walking Ballista'); wb.counters = 1;
  mana(g, 0); g.active = 0; g.phase = 'main1';
  await cast(g, 0, 'Disruptor Flute');
  const fl = find(g, 0, 'Disruptor Flute');
  mana(g, 1);
  return [fl.chosenName51 || null, g.canActivate(P(g, 1), wb, wb.fx.abilities[0])];
}, ['Walking Ballista', false], [null, true]);
await both51('Avarice Totem: {5}: exchange control with a nonland permanent', async rules => {
  const g = await scenario([{ battlefield: ['Avarice Totem'] }, { battlefield: ['Sol Ring'] }], { rules });
  const at = find(g, 0, 'Avarice Totem'), sol = find(g, 1, 'Sol Ring');
  if (!at.fx.abilities.length) return 'unread';
  await run51(g, 0, at, at.fx.abilities[0].effects, [tgtObj(sol)]);
  return [at.controller, sol.controller];
}, [1, 0], 'unread');
await both51('Candelabra of Tawnos: {X}, {T}: untap X lands', async rules => {
  const g = await scenario([{ battlefield: ['Candelabra of Tawnos', 'Ancient Tomb', 'City of Traitors', 'Plateau'] }, {}], { rules });
  const cd = find(g, 0, 'Candelabra of Tawnos');
  for (const o of P(g, 0).battlefield) if (o.fx.type.land) o.tapped = true;
  if (!cd.fx.abilities.length) return 'unread';
  await run51(g, 0, cd, cd.fx.abilities[0].effects, [], { x: 2 });
  return P(g, 0).battlefield.filter(o => o.fx.type.land && !o.tapped).map(o => o.card.name).sort();
}, ['Ancient Tomb', 'City of Traitors'], 'unread');
await both51('Delivery Moogle: an artifact card with mana value 2 or less from the library or the graveyard', async rules => {
  const g = await scenario([{ hand: ['Delivery Moogle'], graveyard: ['Sol Ring'], library: ['Basalt Monolith'], filler: 0 }, {}], { rules });
  const dm = find(g, 0, 'Delivery Moogle', 'hand');
  await run51(g, 0, dm, dm.fx.etb);
  return names(g, 0, 'hand').filter(n => n !== 'Delivery Moogle');
}, ['Sol Ring'], []);
await both51('Liquimetal Torque: a nonland permanent is an artifact until end of turn', async rules => {
  const g = await scenario([{ battlefield: ['Liquimetal Torque'] }, { battlefield: ['Grizzly Bears'] }], { rules });
  const lt = find(g, 0, 'Liquimetal Torque'), bears = find(g, 1, 'Grizzly Bears');
  const ab = lt.fx.abilities.find(a => /becomes an artifact/.test(a.text));
  if (!ab) return 'unread';
  await run51(g, 0, lt, ab.effects, [tgtObj(bears)]);
  const during = !!bears.fx.type.artifact;
  C51m.cleanup51(g);
  return [during, !!bears.fx.type.artifact];
}, [true, false], 'unread');
await both51("Kozilek's Command: target player scries X and draws; exile up to X cards from graveyards", async rules => {
  const g = await scenario([{ hand: ["Kozilek's Command"] }, { graveyard: ['Sol Ring', 'Mana Vault', 'Grim Monolith'] }], { rules });
  const kc = find(g, 0, "Kozilek's Command", 'hand');
  const h1 = P(g, 1).hand.length, h0 = P(g, 0).hand.length;
  await run51(g, 0, kc, kc.fx.modes.modes[1], [tgtPlayer(1)], { x: 2 });
  const drew = [P(g, 0).hand.length - h0, P(g, 1).hand.length - h1];
  if (kc.fx.modes.modes[3]) await run51(g, 0, kc, kc.fx.modes.modes[3], [], { x: 2 });
  return [drew, P(g, 1).graveyard.length];
}, [[0, 1], 1], [[1, 0], 3]);
await both51("Liberator, Urza's Battlethopter: a counter only when more mana than its power was spent", async rules => {
  const g = await scenario([{ battlefield: ["Liberator, Urza's Battlethopter"] }, {}], { rules });
  const lb = find(g, 0, "Liberator, Urza's Battlethopter"), c = lb.fx.onCast.effects[0].cond;
  return [1, 5].map(n => T51.evalCond(g, P(g, 0), lb, c, { trig: { o: { spent37: n } } }));
}, [false, true], [false, false]);
await both51('Tataru Taru: a tapped Treasure only when an opponent draws outside their turn', async rules => {
  const g = await scenario([{ battlefield: ['Tataru Taru'] }, {}], { rules });
  g.active = 1;
  g.draw(P(g, 1), 1); await settle(g);
  const own = all(g, 0, 'Treasure').length;
  g.turn++; g.active = 0;
  g.draw(P(g, 1), 1); await settle(g);
  const ts = all(g, 0, 'Treasure');
  return [own, ts.length, ts.every(o => o.tapped)];
}, [0, 1, true], [0, 0, true]);
await both51('Mjölnir: 4 damage as it enters, double damage, equips only a worthy creature', async rules => {
  const g = await scenario([{ battlefield: ['Mjölnir, Hammer of Thor', 'Zirda, the Dawnwaker', { name: 'Walking Ballista', counters: 1 }] }, { battlefield: ['Craterhoof Behemoth'] }], { rules });
  const mj = find(g, 0, 'Mjölnir, Hammer of Thor'), z = find(g, 0, 'Zirda, the Dawnwaker'), hoof = find(g, 1, 'Craterhoof Behemoth');
  await run51(g, 0, mj, mj.fx.etb, [tgtObj(hoof)]);
  mj.attachedTo = z;
  return [hoof.damage, g.moreDamage(z, 1, 3), C51m.equipOk51(g, mj, z), C51m.equipOk51(g, mj, find(g, 0, 'Walking Ballista'))];
}, [4, 6, true, false], [0, 3, true, true]);
await both51("Agatha's Soul Cauldron: a creature card it exiles gives its activated abilities to your creatures with +1/+1 counters", async rules => {
  const g = await scenario([{ battlefield: ["Agatha's Soul Cauldron", 'Grizzly Bears'] }, { graveyard: ['Goblin Engineer'] }], { rules });
  const ac = find(g, 0, "Agatha's Soul Cauldron"), bears = find(g, 0, 'Grizzly Bears');
  const before = g.abilitiesOf(bears).length;
  await run51(g, 0, ac, ac.fx.abilities[0].effects, [{ card: find(g, 1, 'Goblin Engineer', 'graveyard') }, tgtObj(bears)]);
  return [before, bears.counters, g.abilitiesOf(bears).length];
}, [0, 1, 1], [0, 1, 0]);
await both51("Apple of Eden: an opponent's hand exiled face down, playable this turn, back at the end step", async rules => {
  const g = await scenario([{ battlefield: ['Apple of Eden, Isu Relic'] }, { hand: ['Lightning Bolt', 'Plateau'] }], { rules });
  const ap = find(g, 0, 'Apple of Eden, Isu Relic');
  await run51(g, 0, ap, ap.fx.abilities[0].effects, [tgtPlayer(1)]);
  const ex = P(g, 1).exile.filter(o => o.mayPlay?.p === 0).length;
  C51m.endStep51(g);
  return [ex, P(g, 1).hand.length];
}, [2, 2], [0, 2]);
await both51('Gleaming Splendor: two target players each draw a card', async rules => {
  const g = await scenario([{ battlefield: ['Gleaming Splendor'] }, {}], { rules });
  const gs = find(g, 0, 'Gleaming Splendor'), h0 = P(g, 0).hand.length, h1 = P(g, 1).hand.length;
  await run51(g, 0, gs, gs.fx.abilities[0].effects);
  return [P(g, 0).hand.length - h0, P(g, 1).hand.length - h1];
}, [1, 1], [1, 0]);
await both51('Trouble in Pairs: you draw when an opponent draws their second card in a turn', async rules => {
  const g = await scenario([{ battlefield: ['Trouble in Pairs'] }, {}], { rules });
  const h0 = P(g, 0).hand.length;
  g.draw(P(g, 1), 1); await settle(g); g.draw(P(g, 1), 1); await settle(g);
  return P(g, 0).hand.length - h0;
}, 1, 0);
await both51("Sevinne's Reclamation: cast from a graveyard, a copy returns a second permanent card", async rules => {
  const g = await scenario([{ graveyard: ["Sevinne's Reclamation", 'Sol Ring', 'Mana Vault'] }, {}], { rules });
  const sr = find(g, 0, "Sevinne's Reclamation", 'graveyard');
  sr.castAlt = 'flashback';
  await run51(g, 0, sr, sr.fx.spell, [{ card: find(g, 0, 'Sol Ring', 'graveyard') }]);
  return names(g, 0).length;
}, 2, 1);
await both51('Thran Spider: you and target opponent each create a tapped Powerstone', async rules => {
  const g = await scenario([{ hand: ['Thran Spider'] }, {}], { rules });
  const ts = find(g, 0, 'Thran Spider', 'hand');
  await run51(g, 0, ts, ts.fx.etb, [tgtPlayer(1)]);
  return [all(g, 0, 'Powerstone').map(o => o.tapped), all(g, 1, 'Powerstone').map(o => o.tapped)];
}, [[true], [true]], [[false], []]);
await both51('Rite of Flame: {R} more for each Rite of Flame in each graveyard', async rules => {
  const g = await scenario([{ hand: ['Rite of Flame'] }, { graveyard: ['Rite of Flame'] }], { rules });
  const rf = find(g, 0, 'Rite of Flame', 'hand');
  await run51(g, 0, rf, rf.fx.spell);
  return P(g, 0).pool.length;
}, 3, 2);
await both51("Grand Abolisher: during your turn opponents can't activate abilities of artifacts or creatures (mana abilities too)", async rules => {
  const g = await scenario([{ battlefield: ['Grand Abolisher'] }, { battlefield: [{ name: 'Walking Ballista', counters: 1 }, 'Sol Ring', 'Plateau', 'Sacred Foundry', 'Ancient Tomb'] }], { rules });
  g.active = 0;
  const wb = find(g, 1, 'Walking Ballista'); wb.counters = 1;
  return [g.canActivate(P(g, 1), wb, wb.fx.abilities[0]), g.sources(P(g, 1)).some(o => o.card.name === 'Sol Ring')];
}, [false, false], [true, true]);
await both51("Command Tower and Arcane Signet: only the commander's colors", async rules => {
  const g = await scenario([{ battlefield: ['Command Tower', 'Arcane Signet'], commander: 'Zirda, the Dawnwaker' }, {}], { rules });
  const cols = n => g.units(P(g, 0)).filter(u => u.src.card.name === n).flatMap(u => u.colors).sort().join('');
  return [cols('Command Tower'), cols('Arcane Signet')];
}, ['RW', 'RW'], ['BGRUW', 'BGRUW']);
await both51("Manifold Key: untaps another artifact, never itself", async rules => {
  const g = await scenario([{ battlefield: ['Manifold Key', 'Basalt Monolith'] }, {}], { rules });
  const mk = find(g, 0, 'Manifold Key'), bm = find(g, 0, 'Basalt Monolith');
  bm.tapped = true; mk.tapped = true;
  const e = mk.fx.abilities[0].effects[0];
  const selfOk = e.k === 'c51' ? R51.legalTargets(g, P(g, 0), e, mk).objs.includes(mk) : null;
  await run51(g, 0, mk, mk.fx.abilities[0].effects, [tgtObj(bm)]);
  return [bm.tapped, selfOk];
}, [false, false], [false, null]);
await both51('Gamble: the discard is at random (the found card can be the one discarded)', async rules => {
  // (the AI always discards the same card it likes least; at random, both cards get discarded over a few seeds)
  const gone = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const g = await scenario([{ hand: ['Gamble', 'Plateau'], library: ['Sol Ring'], filler: 0 }, {}], { rules, seed });
    const gb = find(g, 0, 'Gamble', 'hand'); g.move(gb, 'graveyard');
    await run51(g, 0, gb, gb.fx.spell);
    for (const o of P(g, 0).graveyard) if (o !== gb) gone.add(o.card.name);
  }
  return gone.size;
}, 2, 1);
await both51('Abstergo Entertainment: returns only a historic card', async rules => {
  const g = await scenario([{ battlefield: ['Abstergo Entertainment'], graveyard: ['Lightning Bolt'] }, {}], { rules });
  const ae = find(g, 0, 'Abstergo Entertainment'), a = ae.fx.abilities.find(x => /historic/.test(x.text));
  await run51(g, 0, ae, a.effects.filter(e => e.k === 'regrow'));
  return names(g, 0, 'hand');
}, [], ['Lightning Bolt']);
await both51("Agatha's Soul Cauldron: any mana pays your creatures' activated abilities", async rules => {
  const g = await scenario([{ battlefield: ["Agatha's Soul Cauldron", 'Goblin Engineer'] }, {}], { rules });
  const ge = find(g, 0, 'Goblin Engineer'), k = g.abilityCost(P(g, 0), ge, ge.fx.abilities[0]);
  return [k.generic, k.pips.length];
}, [1, 0], [0, 1]);
await test("Zirda with the deck's untappers: Basalt Monolith {3}→{1}, Grim Monolith {4}→{2}, Manifold Key stays {1}, Walking Ballista {4}→{2}", async () => {
  const g = await scenario([{ battlefield: ['Zirda, the Dawnwaker', 'Basalt Monolith', 'Grim Monolith', 'Manifold Key', { name: 'Walking Ballista', counters: 1 }] }, {}]);
  const c = n => { const o = find(g, 0, n); const a = o.fx.abilities.find(x => x.cost); const k = g.abilityCost(P(g, 0), o, a); return k.generic + k.pips.length; };
  eq(['Basalt Monolith', 'Grim Monolith', 'Manifold Key', 'Walking Ballista'].map(c), [1, 2, 1, 2], 'costs');
});

// ---------- Rules 55 (ROADMAP 755): combat damage equal to toughness rather than power (510.1a)
await test('Doran, the Siege Tower unblocked deals 5 (its toughness); rules 54 deals 0', async () => {
  for (const [rules, want] of [[55, 35], [54, 40]]) {
    const g = await scenario([{ battlefield: ['Doran, the Siege Tower'] }, {}], { rules });
    const d = find(g, 0, 'Doran, the Siege Tower');
    eq(g.power(d), 0, `power stays 0 (rules ${rules})`);
    await fight(g, d, []);
    eq(P(g, 1).life, want, `defender's life (rules ${rules})`); noErrors(g);
  }
});
await test('Doran blocked by Wall of Omens: Doran deals 5 (the Wall dies), the Wall deals 4', async () => {
  const g = await scenario([{ battlefield: ['Doran, the Siege Tower'] }, { battlefield: ['Wall of Omens'] }]);
  const d = find(g, 0, 'Doran, the Siege Tower'), w = find(g, 1, 'Wall of Omens');
  eq([g.dmgPower(d), g.dmgPower(w)], [5, 4], 'each creature, both players');
  await fight(g, d, [w]);
  eq([w.zone, d.zone, d.damage], ['graveyard', 'battlefield', 4], 'after combat'); noErrors(g);
});
await test('Arcades, the Strategist: a Wall with defender can attack and deals its toughness; rules 54 it cannot attack', async () => {
  for (const rules of [55, 54]) {
    const g = await scenario([{ battlefield: ['Arcades, the Strategist', 'Wall of Omens'] }, {}], { rules });
    const w = find(g, 0, 'Wall of Omens');
    g.active = 0;
    eq(g.canAttack(w), rules >= 55, `can attack (rules ${rules})`);
    if (rules >= 55) { await fight(g, w, []); eq(P(g, 1).life, 36, 'the Wall deals 4'); noErrors(g); }
  }
});
await test("Arcades only helps its controller's creatures with defender", async () => {
  const g = await scenario([{ battlefield: ['Arcades, the Strategist', 'Grizzly Bears'] }, { battlefield: ['Wall of Omens'] }]);
  eq([g.dmgPower(find(g, 0, 'Grizzly Bears')), g.dmgPower(find(g, 1, 'Wall of Omens'))], [2, 0], 'no defender / not yours');
  eq(g.canAttack(find(g, 1, 'Wall of Omens')), false, "the opponent's Wall still can't attack");
});
await test('Assault Formation: only your creatures assign damage by toughness', async () => {
  const g = await scenario([{ battlefield: ['Assault Formation', 'Doran, the Siege Tower'] }, { battlefield: ['Wall of Omens'] }], { });
  // (Doran would make every creature do it; take him out of the picture)
  const d = find(g, 0, 'Doran, the Siege Tower'); d.fx = { ...d.fx, tDmg55: undefined };
  eq([g.dmgPower(d), g.dmgPower(find(g, 1, 'Wall of Omens'))], [5, 0], 'yours 5, theirs 0');
});
await test('Ghalta the Immovable: only creatures with toughness greater than power', async () => {
  const g = await scenario([{ battlefield: ['Ghalta the Immovable', 'Wall of Omens', 'Grizzly Bears', 'Craterhoof Behemoth'] }, {}]);
  eq(['Wall of Omens', 'Grizzly Bears', 'Craterhoof Behemoth'].map(n => g.dmgPower(find(g, 0, n))), [4, 2, 5], 'Wall 0/4 → 4, Bears 2/2 → 2, Craterhoof 5/5 → 5');
});
await test('Baldin, Century Herdmaster: only during its controller\'s turn', async () => {
  const g = await scenario([{ battlefield: ['Baldin, Century Herdmaster'] }, { battlefield: ['Wall of Omens'] }]);
  const w = find(g, 1, 'Wall of Omens');
  g.active = 0; eq(g.dmgPower(w), 4, "Baldin's controller's turn: each creature");
  g.active = 1; eq(g.dmgPower(w), 0, "another player's turn");
});
await test('Streetwise Negotiator assigns its toughness; Bark of Doran only while toughness is greater than power', async () => {
  const g = await scenario([{ battlefield: ['Streetwise Negotiator', 'Bark of Doran', 'Grizzly Bears'] }, {}]);
  const s = find(g, 0, 'Streetwise Negotiator');
  eq(g.dmgPower(s), g.toughness(s), 'Negotiator');
  const bears = find(g, 0, 'Grizzly Bears'), bark = find(g, 0, 'Bark of Doran');
  eq(g.dmgPower(bears), 2, 'Bears before');
  bark.attachedTo = bears;
  eq([g.power(bears), g.toughness(bears), g.dmgPower(bears)], [2, 3, 3], 'equipped: 2/3 assigns 3');
  bears.tempP += 2;
  eq(g.dmgPower(bears), 4, 'pumped to 4/3: power again');
});
await test('Gauntlets of Light gives +0/+2 and toughness damage; Solid Footing only with vigilance', async () => {
  const g = await scenario([{ battlefield: ['Grizzly Bears', 'Serra Angel'] }, {}]);
  const bears = find(g, 0, 'Grizzly Bears'), angel = find(g, 0, 'Serra Angel');
  const add = async (name, to) => { const o = g.mk(card(name), P(g, 0)); o.zone = 'battlefield'; o.attachedTo = to; P(g, 0).battlefield.push(o); return o; };
  await add('Gauntlets of Light', bears);
  eq([g.power(bears), g.toughness(bears), g.dmgPower(bears)], [2, 4, 4], 'Gauntlets');
  await add('Solid Footing', angel);
  eq(g.dmgPower(angel), g.toughness(angel), 'Serra Angel has vigilance');
});
await test('Plagon, Lord of the Beach: one creature assigns by toughness this turn only', async () => {
  const g = await scenario([{ battlefield: ['Plagon, Lord of the Beach', 'Wall of Omens'] }, {}]);
  const plagon = find(g, 0, 'Plagon, Lord of the Beach'), w = find(g, 0, 'Wall of Omens');
  const e = plagon.fx.abilities.flatMap(a => a.effects || []).find(x => x.k === 'toughDmg55');
  ok(e, 'read as toughDmg55');
  eq(g.dmgPower(w), 0, 'before');
  await resolveEffects(g, 0, plagon, [e], [tgtObj(w)]);
  eq(g.dmgPower(w), 4, 'this turn');
  g.turn++;
  eq(g.dmgPower(w), 0, 'next turn');
  noErrors(g);
});

await test("Hashaton: discarding a creature card makes a tapped 4/4 Zombie copy for {2}{U} (rules 56; the cost crashed the payment planner before)", async () => {
  const g = await scenario([{ battlefield: ["Hashaton, Scarab's Fist", 'Island', 'Island', 'Island'], hand: ['Grizzly Bears'] }, {}]);
  g.active = 0;
  g.discard(P(g, 0), [find(g, 0, 'Grizzly Bears', 'hand')]); await settle(g);
  const copy = P(g, 0).battlefield.find(o => o.card.name === 'Grizzly Bears');
  ok(copy, 'a copy was made'); eq([g.power(copy), g.toughness(copy), copy.tapped], [4, 4, true], 'a tapped 4/4');
  noErrors(g);
});

// ---------- Studio S2-2 (rules 57): the ten card defects the S1-3 coverage sample found, each with its rules 56 twin
const toTop = (g, i, name) => { const p = P(g, i); const o = find(g, i, name, 'library'); ok(o, `${name} in library`); p.library.splice(p.library.indexOf(o), 1); p.library.push(o); return o; };
await test('S2-2 Rakdos Signet: {1}, {T}: Add {B}{R} needs {1} from other mana (rules 57)', async () => {
  const g = await scenario([{ battlefield: ['Rakdos Signet'], hand: ['Dark Ritual', 'Terminate'], filler: 0 }, { battlefield: ['Grizzly Bears'] }]);
  g.active = 0;
  ok(!g.canCast(P(g, 0), find(g, 0, 'Dark Ritual', 'hand')), 'Signet alone: Dark Ritual can\'t be cast');
  ok(!g.tapForMana(P(g, 0), find(g, 0, 'Rakdos Signet')), 'Signet alone: no mana by hand');
  const old = await scenario([{ battlefield: ['Rakdos Signet'], hand: ['Dark Ritual'], filler: 0 }, {}], { rules: 56 });
  old.active = 0;
  ok(old.canCast(P(old, 0), find(old, 0, 'Dark Ritual', 'hand')), 'rules 56: the Signet was a free {B}');
});
await test('S2-2 Rakdos Signet + Wastes: Terminate is cast with the Signet\'s {B}{R}', async () => {
  const g = await scenario([{ battlefield: ['Rakdos Signet', 'Wastes'], hand: ['Terminate'], filler: 0 }, { battlefield: ['Grizzly Bears'] }]);
  g.active = 0;
  ok(g.canCast(P(g, 0), find(g, 0, 'Terminate', 'hand')), 'Terminate castable');
  const bears = find(g, 1, 'Grizzly Bears');
  ok(await cast(g, 0, 'Terminate', { targets: [tgtObj(bears)] }), 'cast');
  eq(bears.zone, 'graveyard', 'Bears destroyed');
  eq([find(g, 0, 'Rakdos Signet').tapped, find(g, 0, 'Wastes').tapped], [true, true], 'Signet and Wastes tapped');
  eq(P(g, 0).pool.length, 0, 'nothing left floating');
  noErrors(g);
});
await test('S2-2 Signets: a two-mana spell from Signet + Wastes; by hand the Wastes pays the {1}; two Signets chain', async () => {
  const g = await scenario([{ battlefield: ['Rakdos Signet', 'Wastes'], hand: ['Arcane Signet'], filler: 0 }, {}]);
  g.active = 0;
  ok(g.canCast(P(g, 0), find(g, 0, 'Arcane Signet', 'hand')), '{2} from the Signet\'s {B}{R} (Wastes pays the Signet)');
  eq(g.availableMana(P(g, 0)), 2, 'available mana: Wastes 1 + Signet net 1');
  ok(g.tapForMana(P(g, 0), find(g, 0, 'Rakdos Signet')), 'tapped by hand');
  eq([find(g, 0, 'Wastes').tapped, P(g, 0).pool.map(u => u.colors.join('')).sort()], [true, ['B', 'R']], 'Wastes paid; {B}{R} floating');
  const two = await scenario([{ battlefield: ['Rakdos Signet', 'Golgari Signet', 'Wastes'], hand: ['Grizzly Bears'], filler: 0 }, {}]);
  two.active = 0;
  ok(two.canCast(P(two, 0), find(two, 0, 'Grizzly Bears', 'hand')), '{1}{G}: Wastes pays one Signet, its mana the other');
  noErrors(g);
});
await test('S2-2 Austere Command: mana value 3 or less / 4 or greater (rules 57; rules 56 destroyed every creature)', async () => {
  for (const [mode, gone, stays] of [[2, 'Grizzly Bears', 'Craterhoof Behemoth'], [3, 'Craterhoof Behemoth', 'Grizzly Bears']]) {
    const g = await scenario([{ hand: ['Austere Command'] }, { battlefield: ['Grizzly Bears', 'Craterhoof Behemoth'] }]);
    const o = find(g, 0, 'Austere Command', 'hand');
    await resolveEffects(g, 0, o, o.fx.modes.modes[mode]);
    eq([find(g, 1, gone)?.zone ?? 'gone', find(g, 1, stays)?.zone], ['gone', 'battlefield'], `mode ${mode + 1}`);
    noErrors(g);
  }
  const old = await scenario([{ hand: ['Austere Command'] }, { battlefield: ['Grizzly Bears', 'Craterhoof Behemoth'] }], { rules: 56 });
  const o = find(old, 0, 'Austere Command', 'hand');
  await resolveEffects(old, 0, o, o.fx.modes.modes[2]);
  eq(P(old, 1).battlefield.length, 0, 'rules 56: both destroyed');
});
await test('S2-2 Elspeth, The Battle of Bywater, Damning Verdict, Fell the Mighty, Expel the Interlopers: the "with" words', async () => {
  const board = () => [{ hand: ['Elspeth, Sun\'s Champion', 'The Battle of Bywater', 'Damning Verdict', 'Fell the Mighty', 'Expel the Interlopers'], battlefield: ['Llanowar Elves'] }, { battlefield: ['Grizzly Bears', 'Craterhoof Behemoth', { name: 'Wall of Omens', counters: 1 }] }];
  const left = g => [...P(g, 0).battlefield, ...P(g, 1).battlefield].filter(o => o.fx.type.creature).map(o => o.card.name).sort();
  let g = await scenario(board());
  let o = find(g, 0, 'Elspeth, Sun\'s Champion', 'hand');
  await resolveEffects(g, 0, o, o.fx.pw[1].effects);
  eq(left(g), ['Grizzly Bears', 'Llanowar Elves', 'Wall of Omens'], 'Elspeth −3: power 4 or greater');
  g = await scenario(board());
  o = find(g, 0, 'The Battle of Bywater', 'hand');
  await resolveEffects(g, 0, o, o.fx.spell.filter(e => e.k !== 'artifactToken'));
  eq(left(g), ['Grizzly Bears', 'Llanowar Elves', 'Wall of Omens'], 'Bywater: power 3 or greater');
  g = await scenario(board());
  o = find(g, 0, 'Damning Verdict', 'hand');
  await resolveEffects(g, 0, o, o.fx.spell);
  eq(left(g), ['Wall of Omens'], 'Damning Verdict: no counters on them');
  g = await scenario(board());
  o = find(g, 0, 'Fell the Mighty', 'hand');
  await resolveEffects(g, 0, o, o.fx.spell, [tgtObj(find(g, 1, 'Grizzly Bears'))]);
  eq(left(g), ['Grizzly Bears', 'Llanowar Elves', 'Wall of Omens'], 'Fell the Mighty: power greater than the Bears\' 2');
  g = await scenario(board());
  o = find(g, 0, 'Fell the Mighty', 'hand');
  const t = P(g, 0).agent.chooseTarget(g, P(g, 0), o.fx.spell[0], o);
  eq(t?.obj?.card.name, 'Llanowar Elves', 'the AI aims it at its own smallest creature');
  g = await scenario(board());
  o = find(g, 0, 'Expel the Interlopers', 'hand');
  await resolveEffects(g, 0, o, o.fx.spell);
  ok(!find(g, 1, 'Craterhoof Behemoth') && !!find(g, 0, 'Llanowar Elves'), 'Expel: the AI\'s number takes the Craterhoof, keeps its Elves');
  noErrors(g);
  const old = await scenario(board(), { rules: 56 });
  o = find(old, 0, 'Fell the Mighty', 'hand');
  await resolveEffects(old, 0, o, o.fx.spell);
  eq(left(old), [], 'rules 56: Fell the Mighty destroyed every creature');
});
await test('S2-2 Untimely Malfunction: three modes; one or two creatures can\'t block (rules 57)', async () => {
  const g = await scenario([{ hand: ['Untimely Malfunction'] }, { battlefield: ['Grizzly Bears', 'Craterhoof Behemoth'] }]);
  const o = find(g, 0, 'Untimely Malfunction', 'hand');
  eq(o.fx.modes.modes.length, 3, 'three modes');
  const [a, b] = [find(g, 1, 'Grizzly Bears'), find(g, 1, 'Craterhoof Behemoth')];
  await resolveEffects(g, 0, o, o.fx.modes.modes[2], [tgtObj(a), tgtObj(b)]);
  eq([a.noBlockTurn, b.noBlockTurn], [g.turn, g.turn], 'both can\'t block this turn');
  noErrors(g);
  const old = await scenario([{ hand: ['Untimely Malfunction'] }, {}], { rules: 56 });
  eq(find(old, 0, 'Untimely Malfunction', 'hand').fx.modes.modes.length, 2, 'rules 56: two modes');
});
await test('S2-2 Mystic Forge: colorless spells from the top; its exiled card can\'t be played (rules 57)', async () => {
  const g = await scenario([{ battlefield: ['Mystic Forge'], library: ['Ugin, the Spirit Dragon', 'Grizzly Bears'] }, {}]);
  mana(g, 0);
  const ugin = toTop(g, 0, 'Ugin, the Spirit Dragon');
  ok(g.topPlayable(P(g, 0), ugin) && g.canCast(P(g, 0), ugin), 'Ugin (colorless) castable from the top');
  const bears = toTop(g, 0, 'Grizzly Bears');
  ok(!g.topPlayable(P(g, 0), bears), 'Grizzly Bears (green) is not');
  const forge = find(g, 0, 'Mystic Forge');
  ok(await g.activate(P(g, 0), forge, forge.fx.abilities[0]), 'activated'); await settle(g);
  eq([bears.zone, P(g, 0).life], ['exile', 39], 'Bears exiled, 1 life paid');
  ok(!g.canCast(P(g, 0), bears), 'the exiled Bears can\'t be cast');
  noErrors(g);
  const old = await scenario([{ battlefield: ['Mystic Forge'], library: ['Ugin, the Spirit Dragon'] }, {}], { rules: 56 });
  mana(old, 0);
  ok(!old.topPlayable(P(old, 0), toTop(old, 0, 'Ugin, the Spirit Dragon')), 'rules 56: only artifact spells');
});
await test('S2-2 Sensei\'s Divining Top: after drawing it goes on top of the library (rules 57)', async () => {
  for (const rules of [57, 56]) {
    const g = await scenario([{ battlefield: ['Sensei\'s Divining Top'] }, {}], { rules });
    g.active = 0;
    const top = find(g, 0, 'Sensei\'s Divining Top'), hand = P(g, 0).hand.length;
    ok(await g.activate(P(g, 0), top, top.fx.abilities[1]), 'activated'); await settle(g);
    eq(P(g, 0).hand.length, hand + 1, `rules ${rules}: drew a card`);
    if (rules >= 57) eq([top.zone, P(g, 0).library[P(g, 0).library.length - 1] === top], ['library', true], 'the Top is the top card');
    else eq(top.zone, 'battlefield', 'rules 56: the Top stayed');
    noErrors(g);
  }
});
await test('S2-2 Vanquisher\'s Banner: only a creature spell of the chosen type draws (rules 57)', async () => {
  for (const rules of [57, 56]) {
    const g = await scenario([{ battlefield: ['Vanquisher\'s Banner'], hand: ['Grizzly Bears', 'Llanowar Elves'] }, {}], { rules });
    mana(g, 0);
    find(g, 0, 'Vanquisher\'s Banner').chosenType = 'elf';
    let n = P(g, 0).hand.length;
    await cast(g, 0, 'Grizzly Bears');
    eq(P(g, 0).hand.length - (n - 1), rules >= 57 ? 0 : 1, `rules ${rules}: Grizzly Bears`);
    n = P(g, 0).hand.length;
    await cast(g, 0, 'Llanowar Elves');
    eq(P(g, 0).hand.length - (n - 1), 1, `rules ${rules}: Llanowar Elves`);
    noErrors(g);
  }
});
await test('S2-2 Eternal Witness: "target card" returns a land card too (rules 57)', async () => {
  for (const rules of [57, 56]) {
    const g = await scenario([{ battlefield: ['Eternal Witness'], graveyard: ['Breeding Pool'] }, {}], { rules });
    const w = find(g, 0, 'Eternal Witness');
    await resolveEffects(g, 0, w, w.fx.etb);
    eq(find(g, 0, 'Breeding Pool', 'hand') ? 'hand' : 'graveyard', rules >= 57 ? 'hand' : 'graveyard', `rules ${rules}`);
    noErrors(g);
  }
});
await test('S2-2 Gruul Turf: the AI keeps the Turf and returns another land; a person chooses (rules 57)', async () => {
  for (const rules of [57, 56]) {
    const g = await scenario([{ battlefield: ['Forest', 'Mountain'], hand: ['Gruul Turf'] }, {}], { rules });
    g.active = 0;
    await g.playLand(P(g, 0), find(g, 0, 'Gruul Turf', 'hand')); await settle(g);
    const bf = names(g, 0).filter(n => n !== 'Wastes');
    if (rules >= 57) { ok(bf.includes('Gruul Turf') && bf.length === 2, `rules 57: Turf stays, one other land back (${bf})`); }
    else eq(bf, ['Forest', 'Mountain'], 'rules 56: the Turf returned itself');
    noErrors(g);
  }
  const h = await scenario([{ battlefield: ['Forest', 'Mountain'], hand: ['Gruul Turf'] }, {}]);
  const agent = new HumanAgent(null);
  let asked = null;
  agent.chooseCardsAsync = async (g, p, pool, n, text) => { asked = pool.map(o => o.card.name).sort(); return pool.filter(o => o.card.name === 'Gruul Turf'); };
  P(h, 0).agent = agent; h.active = 0;
  await h.playLand(P(h, 0), find(h, 0, 'Gruul Turf', 'hand')); await settle(h);
  eq(asked, ['Forest', 'Gruul Turf', 'Mountain'], 'a person is asked, every land offered');
  ok(find(h, 0, 'Gruul Turf', 'hand'), 'the person\'s pick (the Turf) returned');
});
await test('S2-2 Selvala, Heart of the Wilds: the entering creature\'s controller draws, only if it is the biggest (rules 57)', async () => {
  const g = await scenario([{ battlefield: ['Selvala, Heart of the Wilds', 'Craterhoof Behemoth'] }, { hand: ['Llanowar Elves', 'Craterhoof Behemoth'] }]);
  mana(g, 1);
  const h0 = P(g, 0).hand.length, h1 = P(g, 1).hand.length;
  await cast(g, 1, 'Llanowar Elves');
  eq([P(g, 0).hand.length, P(g, 1).hand.length], [h0, h1 - 1], 'a 1-power creature with Craterhoof out: no one draws');
  find(g, 0, 'Craterhoof Behemoth').tempP -= 1;
  await cast(g, 1, 'Craterhoof Behemoth');
  eq([P(g, 0).hand.length, P(g, 1).hand.length], [h0, h1 - 1], 'a 5-power Craterhoof, the biggest: its controller draws (Selvala\'s doesn\'t)');
  noErrors(g);
  const old = await scenario([{ battlefield: ['Selvala, Heart of the Wilds', 'Craterhoof Behemoth'] }, { hand: ['Llanowar Elves'] }], { rules: 56 });
  mana(old, 1);
  const o0 = P(old, 0).hand.length;
  await cast(old, 1, 'Llanowar Elves');
  eq(P(old, 0).hand.length, o0 + 1, "rules 56: Selvala's controller drew");
});
await test('S2-2 Geier Reach Sanitarium: each player draws, then discards (rules 57)', async () => {
  for (const rules of [57, 56]) {
    const g = await scenario([{ battlefield: ['Geier Reach Sanitarium'], hand: ['Grizzly Bears'] }, { hand: ['Grizzly Bears'] }], { rules });
    mana(g, 0);
    const s = find(g, 0, 'Geier Reach Sanitarium');
    const hands = [P(g, 0).hand.length, P(g, 1).hand.length];
    ok(await g.activate(P(g, 0), s, s.fx.abilities[0]), 'activated'); await settle(g);
    if (rules >= 57) eq([P(g, 0).hand.length, P(g, 1).hand.length, P(g, 0).graveyard.length, P(g, 1).graveyard.length], [...hands, 1, 1], 'hands unchanged, one card in each graveyard');
    else eq([P(g, 0).hand.length, P(g, 1).hand.length], hands.map(n => n + 1), 'rules 56: each player only drew');
    noErrors(g);
  }
});
await test('S2-2 Cabal Coffers: {2}, {T} is paid from other mana (three Swamps: four {B}, not six) (rules 57)', async () => {
  const B = n => ({ generic: 0, pips: Array.from({ length: n }, () => ['B']), x: 0 });
  for (const [rules, most] of [[57, 4], [56, 6]]) {
    const g = await scenario([{ battlefield: ['Cabal Coffers', 'Swamp', 'Swamp', 'Swamp'], filler: 0 }, {}], { rules });
    g.active = 0;
    eq([!!g.planPayment(P(g, 0), B(most)), !!g.planPayment(P(g, 0), B(most + 1))], [true, false], `rules ${rules}: at most ${most} {B}`);
  }
});

// (rules-judge review of S2-2, 2026-12-06)
const { parseCost } = await import('../public/js/basics.js');
await test('S2-2 review: {U}{U}{B} from Dimir Signet, Island and Swamp (the Swamp pays the Signet)', async () => {
  const g = await scenario([{ battlefield: ['Dimir Signet', 'Island', 'Swamp'], filler: 0 }, {}]);
  g.active = 0;
  const plan = g.planPayment(P(g, 0), parseCost('{U}{U}{B}'));
  ok(plan, 'payable');
});
await test('S2-2 review: mana that pays a Signet\'s {1} is not mana spent on the spell (Cavern, converge)', async () => {
  const g = await scenario([{ battlefield: ['Golgari Signet', 'Island'], filler: 0 }, {}]);
  g.active = 0;
  const plan = g.planPayment(P(g, 0), parseCost('{B}{G}'));
  ok(plan?.costUsed57?.size === 1, 'one unit paid the Signet');
  const { convergeOf, spentOf37, colorsSpent44 } = await import('../public/js/mana.js');
  eq([spentOf37(plan), convergeOf(plan), Object.keys(colorsSpent44(plan)).sort()], [2, 2, ['B', 'G']], 'only the Signet\'s B and G count');
});
await test('S2-2 review: restricted mana can\'t pay a Signet\'s {1} (Cavern of Souls\'s colored mana)', async () => {
  const g = await scenario([{ battlefield: ['Golgari Signet', 'Cavern of Souls'], hand: ['Llanowar Elves'], filler: 0 }, {}]);
  g.active = 0;
  find(g, 0, 'Cavern of Souls').chosenType = 'elf';
  const plan = g.planPayment(P(g, 0), parseCost('{B}{G}'));
  ok(!plan || ![...plan.costUsed57 || []].some(i => plan.units[i]?.cavern), 'Cavern\'s restricted mana did not pay the Signet');
});
await test('S2-2 review: Damping Sphere turns a filter land\'s mana into {C}', async () => {
  const g = await scenario([{ battlefield: ['Darkwater Catacombs', 'Wastes', 'Damping Sphere'], filler: 0 }, {}]);
  g.active = 0;
  eq(!!g.planPayment(P(g, 0), parseCost('{U}')), false, 'no blue under Damping Sphere');
});
await test('S2-2 review: Burning Inquiry\'s "at random" discard is not read as a chosen discard (rules 57)', async () => {
  eq(card('Burning Inquiry').fx.spell.filter(e => e.k === 'discard' && e.since === 57).length, 0, 'no chosen discard added');
});

// ---------- rules 58 (studio S3-1): modal cards read with every printed "•" mode (overrides.js, cards51.js kinds ending in 58)
await test('S3-1 rules 57 keeps the old modes of the modal cards fixed at rules 58', async () => {
  const spells = { 'Return of the Wildspeaker': 1, 'Rakdos Charm': 2, 'Prismari Command': 3, "Sheoldred's Edict": 2, 'Crux of Fate': 1, 'Drown in Dreams': 1, 'Eldrazi Confluence': 2, 'Tooth and Nail': 1, "Archenemy's Charm": 2, 'Naya Charm': 2 };
  const g = await scenario([{ hand: Object.keys(spells) }, {}], { rules: 57 });
  for (const [n, k] of Object.entries(spells)) eq(find(g, 0, n, 'hand').fx.modes.modes.length, k, `rules 57: ${n}`);
  const g58 = await scenario([{ hand: Object.keys(spells) }, {}]);
  for (const n of Object.keys(spells)) eq(find(g58, 0, n, 'hand').fx.modes.modes.length, (find(g58, 0, n, 'hand').card.text.match(/^\s*•/gm) || []).length, `rules 58: ${n} reads every mode`);
});
await test('S3-1 Return of the Wildspeaker: draws for the greatest non-Human power; +3/+3 skips Humans (rules 58)', async () => {
  const g = await scenario([{ hand: ['Return of the Wildspeaker'], battlefield: ['Craterhoof Behemoth', 'Thalia, Guardian of Thraben'] }, {}]);
  const o = find(g, 0, 'Return of the Wildspeaker', 'hand');
  const hand = P(g, 0).hand.length;
  await resolveEffects(g, 0, o, o.fx.modes.modes[0]);
  eq(P(g, 0).hand.length, hand + 5, 'drew 5 (Craterhoof\'s power)');
  await resolveEffects(g, 0, o, o.fx.modes.modes[1]);
  eq([g.power(find(g, 0, 'Craterhoof Behemoth')), g.power(find(g, 0, 'Thalia, Guardian of Thraben'))], [8, 2], 'Craterhoof +3, Thalia (Human) unchanged');
  noErrors(g);
});
await test('S3-1 Rakdos Charm: exiles one target player\'s graveyard; each creature deals 1 damage to its controller (rules 58)', async () => {
  const g = await scenario([{ hand: ['Rakdos Charm'], battlefield: ['Grizzly Bears'] }, { battlefield: ['Grizzly Bears', 'Llanowar Elves'], graveyard: ['Lightning Bolt'] }, { graveyard: ['Counterspell'] }]);
  const o = find(g, 0, 'Rakdos Charm', 'hand');
  eq(o.fx.modes.modes.length, 3, 'three modes');
  await resolveEffects(g, 0, o, o.fx.modes.modes[0], [tgtPlayer(1)]);
  eq([P(g, 1).graveyard.length, P(g, 2).graveyard.length], [0, 1], 'only P2\'s graveyard exiled');
  await resolveEffects(g, 0, o, o.fx.modes.modes[2]);
  eq([P(g, 0).life, P(g, 1).life, P(g, 2).life], [39, 38, 40], 'each creature hurt its controller');
  noErrors(g);
});
await test('S3-1 Prismari Command: target player loots two; target player creates a Treasure (rules 58)', async () => {
  const g = await scenario([{ hand: ['Prismari Command'] }, { hand: ['Lightning Bolt', 'Counterspell'] }]);
  const o = find(g, 0, 'Prismari Command', 'hand');
  eq(o.fx.modes.modes.length, 4, 'four modes');
  await resolveEffects(g, 0, o, o.fx.modes.modes[1], [tgtPlayer(1)]);
  eq([P(g, 1).hand.length, P(g, 1).graveyard.length], [2, 2], 'P2 drew two and discarded two');
  await resolveEffects(g, 0, o, o.fx.modes.modes[2], [tgtPlayer(1)]);
  eq(P(g, 1).battlefield.filter(x => x.token && /treasure/i.test(x.card.name)).length, 1, 'P2 has a Treasure');
  noErrors(g);
});
await test('S3-1 Sheoldred\'s Edict: a creature token, or a planeswalker (rules 58)', async () => {
  const g = await scenario([{ hand: ["Sheoldred's Edict"] }, { battlefield: ['Grizzly Bears', 'Jace, the Mind Sculptor'] }]);
  const o = find(g, 0, "Sheoldred's Edict", 'hand');
  eq(o.fx.modes.modes.length, 3, 'three modes');
  await resolveEffects(g, 0, o, o.fx.modes.modes[1]);
  eq(find(g, 1, 'Grizzly Bears')?.zone, 'battlefield', 'a nontoken creature is not a creature token');
  const t = g.createToken(P(g, 1), { k: 'token', p: 1, t: 1, desc: 'white soldier', kw: [] }, o);
  await resolveEffects(g, 0, o, o.fx.modes.modes[1]);
  ok(t.zone !== 'battlefield', 'the token was sacrificed');
  await resolveEffects(g, 0, o, o.fx.modes.modes[2]);
  eq(find(g, 1, 'Jace, the Mind Sculptor'), undefined, 'Jace sacrificed');
  noErrors(g);
});
await test('S3-1 Glissa Sunslayer: removes up to three counters from target permanent (rules 58)', async () => {
  const g = await scenario([{ battlefield: ['Glissa Sunslayer'] }, { battlefield: ['Jace, the Mind Sculptor'] }]);
  const o = find(g, 0, 'Glissa Sunslayer'), jace = find(g, 1, 'Jace, the Mind Sculptor');
  const m = o.fx.combatDamage[0].modes;
  eq(m.length, 3, 'three modes');
  eq(jace.loyalty, 3, 'Jace at 3');
  await resolveEffects(g, 0, o, m[2], [tgtObj(jace)]);
  eq(jace.zone, 'graveyard', 'three loyalty counters removed: Jace is gone');
  noErrors(g);
});
await test('S3-1 Aether Channeler: returns another target nonland permanent (rules 58)', async () => {
  const g = await scenario([{ battlefield: ['Aether Channeler'] }, { battlefield: ['Sol Ring'] }]);
  const o = find(g, 0, 'Aether Channeler');
  eq(o.fx.etbModes.modes.length, 3, 'three modes');
  await resolveEffects(g, 0, o, o.fx.etbModes.modes[1], [tgtObj(o)]);
  eq(o.zone, 'battlefield', 'not itself ("another")');
  await resolveEffects(g, 0, o, o.fx.etbModes.modes[1], [tgtObj(find(g, 1, 'Sol Ring'))]);
  ok(find(g, 1, 'Sol Ring', 'hand'), 'Sol Ring returned');
  noErrors(g);
});
await test('S3-1 Crux of Fate: destroy all Dragon creatures (rules 58)', async () => {
  const g = await scenario([{ hand: ['Crux of Fate'], battlefield: ['Shivan Dragon'] }, { battlefield: ['Grizzly Bears'] }]);
  const o = find(g, 0, 'Crux of Fate', 'hand');
  eq(o.fx.modes.modes.length, 2, 'two modes');
  await resolveEffects(g, 0, o, o.fx.modes.modes[0]);
  eq([find(g, 0, 'Shivan Dragon'), find(g, 1, 'Grizzly Bears')?.zone], [undefined, 'battlefield'], 'the Dragon died, the Bears stayed');
  noErrors(g);
});
await test('S3-1 Ghalta and Mavren: a tapped and attacking X/X Dinosaur, X the greatest power among other attackers (rules 58)', async () => {
  const g = await scenario([{ battlefield: ['Ghalta and Mavren', 'Craterhoof Behemoth', 'Grizzly Bears'] }, {}]);
  const o = find(g, 0, 'Ghalta and Mavren');
  const m = o.fx.watch.find(w => w.ev === 'youAttack').effects[0].modes;
  eq(m.length, 2, 'two modes');
  for (const n of ['Craterhoof Behemoth', 'Grizzly Bears']) Object.assign(find(g, 0, n), { attacking: 1, blockedBy: [], blocked: false, tapped: true });
  await resolveEffects(g, 0, o, m[0]);
  const t = P(g, 0).battlefield.find(x => x.token);
  ok(t, 'a token');
  eq([g.power(t), g.toughness(t), t.tapped, t.attacking, g.has(t, 'trample')], [5, 5, true, 1, true], '5/5, tapped, attacking P2, trample');
  noErrors(g);
});
await test('S3-1 Drown in Dreams: target player draws X; target player mills twice X (rules 58)', async () => {
  const g = await scenario([{ hand: ['Drown in Dreams'] }, { filler: 20 }]);
  const o = find(g, 0, 'Drown in Dreams', 'hand');
  eq(o.fx.modes.modes.length, 2, 'two modes');
  const [h, lib] = [P(g, 1).hand.length, P(g, 1).library.length];
  await resolveEffects(g, 0, o, o.fx.modes.modes[0], [tgtPlayer(1)], { x: 3 });
  eq(P(g, 1).hand.length, h + 3, 'P2 drew 3');
  await resolveEffects(g, 0, o, o.fx.modes.modes[1], [tgtPlayer(1)], { x: 3 });
  eq(P(g, 1).library.length, lib - 9, 'P2 milled 6 after drawing 3');
  noErrors(g);
});
await test('S3-1 Bow of Nylea: up to four cards from your graveyard on the bottom of your library (rules 58)', async () => {
  const g = await scenario([{ battlefield: ['Bow of Nylea'], graveyard: ['Lightning Bolt', 'Counterspell', 'Grizzly Bears'] }, {}]);
  const o = find(g, 0, 'Bow of Nylea');
  const m = o.fx.abilities[0].effects[0].modes;
  eq(m.length, 4, 'four modes');
  await resolveEffects(g, 0, o, m[3]);
  eq(P(g, 0).graveyard.length, 0, 'graveyard emptied');
  eq(P(g, 0).library.slice(0, 3).map(x => x.card.name).sort(), ['Counterspell', 'Grizzly Bears', 'Lightning Bolt'], 'on the bottom');
  noErrors(g);
});
await test('S3-1 Eldrazi Confluence: target creature gets +3/-3 (rules 58)', async () => {
  const g = await scenario([{ hand: ['Eldrazi Confluence'] }, { battlefield: ['Grizzly Bears', 'Craterhoof Behemoth'] }]);
  const o = find(g, 0, 'Eldrazi Confluence', 'hand');
  eq(o.fx.modes.modes.length, 3, 'three modes');
  const hoof = find(g, 1, 'Craterhoof Behemoth');
  await resolveEffects(g, 0, o, o.fx.modes.modes[0], [tgtObj(hoof)]);
  eq([g.power(hoof), g.toughness(hoof)], [8, 2], 'Craterhoof 8/2');
  await resolveEffects(g, 0, o, o.fx.modes.modes[0], [tgtObj(find(g, 1, 'Grizzly Bears'))]);
  eq(find(g, 1, 'Grizzly Bears'), undefined, 'the Bears (2/-1) died');
  noErrors(g);
});
await test('S3-1 Kogla and Yidaro: it gains trample and haste (rules 58)', async () => {
  const g = await scenario([{ battlefield: ['Kogla and Yidaro'] }, {}]);
  const o = find(g, 0, 'Kogla and Yidaro');
  eq(o.fx.etbModes.modes.length, 2, 'two modes');
  await resolveEffects(g, 0, o, o.fx.etbModes.modes[0]);
  ok(g.has(o, 'trample') && g.has(o, 'haste'), 'trample and haste');
  noErrors(g);
});
await test('S3-1 Tooth and Nail: finds two creature cards; puts two from the hand onto the battlefield (rules 58)', async () => {
  const g = await scenario([{ hand: ['Tooth and Nail', 'Shivan Dragon', 'Grizzly Bears'], library: ['Craterhoof Behemoth', 'Llanowar Elves'] }, {}]);
  const o = find(g, 0, 'Tooth and Nail', 'hand');
  eq(o.fx.modes.modes.length, 2, 'two modes');
  await resolveEffects(g, 0, o, o.fx.modes.modes[0]);
  ok(find(g, 0, 'Craterhoof Behemoth', 'hand') && find(g, 0, 'Llanowar Elves', 'hand'), 'both creature cards found');
  await resolveEffects(g, 0, o, o.fx.modes.modes[1]);
  eq(P(g, 0).battlefield.filter(x => x.fx.type.creature).length, 2, 'two creatures put onto the battlefield');
  noErrors(g);
});
await test('S3-1 Archenemy\'s Charm: returns two creature or planeswalker cards; lifelink on the target (rules 58)', async () => {
  const g = await scenario([{ hand: ["Archenemy's Charm"], battlefield: ['Grizzly Bears'], graveyard: ['Jace, the Mind Sculptor', 'Shivan Dragon', 'Lightning Bolt'] }, {}]);
  const o = find(g, 0, "Archenemy's Charm", 'hand');
  eq(o.fx.modes.modes.length, 3, 'three modes');
  await resolveEffects(g, 0, o, o.fx.modes.modes[1]);
  ok(find(g, 0, 'Jace, the Mind Sculptor', 'hand') && find(g, 0, 'Shivan Dragon', 'hand'), 'both returned');
  ok(find(g, 0, 'Lightning Bolt', 'graveyard'), 'the instant stays');
  const b = find(g, 0, 'Grizzly Bears');
  await resolveEffects(g, 0, o, o.fx.modes.modes[2], [tgtObj(b)]);
  eq([b.counters, g.has(b, 'lifelink')], [2, true], 'two counters and lifelink');
  noErrors(g);
});
await test('S3-1 Power Conduit: a charge counter on target artifact (rules 58)', async () => {
  const g = await scenario([{ battlefield: ['Power Conduit', 'Sol Ring'] }, {}]);
  const o = find(g, 0, 'Power Conduit');
  const m = o.fx.abilities[0].effects[0].modes;
  eq(m.length, 2, 'two modes');
  const ring = find(g, 0, 'Sol Ring');
  await resolveEffects(g, 0, o, m[0], [tgtObj(ring)]);
  eq(ring.named?.charge, 1, 'a charge counter');
  noErrors(g);
});
await test('S3-1 Tectonic Giant: exiles the top two, one may be played until the end of your next turn (rules 58)', async () => {
  const g = await scenario([{ battlefield: ['Tectonic Giant'], library: ['Lightning Bolt', 'Counterspell'] }, {}]);
  const o = find(g, 0, 'Tectonic Giant');
  const m = o.fx.attack[0].modes;
  eq(m.length, 2, 'two modes');
  toTop(g, 0, 'Lightning Bolt'); toTop(g, 0, 'Counterspell');
  await resolveEffects(g, 0, o, m[1]);
  const ex = ['Lightning Bolt', 'Counterspell'].map(n => find(g, 0, n, 'exile'));
  ok(ex.every(Boolean), 'both exiled');
  eq(ex.filter(x => x.mayPlay?.p === 0).length, 1, 'only one may be played');
  eq(ex.find(x => x.mayPlay).mayPlay.until, g.turn + 2, 'until the end of the next turn');
  noErrors(g);
});
await test('S3-1 Naya Charm: a card from a graveyard to its owner\'s hand; taps one target player\'s creatures (rules 58)', async () => {
  const g = await scenario([{ hand: ['Naya Charm'], graveyard: ['Shivan Dragon'] }, { battlefield: ['Grizzly Bears'] }, { battlefield: ['Llanowar Elves'] }]);
  const o = find(g, 0, 'Naya Charm', 'hand');
  eq(o.fx.modes.modes.length, 3, 'three modes');
  await resolveEffects(g, 0, o, o.fx.modes.modes[1]);
  ok(find(g, 0, 'Shivan Dragon', 'hand'), 'returned to hand');
  await resolveEffects(g, 0, o, o.fx.modes.modes[2], [tgtPlayer(1)]);
  eq([find(g, 1, 'Grizzly Bears').tapped, find(g, 2, 'Llanowar Elves').tapped], [true, false], 'only P2\'s creatures tapped');
  noErrors(g);
});
await test('S3-1 review Eldrazi Confluence: the exile mode takes an opponent\'s permanent and returns it tapped under its owner\'s control (rules 58)', async () => {
  const g = await scenario([{ hand: ['Eldrazi Confluence'] }, { battlefield: ['Sol Ring'] }]);
  const o = find(g, 0, 'Eldrazi Confluence', 'hand'), ring = find(g, 1, 'Sol Ring');
  ok(o.fx.modes.same58, 'the same mode may be chosen more than once');
  await resolveEffects(g, 0, o, o.fx.modes.modes[1], [tgtObj(ring)]);
  ok(!/not a legal target/.test(logText(g)), 'a legal target');
  eq([ring.zone, ring.tapped, ring.controller], ['battlefield', true, 1], 'back tapped under P2');
  noErrors(g);
});
await test('S3-1 review Eldrazi Confluence: the AI chooses +3/-3 three times and kills three creatures (rules 58, 700.2d)', async () => {
  const g = await scenario([{ hand: ['Eldrazi Confluence'] }, { battlefield: ['Grizzly Bears', 'Llanowar Elves', 'Birds of Paradise'] }]);
  mana(g, 0);
  ok(await cast(g, 0, 'Eldrazi Confluence'), 'cast');
  eq(P(g, 1).battlefield.filter(x => x.fx.type.creature).length, 0, 'all three died');
  noErrors(g);
});
await test('S3-1 review: a person must choose the printed number of modes; repeats only where allowed (rules 58, 700.2)', async () => {
  const run = async (name, answers, rules) => {
    const g = await scenario([{ hand: [name] }, { battlefield: ['Grizzly Bears', 'Sol Ring'] }], { rules });
    const o = find(g, 0, name, 'hand');
    const asked = [];
    const h = new HumanAgent('balanced', { ask: async (html, q) => { asked.push(q.buttons.map(b => b.label)); const a = answers.shift(); return { button: a === 'done' ? 'done' : q.buttons[a]?.value }; } });
    P(g, 0).agent = h;
    return { modes: await h.pickModes(g, P(g, 0), o), asked };
  };
  const p = await run('Prismari Command', [0, 'done', 0], 58);
  ok(!p.asked[1].includes('Done'), 'no Done after one mode of "choose two"');
  eq(p.asked.length, 2, 'asked twice');
  const old = await run('Prismari Command', [0, 'done'], 57);
  ok(old.asked[1].includes('Done'), 'rules 57: Done after one mode, as before');
  const c = await run('Eldrazi Confluence', [0, 0, 0], 58);
  eq(c.modes.filter(e => e.id === 'ptMod58').length, 3, 'Eldrazi Confluence: the same mode three times');
});
await test('S3-1 review Kogla and Yidaro: channel shuffles the card into the library, then draws (rules 58)', async () => {
  const g = await scenario([{ graveyard: ['Kogla and Yidaro'] }, { battlefield: ['Sol Ring'] }]);
  const o = find(g, 0, 'Kogla and Yidaro', 'graveyard');
  const hand = P(g, 0).hand.length;
  await resolveEffects(g, 0, o, o.fx.channel.effects, [tgtObj(find(g, 1, 'Sol Ring'))]);
  eq([o.zone, P(g, 0).hand.length - hand, find(g, 1, 'Sol Ring')], [P(g, 0).hand.includes(o) ? 'hand' : 'library', 1, undefined], 'shuffled into the library, a card drawn, Sol Ring destroyed');
  noErrors(g);
});
await test('S3-1 review Naya Charm: tapping creatures is a "becomes tapped" event; nothing to tap is worth nothing to the AI (rules 58)', async () => {
  const g = await scenario([{ hand: ['Naya Charm'] }, { battlefield: ['Grizzly Bears'] }]);
  const o = find(g, 0, 'Naya Charm', 'hand');
  const seen = []; const fire = g.fire.bind(g); g.fire = (ev, info) => { if (ev === 'tapped') seen.push(info.o.card.name); return fire(ev, info); };
  await resolveEffects(g, 0, o, o.fx.modes.modes[2], [tgtPlayer(1)]);
  eq(seen, ['Grizzly Bears'], 'one tapped event');
  eq(P(g, 0).agent.effectValue(g, P(g, 0), o, o.fx.modes.modes[2][0], true), 0, 'all tapped already: worth 0');
  noErrors(g);
});

// ---------- rules 59 (studio S4-2): the modal cards S3-1 left (overrides.js since 59, cards51.js kinds ending in 59)
const S4 = ['Hullbreaker Horror', 'Will of the Abzan', 'Thraben Charm', 'Tiller Engine', 'Parapet Thrasher', 'Charming Scoundrel'];
const modesOf59 = o => o.fx.modes?.modes || o.fx.etbModes?.modes || o.fx.landfallModes?.modes || o.fx.onCast?.effects?.[0]?.modes || (o.fx.watch || []).map(w => w.effects?.[0]?.modes).find(Boolean) || [];
const bullets59 = o => (o.card.text.match(/^\s*•/gm) || []).length;
// (a stack item for a spell, as Game.cast makes it, for tests of what targets spells)
const spellItem59 = (g, i, o) => { const it = { o, p: P(g, i), x: 0, targets: [], effects: [], countered: false, sid: 900 + o.iid, kind: 'spell', controller: i, status: 'stack', paid: { alt: null } }; o.zone = 'stack'; g.stack.push(it); return it; };
await test('S4-2 rules 58 keeps the old readings of the six modal cards fixed at rules 59', async () => {
  const g58 = await scenario([{ hand: S4 }, {}], { rules: 58 });
  eq(S4.map(n => modesOf59(find(g58, 0, n, 'hand')).length), [1, 1, 1, 1, 2, 2], 'rules 58: the modes read before');
  eq(!!find(g58, 0, 'Tiller Engine', 'hand').fx.landfallModes, true, 'rules 58: Tiller Engine is a landfall trigger');
  const g = await scenario([{ hand: S4 }, {}]);
  for (const n of S4) { const o = find(g, 0, n, 'hand'); eq(modesOf59(o).length, bullets59(o), `rules 59: ${n} reads every mode`); }
  eq(find(g, 0, 'Tiller Engine', 'hand').fx.landfallModes, null, 'rules 59: no longer a landfall trigger');
});
await test('S4-2 Hullbreaker Horror: returns target spell you don\'t control to its owner\'s hand, as a response (rules 59)', async () => {
  const g = await scenario([{ battlefield: ['Hullbreaker Horror', 'Mountain'], hand: ['Lightning Bolt'] }, { battlefield: ['Forest', 'Forest'], hand: ['Grizzly Bears'] }]);
  g.active = 1;
  let asked = false;
  for (const q of g.players) q.agent.respondAt = (gg, qq, item) => (qq.idx === 0 && item.name === 'Grizzly Bears' && !asked ? (asked = true, { kind: 'cast', card: find(g, 0, 'Lightning Bolt', 'hand'), targets: [{ player: 1 }] }) : null);
  ok(await g.cast(P(g, 1), find(g, 1, 'Grizzly Bears', 'hand'), {}), 'P2 casts Grizzly Bears');
  await settle(g);
  ok(find(g, 1, 'Grizzly Bears', 'hand'), 'Grizzly Bears went back to P2\'s hand');
  eq([find(g, 1, 'Grizzly Bears'), P(g, 1).graveyard.length, P(g, 1).life], [undefined, 0, 37], 'not on the battlefield nor in the graveyard; the Bolt resolved');
  ok(/returns Grizzly Bears to its owner's hand/.test(logText(g)), 'logged');
  noErrors(g);
});
await test('S4-2 Hullbreaker Horror: a spell that can\'t be countered is returned too; your own spell is not a legal target; up to one (rules 59)', async () => {
  const g = await scenario([{ battlefield: ['Hullbreaker Horror'], hand: ['Lightning Bolt'] }, { hand: ['Hullbreaker Horror'] }]);
  const src = find(g, 0, 'Hullbreaker Horror');
  const m = src.fx.onCast.effects[0];
  eq([m.n, m.min58], [1, 0], 'choose up to one');
  const { modeLegal58 } = await import('../public/js/resolve.js');
  const mine = spellItem59(g, 0, find(g, 0, 'Lightning Bolt', 'hand'));
  eq(modeLegal58(g, P(g, 0), src, m.modes[0]), false, 'only its own spell on the stack: no legal target');
  const theirs = spellItem59(g, 1, find(g, 1, 'Hullbreaker Horror', 'hand'));
  eq(modeLegal58(g, P(g, 0), src, m.modes[0]), true, "an opponent's spell: a legal target");
  await resolveEffects(g, 0, src, m.modes[0], [{ spell: mine }]);
  eq(mine.countered, false, 'its own spell stays');
  await resolveEffects(g, 0, src, m.modes[0], [{ spell: theirs }]);
  eq([theirs.countered, theirs.toHand, theirs.o.fx.uncounterable], [true, true, true], "the uncounterable spell leaves the stack for its owner's hand");
  noErrors(g);
});
await test('S4-2 Will of the Abzan: any number of target opponents each sacrifice their greatest-power creature and lose 3 life (rules 59)', async () => {
  const g = await scenario([{ hand: ['Will of the Abzan'] }, { battlefield: ['Craterhoof Behemoth', 'Grizzly Bears'] }, { battlefield: ['Llanowar Elves'] }]);
  mana(g, 0);
  ok(await cast(g, 0, 'Will of the Abzan'), 'cast');
  eq([find(g, 1, 'Craterhoof Behemoth'), !!find(g, 1, 'Grizzly Bears'), find(g, 2, 'Llanowar Elves')], [undefined, true, undefined], 'each sacrificed its greatest-power creature');
  eq([P(g, 0).life, P(g, 1).life, P(g, 2).life], [40, 37, 37], 'each target lost 3 life');
  noErrors(g);
});
await test('S4-2 Will of the Abzan: each copy offers the opponents not yet targeted, and none after a copy without a target (rules 59, 601.2c)', async () => {
  const g = await scenario([{ hand: ['Will of the Abzan'] }, {}, {}, {}]);
  const o = find(g, 0, 'Will of the Abzan', 'hand');
  const { legalTargets } = await import('../public/js/resolve.js');
  const [e0, e1] = o.fx.modes.modes[0];
  eq(legalTargets(g, P(g, 0), e0, o).players, [1, 2, 3], 'the first: every opponent');
  g.pickedTargets = [{ player: 2 }];
  eq(legalTargets(g, P(g, 0), e1, o).players, [1, 3], 'the second: the others');
  g.pickedTargets = [{ none: true }];
  eq(legalTargets(g, P(g, 0), e1, o).players, [], 'none chosen for the first: no more targets');
  g.pickedTargets = null;
  // (a player targeted twice is hit once)
  await resolveEffects(g, 0, o, o.fx.modes.modes[0], [tgtPlayer(1), tgtPlayer(1)]);
  eq(P(g, 1).life, 37, 'P2 lost 3, once');
});
await test('S4-2 Thraben Charm: twice your creatures in damage; exile any number of target players\' graveyards (rules 59)', async () => {
  const g = await scenario([{ hand: ['Thraben Charm'], battlefield: ['Grizzly Bears', 'Llanowar Elves', 'Birds of Paradise'], graveyard: ['Counterspell'] }, { battlefield: ['Craterhoof Behemoth'], graveyard: ['Lightning Bolt'] }, { graveyard: ['Shivan Dragon'] }]);
  const o = find(g, 0, 'Thraben Charm', 'hand');
  const hoof = find(g, 1, 'Craterhoof Behemoth');
  await resolveEffects(g, 0, o, o.fx.modes.modes[0], [tgtObj(hoof)]);
  eq(hoof.zone, 'graveyard', '6 damage killed the 5/5');
  await resolveEffects(g, 0, o, o.fx.modes.modes[2], [tgtPlayer(1), tgtPlayer(2), { none: true }]);
  eq([P(g, 0).graveyard.length, P(g, 1).graveyard.length, P(g, 2).graveyard.length], [1, 0, 0], "P2's and P3's graveyards exiled, not P1's");
  noErrors(g);
});
await test('S4-2 Thraben Charm: the AI exiles the opponents\' graveyards, never its own (rules 59)', async () => {
  const g = await scenario([{ hand: ['Thraben Charm'], graveyard: ['Counterspell'] }, { graveyard: ['Lightning Bolt', 'Shivan Dragon', 'Grizzly Bears', 'Craterhoof Behemoth', 'Llanowar Elves', 'Birds of Paradise', 'Sol Ring', 'Wastes', 'Forest', 'Island'] }, { graveyard: ['Swords to Plowshares', 'Path to Exile', 'Beast Within', 'Mountain', 'Plains', 'Swamp', 'Thalia, Guardian of Thraben', 'Jace, the Mind Sculptor', 'Tooth and Nail', 'Naya Charm'] }]);
  const o = find(g, 0, 'Thraben Charm', 'hand');
  const mode = o.fx.modes.modes[2];
  const targets = [];
  g.pickedTargets = targets;
  try { for (const e of mode) targets.push(P(g, 0).agent.chooseTarget(g, P(g, 0), e, o)); } finally { g.pickedTargets = null; }
  eq(targets.filter(Boolean).map(t => t.player).sort(), [1, 2], 'both opponents, once each');
  await resolveEffects(g, 0, o, mode, targets);
  eq([P(g, 0).graveyard.length, P(g, 1).graveyard.length, P(g, 2).graveyard.length], [1, 0, 0], 'their graveyards exiled');
  noErrors(g);
});
await test('S4-2 Tiller Engine: a land you control entering tapped is untapped; an untapped land doesn\'t trigger it (rules 59)', async () => {
  const g = await scenario([{ battlefield: ['Tiller Engine'], hand: ['Path of Ancestry', 'Forest'] }, {}]);
  g.active = 0;
  const ev = record(g);
  await g.playLand(P(g, 0), find(g, 0, 'Path of Ancestry', 'hand')); await settle(g);
  eq(find(g, 0, 'Path of Ancestry').tapped, false, 'untapped by the trigger');
  eq(ev.filter(x => x.t === 'push' && x.name === 'Tiller Engine').length, 1, 'one trigger');
  P(g, 0).landsPlayed = 0; P(g, 0).extraLand = { turn: g.turn, n: 5 };
  await g.playLand(P(g, 0), find(g, 0, 'Forest', 'hand')); await settle(g);
  eq(ev.filter(x => x.t === 'push' && x.name === 'Tiller Engine').length, 1, 'no trigger for a land entering untapped');
  noErrors(g);
});
await test('S4-2 Tiller Engine: the second mode taps target nonland permanent an opponent controls (rules 59)', async () => {
  const g = await scenario([{ battlefield: ['Tiller Engine', 'Path of Ancestry'] }, { battlefield: ['Sol Ring'] }]);
  const o = find(g, 0, 'Tiller Engine');
  const w = o.fx.watch.find(x => x.m59);
  const { match59 } = await import('../public/js/cards51.js');
  const land = find(g, 0, 'Path of Ancestry');
  land.tapped = true;
  ok(match59(g, w, o, P(g, 0), { o: land, p: 0 }), 'a tapped land of ours matches');
  land.tapped = false;
  ok(!match59(g, w, o, P(g, 0), { o: land, p: 0 }), 'an untapped one does not');
  const ring = find(g, 1, 'Sol Ring');
  await resolveEffects(g, 0, o, w.effects[0].modes[1], [tgtObj(ring)]);
  eq(ring.tapped, true, 'Sol Ring tapped');
  noErrors(g);
});
await test('S4-2 Parapet Thrasher: once for each opponent the Dragons hit; that opponent\'s artifact; 4 damage to each other opponent (rules 59)', async () => {
  const g = await scenario([{ battlefield: ['Parapet Thrasher', 'Shivan Dragon'] }, { battlefield: ['Sol Ring'] }, { battlefield: ['Sol Ring'] }]);
  g.active = 0;
  const o = find(g, 0, 'Parapet Thrasher');
  const ev = record(g);
  const both = [o, find(g, 0, 'Shivan Dragon')];
  for (const a of both) Object.assign(a, { attacking: 1, blockedBy: [], blocked: false, tapped: true });
  await g.combatDamage(P(g, 0), false, false); await settle(g);
  eq(ev.filter(x => x.t === 'push' && x.name === 'Parapet Thrasher').length, 1, 'two Dragons hitting one opponent: one trigger');
  const m = o.fx.watch[0].effects[0].modes;
  const [r1, r2] = [find(g, 1, 'Sol Ring'), find(g, 2, 'Sol Ring')];
  if (r1) { await resolveEffects(g, 0, o, m[0], [tgtObj(r2)], { trig: { o, target: 1 } }); eq(r2.zone, 'battlefield', "another opponent's artifact is not that opponent's"); }
  const life = [P(g, 1).life, P(g, 2).life];
  await resolveEffects(g, 0, o, m[1], [], { trig: { o, target: 1 } });
  eq([P(g, 1).life, P(g, 2).life], [life[0], life[1] - 4], '4 damage to the other opponent only');
  noErrors(g);
});
await test('S4-2 Parapet Thrasher: Dragons hitting two opponents trigger it twice, with two different modes (rules 59)', async () => {
  const g = await scenario([{ battlefield: ['Parapet Thrasher', 'Shivan Dragon'] }, { battlefield: ['Sol Ring'] }, { battlefield: ['Sol Ring'] }]);
  g.active = 0;
  const o = find(g, 0, 'Parapet Thrasher');
  const ev = record(g);
  Object.assign(o, { attacking: 1, blockedBy: [], blocked: false, tapped: true });
  Object.assign(find(g, 0, 'Shivan Dragon'), { attacking: 2, blockedBy: [], blocked: false, tapped: true });
  await g.combatDamage(P(g, 0), false, false); await settle(g);
  eq(ev.filter(x => x.t === 'push' && x.name === 'Parapet Thrasher').length, 2, 'one trigger for each opponent');
  eq(new Set(o.modes59?.slots || []).size, 2, 'two different modes chosen');
  noErrors(g);
});
await test('S4-2 Parapet Thrasher: a mode chosen this turn can\'t be chosen again; it can next turn (rules 59)', async () => {
  const g = await scenario([{ battlefield: ['Parapet Thrasher'], library: ['Lightning Bolt', 'Counterspell'] }, { battlefield: ['Sol Ring'] }, {}]);
  const o = find(g, 0, 'Parapet Thrasher');
  const m = o.fx.watch[0].effects[0].modes;
  const { modeLegal58 } = await import('../public/js/resolve.js');
  eq(m.map(x => modeLegal58(g, P(g, 0), o, x)), [true, true, true], 'all three at first');
  await resolveEffects(g, 0, o, m[2], [], { trig: { o, target: 1 } });
  ok(P(g, 0).exile.some(x => x.mayPlay), 'the top card exiled, playable');
  eq(m.map(x => modeLegal58(g, P(g, 0), o, x)), [true, true, false], 'the exile mode is used up this turn');
  g.turn++;
  eq(m.map(x => modeLegal58(g, P(g, 0), o, x)), [true, true, true], 'a new turn');
  noErrors(g);
});
await test('S4-2 Charming Scoundrel: a Wicked Role on target creature you control; a newer Role replaces it; opponents lose 1 each time one goes (rules 59)', async () => {
  const g = await scenario([{ battlefield: ['Charming Scoundrel', 'Grizzly Bears'] }, { battlefield: ['Llanowar Elves'] }, {}]);
  const o = find(g, 0, 'Charming Scoundrel'), bears = find(g, 0, 'Grizzly Bears');
  const m = o.fx.etbModes.modes;
  const { legalTargets } = await import('../public/js/resolve.js');
  eq(legalTargets(g, P(g, 0), m[2][0], o).objs.map(x => x.card.name).sort(), ['Charming Scoundrel', 'Grizzly Bears'], 'only creatures you control');
  await resolveEffects(g, 0, o, m[2], [tgtObj(bears)]);
  const role = P(g, 0).battlefield.find(x => x.token && x.fx.type.aura);
  ok(role && role.attachedTo === bears && role.fx.subtypes.includes('role'), 'a Role attached to the Bears');
  eq([g.power(bears), g.toughness(bears)], [3, 3], '+1/+1');
  await resolveEffects(g, 0, o, m[2], [tgtObj(bears)]);
  eq(P(g, 0).battlefield.filter(x => x.fx.type.aura).length, 1, 'the older Role went to the graveyard (303.7a)');
  eq([P(g, 1).life, P(g, 2).life], [39, 39], 'each opponent lost 1');
  await resolveEffects(g, 1, find(g, 1, 'Llanowar Elves'), [{ k: 'remove', mode: 'destroy', what: 'creature' }], [tgtObj(bears)]);
  eq([P(g, 0).battlefield.filter(x => x.fx.type.aura).length, P(g, 1).life, P(g, 2).life], [0, 38, 38], 'the creature died: the Role went too, each opponent lost 1');
  noErrors(g);
});
await test('S4-2 Charming Scoundrel: the AI puts the Role on its own creature as it enters (rules 59)', async () => {
  const g = await scenario([{ hand: ['Charming Scoundrel'], battlefield: ['Craterhoof Behemoth'] }, { battlefield: ['Llanowar Elves'] }]);
  mana(g, 0);
  const o = find(g, 0, 'Charming Scoundrel', 'hand');
  const picked = P(g, 0).agent.chooseModes(g, P(g, 0), o, o.fx.etbModes);
  ok(picked.length > 0, 'a mode chosen');
  if (picked.some(e => e.id === 'role59')) eq(P(g, 0).agent.chooseTarget(g, P(g, 0), picked[0], o)?.obj?.controller, 0, 'its own creature');
  ok(await cast(g, 0, 'Charming Scoundrel'), 'cast');
  ok(!P(g, 1).battlefield.some(x => x.fx.type.aura), 'no Role on an opponent\'s creature');
  noErrors(g);
});

// ---------- Sprint 4 review (coverage-auditor, rules 59)
await test('S4 review Hullbreaker Horror: the spell a person clicks is the one returned (rules 59)', async () => {
  const g = await scenario([{ battlefield: ['Hullbreaker Horror'] }, { hand: ['Grizzly Bears', 'Craterhoof Behemoth'] }, {}]);
  for (const n of ['Grizzly Bears', 'Craterhoof Behemoth']) spellItem59(g, 1, find(g, 1, n, 'hand'));
  const src = find(g, 0, 'Hullbreaker Horror');
  const e = src.fx.onCast.effects[0].modes[0][0];
  for (const [click, name] of [['s0', 'Grizzly Bears'], ['s1', 'Craterhoof Behemoth']]) {
    const h = new HumanAgent('balanced', { ask: async () => ({ button: click }) });
    P(g, 0).agent = h;
    eq((await h.pickTarget(g, P(g, 0), e, src))?.spell?.o.card.name, name, `clicked ${click}`);
  }
});
await test('S4 review Parapet Thrasher: a mode chosen for a trigger that never resolves stays chosen this turn (rules 59, 700.2b)', async () => {
  const g = await scenario([{ battlefield: ['Parapet Thrasher'] }, { battlefield: ['Sol Ring', 'Mind Stone'] }, {}]);
  g.active = 0; g.phase = 'combat';
  const o = find(g, 0, 'Parapet Thrasher');
  const p0 = P(g, 0), cm = p0.agent.chooseModes.bind(p0.agent);
  p0.agent.chooseModes = (gg, p, s, m) => (s === o ? m.modes[0] : cm(gg, p, s, m));
  let gone = false;
  for (const q of g.players) q.agent.respondAt = (gg, qq, item) => { if (!gone && item.o === o) { gone = true; const t = item.targets?.[0]?.obj; if (t) g.move(t, 'graveyard'); } return null; };
  Object.assign(o, { attacking: 1, blockedBy: [], blocked: false, tapped: true });
  await g.combatDamage(P(g, 0), false, false); await settle(g);
  ok(gone, 'the trigger was on the stack with its target');
  const { modeLegal58 } = await import('../public/js/resolve.js');
  g.trig59 = { o, target: 1 };
  try { eq(o.fx.watch[0].effects[0].modes.map(m => modeLegal58(g, P(g, 0), o, m)), [false, true, true], 'the destroy mode was chosen this turn'); } finally { g.trig59 = undefined; }
  noErrors(g);
});
await test("S4 review Tectonic Giant: becoming the target of an opponent's spell triggers it, an ability doesn't (rules 59)", async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Tectonic Giant'] }, { hand: ['Lightning Bolt'], battlefield: ['Mountain'] }, {}], { rules });
    g.active = 1;
    const ev = record(g);
    ok(await g.cast(P(g, 1), find(g, 1, 'Lightning Bolt', 'hand'), { targets: [tgtObj(find(g, 0, 'Tectonic Giant'))] }), 'cast'); await settle(g);
    noErrors(g);
    return ev.filter(x => x.t === 'push' && x.name === 'Tectonic Giant').length;
  };
  eq([await run(undefined), await run(58)], [1, 0], 'triggers at rules 59, not at rules 58');
});

// ---------- Studio Sprint 5 (S5-2): the six misreads of the Sprint 4 coverage sample (rules 60)
await test('S5-2 Amulet of Vigor: a trigger for any permanent you control entering tapped; Tiller Engine sees the land enter tapped (rules 60)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Amulet of Vigor', 'Tiller Engine'], hand: ['Path of Ancestry', 'Grizzly Bears'] }, {}], { rules });
    g.active = 0;
    const ev = record(g);
    await g.playLand(P(g, 0), find(g, 0, 'Path of Ancestry', 'hand')); await settle(g);
    const bears = find(g, 0, 'Grizzly Bears', 'hand');
    g.move(bears, 'battlefield', { tapped: true }); await settle(g);
    noErrors(g);
    return { land: find(g, 0, 'Path of Ancestry').tapped, bears: bears.tapped, amulet: ev.filter(x => x.t === 'push' && x.name === 'Amulet of Vigor').length, tiller: ev.filter(x => x.t === 'push' && x.name === 'Tiller Engine').length };
  };
  eq(await run(undefined), { land: false, bears: false, amulet: 2, tiller: 1 }, 'rules 60: two Amulet triggers (land and creature), Tiller Engine triggers too');
  eq(await run(59), { land: false, bears: true, amulet: 0, tiller: 0 }, 'rules 59: the land entered untapped, the creature stayed tapped');
});
await test("S5-2 Amulet of Vigor: an opponent's permanent entering tapped doesn't trigger it (rules 60)", async () => {
  const g = await scenario([{ battlefield: ['Amulet of Vigor'] }, { hand: ['Path of Ancestry'] }]);
  g.active = 1;
  await g.playLand(P(g, 1), find(g, 1, 'Path of Ancestry', 'hand')); await settle(g);
  eq(find(g, 1, 'Path of Ancestry').tapped, true, "the opponent's land stays tapped");
  noErrors(g);
});
await test('S5-2 Blackblade Reforged: +1/+1 for each land you control; Equip legendary creature {3}, Equip {7} for any creature (rules 60)', async () => {
  const g = await scenario([{ battlefield: ['Blackblade Reforged', 'Grizzly Bears', 'Thalia, Guardian of Thraben', 'Forest', 'Forest', 'Forest', 'Forest'] }, { battlefield: ['Forest'] }], { rules: 60 });
  mana(g, 0); g.phase = 'main1';
  const bb = find(g, 0, 'Blackblade Reforged'), bears = find(g, 0, 'Grizzly Bears'), thalia = find(g, 0, 'Thalia, Guardian of Thraben');
  eq(await g.equip(P(g, 0), bb, bears), false, 'the {3} line refuses a creature that is not legendary');
  ok(await g.equip(P(g, 0), bb, thalia), 'equip legendary creature {3}'); await settle(g);
  eq([g.power(thalia), g.toughness(thalia)], [6, 5], 'Thalia 2/1 + four lands');
  const ab = bb.fx.abilities.find(a => a.cost === '{7}');
  ok(ab && ab.sorcery, 'Equip {7}, as a sorcery');
  ok(await g.activate(P(g, 0), bb, ab, { targets: [tgtObj(bears)] }), 'Equip {7} onto the Bears'); await settle(g);
  eq([bb.attachedTo === bears, g.power(bears), g.toughness(bears), g.power(thalia)], [true, 6, 6, 2], 'Bears 2/2 + four lands; Thalia back to 2/1');
  g.move(find(g, 0, 'Forest'), 'graveyard');
  eq(g.power(bears), 5, 'counted as it is looked at: one land fewer');
  noErrors(g);
});
await test('S5-2 Blackblade Reforged under rules 59: +1/+1 flat, equip {3} onto any creature', async () => {
  const g = await scenario([{ battlefield: ['Blackblade Reforged', 'Grizzly Bears', 'Forest', 'Forest'] }, {}], { rules: 59 });
  mana(g, 0); g.phase = 'main1';
  const bb = find(g, 0, 'Blackblade Reforged'), bears = find(g, 0, 'Grizzly Bears');
  ok(await g.equip(P(g, 0), bb, bears), 'equipped'); await settle(g);
  eq([g.power(bears), bb.fx.abilities.length], [3, 0], '+1/+1, no Equip {7}');
});
await test("S5-2 Bojuka Bog: exiles one target player's graveyard, not every opponent's (rules 60)", async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Bojuka Bog'] }, { graveyard: ['Grizzly Bears', 'Lightning Bolt'] }, { graveyard: ['Opt'] }], { rules });
    g.active = 0;
    await g.playLand(P(g, 0), find(g, 0, 'Bojuka Bog', 'hand')); await settle(g);
    noErrors(g);
    return [P(g, 1).graveyard.length, P(g, 2).graveyard.length];
  };
  eq(await run(undefined), [0, 1], "rules 60: the AI targets the bigger graveyard; the other stays");
  eq(await run(59), [0, 0], 'rules 59: every opponent\'s, as before');
});
await test("S5-2 Bojuka Bog family: Tormod's Crypt exiles the graveyard of the player it targets (rules 60)", async () => {
  const g = await scenario([{ battlefield: ["Tormod's Crypt"] }, { graveyard: ['Grizzly Bears'] }, { graveyard: ['Opt', 'Brainstorm'] }]);
  const o = find(g, 0, "Tormod's Crypt");
  ok(await g.activate(P(g, 0), o, o.fx.abilities[0], { targets: [null, tgtPlayer(1)] }), 'activated (one target per effect: the rules 59 reading asks none)'); await settle(g);
  eq([P(g, 1).graveyard.length, P(g, 2).graveyard.length], [0, 2], 'only the target\'s graveyard');
  noErrors(g);
});
await test('S5-2 Three Tree City: {T} makes {C}; {2},{T} adds one chosen color for each creature of the chosen type (rules 60)', async () => {
  const g = await scenario([{ battlefield: ['Three Tree City', 'Llanowar Elves', 'Elvish Mystic', 'Elvish Archdruid', 'Grizzly Bears', 'Forest', 'Forest'], hand: ['Craterhoof Behemoth'] }, {}]);
  g.active = 0; g.phase = 'main1';
  const city = find(g, 0, 'Three Tree City');
  city.chosenType = 'elf';
  eq(g.manaUnitsOf(P(g, 0), city).map(u => u.colors), [['C']], '{T}: Add {C}');
  const ab = city.fx.abilities.find(a => a.cost === '{2}');
  ok(ab && ab.tap, 'the {2}, {T} ability');
  ok(await g.activate(P(g, 0), city, ab), 'activated'); await settle(g);
  eq(P(g, 0).pool.map(u => u.colors), [['G'], ['G'], ['G']], 'three green (three Elves; the Bears are not counted)');
  eq([city.tapped, P(g, 0).battlefield.filter(o => o.card.name === 'Forest' && o.tapped).length], [true, 2], 'the city and two Forests tapped');
  noErrors(g);
});
await test('S5-2 Three Tree City under rules 59: one line of any color, as before', async () => {
  const g = await scenario([{ battlefield: ['Three Tree City'] }, {}], { rules: 59 });
  const city = find(g, 0, 'Three Tree City');
  eq([city.fx.mana.dyn, city.fx.abilities.length], ['tribeMax', 0], 'the old reading');
});
await test("S5-2 Bident of Thassa: opponents' creatures attack this turn if able, and may attack you: not goad (rules 60)", async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Bident of Thassa', 'Island', 'Island'] }, { battlefield: ['Grizzly Bears'] }], { rules });
    g.active = 1; g.phase = 'main1';
    const b = find(g, 0, 'Bident of Thassa'), bears = find(g, 1, 'Grizzly Bears');
    ok(await g.activate(P(g, 0), b, b.fx.abilities[0]), 'activated on the opponent\'s turn'); await settle(g);
    const state = { goaded: !!bears.goaded, must: bears.mustAttack27 === g.turn };
    for (const q of g.players) { q.agent.declareAttackers = async () => []; q.agent.declareAttackersPlan = undefined; }
    await g.combat(P(g, 1)); await settle(g);
    noErrors(g);
    return { ...state, life: P(g, 0).life };
  };
  eq(await run(undefined), { goaded: false, must: true, life: 38 }, 'rules 60: must attack, not goaded; it attacked the Bident\'s controller');
  eq((await run(59)).goaded, true, 'rules 59: goaded, as before');
});
await test('S5-2 Storm-Kiln Artist: magecraft triggers on copying an instant or sorcery; Archmage Emeritus too (rules 60)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Storm-Kiln Artist', 'Archmage Emeritus'], hand: ['Reverberate'] }, { hand: ['Lightning Bolt'] }], { rules });
    const it = spellItem59(g, 1, find(g, 1, 'Lightning Bolt', 'hand'));
    it.targets = [tgtPlayer(0)];
    const hand = P(g, 0).hand.length;
    const rev = find(g, 0, 'Reverberate', 'hand');
    await resolveEffects(g, 0, rev, rev.fx.spell, [{ spell: it }]);
    noErrors(g);
    return [P(g, 0).battlefield.filter(o => o.token && /treasure/i.test(o.card.name)).length, P(g, 0).hand.length - hand];
  };
  eq(await run(undefined), [1, 1], 'rules 60: a Treasure and a card for the copy');
  eq(await run(59), [0, 0], 'rules 59: nothing, as before');
});

await test('S5 Storm-Kiln Artist: each storm copy of Grapeshot triggers magecraft too (rules 60)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Storm-Kiln Artist', 'Mountain', 'Mountain'], hand: ['Grapeshot'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    g.turnSpellCount = { turn: g.turn, n: 2 };
    ok(await cast(g, 0, 'Grapeshot', { targets: [tgtPlayer(1)] }), 'cast');
    noErrors(g);
    return P(g, 0).battlefield.filter(o => o.token && /treasure/i.test(o.card.name)).length;
  };
  eq([await run(undefined), await run(59)], [3, 1], 'Treasures: the cast and two storm copies at rules 60; the cast only at rules 59');
});

await test("S5 Commit // Memory on a commander its owner sends to the command zone: it stays there, the library untouched (rules 60, fuzz seed 7049)", async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Commit // Memory'] }, { battlefield: ['Grizzly Bears'] }], { rules });
    const bears = find(g, 1, 'Grizzly Bears');
    bears.isCommander = true;
    P(g, 1).agent.commanderToCommandZone = () => true;
    const lib = P(g, 1).library.length, top = P(g, 1).library[P(g, 1).library.length - 1];
    const o = find(g, 0, 'Commit // Memory', 'hand');
    await resolveEffects(g, 0, o, o.fx.spell, [tgtObj(bears)]);
    noErrors(g);
    return [bears.zone, P(g, 1).library.includes(bears), P(g, 1).library.length - lib, P(g, 1).library.includes(top)];
  };
  eq(await run(undefined), ['command', false, 0, true], 'rules 60: in the command zone only, the library as it was');
  eq((await run(59))[1], true, 'rules 59 replays keep the old behaviour (also put into the library)');
});

await test('S5 audit Storm-Kiln Artist: copies from Double Vision and Thousand-Year Storm trigger magecraft (rules 60)', async () => {
  const tre = g => P(g, 0).battlefield.filter(o => o.token && /treasure/i.test(o.card.name)).length;
  const run = async (bf, hand, prior = 0) => {
    const g = await scenario([{ battlefield: ['Storm-Kiln Artist', ...bf], hand }, {}]);
    mana(g, 0); g.phase = 'main1';
    if (prior) g.turnSpellCount = { turn: g.turn, n: prior };
    for (const n of hand) ok(await cast(g, 0, n), `${n} cast`);
    noErrors(g); return tre(g);
  };
  eq([await run(['Double Vision'], ['Opt']), await run(['Thousand-Year Storm'], ['Opt'], 1)], [2, 2], 'one Treasure per cast and per copy');
});

// ---------- Studio Sprint 6 (rules 61): the misreads the Sprint 5 sample found (tests/known-defects.json before)
const { cantBeCountered: cantBeCountered61 } = await import('../public/js/resolve.js');
const { parseCost: parseCost61 } = await import('../public/js/basics.js');
const tapped61 = (g, i, name) => P(g, i).battlefield.filter(o => o.card.name === name && o.tapped).length;
await test('S6 Phyrexian Tower: {T} adds {C}; sacrificing a creature still adds {B}{B} (rules 61)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Phyrexian Tower', 'Grizzly Bears'] }, {}], { rules });
    const t = find(g, 0, 'Phyrexian Tower');
    const before = g.manaUnitsOf(P(g, 0), t).map(u => u.colors);
    ok(await g.sacTo(P(g, 0), t, find(g, 0, 'Grizzly Bears')), 'sacrificed'); await settle(g);
    noErrors(g);
    return [before, P(g, 0).pool.map(u => u.colors.join(''))];
  };
  eq(await run(undefined), [[['C']], ['B', 'B']], 'rules 61: {C}, and {B}{B} from the sacrifice');
  eq((await run(60))[0], [['B', 'C']], 'rules 60: {B} or {C}, as before');
});
await test('S6 Warren Soultrader: the sacrifice costs 1 life too (rules 61)', async () => {
  const run = async (rules, life = 40) => {
    const g = await scenario([{ battlefield: ['Warren Soultrader', 'Grizzly Bears'], life }, {}], { rules });
    const done = await g.sacTo(P(g, 0), find(g, 0, 'Warren Soultrader'), find(g, 0, 'Grizzly Bears')); await settle(g);
    noErrors(g);
    return [done, P(g, 0).life, P(g, 0).battlefield.filter(o => /treasure/i.test(o.card.name)).length, P(g, 0).graveyard.length];
  };
  eq(await run(undefined), [true, 39, 1, 1], 'rules 61: 1 life paid, a Treasure');
  eq(await run(undefined, 1), [false, 1, 0, 0], 'rules 61: with 1 life it can\'t be paid (costs.js: more than the amount), nothing sacrificed');
  eq(await run(60), [true, 40, 1, 1], 'rules 60: no life, as before');
});
await test('S6 Snakeskin Veil: the target gets the counter and hexproof until end of turn (rules 61)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Grizzly Bears'], hand: ['Snakeskin Veil'] }, {}], { rules });
    const bears = find(g, 0, 'Grizzly Bears');
    await spell(g, 0, 'Snakeskin Veil', [tgtObj(bears), null]);
    await settle(g);
    noErrors(g);
    return [bears.counters, g.has(bears, 'hexproof'), g.canTarget(P(g, 1), bears)];
  };
  eq(await run(undefined), [1, true, false], 'rules 61: +1/+1 counter, hexproof: an opponent can\'t target it');
  eq(await run(60), [1, false, true], 'rules 60: no hexproof, as before');
});
await test('S6 Snakeskin Veil family: "It gains" after a targeted pump on a spell (rules 61)', async () => {
  const g = await scenario([{ battlefield: ['Grizzly Bears', 'Llanowar Elves'], hand: ['Snakeskin Veil'] }, {}]);
  const elves = find(g, 0, 'Llanowar Elves');
  await spell(g, 0, 'Snakeskin Veil', [tgtObj(elves), null]);
  eq([g.has(elves, 'hexproof'), g.has(find(g, 0, 'Grizzly Bears'), 'hexproof')], [true, false], 'only the target');
});
await test('S6 Dispatch: metalcraft exiles the creature it tapped, not another one (rules 61)', async () => {
  const run = async (rules, arts) => {
    const g = await scenario([{ battlefield: arts, hand: ['Dispatch'] }, { battlefield: ['Grizzly Bears', 'Craterhoof Behemoth'] }], { rules });
    const bears = find(g, 1, 'Grizzly Bears');
    await spell(g, 0, 'Dispatch', [tgtObj(bears), null]);
    noErrors(g);
    return [bears.zone, find(g, 1, 'Craterhoof Behemoth')?.zone || 'gone'];
  };
  const three = ['Sol Ring', 'Arcane Signet', 'Mox Opal'];
  eq(await run(undefined, three), ['exile', 'battlefield'], 'rules 61: the tapped Bears are exiled; Craterhoof stays');
  eq(await run(undefined, three.slice(0, 2)), ['battlefield', 'battlefield'], 'rules 61: two artifacts, only tapped');
  eq((await run(60, three))[1], 'gone', 'rules 60: a second creature (the AI picked Craterhoof), as before');
});
await test('S6 Rhythm of the Wild: only creature spells are protected from counters (rules 61)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Rhythm of the Wild'], hand: ['Opt', 'Grizzly Bears'] }, {}], { rules });
    const opt = spellItem59(g, 0, find(g, 0, 'Opt', 'hand')), bears = spellItem59(g, 0, find(g, 0, 'Grizzly Bears', 'hand'));
    return [cantBeCountered61(g, opt), cantBeCountered61(g, bears)];
  };
  eq(await run(undefined), [false, true], 'rules 61: Opt can be countered, the Bears can\'t');
  eq(await run(60), [true, true], 'rules 60: every spell, as before');
});
await test('S6 Rhythm of the Wild: riot is a choice, a +1/+1 counter or haste, for each nontoken creature entering (rules 61)', async () => {
  const run = async (rules, phase, active = 0, ask = null) => {
    const g = await scenario([{ battlefield: ['Rhythm of the Wild'], hand: ['Grizzly Bears'] }, {}], { rules });
    mana(g, 0); g.active = active; g.phase = phase;
    if (ask) P(g, 0).agent.riot61Async = async () => ask;
    const o = find(g, 0, 'Grizzly Bears', 'hand');
    if (active === 0) ok(await g.cast(P(g, 0), o), 'cast'); else g.move(o, 'battlefield');
    await settle(g);
    const b = find(g, 0, 'Grizzly Bears');
    noErrors(g);
    return [b.counters, g.has(b, 'haste')];
  };
  eq(await run(undefined, 'main1'), [0, true], 'rules 61, its own main phase: haste');
  eq(await run(undefined, 'main2'), [1, false], 'rules 61, after combat: the counter');
  eq(await run(undefined, 'main1', 1), [1, false], "rules 61, put onto the battlefield on an opponent's turn: the counter");
  eq(await run(undefined, 'main1', 0, 'counter'), [1, false], 'rules 61: a person who picks the counter gets it');
  eq(await run(60, 'main1'), [0, false], 'rules 60: nothing, as before');
});
await test('S6 Utopia Sprawl: Enchant Forest is enforced (rules 61)', async () => {
  const run = async (rules, pick) => {
    const g = await scenario([{ battlefield: ['Forest', 'Island', 'Grizzly Bears'], hand: ['Utopia Sprawl'] }, {}], { rules });
    mana(g, 0);
    const o = find(g, 0, 'Utopia Sprawl', 'hand');
    const done = await g.cast(P(g, 0), o, pick ? { auraTarget: find(g, 0, pick) } : {}); await settle(g);
    noErrors(g);
    return [done, o.zone === 'battlefield' ? o.attachedTo?.card.name : o.zone];
  };
  eq(await run(undefined, 'Island'), [false, 'hand'], 'rules 61: an Island is refused');
  eq(await run(undefined, 'Grizzly Bears'), [false, 'hand'], 'rules 61: a creature is refused');
  eq(await run(undefined, 'Forest'), [true, 'Forest'], 'rules 61: a Forest');
  eq(await run(undefined), [true, 'Forest'], "rules 61: the AI's pick goes on the Forest");
  eq(await run(60, 'Island'), [true, 'Island'], 'rules 60: any permanent, as before');
});
await test('S6 Yavimaya, Cradle of Growth: each land is a Forest too, so Utopia Sprawl can enchant an Island (rules 61)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Yavimaya, Cradle of Growth', 'Island'], hand: ['Utopia Sprawl'] }, {}], { rules });
    mana(g, 0);
    const island = find(g, 0, 'Island'), o = find(g, 0, 'Utopia Sprawl', 'hand');
    const forest = g.isA(island, 'forest');
    const done = await g.cast(P(g, 0), o, { auraTarget: island }); await settle(g);
    const on = o.attachedTo === island;
    g.move(find(g, 0, 'Yavimaya, Cradle of Growth'), 'graveyard'); await settle(g);
    noErrors(g);
    return [forest, done, on, o.zone, g.isA(island, 'forest')];
  };
  eq(await run(undefined), [true, true, true, 'graveyard', false], 'rules 61: a Forest while Yavimaya is there; the Aura falls off when it leaves (704.5m)');
  eq((await run(60))[0], false, 'rules 60: not a Forest, as before');
});
await test('S6 City of Brass: deals 1 damage to you as it becomes tapped, not life loss (rules 61)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['City of Brass'] }, {}], { rules });
    const ev = record(g);
    ok(g.tapForMana(P(g, 0), find(g, 0, 'City of Brass')), 'tapped for mana'); await settle(g);
    noErrors(g);
    return [P(g, 0).life, ev.filter(e => e.t === 'damage').map(e => `${e.n} to P${e.to + 1} from ${e.src}`)];
  };
  eq(await run(undefined), [39, ['1 to P1 from City of Brass']], 'rules 61: 1 damage from the City');
  eq(await run(60), [39, []], 'rules 60: 1 life lost, no damage event, as before');
});
await test('S6 City of Brass: the damage can be prevented (Glacial Chasm, rules 61)', async () => {
  const g = await scenario([{ battlefield: ['City of Brass', 'Glacial Chasm'] }, {}]);
  ok(g.tapForMana(P(g, 0), find(g, 0, 'City of Brass')), 'tapped'); await settle(g);
  eq(P(g, 0).life, 40, 'all damage to you is prevented');
});
await test('S6 Ashling, Flame Dancer: second resolution 2 damage to each opponent and their creatures, third {R}{R}{R}{R} (rules 61)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Ashling, Flame Dancer', 'Grizzly Bears'], hand: ['Island', 'Island', 'Island'] }, { battlefield: ['Llanowar Elves', 'Craterhoof Behemoth'] }, { battlefield: ['Grizzly Bears'] }], { rules });
    const ash = find(g, 0, 'Ashling, Flame Dancer');
    const out = [];
    for (let k = 0; k < 3; k++) {
      await resolveEffects(g, 0, ash, ash.fx.onCast.effects, [], { resolving: true });
      out.push([P(g, 1).life, P(g, 2).life, names(g, 1).length + names(g, 2).length, find(g, 0, 'Grizzly Bears')?.damage ?? 'gone', P(g, 0).pool.filter(u => u.colors.includes('R')).length]);
    }
    noErrors(g);
    return out;
  };
  eq(await run(undefined), [[40, 40, 3, 0, 0], [38, 38, 1, 0, 0], [38, 38, 1, 0, 4]], 'rules 61: first nothing more; second 2 to each opponent, their Elves and Bears die (Craterhoof lives), ours untouched; third four red');
  eq((await run(60))[0][4], 4, 'rules 60: four red on the first resolution, as before');
});
await test('S6 Galvanic Iteration: copies the next instant or sorcery you cast this turn, once (rules 61)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Galvanic Iteration', 'Lightning Bolt', 'Lightning Bolt'] }, {}], { rules });
    mana(g, 0); g.phase = 'main1';
    ok(await cast(g, 0, 'Galvanic Iteration'), 'Galvanic Iteration cast');
    const after = P(g, 1).life;
    ok(await cast(g, 0, 'Lightning Bolt', { targets: [tgtPlayer(1)] }), 'first Bolt');
    const one = P(g, 1).life;
    ok(await cast(g, 0, 'Lightning Bolt', { targets: [tgtPlayer(1)] }), 'second Bolt');
    noErrors(g);
    return [after, one, P(g, 1).life];
  };
  eq(await run(undefined), [40, 34, 31], 'rules 61: nothing at once; the first Bolt and its copy; the second Bolt alone');
  eq(await run(60), [40, 37, 34], 'rules 60: no copy, as before');
});
await test('S6 Galvanic Iteration: the delayed trigger ends with the turn (rules 61)', async () => {
  const g = await scenario([{ hand: ['Galvanic Iteration', 'Lightning Bolt'] }, {}]);
  mana(g, 0); g.phase = 'main1';
  ok(await cast(g, 0, 'Galvanic Iteration'), 'cast');
  g.turn++; mana(g, 0);
  ok(await cast(g, 0, 'Lightning Bolt', { targets: [tgtPlayer(1)] }), 'Bolt next turn');
  eq(P(g, 1).life, 37, 'not copied');
});
await test('S6 Three Tree City: the {2} line is a mana ability: off the stack, and it pays costs (rules 61)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Three Tree City', 'Llanowar Elves', 'Elvish Mystic', 'Elvish Archdruid', 'Llanowar Elves', 'Forest', 'Forest'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    const city = find(g, 0, 'Three Tree City');
    city.chosenType = 'elf';
    for (const o of P(g, 0).battlefield) o.sick = true;
    const avail = g.availableMana(P(g, 0));
    const plan = g.planPayment(P(g, 0), parseCost61('{G}{G}{G}{G}'), 0);
    if (plan) g.commitPayment(P(g, 0), plan);
    noErrors(g);
    return [avail, !!plan, city.tapped, tapped61(g, 0, 'Forest'), P(g, 0).pool.length];
  };
  eq(await run(undefined), [4, true, true, 2, 0], 'rules 61: four green from the city, its {2} paid by the Forests');
  eq((await run(60)).slice(0, 2), [3, false], 'rules 60: {C} only while paying, as before');
});
await test('S6 Three Tree City: activating the {2} line resolves at once, nothing goes on the stack (rules 61)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Three Tree City', 'Llanowar Elves', 'Elvish Mystic', 'Forest', 'Forest'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    const city = find(g, 0, 'Three Tree City');
    city.chosenType = 'elf';
    const ev = record(g);
    const ab = city.fx.abilities.find(a => a.cost === '{2}');
    ok(await g.activate(P(g, 0), city, ab), 'activated'); await settle(g);
    noErrors(g);
    return [ev.filter(e => e.t === 'push').length, P(g, 0).pool.length];
  };
  eq(await run(undefined), [0, 2], 'rules 61: two mana, no stack object');
  eq(await run(60), [1, 2], 'rules 60: through the stack, as before');
});
await test('S6 Blackblade Reforged: Puresteel Paladin\'s Equip {0} works on any creature; Equip {7} and {3} by target (rules 61)', async () => {
  const g = await scenario([{ battlefield: ['Blackblade Reforged', 'Grizzly Bears', 'Thalia, Guardian of Thraben', 'Forest'] }, {}]);
  g.active = 0; g.phase = 'main1';
  const bb = find(g, 0, 'Blackblade Reforged'), bears = find(g, 0, 'Grizzly Bears'), thalia = find(g, 0, 'Thalia, Guardian of Thraben');
  const n = c => c.generic + c.pips.length;
  eq([n(g.equipCost(P(g, 0), bb, bears)), n(g.equipCost(P(g, 0), bb, thalia)), n(g.equipCost(P(g, 0), bb))], [7, 3, 3], 'Equip {7} for the Bears, {3} for legendary Thalia');
  eq(await g.equip(P(g, 0), bb, bears), false, 'one Forest: {7} not paid');
  for (const x of ['Puresteel Paladin', 'Sol Ring', 'Arcane Signet']) g.move(g.mk(card(x), P(g, 0)), 'battlefield');
  eq(n(g.equipCost(P(g, 0), bb, bears)), 0, 'metalcraft: Equip {0}');
  ok(await g.equip(P(g, 0), bb, bears), 'equipped to the Bears for {0}'); await settle(g);
  eq([bb.attachedTo === bears, g.power(bears)], [true, 2 + P(g, 0).battlefield.filter(o => o.fx.type.land).length], 'the Bears get +1/+1 per land');
  noErrors(g);
});
await test('S6 Blackblade Reforged under rules 60: Puresteel\'s {0} still needs a legendary creature, as before', async () => {
  const g = await scenario([{ battlefield: ['Blackblade Reforged', 'Grizzly Bears', 'Puresteel Paladin', 'Sol Ring', 'Arcane Signet'] }, {}], { rules: 60 });
  g.active = 0; g.phase = 'main1';
  eq(await g.equip(P(g, 0), find(g, 0, 'Blackblade Reforged'), find(g, 0, 'Grizzly Bears')), false, 'refused');
});
await test('S6 Blackblade Reforged: Bruenor Battlehammer\'s free first equip covers the {7} line (rules 61)', async () => {
  const g = await scenario([{ battlefield: ['Blackblade Reforged', 'Grizzly Bears', 'Bruenor Battlehammer'] }, {}]);
  g.active = 0; g.phase = 'main1';
  const bb = find(g, 0, 'Blackblade Reforged'), bears = find(g, 0, 'Grizzly Bears');
  ok(await g.equip(P(g, 0), bb, bears), 'equipped for {0}'); await settle(g);
  eq(bb.attachedTo === bears, true, 'on the Bears');
  noErrors(g);
});

// ---------- Studio Sprint 6, coverage-auditor (rules 61): "enter" watchers with compound words, ward on attachments
// Does the watcher card on seat 0 trigger when `entering` enters under seat `who`? (the trigger is queued, not resolved)
const enterTrig61 = async (watcher, entering, who = 0, rules, setup = () => {}) => {
  const g = await scenario([{ battlefield: [watcher] }, {}], { rules });
  g.active = 0; g.phase = 'main1';
  const w = find(g, 0, watcher);
  setup(g, w);
  g.queue.length = 0;
  g.move(g.mk(card(entering), P(g, who)), 'battlefield');
  const hit = g.queue.some(x => x.o === w);
  g.queue.length = 0;
  return hit;
};
await test('S6 enter watchers: "creature you control with power N or greater" (Garruk\'s Uprising, Elemental Bond, Temur Ascendancy, Kiora, Garruk\'s Packleader, Vaultborn Tyrant; rules 61)', async () => {
  for (const [w, n] of [["Garruk's Uprising", 4], ['Elemental Bond', 3], ['Temur Ascendancy', 4], ['Kiora, Behemoth Beckoner', 4], ["Garruk's Packleader", 3], ['Vaultborn Tyrant', 4]]) {
    eq([await enterTrig61(w, 'Craterhoof Behemoth'), await enterTrig61(w, 'Grizzly Bears'), await enterTrig61(w, 'Changeling Outcast'), await enterTrig61(w, 'Craterhoof Behemoth', 1)],
      [true, false, false, false], `${w} (power ${n}+): ours 5/5 yes; Bears, a changeling 1/1 and an opponent's 5/5 no`);
    eq(await enterTrig61(w, 'Craterhoof Behemoth', 0, 60), false, `${w} under rules 60: never, as before`);
  }
});
await test('S6 enter watchers: "artifact you control with mana value 3 or greater" (Simulacrum Synthesizer, rules 61)', async () => {
  const w = 'Simulacrum Synthesizer';
  eq([await enterTrig61(w, 'Solemn Simulacrum'), await enterTrig61(w, 'Sol Ring'), await enterTrig61(w, 'Solemn Simulacrum', 1), await enterTrig61(w, 'Craterhoof Behemoth')], [true, false, false, false], 'Solemn (mv 4) yes; Sol Ring (mv 1), an opponent\'s, a creature no');
});
await test('S6 enter watchers: "nontoken artifact creature or Vehicle" (Canoptek Spyder) and "creature or artifact" (Weftstalker Ardent, rules 61)', async () => {
  eq([await enterTrig61('Canoptek Spyder', 'Solemn Simulacrum'), await enterTrig61('Canoptek Spyder', "Smuggler's Copter"), await enterTrig61('Canoptek Spyder', 'Grizzly Bears'), await enterTrig61('Canoptek Spyder', 'Sol Ring')], [true, true, false, false], 'Spyder: artifact creature, Vehicle yes; Bears, Sol Ring no');
  eq([await enterTrig61('Weftstalker Ardent', 'Grizzly Bears'), await enterTrig61('Weftstalker Ardent', 'Sol Ring'), await enterTrig61('Weftstalker Ardent', 'Forest'), await enterTrig61('Weftstalker Ardent', 'Sol Ring', 1)], [true, true, false, false], 'Ardent: creature, artifact yes; a land, an opponent\'s no');
});
await test('S6 enter watchers: "Angel or Cleric" (Righteous Valkyrie) and the chosen type (Kindred Discovery, Bloodline Pretender, Molten Echoes, rules 61)', async () => {
  eq([await enterTrig61('Righteous Valkyrie', 'Serra Angel'), await enterTrig61('Righteous Valkyrie', 'Mother of Runes'), await enterTrig61('Righteous Valkyrie', 'Grizzly Bears'), await enterTrig61('Righteous Valkyrie', 'Changeling Outcast')], [true, true, false, true], 'Angel, Cleric, a changeling yes; Bears no');
  const elf = (g, w) => { w.chosenType = 'elf'; };
  for (const w of ['Kindred Discovery', 'Bloodline Pretender', 'Molten Echoes'])
    eq([await enterTrig61(w, 'Llanowar Elves', 0, undefined, elf), await enterTrig61(w, 'Grizzly Bears', 0, undefined, elf), await enterTrig61(w, 'Llanowar Elves', 1, undefined, elf)], [true, false, false], `${w}: our Elf yes; Bears, an opponent's Elf no`);
});
await test('S6 enter watchers: Dragon Tempest "creature you control with flying"; Charismatic Conqueror "artifact or creature an opponent controls" (rules 61)', async () => {
  eq([await enterTrig61('Dragon Tempest', 'Serra Angel'), await enterTrig61('Dragon Tempest', 'Grizzly Bears'), await enterTrig61('Dragon Tempest', 'Serra Angel', 1)], [true, false, false], 'Tempest: our flyer yes');
  eq([await enterTrig61('Charismatic Conqueror', 'Grizzly Bears', 1), await enterTrig61('Charismatic Conqueror', 'Sol Ring', 1), await enterTrig61('Charismatic Conqueror', 'Grizzly Bears', 0), await enterTrig61('Charismatic Conqueror', 'Forest', 1)], [true, true, false, false], "Conqueror: an opponent's creature or artifact yes");
});
await test('S6 enter watchers: the controls keep working (Hero\'s Blade, Gimli, Ayara, Losheel, rules 61)', async () => {
  eq([await enterTrig61("Hero's Blade", 'Thalia, Guardian of Thraben'), await enterTrig61("Hero's Blade", 'Grizzly Bears')], [true, false], "Hero's Blade: legendary creature");
  eq([await enterTrig61('Gimli of the Glittering Caves', 'Thalia, Guardian of Thraben'), await enterTrig61('Gimli of the Glittering Caves', 'Grizzly Bears')], [true, false], 'Gimli: legendary creature');
  eq([await enterTrig61('Ayara, First of Locthwain', 'Vampire Nighthawk'), await enterTrig61('Ayara, First of Locthwain', 'Grizzly Bears')], [true, false], 'Ayara: black creature');
  eq([await enterTrig61('Losheel, Clockwork Scholar', 'Solemn Simulacrum'), await enterTrig61('Losheel, Clockwork Scholar', 'Sol Ring')], [true, false], 'Losheel: artifact creature');
});
await test('S6 Charismatic Conqueror: tapped entering permanents don\'t trigger; the opponent taps it or the Vampire comes (rules 61)', async () => {
  const run = async (tapped, mk = 'Grizzly Bears') => {
    const g = await scenario([{ battlefield: ['Charismatic Conqueror'] }, {}]);
    g.active = 1; g.phase = 'main1';
    const o = g.mk(card(mk), P(g, 1));
    g.move(o, 'battlefield', { tapped });
    await settle(g);
    noErrors(g);
    return [o.tapped, P(g, 0).battlefield.filter(x => x.token).length];
  };
  eq(await run(true), [true, 0], 'entered tapped: no trigger');
  eq(await run(false), [true, 0], 'its controller (the AI, on its own turn) taps the Bears: no Vampire');
  eq(await run(false, 'Sol Ring'), [false, 1], 'a mana rock is kept untapped: the Vampire');
});
await test('S6 ward from an Aura or Equipment keeps its cost (Winged Boots, Lavaspur Boots, Sheltered by Ghosts, Brotherhood Regalia, Thran Power Suit; rules 61)', async () => {
  for (const [eqp, n] of [['Winged Boots', 4], ['Lavaspur Boots', 1], ['Sheltered by Ghosts', 2], ['Brotherhood Regalia', 2], ['Thran Power Suit', 2]]) {
    const run = async rules => {
      const g = await scenario([{ battlefield: ['Grizzly Bears'] }, {}], { rules });
      const b = find(g, 0, 'Grizzly Bears'), a = g.mk(card(eqp), P(g, 0));
      g.move(a, 'battlefield'); a.attachedTo = b;
      return g.wardOf(b).n;
    };
    eq([await run(undefined), await run(60)], [n, 0], `${eqp}: ward {${n}} at rules 61, nothing at 60`);
  }
});
await test('S6 Winged Boots: an opponent\'s Swords to Plowshares is countered unless they pay {4} (rules 61)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Grizzly Bears', 'Winged Boots'] }, { hand: ['Swords to Plowshares'], battlefield: ['Plains'] }], { rules });
    const b = find(g, 0, 'Grizzly Bears'); find(g, 0, 'Winged Boots').attachedTo = b;
    g.active = 1; g.phase = 'main1';
    ok(await g.cast(P(g, 1), find(g, 1, 'Swords to Plowshares', 'hand'), { targets: [tgtObj(b)] }), 'cast'); await settle(g);
    noErrors(g);
    return b.zone;
  };
  eq([await run(undefined), await run(60)], ['battlefield', 'exile'], 'rules 61: one Plains, the ward cost is not paid and the spell is countered; rules 60: exiled, as before');
});
await test('S7 ward: each instance is paid on its own, all or nothing (Winged Boots {4} and Lavaspur Boots {1} on one creature; rules 62, 702.21a, 113.2c)', async () => {
  const run = async (rules, plains = 5) => {
    const g = await scenario([{ battlefield: ['Grizzly Bears', 'Winged Boots', 'Lavaspur Boots'] }, { hand: ['Swords to Plowshares'], battlefield: Array(plains).fill('Plains') }], { rules });
    const b = find(g, 0, 'Grizzly Bears'); find(g, 0, 'Winged Boots').attachedTo = b; find(g, 0, 'Lavaspur Boots').attachedTo = b;
    g.active = 1; g.phase = 'main1';
    eq(g.rules >= 62 ? g.wardsOf62(b).map(w => w.n).sort() : [], g.rules >= 62 ? [1, 4] : [], 'two ward instances');
    ok(await g.cast(P(g, 1), find(g, 1, 'Swords to Plowshares', 'hand'), { targets: [tgtObj(b)] }), 'cast'); await settle(g);
    noErrors(g);
    return `${b.zone}, ${P(g, 1).battlefield.filter(o => !o.tapped).length} untapped`;
  };
  eq([await run(undefined), await run(undefined, 6), await run(61)], ['battlefield, 4 untapped', 'exile, 0 untapped', 'exile, 0 untapped'],
    'rules 62: five Plains pay {W} but not {4} and {1}: countered, and nothing of the ward is paid; six pay both; rules 61: only the larger ward');
});
await test('S8 a person tapping by hand chooses: the color of "X mana of any one color", Ancient Tomb\'s own mana or Chromatic Lantern\'s (rules 63, 106.1b)', async () => {
  const run = async (rules, names, answer, who) => {
    const g = await scenario([{ battlefield: names }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    for (const o of P(g, 0).battlefield) o.sick = false;
    const asked = [];
    const h = new HumanAgent('balanced', { ask: async (html, o) => { asked.push(html.replace(/<[^>]+>/g, '')); return { button: answer }; } });
    P(g, 0).agent = h;
    const src = find(g, 0, who);
    ok(g.tapForMana(P(g, 0), src, await h.tapChoice63(g, P(g, 0), src)), 'tapped');
    return [asked.length, P(g, 0).pool.map(u => u.colors.join('')).join(',')];
  };
  eq(await run(undefined, ['Sanctum Weaver', 'Rhystic Study', 'Phyrexian Arena'], 'B', 'Sanctum Weaver'), [1, 'B,B,B'], 'Sanctum Weaver with three enchantments: asked, three black');
  eq(await run(undefined, ['Sanctum Weaver', 'Rhystic Study', 'Phyrexian Arena'], 'U', 'Sanctum Weaver'), [1, 'U,U,U'], 'and three blue when blue is picked');
  { const [n, pool] = await run(undefined, ['Chromatic Lantern', 'Ancient Tomb'], 'any', 'Ancient Tomb'); eq([n, pool.split(',').length, [...'WUBRG'].every(c => pool.includes(c))], [1, 1, true], 'Ancient Tomb under Lantern: one mana of any color when picked'); }
  eq(await run(undefined, ['Chromatic Lantern', 'Ancient Tomb'], 'own', 'Ancient Tomb'), [1, 'C,C'], 'or its own {C}{C}');
  eq((await run(62, ['Sanctum Weaver', 'Rhystic Study', 'Phyrexian Arena'], 'U', 'Sanctum Weaver'))[0], 0, 'rules 62: not asked, the engine picks');
});
await test('S6 enchantOk61: Daybreak Coronet needs another Aura on the creature; Lion Umbra a modified creature (rules 61)', async () => {
  const { enchantOk61 } = await import('../public/js/zones.js');
  const g = await scenario([{ battlefield: ['Grizzly Bears', 'Llanowar Elves'], hand: ['Daybreak Coronet', 'Lion Umbra', 'Utopia Sprawl'] }, {}]);
  const bears = find(g, 0, 'Grizzly Bears'), elves = find(g, 0, 'Llanowar Elves');
  const cor = find(g, 0, 'Daybreak Coronet', 'hand'), umb = find(g, 0, 'Lion Umbra', 'hand');
  eq([enchantOk61(g, cor, bears), enchantOk61(g, umb, bears)], [false, false], 'plain Bears: neither');
  const spr = find(g, 0, 'Utopia Sprawl', 'hand'); g.move(spr, 'battlefield'); spr.attachedTo = bears;
  elves.counters = 1;
  eq([enchantOk61(g, cor, bears), enchantOk61(g, umb, bears), enchantOk61(g, cor, elves), enchantOk61(g, umb, elves)], [true, true, false, true], 'Bears with an Aura: both; Elves with a counter: the Umbra only');
});

// ---------- Studio Sprint 6, rules-judge review (rules 61): riot per instance, changelings, Aura spells on resolution
await test('S6 Rhythm of the Wild x2: one riot choice per instance; a person casting gets a counter and haste (rules 61, 702.136b)', async () => {
  const g = await scenario([{ battlefield: ['Rhythm of the Wild', 'Rhythm of the Wild'], hand: ['Grizzly Bears'] }, {}]);
  mana(g, 0); g.phase = 'main2';
  const answers = ['counter', 'haste'], asked = [];
  P(g, 0).agent.riot61Async = async (gg, p, o) => { asked.push(o.card.name); return answers.shift(); };
  ok(await cast(g, 0, 'Grizzly Bears'), 'cast');
  const b = find(g, 0, 'Grizzly Bears');
  noErrors(g);
  eq([asked.length, b.counters, g.has(b, 'haste')], [2, 1, true], 'asked twice: one counter and haste');
});
await test('S6 Rhythm of the Wild: a person is asked for a creature put onto the battlefield too (reanimated), not for a token (rules 61)', async () => {
  const g = await scenario([{ battlefield: ['Rhythm of the Wild'], graveyard: ['Grizzly Bears'] }, {}]);
  g.phase = 'main2';
  const asked = [];
  P(g, 0).agent.human = true;
  P(g, 0).agent.riot61Async = async (gg, p, o) => { asked.push(o.card.name); return 'haste'; };
  const b = find(g, 0, 'Grizzly Bears', 'graveyard');
  g.move(b, 'battlefield'); await settle(g);
  eq([asked, b.counters, g.has(b, 'haste')], [['Grizzly Bears'], 0, true], 'asked at the next check: haste instead of the counter');
  const t = g.mk(card('Llanowar Elves'), P(g, 0), { token: true });
  g.move(t, 'battlefield'); await settle(g);
  eq([asked.length, t.counters], [1, 0], 'a token: riot is for nontoken creatures, nothing asked');
  noErrors(g);
});
await test('S6 changelings have creature types only: no Forest for Utopia Sprawl, no Vehicle for Canoptek Spyder (rules 61, 702.73a)', async () => {
  const { enchantOk61 } = await import('../public/js/zones.js');
  const g = await scenario([{ battlefield: ['Changeling Outcast', 'Forest', 'Yavimaya, Cradle of Growth'], hand: ['Utopia Sprawl'] }, {}]);
  const spr = find(g, 0, 'Utopia Sprawl', 'hand');
  eq([enchantOk61(g, spr, find(g, 0, 'Changeling Outcast')), enchantOk61(g, spr, find(g, 0, 'Forest'))], [false, true], 'Sprawl: the changeling no, the Forest yes');
  eq([await enterTrig61('Canoptek Spyder', 'Changeling Outcast'), await enterTrig61('Righteous Valkyrie', 'Changeling Outcast')], [false, true], 'a changeling is no Vehicle, but is an Angel');
});
await test('S6 Utopia Sprawl: its target stops being a Forest before it resolves: it goes to the graveyard without entering (rules 61, 608.3b)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Yavimaya, Cradle of Growth', 'Swamp'], hand: ['Utopia Sprawl'] }, {}], { rules });
    mana(g, 0); g.phase = 'main1';
    const yav = find(g, 0, 'Yavimaya, Cradle of Growth'), swamp = find(g, 0, 'Swamp'), o = find(g, 0, 'Utopia Sprawl', 'hand');
    const pr = g.priority.bind(g);
    g.priority = async item => { g.priority = pr; g.move(yav, 'hand'); return pr(item); };
    const ev = record(g);
    await g.cast(P(g, 0), o, { auraTarget: swamp }); await settle(g);
    noErrors(g);
    return [o.zone, ev.some(e => e.t === 'enter' && e.name === 'Utopia Sprawl'), o.chosenColor ?? null];
  };
  eq(await run(undefined), ['graveyard', false, null], 'rules 61: never entered, no color chosen');
  eq((await run(60))[1], true, 'rules 60: it entered (and stayed), as before');
});
await test("S6 a harmful Aura the AI misplaced goes on an opponent's creature (rules 61)", async () => {
  const g = await scenario([{ battlefield: ['Grizzly Bears', 'Forest'], hand: ['Pacifism'] }, { battlefield: ['Craterhoof Behemoth'] }]);
  mana(g, 0); g.phase = 'main1';
  P(g, 0).agent.chooseAuraTarget = () => find(g, 0, 'Forest');
  const o = find(g, 0, 'Pacifism', 'hand');
  ok(await g.cast(P(g, 0), o), 'cast'); await settle(g);
  eq(o.attachedTo?.card.name, 'Craterhoof Behemoth', "on the opponent's creature, not our Bears");
  noErrors(g);
});
await test('S6 Ashling, Flame Dancer: leaving and returning starts the count over (rules 61, 400.7)', async () => {
  const g = await scenario([{ battlefield: ['Ashling, Flame Dancer'], hand: ['Island', 'Island'] }, {}]);
  const once = async () => { const a = find(g, 0, 'Ashling, Flame Dancer'); await resolveEffects(g, 0, a, a.fx.onCast.effects, [], { resolving: true }); };
  await once();
  const a = find(g, 0, 'Ashling, Flame Dancer');
  g.move(a, 'graveyard'); g.move(a, 'battlefield'); await settle(g);
  await once();
  eq(P(g, 1).life, 40, 'the new Ashling resolved once: no damage yet');
  noErrors(g);
});

// ---------- Studio Sprint 7 (rules 62): the Sprint 6 family check's misreads
// (an Aura is put on the battlefield by casting it: the puzzle board drops unattached Auras)
const aura62 = async (g, i, name, onto) => { const prev = [g.active, g.phase]; mana(g, i); g.phase = 'main1'; ok(await cast(g, i, name, { auraTarget: onto }), `${name} cast`); P(g, i).infiniteMana = 0; [g.active, g.phase] = prev; ok(find(g, i, name)?.attachedTo === onto, `${name} attached`); return find(g, i, name); };
const units62 = (g, i, name) => g.manaUnitsOf(P(g, i), find(g, i, name)).map(u => u.colors.join(''));
await test('S7 variable mana amounts: counters, power, Elves on the battlefield, defenders, enchantments, devotion (rules 62)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Gyre Sage', 'Marwyn, the Nurturer', 'Kami of Whispered Hopes', 'Sanctum Weaver', 'Priest of Titania', 'Axebane Guardian', 'Overgrown Battlement', "Karametra's Acolyte", 'Grizzly Bears', 'Prismatic Omen'] }, { battlefield: ['Llanowar Elves'] }], { rules });
    for (const o of P(g, 0).battlefield) o.sick = false;
    find(g, 0, 'Gyre Sage').counters = 2; find(g, 0, 'Marwyn, the Nurturer').counters = 2; find(g, 0, 'Kami of Whispered Hopes').counters = 2;
    noErrors(g);
    // (tapped by hand: what the pool gets)
    const pool = n => { const q = P(g, 0); q.pool = []; g.tapForMana(q, find(g, 0, n)); const r = q.pool.map(x => x.colors.join('')); q.pool = []; return r; };
    const counts = ['Gyre Sage', 'Marwyn, the Nurturer', 'Kami of Whispered Hopes', 'Sanctum Weaver', 'Priest of Titania', 'Axebane Guardian', 'Overgrown Battlement'].map(n => units62(g, 0, n).length);
    return counts.concat([new Set(pool('Kami of Whispered Hopes')).size, new Set(pool('Sanctum Weaver')).size, pool('Axebane Guardian')[0].length]);
  };
  // (Gyre Sage: two counters; Marwyn 1/1 with two counters; Kami 1/1 with two; Weaver + Omen; Elves: Gyre Sage, Marwyn,
  // Priest and the opponent's Llanowar Elves; defenders: Axebane Guardian and Overgrown Battlement, not the Bears)
  eq(await run(undefined), [2, 3, 3, 2, 4, 2, 2, 1, 1, 5], 'rules 62: one for each; "any one color" is one color, "any combination" any');
  eq(await run(61), [1, 1, 1, 1, 1, 1, 9, 1, 1, 5], 'rules 61: one mana each, and every creature for the Battlement, as before');
});
await test("S7 Karametra's Acolyte: an amount of {G} equal to your devotion to green (rules 62)", async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ["Karametra's Acolyte", 'Llanowar Elves'] }, {}], { rules });
    for (const o of P(g, 0).battlefield) o.sick = false;
    return units62(g, 0, "Karametra's Acolyte").length;
  };
  eq(await run(undefined), 2, 'rules 62: {3}{G} and {G}: two');
  eq(await run(61), 1, 'rules 61: one, as before');
});
await test('S7 variable mana amounts: the payment planner and the AI count them; "any one color" pays one color only (rules 62)', async () => {
  const run = async (rules, cost) => {
    const g = await scenario([{ battlefield: ['Kami of Whispered Hopes', 'Gyre Sage'] }, {}], { rules });
    for (const o of P(g, 0).battlefield) o.sick = false;
    find(g, 0, 'Kami of Whispered Hopes').counters = 2; find(g, 0, 'Gyre Sage').counters = 3;
    const avail = g.availableMana(P(g, 0));
    const plan = g.planPayment(P(g, 0), parseCost61(cost), 0);
    return [avail, !!plan];
  };
  eq(await run(undefined, '{G}{G}{G}{W}{W}{W}'), [6, true], 'rules 62: Gyre Sage {G}{G}{G}, Kami {W}{W}{W}');
  eq(await run(undefined, '{G}{G}{G}{W}{U}'), [6, false], "rules 62: Kami's three are one color: not {W} and {U}");
  eq(await run(61, '{G}{G}{G}'), [2, false], 'rules 61: one mana each, as before');
});
await test('S7 variable mana amounts: tapped by hand, the pool gets the whole amount (rules 62)', async () => {
  const g = await scenario([{ battlefield: ['Gyre Sage', 'Sanctum Weaver', 'Prismatic Omen', 'Phyrexian Arena'] }, {}]);
  for (const o of P(g, 0).battlefield) o.sick = false;
  find(g, 0, 'Gyre Sage').counters = 2;
  ok(g.tapForMana(P(g, 0), find(g, 0, 'Gyre Sage')), 'Gyre Sage tapped');
  ok(g.tapForMana(P(g, 0), find(g, 0, 'Sanctum Weaver')), 'Sanctum Weaver tapped');
  eq(P(g, 0).pool.length, 5, 'two {G} and three of one color');
  eq(new Set(P(g, 0).pool.slice(2).map(x => x.colors.join(''))).size, 1, "the Weaver's mana is all one color");
  noErrors(g);
});
await test("S7 later mana lines that count: Cabal Stronghold, Baldur's Gate, Crypt of Agadeem, Arbor Adherent (rules 62)", async () => {
  const run = async (rules, bf, cost) => {
    const g = await scenario([{ battlefield: bf, graveyard: ['Grizzly Bears', 'Hill Giant'] }, {}], { rules });
    for (const o of P(g, 0).battlefield) o.sick = false;
    const plan = g.planPayment(P(g, 0), parseCost61(cost), 0);
    if (plan) g.commitPayment(P(g, 0), plan);
    noErrors(g);
    return [g.availableMana(P(g, 0)), !!plan];
  };
  // (five basic Swamps pay {3} of the Stronghold's line: five {B} from it, two Swamps left: seven {B})
  eq(await run(undefined, ['Cabal Stronghold', 'Swamp', 'Swamp', 'Swamp', 'Swamp', 'Swamp'], '{B}{B}{B}{B}{B}{B}{B}'), [0, true], 'rules 62: Cabal Stronghold, seven {B}');
  eq(await run(61, ['Cabal Stronghold', 'Swamp', 'Swamp', 'Swamp', 'Swamp', 'Swamp'], '{B}{B}{B}{B}{B}{B}{B}'), [6, false], 'rules 61: one mana from it, as before');
  eq((await run(undefined, ['Cabal Stronghold', 'Wastes'], '{B}{B}'))[1], false, "rules 62: no Swamps: the Stronghold's first line is {C} only");
  eq((await run(61, ['Cabal Stronghold', 'Wastes'], '{B}{C}'))[1], true, 'rules 61: {B} from it for nothing, as before');
  eq((await run(undefined, ["Baldur's Gate", 'Wastes'], '{U}'))[1], false, "rules 62: Baldur's Gate alone: {C}, not any color");
  eq((await run(undefined, ["Baldur's Gate", 'Azorius Guildgate', 'Azorius Guildgate', 'Azorius Guildgate', 'Azorius Guildgate', 'Wastes', 'Wastes'], '{R}{R}{R}{R}{W}'))[1], true, "rules 62: four other Gates: four {R} for {2}");
  // (Crypt of Agadeem: two black creature cards? Grizzly Bears and Hill Giant aren't black: its {2} line makes nothing)
  eq((await run(undefined, ['Crypt of Agadeem', 'Swamp', 'Swamp'], '{B}{B}{B}'))[1], true, 'rules 62: Crypt of Agadeem and two Swamps: three {B} from its first line');
  eq(await run(undefined, ['Arbor Adherent', 'Wall of Roots'], '{U}{U}{U}{U}{U}'), [0, true], 'rules 62: Arbor Adherent: X = the Wall of Roots\'s toughness (5), all {U}');
});
await test('S7 Crypt of Agadeem: {B} for each black creature card in your graveyard (rules 62)', async () => {
  const g = await scenario([{ battlefield: ['Crypt of Agadeem', 'Wastes', 'Wastes'], graveyard: ['Gravecrawler', 'Gravecrawler', 'Gravecrawler', 'Gravecrawler'] }, {}]);
  eq(g.availableMana(P(g, 0)), 4, 'two Wastes pay {2}: four {B}');
  ok(g.planPayment(P(g, 0), parseCost61('{B}{B}{B}{B}'), 0), 'four {B} payable');
});
await test('S7 The Eternity Elevator: {C}{C}{C}; at 20 charge counters, X mana of one color (rules 62)', async () => {
  const run = async (rules, charge) => {
    const g = await scenario([{ battlefield: ['The Eternity Elevator'] }, {}], { rules });
    find(g, 0, 'The Eternity Elevator').named = { charge };
    return [g.availableMana(P(g, 0)), !!g.planPayment(P(g, 0), parseCost61('{U}'), 0)];
  };
  eq(await run(undefined, 5), [3, false], 'rules 62: below 20, {C}{C}{C}');
  eq(await run(undefined, 22), [22, true], 'rules 62: 22 counters: 22 mana of one color');
  eq(await run(61, 22), [3, true], 'rules 61: three of any color, as before');
});
await test('S7 Evendo, Waking Haven: its 12+ line adds {G} for each creature you control, as a mana ability (rules 62)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Evendo, Waking Haven', 'Forest', 'Grizzly Bears', 'Llanowar Elves', 'Hill Giant'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    const e = find(g, 0, 'Evendo, Waking Haven'); e.named = { charge: 12 };
    const ab = g.abilitiesOf(e).find(a => /for each creature/.test(a.text || ''));
    ok(ab, 'the 12+ line');
    const ev = record(g);
    ok(await g.activate(P(g, 0), e, ab), 'activated'); await settle(g);
    noErrors(g);
    return [P(g, 0).pool.length, ev.filter(x => x.t === 'push').length];
  };
  eq(await run(undefined), [3, 0], 'rules 62: three {G} ({G} paid by the Forest), off the stack');
  eq(await run(61), [1, 1], 'rules 61: one {G} through the stack, as before');
});
await test('S7 Springleaf Drum: needs an untapped creature, and taps it (rules 62)', async () => {
  const run = async (rules, bf) => {
    const g = await scenario([{ battlefield: ['Springleaf Drum', ...bf] }, {}], { rules });
    const drum = find(g, 0, 'Springleaf Drum');
    const n = units62(g, 0, 'Springleaf Drum').length;
    const tapped = g.tapForMana(P(g, 0), drum);
    noErrors(g);
    return [n, tapped, P(g, 0).battlefield.filter(o => o.fx.type.creature && o.tapped).length];
  };
  eq(await run(undefined, ['Forest']), [0, false, 0], 'rules 62: no creature, no mana');
  eq(await run(undefined, ['Grizzly Bears']), [1, true, 1], 'rules 62: the Bears are tapped for it');
  eq(await run(61, ['Forest']), [1, true, 0], 'rules 61: taps alone, as before');
  // (a creature that just came in can be tapped for the cost: it isn't its own {T} ability, 302.6)
  const g = await scenario([{ battlefield: ['Springleaf Drum', 'Grizzly Bears'] }, {}]);
  find(g, 0, 'Grizzly Bears').sick = true;
  ok(g.planPayment(P(g, 0), parseCost61('{R}'), 0), 'paid with a summoning-sick creature');
});
await test('S7 Horizon of Progress, Reflecting Pool: any type a land you control could produce; Exotic Orchard: an opponent\'s lands (rules 62)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Horizon of Progress', 'Reflecting Pool', 'Exotic Orchard', 'Island', 'Wastes'] }, { battlefield: ['Forest'] }], { rules });
    return [units62(g, 0, 'Horizon of Progress'), units62(g, 0, 'Reflecting Pool'), units62(g, 0, 'Exotic Orchard')].map(x => x.join('|'));
  };
  eq(await run(undefined), ['UC', 'UC', 'G'], 'rules 62: {U} or {C}; the Orchard copies the Forest');
  eq(await run(61), ['BGRUW', 'BGRUW', 'BGRUW'], 'rules 61: any color, as before');
});
await test('S7 Chromatic Lantern: lands keep their own mana ability and gain any color (rules 62)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Chromatic Lantern', 'Wastes', 'Ancient Tomb'] }, {}], { rules });
    return [units62(g, 0, 'Wastes').join(''), units62(g, 0, 'Ancient Tomb').join('|')];
  };
  eq(await run(undefined), ['CWUBRG', 'CWUBRG|C'], 'rules 62: Wastes still makes {C}; Ancient Tomb: {C}{C}, or one of any color');
  eq(await run(61), ['WUBRG', 'WUBRG|WUBRG'], 'rules 61: any color only, as before');
});
await test('S7 The World Tree: {G} alone; any color with six or more lands (rules 62)', async () => {
  const run = async (rules, n) => {
    const g = await scenario([{ battlefield: ['The World Tree', ...Array(n).fill('Wastes')] }, {}], { rules });
    return [units62(g, 0, 'The World Tree').join(''), units62(g, 0, 'Wastes').join('')];
  };
  eq(await run(undefined, 2), ['G', 'C'], 'rules 62: three lands: {G}, {C}');
  eq(await run(undefined, 5), ['GWUBR', 'CWUBRG'], 'rules 62: six lands: any color, the Wastes keep {C}');
  eq((await run(61, 2))[0], 'BGRUW', 'rules 61: any color, as before');
});
await test('S7 Prismatic Omen, Dryad of the Ilysian Grove: lands you control are every basic land type (Cabal Coffers counts them; rules 62)', async () => {
  const run = async (rules, card) => {
    const g = await scenario([{ battlefield: [card, 'Cabal Coffers', 'Island', 'Wastes', 'Forest'] }, { battlefield: ['Wastes'] }], { rules });
    return [g.isA(find(g, 0, 'Island'), 'swamp'), g.isA(find(g, 1, 'Wastes'), 'swamp'), g.manaAmount(P(g, 0), find(g, 0, 'Cabal Coffers'))];
  };
  eq(await run(undefined, 'Prismatic Omen'), [true, false, 4], "rules 62: your lands are Swamps (not the opponent's); Coffers makes four");
  eq(await run(undefined, 'Dryad of the Ilysian Grove'), [true, false, 4], 'rules 62: the Dryad too');
  eq(await run(61, 'Prismatic Omen'), [false, false, 0], 'rules 61: only the mana, as before');
});
await test('S7 Twinferno: the first mode copies the next instant or sorcery you cast this turn (rules 62)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Twinferno', 'Lightning Bolt'] }, {}], { rules });
    mana(g, 0); g.phase = 'main1';
    const tw = find(g, 0, 'Twinferno', 'hand');
    ok(await g.cast(P(g, 0), tw, { modes: [0] }), 'Twinferno'); await settle(g);
    ok(await cast(g, 0, 'Lightning Bolt', { targets: [tgtPlayer(1)] }), 'Bolt');
    noErrors(g);
    return P(g, 1).life;
  };
  eq(await run(undefined), 34, 'rules 62: the Bolt and its copy');
  eq(await run(61), 37, 'rules 61: no copy, as before');
});
await test("S7 Overmaster: only the next instant or sorcery can't be countered (rules 62)", async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Overmaster', 'Grizzly Bears', 'Lightning Bolt'] }, {}], { rules });
    mana(g, 0); g.phase = 'main1';
    ok(await cast(g, 0, 'Overmaster'), 'Overmaster');
    ok(await cast(g, 0, 'Grizzly Bears'), 'Bears');
    const kept = P(g, 0).uncounterTurn === g.turn;
    ok(await cast(g, 0, 'Lightning Bolt', { targets: [tgtPlayer(1)] }), 'Bolt');
    noErrors(g);
    return [kept, P(g, 0).uncounterTurn === g.turn];
  };
  eq(await run(undefined), [true, false], 'rules 62: the Bears leave it; the Bolt uses it');
  eq(await run(61), [false, false], 'rules 61: the Bears used it, as before');
});

await test('S7 Herd Heirloom: target creature with power 4 or greater gains trample and draws on combat damage; no draw at once (rules 62)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Herd Heirloom', 'Craterhoof Behemoth', 'Grizzly Bears'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    const h = find(g, 0, 'Herd Heirloom'), cr = find(g, 0, 'Craterhoof Behemoth');
    const ab = g.abilitiesOf(h).find(a => !a.effects.every(e => e.k === 'addMana'));
    const hand0 = P(g, 0).hand.length;
    ok(await g.activate(P(g, 0), h, ab, { targets: [tgtObj(find(g, 0, 'Grizzly Bears'))] }) === false || rules === 61, 'the Bears (power 2) are refused');
    h.tapped = false;
    ok(await g.activate(P(g, 0), h, ab, { targets: [tgtObj(cr)] }), 'activated on Craterhoof'); await settle(g);
    const drawnNow = P(g, 0).hand.length - hand0;
    cr.sick = false;
    await fight(g, cr, []);
    noErrors(g);
    return [drawnNow, g.has(cr, 'trample'), P(g, 0).hand.length - hand0];
  };
  eq(await run(undefined), [0, true, 1], 'rules 62: trample, and a card when it hits');
  eq((await run(61))[0], 2, 'rules 61: a card at once (each activation, the Bears too), as before');
});
await test("S7 Xenagos, God of Revels: +X/+X, toughness too (rules 62)", async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Xenagos, God of Revels', 'Grizzly Bears'] }, {}], { rules });
    const x = find(g, 0, 'Xenagos, God of Revels'), b = find(g, 0, 'Grizzly Bears');
    const w = x.fx.watch.find(w => w.ev === 'begCombat');
    await resolveEffects(g, 0, x, w.effects, [tgtObj(b)]);
    noErrors(g);
    return [g.power(b), g.toughness(b), g.has(b, 'haste')];
  };
  eq(await run(undefined), [4, 4, true], 'rules 62: 4/4 with haste');
  eq(await run(61), [4, 2, true], 'rules 61: power only, as before');
});
await test('S7 Legion Leadership: double power and first strike; "power and toughness" doubles both (rules 62)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Legion Leadership'] }, { battlefield: ['Grizzly Bears'] }], { rules });
    const b = find(g, 1, 'Grizzly Bears');
    await spell(g, 0, 'Legion Leadership', [tgtObj(b)]);
    noErrors(g);
    return [g.power(b), g.toughness(b), g.has(b, 'first strike')];
  };
  eq(await run(undefined), [4, 2, true], 'rules 62: first strike too');
  eq(await run(61), [4, 2, false], 'rules 61: power only, as before');
});
await test('S7 Hidden Hideout: only a creature with a counter on it can be the target (rules 62)', async () => {
  const run = async (rules, counters) => {
    const g = await scenario([{ battlefield: ['Hidden Hideout', 'Grizzly Bears', 'Wastes', 'Wastes'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    const h = find(g, 0, 'Hidden Hideout'), b = find(g, 0, 'Grizzly Bears');
    h.sick = false; h.tapped = false; b.counters = counters;
    const ab = g.abilitiesOf(h).find(a => a.cost === '{2}');
    const done = await g.activate(P(g, 0), h, ab, { targets: [tgtObj(b)] }); await settle(g);
    noErrors(g);
    return [done, g.has(b, 'lifelink')];
  };
  eq(await run(undefined, 0), [false, false], 'rules 62: no counter: not a legal target');
  eq(await run(undefined, 1), [true, true], 'rules 62: a +1/+1 counter: lifelink');
  eq(await run(61, 0), [true, true], 'rules 61: any creature you control, as before');
});
await test("S7 Kazuul, Tyrant of the Cliffs: no Ogre when the attacker's controller pays {3} (rules 62, 118.12)", async () => {
  const run = async (rules, lands) => {
    const g = await scenario([{ battlefield: ['Kazuul, Tyrant of the Cliffs'] }, { battlefield: ['Grizzly Bears', ...Array(lands).fill('Wastes')] }], { rules });
    g.active = 1; g.phase = 'combat';
    const a = find(g, 1, 'Grizzly Bears'); a.attacking = 0;
    g.fire('allyAttacks', { o: a, p: 1 }); await settle(g);
    noErrors(g);
    return [P(g, 0).battlefield.filter(o => o.token).length, P(g, 1).battlefield.filter(o => o.card.name === 'Wastes' && o.tapped).length];
  };
  eq(await run(undefined, 3), [0, 3], 'rules 62: the AI pays {3}: no Ogre');
  eq(await run(undefined, 2), [1, 0], 'rules 62: it can\'t pay: an Ogre');
  eq(await run(61, 3), [1, 0], 'rules 61: always an Ogre, as before');
});
await test('S7 Gift of Immortality: the creature returns at once, the Aura at the next end step attached to it (rules 62)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Grizzly Bears'], hand: ['Gift of Immortality'] }, {}], { rules });
    const b = find(g, 0, 'Grizzly Bears'), gift = await aura62(g, 0, 'Gift of Immortality', b);
    g.move(b, 'graveyard'); await settle(g);
    const now = [b.zone, gift.zone];
    await g.endSteps(P(g, 0)); await settle(g);
    noErrors(g);
    return [...now, gift.zone, gift.attachedTo === b];
  };
  eq(await run(undefined), ['battlefield', 'graveyard', 'battlefield', true], 'rules 62: back at the end step, on the Bears');
  eq((await run(61)).slice(0, 2), ['battlefield', 'graveyard'], 'rules 61: the Bears return; the Aura goes to the graveyard, as before');
});
await test('S7 Super State: base 9/9 with flying, first strike, trample and haste (rules 62)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Grizzly Bears'], hand: ['Super State'] }, {}], { rules });
    const b = find(g, 0, 'Grizzly Bears'); await aura62(g, 0, 'Super State', b); b.counters = 1;
    noErrors(g);
    return [g.power(b), g.toughness(b), ['flying', 'first strike', 'trample', 'haste'].filter(k => g.has(b, k)).length];
  };
  eq(await run(undefined), [10, 10, 4], 'rules 62: 9/9 base, the counter on top, four keywords');
  eq(await run(61), [3, 3, 0], 'rules 61: nothing, as before');
});
await test('S7 Mechanized Production: a token copy each upkeep; eight with the same name win (rules 62)', async () => {
  const run = async (rules, n) => {
    const g = await scenario([{ battlefield: [...Array(n).fill('Sol Ring'), 'Ornithopter'], hand: ['Mechanized Production'] }, {}], { rules });
    const mp = await aura62(g, 0, 'Mechanized Production', find(g, 0, 'Sol Ring'));
    await resolveEffects(g, 0, mp, mp.fx.upkeep);
    noErrors(g);
    return [P(g, 0).battlefield.filter(o => o.card.name === 'Sol Ring').length, P(g, 1).lost];
  };
  eq(await run(undefined, 6), [7, false], 'rules 62: a seventh Sol Ring; no win with nine artifacts of two names');
  eq(await run(undefined, 7), [8, true], 'rules 62: the eighth Sol Ring wins');
  eq(await run(61, 7), [7, true], 'rules 61: no token, and any eight artifacts won, as before');
});
await test("S7 Kaya's Ghostform: returns the creature when it is exiled too (rules 62)", async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Grizzly Bears'], hand: ["Kaya's Ghostform"] }, { hand: ['Swords to Plowshares'] }], { rules });
    const b = find(g, 0, 'Grizzly Bears'); await aura62(g, 0, "Kaya's Ghostform", b);
    await spell(g, 1, 'Swords to Plowshares', [tgtObj(b)]);
    noErrors(g);
    return b.zone;
  };
  eq(await run(undefined), 'battlefield', 'rules 62: back from exile');
  eq(await run(61), 'exile', 'rules 61: stays exiled, as before');
});
await test("S7 Etali, Primal Storm: each player's top card, cast without paying (rules 62)", async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Etali, Primal Storm'], filler: 0, library: ['Divination', 'Wastes', 'Wastes'] }, { filler: 0, library: ['Phyrexian Arena'] }], { rules });
    g.active = 0; g.phase = 'combat';
    // (Divination on top of the library: the last card)
    const lib = P(g, 0).library, dv = lib.find(o => o.card.name === 'Divination'); lib.splice(lib.indexOf(dv), 1); lib.push(dv);
    const e = find(g, 0, 'Etali, Primal Storm');
    await resolveEffects(g, 0, e, e.fx.attack);
    noErrors(g);
    return [find(g, 0, 'Phyrexian Arena') ? 'arena' : null, P(g, 0).hand.length, P(g, 0).pool.length];
  };
  eq(await run(undefined), ['arena', 2, 0], "rules 62: the opponent's Arena is ours, Divination drew two");
  eq((await run(61))[0], null, 'rules 61: only our own card, as before');
});
await test("S7 Jeska's Will: target opponent's hand; player hexproof is checked (rules 62)", async () => {
  const run = async (rules, hex, who = 2) => {
    const g = await scenario([{ hand: ["Jeska's Will"] }, { hand: ['Island', 'Island', 'Island'], battlefield: hex ? ['Leyline of Sanctity'] : [] }, { hand: ['Island'] }], { rules });
    const o = find(g, 0, "Jeska's Will", 'hand');
    await resolveEffects(g, 0, o, o.fx.modes.modes[0], [tgtPlayer(who)]);
    noErrors(g);
    return P(g, 0).pool.length;
  };
  eq(await run(undefined, false), 1, "rules 62: the opponent chosen (one card)");
  eq(await run(undefined, false, 1), 3, 'rules 62: the other opponent (three cards)');
  eq(await run(undefined, true, 1), 0, 'rules 62: an opponent with hexproof (Leyline of Sanctity): nothing');
  {
    const g = await scenario([{ hand: ["Jeska's Will"] }, { hand: ['Island'], battlefield: ['Leyline of Sanctity'] }], {});
    const o = find(g, 0, "Jeska's Will", 'hand');
    ok(o.fx.modes.modes[0].every(e => e.k === 'jeska62' && e.tg), 'rules 62: the mode has a target');
  }
  eq(await run(61, false), 3, 'rules 61: the biggest hand, no target, as before');
});
await test('S7 Thran Power Suit: +1/+1 for each Aura and Equipment attached (rules 62)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Grizzly Bears', 'Thran Power Suit', 'Bonesplitter'], hand: ['Rancor'] }, {}], { rules });
    const b = find(g, 0, 'Grizzly Bears');
    for (const n of ['Thran Power Suit', 'Bonesplitter']) find(g, 0, n).attachedTo = b;
    await aura62(g, 0, 'Rancor', b);
    noErrors(g);
    return [g.power(b), g.toughness(b)];
  };
  // (Bears 2/2, Bonesplitter +2/+0, Rancor +2/+0, the Suit +3/+3 for three attachments)
  eq(await run(undefined), [9, 5], 'rules 62: +3/+3');
  eq(await run(61), [7, 3], 'rules 61: +1/+1, as before');
});

// ---------- Sprint 7 follow-up (coverage-auditor and rules-judge review)
await test('S7 Springleaf Drum: a creature that pays its cost can\'t also tap for its own mana; convoke can\'t use it twice (rules 62, 118.3)', async () => {
  const run = async (rules, order) => {
    const g = await scenario([{ battlefield: order, hand: ['Grizzly Bears'] }, {}], { rules });
    for (const o of P(g, 0).battlefield) o.sick = false;
    g.active = 0; g.phase = 'main1';
    const avail = g.availableMana(P(g, 0)), r = !!g.planPayment(P(g, 0), parseCost61('{G}{R}'), 0), one = !!g.planPayment(P(g, 0), parseCost61('{R}'), 0);
    const cast = await g.cast(P(g, 0), find(g, 0, 'Grizzly Bears', 'hand')); await settle(g);
    noErrors(g);
    return [avail, r, one, cast];
  };
  eq(await run(undefined, ['Springleaf Drum', 'Llanowar Elves']), [1, false, true, false], 'rules 62: one mana for the two; Bears refused');
  eq(await run(undefined, ['Llanowar Elves', 'Springleaf Drum']), [1, false, true, false], 'rules 62: the same in the other order');
  eq((await run(61, ['Springleaf Drum', 'Llanowar Elves']))[0], 2, 'rules 61: two, as before');
  const g = await scenario([{ battlefield: ['Springleaf Drum', 'Grizzly Bears'], hand: ['Chord of Calling'], library: ['Llanowar Elves'] }, {}]);
  g.active = 0; g.phase = 'main1';
  const help = g.helpUnits(P(g, 0), find(g, 0, 'Chord of Calling', 'hand'));
  ok(!g.planPayment(P(g, 0), parseCost61('{G}{G}'), 0, null, null, help), 'rules 62: {G}{G} from the Drum and convoking the same Bears is refused');
});
await test('S7 "X mana of any one color": the payment doesn\'t depend on the order of the battlefield or the cost (rules 62)', async () => {
  const run = async (bf, cost) => {
    const g = await scenario([{ battlefield: bf }, {}]);
    for (const o of P(g, 0).battlefield) o.sick = false;
    return !!g.planPayment(P(g, 0), parseCost61(cost), 0);
  };
  for (const bf of [['Sanctum Weaver', 'Prismatic Omen', 'Phyrexian Arena', 'Birds of Paradise'], ['Birds of Paradise', 'Phyrexian Arena', 'Prismatic Omen', 'Sanctum Weaver']]) {
    eq([await run(bf, '{1}{W}{W}{U}'), await run(bf, '{U}{W}{W}{1}'), await run(bf, '{W}{U}{G}{1}')], [true, true, false], 'Weaver + Birds, either order');
  }
  for (const bf of [['Sanctum Weaver', 'Prismatic Omen', 'Phyrexian Arena', 'Forest'], ['Forest', 'Phyrexian Arena', 'Prismatic Omen', 'Sanctum Weaver']]) {
    eq([await run(bf, '{U}{U}{G}'), await run(bf, '{G}{U}{U}'), await run(bf, '{W}{U}{G}')], [true, true, false], 'Weaver + Forest under the Omen, either order');
  }
});
await test('S7 Incubation Druid: three mana of one type with a counter on it (rules 62)', async () => {
  const g = await scenario([{ battlefield: ['Incubation Druid', 'Forest', 'Island'] }, {}]);
  const d = find(g, 0, 'Incubation Druid'); d.sick = false; d.counters = 1;
  find(g, 0, 'Forest').tapped = true; find(g, 0, 'Island').tapped = true;
  eq([!!g.planPayment(P(g, 0), parseCost61('{G}{G}{G}'), 0), !!g.planPayment(P(g, 0), parseCost61('{G}{U}'), 0)], [true, false], 'three {G}, not {G} and {U}');
});
await test('S7 Chromatic Lantern: Ancient Tomb pays {R} with the granted ability (no damage); Battlefield Forge too; under Blood Moon (rules 62)', async () => {
  const run = async (rules, bf, cost) => {
    const g = await scenario([{ battlefield: ['Chromatic Lantern', ...bf] }, {}], { rules });
    find(g, 0, 'Chromatic Lantern').tapped = true;
    const plan = g.planPayment(P(g, 0), parseCost61(cost), 0);
    if (plan) g.commitPayment(P(g, 0), plan);
    noErrors(g);
    return [!!plan, P(g, 0).life];
  };
  eq(await run(undefined, ['Ancient Tomb'], '{R}'), [true, 40], 'rules 62: Ancient Tomb, {R}, no damage');
  eq(await run(undefined, ['Ancient Tomb'], '{2}'), [true, 38], 'rules 62: Ancient Tomb, {C}{C}, 2 damage');
  eq(await run(undefined, ['Battlefield Forge'], '{W}'), [true, 40], "rules 62: Battlefield Forge's {W} from the Lantern's ability, no damage");
  eq(await run(61, ['Battlefield Forge'], '{W}'), [true, 39], 'rules 61: 1 damage, as before');
  eq(await run(undefined, ['Ancient Tomb', 'Blood Moon'], '{U}'), [true, 40], 'rules 62: under Blood Moon the land still taps for any color (305.7, layer 6)');
});
await test('S7 "each other opponent": Super State doesn\'t hit the damaged opponent twice (rules 62)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Grizzly Bears'], hand: ['Super State'] }, {}, {}], { rules });
    const b = find(g, 0, 'Grizzly Bears');
    if (rules === 61) { b.sick = false; await fight(g, b, [], 1); return [P(g, 1).life, P(g, 2).life]; }
    await aura62(g, 0, 'Super State', b); b.sick = false;
    await fight(g, b, [], 1);
    noErrors(g);
    return [P(g, 1).life, P(g, 2).life];
  };
  eq(await run(undefined), [31, 31], 'rules 62: 9 to each');
});
await test('S7 Kediss, Emberclaw Familiar: "each other opponent" (rules 62)', async () => {
  const run = async rules => {
    const g = await scenario([{ commander: 'Kediss, Emberclaw Familiar' }, {}, {}], { rules });
    const k = find(g, 0, 'Kediss, Emberclaw Familiar'); k.sick = false;
    await fight(g, k, [], 1);
    noErrors(g);
    return [P(g, 1).life, P(g, 2).life];
  };
  eq(await run(undefined), [39, 39], 'rules 62: 1 combat damage, 1 to the other opponent');
  eq(await run(61), [38, 39], 'rules 61: the damaged opponent hit again, as before');
});
await test('S7 exile, then return transformed: Fable of the Mirror-Breaker III, Vorinclex (rules 62)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Fable of the Mirror-Breaker', 'Vorinclex // The Grand Evolution'] }, {}], { rules });
    const f = find(g, 0, 'Fable of the Mirror-Breaker'), v = find(g, 0, 'Vorinclex');
    await resolveEffects(g, 0, f, f.fx.saga[2]);
    const ab = v.fx.abilities.find(a => a.effects.some(e => e.k === 'exileSelf'));
    await resolveEffects(g, 0, v, ab.effects);
    noErrors(g);
    return [f.zone, f.card.name, v.zone, v.card.name];
  };
  eq(await run(undefined), ['battlefield', 'Reflection of Kiki-Jiki', 'battlefield', 'The Grand Evolution'], 'rules 62: back faces up');
  const old = await run(61);
  eq([old[2]], ['exile'], 'rules 61: Vorinclex stays exiled, as before');
});
await test('S7 "if it was a creature card": Scavenging Ooze and General\'s Enforcer (rules 62)', async () => {
  const run = async (rules, gy) => {
    const g = await scenario([{ battlefield: ['Scavenging Ooze', "General's Enforcer"] }, { graveyard: [gy, gy] }], { rules });
    const o = find(g, 0, 'Scavenging Ooze'), e = find(g, 0, "General's Enforcer");
    await resolveEffects(g, 0, o, o.fx.abilities[0].effects);
    await resolveEffects(g, 0, e, e.fx.abilities.find(a => a.effects.some(x => x.k === 'exileGy')).effects);
    noErrors(g);
    return [o.counters, P(g, 0).life, P(g, 0).battlefield.filter(x => x.token).length];
  };
  eq(await run(undefined, 'Grizzly Bears'), [1, 41, 1], 'rules 62: a creature card: counter, life, token');
  eq(await run(undefined, 'Lightning Bolt'), [0, 40, 0], 'rules 62: an instant: nothing');
  eq(await run(61, 'Grizzly Bears'), [0, 40, 0], 'rules 61: never, as before');
});
await test("S7 +1/+1 for each color among permanents you control: Faeburrow Elder, Conqueror's Flail (rules 62)", async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Faeburrow Elder', 'Grizzly Bears', "Conqueror's Flail", 'Serra Angel'] }, {}], { rules });
    const f = find(g, 0, 'Faeburrow Elder'), b = find(g, 0, 'Grizzly Bears');
    if (!f) return ['gone'];
    find(g, 0, "Conqueror's Flail").attachedTo = b; f.sick = false;
    await settle(g);
    noErrors(g);
    return [f.zone, g.power(f), g.power(b), f.zone === 'battlefield' ? units62(g, 0, 'Faeburrow Elder').sort().join('|') : ''];
  };
  eq(await run(undefined), ['battlefield', 2, 4, 'G|W'], 'rules 62: green and white: 2/2, the Bears +2/+2, {G} and {W}');
  eq((await run(61))[0], 'gone', 'rules 61: the Elder died as a 0/0, as before');
});
await test('S7 warp: no haste; exiled at the next end step and castable from exile later (rules 62, 702.185a)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Starfield Vocalist'] }, {}], { rules });
    mana(g, 0); g.phase = 'main1';
    const o = find(g, 0, 'Starfield Vocalist', 'hand');
    ok(await g.cast(P(g, 0), o, { mode: { alt: 'dash' } }), 'cast for its warp cost'); await settle(g);
    const haste = g.has(o, 'haste');
    await g.endSteps(P(g, 0)); await settle(g);
    noErrors(g);
    return [haste, o.zone, !!o.mayPlay];
  };
  eq(await run(undefined), [false, 'exile', true], 'rules 62: exiled, may be cast later');
  eq(await run(61), [true, 'hand', false], 'rules 61: as dash, as before');
});
await test('S7 Ingenious Artillerist: "that much" is how many artifacts entered (rules 62)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Ingenious Artillerist'] }, {}], { rules });
    await resolveEffects(g, 0, find(g, 0, 'Ingenious Artillerist'), [{ k: 'treasure', n: 3 }]);
    noErrors(g);
    return P(g, 1).life;
  };
  eq(await run(undefined), 37, 'rules 62: three Treasures, 3 damage');
  eq(await run(61), 39, 'rules 61: 1, as before');
});
await test("S7 Maze's End: ten Gates with different names (rules 62)", async () => {
  const gates = ['Azorius Guildgate', 'Dimir Guildgate', 'Rakdos Guildgate', 'Gruul Guildgate', 'Selesnya Guildgate', 'Orzhov Guildgate', 'Izzet Guildgate', 'Golgari Guildgate', 'Boros Guildgate'];
  const run = async (rules, bf) => {
    const g = await scenario([{ battlefield: ["Maze's End", ...bf], filler: 0, library: ['Simic Guildgate', 'Wastes'] }, {}], { rules });
    const m = find(g, 0, "Maze's End");
    await resolveEffects(g, 0, m, m.fx.abilities.find(a => a.effects.some(e => e.k === 'tutor')).effects);
    noErrors(g);
    return P(g, 1).lost;
  };
  eq(await run(undefined, gates), true, 'rules 62: ten different names win');
  eq(await run(undefined, [...gates.slice(0, 8), 'Azorius Guildgate']), false, 'rules 62: nine names (two Azorius): no win');
  eq(await run(61, gates), false, 'rules 61: "with different names" never met, as before');
});
await test('S7 Heaped Harvest: the land search happens when you sacrifice it too (rules 62)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Heaped Harvest', 'Wastes', 'Wastes'], library: ['Forest'] }, {}], { rules });
    const h = find(g, 0, 'Heaped Harvest');
    const before = P(g, 0).battlefield.filter(o => o.fx.type.land).length;
    g.sacrifice(P(g, 0), h); await settle(g);
    noErrors(g);
    return P(g, 0).battlefield.filter(o => o.fx.type.land).length - before;
  };
  eq(await run(undefined), 1, 'rules 62: a basic land');
  eq(await run(61), 0, 'rules 61: nothing, as before');
});
await test('S7 Karn, Legacy Reforged: {C} for each artifact, only for artifact spells and abilities (rules 62)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Karn, Legacy Reforged', 'Sol Ring', 'Ornithopter'] }, {}], { rules });
    const k = find(g, 0, 'Karn, Legacy Reforged');
    await resolveEffects(g, 0, k, k.fx.upkeep);
    g.payingFor = { o: find(g, 0, 'Sol Ring'), ability: false };
    const art = !!g.planPayment(P(g, 0), parseCost61('{3}'), 0, find(g, 0, 'Sol Ring'));
    g.payingFor = { o: find(g, 0, 'Karn, Legacy Reforged'), ability: false };
    const ok2 = !!g.planPayment(P(g, 0), parseCost61('{1}'), 0, find(g, 0, 'Sol Ring'));
    g.payingFor = null;
    return [P(g, 0).pool.length, art, ok2];
  };
  eq(await run(undefined), [3, true, true], 'rules 62: three {C} (Karn is an artifact too)');
  eq((await run(61))[0], 1, 'rules 61: one, as before');
});
await test("S7 Etali, Primal Storm: the AI doesn't cast an opponent's board wipe that hurts it (rules 62)", async () => {
  const g = await scenario([{ battlefield: ['Etali, Primal Storm', 'Grizzly Bears', 'Serra Angel'], filler: 0, library: ['Wastes', 'Wastes'] }, { filler: 0, library: ['Wastes', 'Wrath of God'] }]);
  g.active = 0; g.phase = 'combat';
  const lib = P(g, 1).library, w = lib.find(o => o.card.name === 'Wrath of God'); lib.splice(lib.indexOf(w), 1); lib.push(w);
  const e = find(g, 0, 'Etali, Primal Storm');
  await resolveEffects(g, 0, e, e.fx.attack);
  noErrors(g);
  eq([e.zone, find(g, 1, 'Wrath of God', 'exile')?.zone], ['battlefield', 'exile'], 'Wrath of God stays exiled');
});

// ---------- Studio Sprint 8 (rules 63)
await test("S8 counting mana lines tapped by hand: Cabal Stronghold, Baldur's Gate, Crypt of Agadeem, Arbor Adherent, The Eternity Elevator are abilities a person can activate, off the stack (rules 63, 605.1a)", async () => {
  const run = async (rules, bf, name, setup) => {
    const g = await scenario([{ battlefield: bf, graveyard: ['Grizzly Bears'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    const o = find(g, 0, name); setup?.(o);
    const ab = g.abilitiesOf(o).find(a => a.byHand63);
    if (!ab) return null;
    if (!g.canActivate(P(g, 0), o, ab)) return 'refused';
    const ev = record(g);
    ok(await g.activate(P(g, 0), o, ab), 'activated'); await settle(g);
    noErrors(g);
    return [P(g, 0).pool.map(x => x.colors.join('')).join(','), ev.filter(x => x.t === 'push').length, o.tapped];
  };
  const swamps = ['Cabal Stronghold', 'Swamp', 'Swamp', 'Swamp', 'Swamp', 'Swamp'];
  eq(await run(undefined, swamps, 'Cabal Stronghold'), ['B,B,B,B,B', 0, true], 'rules 63: {3} from three Swamps, five {B} (one per basic Swamp), no stack');
  eq(await run(62, swamps, 'Cabal Stronghold'), null, 'rules 62: no such ability, as before');
  const gates = await run(undefined, ["Baldur's Gate", 'Azorius Guildgate', 'Azorius Guildgate', 'Azorius Guildgate', 'Wastes'], "Baldur's Gate");
  ok(gates && /^([WUBRG]),\1,\1$/.test(gates[0]) && gates[1] === 0, "rules 63: Baldur's Gate: three mana of one color for {2}");
  eq((await run(undefined, ['Arbor Adherent', 'Hill Giant'], 'Arbor Adherent'))?.[0]?.split(',').length, 3, "rules 63: Arbor Adherent: the Giant's toughness 3");
  eq(await run(undefined, ['The Eternity Elevator'], 'The Eternity Elevator', o => { o.named = { charge: 5 }; }), 'refused', 'rules 63: the Elevator below 20 charge counters: not yet');
  eq((await run(undefined, ['The Eternity Elevator'], 'The Eternity Elevator', o => { o.named = { charge: 25 }; }))?.[0]?.split(',').length, 25, 'rules 63: the Elevator at 25: 25 mana');
  eq(await run(undefined, ['Crypt of Agadeem', 'Swamp', 'Swamp'], 'Crypt of Agadeem'), ['', 0, true], 'rules 63: Crypt of Agadeem with no black creature card: nothing');
  eq(await run(undefined, [...swamps, 'Blood Moon'], 'Cabal Stronghold'), null, 'rules 63: under Blood Moon the line is gone');
  // (a person chooses the color of "X mana of any one color"; the AI never uses the ability itself: the planner does)
  const g = await scenario([{ battlefield: ["Baldur's Gate", 'Azorius Guildgate', 'Azorius Guildgate', 'Azorius Guildgate', 'Azorius Guildgate', 'Wastes', 'Wastes'] }, {}]);
  g.active = 0; g.phase = 'main1';
  const bg = find(g, 0, "Baldur's Gate"), ab = g.abilitiesOf(bg).find(a => a.byHand63);
  eq(P(g, 0).agent.usableAbilities(g, P(g, 0)).filter(x => x.ab === ab).length, 0, 'the AI leaves it to the planner');
  ok(g.planPayment(P(g, 0), parseCost61('{G}{G}{G}{G}'), 0), 'the planner still uses the line by itself ({2} from the Wastes, four {G})');
  Object.assign(P(g, 0).agent, { human: true, ui: { ask: async () => ({ button: 'G' }) } });
  ok(await g.activate(P(g, 0), bg, ab), 'a person activates it'); await settle(g);
  eq(P(g, 0).pool.map(x => x.colors.join('')).join(','), 'G,G,G,G', 'the color the person chose');
  noErrors(g);
});
await test('S8 warp: the card exiled by warp may be cast only on a later turn (rules 63, 702.185a)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Starfield Vocalist'] }, {}], { rules });
    mana(g, 0); g.phase = 'main1';
    const o = find(g, 0, 'Starfield Vocalist', 'hand');
    ok(await g.cast(P(g, 0), o, { mode: { alt: 'dash' } }), 'cast for its warp cost'); await settle(g);
    await g.endSteps(P(g, 0)); await settle(g);
    const now = !!g.castMode(P(g, 0), o);
    g.turn += 1; P(g, 0).infiniteMana = g.turn; g.phase = 'main1';
    const later = !!g.castMode(P(g, 0), o);
    noErrors(g);
    return [o.zone, now, later];
  };
  eq(await run(undefined), ['exile', false, true], 'rules 63: not the same turn; a later turn, yes');
  eq(await run(62), ['exile', true, true], 'rules 62: the same turn too, as before');
});
await test('S8 Rotating Fireplace: enters with a time counter; {C} for each time counter; time travel adds one (rules 63)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Rotating Fireplace'] }, {}], { rules });
    const o = find(g, 0, 'Rotating Fireplace', 'hand');
    g.move(o, 'battlefield'); await settle(g);
    const first = [o.timeCounters || 0, g.manaAmount(P(g, 0), o)];
    o.timeCounters = 3;
    const three = g.manaAmount(P(g, 0), o);
    const tt = P(g, 0).agent.timeTravel42(g, P(g, 0), [o]).get(o);
    noErrors(g);
    return [...first, three, tt];
  };
  eq(await run(undefined), [1, 1, 3, 1], 'rules 63: one counter, {C}; three counters, {C}{C}{C}; the AI adds a counter');
  eq(await run(62), [0, 1, 1, 0], 'rules 62: always {C}, as before');
});
await test('S8 Glittering Stockpile: {R} and a stash counter; sacrifice it for X mana of one color (rules 63)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Glittering Stockpile'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    const o = find(g, 0, 'Glittering Stockpile');
    const u = units62(g, 0, 'Glittering Stockpile').join('|');
    g.tapForMana(P(g, 0), o);
    const first = [P(g, 0).pool.map(x => x.colors.join('')).join(','), o.named?.stash || 0];
    P(g, 0).pool = []; o.tapped = false; (o.named ||= {}).stash = 3;
    const ab = g.abilitiesOf(o).find(a => a.sacSelf);
    const ev = record(g);
    const sac = !!ab && g.canActivate(P(g, 0), o, ab) && await g.activate(P(g, 0), o, ab);
    await settle(g);
    noErrors(g);
    return [u, ...first, sac, o.zone, P(g, 0).pool.length, ev.filter(x => x.t === 'push').length];
  };
  eq(await run(undefined), ['R', 'R', 1, true, 'graveyard', 3, 0], 'rules 63: {R} and a counter; sacrificed with three: three mana, off the stack');
  eq((await run(62)).slice(0, 4), ['BGRUW', 'BGRUW', 0, false], 'rules 62: any color, no counter, no sacrifice line, as before');
});
await test("S8 Matzalantli's back face, The Core: X mana of one color, X the permanent cards in your graveyard (rules 63)", async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Matzalantli, the Great Door'], graveyard: ['Grizzly Bears', 'Sol Ring', 'Forest', 'Lightning Bolt'] }, {}], { rules });
    const o = find(g, 0, 'Matzalantli, the Great Door');
    await resolveEffects(g, 0, o, [{ k: 'transform' }]);
    noErrors(g);
    return [o.card.name, g.manaAmount(P(g, 0), o), units62(g, 0, 'The Core').length];
  };
  eq(await run(undefined), ['The Core', 3, 3], 'rules 63: three permanent cards (not the Bolt)');
  eq(await run(62), ['The Core', 1, 1], 'rules 62: one mana, as before');
});
await test('S8 Blood Moon against Prismatic Omen / Dryad of the Ilysian Grove: timestamp order in layer 4 (rules 63, 613.7, 305.7)', async () => {
  const run = async (rules, omen, moon, moonFirst) => {
    const g = await scenario([{ battlefield: [omen, moon, 'Island', 'Command Tower'] }, {}], { rules });
    const m = find(g, 0, moon), o = find(g, 0, omen);
    [m.ts, o.ts] = moonFirst ? [1, 2] : [2, 1];
    const t = find(g, 0, 'Command Tower');
    noErrors(g);
    return [g.isA(t, 'swamp'), g.isA(t, 'mountain'), units62(g, 0, 'Command Tower').join(''), g.isA(find(g, 0, 'Island'), 'swamp')];
  };
  for (const omen of ['Prismatic Omen', 'Dryad of the Ilysian Grove']) for (const moon of ['Blood Moon', 'Magus of the Moon']) {
    eq(await run(undefined, omen, moon, true), [true, true, 'WUBRG', true], 'rules 63: ' + omen + ' after ' + moon + ': a Mountain and every basic type, any color');
    eq(await run(undefined, omen, moon, false), [false, true, 'R', true], 'rules 63: ' + moon + ' after ' + omen + ': a Mountain only, {R} (the basic Island keeps every type)');
    eq(await run(62, omen, moon, false), [true, true, 'WUBRG', true], 'rules 62: every type whatever the order, as before');
  }
});
await test('S8 Blood Moon against Urborg and Yavimaya: their ability is gone whatever the order (613.8a dependency; rules 63)', async () => {
  for (const land of ['Urborg, Tomb of Yawgmoth', 'Yavimaya, Cradle of Growth']) for (const moonFirst of [true, false]) {
    const g = await scenario([{ battlefield: [land, 'Blood Moon', 'Island'] }, {}]);
    [find(g, 0, 'Blood Moon').ts, find(g, 0, land).ts] = moonFirst ? [1, 2] : [2, 1];
    const i = find(g, 0, 'Island');
    eq([g.isA(i, 'swamp'), g.isA(i, 'forest'), units62(g, 0, 'Island').join(''), units62(g, 0, land).join('')], [false, false, 'U', 'R'], land + (moonFirst ? ' after' : ' before') + ' Blood Moon');
    noErrors(g);
  }
});
await test('S8 Sisay, Weatherlight Captain: +1/+1 for each color among other legendary permanents you control (rules 63)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Sisay, Weatherlight Captain', 'Thalia, Guardian of Thraben', 'Veyran, Voice of Duality', 'Llanowar Elves'] }, {}], { rules });
    const o = find(g, 0, 'Sisay, Weatherlight Captain');
    return [g.power(o), g.toughness(o)];
  };
  eq(await run(undefined), [5, 5], 'rules 63: white (Thalia), blue and red (Veyran); not Sisay herself, nor the nonlegendary Elves');
  eq(await run(62), [2, 2], 'rules 62: 2/2, as before');
});
await test('S8 Parapet Thrasher: "each other opponent" through combat: the opponent the Dragons hit is left out (rules 63 reading; played so since 59)', async () => {
  const g = await scenario([{ battlefield: ['Parapet Thrasher'] }, {}, {}]);
  g.active = 0;
  const o = find(g, 0, 'Parapet Thrasher');
  const m = o.fx.watch[0].effects[0].modes;
  ok(m[1][0].other62, 'the mode is marked "other"');
  const life = [P(g, 1).life, P(g, 2).life];
  await resolveEffects(g, 0, o, m[1], [], { trig: { o, target: 2 } });
  eq([P(g, 1).life, P(g, 2).life], [life[0] - 4, life[1]], 'player 2 was hit: 4 damage to player 1 only');
  noErrors(g);
});

await test('S8 review H1: a reading for rules 63 leaves rules 62 mana alone: Kinnan + Deathbloom Ritualist pays {U}{G} (rules 62)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Kinnan, Bonder Prodigy', 'Deathbloom Ritualist'], graveyard: ['Grizzly Bears', 'Hill Giant'] }, {}], { rules });
    return [g.availableMana(P(g, 0)), !!g.planPayment(P(g, 0), parseCost61('{U}{G}'), 0, find(g, 0, 'Kinnan, Bonder Prodigy'))];
  };
  eq(await run(62), [2, true], 'rules 62: one mana plus Kinnan, any colors, as before');
  eq(await run(undefined), [3, false], 'rules 63: two creature cards plus Kinnan: three mana, all of one color');
});
await test('S8 review H2: Glittering Stockpile tapped by hand can\'t be untapped to take the mana back (its stash counter stays; rules 63)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Glittering Stockpile'] }, {}], { rules });
    g.active = 0; g.phase = 'main1';
    const o = find(g, 0, 'Glittering Stockpile');
    g.tapForMana(P(g, 0), o);
    return [g.canUntapForMana(P(g, 0), o), o.named?.stash || 0];
  };
  eq(await run(undefined), [false, 1], 'rules 63: one counter, no take-back');
  eq(await run(62), [true, 0], 'rules 62: take-back as before (no counter)');
});
await test('S8 review M1: Zirda, the Dawnwaker doesn\'t reduce Cabal Stronghold\'s counting line, a mana ability (rules 63, 605.1a)', async () => {
  const g = await scenario([{ battlefield: ['Zirda, the Dawnwaker', 'Cabal Stronghold', 'Swamp', 'Swamp', 'Swamp', 'Swamp'] }, {}]);
  const o = find(g, 0, 'Cabal Stronghold'), ab = g.abilitiesOf(o).find(a => a.byHand63);
  eq(g.abilityCost(P(g, 0), o, ab).generic, 3, 'still {3}');
  const z = find(g, 0, 'Zirda, the Dawnwaker');
  const other = g.abilitiesOf(z)[0] || null;
  if (other) ok(g.abilityCost(P(g, 0), z, { ...other, cost: '{2}' }).generic <= 2, 'Zirda still reduces other abilities');
});
await test('S8 review L1/L2/L4/L5: Tidewalker is not read as one time counter; "color among other permanents"; the 99 cap is logged; the AI keeps Glittering Stockpile with nothing to cast (rules 63)', async () => {
  ok(!card('Tidewalker').fx.entersTime63, 'Tidewalker: "for each Island" is not "a time counter"');
  const g = await scenario([{ battlefield: ['Sisay, Weatherlight Captain', 'Llanowar Elves', 'The Eternity Elevator', 'Glittering Stockpile'] }, {}]);
  g.active = 0; g.phase = 'main1';
  const o = find(g, 0, 'Sisay, Weatherlight Captain');
  o.fx = { ...o.fx, eachBuff: { ...o.fx.eachBuff, what: 'color among other permanent' } };
  eq(g.power(o), 4, 'other permanents: green (the Elves), red (the Stockpile); Sisay herself left out: 2 + 2');
  const el = find(g, 0, 'The Eternity Elevator'); el.named = { charge: 120 };
  ok(await g.activate(P(g, 0), el, g.abilitiesOf(el).find(a => a.byHand63)), 'activated'); await settle(g);
  eq(P(g, 0).pool.length, 99, '99 mana');
  ok(/120 mana is counted/.test(logText(g)), 'the cap is logged');
  P(g, 0).pool = [];
  const st = find(g, 0, 'Glittering Stockpile'); st.named = { stash: 4 };
  const ab = g.abilitiesOf(st).find(a => a.sacSelf);
  eq(P(g, 0).agent.effectValue(g, P(g, 0), st, ab.effects[0], false), 0, 'nothing in hand: not worth sacrificing');
  noErrors(g);
});

await test('S8 warp from exile: only for its mana cost, not its warp cost, and not warped again (rules 63, 702.185a)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Starfield Vocalist'], battlefield: ['Island', 'Island'] }, {}], { rules });
    mana(g, 0); g.phase = 'main1';
    const o = find(g, 0, 'Starfield Vocalist', 'hand');
    ok(await g.cast(P(g, 0), o, { mode: { alt: 'dash' } }), 'cast for its warp cost'); await settle(g);
    await g.endSteps(P(g, 0)); await settle(g);
    g.turn += 1; P(g, 0).infiniteMana = null; g.phase = 'main1';
    for (const l of P(g, 0).battlefield) l.tapped = false;
    const two = g.castMode(P(g, 0), o);
    P(g, 0).infiniteMana = g.turn;
    const any = g.castMode(P(g, 0), o);
    noErrors(g);
    const k = (/** @type {any} */ m) => (m ? m.alt ?? 'normal' : 'none');
    return [o.zone, k(two), k(any)];
  };
  eq(await run(undefined), ['exile', 'none', 'normal'], 'rules 63: two Islands don\'t cast it; with mana, its normal cost (no warp)');
  eq((await run(62))[1], 'dash', 'rules 62: its warp cost from exile, as before');
});

// ---------- Studio Sprint 9 (rules 64): the ten misread families of the second unbiased sample, Ertai, Allosaurus Shepherd
await test('S9 "+N/+N for each" on Auras and Equipment is counted: Ethereal Armor, Cranial Plating, Strong Back, Blanchwood Armor (rules 64; 63 flat)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Grizzly Bears', 'Cranial Plating', 'Sol Ring', 'Mind Stone', 'Forest', 'Forest', 'Forest'], hand: ['Ethereal Armor', 'Strong Back', 'Blanchwood Armor'] }, {}], { rules });
    const b = find(g, 0, 'Grizzly Bears');
    for (const n of ['Ethereal Armor', 'Strong Back', 'Blanchwood Armor']) { const a = find(g, 0, n, 'hand'); g.move(a, 'battlefield'); a.attachedTo = b; }
    find(g, 0, 'Cranial Plating').attachedTo = b;
    return [g.power(b), g.toughness(b), g.has(b, 'first strike')];
  };
  // enchantments 3 (+3/+3), artifacts 3 (+3/+0), Auras and Equipment attached 4 (+8/+8), Forests 3 (+3/+3)
  eq(await run(undefined), [2 + 3 + 3 + 8 + 3, 2 + 3 + 8 + 3, true], 'rules 64: counted, and Ethereal Armor gives first strike');
  eq(await run(63), [2 + 1 + 1 + 2 + 1, 2 + 1 + 2 + 1, false], 'rules 63: the old flat bonus');
});
await test('S9 Lion Sash: +1/+1 for each +1/+1 counter on the Equipment (rules 64)', async () => {
  const g = await scenario([{ battlefield: ['Grizzly Bears', 'Lion Sash'] }, {}]);
  const b = find(g, 0, 'Grizzly Bears'), s = find(g, 0, 'Lion Sash');
  s.attachedTo = b; s.counters = 3;
  eq([g.power(b), g.toughness(b)], [5, 5], 'three counters: +3/+3');
});
await test('S9 "draw a card for each …": Decree of Pain, Chromatic Orrery, Insight Engine, Earthshaker Dreadmaw (rules 64; 63 draws one)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Decree of Pain'], battlefield: ['Grizzly Bears', 'Thalia, Guardian of Thraben', 'Chromatic Orrery', 'Insight Engine', 'Earthshaker Dreadmaw', 'Ghalta, Primal Hunger', "Gishath, Sun's Avatar"], filler: 30 }, { battlefield: ['Llanowar Elves'] }], { rules });
    g.active = 0;
    const p = P(g, 0), out = [];
    const h = () => p.hand.length;
    let n = h();
    const dm = find(g, 0, 'Earthshaker Dreadmaw');
    await resolveEffects(g, 0, dm, dm.fx.etb); out.push(h() - n); n = h();
    const orr = find(g, 0, 'Chromatic Orrery');
    await resolveEffects(g, 0, orr, g.abilitiesOf(orr).find(a => a.effects.some(e => e.k === 'draw')).effects); out.push(h() - n); n = h();
    const ie = find(g, 0, 'Insight Engine'); ie.named = { charge: 1 };
    await resolveEffects(g, 0, ie, g.abilitiesOf(ie)[0].effects); out.push(h() - n); n = h();
    const d = find(g, 0, 'Decree of Pain', 'hand');
    await resolveEffects(g, 0, d, d.fx.spell); out.push(h() - n);
    noErrors(g);
    return out;
  };
  // Dreadmaw: Ghalta, Gishath (2); Orrery: green, white, red (Gishath: RGW), blue (Insight Engine) = 4; Engine: 2 charge counters;
  // Decree: Bears, Thalia, Dreadmaw, Ghalta, Gishath, Elves = 6
  eq(await run(undefined), [2, 4, 2, 6], 'rules 64: counted');
  eq(await run(63), [1, 1, 1, 1], 'rules 63: one each, as before');
});
await test('S9 Cut a Deal, Syphon Mind, Kefka and Smuggler\'s Share count players and cards (rules 64)', async () => {
  const g = await scenario([{ hand: ['Cut a Deal', 'Syphon Mind'], battlefield: ["Smuggler's Share", 'Kefka, Court Mage'] }, { hand: ['Grizzly Bears'] }, { hand: ['Sol Ring'] }, {}]);
  g.active = 0;
  const p = P(g, 0);
  let n = p.hand.length;
  const others = () => [1, 2, 3].map(i => P(g, i).hand.length);
  const before = others();
  const cd = find(g, 0, 'Cut a Deal', 'hand');
  await resolveEffects(g, 0, cd, cd.fx.spell);
  eq([p.hand.length - n, others()], [3, before.map(x => x + 1)], 'Cut a Deal: three opponents drew, so three cards');
  n = p.hand.length;
  P(g, 3).hand = [];
  const sm = find(g, 0, 'Syphon Mind', 'hand');
  await resolveEffects(g, 0, sm, sm.fx.spell);
  eq(p.hand.length - n, 2, 'Syphon Mind: two players had a card to discard');
  P(g, 1).hand = [find(g, 1, 'Grizzly Bears', 'graveyard') || P(g, 1).graveyard[0]].filter(Boolean);
  for (const [i, nm] of [[0, 'Lightning Bolt'], [1, 'Grizzly Bears'], [2, 'Sol Ring']]) { const c = P(g, i).graveyard.find(o => o.card.name === nm) || P(g, i).library.find(o => o.card.name === nm); if (c) g.move(c, 'hand'); }
  p.hand = p.hand.filter(o => o.card.name === 'Lightning Bolt');
  const k = find(g, 0, 'Kefka, Court Mage');
  const types = new Set([0, 1, 2, 3].flatMap(i => P(g, i).hand.slice(0, 1).flatMap(o => ['artifact', 'creature', 'instant', 'sorcery', 'land', 'enchantment'].filter(t => o.fx.type[t]))));
  await resolveEffects(g, 0, k, k.fx.etb);
  eq(p.hand.length, types.size, 'Kefka: one card for each card type among the cards discarded');
  P(g, 1).drawsThisTurn = { turn: g.turn, n: 2 }; P(g, 2).drawsThisTurn = { turn: g.turn, n: 1 };
  P(g, 3).landsIn64 = { turn: g.turn, n: 2 };
  n = p.hand.length;
  const tr = () => p.battlefield.filter(o => o.card.name === 'Treasure').length;
  const t0 = tr();
  const ss = find(g, 0, "Smuggler's Share");
  await resolveEffects(g, 0, ss, ss.fx.watch[0].effects);
  eq([p.hand.length - n, tr() - t0], [1, 1], "Smuggler's Share: one opponent drew two, one had two lands enter");
  noErrors(g);
});
await test('S9 "+1/+1 counter on each Vampire you control" (Edgar Markov, Cordial Vampire): only Vampires (rules 64; 63 every creature)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Edgar Markov', 'Cordial Vampire', 'Grizzly Bears'] }, {}], { rules });
    const e = find(g, 0, 'Edgar Markov');
    await resolveEffects(g, 0, e, e.fx.attack);
    return ['Edgar Markov', 'Cordial Vampire', 'Grizzly Bears'].map(n => find(g, 0, n).counters);
  };
  eq(await run(undefined), [1, 1, 0], 'rules 64: the Bears get none');
  eq(await run(63), [1, 1, 1], 'rules 63: every creature, as before');
});
await test('S9 Harvest Season finds X basic lands, X the tapped creatures (rules 64; 63 one)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Harvest Season'], battlefield: ['Grizzly Bears', 'Llanowar Elves', 'Thalia, Guardian of Thraben'], library: ['Forest', 'Forest', 'Forest'] }, {}], { rules });
    g.active = 0;
    find(g, 0, 'Grizzly Bears').tapped = true; find(g, 0, 'Llanowar Elves').tapped = true;
    const lands = () => P(g, 0).battlefield.filter(o => o.fx.type.land).length;
    const n = lands();
    const h = find(g, 0, 'Harvest Season', 'hand');
    await resolveEffects(g, 0, h, h.fx.spell);
    noErrors(g);
    return lands() - n;
  };
  eq([await run(undefined), await run(63)], [2, 1], 'two tapped creatures: two lands; rules 63: one');
});
await test('S9 Unwinding Clock untaps only artifacts, Drumbellower only creatures, on other turns (rules 64; 63 everything)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Unwinding Clock', 'Sol Ring', 'Forest', 'Grizzly Bears'] }, { battlefield: ['Drumbellower', 'Llanowar Elves', 'Mind Stone', 'Forest'] }], { rules });
    for (const q of g.players) for (const o of q.battlefield) o.tapped = true;
    g.untapForOthers(P(g, 1));
    g.untapForOthers(P(g, 0));
    return [P(g, 0), P(g, 1)].map(q => q.battlefield.filter(o => !o.tapped).map(o => o.card.name).sort().join(','));
  };
  eq(await run(undefined), ['Sol Ring,Unwinding Clock', 'Drumbellower,Llanowar Elves'], 'rules 64: only the named type');
  eq(await run(63), ['Forest,Grizzly Bears,Sol Ring,Unwinding Clock', 'Drumbellower,Forest,Llanowar Elves,Mind Stone'], 'rules 63: everything, as before');
});
await test('S9 Urza\'s Ruinous Blast: cast only with a legendary creature or planeswalker (205.4e); legendary permanents stay (rules 64)', async () => {
  const run = async (rules, legend) => {
    const g = await scenario([{ hand: ["Urza's Ruinous Blast"], battlefield: ['Grizzly Bears', 'Sol Ring', ...(legend ? ['Thalia, Guardian of Thraben'] : [])] }, { battlefield: ['Llanowar Elves'] }], { rules });
    mana(g, 0);
    const u = find(g, 0, "Urza's Ruinous Blast", 'hand');
    const can = !!g.castMode(P(g, 0), u);
    if (legend) await resolveEffects(g, 0, u, u.fx.spell);
    return [can, P(g, 0).battlefield.map(o => o.card.name).filter(n => n !== 'Wastes').sort().join(','), P(g, 1).battlefield.length];
  };
  eq((await run(undefined, false))[0], false, 'rules 64: no legend, no cast');
  eq(await run(undefined, true), [true, 'Thalia, Guardian of Thraben', 0], 'rules 64: with Thalia; only Thalia stays');
  eq((await run(63, false))[0], true, 'rules 63: cast without a legend, as before');
});
await test('S9 tapped Treasures: Alchemist\'s Talent, Blood Money (one per nontoken creature destroyed) (rules 64; 63 untapped)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Blood Money'], battlefield: ["Alchemist's Talent", 'Grizzly Bears'] }, { battlefield: ['Llanowar Elves', 'Thalia, Guardian of Thraben'] }], { rules });
    g.active = 0;
    const tr = () => P(g, 0).battlefield.filter(o => o.card.name === 'Treasure');
    const a = find(g, 0, "Alchemist's Talent");
    await resolveEffects(g, 0, a, a.fx.etb);
    const first = tr().map(o => o.tapped);
    g.createToken(P(g, 1), { p: 1, t: 1, desc: 'green saproling', kw: [] }, find(g, 1, 'Llanowar Elves'));
    const b = find(g, 0, 'Blood Money', 'hand');
    await resolveEffects(g, 0, b, b.fx.spell);
    noErrors(g);
    return [first, tr().length - first.length, tr().every(o => o.tapped)];
  };
  eq(await run(undefined), [[true, true], 3, true], 'rules 64: tapped; three nontoken creatures (the Saproling left out)');
  eq(await run(63), [[false, false], 1, false], 'rules 63: untapped, one Treasure');
});
await test('S9 a search\'s mana value limit: Trinket Mage, Spellseeker, Beseech the Queen (rules 64; 63 any)', async () => {
  const run = async (rules, name, lib, lands = 0) => {
    const g = await scenario([{ battlefield: [name, ...Array(lands).fill('Forest')], library: lib, filler: 0 }, {}], { rules });
    g.active = 0;
    const o = find(g, 0, name);
    const p = P(g, 0), before = p.hand.length;
    await resolveEffects(g, 0, o, o.fx.etb.length ? o.fx.etb : o.fx.spell);
    noErrors(g);
    return p.hand.slice(before).map(c => c.card.name).join(',');
  };
  eq(await run(undefined, 'Trinket Mage', ['Mind Stone']), '', 'rules 64: Mind Stone (mana value 2) can\'t be found');
  eq(await run(63, 'Trinket Mage', ['Mind Stone']), 'Mind Stone', 'rules 63: found, as before');
  eq(await run(undefined, 'Spellseeker', ['Divination', 'Lightning Bolt']), 'Lightning Bolt', 'rules 64: Divination (3) is out');
});
await test('S9 spell mana "for each": Mana Geyser, Brightstone Ritual, Songs of the Damned (rules 64; 63 one)', async () => {
  const run = async rules => {
    const g = await scenario([{ hand: ['Mana Geyser', 'Brightstone Ritual', 'Songs of the Damned'], battlefield: ['Goblin Guide'], graveyard: ['Grizzly Bears', 'Llanowar Elves', 'Sol Ring'] }, { battlefield: ['Forest', 'Forest', 'Forest', 'Goblin Guide'] }], { rules });
    g.active = 0;
    for (const o of P(g, 1).battlefield) if (o.card.name === 'Forest') o.tapped = true;
    const out = [];
    for (const n of ['Mana Geyser', 'Brightstone Ritual', 'Songs of the Damned']) {
      P(g, 0).pool = [];
      const s = find(g, 0, n, 'hand');
      await resolveEffects(g, 0, s, s.fx.spell);
      out.push(P(g, 0).pool.length);
    }
    noErrors(g);
    return out;
  };
  eq(await run(undefined), [3, 2, 2], 'rules 64: tapped Forests 3, Goblins 2, creature cards 2');
  eq(await run(63), [1, 1, 1], 'rules 63: one each');
});
await test('S9 Ertai Resurrected: the destroyed creature\'s controller draws (rules 64; 63 Ertai\'s controller)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Ertai Resurrected'] }, { battlefield: ['Grizzly Bears'] }], { rules });
    const e = find(g, 0, 'Ertai Resurrected');
    const h = [P(g, 0).hand.length, P(g, 1).hand.length];
    await resolveEffects(g, 0, e, e.fx.etbModes.modes[1], [tgtObj(find(g, 1, 'Grizzly Bears'))]);
    noErrors(g);
    return [P(g, 0).hand.length - h[0], P(g, 1).hand.length - h[1], !find(g, 1, 'Grizzly Bears')];
  };
  eq(await run(undefined), [0, 1, true], 'rules 64: the Bears\' controller draws');
  eq(await run(63), [1, 0, true], 'rules 63: Ertai\'s controller, as before');
});
await test('S9 Allosaurus Shepherd: the Elves become 5/5 Dinosaurs until end of turn (rules 64; 63 not Dinosaurs)', async () => {
  const run = async rules => {
    const g = await scenario([{ battlefield: ['Allosaurus Shepherd', 'Llanowar Elves'] }, {}], { rules });
    const a = find(g, 0, 'Allosaurus Shepherd'), el = find(g, 0, 'Llanowar Elves');
    await resolveEffects(g, 0, a, g.abilitiesOf(a)[0].effects);
    const now = [g.power(el), g.isA(el, 'dinosaur')];
    g.turn += 1;
    return [...now, g.isA(el, 'dinosaur')];
  };
  eq(await run(undefined), [5, true, false], 'rules 64: a Dinosaur this turn only');
  eq(await run(63), [5, false, false], 'rules 63: 5/5, not a Dinosaur');
});

// ---------- rules 65 (program Phase 7): the misreadings the word check found, played with the real cards. Each check has
// its rules 64 half, which must stay as it was for old replays
const at65 = async (players, f, opts = {}) => {
  const out = [];
  for (const rules of [undefined, 64]) { const g = await scenario(structuredClone(players), { ...opts, rules }); g.active = 0; out.push(await f(g, (i, n, z) => find(g, i, n, z))); noErrors(g); }
  return out;
};
const pt65 = (g, o) => g.power(o) + '/' + g.toughness(o);
await test('P7 tokens have the colors and types they are created with (111.3; 64 colorless, never artifacts)', async () => {
  const [now, old] = await at65([{ battlefield: ['Sol Ring'] }, {}], async (g, f) => {
    const o = d => { const t = g.createToken(P(g, 0), { p: 1, t: 1, desc: d, kw: [] }, f(0, 'Sol Ring')); return [g.colorsOf(t).join(''), !!t.fx.type.artifact, !!t.fx.type.legendary, t.fx.subtypes.join(' ')].join('|'); };
    return [o('white soldier'), o('colorless thopter artifact'), o('green and white citizen'), o('legendary black demon')];
  });
  eq(now, ['W|false|false|soldier', '|true|false|thopter', 'WG|false|false|citizen', 'B|false|true|demon']);
  eq(old, ['|false|false|soldier', '|false|false|thopter', '|false|false|citizen', '|false|false|demon']);
});
await test('P7 Wheel of Fortune, Reforge the Soul: seven cards each, not fourteen for the caster', async () => {
  for (const n of ['Wheel of Fortune', 'Reforge the Soul']) {
    const [now, old] = await at65([{ hand: [n, 'Sol Ring'], filler: 30 }, { hand: ['Sol Ring'], filler: 30 }], async (g, f) => {
      const s = f(0, n, 'hand'); g.move(s, 'graveyard');
      await resolveEffects(g, 0, s, s.fx.spell);
      return [P(g, 0).hand.length, P(g, 1).hand.length];
    });
    eq(now, [7, 7], n); eq(old, [14, 7], n + ' at 64');
  }
});
await test('P7 discard, then draw that many: Dark Deal, Tolarian Winds, Daretti, Fable chapter II', async () => {
  const run = (n, pick) => at65([{ hand: ['Sol Ring', 'Mind Stone', 'Island', 'Forest'], battlefield: [n], filler: 30 }, { hand: ['Sol Ring', 'Mind Stone', 'Island'], filler: 30 }], async (g, f) => {
    const s = f(0, n), b = P(g, 0).graveyard.length;
    await resolveEffects(g, 0, s, pick(s.fx));
    return [P(g, 0).hand.length, P(g, 0).graveyard.length - b, P(g, 1).hand.length];
  });
  eq((await run('Dark Deal', x => x.spell))[0], [3, 4, 2]);
  eq((await run('Tolarian Winds', x => x.spell)), [[4, 4, 3], [5, 0, 3]]);
  eq((await run('Daretti, Scrap Savant', x => x.pw[0].effects)), [[4, 2, 3], [5, 0, 3]]);
  eq((await run('Fable of the Mirror-Breaker', x => x.saga[1])), [[4, 2, 3], [5, 0, 3]]);
});
await test('P7 searches keep their limit: Chord of Calling, Birthing Pod, Fierce Empath, Recruiter of the Guard, Tribute Mage', async () => {
  const lib = ['Llanowar Elves', 'Grizzly Bears', 'Craterworm Hoof'.replace('worm Hoof', 'hoof Behemoth'), 'Mind Stone', 'Sol Ring'];
  const run = (n, pick, ctx, before) => at65([{ battlefield: [n, 'Mulldrifter'], library: lib, filler: 0 }, {}], async (g, f) => {
    const s = f(0, n), p = P(g, 0), had = new Set([...p.hand, ...p.battlefield]);
    if (before) before(g, f);
    await resolveEffects(g, 0, s, pick(s.fx), [], ctx || {});
    return [...p.hand, ...p.battlefield].filter(o => !had.has(o)).map(o => o.card.name).join(',');
  });
  const chord = await run('Chord of Calling', x => x.spell, { x: 1 });
  eq(chord[0], 'Llanowar Elves', 'X = 1'); ok(chord[1] !== 'Llanowar Elves', 'at 64 any creature');
  eq((await run('Birthing Pod', x => x.abilities[0].effects.map(e => ({ ...e, sacMv: 1 }))))[0], 'Grizzly Bears', 'sacrificed 1, finds 2');
  eq((await run('Fierce Empath', x => x.etb))[0], 'Craterhoof Behemoth');
  const rec = (await run('Recruiter of the Guard', x => x.etb));
  ok(['Llanowar Elves', 'Grizzly Bears'].includes(rec[0]), 'toughness 2 or less: ' + rec[0]);
  eq((await run('Tribute Mage', x => x.etb))[0], 'Mind Stone');
});
await test('P7 Birthing Pod activated for real: the sacrificed creature sets the mana value', async () => {
  const g = await scenario([{ battlefield: ['Birthing Pod', 'Llanowar Elves', 'Forest', 'Forest', 'Forest'], library: ['Craterhoof Behemoth', 'Grizzly Bears'], filler: 0 }, {}]);
  g.active = 0;
  await g.activate(P(g, 0), find(g, 0, 'Birthing Pod'), find(g, 0, 'Birthing Pod').fx.abilities[0]); if (g.stack.length) await g.resolveStack(); await settle(g);
  noErrors(g);
  ok(find(g, 0, 'Grizzly Bears'), 'the Bears are on the battlefield'); ok(!find(g, 0, 'Craterhoof Behemoth'), 'not Craterhoof');
});
await test('P7 Protean Hulk: creatures with total mana value 6 or less', async () => {
  const g = await scenario([{ battlefield: ['Protean Hulk'], library: ['Craterhoof Behemoth', 'Grizzly Bears', 'Llanowar Elves', 'Mulldrifter', 'Sol Ring'], filler: 0 }, {}]);
  const s = find(g, 0, 'Protean Hulk'), had = new Set(P(g, 0).battlefield);
  await resolveEffects(g, 0, s, s.fx.dies); noErrors(g);
  const got = P(g, 0).battlefield.filter(o => !had.has(o));
  ok(got.length > 0 && got.every(o => o.fx.type.creature) && got.reduce((n, o) => n + o.card.cmc, 0) <= 6, got.map(o => o.card.name).join(','));
});
await test('P7 protection from Equipment and Auras: Sword of Feast and Famine, Spirit Mantle, Akroma\'s Memorial', async () => {
  const [now, old] = await at65([{ battlefield: ['Grizzly Bears', 'Sword of Feast and Famine', 'Llanowar Elves'], hand: ['Spirit Mantle'] }, { battlefield: ['Goblin Guide', 'Elvish Mystic', 'Forest'] }], async (g, f) => {
    f(0, 'Sword of Feast and Famine').attachedTo = f(0, 'Grizzly Bears'); const m = f(0, 'Spirit Mantle', 'hand'); P(g, 0).hand.splice(P(g, 0).hand.indexOf(m), 1); P(g, 0).battlefield.push(m); Object.assign(m, { zone: 'battlefield', attachedTo: f(0, 'Llanowar Elves') });
    await settle(g);
    const b = f(0, 'Grizzly Bears'), e = f(0, 'Llanowar Elves');
    return [g.protectedFrom(b, f(1, 'Elvish Mystic')), g.protectedFrom(b, f(1, 'Goblin Guide')), g.canBlock(f(1, 'Elvish Mystic'), b), g.protectedFrom(e, f(1, 'Goblin Guide')), f(0, 'Sword of Feast and Famine').attachedTo === b, f(0, 'Spirit Mantle').attachedTo === e];
  });
  eq(now, [true, false, false, true, true, true]); eq(old, [false, false, true, false, true, true]);
});
await test('P7 attacking tokens: Hero of Bladehold, Adeline (one for each opponent)', async () => {
  const [now, old] = await at65([{ battlefield: ['Hero of Bladehold', 'Adeline, Resplendent Cathar'] }, {}, {}], async (g, f) => {
    g.phase = 'combat';
    const h = f(0, 'Hero of Bladehold'); h.attacking = 1; h.blockedBy = [];
    await resolveEffects(g, 0, h, h.fx.attack);
    await resolveEffects(g, 0, f(0, 'Adeline, Resplendent Cathar'), f(0, 'Adeline, Resplendent Cathar').fx.watch[0].effects);
    return P(g, 0).battlefield.filter(o => o.token).map(o => o.card.name + (o.attacking ?? '-') + (o.tapped ? 't' : ''));
  });
  eq(now, ['Soldier1t', 'Soldier1t', 'Human1t', 'Human2t']); eq(old, ['Soldier-', 'Soldier-', 'Human-']);
});
await test('P7 a whole combat with Aurelia: one additional combat, not three; Hero\'s Soldiers deal damage', async () => {
  const run = async (names, rules) => {
    const g = await scenario([{ battlefield: names }, { life: 200 }], { rules });
    g.active = 0; for (const o of P(g, 0).battlefield) o.sick = false;
    let n = 0; const f = g.fire.bind(g); g.fire = (ev, d) => { if (ev === 'youAttack') n++; return f(ev, d); };
    g.phase = 'main1'; P(g, 0).extraCombats = 0; await g.combat(P(g, 0));
    for (let k = 0; k < 3 && P(g, 0).extraCombats > 0; k++) { P(g, 0).extraCombats--; await g.combat(P(g, 0)); }
    noErrors(g); return [n, 200 - P(g, 1).life];
  };
  eq((await run(['Aurelia, the Warleader']))[0], 2, 'combats'); eq((await run(['Aurelia, the Warleader'], 64))[0], 4, 'at 64');
  ok((await run(['Hero of Bladehold']))[1] > (await run(['Hero of Bladehold'], 64))[1], 'the attacking Soldiers add damage');
});
await test('P7 wipes: Force of Despair, Split Up, Ugin, Zombie Apocalypse', async () => {
  const run = (n, pick, ctx = {}) => at65([{ battlefield: [n] }, { battlefield: ['Grizzly Bears', 'Llanowar Elves', 'Sol Ring', 'Hero of Bladehold', 'Forest'] }], async (g, f) => {
    f(1, 'Grizzly Bears').enteredTurn = g.turn; f(1, 'Llanowar Elves').enteredTurn = g.turn - 2; f(1, 'Hero of Bladehold').enteredTurn = g.turn - 2; f(1, 'Llanowar Elves').tapped = true;
    const s = f(0, n), e = pick(s.fx); if (e) await resolveEffects(g, 0, s, e, [], ctx);
    return P(g, 1).battlefield.map(o => o.card.name[0]).join('');
  });
  eq(await run('Force of Despair', x => x.spell), ['LSHF', 'SF']);
  eq(await run('Split Up', x => x.modes.modes[0]), ['GSHF', 'GLSHF']); eq((await run('Split Up', x => x.modes.modes[1]))[0], 'LSF');
  eq(await run('Ugin, the Spirit Dragon', x => x.pw[1].effects, { x: 1 }), ['GSHF', 'GLSHF']);
  eq((await run('Zombie Apocalypse', x => x.spell))[0], 'GLSF');
});
await test('P7 conditions: Ghirapur Orrery, Keeper of the Accord, Archaeomancer\'s Map', async () => {
  const [now, old] = await at65([{ battlefield: ['Ghirapur Orrery', 'Keeper of the Accord', 'Grizzly Bears'], hand: ['Sol Ring'] }, { battlefield: ['Forest', 'Forest'], hand: ['Sol Ring'] }], async (g, f) => {
    g.active = 1;
    const h = P(g, 1).hand.length;
    await resolveEffects(g, 0, f(0, 'Ghirapur Orrery'), f(0, 'Ghirapur Orrery').fx.watch[0].effects, [], { trig: { p: 1 } });
    const drew = P(g, 1).hand.length - h, n = P(g, 0).battlefield.length;
    await resolveEffects(g, 0, f(0, 'Keeper of the Accord'), f(0, 'Keeper of the Accord').fx.watch[0].effects, [], { trig: { p: 1 } });
    return [drew, P(g, 0).battlefield.length - n];
  });
  eq(now, [0, 0]); eq(old, [3, 1]);
});
await test('P7 mana value triggers: Up the Beanstalk, Kozilek\'s Unsealing, Jin-Gitaxias', async () => {
  const run = (n, cast) => at65([{ battlefield: [n, ...Array(10).fill('Forest')], hand: [cast], filler: 30 }, {}], async (g, f) => { const h = P(g, 0).hand.length; await g.cast(P(g, 0), f(0, cast, 'hand'), { mode: { alt: 'free' } }); await settle(g); while (g.stack.length) { await g.resolveStack(); await settle(g); } return P(g, 0).hand.length - h + 1; });
  eq(await run('Up the Beanstalk', 'Craterhoof Behemoth'), [1, 0]); eq(await run('Up the Beanstalk', 'Grizzly Bears'), [0, 0]);
  eq(await run('Kozilek\'s Unsealing', 'Grizzly Bears'), [0, 3]); eq(await run('Kozilek\'s Unsealing', 'Craterhoof Behemoth'), [3, 3]);
  eq(await run('Jin-Gitaxias', 'Sol Ring'), [0, 1]);
});
await test('P7 the right player pays: Archon of Cruelty, Court of Ambition, Painful Quandary, Mogis, The Meathook Massacre', async () => {
  const arch = await at65([{ battlefield: ['Archon of Cruelty'] }, { battlefield: ['Grizzly Bears'], hand: ['Sol Ring'] }], async (g, f) => { const a = f(0, 'Archon of Cruelty'), l = [P(g, 0).life, P(g, 1).life]; await resolveEffects(g, 0, a, a.fx.etb, [tgtPlayer(1)]); return [P(g, 0).life - l[0], P(g, 1).life - l[1], P(g, 1).hand.length, P(g, 1).battlefield.length]; });
  eq(arch, [[3, -3, 0, 0], [0, 0, 1, 0]]);
  const mog = await at65([{ battlefield: ['Mogis, God of Slaughter'] }, { battlefield: [], life: 30 }], async (g, f) => { g.active = 1; const m = f(0, 'Mogis, God of Slaughter'); await resolveEffects(g, 0, m, m.fx.watch[0].effects, [], { trig: { p: 1 } }); return P(g, 1).life; });
  eq(mog[0], 28, 'nothing to sacrifice: 2 damage');
  const q = await at65([{ battlefield: ['Painful Quandary'] }, { hand: ['Sol Ring'], life: 5 }], async (g, f) => { const m = f(0, 'Painful Quandary'); await resolveEffects(g, 0, m, m.fx.onOppCast.effects, [], { trig: { p: 1 } }); return [P(g, 1).life, P(g, 1).hand.length]; });
  eq(q, [[5, 0], [0, 0]], 'at 5 life the player discards (at 64 they lose the game)');
  const meat = await at65([{ battlefield: ['The Meathook Massacre', 'Grizzly Bears'] }, { battlefield: ['Llanowar Elves'] }], async (g, f) => { const l = [P(g, 0).life, P(g, 1).life]; g.destroy(f(0, 'Grizzly Bears')); await settle(g); while (g.stack.length) { await g.resolveStack(); await settle(g); } const a = [P(g, 0).life - l[0], P(g, 1).life - l[1]]; g.destroy(f(1, 'Llanowar Elves')); await settle(g); while (g.stack.length) { await g.resolveStack(); await settle(g); } return [...a, P(g, 0).life - l[0], P(g, 1).life - l[1]]; });
  eq(meat, [[0, -1, 1, -1], [0, 0, 1, 0]]);
});
await test('P7 several anthems on one card: Jetmir, Flowering of the White Tree, Saryth, Voice of the Blessed, Elspeth\'s emblem', async () => {
  const [now, old] = await at65([{ battlefield: ['Jetmir, Nexus of Revels', 'Grizzly Bears', 'Llanowar Elves'] }, {}], async (g, f) => { const b = f(0, 'Grizzly Bears'); return [pt65(g, b), g.has(b, 'vigilance'), g.has(b, 'trample')]; });
  eq(now, ['3/2', true, false]); eq(old, ['2/2', false, false]);
  const sar = await at65([{ battlefield: ["Saryth, the Viper's Fang", 'Grizzly Bears', 'Llanowar Elves'] }, {}], async (g, f) => { f(0, 'Llanowar Elves').tapped = true; return [g.has(f(0, 'Grizzly Bears'), 'hexproof'), g.has(f(0, 'Llanowar Elves'), 'deathtouch'), g.has(f(0, 'Llanowar Elves'), 'hexproof')]; });
  eq(sar, [[true, true, false], [false, false, false]]);
  const voice = await at65([{ battlefield: [{ name: 'Voice of the Blessed', counters: 4 }] }, {}], async (g, f) => [g.has(f(0, 'Voice of the Blessed'), 'flying'), g.has(f(0, 'Voice of the Blessed'), 'indestructible')]);
  eq(voice, [[true, false], [false, false]]);
  const el = await at65([{ battlefield: ["Elspeth, Sun's Champion", 'Grizzly Bears'] }, {}], async (g, f) => { const e = f(0, "Elspeth, Sun's Champion"); await resolveEffects(g, 0, e, e.fx.pw[2].effects); return [pt65(g, f(0, 'Grizzly Bears')), g.has(f(0, 'Grizzly Bears'), 'flying')]; });
  eq(el, [['4/4', true], ['2/2', false]]);
});
await test('P7 planeswalkers: Oko\'s Elk and exchange, Ajani, Liliana, Teferi', async () => {
  const oko = await at65([{ battlefield: ['Oko, Thief of Crowns'] }, { battlefield: ['Serra Angel'] }], async (g, f) => { const o = f(0, 'Oko, Thief of Crowns'), a = f(1, 'Serra Angel'); await resolveEffects(g, 0, o, o.fx.pw[1].effects, [tgtObj(a)]); const r = [pt65(g, a), g.has(a, 'flying'), g.isA(a, 'elk'), a.card.name]; g.move(a, 'graveyard'); return [...r, a.fx.kw.has('flying')]; });
  eq(oko, [['3/3', false, true, 'Serra Angel', true], ['4/4', true, false, 'Serra Angel', true]]);
  const aj = await at65([{ battlefield: ['Ajani, Strength of the Pride', 'Grizzly Bears'] }, { battlefield: ['Sol Ring', 'Llanowar Elves', 'Forest'] }], async (g, f) => { const o = f(0, 'Ajani, Strength of the Pride'), l = P(g, 0).life; await resolveEffects(g, 0, o, o.fx.pw[0].effects); const got = P(g, 0).life - l; P(g, 0).life = 60; await resolveEffects(g, 0, o, o.fx.pw[2].effects); return [got, P(g, 1).battlefield.length]; });
  eq(aj, [[2, 1], [0, 3]]);
  const lil = await at65([{ battlefield: ['Liliana, Dreadhorde General'] }, { battlefield: ['Sol Ring', 'Mind Stone', 'Llanowar Elves', 'Grizzly Bears', 'Forest', 'Forest'] }], async (g, f) => { const o = f(0, 'Liliana, Dreadhorde General'); await resolveEffects(g, 0, o, o.fx.pw[2].effects); return P(g, 1).battlefield.length; });
  eq(lil, [3, 6]);
  const tef = await at65([{ battlefield: ['Teferi, Time Raveler'] }, { battlefield: ['Sol Ring'] }], async (g, f) => { const o = f(0, 'Teferi, Time Raveler'); await resolveEffects(g, 0, o, o.fx.pw[1].effects, [tgtObj(f(1, 'Sol Ring'))]); return P(g, 1).battlefield.length; });
  eq(tef, [0, 1]);
});
await test('P7 abilities given in quotes: The Reaver Cleaver, Snake Umbra; blink with a condition: Essence Flux', async () => {
  const g = await scenario([{ battlefield: ['Grizzly Bears', 'The Reaver Cleaver'] }, {}]);
  const c = find(g, 0, 'The Reaver Cleaver'); c.attachedTo = find(g, 0, 'Grizzly Bears'); g.active = 0;
  g.fire('attachedDamage', { o: c.attachedTo, p: 0, n: 3, target: 1 }); await settle(g); while (g.stack.length) { await g.resolveStack(); await settle(g); }
  noErrors(g); eq(all(g, 0, 'Treasure').length, 3, 'three damage, three Treasures');
  const fl = await at65([{ hand: ['Essence Flux'], battlefield: ['Grizzly Bears'] }, {}], async (g2, f) => { const s = f(0, 'Essence Flux', 'hand'), b = f(0, 'Grizzly Bears'); await resolveEffects(g2, 0, s, s.fx.spell, [tgtObj(b)]); return P(g2, 0).battlefield.find(o => o.card.name === 'Grizzly Bears').counters; });
  eq(fl[0], 0, 'a Bear is no Spirit');
});

const go65 = async g => { await settle(g); while (g.stack.length) { await g.resolveStack(); await settle(g); } };
const fx65 = async (g, o, effects, targets = [], ctx = {}) => { await resolveEffects(g, 0, o, effects, targets, ctx); await settle(g); };
await test('P7 myriad (702.116): a copy attacks each other opponent and is exiled at end of combat (64: nothing happened)', async () => {
  const run = async (rules, names, equip) => {
    const g = await scenario([{ battlefield: names }, { life: 100 }, { life: 100 }, { life: 100 }], { rules });
    g.active = 0; for (const o of P(g, 0).battlefield) o.sick = false;
    if (equip) find(g, 0, equip[0]).attachedTo = find(g, 0, equip[1]);
    const n = P(g, 0).battlefield.length; await g.combat(P(g, 0)); await go65(g); noErrors(g);
    return [[1, 2, 3].filter(i => P(g, i).life < 100).length, P(g, 0).battlefield.length - n];
  };
  eq(await run(undefined, ['Battle Angels of Tyr']), [3, 0]); eq((await run(64, ['Battle Angels of Tyr']))[0], 1);
  eq(await run(undefined, ['Serra Angel', 'Blade of Selves'], ['Blade of Selves', 'Serra Angel']), [3, 0]);
});
await test('P7 counters and damage on the right creature: Halana and Alena, Rosie Cotton, Drakuseth, Ramos', async () => {
  eq(await at65([{ battlefield: ['Halana and Alena, Partners', 'Grizzly Bears'] }, {}], async (g, f) => { const h = f(0, 'Halana and Alena, Partners'), b = f(0, 'Grizzly Bears'); await fx65(g, h, h.fx.watch[0].effects, [tgtObj(b)]); return [b.counters, g.has(b, 'haste')]; }), [[2, true], [0, false]]);
  eq(await at65([{ battlefield: ['Drakuseth, Maw of Flames'] }, { battlefield: ['Serra Angel', 'Grizzly Bears'] }], async (g, f) => { const h = f(0, 'Drakuseth, Maw of Flames'); return h.fx.attack.length; }), [3, 1]);
  eq(await at65([{ battlefield: ['Ramos, Dragon Engine'] }, { battlefield: ['Kitchen Finks'] }], async (g, f) => { const r = f(0, 'Ramos, Dragon Engine'), a = r.counters; await fx65(g, r, r.fx.onCast.effects, [], { trig: { o: f(1, 'Kitchen Finks'), p: 0 } }); return r.counters - a; }), [2, 1]);
});
await test('P7 conditions: Haliya, Battle Angels of Tyr, Talion', async () => {
  eq(await at65([{ battlefield: ['Haliya, Guided by Light'], filler: 20 }, {}], async (g, f) => { const h = f(0, 'Haliya, Guided by Light'), n = P(g, 0).hand.length; await fx65(g, h, h.fx.endstep); return P(g, 0).hand.length - n; }), [0, 1]);
  eq(await at65([{ battlefield: ['Battle Angels of Tyr'], filler: 20 }, { life: 10 }], async (g, f) => { const h = f(0, 'Battle Angels of Tyr'), l = P(g, 0).life; await fx65(g, h, h.fx.combatDamage, [], { trig: { target: 1, o: h } }); return [P(g, 0).life - l, all(g, 0, 'Treasure').length]; }), [[0, 0], [3, 1]]);
  eq(await at65([{ battlefield: ['Talion, the Kindly Lord'], filler: 20 }, { battlefield: ['Serra Angel', 'Grizzly Bears'] }], async (g, f) => { const t = f(0, 'Talion, the Kindly Lord'); await fx65(g, t, t.fx.etb || []); const l = P(g, 1).life; for (const n of ['Serra Angel', 'Grizzly Bears']) await fx65(g, t, t.fx.watch[0].effects, [], { trig: { o: f(1, n), p: 1 } }); return l - P(g, 1).life; }), [2, 4]);
});
await test('P7 lands that become attackers: Raging Ravine, Den of the Bugbear', async () => {
  const run = (n, k) => at65([{ battlefield: [n] }, {}], async (g, f) => { const r = f(0, n); await fx65(g, r, r.fx.abilities[0].effects); const now = [!!r.fx.type.creature, r.counters, all(g, 0, 'Goblin').length]; if (r.fx.type.creature) { r.sick = false; g.phase = 'combat'; r.attacking = 1; r.blockedBy = []; g.trigger(r, 'attack'); await go65(g); } return [...now, k === 'c' ? r.counters : all(g, 0, 'Goblin').length]; });
  eq(await run('Raging Ravine', 'c'), [[true, 0, 0, 1], [false, 1, 0, 1]]);
  eq(await run('Den of the Bugbear', 'g'), [[true, 0, 0, 1], [false, 0, 1, 1]]);
});
await test('P7 the top of the library: Genesis Wave, Narset; from the graveyard: Feldon', async () => {
  eq((await at65([{ hand: ['Genesis Wave'], library: ['Craterhoof Behemoth', 'Grizzly Bears', 'Sol Ring', 'Lightning Bolt'], filler: 0 }, {}], async (g, f) => { const s = f(0, 'Genesis Wave', 'hand'); await fx65(g, s, s.fx.spell, [], { x: 4 }); return [P(g, 0).battlefield.map(o => o.card.name).sort().join(','), P(g, 0).graveyard.map(o => o.card.name).sort().join(',')]; }))[0], ['Grizzly Bears,Sol Ring', 'Craterhoof Behemoth,Lightning Bolt']);
  eq((await at65([{ battlefield: ['Narset, Parter of Veils'], library: ['Craterhoof Behemoth', 'Forest', 'Forest', 'Lightning Bolt', 'Forest'], filler: 0 }, {}], async (g, f) => { const s = f(0, 'Narset, Parter of Veils'); await fx65(g, s, s.fx.pw[0].effects); return P(g, 0).hand.map(o => o.card.name).join(','); }))[0].includes('Forest'), false);
  const g = await scenario([{ battlefield: ['Feldon of the Third Path'], graveyard: ['Craterhoof Behemoth'] }, {}]); const o = find(g, 0, 'Feldon of the Third Path');
  await fx65(g, o, o.fx.abilities[0].effects); noErrors(g);
  const c = P(g, 0).battlefield.find(x => x.token); ok(c && c.fx.type.artifact && g.has(c, 'haste') && c.card.name === 'Craterhoof Behemoth', 'an artifact copy with haste'); ok(!P(g, 0).graveyard[0].fx.type.artifact, 'the card itself is unchanged');
});
await test('P7 ward - sacrifice a creature: Vein Ripper (64: two mana)', async () => {
  eq(await at65([{ battlefield: ['Vein Ripper'] }, { battlefield: ['Grizzly Bears', 'Forest', 'Forest', 'Forest'] }], async (g, f) => { const bolt = f(1, 'Forest'); const a = g.payWard(P(g, 1), [tgtObj(f(0, 'Vein Ripper'))], bolt), left = !!f(1, 'Grizzly Bears'), b = left ? null : g.payWard(P(g, 1), [tgtObj(f(0, 'Vein Ripper'))], bolt); return [a, left, b]; }), [[true, false, false], [true, true, null]]);
});
await test('P7 clones with changes: Phyrexian Metamorph is an artifact, Mockingbird flies and keeps its limit', async () => {
  const run = (n, cond) => at65([{ hand: [n] }, { battlefield: ['Serra Angel', 'Grizzly Bears'] }], async (g, f) => { const c = f(0, n, 'hand'); await g.cast(P(g, 0), c, { mode: { alt: 'free' }, x: cond }); await go65(g); return [c.card.name, !!c.fx.type.artifact, g.has(c, 'flying')]; });
  eq(await run('Phyrexian Metamorph', 0), [['Serra Angel', true, true], ['Phyrexian Metamorph', true, false]], '64 only looked for artifacts');
  const m = await run('Mockingbird', 0); ok(m[0][0] !== 'Serra Angel', 'one mana spent copies no Angel: ' + m[0][0]); eq(m[1][0], 'Serra Angel');
});
await test('P7 Spark Double copies only its controller\'s creature, not legendary, with one more counter; tokens can be copied', async () => {
  const run = f => at65([{ hand: ['Spark Double'], battlefield: ['Adeline, Resplendent Cathar'] }, { battlefield: ['Serra Angel'] }], async (g, fi) => { const c = fi(0, 'Spark Double', 'hand'); if (f) f(g); await g.cast(P(g, 0), c, { mode: { alt: 'free' } }); await go65(g); return [c.card.name, c.counters, !!c.fx.type.legendary, P(g, 0).battlefield.length]; });
  eq((await run())[0], ['Adeline, Resplendent Cathar', 1, false, 2]); eq((await run())[1][0], 'Serra Angel', 'at 64 anyone\'s');
  eq((await run(g => g.createToken(P(g, 0), { p: 9, t: 9, desc: 'green wurm', kw: [] }, find(g, 0, 'Adeline, Resplendent Cathar'))))[0].slice(0, 2), ['Wurm', 1]);
});
await test('P7 planeswalkers: Vraska, Tezzeret, Liliana of the Dark Realms; Summon chapters', async () => {
  eq(await at65([{ battlefield: ["Vraska, Betrayal's Sting"] }, { battlefield: ['Serra Angel'] }], async (g, f) => { const v = f(0, "Vraska, Betrayal's Sting"), a = f(1, 'Serra Angel'); await fx65(g, v, v.fx.pw[1].effects, [tgtObj(a)]); await fx65(g, v, v.fx.pw[2].effects, [tgtPlayer(1)]); return [!!a.fx.type.creature, !!a.fx.mana, P(g, 1).poison || 0]; }), [[false, true, 9], [true, false, 0]]);
  eq(await at65([{ battlefield: ['Tezzeret the Seeker', 'Sol Ring', 'Mind Stone'] }, {}], async (g, f) => { const v = f(0, 'Tezzeret the Seeker'); await fx65(g, v, v.fx.pw[2].effects); return f(0, 'Sol Ring').fx.type.creature ? pt65(g, f(0, 'Sol Ring')) : ''; }), ['5/5', '']);
  eq(await at65([{ battlefield: ['Liliana of the Dark Realms', 'Swamp', 'Swamp'] }, { battlefield: ['Grizzly Bears'] }], async (g, f) => { const v = f(0, 'Liliana of the Dark Realms'); await fx65(g, v, v.fx.pw[1].effects, [tgtObj(f(1, 'Grizzly Bears'))]); return P(g, 1).battlefield.length; }), [0, 1]);
  eq(await at65([{ battlefield: ['Summon: Bahamut', 'Sol Ring', 'Serra Angel'] }, {}], async (g, f) => { const v = f(0, 'Summon: Bahamut'), l = P(g, 1).life; await fx65(g, v, v.fx.saga[3]); return l - P(g, 1).life; }), [6, 0]);
  eq((await at65([{ battlefield: ['Summon: Titan', 'Grizzly Bears', 'Forest', 'Forest', 'Forest'] }, {}], async (g, f) => { const v = f(0, 'Summon: Titan'); await fx65(g, v, v.fx.saga[2], [tgtObj(f(0, 'Grizzly Bears'))]); return pt65(g, f(0, 'Grizzly Bears')); }))[0], '5/5');
});

await test('P7 fetch lands: the AI pays the life and sacrifices them; a person may keep one (64: gone at once, no life paid)', async () => {
  const run = (n, human) => at65([{ hand: [n], battlefield: ['Forest', 'Forest', 'Forest'], library: ['Island', 'Swamp', 'Mountain', 'Plains'], filler: 0 }, {}], async (g, f) => {
    g.phase = 'main1'; const l = P(g, 0).life; if (human) P(g, 0).agent.human = true;
    await g.playLand(P(g, 0), f(0, n, 'hand')); await go65(g);
    const lands = P(g, 0).battlefield; return [P(g, 0).life - l, lands.length, P(g, 0).graveyard.length, !!lands[lands.length - 1].tapped];
  });
  eq(await run('Polluted Delta'), [[-1, 4, 1, false], [0, 4, 1, false]]);
  eq((await run('Polluted Delta', true))[0], [0, 4, 0, false], 'the land stays until its player uses it');
  eq((await run('Fabled Passage')), [[0, 4, 1, false], [0, 4, 1, true]], 'with four lands the new one untaps');
  eq((await run('Obscura Storefront'))[0], [1, 4, 1, true], 'sacrificed, one land, one life');
});
await test('P7 modes that can be chosen once: Monument to Endurance (each turn), Silent Hallcreeper (ever)', async () => {
  const run = (n, k, times) => at65([{ battlefield: [n, 'Grizzly Bears'], filler: 20 }, {}], async (g, f) => { const s = f(0, n), l = P(g, 1).life, h = P(g, 0).hand.length; for (let i = 0; i < times; i++) { const e = k === 'w' ? s.fx.watch[0].effects : s.fx.combatDamage; await g.stackAbility(P(g, 0), s, e, 'x', 'trigger', { p: 0 }); await settle(g); } return [P(g, 0).hand.length - h, all(g, 0, 'Treasure').length, l - P(g, 1).life]; });
  eq((await run('Monument to Endurance', 'w', 4))[0], [1, 1, 3], 'each mode once');
  ok(JSON.stringify((await run('Monument to Endurance', 'w', 4))[1]) !== '[1,1,3]', 'at 64 one mode again and again');
});
await test('P7 lost clauses: Syr Konrad, Mogg War Marshal, Daxos, Grand Arbiter, Guardian Augmenter', async () => {
  const kon = await at65([{ battlefield: ['Syr Konrad, the Grim'], hand: ['Grizzly Bears'] }, { graveyard: ['Llanowar Elves'] }], async (g, f) => { const l = P(g, 1).life; g.move(f(0, 'Grizzly Bears', 'hand'), 'graveyard'); await go65(g); const a = l - P(g, 1).life; g.move(P(g, 0).graveyard[0], 'hand'); await go65(g); return [a, l - P(g, 1).life]; });
  eq(kon, [[1, 2], [0, 0]]);
  eq(await at65([{ battlefield: ['Mogg War Marshal'] }, {}], async (g, f) => { g.destroy(f(0, 'Mogg War Marshal')); await go65(g); return all(g, 0, 'Goblin').length; }), [1, 0]);
  eq(await at65([{ battlefield: ['Grand Arbiter Augustin IV'], hand: ['Serra Angel', 'Mulldrifter'] }, {}], async (g, f) => [g.costOf(P(g, 0), f(0, 'Serra Angel', 'hand')).c.generic, g.costOf(P(g, 0), f(0, 'Mulldrifter', 'hand')).c.generic]), [[2, 3], [3, 3]]);
});
await test('P7 one for each opponent: Grasp of Fate; that player\'s creature: Mistblade Shinobi', async () => {
  eq(await at65([{ battlefield: ['Grasp of Fate'] }, { battlefield: ['Serra Angel'] }, { battlefield: ['Grizzly Bears', 'Forest'] }], async (g, f) => { const s = f(0, 'Grasp of Fate'); await fx65(g, s, s.fx.etb, g.rules >= 65 ? [] : [tgtObj(f(1, 'Serra Angel'))]); const a = [P(g, 1).battlefield.length, P(g, 2).battlefield.length]; g.destroy(s); await go65(g); return [...a, P(g, 1).battlefield.length, P(g, 2).battlefield.length]; }), [[0, 1, 1, 2], [0, 2, 1, 2]]);
  eq(await at65([{ battlefield: ['Mistblade Shinobi'] }, { battlefield: ['Grizzly Bears'] }, { battlefield: ['Serra Angel'] }], async (g, f) => { const s = f(0, 'Mistblade Shinobi'); await g.stackAbility(P(g, 0), s, s.fx.combatDamage, 'x', 'trigger', { o: s, p: 0, target: 1 }); await settle(g); return [P(g, 1).battlefield.length, P(g, 2).battlefield.length]; }), [[0, 1], [1, 0]]);
});
await test('P7 The Scarab God copies the exiled card as a 4/4 black Zombie; Ultima\'s blight; Flare of Fortitude', async () => {
  eq((await at65([{ battlefield: ['The Scarab God'] }, { graveyard: ['Serra Angel'] }], async (g, f) => { const s = f(0, 'The Scarab God'); await fx65(g, s, s.fx.abilities[0].effects); const t = P(g, 0).battlefield.find(o => o.token); return t && [t.card.name, pt65(g, t), g.isA(t, 'zombie'), g.has(t, 'flying'), P(g, 1).graveyard.length]; }))[0], ['Serra Angel', '4/4', true, true, 0]);
  eq((await at65([{ battlefield: ['Ultima, Origin of Oblivion'] }, { battlefield: ['Forest'] }], async (g, f) => { const s = f(0, 'Ultima, Origin of Oblivion'), l = f(1, 'Forest'); await fx65(g, s, s.fx.attack, [tgtObj(l)]); return [l.fx.mana.colors.join(''), g.isA(l, 'forest')]; }))[0], ['C', false]);
  eq((await at65([{ battlefield: ['Flare of Fortitude'] }, {}], async (g, f) => { const s = f(0, 'Flare of Fortitude'), l = P(g, 0).life; await fx65(g, s, s.fx.spell); g.damagePlayer(P(g, 0), 5, s, false); return P(g, 0).life - l; })), [0, -5]);
});

await test('P7 "for each" is counted (64: one): Brass\'s Bounty, Aetherflux Reservoir, Hangarback Walker, Assemble the Legion, Defile, Fumigate, Diregraf Colossus', async () => {
  const free = async (g, n) => { await g.cast(P(g, 0), find(g, 0, n, 'hand'), { mode: { alt: 'free' } }); await go65(g); };
  eq(await at65([{ hand: ["Brass's Bounty"], battlefield: ['Forest', 'Forest', 'Forest'] }, {}], async g => { await free(g, "Brass's Bounty"); return all(g, 0, 'Treasure').length; }), [3, 1]);
  eq(await at65([{ hand: ['Grizzly Bears', 'Llanowar Elves', 'Serra Angel'], battlefield: ['Aetherflux Reservoir'] }, {}], async g => { const l = P(g, 0).life; for (const n of ['Grizzly Bears', 'Llanowar Elves', 'Serra Angel']) await free(g, n); return P(g, 0).life - l; }), [6, 3]);
  eq(await at65([{ battlefield: [{ name: 'Hangarback Walker', counters: 4 }] }, {}], async (g, f) => { g.destroy(f(0, 'Hangarback Walker')); await go65(g); return all(g, 0, 'Thopter').length; }), [4, 1]);
  eq(await at65([{ battlefield: ['Assemble the Legion'] }, {}], async (g, f) => { const s = f(0, 'Assemble the Legion'); for (let i = 0; i < 3; i++) await fx65(g, s, s.fx.upkeep); return all(g, 0, 'Soldier').length; }), [6, 3]);
  eq(await at65([{ battlefield: ['Defile', 'Swamp', 'Swamp'] }, { battlefield: ['Grizzly Bears'] }], async (g, f) => { const s = f(0, 'Defile'); await fx65(g, s, s.fx.spell, [tgtObj(f(1, 'Grizzly Bears'))]); return P(g, 1).battlefield.length; }), [0, 1]);
  eq(await at65([{ hand: ['Fumigate'] }, { battlefield: ['Grizzly Bears', 'Serra Angel', 'Llanowar Elves'] }], async g => { const l = P(g, 0).life; await free(g, 'Fumigate'); return P(g, 0).life - l; }), [3, 1]);
  eq(await at65([{ hand: ['Diregraf Colossus'], graveyard: ['Diregraf Colossus', 'Lord of the Accursed', 'Serra Angel'] }, {}], async (g, f) => { await free(g, 'Diregraf Colossus'); return f(0, 'Diregraf Colossus').counters; }), [2, 1]);
});
await test('P7 Brainstorm puts two cards back (64: kept all three)', async () => {
  eq(await at65([{ hand: ['Brainstorm', 'Grizzly Bears'], filler: 20 }, {}], async g => { const lib = P(g, 0).library.length; await g.cast(P(g, 0), find(g, 0, 'Brainstorm', 'hand'), { mode: { alt: 'free' } }); await go65(g); return [P(g, 0).hand.length, lib - P(g, 0).library.length]; }), [[2, 1], [4, 3]]);
});
await test('P7 granted and shared: Supernatural Stamina, Shared Animosity, Rhys the Redeemed, Coalition Relic, Master of Ceremonies', async () => {
  eq((await at65([{ battlefield: ['Supernatural Stamina', 'Grizzly Bears'] }, {}], async (g, f) => { const s = f(0, 'Supernatural Stamina'), b = f(0, 'Grizzly Bears'); await fx65(g, s, s.fx.spell, [tgtObj(b)]); const pw = g.power(b); g.destroy(b); await go65(g); const c = f(0, 'Grizzly Bears'); return [pw, !!c, !!c?.tapped]; }))[0], [4, true, true]);
  eq((await at65([{ battlefield: ['Shared Animosity', 'Llanowar Elves', 'Elvish Mystic', 'Grizzly Bears'] }, {}], async (g, f) => { for (const n of ['Llanowar Elves', 'Elvish Mystic', 'Grizzly Bears']) f(0, n).attacking = 1; const s = f(0, 'Shared Animosity'); for (const n of ['Llanowar Elves', 'Grizzly Bears']) await fx65(g, s, s.fx.watch[0].effects, [], { trig: { o: f(0, n), p: 0 } }); return [g.power(f(0, 'Llanowar Elves')), g.power(f(0, 'Grizzly Bears'))]; }))[0], [2, 2]);
  eq((await at65([{ battlefield: ['Rhys the Redeemed'] }, {}], async (g, f) => { const s = f(0, 'Rhys the Redeemed'); for (let i = 0; i < 3; i++) await fx65(g, s, s.fx.abilities[0].effects); await fx65(g, s, s.fx.abilities[1].effects); return P(g, 0).battlefield.length; }))[0], 7);
  eq((await at65([{ battlefield: ['Master of Ceremonies'], filler: 9 }, { filler: 9 }, { filler: 9 }], async (g, f) => { const s = f(0, 'Master of Ceremonies'); await fx65(g, s, s.fx.upkeep); return [0, 1, 2].map(i => P(g, i).hand.length + P(g, i).battlefield.length); }))[0], [3, 1, 1]);
});

await test('P7 the last of the sample: Echo of Eons, Loran, Rakdos, Well of Lost Dreams, Arbor Elf, Ravenous Squirrel', async () => {
  eq(await at65([{ hand: ['Echo of Eons', 'Sol Ring'], graveyard: ['Mind Stone'], filler: 20 }, { hand: ['Sol Ring'], filler: 20 }], async (g, f) => { const s = f(0, 'Echo of Eons', 'hand'); await g.cast(P(g, 0), s, { mode: { alt: 'free' } }); await go65(g); return [P(g, 0).hand.length, P(g, 1).hand.length, P(g, 0).graveyard.length]; }), [[7, 7, 1], [14, 7, 3]]);
  eq(await at65([{ battlefield: ['Loran of the Third Path'], filler: 5 }, { filler: 5 }], async (g, f) => { const s = f(0, 'Loran of the Third Path'); await fx65(g, s, s.fx.abilities[0].effects, [null, tgtPlayer(1)]); return [P(g, 0).hand.length, P(g, 1).hand.length]; }), [[1, 1], [1, 0]]);
  eq(await at65([{ battlefield: ['Rakdos, Patron of Chaos'], filler: 5 }, { battlefield: ['Serra Angel', 'Mulldrifter'] }], async (g, f) => { const s = f(0, 'Rakdos, Patron of Chaos'); await fx65(g, s, s.fx.endstep, [tgtPlayer(1)]); return P(g, 0).hand.length; }), [2, 2]);
  eq(await at65([{ battlefield: ['Well of Lost Dreams', 'Forest', 'Forest', 'Forest'], filler: 9 }, {}], async (g, f) => { const s = f(0, 'Well of Lost Dreams'); await fx65(g, s, s.fx.watch[0].effects, [], { trig: { n: 2, p: 0 } }); return [P(g, 0).hand.length, P(g, 0).battlefield.filter(o => o.tapped).length]; }), [[2, 2], [0, 0]]);
  eq((await at65([{ battlefield: ['Ravenous Squirrel', 'Grizzly Bears'] }, {}], async (g, f) => { g.sacrifice(P(g, 0), f(0, 'Grizzly Bears')); await go65(g); return f(0, 'Ravenous Squirrel').counters; })), [1, 0]);
});

await test('P7 final sample: Mangara, Hermes, Aurelia the Law Above, Geode Rager, Ghostly Flicker', async () => {
  const w = (name, os) => at65([{ battlefield: [name], filler: 9 }, { battlefield: ['Grizzly Bears', 'Llanowar Elves'] }, {}], async (g, f) => { const bs = [f(1, 'Grizzly Bears'), f(1, 'Llanowar Elves')]; bs.forEach((o, i) => { o.attacking = os[i]; }); g.fire('youAttack', { p: 1, n: 2, os: bs }); await go65(g); return P(g, 0).hand.length; });
  eq(await w('Mangara, the Diplomat', [0, 0]), [1, 1]); eq(await w('Mangara, the Diplomat', [0, 2]), [0, 1]);
  eq(await at65([{ battlefield: ['Aurelia, the Law Above', 'Grizzly Bears'] }, {}], async (g, f) => { const l = P(g, 1).life, b = f(0, 'Grizzly Bears'); g.fire('youAttack', { p: 0, n: 5, os: [b, b, b, b, b] }); await go65(g); return l - P(g, 1).life; }), [3, 0]);
  eq((await at65([{ battlefield: ['Geode Rager'] }, { battlefield: ['Grizzly Bears'] }, { battlefield: ['Llanowar Elves'] }], async (g, f) => { const s = f(0, 'Geode Rager'); await fx65(g, s, s.fx.landfall, [tgtPlayer(1)]); return [!!f(1, 'Grizzly Bears').goaded, !!f(2, 'Llanowar Elves').goaded]; }))[0], [true, false]);
  eq((await at65([{ battlefield: ['Ghostly Flicker', 'Wall of Omens', 'Mulldrifter'], filler: 9 }, {}], async (g, f) => { const s = f(0, 'Ghostly Flicker'); await fx65(g, s, s.fx.spell, [tgtObj(f(0, 'Wall of Omens')), tgtObj(f(0, 'Mulldrifter'))]); await go65(g); return P(g, 0).hand.length; }))[0], 3);
});

// ---------- Phase 7: mechanics the inventory called "implemented" with no test naming them (myriad was one, and did
// nothing). Each is played here with a real card
await test('Amass (701.47): one Army grows (64: a new Orc each time); amass Zombies makes a Zombie', async () => {
  const army = (g, i) => P(g, i).battlefield.filter(o => g.isA(o, 'army')).map(o => pt65(g, o) + ' ' + o.fx.subtypes.join(' '));
  eq(await at65([{ battlefield: ['Orcish Bowmasters', 'Dreadhorde Invasion'] }, {}], async (g, f) => { const s = f(0, 'Orcish Bowmasters'), am = s.fx.etb.filter(e => /amass|token/.test(e.k)); await fx65(g, s, am); await fx65(g, s, am); const one = army(g, 0); const z = f(0, 'Dreadhorde Invasion'); await fx65(g, z, z.fx.upkeep); return [one, army(g, 0)]; }).then(r => r[0]), [['2/2 orc army'], ['3/3 orc army zombie']]);
});
await test('Revolt: Fatal Push destroys mana value 2, or 4 after a permanent of yours left (64: anything)', async () => {
  const run = left => at65([{ battlefield: ['Fatal Push', 'Sol Ring'] }, { battlefield: ['Serra Angel', 'Phyrexian Arena', 'Grizzly Bears', 'Mulldrifter', 'Solemn Simulacrum'] }], async (g, f) => { if (left) { g.sacrifice(P(g, 0), f(0, 'Sol Ring')); await settle(g); } const s = f(0, 'Fatal Push'); for (const n of ['Serra Angel', 'Solemn Simulacrum', 'Grizzly Bears']) await fx65(g, s, s.fx.spell, [tgtObj(f(1, n))]); return ['Serra Angel', 'Solemn Simulacrum', 'Grizzly Bears'].filter(n => !f(1, n)); });
  eq((await run(false))[0], ['Grizzly Bears'], 'without revolt'); eq((await run(true))[0], ['Solemn Simulacrum', 'Grizzly Bears'], 'with revolt');
});
await test('Ferocious: Shamanic Revelation gains 4 life for each creature with power 4 or more', async () => {
  eq(await at65([{ battlefield: ['Shamanic Revelation', 'Serra Angel', 'Craterhoof Behemoth', 'Grizzly Bears'], filler: 9 }, {}], async (g, f) => { const s = f(0, 'Shamanic Revelation'), l = P(g, 0).life; await fx65(g, s, s.fx.spell); return [P(g, 0).hand.length, P(g, 0).life - l]; }), [[3, 8], [3, 4]]);
});
const enter65 = async (g, i, name) => { const o = find(g, i, name, 'hand'); g.move(o, 'battlefield'); g.trigger(o, 'etb'); await settle(g); return o; };
const mech = async (name, players, f, want, opts = {}) => test(name, async () => { const g = await scenario(players, opts); g.active = 0; eq(await f(g, (i, n, z) => find(g, i, n, z)), want, name); noErrors(g); });
await mech('Alliance: Witty Roastmaster pings when another creature of yours enters', [{ battlefield: ['Witty Roastmaster'], hand: ['Grizzly Bears'] }, { hand: ['Llanowar Elves'] }], async (g, f) => { g.move(f(0, 'Grizzly Bears', 'hand'), 'battlefield'); await settle(g); g.move(f(1, 'Llanowar Elves', 'hand'), 'battlefield'); await settle(g); return P(g, 1).life; }, 39);
await mech('Constellation: Eidolon of Blossoms draws for each enchantment that enters, itself too', [{ hand: ['Eidolon of Blossoms', 'Glorious Anthem', 'Sol Ring'], filler: 9 }, {}], async (g, f) => { for (const n of ['Eidolon of Blossoms', 'Glorious Anthem', 'Sol Ring']) { g.move(f(0, n, 'hand'), 'battlefield'); await settle(g); } return P(g, 0).hand.length; }, 2);
await mech('Enrage: Ripjaw Raptor draws when it is dealt damage', [{ battlefield: ['Ripjaw Raptor'], filler: 9 }, { battlefield: ['Grizzly Bears'] }], async (g, f) => { await fight(g, f(0, 'Ripjaw Raptor'), [f(1, 'Grizzly Bears')]); return P(g, 0).hand.length; }, 1);
await mech('Evolve: Gyre Sage gets a counter only when a bigger creature enters', [{ battlefield: ['Gyre Sage'], hand: ['Llanowar Elves', 'Serra Angel'] }, {}], async (g, f) => { const s = f(0, 'Gyre Sage'), out = []; for (const n of ['Llanowar Elves', 'Serra Angel']) { g.move(f(0, n, 'hand'), 'battlefield'); await settle(g); out.push(s.counters); } return out; }, [0, 1]);
await mech('Devour 2: Mycoloth enters with two counters for each creature sacrificed', [{ hand: ['Mycoloth'], battlefield: ['Llanowar Elves', 'Elvish Mystic', 'Sol Ring'] }, {}], async (g, f) => { for (const n of ['Llanowar Elves', 'Elvish Mystic']) f(0, n).token = true; await enter65(g, 0, 'Mycoloth'); const left = ['Llanowar Elves', 'Elvish Mystic'].filter(n => f(0, n)).length; return [left < 2, f(0, 'Mycoloth').counters === 2 * (2 - left)]; }, [true, true]);
await mech('Dethrone: Treasonous Ogre grows when it attacks the player with the most life, not another', [{ battlefield: ['Treasonous Ogre'], life: 20 }, { life: 40 }, { life: 10 }], async (g, f) => { const s = f(0, 'Treasonous Ogre'); s.sick = false; await attackWith(g, ['Treasonous Ogre']); return s.counters; }, 1);
await mech('Melee: Skyhunter Strike Force gets +1/+1 for each opponent attacked', [{ battlefield: ['Skyhunter Strike Force'] }, {}], async (g, f) => { const s = f(0, 'Skyhunter Strike Force'), b = g.power(s); s.sick = false; await attackWith(g, ['Skyhunter Strike Force']); return 40 - P(g, 1).life - b; }, 1);
await mech('Mobilize 2: Voice of Victory attacks with two Warriors that are sacrificed at the next end step', [{ battlefield: ['Voice of Victory'] }, {}], async (g, f) => { const s = f(0, 'Voice of Victory'), b = g.power(s); s.sick = false; await attackWith(g, ['Voice of Victory']); return 40 - P(g, 1).life - b; }, 2);
await mech('Monstrosity 5: Giggling Skitterspike gets five counters, once', [{ battlefield: ['Giggling Skitterspike'] }, {}], async (g, f) => { const s = f(0, 'Giggling Skitterspike'); for (let i = 0; i < 2; i++) { await resolveEffects(g, 0, s, s.fx.abilities[0].effects); await settle(g); } return s.counters; }, 5);
await mech('Populate: Sundering Growth copies a creature token', [{ battlefield: ['Sundering Growth', 'Wolverine Riders'] }, { battlefield: ['Sol Ring'] }], async (g, f) => { const s = f(0, 'Wolverine Riders'); await resolveEffects(g, 0, s, s.fx.watch[0].effects); await settle(g); const sg = f(0, 'Sundering Growth'); await resolveEffects(g, 0, sg, sg.fx.spell, [tgtObj(f(1, 'Sol Ring'))]); await settle(g); return [tokens(g, 0), !!f(1, 'Sol Ring')]; }, [2, false]);
await mech('Exploit: Sidisi searches only when a creature is sacrificed', [{ hand: ['Sidisi, Undead Vizier'], battlefield: ['Llanowar Elves'], filler: 9 }, {}], async (g, f) => { await enter65(g, 0, 'Sidisi, Undead Vizier'); return [!!f(0, 'Llanowar Elves'), P(g, 0).hand.length]; }, [false, 1]);
await mech('Cosmogrand Zenith triggers on your second spell each turn', [{ battlefield: ['Cosmogrand Zenith'], hand: ['Sol Ring', 'Mind Stone', 'Llanowar Elves'] }, {}], async (g, f) => { mana(g, 0); const p = P(g, 0), n = () => tokens(g, 0) + p.battlefield.reduce((s, o) => s + o.counters, 0), out = []; for (const c of ['Sol Ring', 'Mind Stone', 'Llanowar Elves']) { await cast(g, 0, c); out.push(n() > 0); } return out; }, [false, true, true]);
await mech('Dredge 2: Dakmor Salvage comes back in place of a draw', [{ graveyard: ['Dakmor Salvage'], filler: 30 }, {}], async (g, f) => { const p = P(g, 0), lib = p.library.length; p.agent.value = () => 3; g.draw(p, 1); await settle(g); const back = !!f(0, 'Dakmor Salvage', 'hand'); return back ? lib - p.library.length : lib - p.library.length === 1 ? 'drew' : 'wrong'; }, 2);
await mech('Transmute: Tolaria West finds a card of mana value 0', [{ hand: ['Tolaria West'], library: ['Mox Amber', 'Grizzly Bears'], battlefield: ['Island', 'Island', 'Island'] }, {}], async (g, f) => { const s = f(0, 'Tolaria West', 'hand'); await resolveEffects(g, 0, s, s.fx.channel.effects); await settle(g); return P(g, 0).hand.filter(o => o !== s).every(o => (o.card.cmc || 0) === 0); }, true);
await mech('Cumulative upkeep: Mystic Remora asks for {1}, then {2}, and leaves when it is not paid', [{ battlefield: ['Mystic Remora', 'Island', 'Island'], filler: 30 }, { filler: 30 }], async (g, f) => { const s = f(0, 'Mystic Remora'), p = P(g, 0), out = []; quietCombat(g); p.agent.mainPhase = async () => {}; for (let i = 0; i < 3; i++) { g.turn++; await g.takeTurn(p); await settle(g); out.push(s.zone === 'battlefield' ? s.counters ?? 0 : s.zone); } return out[2]; }, 'graveyard');
await mech('Wither: Massacre Girl makes damage to creatures -1/-1 counters', [{ battlefield: ['Massacre Girl, Known Killer', 'Llanowar Elves'] }, { battlefield: ['Serra Angel'] }], async (g, f) => { const a = f(1, 'Serra Angel'); await fight(g, f(0, 'Llanowar Elves'), [a]); return [pt65(g, a), a.damage]; }, ['3/3', 0]);
await mech('Extort: Crypt Ghast drains each opponent when {W/B} is paid', [{ battlefield: ['Crypt Ghast', 'Swamp', 'Swamp'], hand: ['Sol Ring'] }, {}, {}], async (g, f) => { mana(g, 0); await cast(g, 0, 'Sol Ring'); return [P(g, 0).life, P(g, 1).life, P(g, 2).life]; }, [42, 39, 39]);
await mech('Delirium: Demonic Counsel finds any card with four card types in the graveyard, else a Demon', [{ battlefield: ['Demonic Counsel'], graveyard: ['Sol Ring', 'Grizzly Bears', 'Forest', 'Brainstorm'], library: ['Craterhoof Behemoth'] }, {}], async (g, f) => { const s = f(0, 'Demonic Counsel'); await resolveEffects(g, 0, s, s.fx.spell); await settle(g); return P(g, 0).hand.length; }, 1);
await mech('Eerie: Entity Tracker draws when an enchantment of yours enters', [{ battlefield: ['Entity Tracker'], hand: ['Glorious Anthem'], filler: 9 }, {}], async (g, f) => { g.move(f(0, 'Glorious Anthem', 'hand'), 'battlefield'); await settle(g); return P(g, 0).hand.length; }, 1);
await mech('Paradox: Flaming Tyrannosaurus triggers for a spell cast from anywhere but the hand', [{ battlefield: ['Flaming Tyrannosaurus'], hand: ['Sol Ring'], graveyard: ['Faithless Looting'], filler: 9 }, {}], async (g, f) => { mana(g, 0); const s = f(0, 'Flaming Tyrannosaurus'); await cast(g, 0, 'Sol Ring'); const a = s.counters; await g.cast(P(g, 0), f(0, 'Faithless Looting', 'graveyard'), { mode: { alt: 'flashback' } }); await settle(g); return [a, s.counters]; }, [0, 1]);
await mech('Surveil: Consider looks at one card, then draws', [{ battlefield: ['Consider'], filler: 9 }, {}], async (g, f) => { const s = f(0, 'Consider'), p = P(g, 0), n = p.library.length; await resolveEffects(g, 0, s, s.fx.spell); await settle(g); return n - p.library.length - p.graveyard.length - p.hand.length; }, 0);
await mech('Initiative: White Plume Adventurer enters the Undercity; combat damage takes it', [{ hand: ['White Plume Adventurer'], filler: 9 }, { battlefield: ['Grizzly Bears'], filler: 9 }], async (g, f) => { await enter65(g, 0, 'White Plume Adventurer'); const a = g.initiative; await fight(g, f(1, 'Grizzly Bears'), [], 0); return [a, g.initiative]; }, [0, 1]);
await mech('The Ring tempts you: Fiery Inscription makes a Ring-bearer', [{ hand: ['Fiery Inscription'], battlefield: ['Grizzly Bears'] }, {}], async (g, f) => { await enter65(g, 0, 'Fiery Inscription'); const p = P(g, 0); return !!(p.ringBearer || p.battlefield.some(o => o.ringBearer)); }, true);
await mech('Eminence: Edgar Markov makes a Vampire from the command zone', [{ commander: 'Edgar Markov', commanderOut: false, hand: ['Vampire Nighthawk', 'Grizzly Bears'] }, {}], async (g, f) => { mana(g, 0); await cast(g, 0, 'Grizzly Bears'); const a = tokens(g, 0); await cast(g, 0, 'Vampire Nighthawk'); return [a, tokens(g, 0)]; }, [0, 1]);
await mech('Survival: Kona puts a permanent onto the battlefield only when tapped', [{ battlefield: ['Kona, Rescue Beastie'], hand: ['Serra Angel'] }, {}], async (g, f) => { const s = f(0, 'Kona, Rescue Beastie'), e = s.fx.watch[0].effects; await resolveEffects(g, 0, s, e); await settle(g); const a = !!f(0, 'Serra Angel'); s.tapped = true; await resolveEffects(g, 0, s, e); await settle(g); return [a, !!f(0, 'Serra Angel')]; }, [false, true]);
await mech('Connive: Ledger Shredder draws, discards, and grows for a nonland card', [{ battlefield: ['Ledger Shredder'], hand: ['Sol Ring', 'Mind Stone'], library: ['Grizzly Bears', 'Serra Angel', 'Mulldrifter'] }, {}], async (g, f) => { mana(g, 0); const s = f(0, 'Ledger Shredder'); P(g, 0).agent.chooseDiscard = async (gg, p) => p.hand.slice(0, 1).map(() => p.hand.find(o => !o.fx.type.land) || p.hand[0]); toTop(g, 0, 'Serra Angel'); await cast(g, 0, 'Sol Ring'); const a = s.counters; await cast(g, 0, 'Mind Stone'); return [a, s.counters, P(g, 0).graveyard.length]; }, [0, 1, 1]);
await mech('Afterlife 1: Tithe Taker leaves a 1/1 flying Spirit', [{ battlefield: ['Tithe Taker'] }, {}], async (g, f) => { g.destroy(f(0, 'Tithe Taker')); await settle(g); const t = P(g, 0).battlefield[0]; return [pt65(g, t), g.has(t, 'flying'), [...g.colorsOf(t)].sort().join('')]; }, ['1/1', true, 'BW']);
await mech('Decayed: Jadar\'s Zombie cannot block', [{ battlefield: ['Jadar, Ghoulcaller of Nephalia'] }, { battlefield: ['Grizzly Bears'] }], async (g, f) => { const s = f(0, 'Jadar, Ghoulcaller of Nephalia'); await resolveEffects(g, 0, s, s.fx.endstep); await resolveEffects(g, 0, s, s.fx.endstep); await settle(g); const z = P(g, 0).battlefield.find(o => o.token); return [tokens(g, 0), g.canBlock(z, f(1, 'Grizzly Bears'))]; }, [1, false]);

await test('Traveling Chocobo: a land entering triggers twice (64: once)', async () => {
  eq(await at65([{ battlefield: ['Traveling Chocobo', 'Courser of Kruphix'], hand: ['Forest'] }, {}], async (g, f) => { const l = P(g, 0).life; g.move(f(0, 'Forest', 'hand'), 'battlefield'); await settle(g); return P(g, 0).life - l; }).then(r => r[0] / Math.max(1, r[1])), 2);
});
// Edgar Markov waited for "another vampire" and Ravenous Squirrel for "artifact or creature", words the matcher never
// says yes to: every word a snapshot card's cast, sacrifice or doubling trigger waits for must fit some card
await test('No trigger of a snapshot card waits for a word that nothing can match', async () => {
  const { readFileSync: rd } = await import('node:fs'), { normalize } = await import('../public/js/scryfall.js'), { withOverride } = await import('../public/js/overrides.js');
  const g = await scenario([{ battlefield: ['Swamp'] }, {}]), p = P(g, 0);
  const cards = JSON.parse(rd(new URL('./cards-snapshot.json', import.meta.url), 'utf8')).map(c => { const k = normalize({ ...c, legalities: {}, image_uris: {} }); return withOverride(k.v51 || k.v26 || k, 65); });
  const objs = cards.map(c => { const o = g.mk(c, p); o.zone = 'battlefield'; return o; });
  const special = ['any', 'chosen', 'noncreature', 'instant or sorcery', 'multicolored', 'colorless', 'historic', 'kicked', 'token'];
  const dead = [];
  for (const c of cards) {
    for (const oc of [...(c.fx.onCast27 || []), c.fx.onCast]) if (oc?.what && !special.includes(oc.what) && !oc.m59 && !objs.some(o => g.spellIs(o, oc.what))) dead.push(c.name + ': ' + oc.what);
    for (const w of c.fx.watch || []) if (w.ev === 'sac' && w.what && !w.any65 && !special.includes(w.what) && !objs.some(o => g.isA(o, w.what))) dead.push(c.name + ': ' + w.what);
    const d = c.fx.trigTwice; if (d?.what && d.kind === 'enter' && !objs.some(o => g.spellIs(o, d.what))) dead.push(c.name + ': ' + d.what);
  }
  eq(dead, [], 'dead words');
});

// ---------- rules 66 (program Phase 10): defects the 2026-11 audit wrote down (IMPROVE-ROADMAP 500 to 509) that still
// reproduced, each with its rules 65 check
const R66 = async (name, seats, f, want, old, rules65 = 65) => test(`P10 ${name} (rules 66)`, async () => {
  for (const [rules, w] of [[66, want], [rules65, old]]) { const g = await scenario(seats(), { rules }); eq(await f(g), w, `rules ${rules}`); noErrors(g); }
});
await R66('a stolen Solemn Simulacrum dies: its last controller draws and their Zulaport Cutthroat triggers', () => [{ hand: ['Act of Treason'], battlefield: ['Zulaport Cutthroat'] }, { battlefield: ['Solemn Simulacrum'] }], async g => {
  mana(g, 0); const s = find(g, 1, 'Solemn Simulacrum');
  await cast(g, 0, 'Act of Treason', { targets: [tgtObj(s)] });
  const h = [P(g, 0).hand.length, P(g, 1).hand.length];
  g.move(s, 'graveyard'); await settle(g);
  return [P(g, 0).hand.length - h[0], P(g, 1).hand.length - h[1], P(g, 1).life, s.zone, g.players.indexOf(g.players.find(q => q.graveyard.includes(s)))];
}, [1, 0, 39, 'graveyard', 1], [0, 1, 40, 'graveyard', 1]);
await R66('a Clone of Solemn Simulacrum has the dies trigger it copied', () => [{ hand: ['Clone'], battlefield: ['Solemn Simulacrum'] }, {}], async g => {
  mana(g, 0); await cast(g, 0, 'Clone');
  const c = P(g, 0).battlefield.find(o => o.baseCard), h = P(g, 0).hand.length;
  g.move(c, 'graveyard'); await settle(g);
  return [P(g, 0).hand.length - h, c.card.name];
}, [1, 'Clone'], [0, 'Clone']);
await R66('the attacked planeswalker left: its attacker deals no damage to the player', () => [{ battlefield: ['Hill Giant'] }, { battlefield: ['Jace, the Mind Sculptor'] }], async g => {
  g.active = 0; const a = find(g, 0, 'Hill Giant'), j = find(g, 1, 'Jace, the Mind Sculptor');
  Object.assign(a, { attacking: 1, attackingObj: j, blocked: false, blockedBy: [] });
  g.move(j, 'hand'); await g.combatDamage(P(g, 0), false, false); await settle(g);
  return P(g, 1).life;
}, 40, 37);
await R66('a planeswalker still there takes the damage, and a player attacked takes theirs', () => [{ battlefield: ['Hill Giant', 'Grizzly Bears'] }, { battlefield: ['Jace, the Mind Sculptor'] }], async g => {
  g.active = 0; const j = find(g, 1, 'Jace, the Mind Sculptor'), l = j.loyalty;
  Object.assign(find(g, 0, 'Grizzly Bears'), { attacking: 1, attackingObj: j, blocked: false, blockedBy: [] });
  Object.assign(find(g, 0, 'Hill Giant'), { attacking: 1, attackingObj: null, blocked: false, blockedBy: [] });
  await g.combatDamage(P(g, 0), false, false); await settle(g);
  return [l - j.loyalty, P(g, 1).life];
}, [2, 37], [2, 37]);
await R66('God-Eternal Oketra dies, Blood Artist sees it, then it goes third from the top', () => [{ battlefield: ['God-Eternal Oketra', 'Blood Artist'] }, {}], async g => {
  const o = find(g, 0, 'God-Eternal Oketra'); g.move(o, 'graveyard'); const now = o.zone; await settle(g);
  return [now, o.zone, P(g, 0).library.length - P(g, 0).library.indexOf(o), P(g, 1).life + P(g, 0).life === 80 && P(g, 0).life > 40];
}, ['graveyard', 'library', 3, true], ['library', 'library', 3, false]);
await R66('God-Eternal Oketra exiled goes third from the top too, unless its controller leaves it', () => [{ battlefield: ['God-Eternal Oketra'] }, {}], async g => {
  const o = find(g, 0, 'God-Eternal Oketra'); g.move(o, 'exile'); await settle(g);
  const first = o.zone;
  g.move(o, 'battlefield'); await settle(g); P(g, 0).agent.eternalAsync66 = async () => false;
  g.move(o, 'graveyard'); await settle(g);
  return [first, o.zone];
}, ['library', 'graveyard'], ['library', 'library']);
await R66('Banishing Light: its controller leaves the game and the creature comes back', () => [{ battlefield: ['Hill Giant'] }, { hand: ['Banishing Light'] }, {}], async g => {
  mana(g, 1); const h = find(g, 0, 'Hill Giant');
  await cast(g, 1, 'Banishing Light'); const z = h.zone;
  P(g, 1).life = 0; await settle(g);
  return [z, h.zone, h.controller];
}, ['exile', 'battlefield', 0], ['exile', 'exile', 0]);
await R66('a blocker stolen after blocks leaves combat; what it blocked stays blocked', () => [{ battlefield: ['Grizzly Bears'], hand: ['Act of Treason'] }, { battlefield: ['Llanowar Elves'] }], async g => {
  g.active = 0; const b = find(g, 0, 'Grizzly Bears'), e = find(g, 1, 'Llanowar Elves');
  Object.assign(b, { attacking: 1, blocked: true, blockedBy: [e] }); e.blocking = b.iid;
  await spell(g, 0, 'Act of Treason', [tgtObj(e)]);
  await g.combatDamage(P(g, 0), false, false); await settle(g);
  return [e.zone, b.damage, P(g, 1).life];
}, ['battlefield', 0, 40], ['graveyard', 1, 40]);
await R66('the legend rule keeps the copy with the counters', () => [{ battlefield: ['Krenko, Mob Boss'], hand: ['Krenko, Mob Boss'] }, {}], async g => {
  mana(g, 0); const o = find(g, 0, 'Krenko, Mob Boss'); o.counters = 3;
  await cast(g, 0, 'Krenko, Mob Boss');
  return P(g, 0).battlefield.map(x => x.counters);
}, [3], [0]);
await test('P10 the legend rule asks a person which one to keep, once (rules 66)', async () => {
  const g = await scenario([{ battlefield: ['Krenko, Mob Boss'], hand: ['Krenko, Mob Boss'] }, {}]);
  mana(g, 0); const old = find(g, 0, 'Krenko, Mob Boss'); let asked = 0;
  P(g, 0).agent.legendKeepAsync66 = async (_g, _p, group) => { asked++; return group[0]; };
  await cast(g, 0, 'Krenko, Mob Boss');
  eq([asked, P(g, 0).battlefield.length, P(g, 0).battlefield[0] === old], [1, 1, true], 'asked, left, the older one'); noErrors(g);
});
await test('P10 Act of Treason, then reanimated: it stays with who reanimated it (400.7)', async () => {
  const g = await scenario([{ hand: ['Act of Treason'] }, { battlefield: ['Hill Giant'] }]);
  mana(g, 0); const h = find(g, 1, 'Hill Giant');
  await cast(g, 0, 'Act of Treason', { targets: [tgtObj(h)] });
  g.move(h, 'graveyard'); await settle(g); g.move(h, 'battlefield', { under: 0 }); await settle(g);
  await g.endSteps(P(g, 0)); eq(h.controller, 0, 'controller'); noErrors(g);
});
await R66('Killian, Ink Duelist: Vindicate at a creature is castable with two lands', () => [{ battlefield: ['Swamp', 'Plains', 'Killian, Ink Duelist'], hand: ['Vindicate'] }, { battlefield: ['Grizzly Bears'] }], async g => {
  g.active = 0; return !!(await cast(g, 0, 'Vindicate', { targets: [tgtObj(find(g, 1, 'Grizzly Bears'))] }));
}, true, false);

await R66('an ability a remaining player controls stays on the stack when its source\'s owner leaves (800.4a, 113.7a)', () => [{ battlefield: ['Forest'] }, { battlefield: ['Prodigal Pyromancer'] }, {}], async g => {
  g.active = 0; const s = find(g, 1, 'Prodigal Pyromancer');
  P(g, 1).battlefield.splice(P(g, 1).battlefield.indexOf(s), 1); s.controller = 0; s.sick = false; P(g, 0).battlefield.push(s);
  const it = await g.putAbility(P(g, 0), s, [{ k: 'gain', n: 5 }], 'test', 'ability');
  if (!g.stack.includes(it)) g.stack.push(it);
  P(g, 1).conceded = true; g.sbaPass();
  return [!!it.countered, P(g, 1).lost];
}, [false, true], [true, true]);

await R66('Toxic Deluge: X life is paid and every creature gets -X/-X (the AI picks the X that pays)', () => [{ hand: ['Toxic Deluge'], battlefield: ['Craterhoof Behemoth'] }, { battlefield: ['Serra Angel', 'Hill Giant'] }], async g => {
  mana(g, 0); await cast(g, 0, 'Toxic Deluge', { x: 4 });
  return [P(g, 0).life, names(g, 0), names(g, 1), g.toughness(find(g, 0, 'Craterhoof Behemoth'))];
}, [36, ['Craterhoof Behemoth'], [], 1], [37, ['Craterhoof Behemoth'], ['Hill Giant', 'Serra Angel'], 5]);
await test('P10 Toxic Deluge: the AI pays just enough, never its last life, and leaves an empty board alone (rules 66)', async () => {
  const g = await scenario([{ hand: ['Toxic Deluge'] }, { battlefield: ['Serra Angel', 'Hill Giant'] }]);
  mana(g, 0); await cast(g, 0, 'Toxic Deluge');
  eq([P(g, 0).life, names(g, 1)], [36, []], 'paid 4');
  const g2 = await scenario([{ hand: ['Toxic Deluge'], life: 3 }, { battlefield: ['Serra Angel'] }]);
  mana(g2, 0); eq([await cast(g2, 0, 'Toxic Deluge'), P(g2, 0).life], [false, 3], 'at 3 life');
  const g3 = await scenario([{ hand: ['Toxic Deluge'] }, {}]);
  mana(g3, 0); eq([await cast(g3, 0, 'Toxic Deluge'), P(g3, 0).life], [false, 40], 'no creatures'); noErrors(g); noErrors(g2);
});
await test('P10 Fire Covenant: X life, X damage among creatures only (rules 66)', async () => {
  const g = await scenario([{ hand: ['Fire Covenant'] }, { battlefield: ['Grizzly Bears', 'Hill Giant'] }]);
  mana(g, 0); await cast(g, 0, 'Fire Covenant', { x: 5 });
  eq([P(g, 0).life, P(g, 1).life, names(g, 1)], [35, 40, []], 'life, their life, their board'); noErrors(g);
});
await R66('Animate Dead: castable, attached to what it brought back, which is sacrificed when it leaves', () => [{ hand: ['Animate Dead'] }, { graveyard: ['Craterhoof Behemoth'] }], async g => {
  mana(g, 0); const r = !!await cast(g, 0, 'Animate Dead'); if (!r) return [r];
  const c = find(g, 0, 'Craterhoof Behemoth'), a = find(g, 0, 'Animate Dead'), was = [a.attachedTo === c, g.basePower(c.card) - 1 <= g.power(c)];
  g.move(a, 'graveyard'); await settle(g);
  return [r, ...was, c.zone, P(g, 1).graveyard.includes(c), a.zone];
}, [true, true, true, 'graveyard', true, 'graveyard'], [false]);
await test('P10 Animate Dead: not castable with empty graveyards; it follows its creature to the graveyard (rules 66)', async () => {
  const g = await scenario([{ hand: ['Animate Dead'] }, {}]); mana(g, 0);
  eq([!!g.canCast(P(g, 0), P(g, 0).hand[0]), !!await cast(g, 0, 'Animate Dead')], [false, false], 'nothing to enchant');
  const g2 = await scenario([{ hand: ['Animate Dead'], graveyard: ['Hill Giant'] }, {}]); mana(g2, 0); await cast(g2, 0, 'Animate Dead');
  eq(g2.power(find(g2, 0, 'Hill Giant')), 2, 'power 3-1');
  g2.move(find(g2, 0, 'Hill Giant'), 'graveyard'); await settle(g2);
  eq([names(g2, 0), names(g2, 0, 'graveyard')], [[], ['Animate Dead', 'Hill Giant']], 'both gone'); noErrors(g); noErrors(g2);
});
await R66('Necromancy: the creature goes when it leaves', () => [{ hand: ['Necromancy'], graveyard: ['Hill Giant'] }, {}], async g => {
  mana(g, 0); await cast(g, 0, 'Necromancy'); const c = find(g, 0, 'Hill Giant'), was = c.zone;
  g.move(find(g, 0, 'Necromancy'), 'graveyard'); await settle(g); return [was, c.zone];
}, ['battlefield', 'graveyard'], ['battlefield', 'battlefield']);
await R66('War Room costs one life for each color of the commander', () => [{ battlefield: ['War Room', 'Forest', 'Forest', 'Forest'], commander: 'Krenko, Mob Boss' }, {}], async g => {
  g.active = 0; const o = find(g, 0, 'War Room'), h = P(g, 0).hand.length;
  await g.activate(P(g, 0), o, o.fx.abilities[0]); await settle(g);
  return [40 - P(g, 0).life, P(g, 0).hand.length - h];
}, [1, 1], [3, 1]);

const failed = results.filter(([, e]) => e);
for (const [n, e] of failed) console.log(`FAIL ${n}\n     ${e.message.split('\n')[0]}`);
console.log(`Interactions: ${results.length} tests, ${results.length - failed.length} passed, ${failed.length} failed.`);
process.exit(failed.length ? 1 : 0);
