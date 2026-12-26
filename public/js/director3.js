// The director of the 3D table (Round 14): hears what happened from the stage (stage3.js), reads the card (cardlook3.js)
// and decides what is shown and heard. Effects come from spells3.js and creatures3.js, sounds from sound3.js, movement
// from the table itself (table3d.js). It holds no game rules and never answers for a player: when a picture takes time
// (a fire bolt in flight), only the picture waits; the game has already moved on.
import { clamp, near } from './gl3.js';
import { MAGIC, SHAPE, DECAL, RAY, linear, lift, arc } from './fx3.js';
import { Sfx } from './sound3.js';
import { bigEntrance } from './look12.js';
import { lookOf, schoolOf } from './cardlook3.js';
import { gather, hurl, sweep, doom, unmake, unfold, pulse, grave } from './spells3.js';
import { wayOf, strikeTrail, strikeLands, summon, fall, CONTACT, MARKS } from './creatures3.js';
import { stage } from './stage3.js';
import { Reel, RANK } from './reel3.js';

/** @typedef {{ x: number, y: number, z: number }} P3 */
const BIRTH = { red: [2.6, 0.7, 0.2] };
/** What is heard as a thrown spell lands. */
const LANDS = { fire: 'fire', lightning: 'thunder', ice: 'ice', light: 'beam', shadow: 'tendril', thorns: 'vines', metal: 'clash' };
const VOICE = { W: 'spellW', U: 'spellU', B: 'spellB', R: 'spellR', G: 'spellG', C: 'spellC' };
/** What is heard for each school, besides the spell's color. */
const HEARD = { counter: 'counter', shield: 'barrier', time: 'portal', reanimate: 'undead', wipe: 'quake', copy: 'portal', steal: 'tendril', ramp: 'vines' };

export class Director {
  /** @param {any} table the Table3D it works for */
  constructor(table) {
    this.t = table;
    /** @type {WeakMap<object, { shown: boolean, look: any, sweep?: (p: any) => number }>} */ this.items = new WeakMap();
    this.strikeKey = ''; this.sweepAt = null; this.crowd = 0; /** the moments that take the whole table */ this.reel = new Reel();
    /** when each fighter's blow lands, by who it lands on. @type {Map<any, number>} */ this.blows = new Map();
    const on = (cue, f) => stage.on(cue, f);
    on('cast', d => this.cast(d)); on('moved', d => this.moved(d));
    on('copied', d => this.copied(d)); on('activated', d => this.ability(d, false)); on('triggered', d => this.ability(d, true));
    on('resolved', d => this.resolved(d)); on('fizzled', d => this.fizzled(d));
    on('damaged', d => this.damaged(d)); on('hurt', d => this.life(d)); on('healed', d => this.life(d));
    on('attacked', d => this.attacked(d)); on('blocked', d => this.blocked(d));
    on('counterAdded', d => this.counters(d, true)); on('counterRemoved', d => this.counters(d, false));
    on('tapped', d => this.tapped(d)); on('phase', p => this.phase(p)); on('turn', p => this.turn(p));
    on('update', () => this.tally()); on('battle', () => { this.t.cam.push = 1; this.crowd = 0; });
    on('combo', d => this.combo(d)); on('eliminated', p => this.eliminated(p)); on('over', w => this.over(w));
  }
  get fx() { return this.t.fx; }
  bind(g, live) { this.reel.clear(); this.strikeKey = ''; this.sweepAt = null; this.blows.clear(); this.items = new WeakMap(); stage.bind(g, live); }
  pan(x) { return { pan: clamp((x / Math.max(1, this.t.W) - 0.5) * 1.5, -0.8, 0.8) }; }
  /** x and y are where it happens: left or right, and near the person or across the table. */
  sound(name, x, o = {}, y) { Sfx.play(name, { ...this.pan(x ?? this.t.W / 2), far: y == null ? 0 : clamp(1 - y / Math.max(1, this.t.H), 0, 1) * 0.7, ...o }); }
  mood(c, a) { this.t.mood = { c, a: Math.max(a, this.t.mood.a * 0.6) }; }

  // ---------- where things are
  look(it) {
    let e = this.items.get(it);
    if (!e) { const l = lookOf(it.o?.card), text = it.ability && (it.text || it.ab?.text || it.eff?.text); e = { shown: false, look: typeof text === 'string' ? { ...l, school: schoolOf(text) } : l }; this.items.set(it, e); }
    return e;
  }
  /** Where a spell or ability comes from. @returns {P3} */
  source(it) {
    const t = this.t, iid = it.o?.iid, e = t.loose.find(x => x.kind === 'echo' && x.iid === iid)?.a.p || t.actors.get(iid)?.p || t.boards[it.p?.idx ?? it.controller]?.av;
    return e ? { x: e.x, y: e.y, z: Math.max(24, e.z || 0) } : { x: t.W / 2, y: t.H / 2, z: 120 };
  }
  field(b) { const top = b.av.y + b.av.r; return { x: b.x + 20, y: Math.min(top, b.y + b.h * 0.4), w: b.w - 40, h: Math.max(80, b.y + b.h - Math.min(top, b.y + b.h * 0.4) - 20) }; }
  /** Seconds until something already on its way reaches this card. */
  due(a) {
    const t = this.t.time, s = this.sweepAt; let at = a.hitAt || 0;
    if (s && t < s.until && a.p) at = Math.max(at, s.t + s.wait(a.p));
    return clamp(at - t, 0, 1.3);
  }
  wipe(it, e) { // a spell over the whole battlefield, shown once
    if (e.sweep) return;
    const t = this.t, mid = { x: t.W / 2, y: t.H / 2, z: 4 }, R = Math.hypot(t.W, t.H) * 0.5, c = e.look.hues[0];
    e.shown = true; e.sweep = sweep(this.fx, mid, R, e.look, stage.room(3)); this.sweepAt = { t: t.time, until: t.time + 1.4, wait: e.sweep };
    this.sound('quake'); this.fx.after(0.05, () => this.sound(VOICE[c])); this.mood(MAGIC[c].c, 1);
    this.reel.add({ key: 'wipe', rank: RANK.wipe, life: 1.3, wait: 0.4, start: () => t.focus(mid, 1.06, 1.2) });
  }

  // ---------- spells and abilities
  cast({ o, p }) {
    const b = this.t.boards[p.idx]; if (!b || !o) return;
    const l = lookOf(o.card), room = stage.room();
    if (o.isCommander) this.command(o, p, l);
    gather(this.fx, { x: b.av.x, y: b.av.y, z: 12 }, l, room); this.mood(MAGIC[l.hues[0]].c, 0.35);
    // the circle under the spell as it takes its place in the air
    this.fx.after(0.42, () => { const a = this.t.actors.get(o.iid); if (a?.slot === 'spot') { l.hues.slice(0, 3).forEach((h, i) => this.fx.decal({ x: a.p.x, y: a.p.y, z: a.p.z - TOPZ - 26, r: a.p.w * (1.05 + i * 0.16), kind: MAGIC[h].decal === DECAL.crack ? DECAL.circle : MAGIC[h].decal, c: lift(MAGIC[h].c, 1.3), life: 1.8, rot: i })); this.t.focus(a.p, l.legend || l.big ? 1.07 : 1.03, 0.9); } });
  }
  /** Words across the table for one of the reel's moments; they go when it does. */
  title(key, text, small, c, life) { this.fx.words = this.fx.words.filter(w => w.kind !== 'title'); this.fx.word({ kind: 'title', key, text, small, c, size: text.length > 22 ? 54 : 78, life }); }
  untitle(key) { for (const w of this.fx.words) if (w.kind === 'title' && w.key === key) w.life = Math.min(w.life, w.t + w.life * 0.18); }
  /** A commander is cast: its name, its player's circle, its colors rising one after another. */
  command(o, p, l) {
    const t = this.t, b = t.boards[p.idx], c = linear(p.color), name = String(o.card.name || '').split(/,| \/\/ /)[0];
    this.reel.add({ key: 'command', rank: RANK.commander, life: 1.7, wait: 1.2, end: () => this.untitle('command'), start: () => {
      this.title('command', name, `${p.name} casts their commander`, lift(c.map(v => 0.25 + v * 0.9), 1.1), 1.7);
      const at = { x: b.av.x, y: b.av.y, z: 4 }; this.fx.decal({ ...at, r: 190, kind: DECAL.circle, c: lift(c, 1.8), life: 1.8 }); this.fx.wave({ ...at, r: 380, k: 1, life: 0.7 });
      l.hues.forEach((h, i) => this.fx.after(i * 0.14, () => this.fx.magic(at, h, 90, 0.8 * stage.room()))); this.mood(c, 0.8); this.sound('whooshBig', b.av.x);
    } });
  }
  /** A copy of a spell or ability: a second card of light slides out of the first and goes its own way. */
  copied({ o, p, n: times = 1 }) {
    for (let i = 1; i < Math.min(times, 6); i++) this.fx.after(i * 0.12, () => this.copied({ o, p }));
    const t = this.t, room = stage.room(), from = t.actors.get(o.iid)?.p || t.loose.find(x => x.a?.iid === o.iid)?.a.p || t.boards[p?.idx ?? o.controller]?.av; if (!from) return;
    const l = lookOf(o.card), c = MAGIC[l.hues[0]].c, w = from.w || 90, n = t.loose.filter(x => x.copy).length, side = n % 2 ? -1 : 1;
    if (room > 0.3 && n < 8 && t.loose.length < 60) {
      const a = t.actor(-1, { card: o.card, owner: o.owner, controller: o.controller }); a.p = { x: from.x + side * w * (0.55 + 0.2 * n), y: from.y - 6 * n, z: Math.max(40, from.z || 0) + 6 * n, rx: from.rx || 0, ry: side * 0.35, rz: side * 0.06, w }; a.t = { ...a.p }; a.front = true; a.flash = c.map(v => v * 0.9);
      this.pieces(a, 1, lift(c, 2.2), 0.5, 0.9); t.loose[t.loose.length - 1].copy = true;
    }
    this.fx.magic({ x: from.x, y: from.y, z: from.z || 10 }, l.hues[0], w * 0.6, 0.4 * room); if (room > 0.4) this.sound('portal', from.x, { vol: 0.45, rate: 1.3 });
  }
  ability({ item, o, p }, trigger) {
    const l = lookOf(o?.card), room = stage.room(), a = this.t.actors.get(o?.iid)?.p || this.t.boards[p?.idx ?? 0]?.av; if (!a) return;
    pulse(this.fx, { x: a.x, y: a.y, z: 6 }, a.w || 70, l, trigger, room); this.look(item);
    if (room > 0.4) this.sound(trigger ? 'trigger' : l.shape === 'artifact' ? 'servo' : 'ability', a.x, { vol: 0.75 });
  }
  /** A spell's or ability's picture, for what it does to one thing. Answers the seconds until it arrives. */
  aim(it, to, hit) {
    const e = this.look(it), l = e.look, from = this.source(it), room = stage.room(2); e.shown = true;
    if (l.school === 'wipe') { this.wipe(it, e); const w = clamp((this.sweepAt ? this.sweepAt.t + this.sweepAt.wait(to) : 0) - this.t.time, 0, 1.2); this.fx.after(w, hit); return w; }
    const how = l.bolt || { W: 'light', U: 'ice', B: 'shadow', R: 'fire', G: 'thorns', C: 'metal' }[l.hues[0]];
    this.mood(MAGIC[l.hues[0]].c, 0.7);
    const wait = hurl(this.fx, from, to, l, room, () => { this.sound(LANDS[how], to.x, {}, to.y); hit(); });
    this.t.focus(to, 1.04, 0.7);
    return wait;
  }
  resolved({ item, o, ability }) {
    const e = this.look(item), l = e.look, t = this.t, b = t.boards[item.p?.idx ?? item.controller]; if (!b) return;
    if (e.shown) return; e.shown = true;
    const stays = !ability && !l.types.instant && !l.types.sorcery; if (stays) return; // (a permanent has its own arrival)
    const room = stage.room(ability ? 1 : 2) * (ability ? 0.6 : 1), from = this.source(item), h = l.hues[0];
    if (l.school === 'wipe' && !ability) { this.wipe(item, e); return; }
    if (l.school === 'counter' && !ability) return; // (shown where the other spell breaks)
    unfold(this.fx, l, { from, home: { x: b.av.x, y: b.av.y, z: 8 }, field: this.field(b), library: b.piles.library && { ...b.piles.library, z: 14 }, graveyard: b.piles.graveyard && { ...b.piles.graveyard, z: 10 }, hand: { x: b.hand.x, y: b.hand.y, z: 14 }, mid: { x: t.W / 2, y: t.H / 2, z: 3 }, span: Math.min(t.W, t.H) }, room);
    if (!ability && (o?.card?.cmc ?? 0) >= 7) { const key = `big${o.iid}`; this.reel.add({ key, rank: RANK.spell, life: 1.5, wait: 0.9, end: () => this.untitle(key), start: () => { this.title(key, String(o.card.name).split(' // ')[0], item.p?.name || '', lift(MAGIC[h].c, 1.3), 1.5); this.fx.wave({ x: from.x, y: from.y, z: 20, r: 460, k: 1.3, life: 0.7 }); t.focus(from, 1.06, 1); } }); }
    if (room < 0.3) return;
    this.mood(MAGIC[h].c, ability ? 0.25 : 0.6);
    if (!ability) { this.sound(VOICE[h], from.x, {}, from.y); if (HEARD[l.school]) this.fx.after(0.12, () => this.sound(HEARD[l.school], from.x, { vol: 0.8 }, from.y)); }
  }
  fizzled({ item }) { const p = this.source(item); this.fx.smoke(p, [0.1, 0.1, 0.12], 14 * stage.room(), 26); this.sound('removal', p.x, { vol: 0.5 }); }

  // ---------- cards coming and going
  /** A card seen for the first time: where it comes from. */
  arrive(a, slot, snap) {
    const t = this.t; a.p = { ...a.t };
    const from = t.origins.get(a.iid); t.origins.delete(a.iid);
    if (snap) return;
    const b = t.boards[from?.owner ?? a.o.owner], here = t.boards[a.o.controller] || b;
    if (from?.from === 'library' && b?.piles.library) { const l = b.piles.library; a.p = { ...l, z: 20, rx: 0, ry: Math.PI, rz: 0, w: l.w }; }
    else if ((from?.from === 'graveyard' || from?.from === 'exile') && b?.piles[from.from]) {
      const l = b.piles[from.from]; a.p = { ...l, z: 8, rx: 0, ry: 0, rz: 0, w: l.w };
      if (from.from === 'graveyard') { grave(this.fx, { x: l.x, y: l.y, z: 4 }, lookOf(a.o.card).hues[0], stage.room()); this.sound('undead', l.x, { vol: 0.6 }); } else this.fx.portal({ x: l.x, y: l.y, z: 2 }, [0.8, 0.95, 1.5], l.w);
    } else if (slot === 'spot' && here) a.p = { x: here.hand.x, y: here.hand.y, z: 16, rx: -0.3, ry: Math.PI, rz: 0, w: 44 };
    else if (a.o.token || !from) { // something made from nothing: it rises out of the light
      a.born = 0; a.p.z = t.top + 1; const l = lookOf(a.o.card), room = stage.room();
      if (l.kind) summon(this.fx, l.kind, a.t, a.t.w, l.hues[0], 0.12, room); else this.fx.magic({ x: a.t.x, y: a.t.y, z: 6 }, l.hues[0], a.t.w, 0.45 * room);
      if (room > 0.35) this.sound('conjure', a.t.x); return;
    } else if (here) a.p = { x: here.hand.x, y: here.hand.y, z: 16, rx: -0.3, ry: Math.PI, rz: 0, w: 44 };
    this.launch(a, slot);
  }
  /** Sends a card through the air to where it now belongs. */
  launch(a, slot) {
    const d = Math.hypot(a.t.x - a.p.x, a.t.y - a.p.y), to = slot.split(':')[0], way = document.body.dataset.entrance, big = to === 'battlefield' && way !== 'off' && (a.o.isCommander || bigEntrance(a.o.card));
    const dur = clamp(0.3 + d / 2600, 0.34, 0.72) * (big ? 1.45 : 1) * (way === 'quick' ? 0.6 : 1);
    a.fly = { from: { ...a.p }, k: 0, dur, big, to, slot, arc: to === 'spot' ? 60 : big ? 300 : 60 + d * 0.16, turns: big ? 1 : 0, tilt: clamp((a.t.x - a.p.x) / 900, -0.5, 0.5) };
    a.strike = null; a.front = true;
    if (to !== 'spot') a.el?.classList.add('fly3');
    this.sound(big ? 'whooshBig' : to === 'hand' ? 'draw' : 'whoosh', a.p.x, {}, a.p.y);
    if (big) this.t.focus(a.t, 1.09, dur + 0.7);
  }
  landed(a) {
    const f = a.fly, t = this.t; a.fly = null; a.front = a.slot === 'spot'; a.el?.classList.remove('fly3'); a.p = { ...a.t, ry: near(a.p.ry, a.t.ry), rz: near(a.p.rz, a.t.rz) };
    if (f.to !== 'battlefield') return;
    const l = lookOf(a.o.card), h = l.hues[0], c = MAGIC[h].c, pow = Math.max(0, t.view?.g.power?.(a.o) || 0), room = stage.room(), size = f.big ? 1 : l.types.creature ? clamp(0.1 + pow * 0.06, 0.1, 0.6) : 0.1;
    this.fx.slam(a.p, a.p.w, size, c);
    if (l.kind) { summon(this.fx, l.kind, a.p, a.p.w, h, size, room); if (room > 0.4 && !a.o.faceDown) this.fx.after(0.1, () => this.sound(CRY[wayOf(l.kind).cry] || 'growl', a.p.x, { vol: 0.35 + size * 0.65, rate: l.big || f.big ? 0.82 : 1.05 })); }
    else if (l.shape === 'land') { l.hues.slice(0, 2).forEach(m => this.fx.magic({ x: a.p.x, y: a.p.y, z: 4 }, m, a.p.w * 0.9, 0.4 * room)); this.mood(c, 0.3); }
    else if (l.shape === 'artifact') { this.fx.decal({ x: a.p.x, y: a.p.y, r: a.p.w * 1.4, kind: DECAL.gear, c: [1.3, 1, 0.55], life: 1.3 }); this.fx.sparks(a.p, [1, 0.7, 0.3], 12 * room, 240); }
    else if (l.shape === 'enchantment') { l.hues.slice(0, 2).forEach((m, i) => this.fx.decal({ x: a.p.x, y: a.p.y, r: a.p.w * (1.5 + i * 0.3), kind: DECAL.ward, c: lift(MAGIC[m].c, 1.4), life: 1.8, rot: i })); this.fx.magic({ x: a.p.x, y: a.p.y, z: 6 }, h, a.p.w, 0.4 * room); }
    else if (l.shape === 'planeswalker') { this.fx.portal({ x: a.p.x, y: a.p.y, z: 2 }, c, a.p.w * 1.6); this.sound('portal', a.p.x, { vol: 0.7 }); }
    if (f.big) { // a legend: its colors one after another, a ring through the air, the place answering
      l.hues.forEach((m, i) => this.fx.after(i * 0.12, () => this.fx.magic({ x: a.p.x, y: a.p.y, z: 8 }, m, a.p.w * 1.3, 1)));
      this.fx.wave({ x: a.p.x, y: a.p.y, z: 8, r: 420, k: 1.5, life: 0.7 }); a.flash = c.map(v => v * 1.6); this.mood(c, 1);
    }
    a.bend = f.big ? -0.12 : -0.05;
    this.sound(f.big ? 'slam' : l.types.land ? 'landCard' : 'thud', a.p.x, { vol: f.big ? 1 : 0.5 + size }, a.p.y);
  }
  turned(a) { const p = a.p; p.ry = Math.PI; p.z += 26; a.lift = 30; const l = lookOf(a.o.card); if (l.kind) summon(this.fx, l.kind, p, p.w, l.hues[0], 0.4, stage.room()); this.fx.magic({ x: p.x, y: p.y, z: 12 }, l.hues[0], p.w, 0.6); this.sound('flip', p.x); }

  /** A card changing zones: what leaves the table breaks, burns, fades or flies to its pile. */
  moved({ iid, owner, from, to, died, token, by }) {
    const t = this.t, a = t.actors.get(iid), b = t.boards[owner], mine = t.view?.humanIdx === owner || t.view?.revealHands;
    t.origins.set(iid, { from, owner }); if (t.origins.size > 300) t.origins.delete(t.origins.keys().next().value);
    if (!a) { if (from === 'library' && to === 'hand' && b?.piles.library && !mine) this.courier(b.piles.library, b.hand, owner); return; }
    if (['hand', 'battlefield', 'stack', 'command'].includes(to) && (to !== 'hand' || mine) && !token) {
      if (from === 'battlefield' && to === 'hand' && by && by.o !== a.o) this.sent(a, by, 'return');
      return;
    }
    t.actors.delete(iid); a.el?.classList.remove('fly3'); a.front = true; a.halo = null; a.dim = 1; a.clip = null; a.fly = null;
    const l = lookOf(a.o?.card), room = stage.room(), goal = to === 'hand' ? b?.hand : b?.piles[to === 'library' ? 'library' : to === 'exile' ? 'exile' : 'graveyard'];
    if (from === 'stack') { // a spell that has done its work, or was countered
      if (a.countered) { unmake(this.fx, a.p, a.p.w, room); this.pieces(a, 0, [0.2, 0.7, 2.4], 0, 1.25); this.sound('counter', a.p.x, {}, a.p.y); return; }
      l.hues.forEach((c, i) => this.fx.after(i * 0.1, () => this.fx.magic({ x: a.p.x, y: a.p.y, z: a.p.z - 10 }, c, a.p.w * 0.4, 0.45 * room)));
      this.pieces(a, 1, lift(MAGIC[l.hues[0]].c, 2), 0, 0.8); this.fx.after(0.2, () => this.soul(a.p, goal, MAGIC[l.hues[0]].c)); return;
    }
    if (died || to === 'exile' || (token && to !== 'graveyard')) {
      let wait = Math.max(this.due(a), a.strike ? 0.25 : 0);
      if (from === 'battlefield' && by && by.o !== a.o && !wait) wait = this.sent(a, by, died ? 'destroy' : 'exile');
      if (died) {
        const c = l.kind || l.shape === 'creature'; let how = null;
        this.fx.after(wait, () => {
          const s = room < 0.45 ? 0.4 : 1; how = c ? fall(this.fx, l.kind, a.p, a.p.w, l.hues[0], room * s) : { mode: 0, glow: l.shape === 'enchantment' ? lift(MAGIC[l.hues[0]].c, 2) : BIRTH.red, life: 1.2 };
          this.pieces(a, how.mode, how.glow, 0, how.life); this.breaks(a, how.glow, room);
          this.soul(a.p, b?.piles.graveyard, [0.6, 0.35, 1]); if (room > 0.3) this.sound(FALLS[wayOf(l.kind).dies] || 'shatter', a.p.x, {}, a.p.y);
        });
        t.loose.push({ kind: 'held', a, t: 0, life: wait }); return;
      }
      this.pieces(a, 1, [1.5, 1.7, 2.6], wait, 1.15);
      this.fx.after(wait, () => { this.fx.light({ x: a.p.x, y: a.p.y, z: 90, r: 500, c: [4, 4.6, 7], life: 0.9 }); this.fx.decal({ x: a.p.x, y: a.p.y, r: a.p.w * 1.6, kind: DECAL.circle, c: [0.8, 0.95, 1.5], life: 1.2 }); this.soul(a.p, b?.piles.exile, [0.8, 0.95, 1.5]); this.sound('exile', a.p.x); });
      return;
    }
    if (!goal) return;
    const wait = from === 'battlefield' && by && by.o !== a.o ? this.sent(a, by, 'return') : 0;
    a.t = { x: goal.x, y: goal.y, z: 14, rx: 0, ry: to === 'graveyard' ? 0 : Math.PI, rz: (Math.random() - 0.5) * 0.4, w: goal.w };
    a.fly = { from: { ...a.p }, k: -wait / 0.62, dur: 0.62, big: false, to, slot: to, arc: 90, turns: from === 'hand' ? 1 : 0, tilt: 0.3 };
    t.loose.push({ kind: 'gone', a }); this.sound('discard', a.p.x, {}, a.p.y);
  }
  /** A permanent ended by a spell or ability: that spell's own way of doing it. */
  sent(a, by, way) {
    const e = this.look(by), l = e.look, room = stage.room(2);
    if (l.school === 'wipe') { this.wipe(by, e); return this.due(a); }
    if (l.school === 'burn') return this.due(a);
    e.shown = true; this.mood(MAGIC[l.hues[0]].c, 0.6);
    const wait = doom(this.fx, this.source(by), { x: a.p.x, y: a.p.y, z: 6 }, a.p.w, l, way, room);
    if (room > 0.35) this.sound(way === 'exile' ? 'beam' : way === 'return' ? 'wave' : { W: 'beam', B: 'tendril', U: 'wave', G: 'vines', R: 'fire', C: 'clash' }[l.hues[0]], a.p.x);
    this.t.focus(a.p, 1.04, 0.8);
    return wait;
  }
  /** A face-down card carried from the library to a hand nobody else can see. */
  courier(from, to, owner) {
    const a = this.t.actor(-1, { card: {}, owner, controller: owner }); a.p = { x: from.x, y: from.y, z: 20, rx: 0, ry: Math.PI, rz: 0, w: from.w }; a.t = { x: to.x, y: to.y, z: 10, rx: -0.1, ry: Math.PI, rz: 0, w: to.w * 0.7 };
    a.fly = { from: { ...a.p }, k: 0, dur: 0.5, big: false, to: 'hand', slot: 'hand', arc: 70, turns: 0, tilt: 0.2 }; a.front = true;
    if (this.t.loose.length < 60) this.t.loose.push({ kind: 'gone', a }); this.sound('draw', from.x);
  }
  /** The card itself: broken (0), drawn up in slivers (1) or burnt away (2). */
  pieces(a, mode, glow, wait, life) { this.t.loose.push({ kind: 'shard', mode, a, t: -wait, life, glow, push: a.strike ? [0, 0, 0] : [(Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, 0] }); }
  breaks(a, glow, room) {
    const p = { x: a.p.x, y: a.p.y, z: Math.max(6, a.p.z) };
    this.fx.sparks(p, lift(glow, 0.5), 24 * room, 340); this.fx.smoke(p, [0.07, 0.05, 0.08], 9 * room, a.p.w * 0.4); this.fx.light({ ...p, z: p.z + 50, r: 460, c: lift(glow, 2.4), life: 0.6 }); this.fx.decal({ x: p.x, y: p.y, r: a.p.w * 1.5, kind: DECAL.crack, c: glow, life: 1.9 }); this.fx.jolt(2 * room);
  }
  /** A wisp that leaves a card and sinks into its pile. */
  soul(from, pile, c) {
    if (!pile) return;
    this.fx.mover({ a: { x: from.x, y: from.y, z: Math.max(10, from.z) }, b: { x: pile.x, y: pile.y, z: 12 }, h: 110, life: 0.7, t: -0.25, ease: 1, step: q => { this.fx.part({ ...q, s: 13, s1: 3, c: lift(c, 1.5), life: 0.5 }); if (Math.random() < 0.3) this.fx.part({ ...q, vz: -20, s: 3, c: lift(c, 2.4), shape: SHAPE.glint, life: 0.7 }); }, hit: q => this.fx.decal({ x: q.x, y: q.y, z: 0.8, r: 60, kind: DECAL.ring, c, life: 0.5 }) });
  }

  // ---------- fights
  attacked({ o, p, foe, at }) {
    const t = this.t, a = t.actors.get(o.iid), to = (at && t.actors.get(at.iid)?.p) || t.boards[foe]?.av; if (!a) return;
    const room = stage.room(), c = linear(p.color), l = lookOf(o.card);
    a.lift = 22; a.rear = 1; this.fx.decal({ x: a.t.x, y: a.t.y, r: a.t.w * 1.3, kind: DECAL.ring, c: lift(c, 1.6), life: 0.6 });
    if (to) this.fx.decal({ x: to.x, y: to.y, z: 1.4, r: at ? to.w * 1.2 : (to.r || 40) * 2, kind: DECAL.target, c: lift(c, 1.7), life: 1.5 });
    if (this.crowd++ < 3 && room > 0.4) this.fx.after(this.crowd * 0.09, () => this.sound(CRY[wayOf(l.kind).cry] || 'growl', a.p.x, { vol: 0.5, rate: l.big ? 0.8 : 1.1 }));
  }
  blocked({ o }) {
    const a = this.t.actors.get(o.iid); if (!a) return;
    a.lift = 16; const room = stage.room(); this.fx.dome({ x: a.t.x, y: a.t.y, z: 0, r: a.t.w * 0.9, c: [0.3, 0.75, 1.7], kind: 1, life: 0.9 });
    if (room > 0.4) this.sound('barrier', a.p.x, { vol: 0.5 });
  }
  /** While attackers stand ready: how much unblocked power faces each player, over that player's portrait. */
  tally() {
    const t = this.t, g = t.view?.g; if (!g) return; const old = this.fx.words.filter(w => w.kind === 'tally'), sum = new Map();
    if (g.phase === 'combat' && this.strikeKey !== `${g.turn}|${g.combatStep12 || ''}`) for (const p of g.players) for (const o of p.battlefield) if (o.attacking != null && !o.attackingObj && !o.blockedBy?.length) sum.set(o.attacking, (sum.get(o.attacking) || 0) + Math.max(0, g.power(o) || 0));
    const key = [...sum].map(x => x.join(':')).join('|'); if (!old.length && !key) return;
    if (key === this.tallied && old.length && old[0].t < 20) return; this.tallied = key;
    this.fx.words = this.fx.words.filter(w => w.kind !== 'tally');
    for (const [i, n] of sum) { const b = t.boards[i]; if (b && n > 0) this.fx.word({ kind: 'tally', x: b.av.x, y: b.av.y + b.av.r * 0.2, z: 34, text: String(n), small: 'Incoming', c: [1, 0.3, 0.14], size: 40, life: 30, t: old.length ? 0.5 : 0 }); }
  }
  /** Attackers strike as combat damage is dealt, each in its kind's way; the numbers wait for the blow. */
  charge() {
    const t = this.t, g = t.view.g, key = `${g.turn}|${g.combatStep12 || ''}`;
    if (g.phase !== 'combat' || key === this.strikeKey) return;
    const men = g.players.flatMap(p => p.battlefield.filter(o => o.attacking != null)); if (!men.length) return;
    this.strikeKey = key; this.tally(); this.blows.clear(); this.crowd = 0; this.mood([1, 0.2, 0.08], 0.7);
    const room = men.length > 8 ? 0.45 : 1;
    men.forEach((o, i) => {
      const a = t.actors.get(o.iid); if (!a || a.fly) return;
      const shield = o.blockedBy?.[0], q = shield ? t.actors.get(shield.iid)?.p : o.attackingObj?.zone === 'battlefield' ? t.actors.get(o.attackingObj.iid)?.p : t.boards[o.attacking]?.av; if (!q) return;
      const l = lookOf(o.card), kind = l.kind || 'warrior', way = wayOf(kind), wait = (i % 5) * 0.035, foe = { x: q.x, y: q.y, z: 22 }, pow = g.power(o) || 0, color = linear(g.players[o.controller].color), land = wait + way.pace * CONTACT;
      a.strike = { k: -wait / way.pace, dur: way.pace, kind, x: foe.x, y: foe.y, reach: shield ? 0.78 : 0.86 };
      this.blows.set(o.iid, t.time + land); for (const b of o.blockedBy || []) this.blows.set(b.iid, t.time + land);
      const seat = o.blockedBy?.length ? null : `p${o.attacking}`; if (seat) this.blows.set(seat, Math.max(this.blows.get(seat) || 0, t.time + land));
      this.fx.after(wait, () => strikeTrail(this.fx, kind, a.t, foe, l.hues[0], way.pace, room));
      this.fx.after(land, () => {
        strikeLands(this.fx, kind, foe, l.hues[0], color, pow, room); if (i < 4) this.sound(HITS[way.strike] || (shield ? 'clash' : 'strike'), foe.x, { vol: clamp(0.6 + pow * 0.06, 0.6, 1) }, foe.y);
        for (const b of o.blockedBy || []) { const x = t.actors.get(b.iid); if (x) { const d = Math.hypot(x.t.x - a.t.x, x.t.y - a.t.y) || 1; x.knock = { x: (x.t.x - a.t.x) / d * Math.min(30, 8 + pow * 2), y: (x.t.y - a.t.y) / d * Math.min(30, 8 + pow * 2) }; } }
        const av = !shield && t.boards[o.attacking]; if (av) av.shock = 1;
        // trample: the rest goes on to the player
        if (shield && g.has?.(o, 'trample')) { const w = t.boards[o.attacking]?.av; if (w) this.fx.ray({ path: arc(foe, { x: w.x, y: w.y, z: 14 }, 26, 14), kind: RAY.stream, w: 13, c: lift(color, 1.8), life: 0.45, grow: 0.16 }); }
      });
    });
    const f = men.length === 1 ? t.actors.get(men[0].iid)?.strike : null; t.focus(f ? { x: f.x, y: f.y, z: 0 } : { x: t.W / 2, y: t.H * 0.5, z: 0 }, 1.06, 0.8);
  }
  damaged({ iid, n, by }) {
    const t = this.t, a = t.actors.get(iid), war = !by && t.view.g.phase === 'combat'; if (war) this.charge(); if (!a) return;
    const hurt = () => { a.flash = [2.4, 0.25, 0.15]; a.lift = 14; a.flinch = 1; this.number(a.p, `-${n}`, [1, 0.16, 0.12], clamp(24 + n * 2, 26, 60)); };
    if (by && by.o?.iid !== iid) { a.hitAt = t.time + this.aim(by, { x: a.p.x, y: a.p.y, z: 12 }, hurt); return; }
    const wait = war ? clamp((this.blows.get(iid) || t.time + 0.2) - t.time, 0, 0.8) : 0; a.hitAt = t.time + wait;
    this.fx.after(wait, () => { hurt(); if (!wait) this.fx.sparks({ x: a.p.x, y: a.p.y, z: 14 }, [1, 0.3, 0.12], 16 * stage.room(), 280); });
  }
  life({ p, d, by }) {
    const t = this.t, b = t.boards[p]; if (!b || !d) return;
    const war = !by && d < 0 && t.view.g.phase === 'combat'; if (war) this.charge();
    const at = { x: b.av.x, y: b.av.y, z: 14 }, num = { x: b.life.x + b.life.w / 2, y: b.life.y + b.life.h / 2, z: 20 };
    const show = () => {
      if (d < 0) { this.fx.wound(at, -d); b.shock = 1; this.number(num, String(d), [1, 0.14, 0.12], clamp(34 + -d * 2, 36, 92)); if (-d >= 8) { this.fx.wave({ ...at, r: 330, k: 1.1, life: 0.5 }); t.focus(at, 1.05, 0.7); } }
      else { this.fx.heal(at, d); this.number(num, `+${d}`, [0.2, 1, 0.42], clamp(34 + d * 1.5, 36, 80)); }
    };
    if (d < 0 && by && this.look(by).look.school === 'burn') { this.aim(by, at, show); return; }
    this.fx.after(war ? clamp((this.blows.get(`p${p}`) || t.time + 0.2) - t.time, 0, 0.8) : 0, show);
  }
  number(p, text, c, size) {
    // (several numbers at one spot fan out beside each other)
    const n = this.fx.words.filter(w => w.kind === 'number' && w.t < 0.7 && Math.abs((w.at ?? w.x) - p.x) < 8 && Math.abs(w.y - p.y) < 60).length;
    if (n < 7) this.fx.word({ at: p.x, x: p.x - n * size * 1.15 * this.fx.big, y: p.y, z: (p.z || 0) + 30, text, c, size, life: 1.35 });
  }
  counters({ o, n }, up) {
    const a = this.t.actors.get(o.iid); if (!a) return; const room = stage.room(), c = up ? MAGIC.G.c2 : [0.7, 0.25, 1.2], w = a.p.w;
    a.lift = up ? 12 : 5; this.fx.decal({ x: a.p.x, y: a.p.y, r: w * 1.1, kind: DECAL.ring, c, life: 0.6 });
    this.fx.many(Math.min(18, 7 + n * 2) * room, i => ({ x: a.p.x + (Math.random() - 0.5) * w, y: a.p.y + (Math.random() - 0.3) * w, z: up ? 8 : 60, vz: up ? 150 : -90, s: 5, c: lift(c, 2), shape: i % 3 ? SHAPE.streak : SHAPE.glint, stretch: 0.03, life: 0.6 }));
    if (room > 0.5) this.sound(up ? 'tick' : 'removal', a.p.x, { vol: up ? 0.7 : 0.3 });
  }
  /** Mana leaves a land or a mana stone as it is tapped. */
  tapped({ o }) {
    const a = this.t.actors.get(o.iid), l = lookOf(o.card); if (!a || !(l.types.land || (l.types.artifact && o.fx?.mana))) return;
    const room = stage.room(0.4), h = l.hues.length === 1 ? l.hues[0] : l.hues[Math.floor(Math.random() * l.hues.length)];
    this.fx.many(6 * room, () => ({ cx: a.p.x, cy: a.p.y, x: a.p.x + (Math.random() - 0.5) * a.p.w * 0.5, y: a.p.y + (Math.random() - 0.5) * a.p.w * 0.5, z: 8, vz: 90, swirl: 3, s: 7, s1: 2, c: lift(MAGIC[h].c, 2.2), life: 0.8 })); if (room > 0.6) this.sound('tap', a.p.x, { vol: 0.6 });
  }

  // ---------- the course of the game
  phase(p) { if (p === 'combat') { this.sound('phase', undefined, { vol: 0.8, rate: 0.8 }); this.mood([1, 0.22, 0.08], 0.45); } else if (/^main/.test(p)) this.sound('phase', undefined, { vol: 0.4 }); }
  turn(p) {
    const t = this.t, b = t.boards[p.idx]; if (!b) return;
    const turn = t.view?.g.turn;
    this.reel.stop('turn'); // (a new turn's title takes the old one's place)
    this.reel.add({ key: 'turn', rank: RANK.turn, life: 1.75, wait: 0.8, end: () => this.untitle('turn'), start: () => this.title('turn', p.name, `Turn ${turn}`, lift(linear(p.color).map(v => 0.25 + v * 0.9), 1), 1.75) });
    this.fx.light({ x: b.x + b.w / 2, y: b.y + b.h / 2, z: 160, r: 800, c: b.color.map(v => v * 5), life: 1.2 });
    this.fx.decal({ x: b.av.x, y: b.av.y, r: 130, kind: DECAL.circle, c: b.color.map(v => v * 1.4), life: 1.6 });
    this.mood(b.color, 0.35);
  }
  combo(d) {
    const t = this.t, mid = { x: t.W / 2, y: t.H / 2, z: 2 }, c = linear(d.p.color), R = Math.min(t.W, t.H);
    if (d.stage === 'fizzle') { this.reel.stop('combo'); this.fx.smoke(mid, [0.1, 0.1, 0.12], 26 * stage.room(), 90); this.sound('removal'); return; }
    if (d.stage === 'start') { this.fx.decal({ ...mid, r: R * 0.24, kind: DECAL.circle, c, life: 1.4 }); this.sound('ability', undefined, { vol: 0.6 }); return; }
    // (the same loop again, or its result after its beginning, adds a ring to the scene that is already there)
    const ring = n => { if (n < 7) this.fx.decal({ ...mid, r: R * (0.2 + 0.06 * n), kind: DECAL.circle, c: lift(c, 1.5), life: 1.6, rot: n }); if (n < 4) this.fx.wave({ ...mid, r: R * 0.6, k: 0.8, life: 0.6 }); this.mood(c, 1); };
    this.reel.add({ key: 'combo', rank: RANK.combo, life: 2, wait: 2, again: ring, start: n => { this.fx.portal(mid, c, R * 0.34); this.sound('portal'); ring(n); t.focus(mid, 1.07, 1.6); } });
  }
  /** Seconds until the blows now falling on this seat have landed (0 outside combat). */
  landing(seat) { const at = this.blows.get(`p${seat}`) || 0; return this.t.view?.g.phase === 'combat' ? clamp(at - this.t.time, 0, 1.2) : 0; }
  /** A player is out: shown when the blow that did it has landed. */
  eliminated(p) {
    const i = p?.idx ?? p, who = this.t.view?.g.players[i], b = this.t.boards[i], key = `fall${i}`; if (!b) return;
    this.fx.after(this.landing(i), () => this.reel.add({ key, rank: RANK.fall, life: 1.5, wait: 4, end: () => this.untitle(key), start: () => { this.title(key, who?.name || '', 'is out of the game', [1.2, 0.3, 0.16], 1.5); this.ruin(b); } }));
  }
  ruin(b) {
    const at = { x: b.av.x, y: b.av.y, z: 10 };
    this.fx.slam(at, 150, 1, [1, 0.3, 0.1]); this.fx.wave({ ...at, r: 560, k: 1.7, life: 0.8 }); this.fx.smoke(at, [0.06, 0.05, 0.06], 30, 60);
    for (let i = 0; i < 6; i++) this.fx.after(0.1 + i * 0.09, () => this.fx.decal({ x: b.x + b.w * Math.random(), y: b.y + b.h * Math.random(), r: 170, kind: DECAL.crack, c: [1.6, 0.4, 0.1], life: 2.6 }));
    this.sound('elimination', at.x, {}, at.y); this.t.focus(at, 1.07, 1.3); this.mood([1, 0.15, 0.05], 1);
  }
  over(w) {
    const g = this.t.view.g, seats = g.players.filter(p => p.lost).map(p => p.idx), last = Math.max(0, ...seats.map(i => this.landing(i)));
    // the last blow falls slowly, with the camera on the one it falls on; the ending waits for it
    if (last > 0.05) { const i = seats.find(x => this.landing(x) === last) ?? seats[0], av = this.t.boards[i]?.av; this.reel.add({ key: 'blow', rank: RANK.blow, life: last + 0.3, start: () => { this.t.slowMotion(0.4, last / 0.4 + 0.2); if (av) this.t.focus({ x: av.x, y: av.y, z: 0 }, 1.12, last + 0.4); } }); }
    this.fx.after(last ? last + 0.35 : 0, () => this.reel.add({ key: 'over', rank: RANK.over, life: 5, start: () => this.ending(w) }));
  }
  /** Won, lost, or somebody else's win: told from where the person sits, if one plays. */
  outcome(w) {
    const g = this.t.view.g, me = this.t.view.humanIdx, mine = me != null && me >= 0 ? g.players[me] : null;
    if (!w) return ['Draw', 'Nobody wins', 'draw'];
    const won = mine && (w.idx === me || g.winners?.includes(mine));
    return !mine ? [w.name, 'wins the game', 'win'] : won ? ['Victory', g.winners?.length > 1 ? 'Your side wins the game' : 'You win the game', 'win'] : ['Defeat', `${w.name} wins the game`, 'loss'];
  }
  ending(w) {
    const [text, small, how] = this.outcome(w), hue = how === 'win' ? [1.5, 1.05, 0.35] : how === 'loss' ? [0.75, 0.2, 0.2] : [0.7, 0.72, 0.8];
    this.title('over', text, small, hue, 5); this.t.focus({ x: this.t.W / 2, y: this.t.H / 2, z: 0 }, how === 'win' ? 1.05 : 1.02, 3);
    const t = this.t, g = t.view.g, b = w && t.boards[w.idx]; t.mood = { c: b ? b.color : [0.3, 0.3, 0.35], a: 1 };
    for (const a of t.actors.values()) if (a.slot.startsWith('battlefield') && a.o.fx?.type?.creature) { const won = w && (a.o.controller === w.idx || g.winners?.includes(g.players[a.o.controller])); a.cheer = won ? 1 : -1; }
    if (b) for (let i = 0; i < 16; i++) this.fx.after(0.3 + i * 0.34, () => { const x = b.x + b.w * (0.1 + 0.8 * Math.random()); this.fx.firework({ x, y: b.y + b.h * (0.1 + 0.6 * Math.random()), z: 130 + Math.random() * 140 }); if (i % 2 === 0) this.sound('firework', x); });
  }
  /** The keywords of a fighting creature, read again only when the table is laid out. */
  keywords(o) { const g = this.t.view?.g; return new Set(g?.has ? MARKS.filter(k => { try { return g.has(o, k); } catch { return false; } }) : []); }
}
const TOPZ = -3;
/** Creature voices (creatures3.js "cry") as sounds. */
export const CRY = { roar: 'roar', growl: 'growl', choir: 'choir', surge: 'surge', ghost: 'ghost', moan: 'undead', servo: 'servo', surf: 'wave', creak: 'vines', wings: 'wings', skitter: 'skitter', void: 'portal', chant: 'ability', steel: 'steel' };
const FALLS = { burn: 'fire', ash: 'undead', rise: 'ghost', scrap: 'clash', splash: 'splash', leaves: 'vines', feathers: 'wings', topple: 'slam', unravel: 'portal', burst: 'shatter' };
const HITS = { breath: 'fire', slam: 'slam', wave: 'wave', phase: 'ghost', lash: 'tendril', volley: 'surge', burst: 'surge' };
