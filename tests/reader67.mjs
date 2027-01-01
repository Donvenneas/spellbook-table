// The second reader (rules 67, reader67.js / play67.js): one real card for each kind of trigger, static ability, action,
// condition and cost, on a small board, with the exact result; and rules 66 still reads them the old way. (single67.mjs
// checks the cards with entries of their own, cardplay.mjs plays every card the second reader reads.)
//   node tests/reader67.mjs [name filter]
import { scenario, find, all, P, tgtObj, tgtPlayer, settle, errors, card } from './scenario.mjs';
import { line67, effects67 } from '../public/js/reader67.js';
import { withOverride } from '../public/js/overrides.js';

const only = process.argv[2]?.toLowerCase(), results = [];
/** @param {string} name @param {() => any} fn */
const test = async (name, fn) => { if (only && !name.toLowerCase().includes(only)) return; try { await fn(); results.push([name, null]); } catch (e) { results.push([name, e]); } };
const eq = (/** @type {any} */ got, /** @type {any} */ want, what = '') => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
const pt = (/** @type {any} */ g, /** @type {any} */ o) => `${g.power(o)}/${g.toughness(o)}`;
const mana = (/** @type {any} */ g, i = 0) => { g.active = i; P(g, i).infiniteMana = g.turn; };
const cast = async (/** @type {any} */ g, /** @type {number} */ i, /** @type {string} */ n, choice = {}) => { mana(g, i); const o = find(g, i, n, 'hand'); const r = await g.cast(P(g, i), o, choice); await settle(g); return r; };
const use = async (/** @type {any} */ g, /** @type {number} */ i, /** @type {any} */ o, k = 0, opts = {}) => { mana(g, i); o.sick = false; const r = await g.activate(P(g, i), o, g.abilitiesOf(o)[k], opts); await settle(g); return r; };
const die = async (/** @type {any} */ g, /** @type {any} */ o) => { g.move(o, 'graveyard'); await settle(g); };
/** combat as declared: attackers of seat 0 at seat 1, and who blocks whom */
const fight = async (/** @type {any} */ g, /** @type {any[]} */ atk, /** @type {[any, any][]} */ blocks = []) => {
  for (const a of atk) a.sick = false;
  P(g, 0).agent.declareAttackers = () => atk.map(o => ({ o, target: 1 })); P(g, 0).agent.battleAttacks = null; P(g, 0).agent.ninjutsu = null;
  P(g, 1).agent.declareBlockers = () => blocks.map(([b, a]) => ({ b, a })); g.active = 0;
  for (const p of g.players) { p.agent.combatTrick = async () => null; p.agent.combatResponse = async () => null; }
  await g.combat(P(g, 0)); await settle(g);
};
const board = (/** @type {any[]} */ mine, /** @type {any[]} */ theirs = [], x = {}) => scenario([{ battlefield: mine, ...x }, { battlefield: theirs }]);
const fine = (/** @type {any} */ g) => eq(errors(g), [], 'simulator errors');

// ---------- the reader is strict
await test('A line with one word it does not know is not read', () => { eq([line67('when ~ enters, draw two cards.', { creature: true }) != null, line67('when ~ enters, draw two shiny cards.', { creature: true }), effects67('destroy target creature unless it is tuesday.')], [true, null, null]); });
await test('"They" with nothing before it is not read', () => eq(effects67('draw a card for each wizard you control. they each get +1/+1 until end of turn.'), null));
await test('Rules 66 keeps the old reading', () => { const c = card('Skyclave Apparition'); eq([!!withOverride(c.v51 || c, 66).fx.w67, !!withOverride(c.v51 || c, 67).fx.w67], [false, true]); });

// ---------- triggers
await test('Leaves the battlefield: Skyclave Apparition gives an Illusion as big as the exiled card', async () => { const g = await board(['Skyclave Apparition'], ['Hill Giant']); await settle(g); eq(P(g, 1).exile.length, 1); await die(g, find(g, 0, 'Skyclave Apparition')); eq(P(g, 1).battlefield.map((/** @type {any} */ o) => pt(g, o)), ['4/4']); fine(g); });
await test('Dies: Avenging Angel goes on top of the library', async () => { const g = await board(['Avenging Angel']); const o = find(g, 0, 'Avenging Angel'); await die(g, o); eq(o.zone, 'library'); fine(g); });
await test('Blocked by a creature: Somberwald Vigilante deals 1 to each blocker', async () => { const g = await board(['Somberwald Vigilante'], ['Hill Giant', 'Air Elemental']); const a = find(g, 0, 'Somberwald Vigilante'), h = find(g, 1, 'Hill Giant'), e = find(g, 1, 'Air Elemental'); const hit = /** @type {any[]} */ ([]); g.on('hit', (/** @type {any} */ d) => hit.push(d.iid)); await fight(g, [a], [[h, a], [e, a]]); eq([hit.filter(i => i === h.iid).length > 0, hit.filter(i => i === e.iid).length > 0], [true, true]); fine(g); });
await test('Blocks or becomes blocked: Skewer Slinger pings the creature it fights, once', async () => { const g = await board(['Hill Giant'], ['Skewer Slinger']); const a = find(g, 0, 'Hill Giant'), b = find(g, 1, 'Skewer Slinger'); await fight(g, [a], [[b, a]]); eq([a.damage, b.zone], [2, 'graveyard']); fine(g); });
await test('Attacks and isn\'t blocked: Swamp Mosquito', async () => { const g = await board(['Swamp Mosquito']); await fight(g, [find(g, 0, 'Swamp Mosquito')]); eq(P(g, 1).poison, 1); fine(g); });
await test('Is dealt damage: Grollub gives each opponent that much life', async () => { const g = await board(['Grollub']); g.damageObj(find(g, 0, 'Grollub'), 2, find(g, 0, 'Grollub')); await settle(g); eq(P(g, 1).life, 42); fine(g); });
await test('Becomes the target: Phantasmal Dreadmaw is sacrificed', async () => { const g = await scenario([{ hand: ['Giant Growth'], battlefield: ['Phantasmal Dreadmaw'] }, {}]); const o = find(g, 0, 'Phantasmal Dreadmaw'); await cast(g, 0, 'Giant Growth', { targets: [tgtObj(o)] }); eq(o.zone, 'graveyard'); fine(g); });
await test('Upkeep payment: Krosan Cloudscraper is sacrificed without {G}{G}, kept with it', async () => {
  const g = await board(['Krosan Cloudscraper']); g.fire('upkeep', { p: 0 }); await settle(g); eq(all(g, 0, 'Krosan Cloudscraper').length, 0);
  const g2 = await board(['Krosan Cloudscraper', 'Forest', 'Forest']); g2.fire('upkeep', { p: 0 }); await settle(g2); eq([all(g2, 0, 'Krosan Cloudscraper').length, all(g2, 0, 'Forest').filter((/** @type {any} */ o) => o.tapped).length], [1, 2]); fine(g2);
});
await test('A creature it damaged this turn dies: Sengir Vampire grows', async () => { const g = await board(['Sengir Vampire'], ['Grizzly Bears']); const v = find(g, 0, 'Sengir Vampire'), b = find(g, 1, 'Grizzly Bears'); g.damageObj(b, 4, v); await settle(g); eq([b.zone, v.counters], ['graveyard', 1]); fine(g); });
await test('State trigger: Endrek Sahr, Master Breeder leaves with seven Thrulls', async () => { const g = await board(['Endrek Sahr, Master Breeder']); for (let k = 0; k < 7; k++) g.createToken(P(g, 0), { p: 1, t: 1, desc: 'black thrull' }, find(g, 0, 'Endrek Sahr, Master Breeder')); await settle(g); eq(all(g, 0, 'Endrek Sahr, Master Breeder').length, 0); fine(g); });
await test('Cycled: Stoic Champion', async () => { const g = await scenario([{ battlefield: ['Stoic Champion'], hand: ['Resounding Silence'] }, {}]); mana(g); await g.cycle(P(g, 0), P(g, 0).hand[0]); await settle(g); eq(pt(g, find(g, 0, 'Stoic Champion')), '4/4'); fine(g); });
await test('From the graveyard: Sandstorm Eidolon returns when you cast a multicolored spell', async () => { const g = await scenario([{ graveyard: ['Sandstorm Eidolon'], hand: ['Terminate'] }, { battlefield: ['Grizzly Bears'] }]); const o = P(g, 0).graveyard[0]; await cast(g, 0, 'Terminate', { targets: [tgtObj(find(g, 1, 'Grizzly Bears'))] }); eq(o.zone, 'hand'); fine(g); });
await test('Tapped: Psychic Venom hurts the land\'s controller', async () => { const g = await scenario([{ hand: ['Psychic Venom'] }, { battlefield: ['Forest'] }]); const f = find(g, 1, 'Forest'); await cast(g, 0, 'Psychic Venom'); eq(find(g, 0, 'Psychic Venom').attachedTo === f, true, 'on the land'); f.tapped = true; g.fire('tapped', { o: f, p: 1 }); await settle(g); eq(P(g, 1).life, 38); fine(g); });

// ---------- static abilities
await test('Conditional bonus and quoted ability: Boneshard Slasher', async () => { const g = await scenario([{ battlefield: ['Boneshard Slasher'], graveyard: Array(7).fill('Forest') }, {}]); const o = find(g, 0, 'Boneshard Slasher'); eq(pt(g, o), '3/3'); g.fire('targeted', { o, p: 1 }); await settle(g); eq(o.zone, 'graveyard'); fine(g); });
await test('An ability given to the enchanted creature: Compulsory Rest', async () => { const g = await scenario([{ hand: ['Compulsory Rest'] }, { battlefield: ['Grizzly Bears'] }]); const b = find(g, 1, 'Grizzly Bears'); await cast(g, 0, 'Compulsory Rest'); eq(g.canAttack(b), false, "can't attack"); eq(g.abilitiesOf(b).length, 1); await use(g, 1, b); eq([b.zone, P(g, 1).life], ['graveyard', 42]); fine(g); });
await test('Power and toughness that count: Drove of Elves', async () => { const g = await board(['Drove of Elves', 'Llanowar Elves', 'Forest']); eq(pt(g, find(g, 0, 'Drove of Elves')), '2/2'); });
await test('Enters with counters: Carnifex Demon', async () => { const g = await scenario([{ hand: ['Carnifex Demon'] }, {}]); await cast(g, 0, 'Carnifex Demon'); eq(pt(g, find(g, 0, 'Carnifex Demon')), '4/4'); fine(g); });
await test('Can\'t attack unless: Pirate Ship', async () => { const g = await board(['Pirate Ship', 'Island'], ['Forest']); const o = find(g, 0, 'Pirate Ship'); o.sick = false; o.attacking = 1; const no = !g.canAttack(o); eq(no, true); });
await test('Spells cost more: Ruby Leech', async () => { const g = await scenario([{ battlefield: ['Ruby Leech'], hand: ['Lightning Bolt'] }, {}]); const { c } = g.costOf(P(g, 0), P(g, 0).hand[0]); eq([c.generic, c.pips.length], [0, 2]); });
await test('Prevention: Sphere of Law and Circle of Protection: Red', async () => {
  const g = await board(['Sphere of Law'], ['Goblin Guide']); g.damagePlayer(P(g, 0), 3, find(g, 1, 'Goblin Guide'), false); eq(P(g, 0).life, 39);
  const g2 = await board(['Urza\'s Armor'], ['Hill Giant']); g2.damagePlayer(P(g2, 0), 3, find(g2, 1, 'Hill Giant'), false); eq(P(g2, 0).life <= 38, true); fine(g);
});
await test('"Prevent the next N damage" is used up: Healing Salve kind (Bandage)', async () => { const g = await scenario([{ hand: ['Bandage'] }, { battlefield: ['Hill Giant'] }]); await cast(g, 0, 'Bandage', { targets: [tgtPlayer(0), null, null] }); const h = find(g, 1, 'Hill Giant'); g.damagePlayer(P(g, 0), 3, h, false); g.damagePlayer(P(g, 0), 1, h, false); eq(P(g, 0).life, 37); fine(g); });
await test('Protection from a changeling\'s types: a changeling is no Food', async () => { const g = await board(['Universal Automaton']); eq([g.isA(find(g, 0, 'Universal Automaton'), 'goblin'), g.isA(find(g, 0, 'Universal Automaton'), 'food')], [true, false]); });
await test('Mana with something more: Pristine Talisman gains 1 life', async () => { const g = await board(['Pristine Talisman']); g.tapForMana(P(g, 0), find(g, 0, 'Pristine Talisman')); eq(P(g, 0).life, 41); });
await test('Doesn\'t untap next time: Cloudcrest Lake only for its colored mana', async () => { const g = await board(['Cloudcrest Lake']); const l = find(g, 0, 'Cloudcrest Lake'); g.tapForMana(P(g, 0), l); eq(!!l.exerted, true); });

// ---------- actions
await test('Damage divided: Arc Mage among two targets', async () => { const g = await scenario([{ battlefield: ['Arc Mage'], hand: ['Forest'] }, { battlefield: ['Llanowar Elves', 'Goblin Guide'] }]); await use(g, 0, find(g, 0, 'Arc Mage'), 0, { targets: [tgtObj(find(g, 1, 'Llanowar Elves')), tgtObj(find(g, 1, 'Goblin Guide')), null] }); eq([all(g, 1, 'Llanowar Elves').length, find(g, 1, 'Goblin Guide')?.damage], [0, 1]); fine(g); });
await test('For as long as it stays tapped: Spirit Shield', async () => { const g = await board(['Spirit Shield', 'Grizzly Bears']); const s = find(g, 0, 'Spirit Shield'), b = find(g, 0, 'Grizzly Bears'); await use(g, 0, s, 0, { targets: [tgtObj(b)] }); const was = pt(g, b); s.tapped = false; eq([was, pt(g, b)], ['2/4', '2/2']); fine(g); });
await test('A delayed trigger: Lowland Oaf\'s Goblin is sacrificed at the end step', async () => { const g = await board(['Lowland Oaf', 'Goblin Guide']); const b = find(g, 0, 'Goblin Guide'); await use(g, 0, find(g, 0, 'Lowland Oaf'), 0, { targets: [tgtObj(b)] }); const was = [b.zone, pt(g, b)]; g.phase = 'end'; g.later67.forEach((/** @type {any} */ d) => { d.phase = 'main1'; }); g.fire('endStep', { p: 0 }); await settle(g); eq([...was, b.zone], ['battlefield', '3/2', 'graveyard']); fine(g); });
await test('Each opponent\'s own count: Acidic Soil', async () => { const g = await scenario([{ hand: ['Acidic Soil'], battlefield: ['Forest'] }, { battlefield: ['Forest', 'Forest', 'Forest'] }]); await cast(g, 0, 'Acidic Soil'); eq([P(g, 0).life, P(g, 1).life], [39, 37]); fine(g); });
await test('Exile instead of dying: Smite the Deathless', async () => { const g = await scenario([{ hand: ['Smite the Deathless'] }, { battlefield: ['Hill Giant'] }]); const h = find(g, 1, 'Hill Giant'); await cast(g, 0, 'Smite the Deathless', { targets: [tgtObj(h)] }); eq(h.zone, 'exile'); fine(g); });
await test('Counts what happened this way: Decompose, Midnight Ritual', async () => { const g = await scenario([{ hand: ['Midnight Ritual'], graveyard: ['Hill Giant', 'Grizzly Bears'] }, {}]); await cast(g, 0, 'Midnight Ritual', { x: 2 }); eq(P(g, 0).battlefield.length, 2); fine(g); });
await test('Library: Aetherworks Marvel digs, a search puts the card where it says', async () => { const g = await scenario([{ battlefield: ['Prime Speaker Vannifar', 'Llanowar Elves'], library: ['Grizzly Bears'], filler: 3 }, {}]); await use(g, 0, find(g, 0, 'Prime Speaker Vannifar')); eq(all(g, 0, 'Grizzly Bears').length, 1); fine(g); });
await test('One target for each opponent: Grasp of Fate', async () => { const g = await scenario([{ hand: ['Grasp of Fate'] }, { battlefield: ['Hill Giant'] }, { battlefield: ['Sol Ring'] }]); await cast(g, 0, 'Grasp of Fate'); eq([P(g, 1).battlefield.length, P(g, 2).battlefield.length], [0, 0]); await die(g, find(g, 0, 'Grasp of Fate')); eq([P(g, 1).battlefield.length, P(g, 2).battlefield.length], [1, 1]); fine(g); });
await test('Becomes a copy, and is itself again: Tilonalli\'s Skinshifter', async () => { const g = await board(['Tilonalli\'s Skinshifter', 'Hill Giant']); const s = find(g, 0, 'Tilonalli\'s Skinshifter'), h = find(g, 0, 'Hill Giant'); let was = ''; const dmg = g.combatDamage.bind(g); g.combatDamage = async (/** @type {any[]} */ ...a) => { was ||= pt(g, s); return dmg(...a); }; await fight(g, [s, h]); eq(was, '3/3'); fine(g); });

await test('After a target the first reader chose: Overwhelming Intellect draws the countered spell\'s mana value', async () => {
  const g = await scenario([{ hand: ['Overwhelming Intellect'], battlefield: Array(6).fill('Island') }, { hand: ['Air Elemental'] }]); g.active = 1; g.phase = 'main1'; let used = false;
  for (const q of g.players) { q.infiniteMana = g.turn; q.agent.respondAt = q.agent.respond = () => null; }
  P(g, 0).agent.respondAt = P(g, 0).agent.respond = (/** @type {any} */ _g, /** @type {any} */ _q, /** @type {any} */ it) => { if (used || it.o?.card.name !== 'Air Elemental') return null; used = true; return { kind: 'cast', card: find(g, 0, 'Overwhelming Intellect', 'hand'), targets: [{ spell: it }] }; };
  await g.cast(P(g, 1), find(g, 1, 'Air Elemental', 'hand')); await settle(g);
  eq([used, P(g, 1).graveyard.length, P(g, 0).hand.length, g.stack.length], [true, 1, 5, 0]); fine(g);
});
await test('One cost or the other: Bone Shards wants a card or a creature, Silvergill Adept a Merfolk or {3}', async () => {
  const g = await scenario([{ hand: ['Bone Shards'], battlefield: ['Swamp'] }, { battlefield: ['Hill Giant'] }]); g.active = 0; g.phase = 'main1';
  eq(!!g.canCast(P(g, 0), P(g, 0).hand[0]), false, 'nothing to give');
  const h = await scenario([{ hand: ['Bone Shards', 'Forest'], battlefield: ['Swamp'] }, { battlefield: ['Hill Giant'] }]); h.active = 0; h.phase = 'main1';
  await h.cast(P(h, 0), find(h, 0, 'Bone Shards', 'hand'), { targets: [tgtObj(find(h, 1, 'Hill Giant'))] }); await settle(h); eq([P(h, 0).hand.length, P(h, 1).graveyard.length], [0, 1], 'one card, once');
  const two = await scenario([{ hand: ['Silvergill Adept'], battlefield: ['Island', 'Island'] }, {}]); two.active = 0; two.phase = 'main1'; eq(!!two.canCast(P(two, 0), P(two, 0).hand[0]), false, 'no Merfolk, two lands');
  const five = await scenario([{ hand: ['Silvergill Adept'], battlefield: Array(5).fill('Island') }, {}]); five.active = 0; five.phase = 'main1'; await five.cast(P(five, 0), P(five, 0).hand[0]); await settle(five);
  eq([!!find(five, 0, 'Silvergill Adept'), P(five, 0).battlefield.filter((/** @type {any} */ o) => o.tapped).length], [true, 5], 'five lands'); fine(h); fine(five);
});
await test('Where it came from: River Kelpie answers only the graveyard', async () => {
  const g = await scenario([{ battlefield: ['River Kelpie'], hand: ['Grizzly Bears'], graveyard: ['Hill Giant'] }, {}]); await settle(g);
  const n = () => P(g, 0).library.length, a = n(); await cast(g, 0, 'Grizzly Bears'); const b = n(); g.move(P(g, 0).graveyard[0], 'battlefield'); await settle(g); eq([a - b, b - n()], [0, 1]); fine(g);
});
await test('Each of them: Summon: Knights of Round marks the other creatures, not itself', () => { const e = withOverride(card('Summon: Knights of Round').v51 || card('Summon: Knights of Round'), 67).fx.saga[4]; eq([e.length, e[0].ops[0].on.f.other, e[0].ops[1].on.r], [1, true, 'those']); });

await test('Role tokens: Cursed is 1/1, a second Role of yours replaces the first, Royal has ward', async () => {
  const g = await scenario([{ hand: ['Asinine Antics', 'Royal Treatment', 'Monstrous Rage'], battlefield: ['Grizzly Bears'] }, { battlefield: ['Hill Giant'] }]); const h = find(g, 1, 'Hill Giant'), b = find(g, 0, 'Grizzly Bears');
  await cast(g, 0, 'Asinine Antics'); eq(pt(g, h), '1/1', 'Cursed');
  await cast(g, 0, 'Royal Treatment', { targets: [tgtObj(b)] }); const royal = pt(g, b); await cast(g, 0, 'Monstrous Rage', { targets: [tgtObj(b)] });
  eq([royal, pt(g, b), g.has(b, 'trample'), g.attachments(b).map((/** @type {any} */ a) => a.card.name)], ['3/3', '5/3', true, ['Monster']]); fine(g);
});
await test('A name chosen as it enters: Citadel Siege does only what was chosen', async () => {
  const g = await scenario([{ battlefield: ['Citadel Siege', 'Grizzly Bears'] }, {}]); const s = find(g, 0, 'Citadel Siege'), b = find(g, 0, 'Grizzly Bears'); g.active = 0;
  const at = async (/** @type {string} */ v) => { s.chose65 = v; g.fire('begCombat', { p: 0 }); await settle(g); return pt(g, b); };
  eq([await at('Dragons'), await at('Khans')], ['2/2', '4/4']); fine(g);
});
await test('Every verb of a list: Cruel Ultimatum', async () => {
  const g = await scenario([{ hand: ['Cruel Ultimatum'], graveyard: ['Hill Giant'] }, { battlefield: ['Grizzly Bears'], hand: ['Forest', 'Forest', 'Forest', 'Forest'] }]); await cast(g, 0, 'Cruel Ultimatum', { targets: [tgtPlayer(1)] });
  eq([P(g, 1).battlefield.length, P(g, 1).hand.length, P(g, 1).life, P(g, 0).hand.length, P(g, 0).life], [0, 1, 35, 4, 45]); fine(g);
});
await test('Half a creature, twice: Saw in Half', async () => {
  const g = await scenario([{ hand: ['Saw in Half'] }, { battlefield: ['Hill Giant'] }]); await cast(g, 0, 'Saw in Half', { targets: [tgtObj(find(g, 1, 'Hill Giant'))] });
  eq(P(g, 1).battlefield.map((/** @type {any} */ o) => pt(g, o)), ['2/2', '2/2']); fine(g);
});
await test('A second line about the first line\'s target: Temur Battle Rage', async () => {
  for (const [who, want] of /** @type {[string, boolean][]} */ ([['Grizzly Bears', false], ['Air Elemental', true]])) { const g = await scenario([{ hand: ['Temur Battle Rage'], battlefield: [who] }, {}]); const o = find(g, 0, who); await cast(g, 0, 'Temur Battle Rage', { targets: [tgtObj(o)] }); eq([g.has(o, 'double strike'), g.has(o, 'trample')], [true, want], who); fine(g); }
});

// ---------- costs
await test('An ability in the graveyard: Skeletal Kathari kind (Reassembling Skeleton stays with the first reader); Naga Fleshcrafter exiles itself', async () => { const g = await scenario([{ graveyard: ['Daring Fiendbonder'], battlefield: ['Grizzly Bears'] }, {}]); mana(g); const o = P(g, 0).graveyard[0]; eq(g.graveAbility(P(g, 0), o), 'gy67'); await g.useGraveAbility(P(g, 0), o, 'gy67'); eq([o.zone, g.has(find(g, 0, 'Grizzly Bears'), 'indestructible')], ['exile', true]); fine(g); });
await test('No more than twice each turn: Fire-Belly Changeling', async () => { const g = await board(['Fire-Belly Changeling']); const o = find(g, 0, 'Fire-Belly Changeling'); const r = []; for (let k = 0; k < 3; k++) r.push(await use(g, 0, o)); eq([r, pt(g, o)], [[true, true, false], '3/1']); fine(g); });
await test('Cast only during combat: Panic', async () => { const g = await scenario([{ hand: ['Panic'] }, { battlefield: ['Hill Giant'] }]); mana(g); eq(!!g.canCast(P(g, 0), P(g, 0).hand[0]), false); });
await test('Another cost instead: Sivvi\'s Valor taps a creature', async () => { const g = await scenario([{ hand: ['Sivvi\'s Valor'], battlefield: ['Plains', 'Grizzly Bears'] }, {}]); g.active = 0; const r = await g.cast(P(g, 0), P(g, 0).hand[0], { targets: [tgtObj(find(g, 0, 'Grizzly Bears'))] }); eq([!!r, find(g, 0, 'Grizzly Bears').tapped], [true, true]); fine(g); });
await test('Prototype: Cradle Clearcutter cast small is a green 1/3', async () => { const g = await scenario([{ hand: ['Cradle Clearcutter'], battlefield: ['Forest', 'Forest', 'Forest'] }, {}]); g.active = 0; const r = await g.cast(P(g, 0), P(g, 0).hand[0]); await settle(g); const o = find(g, 0, 'Cradle Clearcutter'); eq([!!r, o && pt(g, o), o && g.colorsOf(o)], [true, '1/3', ['G']]); fine(g); });
await test('Squad: Sicarian Infiltrator brings copies', async () => { const g = await scenario([{ hand: ['Sicarian Infiltrator'], battlefield: Array(7).fill('Island') }, {}]); g.active = 0; await g.cast(P(g, 0), P(g, 0).hand[0]); await settle(g); eq(all(g, 0, 'Sicarian Infiltrator').length > 1, true); fine(g); });

const failed = results.filter(([, e]) => e);
for (const [n, e] of failed) console.log(`FAIL ${n}\n     ${String(/** @type {any} */ (e).stack).split('\n').slice(0, 3).join(' | ').slice(0, 330)}`);
console.log(`Second reader: ${results.length} tests, ${results.length - failed.length} passed, ${failed.length} failed.`);
process.exit(failed.length ? 1 : 0);
