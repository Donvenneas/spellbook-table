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
import { Reel, RANK, tempo } from '../public/js/reel3.js';
import { scenario, P, find, settle, tgtPlayer, logText, resolveEffects } from './scenario.mjs';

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
    for (let i = 0; i < 4; i++) { this.time += 1 / 60; this.fx.step(1 / 60); this.director.reel.step(1 / 60); const on = this.director.reel.on; if (on && on !== this.lastScene) { this.lastScene = on; (this.scenes ||= []).push(on.key.replace(/\d+$/, '')); } this.most = Math.max(this.most, this.fx.parts.length); }
    this.loose = this.loose.slice(-60);
  }
  focus() { this.looks++; }
  slowMotion(k, s) { this.slows = (this.slows || 0) + 1; this.slowest = [k, s]; }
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
  for (let i = 0; i < 1200; i++) { t.time += 1 / 60; t.fx.step(1 / 60); t.director.reel.step(1 / 60); const on = t.director.reel.on; if (on && on !== t.lastScene) { t.lastScene = on; t.scenes.push(on.key.replace(/\d+$/, '')); } }
  ok(t.scenes.at(-1) === 'over' && t.scenes.filter(x => x === 'over').length === 1, `the ending was not the last scene: ${t.scenes.slice(-4)}`); ok(!t.director.reel.on && !t.director.reel.list.length, 'scenes left over'); for (const k of ['turn', 'command']) ok(t.scenes.includes(k), `no "${k}" scene`);
  return `${t.scenes.length} scenes (${[...new Set(t.scenes)].join(', ')}), ${stage.told} things told, at most ${t.most} particles, camera asked ${t.looks} times`;
});
await test('games: a picture that breaks every time changes nothing and stops nothing', async () => {
  const ears = Object.fromEntries(Object.entries(stage.ears).map(([k, v]) => [k, v.slice()])), plain = await play(81), t = new Bare(), warn = console.warn; stage.faults = 0; console.warn = () => {};
  for (const k of ['cast', 'moved', 'damaged', 'life', 'resolved', 'tapped', 'turn', 'charge', 'attacked', 'over']) t.director[k] = () => { throw new Error('broken on purpose'); };
  try { ok(await play(81, g => t.bind(g)) === plain, 'the game came out differently'); } finally { console.warn = warn; stage.ears = ears; }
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
// ---------- the big moments (reel3.js)
const scene = (key, rank, log, o = {}) => ({ key, rank, life: 1, wait: 1, start: n => log.push(`${key}+${n}`), end: cut => log.push(`${key}${cut ? '!' : '-'}`), ...o });
const run = (r, s) => { for (let i = 0; i < Math.round(s * 100); i++) r.step(0.01); };
await test('reel: a greater moment cuts a smaller one, smaller ones wait their turn by rank', () => {
  const r = new Reel(), log = []; r.add(scene('turn', 1, log)); r.add(scene('combo', 5, log)); r.add(scene('spell', 3, log)); r.add(scene('wipe', 4, log, { wait: 3 })); run(r, 3.1);
  ok(log.join(' ') === 'turn+1 turn! combo+1 combo- wipe+1 wipe-', log.join(' ')); // (the spell waited longer than its second and was dropped)
  ok(r.dropped === 1 && r.cut === 1, `${r.dropped} dropped, ${r.cut} cut`);
});
await test('reel: the same moment again adds to the one playing or waiting, and still ends', () => {
  const r = new Reel(), log = []; r.add(scene('combo', 5, log, { again: n => log.push(`again${n}`) })); for (let i = 0; i < 500; i++) r.add(scene('combo', 5, log, { again: () => {} })); r.add(scene('turn', 1, log, { wait: 9 })); r.add(scene('turn', 1, log, { wait: 9 }));
  ok(r.on?.n === 501 && r.list.length === 1, 'they piled up'); run(r, 1.6); ok(log.includes('turn+2') && log.includes('combo-'), log.join(' '));
});
await test('reel: a question, a skip and a full list make way; endings stay', () => {
  const r = new Reel(), log = []; r.add(scene('spell', 3, log, { life: 5 })); r.add(scene('turn', 1, log)); r.add(scene('fall', RANK.fall - 3.5, log)); run(r, 0.5); r.yield(); run(r, 0.4); ok(!r.on && !r.list.length, 'still there after a question');
  r.add(scene('over', RANK.over, log, { life: 5 })); r.yield(); run(r, 2); ok(r.on?.key === 'over', 'the ending made way for a question'); ok(r.stop() && !r.on, 'not skipped'); ok(!r.stop(), 'nothing to skip');
  for (let i = 0; i < 40; i++) r.add(scene('s' + i, 1, log)); ok(r.list.length <= r.max, `${r.list.length} waiting`);
});
await test('speed: the setting wins, Auto follows the game\'s own speed', () => {
  ok(tempo('2', 0) === 2 && tempo('0.5', 4) === 0.5, 'setting'); let last = 0; for (let i = 0; i < 5; i++) { const k = tempo('auto', i); ok(k > last, 'not faster'); last = k; } ok(tempo('auto', undefined) > 0 && tempo('', NaN) === 1, 'no clock');
});
await test('scenes: a winning attack: the blow, the fall, then the ending, and the game never waits', async () => {
  const g = await scenario([{ battlefield: ['Shivan Dragon'] }, {}]), t = new Bare(), order = []; g.players[1].life = 3; g.active = 0; g.phase = 'combat'; stage.faults = 0; t.bind(g); g.emit('update');
  const dragon = find(g, 0, 'Shivan Dragon'); dragon.attacking = 1; g.emit('update'); g.players[1].life = -2; g.emit('life', { p: 1, d: -5 }); g.players[1].lost = true; g.emit('loss', g.players[1]); g.winner = g.players[0]; g.over = true; g.emit('over', g.winner);
  ok(!t.director.reel.on || t.director.reel.on.key === 'blow', 'the ending came before the blow');
  for (let i = 0; i < 600; i++) { t.time += 1 / 60; t.fx.step(1 / 60); t.director.reel.step(1 / 60); const k = t.director.reel.on?.key; if (k && k !== order.at(-1)) order.push(k); }
  ok(order[0] === 'blow' && order.at(-1) === 'over' && t.slows === 1, `${order}, slowed ${t.slows}`); ok(stage.faults === 0, 'a picture failed'); return order.join(', ');
});
await test('scenes: Victory, Defeat, a watcher\'s view, a shared win and a draw are told rightly', async () => {
  const g = await scenario([{}, {}, {}]), t = new Bare(), say = (me, w, all) => { t.view.humanIdx = me; g.winners = all || null; return t.director.outcome(w)[0]; }; t.bind(g); const [a, b] = g.players;
  ok(say(0, a) === 'Victory' && say(1, a) === 'Defeat' && say(-1, a) === a.name && say(1, a, [a, b]) === 'Victory' && say(2, a, [a, b]) === 'Defeat' && say(0, null) === 'Draw', 'wrong words');
});
await test('cues: a copied spell is told once for each copy, with its card', async () => {
  const { out } = await told([{ battlefield: ['Island', 'Island', 'Mountain'], hand: ['Lightning Bolt'] }, {}], async g => { const o = find(g, 0, 'Lightning Bolt', 'hand'); g.log(`${g.pn(P(g, 0))} copies ${g.cn(o)}`, { kind: 'cast', p: 0, rule: '707.10' }); g.log(`${g.pn(P(g, 0))} copies ${g.cn(o)}`, { kind: 'cast', p: 0, rule: '707.10' }); g.log('A copy of nothing we know', { rule: '707.10' }); });
  const c = out.filter(x => x[0] === 'copied'); ok(c.length === 2 && c[0][1].o.card.name === 'Lightning Bolt', `${c.length} told`);
});
await test('cues: Reverberate really copying a Lightning Bolt on the stack is told as a copy', async () => {
  const { out, g } = await told([{ battlefield: ['Mountain', 'Mountain'], hand: ['Reverberate'] }, { hand: ['Lightning Bolt'] }], async g => {
    const o = find(g, 1, 'Lightning Bolt', 'hand'), it = { sid: 9001, o, p: P(g, 1), controller: 1, x: 0, targets: [tgtPlayer(0)], status: 'stack', kind: 'spell' }; P(g, 1).hand.splice(P(g, 1).hand.indexOf(o), 1); o.zone = 'stack'; g.stack.push(it);
    const rev = find(g, 0, 'Reverberate', 'hand'); await resolveEffects(g, 0, rev, rev.fx.spell, [{ spell: it }]);
  });
  const c = out.filter(x => x[0] === 'copied'); ok(c.length === 1 && c[0][1].o.card.name === 'Lightning Bolt', `${c.length} copies told; ${logText(g).slice(-300)}`);
});

await test('cues: storm copies are told as one event with their number', async () => {
  const { out, g } = await told([{ battlefield: ['Mountain', 'Mountain'], hand: ['Grapeshot'] }, {}], async g => { g.turnSpellCount = { turn: g.turn, n: 4 }; await g.cast(P(g, 0), find(g, 0, 'Grapeshot', 'hand'), { targets: [tgtPlayer(1)] }); });
  const c = out.filter(x => x[0] === 'copied'); ok(c.length === 1 && c[0][1].n === 4, `${c.length} told, ${c[0]?.[1].n} copies; ${logText(g).slice(-200)}`);
});

// ---------- section U of FX-ROADMAP.md: any cue in any order, nothing left behind, nothing before its cause
await test('fuzz: 4,000 cues in any order, some with half their facts, break nothing and leave nothing', async () => {
  let n = 7; const r = k => { n = (n * 1103515245 + 12345) % 2147483648; return Math.floor(n / 65536) % k; };
  const own = ['Shivan Dragon', 'Grizzly Bears', 'Sol Ring', 'Serra Angel', 'Forest'], g = await scenario([{ battlefield: own, hand: ['Lightning Bolt', 'Counterspell', 'Wrath of God'] }, { battlefield: own }, { battlefield: own }]), t = new Bare(); t.bind(g); g.emit('update'); stage.faults = 0;
  const warn = console.warn; let first = ''; console.warn = (...a) => { first ||= a.map(x => x?.stack || x).join(' '); };
  try {
    const all = g.players.flatMap(p => [...p.battlefield, ...p.hand]), zones = ['library', 'hand', 'battlefield', 'graveyard', 'exile', 'stack', 'command'], tell = CUES.filter(c => c !== 'update');
    for (let i = 0; i < 4000; i++) {
      const o = all[r(all.length)], p = g.players[r(3)], cue = tell[r(tell.length)], spell = all[5 + r(3)], item = { sid: 9500 + r(9), o: spell, p, controller: p.idx, targets: r(2) ? [tgtPlayer(r(3))] : r(2) ? [{ obj: o }] : [], status: ['stack', 'resolving', 'resolved', 'countered', 'fizzled'][r(5)], kind: 'spell', ability: !r(3) };
      const d = cue === 'turn' || cue === 'eliminated' || cue === 'over' ? (cue === 'over' && !r(4) ? null : p) : cue === 'phase' ? ['main1', 'combat', 'main2', 'end'][r(4)] : { o, p, item, by: r(2) ? item : null, iid: o.iid, owner: o.owner, from: zones[r(7)], to: zones[r(7)], died: !r(3), d: r(40) - 20, n: 1 + r(9), foe: r(3), at: r(2) ? o : null, ability: !r(2), src: o, target: o, attackers: [o] };
      if (d && typeof d === 'object' && cue !== 'turn' && cue !== 'eliminated' && cue !== 'over' && !r(6)) for (const k of ['by', 'at']) d[k] = null;
      stage.tell(cue, d); if (!r(3)) { t.time += 1 / 60; t.fx.step(1 / 60); t.director.reel.step(1 / 60); t.loose = t.loose.slice(-60); }
      ok(t.fx.parts.length <= t.fx.max && t.fx.lights.length <= 40 && t.fx.decals.length <= 60, 'more than the limits');
    }
  } finally { console.warn = warn; }
  const calm = () => { const f = t.fx; return [f.parts, f.lights, f.decals, f.waves, f.rays, f.domes, f.bolts, f.movers, f.later, f.words.filter(w => w.kind !== 'tally')].map(l => l.length); };
  for (let i = 0; i < 2400; i++) { t.time += 1 / 60; t.fx.step(1 / 60); t.director.reel.step(1 / 60); }
  ok(!stage.faults, `${stage.faults} pictures failed: ${first.slice(0, 300)}`); ok(!calm().some(Boolean) && !t.director.reel.on, `left over after 40 s: ${calm()}`); ok(stage.recent.length === 10 && stage.recent.every(c => c.cue && typeof c.card === 'string'), 'the last ten cues are not kept');
});
// (a card's place is read just before it moves and a cast is told just before its log line, both in the same step of the
// game: those two are looked at once that step is over, long before the next picture is drawn)
await test('cause: every cue is in the log or the game before a picture of it can be drawn, over a whole game', async () => {
  const bad = [], seen = {}; let log = 0;
  await play(84, g => {
    const s = new Stage(), last = n => g.logEntries.slice(-n).map(e => e.html).join(' '); s.bind(g); g.on('log', () => log++);
    const need = (cue, f) => s.on(cue, d => { seen[cue] = (seen[cue] || 0) + 1; const look = () => { if (!f(d)) bad.push(`${cue} ${d?.o?.card?.name || d?.name || ''}`); }; if (cue === 'cast' || cue === 'moved') queueMicrotask(look); else look(); });
    need('cast', d => last(8).includes(`data-iid="${d.o.iid}"`)); need('moved', d => !d.o || d.o.zone === d.to || d.o.zone !== d.from); need('destroyed', d => !g.players.some(p => p.battlefield.includes(d.o)));
    need('attacked', d => d.o.attacking != null); need('blocked', d => d.o.blocking != null); need('tapped', d => d.o.tapped); need('entered', d => d.p.battlefield.includes(d.o));
    need('eliminated', p => p.lost || p.life <= 0 || g.over); need('over', () => g.over); need('turn', p => g.active === p.idx); need('resolved', d => d.item.status !== 'stack'); need('countered', d => d.item.status === 'countered');
  });
  ok(!bad.length, `${bad.length} too early: ${[...new Set(bad)].slice(0, 5).join('; ')}`); ok(Object.keys(seen).length >= 9 && log > 40, `${log} log lines, only saw ${Object.keys(seen)}`); return Object.entries(seen).map(([k, v]) => `${k} ${v}`).join(', ');
});

// ---------- crowded moments: each is told, bounded, quick, and over soon after
const names = (n, k) => Array.from({ length: k }, () => n);
/** Plays f on a board with the table bound, then lets everything finish. @param {(g: any, t: Bare) => any} f */
async function crowded(players, f, most = 60) {
  const g = await scenario(players), t = new Bare(); g.active = 0; g.phase = 'main1'; stage.faults = 0; t.bind(g); g.emit('update');
  const seen = {}; for (const c of CUES) stage.on(c, () => { seen[c] = (seen[c] || 0) + 1; });
  const at = performance.now(); await f(g, t); g.emit('update'); const ms = performance.now() - at;
  ok(stage.faults === 0, `${stage.faults} pictures failed`); ok(t.most <= t.fx.max && t.loose.length <= 60 && t.director.reel.list.length <= t.director.reel.max, 'more than the limits');
  let worst = 0; for (let i = 0; i < 1500; i++) { const a = performance.now(); t.time += 1 / 60; t.fx.step(1 / 60); t.director.reel.step(1 / 60); worst = Math.max(worst, performance.now() - a); }
  ok(!t.fx.parts.length && !t.fx.words.length && !t.director.reel.on, `still there after 25 s: ${t.fx.parts.length} particles, ${t.fx.words.length} words`);
  ok(ms < most * 25, `${ms.toFixed(0)} ms to tell`); return { g, t, seen, say: `${ms.toFixed(1)} ms to tell, at most ${t.most} particles` };
}
await test('crowd: ten spells on the stack at once, resolving last in first out', async () => {
  const r = await crowded([{ battlefield: names('Mountain', 10), hand: names('Lightning Bolt', 10) }, {}], async g => {
    const p = P(g, 0); for (const o of p.hand.filter(o => o.card.name === 'Lightning Bolt')) { p.hand.splice(p.hand.indexOf(o), 1); o.zone = 'stack'; g.stack.push({ sid: 9100 + o.iid, o, p, controller: 0, x: 0, targets: [tgtPlayer(1)], status: 'stack', kind: 'spell' }); g.emit('cast', { item: g.stack.at(-1), o, p }); g.emit('update'); }
    while (g.stack.length) { const it = g.stack.pop(); it.status = 'resolved'; it.o.zone = 'graveyard'; P(g, 0).graveyard.push(it.o); g.players[1].life -= 3; g.emit('life', { p: 1, d: -3 }); g.emit('update'); }
  });
  ok(r.seen.resolved === 10 && r.seen.hurt === 10, JSON.stringify(r.seen)); return r.say;
});
await test('crowd: forty tokens enter together and set off forty triggers', async () => {
  const r = await crowded([{ battlefield: ['Soul Warden', ...names('Grizzly Bears', 2)] }, {}], async g => { const bear = find(g, 0, 'Grizzly Bears'); for (let i = 0; i < 40; i++) { const c = g.createCopy(P(g, 0), bear, false); g.trigger(c, 'etb'); } g.emit('update'); await settle(g); });
  ok(r.seen.entered >= 40, JSON.stringify(r.seen)); return r.say;
});
await test('crowd: thirty attackers at three opponents, fifteen blockers', async () => {
  const r = await crowded([{ battlefield: names('Grizzly Bears', 30) }, ...names(0, 3).map(() => ({ battlefield: names('Llanowar Elves', 5) }))], async g => {
    g.phase = 'combat'; P(g, 0).battlefield.forEach((o, i) => { o.attacking = 1 + i % 3; o.tapped = true; }); g.emit('update');
    for (const q of [1, 2, 3]) P(g, q).battlefield.forEach((o, i) => { const a = P(g, 0).battlefield.filter(x => x.attacking === q)[i]; o.blocking = a.iid; }); g.emit('update');
    for (const q of [1, 2, 3]) { P(g, q).life -= 10; g.emit('life', { p: q, d: -10 }); } g.emit('update');
  });
  ok(r.seen.attacked === 30 && r.seen.blocked === 15, JSON.stringify(r.seen)); return r.say;
});
await test('crowd: a board wipe of eighty creatures is one scene', async () => {
  const r = await crowded(names(0, 4).map(() => ({ battlefield: names('Grizzly Bears', 20) })), async g => { for (const p of g.players) for (const o of [...p.battlefield]) g.move(o, 'graveyard'); g.emit('update'); });
  ok(r.seen.destroyed === 80, JSON.stringify(r.seen)); ok(r.t.director.reel.shown <= 1, `${r.t.director.reel.shown} scenes`); return r.say;
});
await test('crowd: an ability used 300 times and a combo told 200 times', async () => {
  const r = await crowded([{ battlefield: ['Shivan Dragon'] }, {}], async g => { const o = find(g, 0, 'Shivan Dragon'), p = P(g, 0); for (let i = 0; i < 300; i++) { g.emit('life', { p: 0, d: 1 }); o.counters = i + 1; g.emit('update'); } for (let i = 0; i < 200; i++) g.emit('combo', { p, combo: { label: 'x', note: '', result: 'win' }, stage: i ? 'resolve' : 'loop' }); });
  ok(r.seen.combo === 200, JSON.stringify(r.seen)); ok(r.t.scenes?.filter(x => x === 'combo').length <= 1, String(r.t.scenes)); return r.say;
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
