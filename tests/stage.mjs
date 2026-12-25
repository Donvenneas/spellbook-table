// The 3D table's event layer (Round 14: stage3.js, director3.js) with real games and no screen: whole AI games are
// played without it, with it, and with a picture that breaks every time, and must come out exactly the same; every cue
// comes from the game event it is named after; and a crowd of events shows less of each, within the effects' budget.
//   node tests/stage.mjs [name filter]   (exit 1 on any failure)
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Game } from '../public/js/engine.js';
import { Agent } from '../public/js/ai.js';
import { normalize } from '../public/js/scryfall.js';
import { parseText } from '../public/js/decks.js';
import { CEDH_PRESETS } from '../public/js/presets.js';
import { stage, Stage, CUES } from '../public/js/stage3.js';
import { Director, CRY } from '../public/js/director3.js';
import { SOUNDS, Sfx } from '../public/js/sound3.js';
import { Effects } from '../public/js/fx3.js';
import { lookOf } from '../public/js/cardlook3.js';
import { scenario, P, find, settle } from './scenario.mjs';

const filter = process.argv[2]?.toLowerCase();
let passed = 0, failed = 0;
async function test(name, f) {
  if (filter && !name.toLowerCase().includes(filter)) return;
  const at = performance.now();
  try { const say = await f(); passed++; console.log(`  ok    ${name}${say ? `  (${say})` : ''}  ${Math.round(performance.now() - at)} ms`); } catch (e) { failed++; console.log(`  FAIL  ${name}\n        ${e.stack?.split('\n').slice(0, 4).join('\n        ')}`); }
}
const ok = (c, m) => { if (!c) throw new Error(m); };
globalThis.document ||= /** @type {any} */ ({ body: { dataset: {}, classList: { contains: () => false } } });

/** A table with places but no picture: what the director needs from table3d.js. */
class Bare {
  constructor() {
    this.W = 1500; this.H = 850; this.top = 8; this.time = 0; this.fx = new Effects(); this.actors = new Map(); this.loose = []; this.origins = new Map(); this.cam = { push: 0 }; this.mood = { c: [0, 0, 0], a: 0 }; this.looks = 0; this.most = 0;
    this.director = new Director(this); this.boards = [];
  }
  bind(g) {
    this.view = { g, humanIdx: 0 }; const spot = (x, y) => ({ x, y, w: 44, h: 62 });
    this.boards = g.players.map((p, i) => { const x = 20 + (i % 2) * 740, y = 20 + (i >> 1) * 410; return { x, y, w: 720, h: 390, av: { x: x + 30, y: y + 26, r: 18 }, piles: { library: spot(x + 600, y + 350), graveyard: spot(x + 640, y + 350), exile: spot(x + 680, y + 350) }, hand: spot(x + 300, y + 360), color: [0.4, 0.2, 0.9], life: spot(x + 660, y + 10), shock: 0 }; });
    this.director.bind(g, () => true); g.on('update', () => this.read(g));
  }
  actor(iid, o) { const t = { x: 700, y: 400, z: 10, rx: 0, ry: 0, rz: 0, w: 60 }; return { iid, o, t, p: { ...t }, slot: '', look: lookOf(o.card), flash: [0, 0, 0], phase: 1, hitAt: 0 }; }
  /** What table3d.js does when it reads the page: cards appear, move and go. */
  read(g) {
    const here = new Set(); let n = 0;
    const put = (o, slot) => { here.add(o.iid); let a = this.actors.get(o.iid); const t = { x: 60 + (n * 67) % 1380, y: 60 + (n++ * 31) % 700, z: 10, rx: 0, ry: 0, rz: 0, w: 60 }; if (!a) { a = this.actor(o.iid, o); this.actors.set(o.iid, a); a.t = t; this.director.arrive(a, slot, false); } else { a.t = t; if (a.slot !== slot) this.director.launch(a, slot); } a.slot = slot; if (a.fly) { this.director.landed(a); } };
    for (const p of g.players) for (const o of p.battlefield) put(o, `battlefield:${p.idx}`);
    for (const it of g.stack) if (!it.ability && it.o) put(it.o, 'spot');
    for (const k of [...this.actors.keys()]) if (!here.has(k)) this.actors.delete(k);
    for (let i = 0; i < 4; i++) { this.time += 1 / 60; this.fx.step(1 / 60); this.most = Math.max(this.most, this.fx.parts.length); }
    this.loose = this.loose.slice(-60);
  }
  focus() { this.looks++; }
}

const cards = JSON.parse(readFileSync(new URL('./golden-cards.json', import.meta.url), 'utf8'));
const byName = n => { const k = n.toLowerCase(); return cards[k] || Object.values(cards).find(c => c.name.toLowerCase().split(' // ')[0] === k.split(' // ')[0]); };
const decks = CEDH_PRESETS.map(p => { const commanders = [], main = []; for (const e of parseText(p.list).entries) { const c = normalize(byName(e.name)); if (e.commander) commanders.push(c); else main.push({ card: c, qty: e.qty }); } return { commanders, cards: main }; });
/** A whole AI game. @param {(g: any) => void} [watch] */
async function play(seed, watch) {
  const g = new Game([0, 1, 2, 3].map(k => ({ playerName: `P${k + 1}`, deckName: 'd', color: ['#c33', '#3c3', '#33c', '#cc3'][k], agent: new Agent(['cedh', 'balanced', 'aggressive', 'combo'][k]), ...decks[(seed + k) % decks.length] })), { beat: async () => {} }, { seed, noLearning: true });
  watch?.(g); await g.run();
  return createHash('sha1').update(g.logEntries.map(e => e.html).join('\n') + g.steps + (g.winner?.name || '')).digest('hex');
}
const heard = new Set();
stage.on('update', () => {}); for (const c of CUES) stage.on(c, () => heard.add(c));

for (const seed of [81, 82, 83]) await test(`games: the same with and without the 3D table's events (seed ${seed})`, async () => {
  const plain = await play(seed), t = new Bare(); stage.faults = 0;
  const shown = await play(seed, g => t.bind(g));
  ok(shown === plain, 'the game came out differently'); ok(stage.faults === 0, `${stage.faults} pictures failed`); ok(t.most > 50, 'nothing was shown'); ok(t.most <= t.fx.max, `${t.most} particles`);
  return `${stage.told} things told, at most ${t.most} particles, camera asked ${t.looks} times`;
});
await test('games: a picture that breaks every time changes nothing and stops nothing', async () => {
  const plain = await play(81), t = new Bare(), warn = console.warn; stage.faults = 0; console.warn = () => {};
  for (const k of ['cast', 'moved', 'damaged', 'life', 'resolved', 'tapped', 'turn', 'charge', 'attacked', 'over']) t.director[k] = () => { throw new Error('broken on purpose'); };
  try { ok(await play(81, g => t.bind(g)) === plain, 'the game came out differently'); } finally { console.warn = warn; }
  ok(stage.faults > 20, 'nothing broke, so nothing was tested'); const n = stage.faults; stage.faults = 0; return `${n} failures ignored`;
});

/** What is told while f runs on a board. */
async function told(players, f) {
  const g = await scenario(players), s = new Stage(), out = []; for (const c of CUES) if (c !== 'update') s.on(c, d => out.push([c, d]));
  g.active = 0; g.phase = 'main1'; s.bind(g); s.look(); await f(g); s.look(); return { out, g, names: out.map(x => x[0]), s };
}
await test('cues: a burn spell is cast, does its damage as itself, kills, and has resolved', async () => {
  const { out, names, g } = await told([{ battlefield: ['Mountain'], hand: ['Lightning Bolt'] }, { battlefield: ['Grizzly Bears'] }], async g => { const bear = find(g, 1, 'Grizzly Bears'); await g.cast(P(g, 0), find(g, 0, 'Lightning Bolt', 'hand'), { targets: [{ obj: bear }] }); await settle(g); });
  for (const c of ['cast', 'tapped', 'damaged', 'left', 'destroyed', 'resolved']) ok(names.includes(c), `no "${c}": ${names}`);
  ok(names.indexOf('cast') < names.indexOf('damaged') && names.indexOf('damaged') < names.indexOf('destroyed'), `order: ${names}`);
  const hit = out.find(x => x[0] === 'damaged')[1]; ok(hit.n === 3 && hit.by?.o?.card.name === 'Lightning Bolt', 'the damage does not know its spell');
  return names.filter((c, i) => names.indexOf(c) === i).join(', ') + (g ? '' : '');
});
await test('cues: attacking, blocking (seat 0\'s first card included), counters and tapping', async () => {
  const { names, s, g, out } = await told([{ battlefield: ['Grizzly Bears'] }, { battlefield: ['Llanowar Elves'] }], async () => {});
  const a = find(g, 0, 'Grizzly Bears'), b = find(g, 1, 'Llanowar Elves'); names.length = 0;
  a.attacking = 1; a.tapped = true; s.look(); b.blocking = 0; s.look(); a.counters = 2; s.look(); a.counters = 1; s.look(); a.attacking = null; b.blocking = null; s.look();
  const seen = out.map(x => x[0]); for (const c of ['attacked', 'tapped', 'blocked', 'counterAdded', 'counterRemoved']) ok(seen.filter(x => x === c).length === 1, `"${c}" told ${seen.filter(x => x === c).length} times`);
});
await test('cues: nothing old is told after fast-forward', async () => {
  const g = await scenario([{ battlefield: ['Forest'] }, {}]); let live = false; const s = new Stage(), out = []; for (const c of ['entered', 'tapped', 'attacked']) s.on(c, () => out.push(c));
  s.bind(g, () => live); g.emit?.('update'); find(g, 0, 'Forest').tapped = true; live = true; s.stale = true; s.look(); ok(!out.length, `told ${out}`);
});
await test('cues: a crowd of events shows less of each, and a pause brings it back', () => {
  const s = new Stage(); let t = 1000; s.now = () => t; const one = s.room(); let low = 1; for (let i = 0; i < 80; i++) { t += 5; low = s.room(); } ok(one === 1 && low <= 0.2, `${one}, ${low}`); t += 6000; ok(s.room() === 1, 'never recovers');
});
await test('cues: a listener that fails doesn\'t keep the next one from hearing', () => {
  const s = new Stage(), warn = console.warn; let n = 0; console.warn = () => {}; s.on('turn', () => { throw new Error('x'); }).on('turn', () => n++); try { s.tell('turn', {}); s.tell('turn', {}); } finally { console.warn = warn; } ok(n === 2 && s.faults === 2, `${n} ${s.faults}`);
});
await test('sounds: every sound the director asks for exists', () => {
  const src = readFileSync(new URL('../public/js/director3.js', import.meta.url), 'utf8'), names = new Set([...Object.values(CRY)]);
  for (const m of src.matchAll(/this\.sound\(([^;]*)/g)) for (const q of m[1].matchAll(/'([a-zA-Z]+)'/g)) names.add(q[1]);
  for (const m of src.matchAll(/^const (?:LANDS|VOICE|HEARD|FALLS|HITS) = \{(.*)\};/gm)) for (const q of m[1].matchAll(/: '([a-zA-Z]+)'/g)) names.add(q[1]);
  const none = [...names].filter(n => !SOUNDS[n] && !['graveyard', 'hand', 'exile', 'return', 'artifact'].includes(n)); ok(!none.length, `missing: ${none}`); ok(names.size > 40, `only ${names.size} found`); ok(typeof Sfx.place === 'function', 'no place'); return `${names.size} names`;
});
if (!filter) await test('cues: whole games tell nearly every kind of thing', () => { const none = CUES.filter(c => !heard.has(c)); ok(none.length <= 6, `never told: ${none}`); return none.length ? `not in these games: ${none.join(', ')}` : 'all of them'; });

console.log(`Stage: ${passed} passed, ${failed} failed.`);
process.exit(failed ? 1 : 0);
