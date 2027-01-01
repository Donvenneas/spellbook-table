// The table's one list of things to show (Round 14): picture and sound both listen here, so they always go together.
// It watches a game's own events and compares its state between updates, and tells listeners what happened in plain
// words. It only reads: a listener that fails is reported once and never reaches the game, and nothing here is awaited,
// so no animation can hold up a turn, a trigger or a player's priority.

/** Everything that can be told, for tests and for the documentation. */
/** counters that are neither +1/+1, -1/-1 nor loyalty (counterkit.js shows them) @param {any} o */
const others = o => { let n = (o.timeCounters || 0) + (o.age || 0) + (o.fx?.saga ? o.lore || 0 : 0); for (const k in o.named) n += Number(o.named[k]) || 0; return n; };
export const CUES = ['cast', 'copied', 'activated', 'triggered', 'resolved', 'countered', 'fizzled', 'moved', 'drawn', 'entered', 'left', 'destroyed', 'attacked', 'blocked', 'damaged', 'healed', 'hurt', 'counterAdded', 'counterRemoved', 'tapped', 'phase', 'turn', 'eliminated', 'battle', 'combo', 'over', 'update'];

/** The rules under which the game's log says a spell or ability was copied (the copy itself has no card of its own to see). */
const COPIED = new Set(['707.10', '707.12', '702.56a', '702.78a', '702.144a', '702.153a', '702.40a', '702.69a']);

export class Stage {
  constructor() {
    /** @type {Record<string, ((d: any) => void)[]>} */ this.ears = {};
    /** @type {any} */ this.g = null;
    /** @type {() => boolean} */ this.live = () => true;
    /** items seen on the stack that haven't finished. @type {Map<any, { sid: any, item: any }>} */ this.known = new Map();
    /** @type {Map<number, any>} */ this.marks = new Map();
    this.phase = ''; this.stale = true; this.heat = 0; this.at = 0; this.told = 0; this.faults = 0;
    /** @type {{ cue: string, card: string, at: number }[]} */ this.recent = [];
  }
  /** @param {string} cue @param {(d: any) => void} f */
  on(cue, f) { (this.ears[cue] ||= []).push(f); return this; }
  /** @param {string} cue @param {any} [d] */
  tell(cue, d) {
    this.told++;
    // (the last ten, for a problem report: the cue, its card and when)
    if (cue !== 'update') { this.recent.push({ cue, card: String(d?.o?.card?.name || d?.item?.o?.card?.name || ''), at: Math.round(this.now()) }); if (this.recent.length > 10) this.recent.shift(); }
    for (const f of this.ears[cue] || []) try { f(d); } catch (e) { if (!this.faults++) console.warn(`3D table, showing "${cue}":`, e); }
  }
  now() { return typeof performance === 'undefined' ? Date.now() : performance.now(); }
  /** How much of an effect to show, 1 down to 0.15 while many things happen at once (storms, loops, board wipes). */
  room(add = 1) {
    const t = this.now(); this.heat = this.heat * Math.exp(-(t - this.at) / 700) + add; this.at = t;
    return Math.max(0.15, 1 - Math.max(0, this.heat - 7) / 45);
  }

  /** Watch a game. @param {any} g @param {() => boolean} [live] false while nothing should be shown (fast-forward) */
  bind(g, live = () => true) {
    this.g = g; this.live = live; this.known.clear(); this.marks.clear(); this.stale = true; this.heat = 0;
    const mine = f => d => {
      if (this.g !== g) return;
      if (!this.live()) { this.stale = true; return; }
      try { f(d); } catch (e) { if (!this.faults++) console.warn('3D table:', e); }
    };
    g.on('cast', mine(({ o, p }) => this.tell('cast', { o, p, item: null })));
    g.on('log', mine(e => { if (!COPIED.has(e.rule) || !/\bcop(?:y|ies|ied)\b/.test(e.html)) return; const iid = +(/data-iid="(\d+)"/.exec(e.html)?.[1] || 0), o = g.objects.get(iid); if (o) this.tell('copied', { o, n: +(/copied (\d+) time/.exec(e.html)?.[1] || 1), p: g.players[e.p ?? o.controller], by: this.current() }); }));
    g.on('move', mine(d => this.move(d)));
    g.on('hit', mine(d => this.tell('damaged', { ...d, by: this.current() })));
    g.on('life', mine(d => { if (d.d) this.tell(d.d > 0 ? 'healed' : 'hurt', { ...d, by: this.current() }); }));
    g.on('turn', mine(p => this.tell('turn', p)));
    g.on('battle', mine(d => this.tell('battle', d)));
    g.on('combo', mine(d => this.tell('combo', d)));
    g.on('loss', mine(p => this.tell('eliminated', p)));
    g.on('over', mine(p => this.tell('over', p)));
    g.on('update', mine(() => this.look()));
  }
  /** The spell or ability whose effect is happening now: it has left the stack, or says it is resolving. */
  current() {
    let last = null;
    for (const k of this.known.values()) if (k.item.status !== 'stack') last = k.item;
    return last;
  }
  move(d) {
    const o = this.g.objects.get(d.iid), by = this.current(), e = { ...d, o, by };
    if (d.from === 'library' && d.to === 'hand') this.tell('drawn', e);
    if (d.from === 'battlefield') { this.marks.delete(d.iid); this.tell('left', e); if (d.died) this.tell('destroyed', e); }
    if (d.from === 'stack') for (const [k, v] of this.known) if (v.item.o?.iid === d.iid && !v.item.ability && v.item.status !== 'stack') { this.known.delete(k); this.finish(v.item); }
    this.tell('moved', e);
  }
  finish(item) {
    const s = item.status;
    this.tell(s === 'countered' ? 'countered' : s === 'fizzled' ? 'fizzled' : 'resolved', { item, o: item.o, p: item.p, ability: !!item.ability });
  }
  /** Compares the game with how it was at the last update. */
  look() {
    const g = this.g, first = this.stale; this.stale = false;
    // the stack: what is new on it, what has left it
    const here = new Set(g.stack);
    for (const it of g.stack) if (!this.known.has(it)) {
      this.known.set(it, { sid: it.sid, item: it });
      if (!first && it.ability) this.tell(it.kind === 'trigger' ? 'triggered' : 'activated', { item: it, o: it.o, p: it.p });
    }
    for (const [k, v] of this.known) if (!here.has(k) && v.item.status !== 'stack' && v.item.status !== 'resolving') { this.known.delete(k); if (!first && (v.item.ability || v.item.o?.zone !== 'stack')) this.finish(v.item); }
    if (this.known.size > 400) this.known.clear();
    if (g.phase !== this.phase) { this.phase = g.phase; if (!first) this.tell('phase', g.phase); }
    // permanents: new ones, counters, tapping, attacking and blocking
    const seen = new Set();
    for (const p of g.players) for (const o of p.battlefield) {
      seen.add(o.iid);
      const m = this.marks.get(o.iid), n = (o.counters || 0) + (o.loyalty || 0) + others(o), foe = o.attacking == null ? null : o.attacking, block = o.blocking != null;
      if (!m) { this.marks.set(o.iid, { n, tapped: !!o.tapped, foe, block }); if (!first) this.tell('entered', { o, p, by: this.current() }); if (!first && foe != null) this.tell('attacked', { o, p, foe, at: o.attackingObj || null }); continue; }
      if (n !== m.n) { if (!first) this.tell(n > m.n ? 'counterAdded' : 'counterRemoved', { o, n: Math.abs(n - m.n) }); m.n = n; }
      if (!!o.tapped !== m.tapped) { m.tapped = !!o.tapped; if (!first && m.tapped) this.tell('tapped', { o, p }); }
      if (foe !== m.foe) { m.foe = foe; if (!first && foe != null) this.tell('attacked', { o, p, foe, at: o.attackingObj || null }); }
      if (block !== m.block) { m.block = block; if (!first && block) this.tell('blocked', { o, p }); }
    }
    for (const iid of this.marks.keys()) if (!seen.has(iid)) this.marks.delete(iid);
    this.tell('update');
  }
}
/** The page's one stage. */
export const stage = new Stage();
