// The score (program phase 3): what the band plays, bar by bar, as plain notes. No audio here, so tests/audio.mjs can
// check every bar. music.js plays the notes. A piece is a skin's chords and instruments (STYLES) told in the manner of
// where the person is (SCENES): the start menu, the deck builder, the table, the last duel, a win, a loss. Layers come in
// with the heat of the game, so the same bar can be a quiet turn or a fight. All of it was written for this project.

const SEMI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
/** A named note in Hz. @param {string} name @param {number} oct */
export const pitch = (name, oct) => 440 * 2 ** ((SEMI[name] - 9) / 12 + (oct - 4));
const ch = s => s.split(' ').map(c => c.split('.'));
// Dm · B♭ · F · C · Dm · Gm · B♭ · A
const HOME = ch('D.F.A A#.D.F F.A.C C.E.G D.F.A G.A#.D A#.D.F A.C#.E');
/** Each skin's piece (items 463 and 464): chords, the pad's and the arpeggio's sound, bells, a clockwork tick, and the
 * chords of its triumph and its lament. */
export const STYLES = {
  grimoire: { chords: HOME, pad: 'sawtooth', padFilter: 1100, arp: 'triangle', arpOct: 4, bell: 'sine', tick: false, win: ch('D.F#.A G.B.D A.C#.E D.F#.A'), loss: ch('D.F.A A#.D.F G.A#.D A.C#.E') },
  // Em · C · Am · B · Em · D · C · B: a cathedral organ
  nightspire: { chords: ch('E.G.B C.E.G A.C.E B.D#.F# E.G.B D.F#.A C.E.G B.D#.F#'), pad: 'square', padFilter: 800, arp: 'sine', arpOct: 4, bell: 'triangle', tick: false, win: ch('E.G#.B A.C#.E B.D#.F# E.G#.B'), loss: ch('E.G.B C.E.G A.C.E B.D#.F#') },
  // C · G · Am · F · C · F · G · E: heroic horns
  highkeep: { chords: ch('C.E.G G.B.D A.C.E F.A.C C.E.G F.A.C G.B.D E.G#.B'), pad: 'sawtooth', padFilter: 1400, arp: 'sawtooth', arpOct: 4, bell: 'sine', tick: false, win: ch('C.E.G F.A.C G.B.D C.E.G'), loss: ch('A.C.E F.A.C D.F.A E.G#.B') },
  // Am · D · Am · E · F · G · Am · E: a music box over clockwork
  brass: { chords: ch('A.C.E D.F#.A A.C.E E.G#.B F.A.C G.B.D A.C.E E.G#.B'), pad: 'triangle', padFilter: 1200, arp: 'sine', arpOct: 5, bell: 'sine', tick: true, win: ch('A.C#.E D.F#.A E.G#.B A.C#.E'), loss: ch('A.C.E F.A.C D.F.A E.G#.B') },
  vellum: { chords: HOME, pad: 'sine', padFilter: 700, arp: 'sine', arpOct: 4, bell: '', tick: false, win: ch('D.F#.A G.B.D A.C#.E D.F#.A'), loss: ch('D.F.A A#.D.F G.A#.D A.C#.E') },
};
/** How each place tells the piece: beats a minute, how loud each layer is, and which chords. */
export const SCENES = {
  menu: { bpm: 72, pad: 1.15, bass: 0.7, arp: 0.65, lead: 1, bell: 1, choir: 0.5, chords: 'chords' },
  build: { bpm: 80, pad: 0.6, bass: 0.55, arp: 1, lead: 0, bell: 0.8, choir: 0, chords: 'chords' },
  table: { bpm: 84, pad: 1, bass: 1, arp: 1, lead: 0, bell: 1, choir: 0, chords: 'chords' },
  duel: { bpm: 92, pad: 0.9, bass: 1.2, arp: 1.1, lead: 0.45, bell: 0.6, choir: 1.1, chords: 'chords', floor: 0.35 },
  win: { bpm: 96, pad: 1.1, bass: 1.1, arp: 1.1, lead: 1.2, bell: 1.2, choir: 0.9, chords: 'win' },
  loss: { bpm: 60, pad: 1.1, bass: 0.8, arp: 0.35, lead: 0.7, bell: 0.4, choir: 0.7, chords: 'loss' },
};
/** A small repeatable choice, so a tune varies from verse to verse but the same bar is always the same. */
const pick = (n, k) => { let s = (n * 7349 + k * 911 + 13) % 2147483647; s = s * 48271 % 2147483647; s = s * 48271 % 2147483647; return s / 2147483647; };

/**
 * One bar. at and dur are in beats, gain is the loudness before the faders.
 * @typedef {{ layer: 'pad'|'bass'|'arp'|'lead'|'bell'|'choir'|'tick'|'drum'|'strings'|'horn', at: number, dur: number, f: number, type: string, gain: number, attack: number, release: number, filter?: number, detune?: number, verb?: number, echo?: number }} Note
 * @param {string} style @param {string} scene @param {number} i the bar's number @param {number} heat 0 to 1 @returns {Note[]}
 */
export function compose(style, scene, i, heat) {
  const S = STYLES[style] || STYLES.grimoire, W = SCENES[scene] || SCENES.table, chords = S[W.chords], chord = chords[i % chords.length], root = chord[0], h = Math.max(heat, W.floor || 0), verse = Math.floor(i / 8);
  /** @type {Note[]} */ const out = [];
  const put = (layer, at, dur, f, o) => { if (o.gain > 0) out.push({ layer, at, dur, f, type: 'sine', attack: 0.02, release: 0.3, ...o }); };
  // pad: three slightly detuned voices for each note of the chord
  for (const n of chord) for (const d of [-7, 0, 7]) put('pad', 0, 4.3, pitch(n, 3), { type: S.pad, gain: (S.pad === 'square' ? 0.007 : 0.012) * W.pad, attack: 0.9, release: 0.9, filter: S.padFilter + h * 900, detune: d, verb: 0.6 });
  for (const b of [0, 2]) put('bass', b, 1.8, pitch(root, 2), { gain: 0.11 * W.bass, release: 0.5, verb: 0.05 });
  // arpeggio: up and down the chord, its order changing every eight bars; a rest now and then where it is calm
  const o = S.arpOct, up = [pitch(root, o), pitch(chord[1], o), pitch(chord[2], o), pitch(root, o + 1), pitch(chord[2], o), pitch(chord[1], o)], turn = Math.floor(pick(verse, 3) * 6);
  for (let k = 0; k < 8; k++) if (h > 0.3 || k % 4 === 0 || pick(i, k) > (scene === 'menu' ? 0.35 : 0.12)) put('arp', k / 2, 0.9, up[(k + turn) % 6] * (k % 4 === 3 ? 2 : 1), { type: S.arp, filter: S.arp === 'sawtooth' ? 1600 : 0, gain: (0.03 + h * 0.015) * W.arp, attack: 0.005, release: 0.4, verb: 0.35, echo: 0.7 });
  if (S.tick) for (let b = 0; b < 4; b++) put('tick', b, 0.06, 2400 + (b % 2) * 600, { type: 'square', gain: 0.006, attack: 0.001, release: 0.02, filter: 5000, verb: 0.1 });
  if (S.bell && i % 2 === 0) put('bell', 2.5, 3, pitch(chord[1], 6), { type: S.bell, gain: 0.025 * W.bell, attack: 0.003, release: 1.4, verb: 0.8 });
  // lead: a tune on the chord's notes, two bars of saying and two of answering
  if (W.lead && (scene === 'win' || i % 4 < 3)) {
    const says = [[0, 1.5], [1.5, 0.5], [2, 2]], answers = [[0, 1], [1, 1], [2, 1.5]], line = i % 2 ? answers : says;
    line.forEach(([at, d], k) => { const n = Math.floor(pick(verse * 8 + i % 4, k + 20) * 3), top = scene === 'win' && k === 2; put('lead', at, d * 0.95, pitch(chord[top ? 0 : n], top || n === 0 ? 5 : 4) * (S.arpOct > 4 ? 2 : 1), { type: S.arp === 'sawtooth' ? 'sawtooth' : 'triangle', filter: 2000, gain: 0.034 * W.lead, attack: 0.05, release: 0.35, verb: 0.6, echo: 0.25 }); });
  }
  if (W.choir) for (const [k, n] of chord.entries()) for (const d of [-5, 6]) put('choir', 0, 4.2, pitch(n, k ? 4 : 3), { type: 'triangle', gain: 0.014 * W.choir, attack: 1.1, release: 1, filter: 900 + h * 700, detune: d, verb: 0.9 });
  // the fight: war drums, driving strings, a horn every other bar
  if (h > 0.02 && scene !== 'menu' && scene !== 'build') {
    for (const [b, p, g] of [[0, 62, 0.55], [1.5, 80, 0.3], [2, 62, 0.45], [3, 95, 0.32], [3.5, 95, 0.25], ...(i % 4 === 3 ? [[3.75, 110, 0.25]] : [])]) put('drum', b, 0.9, p, { gain: g * h });
    if (h > 0.25) for (let k = 0; k < 16; k++) put('strings', k / 4, 0.24, pitch(k % 4 === 2 ? chord[2] : root, 3), { type: 'sawtooth', gain: 0.022 * h, attack: 0.004, release: 0.08, filter: 1800, verb: 0.15 });
    if (h > 0.5 && i % 2) put('horn', 0, 4, pitch(root, 5), { type: 'square', gain: 0.012 * h, attack: 0.3, release: 0.6, filter: 2200, verb: 0.5 });
  }
  return out;
}

/** How hot a game is, 0 to 1, from what everybody at the table can see. @param {any} g */
export function tension(g) {
  if (!g?.players?.length || g.over) return 0;
  const left = g.players.filter(p => !p.lost), start = g.startLife || 40, low = Math.min(...left.map(p => p.life)) / start;
  return Math.max(0, Math.min(1, 0.55 * Math.max(0, 1 - low * 1.6) + 0.25 * (g.players.length - left.length) / Math.max(1, g.players.length - 2) + 0.2 * Math.min(1, (g.turn || 0) / (g.players.length * 10))));
}
/** Which manner suits this moment. @param {{ menu?: boolean, build?: boolean, g?: any, me?: number }} w */
export function sceneFor({ menu, build, g, me = -1 }) {
  if (build) return 'build';
  if (menu || !g) return 'menu';
  if (g.over) { const p = me >= 0 ? g.players[me] : null; return !g.winner ? 'loss' : !p || g.winner === p || g.winners?.includes(p) ? 'win' : 'loss'; }
  const left = g.players.filter(p => !p.lost).length;
  return tension(g) > 0.5 || (g.players.length > 2 && left === 2) ? 'duel' : 'table';
}
