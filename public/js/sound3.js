// The table's sounds (1.111.0), made here from simple physics rather than recordings: struck metal, glass and wood as
// sets of ringing tones, plucked strings, paper and air as shaped noise, sub-bass for weight. Each sound is worked out
// once in stereo (a few takes of each, so nothing repeats exactly), then played through a hall reverb and a limiter,
// placed left or right where it happens on the table. render() is plain maths, so tests/three.mjs can check every one.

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
const paper = (t, sec, hi = 4200) => t.air(sec, k => hi * (1 - 0.45 * k), k => fall(k, 5) + 0.35 * bell(k, 0.7), 0.9);

/**
 * Every sound: how long, how loud (0 to 1), how much hall, how many takes, and how it is made.
 * @type {Record<string, { sec: number, peak: number, wet: number, takes?: number, key?: boolean, make: (t: Take) => any }>}
 */
export const SOUNDS = {
  // ---- cards
  whoosh: { sec: 0.42, peak: 0.24, wet: 0.12, takes: 4, make: t => { const f = t.rnd(700, 1000); t.add(t.air(0.4, k => f * (0.7 + 1.5 * bell(k)), k => bell(k, 0.45), 1.6), 0, 1, -0.25); t.add(t.air(0.38, k => f * 2.6 * (0.7 + bell(k)), k => bell(k, 0.5) * 0.4, 1.2), 0.02, 1, 0.3); } },
  whooshBig: { sec: 1.1, peak: 0.42, wet: 0.35, takes: 2, make: t => { t.add(t.air(1, k => 160 + 900 * bell(k, 0.7), k => bell(k, 0.7), 1.3), 0, 1, -0.3); t.add(t.air(1, k => 500 + 2600 * bell(k, 0.72), k => bell(k, 0.72) * 0.5, 1), 0.04, 1, 0.3); t.add(t.voice(note(38), 1, k => bell(k, 0.7) * 0.6, 0.5)); } },
  draw: { sec: 0.26, peak: 0.27, wet: 0.08, takes: 5, make: t => { t.add(paper(t, 0.16, t.rnd(3600, 5000)), 0, 0.8, -0.15); t.add(t.air(0.05, () => 1500, k => fall(k, 6), 1.5), 0.13, 1.2, 0.15); } },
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
/** Twelve seconds of the hall itself, to loop: a low room tone, wind far off, candles crackling now and then. */
export function roomTone(rate) {
  const t = new Take(12, rate, 5), n = t.n;
  for (const [d, c] of /** @type {[Float32Array, number][]} */ ([[t.L, 0], [t.R, 1]])) { let a = 0, b = 0; for (let i = 0; i < n; i++) { const k = i / n * TAU; a += ((t.r() * 2 - 1) - a) * 0.018; b += (a - b) * 0.05; d[i] = b * (2.2 + 0.9 * Math.sin(k * 2 + c) + 0.5 * Math.sin(k * 5 + c * 2)); } }
  for (let i = 0; i < 70; i++) t.add(t.air(0.012, () => t.rnd(1500, 5200), k => fall(k, 5) * t.rnd(0.02, 0.1), 1), t.rnd(0.2, 11.7), 1, t.r() < 0.5 ? t.rnd(-0.9, -0.5) : t.rnd(0.5, 0.9));
  // (the end is folded over the start, so the loop has no seam)
  const f = Math.floor(rate * 0.5), m = n - f, l = t.L.slice(0, m), r = t.R.slice(0, m);
  for (let i = 0; i < f; i++) { const k = i / f; l[i] = l[i] * Math.sqrt(k) + t.L[m + i] * Math.sqrt(1 - k); r[i] = r[i] * Math.sqrt(k) + t.R[m + i] * Math.sqrt(1 - k); }
  return { l, r, rate };
}

export const Sfx = {
  /** @type {AudioContext | null} */ ctx: null,
  /** @type {any} */ bus: null,
  /** @type {Map<string, AudioBuffer>} */ takes: new Map(),
  /** @type {Record<string, number>} */ last: {},
  playing: 0,
  /** set by Sound (ui.js): the switch, the volume (0 to 1), and whether only the key cues play */
  enabled: false, volume: 1, simple: false, pitch: 1,
  /** @type {any} */ tone: null,
  start() {
    if (this.ctx) return this.ctx;
    const ctx = this.ctx = new AudioContext(), out = ctx.createGain(), wet = ctx.createGain(), verb = ctx.createConvolver(), lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = 0.002; lim.release.value = 0.18;
    const ir = hall(ctx.sampleRate), b = ctx.createBuffer(2, ir[0].length, ctx.sampleRate); b.getChannelData(0).set(ir[0]); b.getChannelData(1).set(ir[1]);
    verb.buffer = b; wet.gain.value = 0.8; wet.connect(verb).connect(out); out.connect(lim).connect(ctx.destination);
    this.bus = { out, wet };
    this.warm();
    return ctx;
  },
  /** Works the sounds out ahead of time, one whenever the page is idle, so the first of each isn't late. */
  warm() {
    const jobs = Object.keys(SOUNDS).flatMap(k => Array.from({ length: SOUNDS[k].takes || 1 }, (_, i) => /** @type {[string, number]} */ ([k, i]))).sort((a, b) => a[1] - b[1]);
    const idle = window.requestIdleCallback || (f => setTimeout(f, 60));
    const next = () => { const j = jobs.shift(); if (!j) return; if (this.enabled) this.buffer(j[0], j[1]); else jobs.push(j); if (this.enabled) idle(next); else setTimeout(next, 4000); };
    idle(next);
  },
  buffer(name, take) {
    const key = `${name}${take}`; let b = this.takes.get(key);
    if (!b) { const ctx = /** @type {AudioContext} */ (this.ctx), s = render(name, ctx.sampleRate, take); b = ctx.createBuffer(2, s.l.length, s.rate); b.getChannelData(0).set(s.l); b.getChannelData(1).set(s.r); this.takes.set(key, b); }
    return b;
  },
  /** @param {string} name @param {{ pan?: number, vol?: number, rate?: number }} [o] */
  play(name, o = {}) {
    const s = SOUNDS[name];
    if (!s || !this.enabled || this.volume <= 0 || (this.simple && !s.key)) return;
    const now = performance.now();
    // (the same sound no more than about twelve times a second, and never a wall of them)
    if (now - (this.last[name] || 0) < (s.key ? 40 : 80) || this.playing > 22) return;
    this.last[name] = now;
    try {
      const ctx = this.start(); if (ctx.state === 'suspended') ctx.resume();
      const n = s.takes || 1, src = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(), w = ctx.createGain();
      src.buffer = this.buffer(name, Math.floor(Math.random() * n));
      src.playbackRate.value = (o.rate || 1) * (s.key ? this.pitch : 0.96 + Math.random() * 0.08);
      g.gain.value = (o.vol ?? 1) * this.volume; p.pan.value = Math.max(-1, Math.min(1, o.pan || 0)); w.gain.value = s.wet;
      src.connect(g).connect(p); p.connect(this.bus.out); p.connect(w).connect(this.bus.wet);
      this.playing++; src.onended = () => { this.playing--; p.disconnect(); w.disconnect(); };
      src.start();
    } catch { /* audio unavailable */ }
  },
  /** The hall's own sound under everything, on or off. @param {boolean} on */
  room(on) {
    try {
      if (!on) { this.tone?.src.stop(); this.tone = null; return; }
      if (this.tone || typeof AudioContext === 'undefined') return;
      const ctx = this.start(), t = roomTone(ctx.sampleRate), b = ctx.createBuffer(2, t.l.length, t.rate), src = ctx.createBufferSource(), g = ctx.createGain();
      b.getChannelData(0).set(t.l); b.getChannelData(1).set(t.r);
      src.buffer = b; src.loop = true; g.gain.value = 0.5 * this.volume; src.connect(g).connect(this.bus.out); src.start(); this.tone = { src, g };
    } catch { /* audio unavailable */ }
  },
  setVolume(v) { this.volume = v; if (this.tone) this.tone.g.gain.value = 0.5 * v; },
};
