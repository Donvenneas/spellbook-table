// The table's sounds (1.111.0), made here from simple physics (recordings of real cards, chips and dice lie over eight of them,
// recorded3.js): struck metal, glass and wood as
// sets of ringing tones, plucked strings, paper and air as shaped noise, sub-bass for weight. Each sound is worked out
// once in stereo (a few takes of each, so nothing repeats exactly), then played through a hall reverb and a limiter,
// placed left or right where it happens on the table. render() is plain maths, so tests/three.mjs can check every one.

import { Mixer, loudness } from './mixer3.js';
import { RECORDED, recorded } from './recorded3.js';

const TAU = Math.PI * 2;
/** A small seeded random stream: the same take always sounds the same. */
function dice(seed) { let s = (seed * 7919 + 17) % 2147483646 + 1; return () => (s = s * 48271 % 2147483647) / 2147483647; }

/** One take being put together: layers are added at a time, each to the left and right by its pan. */
class Take {
  constructor(seconds, rate, seed) { this.n = Math.ceil(seconds * rate); this.rate = rate; this.r = dice(seed); this.L = new Float32Array(this.n); this.R = new Float32Array(this.n); }
  rnd(a, b) { return a + this.r() * (b - a); }
  /** @param {Float32Array} d @param {number} at @param {number} g @param {number} pan -1 to 1 */
  add(d, at = 0, g = 1, pan = 0) {
    const o = Math.floor(at * this.rate), a = (pan + 1) * Math.PI / 4, l = Math.cos(a) * g * 1.414, r = Math.sin(a) * g * 1.414;
    for (let i = 0; i < d.length && o + i < this.n; i++) if (o + i >= 0) { this.L[o + i] += d[i] * l; this.R[o + i] += d[i] * r; }
    return this;
  }
  /** Noise through a moving band: f(k) its middle in Hz, a(k) its loudness, k from 0 to 1; q how narrow. */
  air(sec, f, a, q = 1.2) {
    const n = Math.floor(sec * this.rate), d = new Float32Array(n); let lo = 0, ba = 0;
    for (let i = 0; i < n; i++) { const k = i / n, w = 2 * Math.sin(Math.PI * Math.min(0.16, f(k) / (2 * this.rate))); for (let j = 0; j < 2; j++) { lo += w * ba; const hi = this.r() * 2 - 1 - lo - ba / q; ba += w * hi; } d[i] = ba * a(k); }
    return d;
  }
  /** A struck thing: each mode is [ratio, loudness, seconds to die away]. */
  strike(f, modes, sec, hard = 0.0015) {
    const n = Math.floor(sec * this.rate), d = new Float32Array(n);
    for (const [r, g, t] of modes) {
      const w = TAU * f * r / this.rate; if (f * r > this.rate * 0.45) continue;
      const ph = this.r() * 0.6, c = Math.exp(-6.9 / (t * this.rate)); let e = g;
      for (let i = 0; i < n; i++) { d[i] += Math.sin(w * i + ph) * e; e *= c; if (e < 1e-5) break; }
    }
    const at = hard * this.rate; for (let i = 0; i < at; i++) d[i] *= i / at;
    return d;
  }
  /** A deep drop: a sine falling from f0 to f1. */
  boom(f0, f1, sec, bite = 0.05) {
    const n = Math.floor(sec * this.rate), d = new Float32Array(n); let p = 0;
    for (let i = 0; i < n; i++) { const t = i / this.rate; p += TAU * (f1 + (f0 - f1) * Math.exp(-t / bite)) / this.rate; const x = Math.sin(p) * Math.exp(-t * 5 / sec) * Math.min(1, i / 60); d[i] = Math.tanh(x * 1.8) * 0.75; }
    return d;
  }
  /** A plucked string (Karplus and Strong's loop). */
  pluck(f, sec, bright = 0.5) {
    const n = Math.floor(sec * this.rate), d = new Float32Array(n), m = Math.max(2, Math.round(this.rate / f)), b = new Float32Array(m); let z = 0;
    for (let i = 0; i < m; i++) { z += ((this.r() * 2 - 1) - z) * (0.25 + bright * 0.7); b[i] = z; }
    const keep = Math.exp(-5.5 / (sec * f));
    for (let i = 0, p = 0; i < n; i++) { const q = (p + 1) % m, v = b[p]; d[i] = v; b[p] = (b[p] * (0.5 + bright * 0.18) + b[q] * (0.5 - bright * 0.18)) * keep; p = q; }
    const t = Math.min(n, Math.floor(this.rate * 0.03)); for (let i = 0; i < t; i++) d[n - 1 - i] *= i / t;
    return d;
  }
  /** Held voices with slow vibrato and a soft tone: choirs and pads. */
  voice(f, sec, a, bright = 0.3) {
    const n = Math.floor(sec * this.rate), d = new Float32Array(n), vib = this.rnd(4.4, 5.6), s = this.r() * 6; let p = 0;
    for (let i = 0; i < n; i++) { const t = i / this.rate; p += TAU * f * (1 + 0.004 * Math.sin(TAU * vib * t + s)) / this.rate; d[i] = (Math.sin(p) + bright * 0.6 * Math.sin(2 * p + 0.4) + bright * 0.35 * Math.sin(3 * p) + bright * 0.15 * Math.sin(5 * p)) * 0.6 * a(i / n); }
    return d;
  }
  /** Small sharp grains: crackle, falling glass, gravel. */
  grains(sec, count, make, spread = 0.7, early = 2) { for (let i = 0; i < count; i++) this.add(make(i), sec * this.r() ** early, 1, this.rnd(-spread, spread)); return this; }
  tick(f, sec, g) { return this.strike(f, [[1, g, sec], [2.7, g * 0.4, sec * 0.6]], sec, 0.0004); }
  /** Evens out the loudest point, removes any offset and fades the end. */
  done(peak) {
    for (const d of [this.L, this.R]) { let y = 0, x0 = 0; for (let i = 0; i < d.length; i++) { const x = d[i]; y = x - x0 + 0.9975 * y; x0 = x; d[i] = y; } }
    let m = 1e-9; for (const d of [this.L, this.R]) for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
    const fade = Math.min(this.n, Math.floor(this.rate * 0.03));
    for (const d of [this.L, this.R]) { for (let i = 0; i < d.length; i++) d[i] *= peak / m; for (let i = 0; i < fade; i++) d[this.n - 1 - i] *= i / fade; }
    return { l: this.L, r: this.R, rate: this.rate };
  }
}
const bell = (k, a = 0.35) => (k < a ? Math.sin(k / a * Math.PI / 2) ** 2 : Math.cos((k - a) / (1 - a) * Math.PI / 2) ** 2);
const fall = (k, s = 5) => Math.exp(-k * s) * Math.min(1, k * 60);
const STEEL = [[1, 1, 1.1], [1.51, 0.7, 0.9], [2.32, 0.8, 0.8], [3.17, 0.5, 0.6], [4.43, 0.45, 0.5], [5.89, 0.3, 0.35], [7.7, 0.22, 0.25]];
const GLASS = [[1, 1, 0.5], [2.76, 0.6, 0.35], [5.4, 0.4, 0.2], [8.9, 0.2, 0.12]];
const BELL = [[0.5, 0.35, 2.4], [1, 1, 2], [1.19, 0.35, 1.5], [1.5, 0.3, 1.2], [2, 0.6, 1.1], [2.74, 0.3, 0.7], [4.07, 0.2, 0.45]];
const WOOD = [[1, 1, 0.12], [2.4, 0.5, 0.07], [3.9, 0.35, 0.05], [6.1, 0.15, 0.03]];
const note = n => 440 * 2 ** ((n - 69) / 12); // MIDI numbers
/** A rough voice whose note moves: f(k) in Hz, a(k) its loudness, grit how much it tears (beasts, wind in a cave, motors). */
const rasp = (t, f, sec, a, grit = 0.5) => { const n = Math.floor(sec * t.rate), d = new Float32Array(n); let p = 0, j = 0; for (let i = 0; i < n; i++) { const k = i / n; j += ((t.r() * 2 - 1) - j) * 0.02; p += TAU * f(k) * (1 + j * grit * 0.9) / t.rate; const x = Math.sin(p) + grit * (0.5 * Math.sin(2 * p + 0.3) + 0.4 * Math.sin(3 * p) + 0.25 * Math.sin(5 * p + 1)); d[i] = Math.tanh(x * (1 + grit)) * a(k); } return d; };
/** One bubble: a short note that rises. */
const bubble = (t, f) => rasp(t, k => f * (1 + 0.7 * k), 0.08, k => bell(k, 0.2) * 0.5, 0);
/** Twelve seconds of wind or water: its tone wanders round a whole number of times, so it loops. */
const slow = (t, f, by, turns, q = 1.2) => t.air(12, k => f + by * Math.sin(k * TAU * turns), k => 0.6 + 0.4 * Math.sin(k * TAU * (turns + 1) + 1), q);
const paper = (t, sec, hi = 4200) => t.air(sec, k => hi * (1 - 0.45 * k), k => fall(k, 5) + 0.35 * bell(k, 0.7), 0.9);

/**
 * Every sound: how long, how loud (0 to 1), how much hall, how many takes, and how it is made.
 * @type {Record<string, { sec: number, peak: number, wet: number, takes?: number, key?: boolean, make: (t: Take) => any }>}
 */
export const SOUNDS = {
  // ---- cards
  whoosh: { sec: 0.42, peak: 0.24, wet: 0.12, takes: 4, make: t => { const f = t.rnd(700, 1000); t.add(t.air(0.4, k => f * (0.7 + 1.5 * bell(k)), k => bell(k, 0.45), 1.6), 0, 1, -0.25); t.add(t.air(0.38, k => f * 2.6 * (0.7 + bell(k)), k => bell(k, 0.5) * 0.4, 1.2), 0.02, 1, 0.3); } },
  whooshBig: { sec: 1.1, peak: 0.42, wet: 0.35, takes: 2, make: t => { t.add(t.air(1, k => 160 + 900 * bell(k, 0.7), k => bell(k, 0.7), 1.3), 0, 1, -0.3); t.add(t.air(1, k => 500 + 2600 * bell(k, 0.72), k => bell(k, 0.72) * 0.5, 1), 0.04, 1, 0.3); t.add(t.voice(note(38), 1, k => bell(k, 0.7) * 0.6, 0.5)); } },
  draw: { sec: 0.26, peak: 0.27, wet: 0.08, takes: 8, make: t => { t.add(paper(t, 0.16, t.rnd(3600, 5000)), 0, 0.8, -0.15); t.add(t.air(0.05, () => 1500, k => fall(k, 6), 1.5), 0.13, 1.2, 0.15); } },
  flip: { sec: 0.36, peak: 0.3, wet: 0.12, takes: 3, make: t => { t.add(paper(t, 0.12, 5200), 0, 0.7, -0.3); t.add(paper(t, 0.1, 3800), 0.13, 1, 0.3); t.add(t.strike(210, WOOD, 0.12), 0.22, 0.35); } },
  discard: { sec: 0.5, peak: 0.26, wet: 0.12, takes: 3, make: t => { t.add(paper(t, 0.32, 3000), 0, 0.8, 0.2); t.add(t.strike(t.rnd(150, 180), WOOD, 0.14), 0.3, 0.5); } },
  shuffle: { sec: 1.35, peak: 0.36, wet: 0.12, takes: 2, make: t => { for (let h = 0; h < 2; h++) for (let i = 0; i < 26; i++) t.add(t.air(0.03, () => t.rnd(1900, 4300), k => fall(k, 5), 1.4), h * 0.58 + i * 0.016 + t.rnd(0, 0.006), 0.4 + 0.6 * Math.sin(i / 26 * Math.PI), i % 2 ? 0.45 : -0.45); t.add(paper(t, 0.26, 3400), 0.46, 0.5); t.add(paper(t, 0.2, 2600), 1.02, 0.7); t.add(t.strike(170, WOOD, 0.15), 1.18, 0.7); } },
  tap: { sec: 0.16, peak: 0.2, wet: 0.08, takes: 3, make: t => { t.add(paper(t, 0.07, 3600), 0, 0.7); t.add(t.strike(t.rnd(300, 360), WOOD, 0.1), 0.03, 0.4); } },
  // ---- weight on the table
  thud: { sec: 0.4, peak: 0.42, wet: 0.14, takes: 4, make: t => { t.add(t.boom(t.rnd(150, 180), 62, 0.32), 0, 0.9); t.add(t.strike(t.rnd(180, 215), WOOD, 0.2), 0, 0.6); t.add(t.air(0.06, () => 1700, k => fall(k, 7), 0.8), 0, 0.7); } },
  landCard: { sec: 0.95, peak: 0.42, wet: 0.24, takes: 3, make: t => { t.add(t.boom(120, 48, 0.6), 0, 0.9); t.add(t.strike(150, WOOD, 0.2), 0, 0.5); t.grains(0.45, 26, () => t.air(0.03, () => t.rnd(300, 1400), k => fall(k, 5) * t.rnd(0.15, 0.5), 1.2)); t.add(t.voice(note(50), 0.85, k => bell(k, 0.25) * 0.14, 0.2), 0.04, 1, -0.3); t.add(t.voice(note(57), 0.85, k => bell(k, 0.3) * 0.12, 0.2), 0.04, 1, 0.3); } },
  slam: { sec: 2.1, peak: 0.88, wet: 0.42, takes: 2, make: t => { t.add(t.boom(210, 34, 1.4, 0.07), 0, 1.3); t.add(t.boom(90, 28, 1.8, 0.16), 0.015, 0.8); t.add(t.air(0.3, k => 2600 * (1 - 0.8 * k), k => fall(k, 5), 0.7), 0, 0.9); t.add(t.strike(96, STEEL, 1.2), 0, 0.2); t.grains(1.1, 70, () => t.air(0.045, () => t.rnd(250, 2600), k => fall(k, 5) * t.rnd(0.1, 0.5), 1), 0.9, 1.7); } },
  // ---- fights
  strike: { sec: 0.65, peak: 0.62, wet: 0.2, takes: 4, make: t => { t.add(t.air(0.14, k => 900 + 2600 * k, k => bell(k, 0.8), 1.2), 0, 0.5); t.add(t.boom(230, 55, 0.42, 0.03), 0.11, 1.2); t.add(t.air(0.09, () => t.rnd(1000, 1500), k => fall(k, 6), 0.8), 0.11, 1); t.add(t.strike(t.rnd(480, 620), STEEL.map(([r, g, s]) => [r, g, s * 0.3]), 0.4), 0.11, 0.16); } },
  clash: { sec: 1.4, peak: 0.6, wet: 0.3, takes: 5, make: t => { const f = t.rnd(640, 960); t.add(t.strike(f, STEEL, 1.3, 0.0005), 0.02, 0.55, -0.3); t.add(t.strike(f * t.rnd(1.21, 1.34), STEEL, 1.1, 0.0005), 0.035, 0.45, 0.35); t.add(t.air(0.07, () => 5200, k => fall(k, 7), 0.8), 0.02, 0.8); t.add(t.boom(190, 70, 0.25, 0.03), 0.02, 0.7); t.add(t.air(0.35, k => 6400 - 2500 * k, k => bell(k, 0.15) * 0.25, 4), 0.06, 1, 0.1); } },
  combat: { sec: 1.9, peak: 0.6, wet: 0.45, make: t => { for (const [at, g] of [[0, 1], [0.24, 0.6], [0.48, 1]]) { t.add(t.boom(150, 58, 0.7, 0.04), at, g); t.add(t.air(0.09, () => 900, k => fall(k, 6), 0.9), at, 0.4 * g); } for (const [n, p] of [[38, -0.4], [45, 0.3], [50, 0]]) t.add(t.voice(note(n), 1.35, k => bell(k, 0.22) * 0.34, 1.1), 0.46, 1, p); } },
  damage: { sec: 0.55, peak: 0.5, wet: 0.16, takes: 4, make: t => { t.add(t.boom(t.rnd(170, 210), 48, 0.45, 0.035), 0, 1.1); t.add(t.air(0.1, k => 1300 * (1 - 0.5 * k), k => fall(k, 6), 0.8), 0, 0.9); } },
  // ---- leaving the table
  shatter: { sec: 1.6, peak: 0.55, wet: 0.32, takes: 4, make: t => { t.add(t.air(0.12, k => 4800 - 2600 * k, k => fall(k, 5), 0.7), 0, 1); t.add(t.boom(140, 42, 0.6), 0, 0.7); t.grains(0.95, 46, () => { const f = t.rnd(1700, 6200); return t.strike(f, GLASS.map(([r, g, s]) => [r, g * t.rnd(0.03, 0.16), s * t.rnd(0.3, 1)]), 0.45, 0.0004); }, 0.9, 2.2); t.add(t.voice(note(37), 1.3, k => bell(k, 0.12) * 0.25, 0.7), 0.05); } },
  removal: { sec: 0.9, peak: 0.42, wet: 0.3, takes: 2, make: t => { t.add(t.air(0.7, k => 2800 * (1 - k) ** 2 + 220, k => bell(k, 0.15), 1.6), 0, 0.9); t.add(t.boom(260, 60, 0.6, 0.12), 0.05, 0.6); } },
  death: { sec: 1.5, peak: 0.46, wet: 0.45, takes: 2, make: t => { t.add(t.boom(120, 40, 0.9, 0.09), 0, 0.9); for (const [n, p] of [[50, -0.4], [53, 0.4], [44, 0]]) t.add(t.voice(note(n), 1.4, k => bell(k, 0.12) * 0.22, 0.6), 0, 1, p); t.add(t.air(1.2, k => 900 - 600 * k, k => bell(k, 0.2) * 0.3, 2), 0.05, 1); } },
  exile: { sec: 1.9, peak: 0.42, wet: 0.55, takes: 2, make: t => { [86, 90, 93, 98, 102].forEach((n, i) => t.add(t.strike(note(n), BELL.map(([r, g, s]) => [r, g * 0.2, s * 0.6]), 1.1), i * 0.075, 1, i / 2.5 - 0.8)); t.add(t.air(1.5, k => 1200 + 5200 * k * k, k => bell(k, 0.6) * 0.4, 1.6), 0, 1); t.add(t.voice(note(74), 1.5, k => bell(k, 0.4) * 0.12, 0.1), 0.05); } },
  counter: { sec: 1.3, peak: 0.48, wet: 0.4, make: t => { t.add(t.air(0.5, k => 3600 * (1 - k) + 180, k => bell(k, 0.1), 1.8), 0, 1); t.add(t.strike(330, GLASS.map(([r, g, s]) => [r, g, s * 2]), 1), 0.02, 0.4, -0.2); t.add(t.strike(311, GLASS.map(([r, g, s]) => [r, g, s * 2]), 1), 0.14, 0.4, 0.2); t.add(t.boom(170, 45, 0.6), 0.02, 0.7); } },
  conjure: { sec: 1.1, peak: 0.32, wet: 0.45, takes: 3, make: t => { [74, 79, 81, 86].forEach((n, i) => t.add(t.pluck(note(n), 0.8, 0.8), i * 0.05, 0.4, i * 0.4 - 0.6)); t.add(t.air(0.8, k => 2400 + 3000 * k, k => bell(k, 0.4) * 0.25, 1.5)); } },
  // ---- magic: one voice for each color
  cast: { sec: 1.35, peak: 0.4, wet: 0.45, takes: 3, make: t => { t.add(t.air(0.9, k => 500 + 3300 * k, k => bell(k, 0.65) * 0.6, 1.7), 0, 1, -0.2); [62, 69, 74, 77].forEach((n, i) => t.add(t.pluck(note(n), 1.1, 0.7), i * 0.045, 0.35, i * 0.4 - 0.6)); t.add(t.voice(note(50), 1.2, k => bell(k, 0.35) * 0.2, 0.5)); } },
  spellW: { sec: 2.1, peak: 0.46, wet: 0.55, takes: 2, make: t => { [74, 78, 81, 86].forEach((n, i) => { t.add(t.strike(note(n), BELL.map(([r, g, s]) => [r, g * 0.25, s * 0.8]), 1.8), i * 0.03, 1, i * 0.4 - 0.6); t.add(t.voice(note(n - 12), 1.9, k => bell(k, 0.2) * 0.14, 0.25), 0, 1, 0.6 - i * 0.4); }); t.add(t.air(1.2, () => 6000, k => bell(k, 0.2) * 0.16, 1)); } },
  spellU: { sec: 1.8, peak: 0.46, wet: 0.5, takes: 2, make: t => { t.add(t.air(1.5, k => 420 + 520 * Math.sin(k * 9) ** 2 + 700 * (1 - k), k => bell(k, 0.18), 1.4), 0, 1, -0.2); t.grains(1.1, 18, () => { const f = t.rnd(420, 1300), n = Math.floor(t.rate * 0.09), d = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { const k = i / n; p += TAU * f * (1 + 1.1 * k * k) / t.rate; d[i] = Math.sin(p) * Math.sin(Math.PI * k) * 0.2; } return d; }, 0.9, 1.2); t.add(t.voice(note(57), 1.6, k => bell(k, 0.25) * 0.18, 0.2)); } },
  spellB: { sec: 2.2, peak: 0.5, wet: 0.5, takes: 2, make: t => { for (const [n, p] of [[38, 0], [39, -0.5], [45, 0.5], [51, 0.2]]) t.add(t.voice(note(n), 2, k => bell(k, 0.3) * 0.32, 0.9), 0, 1, p); t.add(t.air(1.9, k => 380 + 300 * Math.sin(k * 14), k => bell(k, 0.45) * 0.7, 3), 0, 1, 0.3); t.add(t.boom(80, 30, 1.6, 0.2), 0.1, 0.8); } },
  spellR: { sec: 1.9, peak: 0.66, wet: 0.36, takes: 3, make: t => { t.add(t.boom(190, 36, 1.1, 0.08), 0, 1.1); t.add(t.air(1.6, k => 1300 * (1 - 0.7 * k), k => fall(k, 3.2) * (0.75 + 0.25 * Math.sin(k * 90)), 0.7), 0, 1.3, -0.2); t.add(t.air(1.3, k => 420 * (1 - 0.4 * k), k => fall(k, 3), 0.8), 0.02, 1.2, 0.25); t.grains(1.5, 60, () => t.air(0.012, () => t.rnd(1500, 6000), k => fall(k, 4) * t.rnd(0.2, 1), 1), 0.9, 1.3); } },
  spellG: { sec: 1.9, peak: 0.48, wet: 0.4, takes: 2, make: t => { [50, 57, 62, 66].forEach((n, i) => t.add(t.pluck(note(n), 1.6, 0.35), i * 0.06, 0.7, i * 0.4 - 0.6)); t.grains(0.9, 22, () => t.strike(t.rnd(190, 620), WOOD.map(([r, g, s]) => [r, g * t.rnd(0.1, 0.4), s]), 0.12), 0.8, 1.2); t.add(t.air(1.5, k => 2600 + 1200 * Math.sin(k * 20), k => bell(k, 0.35) * 0.3, 0.8)); } },
  spellC: { sec: 1.6, peak: 0.42, wet: 0.45, takes: 2, make: t => { t.add(t.strike(note(57), STEEL.map(([r, g, s]) => [r, g * 0.5, s * 1.2]), 1.5), 0, 0.6, -0.2); t.add(t.strike(note(64), STEEL.map(([r, g, s]) => [r, g * 0.4, s]), 1.3), 0.07, 0.5, 0.3); t.grains(0.4, 9, () => t.tick(t.rnd(1800, 3200), 0.05, 0.2)); t.add(t.boom(130, 50, 0.5), 0, 0.5); } },
  heal: { sec: 1.4, peak: 0.34, wet: 0.5, takes: 2, make: t => { [69, 73, 76, 81].forEach((n, i) => t.add(t.strike(note(n), BELL.map(([r, g, s]) => [r, g * 0.25, s * 0.6]), 1.1), i * 0.08, 1, i * 0.4 - 0.6)); t.add(t.voice(note(57), 1.3, k => bell(k, 0.4) * 0.2, 0.2)); } },
  // ---- Round 14: what each kind of creature and each school of magic sounds like (creatures3.js, director3.js)
  roar: { sec: 1.7, peak: 0.6, wet: 0.4, takes: 3, make: t => { const f = t.rnd(62, 78); for (const [r, p] of [[1, -0.2], [1.5, 0.3], [2.02, 0]]) t.add(rasp(t, k => f * r * (1 + 0.5 * bell(k, 0.25) - 0.3 * k), 1.5, k => bell(k, 0.22) * 0.5, 0.9), 0, 1, p); t.add(t.air(1.5, k => 380 + 900 * bell(k, 0.25), k => bell(k, 0.25) * 0.9, 1.1), 0, 1, 0.1); t.add(t.boom(95, 34, 1.1, 0.2), 0.05, 0.6); } },
  growl: { sec: 0.95, peak: 0.42, wet: 0.2, takes: 3, make: t => { const f = t.rnd(82, 112); t.add(rasp(t, k => f * (1 + 0.25 * bell(k, 0.4)), 0.85, k => bell(k, 0.35) * 0.6, 0.8), 0, 1, -0.1); t.add(t.air(0.8, k => 520 + 420 * bell(k, 0.4), k => bell(k, 0.35) * 0.4 * (0.6 + 0.4 * Math.sin(k * 160)), 1.6), 0, 1, 0.2); } },
  choir: { sec: 2.2, peak: 0.42, wet: 0.6, takes: 2, make: t => { [62, 69, 74, 78, 81].forEach((n, i) => { for (const w of [0.997, 1.004]) t.add(t.voice(note(n) * w, 2.1, k => bell(k, 0.3) * 0.16, 0.45), 0, 1, i * 0.35 - 0.7); }); t.add(t.air(1.8, () => 5200, k => bell(k, 0.4) * 0.12, 1.4), 0, 1); } },
  surge: { sec: 1.1, peak: 0.44, wet: 0.35, takes: 3, make: t => { t.add(t.air(1, k => 260 + 2400 * bell(k, 0.55), k => bell(k, 0.5) * (0.8 + 0.2 * Math.sin(k * 70)), 1.5), 0, 1, -0.2); t.add(rasp(t, k => 110 + 90 * k, 0.9, k => bell(k, 0.5) * 0.25, 0.4), 0, 1, 0.3); } },
  ghost: { sec: 1.8, peak: 0.34, wet: 0.65, takes: 2, make: t => { const n = t.rnd(66, 70); for (const [r, p] of [[1, -0.5], [1.19, 0.5]]) { const f = note(n) * r; t.add(rasp(t, k => f * (1 + 0.12 * Math.sin(k * 5) - 0.18 * k), 1.7, k => bell(k, 0.35) * 0.22, 0.05), 0, 1, p); } t.add(t.air(1.6, k => 900 + 700 * Math.sin(k * 6) ** 2, k => bell(k, 0.4) * 0.5, 3), 0, 1); } },
  undead: { sec: 1.5, peak: 0.42, wet: 0.4, takes: 3, make: t => { const f = t.rnd(68, 88); t.add(rasp(t, k => f * (1.25 - 0.45 * k), 1.4, k => bell(k, 0.3) * 0.5 * (0.75 + 0.25 * Math.sin(k * 95)), 0.7), 0, 1); t.grains(0.8, 9, () => t.strike(t.rnd(500, 1400), WOOD.map(([r, g, s]) => [r, g * 0.35, s * 0.6]), 0.07)); } },
  servo: { sec: 0.95, peak: 0.36, wet: 0.22, takes: 3, make: t => { t.add(rasp(t, k => 140 + 260 * Math.min(1, k * 1.8), 0.6, k => bell(k, 0.3) * 0.24, 0.6), 0, 1, -0.2); for (let i = 0; i < 5; i++) t.add(t.strike(t.rnd(900, 1500), STEEL.map(([r, g, s]) => [r, g * 0.4, s * 0.12]), 0.12), i * 0.11, 0.7, i % 2 ? 0.4 : -0.4); t.add(t.strike(210, STEEL.map(([r, g, s]) => [r, g, s * 0.3]), 0.3), 0.6, 0.8); } },
  wave: { sec: 1.9, peak: 0.44, wet: 0.35, takes: 2, make: t => { t.add(t.air(1.8, k => 300 + 1500 * bell(k, 0.45), k => bell(k, 0.42), 0.8), 0, 1, -0.4); t.add(t.air(1.6, k => 900 + 2600 * bell(k, 0.5), k => bell(k, 0.55) * 0.5, 0.8), 0.15, 1, 0.4); t.grains(1.5, 16, () => bubble(t, t.rnd(400, 1100)), 0.8, 1); } },
  vines: { sec: 1.2, peak: 0.36, wet: 0.22, takes: 3, make: t => { t.grains(1, 46, () => t.strike(t.rnd(160, 520), WOOD.map(([r, g, s]) => [r, g * t.rnd(0.15, 0.5), s * 0.7]), 0.08), 0.6, 1); t.add(rasp(t, k => 90 + 50 * Math.sin(k * 7), 1, k => bell(k, 0.5) * 0.2, 0.5), 0, 1); t.add(t.air(1, k => 3000 + 900 * Math.sin(k * 12), k => bell(k, 0.5) * 0.35, 1.2), 0, 1, 0.2); } },
  wings: { sec: 0.9, peak: 0.36, wet: 0.22, takes: 3, make: t => { for (let i = 0; i < 3; i++) { t.add(t.air(0.24, k => 260 + 700 * bell(k, 0.4), k => bell(k, 0.4), 1), i * 0.23 + t.rnd(0, 0.03), 1 - i * 0.2, i % 2 ? 0.35 : -0.35); t.add(t.boom(90, 55, 0.16), i * 0.23 + 0.05, 0.35); } } },
  skitter: { sec: 0.75, peak: 0.27, wet: 0.16, takes: 3, make: t => { for (let i = 0; i < 26; i++) t.add(t.tick(t.rnd(1700, 4200), 0.025, t.rnd(0.2, 0.7)), 0.02 + i * 0.024 + t.rnd(0, 0.012), 1, Math.sin(i * 1.7) * 0.6); t.add(t.air(0.6, () => 5200, k => bell(k, 0.4) * 0.2 * (0.5 + 0.5 * Math.sin(k * 120)), 2), 0, 1); } },
  portal: { sec: 1.8, peak: 0.44, wet: 0.55, takes: 2, make: t => { t.add(t.air(1.7, k => 240 + 1700 * (0.5 + 0.5 * Math.sin(k * 26 * (0.4 + k))), k => bell(k, 0.45), 3), 0, 1, -0.4); t.add(t.air(1.7, k => 260 + 1500 * (0.5 + 0.5 * Math.cos(k * 26 * (0.4 + k))), k => bell(k, 0.5), 3), 0, 1, 0.4); t.add(rasp(t, k => 48 + 34 * k, 1.6, k => bell(k, 0.55) * 0.35, 0.3), 0, 1); } },
  ability: { sec: 0.85, peak: 0.28, wet: 0.4, takes: 3, make: t => { [69, 76].forEach((n, i) => t.add(t.pluck(note(n), 0.7, 0.6), i * 0.06, 0.6, i ? 0.3 : -0.3)); t.add(t.air(0.6, k => 1300 + 1900 * k, k => bell(k, 0.35) * 0.35, 1.8), 0, 1); } },
  trigger: { sec: 0.6, peak: 0.22, wet: 0.38, takes: 3, make: t => { t.add(t.strike(note(t.r() < 0.5 ? 81 : 86), BELL.map(([r, g, s]) => [r, g * 0.4, s * 0.25]), 0.55), 0, 1, t.rnd(-0.3, 0.3)); t.add(t.air(0.25, k => 2800 + 1600 * k, k => bell(k, 0.3) * 0.2, 1.6), 0, 1); } },
  steel: { sec: 0.75, peak: 0.32, wet: 0.26, takes: 3, make: t => { t.add(t.air(0.35, k => 2600 + 3800 * k, k => bell(k, 0.6) * 0.6, 3), 0, 1, -0.2); t.add(t.strike(t.rnd(1100, 1400), STEEL.map(([r, g, s]) => [r, g * 0.4, s * 0.5]), 0.6), 0.16, 0.7, 0.2); } },
  fire: { sec: 1.2, peak: 0.52, wet: 0.24, takes: 3, make: t => { t.add(t.boom(150, 48, 0.6, 0.06), 0, 0.8); t.add(t.air(1.1, k => 1100 * (1 - 0.6 * k) + 200, k => fall(k, 3.5) * (0.8 + 0.2 * Math.sin(k * 75)), 0.7), 0, 1.2); t.grains(1, 34, () => t.air(0.012, () => t.rnd(1800, 5200), k => fall(k, 5) * t.rnd(0.2, 0.8), 1), 0.7, 1.2); } },
  thunder: { sec: 1.9, peak: 0.66, wet: 0.45, takes: 3, make: t => { t.add(t.air(0.09, () => 5200, k => fall(k, 4), 0.6), 0, 1.4); for (let i = 0; i < 9; i++) t.add(t.air(0.05, () => t.rnd(1500, 5000), k => fall(k, 5), 0.8), 0.03 + i * 0.022 + t.rnd(0, 0.015), 0.8 - i * 0.06, t.rnd(-0.6, 0.6)); t.add(t.boom(130, 32, 1.4, 0.14), 0.05, 1); t.add(t.air(1.7, k => 260 - 130 * k, k => fall(k, 3) * (0.7 + 0.3 * Math.sin(k * 31)), 0.8), 0.06, 1.5); } },
  ice: { sec: 1.25, peak: 0.4, wet: 0.42, takes: 3, make: t => { t.add(t.air(0.3, k => 3600 + 2600 * k, k => bell(k, 0.7) * 0.6, 1.4), 0, 1); t.grains(0.9, 26, () => t.strike(t.rnd(1900, 5400), GLASS.map(([r, g, s]) => [r, g * t.rnd(0.06, 0.25), s * t.rnd(0.3, 0.9)]), 0.4), 0.8, 1.7); t.add(t.strike(740, GLASS, 0.6), 0.02, 0.35); } },
  beam: { sec: 1.3, peak: 0.44, wet: 0.48, takes: 2, make: t => { for (const [n, p] of [[69, -0.4], [76, 0.4], [81, 0]]) t.add(rasp(t, () => note(n), 1.2, k => bell(k, 0.12) * 0.2, 0.25), 0, 1, p); t.add(t.air(1.1, k => 6400 - 3400 * k, k => bell(k, 0.12) * 0.5, 1.4), 0, 1); t.add(t.boom(160, 60, 0.5), 0, 0.4); } },
  tendril: { sec: 1.3, peak: 0.4, wet: 0.4, takes: 3, make: t => { t.add(t.air(1.2, k => 220 + 420 * Math.sin(k * 9) ** 2, k => bell(k, 0.45), 2.6), 0, 1, -0.3); t.add(rasp(t, k => 60 + 26 * Math.sin(k * 11), 1.2, k => bell(k, 0.5) * 0.35, 0.8), 0, 1, 0.3); } },
  barrier: { sec: 1.4, peak: 0.4, wet: 0.5, takes: 2, make: t => { [57, 64, 69, 76].forEach((n, i) => t.add(t.strike(note(n), GLASS.map(([r, g, s]) => [r, g * 0.4, s * 2.4]), 1.3), i * 0.025, 1, i * 0.4 - 0.6)); t.add(t.voice(note(57), 1.2, k => bell(k, 0.15) * 0.22, 0.4)); t.add(t.boom(170, 80, 0.3), 0, 0.4); } },
  quake: { sec: 1.9, peak: 0.62, wet: 0.35, takes: 2, make: t => { t.add(t.boom(80, 28, 1.7, 0.3), 0, 1.2); t.add(t.air(1.7, k => 190 - 70 * k, k => bell(k, 0.2) * (0.65 + 0.35 * Math.sin(k * 60)), 0.8), 0, 1.6); t.grains(1.5, 60, () => t.air(0.04, () => t.rnd(220, 1500), k => fall(k, 5) * t.rnd(0.1, 0.5), 1.1), 0.8, 1.2); } },
  // ---- Round 14: small table sounds
  tick: { sec: 0.16, peak: 0.16, wet: 0.08, takes: 5, make: t => { t.add(t.tick(t.rnd(1900, 2300), 0.06, 0.6)); t.add(t.strike(620, WOOD, 0.05), 0, 0.4); } },
  hover: { sec: 0.09, peak: 0.07, wet: 0.03, takes: 4, make: t => { t.add(paper(t, 0.07, t.rnd(4200, 5600)), 0, 0.8); } },
  phase: { sec: 0.4, peak: 0.13, wet: 0.3, takes: 2, make: t => { t.add(t.strike(note(74), GLASS.map(([r, g, s]) => [r, g * 0.5, s * 0.6]), 0.35), 0, 1); } },
  elimination: { sec: 2.9, peak: 0.7, wet: 0.55, make: t => { t.add(t.boom(150, 28, 2.1, 0.12), 0, 1.2); for (const [n, p] of [[38, -0.4], [41, 0.4], [44, 0], [50, 0.2]]) t.add(t.voice(note(n), 2.6, k => bell(k, 0.08) * 0.32, 0.9), 0, 1, p); t.grains(1.5, 40, () => t.strike(t.rnd(400, 2600), GLASS.map(([r, g, s]) => [r, g * t.rnd(0.04, 0.2), s]), 0.35), 0.8, 1.6); t.add(t.strike(note(45), BELL, 2.4), 0.25, 0.45); } },
  // ---- the page itself
  select: { sec: 0.14, peak: 0.17, wet: 0.08, takes: 3, make: t => { t.add(t.strike(t.rnd(760, 840), WOOD, 0.09), 0, 0.7); t.add(t.tick(t.rnd(1500, 1700), 0.08, 0.3), 0.025); } },
  inspect: { sec: 0.55, peak: 0.22, wet: 0.25, takes: 3, make: t => { t.add(paper(t, 0.2, 3000), 0, 0.7, -0.2); t.add(t.air(0.4, k => 700 + 1500 * bell(k), k => bell(k, 0.5) * 0.35, 1.6), 0.05, 1, 0.2); t.add(t.pluck(note(81), 0.4, 0.5), 0.12, 0.25); } },
  splash: { sec: 1.5, peak: 0.44, wet: 0.35, takes: 3, make: t => { t.add(t.air(1.3, k => 380 + 1500 * bell(k, 0.25), k => bell(k, 0.2) * (0.85 + 0.15 * Math.sin(k * 40)), 0.9), 0, 1, -0.2); t.add(t.boom(140, 60, 0.5), 0.05, 0.5); t.grains(1.2, 22, () => bubble(t, t.rnd(350, 1100)), 0.8, 1.2); } },
  // ---- the air of the places (SPOTS)
  bird: { sec: 0.9, peak: 0.16, wet: 0.4, takes: 4, make: t => { const f = t.rnd(2400, 3600); for (let i = 0; i < 4; i++) t.add(rasp(t, k => f * (1 + 0.22 * Math.sin(k * 7 + i)), 0.1, k => bell(k, 0.35) * 0.4, 0), i * t.rnd(0.13, 0.2)); } },
  gust: { sec: 3.2, peak: 0.2, wet: 0.3, takes: 2, make: t => { t.add(t.air(3.1, k => 380 + 700 * bell(k, 0.45), k => bell(k, 0.45), 1.8), 0, 1, -0.3); t.add(t.air(3, k => 900 + 900 * bell(k, 0.55), k => bell(k, 0.55) * 0.3, 2), 0.1, 1, 0.4); } },
  rustle: { sec: 0.9, peak: 0.13, wet: 0.2, takes: 3, make: t => { t.grains(0.75, 40, () => t.air(0.03, () => t.rnd(2400, 6000), k => fall(k, 4) * t.rnd(0.2, 0.7), 1), 0.6, 1); } },
  rumble: { sec: 2.8, peak: 0.3, wet: 0.3, takes: 2, make: t => { t.add(t.air(2.7, k => 90 + 50 * Math.sin(k * 8), k => bell(k, 0.35), 0.8), 0, 1.6); t.grains(2, 18, () => t.air(0.04, () => t.rnd(200, 900), k => fall(k, 5) * 0.2, 1), 0.7, 1); } },
  ember: { sec: 0.7, peak: 0.16, wet: 0.15, takes: 3, make: t => { t.grains(0.5, 12, () => t.air(0.014, () => t.rnd(1200, 4600), k => fall(k, 5) * t.rnd(0.3, 1), 1), 0.4, 1); } },
  crack: { sec: 0.8, peak: 0.24, wet: 0.5, takes: 3, make: t => { t.add(t.strike(t.rnd(420, 620), GLASS, 0.4, 0.0004), 0, 0.8); t.add(t.air(0.05, () => 2600, k => fall(k, 5), 0.8), 0, 0.8); t.add(t.strike(t.rnd(900, 1300), GLASS, 0.3, 0.0004), 0.09, 0.4, 0.4); } },
  chime: { sec: 1.8, peak: 0.14, wet: 0.7, takes: 4, make: t => { for (let i = 0; i < 3; i++) t.add(t.strike(note([81, 86, 88, 93][Math.floor(t.rnd(0, 4))]), BELL.map(([r, g, s]) => [r, g * 0.3, s * 0.7]), 1.3), i * t.rnd(0.12, 0.3), 1, t.rnd(-0.5, 0.5)); } },
  hum: { sec: 2.6, peak: 0.16, wet: 0.5, takes: 2, make: t => { for (const n of [45, 52]) t.add(t.voice(note(n), 2.5, k => bell(k, 0.5) * 0.4, 0.5)); } },
  whisper: { sec: 1.7, peak: 0.14, wet: 0.6, takes: 3, make: t => { for (let i = 0; i < 5; i++) t.add(t.air(t.rnd(0.16, 0.34), k => 1500 + 1400 * Math.sin(k * 5 + i), k => bell(k, 0.4) * t.rnd(0.4, 1), 3), i * 0.28, 1, t.rnd(-0.6, 0.6)); } },
  toll: { sec: 2.9, peak: 0.22, wet: 0.7, takes: 1, make: t => { t.add(t.strike(note(45), BELL.map(([r, g, s]) => [r, g, s * 1.1]), 2.7, 0.004)); } },
  drip: { sec: 0.5, peak: 0.15, wet: 0.6, takes: 4, make: t => { const f = t.rnd(800, 1300); t.add(bubble(t, f), 0, 1); t.add(bubble(t, f * 1.35), 0.15, 0.45); } },
  shore: { sec: 3.4, peak: 0.2, wet: 0.25, takes: 2, make: t => { t.add(t.air(3.3, k => 260 + 900 * bell(k, 0.4), k => bell(k, 0.4), 0.8), 0, 1, -0.2); t.add(t.air(1.8, k => 2600 - 1200 * k, k => bell(k, 0.3) * 0.3, 0.8), 1.2, 1, 0.3); } },
  // ---- the big moments
  land: { sec: 0.9, peak: 0.38, wet: 0.24, takes: 2, make: t => { SOUNDS.landCard.make(t); } },
  combo: { sec: 3.4, peak: 0.72, wet: 0.55, key: true, make: t => { t.add(t.air(1.5, k => 300 + 5200 * k * k, k => k * k * (k > 0.97 ? (1 - k) / 0.03 : 1), 1.4), 0, 0.8); [50, 57, 62, 66, 69, 74, 78, 81, 86].forEach((n, i) => t.add(t.pluck(note(n), 1.6, 0.9), i * 0.13, 0.4, Math.sin(i * 1.4) * 0.7)); t.add(t.boom(200, 32, 1.8, 0.09), 1.42, 1.2); [50, 57, 62, 66, 74].forEach((n, i) => t.add(t.voice(note(n), 1.9, k => bell(k, 0.08) * 0.24, 0.9), 1.42, 1, i * 0.35 - 0.7)); t.add(t.strike(note(86), BELL.map(([r, g, s]) => [r, g * 0.4, s]), 1.9), 1.42, 1); } },
  win: { sec: 4, peak: 0.72, wet: 0.5, key: true, make: t => { const horn = (n, at, sec, g = 1) => { for (const p of [-0.35, 0.35]) t.add(t.voice(note(n) * (1 + p * 0.006), sec, k => Math.min(1, k * 14) * (1 - k) ** 0.6 * 0.3 * g, 1.3), at, 1, p); }; horn(62, 0, 0.3); horn(62, 0.32, 0.16); horn(62, 0.5, 0.16); horn(69, 0.68, 0.6); horn(66, 1.3, 0.3); for (const n of [50, 57, 62, 66, 69, 74]) horn(n, 1.62, 2.2, 0.8); for (const at of [0, 0.68, 1.62]) t.add(t.boom(140, 56, 0.9, 0.05), at, 0.9); t.add(t.strike(note(86), BELL.map(([r, g, s]) => [r, g * 0.4, s]), 2.2), 1.62, 0.8); t.add(t.air(1.8, () => 7000, k => fall(k, 3) * 0.5, 0.7), 1.62); } },
  loss: { sec: 3, peak: 0.55, wet: 0.55, key: true, make: t => { [[57, 0], [56, 0.42], [53, 0.84], [50, 1.26]].forEach(([n, at]) => { t.add(t.voice(note(n), 1.6, k => bell(k, 0.1) * 0.35, 0.8), at, 1, -0.2); t.add(t.voice(note(n - 12), 1.6, k => bell(k, 0.1) * 0.35, 0.5), at, 1, 0.2); }); t.add(t.boom(90, 30, 1.6, 0.15), 1.26, 1); } },
  firework: { sec: 1.9, peak: 0.5, wet: 0.5, takes: 4, make: t => { t.add(t.boom(150, 40, 0.8, 0.05), 0, 1); t.add(t.air(0.5, k => 1900 * (1 - 0.6 * k), k => fall(k, 5), 0.6), 0, 0.9); t.grains(1.4, 90, () => t.air(0.01, () => t.rnd(2500, 7000), k => fall(k, 4) * t.rnd(0.15, 0.7), 1), 1, 1); } },
  // ---- cues
  yourTurn: { sec: 2.3, peak: 0.42, wet: 0.5, key: true, make: t => { t.add(t.strike(note(69), BELL.map(([r, g, s]) => [r, g * 0.6, s]), 2), 0, 0.8, -0.25); t.add(t.strike(note(76), BELL.map(([r, g, s]) => [r, g * 0.6, s]), 2), 0.16, 0.8, 0.25); t.add(t.voice(note(57), 1.8, k => bell(k, 0.2) * 0.14, 0.4)); } },
  priority: { sec: 0.8, peak: 0.3, wet: 0.35, key: true, make: t => { t.add(t.pluck(note(81), 0.6, 0.8), 0, 0.8, -0.2); t.add(t.pluck(note(86), 0.7, 0.8), 0.09, 0.8, 0.2); } },
  lowTime: { sec: 0.75, peak: 0.42, wet: 0.12, key: true, make: t => { for (let i = 0; i < 3; i++) { t.add(t.strike(1650, WOOD, 0.12), i * 0.2, 1); t.add(t.strike(note(83), GLASS, 0.2), i * 0.2, 0.4); } } },
  politics: { sec: 0.9, peak: 0.3, wet: 0.3, make: t => { t.add(t.pluck(note(69), 0.7, 0.5), 0, 0.8, -0.2); t.add(t.pluck(note(73), 0.7, 0.5), 0.1, 0.8, 0.2); } },
  click: { sec: 0.07, peak: 0.16, wet: 0.02, takes: 3, key: true, make: t => { t.add(t.strike(t.rnd(900, 1050), WOOD, 0.06), 0, 0.8); t.add(t.air(0.012, () => 3200, k => fall(k, 4), 1), 0, 0.7); } },
  dice: { sec: 1.3, peak: 0.46, wet: 0.16, takes: 4, make: t => { let at = 0, gap = 0.17, g = 1; while (at < 1.05) { t.add(t.strike(t.rnd(1050, 1700), WOOD.map(([r, a, s]) => [r, a, s * 0.7]), 0.08, 0.0004), at, g, t.rnd(-0.4, 0.4)); t.add(t.strike(t.rnd(190, 240), WOOD, 0.12), at, g * 0.6); at += gap * t.rnd(0.75, 1.2); gap *= 0.8; g *= 0.82; if (gap < 0.018) break; } } },
};
/** One take of a sound, as two channels of samples. @param {string} name */
export function render(name, rate = 44100, take = 0) {
  const s = SOUNDS[name], t = new Take(s.sec, rate, take * 101 + name.length * 13 + name.charCodeAt(0));
  s.make(t);
  return t.done(s.peak);
}
/** The hall's answer to a clap: a few early echoes, then a tail whose high tones fade first. */
export function hall(rate, sec = 2.6) {
  const n = Math.floor(rate * sec), out = [new Float32Array(n), new Float32Array(n)];
  out.forEach((d, c) => {
    const r = dice(91 + c * 7); let lo = 0;
    for (let i = 0; i < n; i++) { const k = i / n, cut = 0.62 * (1 - k) ** 2 + 0.04; lo += ((r() * 2 - 1) - lo) * cut; d[i] = lo * Math.exp(-k * 6.2) * Math.min(1, i / (rate * 0.02)) * 0.55; }
    for (let i = 0; i < 9; i++) { const at = Math.floor(rate * (0.011 + 0.011 * i * (1 + r() * 0.7))); if (at < n) d[at] += (r() < 0.5 ? -1 : 1) * 0.5 * 0.78 ** i; }
  });
  return out;
}
/** What each battlefield adds to its loop (arenas3.js): wind in leaves, a crater's rumble, bubbles, drips. */
const AIRS = {
  forest: t => { t.add(slow(t, 3200, 900, 2), 0, 0.1, -0.3); t.add(slow(t, 2400, 700, 3), 0, 0.1, 0.4); for (let i = 0; i < 9; i++) { const f = t.rnd(2300, 4300), at = t.rnd(0.3, 11), p = t.rnd(-0.9, 0.9); for (let j = 0; j < 3; j++) t.add(rasp(t, k => f * (1 + 0.18 * Math.sin(k * 9 + j)), 0.07, k => bell(k, 0.4) * 0.03, 0), at + j * 0.12, 1, p); } },
  volcano: t => { t.add(slow(t, 130, 50, 2), 0, 1.1); t.add(slow(t, 420, 160, 5), 0, 0.2, 0.4); for (let i = 0; i < 90; i++) t.add(t.air(0.014, () => t.rnd(900, 4200), k => fall(k, 5) * t.rnd(0.03, 0.16), 1), t.rnd(0.1, 11.8), 1, t.rnd(-0.9, 0.9)); },
  ice: t => { t.add(slow(t, 900, 480, 3, 3), 0, 0.34, -0.4); t.add(slow(t, 1500, 700, 2, 3), 0, 0.22, 0.4); for (let i = 0; i < 10; i++) t.add(t.strike(t.rnd(2400, 5200), GLASS.map(([r, g, s]) => [r, g * 0.03, s]), 0.4), t.rnd(0.2, 11), 1, t.rnd(-0.9, 0.9)); },
  arcane: t => { for (const [n, p] of [[38, 0], [45, -0.5], [50, 0.5]]) t.add(t.voice(note(n), 12, k => 0.05 * (1 + 0.5 * Math.sin(k * TAU * 2 + n)), 0.5), 0, 1, p); for (let i = 0; i < 14; i++) t.add(t.strike(note([74, 81, 86, 88][i % 4]), BELL.map(([r, g, s]) => [r, g * 0.018, s * 0.5]), 0.9), t.rnd(0.2, 10.5), 1, t.rnd(-0.9, 0.9)); },
  dark: t => { for (const [n, p] of [[33, 0], [34, -0.5], [40, 0.5]]) t.add(t.voice(note(n), 12, k => 0.07 * (1 + 0.6 * Math.sin(k * TAU * 2 + n)), 0.9), 0, 1, p); for (let i = 0; i < 7; i++) t.add(t.air(1.2, k => 1700 + 900 * Math.sin(k * 20), k => bell(k, 0.5) * 0.035, 3), t.rnd(0.2, 10), 1, t.rnd(-0.9, 0.9)); },
  celestial: t => { for (const [n, p] of [[50, 0], [57, -0.6], [62, 0.6], [66, 0.2]]) t.add(t.voice(note(n), 12, k => 0.032 * (1 + 0.6 * Math.sin(k * TAU * 2 + n)), 0.25), 0, 1, p); t.add(slow(t, 2100, 600, 2), 0, 0.05); },
  sea: t => { t.add(slow(t, 240, 110, 3), 0, 0.7); t.add(slow(t, 520, 260, 2), 0, 0.22, 0.4); for (let i = 0; i < 34; i++) t.add(bubble(t, t.rnd(300, 900)), t.rnd(0.1, 11.6), 0.14, t.rnd(-0.9, 0.9)); },
  '~rain': t => { t.add(slow(t, 5200, 700, 2, 0.7), 0, 0.3, -0.4); t.add(slow(t, 3600, 600, 3, 0.7), 0, 0.3, 0.4); for (let i = 0; i < 260; i++) t.add(t.air(0.012, () => t.rnd(1800, 5200), k => fall(k, 5) * t.rnd(0.03, 0.14), 1.2), t.rnd(0.05, 11.8), 1, t.rnd(-0.9, 0.9)); },
  '~storm': t => { AIRS['~rain'](t); t.add(slow(t, 420, 260, 3, 2.4), 0, 0.5); t.add(t.air(4, k => 110 - 40 * k, k => bell(k, 0.15), 0.8), 3, 1.1, -0.5); },
  '~wind': t => { t.add(slow(t, 560, 330, 2, 2.6), 0, 0.6, -0.4); t.add(slow(t, 980, 480, 3, 2.8), 0, 0.34, 0.4); },
  ruins: t => { t.add(slow(t, 520, 240, 2, 2), 0, 0.36, -0.3); t.add(slow(t, 1100, 420, 3, 2), 0, 0.12, 0.4); for (let i = 0; i < 6; i++) { const at = t.rnd(0.3, 11), p = t.rnd(-0.9, 0.9); t.add(bubble(t, 900), at, 0.12, p); t.add(bubble(t, 1250), at + 0.16, 0.07, p); } },
};
/** Twelve seconds of the hall itself, to loop: a low room tone, wind far off, candles crackling now and then, and what the battlefield adds. @param {number} rate @param {string} [arena] */
export function roomTone(rate, arena = '') {
  const t = new Take(12, rate, 5), n = t.n;
  for (const [d, c] of /** @type {[Float32Array, number][]} */ ([[t.L, 0], [t.R, 1]])) { let a = 0, b = 0; for (let i = 0; i < n; i++) { const k = i / n * TAU; a += ((t.r() * 2 - 1) - a) * 0.018; b += (a - b) * 0.05; d[i] = b * (2.2 + 0.9 * Math.sin(k * 2 + c) + 0.5 * Math.sin(k * 5 + c * 2)); } }
  for (let i = 0; i < 70; i++) t.add(t.air(0.012, () => t.rnd(1500, 5200), k => fall(k, 5) * t.rnd(0.02, 0.1), 1), t.rnd(0.2, 11.7), 1, t.r() < 0.5 ? t.rnd(-0.9, -0.5) : t.rnd(0.5, 0.9));
  AIRS[arena]?.(t);
  for (const d of [t.L, t.R]) for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i]);
  // (the end is folded over the start, so the loop has no seam)
  const f = Math.floor(rate * 0.5), m = n - f, l = t.L.slice(0, m), r = t.R.slice(0, m);
  for (let i = 0; i < f; i++) { const k = i / f; l[i] = l[i] * Math.sqrt(k) + t.L[m + i] * Math.sqrt(1 - k); r[i] = r[i] * Math.sqrt(k) + t.R[m + i] * Math.sqrt(1 - k); }
  return { l, r, rate };
}

/** Small sounds of each place, one now and then, from anywhere around the table. */
export const SPOTS = {
  forest: [['bird', 1], ['gust', 0.6], ['rustle', 0.8]], volcano: [['rumble', 1], ['ember', 1]], ice: [['gust', 1], ['crack', 0.7]], arcane: [['chime', 1], ['hum', 0.6]],
  dark: [['whisper', 0.8], ['gust', 0.7], ['toll', 0.4]], celestial: [['chime', 1], ['toll', 0.3]], sea: [['drip', 1], ['shore', 0.9]], ruins: [['drip', 1], ['gust', 0.8], ['rumble', 0.5]], hall: [['ember', 0.8], ['gust', 0.4]],
};
/** The weather some places have (a setting): rain with thunder far off, wind, or falling ash. */
export const WEATHER = { forest: 'rain', sea: 'rain', ruins: 'rain', dark: 'storm', ice: 'wind', volcano: 'wind' };
/** How much a sound matters when too many play at once: key cues first, then the louder. @param {string} name @param {number} [vol] */
export const weight = (name, vol = 1) => (SOUNDS[name].key ? 10 : 0) + SOUNDS[name].peak * vol;
/** What evens out the loops of the places: under the music (about -34 dB), whichever it is. @param {Float32Array} d */
export const level = d => { let s = 0; for (let i = 0; i < d.length; i += 7) s += d[i] * d[i]; return Math.min(2, 0.02 / Math.max(1e-4, Math.sqrt(s / (d.length / 7)))); };
const VOICES = 24, KEEP = 40e6; // voices at once; bytes of made sounds kept

export const Sfx = {
  /** @type {AudioContext | null} */ ctx: null,
  /** @type {any} */ bus: null,
  /** made sounds, the one used longest ago first @type {Map<string, AudioBuffer>} */ takes: new Map(), size: 0,
  /** @type {Record<string, number>} */ last: {},
  /** what is sounding now @type {{ name: string, w: number, at: number, src: AudioBufferSourceNode, g: GainNode, amb: boolean }[]} */ voices: [],
  get playing() { return this.voices.length; },
  /** how many were played, left out, and cut short for a greater one */ count: { played: 0, dropped: 0, stolen: 0 },
  /** set by Sound (ui.js): the switch, and whether only the key cues play */
  enabled: false, simple: false, pitch: 1, weather: false,
  /** recordings over the made sounds (recorded3.js) */ real: true,
  /** captions (captions3.js): told of every sound, also with the sound off @type {((name: string, o: any) => void) | null} */ heard: null,
  /** @type {any} */ tone: null, /** @type {any} */ sky: null,
  get volume() { return Mixer.level.fx; },
  start() {
    if (this.ctx) { Mixer.start(); return this.ctx; }
    const ctx = Mixer.start(), wet = ctx.createGain(), verb = ctx.createConvolver();
    const ir = hall(ctx.sampleRate), b = ctx.createBuffer(2, ir[0].length, ctx.sampleRate); b.getChannelData(0).set(ir[0]); b.getChannelData(1).set(ir[1]);
    verb.buffer = b; wet.gain.value = 0.8; wet.connect(verb).connect(Mixer.bus.fx);
    this.ctx = ctx; this.bus = { out: Mixer.bus.fx, wet }; this.warm();
    return ctx;
  },
  // ---- sounds are worked out on another core; if there is none, here
  /** @type {Worker | null | undefined} */ hand: undefined, /** @type {Map<number, (s: any) => void>} */ asked: new Map(), asks: 0,
  /** @param {any} job @param {() => any} here @returns {Promise<{ l: Float32Array, r: Float32Array, rate: number }>} */
  make(job, here) {
    if (this.hand === undefined) {
      try {
        this.hand = new Worker(new URL('./soundworker3.js', import.meta.url), { type: 'module' });
        this.hand.onmessage = ({ data }) => { const f = this.asked.get(data.id); this.asked.delete(data.id); f?.(data); };
        this.hand.onerror = () => { this.hand = null; const all = [...this.asked.values()]; this.asked.clear(); for (const f of all) f({ failed: true }); };
      } catch { this.hand = null; }
    }
    const hand = this.hand; if (!hand) return Promise.resolve().then(here);
    return new Promise(done => { const id = ++this.asks; this.asked.set(id, s => done(s.failed ? here() : s)); hand.postMessage({ ...job, id }); });
  },
  /** One take, ready to play: made, with its recording over it. @param {string} name @param {number} take @param {number} rate */
  async take(name, take, rate) {
    const real = this.real, s = await this.make({ name, take, rate }, () => render(name, rate, take));
    const out = real && RECORDED[name] ? await recorded(/** @type {AudioContext} */ (this.ctx), name, take, s, SOUNDS[name].peak) : s;
    return this.real === real ? out : this.take(name, take, rate);
  },
  /** Recordings on or off: the takes that have one are made again. @param {boolean} on */
  setReal(on) {
    if (this.real === on) return; this.real = on; if (!this.ctx) return;
    for (const k of Object.keys(RECORDED)) for (let i = 0; i < (SOUNDS[k].takes || 1); i++) { const b = this.takes.get(k + i); if (b) { this.takes.delete(k + i); this.size -= b.length * 8; } }
    this.warm();
  },
  hold(s) { const ctx = /** @type {AudioContext} */ (this.ctx), b = ctx.createBuffer(2, s.l.length, s.rate); b.getChannelData(0).set(s.l); b.getChannelData(1).set(s.r); return b; },
  /** @param {string} key @param {any} s */
  keep(key, s) {
    if (this.takes.has(key)) return; const b = this.hold(s); this.takes.set(key, b); this.size += b.length * 8;
    for (const [k, x] of this.takes) { if (this.size <= KEEP) break; if (k === key) continue; this.takes.delete(k); this.size -= x.length * 8; }
  },
  /** Works the sounds out ahead of time, one after another: the first take of each, then more while there is room. */
  async warm() {
    const jobs = Object.keys(SOUNDS).flatMap(k => Array.from({ length: SOUNDS[k].takes || 1 }, (_, i) => /** @type {[string, number]} */ ([k, i]))).sort((a, b) => a[1] - b[1]);
    const rate = /** @type {AudioContext} */ (this.ctx).sampleRate;
    for (const [name, take] of jobs) {
      while (!this.enabled) await new Promise(r => setTimeout(r, 2000));
      if (this.takes.has(name + take)) continue; if (this.size > KEEP * 0.9) return;
      this.keep(name + take, await this.take(name, take, rate));
      if (!this.hand) await new Promise(r => setTimeout(r, 60));
    }
  },
  /** One take of a sound that is ready, or null while it is being made (then the next time will have it). @param {string} name */
  ready(name) {
    const n = SOUNDS[name].takes || 1, have = []; for (let i = 0; i < n; i++) if (this.takes.has(name + i)) have.push(name + i);
    if (!have.length) return null;
    const key = have[Math.floor(Math.random() * have.length)], b = /** @type {AudioBuffer} */ (this.takes.get(key)); this.takes.delete(key); this.takes.set(key, b); return b;
  },
  /**
   * Plays a sound. pan is left to right (-1 to 1), far how far away it is (0 here, 1 across the table: softer, duller,
   * more of the hall), vol and rate change it, amb puts it with the place's air.
   * @param {string} name @param {{ pan?: number, vol?: number, rate?: number, far?: number, amb?: boolean }} [o]
   */
  play(name, o = {}) {
    if (!o.amb) this.heard?.(name, o);
    const s = SOUNDS[name], amb = !!o.amb;
    if (!s || !this.enabled || Mixer.level.master <= 0 || Mixer.level[amb ? 'amb' : 'fx'] <= 0 || (this.simple && !s.key)) return;
    const now = performance.now();
    // (the same sound no more than about twelve times a second)
    if (now - (this.last[name] || 0) < (s.key ? 40 : 80)) { this.count.dropped++; return; }
    this.last[name] = now;
    try {
      const ctx = this.start(), b = this.ready(name);
      if (b) this.sound(name, b, o, now);
      else this.take(name, 0, ctx.sampleRate).then(x => { this.keep(name + 0, x); const y = this.ready(name); if (y && this.enabled && performance.now() - now < 250) this.sound(name, y, o, now); }).catch(() => {});
    } catch { /* audio unavailable */ }
  },
  sound(name, buffer, o, now) {
    const s = SOUNDS[name], w = weight(name, o.vol ?? 1), far = Math.max(0, Math.min(1, o.far || 0));
    if (this.voices.length >= VOICES) {
      // the least of those playing makes way, unless this one is less still
      let low = this.voices[0]; for (const v of this.voices) if (v.w < low.w || (v.w === low.w && v.at < low.at)) low = v;
      if (low.w > w) { this.count.dropped++; return; }
      this.count.stolen++; this.voices.splice(this.voices.indexOf(low), 1);
      const t = /** @type {AudioContext} */ (this.ctx).currentTime; low.g.gain.setTargetAtTime(0, t, 0.02); low.src.stop(t + 0.1);
    }
    const ctx = /** @type {AudioContext} */ (this.ctx), src = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(), wet = ctx.createGain(), nodes = [src, g, p, wet];
    src.buffer = buffer; src.playbackRate.value = (o.rate || 1) * (s.key ? this.pitch : 0.96 + Math.random() * 0.08);
    g.gain.value = loudness(s.peak, o.vol ?? 1, Mixer.soft) * (1 - 0.35 * far); p.pan.value = Math.max(-1, Math.min(1, o.pan || 0)); wet.gain.value = Math.min(1, s.wet * (1 + far));
    if (far > 0.05) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 15000 - 10500 * far; f.Q.value = 0.4; src.connect(f).connect(g); nodes.push(f); } else src.connect(g);
    g.connect(p); p.connect(o.amb ? Mixer.bus.amb : this.bus.out); p.connect(wet); if (!o.amb) wet.connect(this.bus.wet);
    const v = { name, w, at: now, src, g, amb: !!o.amb }; this.voices.push(v); this.count.played++;
    src.onended = () => { const i = this.voices.indexOf(v); if (i >= 0) this.voices.splice(i, 1); for (const x of nodes) x.disconnect(); };
    src.start(); if (s.key && s.sec > 2) Mixer.duck(s.sec * 0.7);
  },
  /** The battlefield the hall stands in (table3d.js): its own air fades over. @param {string} arena */
  place(arena) { if (arena === this.arena) return; this.arena = arena; if (!this.tone) return; this.room(false); this.room(true); },
  arena: '', /** @type {any} */ spotTimer: 0,
  /** @param {any} x */
  hush(x) { if (!x) return; const t = /** @type {AudioContext} */ (this.ctx).currentTime; x.stopped = true; try { x.g.gain.setTargetAtTime(0, t, 0.6); x.src?.stop(t + 3); } catch { /* already stopped */ } },
  /** The place's own sound under everything, on or off. @param {boolean} on */
  room(on) {
    try {
      if (!on) { this.hush(this.tone); this.hush(this.sky); this.tone = this.sky = null; clearTimeout(this.spotTimer); return; }
      if (this.tone || typeof AudioContext === 'undefined') return;
      this.tone = this.loop(this.arena, 1); this.setWeather(this.weather); this.spot();
    } catch { /* audio unavailable */ }
  },
  /** A twelve-second loop of a place or its weather, faded in when it is made. @param {string} arena @param {number} vol */
  loop(arena, vol) {
    const ctx = this.start(), g = ctx.createGain(), x = { src: /** @type {AudioBufferSourceNode | null} */ (null), g, stopped: false }; g.gain.value = 0; g.connect(Mixer.bus.amb);
    this.make({ arena, rate: ctx.sampleRate }, () => roomTone(ctx.sampleRate, arena)).then(s => { if (x.stopped) return; const src = x.src = ctx.createBufferSource(); src.buffer = this.hold(s); src.loop = true; const even = level(s.l); src.connect(g); src.onended = () => { src.disconnect(); g.disconnect(); }; src.start(); g.gain.setTargetAtTime(vol * even, ctx.currentTime, 0.9); }).catch(() => {});
    return x;
  },
  setWeather(on) { this.weather = !!on; this.hush(this.sky); this.sky = null; const w = WEATHER[this.arena]; if (on && w && this.tone) this.sky = this.loop('~' + w, 0.8); },
  /** A small sound of the place, every quarter of a minute or so. */
  spot() {
    clearTimeout(this.spotTimer);
    this.spotTimer = setTimeout(() => {
      if (!this.tone) return; const list = SPOTS[this.arena] || SPOTS.hall, storm = this.sky && WEATHER[this.arena] !== 'wind' && Math.random() < 0.3;
      if (!document.hidden) { const [n, vol] = storm ? ['thunder', 0.3] : list[Math.floor(Math.random() * list.length)]; this.play(n, { vol, pan: Math.random() * 1.8 - 0.9, far: 0.5 + Math.random() * 0.5, amb: true }); }
      this.spot();
    }, 9000 + Math.random() * 16000);
  },
};
