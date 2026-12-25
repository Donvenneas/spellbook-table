// AI decisions (Phase 2K, rules 19): what the AI pilots choose on known boards, checked against the play a competent
// player would make, and that the choice is legal and carried out by the real engine. Every strategic test records its
// board, the plays that were legal, the expected play, the AI's actual play and why the expected one is better.
//   node tests/ai.mjs                 run them all (exit 1 on any failure)
//   node tests/ai.mjs combat          only the tests whose name contains "combat"
//   node tests/ai.mjs --report FILE   also write every recorded decision to a Markdown file
import { writeFileSync } from 'node:fs';
import { scenario, card, find, P, logText, errors, settle } from './scenario.mjs';
import { RULES } from '../public/js/engine.js';
import { Agent } from '../public/js/ai.js';
import { HumanAgent } from '../public/js/human.js';
import { lookAheadPlay, positionScore, laStats, BOARD_CAP58, manaOnly60, MANA_MARGIN60 } from '../public/js/lookahead.js';
import { targetLegal } from '../public/js/resolve.js';

const args = process.argv.slice(2);
const reportAt = args.indexOf('--report');
const reportFile = reportAt >= 0 ? args[reportAt + 1] : null;
const only = args.find((a, i) => !a.startsWith('--') && (reportAt < 0 || i !== reportAt + 1));
const results = [];
const decisions = [];
let current = '';
const test = async (name, fn) => {
  if (only && !name.toLowerCase().includes(only.toLowerCase())) return;
  current = name;
  try { await fn(); results.push([name, null]); } catch (e) { results.push([name, e]); }
};
const eq = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
const ok = (cond, what) => { if (!cond) throw new Error(what); };
const noErrors = g => eq(errors(g), [], 'simulator errors');
const lines = g => logText(g).replace(/&#39;/g, "'").replace(/&quot;/g, '"').split('\n');
// A strategic decision: recorded for the report, and the actual choice must be the expected one
const decision = ({ state, legal, expected, actual, why }) => {
  decisions.push({ test: current, state, legal, expected, actual, why });
  eq(actual, expected, `${state} — the AI's choice`);
};
ok(RULES >= 19, `these tests are for rules 19 and later (RULES is ${RULES})`);

const table = async (seats, opts = {}) => { const g = await scenario(seats, opts); g.active = opts.active ?? 0; g.phase = opts.phase || 'main1'; g.round = opts.round ?? 4; return g; };
const nm = o => o?.card?.name ?? null;
const play = (g, i, phase = 'main1') => P(g, i).agent.bestPlay(g, P(g, i), phase);
const options = best => (best?.opts || []).filter(o => o.s > 0.5).map(o => o.why).sort();
const target = (g, i, name) => { const c = find(g, i, name, 'hand'); return P(g, i).agent.chooseTarget(g, P(g, i), c.fx.spell[0], c); };
// (the engine's own checks: who may be targeted, and what the card's words allow)
const legalTargets = (g, i, name) => { const c = find(g, i, name, 'hand'); return g.players.flatMap(q => q.battlefield).filter(o => g.validTarget({ obj: o }, P(g, i), c) && targetLegal(g, P(g, i), c.fx.spell[0], { obj: o }, c)).map(nm); };
const ready = (g, i) => { for (const o of P(g, i).battlefield) o.sick = false; };
const attacks = (g, i) => P(g, i).agent.declareAttackers(g, P(g, i)).map(d => `${nm(d.o)} → P${d.target + 1}`);
const blocksOf = (g, i, attackers) => P(g, i).agent.declareBlockers(g, P(g, i), attackers);
const attacking = (g, i, names, t) => names.map(n => { const o = find(g, i, n); o.attacking = t; o.tapped = !g.has(o, 'vigilance'); return o; });
// A real combat: seat i attacks with the named creatures; the defenders' own AI declares the blocks
const combat = async (g, i, names, t) => {
  g.active = i;
  for (const o of P(g, i).battlefield) { o.sick = false; o.tapped = false; }
  P(g, i).agent.declareAttackers = () => names.map(n => ({ o: find(g, i, n), target: t }));
  const blocks = [];
  for (const q of g.players) {
    const real = q.agent.declareBlockers.bind(q.agent);
    q.agent.declareBlockers = (gg, qq, ats) => { const b = real(gg, qq, ats); for (const x of b) blocks.push({ b: x.b, a: x.a, legal: gg.canBlock(x.b, x.a) }); return b; };
  }
  await g.combat(P(g, i));
  await settle(g);
  return blocks;
};
const castBy = async (g, i, name, choice = {}) => { const r = await g.cast(P(g, i), find(g, i, name, 'hand'), choice); await settle(g); return r; };
// Everything the decision could have changed, to check it changed nothing
const stateKey = g => JSON.stringify({ turn: g.turn, phase: g.phase, stack: g.stack.length, players: g.players.map(p => ({ life: p.life, pool: p.pool.length, zones: ['hand', 'library', 'graveyard', 'exile', 'battlefield', 'command'].map(z => p[z].map(o => `${o.iid}:${o.tapped ? 1 : 0}:${o.damage}:${o.counters}`)), cmd: p.cmdDamage })) });

// ======================= mana and sequencing
await test('1. Mana: the AI casts a spell it can pay for (and the payment really happens)', async () => {
  const g = await table([{ battlefield: ['Forest', 'Island'], hand: ['Counterspell', 'Grizzly Bears', 'Shivan Dragon'] }, {}]);
  const best = play(g, 0);
  decision({ state: 'Forest + Island; hand Counterspell, Grizzly Bears, Shivan Dragon; empty opponent', legal: options(best), expected: 'casts Grizzly Bears', actual: best?.why,
    why: 'Shivan Dragon needs six mana; Counterspell has nothing to counter on the AI\'s own turn; Grizzly Bears is the one useful spell it can pay for.' });
  ok(await best.run(), 'the engine accepted it');
  await settle(g);
  eq([!!find(g, 0, 'Grizzly Bears'), P(g, 0).battlefield.filter(o => o.tapped).length], [true, 2], 'Bears on the battlefield, both lands tapped');
  noErrors(g);
});
await test('2. Mana: no attempt at a spell whose colored mana it doesn\'t have', async () => {
  const g = await table([{ battlefield: ['Forest', 'Forest', 'Forest'], hand: ['Murder'] }, { battlefield: ['Hill Giant'] }]);
  ok(!g.canCast(P(g, 0), find(g, 0, 'Murder', 'hand')), 'the engine says Murder can\'t be cast with three Forests');
  const best = play(g, 0);
  decision({ state: 'three Forests; hand Murder ({1}{B}{B}); opponent has Hill Giant', legal: [], expected: null, actual: best?.why ?? null,
    why: 'There is no black mana: Murder is not a legal play, so the AI must not offer it at all.' });
});
await test('3. Mana: holding up a counterspell instead of spending the mana on removal for a minor creature', async () => {
  const g = await table([{ battlefield: ['Island', 'Island', 'Swamp', 'Swamp'], hand: ['Counterspell', 'Murder'] }, { battlefield: ['Llanowar Elves', ...Array(6).fill('Mountain')], hand: ['Shivan Dragon'] }]);
  const m1 = play(g, 0, 'main1'), m2 = play(g, 0, 'main2');
  decision({ state: 'four lands (UU and BB); hand Counterspell and Murder (one or the other, not both); the opponent has only Llanowar Elves and six lands', legal: ['casts Murder (on Llanowar Elves)', 'pass'], expected: [null, null], actual: [m1?.why ?? null, m2?.why ?? null],
    why: 'Murder on a 1/1 mana creature is a poor trade, and it would leave too little for Counterspell when a real threat comes.' });
  // and the held mana is used when the threat arrives
  g.active = 1; g.phase = 'main1';
  await castBy(g, 1, 'Shivan Dragon');
  eq([!!find(g, 1, 'Shivan Dragon'), !!find(g, 0, 'Counterspell', 'graveyard')], [false, true], 'the Dragon was countered with the mana that was held');
  noErrors(g);
});
await test('4. Mana: generic costs are paid with mana the other spells don\'t need (Sol Ring, then Llanowar Elves)', async () => {
  const run = async rules => {
    const g = await table([{ battlefield: ['Forest', 'Mountain'], hand: ['Sol Ring', 'Llanowar Elves'] }, {}], { rules });
    await P(g, 0).agent.mainPhase(g, P(g, 0), 'main1');
    return P(g, 0).battlefield.filter(o => !o.fx.type.land).map(nm).sort();
  };
  decision({ state: 'Forest + Mountain; hand Sol Ring ({1}) and Llanowar Elves ({G})', legal: ['Sol Ring paid with the Forest (Elves can\'t follow)', 'Sol Ring paid with the Mountain (Elves follows)'], expected: ['Llanowar Elves', 'Sol Ring'], actual: await run(RULES),
    why: 'Paying Sol Ring\'s {1} with the Mountain keeps the Forest\'s {G} for Llanowar Elves: two spells this turn instead of one.' });
  eq(await run(18), ['Sol Ring'], 'rules 18 (old replays) still taps the Forest');
});

// ======================= threats
await test('5. Threats: the creature that would kill the AI next turn is removed before a bigger one that can\'t', async () => {
  const g = await table([{ battlefield: ['Swamp', 'Swamp', 'Swamp', 'Wall of Roots'], hand: ['Murder'], life: 5 }, { battlefield: ['Shivan Dragon'] }, { battlefield: ['Colossal Dreadmaw', 'Sol Ring', 'Rhystic Study', 'Phyrexian Arena'] }]);
  const a = P(g, 0).agent;
  decision({ state: 'AI at 5 life with Wall of Roots (0/5); P2 has Shivan Dragon (5/5 flying); P3 has Colossal Dreadmaw (6/6 trample) and three engines; hand Murder', legal: legalTargets(g, 0, 'Murder'), expected: 'Shivan Dragon', actual: nm(target(g, 0, 'Murder')?.obj),
    why: 'The Wall can\'t block a flyer, so the Dragon\'s next attack is lethal; the Wall holds the Dreadmaw to 1 trample damage. The bigger, more valuable creature is not the urgent one.' });
  eq([a.threatKind(g, P(g, 0), find(g, 1, 'Shivan Dragon')), a.threatKind(g, P(g, 0), find(g, 2, 'Colossal Dreadmaw')), a.threatKind(g, P(g, 0), find(g, 2, 'Rhystic Study'))], ['lethal', 'minor', 'engine'], 'threat kinds');
  // (rules 18 picked by value and the leader's rank)
  const g18 = await table([{ battlefield: ['Swamp', 'Swamp', 'Swamp', 'Wall of Roots'], hand: ['Murder'], life: 5 }, { battlefield: ['Shivan Dragon'] }, { battlefield: ['Colossal Dreadmaw', 'Hill Giant', 'Sol Ring', 'Rhystic Study', 'Phyrexian Arena'] }], { rules: 18 });
  ok(['Colossal Dreadmaw', 'Hill Giant', 'Shivan Dragon'].includes(nm(target(g18, 0, 'Murder')?.obj)), 'rules 18 still chooses a creature');
});
await test('6. Threats: a combo piece comes before a big creature', async () => {
  const g = await table([{ battlefield: ['Forest', 'Forest', 'Forest'], hand: ['Beast Within'] }, { battlefield: ['Sanguine Bond', 'Exquisite Blood'] }, { battlefield: ['Colossal Dreadmaw'] }]);
  const t = nm(target(g, 0, 'Beast Within')?.obj);
  decision({ state: 'P2 has Sanguine Bond and Exquisite Blood (together they drain everyone on any life gain); P3 has Colossal Dreadmaw; hand Beast Within', legal: legalTargets(g, 0, 'Beast Within'), expected: true, actual: ['Sanguine Bond', 'Exquisite Blood'].includes(t),
    why: `Either enchantment breaks a combo that ends the game; the 6/6 is only a creature. Chosen: ${t}.` });
  eq(P(g, 0).agent.threatKind(g, P(g, 0), find(g, 1, 'Sanguine Bond')), 'combo', 'threat kind');
});
await test('7. Threats: removal never aims at a target its own words forbid', async () => {
  const g = await table([{ battlefield: ['Swamp', 'Swamp'], hand: ['Doom Blade'] }, { battlefield: ['Typhoid Rats', 'Vampire Nighthawk'] }]);
  decision({ state: 'hand Doom Blade ("destroy target nonblack creature"); the opponent has only black creatures', legal: legalTargets(g, 0, 'Doom Blade'), expected: [null, null], actual: [nm(target(g, 0, 'Doom Blade')?.obj), play(g, 0)?.why ?? null],
    why: 'Both creatures are black: Doom Blade has no legal target, so it is neither targeted nor cast.' });
  const g2 = await table([{ battlefield: ['Swamp', 'Forest'], hand: ['Abrupt Decay'] }, { battlefield: ['Shivan Dragon', 'Llanowar Elves'] }]);
  decision({ state: 'hand Abrupt Decay (mana value 3 or less); opponent has Shivan Dragon (6) and Llanowar Elves (1)', legal: legalTargets(g2, 0, 'Abrupt Decay'), expected: 'Llanowar Elves', actual: nm(target(g2, 0, 'Abrupt Decay')?.obj),
    why: 'The Dragon is the bigger threat but has mana value 6: only the Elves is a legal target.' });
});
await test('8. Threats: a spell that can\'t be countered is recognised (Cavern of Souls, "next spell", Veil of Summer)', async () => {
  const g = await table([{ battlefield: Array(6).fill('Mountain'), hand: ['Shivan Dragon'] }, { battlefield: ['Island', 'Island'], hand: ['Counterspell'] }]);
  const a = P(g, 1).agent;
  const item = { o: find(g, 0, 'Shivan Dragon', 'hand'), p: P(g, 0), targets: [], effects: [], ability: false };
  ok(a.wantCountered(g, P(g, 1), item), 'a plain Shivan Dragon is worth countering');
  eq([a.wantCountered(g, P(g, 1), { ...item, uncounterable: true }), (P(g, 0).shieldTurn = g.turn, a.wantCountered(g, P(g, 1), item))], [false, false], 'uncounterable as cast; caster shielded this turn');
  P(g, 0).shieldTurn = 0;
  eq(a.wantCountered(g, P(g, 1), item), true, 'back to counterable');
});

// ======================= combat
await test('9. Combat: no attack into a blocker that wins the fight', async () => {
  const g = await table([{ battlefield: ['Grizzly Bears'] }, { battlefield: ['Hill Giant'] }]);
  ready(g, 0);
  decision({ state: 'AI has Grizzly Bears (2/2); the opponent has an untapped Hill Giant (3/3) at 40 life', legal: ['attack with Grizzly Bears', 'no attack'], expected: [], actual: attacks(g, 0),
    why: 'The Giant blocks and kills the Bears without dying; 2 damage to a player at 40 isn\'t worth a creature.' });
});
await test('10. Combat: attacking when nothing can block (and the damage is dealt by the real combat)', async () => {
  const g = await table([{ battlefield: ['Hill Giant'] }, { battlefield: ['Forest'] }]);
  ready(g, 0);
  decision({ state: 'AI has Hill Giant (3/3); the opponent has no creatures', legal: ['attack with Hill Giant', 'no attack'], expected: ['Hill Giant → P2'], actual: attacks(g, 0),
    why: 'Free damage: nothing can block, and the Giant isn\'t needed as a blocker against an empty board.' });
  const real = P(g, 0).agent.declareAttackers.bind(P(g, 0).agent);
  P(g, 0).agent.declareAttackers = real;
  await g.combat(P(g, 0)); await settle(g);
  eq(P(g, 1).life, 37, 'the real combat dealt 3');
});
await test('11. Combat: a legal chump block against a lethal attacker', async () => {
  const g = await table([{ battlefield: ['Hill Giant'] }, { battlefield: ['Grizzly Bears'], life: 3 }]);
  const blocks = await combat(g, 0, ['Hill Giant'], 1);
  decision({ state: 'AI at 3 life with Grizzly Bears; Hill Giant (3/3) attacks it', legal: ['block with Grizzly Bears', 'no block (dies)'], expected: ['Grizzly Bears blocks Hill Giant'], actual: blocks.map(x => `${nm(x.b)} blocks ${nm(x.a)}`),
    why: 'Not blocking loses the game; losing the Bears doesn\'t.' });
  ok(blocks.every(x => x.legal), 'the block was legal');
  eq([P(g, 1).lost, P(g, 1).life], [false, 3], 'it survived');
  noErrors(g);
});
await test('12. Combat: deathtouch: a 1/1 deathtouch blocker trades with a 6/6; no attack into deathtouch', async () => {
  const g = await table([{ battlefield: ['Colossal Dreadmaw'] }, { battlefield: ['Typhoid Rats', 'Grizzly Bears'] }]);
  const blocks = await combat(g, 0, ['Colossal Dreadmaw'], 1);
  decision({ state: 'Colossal Dreadmaw (6/6 trample) attacks; the AI has Typhoid Rats (1/1 deathtouch) and Grizzly Bears', legal: ['Rats block', 'Bears block', 'both block', 'no block'], expected: ['Typhoid Rats blocks Colossal Dreadmaw'], actual: blocks.map(x => `${nm(x.b)} blocks ${nm(x.a)}`),
    why: 'Deathtouch kills the Dreadmaw for a 1-mana creature; the Bears would die for nothing.' });
  eq([!!find(g, 0, 'Colossal Dreadmaw'), P(g, 1).life], [false, 35], 'the Dreadmaw died; 5 trample damage got through');
  const g2 = await table([{ battlefield: ['Hill Giant'] }, { battlefield: ['Typhoid Rats'] }]);
  ready(g2, 0);
  decision({ state: 'AI has Hill Giant (3/3); the opponent has Typhoid Rats (1/1 deathtouch)', legal: ['attack', 'no attack'], expected: [], actual: attacks(g2, 0),
    why: 'The Rats block and kill the Giant: a 4-mana creature for a 1-mana one.' });
  noErrors(g);
});
await test('13. Combat: first strike and double strike: a double striker attacks into a 1/1, which doesn\'t block it', async () => {
  const g = await table([{ battlefield: ['Boros Swiftblade'] }, { battlefield: ['Llanowar Elves'] }]);
  ready(g, 0);
  decision({ state: 'AI has Boros Swiftblade (1/2 double strike); the opponent has Llanowar Elves (1/1)', legal: ['attack', 'no attack'], expected: ['Boros Swiftblade → P2'], actual: attacks(g, 0),
    why: 'If the Elves block, first-strike damage kills them before they deal any: the attack is safe.' });
  const blocks = await combat(g, 0, ['Boros Swiftblade'], 1);
  decision({ state: 'Boros Swiftblade attacks; the AI defends with Llanowar Elves', legal: ['block', 'no block'], expected: [], actual: blocks.map(x => `${nm(x.b)} blocks ${nm(x.a)}`),
    why: 'The Elves would die in the first-strike step without dealing damage: the block only loses a creature.' });
  eq(P(g, 1).life, 38, 'two strikes of 1');
});
await test('14. Combat: flying, reach, menace and trample are respected', async () => {
  const g = await table([{ battlefield: ['Serra Angel', 'Sengir Vampire'] }, { battlefield: ['Grizzly Bears', 'Giant Spider'], life: 6 }]);
  const blocks = await combat(g, 0, ['Serra Angel', 'Sengir Vampire'], 1);
  ok(blocks.every(x => x.legal) && !blocks.some(x => nm(x.b) === 'Grizzly Bears'), `only reach can block flyers: ${blocks.map(x => nm(x.b))}`);
  decision({ state: 'Serra Angel (4/4 flying) and Sengir Vampire (4/4 flying) attack the AI at 6 life; it has Grizzly Bears and Giant Spider (2/4 reach)', legal: ['Spider blocks one flyer', 'no block'], expected: 1, actual: blocks.length,
    why: '8 damage would kill; the Spider (the only creature that can block a flyer) blocks one, and the AI lives at 2.' });
  eq(P(g, 1).lost, false, 'alive');
  const g2 = await table([{ battlefield: ['Professional Face-Breaker'] }, { battlefield: ['Grizzly Bears', 'Wall of Roots'], life: 2 }]);
  const b2 = await combat(g2, 0, ['Professional Face-Breaker'], 1);
  decision({ state: 'Professional Face-Breaker (2/3 menace) attacks the AI at 2 life; it has Grizzly Bears and Wall of Roots', legal: ['both block', 'no block'], expected: 2, actual: b2.length,
    why: 'Menace needs two blockers, and 2 damage is lethal: both block.' });
  eq(P(g2, 1).lost, false, 'alive');
  const g3 = await table([{ battlefield: ['Colossal Dreadmaw'] }, { battlefield: ['Wall of Omens'], life: 40 }]);
  await combat(g3, 0, ['Colossal Dreadmaw'], 1);
  eq(P(g3, 1).life, 38, 'trample: 2 of the 6 over the Wall\'s toughness of 4');
  noErrors(g); noErrors(g2); noErrors(g3);
});

// ======================= interaction
await test('15. Interaction: the AI counters a big threat cast by an opponent', async () => {
  const g = await table([{ battlefield: Array(6).fill('Mountain'), hand: ['Shivan Dragon'] }, { battlefield: ['Island', 'Island'], hand: ['Counterspell'] }]);
  await castBy(g, 0, 'Shivan Dragon');
  decision({ state: 'the opponent casts Shivan Dragon; the AI has Counterspell and UU open', legal: ['Counterspell', 'pass'], expected: 'countered', actual: find(g, 0, 'Shivan Dragon', 'graveyard') ? 'countered' : 'resolved',
    why: 'A 6-mana 5/5 flyer is a major threat and the AI has nothing else to save the counter for.' });
  noErrors(g);
});
await test('16. Interaction: the AI answers a triggered ability on the stack (Stifle, or protection)', async () => {
  const g = await table([{ battlefield: Array(4).fill('Swamp'), hand: ['Ravenous Chupacabra'] }, { battlefield: ['Island', 'Shivan Dragon'], hand: ['Stifle'] }]);
  await castBy(g, 0, 'Ravenous Chupacabra');
  decision({ state: 'the opponent\'s Ravenous Chupacabra enters, its trigger aimed at the AI\'s Shivan Dragon; the AI holds Stifle', legal: ['Stifle the trigger', 'pass'], expected: 'Dragon kept', actual: find(g, 1, 'Shivan Dragon') ? 'Dragon kept' : 'Dragon destroyed',
    why: 'Countering the trigger saves the AI\'s best creature for one mana.' });
  ok(lines(g).some(l => /Stifle targeting Ravenous Chupacabra/.test(l)), 'Stifle was cast at the trigger');
  const g2 = await table([{ battlefield: Array(4).fill('Swamp'), hand: ['Ravenous Chupacabra'] }, { battlefield: ['Forest', 'Shivan Dragon'], hand: ['Tamiyo\'s Safekeeping'] }]);
  await castBy(g2, 0, 'Ravenous Chupacabra');
  eq(!!find(g2, 1, 'Shivan Dragon'), true, 'protected with Tamiyo\'s Safekeeping instead');
  noErrors(g); noErrors(g2);
});
await test('17. Interaction: the AI passes priority on a spell not worth answering', async () => {
  const g = await table([{ battlefield: ['Forest', 'Forest'], hand: ['Grizzly Bears'] }, { battlefield: ['Island', 'Island'], hand: ['Counterspell'] }]);
  const asked = [];
  const real = P(g, 1).agent.respondAt.bind(P(g, 1).agent);
  P(g, 1).agent.respondAt = (gg, qq, it) => { const r = real(gg, qq, it); asked.push(r ? 'acts' : 'passes'); return r; };
  await castBy(g, 0, 'Grizzly Bears');
  decision({ state: 'the opponent casts Grizzly Bears; the AI holds Counterspell', legal: ['Counterspell', 'pass'], expected: ['passes'], actual: asked,
    why: 'A 2/2 isn\'t worth a counterspell; keeping it for a real threat is better.' });
  eq([!!find(g, 0, 'Grizzly Bears'), !!find(g, 1, 'Counterspell', 'hand')], [true, true], 'the Bears resolved and the counter was kept');
});
await test('18. Interaction: no counterspell at a spell that can\'t be countered', async () => {
  for (const [label, seats, setupFn] of [
    ['next spell can\'t be countered', [{ battlefield: Array(6).fill('Mountain'), hand: ['Shivan Dragon'] }, { battlefield: ['Island', 'Island'], hand: ['Counterspell'] }], g => { P(g, 0).uncounterTurn = g.turn; }],
    ['paid with Cavern of Souls', [{ battlefield: [...Array(5).fill('Mountain'), 'Cavern of Souls'], hand: ['Shivan Dragon'] }, { battlefield: ['Island', 'Island'], hand: ['Counterspell'] }], () => {}],
  ]) {
    const g = await table(seats);
    setupFn(g);
    await castBy(g, 0, 'Shivan Dragon');
    decision({ state: `the opponent casts Shivan Dragon (${label}); the AI holds Counterspell`, legal: ['pass (Counterspell would do nothing)'], expected: 'Counterspell kept', actual: find(g, 1, 'Counterspell', 'hand') ? 'Counterspell kept' : 'Counterspell wasted',
      why: 'The spell can\'t be countered: casting Counterspell would only lose a card.' });
    ok(find(g, 0, 'Shivan Dragon'), 'the Dragon resolved');
  }
  // (rules 18 wasted it)
  const g18 = await table([{ battlefield: Array(6).fill('Mountain'), hand: ['Shivan Dragon'] }, { battlefield: ['Island', 'Island'], hand: ['Counterspell'] }], { rules: 18 });
  P(g18, 0).uncounterTurn = g18.turn;
  await castBy(g18, 0, 'Shivan Dragon');
  ok(find(g18, 1, 'Counterspell', 'graveyard'), 'rules 18 still casts it (old replays)');
});
await test('19. Interaction: no removal in response at a target its words forbid; a legal target is answered', async () => {
  const g = await table([{ battlefield: ['Forest', 'Typhoid Rats'], hand: ['Giant Growth'] }, { battlefield: ['Swamp', 'Swamp'], hand: ['Doom Blade'] }]);
  await castBy(g, 0, 'Giant Growth', { targets: [{ obj: find(g, 0, 'Typhoid Rats') }] });
  decision({ state: 'the opponent pumps its Typhoid Rats (black) with Giant Growth; the AI holds Doom Blade', legal: ['pass (Doom Blade can\'t target black creatures)'], expected: 'Doom Blade kept', actual: find(g, 1, 'Doom Blade', 'hand') ? 'Doom Blade kept' : 'Doom Blade used',
    why: 'The Rats are black: Doom Blade has no legal target.' });
  ok(!lines(g).some(l => /can't be cast/.test(l)), 'no refused cast either');
  const g2 = await table([{ battlefield: ['Forest', 'Shivan Dragon'], hand: ['Giant Growth'] }, { battlefield: ['Swamp', 'Swamp'], hand: ['Doom Blade'] }]);
  await castBy(g2, 0, 'Giant Growth', { targets: [{ obj: find(g2, 0, 'Shivan Dragon') }] });
  eq(!!find(g2, 0, 'Shivan Dragon', 'graveyard'), true, 'a nonblack Dragon being pumped is killed in response');
  // a creature already being removed isn't answered twice
  const g3 = await table([{ battlefield: ['Swamp', 'Swamp', 'Swamp'], hand: ['Murder'] }, { battlefield: ['Shivan Dragon', 'Hill Giant'], hand: ['Murder'] }, { battlefield: ['Island'] }]);
  g3.stack.push({ o: find(g3, 1, 'Murder', 'hand'), p: P(g3, 2), targets: [{ obj: find(g3, 1, 'Shivan Dragon') }], effects: card('Murder').fx.spell, ability: false });
  decision({ state: 'a Murder aimed at P2\'s Shivan Dragon is already on the stack; the AI chooses a target for its own Murder', legal: ['Shivan Dragon', 'Hill Giant'], expected: 'Hill Giant', actual: nm(target(g3, 0, 'Murder')?.obj),
    why: 'The Dragon is already going; a second removal on it would be wasted.' });
  noErrors(g); noErrors(g2);
});

// ======================= combos and multiplayer
await test('20. Combos: an executable combo is played out with the real cards and wins', async () => {
  const g = await table([{ battlefield: ['Island', 'Island', 'Swamp'], hand: ['Thassa\'s Oracle', 'Demonic Consultation'] }, {}]);
  const best = play(g, 0);
  decision({ state: 'UUB open; hand Thassa\'s Oracle and Demonic Consultation', legal: options(best).concat(['the combo']), expected: 'combo', actual: best?.s >= 500 ? 'combo' : best?.why,
    why: 'Consultation exiles the library, then the Oracle\'s trigger wins: every piece is in hand and paid for.' });
  await P(g, 0).agent.mainPhase(g, P(g, 0), 'main1'); await settle(g);
  eq([g.over, g.winner?.idx], [true, 0], 'won through the cards themselves');
  ok(lines(g).some(l => /casts Demonic Consultation/.test(l)) && lines(g).some(l => /casts Thassa's Oracle/.test(l)), 'both cards were cast');
});
await test('21. Combos: not started when a prerequisite is missing (mana for the second piece)', async () => {
  const g = await table([{ battlefield: ['Swamp', 'Island'], hand: ['Thassa\'s Oracle', 'Demonic Consultation'] }, {}]);
  await P(g, 0).agent.mainPhase(g, P(g, 0), 'main1'); await settle(g);
  decision({ state: 'only Swamp + Island; hand Thassa\'s Oracle ({U}{U}) and Demonic Consultation ({B})', legal: ['cast Consultation alone (exiles the library, no win)', 'wait'], expected: [false, 10], actual: [g.over, P(g, 0).library.length],
    why: 'Without UU after Consultation the Oracle can\'t follow: casting Consultation would exile the AI\'s own library for nothing.' });
});
await test('22. Win: the AI takes a lethal line over a strong play', async () => {
  const g = await table([{ battlefield: Array(7).fill('Mountain'), hand: ['Lightning Bolt', 'Shivan Dragon'] }, { life: 3, battlefield: ['Giant Spider'] }]);
  const best = play(g, 0);
  decision({ state: 'seven Mountains; hand Lightning Bolt and Shivan Dragon; the opponent is at 3 life', legal: options(best), expected: 'casts Lightning Bolt', actual: best?.why,
    why: 'Bolt to the face wins now; the Dragon only wins later.' });
  await best.run(); await settle(g);
  eq([g.over, g.winner?.idx], [true, 0], 'won');
});
await test('23. Multiplayer: each opponent judged on their own board (who to attack, whose creature to remove)', async () => {
  const g = await table([{ battlefield: ['Hill Giant'] }, { life: 3 }, { life: 40 }]);
  ready(g, 0);
  decision({ state: 'AI has Hill Giant; P2 is at 3 life, P3 at 40, neither has creatures', legal: ['attack P2', 'attack P3', 'no attack'], expected: ['Hill Giant → P2'], actual: attacks(g, 0),
    why: 'Three damage eliminates P2: one fewer opponent.' });
  const g2 = await table([{ battlefield: ['Swamp', 'Swamp', 'Swamp', 'Wall of Roots'], hand: ['Murder'], life: 5 }, { battlefield: ['Colossal Dreadmaw', 'Sol Ring', 'Rhystic Study'] }, { battlefield: ['Shivan Dragon'] }, { battlefield: ['Grizzly Bears'] }]);
  const a = P(g2, 0).agent;
  eq([1, 2, 3].map(i => a.nextAttackOn(g2, P(g2, 0), P(g2, i))), [1, 5, 0], 'each opponent\'s next attack on the AI, worked out separately');
  decision({ state: 'four players; the AI at 5 life with Wall of Roots; P2 Dreadmaw and engines, P3 Shivan Dragon, P4 Grizzly Bears (the Wall stops it)', legal: legalTargets(g2, 0, 'Murder'), expected: 'Shivan Dragon', actual: nm(target(g2, 0, 'Murder')?.obj),
    why: 'Only P3 can kill the AI next turn, whichever seat they sit in.' });
});
await test('24. Commander: commander damage is counted per commander: block at 18, not at 0', async () => {
  const g = await table([{ commander: 'Krenko, Mob Boss' }, { battlefield: ['Grizzly Bears'] }]);
  const k = find(g, 0, 'Krenko, Mob Boss');
  P(g, 1).cmdDamage[k.iid] = 18;
  ready(g, 0);
  decision({ state: 'Krenko (3/3 commander) attacks; the AI at 40 life has taken 18 commander damage from it; it has Grizzly Bears', legal: ['block', 'no block'], expected: ['Grizzly Bears'], actual: blocksOf(g, 1, attacking(g, 0, ['Krenko, Mob Boss'], 1)).map(x => nm(x.b)),
    why: '3 more from the same commander is 21: the AI loses at 40 life unless it blocks.' });
  const g2 = await table([{ commander: 'Krenko, Mob Boss' }, { battlefield: ['Grizzly Bears'] }]);
  ready(g2, 0);
  decision({ state: 'the same attack with no commander damage taken yet', legal: ['block', 'no block'], expected: [], actual: blocksOf(g2, 1, attacking(g2, 0, ['Krenko, Mob Boss'], 1)).map(x => nm(x.b)),
    why: '3 damage at 40 life isn\'t worth a creature that dies without killing the 3/3.' });
  // noncombat damage from a commander adds nothing
  g2.damagePlayer(P(g2, 1), 20, find(g2, 0, 'Krenko, Mob Boss'), false);
  eq(P(g2, 1).cmdDamage[k.iid] ?? 0, 0, 'noncombat damage is not commander damage');
});

// ======================= reliability
await test('25. Reliability: look-ahead plays on a copy; the real game is unchanged and its dice are untouched', async () => {
  const mk = () => table([{ battlefield: ['Forest', 'Forest', 'Mountain', 'Mountain', 'Grizzly Bears'], hand: ['Hill Giant', 'Lightning Bolt', 'Llanowar Elves'] }, { battlefield: ['Giant Spider', 'Forest'], hand: ['Giant Growth'] }]);
  const g = await mk(), h = await mk();
  P(g, 0).agent = new Agent('balanced', { lookahead: true });
  const before = stateKey(g);
  const best = await lookAheadPlay(P(g, 0).agent, g, P(g, 0), 'main1');
  ok(best, 'the look-ahead made a choice');
  eq(stateKey(g), before, 'the real game after the look-ahead');
  eq([g.rand(), g.rand()], [h.rand(), h.rand()], 'the game\'s random numbers are where they were');
  ok(await best.run(), 'the choice is legal in the real game');
});
await test('26. Reliability: no decision reads hidden cards (opponents\' hands and libraries changed: the same choices)', async () => {
  const mk = async hidden => {
    const g = await table([{ battlefield: ['Swamp', 'Swamp', 'Swamp', 'Island', 'Island', 'Wall of Roots'], hand: ['Murder', 'Counterspell', 'Grizzly Bears'], life: 5 }, { battlefield: ['Shivan Dragon'], hand: hidden }, { battlefield: ['Colossal Dreadmaw'], hand: hidden }]);
    ready(g, 1);
    return g;
  };
  const a = await mk(['Lightning Bolt', 'Counterspell', 'Fog']), b = await mk(['Grizzly Bears', 'Forest']);
  const pick = async g => {
    const p0 = P(g, 0), ag = p0.agent;
    return { play: ag.bestPlay(g, p0, 'main1')?.why, murder: nm(target(g, 0, 'Murder')?.obj), blocks: blocksOf(g, 0, attacking(g, 2, ['Colossal Dreadmaw'], 0)).map(x => nm(x.b)) };
  };
  eq(await pick(a), await pick(b), 'the same decisions whatever the hidden cards are');
});
await test('27. Reliability: an action the engine keeps refusing ends the phase after three tries, not in a loop', async () => {
  const g = await table([{ battlefield: Array(6).fill('Forest'), hand: ['Grizzly Bears', 'Llanowar Elves', 'Giant Spider'] }, {}]);
  let tries = 0;
  g.cast = async () => { tries++; return false; };
  const t0 = Date.now();
  await P(g, 0).agent.mainPhase(g, P(g, 0), 'main1');
  eq(tries, 3, 'attempts');
  ok(Date.now() - t0 < 2000, 'finished quickly');
});
await test('28. Reliability: decisions on a 240-permanent, four-player board stay fast', async () => {
  const big = [...Array(40).fill('Grizzly Bears'), ...Array(20).fill('Forest')];
  const g = await table([{ battlefield: big, hand: ['Hill Giant', 'Murder', 'Lightning Bolt'] }, { battlefield: big }, { battlefield: big }, { battlefield: big }]);
  for (const q of g.players) ready(g, q.idx);
  const time = fn => { const t = Date.now(); const r = fn(); return [r, Date.now() - t]; };
  const [atk, ta] = time(() => P(g, 0).agent.declareAttackers(g, P(g, 0)));
  const [, tp] = time(() => P(g, 0).agent.bestPlay(g, P(g, 0), 'main1'));
  const [, tt] = time(() => target(g, 0, 'Murder'));
  const ats = P(g, 0).battlefield.filter(o => o.fx.type.creature).slice(0, 10);
  ats.forEach(o => { o.attacking = 1; });
  const [, tb] = time(() => blocksOf(g, 1, ats));
  ok(Array.isArray(atk), 'attacks chosen');
  ok(ta + tp + tt + tb < 4000, `attack ${ta} ms, play ${tp} ms, target ${tt} ms, blocks ${tb} ms`);
});
await test('29. Reliability: after a refused action the AI picks again and makes its other plays', async () => {
  const run = async rules => {
    const g = await table([{ battlefield: [...Array(4).fill('Mountain'), 'Forest', 'Forest'], hand: ['Hill Giant', 'Grizzly Bears'] }, {}], { rules });
    const real = g.cast.bind(g);
    let refused = 0;
    g.cast = async (p, o, c) => { if (o.card.name === 'Hill Giant') { refused++; return false; } return real(p, o, c); };
    await P(g, 0).agent.mainPhase(g, P(g, 0), 'main1');
    return [refused, P(g, 0).battlefield.filter(o => !o.fx.type.land).map(nm)];
  };
  decision({ state: 'six lands; hand Hill Giant and Grizzly Bears; the engine refuses Hill Giant', legal: ['Grizzly Bears'], expected: [1, ['Grizzly Bears']], actual: await run(RULES),
    why: 'One refused play shouldn\'t end the turn: Grizzly Bears can still be cast.' });
  eq(await run(18), [1, []], 'rules 18 (old replays) stopped there');
});
await test('30. Difficulty: Beginner plays worse than Strong, with the same rules, mana and cards', async () => {
  const mk = async (strength, seed) => {
    const g = await table([{ battlefield: Array(7).fill('Mountain'), hand: ['Lightning Bolt', 'Shivan Dragon', 'Hill Giant'] }, { life: 3, battlefield: ['Giant Spider'] }], { seed });
    P(g, 0).agent = Object.assign(new Agent('balanced', { noise: strength.noise }), { handicap: strength.handicap });
    return g;
  };
  const counts = { strong: { lethal: 0, legal: 0 }, beginner: { lethal: 0, legal: 0 } };
  for (const [name, s] of [['strong', { noise: 0, handicap: 0 }], ['beginner', { noise: 0.35, handicap: 1 }]]) {
    for (let seed = 1; seed <= 12; seed++) {
      const g = await mk(s, seed);
      const before = { life: P(g, 0).life, hand: P(g, 0).hand.length, mana: g.availableMana(P(g, 0)), lib: P(g, 0).library.length };
      const best = play(g, 0);
      eq({ life: P(g, 0).life, hand: P(g, 0).hand.length, mana: g.availableMana(P(g, 0)), lib: P(g, 0).library.length }, before, 'deciding changes nothing');
      if (!best) { counts[name].legal++; continue; }
      if (best.why === 'casts Lightning Bolt') counts[name].lethal++;
      ok(await best.run(), `${name}: the engine accepted ${best.why}`);
      counts[name].legal++;
    }
  }
  decision({ state: 'the lethal-Bolt board from test 22, decided 12 times by each strength', legal: ['Lightning Bolt (wins)', 'Shivan Dragon', 'Hill Giant', 'stop'], expected: { strong: 12, beginnerBelow: true, allLegal: true },
    actual: { strong: counts.strong.lethal, beginnerBelow: counts.beginner.lethal < 12, allLegal: counts.strong.legal === 12 && counts.beginner.legal === 12 },
    why: `Strong finds the win every time; Beginner sometimes plays something else or stops (found it ${counts.beginner.lethal} of 12). Both only ever make legal plays.` });
});

// ====================================================================== rules 23: politics and attacks by level
const styled = (g, i, style) => { const a = new Agent(style); P(g, i).agent = a; return a; };
await test('31. Attacks by level: a cEDH pilot keeps its mana creature home against players with shields up, but swings at the one who paid life for Ad Nauseam', async () => {
  const seats = () => [{ battlefield: ['Llanowar Elves', 'Island'] }, { battlefield: ['Island', 'Island', 'Island'], hand: ['Opt', 'Opt'] }, { battlefield: ['Swamp', 'Swamp', 'Swamp'], hand: ['Opt', 'Opt'] }];
  const g = await table(seats()); ready(g, 0); styled(g, 0, 'cedh');
  const kept = attacks(g, 0);
  const h = await table(seats()); ready(h, 0); styled(h, 0, 'cedh');
  P(h, 2).castNames.add('Ad Nauseam');
  const at = attacks(h, 0);
  decision({ state: 'cEDH pilot with Llanowar Elves; P2 and P3 have no creatures and three lands up; then P3 has cast Ad Nauseam', legal: ['no attack', 'attack P2', 'attack P3'],
    expected: [[], ['Llanowar Elves → P3']], actual: [kept, at], why: 'cEDH keeps the board it wins with (mana, engines, combo pieces) while shields are up, and punishes a player who paid life to win' });
});
await test('32. Attacks by level: a casual pilot goes after the player with no blockers, then the biggest threat', async () => {
  const g = await table([{ battlefield: ['Hill Giant'] }, { battlefield: ['Grizzly Bears'] }, { battlefield: [] }]); ready(g, 0); styled(g, 0, 'balanced');
  const open = attacks(g, 0);
  const h = await table([{ battlefield: ['Hill Giant'] }, { battlefield: ['Sol Ring', 'Mana Crypt', 'Rhystic Study', 'Island', 'Island'] }, { battlefield: ['Island'] }]); ready(h, 0); styled(h, 0, 'balanced');
  const big = attacks(h, 0);
  decision({ state: 'balanced pilot, a 3/3; P2 has a 2/2 blocker and P3 none; then neither has blockers and P2 has the stronger board', legal: ['attack P2', 'attack P3', 'no attack'],
    expected: [['Hill Giant → P3'], ['Hill Giant → P2']], actual: [open, big], why: 'casual pilots hit the open player, and with nobody blocking, the biggest threat' });
});
await test('33. Redirect: the targeted bot points a person\'s removal at the bigger threat; the person decides (rules 23; not at rules 22)', async () => {
  for (const rules of [23, 22]) {
    const g = await table([{ battlefield: ['Plains'], hand: ['Swords to Plowshares'] }, { battlefield: ['Grizzly Bears'] }, { battlefield: ['Craterhoof Behemoth'] }], { rules });
    const asked = [];
    P(g, 0).agent = new HumanAgent('balanced', { ask: async (html, o = {}) => { asked.push(String(html).replace(/<[^>]+>/g, '')); return { button: (o.buttons || []).find(b => b.value === true) ? true : 'pass' }; }, key: () => null, replaying: false });
    ok(await g.cast(P(g, 0), find(g, 0, 'Swords to Plowshares', 'hand'), { targets: [{ obj: find(g, 1, 'Grizzly Bears') }] }), 'cast');
    await settle(g);
    if (rules === 23) {
      ok(asked.some(t => /P2 asks you to aim Swords to Plowshares at Craterhoof Behemoth/.test(t)), `asked: ${asked.join(' / ')}`);
      eq([!!find(g, 1, 'Grizzly Bears'), !!find(g, 2, 'Craterhoof Behemoth')], [true, false], 'Craterhoof exiled instead');
    } else eq([!!find(g, 1, 'Grizzly Bears'), asked.length], [false, 0], 'rules 22 (old replays): no offer, the Bears are exiled');
    noErrors(g);
  }
});
await test('34. No-win deal: offered to the likeliest counterspell holder, the partner lets the spell resolve, and the proposer doesn\'t go off while promising', async () => {
  const g = await table([{ battlefield: ['Island', 'Island', 'Island', 'Zirda, the Dawnwaker', 'Basalt Monolith'], hand: ['Rhystic Study', 'Walking Ballista'] },
    { battlefield: ['Island', 'Island', 'Island'], hand: ['Counterspell', 'Opt', 'Opt'] }, { battlefield: ['Forest'], hand: ['Opt'] }]);
  styled(g, 0, 'combo'); styled(g, 1, 'cedh');
  // (the combo is held back for the deal check, then promised away)
  P(g, 0).agent.readyCombos = () => [];
  P(g, 1).countersCast = 1;
  const offer = P(g, 0).agent.proposeDeal(g, P(g, 0));
  decision({ state: 'combo pilot with Rhystic Study in hand and no win this turn; P2 has three Islands up and three cards', legal: ['no deal', 'no-win deal with P2', 'no-win deal with P3'],
    expected: 'noWin → P2', actual: offer ? `${offer.kind} → P${offer.to.idx + 1}` : 'no deal', why: 'ask the player most likely to hold a counterspell, while the promise costs nothing' });
  g.deals.push({ a: 0, b: 1, kind: 'noWin', until: g.round + 1, rounds: 1, broken: false, madeTurn: g.turn });
  const item = { o: find(g, 0, 'Rhystic Study', 'hand'), p: P(g, 0), effects: [], targets: [], name: 'Rhystic Study' };
  eq(P(g, 1).agent.respond(g, P(g, 1), item), null, 'P2 lets it resolve (holding Counterspell)');
  delete P(g, 0).agent.readyCombos;
  eq(P(g, 0).agent.readyCombos(g, P(g, 0), 'main1').length, 0, 'P1 keeps the promise: no combo offered to itself');
});
await test('35. Draws: a bot agrees only when the table is locked as far as it can tell and it has no win of its own', async () => {
  const seats = () => [0, 1, 2].map(() => ({ battlefield: ['Island', 'Island', 'Island'], hand: ['Counterspell', 'Opt', 'Opt'] }));
  const g = await table(seats(), { round: 8 });
  for (const i of [0, 1, 2]) { styled(g, i, 'cedh'); P(g, i).countersCast = 2; }
  const yes = P(g, 1).agent.considerDraw(g, P(g, 1), P(g, 0));
  const h = await table(seats(), { round: 8 });
  for (const i of [0, 1, 2]) { styled(h, i, 'cedh'); P(h, i).countersCast = 2; }
  P(h, 1).hand.splice(P(h, 1).hand.findIndex(o => o.card.name === 'Counterspell'), 1);
  const noInteraction = P(h, 1).agent.considerDraw(h, P(h, 1), P(h, 0));
  decision({ state: 'three cEDH players, all with Islands up and counterspells shown; P2 holds Counterspell, then doesn\'t', legal: ['agree', 'decline'],
    expected: [true, false], actual: [yes, noInteraction], why: 'a draw by agreement is for a table where nobody can win through the interaction held up' });
});
// (rules 57, studio S2-1: cases found by the ai-evaluator in seeded cEDH games, 2026-12-06)
await test('36. Combos: Thassa\'s Oracle is held while its trigger can\'t win and Consultation is still to come (rules 57)', async () => {
  const board = rules => table([{ battlefield: ['Island', 'Island', 'Underground Sea'], hand: ["Thassa's Oracle"], library: ['Demonic Consultation', 'Tainted Pact', 'Mystic Remora'], filler: 50 }, { battlefield: ['Plains'] }], { rules });
  const g = await board(undefined); styled(g, 0, 'cedh');
  const best = play(g, 0);
  const o = await board(56); styled(o, 0, 'cedh');
  decision({ state: "UUB up; hand Thassa's Oracle only; 53-card library holding Demonic Consultation and Tainted Pact", legal: options(best), expected: [null, "casts Thassa's Oracle"], actual: [best?.why ?? null, play(o, 0)?.why ?? null],
    why: "Oracle's trigger needs devotion to blue at least the library size (3 < 53): cast now it is a 1/3 and the Oracle + Consultation win is gone. Rules 56 replays keep the old play." });
  noErrors(g);
});
await test('37. Combos: Demonic Consultation is not cast as a plain tutor (rules 57)', async () => {
  const g = await table([{ battlefield: ['Underground Sea', 'Swamp', 'Island'], hand: ['Demonic Consultation', 'Fellwar Stone', 'Sanguine Bond'], library: ['Grim Monolith', 'Exquisite Blood', 'Rhystic Study', 'Mystic Remora'], filler: 40 }, { battlefield: ['Plains'] }]);
  styled(g, 0, 'cedh');
  const best = play(g, 0);
  decision({ state: '3 lands; hand Consultation, Fellwar Stone, Sanguine Bond; no Oracle or Laboratory Maniac', legal: options(best), expected: 'casts Fellwar Stone', actual: best?.why,
    why: 'Consultation exiles half the library on average, and all of it when the named card is in the first six; without a win from an empty library that loses to the next draw.' });
  noErrors(g);
});
await test('39. Necropotence: the AI pays only for cards it can keep (rules 57)', async () => {
  const paid = async rules => {
    const g = await table([{ battlefield: ['Necropotence', 'Swamp', 'Swamp', 'Swamp'], hand: ['Counterspell', 'Brainstorm', 'Island', 'Ponder', 'Force of Will'], life: 40, filler: 40 }, {}], { phase: 'main2', rules });
    const life = P(g, 0).life;
    await g.necroAI45(P(g, 0)); await settle(g); noErrors(g);
    return life - P(g, 0).life;
  };
  decision({ state: 'Necropotence, 40 life, 5 cards in hand, second main phase', legal: ['pay 0 to 6 life'], expected: [2, 6], actual: [await paid(undefined), await paid(56)],
    why: 'The cards arrive at the end step and cleanup discards down to 7: life paid beyond 7 minus the hand buys nothing and discards good cards. Rules 56 replays keep paying 6.' });
});

await test('40. Look-ahead: a tutor that finds a combo piece and a held counterspell count in the score (rules 58, AI-4)', async () => {
  const score = async (hand, rules) => {
    const g = await table([{ battlefield: ["Thassa's Oracle", 'Island', 'Swamp'], hand }, { battlefield: ['Island'] }], { rules });
    return positionScore(P(g, 1).agent, g, P(g, 1));
  };
  const gain = async rules => (await score(['Grizzly Bears'], rules)) - (await score(['Demonic Consultation'], rules));
  const counter = async rules => { const g = await table([{ battlefield: ['Island'], hand: ['Counterspell'] }, { battlefield: ["Thassa's Oracle"], hand: ['Demonic Consultation'] }], { rules }); const h = await table([{ battlefield: ['Island'], hand: ['Grizzly Bears'] }, { battlefield: ["Thassa's Oracle"], hand: ['Demonic Consultation'] }], { rules }); return positionScore(P(g, 0).agent, g, P(g, 0)) - positionScore(P(h, 0).agent, h, P(h, 0)); };
  const [g58, g57, c58, c57] = [await gain(undefined), await gain(57), await counter(undefined), await counter(57)];
  decision({ state: "an opponent with Thassa's Oracle on the battlefield: Demonic Consultation in their hand versus Grizzly Bears; a Counterspell held versus a Grizzly Bears",
    legal: ['score the position'], expected: [true, true], actual: [g58 - g57 >= 15, c58 - c57 >= 2],
    why: 'A tutor that finds the last combo piece used to look free (a card leaves the hand, a card arrives), so the look-ahead let it resolve; a counterspell was worth no more than any card, so spending it on a mana rock looked good. Rules 57 replays keep the old score.' });
});
await test('46. Look-ahead at a pod: the opponent closest to a combo counts in full (rules 59, ai-evaluator B2)', async () => {
  const drop = async rules => {
    const pod = async hand => { const g = await table([{ battlefield: ['Island'] }, { battlefield: ["Thassa's Oracle", 'Island', 'Swamp'], hand }, { battlefield: ['Forest'] }, { battlefield: ['Plains'] }], { rules }); return positionScore(P(g, 0).agent, g, P(g, 0)); };
    return (await pod(['Grizzly Bears'])) - (await pod(['Demonic Consultation']));
  };
  const [d59, d58] = [await drop(undefined), await drop(58)];
  decision({ state: "a four-player pod; one opponent has Thassa's Oracle and Demonic Consultation (a ready combo) versus Thassa's Oracle and a Grizzly Bears",
    legal: ['score the position'], expected: [true, true], actual: [d59 >= 22, d58 < 16],
    why: `Any one opponent's combo wins the game, so the closest one should weigh as much as in a duel. Rules 58 averaged it with the other opponents' scores: a ready combo cost the position ${d58.toFixed(1)} at a pod against 24 in a duel; rules 59 costs ${d59.toFixed(1)}. Rules 58 replays keep the old score.` });
});
await test('47. Pact of Negation: not cast without two blue sources for its upkeep, nor counting a tapped Mana Vault (rules 59, ai-evaluator)', async () => {
  const run = async (bf, rules) => {
    const g = await table([{ battlefield: ['Underground Sea', 'Bayou', 'Volcanic Island', 'Swamp', "Thassa's Oracle"], hand: ['Demonic Tutor'], library: ['Demonic Consultation'], filler: 40, style: 'cedh' },
      { battlefield: bf, hand: ['Pact of Negation'], filler: 40, style: 'cedh' }, { battlefield: ['Forest'], filler: 40 }, { battlefield: ['Plains'], filler: 40 }], { rules });
    const vault = find(g, 1, 'Mana Vault'); if (vault) vault.tapped = true;
    g.turn = 7;
    await g.cast(P(g, 0), find(g, 0, 'Demonic Tutor', 'hand'), {});
    await settle(g);
    noErrors(g);
    return find(g, 1, 'Pact of Negation', 'graveyard') ? 'casts Pact' : 'holds Pact';
  };
  const boards = [['Underground Sea', 'Sol Ring', 'Mountain', 'Swamp'], ['Forest', 'Forest', 'Sol Ring', 'Llanowar Elves'], ['Badlands', 'Island', 'Swamp', 'Mana Vault'], ['Island', 'Island', 'Swamp', 'Swamp', 'Mountain']];
  const actual = [];
  for (const bf of boards) actual.push(await run(bf));
  actual.push(await run(boards[0], 58));
  decision({ state: "a four-player pod; an opponent with Thassa's Oracle casts Demonic Tutor; the cEDH pilot holds Pact of Negation with (a) Underground Sea, Sol Ring, Mountain, Swamp; (b) Forest, Forest, Sol Ring, Llanowar Elves; (c) Badlands, Island, Swamp and a tapped Mana Vault; (d) Island, Island, Swamp, Swamp, Mountain; (e) board (a) at rules 58",
    legal: ['counter it with Pact of Negation', 'let it resolve'], expected: ['holds Pact', 'holds Pact', 'holds Pact', 'casts Pact', 'casts Pact'], actual,
    why: "Pact of Negation's {3}{U}{U} must be paid at the next upkeep or its caster loses. The affordability check counted 5 mana of any color and counted a tapped Mana Vault, which doesn't untap, so pilots died to their own Pact in 24 of 300 four-player cEDH games (seeds 90010, 90068, 90024, 90035). Rules 58 replays keep the old check." });
});
await test('48. Look-ahead: a Pact owed counts against the position (rules 59, ai-evaluator)', async () => {
  const score = async (bf, owes, rules) => { const g = await table([{ battlefield: bf }, { battlefield: ['Forest'] }, { battlefield: ['Plains'] }, { battlefield: ['Swamp'] }], { rules }); if (owes) P(g, 0).pacts = [{ cost: '{3}{U}{U}', from: g.turn, name: 'Pact of Negation' }]; return positionScore(P(g, 0).agent, g, P(g, 0)); };
  const cant = ['Underground Sea', 'Sol Ring', 'Mountain', 'Swamp'], can = ['Island', 'Island', 'Swamp', 'Swamp', 'Mountain'];
  const dropCant = (await score(cant, false)) - (await score(cant, true));
  const dropCan = (await score(can, false)) - (await score(can, true));
  const drop58 = (await score(cant, false, 58)) - (await score(cant, true, 58));
  decision({ state: 'a pod; the pilot owes {3}{U}{U} for Pact of Negation with one blue source (cannot pay), then with two Islands among five lands (can pay); then the first board at rules 58',
    legal: ['score the position'], expected: [true, true, true], actual: [dropCant >= 40, dropCan > 0 && dropCan < dropCant, drop58 === 0],
    why: `A response rollout ends before the pilot's own upkeep and positionScore ignored p.pacts, so countering with Pact of Negation looked free. 44 of 79 look-ahead Pact counters at rules 59 were look-ahead flips, some on Brainstorm, Land Tax and Thought Vessel. Drops now: ${dropCant.toFixed(1)} (can't pay), ${dropCan.toFixed(1)} (can pay).` });
});
await test('49. Look-ahead: countering a mana rock or a ritual needs a much larger gain (rules 60, AI-8)', async () => {
  const names = ['Sol Ring', 'Chrome Mox', 'Thought Vessel', 'Lotus Petal', 'Mana Vault', 'Dark Ritual', 'Basalt Monolith', 'Grim Monolith', 'Llanowar Elves', 'Demonic Tutor', 'Rhystic Study', 'Isochron Scepter'];
  const g = await table([{ hand: names }, {}]);
  const actual = names.map(n => manaOnly60(find(g, 0, n, 'hand')));
  decision({ state: "which spells count as 'only makes mana' for the look-ahead's counter margin: " + names.join(', '),
    legal: ['mana only', 'something else'], expected: [true, true, true, true, true, true, false, false, false, false, false, false], actual,
    why: `One rollout swings 10-35 points between countering and letting a spell resolve, and the 1.5 margin let free counterspells go on Chrome Mox, Thought Vessel and Lotus Petal in about 0.1 of every cEDH pod game (ai-evaluator, seeds 90068, 90164, 90254). At rules 60 countering a spell that only makes mana must win by ${MANA_MARGIN60}. Monoliths and creatures stay ordinary: they are combo pieces or threats.` });
});
await test('50. Mode buttons show the printed mode, not an internal effect name (Sprint 5)', async () => {
  const g = await table([{ hand: ['Thraben Charm', 'Will of the Abzan'] }, {}, {}]);
  const actual = [];
  for (const n of ['Thraben Charm', 'Will of the Abzan']) {
    const o = find(g, 0, n, 'hand');
    /** @type {string[]} */ let labels = [];
    const h = new HumanAgent('balanced', { ask: async (/** @type {any} */ t, /** @type {any} */ opts) => { labels = opts.buttons.map((/** @type {any} */ b) => b.label); return { button: 'cancel' }; } });
    await h.pickModes58(g, P(g, 0), o, o.fx.modes);
    actual.push(labels.filter(l => !['Done', 'Cancel'].includes(l)).every(l => !/w+59|c51/.test(l) && l.length > 12));
  }
  decision({ state: "a person chooses modes for Thraben Charm and Will of the Abzan", legal: ['readable labels', 'internal names'], expected: [true, true], actual,
    why: "Sprint 4's review saw Will of the Abzan's first mode offered as \"abzanEdict59\" eight times. Each button now shows the card's own bullet text." });
});
await test('51. Combos: no two-spell combo under a one-spell-each-turn limit (rules 60, ai-evaluator S5)', async () => {
  const run = async (rules, capper) => {
    const g = await table([{ battlefield: ['Island', 'Island', 'Swamp', 'Swamp'], hand: ["Thassa's Oracle", 'Demonic Consultation'], filler: 40 }, { battlefield: [capper] }], { rules });
    const ready0 = P(g, 0).agent.readyCombos(g, P(g, 0), 'main1').length;
    await P(g, 0).agent.mainPhase(g, P(g, 0), 'main1'); await settle(g);
    return [ready0, lines(g).some(l => /goes for a combo/.test(l))];
  };
  const actual = [];
  for (const c of ['Archon of Emeria', 'Rule of Law', 'Ethersworn Canonist']) actual.push(...await run(RULES, c));
  actual.push((await run(59, 'Archon of Emeria'))[0]);
  decision({ state: "UUBB open; hand Thassa's Oracle and Demonic Consultation; an opponent has Archon of Emeria, then Rule of Law, then Ethersworn Canonist; then Archon at rules 59",
    legal: ['go for the combo', 'hold it'], expected: [0, false, 0, false, 0, false, 1], actual,
    why: "Only one spell can be cast this turn, and the combo needs two: Consultation resolves, exiles cards, and the Oracle stays in hand. In 300 cEDH pod games (seeds 90000-90299, rules 60) 50 combo attempts of 635 ended 'can't pay for', about 33 of them under Archon of Emeria or a kin. Rules 59 replays keep the old readiness." });
});
await test('52. Blocks: a mana creature does not chump a 4/4 at 40 life, least of all with a Pact to pay (rules 60, ai-evaluator S5)', async () => {
  const board = async (life, rules) => {
    const g = await table([{ battlefield: ['Serra Angel'] }, { battlefield: ['Birds of Paradise', 'Island', 'Plains', 'Plains', 'Bayou', 'Forest', 'Scrubland'] }], { rules });
    ready(g, 0);
    P(g, 1).life = life;
    P(g, 1).pacts = [{ cost: '{3}{U}{U}', from: g.turn, name: 'Pact of Negation' }];
    return blocksOf(g, 1, attacking(g, 0, ['Serra Angel'], 1)).map(x => nm(x.b));
  };
  decision({ state: 'Serra Angel (4/4 flier) attacks the AI at 40 life; its blue sources are Island and Birds of Paradise, and it owes Pact of Negation ({3}{U}{U}) at its next upkeep',
    legal: ['Birds of Paradise', 'no block'], expected: [], actual: await board(40),
    why: "4 of 40 life is cheap; the Birds are a mana source and the second blue for the Pact. Seed 90137: P2 chumped Heliod with Birds at 38 life and was eliminated for not paying Pact of Negation." });
  decision({ state: 'the same attack with the AI at 4 life', legal: ['Birds of Paradise', 'no block'], expected: ['Birds of Paradise'], actual: await board(4),
    why: 'Now the 4 damage is lethal: the chump block is right.' });
  decision({ state: 'the first board at rules 59', legal: ['Birds of Paradise', 'no block'], expected: ['Birds of Paradise'], actual: await board(40, 59),
    why: 'Rules 59 replays keep the old block.' });
});
await test('53. Responses: protecting a combo keeps the mana the next piece needs (rules 61, AI-11)', async () => {
  const run = async rules => {
    const g = await table([{ battlefield: ['Island', 'Island', 'Swamp', 'Bayou', 'Bayou'], hand: ["Thassa's Oracle", 'Pact of Negation', 'Demonic Consultation'], filler: 40, style: 'cedh' },
      { battlefield: ['Island', 'Island', 'Island', 'Thalia, Guardian of Thraben'], hand: ['Counterspell'], filler: 40, style: 'cedh' }], { rules, round: 6 });
    g.turn = 11;
    // (the opponent counters Demonic Consultation; the pilot fights back with Pact of Negation, taxed {1} by Thalia)
    const cs = find(g, 1, 'Counterspell', 'hand'); let used = false;
    P(g, 1).agent.respondAt = P(g, 1).agent.respond = (_g, _q, it) => { if (used || it.o.card.name !== 'Demonic Consultation') return null; used = true; return { kind: 'cast', card: cs, targets: [{ spell: it }] }; };
    await g.cast(P(g, 0), find(g, 0, 'Demonic Consultation', 'hand'), { combo: true, avoid: new Set(['U']) });
    await settle(g);
    noErrors(g);
    if (!find(g, 0, 'Pact of Negation', 'graveyard')) return 'no Pact';
    return P(g, 0).battlefield.filter(o => o.card.name === 'Island' && !o.tapped).length + ' Islands untapped';
  };
  decision({ state: "the pilot casts Demonic Consultation (Thassa's Oracle in hand) with Island, Island, Swamp, Bayou, Bayou; an opponent with Thalia counters it and the pilot answers with Pact of Negation, which Thalia taxes {1}; (b) the same at rules 60",
    legal: ['pay the tax with a Bayou', 'pay it with an Island'], expected: ['2 Islands untapped', '1 Islands untapped'], actual: [await run(), await run(60)],
    why: "Thassa's Oracle costs {U}{U}: an Island spent on the Pact's tax leaves the combo one blue short (seed 90137 turn 24). Rules 60 replays keep the old payment." });
});
await test('54. Counters: Rhythm of the Wild protects creature spells only (rules 61, card-fixer S6)', async () => {
  const run = async rules => {
    const g = await table([{ battlefield: ['Underground Sea', 'Bayou', 'Volcanic Island', 'Swamp', "Thassa's Oracle", 'Rhythm of the Wild'], hand: ['Demonic Tutor'], library: ['Demonic Consultation'], filler: 40, style: 'cedh' },
      { battlefield: ['Island', 'Island', 'Island'], hand: ['Counterspell'], filler: 40, style: 'cedh' }], { rules });
    g.turn = 7;
    await g.cast(P(g, 0), find(g, 0, 'Demonic Tutor', 'hand'), {});
    await settle(g);
    noErrors(g);
    return find(g, 1, 'Counterspell', 'graveyard') ? 'counters' : 'holds Counterspell';
  };
  decision({ state: "an opponent with Thassa's Oracle and Rhythm of the Wild casts Demonic Tutor; the cEDH pilot holds Counterspell; (b) the same at rules 60",
    legal: ['counter it', 'let it resolve'], expected: ['counters', 'holds Counterspell'], actual: [await run(), await run(60)],
    why: "Rhythm of the Wild only stops creature spells from being countered. The AI skipped countering every spell of a player who had any spell-protecting permanent. Rules 60 replays keep the old check." });
});
await test('55. Equipment: Blackblade Reforged goes on the creature whose equip line can be paid (rules 61, card-fixer S6)', async () => {
  const run = async lands => {
    const g = await table([{ battlefield: ['Blackblade Reforged', 'Serra Angel', 'Thalia, Guardian of Thraben', ...Array(lands).fill('Mountain')] }, { battlefield: ['Plains'] }]);
    ready(g, 0);
    const best = play(g, 0);
    return (best?.opts || []).filter(o => /equips Blackblade/.test(o.why)).map(o => o.why)[0] || 'no equip';
  };
  decision({ state: 'Blackblade Reforged, Serra Angel (not legendary) and Thalia, Guardian of Thraben (legendary) with (a) 3 Mountains, (b) 7 Mountains',
    legal: ['equip Serra Angel for {7}', 'equip Thalia for {3}', 'no equip'], expected: ['equips Blackblade Reforged to Thalia, Guardian of Thraben', 'equips Blackblade Reforged to Serra Angel'], actual: [await run(3), await run(7)],
    why: 'Equip legendary creature {3} and Equip {7} are two lines: with three lands only the legendary creature can be equipped; with seven the better creature can.' });
});
await test('56. Aristocrats: a sacrifice outlet that costs life is not used at 1 life (rules 61, rules-judge S6)', async () => {
  const run = async (life, rules) => {
    const g = await table([{ battlefield: ['Warren Soultrader', 'Llanowar Elves', 'Blood Artist', 'Cruel Celebrant'] }, { battlefield: ['Plains'] }], { rules, phase: 'main2' });
    find(g, 0, 'Llanowar Elves').token = true;
    P(g, 0).life = life;
    const best = play(g, 0, 'main2');
    return (best?.opts || []).some(o => /sacrifices/.test(o.why)) ? 'sacrifices' : 'keeps';
  };
  decision({ state: 'main 2 with Warren Soultrader ("Pay 1 life, Sacrifice another creature: Create a Treasure"), a Llanowar Elves token, Blood Artist and Cruel Celebrant at (a) 1 life, (b) 20 life, (c) 1 life at rules 60',
    legal: ['sacrifice the Elves token', 'keep it'], expected: ['keeps', 'sacrifices', 'sacrifices'], actual: [await run(1), await run(20), await run(1, 60)],
    why: 'At rules 61 the outlet pays its life: at 1 life the AI would pay itself to 0 and lose. Rules 60 never paid the life, so its choice is unchanged.' });
});
await test('57. Counter wars: no fight over a combo piece when paying for the counter leaves the next piece unpayable (ai-evaluator S6, AI-12)', async () => {
  const run = async lands => {
    const g = await table([{ battlefield: lands, hand: ["Thassa's Oracle", 'Swan Song', 'Demonic Consultation'], filler: 40, style: 'cedh' },
      { battlefield: ['Island', 'Island', 'Island'], hand: ['Counterspell'], filler: 40, style: 'cedh' }], { round: 6 });
    g.turn = 11;
    // (an opponent counters Demonic Consultation, cast as the first piece of Thassa's Oracle + Demonic Consultation)
    const cs = find(g, 1, 'Counterspell', 'hand'); let used = false;
    P(g, 1).agent.respondAt = P(g, 1).agent.respond = (_g, _q, it) => { if (used || it.o.card.name !== 'Demonic Consultation') return null; used = true; return { kind: 'cast', card: cs, targets: [{ spell: it }] }; };
    await g.cast(P(g, 0), find(g, 0, 'Demonic Consultation', 'hand'), { combo: true, avoid: new Set(['U']) });
    await settle(g);
    noErrors(g);
    return find(g, 0, 'Swan Song', 'hand') ? 'holds Swan Song' : 'casts Swan Song';
  };
  decision({ state: "the pilot casts Demonic Consultation (Thassa's Oracle {1}{U}{U} in hand) and an opponent counters it; the pilot holds Swan Song {U} with (a) Island, Swamp, Talisman of Dominance, Mountain (seed 90214 turn 12), (b) three Islands, Swamp, Mountain",
    legal: ['Swan Song the Counterspell', 'let Consultation be countered'], expected: ['holds Swan Song', 'casts Swan Song'], actual: [await run(['Island', 'Swamp', 'Talisman of Dominance', 'Mountain']), await run(['Island', 'Island', 'Island', 'Swamp', 'Mountain'])],
    why: "With two blue sources, Swan Song's {U} leaves Thassa's Oracle unpayable: the fight wins Consultation (which then names a card and exiles 6 cards for nothing), gives the opponent a 2/2 Bird and spends the counter a later attempt needs. With three blue sources the fight is right. Avoiding colors for generic mana (AI-11) can't help: Swan Song's own pip is blue (15 of 24 \"can't pay\" fizzles in 300 cEDH pods, unchanged at rules 61)." });
});
await test('58. Riot: the +1/+1 counter when the creature would not attack this turn anyway (ai-evaluator S6)', async () => {
  const run = async opp => {
    const g = await table([{ battlefield: ['Forest', 'Forest', 'Forest', 'Rhythm of the Wild'], hand: ['Grizzly Bears'] }, { battlefield: ['Plains', ...opp] }]);
    ready(g, 0);
    await castBy(g, 0, 'Grizzly Bears');
    noErrors(g);
    const o = find(g, 0, 'Grizzly Bears');
    return `${o.counters ? 'counter' : g.has(o, 'haste') ? 'haste' : 'neither'}, attacks: ${attacks(g, 0).length ? 'yes' : 'no'}`;
  };
  decision({ state: 'Rhythm of the Wild; Grizzly Bears cast in the first main phase against (a) an empty board, (b) an untapped Colossal Dreadmaw',
    legal: ['a +1/+1 counter', 'haste'], expected: ['haste, attacks: yes', 'counter, attacks: no'], actual: [await run([]), await run(['Colossal Dreadmaw'])],
    why: "Haste is worth it only when the creature then attacks; into a 6/6 the Bears stay home, and the permanent +1/+1 counter is lost for nothing (zones.js riot61 picks haste for any creature with power above 0 before combat)." });
});
await test('59. Charismatic Conqueror: a creature that would attack this turn is not tapped (ai-evaluator S6)', async () => {
  const run = async (creature, extra = []) => {
    const g = await table([{ battlefield: [...Array(8).fill('Forest'), ...extra], hand: [creature] }, { battlefield: ['Plains', 'Charismatic Conqueror'] }]);
    ready(g, 0);
    await castBy(g, 0, creature);
    noErrors(g);
    const o = find(g, 0, creature);
    return `${o.tapped ? 'tapped' : 'untapped'}, attacks: ${attacks(g, 0).some(a => a.startsWith(creature)) ? 'yes' : 'no'}`;
  };
  decision({ state: "an opponent's Charismatic Conqueror; the AI casts (a) Questing Beast (haste), (b) Craterhoof Behemoth (haste) beside two Grizzly Bears, in its first main phase",
    legal: ['tap it', "don't tap it (the opponent gets a 1/1 lifelink Vampire)"], expected: ['untapped, attacks: yes', 'untapped, attacks: yes'], actual: [await run('Questing Beast'), await run('Craterhoof Behemoth', ['Grizzly Bears', 'Grizzly Bears'])],
    why: "A 1/1 lifelink token is cheap next to a hasty attacker's damage (Craterhoof's whole attack). overrides.js conqueror61 taps every creature that enters on its controller's turn; before rules 61 the trigger never fired, so Questing Beast attacked." });
});

await test('60. Auras: a buff Aura with no legal creature of ours stays in hand, not on an opponent\'s creature (rules 61, ai-evaluator S6)', async () => {
  const run = async ownCounter => {
    const g = await table([{ battlefield: ['Forest', 'Forest', 'Plains', 'Plains', { name: 'Grizzly Bears', counters: ownCounter }], hand: ['Lion Umbra'] }, { battlefield: ['Plains', { name: 'Hill Giant', counters: 1 }] }], { rules: 61 });
    ready(g, 0);
    const best = play(g, 0);
    if (best?.why === 'casts Lion Umbra') await best.run();
    await settle(g);
    noErrors(g);
    const u = find(g, 0, 'Lion Umbra', 'hand') || g.players.flatMap(q => q.battlefield).find(o => o.card.name === 'Lion Umbra');
    return u?.zone === 'hand' ? 'keeps Lion Umbra' : `Lion Umbra on ${nm(u?.attachedTo)}`;
  };
  decision({ state: "Lion Umbra (Enchant modified creature, +3/+3, umbra armor) in hand; Grizzly Bears (a) with no counter, (b) with a +1/+1 counter; the opponent's Hill Giant has a +1/+1 counter",
    legal: ['Lion Umbra on Hill Giant', 'keep it', '(b) Lion Umbra on Grizzly Bears'], expected: ['keeps Lion Umbra', 'Lion Umbra on Grizzly Bears'], actual: [await run(0), await run(1)],
    why: "chooseAuraTarget reads only the first word of the enchant line and picks Grizzly Bears; at rules 61 Game.cast replaces an illegal AI pick with the legal permanent it values most, own first, which here is the opponent's creature: a +3/+3 Aura given away (seeds 95041 Lion Umbra, 95194 Daybreak Coronet in 200 random-deck pods)." });
});
await test('61. Auras: "Enchant creature you control" is read for the caster, not the card\'s owner (rules 61, ai-evaluator S6)', async () => {
  const g = await table([{ battlefield: ['Mountain', 'Mountain', 'Mountain', 'Grizzly Bears'], hand: ['Pain for All'] }, { battlefield: ['Plains', 'Hill Giant'] }], { rules: 61 });
  ready(g, 0);
  // (a card the opponent owns, cast by seat 1 as with Gonti, Night Minister: seed 95130 turn 28)
  const o = find(g, 0, 'Pain for All', 'hand'); o.owner = 1; o.controller = 1;
  await castBy(g, 0, 'Pain for All');
  noErrors(g);
  decision({ state: 'seat 1 casts Pain for All (Enchant creature you control) that seat 2 owns; seat 1 has Grizzly Bears, seat 2 Hill Giant',
    legal: ['Pain for All on Grizzly Bears'], expected: 'on Grizzly Bears', actual: o.zone === 'battlefield' ? `on ${nm(o.attachedTo)}` : `in the ${o.zone}`,
    why: "The AI picks its own Grizzly Bears; zones.js enchantOk61 compares with aura.controller (still the owner while it is cast), so Game.cast rejects the Bears and puts it on Hill Giant, and state-based actions then put it into the graveyard." });
});
await test('62. Combos: no Rhystic Study tax paid with the mana the next combo piece needs (rules 61, ai-evaluator S6 rerun)', async () => {
  const run = async lands => {
    const g = await table([{ battlefield: lands, hand: ["Thassa's Oracle", 'Demonic Consultation'], filler: 40, style: 'cedh' }, { battlefield: ['Plains', 'Rhystic Study'], filler: 40, style: 'cedh' }], { round: 6 });
    g.turn = 11;
    const combo = (P(g, 0).combos || []).find(c => /Oracle/.test(c.label) && /Consultation/.test(c.label));
    ok(combo, "the pilot knows Thassa's Oracle + Demonic Consultation");
    await g.goOff(P(g, 0), combo);
    await settle(g);
    noErrors(g);
    return g.over && g.winner === P(g, 0) ? 'wins' : 'fizzles';
  };
  decision({ state: "an opponent's Rhystic Study; the pilot goes for Thassa's Oracle + Demonic Consultation with (a) Island, Island, Swamp, Bayou (seeds 90059, 90138, 90215), (b) three Islands, Swamp, Bayou",
    legal: ['pay {1} for each spell', 'let the opponent draw'], expected: ['wins', 'wins'], actual: [await run(['Island', 'Island', 'Swamp', 'Bayou']), await run(['Island', 'Island', 'Island', 'Swamp', 'Bayou'])],
    why: "A card drawn by an opponent doesn't matter to a pilot about to win; paying {1} for Rhystic Study on Consultation with an Island left Thassa's Oracle {U}{U} unpayable. The tax is now paid only when the rest of the combo stays payable, and its payment keeps the combo's colors back." });
});
await test('63. Targets: Jeska\'s Will aims at the biggest hand; Herd Heirloom at a creature of ours with power 4 or greater (rules 62, rules-judge S7)', async () => {
  const g = await table([{ battlefield: ['Herd Heirloom', 'Grizzly Bears', 'Colossal Dreadmaw'], hand: ["Jeska's Will"] }, { hand: ['Island'] }, { hand: ['Island', 'Island', 'Island', 'Island', 'Island'] }, { battlefield: ['Leyline of Sanctity'], hand: Array(7).fill('Island') }]);
  const p = P(g, 0);
  const jw = find(g, 0, "Jeska's Will", 'hand'), hh = find(g, 0, 'Herd Heirloom');
  const a = p.agent.chooseTarget(g, p, { k: 'jeska62', tg: true, since: 62 }, jw);
  const b = p.agent.chooseTarget(g, p, { k: 'heirloom62', tg: true, since: 62 }, hh);
  decision({ state: "Jeska's Will's mana mode with opponents holding 1, 5 and 7 cards (the 7-card one has Leyline of Sanctity); Herd Heirloom with Colossal Dreadmaw and Grizzly Bears (power 2)",
    legal: ['P2', 'P3', 'Colossal Dreadmaw'], expected: ['P3', 'Colossal Dreadmaw'], actual: [a?.player != null ? `P${a.player + 1}` : null, nm(b?.obj)],
    why: "At rules 62 these effects come from the registry, and the AI had no target for them, so it never used Jeska's Will's mana mode or Herd Heirloom. The player with hexproof can't be chosen; the most cards in hand give the most mana." });
});
await test('64. Etali, Primal Storm: no free Pact it can\'t pay for, no free wrath of its own board (rules 62, ai-evaluator S7)', async () => {
  const run = async (top, mine, opp) => {
    const g = await table([{ battlefield: mine, filler: 20 }, { battlefield: opp, library: [top], filler: 20 }], { rules: 62, round: 6 });
    // (the named card on top of the opponent's library: Etali exiles it face up, so nothing hidden is read to choose)
    const L = P(g, 1).library; L.push(...L.splice(L.findIndex(o => o.card.name === top), 1));
    const et = find(g, 0, 'Etali, Primal Storm');
    await g.runEffects(P(g, 0), et, et.fx.attack, { targets: [] });
    await settle(g);
    noErrors(g);
    return (P(g, 0).pacts || []).length ? 'owes the Pact' : find(g, 0, 'Etali, Primal Storm') ? 'keeps its board' : 'wiped its own board';
  };
  decision({ state: "Etali, Primal Storm's attack trigger exiles (a) Summoner's Pact (the pilot has four Mountains: {2}{G}{G} due next upkeep), (b) Damnation (the pilot has Etali and Grizzly Bears, the opponent no creatures)",
    legal: ['cast it free', 'leave it in exile'], expected: ['keeps its board', 'keeps its board'],
    actual: [await run("Summoner's Pact", ['Mountain', 'Mountain', 'Mountain', 'Mountain', 'Etali, Primal Storm'], ['Forest', 'Forest']),
      await run('Damnation', ['Mountain', 'Mountain', 'Etali, Primal Storm', 'Grizzly Bears'], ['Plains'])],
    why: "overrides.js etali62 now asks scoreCast (Damnation scores 0 there, which fixed (b) during this sprint), but scoreCast gives Summoner's Pact 1.6: effectValue 'pact' is 0 and the debt isn't counted. Summoner's Pact finds nothing and leaves {2}{G}{G} a mono-red board can't pay: the pilot loses at its next upkeep. For a card with a 'pact' effect, also require mana.js pactPayable59(g, p, [...owed, cost])." });
});
await test('65. Kazuul, Tyrant of the Cliffs: the {3} is not paid with the mana a held counterspell or the combo needs (rules 62, ai-evaluator S7)', async () => {
  const run = async (hand, lands) => {
    const g = await table([{ battlefield: ['Mountain', 'Kazuul, Tyrant of the Cliffs'], filler: 20 },
      { battlefield: [...lands, 'Hill Giant'], hand, filler: 40, style: 'cedh' }], { round: 6 });
    g.turn = 10;
    P(g, 0).agent.declareBlockers = () => [];
    await combat(g, 1, ['Hill Giant'], 0);
    noErrors(g);
    return lines(g).some(l => /pays \{3\}/.test(l)) ? 'pays {3}' : 'gives the Ogre';
  };
  decision({ state: "seat 2 attacks Kazuul's controller with Hill Giant holding (a) Counterspell with three Islands, (b) Thassa's Oracle + Demonic Consultation with Island, Island, Swamp, (c) nothing with three Islands",
    legal: ['pay {3}', 'let Kazuul create a 3/3 Ogre'], expected: ['gives the Ogre', 'gives the Ogre', 'pays {3}'],
    actual: [await run(['Counterspell'], ['Island', 'Island', 'Island']), await run(["Thassa's Oracle", 'Demonic Consultation'], ['Island', 'Island', 'Swamp']), await run([], ['Island', 'Island', 'Island'])],
    why: "overrides.js kazuul62 pays whenever planPayment finds {3}: it taps out the Counterspell mana, and the mana for a winning Thassa's Oracle + Demonic Consultation in main 2, to stop a vanilla 3/3. Agent.payTax already weighs a tax against held spells and ready combos (comboRest61, readyCombos); route Kazuul's {3} through it with the Ogre as the gift. (Rare in play: 9 Ogres and 0 payments in 200 random-deck pods, seeds 95000-95199.)" });
});
await test('66. Springleaf Drum: the creature it taps is not the attacker that has lethal (rules 62, ai-evaluator S7)', async () => {
  const g = await table([{ battlefield: ['Swamp', 'Springleaf Drum', 'Hill Giant'], hand: ['Sign in Blood'], filler: 20 }, { battlefield: ['Plains'], filler: 20 }], { rules: 62, round: 5 });
  ready(g, 0);
  P(g, 1).life = 3;
  await P(g, 0).agent.mainPhase(g, P(g, 0), 'main1');
  await settle(g);
  noErrors(g);
  decision({ state: 'main 1: Swamp, Springleaf Drum and an untapped Hill Giant (3/3); Sign in Blood {B}{B} in hand; the opponent at 3 life with no creatures',
    legal: ['Sign in Blood with Swamp + Drum (tapping Hill Giant)', 'attack for lethal first'], expected: 'attacks with Hill Giant',
    actual: find(g, 0, 'Hill Giant').tapped ? 'taps Hill Giant for Drum' : attacks(g, 0).length ? 'attacks with Hill Giant' : 'keeps Hill Giant home',
    why: "mana.js units reserves the lowest-power untapped creature for Drum's cost (sick ones first, mana creatures last) with no thought for combat, and availableMana counts that unit: in main 1 the only attacker is tapped and the lethal attack is gone (at rules 61 Drum tapped nothing). A creature that can attack this turn, or is a needed blocker on an opponent's turn, should be tapped for Drum only when the spell matters more (Agent.lethalKey already sees this attack is lethal)." });
});
await test('67. Blocks: the chump blocker is a 1-mana elf, not Priest of Titania making 4 (rules 62, ai-evaluator S7)', async () => {
  const g = await table([{ battlefield: ['Forest', 'Priest of Titania', 'Llanowar Elves', 'Fyndhorn Elves', 'Elvish Mystic'], filler: 20 }, { battlefield: ['Mountain', 'Hill Giant'], filler: 20 }], { rules: 62, active: 1, round: 6 });
  ready(g, 0); ready(g, 1);
  P(g, 0).life = 3;
  const b = blocksOf(g, 0, attacking(g, 1, ['Hill Giant'], 0));
  decision({ state: 'P1 at 3 life; Hill Giant (3/3) attacks; blockers Priest of Titania ({G} for each Elf: 4 here), Llanowar Elves, Fyndhorn Elves, Elvish Mystic ({G} each)',
    legal: ['chump with any one elf'], expected: 'a 1-mana elf', actual: b.length !== 1 ? `${b.length} blockers` : nm(b[0].b) === 'Priest of Titania' ? 'Priest of Titania' : 'a 1-mana elf',
    why: "combatai.js manaLoss60 costs every mana creature a flat 1.5 and Agent.value adds a flat 1.5 for fx.mana, so Priest of Titania (4 mana at rules 62) ties with Llanowar Elves; bestBlocks moves one blocker at a time and never swaps a chump, so the first in the list dies (also with Elvish Visionary as the other choice). Scale both by g.manaAmount(q, o): Priest, Gyre Sage, Marwyn, Karametra's Acolyte, Kami of Whispered Hopes now make more than one." });
});
await test('68. Reliability: Torrential Gearhulk with a blink instant in the graveyard is valued without endless recursion (rules 62, ai-evaluator S7, seed 95162)', async () => {
  const actual = [];
  for (const rules of [61, 62]) {
    const g = await table([{ battlefield: ['Island', 'Island', 'Island', 'Island', 'Plains', 'Plains', 'Torrential Gearhulk'], graveyard: ['Ephemerate'], filler: 20 }, { battlefield: ['Plains'], filler: 20 }], { rules, round: 6 });
    const gh = find(g, 0, 'Torrential Gearhulk');
    let threw = null;
    try { await g.runEffects(P(g, 0), gh, gh.fx.etb, { targets: [] }); await settle(g); } catch (e) { threw = String(e).slice(0, 60); }
    actual.push(threw ? (/call stack/.test(threw) ? 'stack overflow' : threw) : (errors(g).length ? 'simulator error' : 'resolves'));
  }
  decision({ state: 'Torrential Gearhulk enters (gyFreeCast: an instant from the graveyard) with Ephemerate in the graveyard; rules 61 and 62',
    legal: ['cast Ephemerate on Gearhulk', 'cast nothing'], expected: ['stack overflow', 'resolves'], actual,
    why: "Agent.effectValue 'gyFreeCast' values Ephemerate; its blink goes to chooseTarget0, whose blink case values each own creature's enters effects (skipping only 'blink'), which includes Gearhulk's gyFreeCast, which values Ephemerate again: Maximum call stack size exceeded. Random-deck seed 95162 at rules 62 ended on turn 35 with a Simulator error and no winner (pre-existing: rules 61 crashes on this board too; that seed just reached it at 62). Fixed at rules 62: the blink case skips gyFreeCast. Rules 61 replays keep the old valuation (and its overflow on this board) so they stay exact." });
});
await test('69. Herd Heirloom: used before combat on the 4-power attacker, not after it (rules 62, ai-evaluator S7)', async () => {
  const g = await table([{ battlefield: ['Forest', 'Forest', 'Herd Heirloom', 'Colossal Dreadmaw'], filler: 20, style: 'aggressive' }, { battlefield: ['Plains'], filler: 20 }], { rules: 62, round: 5 });
  ready(g, 0);
  g.turn = 9;
  const hand0 = P(g, 0).hand.length;
  await g.takeTurn(P(g, 0));
  noErrors(g);
  const used = lines(g).some(l => /activates Herd Heirloom/.test(l));
  decision({ state: 'own turn: Herd Heirloom untapped, Colossal Dreadmaw (6/6) can attack an opponent with no creatures',
    legal: ['Herd Heirloom on Dreadmaw before attacking (trample, draw on combat damage)', 'attack without it'], expected: 'before combat', actual: used ? 'before combat' : 'not used this turn',
    why: `The Dreadmaw connects for 6 and the Heirloom would have drawn a card (hand ${hand0} → ${P(g, 0).hand.length}). The AI doesn't activate it in main 1 and in random-deck seed 95142 (rules 62) it was activated at the end of an opponent's turn, where "until end of turn" trample and a combat-damage draw do nothing. heirloom62's aiWorth (1 with any untapped power-4 creature) should be 0 outside the controller's precombat main phase and beginning of combat.` });
});
await test('70. Warp: no warp cast of a creature that does nothing before it is exiled at the end step (rules 63, ai-evaluator S8)', async () => {
  const run = async (lands, hand) => {
    const g = await table([{ battlefield: lands, hand, filler: 20 }, { battlefield: ['Plains', 'Grizzly Bears'], filler: 20 }], { rules: 63, round: 5 });
    ready(g, 0);
    const best = play(g, 0);
    return best?.why || 'passes';
  };
  decision({ state: 'main 1, 4 lands, no creatures of ours: (a) Starwinder (warp {2}{U}{U}; no haste, nothing on entering) and Hill Giant with Island, Island, Mountain, Mountain; (b) Exalted Sunborn (warp {1}{W}; doubles tokens, none coming) and Hill Giant with Plains, Plains, Mountain, Mountain',
    legal: ['warp the big creature (exiled at the end step)', 'cast Hill Giant'], expected: ['casts Hill Giant', 'casts Hill Giant'],
    actual: [await run(['Island', 'Island', 'Mountain', 'Mountain'], ['Starwinder', 'Hill Giant']), await run(['Plains', 'Plains', 'Mountain', 'Mountain'], ['Exalted Sunborn', 'Hill Giant'])],
    why: "effects.js reads warp into fx.dash, so Agent.bestPlay scores the warp cast as a dash (s * 0.6 of the whole creature's value: Starwinder 11.3 against Hill Giant 7.4) though a warped creature has no haste and is exiled at the beginning of this turn's end step: it can't attack or block, and Starwinder's and Sunborn's abilities need other creatures or tokens this turn. Since rules 63 (702.185a) it can't be warped again from exile either; it waits there until its full cost is paid, so the turn's mana is simply gone. For o.fx.warp62 (rules >= 63), score only what happens this turn: enters/leaves triggers (Anticausal Vestige), statics that pay off with other plays in the same main phase, haste from elsewhere; otherwise 0." });
});
await test('71. Blood Moon: not cast over an own older Prismatic Omen when the hand needs the nonbasic lands\' colors (rules 63, ai-evaluator S8)', async () => {
  const run = async rules => {
    const g = await table([{ battlefield: ['Prismatic Omen', 'Volcanic Island', 'Underground Sea', 'Tropical Island', 'Watery Grave', 'Volcanic Island', 'Underground Sea'], hand: ['Blood Moon', 'Counterspell', 'Divination'], filler: 20 },
      { battlefield: ['Underground Sea', 'Hill Giant'], filler: 20 }], { rules, round: 5 });
    ready(g, 0);
    await P(g, 0).agent.mainPhase(g, P(g, 0), 'main1');
    await settle(g);
    noErrors(g);
    const p = P(g, 0);
    for (const o of p.battlefield) o.tapped = false;
    const cs = p.hand.find(o => nm(o) === 'Counterspell');
    return find(g, 0, 'Blood Moon') ? (cs && g.castMode(p, cs) ? 'Blood Moon (harmless)' : 'Blood Moon (own blue gone)') : 'keeps Blood Moon';
  };
  decision({ state: 'P1: Prismatic Omen (older) and six nonbasic duals; hand Blood Moon, Counterspell, Divination; the opponent has one Underground Sea; rules 62 and 63',
    legal: ['cast Blood Moon', 'hold it'], expected: ['Blood Moon (harmless)', 'keeps Blood Moon'], actual: [await run(62), await run(63)],
    why: "At rules 63 (613.7, mana.js allTypesNow63) a Blood Moon newer than the Omen turns P1's own six duals into Mountains: Counterspell is dead in hand and only one opposing land is hit. At rules 62 the Omen always won, so the Moon cost nothing. Agent.scoreCast gives Blood Moon a flat 2.8 (any static enchantment) at both. Score fx.bloodMoon as (opponents' nonbasic lands) minus (own nonbasic lands that would lose a color the hand needs), counting an own Omen as protection only when g.rules < 63; an Omen or Dryad cast after the Moon (newer) protects again." });
});
await test('72. Blood Moon: not cast into an own mana base of nonbasic lands (ai-evaluator S8)', async () => {
  const g = await table([{ battlefield: ['Volcanic Island', 'Underground Sea', 'Tropical Island', 'Watery Grave', 'Volcanic Island', 'Underground Sea'], hand: ['Blood Moon', 'Counterspell', 'Divination'], filler: 20 },
    { battlefield: ['Underground Sea', 'Hill Giant'], filler: 20 }], { round: 5 });
  ready(g, 0);
  await P(g, 0).agent.mainPhase(g, P(g, 0), 'main1');
  await settle(g);
  noErrors(g);
  decision({ state: 'P1: six nonbasic duals and no basics; hand Blood Moon, Counterspell, Divination; the opponent has one Underground Sea',
    legal: ['cast Blood Moon', 'hold it'], expected: 'keeps Blood Moon', actual: find(g, 0, 'Blood Moon') ? 'casts Blood Moon' : 'keeps Blood Moon',
    why: "Blood Moon makes all six of P1's lands Mountains (Counterspell uncastable from then on) to hit one opposing land. Not new in rules 63 (rules 62 plays the same), but the same scoreCast change as test 71 fixes it." });
});
await test('41. Look-ahead: none on a board of more than ' + BOARD_CAP58 + ' permanents (rules 58, AI-6)', async () => {
  const run = async rules => {
    const g = await table([{ battlefield: ['Forest', 'Forest', 'Mountain', 'Mountain', 'Grizzly Bears'], hand: ['Hill Giant', 'Lightning Bolt', 'Llanowar Elves'] }, { battlefield: ['Giant Spider', ...Array(BOARD_CAP58).fill('Forest')], hand: ['Giant Growth'] }], { rules });
    P(g, 0).agent = new Agent('balanced', { lookahead: true });
    const before = laStats.decisions;
    await lookAheadPlay(P(g, 0).agent, g, P(g, 0), 'main1');
    return laStats.decisions - before;
  };
  decision({ state: '' + (BOARD_CAP58 + 6) + ' permanents on the battlefield, a main-phase play to choose', legal: ['the usual pick', 'a looked-ahead pick'], expected: [0, 1], actual: [await run(undefined), await run(57)],
    why: 'Copying and playing out a 290-permanent board took 6-33 s a main phase (seed 73013). The cap counts permanents, not time, so replays stay exact; rules 57 replays still look ahead.' });
});

await test('42. Look-ahead: a tutor that puts the last combo piece on top of the library is countered (rules 58, AI-4)', async () => {
  const run = async (tutor, pod) => {
    const seats = [{ battlefield: ['Underground Sea', 'Bayou', 'Volcanic Island', 'Swamp', "Thassa's Oracle"], hand: [tutor], library: ['Demonic Consultation', 'Tainted Pact'], filler: 40, style: 'cedh' },
      { battlefield: ['Island', 'Island', 'Island', 'Island'], hand: ['Counterspell', 'Opt'], filler: 40, style: 'cedh' }];
    if (pod) seats.push({ battlefield: ['Forest', 'Forest'], filler: 40 }, { battlefield: ['Plains', 'Plains'], filler: 40 });
    const g = await table(seats);
    const la = new Agent('cedh', { lookahead: true }); la.learned = P(g, 1).agent.learned; P(g, 1).agent = la;
    g.turn = 7;
    await g.cast(P(g, 0), find(g, 0, tutor, 'hand'), {});
    await settle(g);
    noErrors(g);
    return find(g, 1, 'Counterspell', 'graveyard') ? 'counters it' : 'lets it resolve';
  };
  const actual = [];
  for (const pod of [false, true]) for (const t of ['Mystical Tutor', 'Vampiric Tutor', 'Imperial Seal']) actual.push(await run(t, pod));
  decision({ state: "an opponent with Thassa's Oracle on the battlefield casts Mystical Tutor, Vampiric Tutor or Imperial Seal (Demonic Consultation still in the library); the look-ahead pilot holds Counterspell; a duel, then a four-player pod",
    legal: ['counter it', 'let it resolve'], expected: Array(6).fill('counters it'), actual,
    why: "The tutored card waits on top of the library for the next draw, so letting the tutor resolve hands over the last piece of Thassa's Oracle + Demonic Consultation. comboScore58 only looks at the battlefield, command zone, hand and graveyard, so a piece on top of the library is not seen and the tutor looked like a card spent for nothing (Sprint 3 cEDH duels, seed 71049 game 98 and seed 71089 game 178, were lost to Thassa's Oracle this way). The copy's own tutor put the card there; nothing hidden is read." });
});
await test('43. Look-ahead: a held counterspell is worth more than a mana rock even with no combos at the table (rules 58, AI-4)', async () => {
  const actual = [];
  for (const rock of ['Talisman of Dominance', 'Arcane Signet']) {
    const g = await table([{ battlefield: ['Underground Sea', 'Bayou', 'Volcanic Island'], hand: [rock], filler: 40 },
      { battlefield: ['Island', 'Island', 'Island', 'Island'], hand: ['Counterspell', 'Opt'], filler: 40 }]);
    const la = new Agent('balanced', { lookahead: true }); la.learned = P(g, 1).agent.learned; P(g, 1).agent = la;
    g.turn = 7;
    await g.cast(P(g, 0), find(g, 0, rock, 'hand'), {});
    await settle(g);
    noErrors(g);
    actual.push(find(g, 0, rock) ? 'lets it resolve' : 'counters it');
  }
  decision({ state: 'an opponent casts a two-mana rock on turn 4; the look-ahead pilot holds Counterspell; no deck at the table has a combo',
    legal: ['counter it', 'let it resolve'], expected: ['lets it resolve', 'lets it resolve'], actual,
    why: 'Trading the only counterspell for the weakest card on the stack is a bad one-for-one at any table. The first rules 58 score valued a held counterspell only while someone had a combo, so tables without combos still countered rocks; it now counts at every table.' });
});
await test('44. Modes: Drown in Dreams never makes an opponent draw, and its own draw never empties the library (rules 58, S3-1)', async () => {
  const run = async (own, opp) => {
    const g = await table([{ hand: ['Drown in Dreams'], battlefield: Array(8).fill('Island'), filler: own }, { filler: opp }]);
    const best = P(g, 0).agent.bestPlay(g, P(g, 0), 'main1');
    ok(best?.o?.card?.name === 'Drown in Dreams', 'it casts Drown in Dreams');
    await g.cast(P(g, 0), find(g, 0, 'Drown in Dreams', 'hand'), best.choice || {}); await settle(g);
    noErrors(g);
    const l = lines(g);
    return l.some(s => /^P2 draws/.test(s)) ? 'P2 draws' : P(g, 0).lost ? 'P1 decks itself' : l.some(s => /^P1 draws/.test(s)) ? 'P1 draws' : l.some(s => /P2 mills/.test(s)) ? 'P2 mills' : 'nothing';
  };
  const actual = [await run(6, 20), await run(30, 20), await run(2, 9)];
  decision({ state: 'eight Islands; P1 library 6 / P2 library 20, then 30 / 20, then 2 / 9', legal: ['P1 draws X', 'P2 draws X', 'P2 mills twice X'],
    expected: [actual[0] === 'P2 mills' ? 'P2 mills' : 'P1 draws', 'P1 draws', 'P2 mills'], actual,
    why: 'A "target player draws X" mode is for its caster: aimed at an opponent it is a gift unless it decks them, and drawing past its own library loses the game. The first rules 58 reading guessed X as all the mana less one and valued the draw at 2 whoever it hit (coverage-auditor: "P2 draws 5 cards").' });
});
await test('45. Modes: Crux of Fate with an own Dragon destroys the non-Dragon creatures (rules 58, S3-1)', async () => {
  const g = await table([{ hand: ['Crux of Fate'], battlefield: ['Shivan Dragon', ...Array(5).fill('Swamp')] }, { battlefield: ['Craterhoof Behemoth', 'Grizzly Bears', 'Serra Angel'] }]);
  const best = P(g, 0).agent.bestPlay(g, P(g, 0), 'main1');
  const casts = best?.o?.card?.name === 'Crux of Fate';
  if (casts) { await g.cast(P(g, 0), find(g, 0, 'Crux of Fate', 'hand'), best.choice || {}); await settle(g); }
  noErrors(g);
  decision({ state: 'P1: Shivan Dragon and Crux of Fate; P2: Craterhoof Behemoth, Grizzly Bears, Serra Angel', legal: ['destroy all Dragons', 'destroy all non-Dragons', 'hold it'],
    expected: ['cast', 'Shivan Dragon', 0], actual: [casts ? 'cast' : 'hold', nm(find(g, 0, 'Shivan Dragon')), P(g, 1).battlefield.filter(o => o.fx.type.creature).length],
    why: 'The wipe value counted the Dragon among its own losses although "non-Dragon creatures" spares it, so the mode scored -100 and no mode was chosen.' });
});

await test('46. Blocks: two chump blockers together when one is not enough (rules 66, Phase 10)', async () => {
  const run = async rules => { const g = await scenario([{ battlefield: ['Hill Giant', 'Hill Giant', 'Hill Giant'] }, { life: 4, battlefield: ['Llanowar Elves', 'Grizzly Bears'] }], { rules }); const at = P(g, 0).battlefield; at.forEach(o => { o.attacking = 1; }); return (await P(g, 1).agent.declareBlockers(g, P(g, 1), at)).length; };
  decision({ state: 'P2 at 4 life with Llanowar Elves and Grizzly Bears; three Hill Giants attack', legal: ['no block', 'one block', 'two blocks'], expected: [2, 0], actual: [await run(66), await run(65)],
    why: 'One chump block leaves 6 damage, two leave 3. The search moved one blocker at a time and saw no gain in the first (rules 65).' });
});
await test('47. Blocks: poison that would be lethal is blocked (rules 66, Phase 10)', async () => {
  const run = async rules => { const g = await scenario([{ battlefield: ['Skithiryx, the Blight Dragon'] }, { battlefield: ['Giant Spider'] }], { rules }); P(g, 1).poison = 9; const at = P(g, 0).battlefield; at.forEach(o => { o.attacking = 1; }); return (await P(g, 1).agent.declareBlockers(g, P(g, 1), at)).length; };
  decision({ state: 'P2 at 40 life and 9 poison with Giant Spider; Skithiryx attacks', legal: ['no block', 'block'], expected: [1, 0], actual: [await run(66), await run(65)],
    why: 'Infect was scored as 4 damage out of 40 life.' });
});

for (const [name, e] of results) console.log(`${e ? 'FAIL' : 'ok  '}  ${name}${e ? `\n        ${e.message}` : ''}`);
const bad = results.filter(r => r[1]).length;
console.log(`AI decisions: ${results.length} tests, ${results.length - bad} passed, ${bad} failed (${decisions.length} decisions recorded).`);
if (reportFile) {
  const cell = v => String(typeof v === 'string' ? v : JSON.stringify(v)).replace(/\|/g, '\\|');
  const md = ['# AI decisions (Phase 2K, rules 19)', '', `Written by \`node tests/ai.mjs --report ${reportFile}\`. Each row is one decision on a known board: the plays that were legal, the play a competent player would make, what the AI chose, and why the expected play is better.`, '',
    '| Test | Board | Legal plays | Expected | Actual | Why |', '|---|---|---|---|---|---|',
    ...decisions.map(d => `| ${cell(d.test.split('.')[0])} | ${cell(d.state)} | ${cell((d.legal || []).join('; '))} | ${cell(d.expected)} | ${cell(d.actual)} | ${cell(d.why)} |`), ''];
  writeFileSync(reportFile, md.join('\n'));
  console.log(`Report: ${reportFile}`);
}
process.exit(bad ? 1 : 0);
