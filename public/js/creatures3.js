// How each kind of creature lives on the 3D table (Round 14): how it moves while it waits, arrives, attacks, is hurt and
// dies. A dragon beats its wings and breathes; a construct ticks and falls to scrap; a spirit drifts and fades. The kind
// comes from the card's own types (cardlook3.js). Movement here is small and mostly up and down, so a card stays under
// the pointer. Numbers only: table3d.js moves the cards and draws the effects.
import { MAGIC, SHAPE, DECAL, RAY, lift, rnd, pick, arc } from './fx3.js';

/** @typedef {import('./fx3.js').Effects} Effects */
/** @typedef {{ x: number, y: number, z: number }} P3 */
/** @typedef {{ x: number, y: number, z: number, rx: number, ry: number, rz: number, bend: number }} Pose */
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const around = (p, r, a, z = p.z) => ({ x: p.x + cos(a) * r, y: p.y + sin(a) * r, z });
const smooth = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

/**
 * One line a kind. idle: how it moves while it waits (t is time, already offset for each creature); art: how its picture
 * moves (shaders3.js, uLife); strike: its way of attacking; dies: its way of falling; cry: its voice (sound3.js).
 * @type {Record<string, { idle: (t: number, p: Pose) => void, art: number, strike: string, dies: string, cry: string, pace: number }>}
 */
export const WAYS = {
  dragon: { idle: (t, p) => { const b = sin(t * 1.9); p.z += 7 + b * 4; p.rx += b * 0.05; p.ry += sin(t * 0.7) * 0.07; p.bend += b * 0.025; }, art: 1, strike: 'breath', dies: 'burn', cry: 'roar', pace: 0.86 },
  demon: { idle: (t, p) => { p.z += 4 + sin(t * 1.2) * 2.4; p.ry += sin(t * 0.8) * 0.06; p.rx += sin(t * 2.3) * 0.018; }, art: 1, strike: 'slam', dies: 'burn', cry: 'growl', pace: 0.7 },
  angel: { idle: (t, p) => { p.z += 9 + sin(t * 1.1) * 4.5; p.rx += sin(t * 1.1 + 0.8) * 0.045; p.bend += sin(t * 2.2) * 0.012; }, art: 2, strike: 'swoop', dies: 'rise', cry: 'choir', pace: 0.7 },
  elemental: { idle: (t, p) => { p.z += 4 + sin(t * 2.7) * 2 + sin(t * 4.1) * 1.1; p.rz += sin(t * 1.7) * 0.012; p.ry += sin(t * 1.3) * 0.05; }, art: 3, strike: 'burst', dies: 'burst', cry: 'surge', pace: 0.62 },
  spirit: { idle: (t, p) => { p.z += 8 + sin(t * 0.9) * 5; p.ry += sin(t * 0.6) * 0.12; p.rz += sin(t * 0.5) * 0.018; }, art: 4, strike: 'phase', dies: 'rise', cry: 'ghost', pace: 0.7 },
  undead: { idle: (t, p) => { const j = Math.max(0, sin(t * 1.4)) ** 6; p.rz += sin(t * 0.8) * 0.02 + j * 0.02; p.z += 1 + j * 3; }, art: 4, strike: 'lurch', dies: 'ash', cry: 'moan', pace: 0.78 },
  construct: { idle: (t, p) => { const s = Math.floor(t * 0.7), k = Math.min(1, (t * 0.7 - s) * 7); const f = n => ((n * 7919) % 5) - 2; p.ry += (f(s) + (f(s + 1) - f(s)) * k) * 0.022; p.z += 1 + (k < 1 ? sin(k * Math.PI) * 2 : 0); }, art: 5, strike: 'ram', dies: 'scrap', cry: 'servo', pace: 0.56 },
  sea: { idle: (t, p) => { p.z += 4 + sin(t * 1.1) * 3; p.rx += sin(t * 1.1 + 1.2) * 0.06; p.rz += sin(t * 0.7) * 0.02; p.bend += sin(t * 1.1) * 0.02; }, art: 6, strike: 'wave', dies: 'splash', cry: 'surf', pace: 0.7 },
  plant: { idle: (t, p) => { p.bend += sin(t * 0.8) * 0.03; p.rx += sin(t * 0.8) * 0.02; p.z += 1.5 + sin(t * 0.8); }, art: 6, strike: 'lash', dies: 'leaves', cry: 'creak', pace: 0.76 },
  bird: { idle: (t, p) => { const b = Math.abs(sin(t * 2.6)); p.z += 8 + b * 5; p.bend += (b - 0.5) * 0.045; p.ry += sin(t * 0.9) * 0.08; }, art: 2, strike: 'swoop', dies: 'feathers', cry: 'wings', pace: 0.56 },
  giant: { idle: (t, p) => { const b = sin(t * 0.75); p.z += 1.5 + b * 1.5; p.bend += b * 0.018; }, art: 0, strike: 'slam', dies: 'topple', cry: 'growl', pace: 0.8 },
  swarm: { idle: (t, p) => { const j = sin(t * 9) * sin(t * 1.3) ** 8; p.rz += j * 0.03; p.z += 1 + Math.abs(j) * 2; }, art: 0, strike: 'leap', dies: 'shatter', cry: 'skitter', pace: 0.5 },
  cosmic: { idle: (t, p) => { p.z += 7 + sin(t * 0.55) * 5; p.ry += sin(t * 0.37) * 0.14; p.rx += cos(t * 0.43) * 0.07; p.rz += sin(t * 0.31) * 0.02; }, art: 7, strike: 'lash', dies: 'unravel', cry: 'void', pace: 0.8 },
  mage: { idle: (t, p) => { p.z += 3 + sin(t * 1.3) * 2; p.ry += sin(t * 0.7) * 0.045; }, art: 0, strike: 'volley', dies: 'shatter', cry: 'chant', pace: 0.66 },
  beast: { idle: (t, p) => { const b = sin(t * 1.6); p.bend += b * 0.016; p.z += 1.6 + b * 1.2; p.rz += sin(t * 0.6) * 0.008; }, art: 0, strike: 'leap', dies: 'shatter', cry: 'growl', pace: 0.58 },
  warrior: { idle: (t, p) => { p.bend += sin(t * 1.35) * 0.012; p.z += 1.2 + sin(t * 1.35) * 0.9; }, art: 0, strike: 'charge', dies: 'shatter', cry: 'steel', pace: 0.6 },
};
export const wayOf = kind => WAYS[kind] || WAYS.warrior;
/** Kinds that hang in the air even without flying. */
const NO_IDLE = /** @type {Pose} */ ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, bend: 0 });
const scratch = { ...NO_IDLE };
/** The creature's small movements now: a pose to add to where the card lies. @param {string} kind @param {number} time @param {number} phase @param {boolean} flying */
export function idle(kind, time, phase, flying) {
  Object.assign(scratch, NO_IDLE); wayOf(kind).idle(time + phase * 3, scratch);
  if (flying && scratch.z < 7) scratch.z += 9 + sin(time * 1.5 + phase) * 3;
  return scratch;
}

/** the moment an attack lands, as a part of the whole move */
export const CONTACT = 0.34;
/**
 * An attack: where the card is, k from 0 to 1 through it. Contact is at CONTACT.
 * @param {string} kind @param {number} k @param {P3} home @param {{ x: number, y: number }} foe @param {number} reach how far to go (0 to 1) @returns {Pose}
 */
export function strikePose(kind, k, home, foe, reach) {
  const way = wayOf(kind).strike, go = k < CONTACT ? k / CONTACT : 1 - smooth((k - CONTACT) / (1 - CONTACT)), dx = foe.x - home.x, dy = foe.y - home.y, s = Math.sign(dx) || 1;
  const o = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, bend: 0 }, rush = k < CONTACT ? go * go : go;
  let r = reach, d = rush;
  if (way === 'swoop') { o.z = 40 + 110 * sin(Math.min(1, k / CONTACT) * Math.PI) * (k < CONTACT ? 1 : 0) + 30 * go; o.ry = -s * 0.7 * sin(k * Math.PI); o.rx = -0.4 * go; o.bend = 0.12 * sin(k * 22); }
  else if (way === 'leap') { o.z = 95 * sin(Math.min(1, k / CONTACT) * Math.PI) + 14 * go; o.rx = -0.5 * go; o.bend = 0.14 * go; }
  else if (way === 'slam') { d = k < CONTACT ? smooth(go) : go; o.z = (k < CONTACT * 0.75 ? 150 * sin(k / (CONTACT * 0.75) * Math.PI / 2) : k < CONTACT ? 150 * (1 - ((k - CONTACT * 0.75) / (CONTACT * 0.25)) ** 2) : 10 * go) + 6; o.rx = -0.25 * go; }
  else if (way === 'breath' || way === 'volley' || way === 'burst') { r *= way === 'burst' ? 0.55 : 0.2; const back = k < CONTACT * 0.6 ? sin(k / (CONTACT * 0.6) * Math.PI / 2) : 1 - smooth((k - CONTACT * 0.6) / 0.25); o.z = 50 * go + 20 * back; o.rx = 0.35 * back - 0.35 * go; o.bend = 0.13 * back; }
  else if (way === 'phase') { o.z = 30 + 26 * go; o.ry = Math.PI * 2 * smooth(k); o.rz = 0.2 * sin(k * 12) * go; }
  else if (way === 'ram') { d = k < CONTACT ? go ** 4 : go; o.z = 12 + 6 * go; o.rx = -0.2 * go; }
  else if (way === 'lash') { r *= 0.35; o.z = 46 * go; o.ry = s * 0.5 * sin(k * 9) * go; o.rx = -0.3 * go; }
  else if (way === 'lurch') { o.z = 18 * Math.abs(sin(k * 14)) * go + 8; o.rz = 0.16 * sin(k * 14); o.rx = -0.3 * go; }
  else if (way === 'wave') { o.z = 60 * sin(Math.min(1, k / CONTACT) * Math.PI) + 10; o.rx = -0.6 * sin(Math.min(1, k / CONTACT) * Math.PI); o.bend = 0.15 * go; }
  else { o.z = 46 * sin(Math.min(1, k / CONTACT) * Math.PI) + 12 * go; o.rx = -0.35 * go; o.bend = 0.1 * go; }
  o.x = dx * r * d; o.y = dy * r * d;
  return o;
}

/** What an attack shows on its way: started once, as it begins. dur: how long the whole move takes. @param {Effects} fx @param {string} kind @param {P3} a @param {P3} b */
export function strikeTrail(fx, kind, a, b, hue, dur, room = 1) {
  const way = wayOf(kind).strike, M = MAGIC[hue] || MAGIC.C, c = M.c, hit = dur * CONTACT, from = { x: a.x, y: a.y, z: 34 }, to = { x: b.x, y: b.y, z: 18 };
  if (way === 'breath') { // a stream of fire, ice, venom or light, by the dragon's color
    const shape = { R: SHAPE.flame, U: SHAPE.shard, W: SHAPE.glint, B: SHAPE.smoke, G: SHAPE.leaf, C: SHAPE.streak }[hue] ?? SHAPE.flame, d = Math.hypot(to.x - from.x, to.y - from.y) || 1, v = d / 0.24;
    for (let i = 0; i < 9; i++) fx.after(hit * 0.55 + i * 0.018, () => fx.many(9 * room, () => { const s = rnd(-0.13, 0.13), ux = (to.x - from.x) / d, uy = (to.y - from.y) / d; return { ...from, z: from.z + rnd(-4, 10), vx: (ux - uy * s) * v * rnd(0.8, 1.1), vy: (uy + ux * s) * v * rnd(0.8, 1.1), vz: rnd(-40, 30), s: rnd(9, 15), s1: rnd(24, 40), c: hue === 'B' ? [0.12, 0.4, 0.1] : lift(pick([c, M.c2]), 2.3), shape, rot: hue === 'R' ? 0 : rnd(0, 6), add: hue === 'B' || hue === 'G' ? 0 : 1, a: hue === 'B' ? 0.6 : 1, drag: 1, life: rnd(0.2, 0.32) }; }));
    fx.after(hit * 0.55, () => fx.light({ ...from, z: 80, r: 640, c: lift(c, 8), life: 0.5 }));
  } else if (way === 'volley') for (let i = 0; i < 3; i++) fx.mover({ a: from, b: to, h: 40, side: (i - 1) * 46, life: hit * 0.55, t: -hit * 0.45 - i * 0.02, step: p => { fx.part({ ...p, s: 17, c: lift(c, 2.4), life: 0.1 }); fx.part({ ...p, s: 7, c: lift(M.c2, 1.7), shape: SHAPE.rune, life: 0.3 }); } });
  else if (way === 'lash') for (let i = 0; i < 4; i++) fx.ray({ path: arc(from, to, 40 + i * 16, 20).map((p, j) => ({ ...p, x: p.x + sin(j * 0.55 + i * 1.7) * 24, y: p.y + cos(j * 0.5 + i) * 14 })), kind: kind === 'plant' ? RAY.vine : RAY.tendril, w: 12, c: kind === 'plant' ? [0.3, 1, 0.22] : lift(c, 1.3), life: dur * 0.95, grow: hit });
  else if (way === 'phase' || way === 'swoop' || way === 'burst' || way === 'wave') {
    const look = { angel: [SHAPE.feather, [1, 0.95, 0.8], 0], bird: [SHAPE.feather, [0.5, 0.45, 0.4], 0], spirit: [SHAPE.soul, lift(c, 1.6), 1], sea: [SHAPE.drop, [0.5, 1.1, 1.7], 1], elemental: [hue === 'R' ? SHAPE.flame : SHAPE.glow, lift(c, 2.4), 1] }[kind] || [SHAPE.glow, lift(c, 2), 1];
    fx.mover({ a: from, b: to, h: way === 'swoop' ? 60 : 20, life: hit, ease: 2, step: p => fx.many(2 * room, () => ({ ...p, x: p.x + rnd(-24, 24), y: p.y + rnd(-24, 24), vz: rnd(-10, 60), s: rnd(7, 13), c: look[1], shape: look[0], add: look[2], rot: kind === 'elemental' ? 0 : rnd(-0.5, 0.5), spin: look[2] ? 0 : rnd(-3, 3), g: look[2] ? 0 : 60, life: rnd(0.3, 0.7) })) });
  } else fx.many(8 * room, () => ({ x: a.x + rnd(-20, 20), y: a.y + rnd(-20, 20), z: 3, vx: (a.x - b.x) * 0.25 + rnd(-30, 30), vy: (a.y - b.y) * 0.25 + rnd(-30, 30), vz: rnd(5, 40), s: rnd(7, 13), s1: 28, c: [0.2, 0.16, 0.12], a: 0.3, shape: SHAPE.smoke, add: 0, drag: 3, life: rnd(0.4, 0.8) }));
}
/** What an attack does where it lands. @param {Effects} fx @param {string} kind @param {P3} p @param {number[]} color the attacker's seat */
export function strikeLands(fx, kind, p, hue, color, power, room = 1) {
  const way = wayOf(kind).strike, k = Math.max(0.55, Math.min(1.6, 0.55 + power * 0.09)), M = MAGIC[hue] || MAGIC.C, c = M.c;
  if (way === 'slam') { fx.slam(p, 80, Math.min(1, 0.45 + power * 0.06), c); fx.wave({ ...p, r: 210 * k, k, life: 0.45 }); fx.sparks(p, [1, 0.6, 0.25], 20 * k * room, 420); }
  else if (way === 'breath') { fx.many(26 * k * room, () => { const a = rnd(0, TAU), v = rnd(20, 190); return { ...p, vx: cos(a) * v, vy: sin(a) * v, vz: rnd(20, 200), s: rnd(10, 24), s1: 4, c: lift(pick([c, M.c2]), 2.2), shape: hue === 'R' ? SHAPE.flame : SHAPE.glow, rot: 0, drag: 3, life: rnd(0.3, 0.7) }; }); fx.decal({ x: p.x, y: p.y, r: 120 * k, kind: hue === 'U' ? DECAL.frost : DECAL.crack, c: lift(c, 1.6), life: 2 }); fx.light({ ...p, z: 60, r: 560, c: lift(c, 9), life: 0.5 }); fx.jolt(4 * k); }
  else if (way === 'volley' || way === 'burst') fx.magic({ ...p, z: 10 }, hue, 60, 0.55 * k * room);
  else if (way === 'wave') { fx.many(26 * k * room, () => { const a = rnd(0, TAU), v = rnd(60, 260); return { ...p, vx: cos(a) * v, vy: sin(a) * v, vz: rnd(120, 330), s: rnd(4, 9), c: [0.55, 1.1, 1.6], shape: SHAPE.drop, g: 700, bounce: 0.2, life: rnd(0.6, 1) }; }); fx.decal({ x: p.x, y: p.y, r: 130 * k, kind: DECAL.ripple, c: [0.4, 1, 1.7], life: 1 }); fx.jolt(3 * k); }
  else if (way === 'phase') { fx.many(12 * room, i => ({ ...around(p, 20, i), vx: cos(i) * 90, vy: sin(i) * 90, vz: rnd(20, 90), s: rnd(9, 15), c: lift(c, 1.7), shape: SHAPE.soul, rot: 0, life: rnd(0.5, 0.9) })); fx.light({ ...p, z: 50, r: 380, c: lift(c, 5), life: 0.5 }); }
  else {
    fx.clash(p, color, k);
    if (kind === 'beast' || kind === 'swarm' || kind === 'demon' || kind === 'undead') fx.decal({ x: p.x, y: p.y, z: 1.2, r: 62 * k, kind: DECAL.claws, c: [2, 0.35, 0.2], life: 0.9, rot: rnd(-0.5, 0.5) });
    if (kind === 'warrior' || kind === 'angel') { const a = rnd(-0.8, 0.8); fx.ray({ path: arc({ x: p.x - cos(a) * 70, y: p.y - sin(a) * 70, z: 30 }, { x: p.x + cos(a) * 70, y: p.y + sin(a) * 70, z: 30 }, 26, 12), kind: RAY.slash, w: 14, c: kind === 'angel' ? [2.4, 2, 1.1] : [2, 1.8, 1.5], life: 0.28, grow: 0.09 }); }
    if (kind === 'construct') fx.many(6 * room, () => ({ ...p, vx: rnd(-200, 200), vy: rnd(-200, 200), vz: rnd(120, 300), s: rnd(3, 7), c: [0.5, 0.45, 0.38], shape: SHAPE.gear, add: 0, spin: rnd(-12, 12), g: 620, bounce: 0.4, life: 0.9 }));
  }
}

/** A creature arriving: the mark of its kind where it sets down. @param {Effects} fx @param {string} kind @param {P3} p @param {number} size 0 small to 1 huge */
export function summon(fx, kind, p, w, hue, size, room = 1) {
  const M = MAGIC[hue] || MAGIC.C, c = M.c, q = { x: p.x, y: p.y, z: 5 }, n = (0.5 + size) * room;
  const ring = (k, col, life = 1.3, r = 1.6) => fx.decal({ x: p.x, y: p.y, r: w * r * (0.8 + size * 0.6), kind: k, c: col, life });
  if (kind === 'dragon') { ring(DECAL.crack, lift(c, 1.6), 2.2, 2); fx.many(26 * n, i => ({ ...around(q, w * 0.5, i / 26 * TAU), vx: cos(i / 26 * TAU) * 190, vy: sin(i / 26 * TAU) * 190, vz: rnd(20, 90), s: rnd(14, 26), s1: 5, c: lift(pick([c, M.c2]), 2), shape: hue === 'R' ? SHAPE.flame : SHAPE.glow, rot: 0, drag: 2.5, life: rnd(0.5, 0.9) })); fx.wave({ ...q, r: w * 3.4, k: 0.8 + size, life: 0.6 }); }
  else if (kind === 'angel') { fx.ray({ path: [q, { ...q, z: 240 }, { ...q, z: 560 }], kind: RAY.beam, w: w * 0.42, c: [2.2, 1.8, 1], life: 1 }); ring(DECAL.sun, [1.6, 1.25, 0.6], 1.6, 1.9); fx.many(16 * n, () => ({ ...around(q, rnd(0, w), rnd(0, TAU), rnd(60, 180)), vz: -30, s: rnd(7, 12), c: [1, 0.96, 0.86], shape: SHAPE.feather, add: 0, spin: rnd(-2, 2), g: 12, drag: 1, life: rnd(1.2, 2.2) })); }
  else if (kind === 'demon') { ring(DECAL.curse, [1.9, 0.35, 0.2], 1.7, 1.9); fx.many(20 * n, () => ({ ...around(q, rnd(0, w * 0.7), rnd(0, TAU)), vz: rnd(60, 210), s: rnd(10, 20), s1: 3, c: pick([[1.9, 0.3, 0.1], [0.9, 0.15, 1.2]]), shape: SHAPE.flame, rot: 0, life: rnd(0.5, 1) })); }
  else if (kind === 'undead') { ring(DECAL.shade, [0.3, 0.9, 0.35], 1.7); fx.many(12 * n, () => ({ ...around(q, rnd(0, w * 0.6), rnd(0, TAU)), vz: rnd(30, 110), s: rnd(8, 14), c: [0.35, 1.2, 0.5], shape: SHAPE.soul, rot: 0, life: rnd(0.8, 1.4) })); fx.many(8 * n, () => ({ ...q, vx: rnd(-120, 120), vy: rnd(-120, 120), vz: rnd(80, 220), s: rnd(3, 6), c: [0.1, 0.075, 0.05], shape: SHAPE.chip, add: 0, g: 600, spin: 6, life: 0.9 })); }
  else if (kind === 'construct') { ring(DECAL.gear, [1.3, 1, 0.55], 1.3); fx.sparks(q, [1, 0.7, 0.3], 16 * n, 300); for (let i = 0; i < 3; i++) { const e = around(q, w, rnd(0, TAU), 4); fx.after(0.05 + i * 0.09, () => fx.bolt({ ...q, z: 30 }, e, [0.6, 1.2, 2.4], 0.16)); } }
  else if (kind === 'spirit') { ring(DECAL.ring, lift(c, 1.4), 0.8); fx.many(14 * n, i => ({ cx: p.x, cy: p.y, ...around(q, w * 0.7, i / 14 * TAU, 4), swirl: 2.2, vz: 70, s: rnd(9, 15), c: lift(c, 1.4), shape: SHAPE.soul, rot: 0, life: 1.2 })); }
  else if (kind === 'sea') { ring(DECAL.ripple, [0.4, 1, 1.7], 1.3, 2); fx.many(20 * n, () => { const a = rnd(0, TAU); return { ...q, vx: cos(a) * rnd(60, 170), vy: sin(a) * rnd(60, 170), vz: rnd(150, 330), s: rnd(4, 8), c: [0.55, 1.1, 1.6], shape: pick([SHAPE.drop, SHAPE.bubble]), g: 620, bounce: 0.2, life: rnd(0.7, 1.1) }; }); }
  else if (kind === 'plant') { ring(DECAL.vines, [0.3, 1.2, 0.25], 2, 1.9); fx.many(16 * n, () => ({ ...around(q, rnd(0, w * 0.7), rnd(0, TAU)), vz: rnd(60, 190), s: rnd(5, 9), c: [0.22, 0.55, 0.1], shape: SHAPE.leaf, add: 0, spin: rnd(-6, 6), g: 130, life: rnd(1, 1.7) })); }
  else if (kind === 'cosmic') { ring(DECAL.portal, lift(hue === 'C' ? [0.6, 0.4, 1.1] : c, 1.4), 1.8, 2); fx.wave({ ...q, r: w * 3, k: 1.1, life: 0.9 }); fx.many(20 * n, i => ({ cx: p.x, cy: p.y, ...around(q, w * 1.2, i / 20 * TAU, 6), swirl: -4, pull: 1, vz: 50, s: rnd(5, 9), c: [0.8, 0.5, 1.6], shape: SHAPE.shard, spin: 4, life: 1 })); }
  else if (kind === 'bird') fx.many(12 * n, () => ({ ...around(q, rnd(0, w * 0.6), rnd(0, TAU), 40), vx: rnd(-50, 50), vy: rnd(-50, 50), vz: rnd(10, 60), s: rnd(6, 10), c: lift(hue === 'B' ? [0.12, 0.1, 0.14] : [0.75, 0.7, 0.62], 1), shape: SHAPE.feather, add: 0, spin: rnd(-3, 3), g: 60, life: rnd(1, 1.8) }));
  else if (kind === 'giant') { ring(DECAL.crack, [0.9, 0.6, 0.3], 1.8); fx.slam(q, w, 0.4 + size * 0.5, [0.8, 0.6, 0.4]); }
  else if (kind === 'elemental' || kind === 'mage') fx.magic(q, hue, w * 0.8, (kind === 'mage' ? 0.35 : 0.6) * n);
  else { ring(DECAL.ring, lift(c, 0.9), 0.5); fx.smoke(q, [0.2, 0.16, 0.12], 6 * n, w * 0.4); }
}

/**
 * A creature falling. Answers how its card should go: { mode: 0 broken, 1 drawn up in slivers, 2 burnt away; glow; life }.
 * @param {Effects} fx @param {string} kind @param {P3} p
 */
export function fall(fx, kind, p, w, hue, room = 1) {
  const M = MAGIC[hue] || MAGIC.C, c = M.c, q = { x: p.x, y: p.y, z: Math.max(8, p.z) }, dies = wayOf(kind).dies;
  if (dies === 'burn') { const f = hue === 'B' || kind === 'demon' ? [1.4, 0.35, 1.5] : lift(c, 1.2); fx.many(24 * room, () => ({ x: p.x + rnd(-0.5, 0.5) * w, y: p.y + rnd(-0.7, 0.7) * w, z: q.z, vz: rnd(50, 190), s: rnd(9, 20), s1: 3, c: lift(f, 1.6), shape: SHAPE.flame, rot: 0, t: -rnd(0, 0.6), life: rnd(0.4, 0.8) })); fx.light({ ...q, z: 60, r: 460, c: lift(f, 5), life: 1.1 }); fx.smoke(q, [0.04, 0.035, 0.04], 10 * room, w * 0.4, { t: -0.4 }); return { mode: 2, glow: lift(f, 1.4), life: 1.25 }; }
  if (dies === 'ash') { fx.many(46 * room, () => ({ x: p.x + rnd(-0.5, 0.5) * w, y: p.y + rnd(-0.7, 0.7) * w, z: q.z, vx: rnd(10, 90), vy: rnd(-60, 10), vz: rnd(5, 80), s: rnd(2, 5), c: [0.1, 0.095, 0.09], shape: SHAPE.chip, add: 0, spin: rnd(-6, 6), drag: 0.8, t: -rnd(0, 0.7), life: rnd(0.8, 1.6) })); fx.part({ ...q, vz: 70, s: 26, s1: 40, c: [0.35, 1.2, 0.5], shape: SHAPE.soul, rot: 0, life: 1.3 }); return { mode: 2, glow: [0.25, 0.9, 0.35], life: 1.3 }; }
  if (dies === 'rise') { fx.many(16 * room, () => ({ x: p.x + rnd(-0.5, 0.5) * w, y: p.y + rnd(-0.6, 0.6) * w, z: q.z + rnd(0, 40), vz: rnd(30, 130), s: rnd(7, 12), c: kind === 'angel' ? [1, 0.95, 0.82] : lift(c, 1.5), shape: kind === 'angel' ? SHAPE.feather : SHAPE.soul, add: kind === 'angel' ? 0 : 1, rot: kind === 'angel' ? rnd(0, 6) : 0, spin: kind === 'angel' ? rnd(-2, 2) : 0, life: rnd(0.9, 1.8) })); fx.light({ ...q, z: 80, r: 420, c: kind === 'angel' ? [6, 5, 3] : lift(c, 4), life: 0.9 }); return { mode: 1, glow: kind === 'angel' ? [2, 1.7, 1.1] : lift(c, 1.5), life: 1.2 }; }
  if (dies === 'unravel') { fx.wave({ ...q, r: w * 2.6, k: -1.3, life: 0.8 }); fx.decal({ x: p.x, y: p.y, r: w * 1.8, kind: DECAL.portal, c: [0.9, 0.5, 1.7], life: 1.4 }); return { mode: 1, glow: [1.1, 0.6, 2], life: 1.3 }; }
  const more = {
    scrap: () => { fx.many(16 * room, () => ({ ...q, vx: rnd(-230, 230), vy: rnd(-230, 230), vz: rnd(120, 380), s: rnd(4, 9), c: pick([[0.5, 0.45, 0.38], [0.6, 0.42, 0.2]]), shape: pick([SHAPE.gear, SHAPE.chip]), add: 0, spin: rnd(-12, 12), g: 700, bounce: 0.42, life: rnd(1, 1.6) })); for (let i = 0; i < 4; i++) fx.after(i * 0.08, () => fx.bolt(q, around(q, rnd(40, 100), rnd(0, TAU), 4), [0.6, 1.2, 2.5], 0.18)); fx.smoke(q, [0.06, 0.06, 0.07], 8 * room, 24); },
    burst: () => fx.magic(q, hue, w, 0.9 * room),
    splash: () => { fx.many(30 * room, () => { const a = rnd(0, TAU), v = rnd(60, 260); return { ...q, vx: cos(a) * v, vy: sin(a) * v, vz: rnd(120, 340), s: rnd(4, 9), c: [0.5, 1, 1.5], shape: SHAPE.drop, g: 700, bounce: 0.2, life: rnd(0.6, 1.1) }; }); fx.decal({ x: p.x, y: p.y, r: w * 2, kind: DECAL.ripple, c: [0.4, 1, 1.6], life: 1.2 }); },
    leaves: () => fx.many(30 * room, () => ({ ...q, x: p.x + rnd(-0.4, 0.4) * w, vx: rnd(-140, 140), vy: rnd(-140, 140), vz: rnd(60, 240), s: rnd(6, 11), c: pick([[0.2, 0.45, 0.08], [0.5, 0.3, 0.06], [0.45, 0.42, 0.08]]), shape: SHAPE.leaf, add: 0, spin: rnd(-7, 7), g: 170, life: rnd(1, 2) })),
    feathers: () => fx.many(20 * room, () => ({ ...q, vx: rnd(-110, 110), vy: rnd(-110, 110), vz: rnd(40, 190), s: rnd(6, 11), c: hue === 'B' ? [0.1, 0.09, 0.12] : [0.8, 0.76, 0.68], shape: SHAPE.feather, add: 0, spin: rnd(-3, 3), g: 80, life: rnd(1.2, 2.2) })),
    topple: () => { fx.slam(q, w * 1.2, 0.75, [0.9, 0.6, 0.35]); fx.many(12 * room, () => ({ ...q, vx: rnd(-200, 200), vy: rnd(-200, 200), vz: rnd(100, 300), s: rnd(5, 10), c: [0.16, 0.13, 0.1], shape: SHAPE.chip, add: 0, spin: rnd(-8, 8), g: 700, bounce: 0.3, life: 1.2 })); },
  }[dies];
  more?.();
  return { mode: 0, glow: { scrap: [2.2, 1.3, 0.5], splash: [0.4, 1.2, 2.2], leaves: [0.7, 1.7, 0.4], burst: lift(c, 2.2), feathers: [1.4, 1.2, 0.9] }[dies] || [2.6, 0.7, 0.2], life: 1.25 };
}

/** The keywords the table marks in a fight, in the order they are looked for. */
export const MARKS = ['flying', 'reach', 'first strike', 'double strike', 'deathtouch', 'lifelink', 'trample', 'menace', 'hexproof', 'indestructible', 'vigilance', 'haste'];
/** A fighting creature's keywords, a little each frame while it attacks or blocks. @param {Effects} fx @param {Set<string>} kw @param {P3} p @param {number} time */
export function marks(fx, kw, p, w, time, phase, dt) {
  const often = r => Math.random() < dt * r, h = w * 0.7;
  if (kw.has('flying') && often(9)) fx.part({ x: p.x + rnd(-w, w) * 0.7, y: p.y + h * rnd(-0.6, 0.6), z: 6, vx: rnd(-14, 14), vy: 30, vz: 4, s: rnd(12, 20), s1: 30, c: [0.75, 0.85, 1], a: 0.13, shape: SHAPE.smoke, add: 1, life: 0.9 });
  if (kw.has('deathtouch') && often(11)) fx.part({ x: p.x + rnd(-0.5, 0.5) * w, y: p.y + rnd(-0.2, 0.7) * h, z: p.z + 6, vz: -10, s: rnd(3, 6), c: pick([[0.4, 1.5, 0.25], [0.55, 0.2, 1]]), shape: SHAPE.bubble, g: 60, life: 0.7 });
  if (kw.has('lifelink') && often(8)) fx.part({ cx: p.x, cy: p.y, ...around(p, w * 0.62, time * 2 + phase, p.z + 6), swirl: 3, vz: 26, s: rnd(4, 7), c: [2, 1.6, 1], shape: SHAPE.glint, life: 0.8 });
  if ((kw.has('first strike') || kw.has('double strike')) && often(kw.has('double strike') ? 4 : 2.2)) fx.part({ x: p.x + rnd(-0.4, 0.4) * w, y: p.y - h * rnd(0.2, 0.9), z: p.z + 8, s: 6, s1: 22, c: [2.4, 2.3, 2], shape: SHAPE.glint, rot: 0.4, life: 0.26 });
  if (kw.has('trample') && often(10)) fx.part({ x: p.x + rnd(-0.6, 0.6) * w, y: p.y + rnd(-0.8, 0.8) * h, z: 3, vx: rnd(-40, 40), vy: rnd(-40, 40), vz: rnd(10, 60), s: rnd(3, 6), c: [0.2, 0.15, 0.1], shape: SHAPE.chip, add: 0, g: 200, spin: 5, life: 0.6 });
  if (kw.has('haste') && often(8)) fx.part({ x: p.x + rnd(-0.5, 0.5) * w, y: p.y + h, z: p.z, vy: 60, vz: 20, s: rnd(5, 9), s1: 2, c: [1.9, 0.7, 0.15], shape: SHAPE.flame, rot: 0, life: 0.4 });
}
