// Is a rebuilt game still the same game? (Round 15, Phase 6)
// Only the host's page runs the game, so friends' pages can't drift apart from each other: they draw what they are sent.
// What can drift is a game that is played again from its record: a resumed game, a rewind, a loaded replay, a game handed
// to another host. At the start of every turn the table is boiled down to a short fingerprint and kept with the game's
// step count. When the game is played again the fingerprints are compared, so a difference is found at the turn it
// happens and said, not discovered by a puzzled player. Nothing here changes the game.

// Everything that decides how the game goes on: life, poison, each zone with its order, what is tapped, counters
export function fingerprint(g) {
  let h = 0x811c9dc5;
  const add = v => { const s = String(v); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; h = Math.imul(h ^ 31, 0x01000193) >>> 0; };
  add(g.turn); add(g.active);
  for (const p of g.players) {
    add(p.life); add(p.poison || 0); add(p.lost ? 1 : 0);
    for (const z of ['hand', 'library', 'graveyard', 'exile', 'command']) { add(z); for (const o of p[z]) add(o.card.name); }
    add('battlefield');
    for (const o of p.battlefield) { add(o.card.name); add(`${o.tapped ? 1 : 0}/${o.counters || 0}/${o.loyalty ?? ''}/${o.damage || 0}`); }
  }
  return h.toString(16).padStart(8, '0');
}

// Marks from a file: { turn: [steps, fingerprint] }; anything else in there is dropped
export function cleanMarks(m) {
  const out = {};
  if (m && typeof m === 'object') for (const [k, v] of Object.entries(m).slice(0, 5000)) if (/^\d{1,4}$/.test(k) && Array.isArray(v) && Number.isInteger(v[0]) && /^[0-9a-f]{8}$/.test(v[1])) out[k] = [v[0], v[1]];
  return out;
}
export const lastMark = marks => Object.values(marks || {}).reduce((a, m) => Math.max(a, m[0]), 0);
// The marks that belong to the game as it is now (after a rewind, later turns are another game's)
export const marksUpTo = (marks, steps) => Object.fromEntries(Object.entries(marks || {}).filter(([, m]) => m[0] <= steps));

// Watch a game: compare while it is being played again (up to step `until`), note new marks after that.
// onBreak(turn) is called once, at the first turn that differs.
export function watchSync(g, marks, until = 0, onBreak = null) {
  const state = { checked: 0, broke: 0 };
  g.on('turn', () => {
    const now = [g.steps, fingerprint(g)], was = marks[g.turn];
    const same = !!was && was[0] === now[0] && was[1] === now[1];
    if (same) { if (g.steps <= until) state.checked++; return; }
    if (was && g.steps <= until && !state.broke) { state.broke = g.turn; onBreak?.(g.turn); }
    for (const k of Object.keys(marks)) if (+k > g.turn) delete marks[k];
    marks[g.turn] = now;
  });
  return state;
}
