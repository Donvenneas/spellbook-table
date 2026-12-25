// Stress (Phase 10): huge boards, long stacks and token floods, each checked for the right result and for a time no page
// should be frozen longer than. The limits are about ten times what a desktop PC of 2019 needs, so a slow CI machine
// passes and a return of the old quadratic or cubic work does not.
//   node tests/stress.mjs [name filter]
import { scenario, P, find, settle, errors } from './scenario.mjs';
import { checkInvariants } from '../public/js/invariants.js';

const only = (process.argv[2] || '').toLowerCase();
let ran = 0, failed = 0;
const test = async (name, limit, fn) => {
  if (only && !name.toLowerCase().includes(only)) return;
  ran++;
  try { const ms = await fn(); if (ms > limit) throw new Error(`took ${Math.round(ms)} ms, the limit is ${limit}`); console.log(`  ok   ${name}: ${Math.round(ms)} ms (limit ${limit})`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${e.message}`); }
};
const eq = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
const timed = async f => { const t = performance.now(); await f(); return performance.now() - t; };
const clean = g => { eq(errors(g).slice(0, 2), [], 'simulator errors'); eq(checkInvariants(g, true).slice(0, 3), [], 'broken rules'); };
const mix = (n, names = ['Grizzly Bears', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Forest']) => Array.from({ length: n }, (_, i) => names[i % names.length]);

await test('1,000 permanents: ten state checks', 1500, async () => { const g = await scenario([{ battlefield: [...mix(499), 'Glorious Anthem'] }, { battlefield: mix(500) }]); const ms = await timed(async () => { for (let i = 0; i < 10; i++) await g.sba(); }); clean(g); return ms; });
await test('300 creatures against 300: the AI declares its attack', 9000, async () => { const g = await scenario([{ battlefield: mix(500) }, { battlefield: mix(500) }]); g.active = 0; return timed(() => P(g, 0).agent.declareAttackers(g, P(g, 0))); });
await test('100 attackers against 100 blockers: every block is legal', 6000, async () => {
  const g = await scenario([{ battlefield: mix(100, ['Grizzly Bears', 'Hill Giant', 'Serra Angel']) }, { battlefield: mix(100, ['Grizzly Bears', 'Hill Giant']) }]);
  const at = P(g, 0).battlefield; at.forEach(o => { o.attacking = 1; });
  let blocks;
  const ms = await timed(async () => { blocks = await P(g, 1).agent.declareBlockers(g, P(g, 1), at); });
  const list = Array.isArray(blocks) ? blocks : blocks?.blocks || [];
  for (const { b, a } of list) if (!g.canBlock(b, a)) throw new Error(`${b.card.name} can't block ${a.card.name}`);
  eq(new Set(list.map(x => x.b)).size, list.length, 'each blocker blocks once');
  return ms;
});
await test('600 triggers on the stack at once: every one resolves', 3000, async () => {
  const g = await scenario([{ battlefield: [...Array(600).fill('Impact Tremors'), 'Forest'], hand: ['Llanowar Elves'] }, { life: 1000 }]);
  const ms = await timed(async () => { await g.cast(P(g, 0), P(g, 0).hand[0]); await settle(g); });
  eq([P(g, 1).life, g.stack.length], [400, 0], 'life and stack'); clean(g); return ms;
});
await test('Landfall doubling Scute Swarms to more than 1,300', 9000, async () => {
  const g = await scenario([{ battlefield: [...Array(6).fill('Forest'), ...Array(6).fill('Scute Swarm')], hand: Array(8).fill('Forest') }, { life: 40 }]), p = P(g, 0);
  const ms = await timed(async () => { for (let k = 0; k < 8; k++) { p.landsPlayed = 0; await g.playLand(p, find(g, 0, 'Forest', 'hand')); await settle(g); } });
  // (lands first, so nothing triggers while the board is set up; the first land played is the seventh: every Swarm copies itself each time)
  eq(p.battlefield.filter(o => o.card.name === 'Scute Swarm').length, 6 * 2 ** 8, 'Swarms'); clean(g); return ms;
});
await test('A thousand tokens die together', 4000, async () => {
  const g = await scenario([{ battlefield: Array(1000).fill('Grizzly Bears'), hand: ['Wrath of God'] }, {}]); g.active = 0; P(g, 0).infiniteMana = g.turn;
  const ms = await timed(async () => { await g.cast(P(g, 0), P(g, 0).hand[0]); await settle(g); });
  eq([P(g, 0).battlefield.length, P(g, 0).graveyard.length], [0, 1001], 'battlefield and graveyard'); clean(g); return ms;
});
console.log(`Stress: ${ran - failed} of ${ran} passed.`);
process.exit(failed ? 1 : 0);
