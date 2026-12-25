// The 3D table's parts that need no graphics card (1.111.0): the camera's matrix puts every point exactly where the
// page's CSS puts it (so clicks land on what is drawn), effects end, stay finite and stay within their budget, every
// sound can be heard and none clips, and a thrown die lands on the number the engine rolled.
//   node tests/three.mjs [name filter]   (exit 1 on any failure)
import { mul, move, rotX, rotY, rotZ, scale, apply, invertRigid, cssPerspective, projection, cardGeo, latheGeo, crystalGeo } from '../public/js/gl3.js';
import { Effects, MAGIC, magicOf, linear, arc, jagged, SHAPE } from '../public/js/fx3.js';
import { SOUNDS, render, hall, roomTone } from '../public/js/sound3.js';
import { solid, dieFaces, facing, thrown, about } from '../public/js/dice3.js';
import { SHADERS } from '../public/js/shaders3.js';

const filter = process.argv[2]?.toLowerCase();
let passed = 0, failed = 0;
function test(name, f) {
  if (filter && !name.toLowerCase().includes(filter)) return;
  try { const say = f(); passed++; console.log(`  ok    ${name}${say ? `  (${say})` : ''}`); } catch (e) { failed++; console.log(`  FAIL  ${name}\n        ${e.message}`); }
}
const ok = (c, m) => { if (!c) throw new Error(m); };
const near = (a, b, e, m) => ok(Math.abs(a - b) <= e, `${m}: ${a} is not ${b}`);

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
  const t = roomTone(22050); let step = 0; for (let i = 1; i < t.l.length; i++) step = Math.max(step, Math.abs(t.l[i] - t.l[i - 1]));
  ok(Math.abs(t.l[0] - t.l[t.l.length - 1]) <= step, 'a jump where the loop starts again');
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

console.log(`3D table: ${passed} passed, ${failed} failed.`);
process.exit(failed ? 1 : 0);
