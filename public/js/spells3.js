// Spell effects (Round 14). Every spell and ability picks its show from what it does (its school) and its colors, both
// read from the card (cardlook3.js), so a new card needs nothing here. The pieces are small and shared:
//   gather   power drawn together at the caster as the spell is cast
//   hurl     something thrown at a target: fire, lightning, ice, light, shadow, thorns or metal; answers how long it flies
//   strike   what arrives: an explosion, a burst of ice, a pillar of light …
//   doom     how a permanent is destroyed, exiled or sent back by a spell
//   unfold   what the rest do: cards drawn, wards raised, graves opened, time turned back …
// All of it is numbers handed to an Effects (fx3.js); nothing here knows about the game.
import { MAGIC, SHAPE, DECAL, RAY, lift, rnd, pick, arc } from './fx3.js';

/** @typedef {import('./fx3.js').Effects} Effects */
/** @typedef {import('./cardlook3.js').CardLook} CardLook */
/** @typedef {import('./cardlook3.js').Hue} Hue */
/** @typedef {{ x: number, y: number, z: number }} P3 */
/** Where things are on one player's side. @typedef {{ x: number, y: number, w: number, h: number }} Box */

const TAU = Math.PI * 2;
const at = (p, z = p.z) => ({ x: p.x, y: p.y, z });
const around = (p, r, a, z = p.z) => ({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, z });
/** what a color throws when the card doesn't say */
const THROWS = { W: 'light', U: 'ice', B: 'shadow', R: 'fire', G: 'thorns', C: 'metal' };
/** @param {CardLook} look @param {number} [i] @returns {Hue} */
const hue = (look, i = 0) => look.hues[i % look.hues.length] || 'C';

/** Power drawn in to the caster: a circle in the spell's colors and motes spiralling inwards. @param {Effects} fx @param {P3} p @param {CardLook} look */
export function gather(fx, p, look, room = 1) {
  look.hues.forEach((h, i) => {
    const M = MAGIC[h], c = M.c;
    fx.decal({ x: p.x, y: p.y, r: 96 + i * 20, kind: look.shape === 'artifact' ? DECAL.gear : look.shape === 'spell' ? M.decal : DECAL.circle, c: lift(c, 1.5), life: 1.2, rot: i });
    fx.many(20 * room, k => { const a = k / 20 * TAU + i, r = rnd(70, 120); return { cx: p.x, cy: p.y, ...around(p, r, a, rnd(4, 60)), swirl: 5, pull: 2.6, vz: 40, s: rnd(4, 8), c: lift(k % 4 ? c : M.c2, 2.2), shape: SHAPE.glow, life: rnd(0.5, 0.8) }; });
  });
  fx.light({ ...at(p, 70), r: 430, c: lift(MAGIC[hue(look)].c, 5), life: 0.6 });
}

/** The trail of each thing thrown, drawn a little every frame. @type {Record<string, (fx: Effects, p: P3, h: Hue, dt: number, k: number) => void>} */
const TRAIL = {
  fire(fx, p) {
    for (let i = 0; i < 3; i++) fx.part({ ...p, x: p.x + rnd(-6, 6), y: p.y + rnd(-6, 6), vx: rnd(-20, 20), vy: rnd(-20, 20), vz: rnd(10, 60), s: rnd(12, 22), s1: 3, c: lift(pick([[1, 0.3, 0.05], [1, 0.62, 0.14]]), 2.2), shape: SHAPE.flame, rot: 0, life: rnd(0.2, 0.42) });
    if (Math.random() < 0.5) fx.part({ ...p, vz: 20, s: 10, s1: 26, c: [0.05, 0.04, 0.04], a: 0.35, shape: SHAPE.smoke, add: 0, life: 0.6 });
    fx.part({ ...p, s: 34, c: [2.6, 1.1, 0.3], life: 0.06 });
  },
  ice(fx, p) { fx.part({ ...p, vx: rnd(-40, 40), vy: rnd(-40, 40), s: rnd(5, 11), c: [0.7, 1.5, 2.2], shape: SHAPE.shard, spin: rnd(-8, 8), life: 0.4 }); fx.part({ ...p, s: rnd(3, 6), c: [1.6, 2, 2.4], shape: SHAPE.flake, g: 60, life: 0.7 }); fx.part({ ...p, s: 26, c: [0.3, 1, 2.2], life: 0.07 }); },
  light(fx, p) { fx.part({ ...p, s: rnd(8, 16), c: [2.2, 1.9, 1.1], shape: SHAPE.glint, life: 0.35 }); fx.part({ ...p, s: 32, c: [2.4, 2, 1.1], life: 0.08 }); if (Math.random() < 0.3) fx.part({ ...p, vz: 10, s: 8, c: [1, 0.95, 0.8], shape: SHAPE.feather, add: 0, spin: rnd(-3, 3), g: 30, life: 0.9 }); },
  shadow(fx, p) { for (let i = 0; i < 2; i++) fx.part({ ...p, x: p.x + rnd(-8, 8), y: p.y + rnd(-8, 8), vz: rnd(0, 30), s: rnd(12, 20), s1: 34, c: [0.05, 0.015, 0.09], a: 0.7, shape: SHAPE.smoke, add: 0, spin: rnd(-2, 2), life: 0.55 }); fx.part({ ...p, s: 14, c: [0.9, 0.2, 1.7], shape: SHAPE.soul, rot: 0, life: 0.25 }); },
  thorns(fx, p) { fx.part({ ...p, vx: rnd(-50, 50), vy: rnd(-50, 50), vz: rnd(10, 80), s: rnd(5, 9), c: [0.22, 0.55, 0.08], shape: SHAPE.leaf, add: 0, spin: rnd(-8, 8), g: 160, life: 0.8 }); fx.part({ ...p, s: 22, c: [0.4, 1.8, 0.4], life: 0.1 }); },
  metal(fx, p) { fx.part({ ...p, s: 13, c: [1.1, 0.95, 0.75], shape: SHAPE.gear, add: 0, spin: 12, life: 0.12 }); fx.part({ ...p, vx: rnd(-60, 60), vy: rnd(-60, 60), s: 2.4, c: [3, 2, 0.9], shape: SHAPE.streak, stretch: 0.03, g: 300, life: 0.35 }); },
};
/** Throws the spell at something. Answers how many seconds until it arrives. @param {Effects} fx @param {P3} a @param {P3} b @param {CardLook} look */
export function hurl(fx, a, b, look, room = 1, hit = /** @type {() => void} */ (() => {})) {
  const d = Math.hypot(b.x - a.x, b.y - a.y), life = Math.min(0.55, 0.22 + d / 2600), kinds = [...new Set(look.bolt ? [look.bolt] : look.hues.map(h => THROWS[h]))].slice(0, 2);
  const w = 60;
  if (kinds[0] === 'lightning') {
    const c = look.hues.includes('R') ? [2.4, 1.5, 0.9] : [1.1, 1.7, 3];
    for (let i = 0; i < 3; i++) fx.after(i * 0.07, () => fx.bolt({ ...a, z: a.z + 30 }, at(b, 8), c, 0.24));
    fx.after(0.05, () => { strike(fx, b, hue(look), 'lightning', w, room); hit(); });
    return 0.05;
  }
  kinds.forEach((k, i) => {
    const h = hue(look, i), side = kinds.length > 1 ? (i ? 60 : -60) : 0;
    if (k === 'thorns') fx.ray({ path: arc(at(a, 6), at(b, 4), 10, 30).map((p, j) => ({ ...p, x: p.x + Math.sin(j * 0.9) * 16, y: p.y + Math.cos(j * 0.9) * 16 })), kind: RAY.vine, w: 11, c: [0.25, 0.9, 0.2], life: life + 0.9, grow: life });
    if (k === 'shadow') for (const q of [-1, 0, 1]) fx.ray({ path: arc(at(a), at(b, 6), 30 + q * 20, 24).map((p, j) => ({ ...p, x: p.x + Math.sin(j * 0.5 + q) * 14, y: p.y + q * Math.sin(j / 24 * Math.PI) * 40 })), kind: RAY.tendril, w: 15, c: [0.5, 0.12, 0.95], life: life + 0.45, grow: life });
    fx.mover({ a: at(a), b: at(b, Math.max(8, b.z)), h: k === 'thorns' ? 12 : 70, side, life, ease: 1.7, step: (p, _k, dt) => TRAIL[k](fx, p, h, dt, _k), hit: () => { strike(fx, b, h, k, w, room); if (!i) hit(); } });
  });
  return life;
}
/** What a thrown thing does where it lands. @param {Effects} fx @param {P3} p @param {Hue} h */
export function strike(fx, p, h, how = THROWS[h], w = 60, room = 1) {
  const q = at(p, Math.max(8, p.z)), f = at(p, 2);
  if (how === 'fire') {
    fx.light({ ...at(q, 60), r: 620, c: [14, 5.5, 1.6], life: 0.7 }); fx.wave({ ...q, r: 230, k: 1, life: 0.45 }); fx.jolt(4);
    fx.many(34 * room, () => { const a = rnd(0, TAU), v = rnd(30, 210); return { ...q, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(20, 230), s: rnd(12, 30), s1: 4, c: lift(pick([[1, 0.25, 0.04], [1, 0.6, 0.14]]), rnd(1.6, 3)), shape: SHAPE.flame, rot: 0, drag: 3, life: rnd(0.35, 0.8) }; });
    fx.sparks(q, [1, 0.5, 0.12], 40 * room, 520); fx.smoke(q, [0.05, 0.04, 0.04], 12 * room, 26, { t: -0.12 });
    fx.decal({ ...f, z: 0.65, r: w * 1.9, kind: DECAL.crack, c: [1.8, 0.45, 0.08], life: 2.4 }); fx.decal({ ...f, r: w * 2.4, kind: DECAL.ring, c: [1.8, 0.8, 0.25], life: 0.45 });
    fx.many(8 * room, () => ({ ...q, vx: rnd(-160, 160), vy: rnd(-160, 160), vz: rnd(160, 380), s: rnd(3, 6), c: [0.09, 0.07, 0.06], shape: SHAPE.chip, add: 0, spin: rnd(-9, 9), g: 700, bounce: 0.35, life: 1.1 }));
  } else if (how === 'lightning') {
    fx.light({ ...at(q, 70), r: 700, c: h === 'R' ? [14, 8, 4] : [6, 9, 17], life: 0.35 }); fx.jolt(4);
    fx.sparks(q, h === 'R' ? [1, 0.7, 0.35] : [0.5, 0.75, 1], 34 * room, 480); fx.decal({ ...f, r: w * 1.6, kind: DECAL.crack, c: h === 'R' ? [2, 0.9, 0.3] : [0.7, 1.2, 2.4], life: 1.5 });
    for (let i = 0; i < 4; i++) { const e = around(f, rnd(60, 130), rnd(0, TAU), 3); fx.after(0.04 + i * 0.05, () => fx.bolt(q, e, h === 'R' ? [2, 1.2, 0.6] : [0.8, 1.3, 2.6], 0.2)); }
  } else if (how === 'ice') {
    fx.light({ ...at(q, 60), r: 520, c: [1.6, 5.5, 10], life: 0.7 }); fx.decal({ ...f, z: 0.7, r: w * 2, kind: DECAL.frost, c: [0.55, 1.1, 1.6], life: 2.4 }); fx.decal({ ...f, r: w * 2.1, kind: DECAL.ring, c: [0.5, 1.2, 1.8], life: 0.5 });
    fx.many(26 * room, () => { const a = rnd(0, TAU), v = rnd(80, 280); return { ...q, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(80, 320), s: rnd(5, 13), c: lift([0.45, 0.95, 1.4], rnd(0.8, 1.8)), shape: SHAPE.shard, spin: rnd(-9, 9), g: 640, bounce: 0.3, life: rnd(0.6, 1.2) }; });
    fx.many(20 * room, () => ({ ...q, vx: rnd(-90, 90), vy: rnd(-90, 90), vz: rnd(10, 110), s: rnd(4, 9), c: [1.2, 1.7, 2.1], shape: SHAPE.flake, spin: rnd(-2, 2), g: 30, life: rnd(0.9, 1.8) }));
  } else if (how === 'light') {
    pillar(fx, p, [2.4, 1.9, 0.95], 22, 0.7, room); fx.decal({ ...f, r: w * 1.8, kind: DECAL.sun, c: [1.8, 1.4, 0.65], life: 1.5 });
  } else if (how === 'shadow') {
    fx.light({ ...at(q, 50), r: 460, c: [3.6, 0.9, 6.5], life: 0.8 }); fx.decal({ ...f, z: 0.62, r: w * 1.9, kind: DECAL.shade, c: [0.5, 0.1, 0.9], life: 1.7 }); fx.decal({ ...f, r: w * 1.6, kind: DECAL.curse, c: [0.9, 0.25, 1.7], life: 1.5 });
    fx.smoke(q, [0.05, 0.015, 0.08], 20 * room, 30, { life: 1.4, a: 0.6 }); fx.many(12 * room, i => ({ cx: p.x, cy: p.y, ...around(q, rnd(20, 60), i, rnd(4, 20)), vz: rnd(60, 160), swirl: 3, s: rnd(8, 15), c: lift(pick([[0.7, 0.25, 1.5], [0.3, 1.1, 0.45]]), 1.5), shape: SHAPE.soul, rot: 0, life: rnd(0.7, 1.3) }));
  } else if (how === 'thorns') {
    fx.light({ ...at(q, 50), r: 440, c: [1.4, 5.5, 1.2], life: 0.8 }); fx.decal({ ...f, z: 0.7, r: w * 2.1, kind: DECAL.vines, c: [0.3, 1.2, 0.25], life: 2.2 }); fx.magic(q, 'G', w * 0.8, 0.55 * room); fx.jolt(2);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4; fx.ray({ path: arc(around(f, w * 1.1, a, 0), around(f, 6, a, 34), 26, 10), kind: RAY.vine, w: 7, c: [0.3, 1, 0.22], life: 1.2, grow: 0.25 }); }
  } else {
    fx.clash(q, [0.9, 0.85, 0.75], 0.8); fx.decal({ ...f, r: w * 1.7, kind: DECAL.gear, c: [1.3, 1, 0.6], life: 1.2 });
    fx.many(10 * room, () => ({ ...q, vx: rnd(-180, 180), vy: rnd(-180, 180), vz: rnd(120, 320), s: rnd(4, 8), c: [0.5, 0.44, 0.36], shape: SHAPE.gear, add: 0, spin: rnd(-12, 12), g: 620, bounce: 0.4, life: 1.1 }));
  }
}
/** A shaft of light from the sky. @param {Effects} fx @param {P3} p */
export function pillar(fx, p, c, w = 24, life = 0.8, room = 1) {
  fx.ray({ path: [at(p, 2), at(p, 260), at(p, 620)], kind: RAY.beam, w, c, life });
  fx.light({ ...at(p, 70), r: 560, c: lift(c, 4), life });
  fx.many(22 * room, () => ({ ...around(p, rnd(0, w * 1.4), rnd(0, TAU), rnd(0, 260)), vz: rnd(-60, 180), s: rnd(3, 8), c: lift(c, rnd(0.7, 1.3)), shape: pick([SHAPE.glint, SHAPE.streak, SHAPE.glow]), stretch: 0.02, life: rnd(0.4, life + 0.3) }));
}

/**
 * How a spell ends a permanent. Answers the seconds to wait before the card itself goes.
 * @param {Effects} fx @param {P3 | null} from @param {P3} p @param {number} w @param {CardLook} look @param {'destroy' | 'exile' | 'return'} way
 */
export function doom(fx, from, p, w, look, way, room = 1) {
  const h = hue(look), q = at(p, Math.max(8, p.z));
  if (way === 'exile') { pillar(fx, p, h === 'W' || h === 'C' ? [2.2, 1.9, 1.2] : lift(MAGIC[h].c, 1.8), w * 0.42, 0.9, room); fx.decal({ x: p.x, y: p.y, r: w * 1.7, kind: DECAL.sun, c: h === 'W' ? [1.6, 1.3, 0.7] : lift(MAGIC[h].c, 1.6), life: 1.3 }); return 0.28; }
  if (way === 'return') { fx.decal({ x: p.x, y: p.y, r: w * 1.8, kind: DECAL.ripple, c: [0.4, 0.95, 1.6], life: 1.1 }); fx.many(24 * room, i => ({ cx: p.x, cy: p.y, ...around(q, w * 0.7, i / 24 * TAU, 4), swirl: 7, pull: 0.5, vz: rnd(120, 260), s: rnd(5, 9), c: [0.5, 1.2, 2], shape: i % 3 ? SHAPE.drop : SHAPE.bubble, life: 0.7 })); fx.light({ ...at(p, 60), r: 380, c: [1, 3.4, 7], life: 0.6 }); return 0.16; }
  if (h === 'W') { pillar(fx, p, [2.6, 2, 1], w * 0.36, 0.6, room); return 0.2; }
  if (h === 'B') { // hands of shadow close over it
    fx.decal({ x: p.x, y: p.y, z: 0.62, r: w * 1.7, kind: DECAL.shade, c: [0.5, 0.1, 0.9], life: 1.7 });
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, s = around(p, w * 1.3, a, 0); fx.ray({ path: arc(s, around(p, w * 0.15, a + 0.6, 30), 60, 12), kind: RAY.tendril, w: 10, c: [0.55, 0.12, 1], life: 0.8, grow: 0.25 }); }
    fx.smoke(q, [0.05, 0.015, 0.08], 14 * room, w * 0.6, { a: 0.55 }); return 0.32;
  }
  return from ? hurl(fx, from, p, look, room) : 0;
}

/**
 * A wave over the whole battlefield, in the spell's own way. wait(p) says when it reaches a point.
 * @param {Effects} fx @param {P3} mid @param {number} R @param {CardLook} look
 */
export function sweep(fx, mid, R, look, room = 1) {
  const speed = R / 0.75, f = at(mid, 3);
  look.hues.slice(0, 3).forEach((h, i) => {
    const M = MAGIC[h], c = M.c;
    fx.after(i * 0.12, () => {
      fx.decal({ ...f, z: 1, r: R * 1.15, kind: DECAL.ring, c: lift(c, 2.2), life: 1.05, power: 1.4 }); fx.decal({ ...f, z: 0.9, r: R * 0.6, kind: M.decal, c: lift(c, 1.5), life: 2.4 });
      fx.many(90 * room, k => { const a = k / 90 * TAU + rnd(-0.04, 0.04), v = speed * rnd(0.75, 1.1), s = { ...f, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.7, life: rnd(0.7, 1.1) }; return h === 'R' ? { ...s, vz: rnd(20, 120), s: rnd(18, 40), s1: 6, c: lift(pick([c, M.c2]), 2.4), shape: SHAPE.flame, rot: 0 } : h === 'B' ? { ...s, vz: rnd(5, 50), s: rnd(20, 36), s1: 60, c: [0.05, 0.015, 0.08], a: 0.7, shape: SHAPE.smoke, add: 0 } : h === 'U' ? { ...s, vz: rnd(60, 200), s: rnd(5, 12), c: lift(M.c2, 1.6), shape: k % 3 ? SHAPE.drop : SHAPE.flake, g: 300 } : h === 'G' ? { ...s, vz: rnd(60, 220), s: rnd(6, 11), c: [0.2, 0.5, 0.08], shape: SHAPE.leaf, add: 0, spin: rnd(-8, 8), g: 220 } : { ...s, vz: rnd(10, 160), s: rnd(6, 14), c: lift(h === 'W' ? M.c2 : c, 2), shape: k % 2 ? SHAPE.glint : SHAPE.streak, stretch: 0.02 }; });
      if (h === 'W') for (let k = 0; k < 7; k++) fx.after(k * 0.07, () => pillar(fx, around(mid, R * rnd(0.1, 0.7), rnd(0, TAU), 0), [2.4, 1.9, 1], 26, 0.7, room * 0.5));
      if (h === 'C') for (let k = 0; k < 6; k++) fx.after(k * 0.06, () => fx.bolt(at(mid, 200), around(mid, R * rnd(0.3, 0.8), rnd(0, TAU), 4), [1.6, 1.5, 2.2], 0.25));
    });
  });
  fx.light({ ...at(mid, 190), r: R * 1.6, c: lift(MAGIC[hue(look)].c, 7), life: 1.2 }); fx.wave({ ...at(mid, 20), r: R * 1.3, k: 2, life: 0.95 }); fx.jolt(11);
  return /** @param {{ x: number, y: number }} p */ p => 0.1 + Math.hypot(p.x - mid.x, p.y - mid.y) / speed;
}

/** A counterspell: the two forces meet and the spell comes apart. @param {Effects} fx @param {P3} p */
export function unmake(fx, p, w = 120, room = 1) {
  fx.wave({ ...p, r: w * 2.4, k: 1.7, life: 0.55 }); fx.light({ ...at(p, p.z + 40), r: 760, c: [2.4, 6.5, 13], life: 0.6 });
  fx.decal({ x: p.x, y: p.y, r: w * 1.9, kind: DECAL.ward, c: [0.4, 1, 1.9], life: 1.1 }); fx.dome({ x: p.x, y: p.y, z: p.z - w * 0.4, r: w * 0.95, c: [0.35, 1, 2], kind: 1, life: 0.7 });
  fx.many(26 * room, i => { const a = i / 26 * TAU; return { ...p, vx: Math.cos(a) * 330, vy: Math.sin(a) * 330, vz: rnd(-30, 90), s: rnd(9, 16), c: [0.5, 1.3, 2.3], shape: SHAPE.rune, drag: 3, spin: rnd(-4, 4), life: rnd(0.5, 0.9) }; });
  for (let i = 0; i < 5; i++) fx.after(i * 0.05, () => fx.bolt(p, around(p, w * rnd(0.8, 1.3), rnd(0, TAU), p.z + rnd(-60, 60)), [0.6, 1.4, 2.8], 0.22));
  fx.jolt(3);
}

/** Cards of light that travel: drawn, searched for or thrown away. @param {Effects} fx @param {P3} a @param {P3} b */
function cards(fx, a, b, n, c, room) {
  for (let i = 0; i < Math.max(1, Math.round(n * room)); i++) fx.mover({ a: at(a, 14), b: at(b, 14), h: 90, side: (i - n / 2) * 22, life: 0.55, t: -i * 0.09, ease: 1.3, step: p => { fx.part({ ...p, s: 13, c: lift(c, 1.7), shape: SHAPE.card, rot: 0.2, life: 0.1 }); fx.part({ ...p, s: 4, c: lift(c, 1.6), shape: SHAPE.glint, life: 0.45 }); }, hit: q => fx.decal({ x: q.x, y: q.y, r: 44, kind: DECAL.ring, c, life: 0.4 }) });
}
/**
 * What a spell or ability that wasn't aimed at anything shows as it resolves.
 * @param {Effects} fx @param {CardLook} look
 * @param {{ from: P3, home: P3, field: Box, library?: P3, graveyard?: P3, hand?: P3, mid: P3, span: number }} o
 */
export function unfold(fx, look, o, room = 1) {
  const h = hue(look), M = MAGIC[h], c = M.c, home = at(o.home, 4), s = look.school, box = o.field;
  const spots = n => Array.from({ length: Math.max(1, Math.round(n * Math.sqrt(room))) }, (_, i) => ({ x: box.x + box.w * (0.15 + 0.7 * ((i * 0.618 + 0.2) % 1)), y: box.y + box.h * (0.25 + 0.5 * ((i * 0.38 + 0.3) % 1)), z: 3 }));
  const glow = () => look.hues.forEach((k, i) => fx.after(i * 0.1, () => fx.magic(at(o.from, Math.max(4, o.from.z - 10)), k, 90, 0.7 * room)));
  if ((s === 'draw' || s === 'sight') && o.library) { cards(fx, o.library, s === 'draw' && o.hand ? o.hand : o.from, s === 'draw' ? 3 : 2, c, room); fx.decal({ x: o.library.x, y: o.library.y, r: 90, kind: DECAL.circle, c: lift(c, 1.4), life: 1.2 }); glow(); }
  else if (s === 'tutor' && o.library) { fx.decal({ x: o.library.x, y: o.library.y, r: 120, kind: DECAL.circle, c: lift(c, 1.7), life: 1.6 }); fx.many(28 * room, i => ({ cx: o.library?.x, cy: o.library?.y, ...around(/** @type {P3} */ (o.library), 60, i / 28 * TAU, 4), swirl: 4, pull: 0.2, vz: 110, s: 11, c: lift(M.c2, 1.4), shape: i % 2 ? SHAPE.card : SHAPE.rune, life: 1.1 })); fx.after(0.4, () => cards(fx, /** @type {P3} */ (o.library), o.hand || o.from, 1, M.c2, 1)); }
  else if (s === 'mill' && o.library && o.graveyard) cards(fx, o.library, o.graveyard, 5, c, room);
  else if ((s === 'reanimate' || s === 'regrow') && o.graveyard) { grave(fx, o.graveyard, h, room); fx.after(0.35, () => cards(fx, /** @type {P3} */ (o.graveyard), s === 'regrow' && o.hand ? o.hand : home, 1, h === 'G' ? M.c2 : [0.4, 1.2, 0.5], 1)); }
  else if (s === 'time') { fx.decal({ ...o.mid, z: 1.2, r: o.span * 0.55, kind: DECAL.clock, c: lift(h === 'C' ? [0.6, 0.8, 1] : c, 1.7), life: 2.8 }); fx.wave({ ...at(o.mid, 20), r: o.span, k: 1.6, life: 1.2 }); fx.light({ ...at(o.mid, 160), r: o.span * 1.4, c: lift(c, 6), life: 2 }); fx.many(60 * room, i => ({ cx: o.mid.x, cy: o.mid.y, ...around(o.mid, o.span * rnd(0.3, 0.55), i / 60 * TAU, 4), swirl: -2.4, vz: rnd(20, 90), s: rnd(5, 11), c: lift(M.c2, 1.6), shape: i % 6 ? SHAPE.glint : SHAPE.gear, life: rnd(1.2, 2.2) })); }
  else if (s === 'shield') { fx.dome({ x: box.x + box.w / 2, y: box.y + box.h * 0.45, z: 0, r: Math.min(box.w, box.h * 1.7) * 0.46, c: lift(c, 1.2), kind: 1, life: 1.7 }); fx.decal({ x: box.x + box.w / 2, y: box.y + box.h * 0.45, r: Math.min(box.w, box.h * 1.7) * 0.5, kind: DECAL.ward, c: lift(c, 1.3), life: 1.8 }); glow(); }
  else if (s === 'ramp') { for (const p of spots(4)) { fx.decal({ x: p.x, y: p.y, r: 80, kind: h === 'G' ? DECAL.vines : M.decal, c: lift(c, 1.4), life: 1.8 }); fx.magic(p, h, 46, 0.35 * room); } }
  else if (s === 'token') for (const p of spots(3)) { fx.decal({ x: p.x, y: p.y, r: 70, kind: DECAL.circle, c: lift(c, 1.6), life: 1.3 }); fx.many(16 * room, i => ({ cx: p.x, cy: p.y, ...around(p, 34, i / 16 * TAU), swirl: 6, pull: 0.8, vz: 120, s: 6, c: lift(M.c2, 1.8), life: 0.8 })); }
  else if (s === 'pump') { for (const p of spots(4)) { fx.ray({ path: [p, at(p, 90), at(p, 190)], kind: RAY.beam, w: 16, c: lift(c, 1.6), life: 0.8 }); fx.many(8 * room, () => ({ ...p, x: p.x + rnd(-20, 20), vz: rnd(120, 280), s: rnd(3, 6), c: lift(M.c2, 2), shape: SHAPE.streak, stretch: 0.04, life: 0.7 })); } glow(); }
  else if (s === 'heal') fx.heal(at(o.home, 10), 8);
  else if (s === 'copy') { glow(); fx.after(0.18, () => { fx.dome({ ...at(o.from, o.from.z - 40), r: 100, c: [0.5, 1, 1.9], kind: 1, life: 0.8 }); glow(); }); }
  else if (s === 'discard' && o.hand && o.graveyard) { cards(fx, o.hand, o.graveyard, 2, c, room); glow(); }
  else if (s === 'steal') { for (let i = 0; i < 4; i++) fx.ray({ path: arc(at(o.from), home, 90 + i * 20, 22).map((p, j) => ({ ...p, x: p.x + Math.sin(j * 0.6 + i * 1.6) * 18 })), kind: RAY.stream, w: 9, c: lift(c, 1.5), life: 1.1, grow: 0.4 }); glow(); }
  else if (s === 'bend') { // the light flies out, turns on itself and goes another way
    const side = Math.random() < 0.5 ? -1 : 1, path = Array.from({ length: 26 }, (_, i) => { const k = i / 25, a = k * Math.PI * 1.5; return { x: o.from.x + side * (Math.sin(a) * 150 + k * 90), y: o.from.y - 70 + Math.cos(a) * 80 + k * 90, z: Math.max(30, o.from.z - 60 * k) }; });
    fx.ray({ path, kind: RAY.stream, w: 11, c: lift(c, 1.7), life: 1.2, grow: 0.55 }); fx.decal({ x: o.from.x, y: o.from.y, r: 84, kind: DECAL.target, c: lift(c, 1.3), life: 1.2 }); }
  else if (s === 'blink') for (const p of spots(3)) { fx.dome({ ...p, r: 58, c: lift(c, 1), kind: 1, life: 0.8 }); fx.after(0.55, () => { fx.magic(p, h, 40, 0.35 * room); fx.decal({ x: p.x, y: p.y, r: 64, kind: DECAL.circle, c: lift(c, 1.5), life: 0.9 }); }); }
  else if (s === 'glimpse' && o.library) { cards(fx, o.library, o.from, 4, c, room); fx.decal({ x: o.library.x, y: o.library.y, r: 80, kind: DECAL.sun, c: lift(c, 1.2), life: 1.3 }); }
  else if (s === 'silence') { fx.dome({ ...at(o.mid, 0), r: Math.min(box.w, box.h * 1.7) * 0.5, c: lift(c, 0.8), kind: 1, life: 1.8 }); fx.decal({ x: o.mid.x, y: o.mid.y, r: 150, kind: DECAL.ward, c: lift(c, 1), life: 2 }); }
  else if (s === 'rally') for (const p of spots(4)) { fx.ray({ path: [p, at(p, 70), at(p, 150)], kind: RAY.beam, w: 13, c: lift(c, 1.6), life: 0.9 }); fx.decal({ x: p.x, y: p.y, r: 62, kind: DECAL.claw, c: lift(c, 1.4), life: 1.3 }); fx.sparks(p, M.c2, 9 * room, 240); }
  else glow();
}
/** A grave opens. @param {Effects} fx @param {P3} p @param {Hue} h */
export function grave(fx, p, h, room = 1) {
  const g = h === 'W' ? [1.8, 1.4, 0.7] : h === 'G' ? [0.4, 1.3, 0.3] : [0.3, 1.3, 0.5];
  fx.decal({ x: p.x, y: p.y, z: 1, r: 105, kind: DECAL.portal, c: g, life: 1.8 }); fx.light({ ...at(p, 60), r: 430, c: lift(g, 4), life: 1.3 });
  fx.many(16 * room, i => ({ cx: p.x, cy: p.y, ...around(p, rnd(10, 60), i * 2.4, 2), swirl: 2.4, vz: rnd(60, 200), s: rnd(9, 17), c: lift(g, 1.3), shape: h === 'G' ? SHAPE.leaf : h === 'W' ? SHAPE.feather : SHAPE.soul, rot: 0, add: h === 'G' ? 0 : 1, life: rnd(0.8, 1.6) }));
}
/** An ability used: a pulse at its source, in its own way (activated, or triggered by itself). @param {Effects} fx @param {P3} p @param {CardLook} look */
export function pulse(fx, p, w, look, trigger, room = 1) {
  const h = hue(look), M = MAGIC[h], c = M.c;
  fx.decal({ x: p.x, y: p.y, r: w * (trigger ? 1.15 : 1.4), kind: look.shape === 'artifact' ? DECAL.gear : look.shape === 'enchantment' ? DECAL.ward : DECAL.circle, c: lift(c, trigger ? 1.1 : 1.7), life: trigger ? 0.7 : 1 });
  if (trigger) fx.many(8 * room, i => ({ cx: p.x, cy: p.y, ...around(p, w * 0.7, i / 8 * TAU, 6), swirl: 5, vz: 60, s: 5, c: lift(M.c2, 1.7), shape: SHAPE.glint, life: 0.6 }));
  else { fx.light({ ...at(p, 50), r: 320, c: lift(c, 3), life: 0.5 }); fx.many(16 * room, i => ({ ...around(p, w * 0.5, i / 16 * TAU, 6), vz: rnd(80, 220), s: rnd(4, 8), c: lift(c, 1.9), shape: look.shape === 'artifact' ? SHAPE.gear : SHAPE.rune, spin: 3, life: 0.8 })); }
}
