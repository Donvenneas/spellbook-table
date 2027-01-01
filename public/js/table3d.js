// The 3D table (1.111.0). The page still lays out every board, card and pile, and still takes the clicks, the keyboard
// and the screen reader; this draws them as a real scene: cards with weight and thickness on carved playmats, on a table
// in a candlelit hall, with soft shadows, reflections and glow.
//
// How the two stay together: the camera is the browser's own CSS perspective. Each frame the same matrix goes to the
// page (#table, as matrix3d) and to WebGL, so a card's picture is exactly where its element is, and the element can be
// clicked, focused and read as before. Cards in flight, spells, particles and raised numbers are drawn on a second
// layer in front of the boards. Everything here only watches a game (its events and its state): nothing changes one.
// (Round 14) What happens in the game comes through stage3.js to director3.js, which chooses effects by the card and moves
// the cards here; the battlefields are in arenas3.js. GRAPHICS.md draws the whole picture.
import { mul, move, rotX, rotY, rotZ, scale, apply, invertRigid, cssPerspective, projection, prepare, cardGeo, shardGeo, latheGeo, crystalGeo, mesh, textureStore, target, sceneTarget, shadowTarget, hardware3d, facetGeo, icosahedron, clamp, mix, smooth, backOut, near } from './gl3.js';
import { SHADERS } from './shaders3.js';
import { Effects, MAGIC, SHAPE, DECAL, magicOf, linear, lift, jagged, arc } from './fx3.js';
import { Fx, motionOff } from './fx.js';
import { Sfx } from './sound3.js';
import { ARENAS, arenaFor, propsFor, forArena } from './arenas3.js';
import { lookOf } from './cardlook3.js';
import { idle, strikePose, marks, wayOf } from './creatures3.js';
import { Director } from './director3.js';
import { tempo } from './reel3.js';
import { glare, Pace, SIZES, levelFor, middle, picturesFor, GpuTimer, Frames, drawGraph } from './steady3.js';
import { store } from './util.js';
import { surfacesFor, TABLES, MATS } from './surfaces3.js';
import { Counters3 } from './counters3.js';

/** @typedef {import('./ui.js').TableView} TableView */
/** @typedef {{ x: number, y: number, z: number }} P3 */

const RATIO = 1.396, TOP = -3; // a card's height for its width; how high the playmats' surface lies
const TILT = { flat: 0, auto: 15, tilted: 25 };
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);

// The hall for each skin: what the table and mats are made of, and its light
const HALLS = {
  '': { top: 'wood094', tint: [0.2, 0.15, 0.135], mat: 'leather037', matTint: [0.3, 0.26, 0.31], metal: [0.83, 0.6, 0.27], key: [0.93, 0.81, 0.63], sky: [0.36, 0.34, 0.37], ground: [0.2, 0.15, 0.13], a: [1, 0.68, 0.34], b: [0.42, 0.5, 1], gem: [0.45, 0.3, 1], rough: 0.42 },
  nightspire: { top: 'rock031', tint: [0.42, 0.47, 0.62], mat: 'leather037', matTint: [0.36, 0.4, 0.58], metal: [0.62, 0.68, 0.82], key: [0.71, 0.81, 1], sky: [0.3, 0.36, 0.49], ground: [0.12, 0.13, 0.2], a: [0.45, 0.66, 1], b: [0.85, 0.7, 0.4], gem: [0.2, 0.55, 1], rough: 0.5 },
  highkeep: { top: 'wood094', tint: [0.3, 0.19, 0.12], mat: 'leather026', matTint: [0.46, 0.4, 0.42], metal: [0.95, 0.72, 0.32], key: [0.99, 0.88, 0.71], sky: [0.43, 0.4, 0.39], ground: [0.24, 0.18, 0.15], a: [1, 0.76, 0.44], b: [1, 0.4, 0.3], gem: [1, 0.3, 0.2], rough: 0.36 },
  brass: { top: 'metal009', tint: [0.4, 0.36, 0.3], mat: 'leather026', matTint: [0.34, 0.44, 0.42], metal: [0.86, 0.62, 0.3], key: [0.93, 0.82, 0.65], sky: [0.33, 0.36, 0.35], ground: [0.18, 0.16, 0.12], a: [1, 0.7, 0.32], b: [0.3, 0.95, 1], gem: [0.2, 0.95, 1], rough: 0.36 },
  vellum: { top: 'wood094', tint: [0.34, 0.29, 0.24], mat: 'leather026', matTint: [0.52, 0.46, 0.38], metal: [0.7, 0.58, 0.4], key: [0.9, 0.82, 0.68], sky: [0.37, 0.36, 0.33], ground: [0.2, 0.17, 0.13], a: [1, 0.78, 0.5], b: [0.8, 0.7, 0.5], gem: [0.9, 0.65, 0.3], rough: 0.5 },
};
const HALO = { pick: [0.12, 1.5, 0.6], chosen: [2, 0.25, 0.3], attack: [2.4, 0.38, 0.12], block: [0.25, 0.75, 2.4], aim: [2, 1.3, 0.25], boss: [0.8, 0.5, 0.12] };
/**
 * Graphics levels. scale: the picture's size against the screen's; samples: edge smoothing; shadow: the shadow picture's
 * size (0 none) and every how many quiet frames it is drawn; amount: particles; bloom, glass (spells mirrored in the
 * ground), life (light over card pictures), waves (rings that bend the picture), props, air (floating particles), sharp (large card pictures).
 */
export const GRAPHICS = {
  ultra: { scale: 1, samples: 8, shadow: 3072, every: 1, amount: 1.3, bloom: 1, glass: 1, life: 1, waves: 1, props: 1, air: 1.4, sharp: 1, real: 1 },
  high: { scale: 1, samples: 4, shadow: 2048, every: 1, amount: 1, bloom: 1, glass: 1, life: 1, waves: 1, props: 1, air: 1, sharp: 1, real: 1 },
  medium: { scale: 0.85, samples: 4, shadow: 1536, every: 2, amount: 0.65, bloom: 1, glass: 0, life: 1, waves: 1, props: 1, air: 0.6, sharp: 1, real: 1 },
  low: { scale: 0.66, samples: 2, shadow: 1024, every: 3, amount: 0.35, bloom: 1, glass: 0, life: 0, waves: 0, props: 0, air: 0.25, sharp: 0, real: 0 },
};
/** the programs that hold a battlefield's own ground and far view */
const PLACED = ['solid', 'room'];
const LEVELS = ['ultra', 'high', 'medium', 'low'];
/** Single settings that go over the level's own ('auto' keeps the level's). */
const OWN = {
  threeShadow: { sharp: { shadow: 3072 }, soft: { shadow: 1024 }, off: { shadow: 0 } }, threeBloom: { strong: { bloom: 1.5 }, soft: { bloom: 0.5 }, off: { bloom: 0 } },
  threeParts: { many: { amount: 1.4, air: 1.5 }, some: { amount: 0.6, air: 0.5 }, few: { amount: 0.25, air: 0 } }, threeGlass: { on: { glass: 1 }, off: { glass: 0 } },
  threeAA: { x8: { samples: 8 }, x4: { samples: 4 }, x2: { samples: 2 }, off: { samples: 0 } }, threeTex: { sharp: { sharp: 1 }, small: { sharp: 0 } },
};

/** A card on the table: where it is, where it is going. */
class Actor {
  constructor(iid, o) {
    this.iid = iid; this.o = o; this.slot = ''; this.name = o?.card?.name;
    /** @type {any} */ this.t = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, w: 60 };
    /** @type {any} */ this.p = { ...this.t };
    /** @type {any} */ this.fly = null; /** @type {any} */ this.strike = null;
    this.seen = 0; this.flash = [0, 0, 0]; this.bend = 0; this.twist = 0; this.born = -1; this.halo = null; this.dim = 1; this.gray = 0; this.foil = 0; this.clip = null; this.hover = 0; this.front = false;
    /** @type {any} its counters (counters3.js) */ this.ctrs = null; /** @type {string | undefined} */ this.ctrKey = undefined;
    this.look = lookOf(o?.card); this.edge = null; this.cheer = 0; this.rear = 0; this.flinch = 0; this.hitAt = 0; /** @type {any} */ this.knock = null; /** @type {Set<string>} */ this.kw = new Set(); /** @type {string | null} */ this.idle = null; this.flying = false; this.flyAt = -1;
    this.attacking = false; this.blocking = false; this.chosen = false; this.countered = false;
    /** @type {HTMLElement | null} */ this.el = null; this.order = 0; this.lift = 0; this.vx = 0; this.vy = 0; this.phase = (iid * 0.618 % 1) * 6.283;
  }
}

export class Table3D {
  constructor() {
    /** @type {TableView | null} */ this.view = null;
    this.on = false; this.broken = ''; this.pref = 'auto'; this.mode = 'auto'; this.quality = 'auto'; this.level = 'high'; this.top = TOP;
    /** the level's values with the person's own over them */ this.opt = { ...GRAPHICS.high };
    /** @type {any} */ this.prefs = {}; this.arena = ''; this.arenaPick = 'auto'; this.camMode = 'subtle'; this.camSense = 1; this.limit = 0; this.lively = 'full';
    this.mood = { c: [0, 0, 0], a: 0 }; /** @type {any} */ this.props = null; this.propKey = '';
    /** @type {any} */ this.gl = null;
    this.fx = new Effects(); this.air = new Effects({ max: 400 });
    /** @type {Map<number, Actor>} */ this.actors = new Map();
    /** @type {any[]} */ this.loose = [];
    /** @type {Map<number, any>} */ this.origins = new Map();
    this.cam = { tilt: 0, px: 0, py: 0, zoom: 0, sx: 0, sy: 0 }; this.mouse = { x: 0, y: 0 };
    this.time = 0; this.last = 0; this.laid = 0; this.dirty = true; this.hoverId = 0; this.W = 0; this.H = 0; this.day = 0;
    /** @type {any[]} */ this.boards = [];
    /** @type {any} */ this.M = null; /** @type {any} */ this.inv = null;
    /** Auto's own measurements (steady3.js) */ this.auto = new Pace(); this.shown = new Frames(); /** @type {GpuTimer | null} */ this.timer = null; /** @type {{ s: number, ms: number[], gap: number[] } | null} */ this.trial = null; this.tested = ''; /** @type {HTMLCanvasElement | null} */ this.graph = null; this.sways = true;
    this.frames = 0; /** @type {any} */ this.soon = 0; this.crawl = 0; this.tooSlow = false; /** how fast the pictures run, and a moment shown slowly */ this.pace = 'auto'; this.slowly = { k: 1, left: 0 }; /** the breathing of the place, whatever the pace */ this.calm = 0; this.asked = false; /** 1 down to 0 while a new game's camera comes down to the table */ this.opening = 0; this.first = true; this.css = '';
    this.user = { s: 1, x: 0, y: 0 }; /** @type {any} */ this.eyeOn = null; this.skips = 0; this.fade = 1;
    this.director = new Director(this);
    this.raf = 0;
    /** @type {MutationObserver | null} */ this.eyes = null;
  }

  /** Chooses whether the 3D table shows, from Display's settings; called whenever they change. @param {any} prefs */
  settings(prefs) {
    this.mode = ['on', 'off'].includes(prefs.look_three) ? prefs.look_three : 'auto';
    this.prefs = prefs;
    const was = this.quality, level = this.level, pick = prefs.look_threeQ === 'balanced' ? 'medium' : prefs.look_threeQ, val = (k, list) => (list.includes(prefs['look_' + k]) ? prefs['look_' + k] : list[0]);
    this.quality = LEVELS.includes(pick) ? pick : 'auto';
    // (back to Auto: start from High again and see how it runs)
    this.level = this.quality !== 'auto' ? this.quality : was !== 'auto' ? 'high' : this.level;
    this.camMode = val('threeCam', ['subtle', 'cinematic', 'off']); this.camSense = { low: 0.5, normal: 1, high: 1.8 }[val('threeSense', ['normal', 'low', 'high'])] || 1;
    this.limit = +val('threeFps', ['0', '60', '30', '120']); this.lively = val('threeLife', ['full', 'calm', 'off']); this.pace = val('threePace', ['auto', '0.5', '1', '1.5', '2']);
    this.fx.flash = val('threeFlash', ['full', 'less']) === 'less' ? 0.3 : 1; this.power = { full: 1, calm: 0.6, light: 0.35 }[val('threePower', ['full', 'calm', 'light'])] || 1;
    this.arenaPick = prefs.look_threeArena || 'auto'; this.tablePick = val('threeTable', TABLES); this.matPick = val('threeMat', MATS);
    this.sways = val('threeSway', ['on', 'off']) === 'on'; if (!this.sways) this.camMode = 'off';
    this.fx.big = { normal: 1, large: 1.45, largest: 1.9 }[val('threeNums', ['normal', 'large', 'largest'])] || 1; this.fx.stay = { normal: 1, long: 1.8, longest: 2.8 }[val('threeStay', ['normal', 'long', 'longest'])] || 1;
    this.graphs(val('threeGraph', ['off', 'on']) === 'on');
    if (this.level !== level || this.quality !== was) this.auto.reset();
    this.tune(); this.place();
    this.check();
  }
  /** The level's values, with the single settings a person chose over them. */
  tune() {
    const o = { ...GRAPHICS[this.level] }; for (const [k, v] of Object.entries(OWN)) Object.assign(o, v[this.prefs['look_' + k]]);
    this.opt = o; this.fx.amount = o.amount * (this.power || 1); this.fx.shakes = this.sways ? this.power || 1 : 0; this.propKey = '';
    if (this.gl && this.W) this.size();
  }
  /** One of the four levels at once (the settings, the benchmark). @param {string} level */
  preset(level) { this.quality = this.level = LEVELS.includes(level) ? level : 'high'; this.auto.reset(); this.trial = null; this.tune(); }
  /** The frame graph (Display), over the corner of the table. */
  graphs(on) {
    if (!on) { this.graph?.remove(); this.graph = null; return; }
    if (this.graph) return; const c = this.graph = document.createElement('canvas'); c.width = 400; c.height = 170; c.className = 'graph3'; c.setAttribute('aria-hidden', 'true');
    if (this.on) this.wrap().append(c);
  }
  /** The first game on a graphics card: three seconds at High are timed, and Auto starts there from then on. */
  begin() {
    const gl = this.gl, info = gl.getExtension('WEBGL_debug_renderer_info'), card = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), was = store('ct.gpu3');
    if (this.quality !== 'auto') return;
    if (was?.card === card && LEVELS.includes(was.level)) { this.tested = was.say || ''; if (!this.trialled) { this.trialled = true; this.level = was.level; this.tune(); } return; }
    this.level = 'high'; this.tune(); this.trial = { s: 0, ms: [], gap: [] }; this.trialCard = card; this.trialled = true;
  }
  /** Display's "Check this device": the test again. */
  again() { store('ct.gpu3', null); this.auto.reset(); if (this.on) this.begin(); }
  /** @param {number} raw */
  trying(raw) {
    const q = this.trial; if (!q || this.quality !== 'auto') { this.trial = null; return; }
    if (raw > 0.4) return; q.s += raw; q.gap.push(raw * 1000); if (this.timer?.last) q.ms.push(this.timer.last);
    if (q.s < 3) return;
    // (without the card's own time: a steady sixty a second is all a page can see)
    const ms = q.ms.length > 8 ? middle(q.ms) : middle(q.gap) <= 18 ? 8 : middle(q.gap); this.trial = null; this.level = levelFor(ms);
    this.tested = `tested: ${ms.toFixed(1)} ms for a picture at High`; store('ct.gpu3', { card: this.trialCard, level: this.level, say: this.tested }); this.tune();
  }
  /** Which battlefield this game is played on (arenas3.js): it fades over when it changes. */
  place() {
    if (this.gl && !this.ready()) return; // (called again when they are)
    const g = this.view?.g, o = g?.players[0]?.command?.[0] || g?.players[0]?.battlefield?.[0], hues = o ? (o.card.colorIdentity || o.card.color_identity || lookOf(o.card).hues) : [];
    if (!this.seed || this.seedOf !== g) { this.seedOf = g; const name = String(g?.players?.map(p => p.name + (p.command?.[0]?.card?.name || '')).join('|') || ''); this.seed = [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 99991, 7); this.setArena = null; }
    const to = arenaFor(this.arenaPick, hues, this.seed);
    if ((to !== this.arena || !this.hall) && this.gl && !this.ready(to)) return;
    if (to !== this.arena || !this.hall) { this.arena = to; this.fade = 0; this.air.clear(); this.propKey = ''; this.skin(); Sfx.place(to); }
  }
  /** Are the shaders for this battlefield made? If not, they are asked for and looked at again soon. @param {string} [to] */
  ready(to = this.arena) {
    const gl = this.gl; if (!gl) return false;
    if (gl.isContextLost()) return false;
    let set = this.places.get(to);
    if (!set) { set = {}; for (const k of PLACED) set[k] = prepare(gl, SHADERS[k][0], forArena(SHADERS[k][1], to ? ARENAS[to].n : 0), `${k} ${to || 'hall'}`); this.places.set(to, set); }
    const all = [...Object.values(this.making || {}), ...Object.values(set)];
    if (!all.every(x => x.ready())) { clearTimeout(this.soon); this.soon = setTimeout(() => { this.place(); this.check(); }, 60); return false; }
    try { if (this.making) { for (const [k, x] of Object.entries(this.making)) this.pr[k] = x.done(); this.making = null; } if (this.shownAt !== to) { for (const k of PLACED) this.pr[k] = set[k].done(); this.shownAt = to; } }
    catch (e) { this.broken = 'this graphics card could not draw it.'; console.warn('3D table:', e); if (this.on) this.hide(); return false; }
    return true;
  }
  /** Is the 3D table wanted here and now? Small screens keep the flat table (their boards scroll in one column). */
  wanted() {
    const b = document.body, skin = document.documentElement.dataset.skin;
    if (this.mode === 'off' || this.broken || !this.view || innerWidth <= 1150 || b.classList.contains('contrast')) return false;
    if (this.mode === 'auto' && this.tooSlow) return false;
    if (this.mode === 'auto' && (b.classList.contains('perf') || skin === 'plain')) return false;
    return this.mode === 'on' || hardware3d();
  }
  check() {
    const want = this.wanted();
    if (want && !this.on) this.show(); else if (!want && this.on) this.hide();
    if (this.on) { this.skin(); this.dirty = true; }
  }
  /** What to tell the person in Display. */
  status() {
    if (!this.on && this.gl && !this.broken && this.wanted()) return 'Getting ready: the graphics card is preparing the table.';
    if (this.on) return `On (${this.level}${this.arena ? `, ${ARENAS[this.arena].label}` : ''}${this.quality !== 'auto' ? '' : this.trial ? ', testing your graphics card' : this.tested ? `, ${this.tested}` : ''}).`;
    if (this.broken) return `Off: ${this.broken}`;
    if (this.mode === 'off') return 'Off: the flat table is shown.';
    if (innerWidth <= 1150) return 'Off while the window is narrow.';
    if (document.body.classList.contains('contrast')) return 'Off while High contrast is on.';
    if (this.mode === 'auto' && this.tooSlow) return 'Off: this computer draws it too slowly. Choose On to use it anyway.';
    if (this.mode === 'auto' && !hardware3d()) return "Off: this browser isn't using a graphics card. Choose On to try it anyway.";
    if (this.mode === 'auto') return 'Off with Performance mode or the Plain skin. Choose On to use it with them.';
    return this.view ? '' : 'Starts with the next game.';
  }

  show() {
    try { if (!this.gl) this.setup(); } catch (e) { this.broken = 'this graphics card could not draw it.'; console.warn('3D table:', e); return; }
    this.place(); if (this.broken || !this.ready()) return;
    this.on = true; this.first = true; this.dirty = true;
    const wrap = this.wrap();
    wrap.prepend(this.canvas); wrap.append(this.front); if (this.graph) wrap.append(this.graph);
    this.begin();
    document.body.classList.add('three');
    this.last = 0; cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(t => this.frame(t));
  }
  hide() {
    this.on = false; cancelAnimationFrame(this.raf);
    document.body.classList.remove('three');
    this.canvas?.remove(); this.front?.remove(); this.graph?.remove();
    if (this.view) this.view.els.table.style.transform = '';
    this.css = '';
    document.querySelectorAll('.fly3').forEach(e => e.classList.remove('fly3'));
    this.actors.clear(); this.loose = []; this.fx.clear(); this.air.clear(); this.eyeOn = null;
  }
  wrap() { return /** @type {HTMLElement} */ (/** @type {TableView} */ (this.view).els.table.parentElement); }

  /** A new game's table. @param {TableView} view */
  bind(view) {
    const old = this.view;
    this.view = view;
    // (highlights and marks change between two of the game's updates: look at the cards again when their classes change)
    this.eyes ||= new MutationObserver(() => { this.dirty = true; });
    this.eyes.disconnect(); this.eyes.observe(view.els.table, { subtree: true, attributes: true, attributeFilter: ['class'] });
    this.actors.clear(); this.loose = []; this.origins.clear(); this.fx.clear(); this.boards = []; this.slowly.left = 0; this.first = true; this.dirty = true; this.eyeOn = null; this.user = { s: 1, x: 0, y: 0 };
    const g = view.g; this.opening = (g.turn || 0) <= 1 ? 1 : 0; this.crawl = 0;
    g.on('update', () => { this.dirty = true; });
    this.director.bind(g, () => this.on && this.view === view && !g.clock.ff && g.clock.speed !== 4 && !motionOff());
    this.place();
    if (!old) this.listen();
    this.check();
  }
  listen() {
    addEventListener('resize', () => { this.check(); this.dirty = true; });
    document.addEventListener('pointermove', e => {
      this.mouse.x = e.clientX / innerWidth * 2 - 1; this.mouse.y = e.clientY / innerHeight * 2 - 1;
      const c = this.on && e.target instanceof Element ? /** @type {HTMLElement | null} */ (e.target.closest('.table .card')) : null;
      const id = c ? +(c.dataset.iid || 0) : 0; if (id && id !== this.hoverId) Sfx.play('hover', { pan: this.mouse.x * 0.7 });
      this.hoverId = id;
    }, { passive: true });
    // Esc ends a big moment early (nothing else about the key changes)
    document.addEventListener('keydown', e => { if (this.on && e.key === 'Escape') this.director.reel.stop(); });
    // Alt and the wheel come nearer, Alt and a drag move along, Alt+0 (main.js) goes back; the page's own scrolling is left alone
    document.addEventListener('wheel', e => { if (!this.on || !e.altKey || !(e.target instanceof Element) || !e.target.closest('.table-wrap')) return; e.preventDefault(); const r = this.wrap().getBoundingClientRect(); this.zoom(Math.exp(-e.deltaY * 0.0014 * this.camSense), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    let drag = null;
    document.addEventListener('pointerdown', e => { if (this.on && e.altKey && e.button === 0 && e.target instanceof Element && e.target.closest('.table-wrap') && this.user.s > 1) { drag = { x: e.clientX, y: e.clientY }; e.preventDefault(); e.stopPropagation(); } }, true);
    document.addEventListener('pointermove', e => { if (!drag) return; this.user.x += (e.clientX - drag.x) * this.camSense; this.user.y += (e.clientY - drag.y) * this.camSense; drag = { x: e.clientX, y: e.clientY }; this.holdIn(); });
    document.addEventListener('click', e => { if (drag) { drag = null; e.preventDefault(); e.stopPropagation(); } }, true);
    document.addEventListener('scroll', e => { if (this.on && e.target instanceof Element && this.view?.els.table.contains(e.target)) this.dirty = true; }, { capture: true, passive: true });
    new MutationObserver(() => this.check()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-skin', 'data-theme'] });
    new MutationObserver(() => { this.dirty = true; if (this.on !== this.wanted()) this.check(); }).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-camera', 'data-view'] });
  }

  // ---------- WebGL
  setup() {
    this.canvas = document.createElement('canvas'); this.canvas.className = 'three-back'; this.canvas.setAttribute('aria-hidden', 'true');
    this.front = document.createElement('canvas'); this.front.className = 'three-front'; this.front.setAttribute('aria-hidden', 'true');
    this.pen = this.front.getContext('2d');
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = (this.lost || 0) + 1; cancelAnimationFrame(this.raf); });
    this.canvas.addEventListener('webglcontextrestored', () => {
      if ((this.lost || 0) > 3) { this.broken = 'the graphics card keeps stopping.'; this.hide(); return; }
      try { this.build(); if (this.on) this.hide(); this.check(); } catch { this.broken = 'the graphics card stopped.'; this.hide(); }
    });
    this.build();
  }
  build() {
    this.blank = null;
    const gl = this.gl = this.canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no WebGL 2');
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no high-range color');
    gl.getExtension('OES_texture_float_linear');
    // (the shaders are made in the background, the ground and the far view for one battlefield at a time; until they are
    // ready the flat table stays, so the page never waits for the graphics card)
    /** @type {Record<string, ReturnType<ReturnType<typeof prepare>['done']>>} */ this.pr = {}; /** @type {Record<string, ReturnType<typeof prepare>> | null} */ this.making = {};
    for (const [k, [v, f]] of Object.entries(SHADERS)) if (!PLACED.includes(k)) this.making[k] = prepare(gl, v, f, k);
    /** @type {Map<string, Record<string, ReturnType<typeof prepare>>>} */ this.places = new Map(); this.shownAt = null;
    this.mCard = mesh(gl, cardGeo(0.055, RATIO, 0.012)); this.mSlab = mesh(gl, cardGeo(0.02, 0.6)); this.mShard = mesh(gl, shardGeo());
    this.mMedal = mesh(gl, latheGeo([[0.94, 0], [1, 0.12], [1, 0.34], [0.93, 0.46], [0.8, 0.36], [0, 0.36]], 56));
    this.mCandle = mesh(gl, latheGeo([[1.5, 0], [1.6, 0.03], [1.5, 0.06], [1, 0.06], [1, 0.95], [0.93, 1], [0.7, 0.965], [0, 0.95]], 28));
    this.mCone = mesh(gl, latheGeo([[0.02, 0], [1, 0], [0, 1]], 24)); this.mCrystal = mesh(gl, crystalGeo());
    this.mDome = mesh(gl, latheGeo(Array.from({ length: 13 }, (_, i) => [Math.cos(i / 12 * Math.PI / 2), Math.sin(i / 12 * Math.PI / 2)]), 40));
    // what stands around the table (arenas3.js, propsFor)
    this.meshes = { candle: this.mCandle, crystal: this.mCrystal, cone: this.mCone, tomb: mesh(gl, boxGeo()), rock: mesh(gl, rockGeo()),
      pillar: mesh(gl, latheGeo([[1.35, 0], [1.35, 0.06], [1.05, 0.09], [0.95, 0.12], [0.84, 0.86], [1, 0.89], [1.3, 0.93], [1.3, 1], [0, 1]], 14)), trunk: mesh(gl, latheGeo([[1.5, 0], [1.05, 0.08], [0.86, 0.3], [0.8, 0.65], [0.62, 1], [0, 1.02]], 9)),
      shroom: mesh(gl, latheGeo([[0.36, 0], [0.26, 0.25], [0.24, 0.6], [1, 0.52], [0.93, 0.72], [0.6, 0.93], [0, 1]], 16)), bowl: mesh(gl, latheGeo([[0.7, 0], [0.6, 0.08], [0.2, 0.16], [0.2, 0.6], [0.75, 0.74], [1, 1], [0.88, 1], [0.6, 0.8], [0, 0.78]], 18)) };
    this.ctr = new Counters3(this);
    this.instBuf = gl.createBuffer(); this.inst = new Float32Array(24 * 400);
    this.empty = gl.createVertexArray();
    // particles: one buffer, sixteen numbers each
    this.sparkData = new Float32Array(16 * 6000); this.sparkVao = gl.createVertexArray(); this.sparkBuf = gl.createBuffer();
    gl.bindVertexArray(this.sparkVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.sparkBuf); gl.bufferData(gl.ARRAY_BUFFER, this.sparkData.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(i, 1); }
    this.ribVao = gl.createVertexArray(); this.ribBuf = gl.createBuffer();
    gl.bindVertexArray(this.ribVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.ribBuf);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
    gl.bindVertexArray(null);
    this.tex = textureStore(gl, picturesFor(/** @type {any} */ (navigator).deviceMemory), () => { this.dirty = true; }, true); this.timer = new GpuTimer(gl);
    // (the picture that stands in when shadows are off: made here, as making one in the middle of a frame would redirect it)
    this.blank = shadowTarget(gl, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.targets = null; this.shadow = null; this.backKey = ''; this.backTex = null;
    /** @type {Map<string, any>} */ this.made = new Map();
    this.hall = null; this.skin();
  }
  skin() {
    if (!this.gl) return;
    const s = document.documentElement.dataset.skin || '';
    this.hall = { ...(HALLS[s] || HALLS['']), n: 0, shaft: lift((HALLS[s] || HALLS['']).a, 0.05), haze: [0, 0, 0], grade: [1.04, 1, 0.96], flame: [1.5, 0.62, 0.14] };
    if (this.arena) { const A = ARENAS[this.arena]; Object.assign(this.hall, { ...A, tint: [1, 1, 1], shaft: lift(A.shaft, 0.085), haze: lift(A.haze, 0.1) }); }
    this.dirty = true;
    // The card back: the chosen one (a CSS background) drawn into a picture, with a raised frame painted round it
    const css = getComputedStyle(document.body).getPropertyValue('--card-back').trim();
    if (css && css !== this.backKey) { this.backKey = css; this.paintBack(css); }
  }
  paintBack(css) {
    const w = 256, h = 357, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
    const frame = () => {
      x.strokeStyle = 'rgba(20,12,6,.9)'; x.lineWidth = 16; x.strokeRect(8, 8, w - 16, h - 16);
      const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f3d88f'); g.addColorStop(0.5, '#8d6424'); g.addColorStop(1, '#e9c572');
      x.strokeStyle = g; x.lineWidth = 3; x.strokeRect(17, 17, w - 34, h - 34); x.lineWidth = 1.5; x.strokeRect(23, 23, w - 46, h - 46);
      for (const [i, j] of [[23, 23], [w - 23, 23], [23, h - 23], [w - 23, h - 23]]) { x.fillStyle = g; x.beginPath(); x.moveTo(i, j - 9); x.lineTo(i + 9, j); x.lineTo(i, j + 9); x.lineTo(i - 9, j); x.fill(); }
      const old = this.backTex; this.backTex = this.tex.upload(c); if (old) this.gl.deleteTexture(old); this.dirty = true;
    };
    const g0 = x.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, h * 0.6); g0.addColorStop(0, '#a86a2c'); g0.addColorStop(0.35, '#5a3517'); g0.addColorStop(1, '#2c1a0c');
    x.fillStyle = g0; x.fillRect(0, 0, w, h); frame();
    const img = new Image();
    img.onload = () => { if (css !== this.backKey) return; try { x.drawImage(img, 0, 0, w, h); x.getImageData(0, 0, 1, 1); frame(); } catch { /* this browser won't draw page styles into a picture: the leather back stays */ } };
    const safe = css.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${w}px;height:${h}px;background:${safe}"></div></foreignObject></svg>`)}`;
  }
  /** A picture drawn once and kept: raised words and numbers, and the face of a card that has no image. */
  drawn(key, make) {
    let e = this.made.get(key);
    if (!e) {
      const c = make(); e = { tex: this.tex.upload(c), w: c.width, h: c.height }; this.made.set(key, e);
      if (this.made.size > 90) { const [k, old] = /** @type {any} */ (this.made.entries().next().value); this.gl.deleteTexture(old.tex); this.made.delete(k); }
    }
    return e;
  }
  words(text, small = '') {
    return this.drawn(`t:${text}|${small}`, () => {
      const c = document.createElement('canvas'), x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
      const f = `900 96px Cinzel, Georgia, serif`, f2 = '700 44px Cinzel, Georgia, serif';
      x.font = f; const w = x.measureText(text).width; x.font = f2; const w2 = small ? x.measureText(small).width : 0;
      c.width = Math.min(2048, Math.ceil(Math.max(w, w2)) + 40); c.height = small ? 190 : 136;
      const y = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')); y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillStyle = '#fff'; y.lineJoin = 'round';
      if (small) { y.font = f2; y.fillText(small, c.width / 2, 34, c.width - 20); }
      y.font = f; y.fillText(text, c.width / 2, small ? 118 : 72, c.width - 20);
      return c;
    });
  }
  plainFace(card) {
    return this.drawn(`c:${card.name}|${card.power ?? ''}/${card.toughness ?? ''}`, () => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 357; const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
      const m = MAGIC[magicOf(card)[0]].c.map(v => Math.round(90 + 130 * Math.sqrt(v)));
      x.fillStyle = '#17130f'; x.fillRect(0, 0, 256, 357); x.fillStyle = `rgb(${m})`; x.fillRect(12, 12, 232, 333);
      x.fillStyle = 'rgba(20,16,12,.35)'; x.fillRect(22, 56, 212, 150); x.fillStyle = '#f4ead2'; x.fillRect(20, 20, 216, 30); x.fillRect(20, 214, 216, 112);
      x.fillStyle = '#1b140c'; x.font = '700 18px Inter, sans-serif'; x.fillText(card.name, 26, 41, 204); x.font = '14px Inter, sans-serif'; x.fillText(card.typeLine || '', 26, 236, 204);
      if (card.power != null) { x.font = '900 30px Inter, sans-serif'; x.textAlign = 'right'; x.fillText(`${card.power}/${card.toughness}`, 230, 316); }
      return c;
    });
  }
  size() {
    const gl = this.gl, q = this.opt, dpr = Math.min(2, devicePixelRatio || 1) * q.scale * SIZES[this.auto.size];
    const w = Math.max(16, Math.round(Math.min(this.W * dpr, 3000))), h = Math.max(16, Math.round(w * this.H / this.W));
    if (this.targets && this.targets.w === w && this.targets.h === h && this.targets.key === `${q.samples}|${q.shadow}`) return;
    if (this.targets) { this.targets.scene.free(); this.targets.bloom.forEach(b => b.free()); this.targets.glass.free(); this.shadow?.free(); }
    this.canvas.width = this.front.width = w; this.canvas.height = this.front.height = h;
    const samples = Math.min(q.samples, gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)?.[0] || 0), bloom = [];
    for (let i = 1; i <= 5; i++) bloom.push(target(gl, Math.max(2, w >> i), Math.max(2, h >> i)));
    const scene = sceneTarget(gl, w, h, samples);
    if (!scene.ok) throw new Error('no render target');
    this.targets = { w, h, key: `${q.samples}|${q.shadow}`, scene, bloom, glass: target(gl, bloom[1].w, bloom[1].h) }; this.shadow = q.shadow ? shadowTarget(gl, q.shadow) : null; this.shaded = false;
    // (a new depth picture must not stay where the next draw looks for a color: Firefox refuses that draw)
    gl.bindTexture(gl.TEXTURE_2D, null);
  }

  // ---------- reading the page
  /** An element's box on the table, before the camera's tilt. @param {HTMLElement} el @param {Map<any, any>} known */
  box(el, known) {
    const op = /** @type {HTMLElement | null} */ (el.offsetParent), table = /** @type {TableView} */ (this.view).els.table;
    let x = el.offsetLeft, y = el.offsetTop;
    if (op && op !== table) {
      let b = known.get(op);
      if (!b) { b = this.box(op, known); b = { x: b.x + op.clientLeft, y: b.y + op.clientTop }; known.set(op, b); }
      x += b.x; y += b.y;
    }
    // (scrolled rows between the element and its offset parent)
    for (let p = el.parentElement; p && p !== table; p = p.parentElement) { if (p.scrollTop) y -= p.scrollTop; if (p.scrollLeft) x -= p.scrollLeft; if (p === op) break; }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  }
  /** Where a point of the scene is seen, in pixels from the corner of the table's window. */
  toScreen(x, y, z = 0) { const p = apply(this.VP, x, y, z); return { x: (p[0] + 1) / 2 * this.W, y: (1 - p[1]) / 2 * this.H }; }
  /** A point on the glass (page pixels in the table's area) at height z above the screen, as a point of the table. */
  fromScreen(sx, sy, z = 0) {
    const c = this.lens, k = (c.p - z) / c.p;
    const [x, y, zz] = apply(this.inv, c.ox + (sx - c.ox) * k, c.oy + (sy - c.oy) * k, z);
    return { x, y, z: zz };
  }
  /** Where an element is on the table, or null when it isn't shown. @param {any} el @returns {P3 & { w: number } | null} */
  at(el) {
    if (!el?.isConnected || !this.inv) return null;
    if (this.view?.els.table.contains(el)) { const b = this.box(el, new Map()); return { x: b.x + b.w / 2, y: b.y + b.h / 2, z: 6, w: b.w }; }
    const r = el.getBoundingClientRect(), q = this.wrap().getBoundingClientRect();
    return { ...this.fromScreen(r.left + r.width / 2 - q.left, r.top + r.height / 2 - q.top, 120), w: r.width };
  }

  /** The table's window has a new size. */
  fit(W, H) {
    if (W === this.W && H === this.H) return;
    this.W = W; this.H = H; this.dirty = true; this.settled = false;
    if (this.gl && W > 10 && H > 10) this.size();
  }
  layout() {
    const view = /** @type {TableView} */ (this.view), g = view.g, wrap = this.wrap(), known = new Map();
    this.fit(wrap.clientWidth, wrap.clientHeight);
    this.laid = this.time; this.dirty = false; this.frames++;
    const seen = this.frames, choosing = document.body.classList.contains('choosing'), snap = this.first || g.clock.ff || g.clock.speed === 4 || motionOff();
    this.boards = view.boards.map((b, i) => {
      const r = this.box(b.el, known), was = this.boards[i], p = b.p;
      const av = /** @type {HTMLElement} */ (b.el.querySelector('.avatar')), a = this.box(av, known);
      const piles = {};
      for (const z of ['library', 'graveyard', 'exile']) { const e = b.n[z].parentElement; if (e?.offsetWidth) { const q = this.box(e, known); piles[z] = { x: q.x + q.w / 2, y: q.y + q.h / 2, w: Math.min(q.w * 0.94, q.h / RATIO * 0.94), n: p[z].length, top: p[z][p[z].length - 1] }; } }
      const hand = this.box(b.hand, known), backs = [];
      b.hand.querySelectorAll('.back').forEach(e => { const q = this.box(/** @type {HTMLElement} */ (e), known); if (q.w && q.x < hand.x + hand.w - 4) backs.push({ x: q.x + q.w / 2, y: q.y + q.h / 2, w: q.w }); });
      const m = /url\("?(.+?)"?\)$/.exec(av.style.backgroundImage || ''), art = p.command[0]?.card?.art || p.avatar || p.art || (m && m[1]);
      return { ...r, p, el: b.el, av: { x: a.x + a.w / 2, y: a.y + a.h / 2, r: a.w * 0.56, url: m ? m[1] : art }, piles, backs, art, hand: { x: hand.x + hand.w / 2, y: hand.y + hand.h / 2, w: 44, box: hand }, color: linear(p.color), glow: was?.glow || 0, lost: was?.lost || 0, life: this.box(b.life, known) };
    });
    // every card the page shows
    this.fitCards(view);
    /** @type {Map<any, any>} */ const clips = new Map();
    let order = 0;
    const put = (iid, el, slot, t) => {
      const o = g.objects.get(iid); if (!o) return;
      let a = this.actors.get(iid);
      const fresh = !a;
      if (!a) { a = new Actor(iid, o); this.actors.set(iid, a); }
      a.seen = seen; a.o = o; a.order = order++;
      const flipped = !fresh && a.name !== o.card.name; a.name = o.card.name;
      if (a.el !== el) { a.el?.classList.remove('fly3'); a.el = el; if (a.fly && slot !== 'spot') el.classList.add('fly3'); }
      a.t = t; if (a.look !== lookOf(o.card)) a.look = lookOf(o.card);
      if (fresh) this.director.arrive(a, slot, snap);
      else if (a.slot !== slot) { if (snap) a.p = { ...t }; else this.director.launch(a, slot); }
      else if (flipped && !snap) this.director.turned(a);
      if (a.fly) a.fly.slot = slot;
      this.ctr?.lay(a, snap);
      a.slot = slot;
    };
    for (const [iid, el] of view.cards) {
      if (!el.isConnected || !el.offsetWidth) continue;
      const o = g.objects.get(iid); if (!o) continue;
      const r = this.box(el, known), cl = el.classList, hand = !!el.closest('.handrow'), cmd = !hand && !!el.closest('.cmdzone');
      const tapped = cl.contains('tapped'), tall = r.w * 0.03 + 1;
      const t = { x: r.x + r.w / 2, y: r.y + r.h / 2, z: TOP + tall / 2 + (cl.contains('stacked') ? (order % 40) * 0.12 : 0), rx: 0, ry: o.faceDown ? Math.PI : 0, rz: tapped ? Math.PI / 2 : 0, w: r.w };
      if (hand) { t.rx = -0.16; t.z += r.h * 0.09; }
      put(iid, el, `${hand ? 'hand' : cmd ? 'command' : 'battlefield'}:${el.closest('.board')?.dataset.player}`, t);
      const a = /** @type {Actor} */ (this.actors.get(iid));
      const row = /** @type {HTMLElement | null} */ (el.closest('.field, .handrow'));
      if (row) { let q = clips.get(row); if (!q) { const b = this.box(row, known); q = [b.x - 12, b.y - (hand ? 60 : 12), b.x + b.w + 12, b.y + b.h + (hand ? 12 : 10)]; clips.set(row, q); } a.clip = q; } else a.clip = null;
      a.halo = cl.contains('chosen') ? HALO.chosen : cl.contains('pickable') ? HALO.pick : cl.contains('attacking') ? HALO.attack : cl.contains('blocking') ? HALO.block : cl.contains('aimed') || cl.contains('pointed') || cl.contains('will-tap') ? HALO.aim : cl.contains('commander') ? HALO.boss : null;
      a.attacking = cl.contains('attacking'); a.blocking = cl.contains('blocking'); a.chosen = cl.contains('chosen');
      a.dim = choosing && !cl.contains('pickable') && !cl.contains('chosen') ? 0.42 : tapped ? 0.78 : 1; a.gray = cl.contains('sick') ? 0.16 : 0;
      a.foil = o.isCommander ? 1 : a.look.legend ? 0.4 : 0; a.countered = false; a.edge = o.isCommander ? [1.3, 0.85, 0.3] : null;
      a.idle = !hand && !cmd && a.look.kind && !o.faceDown ? a.look.kind : null; a.kw = a.idle && (a.attacking || a.blocking || g.phase === 'combat') ? this.director.keywords(o) : a.kw; a.flying = !!a.idle && (a.flyAt === g.turn ? a.flying : g.has?.(o, 'flying')); a.flyAt = g.turn;
    }
    // spells and abilities on the stack stand in the air in the middle of the table, facing you
    const q = wrap.getBoundingClientRect();
    view.els.spotlight.querySelectorAll('.spot').forEach(s => {
      const img = /** @type {HTMLElement} */ (s.querySelector('img')), iid = +(/** @type {HTMLElement} */ (s).dataset.iid || 0), r = img.getBoundingClientRect(), w = r.width || 200;
      const c = this.lens, z = 150, k = (c.p - z) / c.p, at = this.fromScreen(r.left + w / 2 - q.left, r.top + w * RATIO / 2 - q.top, z);
      const o = g.objects.get(iid);
      // (an ability's source stays on the table; the spell itself is the card that moves)
      if (!o || this.actors.get(iid)?.seen === seen) { this.echo(iid, at, w * k, seen, o); return; }
      put(iid, /** @type {HTMLElement} */ (s), 'spot', { ...at, rx: -this.cam.tilt, ry: 0, rz: 0, w: w * k });
      const a = this.actors.get(iid);
      if (a) { a.clip = null; a.halo = null; a.dim = 1; a.attacking = a.blocking = a.chosen = false; a.gray = 0; a.foil = 0.5; a.idle = null; a.edge = lift(MAGIC[a.look.hues[0]].c, 1.4); a.countered = s.classList.contains('countered'); if (a.countered) a.gray = 0.9; }
    });
    for (const [iid, a] of this.actors) if (a.seen !== seen) { a.el?.classList.remove('fly3'); this.actors.delete(iid); }
    this.loose = this.loose.filter(x => !(x.kind === 'echo' && x.seen !== seen));
    this.first = false;
  }
  /** The largest cards that fit each board, so its rows never lie over one another (the page's own size is the most). */
  fitCards(view) {
    for (const b of view.boards) {
      const field = /** @type {HTMLElement} */ (b.creatures.closest('.field')), rows = [b.creatures, b.others, b.lands].map(r => [...r.children].reduce((n, e) => n + (e.classList.contains('stacked') ? 0.28 : 1) * (e.classList.contains('tapped') ? 1.42 : 1), 0));
      const top = parseFloat(b.el.style.getPropertyValue('--cw')) || 66, w = field.clientWidth - 30, h = field.clientHeight - 14, key = `${rows.map(n => n.toFixed(1))}|${top}|${w}|${h}`;
      if (b.fit3 === key || w < 60 || h < 40) continue;
      b.fit3 = key; let cw = Math.round(top * 1.15);
      // (creatures have a line of their own; lands share theirs with the artifacts and enchantments, by how many there are)
      const [men, more, lands] = rows, both = more + lands, lines = (n, wide, c) => Math.ceil(n / Math.max(1, Math.floor((wide + 5) / (c + 5))));
      const share = more && lands ? clamp(more / both, 0.28, 0.8) : more ? 1 : 0, need = c => (men ? lines(men, w, c) * (c * RATIO + 5) + 9 : 0) + (both ? Math.max(more ? lines(more, w * share - 14, c) : 0, lands ? lines(lands, w * (1 - share) - 14, c) : 0) * (c * RATIO + 5) + 9 : 0);
      b.others.style.setProperty('--grow', share.toFixed(2)); b.lands.style.setProperty('--grow', (1 - share).toFixed(2));
      while (cw > 30 && need(cw) > h) cw--;
      field.style.setProperty('--cw3', `${cw}px`);
    }
  }
  /** An ability on the stack: a ghost of its source, floating. */
  echo(iid, at, w, seen, o) {
    let e = this.loose.find(x => x.kind === 'echo' && x.iid === iid);
    if (!e) {
      const a = new Actor(iid, o); e = { kind: 'echo', iid, a }; this.loose.push(e);
      const from = this.actors.get(iid)?.p; a.p = from ? { ...from } : { ...at, rx: -this.cam.tilt, ry: 0, rz: 0, w: w * 0.6 };
    }
    e.seen = seen; e.a.front = true; e.a.t = { ...at, rx: -this.cam.tilt, ry: 0, rz: 0, w }; e.a.foil = 0.5;
  }

  /** (director3.js) a card that isn't one of the page's. */
  actor(iid, o) { return new Actor(iid, o); }
  /** (the benchmark) */
  moved(d) { this.director.moved({ by: null, ...d }); }
  /** The flat table's particle bursts (fx.js) are not needed while the 3D table is on: it has its own. @returns {boolean} true when shown */
  burst() { return this.on && !!this.inv; }

  // ---------- the camera
  /** Comes nearer to something for a moment; never while a person is being asked for a decision. */
  focus(p, s = 1.05, hold = 0.8) {
    if (this.camMode === 'off' || !this.VP || motionOff() || document.body.classList.contains('less-motion')) return;
    const k = this.camMode === 'cinematic' ? 2.1 : 1, q = this.toScreen(p.x, p.y, p.z || 0);
    if (this.eyeOn && this.eyeOn.until > this.time && this.eyeOn.s > 1 + (s - 1) * k) return;
    this.eyeOn = { x: clamp(q.x, this.W * 0.08, this.W * 0.92), y: clamp(q.y, this.H * 0.08, this.H * 0.92), s: 1 + (s - 1) * k, until: this.time + hold };
  }
  /** The person's own zoom, about a point of the window. */
  zoom(k, x, y) { const u = this.user, s = clamp(u.s * k, 1, 2.4), r = s / u.s; u.x = x + (u.x - x) * r; u.y = y + (u.y - y) * r; u.s = s; this.holdIn(); }
  holdIn() { const u = this.user; u.x = clamp(u.x, this.W * (1 - u.s), 0); u.y = clamp(u.y, this.H * (1 - u.s), 0); }
  resetView() { this.user = { s: 1, x: 0, y: 0 }; this.eyeOn = null; }

  // ---------- every frame
  frame(now) {
    if (!this.on) return;
    this.raf = requestAnimationFrame(t => this.frame(t));
    const view = this.view, table = view?.els.table, menu = document.getElementById('startMenu'), setup = document.getElementById('setup');
    if (!view || !table?.isConnected || document.hidden || (menu && !menu.hidden) || (setup && !setup.hidden)) { this.last = now; return; }
    if (this.canvas.parentElement !== table.parentElement) { this.wrap().prepend(this.canvas); this.wrap().append(this.front); if (this.graph) this.wrap().append(this.graph); }
    const still = motionOff(), quiet = still || document.body.classList.contains('less-motion'); this.cam.quiet = quiet;
    // nothing going on: half the frames are plenty (and hardly any with Fewer animations)
    const lively = this.fx.alive || this.moving || this.hoverId || this.dirty || !!this.trial;
    const gap = Math.max(lively ? 0 : still ? 400 : 30, this.limit ? 1000 / this.limit - 2 : 0);
    if (now - this.last < gap) return;
    const raw = this.last ? (now - this.last) / 1000 : 0.016, dt = Math.min(0.05, raw);
    this.last = now; this.calm += dt;
    // (the pictures' own speed: the setting, the game's speed, and a slow moment; the game's clock is never touched)
    const go = dt * tempo(this.pace, view.g.clock?.speed) * (this.slowly.left > 0 ? this.slowly.k : 1); this.slowly.left = Math.max(0, this.slowly.left - dt); this.time += go; this.fx.rate = go > 0 && dt > 0 ? go / dt : 1;
    this.adapt(raw, lively); if (this.trial && !still) this.trying(raw);
    try { const t0 = performance.now(); this.advance(go, still, quiet); this.draw(); this.shown.add(raw * 1000, performance.now() - t0); if (this.graph) this.plot(); } catch (e) { this.broken = 'drawing it failed.'; console.warn('3D table:', e); this.hide(); }
  }
  /** The frame graph's words and bars. */
  plot() {
    const x = this.graph?.getContext('2d'), s = this.shown.say(), g = this.timer, T = this.targets; if (!x || !T) return;
    drawGraph(x, this.shown, [`${s.fps.toFixed(0)} a second, slow frames ${s.slow.toFixed(1)} ms, page ${s.work.toFixed(1)} ms`, `${this.level}, ${T.w}x${T.h}, ${this.fx.parts.length} particles, ${this.actors.size} cards`, g?.count ? `card ${g.total.toFixed(1)} ms: ${Object.entries(g.ms).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}` : "the graphics card's time is not told here"]);
  }
  /** Everything on the table moves at k times its speed for so many real seconds. */
  slowMotion(k, seconds) { if (!motionOff()) this.slowly = { k, left: Math.min(2.5, seconds) }; }
  /** Auto graphics: a lighter picture when frames come slowly for a while. */
  adapt(raw, lively) {
    // (nearly half a second a frame, again and again: a computer that can't draw this at any level gets the flat table)
    this.crawl = raw > 0.4 && raw < 6 ? this.crawl + 1 : 0;
    if (this.quality === 'auto' && this.crawl >= 4) { this.crawl = 0; if (this.level !== 'low') { this.level = 'low'; this.tune(); } else if (this.mode === 'auto') { this.tooSlow = true; this.check(); } return; }
    if (this.quality !== 'auto' || !lively || raw > 0.4 || (this.limit && this.limit < 60)) return;
    if (this.trial) return;
    const what = this.auto.frame(raw, this.timer?.total); if (what === 'size') { if (this.gl && this.W) this.size(); }
    else if (what === 'level') { if (this.level === 'low') this.auto.size = SIZES.length - 1; else { this.level = LEVELS[LEVELS.indexOf(this.level) + 1]; this.tune(); } }
  }
  advance(dt, still, quiet) {
    const view = /** @type {TableView} */ (this.view), g = view.g, c = this.cam, body = document.body.dataset;
    // the camera: CSS perspective from just above the middle, the table hinged at its near edge
    const goal = (TILT[/** @type {keyof typeof TILT} */ (this.pref || body.camera || 'auto')] ?? TILT.auto) * Math.PI / 180;
    c.tilt = still || !this.settled ? goal : damp(c.tilt, goal, 5, dt); this.settled = true;
    const sway = quiet || !this.sways ? 0 : 1;
    c.px = damp(c.px, sway * this.mouse.x * 0.011, 3, dt); c.py = damp(c.py, sway * this.mouse.y * -0.009, 3, dt);
    c.push = damp(c.push || 0, 0, 1.1, dt);
    // a new game: the camera comes down to the table out of the far view (the page moves with it, so clicks stay true)
    if (this.opening && this.W) { this.opening = !sway || this.camMode === 'off' ? 0 : Math.max(0, this.opening - dt / 1.5); this.moving = true; }
    const down = smooth(this.opening);
    // (a resized window: the camera fits it in this very frame)
    const box = this.wrap(); if (box.clientWidth !== this.W || box.clientHeight !== this.H) this.fit(box.clientWidth, box.clientHeight);
    const W = this.W || 1, H = this.H || 1, sh = still ? 0 : this.fx.shake, t = this.time;
    const lens = this.lens = { p: Math.max(900, H * 1.9), ox: W / 2, oy: H * 0.32 };
    const tilt = c.tilt + c.py + sway * Math.sin(t * 0.31) * 0.0022, yaw = c.px + sway * Math.sin(t * 0.23) * 0.0022;
    // nearer or further: the person's own zoom, then the event's, together one move of the table towards the eye
    const me = this.user, busy = document.body.classList.contains('your-move') || document.body.classList.contains('choosing'), f = !quiet && this.eyeOn && this.eyeOn.until > this.time && (!busy || g.over) ? this.eyeOn : null;
    c.us = damp(c.us || 1, me.s, 9, dt); c.ux = damp(c.ux || 0, me.x, 9, dt); c.uy = damp(c.uy || 0, me.y, 9, dt);
    c.cs = damp(c.cs || 1, f ? f.s : 1, f ? 4.5 : busy ? 7 : 3, dt); if (c.cs < 1.0004 && !f) { c.cs = 1; c.fx = undefined; }
    if (f) { c.fx = c.fx === undefined ? f.x : damp(c.fx, f.x, 4, dt); c.fy = c.fy === undefined || c.cs === 1 ? f.y : damp(c.fy, f.y, 4, dt); }
    const zs = c.us * c.cs, bx = c.ux * c.cs + (c.fx ?? W / 2) * (1 - c.cs), by = c.uy * c.cs + (c.fy ?? H / 2) * (1 - c.cs);
    const near1 = { x: (bx - lens.ox) / zs + lens.ox, y: (by - lens.oy) / zs + lens.oy, z: lens.p * (1 - 1 / zs) };
    if (zs > 1.001) this.moving = true;
    this.M = mul(mul(mul(move(W / 2 + near1.x + Math.sin(t * 71) * sh, H + near1.y + Math.cos(t * 83) * sh * 0.7, near1.z + (c.push || 0) * sway * 16 - down * H * 0.55), rotX(tilt + down * 0.3)), rotY(yaw)), move(-W / 2, -H, 0));
    this.inv = invertRigid(this.M);
    if (this.dirty || this.time - this.laid > 0.4) this.layout();
    if (!this.W) return;
    const css = `matrix3d(${mul(cssPerspective(lens.p, lens.ox, lens.oy), this.M).map(v => +v.toFixed(6)).join(',')})`;
    if (css !== this.css) { this.css = css; view.els.table.style.transform = css; }
    this.VP = mul(projection(lens.p, lens.ox, lens.oy, W, H), this.M);
    const e = apply(this.inv, lens.ox, lens.oy, lens.p); this.eye = e;
    const r = apply(this.inv, 1, 0, 0), u = apply(this.inv, 0, -1, 0), z = apply(this.inv, 0, 0, 0);
    this.right = [r[0] - z[0], r[1] - z[1], r[2] - z[2]]; this.up = [u[0] - z[0], u[1] - z[1], u[2] - z[2]];

    for (const b of this.boards) { b.glow = damp(b.glow, g.over ? (g.winner === b.p || g.winners?.includes(b.p) ? 1.25 : 0) : g.active === b.p.idx && g.turn > 0 ? 1 : 0, 3.5, dt); b.lost = damp(b.lost, b.p.lost ? 1 : 0, 1.2, dt); b.jolt = damp(b.jolt || 0, b.shock || 0, b.shock ? 30 : 6, dt); b.shock = 0; }
    this.mood.a = damp(this.mood.a, 0, 0.55, dt); this.fade = damp(this.fade, 1, 1.6, dt);
    this.moving = false;
    for (const a of this.actors.values()) { this.pose(a, dt, still); if (a.ctrs && this.ctr?.step(a, dt)) this.moving = true; }
    this.loose = this.loose.filter(x => {
      if (x.kind === 'held') { x.t += dt; this.pose(x.a, dt, still); return x.t < x.life; }
      if (x.kind === 'shard') { x.t += dt; if (x.mode === 2) x.a.p.z += dt * 16; if (x.t < 0) this.pose(x.a, dt, still); return x.t < x.life; }
      const flying = !!x.a.fly; this.pose(x.a, dt, still, x.kind === 'gone'); return x.kind === 'echo' || (flying && !!x.a.fly);
    });
    if (still) { this.fx.clear(); this.air.clear(); }
    // the big moments take their turns; a question to the person ends whatever isn't an ending
    const asks = busy && !g.over; if (asks && !this.asked) this.director.reel.yield(); this.asked = asks;
    if (still) this.director.reel.clear(); else this.director.reel.step(dt);
    this.fx.step(dt); this.air.step(dt);
    const A = this.arena && ARENAS[this.arena], hot = this.hall?.flame;
    if (!quiet && this.opt.air) this.air.motes(W, H, (A ? A.air : 46) * this.opt.air, A ? A.mote : null);
    if (!still && hot) for (const f of this.scenery().flames) if (Math.random() < dt * 20) this.air.part({ x: f.x + (Math.random() - 0.5) * 1.5, y: f.y - 2, z: f.z + TOP, vz: 26, s: 8, s1: 3, c: hot, shape: SHAPE.flame, rot: 0, drag: 0.4, life: 0.42 });
    if (!still && this.lively !== 'off') this.auras(dt);
  }
  /** What clings to a creature: its kind's own air, and the signs of its keywords while it fights. */
  auras(dt) {
    const t = this.time, few = this.actors.size > 60 ? 0.4 : 1;
    for (const a of this.actors.values()) {
      if (!a.idle || a.fly || a.p.w < 34) continue;
      if (a.attacking || a.blocking) marks(this.fx, a.kw, { x: a.p.x, y: a.p.y, z: a.p.z }, a.p.w, t, a.phase, dt);
      if (a.o.tapped && !a.attacking) continue;
      const M = MAGIC[a.look.hues[0]], w = a.p.w, big = a.look.big || a.look.legend ? 1.6 : 1; if (Math.random() > dt * 1.5 * few * big * this.opt.amount) continue;
      const s = AURA[a.look.kind]; if (!s) continue;
      const side = Math.random() < 0.5 ? -1 : 1;
      this.fx.part({ x: a.p.x + side * w * (0.42 + Math.random() * 0.14), y: a.p.y + (Math.random() - 0.35) * w * 1.2, z: a.p.z + 4, vx: side * 6, vz: 18 + Math.random() * 26, s: 4 + Math.random() * 5, s1: 2, c: s[1] || lift(M.c, 1.4), shape: s[0], add: s[2] ?? 1, rot: s[0] === SHAPE.flame || s[0] === SHAPE.soul ? 0 : Math.random() * 6, spin: 1, a: 0.75, life: 0.9 + Math.random() });
    }
  }
  pose(a, dt, still, leaving = false) {
    const p = a.p, t = a.t, time = this.calm;
    if (a.born >= 0) { a.born += dt * 1.9; if (a.born >= 1) a.born = -1; }
    if (still) { a.p = { ...t }; a.fly = null; a.front = a.slot === 'spot'; a.el?.classList.remove('fly3'); a.flash = [0, 0, 0]; return; }
    a.flash = a.flash.map(v => (v < 0.01 ? 0 : v * Math.exp(-dt * 5)));
    a.bend = damp(a.bend, 0, 9, dt); a.twist = damp(a.twist, 0, 7, dt); a.lift = damp(a.lift, 0, 6, dt); a.rear = damp(a.rear, 0, 3, dt); a.flinch = damp(a.flinch, 0, 6, dt);
    if (a.fly) {
      const f = a.fly; f.k += dt / f.dur; this.moving = true;
      if (f.k < 0) return;
      if (f.k >= 1) { if (leaving) { a.fly = null; return; } a.p = { ...a.t }; this.director.landed(a); return; }
      const k = f.big ? (f.k < 0.62 ? smooth(f.k / 0.62) * 0.96 : 0.96 + 0.04 * ((f.k - 0.62) / 0.38) ** 3) : smooth(f.k), x0 = p.x, y0 = p.y;
      // (a big arrival climbs, hangs, and comes down hard)
      const h = f.big ? (f.k < 0.62 ? Math.sin(f.k / 0.62 * Math.PI / 2) : 1 - ((f.k - 0.62) / 0.38) ** 3) : 4 * k * (1 - k);
      p.x = mix(f.from.x, t.x, k); p.y = mix(f.from.y, t.y, k); p.z = mix(f.from.z, t.z, k) + f.arc * h; p.w = mix(f.from.w, t.w, f.to === 'spot' ? backOut(f.k) : k) * (f.big ? 1 + 0.25 * h : 1);
      const bell = Math.sin(Math.PI * k);
      p.rx = mix(f.from.rx, t.rx, k) - bell * (f.big ? 0.5 : 0.28); p.ry = mix(f.from.ry, near(f.from.ry, t.ry), k) + f.tilt * bell + (f.turns ? Math.PI * 2 * smooth(k) : 0); p.rz = mix(f.from.rz, near(f.from.rz, t.rz), k) + bell * f.tilt * 0.5;
      const sp = Math.hypot(p.x - x0, p.y - y0) / Math.max(dt, 0.004);
      a.bend = clamp(sp / 9000, 0, 0.16) * (f.k < 0.5 ? 1 : -0.6); a.twist = f.tilt * bell * 0.35;
      if ((f.big || f.to === 'battlefield') && Math.random() < 0.7) { const c = MAGIC[magicOf(a.o.card)[0]].c; if (this.fx.parts.length < 1500) this.fx.part({ x: p.x + (Math.random() - 0.5) * p.w, y: p.y + (Math.random() - 0.5) * p.w, z: p.z - 4, vz: -20, s: f.big ? 9 : 4.5, c: c.map(v => v * 2), life: 0.55 }); }
      return;
    }
    let x = t.x, y = t.y, z = t.z, rx = t.rx, ry = t.ry, rz = t.rz, w = t.w;
    if (a.slot === 'spot' || a.front) { z += Math.sin(time * 1.7 + a.phase) * 5; y += Math.cos(time * 1.3 + a.phase) * 3; rx = -this.cam.tilt + Math.sin(time * 1.1 + a.phase) * 0.05; ry += Math.sin(time * 0.9 + a.phase) * 0.13 + this.mouse.x * 0.08; }
    else {
      const over = this.hoverId === a.iid && document.body.dataset.motion !== 'still' ? 1 : 0; a.hover = damp(a.hover, over, 13, dt);
      if (a.hover > 0.01) { z += a.hover * (a.slot.startsWith('hand') ? 58 : 30); w *= 1 + 0.13 * a.hover; rx = mix(rx, -0.22, a.hover) ; ry += this.mouse.x * 0.16 * a.hover; this.moving = true; }
      if (a.idle && this.lively !== 'off' && this.cam.quiet !== true) { // its own small movements
        const q = idle(a.idle, time, a.phase, a.flying), k = (a.o.tapped && !a.attacking ? 0.3 : 1) * (this.lively === 'calm' ? 0.45 : 0.85) * (1 - a.hover);
        z += q.z * k; rx += q.rx * k; ry += q.ry * k; rz += q.rz * k;
      }
      if (a.rear > 0.01) { rx += a.rear * 0.35; z += a.rear * 14; }
      if (a.flinch > 0.01) { rz += Math.sin(time * 48) * 0.05 * a.flinch; rx += 0.14 * a.flinch; }
      if (a.cheer > 0) { z += Math.abs(Math.sin(time * 5 + a.phase)) * 22; } else if (a.cheer < 0) { rx += 0.2; }
      if (a.knock) { x += a.knock.x; y += a.knock.y; a.knock.x *= Math.exp(-dt * 9); a.knock.y *= Math.exp(-dt * 9); if (Math.abs(a.knock.x) + Math.abs(a.knock.y) < 0.3) a.knock = null; }
      if (a.attacking) { z += 24 + Math.sin(time * 3.4 + a.phase) * 3.5; rx -= 0.17; }
      if (a.blocking) { z += 17; rx -= 0.1; }
      if (a.chosen) z += 20;
    }
    if (a.strike) {
      const s = a.strike; s.k += dt / s.dur; this.moving = true;
      if (s.k >= 1) a.strike = null;
      else if (s.k > 0) { const q = strikePose(s.kind || 'warrior', s.k, t, s, s.reach); x = t.x + q.x; y = t.y + q.y; z += q.z; rx += q.rx; ry += q.ry; rz += q.rz; p.x = x; p.y = y; p.z = mix(p.z, z, 0.6); a.bend = q.bend; }
    }
    z += a.lift;
    const far = Math.abs(p.x - x) + Math.abs(p.y - y) + Math.abs(p.rz - near(p.rz, rz)) * 40; if (far > 0.6) this.moving = true;
    const turn = Math.abs(near(p.rz, rz) - p.rz);
    p.x = damp(p.x, x, 13, dt); p.y = damp(p.y, y, 13, dt); p.w = damp(p.w, w, 14, dt);
    p.z = damp(p.z, z + Math.min(26, turn * 26), 14, dt); p.rx = damp(p.rx, rx, 12, dt); p.ry = damp(p.ry, near(p.ry, ry), 10, dt); p.rz = damp(p.rz, near(p.rz, rz), 13, dt);
    if (turn > 0.2) a.twist = 0.08;
  }

  // ---------- drawing
  /** What stands around the table here, worked out again when the place or the window changes. */
  scenery() {
    const key = `${this.arena}|${Math.round(this.W)}|${this.opt.props}`;
    if (key !== this.propKey) { this.propKey = key; this.props = propsFor(this.arena, this.W, /** @type {any} */ (this.hall).gem); if (!this.opt.props) this.props.props = this.props.props.filter((p, i) => p.m === 'candle' || p.m === 'bowl' || i % 3 === 0); }
    return this.props;
  }
  propMatrix(p) { return mul(mul(mul(move(p.x, p.y, TOP - 7 + (p.z || 0)), rotY(p.ry || 0)), rotZ(p.rz || 0)), scale(p.s[0], p.s[1], p.s[2])); }
  light() {
    const H = /** @type {any} */ (this.hall), t = this.time, fl = k => 0.86 + 0.09 * Math.sin(t * 9.1 + k) + 0.07 * Math.sin(t * 15.7 + k * 2);
    const L = [{ x: 72, y: 24, z: 190, r: 660, c: H.a.map(v => v * 2.1 * fl(1)) }, { x: this.W - 72, y: 24, z: 190, r: 660, c: H.a.map(v => v * 2.1 * fl(4)) }];
    const b = this.boards.reduce((m, x) => (x.glow > (m?.glow || 0.02) ? x : m), null);
    if (b) L.push({ x: b.x + b.w / 2, y: b.y + b.h * 0.35, z: 150, r: 520, c: b.color.map(v => v * 0.8 * b.glow) });
    // (the strongest at this moment: one that drops out is a faint one, so the light never jumps)
    const far = this.fx.lights.map(l => ({ l, k: this.fx.glow(l) })).filter(e => e.k > 0.004).sort((p, q) => glare(q.l) * q.k - glare(p.l) * p.k);
    for (const { l, k } of far.slice(0, 6 - L.length)) L.push({ ...l, c: l.c.map(v => v * k) });
    const lp = new Array(24).fill(0), lc = new Array(18).fill(0);
    L.slice(0, 6).forEach((l, i) => { lp[i * 4] = l.x; lp[i * 4 + 1] = l.y; lp[i * 4 + 2] = l.z; lp[i * 4 + 3] = l.r; for (let j = 0; j < 3; j++) lc[i * 3 + j] = l.c[j]; });
    const x0 = -160, y0 = -170, q = this.shadow, m = this.mood;
    return { uArena: H.n, uMood: [...m.c, m.a * (this.fx.flash < 1 ? 0.5 : 1)], uGlass: 4, uRes: [this.targets.w, this.targets.h, this.mirrored ? 1 : 0], uVP: this.VP, uEye: this.eye, uKeyDir: [-0.33, -0.46, 0.824], uKeyCol: H.key, uSky: H.sky, uGround: H.ground, uEnvA: H.a, uEnvB: H.b, uLP: lp, uLC: lc, uShadow: 0, uShadowOn: q ? 1 : 0, uShadowBox: [x0, y0, 1 / (this.W + 320), 1 / (this.H + 300)], uShadowZ: [-60, 1 / 520], uTime: t };
  }
  bindTex(unit, tex) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); return unit; }
  matrix(p, w) { return mul(mul(mul(move(p.x, p.y, p.z), rotZ(p.rz)), rotY(p.ry)), rotX(p.rx)); }
  /** The picture for a card: the sharp one when it is drawn large. */
  face(a) {
    const c = a.o?.card; if (!c || (!c.imgNormal && !c.imgSmall)) return c?.name ? { tex: this.plainFace(c).tex } : null;
    const large = (this.opt.sharp && a.p.w * (devicePixelRatio || 1) > 105) || a.hover > 0.05;
    return (large && this.tex.get(c.imgNormal)) || this.tex.get(c.imgSmall) || this.tex.get(c.imgNormal);
  }
  /** Draws one card; `prog` is the lit card or its shadow. */
  card(prog, a, o = {}) {
    const p = a.p, w = p.w, h = w * RATIO, tall = o.tall || w * 0.03 + 0.8;
    let m = this.matrix(p, w), k = 1;
    if (a.born >= 0) { k = backOut(a.born); m = mul(m, scale(Math.max(0.05, k), Math.max(0.05, k), 1)); }
    if (prog === this.pr.depth) { this.cast(m, w, h, tall, a.bend, a.twist, o.dissolve || 0); return; }
    const f = o.back ? null : this.face(a), pan = a.clip && !a.front && a.hover < 0.05 && !a.strike && !a.attacking ? a.clip : [-1e5, -1e5, 1e5, 1e5];
    this.bindTex(1, f?.tex || this.white()); this.bindTex(2, this.backTex);
    const glow = a.born >= 0 ? MAGIC[magicOf(a.o?.card)[0]].c.map(v => v * 1.6 * (1 - a.born)) : [0, 0, 0];
    prog.set({ uM: m, uDim: [w, h, tall], uBend: a.bend, uTwist: a.twist, uFace: 1, uBack: 2, uHas: f ? 1 : 0, uClip: pan, uFlash: a.flash.map((v, i) => v + glow[i]), uGlow: o.glow || [0, 0, 0], uDissolve: o.dissolve || 0, uGray: a.gray, uFoil: a.foil, uFin: a.look.finish === 'holo' ? 2 : a.look.finish === 'etched' && !a.o?.token ? 3 : 0, uEdge: a.edge || [0, 0, 0], uPhase: a.phase, uArt: wayOf(a.look.kind).art, uLife: this.opt.life && this.lively !== 'off' && !this.cam.quiet && w > 52 && a.look.kind && !a.o?.tapped ? 1 : 0, uLayers: o.layers || 1, uAlpha: 1, uDim2: a.dim, uSelf: a.front || a.hover > 0.3 ? 0.6 : 0.5 });
    this.mCard.draw();
  }
  /** One more thing for the shadow picture; they are drawn many at once. */
  cast(m, w, h, tall, bend = 0, twist = 0, cut = 0) { const n = this.instN++; if (n >= 400) return; const d = this.inst, i = n * 24; for (let k = 0; k < 16; k++) d[i + k] = m[k]; d[i + 16] = w; d[i + 17] = h; d[i + 18] = tall; d[i + 19] = bend; d[i + 20] = twist; d[i + 21] = cut; }
  /** Shadows off: a picture of nothing in the way. */
  noShadow() { return this.blank.tex; }
  white() { return (this.drawn('white', () => { const c = document.createElement('canvas'); c.width = c.height = 4; const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')); x.fillStyle = '#100e14'; x.fillRect(0, 0, 4, 4); return c; })).tex; }

  /** Everything solid that lies on the boards; for the light's view (shadow) and the camera's. */
  things(prog, shadow) {
    for (const b of this.boards) {
      for (const z of ['library', 'graveyard', 'exile']) {
        const q = b.piles[z]; if (!q || !q.n) continue;
        const tall = clamp(1.5 + q.n * 0.24, 1.8, 24), top = q.top;
        const a = this.stand || (this.stand = new Actor(-2, null)); a.o = { card: z === 'library' ? {} : top?.card || {} }; a.p = { x: q.x, y: q.y, z: TOP + tall / 2, rx: 0, ry: z === 'library' ? Math.PI : 0, rz: 0, w: q.w }; a.look = lookOf(a.o.card); a.edge = null; a.gray = z === 'exile' ? 0.55 : z === 'graveyard' ? 0.25 : 0; a.dim = z === 'library' ? 1 : 0.85; a.hover = 0; a.front = false; a.clip = null; a.foil = 0;
        this.card(prog, a, { tall, layers: Math.min(26, q.n), back: z === 'library' });
      }
      const n = b.backs.length;
      b.backs.forEach((q, i) => { const a = this.stand2 || (this.stand2 = new Actor(-3, { card: {} })), f = i - (n - 1) / 2; a.p = { x: q.x, y: q.y + Math.abs(f) * 0.5, z: TOP + 6 + i * 0.35, rx: -0.22, ry: Math.PI, rz: f * 0.02, w: Math.max(q.w, 22) }; this.card(prog, a, { back: true }); });
    }
    for (const a of this.actors.values()) if (shadow || !a.front) this.card(prog, a);
    if (shadow) for (const x of this.loose) if (x.kind !== 'shard' || x.t < 0) this.card(prog, x.a); else if (x.mode === 2) this.card(prog, x.a, { dissolve: x.t / x.life });
  }

  draw() {
    const gl = this.gl, P = this.pr;
    if (!this.W || !this.targets || !this.backTex || !this.boards.length || gl.isContextLost()) return;
    this.tex.pump(); const U = this.light(), T = /** @type {GpuTimer} */ (this.timer); T.read(); T.start(!!this.graph || !!this.trial);
    gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
    // 1. the lamp's view, for the shadows (kept for a frame or two on lighter levels while nothing moves)
    this.bindTex(0, null); this.bindTex(4, null);
    if (this.shadow && (!this.shaded || this.moving || ++this.skips >= this.opt.every)) {
      T.pass('shadows'); this.skips = 0; this.shaded = true; this.instN = 0;
      this.shadow.bind(); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
      this.things(P.depth, true); const cards = Math.min(400, this.instN);
      P.depth.use().set(U); gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf); gl.bufferData(gl.ARRAY_BUFFER, this.inst, gl.DYNAMIC_DRAW, 0, Math.max(1, cards) * 24);
      this.mCard.drawMany(this.instBuf, cards);
      /** @type {Record<string, any[]>} */ const by = {}; for (const p of this.scenery().props) (by[p.m] ||= []).push(p);
      for (const [k, list] of Object.entries(by)) { this.instN = 0; for (const p of list) this.cast(this.propMatrix(p), 1, 1, 1); gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf); gl.bufferData(gl.ARRAY_BUFFER, this.inst, gl.DYNAMIC_DRAW, 0, list.length * 24); this.meshes[k].drawMany(this.instBuf, list.length); }
      for (const [solid, list] of this.ctr.shadows(this.actors.values())) { this.instN = 0; for (const q of list) this.cast(q.m, q.dim[0], q.dim[1], q.dim[2]); const n = Math.min(400, this.instN); gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf); gl.bufferData(gl.ARRAY_BUFFER, this.inst, gl.DYNAMIC_DRAW, 0, n * 24); solid.drawMany(this.instBuf, n); }
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    this.bindTex(0, this.shadow?.tex || this.noShadow());
    // 2. what flies in front of the boards goes on the front layer
    const front = this.fx.busy || this.ribbonsOn() || [...this.actors.values()].some(a => a.front) || this.loose.length > 0;
    if (front) { T.pass('front'); this.targets.scene.bind(); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.mirrored = false; U.uRes = [this.targets.w, this.targets.h, 0]; this.drawFront(U); T.pass('glow'); this.finish(true); this.mirrored = !!this.opt.glass && !!this.opt.bloom; if (this.mirrored) { const a = this.targets.bloom[1], b = this.targets.glass; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, a.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, b.fbo); gl.blitFramebuffer(0, 0, a.w, a.h, 0, 0, b.w, b.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); } this.pen.clearRect(0, 0, this.front.width, this.front.height); this.pen.drawImage(this.canvas, 0, 0); this.inked = true; }
    else if (this.inked || this.mirrored) { this.mirrored = false; this.pen.clearRect(0, 0, this.front.width, this.front.height); this.inked = false; }
    // 3. the table itself
    T.pass('table'); gl.enable(gl.DEPTH_TEST); // (the finishing pass turns it off)
    this.targets.scene.bind(); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    U.uRes = [this.targets.w, this.targets.h, this.mirrored ? 1 : 0]; if (this.mirrored) this.bindTex(4, this.targets.glass.tex);
    this.drawBack(U); T.pass('glow'); this.finish(false); T.end();
  }
  drawBack(U) {
    const gl = this.gl, P = this.pr, H = /** @type {any} */ (this.hall), W = this.W, h = this.H, S = P.solid.use().set(U);
    const pic = k => this.tex.get(`/skins/textures/${k}.jpg`, { repeat: true })?.tex || this.white();
    const R = this.opt.real ? surfacesFor(this.arena || (document.documentElement.dataset.skin ? 'skin' : ''), this.tablePick || '', this.matPick || '', (u, o) => this.tex.get(u, o)) : { ground: null, own: false, mat: null, trim: null, prop: null, on: null }, G = R.ground;
    this.bindTex(1, G ? G.color : pic(H.top)); this.bindTex(2, R.mat ? R.mat.color : pic(H.mat));
    [[5, G?.map], [6, R.mat?.map], [8, R.trim?.color], [9, R.trim?.map], [10, R.prop?.color], [11, R.prop?.map]].forEach(([u, t]) => this.bindTex(u, t || this.white())); this.bindTex(3, this.white());
    const have = [G ? 1 : 0, R.mat ? 1 : 0, R.trim ? 1 : 0, 0], all = [G, R.mat, R.trim, R.prop];
    const day = this.view?.g.dayNight === 'night' ? 0.72 : 1;
    // (a trim has no use for its usual light: there it says how much of a metal it is)
    S.set({ uMapA: 5, uMapB: 6, uTexT: 8, uMapT: 9, uTexP: 10, uMapP: 11, uHave: have, uOwn: [R.own ? 1 : 0, this.arena ? 1 : 0], uWide: all.map(s => s?.wide || 1), uDeep: all.map(s => s?.bump || 0), uMean: all.map((s, i) => (i === 2 ? s?.metal ?? 1 : s?.mean || 1)), uTintB: R.mat ? R.mat.tint : [1, 1, 1], uTintT: R.trim ? R.trim.tint : [1, 1, 1] });
    S.set({ uTexA: 1, uTexB: 2, uArt: 3, uMetalCol: H.metal, uArtOn: 0, uLost: 0, uActive: 0 });
    const tw = W + 90, th = h + 84;
    S.set({ uKind: 0, uM: move(W / 2, h / 2 + 4, -38), uDim: [tw, th, 56], uTint: (R.own && G ? G.tint : H.tint).map(v => v * day), uRough: H.rough, uSeat: H.gem, uEmis: 0.5, uCenter: [W / 2, h / 2, Math.min(W, h) * 0.36, 0] }); this.mSlab.draw();
    for (const b of this.boards) {
      const art = this.tex.get(b.art);
      this.bindTex(3, art?.tex || this.white());
      S.set({ uKind: 1, uM: move(b.x + b.w / 2, b.y + b.h / 2, TOP - 3.5), uDim: [b.w, b.h, 7], uTint: H.matTint, uArtOn: art ? 1 : 0, uArtRatio: art ? art.w / art.h : 1.37, uSeat: b.color, uActive: b.glow, uLost: b.lost }); this.mSlab.draw();
      const face = this.tex.get(b.av.url), r = b.av.r; this.bindTex(3, face?.tex || this.white());
      S.set({ uKind: 2, uM: mul(move(b.av.x + Math.sin(this.time * 60) * 5 * (b.jolt || 0), b.av.y, TOP), mul(rotZ(Math.sin(this.time * 47) * 0.06 * (b.jolt || 0)), scale(r, r, r * 0.6))), uDim: [1, 1, 1], uArtOn: face ? 1 : 0, uArtRatio: face ? face.w / face.h : 1 }); this.mMedal.draw();
    }
    for (const p of this.scenery().props) { S.set({ uHave: [have[0], have[1], have[2], R.prop && p.kind === 6 && (!R.on || R.on.includes(p.m)) ? 1 : 0], uKind: p.kind, uM: this.propMatrix(p), uDim: [1, 1, 1], uTint: p.tint, uMetalCol: p.top || H.metal, uMetal: p.kind === 5 ? (p.m === 'bowl' ? 0.9 : 0) : p.moss || 0, uRough: p.kind === 5 ? 0.35 : 0.85, uSeat: p.glow || [0, 0, 0], uEmis: p.emis || 0 }); this.meshes[p.m].draw(); }
    // light lying under the cards
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    P.decal.use().set(U); gl.bindVertexArray(this.empty);
    for (const d of this.fx.decals) { if (d.t < 0) continue; P.decal.set({ uKind: d.kind, uT: d.t / d.life, uSeed: d.seed, uPower: this.fx.laidPower(d), uColor: d.c, uSize: [d.r, d.r], uInner: [1, 1], uM: mul(move(d.x, d.y, TOP + d.z), rotZ(d.rot)) }); gl.drawArrays(gl.TRIANGLES, 0, 6); }
    for (const a of this.actors.values()) {
      if (!a.halo || a.fly || a.front) continue;
      if (a.clip && (a.p.x < a.clip[0] || a.p.x > a.clip[2] || a.p.y < a.clip[1] || a.p.y > a.clip[3])) continue;
      const w = a.p.w / 2, k = w * RATIO, m = a.halo === HALO.boss ? 9 : 17;
      P.decal.set({ uKind: DECAL.halo, uT: 0, uSeed: a.phase, uPower: 1, uColor: a.halo, uSize: [w + m, k + m], uInner: [w, k], uM: mul(move(a.p.x, a.p.y, Math.max(TOP + 0.9, a.p.z - a.p.w * 0.015 - 0.6)), mul(rotZ(a.p.rz), rotX(a.p.rx))) }); gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
    P.card.use().set(U); this.things(P.card, false);
    P.token.use().set(U); this.ctr.draw(P.token, [...this.actors.values()].filter(a => a.ctrs && !a.front));
    // the hall, wherever nothing nearer was drawn
    const far = this.toScreen(W / 2, -38, 0).y / h; P.room.use().set({ ...U, uFade: this.fade, uLow: clamp(1 - far - 0.02, 0, 0.98), uAspect: W / h, uDrift: [this.cam.px * -6, this.cam.py * 4] }); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.depthMask(false); this.sparks(this.air, U); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  sparks(fx, U) {
    const n = fx.fill(this.sparkData); if (!n) return;
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.sparkBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.sparkData, 0, n * 16);
    this.pr.spark.use().set({ uVP: this.VP, uRight: this.right, uUp: this.up, uTime: U.uTime });
    gl.bindVertexArray(this.sparkVao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n);
  }
  ribbonsOn() { const g = this.view?.g; return !!g && !g.clock.ff && (g.stack.some(it => (it.targets || []).some(Boolean)) || g.players.some(p => p.battlefield.some(o => o.attacking != null))); }
  /** A band of light along a path, turned towards the camera. @param {P3[]} path */
  ribbon(path, width, kind, color, power = 1, taper = 0) {
    const gl = this.gl, e = this.eye, v = []; let len = 0; const at = path.map((p, i) => { if (i) len += Math.hypot(p.x - path[i - 1].x, p.y - path[i - 1].y, p.z - path[i - 1].z); return len; });
    path.forEach((p, i) => {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], d = [b.x - a.x, b.y - a.y, b.z - a.z], s = [e[0] - p.x, e[1] - p.y, e[2] - p.z];
      const n = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]], l = Math.hypot(...n) || 1, w = width * (taper ? 0.15 + 0.85 * at[i] / len : 1) / l;
      for (const q of [-1, 1]) v.push(p.x + n[0] * w * q, p.y + n[1] * w * q, p.z + n[2] * w * q, at[i], q, len, 1);
    });
    gl.bindVertexArray(this.ribVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.ribBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STREAM_DRAW);
    this.pr.ribbon.set({ uKind: kind, uColor: color, uPower: power }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, v.length / 7);
  }
  drawFront(U) {
    const gl = this.gl, P = this.pr, view = /** @type {TableView} */ (this.view), g = view.g;
    // solid things first: cards in the air
    P.card.use().set(U);
    for (const a of this.actors.values()) if (a.front) this.card(P.card, a);
    for (const x of this.loose) if (x.kind !== 'shard' || x.t < 0) this.card(P.card, x.a); else if (x.mode === 2) this.card(P.card, x.a, { dissolve: Math.max(0.01, x.t / x.life), glow: x.glow });
    const held = [...this.actors.values()].filter(a => a.front && a.ctrs); if (held.length) { P.token.use().set(U); this.ctr.draw(P.token, held); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    P.shard.use().set(U);
    for (const x of this.loose) {
      if (x.kind !== 'shard' || x.t < 0 || x.mode === 2) continue;
      const a = x.a, f = this.face(a); this.bindTex(1, f?.tex || this.white()); this.bindTex(2, this.backTex);
      P.shard.set({ uM: this.matrix(a.p, a.p.w), uDim: [a.p.w, a.p.w * RATIO, 1], uT: x.t / x.life, uMode: x.mode, uPush: x.push || [0, 0, 0], uGlow: x.glow, uFace: 1, uBack: 2, uHas: f ? 1 : 0 }); this.mShard.draw();
    }
    // arcs of light: attacks, blocks and what each spell on the stack is aimed at
    gl.depthMask(false); P.ribbon.use().set({ uVP: this.VP, uTime: U.uTime, uGrow: 1 });
    /** @type {[P3[], number[]][]} */ const heads = []; const still = motionOff();
    if (!g.clock.ff) {
      for (const p of g.players) for (const o of p.battlefield) {
        if (o.attacking == null) continue;
        const a = this.actors.get(o.iid); if (!a) continue;
        const foe = o.attackingObj?.zone === 'battlefield' ? this.actors.get(o.attackingObj.iid)?.p : this.boards[o.attacking]?.av;
        const color = linear(p.color).map(v => 0.12 + v * 1.5);
        if (foe) { const path = arc({ x: a.t.x, y: a.t.y, z: 30 }, { x: foe.x, y: foe.y, z: 16 }, clamp(Math.hypot(foe.x - a.t.x, foe.y - a.t.y) * 0.16, 30, 120)); this.ribbon(path.slice(0, -2), 5.5, 0, color, still ? 0.5 : 0.7); heads.push([path, color]); }
        for (const b of o.blockedBy || []) { const q = this.actors.get(b.iid); if (q) this.ribbon(arc({ x: q.p.x, y: q.p.y, z: 26 }, { x: a.p.x, y: a.p.y, z: 34 }, 24, 12), 7, 1, [0.35, 0.8, 2.2], 0.8); }
      }
      for (const it of g.stack) for (const t of (it.targets || []).filter(Boolean)) {
        const from = this.loose.find(x => x.kind === 'echo' && x.iid === it.o.iid)?.a.p || this.actors.get(it.o.iid)?.p, to = t.obj ? this.actors.get(t.obj.iid)?.p : t.player != null ? this.boards[t.player]?.av : null;
        if (!from || !to || from === to) continue;
        const color = linear(it.p.color).map(v => 0.2 + v * 1.3), path = arc(from, { x: to.x, y: to.y, z: 16 }, 40); this.ribbon(path.slice(0, -1), 8, 2, color, 1); heads.push([path, color]);
      }
    }
    for (const b of this.fx.bolts) if (b.t >= 0) { const s = b.seed + Math.floor(b.t * 22) * 131; this.ribbon(jagged(b.a, b.b, s), 7, 4, b.c, 1 - b.t / b.life); this.ribbon(jagged(b.a, b.b, s + 57, 9, 0.16), 3.5, 4, b.c, 0.6 * (1 - b.t / b.life)); }
    for (const r of this.fx.rays) if (r.t >= 0) { const k = r.t / r.life; P.ribbon.set({ uGrow: r.grow ? clamp(r.t / r.grow, 0.02, 1) : 1 }); this.ribbon(r.path, r.w * (r.kind === 5 ? 1 - 0.6 * k : 1), r.kind, r.c, r.power * smooth(Math.min(1, (1 - k) * 3))); }
    if (this.fx.domes.length) { P.dome.use().set(U); for (const d of this.fx.domes) if (d.t >= 0) { const k = d.t / d.life, r = d.r * (0.7 + 0.3 * backOut(Math.min(1, k * 4))); P.dome.set({ uM: mul(move(d.x, d.y, TOP + d.z), scale(r, r, r * 0.62)), uKind: d.kind, uT: k, uColor: d.c }); this.mDome.draw(); } }
    gl.depthMask(true);
    if (heads.length) {
      this.bindTex(1, this.white()); this.bindTex(2, this.white());
      P.solid.use().set({ ...U, uKind: 5, uMetal: 0.2, uRough: 0.3, uDim: [1, 1, 1], uTexA: 1, uTexB: 2, uArt: 1, uMapA: 1, uMapB: 1, uTexT: 1, uMapT: 1, uTexP: 1, uMapP: 1 });
      for (const [path, color] of heads) {
        const e = path[path.length - 1], b = path[path.length - 3], d = [e.x - b.x, e.y - b.y, e.z - b.z], l = Math.hypot(...d) || 1, k = d.map(v => v / l), s = Math.abs(k[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1];
        let u = [s[1] * k[2] - s[2] * k[1], s[2] * k[0] - s[0] * k[2], s[0] * k[1] - s[1] * k[0]]; const ul = Math.hypot(...u) || 1; u = u.map(v => v / ul); const q = [k[1] * u[2] - k[2] * u[1], k[2] * u[0] - k[0] * u[2], k[0] * u[1] - k[1] * u[0]], r = 8;
        P.solid.set({ uM: [u[0] * r, u[1] * r, u[2] * r, 0, q[0] * r, q[1] * r, q[2] * r, 0, k[0] * 25, k[1] * 25, k[2] * 25, 0, b.x, b.y, b.z, 1], uTint: color, uSeat: color, uEmis: 0.9 }); this.mCone.draw();
      }
    }
    gl.depthMask(false); this.sparks(this.fx, U);
    if (this.fx.words.length) {
      gl.disable(gl.DEPTH_TEST); P.text.use().set({ uVP: this.VP, uTime: U.uTime, uTex: 1 }); gl.bindVertexArray(this.empty);
      for (const w of this.fx.words) {
        if (w.t < 0) continue;
        const k = w.t / w.life, x = this.words(w.text, w.small || ''), title = w.kind === 'title'; this.bindTex(1, x.tex);
        let at, s, ry, rx = -this.cam.tilt; const alpha = title ? smooth(k / 0.12) * smooth((1 - k) / 0.22) : 1 - Math.max(0, (k - 0.6) / 0.4) ** 1.5;
        if (title) { at = this.fromScreen(this.W / 2 + (k - 0.5) * 60, this.H * 0.44, 110 + 40 * k); s = w.size * (1.25 - 0.25 * smooth(k / 0.16)); ry = (1 - smooth(k / 0.2)) * -1.1 + smooth((k - 0.82) / 0.18) * 0.9; }
        else if (w.kind === 'tally') { at = w; s = w.size * backOut(w.t / 0.25, 2); ry = Math.sin(w.t * 1.6) * 0.18; }
        else { at = { x: w.x, y: w.y - k * w.rise * 0.35, z: w.z + w.rise * (1 - (1 - k) ** 2) }; s = w.size * backOut(k / 0.16, 2.4); ry = Math.sin(k * 5) * 0.35; rx += (1 - smooth(k / 0.2)) * 0.7; }
        const m = mul(mul(move(at.x, at.y, at.z), rotX(rx)), rotY(ry)), half = s * (x.h > 150 ? 0.95 : 0.7);
        const n = 9; for (let i = 0; i <= n; i++) { P.text.set({ uM: m, uSize: [half * x.w / x.h, half], uZ: (i - n) * s * 0.016, uShade: i / n, uColor: w.c, uAlpha: alpha }); gl.drawArrays(gl.TRIANGLES, 0, 6); }
      }
      gl.enable(gl.DEPTH_TEST);
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
  /** Glow, tone and grain, onto the canvas. */
  finish(front) {
    const gl = this.gl, P = this.pr, T = this.targets, B = T.bloom;
    T.scene.resolve(); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(this.empty);
    P.down.use(); let src = T.scene.tex, sw = T.w, sh = T.h; const glow = this.opt.bloom;
    if (glow) B.forEach((b, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.fbo); gl.viewport(0, 0, b.w, b.h); this.bindTex(1, src); P.down.set({ uTex: 1, uPx: [1 / sw, 1 / sh], uCut: i ? 0 : 0.95 }); gl.drawArrays(gl.TRIANGLES, 0, 3); src = b.tex; sw = b.w; sh = b.h; });
    P.up.use(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    if (glow) for (let i = B.length - 1; i > 0; i--) { const d = B[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, d.fbo); gl.viewport(0, 0, d.w, d.h); this.bindTex(1, B[i].tex); P.up.set({ uTex: 1, uPx: [1 / B[i].w, 1 / B[i].h], uK: 0.85 }); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, T.w, T.h);
    this.bindTex(1, T.scene.tex); this.bindTex(2, B[0].tex);
    const H = /** @type {any} */ (this.hall), waves = new Array(16).fill(0); if (this.opt.waves) this.fx.waves.filter(w => w.t >= 0).slice(-4).forEach((w, i) => { const k = w.t / w.life, q = this.toScreen(w.x, w.y, w.z || 0); waves[i * 4] = q.x / this.W; waves[i * 4 + 1] = 1 - q.y / this.H; waves[i * 4 + 2] = w.r / this.H * (1 - (1 - k) ** 2); waves[i * 4 + 3] = 0.014 * w.k * (1 - k) * (this.power || 1); });
    P.finish.use().set({ uTex: 1, uBloom: 2, uGlowK: 0.2 * glow, uAspect: this.W / this.H, uWave: waves, uShaft: H.shaft, uHaze: H.haze, uTime: this.time, uFront: front ? 1 : 0, uVig: 0.34, uGrade: this.view?.g.dayNight === 'night' ? [0.8, 0.9, 1.15] : H.grade }); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
/** What drifts off each kind of creature: a particle's shape, its color ('' for the card's own) and whether it is light or solid. */
const AURA = { dragon: [SHAPE.flame, null, 1], demon: [SHAPE.flame, [1.2, 0.2, 0.08], 1], angel: [SHAPE.glint, [1.7, 1.4, 0.8], 1], elemental: [SHAPE.glow, null, 1], spirit: [SHAPE.soul, null, 1], undead: [SHAPE.smoke, [0.09, 0.2, 0.09], 1], construct: [SHAPE.glint, [1.6, 0.9, 0.35], 1], sea: [SHAPE.bubble, [0.5, 1, 1.4], 1], plant: [SHAPE.leaf, [0.2, 0.42, 0.08], 0], cosmic: [SHAPE.shard, [0.7, 0.45, 1.4], 1], mage: [SHAPE.rune, null, 1] };
/** A box standing on the ground, and a rough stone. */
function boxGeo() { return facetGeo([[-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0], [-0.5, -0.5, 0.8], [0.5, -0.5, 0.8], [0.5, 0.5, 0.8], [-0.5, 0.5, 0.8], [-0.28, -0.5, 1], [0.28, -0.5, 1], [0.28, 0.5, 1], [-0.28, 0.5, 1]], [[0, 1, 5, 9, 8, 4], [3, 2, 6, 10, 11, 7], [1, 2, 6, 5], [0, 3, 7, 4], [5, 6, 10, 9], [4, 7, 11, 8], [8, 9, 10, 11]]); }
function rockGeo() { const q = icosahedron(); return facetGeo(q.points.map(([x, y, z], i) => { const k = 0.8 + 0.35 * ((i * 37 % 11) / 11); return [x * k, y * k, Math.max(-0.1, z * k * 0.8 + 0.35)]; }), q.faces); }
/** The page's one 3D table; ui.js hands it each new game. */
export const table3d = new Table3D();
Fx.deep = () => table3d.burst();
