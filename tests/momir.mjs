// Momir Basic (ROADMAP 742, FORGE-STUDY F24, rules 53; momir.js): the format, the creature pool, the ability (cost,
// sorcery timing, once each turn, X limited by mana, no creature at X), the AI's use, a person's prompt, look-ahead
// copies without it, and replays: the picks are saved with their card data and played back the same even when the card
// database changes or is gone, and rules 52 games have no Momir at all.
//   node tests/momir.mjs            run them all (exit 1 on any failure)
//   node tests/momir.mjs replay     only the tests whose name contains "replay"
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { card, scenario, P, errors, logText } from './scenario.mjs';
import { Game, RULES } from '../public/js/engine.js';
import { Agent } from '../public/js/ai.js';
import { HumanAgent } from '../public/js/human.js';
import { FORMATS, checkDeck } from '../public/js/formats.js';
import { momirPool, momirSource, momirCreature, canMomir, momirMaxX, momirActivate, momirPickProblems, MOMIR_RULES } from '../public/js/momir.js';
import { cloneGame } from '../public/js/lookahead.js';
import { checkReplay } from '../public/js/replaydata.js';

const only = process.argv[2];
const results = [];
const test = async (name, fn) => {
  if (only && !name.toLowerCase().includes(only.toLowerCase())) return;
  try { const note = await fn(); results.push([name, null, note]); } catch (e) { results.push([name, e]); }
};
const eq = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
const ok = (cond, what) => { if (!cond) throw new Error(what); };

// The card database for these tests: the creatures of the saved snapshot (raw Scryfall cards), plus a token and an
// Un-card that must never be picked
const SNAP = JSON.parse(readFileSync(new URL('./cards-snapshot.json', import.meta.url), 'utf8'));
const TOKEN = { id: 'tok-1', name: 'Zombie Token', layout: 'token', type_line: 'Token Creature — Zombie', cmc: 0, legalities: {} };
const UNCARD = { id: 'un-1', name: 'Silly Creature', layout: 'normal', type_line: 'Creature — Clown', cmc: 2, legalities: { vintage: 'not_legal' } };
const DB = [...SNAP, TOKEN, UNCARD];
const source = (list = DB) => momirSource(async () => list);
const BASICS = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
const basicDeck = () => ({ deckName: 'Momir Basic lands', commanders: [], cards: BASICS.map(n => ({ card: card(n), qty: 12 })) });

// A whole AI game of Momir Basic; picks: the saved picks to start from (a replay), src: the card database
async function momirGame(seed, { picks = [], src = source(), rules = RULES, styles = ['balanced', 'aggressive'] } = {}) {
  const seats = [0, 1].map(k => ({ playerName: `P${k + 1}`, deckName: 'basics', color: '#888', agent: new Agent(styles[k]), ...basicDeck() }));
  const g = new Game(seats, { beat: async () => {} }, { seed, noLearning: true, rules, format: 'momir', momir: { picks, source: src } });
  await g.run();
  const log = g.logEntries.map(e => e.html).join('\n');
  return { g, picks, hash: createHash('sha1').update(log).digest('hex').slice(0, 16) };
}
// A Momir board for single checks: lands in play, cards in hand, main phase of P1's turn
async function board({ lands = 4, hand = ['Forest', 'Island'], rules = RULES, src = source(), picks = [] } = {}) {
  const g = await scenario([{ battlefield: Array(lands).fill('Forest'), hand }, { battlefield: ['Island'] }], { format: 'momir', rules });
  if (rules >= MOMIR_RULES) {
    // (scenario builds the game without opts.momir: give it the ability as a Momir table would)
    const { setupMomir } = await import('../public/js/momir.js');
    setupMomir(g, { picks, source: src });
  }
  g.active = 0; g.phase = 'main1'; g.turn = 3;
  return g;
}

// ---------- the format
await test('format: 24 life, two seats, 60 basic lands; anything else is flagged', async () => {
  const f = FORMATS.momir;
  ok(f && f.momir && f.life === 24 && f.seats === 2 && f.deck === 60, 'format entry');
  eq(checkDeck(basicDeck(), 'momir'), [], 'a deck of basics is fine');
  const bad = basicDeck(); bad.cards.push({ card: card('Grizzly Bears'), qty: 1 });
  ok(checkDeck(bad, 'momir').some(w => /basic lands only: Grizzly Bears/.test(w)), 'a creature in the deck is flagged');
  const g = await board();
  eq(P(g, 0).life, 24, 'starting life');
});

// ---------- the pool
await test('pool: creature cards by mana value in a fixed order; no tokens, Un-cards or noncreatures', async () => {
  const pool = momirPool(DB);
  ok(!momirCreature(TOKEN) && !momirCreature(UNCARD), 'token and Un-card left out');
  for (const [x, l] of pool) {
    ok(l.every(c => c.cmc === x && /creature/i.test((c.card_faces?.[0]?.type_line || c.type_line).split('—')[0])), `mana value ${x}: creatures only`);
    ok(l.every((c, i) => !i || l[i - 1].name <= c.name), `mana value ${x}: sorted by name`);
  }
  ok((pool.get(2) || []).length > 50 && (pool.get(3) || []).length > 50, 'plenty at 2 and 3');
  const shuffled = [...DB].reverse();
  eq(momirPool(shuffled).get(3).map(c => c.id), pool.get(3).map(c => c.id), 'order does not depend on the file order');
  return `${[...pool.values()].reduce((a, l) => a + l.length, 0)} creatures, mana values ${Math.min(...pool.keys())}–${Math.max(...pool.keys())}`;
});

// ---------- the ability
await test('ability: pay X, discard, a token copy of a creature with mana value X; once each turn', async () => {
  const g = await board();
  const p = P(g, 0);
  ok(canMomir(g, p), 'can activate in the main phase');
  eq(momirMaxX(g, p), 4, 'X up to the four Forests');
  const discard = p.hand[0];
  ok(await momirActivate(g, p, 3, discard), 'activated');
  eq(p.graveyard.includes(discard), true, 'the card was discarded');
  eq(p.battlefield.filter(o => o.fx.type.land && o.tapped).length, 3, 'three lands tapped');
  const t = p.battlefield.find(o => o.token && o.fx.type.creature);
  ok(t, 'a creature token');
  eq(t.card.cmc, 3, 'mana value 3');
  ok(t.sick, 'summoning sick');
  eq(g.momir.picks.length, 1, 'the pick is saved');
  eq(g.momir.picks[0].card.name, t.card.name, 'saved with its card data');
  ok(!canMomir(g, p), 'only once each turn');
  ok(!(await momirActivate(g, p, 1, p.hand[0])), 'a second activation is refused');
  g.turn = 5;
  ok(canMomir(g, p), 'again next turn');
  eq(errors(g).length, 0, 'simulator errors');
  return t.card.name;
});
await test('ability: sorcery speed (not with something on the stack, not on another turn), X no more than the mana', async () => {
  const g = await board({ lands: 2 });
  const p = P(g, 0);
  ok(!(await momirActivate(g, p, 3, p.hand[0])), 'X = 3 with two lands is refused');
  g.phase = 'combat';
  ok(!canMomir(g, p), 'not in combat');
  g.phase = 'main2';
  ok(canMomir(g, p), 'second main phase is fine');
  g.active = 1;
  ok(!canMomir(g, p), "not on the opponent's turn");
  g.active = 0;
  g.stack.push({ o: p.battlefield[0], effects: [] });
  ok(!canMomir(g, p), 'not with something on the stack');
  g.stack.length = 0;
  p.hand.length = 0;
  ok(!canMomir(g, p), 'not without a card to discard');
});
await test('ability: no creature with that mana value creates nothing (and the empty pick is saved)', async () => {
  const g = await board({ src: source([]) });
  const p = P(g, 0);
  ok(await momirActivate(g, p, 2, p.hand[0]), 'activated');
  ok(!p.battlefield.some(o => o.token), 'no token');
  eq(g.momir.picks, [{ x: 2, card: null }], 'empty pick saved');
  ok(/no creature card with mana value 2/.test(logText(g)), 'logged');
});
await test('rules 52: a Momir Basic table at rules 52 has no Momir ability', async () => {
  const g = await board({ rules: 52 });
  eq(g.momir, null, 'no Momir state');
  ok(!canMomir(g, P(g, 0)), 'cannot activate');
});

// ---------- the AI
await test('AI: plays its land, then Momir with all its mana, discarding a card', async () => {
  const g = await board({ lands: 3, hand: ['Forest', 'Island', 'Swamp'] });
  const p = P(g, 0);
  p.landsPlayed = 0;
  await p.agent.mainPhase(g, p, 'main1');
  const t = p.battlefield.find(o => o.token);
  ok(t, 'a token');
  eq(t.card.cmc, 4, 'X = 4 (three lands and the one it played)');
  eq(p.hand.length, 1, 'played one land, discarded one');
  eq(p.momirTurn, g.turn, 'used this turn');
  return t.card.name;
});
await test('AI games: Momir Basic plays out with no simulator errors, every seat using Momir', async () => {
  const notes = [];
  for (const seed of [7401, 7402, 7403]) {
    const { g } = await momirGame(seed);
    eq(errors(g).length, 0, `seed ${seed}: simulator errors`);
    ok(g.over, `seed ${seed}: the game ended`);
    const uses = g.players.map(q => (logText(g).match(new RegExp(`${q.name} activates Momir`, 'g')) || []).length);
    ok(uses.every(n => n >= 2), `seed ${seed}: each seat used Momir (${uses})`);
    ok(g.momir.picks.length >= 4 && g.momir.picks.every(m => !m.card || m.card.cmc === m.x), `seed ${seed}: picks match X`);
    notes.push(`seed ${seed}: ${g.winner?.name ?? 'draw'} on round ${g.round}, ${g.momir.picks.length} creatures`);
  }
  return notes.join('; ');
});

// ---------- a person
await test("person: the main phase offers Momir; X and the discard are asked, and it's carried out", async () => {
  const g = await board();
  const p = P(g, 0);
  const asked = [];
  let step = 0;
  const ui = { panels: false, replaying: false, view: null, autoAnswers: new Map(), amend() {}, ask: async (text, opts) => {
    asked.push(text);
    step++;
    if (step === 1) { const b = opts.buttons.find(x => x.value === 'momir'); ok(b, `a Momir button (${opts.buttons.map(x => x.label).join(' | ')})`); return { button: 'momir' }; }
    if (step === 2) { ok(opts.buttons.some(x => x.value === 4) && !opts.buttons.some(x => x.value === 5), 'X offered up to 4'); return { button: 2 }; }
    if (step === 3) return { obj: opts.objs.find(o => o.card.name === 'Island') };
    ok(!opts.buttons.some(x => x.value === 'momir'), 'no Momir button after using it');
    return { button: 'pass' };
  } };
  p.agent = new HumanAgent('balanced', ui);
  await p.agent.mainPhase(g, p, 'main1');
  const t = p.battlefield.find(o => o.token);
  ok(t && t.card.cmc === 2, 'a mana value 2 token');
  ok(p.graveyard.some(o => o.card.name === 'Island'), 'the Island was discarded');
  ok(/Momir/.test(asked[1]) && /discard/.test(asked[2]), 'asked for X, then the discard');
  return t.card.name;
});
await test('person: no Momir button outside Momir Basic (other games keep their button numbers)', async () => {
  const g = await scenario([{ battlefield: ['Forest'], hand: ['Island'] }, {}]);
  g.active = 0;
  let buttons = null;
  P(g, 0).agent = new HumanAgent('balanced', { panels: false, replaying: false, view: null, autoAnswers: new Map(), amend() {}, ask: async (t, o) => { buttons ||= o.buttons; return { button: 'pass' }; } });
  await P(g, 0).agent.mainPhase(g, P(g, 0), 'main1');
  ok(buttons && !buttons.some(b => b.value === 'momir'), 'no Momir button');
});

// ---------- look-ahead
await test('look-ahead: a copied game has no Momir, so a simulation never picks a creature', async () => {
  const g = await board();
  const ng = cloneGame(g, 5);
  ok(!ng.momir && !canMomir(ng, ng.players[0]), 'no Momir in the copy');
  eq(g.momir.picks.length, 0, 'the real game is untouched');
});

// ---------- replays
await test('replay: the same seed and saved picks play the same game, even with a different card database', async () => {
  const first = await momirGame(7410);
  const saved = JSON.parse(JSON.stringify(first.picks));
  ok(saved.length >= 4, 'picks were saved');
  // (the card database changed: only half the creatures, in the other order; and then no database at all)
  const half = source(DB.filter((c, i) => i % 2));
  const again = await momirGame(7410, { picks: JSON.parse(JSON.stringify(saved)), src: half });
  eq(again.hash, first.hash, 'same log with a different database');
  eq(again.g.winner?.name ?? null, first.g.winner?.name ?? null, 'same winner');
  const none = await momirGame(7410, { picks: JSON.parse(JSON.stringify(saved)), src: async () => [] });
  eq(none.hash, first.hash, 'same log with no database');
  eq(none.picks, saved, 'the picks are unchanged');
  // (and a fresh game with another database but no saved picks does differ, so the test means something)
  const fresh = await momirGame(7410, { src: half });
  ok(fresh.hash !== first.hash, 'a different database without saved picks plays differently');
  return `${saved.length} picks, ${first.g.winner?.name ?? 'draw'} on round ${first.g.round}`;
});
await test('replay: an undone game that goes another way drops the saved picks after where it changed', async () => {
  const g = await board();
  g.momir.picks.push({ x: 3, card: null }, { x: 5, card: null });
  const p = P(g, 0);
  await momirActivate(g, p, 2, p.hand[0]);
  eq(g.momir.picks.length, 1, 'the stale picks are gone');
  eq(g.momir.picks[0].x, 2, 'the new pick is X = 2');
  ok(g.momir.picks[0].card, 'with a creature from the database');
});
await test('replay file: damaged or edited Momir picks are refused', async () => {
  const { picks } = await momirGame(7411);
  eq(momirPickProblems({ picks }), [], 'saved picks check out');
  const edited = JSON.parse(JSON.stringify(picks));
  const k = edited.findIndex(m => m.card);
  edited[k].card.power = '99';
  ok(momirPickProblems({ picks: edited }).length === 1, 'an edited creature is caught');
  ok(momirPickProblems({ picks: 'x' }).length === 1, 'a pick list that is not a list');
  const data = { rules: RULES, cards: {}, hashes: {}, spellbook: [], momir: { picks: edited } };
  ok(checkReplay(data).problems.some(s => /Momir/.test(s)), 'checkReplay refuses it');
  eq(checkReplay({ ...data, momir: { picks } }).problems, [], 'and accepts the real picks');
});

let failed = 0;
for (const [name, err, note] of results) {
  if (err) { failed++; console.log(`FAIL  ${name}\n      ${err.stack?.split('\n').slice(0, 3).join('\n      ') || err}`); }
  else console.log(`ok    ${name}${note ? ` (${note})` : ''}`);
}
console.log(`\n${results.length - failed} of ${results.length} Momir Basic tests passed.`);
process.exit(failed ? 1 : 0);
