// The 3D table's parts that need no graphics card (1.111.0): the camera's matrix puts every point exactly where the
// page's CSS puts it (so clicks land on what is drawn), effects end, stay finite and stay within their budget, every
// sound can be heard and none clips, and a thrown die lands on the number the engine rolled.
//   node tests/three.mjs [name filter]   (exit 1 on any failure)
import { mul, move, rotX, rotY, rotZ, scale, apply, invertRigid, cssPerspective, projection, cardGeo, latheGeo, crystalGeo } from '../public/js/gl3.js';
import { Effects, MAGIC, magicOf, linear, arc, jagged, SHAPE } from '../public/js/fx3.js';
import { SOUNDS, render, hall, roomTone } from '../public/js/sound3.js';
import { solid, dieFaces, facing, thrown, about } from '../public/js/dice3.js';
import { SHADERS } from '../public/js/shaders3.js';
import { readFileSync } from 'node:fs';
import { normalize } from '../public/js/scryfall.js';
import { lookOf, SCHOOL_NAMES, KIND_NAMES } from '../public/js/cardlook3.js';
import { gather, hurl, sweep, doom, unmake, unfold, grave, pulse } from '../public/js/spells3.js';
import { WAYS, MARKS, idle, strikePose, strikeTrail, strikeLands, summon, fall, marks, CONTACT } from '../public/js/creatures3.js';
import { FS } from '../public/js/menu3.js';
import { ARENAS, ARENA_CHOICES, arenaFor, propsFor, GROUND, VISTA, forArena } from '../public/js/arenas3.js';
import { LOOK, STYLES, STYLE_KEYS, styleOf, applyStyle } from '../public/js/look12.js';
import { FlashGuard, Pace, SIZES, levelFor, picturesFor, Frames, GpuTimer, graphicsReport, glare } from '../public/js/steady3.js';
import { SURFACES, PLACED_ON, TABLES, MATS, surfacesFor } from '../public/js/surfaces3.js';
import { CAPTIONS, UNSAID, Captions, placeOf } from '../public/js/captions3.js';
import { Hold, FACE } from '../public/js/inspect3.js';

const filter = process.argv[2]?.toLowerCase();
let passed = 0, failed = 0;
function test(name, f) {
  if (filter && !name.toLowerCase().includes(filter)) return;
  try { const say = f(); passed++; console.log(`  ok    ${name}${say ? `  (${say})` : ''}`); } catch (e) { failed++; console.log(`  FAIL  ${name}\n        ${e.message}`); }
}
const ok = (c, m) => { if (!c) throw new Error(m); };
const near = (a, b, e, m) => ok(Math.abs(a - b) <= e, `${m}: ${a} is not ${b}`);

test('card pictures are drawn as they are, never moved or bent inside the frame', () => {
  const src = SHADERS.card[1], reads = [...src.matchAll(/texture\(uFace,([^)]*)\)/g)].map(m => m[1]);
  ok(reads.length === 1 && reads[0] === 'vUv', `the picture is read at ${reads.join(' and ')}`);
  ok(!/vUv\s*[-+*]?=[^=]/.test(src), 'its place is changed');
});

test('camera: WebGL and the page put a point in the same place', () => {
  let worst = 0;
  for (const [W, H, p, ox, oy, tilt, turn] of [[1280, 720, 1900, 640, 300, 0.16, 0], [1600, 900, 1500, 800, 500, 0.3, 0.05], [2560, 1300, 2600, 1100, 400, 0.05, -0.08]]) {
    const M = mul(mul(mul(move(W / 2, H / 2, -120), rotX(tilt)), rotY(turn)), move(-W / 2, -H / 2, 0)), css = mul(cssPerspective(p, ox, oy), M), gl = mul(projection(p, ox, oy, W, H), M);
    for (const [x, y, z] of [[0, 0, 0], [W, 0, 0], [0, H, 0], [W, H, 0], [W * 0.3, H * 0.7, 40], [W * 0.8, H * 0.2, 120]]) {
      const a = apply(css, x, y, z), b = apply(gl, x, y, z), bx = (b[0] + 1) / 2 * W, by = (1 - b[1]) / 2 * H;
      worst = Math.max(worst, Math.hypot(a[0] - bx, a[1] - by));
    }
  }
  ok(worst < 0.01, `off by ${worst} pixels`);
  return `at most ${worst.toExponential(1)} pixels apart`;
});
test('camera: a rigid matrix times its inverse changes nothing', () => {
  const m = mul(mul(move(5, -7, 30), rotX(0.4)), rotZ(1.1)), i = mul(m, invertRigid(m));
  i.forEach((v, k) => near(v, k % 5 === 0 ? 1 : 0, 1e-9, `cell ${k}`));
});
test('shapes: every corner is finite, every normal has length 1, every index exists', () => {
  for (const [n, g] of Object.entries({ card: cardGeo(), candle: latheGeo([[1.5, 0], [1, 0.1], [1, 1], [0, 1]], 12), crystal: crystalGeo() })) {
    ok([...g.pos, ...g.nor, ...g.uv, ...g.ex].every(Number.isFinite), `${n}: a number is not finite`);
    ok(g.idx.every(i => i >= 0 && i < g.pos.length / 3), `${n}: an index points nowhere`);
    for (let i = 0; i < g.nor.length; i += 3) near(Math.hypot(g.nor[i], g.nor[i + 1], g.nor[i + 2]), 1, 1e-6, `${n} normal ${i / 3}`);
  }
});
test('shaders: each has two parts with matching braces', () => {
  for (const [k, v] of Object.entries(SHADERS)) { ok(v.length === 2, k); for (const s of v) near(s.split('{').length, s.split('}').length, 0, `${k}: braces`); }
});

test('effects: each recipe is finite, within its budget and over in the end', () => {
  const p = { x: 300, y: 200, z: 10 }, c = linear('#ff8800');
  /** @type {Record<string, (f: Effects) => void>} */
  const all = { slam: f => f.slam(p, 90, 1, c), clash: f => f.clash(p, c, 1), heal: f => f.heal(p, 5), wound: f => f.wound(p, 9), portal: f => f.portal(p, c, 300), firework: f => f.firework(p), sparks: f => f.sparks(p, c), smoke: f => f.smoke(p, c) };
  for (const m of Object.keys(MAGIC)) all[`magic ${m}`] = f => f.magic(p, m, 80, 1);
  let most = 0;
  for (const [k, run] of Object.entries(all)) {
    const f = new Effects({ max: 800 }), out = new Float32Array(800 * 16);
    for (let i = 0; i < 40; i++) run(f);
    let t = 0;
    while (f.alive && t < 15) { f.step(1 / 60); t += 1 / 60; const n = f.fill(out); most = Math.max(most, n); ok(f.parts.length <= 800, `${k}: ${f.parts.length} particles`); for (let i = 0; i < n * 16; i++) if (!Number.isFinite(out[i])) throw new Error(`${k}: number ${i % 16} of a particle is not finite`); }
    ok(t < 15, `${k} never ends`); ok(t > 0.2, `${k} shows nothing`);
  }
  ok(most > 100, 'hardly any particles');
});
/** Runs an effect to its end: finite all the way, within its budget, and over. */
function plays(name, run, longest = 6) {
  const f = new Effects({ max: 1200 }), out = new Float32Array(1200 * 16); run(f); let t = 0, most = 0, n = 0;
  while (f.alive && t < longest + 1) {
    f.step(1 / 60); t += 1 / 60; most = Math.max(most, n = f.fill(out)); for (let i = 0; i < n * 16; i++) if (!Number.isFinite(out[i])) throw new Error(`${name}: a particle is not finite`);
    for (const l of [f.decals, f.lights, f.waves, f.domes]) for (const x of l) if (![x.x, x.y, x.r].every(Number.isFinite)) throw new Error(`${name}: a mark is not finite`);
    for (const r of f.rays) if (!r.path.every(p => [p.x, p.y, p.z].every(Number.isFinite))) throw new Error(`${name}: a ray is not finite`);
  }
  ok(t <= longest, `${name} takes longer than ${longest} seconds`); ok(t > 0.15, `${name} shows nothing`); return most;
}
const SPOT = { x: 300, y: 200, z: 10 }, FAR = { x: 1100, y: 600, z: 14 }, sketch = (h, school, more = {}) => ({ hues: h, school, kind: '', shape: 'sorcery', finish: '', big: false, legend: false, types: { sorcery: true }, bolt: '', ...more });
test('spells: every school in every color plays through and ends, and thrown spells arrive', () => {
  let n = 0; const o = { from: { x: 700, y: 400, z: 150 }, home: SPOT, field: { x: 20, y: 60, w: 700, h: 300 }, library: SPOT, graveyard: FAR, hand: SPOT, mid: { x: 700, y: 400, z: 3 }, span: 850 };
  for (const h of [['W'], ['U'], ['B'], ['R'], ['G'], ['C'], ['U', 'R'], ['W', 'U', 'B', 'R', 'G']]) {
    for (const s of SCHOOL_NAMES) for (const room of [1, 0.15]) { plays(`${s} ${h.join('')} ${room}`, f => unfold(f, sketch(h, s), o, room)); n++; }
    plays(`gather ${h}`, f => gather(f, SPOT, sketch(h, 'burn'), 1)); plays(`pulse ${h}`, f => pulse(f, SPOT, 60, sketch(h, 'arcane'), true, 1)); plays(`grave ${h}`, f => grave(f, SPOT, h[0], 1));
    for (const way of ['destroy', 'exile', 'return']) plays(`${way} ${h}`, f => { const w = doom(f, o.from, FAR, 60, sketch(h, 'removal'), way, 1); ok(w >= 0 && w < 1.5, `${way} arrives after ${w} s`); });
    for (const bolt of ['', 'fire', 'lightning', 'ice', 'light', 'shadow', 'thorns', 'metal']) { let hit = 0; plays(`${bolt} ${h}`, f => { const w = hurl(f, o.from, FAR, sketch(h, 'burn', { bolt }), 1, () => hit++); ok(w >= 0 && w < 1.5, `${bolt} arrives after ${w} s`); }); ok(hit === 1, `${bolt} ${h} landed ${hit} times`); n++; }
    plays(`sweep ${h}`, f => { const wait = sweep(f, o.mid, 860, sketch(h, 'wipe'), 1); ok(wait(o.mid) <= wait(FAR) && wait(FAR) < 1.5, 'the wave does not travel outwards'); });
  }
  plays('unmake', f => unmake(f, SPOT, 120, 1)); return `${n} spells`;
});
test('creatures: each kind breathes, strikes and comes home, arrives and falls', () => {
  ok(KIND_NAMES.every(k => WAYS[k]), `no way for ${KIND_NAMES.filter(k => !WAYS[k])}`);
  const seen = new Set();
  for (const k of Object.keys(WAYS)) {
    for (let t = 0; t < 40; t += 0.13) for (const v of Object.values(idle(k, t, 2, t % 2 > 1))) ok(Number.isFinite(v) && Math.abs(v) < 40, `${k} idles at ${v}`);
    for (let t = 0; t < 20; t += 0.37) ok(idle(k, t, 1, false).bend === 0, `${k} bends its card while it rests`);
    ok(idle(k, 3, 1, false).x === 0 && idle(k, 3, 1, false).y === 0, `${k} drifts from where it is clicked`);
    for (let q = 0; q <= 1.0001; q += 0.02) for (const v of Object.values(strikePose(k, q, SPOT, FAR, 0.86))) ok(Number.isFinite(v), `${k} strikes at ${v}`);
    const end = strikePose(k, 1, SPOT, FAR, 0.86), hit = strikePose(k, CONTACT, SPOT, FAR, 0.86); near(end.x, 0, 0.5, `${k} home`); near(end.y, 0, 0.5, `${k} home`); ok(Object.values(hit).some(v => Math.abs(v) > 0.01), `${k} never strikes`);
    plays(`${k} trail`, f => { strikeTrail(f, k, SPOT, FAR, 'R', 0.7, 1); strikeLands(f, k, FAR, 'R', [1, 0.3, 0.2], 5, 1); }); plays(`${k} arrives`, f => summon(f, k, SPOT, 60, 'G', 0.8, 1));
    // (a plain shatter is the broken card itself, which table3d.js draws)
    plays(`${k} falls`, f => { if (WAYS[k].dies === 'shatter') f.sparks(SPOT, [1, 1, 1]); const h = fall(f, k, SPOT, 60, 'B', 1); ok([0, 1, 2].includes(h.mode) && h.glow.length === 3 && h.life > 0, `${k} falls oddly`); }); seen.add(WAYS[k].strike + WAYS[k].dies + WAYS[k].cry);
  }
  plays('marks', f => { for (let i = 0; i < 60; i++) marks(f, new Set(MARKS), SPOT, 60, i / 60, 1, 1 / 60); }); return `${Object.keys(WAYS).length} kinds, ${seen.size} different`;
});
test('cards: every card in the snapshot gets a color, a school, a kind and a shape', () => {
  const all = JSON.parse(readFileSync(new URL('./cards-snapshot.json', import.meta.url), 'utf8')), kinds = {}; let n = 0;
  for (const raw of all) { const l = lookOf(normalize({ ...raw, legalities: {}, image_uris: {} })); n++; ok(l.hues.length && l.hues.every(h => MAGIC[h]), `${raw.name}: ${l.hues}`); ok(SCHOOL_NAMES.includes(l.school), `${raw.name}: ${l.school}`); ok(!l.kind || WAYS[l.kind], `${raw.name}: ${l.kind}`); if (l.kind) kinds[l.kind] = (kinds[l.kind] || 0) + 1; }
  ok(Object.keys(kinds).length >= 14, 'few kinds'); ok(lookOf(null).hues[0] === 'C' && lookOf({}).hues[0] === 'C', 'no card'); return `${n} cards, ${Object.keys(kinds).length} kinds`;
});
test('battlefields: each has its ground, its view and things around it, and the same decks meet in the same place', () => {
  const nums = new Set(); for (const [k, A] of Object.entries(ARENAS)) { nums.add(A.n); const { props, flames } = propsFor(k, 1400, [0.3, 0.5, 1]); ok(props.length > 4 && props.length < 60, `${k}: ${props.length} things`); ok(props.every(p => [p.x, p.y, ...p.s].every(Number.isFinite)) && flames.length <= 12, k); }
  ok(nums.size === 8, 'numbers repeat'); for (let i = 1; i <= 7; i++) ok(new RegExp(`uArena==${i}\\b`).test(GROUND) && new RegExp(`uArena==${i}\\b`).test(VISTA), `no ground or view for ${i}`);
  for (const c of [['W'], ['U'], ['B'], ['R'], ['G'], [], ['U', 'R'], ['W', 'U', 'B', 'R', 'G']]) for (let s = 0; s < 9; s++) { const a = arenaFor('auto', c, s); ok(ARENAS[a], `${c}: ${a}`); ok(a === arenaFor('auto', c, s), 'not the same twice'); }
  ok(arenaFor('hall', ['R']) === '' && arenaFor('sea', ['R']) === 'sea', 'a choice is not kept'); ok(ARENA_CHOICES.every(a => LOOK.threeArena.includes(a)) && LOOK.threeArena.length === ARENA_CHOICES.length, 'Display offers other places');
});
test('settings: Display offers exactly the choices each 3D setting knows', () => {
  const page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  for (const [k, list] of Object.entries(LOOK).filter(([k]) => k.startsWith('three'))) { const m = page.match(new RegExp(`id="look_${k}"[^>]*>(.*?)</select>`)); ok(m, `no select for ${k}`); const got = [...m[1].matchAll(/value="([^"]*)"/g)].map(x => x[1]); ok(got.length === list.length && got.every(v => list.includes(v)), `${k}: ${got} and ${list}`); }
});
// ---------- steady: flashes, a lighter picture in time, reports (steady3.js, 1.124.0)
test('flashes: never more than two sudden lights a second in one place, however fast the pictures run', () => {
  for (const rate of [0.5, 1, 2]) {
    const f = new Effects(); f.rate = rate; const p = { x: 500, y: 400, z: 10 }, on = [];
    for (let i = 0; i < 600; i++) { if (i % 5 === 0) { f.clash(p, [1, 0.4, 0.2], 1); f.magic(p, 'W', 120, 1); f.light({ ...p, r: 900, c: [9, 9, 9], t: -0.2 }); } const was = new Set(f.lights.filter(l => l.asked)); f.step(rate / 60); for (const l of f.lights) if (l.asked && !was.has(l) && l.r >= 200 && l.rise < 0.25 && l.t < 0.1) on.push(f.real); }
    for (const t of on) { const n = new Set(on.filter(x => x >= t && x < t + 1).map(x => Math.round(x * 20))).size; ok(n <= 3, `${n} in a second at speed ${rate}`); }
    ok(f.guard.softened > 50, 'nothing was softened');
  }
  const g = new FlashGuard(); ok(g.ask(1, { x: 0, y: 0, r: 100 }) && g.ask(1.02, { x: 5, y: 0, r: 100 }) && g.ask(1.4, { x: 0, y: 0, r: 100 }) && !g.ask(1.6, { x: 0, y: 0, r: 100 }), 'the third in a second is let through'); ok(g.ask(1.6, { x: 900, y: 0, r: 100 }), 'another place has its own count'); ok(g.ask(2.6, { x: 0, y: 0, r: 100 }), 'never lets go');
});
test('flashes: a light over the whole table swells and has a limit; Reduced is dimmer still', () => {
  const top = flash => { const f = new Effects(); f.flash = flash; f.light({ x: 800, y: 450, z: 190, r: 1500, c: [7, 6, 3.5], life: 1.2 }); let first = -1, most = 0; for (let i = 0; i < 80; i++) { const l = f.lights[0]; if (!l) break; const v = glare(l) * f.glow(l); if (first < 0) first = v; most = Math.max(most, v); f.step(1 / 60); } return { first, most }; };
  const a = top(1), b = top(0.3); ok(a.first < 0.05, `jumps to ${a.first}`); ok(a.most > 1.5 && a.most <= 3.2, `${a.most} at the most`); ok(b.most < a.most, 'Reduced is not dimmer');
});
test('steady: late frames make the picture smaller first, then lower the level, and calm ones let it grow without swinging', () => {
  const p = new Pace(), run = (s, n, gpu = 0) => { const out = []; for (let i = 0; i < n; i++) { const w = p.frame(s, gpu); if (w) out.push(w); } return out; };
  ok(!run(1 / 60, 5000).length && p.size === 0, 'changes while all is well');
  ok(run(0.04, 130).join() === 'size,size,level' && p.size === 0, 'wrong order'); p.reset(); run(0.04, 60); ok(SIZES[p.size] === 0.7, 'not at 70%');
  ok(!run(1 / 60, 3000, 14).length, 'grows though the card is busy'); ok(run(1 / 60, 3000, 3).join() === 'size,size' && p.size === 0, 'does not grow back');
  let n = 0; p.reset(); for (let k = 0; k < 40; k++) n += run(0.04, 30).length + run(1 / 60, 1200, 3).length; ok(n < 40, `changed ${n} times in 14 minutes of swinging`);
  ok(levelFor(4) === 'high' && levelFor(18) === 'medium' && levelFor(60) === 'low', 'start level'); ok(picturesFor(undefined) === 260 && picturesFor(8) === 260 && picturesFor(4) < 260 && picturesFor(2) < picturesFor(4), 'pictures by memory');
});
test('steady: the graphics card\'s timer adds up each picture and survives a break', () => {
  let ready = false, broken = false, now = 0; const gl = /** @type {any} */ ({ QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2, getExtension: () => ({ TIME_ELAPSED_EXT: 9, GPU_DISJOINT_EXT: 8 }), createQuery: () => ({}), deleteQuery() {}, beginQuery() { now++; }, endQuery() {}, getParameter: () => broken, getQueryParameter: (q, w) => (w === 1 ? ready : 2e6) });
  const t = new GpuTimer(gl); for (let i = 0; i < 5; i++) { t.read(); t.start(true); t.pass('shadows'); t.pass('table'); t.pass('glow'); t.end(); } ok(!t.count && t.waiting.length === 15, 'answered too soon');
  ready = true; t.read(); t.start(true); ok(t.count === 4 && Math.abs(t.total - 6) < 1e-6 && Math.abs(t.ms.table - 2) < 1e-6, `${t.count} ${t.total}`); t.pass('table'); t.end(); broken = true; t.read(); ok(!t.waiting.length, 'keeps broken answers');
  const none = new GpuTimer(/** @type {any} */ ({ getExtension: () => null })); none.start(true); none.pass('x'); none.end(); none.read(); ok(!none.count, 'needs the timer');
  const f = new Frames(10); for (let i = 0; i < 25; i++) f.add(i < 24 ? 16 : 50, 2); ok(f.list('gap').at(-1) === 50 && f.n === 10 && Math.round(f.say().fps) === 63, 'frames');
});
test('steady: the graphics report holds settings and speed, and nothing personal', () => {
  const say = graphicsReport({ gl: null, status: () => 'On (high).', shown: new Frames(), timer: null, auto: new Pace(), actors: new Map(), fx: new Effects(), lost: 0, targets: null }, { version: '1.2.3', agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari', look: { look_threeQ: 'high', look_threeArena: '<b>x</b>', name: 'Someone', look_view: 'grid', apiName: 'x' } });
  ok(/1\.2\.3/.test(say) && /Chrome 140 on Windows/.test(say) && /threeQ high/.test(say), say); ok(!/Someone|<b>|grid|NT 10/.test(say), say);
});
test('captions: every sound is either put in words or known to say nothing; repeats count up, places are told', () => {
  const all = Object.keys(SOUNDS), none = all.filter(k => !CAPTIONS[k] && !UNSAID.includes(k)), extra = [...Object.keys(CAPTIONS), ...UNSAID].filter(k => !SOUNDS[k]); ok(!none.length && !extra.length, `no words: ${none}; no sound: ${extra}`);
  ok(placeOf({ pan: -0.6, far: 0.5 }) === 'far left' && placeOf({ pan: 0.6, far: 0 }) === 'near right' && placeOf({ pan: 0 }) === 'middle' && placeOf({}) === '', 'places');
  const c = new Captions(); for (let i = 0; i < 5; i++) c.hear('death', { pan: -0.5, far: 0.6 }, i * 0.1); c.hear('hover', {}, 0.5); ok(c.lines.length === 1 && c.lines[0].n === 5 && /×5/.test(c.html()) && /far left/.test(c.html()), c.html());
  for (const n of ['counter', 'heal', 'combo', 'win']) c.hear(n, {}, 1); ok(c.lines.length === 3, 'too many lines'); ok(c.clear(9) && !c.lines.length, 'they stay for ever');
});
test('styles: Calm, Standard and Spectacle set known choices, and a change by hand leaves them', () => {
  for (const [k, s] of Object.entries(STYLES)) { for (const [x, v] of Object.entries(s.set)) ok(STYLE_KEYS.includes(x) && LOOK[x].includes(v), `${k}: ${x} ${v}`); const p = { look_threeQ: 'low' }; applyStyle(p, k); ok(styleOf(p) === k && p.look_threeQ === 'low', k); p.look_threeCam = p.look_threeCam === 'off' ? 'subtle' : 'off'; ok(styleOf(p) !== k, `${k} still shown`); }
  ok(styleOf({}) === 'standard', 'a new player has another style');
});
test('surfaces: every one is here and on the register, lies somewhere, and the drawn one stands in while it is missing', () => {
  const reg = new Set(JSON.parse(readFileSync(new URL('../public/assets/register.json', import.meta.url), 'utf8')).files.map(f => f.file)), used = new Set([...TABLES, ...MATS]);
  for (const [k, P] of Object.entries(PLACED_ON)) { ok(k === '' || ARENAS[k], `no place ${k}`); for (const x of [P.ground, P.trim, P.prop]) if (x) { ok(SURFACES[x], `no surface ${x}`); used.add(x); } if (P.on) ok(P.on.every(m => propsFor(k, 1500, [1, 1, 1]).props.some(p => p.m === m && p.kind === 6)), `${k}: nothing to put it on`); }
  for (const [k, s] of Object.entries(SURFACES)) { ok(reg.has(`public/assets/surfaces/${s.file}.webp`) && reg.has(`public/assets/surfaces/${s.file}-map.webp`), `${k} is not here`); ok(used.has(k), `${k} is never used`); ok(s.mean > 0 && s.wide > 50 && s.tint.length === 3, k); }
  ok([...TABLES, ...MATS].every(k => !k || SURFACES[k]) && TABLES.join() === LOOK.threeTable.join() && MATS.join() === LOOK.threeMat.join(), 'Settings offers others');
  const none = surfacesFor('volcano', 'walnut', 'felt', () => null); ok(!none.ground && !none.own && !none.mat && !none.trim && !none.prop, 'half a surface'); const half = surfacesFor('volcano', '', '', u => (/-map/.test(u) ? null : { tex: 1 })); ok(!half.ground, 'a color without its map');
  const all = surfacesFor('volcano', 'walnut', '', u => ({ tex: u })); ok(all.own && /wood066/.test(all.ground.color) && !all.mat && /metal047b/.test(all.trim.map), 'wrong surface'); ok(!surfacesFor('skin', '', '', u => ({ tex: u })).trim, 'another skin lost its metal');
});
test('numbers: larger and longer when asked, titles as they were', () => {
  const f = new Effects(); f.big = 1.9; f.stay = 2.8; f.word({ text: '5', size: 40, life: 1.35 }); f.word({ text: 'x', kind: 'title', size: 78, life: 1.7 }); ok(f.words[0].size === 76 && f.words[0].life > 3.7 && f.words[1].size === 78 && f.words[1].life === 1.7, JSON.stringify(f.words));
});
test('effects: fewer particles when the quality is lower', () => {
  const n = k => { const f = new Effects(); f.amount = k; f.magic({ x: 0, y: 0, z: 0 }, 'R', 80, 1); for (let i = 0; i < 12; i++) f.step(1 / 60); return f.parts.length; };
  ok(n(0.4) < n(1), `${n(0.4)} and ${n(1)}`);
});
test('effects: a card\'s magic is its colors, a land\'s its mana, else colorless', () => {
  ok(magicOf({ colors: ['U', 'R'] }).join('') === 'UR', 'two colors');
  ok(magicOf({ colors: [], fx: { type: { land: true }, mana: { colors: ['G'] } } }).join('') === 'G', 'a land');
  ok(magicOf(null).join('') === 'C' && magicOf({}).join('') === 'C', 'nothing');
  ok(Object.values(SHAPE).length === new Set(Object.values(SHAPE)).size, 'shape numbers repeat');
});
test('effects: arcs and lightning start and end where they should', () => {
  const a = { x: 0, y: 0, z: 5 }, b = { x: 400, y: 100, z: 9 };
  for (const path of [arc(a, b, 80), jagged(a, b, 0.3)]) { const q = path[0], r = path[path.length - 1]; near(q.x, a.x, 1e-6, 'start'); near(r.x, b.x, 1e-6, 'end'); near(r.y, b.y, 1e-6, 'end'); ok(path.every(p => [p.x, p.y, p.z].every(Number.isFinite)), 'not finite'); }
});

test('shaders: each battlefield is compiled alone (all at once froze Direct3D for ten seconds and more)', () => {
  for (const [k, src] of [['solid', SHADERS.solid[1]], ['room', SHADERS.room[1]], ['menu', FS]]) for (const n of [0, 5]) { const s = forArena(src, n); ok(s.includes(`const int uArena=${n};`) && !/uniform[^;]*uArena/.test(s), `${k}: the battlefield is not a constant`); ok(s.indexOf('const int uArena') < s.indexOf('uArena=='), `${k}: used before it is known`); }
  for (const [k, [v, f]] of Object.entries(SHADERS)) if (!['solid', 'room'].includes(k)) ok(!(v + f).includes('uArena'), `${k} holds every battlefield`);
});
test('sounds: every take is finite, reaches its loudness, never clips, and ends quietly', () => {
  let n = 0;
  for (const [k, s] of Object.entries(SOUNDS)) for (let take = 0; take < (s.takes || 1); take++) {
    const r = render(k, 44100, take); let top = 0, end = 0; n++;
    for (const d of [r.l, r.r]) { for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (!(v <= 1)) throw new Error(`${k} ${take}: sample ${i} is ${d[i]}`); if (v > top) top = v; } end = Math.max(end, Math.abs(d[d.length - 1])); }
    near(top, s.peak, 0.02, `${k} ${take}: peak`); ok(end < 0.01, `${k} ${take} ends with a click (${end})`);
  }
  return `${n} takes of ${Object.keys(SOUNDS).length} sounds`;
});
test('sounds: takes differ, and the same take is always the same', () => {
  for (const [k, s] of Object.entries(SOUNDS)) { if ((s.takes || 1) < 2) continue; const a = render(k, 22050, 0), b = render(k, 22050, 0), c = render(k, 22050, 1); ok(a.l.every((v, i) => v === b.l[i]), `${k}: not repeatable`); ok(a.l.some((v, i) => Math.abs(v - c.l[i]) > 0.01), `${k}: both takes are the same`); }
});
test('sounds: the hall dies away and the room tone loops without a seam', () => {
  const h = hall(44100)[0], part = (a, b) => { let m = 0; for (let i = Math.floor(h.length * a); i < h.length * b; i++) m = Math.max(m, Math.abs(h[i])); return m; };
  ok(part(0, 0.2) > part(0.7, 1) * 10, 'the hall does not die away');
  for (const a of ['', ...Object.keys(ARENAS)]) {
  const t = roomTone(22050, a); let step = 0; for (let i = 1; i < t.l.length; i++) step = Math.max(step, Math.abs(t.l[i] - t.l[i - 1]));
  ok(Math.abs(t.l[0] - t.l[t.l.length - 1]) <= step, 'a jump where the loop starts again');
    let top = 0, sum = 0; for (const v of t.l) { ok(Math.abs(v) < 1, `${a} clips`); top = Math.max(top, Math.abs(v)); sum += v * v; } ok(top > 0.1 && Math.sqrt(sum / t.l.length) < 0.2, `${a}: too loud or silent`);
  }
});

test('dice: every solid has each number once, and opposite faces add up', () => {
  for (const n of [4, 6, 8, 12, 20]) {
    const f = /** @type {any[]} */ (dieFaces(n)); ok(f.length === n, `d${n} has ${f.length} faces`);
    ok(new Set(f.map(x => x.value)).size === n && f.every(x => x.value >= 1 && x.value <= n), `d${n}: numbers`);
    if (n > 4) for (const x of f) { const o = f.find(y => y.n[0] * x.n[0] + y.n[1] * x.n[1] + y.n[2] * x.n[2] < -0.999); ok(o && o.value + x.value === n + 1, `d${n}: ${x.value} faces ${o?.value}`); }
  }
  ok(solid(10) === null && dieFaces(7) === null, 'a die that is no regular solid');
});
test('dice: the throw ends still, on the table, with the rolled number facing you upright', () => {
  for (const n of [4, 6, 8, 12, 20]) for (const f of /** @type {any[]} */ (dieFaces(n))) {
    const end = thrown(1), m = mul(about([1, 2, 0.5], end.spin * 14), facing(f)), z = apply(m, f.n[0], f.n[1], f.n[2]), y = apply(m, f.u[0], f.u[1], f.u[2]), x = apply(m, f.r[0], f.r[1], f.r[2]);
    near(z[2], 1, 1e-9, `d${n} ${f.value} faces you`); near(y[1], 1, 1e-9, `d${n} ${f.value} upright`); near(x[0], 1, 1e-9, `d${n} ${f.value} not mirrored`);
    near(end.x, 0, 1e-9, 'resting place'); near(end.y, 0, 1e-9, 'on the table');
  }
  for (let k = 0; k <= 1; k += 0.01) ok(thrown(k).y >= 0, `under the table at ${k}`);
  ok(scale(1, 1, 1).length === 16, 'matrix');
});

test('inspector: turns with the drag, settles on a side, flips, zooms within limits, and its shader ends on the screen', () => {
  const h = new Hold(), rest = () => { for (let i = 0; i < 400; i++) h.step(1 / 60); };
  h.drag(40, 0, 240); rest(); ok(h.y > 0.4 && h.y < 0.7, `a short drag turns it a little (${h.y})`); h.release(); rest(); near(h.y, 0, 0.01, 'it settles facing you');
  h.flip(); rest(); near(h.y, Math.PI, 0.01, 'turned over'); ok(h.turned, 'it knows'); h.flip(); rest(); near(h.y, 2 * Math.PI, 0.01, 'and on round'); ok(!h.turned, 'facing you again');
  h.drag(0, -9999, 240); ok(Math.abs(h.pitch) <= 1.1, 'not over the top'); for (let i = 0; i < 50; i++) h.near(1.3); ok(h.zoom === 2.2, 'nearest'); for (let i = 0; i < 50; i++) h.near(0.7); ok(h.zoom === 1, 'furthest');
  h.reset(); ok(!h.step(1 / 60), 'at rest it asks for no more frames');
  ok(FACE !== SHADERS.card[1] && !FACE.includes('uAlpha,uAlpha'), 'the table shader changed: inspect3.js no longer finds its last line');
});

console.log(`3D table: ${passed} passed, ${failed} failed.`);
process.exit(failed ? 1 : 0);
