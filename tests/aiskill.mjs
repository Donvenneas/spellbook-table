// AI levels and personalities (Phase 5, 1.117.0; aiskill.js): what a level changes and what it must not, the attack that
// finishes a player, table sense, personalities, and that the numbers saved with a game play the same again.
//   node tests/aiskill.mjs [name filter]
import { scenario, P, find, errors } from './scenario.mjs';
import { Game } from '../public/js/engine.js';
import { Agent, STYLES } from '../public/js/ai.js';
import { LEVELS, PERSONAS, pilot, dice, notices, liking, manners, kingmaking, cleanSkill, giveSkill, levelSetup, levelOf } from '../public/js/aiskill.js';
import { finisher, finishes } from '../public/js/combatai.js';
import { cloneGame } from '../public/js/lookahead.js';
import { archetypes } from './aidecks.mjs';

const only = process.argv[2]?.toLowerCase(); let failed = 0, passed = 0;
const test = async (name, f) => { if (only && !name.toLowerCase().includes(only)) return; try { await f(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${e.stack.split('\n').slice(0, 3).join('\n       ')}`); } };
const ok = (c, m) => { if (!c) throw new Error(m); }, eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} is not ${JSON.stringify(b)}`);
const names = Object.keys(LEVELS), KEYS = ['see', 'combo', 'judge', 'finish', 'table', 'land', 'fight', 'tempo', 'mull'];

await test('every level is at least as good as the one below it in everything it notices', () => {
  for (let i = 1; i < names.length; i++) for (const k of KEYS) ok((LEVELS[names[i]].skill[k] ?? 1) >= (LEVELS[names[i - 1]].skill[k] ?? 1), `${names[i]} ${k}`);
  for (let i = 1; i < names.length; i++) ok(LEVELS[names[i]].noise <= LEVELS[names[i - 1]].noise && LEVELS[names[i]].rating >= LEVELS[names[i - 1]].rating, names[i]);
  eq([levelOf('casual'), levelOf('strong'), levelOf('expert'), levelOf('constructor'), levelOf(undefined)], ['easy', 'hard', 'expert', null, null], 'old names');
});
await test('a level changes decisions, never cards, life, mana or the game\'s dice', async () => {
  for (const l of names) {
    const g = await scenario([{ battlefield: [...Array(5).fill('Forest'), 'Grizzly Bears'], hand: ['Llanowar Elves', 'Shivan Dragon'] }, { battlefield: ['Giant Spider'] }]), p = P(g, 0);
    p.agent = pilot('balanced', l);
    const state = () => [p.life, p.hand.length, p.library.length, g.availableMana(p), g.players[1].life];
    const a = state(); p.agent.bestPlay(g, p, 'main1'); p.agent.declareAttackers(g, p); eq(state(), a, l);
    const g2 = await scenario([{ battlefield: ['Forest'] }, {}]); for (let i = 0; i < 50; i++) notices(g2, pilot('balanced', 'beginner'), P(g2, 0), 'see', i);
    const g3 = await scenario([{ battlefield: ['Forest'] }, {}]); eq(g2.rand(), g3.rand(), 'noticing takes no random number from the game');
  }
});
await test('noticing is fixed for a game, a turn and a thing, and as often as the level says', () => {
  const g = { seed: 7, turn: 3 }; eq(dice(g, 1, 'a'), dice(g, 1, 'a'), 'same question');
  for (const want of [0.1, 0.35, 0.8]) { let n = 0; for (let s = 0; s < 4000; s++) if (notices({ seed: s, turn: s % 9 }, { skill: { see: want } }, { idx: s % 4 }, 'see', s)) n++; ok(Math.abs(n / 4000 - want) < 0.03, `${want}: ${n / 4000}`); }
  ok(notices(g, new Agent('balanced'), { idx: 0 }, 'see'), 'a pilot without a level notices everything');
});
await test('an army of fourteen finishes a player the nine strongest cannot', async () => {
  const board = () => scenario([{ battlefield: Array(14).fill('Grizzly Bears') }, { life: 20, battlefield: ['Giant Spider', 'Giant Spider'] }]);
  const g = await board(), p = P(g, 0); p.agent = pilot('balanced', 'hard');
  const r = p.agent.declareAttackers(g, p); ok(finishes(g, p.agent, r), `${r.length} attackers finish them`);
  const end = finisher(g, p, p.agent, []); ok(end && end.attacks.length === 12, `no more than it needs: ${end?.attacks.length}`);
  ok(r.every(x => g.canAttack(x.o)), 'only creatures that can attack');
});
await test('no finishing attack that leaves the pilot dead to a third player', async () => {
  const g = await scenario([{ life: 5, battlefield: Array(6).fill('Grizzly Bears') }, { life: 10, battlefield: [] }, { life: 40, battlefield: Array(4).fill('Shivan Dragon') }]), p = P(g, 0);
  p.agent = pilot('balanced', 'hard'); const end = finisher(g, p, p.agent, []);
  ok(!end, `it stays home: ${end?.attacks.length}`);
});
await test('kingmaking: the weaker of two opponents is not finished off for a third player far ahead', async () => {
  const mk = async third => { const g = await scenario([{ life: 30, battlefield: Array(5).fill('Grizzly Bears') }, { life: 6, battlefield: [] }, { life: 40, battlefield: third }]); P(g, 0).agent = pilot('balanced', 'hard'); return g; };
  const far = await mk([...Array(5).fill('Shivan Dragon'), ...Array(6).fill('Forest')]), near = await mk(['Grizzly Bears']);
  ok(kingmaking(far, P(far, 0).agent, P(far, 0), P(far, 1)), 'a runaway third player'); ok(!kingmaking(near, P(near, 0).agent, P(near, 0), P(near, 1)), 'an even table');
  P(far, 0).agent = new Agent('balanced'); ok(!kingmaking(far, P(far, 0).agent, P(far, 0), P(far, 1)), 'pilots of older replays play as they did');
});
await test('answers: Hard sees every chance to counter, Beginner overlooks most, nobody makes an illegal answer', async () => {
  let seen = { hard: 0, beginner: 0 };
  for (const l of Object.keys(seen)) for (let s = 1; s <= 30; s++) {
    const g = await scenario([{ battlefield: Array(6).fill('Mountain'), hand: ['Shivan Dragon'] }, { battlefield: ['Island', 'Island'], hand: ['Counterspell'] }], { seed: s });
    P(g, 1).agent = pilot('balanced', l); const dragon = find(g, 0, 'Shivan Dragon', 'hand'); await g.cast(P(g, 0), dragon);
    if (dragon.zone === 'graveyard') seen[l]++; eq(errors(g), [], 'errors');
  }
  ok(seen.hard === 30 && seen.beginner >= 2 && seen.beginner <= 16, JSON.stringify(seen));
});
await test('personalities prefer different cards, and the casual one is a new player each game', async () => {
  const g = await scenario([{ battlefield: ['Forest'], hand: ['Counterspell', 'Grizzly Bears', 'Harmonize'] }, {}]), p = P(g, 0), c = n => find(g, 0, n, 'hand');
  const like = (s, n) => liking(g, new Agent(s), p, c(n));
  ok(like('control', 'Counterspell') > 1 && like('control', 'Grizzly Bears') < 1 && like('value', 'Harmonize') > 1 && like('balanced', 'Harmonize') === 1, 'likes');
  const was = like('casual', 'Grizzly Bears'); eq(like('casual', 'Grizzly Bears'), was, 'steady within a game');
  const all = new Set(); for (let s = 0; s < 20; s++) { g.seed = s; all.add(like('casual', 'Grizzly Bears').toFixed(2)); } ok(all.size > 10, `${all.size} tastes in 20 games`);
  for (const s of Object.keys(PERSONAS)) ok(STYLES[s], `${s} can be chosen`);
});
await test('the political pilot leaves alone who left it alone, answers in kind and asks for truces', async () => {
  const g = await scenario([{ battlefield: ['Grizzly Bears'] }, { battlefield: ['Shivan Dragon', 'Shivan Dragon'] }, { battlefield: ['Forest'] }]), p = P(g, 0), a = p.agent = pilot('political', 'hard');
  ok(manners(g, a, p, P(g, 1)) < 1, 'no quarrel'); p.grudge[1] = 9; ok(manners(g, a, p, P(g, 1)) > 1, 'a quarrel'); p.grudge[1] = 0;
  g.round = 5; const d = a.proposeDeal(g, p); ok(d && d.to === P(g, 1), `a deal with the dangerous one: ${d?.kind}`); ok(!a.proposeDeal(g, p), 'not twice in a row');
});
await test('equipment: no equip onto a creature with shroud, and Skullclamp killing a 1/1 is a play that worked', async () => {
  const g = await scenario([{ battlefield: [...Array(4).fill('Forest'), 'Lightning Greaves', 'Swiftfoot Boots', 'Llanowar Elves'] }, {}]), p = P(g, 0); p.agent = pilot('balanced', 'hard');
  for (const o of p.battlefield) o.sick = false; g.attachEquipment(p, find(g, 0, 'Lightning Greaves'), find(g, 0, 'Llanowar Elves'));
  const all = p.agent.bestPlay(g, p, 'main1'); ok(!(all?.opts || []).some(o => /Swiftfoot Boots to/.test(o.why || '')), 'no equip that would be refused');
  const h = await scenario([{ battlefield: [...Array(4).fill('Forest'), 'Skullclamp', 'Llanowar Elves'] }, {}]), q = P(h, 0); q.agent = pilot('balanced', 'hard'); for (const o of q.battlefield) o.sick = false;
  const play = (q.agent.bestPlay(h, q, 'main1')?.opts || []).find(o => /Skullclamp/.test(o.why || '')); ok(play && await play.run(), 'it worked'); await h.sba(); ok(q.graveyard.some(o => o.card.name === 'Llanowar Elves'), 'the Elves died');
});
await test('numbers saved with a game are made safe', () => {
  eq(cleanSkill({ see: 9, combo: -1, judge: 'x', more: { laSamples: 1e9, trickFear: 1 }, evil: 1 }), { see: 1, combo: 0, judge: 0, more: { laSamples: 4, trickFear: true, guard: false } }, 'clean');
  eq([cleanSkill(null), cleanSkill('x')], [null, null], 'nothing'); ok(!giveSkill(new Agent('balanced'), {}).skill, 'an older replay has no level');
  for (const l of names) { const s = JSON.parse(JSON.stringify(levelSetup(l))); eq(giveSkill(new Agent('balanced'), s).skill, pilot('balanced', l).skill, `${l} through a file`); }
});
await test('hidden cards change nothing at any level', async () => {
  for (const l of names.slice(0, 4)) {
    const mk = async hand => { const g = await scenario([{ battlefield: [...Array(6).fill('Mountain'), 'Hill Giant'], hand: ['Lightning Bolt', 'Shivan Dragon'] }, { battlefield: ['Giant Spider', 'Island'], hand }]); P(g, 0).agent = pilot('balanced', l); return g; };
    const out = []; for (const h of [['Counterspell', 'Forest'], ['Grizzly Bears', 'Island']]) { const g = await mk(h); out.push([P(g, 0).agent.bestPlay(g, P(g, 0), 'main1')?.why, P(g, 0).agent.declareAttackers(g, P(g, 0)).length]); }
    eq(out[0], out[1], l);
  }
});
await test('look-ahead copies carry the level', async () => {
  const g = await scenario([{ battlefield: ['Forest'] }, {}]); P(g, 0).agent = pilot('control', 'easy');
  const c = cloneGame(g, 1); eq(c.players[0].agent.skill, P(g, 0).agent.skill, 'skill'); ok(c.players[0].agent !== P(g, 0).agent, 'its own copy');
});
await test('whole games at every level and personality: no errors, and the same game again from the saved numbers', async () => {
  const D = archetypes(), styles = Object.keys(STYLES);
  const play = async (i, through) => {
    const seat = k => { const s = levelSetup(names[(i + k) % 4]); return giveSkill(new Agent(styles[(i * 4 + k) % styles.length], { noise: s.noise }), through ? JSON.parse(JSON.stringify(s)) : s); };
    const g = new Game([0, 1, 2, 3].map(k => { const d = D[(i + k) % D.length].deck; return { playerName: `P${k + 1}`, deckName: d.deckName, color: '#888', agent: seat(k), commanders: d.commanders, cards: d.cards }; }), { beat: async () => {} }, { seed: 4100 + i, noLearning: true });
    await g.run(); eq(errors(g), [], 'errors'); return [g.winner?.name, g.round, g.logEntries.map(e => e.html).join('\n')];
  };
  for (let i = 0; i < 3; i++) eq(await play(i, false), await play(i, true), `game ${i}`);
});
console.log(`\n${passed} passed, ${failed} failed.`); if (failed) process.exit(1);
