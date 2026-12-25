// The 3D table's effects: particles that fly, fall and bounce in the table's space, light lying on the table, sudden
// lights, raised numbers and broken cards. Only numbers here: table3d.js draws them. Nothing in this file touches a
// game, and Math.random is used on purpose (never the game's own dice), so replays are unaffected.

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
/** Particle shapes (shaders3.js, "spark"). */
export const SHAPE = { glow: 0, streak: 1, smoke: 2, flame: 3, glint: 4, leaf: 5, drop: 6, chip: 7, rune: 8 };
/** Shapes of light on the table (shaders3.js, "decal"). */
export const DECAL = { ring: 0, circle: 1, halo: 2, ripple: 3, crack: 4, portal: 5, pool: 6, vines: 7 };

/** '#rrggbb' as linear light, 0 to 1. @param {string} c @returns {[number, number, number]} */
export function linear(c) {
  const m = /^#?([0-9a-f]{6})$/i.exec((c || '').trim());
  const n = m ? parseInt(m[1], 16) : 0x8caaff;
  const f = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return [f(n >> 16), f((n >> 8) & 255), f(n & 255)];
}
const lift = (c, k) => /** @type {[number, number, number]} */ (c.map(v => v * k));

// How each color of magic looks: its light, a second color, and what flies about
export const MAGIC = {
  W: { c: [1, 0.86, 0.5], c2: [1, 1, 0.9], decal: DECAL.circle },
  U: { c: [0.12, 0.45, 1], c2: [0.55, 0.9, 1], decal: DECAL.ripple },
  B: { c: [0.42, 0.12, 0.85], c2: [0.16, 0.75, 0.3], decal: DECAL.circle },
  R: { c: [1, 0.24, 0.04], c2: [1, 0.72, 0.15], decal: DECAL.crack },
  G: { c: [0.16, 0.8, 0.18], c2: [0.75, 1, 0.3], decal: DECAL.vines },
  C: { c: [0.62, 0.66, 0.8], c2: [1, 0.95, 0.85], decal: DECAL.circle },
};
/** The colors of a card's magic, colorless when it has none. @param {any} card @returns {(keyof typeof MAGIC)[]} */
export function magicOf(card) {
  const has = l => (l || []).filter(c => 'WUBRG'.includes(c) && c.length === 1);
  const own = has(card?.colors);
  if (own.length) return own;
  const made = card?.fx?.type?.land ? has(card.fx.mana?.colors || card.colorIdentity) : [];
  return made.length ? made : ['C'];
}

/** @typedef {{ x: number, y: number, z: number }} P3 */
export class Effects {
  /** @param {{ max?: number }} [o] */
  constructor(o = {}) {
    this.max = o.max || 5000;
    /** how many particles an effect makes: 1 for all of them, less on slower devices */
    this.amount = 1;
    /** @type {any[]} */ this.parts = [];
    /** @type {any[]} */ this.decals = [];
    /** @type {any[]} */ this.lights = [];
    /** @type {any[]} */ this.words = [];
    /** @type {any[]} */ this.shards = [];
    /** @type {any[]} */ this.bolts = [];
    /** @type {{ at: number, f: () => void }[]} */ this.later = [];
    this.now = 0;
    /** how hard the camera shakes, falling back to 0 */
    this.shake = 0;
  }
  /** anything flying over the boards (drawn in front of the words on the table)? */
  get busy() { return this.parts.length > 0 || this.words.length > 0 || this.shards.length > 0 || this.bolts.length > 0; }
  get alive() { return this.busy || this.decals.length > 0 || this.lights.length > 0 || this.later.length > 0 || this.shake > 0.05; }
  clear() { this.parts = []; this.decals = []; this.lights = []; this.words = []; this.shards = []; this.bolts = []; this.later = []; this.shake = 0; }
  /** run f in s seconds of the table's time */
  after(s, f) { this.later.push({ at: this.now + s, f }); }

  /** @param {any} p */
  part(p) {
    if (this.parts.length >= this.max) return;
    this.parts.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 6, s1: null, c: [1, 1, 1], a: 1, shape: 0, rot: rnd(0, TAU), spin: 0, seed: Math.random(), add: 1, stretch: 0, drag: 1.5, g: 0, bounce: 0, swirl: 0, life: 1, t: 0, ...p });
  }
  many(n, f) { for (let i = 0, m = Math.max(1, Math.round(n * this.amount)); i < m; i++) this.part(f(i, m)); }
  /** @param {any} d */
  decal(d) { this.decals.push({ x: 0, y: 0, z: 0.6, r: 100, kind: 0, c: [1, 1, 1], power: 1, rot: 0, seed: Math.random(), life: 1, t: 0, ...d }); if (this.decals.length > 60) this.decals.shift(); }
  /** @param {any} l */
  light(l) { this.lights.push({ x: 0, y: 0, z: 60, r: 400, c: [1, 1, 1], life: 0.6, t: 0, ...l }); }
  /** @param {any} w */
  word(w) { this.words.push({ x: 0, y: 0, z: 40, size: 40, c: [1, 1, 1], life: 1.4, t: 0, rise: 90, kind: 'number', ...w }); }
  jolt(k) { this.shake = Math.min(14, Math.max(this.shake, k)); }

  /** @param {number} dt seconds */
  step(dt) {
    this.now += dt;
    if (this.later.length) { const due = this.later.filter(x => x.at <= this.now); if (due.length) { this.later = this.later.filter(x => x.at > this.now); for (const x of due) x.f(); } }
    this.shake *= Math.exp(-dt * 6.5); if (this.shake < 0.05) this.shake = 0;
    let n = 0;
    for (const p of this.parts) {
      p.t += dt; if (p.t >= p.life) continue;
      this.parts[n++] = p;
      if (p.t < 0) continue;
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vy *= k; p.vz = p.vz * k - p.g * dt;
      if (p.swirl) { const dx = p.x - p.cx, dy = p.y - p.cy, a = p.swirl * dt, c = Math.cos(a), s = Math.sin(a), q = 1 - (p.pull || 0) * dt; p.x = p.cx + (dx * c - dy * s) * q; p.y = p.cy + (dx * s + dy * c) * q; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt;
      if (p.z < 1 && p.vz < 0) { if (p.bounce) { p.z = 1; p.vz *= -p.bounce; p.vx *= 0.7; p.vy *= 0.7; } else if (p.g) { p.z = 1; p.vz = 0; p.vx *= 0.9; p.vy *= 0.9; } }
    }
    this.parts.length = n;
    for (const k of ['decals', 'lights', 'words', 'shards', 'bolts']) this[k] = this[k].filter(x => (x.t += dt) < x.life);
  }

  /** Sixteen numbers a particle, for the instance buffer; returns how many were written. @param {Float32Array} out */
  fill(out) {
    let n = 0;
    for (const p of this.parts) {
      if (p.t < 0 || (n + 1) * 16 > out.length) continue;
      const k = p.t / p.life, i = n * 16, s = p.s1 == null ? p.s : p.s + (p.s1 - p.s) * k;
      const a = p.a * (k < 0.08 ? k / 0.08 : 1 - ((k - 0.08) / 0.92) ** 1.7);
      out[i] = p.x; out[i + 1] = p.y; out[i + 2] = p.z; out[i + 3] = s;
      out[i + 4] = p.c[0]; out[i + 5] = p.c[1]; out[i + 6] = p.c[2]; out[i + 7] = a;
      out[i + 8] = p.shape; out[i + 9] = p.rot; out[i + 10] = p.seed; out[i + 11] = p.add;
      out[i + 12] = p.vx; out[i + 13] = p.vy; out[i + 14] = p.vz; out[i + 15] = p.stretch;
      n++;
    }
    return n;
  }

  // ---------- the recipes
  /** Sparks thrown out in a dome. @param {P3} p */
  sparks(p, c, n = 24, sp = 320, o = {}) {
    this.many(n, () => { const a = rnd(0, TAU), e = rnd(0.15, 1.35), v = sp * rnd(0.35, 1); return { ...p, vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(a) * Math.cos(e) * v, vz: Math.sin(e) * v, s: rnd(1.6, 3.4), c: lift(c, rnd(2, 5)), shape: SHAPE.streak, stretch: 0.02, g: 620, drag: 1.2, bounce: 0.4, life: rnd(0.45, 1.05), ...o }; });
  }
  smoke(p, c, n = 10, r = 40, o = {}) {
    this.many(n, () => { const a = rnd(0, TAU), d = rnd(0, r); return { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, z: p.z + rnd(0, 10), vx: Math.cos(a) * rnd(10, 60), vy: Math.sin(a) * rnd(10, 60), vz: rnd(15, 60), s: rnd(12, 24), s1: rnd(36, 70), c, a: rnd(0.18, 0.4), shape: SHAPE.smoke, spin: rnd(-0.8, 0.8), add: 0, drag: 2, life: rnd(0.8, 1.7), ...o }; });
  }

  /** A burst of one color of magic at p; w is how wide the thing it surrounds is. @param {P3} p @param {keyof typeof MAGIC} m */
  magic(p, m, w = 70, k = 1) {
    const M = MAGIC[m] || MAGIC.C, c = M.c, c2 = M.c2, r = w * 1.5;
    this.light({ ...p, z: p.z + 50, r: 520 * k, c: lift(c, 6 * k), life: 0.9 });
    this.decal({ x: p.x, y: p.y, r: r * 1.5, kind: M.decal, c: lift(c, 1.5), life: m === 'R' ? 2.2 : 1.5, power: k });
    this.decal({ x: p.x, y: p.y, r: r * 1.9, kind: DECAL.ring, c: lift(c2, 1.1), life: 0.7, power: k });
    if (m === 'R') {
      this.many(34 * k, () => { const a = rnd(0, TAU), d = rnd(0, w * 0.55); return { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, z: p.z, vx: Math.cos(a) * rnd(10, 90), vy: Math.sin(a) * rnd(10, 90), vz: rnd(70, 260), s: rnd(8, 20), s1: 3, c: lift(pick([c, c2]), rnd(1.4, 2.6)), shape: SHAPE.flame, rot: 0, drag: 1.7, life: rnd(0.45, 1.1) }; });
      this.sparks(p, c2, 34 * k, 430);
      this.smoke(p, [0.05, 0.04, 0.04], 8 * k, w * 0.5, { t: -0.25 });
    } else if (m === 'U') {
      this.many(30 * k, () => { const a = rnd(0, TAU), v = rnd(60, 230); return { ...p, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(150, 400), s: rnd(3, 8), c: lift(c2, rnd(0.7, 1.6)), shape: SHAPE.drop, g: 700, drag: 0.6, bounce: 0.25, life: rnd(0.7, 1.3) }; });
      this.many(26 * k, i => { const a = i / 26 * TAU; return { cx: p.x, cy: p.y, x: p.x + Math.cos(a) * r * 0.7, y: p.y + Math.sin(a) * r * 0.7, z: p.z, vz: rnd(60, 150), swirl: 5, pull: 0.5, s: rnd(5, 11), c: lift(c, 1.6), a: 0.7, life: rnd(0.8, 1.4) }; });
    } else if (m === 'W') {
      this.many(26 * k, () => { const a = rnd(0, TAU), d = Math.sqrt(Math.random()) * r * 0.75; return { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, z: rnd(0, 30), vz: rnd(120, 420), s: rnd(3, 7), c: lift(c, rnd(1.2, 2.4)), shape: SHAPE.streak, stretch: 0.05, drag: 0.6, life: rnd(0.6, 1.3) }; });
      this.many(16 * k, () => ({ x: p.x + rnd(-r, r) * 0.7, y: p.y + rnd(-r, r) * 0.7, z: rnd(10, 90), vz: rnd(10, 40), s: rnd(8, 20), c: lift(c2, 1.4), shape: SHAPE.glint, rot: rnd(-0.3, 0.3), spin: rnd(-1, 1), life: rnd(0.5, 1.2), t: -rnd(0, 0.5) }));
    } else if (m === 'B') {
      this.smoke(p, [0.09, 0.03, 0.15], 22 * k, w * 0.7, { life: 1.8, a: 0.55 });
      this.many(30 * k, i => { const a = i / 30 * TAU * 2, d = r * rnd(0.5, 1); return { cx: p.x, cy: p.y, x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, z: p.z + rnd(0, 20), vz: rnd(25, 120), swirl: rnd(2.5, 5), pull: 1.2, s: rnd(4, 10), c: lift(pick([c, c, c2]), 1.8), life: rnd(0.8, 1.6) }; });
    } else if (m === 'G') {
      this.many(32 * k, () => { const a = rnd(0, TAU); return { cx: p.x, cy: p.y, x: p.x + Math.cos(a) * rnd(5, w * 0.6), y: p.y + Math.sin(a) * rnd(5, w * 0.6), z: p.z, vx: Math.cos(a) * rnd(20, 130), vy: Math.sin(a) * rnd(20, 130), vz: rnd(110, 300), s: rnd(4, 9), c: lift(pick([[0.12, 0.42, 0.06], [0.3, 0.55, 0.06], [0.5, 0.55, 0.08]]), rnd(0.6, 1.1)), shape: SHAPE.leaf, add: 0, spin: rnd(-6, 6), swirl: rnd(0.6, 1.8), g: 190, drag: 1.5, life: rnd(1.1, 2.1) }; });
      this.many(20 * k, () => ({ x: p.x + rnd(-w, w), y: p.y + rnd(-w, w), z: 2, vz: rnd(30, 120), s: rnd(3, 7), c: lift(c2, 1.5), life: rnd(0.8, 1.5) }));
    } else {
      this.sparks(p, c2, 22 * k, 300);
      this.many(12 * k, i => { const a = i / 12 * TAU; return { cx: p.x, cy: p.y, x: p.x + Math.cos(a) * r * 0.8, y: p.y + Math.sin(a) * r * 0.8, z: 14, vz: 40, swirl: 2.2, s: 9, c: lift(c, 1.6), shape: SHAPE.rune, life: 1.2 }; });
    }
  }
  /** A thing coming down hard: dust, a ring and a jolt that grow with its weight (0 to 1). @param {P3} p */
  slam(p, w, weight, c) {
    const f = { x: p.x, y: p.y, z: 2 };
    this.decal({ ...f, z: 0.7, r: w * (1.1 + weight * 1.8), kind: DECAL.ring, c: lift(c, 0.8 + weight), life: 0.5 + weight * 0.3, power: 0.5 + weight * 0.7 });
    this.many(8 + weight * 34, () => { const a = rnd(0, TAU), v = rnd(60, 170) * (0.6 + weight); return { x: f.x + Math.cos(a) * w * 0.5, y: f.y + Math.sin(a) * w * 0.6, z: 3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(5, 40), s: rnd(6, 12), s1: rnd(18, 34) * (0.7 + weight), c: [0.2, 0.16, 0.12], a: rnd(0.15, 0.35), shape: SHAPE.smoke, add: 0, drag: 3.2, life: rnd(0.5, 1) }; });
    if (weight > 0.45) { this.jolt(3 + weight * 8); this.sparks(f, c, 30 * weight, 380); this.decal({ ...f, z: 0.65, r: w * 2.1, kind: DECAL.crack, c: lift(c, 1.4), life: 2.4 }); this.light({ ...f, z: 70, r: 640, c: lift(c, 8 * weight), life: 0.8 }); }
  }
  /** Steel on steel. @param {P3} p */
  clash(p, c, k = 1) {
    this.light({ ...p, z: p.z + 40, r: 460, c: [9 * k, 5.5 * k, 2.4 * k], life: 0.35 });
    this.sparks(p, [1, 0.62, 0.22], 46 * k, 560);
    this.part({ ...p, z: p.z + 12, s: 26, s1: 90, c: [3, 2.2, 1.2], shape: SHAPE.glint, rot: rnd(-0.6, 0.6), life: 0.22 });
    this.part({ ...p, s: 60, s1: 110, c: lift(c, 1.6), life: 0.3 });
    this.decal({ x: p.x, y: p.y, r: 110, kind: DECAL.ring, c: [1.2, 0.7, 0.3], life: 0.45 });
    this.smoke(p, [0.12, 0.1, 0.09], 5 * k, 20);
    this.jolt(3.5 * k);
  }
  /** @param {P3} p */
  heal(p, n = 3) {
    const k = Math.min(1.6, 0.6 + n * 0.08);
    this.light({ ...p, z: 60, r: 340, c: [0.8, 4, 1.8], life: 0.9 });
    this.decal({ x: p.x, y: p.y, r: 80, kind: DECAL.circle, c: [0.25, 1.2, 0.5], life: 1.2, power: 0.7 });
    this.many(36 * k, i => { const a = i / 36 * TAU * 3, d = 36; return { cx: p.x, cy: p.y, x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, z: 2, vz: 95, swirl: 4.2, s: rnd(4, 8), c: [0.4, 2, 0.8], shape: i % 5 ? SHAPE.glow : SHAPE.glint, life: 1.2, t: -i * 0.014 }; });
  }
  /** Harm to a player: a red flash and sparks at their portrait. @param {P3} p */
  wound(p, n = 1) {
    const k = Math.min(1.8, 0.5 + n * 0.09);
    this.light({ ...p, z: 60, r: 380 * k, c: [7 * k, 0.7, 0.4], life: 0.5 });
    this.sparks(p, [1, 0.16, 0.1], 26 * k, 380 * k);
    this.decal({ x: p.x, y: p.y, r: 95 * k, kind: DECAL.ring, c: [1.6, 0.2, 0.12], life: 0.55 });
    if (n >= 6) this.decal({ x: p.x, y: p.y, r: 120, kind: DECAL.crack, c: [1.6, 0.25, 0.1], life: 2.2 });
    this.jolt(Math.min(11, 1 + n * 0.7));
  }
  /** Lightning between two points, redrawn a few times while it lasts. @param {P3} a @param {P3} b */
  bolt(a, b, c, life = 0.35) { this.bolts.push({ a, b, c, life, t: 0, seed: Math.random() * 1e6 }); }
  /** The combo portal in the middle of the table. @param {P3} p */
  portal(p, c, r = 300) {
    this.decal({ ...p, z: 1.2, r, kind: DECAL.portal, c: lift(c, 1.6), life: 3.4 });
    this.decal({ ...p, z: 1, r: r * 1.25, kind: DECAL.circle, c: lift(c, 1.2), life: 3.4 });
    this.many(170, i => { const a = i / 170 * TAU * 7, d = r * rnd(0.55, 1.05); return { cx: p.x, cy: p.y, x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, z: rnd(0, 24), vz: rnd(60, 230), swirl: rnd(2.4, 4.4), pull: 0.65, s: rnd(4, 11), c: lift(i % 4 ? c : [1, 0.8, 0.35], 2.2), shape: i % 9 ? SHAPE.glow : SHAPE.rune, life: rnd(1.4, 2.7), t: -i * 0.008 }; });
    for (let i = 0; i < 6; i++) this.after(0.4 + i * 0.32, () => { const a = rnd(0, TAU), q = { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, z: 4 }; this.bolt({ ...p, z: 170 }, q, lift(c, 1.4)); this.sparks(q, c, 14, 300); this.light({ ...q, z: 50, r: 420, c: lift(c, 6), life: 0.3 }); this.jolt(3); });
    this.light({ ...p, z: 130, r: 1100, c: lift(c, 9), life: 3 });
  }
  /** Fireworks for the winner. @param {P3} p */
  firework(p) {
    const c = pick([[1, 0.65, 0.15], [0.3, 0.6, 1], [1, 0.25, 0.3], [0.4, 1, 0.45], [0.8, 0.4, 1]]);
    this.light({ ...p, r: 900, c: lift(c, 7), life: 0.7 });
    this.many(80, () => { const u = rnd(-1, 1), a = rnd(0, TAU), q = Math.sqrt(1 - u * u), v = rnd(200, 300); return { ...p, vx: q * Math.cos(a) * v, vy: q * Math.sin(a) * v, vz: u * v, s: rnd(2.4, 4), c: lift(c, rnd(2, 4)), shape: SHAPE.streak, stretch: 0.03, g: 110, drag: 1.5, life: rnd(0.9, 1.7) }; });
    this.many(24, () => ({ ...p, vx: rnd(-200, 200), vy: rnd(-200, 200), vz: rnd(-60, 160), s: rnd(5, 9), c: [1, 0.75, 0.25], shape: SHAPE.chip, add: 0, spin: rnd(-9, 9), g: 170, drag: 1.4, life: rnd(1.6, 2.8) }));
  }
  /** Dust turning in the lamplight (for an Effects of its own): called every frame, it keeps about n of it in the air. */
  motes(w, h, n = 46) {
    if (this.parts.length < n && Math.random() < 0.35) this.part({ x: rnd(0, w), y: rnd(0, h), z: rnd(20, 200), vx: rnd(-7, 7), vy: rnd(-7, 7), vz: rnd(1, 7), s: rnd(1.3, 3.2), c: Math.random() < 0.6 ? [1, 0.75, 0.4] : [0.5, 0.65, 1], a: rnd(0.15, 0.5), drag: 0, life: rnd(5, 11) });
  }
}

/** A jagged path between two points, the same for the same seed. @param {P3} a @param {P3} b @returns {P3[]} */
export function jagged(a, b, seed, n = 14, amp = 0.09) {
  let s = Math.floor(seed) % 2147483646 + 1;
  const r = () => (s = s * 48271 % 2147483647) / 2147483647 - 0.5;
  const l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) * amp;
  return Array.from({ length: n + 1 }, (_, i) => { const k = i / n, e = i && i < n ? l : 0; return { x: a.x + (b.x - a.x) * k + r() * e * 2, y: a.y + (b.y - a.y) * k + r() * e * 2, z: Math.max(2, a.z + (b.z - a.z) * k + r() * e * 2) }; });
}
/** An arc over the table from a to b, height h at its middle. @param {P3} a @param {P3} b @returns {P3[]} */
export function arc(a, b, h, n = 26) {
  return Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k + h * 4 * k * (1 - k) }; });
}
