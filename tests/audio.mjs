// The audio (program phase 3): the score bar by bar, the mixing desk, which sounds win when too many play, the cache,
// the music's timing and its changes of scene, and that a sound comes with its picture. A stand-in for Web Audio keeps
// the times, so nothing is heard here. The sounds themselves are checked in tests/three.mjs. Run: node tests/audio.mjs
import { compose, STYLES, SCENES, sceneFor, tension, pitch } from '../public/js/score3.js';
import { Mixer, loudness } from '../public/js/mixer3.js';

const filter = process.argv[2] || ''; let passed = 0, failed = 0;
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(name, f) { if (!name.includes(filter)) return; try { const note = await f(); passed++; console.log(`  ok    ${name}${note ? `  (${note})` : ''}`); } catch (e) { failed++; console.log(`  FAIL  ${name}\n        ${e.stack.split('\n').slice(0, 4).join('\n        ')}`); } }

// ---------- a stand-in for Web Audio: a clock moved by hand, nodes that count their wires
let clock = 0, live = 0; const started = [];
class Param { constructor(v = 0) { this.v = v; this.log = []; } get value() { return this.v; } set value(x) { ok(Number.isFinite(x), 'not a number'); this.v = x; }
  setValueAtTime(x, t) { return this.at(x, t); } linearRampToValueAtTime(x, t) { return this.at(x, t); } setTargetAtTime(x, t) { return this.at(x, t); } cancelScheduledValues() { this.log = []; return this; }
  exponentialRampToValueAtTime(x, t) { ok(x > 0, 'an exponential ramp to nothing'); return this.at(x, t); }
  at(x, t) { ok(Number.isFinite(x) && Number.isFinite(t) && t >= 0, `not a number: ${x} at ${t}`); this.log.push([t, x]); this.v = x; return this; } }
class Node { constructor(kind) { this.kind = kind; this.wired = false; for (const k of ['gain', 'frequency', 'detune', 'Q', 'pan', 'delayTime', 'playbackRate', 'threshold', 'knee', 'ratio', 'attack', 'release']) this[k] = new Param(k === 'gain' || k === 'playbackRate' ? 1 : 0); }
  connect(n) { ok(n instanceof Node, 'wired to nothing'); if (!this.wired) { this.wired = true; live++; } return n; } disconnect() { if (this.wired) { this.wired = false; live--; } }
  start(t = clock) { ok(t >= clock - 1e-6, `started ${(clock - t).toFixed(2)} s late`); this.t0 = t; if (this.t1 === undefined) this.t1 = this.loop ? Infinity : t + (this.buffer?.duration ?? Infinity); started.push(this); } stop(t = clock) { this.t1 = Math.min(this.t1 ?? Infinity, t); } }
class Ctx { sampleRate = 8000; state = 'running'; destination = new Node('out'); get currentTime() { return clock; }
  createBuffer(c, length, rate) { const d = Array.from({ length: c }, () => new Float32Array(length)); return { length, duration: length / rate, getChannelData: i => d[i] }; }
  async resume() { this.state = 'running'; } async suspend() { this.state = 'suspended'; } }
for (const k of ['Gain', 'Oscillator', 'BiquadFilter', 'StereoPanner', 'Convolver', 'DynamicsCompressor', 'BufferSource', 'Delay']) Ctx.prototype[`create${k}`] = function () { return new Node(k); };
/** Moves the clock on; what has ended says so. */
const pass = s => { clock += s; for (let i = started.length - 1; i >= 0; i--) if (started[i].t1 <= clock) { const [n] = started.splice(i, 1); n.onended?.(); } };
globalThis.AudioContext = /** @type {any} */ (Ctx);
globalThis.document ||= /** @type {any} */ ({ hidden: false, body: { dataset: {}, classList: { contains: () => false } } });
const real = performance.now.bind(performance); let base = 0; performance.now = () => real() + base; // (sounds are kept apart by the page's clock)
const { Sfx, SOUNDS, weight, SPOTS, WEATHER, roomTone } = await import('../public/js/sound3.js'), { Music } = await import('../public/js/music.js');
let beat = () => {}; { const set = globalThis.setInterval; globalThis.setInterval = /** @type {any} */ (f => { beat = f; return 1; }); void set; }
const settle = () => new Promise(r => setTimeout(r, 0));

// ---------- the score
await test('score: every skin, scene, bar and heat is playable, in key and not too loud', () => {
  let n = 0, most = 0;
  for (const s of Object.keys(STYLES)) for (const w of Object.keys(SCENES)) for (let i = 0; i < 32; i++) for (const heat of [0, 0.3, 1]) {
    const bar = compose(s, w, i, heat); ok(bar.length > 4, `${s} ${w}: an empty bar`); ok(bar.length < 90, `${bar.length} notes in a bar`);
    for (const x of bar) { ok(Object.values(x).every(v => typeof v !== 'number' || Number.isFinite(v)), 'not a number'); ok(x.f > 25 && x.f < 8000 && x.at >= 0 && x.at < 4 && x.dur > 0 && x.gain > 0 && x.gain < 0.7, `${s} ${w} ${x.layer}: ${JSON.stringify(x)}`); n++; }
    const names = STYLES[s][SCENES[w].chords][i % STYLES[s][SCENES[w].chords].length].map(c => pitch(c, 4));
    for (const x of bar) if (!['drum', 'tick'].includes(x.layer)) ok(names.some(f => { const o = Math.log2(x.f / f); return Math.abs(o - Math.round(o)) < 0.002; }), `${s} ${w}: a wrong note in the ${x.layer}`);
    // the loudest instant, counting everything that sounds together on the quarter beats
    for (let b = 0; b < 4; b += 0.25) most = Math.max(most, bar.filter(x => x.at <= b && x.at + x.dur > b).reduce((a, x) => a + x.gain, 0));
  }
  // (music.js plays the band at 0.55: past 1 it would clip)
  ok(most * 0.55 < 0.9, `up to ${(most * 0.55).toFixed(2)} of full scale`); return `${n} notes, at most ${(most * 0.55).toFixed(2)} of full scale before the limiter`;
});
await test('score: the same bar is always the same, verses differ, and each scene is its own', () => {
  const say = (...a) => JSON.stringify(compose(...a)); ok(say('grimoire', 'table', 5, 0) === say('grimoire', 'table', 5, 0), 'not repeatable'); ok([1, 2, 3].some(v => say('grimoire', 'table', 5, 0) !== say('grimoire', 'table', 5 + 8 * v, 0)), 'every verse is the same');
  for (const s of Object.keys(STYLES)) ok(new Set(Object.keys(SCENES).map(w => say(s, w, 1, 0))).size === 6, `${s}: two scenes sound the same`);
});
await test('score: the fight adds layers with heat, and never in the menu or the builder', () => {
  const has = (w, heat) => new Set(Array.from({ length: 4 }, (_, i) => compose('grimoire', w, i, heat)).flat().map(x => x.layer));
  ok(!has('table', 0).has('drum') && has('table', 0.2).has('drum') && !has('table', 0.2).has('strings') && has('table', 0.4).has('strings') && has('table', 1).has('horn'), 'layers'); ok(has('duel', 0).has('drum') && has('duel', 0).has('choir'), 'the last duel is quiet'); for (const w of ['menu', 'build']) ok(!has(w, 1).has('drum'), `drums in ${w}`);
});
await test('scenes: menu, builder, table, last duel, victory and defeat are chosen from what everybody can see', () => {
  const pl = (life, lost) => ({ life, lost }), g = (ps, o = {}) => ({ players: ps, startLife: 40, turn: 3, ...o }), four = [pl(40), pl(40), pl(40), pl(40)];
  ok(sceneFor({ menu: true }) === 'menu' && sceneFor({ build: true, g: g(four) }) === 'build' && sceneFor({ g: g(four) }) === 'table', 'calm'); ok(sceneFor({ g: g([pl(30), pl(0, true), pl(0, true), pl(22)]) }) === 'duel', 'last duel'); ok(sceneFor({ g: g([pl(3), pl(40)], { turn: 20 }) }) === 'duel', 'close to death');
  const over = g(four, { over: true }); over.winner = four[1]; ok(sceneFor({ g: over, me: 1 }) === 'win' && sceneFor({ g: over, me: 0 }) === 'loss' && sceneFor({ g: over, me: -1 }) === 'win', 'endings'); over.winner = null; ok(sceneFor({ g: over, me: 1 }) === 'loss', 'draw');
  let last = -1; for (const life of [40, 25, 15, 8, 1]) { const t = tension(g([pl(life), pl(40)])); ok(t >= last && t >= 0 && t <= 1, 'tension'); last = t; } ok(tension(null) === 0, 'no game');
});

// ---------- the desk
await test('desk: four faders, the switch, and one context for music and effects', async () => {
  Mixer.power(true); Sfx.enabled = true; Sfx.start(); Music.start(); ok(Mixer.ctx === Sfx.ctx, 'two contexts');
  Mixer.set('amb', 0.3); ok(Mixer.bus.amb.gain.value === 0.3 && Mixer.bus.fx.gain.value === 1, 'faders'); Mixer.set('master', 7); ok(Mixer.level.master === 1, 'over the top'); Mixer.set('fx', NaN); ok(Mixer.level.fx === 1, 'NaN');
  Mixer.power(false); ok(Mixer.bus.master.gain.value === 0, 'not muted'); Mixer.set('master', 0.5); ok(Mixer.bus.master.gain.value === 0, 'the slider undid the mute'); Mixer.power(true); ok(Mixer.bus.master.gain.value === 0.5, 'not back'); Mixer.set('master', 1); Mixer.set('amb', 1);
});
await test('desk: softened loud moments, quiet ones untouched', () => { ok(loudness(0.88, 1, true) * 0.88 < 0.4 && loudness(0.88, 1, false) === 1 && loudness(0.2, 1, true) === 1, 'loudness'); });

// ---------- the sounds
const put = (name, o) => { base += 200; Sfx.play(name, o); };
await test('sounds: a crowd stays within 24 voices; a greater sound takes the place of the least', async () => {
  for (const n of Object.keys(SOUNDS)) { Sfx.keep(n + 0, { l: new Float32Array(8000), r: new Float32Array(8000), rate: 8000 }); }
  for (let i = 0; i < 60; i++) { put('hover'); } ok(Sfx.voices.length === 24, `${Sfx.voices.length} voices`); put('slam'); ok(Sfx.voices.some(v => v.name === 'slam') && Sfx.voices.length === 24, 'the slam was left out');
  for (let i = 0; i < 40; i++) put('slam'); put('hover'); ok(!Sfx.voices.some(v => v.name === 'hover'), 'a hover pushed out a slam'); put('yourTurn'); ok(Sfx.voices.some(v => v.name === 'yourTurn'), 'your turn was not heard'); ok(weight('click') > weight('slam'), 'key cues');
  pass(5); ok(!Sfx.voices.length, 'voices left');
});
await test('sounds: the same one at most about twelve times a second; off, muted and Reduced are quiet', () => {
  const n = Sfx.count.played; for (let i = 0; i < 20; i++) Sfx.play('thud'); ok(Sfx.count.played - n <= 1, 'a machine gun'); pass(5);
  const at = () => Sfx.count.played, a = at(); Sfx.enabled = false; put('thud'); Sfx.enabled = true; Mixer.set('fx', 0); put('thud'); Mixer.set('fx', 1); Sfx.simple = true; put('thud'); ok(at() === a, 'heard'); put('yourTurn'); Sfx.simple = false; ok(at() === a + 1, 'a key cue was lost'); pass(5);
});
await test('sounds: farther is softer, duller and to its side', () => {
  put('thud', { pan: -0.5 }); put('thud', { pan: 0.7, far: 1 }); const [a, b] = Sfx.voices.slice(-2); ok(b.g.gain.value < a.g.gain.value, 'not softer'); ok(started.at(-1).kind === 'BufferSource', 'none'); pass(5);
});
await test('sounds: the cache forgets the longest unused and stays inside its limit', () => {
  const big = () => ({ l: new Float32Array(1e6), r: new Float32Array(1e6), rate: 8000 }); for (let i = 0; i < 12; i++) Sfx.keep(`test${i}`, big()); ok(Sfx.size <= 40e6, `${Sfx.size} bytes`); ok(!Sfx.takes.has('test0') && Sfx.takes.has('test11'), 'forgot the wrong one');
  let sum = 0; for (const b of Sfx.takes.values()) sum += b.length * 8; ok(sum === Sfx.size, 'miscounted'); for (const k of [...Sfx.takes.keys()]) if (k.startsWith('test')) { Sfx.size -= Sfx.takes.get(k).length * 8; Sfx.takes.delete(k); }
});
await test('places: every spot and weather exists; a change of place fades one over the other and leaves nothing', async () => {
  for (const l of Object.values(SPOTS)) for (const [n] of l) ok(SOUNDS[n], `no sound "${n}"`); for (const w of Object.values(WEATHER)) { const a = roomTone(8000, '~' + w), b = roomTone(8000, ''); ok(a.l.some((v, i) => Math.abs(v - b.l[i]) > 0.01), `${w} is not heard`); }
  Sfx.weather = true; Sfx.place('forest'); Sfx.room(true); await settle(); await settle(); const loops = () => started.filter(n => n.loop).length; ok(loops() === 2, `${loops()} loops`); Sfx.place('volcano'); Sfx.place('ice'); await settle(); await settle(); pass(4); ok(loops() === 2, `${loops()} loops after two changes`); Sfx.setWeather(false); pass(4); ok(loops() === 1, 'the weather goes on'); Sfx.room(false); pass(4); ok(loops() === 0, 'still on');
});

// ---------- the music
await test('music: notes are never late, scenes change on a bar, a long sleep is not caught up, and nothing is left wired', async () => {
  Music.stop(); pass(10); const before = live; let w = { scene: 'menu', tension: 0 }; Music.where = () => w; Music.start(); const seen = [];
  const run = async s => { for (let i = 0; i < s * 1000 / 60; i++) { pass(0.06); beat(); if (Music.now.scene !== seen.at(-1)) seen.push(Music.now.scene); } };
  await run(8); w = { scene: 'table', tension: 0.1 }; await run(8); Music.battle(60); await run(6); ok(Music.now.heat > 0.7, `heat ${Music.now.heat}`); w = { scene: 'win', tension: 0 }; await run(5); const n = started.length; pass(600); beat(); ok(started.length < n + 200, 'caught up all at once'); w = { scene: 'nowhere', tension: 0 }; await run(4);
  ok(seen.join(' ') === 'menu table win table', seen.join(' ')); Music.stop(); pass(20); ok(live <= before + 6, `${live - before} nodes left`); return seen.join(', ');
});

// ---------- recordings over the made sounds
await test('recordings: starts when it is heard, as loud as the made sound, never above its peak, and quiet at the end', async () => {
  const { RECORDED, blend, loudest, onset } = await import('../public/js/recorded3.js'), { render } = await import('../public/js/sound3.js'), rate = 44100;
  // (a recording made up here: a third of a second of silence, then a sharp click and paper)
  const click = (quiet, g) => { const l = new Float32Array(rate); for (let i = 0; i < rate / 5; i++) l[Math.floor(quiet * rate) + i] = g * (i < 40 ? 1 : 0.2) * Math.sin(i * 0.7) * Math.exp(-i / 2000); return { l, r: l.map(v => v * 0.8), rate }; };
  for (const [name, R] of Object.entries(RECORDED)) {
    const s = SOUNDS[name]; ok(s && R.takes.length === (s.takes || 1), `${name}: ${R.takes.length} recordings for ${s?.takes} takes`); const made = render(name, rate, 0);
    for (const g of [0.02, 0.9]) { const x = blend(made, [{ pcm: click(0.3, g), at: 0, gain: 1, from: 0, len: 0 }], R.made, s.peak); let top = 0; for (const d of [x.l, x.r]) for (const v of d) { ok(Number.isFinite(v), name); top = Math.max(top, Math.abs(v)); }
      ok(top <= s.peak + 1e-6 && x.l.length === made.l.length, `${name}: peak ${top}`); ok(Math.abs(20 * Math.log10(loudest(x) / loudest(made))) < 4, `${name}: ${(20 * Math.log10(loudest(x) / loudest(made))).toFixed(1)} dB from the made one`); ok(onset(x) / rate < 0.02, `${name}: heard ${onset(x) / rate} s late`); ok(Math.abs(x.l.at(-1)) < 0.01, `${name} ends with a click`); }
  }
});
await test('recordings: without the file, or with recordings off, the made sound plays as before', async () => {
  const { recorded } = await import('../public/js/recorded3.js'), { render } = await import('../public/js/sound3.js'), was = globalThis.fetch; let asked = 0; globalThis.fetch = /** @type {any} */ (async u => { if (/card-slide-1\.ogg$/.test(String(u))) asked++; return { ok: false }; });
  try {
    const made = render('draw', 8000, 0), c = /** @type {any} */ (new Ctx()); ok(await recorded(c, 'draw', 0, made, 0.27) === made, 'not the made one'); const n = asked; await recorded(c, 'draw', 0, made, 0.27); ok(asked === n && n <= 1, 'asked for a missing file again'); ok(await recorded(c, 'thunder', 0, made, 0.5) === made, 'thunder has no recording');
    Sfx.start(); Sfx.setReal(false); const x = await Sfx.take('shuffle', 0, 8000), y = render('shuffle', 8000, 0); ok(x.l.every((v, i) => v === y.l[i]), 'off is not as before'); Sfx.setReal(true);
  } finally { globalThis.fetch = was; }
});

// ---------- with the pictures
await test('together: a bolt is heard as it lands, not as it leaves', async () => {
  const { Effects } = await import('../public/js/fx3.js'), { hurl } = await import('../public/js/spells3.js'), { lookOf } = await import('../public/js/cardlook3.js'), { card } = await import('./scenario.mjs');
  const fx = new Effects(); let t = 0, hit = -1; const wait = hurl(fx, { x: 100, y: 700, z: 40 }, { x: 900, y: 100, z: 10 }, lookOf(card('Lightning Bolt')), 1, () => { hit = t; }); for (; t < 3; t += 1 / 60) fx.step(1 / 60);
  ok(hit > 0 && (wait == null || Math.abs(hit - wait) < 0.05), `landed at ${hit}, promised ${wait}`); return `${hit.toFixed(2)} s after leaving`;
});
console.log(`Audio: ${passed} passed, ${failed} failed.`); process.exit(failed ? 1 : 0);
