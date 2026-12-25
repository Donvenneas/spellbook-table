// Small table helpers with no page behind them (Round 12, items 2105, 2160, 2178), so tests can load them: what kind a
// hand card is for the hand filter, the suggested hand order, and who has passed priority on the top object.

/** @param {any} o */
export function handKind(o) { return o.fx?.type?.land ? 'land' : o.fx?.type?.creature ? 'creature' : 'other'; }
/** Lands first, then by mana value, then by name (display only) @param {any[]} hand */
export function suggestedOrder(hand) {
  const rank = o => (o.fx?.type?.land ? 0 : 1);
  return [...hand].sort((a, b) => rank(a) - rank(b) || (a.card.cmc ?? 0) - (b.card.cmc ?? 0) || String(a.card.name).localeCompare(String(b.card.name)));
}

// (item 2178) who has passed on the top object: the players before the holder, counting back as many as have passed
/** @param {any} g @param {number} me */
export function prioStates(g, me = -1) {
  if (!g.prio || g.over) return [];
  const n = g.players.length, alive = g.players.filter(p => !p.lost);
  const passed = new Set();
  let i = g.prio.holder;
  for (let k = 0; k < g.prio.passes && passed.size < alive.length; ) { i = (i - 1 + n) % n; if (!g.players[i].lost) { passed.add(i); k++; } }
  // (in turn order from the holder)
  const out = [];
  for (let k = 0; k < n; k++) {
    const p = g.players[(g.prio.holder + k) % n];
    if (p.lost) continue;
    out.push({ idx: p.idx, name: p.name, color: p.color, state: p.idx === g.prio.holder ? (p.idx === me ? 'your call' : 'deciding') : passed.has(p.idx) ? 'passed' : 'to answer' });
  }
  return out;
}
