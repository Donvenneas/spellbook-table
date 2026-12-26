// Hidden information (ROADMAP item 100): an AI decision must not read cards its pilot can't see. At each decision of
// every AI seat (main-phase plays, attacks, blocks, responses to spells), the decision is asked twice more on the same
// position: once as it is, once with every opponent's hand and library scrambled (the same number of cards in each,
// their library shuffled, hand cards swapped with library cards). Both extra asks use the same fixed random stream,
// the agent's own notes are put back after each, and the position is restored exactly, so the games play as they
// would without the check. A decision that changes when only hidden cards changed is reported (and fails the run).
//   node tests/hidden.mjs              8 games with the built-in cEDH decks (CI)
//   node tests/hidden.mjs --games 20 --seed 81000
// Then (Sprint 4) look-ahead games: seats 1 and 3 think ahead on copied games (lookahead.js), and each look-ahead
// decision (main-phase play, response, attack, end-of-turn play) is asked again the same way. Rules 59 and later: the
// copy's hidden cards are dealt from a fixed order, so a look-ahead decision can't change when only hidden cards moved.
//   node tests/hidden.mjs --lookahead 2   (the default; --lookahead 0 skips them)
import { readFileSync } from 'node:fs';
import { Game } from '../public/js/engine.js';
import { Agent, LA } from '../public/js/ai.js';
import { normalize } from '../public/js/scryfall.js';
import { parseText } from '../public/js/decks.js';
import { CEDH_PRESETS } from '../public/js/presets.js';
import { makeRng, shuffle } from '../public/js/util.js';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? +argv[i + 1] : d; };
const GAMES = opt('games', 8), SEED = opt('seed', 80000), LOOK = opt('lookahead', 2);
const cards = JSON.parse(readFileSync(new URL('./golden-cards.json', import.meta.url), 'utf8'));
const find = n => { const k = n.toLowerCase(); return cards[k] || Object.values(cards).find(c => c.name.toLowerCase().split(' // ')[0] === k.split(' // ')[0]); };
const decks = CEDH_PRESETS.map(p => { const commanders = [], main = []; for (const e of parseText(p.list).entries) { const raw = find(e.name); if (e.commander) commanders.push(normalize(raw)); else main.push({ card: normalize(raw), qty: e.qty }); } return { deckName: p.name, commanders, cards: main }; });
const styles = ['cedh', 'balanced', 'aggressive', 'defensive', 'combo'];

// What each checked decision comes to, as text
const SIGS = {
  bestPlay: best => (best ? `${best.why || '?'}@${Math.round((best.s || 0) * 100)}` : 'nothing'),
  declareAttackersPlan: list => (list || []).map(x => `${x.o.iid}>${x.target}`).sort().join(',') || 'no attack',
  declareBlockers: list => (list || []).map(x => `${x.b.iid}>${x.a.iid}`).sort().join(',') || 'no blocks',
  respond: r => (r ? `${r.kind}:${r.card?.card.name || r.source?.card.name || ''}` : 'pass'),
  // (rules 23) table politics: deals offered and answered, draw offers, redirect offers and answers
  proposeDeal: d => (d ? `${d.kind}>${d.to.idx}/${d.rounds}` : 'no deal'),
  considerDeal: v => String(!!v),
  offerDraw: v => String(!!v),
  considerDraw: v => String(!!v),
  redirectOffer: o => (o ? String(o.iid) : 'none'),
  considerRedirect: v => String(!!v),
};
let checked = 0, changed = 0;
const counts = {};
const reports = new Map();
/** @type {{ g: any, scramble: any, seed: number } | null} */ let cur = null;
// The position as the pilot sees it, then with the opponents' hidden cards scrambled; both asks with the same random
// stream and the agent's notes put back. ask(): the decision as text (sync or async).
async function twice(p, agent, method, ask) {
  const g = cur.g;
  const realRand = g.rand, notes = { ...agent };
  const once = async () => { g.rand = makeRng(12345); try { return await ask(); } finally { for (const k of Object.keys(agent)) if (!(k in notes)) delete agent[k]; Object.assign(agent, notes); } };
  const before = await once();
  const after = await scrambled(g, p, once);
  g.rand = realRand;
  note(g, p, method, before, after);
}
function twiceSync(p, agent, method, ask) {
  const g = cur.g;
  const realRand = g.rand, notes = { ...agent };
  const once = () => { g.rand = makeRng(12345); try { return ask(); } finally { for (const k of Object.keys(agent)) if (!(k in notes)) delete agent[k]; Object.assign(agent, notes); } };
  const before = once();
  const saved = scramble(g, p);
  let after;
  try { after = once(); } finally { restore(g, saved); g.rand = realRand; }
  note(g, p, method, before, after);
}
function scramble(g, p) {
  const saved = g.players.map(q => ({ hand: q.hand, library: q.library, zones: [...q.hand, ...q.library].map(o => o.zone) }));
  for (const q of g.opponents(p)) {
    const pool = [...q.hand, ...q.library];
    shuffle(pool, cur.scramble);
    q.hand = pool.slice(0, q.hand.length);
    q.library = pool.slice(q.hand.length);
    for (const o of q.hand) o.zone = 'hand';
    for (const o of q.library) o.zone = 'library';
  }
  return saved;
}
function restore(g, saved) { g.players.forEach((q, k) => { q.hand = saved[k].hand; q.library = saved[k].library; [...q.hand, ...q.library].forEach((o, j) => { o.zone = saved[k].zones[j]; }); }); }
async function scrambled(g, p, fn) { const saved = scramble(g, p); try { return await fn(); } finally { restore(g, saved); } }
function note(g, p, method, before, after) {
  checked++;
  counts[method] = (counts[method] || 0) + 1;
  if (before !== after) {
    changed++;
    const key = `${method}: ${before} → ${after}`;
    if (!reports.has(key)) reports.set(key, `seed ${cur.seed}, turn ${g.turn}, ${p.name}, ${method}: ${before}  became  ${after}`);
  }
}
// (the look-ahead entry points: [name, index of the deciding player in the arguments after the agent, decision as text])
const LA_SIGS = { play: [1, SIGS.bestPlay], respond: [1, SIGS.respond], attacks: [1, SIGS.declareAttackersPlan], eot: [1, v => String(!!v)] };
for (const [name, [pi, toSig]] of Object.entries(LA_SIGS)) {
  const orig = LA[name];
  LA[name] = async (agent, gg, ...rest) => {
    const pp = rest[pi - 1];
    if (cur && gg === cur.g && !gg.over && pp?.agent === agent) await twice(pp, agent, `lookahead.${name}`, async () => toSig(await orig(agent, gg, ...rest)));
    return orig(agent, gg, ...rest);
  };
}
async function play(i, look) {
  const seed = SEED + (look ? 5000 : 0) + i;
  const g = new Game([0, 1, 2, 3].map(k => { const d = decks[(i + k) % 4]; return { playerName: `P${k + 1}`, deckName: d.deckName, color: '#888', agent: new Agent(styles[(i + k) % 5], { lookahead: look && k % 2 === 0 }), commanders: d.commanders, cards: d.cards }; }),
    { beat: async () => {} }, { seed, noLearning: true });
  cur = { g, scramble: makeRng(seed ^ 0x51ed), seed };
  for (const p of g.players) {
    const agent = p.agent;
    for (const [method, toSig] of Object.entries(SIGS)) {
      const orig = agent[method];
      // (called on `this`: a look-ahead copy of the agent copies this wrapper too, and must act on itself, not on the
      // real agent)
      agent[method] = function (gg, pp, ...rest) {
        if (this === agent && gg === g && pp === p && !g.over) twiceSync(p, agent, method, () => toSig(orig.call(agent, gg, pp, ...rest)));
        return orig.call(this, gg, pp, ...rest);
      };
    }
  }
  await g.run();
  cur = null;
}
for (let i = 0; i < GAMES; i++) await play(i, false);
for (let i = 0; i < LOOK; i++) await play(i, true);
console.log(`Hidden information: ${GAMES} games and ${LOOK} look-ahead games, ${checked} decisions asked again with the opponents' hidden cards scrambled (${Object.entries(counts).map(([k, n]) => `${k} ${n}`).join(', ')}), ${changed} changed.`);
for (const r of [...reports.values()].slice(0, 10)) console.log(`  ${r}`);
if (changed) process.exitCode = 1;
