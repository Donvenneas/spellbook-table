// Recorded cards, chips and dice (1.126.0, FX-ROADMAP items 3777 to 3782). The recordings are Kenney's Casino Audio, CC0
// (public/assets/register.json). Each lies over the sound sound3.js makes, starts the moment it is heard (the silence before it
// is cut), and is as loud as the made one, so nothing else in the mix changes. A file that is missing, or a browser that can't
// read it, leaves the made sound as it was.

/** One recording in a take: file, seconds from the start of the sound, how loud, and which part of the file (from second, seconds). @typedef {[file: string, at?: number, gain?: number, from?: number, len?: number]} Part */
/** @type {Record<number, Part[]>} */ const SLAP = { 1: [['card-place-1', 0, 1, 0.135]], 2: [['card-place-2', 0, 1, 0.175]], 3: [['card-place-3', 0, 1, 0.43]], 4: [['card-place-4', 0, 1, 0.31]] };
/** made: how much of the made sound stays under it. @type {Record<string, { made: number, takes: Part[][] }>} */
export const RECORDED = {
  draw: { made: 0, takes: [0, 0, 0, 0, 0, 0, 0.24, 0.16].map((from, i) => [[`card-slide-${i + 1}`, 0, 1, from]]) },
  // (a card is heard as it touches the table: the rustle before the slap is left out)
  thud: { made: 0.45, takes: [SLAP[1], SLAP[2], SLAP[3], SLAP[4]] },
  landCard: { made: 0.7, takes: [SLAP[3], SLAP[1], SLAP[4]] },
  flip: { made: 0.15, takes: [[['cards-pack-take-out-1']], [['card-shove-1']], [['cards-pack-take-out-2']]] },
  discard: { made: 0.1, takes: [[['card-shove-2']], [['card-shove-3']], [['card-shove-4']]] },
  shuffle: { made: 0.35, takes: [[['card-shuffle', 0, 1, 0, 1.35]], [['card-shuffle', 0, 1, 1.4, 1.35]]] },
  tick: { made: 0, takes: [[['chip-lay-1']], [['chip-lay-2']], [['chips-stack-1']], [['chips-stack-4']], [['chips-stack-6']]] },
  dice: { made: 0.3, takes: [1, 2, 3, 4].map(n => [[`die-throw-${n}`]]) },
};
export const files = () => [...new Set(Object.values(RECORDED).flatMap(r => r.takes.flat().map(p => p[0])))];

/** @typedef {{ l: Float32Array, r: Float32Array, rate: number }} Pcm */
/** The loudest thirtieth of a second, as the ear would weigh it. @param {Pcm} s */
export function loudest(s) {
  const w = Math.max(1, Math.floor(s.rate / 30)), n = s.l.length; let sum = 0, top = 0;
  for (let i = 0; i < n; i++) { sum += s.l[i] ** 2 + s.r[i] ** 2; if (i >= w) sum -= s.l[i - w] ** 2 + s.r[i - w] ** 2; if (sum > top) top = sum; }
  return Math.sqrt(top / 2 / w);
}
/** Where a recording is first heard: the first sample over a thirtieth of its loudest. @param {Pcm} s @param {number} [a] @param {number} [b] */
export function onset(s, a = 0, b = s.l.length) {
  let m = 0; for (let i = a; i < b; i++) m = Math.max(m, Math.abs(s.l[i]), Math.abs(s.r[i]));
  for (let i = a; i < b; i++) if (Math.abs(s.l[i]) > m / 30 || Math.abs(s.r[i]) > m / 30) return i;
  return a;
}
/**
 * A made take with its recordings laid over it: as long and as loud as the made one, and never above its peak.
 * @param {Pcm} made @param {{ pcm: Pcm, at: number, gain: number, from: number, len: number }[]} parts @param {number} under @param {number} peak @returns {Pcm}
 */
export function blend(made, parts, under, peak) {
  const n = made.l.length, rate = made.rate, l = new Float32Array(n), r = new Float32Array(n), want = loudest(made);
  for (const { pcm, at, gain, from, len } of parts) {
    const o = Math.floor(at * rate), a = Math.min(pcm.l.length, Math.floor(from * rate)), s = Math.max(a, onset(pcm, a, len ? Math.min(pcm.l.length, a + Math.ceil(len * rate)) : pcm.l.length) - Math.floor(rate * 0.002));
    // (only what fits counts for its loudness)
    const b = Math.min(pcm.l.length, s + n - o);
    const m = loudest({ l: pcm.l.subarray(s, b), r: pcm.r.subarray(s, b), rate }), g = m > 1e-5 ? want / m * gain : 0, soft = rate * 0.001;
    for (let i = 0; i < b - s && o + i < n; i++) { const k = g * Math.min(1, i / soft); l[o + i] += pcm.l[s + i] * k; r[o + i] += pcm.r[s + i] * k; }
  }
  const over = 1 - under * 0.5; for (let i = 0; i < n; i++) { l[i] = l[i] * over + made.l[i] * under; r[i] = r[i] * over + made.r[i] * under; }
  // a card's click is far sharper than its body: its top is rounded off, not cut
  const g = want / Math.max(1e-6, loudest({ l, r, rate })), knee = peak * 0.6, room = peak - knee, fade = Math.min(n, Math.floor(rate * 0.03));
  for (const d of [l, r]) { for (let i = 0; i < n; i++) { const x = d[i] * g, v = Math.abs(x); d[i] = v <= knee ? x : Math.sign(x) * (knee + room * Math.tanh((v - knee) / room)); } for (let i = 0; i < fade; i++) d[n - 1 - i] *= i / fade; }
  return { l, r, rate };
}

/** What a browser made of each file, or null when it could not. @type {Map<string, Promise<Pcm | null>>} */
const read = new Map();
/** @param {BaseAudioContext} ctx @param {string} file */
function load(ctx, file) {
  let p = read.get(file);
  if (!p) read.set(file, p = (async () => {
    const a = await fetch(new URL(`../assets/sounds/${file}.ogg`, import.meta.url)); if (!a.ok) return null;
    const b = await ctx.decodeAudioData(await a.arrayBuffer());
    return b.length ? { l: b.getChannelData(0), r: b.getChannelData(b.numberOfChannels > 1 ? 1 : 0), rate: b.sampleRate } : null;
  })().catch(() => null));
  return p;
}
/** The take as it is played: recorded where there is a recording, else as it was made. @param {BaseAudioContext} ctx @param {string} name @param {number} take @param {Pcm} made @param {number} peak @returns {Promise<Pcm>} */
export async function recorded(ctx, name, take, made, peak) {
  const R = RECORDED[name]; if (!R) return made;
  const parts = await Promise.all(R.takes[take % R.takes.length].map(async ([file, at = 0, gain = 1, from = 0, len = 0]) => ({ pcm: await load(ctx, file), at, gain, from, len })));
  // (a browser reads files at the speed of its own sound card, which is also the made sound's)
  if (parts.some(p => !p.pcm || p.pcm.rate !== made.rate)) return made;
  return blend(made, /** @type {any} */ (parts), R.made, peak);
}
