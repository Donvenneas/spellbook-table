// The big moments of the 3D table, one at a time (program phase 2). Small effects (a hit, a counter, a drawn card) all
// play at once; moments that take the whole table (a turn's title, a commander cast, a board wipe, a player's fall, the
// win) go through this list. A greater one cuts a smaller one short, an equal or smaller one waits its turn, the same
// one again adds to the one that is playing or waiting, and one that has waited too long is dropped, so what is shown
// never falls behind the game. Only pictures wait here: the game isn't awaited, asked or told anything.

/** How much each moment matters. */
export const RANK = { turn: 1, spell: 3, commander: 3, wipe: 4, combo: 5, fall: 6, blow: 7, over: 9 };

/**
 * @typedef {{ key: string, rank: number, life: number, wait: number, start: (times: number) => void, again?: (times: number) => void, end?: (cut: boolean) => void,
 *   n: number, t: number, held: number }} Scene
 */
export class Reel {
  constructor(max = 4) { this.max = max; /** @type {Scene | null} */ this.on = null; /** @type {Scene[]} */ this.list = []; this.shown = 0; this.cut = 0; this.dropped = 0; }
  /** @param {{ key: string, rank: number, life?: number, wait?: number, start: (times: number) => void, again?: (times: number) => void, end?: (cut: boolean) => void }} s */
  add(s) {
    const q = /** @type {Scene} */ ({ life: 1.6, wait: 1.5, ...s, n: 1, t: 0, held: 0 }), on = this.on;
    if (on && on.key === q.key) { on.n++; on.life = Math.min(on.life + 0.25, on.t + q.life); on.again?.(on.n); return; }
    const same = this.list.find(x => x.key === q.key); if (same) { same.n++; same.held = 0; same.start = q.start; return; }
    if (!on) { this.play(q); return; }
    if (q.rank > on.rank) { this.cut++; this.finish(true); this.play(q); return; }
    const at = this.list.findIndex(x => x.rank < q.rank); this.list.splice(at < 0 ? this.list.length : at, 0, q);
    while (this.list.length > this.max) { this.list.pop(); this.dropped++; }
  }
  /** @param {Scene} s */
  play(s) { this.on = s; this.shown++; s.start(s.n); }
  finish(cut) { const s = this.on; this.on = null; s?.end?.(cut); }
  /** @param {number} dt seconds of the table's time */
  step(dt) {
    if (this.list.length) this.list = this.list.filter(x => { x.held += dt; if (x.held <= x.wait) return true; this.dropped++; return false; });
    if (this.on && (this.on.t += dt) >= this.on.life) this.finish(false);
    if (!this.on && this.list.length) this.play(/** @type {Scene} */ (this.list.shift()));
  }
  /** A person is being asked something: whatever isn't an ending makes way soon. */
  yield() { if (this.on && this.on.rank < RANK.fall) this.on.life = Math.min(this.on.life, Math.max(this.on.t + 0.3, 0.7)); this.list = this.list.filter(x => x.rank >= RANK.fall); }
  /** Skipped by the person: everything goes, or only the scenes with this key. @param {string} [key] */
  stop(key) { const had = !!this.on || this.list.length > 0; this.list = key ? this.list.filter(x => x.key !== key) : []; if (this.on && (!key || this.on.key === key)) this.finish(true); return had; }
  clear() { this.on = null; this.list = []; }
}

/** How fast the pictures run, from the setting and the game's own speed (0 slowest to 4). @param {string} pick @param {number} [clock] */
export function tempo(pick, clock = 2) { return { '0.5': 0.5, 1: 1, '1.5': 1.5, 2: 2 }[pick] || [0.8, 1, 1.15, 1.6, 2.2][clock] || 1; }
