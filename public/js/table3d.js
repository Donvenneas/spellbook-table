// The 3D table (1.111.0). The page still lays out every board, card and pile, and still takes the clicks, the keyboard
// and the screen reader; this draws them as a real scene: cards with weight and thickness on carved playmats, on a table
// in a candlelit hall, with soft shadows, reflections and glow.
//
// How the two stay together: the camera is the browser's own CSS perspective. Each frame the same matrix goes to the
// page (#table, as matrix3d) and to WebGL, so a card's picture is exactly where its element is, and the element can be
// clicked, focused and read as before. Cards in flight, spells, particles and raised numbers are drawn on a second
// layer in front of the boards. Everything here only watches a game (its events and its state): nothing changes one.
import { mul, move, rotX, rotY, rotZ, scale, apply, invertRigid, cssPerspective, projection, program, cardGeo, shardGeo, latheGeo, crystalGeo, mesh, textureStore, target, sceneTarget, shadowTarget, hardware3d, clamp, mix, smooth, backOut } from './gl3.js';
import { SHADERS } from './shaders3.js';
import { Effects, MAGIC, SHAPE, DECAL, magicOf, linear, jagged, arc } from './fx3.js';
import { Fx, motionOff } from './fx.js';
import { Sfx } from './sound3.js';
import { bigEntrance } from './look12.js';

/** @typedef {import('./ui.js').TableView} TableView */
/** @typedef {{ x: number, y: number, z: number }} P3 */

const RATIO = 1.396, TOP = -3; // a card's height for its width; how high the playmats' surface lies
const TILT = { flat: 0, auto: 15, tilted: 25 };
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
const near = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d; };

// The hall for each skin: what the table and mats are made of, and its light
const HALLS = {
  '': { top: 'wood094', tint: [0.2, 0.15, 0.135], mat: 'leather037', matTint: [0.3, 0.26, 0.31], metal: [0.83, 0.6, 0.27], key: [0.93, 0.81, 0.63], sky: [0.36, 0.34, 0.37], ground: [0.2, 0.15, 0.13], a: [1, 0.68, 0.34], b: [0.42, 0.5, 1], gem: [0.45, 0.3, 1], rough: 0.42 },
  nightspire: { top: 'rock031', tint: [0.42, 0.47, 0.62], mat: 'leather037', matTint: [0.36, 0.4, 0.58], metal: [0.62, 0.68, 0.82], key: [0.71, 0.81, 1], sky: [0.3, 0.36, 0.49], ground: [0.12, 0.13, 0.2], a: [0.45, 0.66, 1], b: [0.85, 0.7, 0.4], gem: [0.2, 0.55, 1], rough: 0.5 },
  highkeep: { top: 'wood094', tint: [0.3, 0.19, 0.12], mat: 'leather026', matTint: [0.46, 0.4, 0.42], metal: [0.95, 0.72, 0.32], key: [0.99, 0.88, 0.71], sky: [0.43, 0.4, 0.39], ground: [0.24, 0.18, 0.15], a: [1, 0.76, 0.44], b: [1, 0.4, 0.3], gem: [1, 0.3, 0.2], rough: 0.36 },
  brass: { top: 'metal009', tint: [0.4, 0.36, 0.3], mat: 'leather026', matTint: [0.34, 0.44, 0.42], metal: [0.86, 0.62, 0.3], key: [0.93, 0.82, 0.65], sky: [0.33, 0.36, 0.35], ground: [0.18, 0.16, 0.12], a: [1, 0.7, 0.32], b: [0.3, 0.95, 1], gem: [0.2, 0.95, 1], rough: 0.36 },
  vellum: { top: 'wood094', tint: [0.34, 0.29, 0.24], mat: 'leather026', matTint: [0.52, 0.46, 0.38], metal: [0.7, 0.58, 0.4], key: [0.9, 0.82, 0.68], sky: [0.37, 0.36, 0.33], ground: [0.2, 0.17, 0.13], a: [1, 0.78, 0.5], b: [0.8, 0.7, 0.5], gem: [0.9, 0.65, 0.3], rough: 0.5 },
};
const HALO = { pick: [0.12, 1.5, 0.6], chosen: [2, 0.25, 0.3], attack: [2.4, 0.38, 0.12], block: [0.25, 0.75, 2.4], aim: [2, 1.3, 0.25], boss: [0.8, 0.5, 0.12] };
const GRAPHICS = { high: { scale: 1, samples: 4, shadow: 2048, amount: 1 }, balanced: { scale: 0.85, samples: 4, shadow: 1536, amount: 0.7 }, low: { scale: 0.66, samples: 2, shadow: 1024, amount: 0.4 } };

/** A card on the table: where it is, where it is going. */
class Actor {
  constructor(iid, o) {
    this.iid = iid; this.o = o; this.slot = ''; this.name = o?.card?.name;
    /** @type {any} */ this.t = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, w: 60 };
    /** @type {any} */ this.p = { ...this.t };
    /** @type {any} */ this.fly = null; /** @type {any} */ this.strike = null;
    this.seen = 0; this.flash = [0, 0, 0]; this.bend = 0; this.twist = 0; this.born = -1; this.halo = null; this.dim = 1; this.gray = 0; this.foil = 0; this.clip = null; this.hover = 0; this.front = false;
    this.attacking = false; this.blocking = false; this.chosen = false; this.countered = false;
    /** @type {HTMLElement | null} */ this.el = null; this.order = 0; this.lift = 0; this.vx = 0; this.vy = 0; this.phase = (iid * 0.618 % 1) * 6.283;
  }
}

export class Table3D {
  constructor() {
    /** @type {TableView | null} */ this.view = null;
    this.on = false; this.broken = ''; this.pref = 'auto'; this.mode = 'auto'; this.quality = 'auto'; this.level = 'high';
    /** @type {any} */ this.gl = null;
    this.fx = new Effects(); this.air = new Effects({ max: 400 });
    /** @type {Map<number, Actor>} */ this.actors = new Map();
    /** @type {any[]} */ this.loose = [];
    /** @type {Map<number, any>} */ this.origins = new Map();
    this.cam = { tilt: 0, px: 0, py: 0, zoom: 0, sx: 0, sy: 0 }; this.mouse = { x: 0, y: 0 };
    this.time = 0; this.last = 0; this.laid = 0; this.dirty = true; this.hoverId = 0; this.W = 0; this.H = 0; this.day = 0;
    /** @type {any[]} */ this.boards = [];
    /** @type {any} */ this.M = null; /** @type {any} */ this.inv = null;
    this.slow = 0; this.fast = 0; this.frames = 0; this.first = true; this.css = '';
    this.strikeKey = '';
    this.raf = 0;
    /** @type {MutationObserver | null} */ this.eyes = null;
  }

  /** Chooses whether the 3D table shows, from Display's settings; called whenever they change. @param {any} prefs */
  settings(prefs) {
    this.mode = ['on', 'off'].includes(prefs.look_three) ? prefs.look_three : 'auto';
    const was = this.quality, level = this.level;
    this.quality = ['high', 'balanced', 'low'].includes(prefs.look_threeQ) ? prefs.look_threeQ : 'auto';
    // (back to Auto: start from the best again and see how it runs)
    this.level = this.quality !== 'auto' ? this.quality : was !== 'auto' ? 'high' : this.level;
    if (this.level !== level) { this.slow = 0; this.fast = 0; if (this.gl && this.W) this.size(); }
    this.check();
  }
  /** Is the 3D table wanted here and now? Small screens keep the flat table (their boards scroll in one column). */
  wanted() {
    const b = document.body, skin = document.documentElement.dataset.skin;
    if (this.mode === 'off' || this.broken || !this.view || innerWidth <= 1150 || b.classList.contains('contrast')) return false;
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
    if (this.on) return `On (${this.level}).`;
    if (this.broken) return `Off: ${this.broken}`;
    if (this.mode === 'off') return 'Off: the flat table is shown.';
    if (innerWidth <= 1150) return 'Off while the window is narrow.';
    if (document.body.classList.contains('contrast')) return 'Off while High contrast is on.';
    if (this.mode === 'auto' && !hardware3d()) return "Off: this browser isn't using a graphics card. Choose On to try it anyway.";
    if (this.mode === 'auto') return 'Off with Performance mode or the Plain skin. Choose On to use it with them.';
    return this.view ? '' : 'Starts with the next game.';
  }

  show() {
    try { if (!this.gl) this.setup(); } catch (e) { this.broken = 'this graphics card could not draw it.'; console.warn('3D table:', e); return; }
    this.on = true; this.first = true; this.dirty = true;
    const wrap = this.wrap();
    wrap.prepend(this.canvas); wrap.append(this.front);
    document.body.classList.add('three');
    this.last = 0; cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(t => this.frame(t));
  }
  hide() {
    this.on = false; cancelAnimationFrame(this.raf);
    document.body.classList.remove('three');
    this.canvas?.remove(); this.front?.remove();
    if (this.view) this.view.els.table.style.transform = '';
    this.css = '';
    document.querySelectorAll('.fly3').forEach(e => e.classList.remove('fly3'));
    this.actors.clear(); this.loose = []; this.fx.clear(); this.air.clear();
  }
  wrap() { return /** @type {HTMLElement} */ (/** @type {TableView} */ (this.view).els.table.parentElement); }

  /** A new game's table. @param {TableView} view */
  bind(view) {
    const old = this.view;
    this.view = view;
    // (highlights and marks change between two of the game's updates: look at the cards again when their classes change)
    this.eyes ||= new MutationObserver(() => { this.dirty = true; });
    this.eyes.disconnect(); this.eyes.observe(view.els.table, { subtree: true, attributes: true, attributeFilter: ['class'] });
    this.actors.clear(); this.loose = []; this.origins.clear(); this.fx.clear(); this.boards = []; this.first = true; this.dirty = true; this.strikeKey = '';
    const g = view.g, mine = f => d => { if (this.on && this.view === view && !g.clock.ff) f(d); };
    const calm = f => mine(d => { if (g.clock.speed !== 4 && !motionOff()) f(d); });
    g.on('update', () => { this.dirty = true; });
    g.on('battle', calm(() => { this.cam.push = 1; }));
    g.on('hit', calm(d => this.hit(d)));
    g.on('life', calm(d => this.life(d)));
    g.on('turn', calm(p => this.turn(p)));
    g.on('combo', calm(d => { if (d.stage === 'resolve') this.fx.portal({ x: this.W / 2, y: this.H / 2, z: 2 }, linear(d.p.color), Math.min(this.W, this.H) * 0.34); }));
    g.on('over', calm(w => { const b = w && this.boards[w.idx]; if (b) for (let i = 0; i < 16; i++) this.fx.after(0.3 + i * 0.34, () => { this.fx.firework({ x: b.x + b.w * (0.1 + 0.8 * Math.random()), y: b.y + b.h * (0.1 + 0.6 * Math.random()), z: 130 + Math.random() * 140 }); if (i % 2 === 0) Sfx.play('firework', { pan: Math.random() * 1.4 - 0.7 }); }); }));
    if (!old) this.listen();
    this.check();
  }
  listen() {
    addEventListener('resize', () => { this.check(); this.dirty = true; });
    document.addEventListener('pointermove', e => {
      this.mouse.x = e.clientX / innerWidth * 2 - 1; this.mouse.y = e.clientY / innerHeight * 2 - 1;
      const c = this.on && e.target instanceof Element ? /** @type {HTMLElement | null} */ (e.target.closest('.table .card')) : null;
      this.hoverId = c ? +(c.dataset.iid || 0) : 0;
    }, { passive: true });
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
      try { this.build(); if (this.on) this.raf = requestAnimationFrame(t => this.frame(t)); } catch { this.broken = 'the graphics card stopped.'; this.hide(); }
    });
    this.build();
  }
  build() {
    const gl = this.gl = this.canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no WebGL 2');
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no high-range color');
    gl.getExtension('OES_texture_float_linear');
    /** @type {Record<string, ReturnType<typeof program>>} */ this.pr = {};
    for (const [k, [v, f]] of Object.entries(SHADERS)) this.pr[k] = program(gl, v, f, k);
    this.mCard = mesh(gl, cardGeo()); this.mSlab = mesh(gl, cardGeo(0.02, 0.6)); this.mShard = mesh(gl, shardGeo());
    this.mMedal = mesh(gl, latheGeo([[0.94, 0], [1, 0.12], [1, 0.34], [0.93, 0.46], [0.8, 0.36], [0, 0.36]], 56));
    this.mCandle = mesh(gl, latheGeo([[1.5, 0], [1.6, 0.03], [1.5, 0.06], [1, 0.06], [1, 0.95], [0.93, 1], [0.7, 0.965], [0, 0.95]], 28));
    this.mCone = mesh(gl, latheGeo([[0.02, 0], [1, 0], [0, 1]], 24)); this.mCrystal = mesh(gl, crystalGeo());
    this.empty = gl.createVertexArray();
    // particles: one buffer, sixteen numbers each
    this.sparkData = new Float32Array(16 * 6000); this.sparkVao = gl.createVertexArray(); this.sparkBuf = gl.createBuffer();
    gl.bindVertexArray(this.sparkVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.sparkBuf); gl.bufferData(gl.ARRAY_BUFFER, this.sparkData.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(i, 1); }
    this.ribVao = gl.createVertexArray(); this.ribBuf = gl.createBuffer();
    gl.bindVertexArray(this.ribVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.ribBuf);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
    gl.bindVertexArray(null);
    this.tex = textureStore(gl, 260, () => { this.dirty = true; });
    this.targets = null; this.shadow = null; this.backKey = ''; this.backTex = null;
    /** @type {Map<string, any>} */ this.made = new Map();
    this.hall = null; this.skin();
  }
  skin() {
    if (!this.gl) return;
    const s = document.documentElement.dataset.skin || '';
    this.hall = HALLS[s] || HALLS[''];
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
    const gl = this.gl, q = GRAPHICS[this.level], dpr = Math.min(2, devicePixelRatio || 1) * q.scale;
    const w = Math.max(16, Math.round(Math.min(this.W * dpr, 3000))), h = Math.max(16, Math.round(w * this.H / this.W));
    if (this.targets && this.targets.w === w && this.targets.h === h && this.targets.level === this.level) return;
    if (this.targets) { this.targets.scene.free(); this.targets.bloom.forEach(b => b.free()); this.shadow.free(); }
    this.canvas.width = this.front.width = w; this.canvas.height = this.front.height = h;
    const samples = Math.min(q.samples, gl.getParameter(gl.MAX_SAMPLES)), bloom = [];
    for (let i = 1; i <= 5; i++) bloom.push(target(gl, Math.max(2, w >> i), Math.max(2, h >> i)));
    const scene = sceneTarget(gl, w, h, samples);
    if (!scene.ok) throw new Error('no render target');
    this.targets = { w, h, level: this.level, scene, bloom }; this.shadow = shadowTarget(gl, q.shadow); this.fx.amount = q.amount;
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
      a.t = t;
      if (fresh) this.arrive(a, slot, snap);
      else if (a.slot !== slot) { if (snap) a.p = { ...t }; else this.launch(a, slot); }
      else if (flipped && !snap) { a.p.ry = Math.PI; a.p.z += 26; a.lift = 30; this.fx.magic({ x: a.p.x, y: a.p.y, z: 12 }, magicOf(o.card)[0], a.p.w, 0.6); Sfx.play('flip', this.pan(a.p.x)); }
      if (a.fly) a.fly.slot = slot;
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
      a.dim = choosing && !cl.contains('pickable') && !cl.contains('chosen') ? 0.42 : tapped ? 0.78 : 1; a.gray = cl.contains('sick') ? 0.35 : 0;
      a.foil = o.isCommander ? 1 : 0; a.countered = false;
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
      if (a) { a.clip = null; a.halo = null; a.dim = 1; a.attacking = a.blocking = a.chosen = false; a.gray = 0; a.foil = 0.5; a.countered = s.classList.contains('countered'); if (a.countered) a.gray = 0.9; }
    });
    for (const [iid, a] of this.actors) if (a.seen !== seen) { a.el?.classList.remove('fly3'); this.actors.delete(iid); }
    this.loose = this.loose.filter(x => !(x.kind === 'echo' && x.seen !== seen));
    this.first = false;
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

  // ---------- cards coming and going
  pan(x) { return { pan: clamp((x / Math.max(1, this.W) - 0.5) * 1.5, -0.8, 0.8) }; }
  arrive(a, slot, snap) {
    a.p = { ...a.t };
    const from = this.origins.get(a.iid); this.origins.delete(a.iid);
    if (snap) return;
    const b = this.boards[from?.owner ?? a.o.owner], here = this.boards[a.o.controller] || b;
    if (from?.from === 'library' && b?.piles.library) { const l = b.piles.library; a.p = { ...l, z: 20, rx: 0, ry: Math.PI, rz: 0, w: l.w }; }
    else if ((from?.from === 'graveyard' || from?.from === 'exile') && b?.piles[from.from]) { const l = b.piles[from.from]; a.p = { ...l, z: 8, rx: 0, ry: 0, rz: 0, w: l.w }; this.fx.magic({ x: l.x, y: l.y, z: 6 }, from.from === 'exile' ? 'W' : 'B', l.w, 0.6); }
    else if (slot === 'spot' && here) a.p = { x: here.hand.x, y: here.hand.y, z: 16, rx: -0.3, ry: Math.PI, rz: 0, w: 44 };
    else if (a.o.token || !from) { // something made from nothing: it rises out of the light
      a.born = 0; a.p.z = TOP + 1; this.fx.magic({ x: a.t.x, y: a.t.y, z: 6 }, magicOf(a.o.card)[0], a.t.w, 0.45); Sfx.play('conjure', this.pan(a.t.x)); return;
    } else if (here) a.p = { x: here.hand.x, y: here.hand.y, z: 16, rx: -0.3, ry: Math.PI, rz: 0, w: 44 };
    this.launch(a, slot);
  }
  /** Sends a card through the air to where it now belongs. */
  launch(a, slot) {
    const d = Math.hypot(a.t.x - a.p.x, a.t.y - a.p.y), to = slot.split(':')[0], big = to === 'battlefield' && document.body.dataset.entrance !== 'off' && (a.o.isCommander || bigEntrance(a.o.card));
    const quick = document.body.dataset.entrance === 'quick', dur = clamp(0.3 + d / 2600, 0.34, 0.72) * (big ? 1.45 : 1) * (quick ? 0.6 : 1);
    a.fly = { from: { ...a.p }, k: 0, dur, big, to, slot, arc: to === 'spot' ? 60 : big ? 300 : 60 + d * 0.16, turns: big ? 1 : 0, tilt: clamp((a.t.x - a.p.x) / 900, -0.5, 0.5) };
    a.strike = null; a.front = true;
    if (to !== 'spot') a.el?.classList.add('fly3');
    Sfx.play(big ? 'whooshBig' : to === 'hand' ? 'draw' : 'whoosh', this.pan(a.p.x));
  }
  land(a) {
    const f = a.fly; a.fly = null; a.front = a.slot === 'spot'; a.el?.classList.remove('fly3'); a.p = { ...a.t, ry: near(a.p.ry, a.t.ry), rz: near(a.p.rz, a.t.rz) };
    if (f.to !== 'battlefield') return;
    const c = MAGIC[magicOf(a.o.card)[0]].c, pow = Math.max(0, this.view?.g.power?.(a.o) || 0), creature = a.o.fx?.type?.creature;
    const weight = f.big ? 1 : creature ? clamp(0.12 + pow * 0.055, 0.12, 0.5) : 0.1;
    this.fx.slam(a.p, a.p.w, weight, c);
    if (f.big) { magicOf(a.o.card).forEach((m, i) => this.fx.after(i * 0.12, () => this.fx.magic({ x: a.p.x, y: a.p.y, z: 8 }, m, a.p.w * 1.3, 1))); a.flash = c.map(v => v * 1.6); }
    a.bend = f.big ? -0.12 : -0.05;
    Sfx.play(f.big ? 'slam' : a.o.fx?.type?.land ? 'landCard' : 'thud', { ...this.pan(a.p.x), vol: f.big ? 1 : 0.5 + weight });
  }

  /** A card changing zones (the engine's "move"): what leaves the table breaks, dissolves or flies to its pile. */
  moved({ iid, owner, from, to, died, token }) {
    const a = this.actors.get(iid), b = this.boards[owner];
    this.origins.set(iid, { from, owner }); if (this.origins.size > 300) this.origins.delete(this.origins.keys().next().value);
    if (!a) { if (from === 'library' && to === 'hand' && b?.piles.library && b.backs.length + 1 && this.view?.humanIdx !== owner && !this.view?.revealHands) this.courier(b.piles.library, b.hand, owner); return; }
    if (['hand', 'battlefield', 'stack', 'command'].includes(to) && (to !== 'hand' || this.view?.humanIdx === owner || this.view?.revealHands) && !token) return;
    this.actors.delete(iid); a.el?.classList.remove('fly3'); a.front = true; a.halo = null; a.dim = 1; a.clip = null;
    if (a.fly) a.fly = null;
    const m = magicOf(a.o.card), pan = this.pan(a.p.x), wait = a.strike ? 0.2 : 0;
    if (from === 'stack') { // a spell that has done its work, or was countered
      const mid = { x: a.p.x, y: a.p.y, z: a.p.z };
      if (a.countered) { this.shatter(a, [0.2, 0.7, 2.4], 0); Sfx.play('counter', pan); return; }
      m.forEach((c, i) => this.fx.after(i * 0.1, () => this.fx.magic({ ...mid, z: mid.z - 10 }, c, a.p.w * 0.8, 0.8))); Sfx.play(`spell${m[0]}`, pan);
    }
    if (died) { this.shatter(a, [2.6, 0.7, 0.2], wait); this.fx.after(wait, () => { this.soul(a.p, b?.piles.graveyard, [0.6, 0.35, 1]); Sfx.play('shatter', pan); }); return; }
    if (to === 'exile' || (token && to !== 'graveyard')) { this.loose.push({ kind: 'shard', mode: 1, a, t: -wait, life: 1.15, glow: [1.5, 1.7, 2.6] }); this.fx.after(wait, () => { this.fx.light({ ...a.p, z: 90, r: 500, c: [4, 4.6, 7], life: 0.9 }); this.fx.decal({ x: a.p.x, y: a.p.y, r: a.p.w * 1.6, kind: DECAL.circle, c: [0.8, 0.95, 1.5], life: 1.2 }); this.soul(a.p, b?.piles.exile, [0.8, 0.95, 1.5]); Sfx.play('exile', pan); }); return; }
    const goal = to === 'hand' ? b?.hand : b?.piles[to === 'library' ? 'library' : 'graveyard'];
    if (!goal) return;
    a.t = { x: goal.x, y: goal.y, z: 14, rx: 0, ry: to === 'graveyard' ? 0 : Math.PI, rz: (Math.random() - 0.5) * 0.4, w: goal.w };
    a.fly = { from: { ...a.p }, k: 0, dur: 0.62, big: false, to, slot: to, arc: 90, turns: from === 'hand' ? 1 : 0, tilt: 0.3 };
    this.loose.push({ kind: 'gone', a }); Sfx.play('discard', pan);
  }
  /** A face-down card carried from the library to a hand nobody else can see. */
  courier(from, to, owner) {
    const a = new Actor(-1, { card: {}, owner, controller: owner }); a.p = { x: from.x, y: from.y, z: 20, rx: 0, ry: Math.PI, rz: 0, w: from.w }; a.t = { x: to.x, y: to.y, z: 10, rx: -0.1, ry: Math.PI, rz: 0, w: to.w * 0.7 };
    a.fly = { from: { ...a.p }, k: 0, dur: 0.5, big: false, to: 'hand', slot: 'hand', arc: 70, turns: 0, tilt: 0.2 }; a.front = true;
    this.loose.push({ kind: 'gone', a }); Sfx.play('draw', this.pan(from.x));
  }
  shatter(a, glow, wait) {
    this.loose.push({ kind: 'shard', mode: 0, a, t: -wait, life: 1.25, glow, push: a.strike ? [0, 0, 0] : [(Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, 0] });
    this.fx.after(wait, () => { const p = { x: a.p.x, y: a.p.y, z: Math.max(6, a.p.z) }; this.fx.sparks(p, glow.map(v => v * 0.5), 30, 340); this.fx.smoke(p, [0.07, 0.05, 0.08], 12, a.p.w * 0.4); this.fx.light({ ...p, z: p.z + 50, r: 460, c: glow.map(v => v * 2.6), life: 0.6 }); this.fx.decal({ x: p.x, y: p.y, r: a.p.w * 1.5, kind: DECAL.crack, c: glow, life: 1.9 }); this.fx.jolt(2); });
  }
  /** A wisp that leaves a card and sinks into its pile. */
  soul(from, pile, c) {
    if (!pile) return;
    const p0 = { x: from.x, y: from.y, z: Math.max(10, from.z) }, p1 = { x: pile.x, y: pile.y, z: 12 }, path = arc(p0, p1, 110, 30);
    path.forEach((q, i) => this.fx.after(0.25 + i * 0.022, () => { this.fx.part({ ...q, s: 13, s1: 3, c: c.map(v => v * 1.5), life: 0.5 }); if (i % 3 === 0) this.fx.part({ ...q, vz: -20, s: 3, c: c.map(v => v * 2.4), shape: SHAPE.glint, life: 0.7 }); }));
    this.fx.after(0.95, () => this.fx.decal({ ...p1, z: 0.8, r: 60, kind: DECAL.ring, c, life: 0.5 }));
  }

  // ---------- fights
  /** Attackers rush in as combat damage is dealt; the blow lands a sixth of a second later. */
  charge() {
    const view = /** @type {TableView} */ (this.view), g = view.g, key = `${g.turn}|${g.combatStep12 || ''}`;
    if (g.phase !== 'combat' || key === this.strikeKey) return;
    const men = g.players.flatMap(p => p.battlefield.filter(o => o.attacking != null));
    if (!men.length) return;
    this.strikeKey = key;
    men.forEach((o, i) => {
      const a = this.actors.get(o.iid); if (!a || a.fly) return;
      const foe = o.blockedBy?.[0] ? this.actors.get(o.blockedBy[0].iid)?.p : o.attackingObj?.zone === 'battlefield' ? this.actors.get(o.attackingObj.iid)?.p : this.boards[o.attacking]?.av;
      if (!foe) return;
      a.strike = { k: 0, dur: 0.62, x: foe.x, y: foe.y, reach: o.blockedBy?.length ? 0.78 : 0.86 };
      const color = linear(g.players[o.controller].color), pow = g.power(o) || 0;
      this.fx.after(0.2 + (i % 4) * 0.02, () => { this.fx.clash({ x: foe.x, y: foe.y, z: 22 }, color, clamp(0.55 + pow * 0.09, 0.55, 1.5)); if (i < 4) Sfx.play(o.blockedBy?.length ? 'clash' : 'strike', this.pan(foe.x)); });
    });
  }
  hit({ iid, n }) {
    this.charge();
    const a = this.actors.get(iid); if (!a) return;
    const wait = this.view?.g.phase === 'combat' ? 0.2 : 0;
    this.fx.after(wait, () => { a.flash = [2.4, 0.25, 0.15]; a.lift = 14; this.number(a.p, `-${n}`, [1, 0.16, 0.12], clamp(24 + n * 2, 26, 60)); if (!wait) this.fx.sparks({ x: a.p.x, y: a.p.y, z: 14 }, [1, 0.3, 0.12], 16, 280); });
  }
  life({ p, d }) {
    const b = this.boards[p]; if (!b || !d) return;
    if (d < 0) this.charge();
    const at = { x: b.av.x, y: b.av.y, z: 14 }, num = { x: b.life.x + b.life.w / 2, y: b.life.y + b.life.h / 2, z: 20 };
    this.fx.after(d < 0 && this.view?.g.phase === 'combat' ? 0.2 : 0, () => { if (d < 0) { this.fx.wound(at, -d); this.number(num, String(d), [1, 0.14, 0.12], clamp(34 + -d * 2, 36, 92)); } else { this.fx.heal(at, d); this.number(num, `+${d}`, [0.2, 1, 0.42], clamp(34 + d * 1.5, 36, 80)); } });
  }
  number(p, text, c, size) {
    // (several numbers at one spot fan out beside each other)
    const n = this.fx.words.filter(w => w.kind === 'number' && w.t < 0.7 && Math.abs((w.at ?? w.x) - p.x) < 8 && Math.abs(w.y - p.y) < 60).length;
    this.fx.word({ at: p.x, x: p.x - n * size * 1.15, y: p.y, z: (p.z || 0) + 30, text, c, size, life: 1.35 });
  }
  turn(p) {
    const b = this.boards[p.idx]; if (!b) return;
    this.fx.words = this.fx.words.filter(w => w.kind !== 'title');
    this.fx.word({ kind: 'title', text: p.name, small: `Turn ${this.view?.g.turn}`, c: linear(p.color).map(v => 0.25 + v * 0.9), size: 78, life: 1.75 });
    this.fx.light({ x: b.x + b.w / 2, y: b.y + b.h / 2, z: 160, r: 800, c: b.color.map(v => v * 5), life: 1.2 });
    this.fx.decal({ x: b.av.x, y: b.av.y, r: 130, kind: DECAL.circle, c: b.color.map(v => v * 1.4), life: 1.6 });
  }
  /** The flat table's particle bursts (fx.js) come here while the 3D table is on. @returns {boolean} true when shown */
  burst(target, color, kind) {
    if (!this.on || !this.inv) return false;
    if (!['cast', 'spell', 'land'].includes(kind)) return true; // (blows, hits, deaths, healing and combos are drawn from the game's own events)
    const p = this.at(target); if (!p) return true;
    if (kind === 'cast') { const c = linear(color); this.fx.light({ ...p, z: 70, r: 420, c: c.map(v => v * 5), life: 0.6 }); this.fx.decal({ x: p.x, y: p.y, r: 95, kind: DECAL.circle, c: c.map(v => v * 1.6), life: 1.2 }); this.fx.many(20, i => { const a = i / 20 * 6.283; return { cx: p.x, cy: p.y, x: p.x + Math.cos(a) * 46, y: p.y + Math.sin(a) * 46, z: 6, vz: 120, swirl: 4, s: 6, c: c.map(v => v * 2.2), life: 0.9 }; }); }
    else if (kind === 'spell') { const a = [...this.actors.values()].find(x => x.slot === 'spot' && x.el?.contains(target)); if (a) { a.halo = null; this.fx.after(0.25, () => magicOf(a.o.card).forEach(m => this.fx.magic({ x: a.p.x, y: a.p.y, z: a.p.z - 20 }, m, a.p.w * 0.75, 0.55))); } }
    else if (kind === 'land') { const iid = +(target.dataset?.iid || 0), o = this.view?.g.objects.get(iid); this.fx.after(0.4, () => magicOf(o?.card).slice(0, 2).forEach(m => this.fx.magic({ x: p.x, y: p.y, z: 4 }, m, (p.w || 60) * 0.9, 0.5))); }
    return true;
  }

  // ---------- every frame
  frame(now) {
    if (!this.on) return;
    this.raf = requestAnimationFrame(t => this.frame(t));
    const view = this.view, table = view?.els.table, menu = document.getElementById('startMenu'), setup = document.getElementById('setup');
    if (!view || !table?.isConnected || document.hidden || (menu && !menu.hidden) || (setup && !setup.hidden)) { this.last = now; return; }
    if (this.canvas.parentElement !== table.parentElement) { this.wrap().prepend(this.canvas); this.wrap().append(this.front); }
    const still = motionOff(), quiet = still || document.body.classList.contains('less-motion');
    // nothing going on: half the frames are plenty (and hardly any with Fewer animations)
    const lively = this.fx.alive || this.moving || this.hoverId || this.dirty;
    const gap = lively ? 0 : still ? 400 : 30;
    if (now - this.last < gap) return;
    const raw = this.last ? (now - this.last) / 1000 : 0.016, dt = Math.min(0.05, raw);
    this.last = now; this.time += dt;
    this.adapt(raw, lively);
    try { this.advance(dt, still, quiet); this.draw(); } catch (e) { this.broken = 'drawing it failed.'; console.warn('3D table:', e); this.hide(); }
  }
  /** Auto graphics: a lighter picture when frames come slowly for a while. */
  adapt(raw, lively) {
    if (this.quality !== 'auto' || !lively || raw > 0.4) return;
    if (raw > 0.027) { this.slow++; this.fast = 0; } else if (++this.fast > 200) { this.slow = 0; this.fast = 0; }
    if (this.slow > 70 && this.level !== 'low') { this.level = this.level === 'high' ? 'balanced' : 'low'; this.slow = 0; if (this.W) this.size(); }
  }
  advance(dt, still, quiet) {
    const view = /** @type {TableView} */ (this.view), g = view.g, c = this.cam, body = document.body.dataset;
    // the camera: CSS perspective from just above the middle, the table hinged at its near edge
    const goal = (TILT[/** @type {keyof typeof TILT} */ (this.pref || body.camera || 'auto')] ?? TILT.auto) * Math.PI / 180;
    c.tilt = still || !this.settled ? goal : damp(c.tilt, goal, 5, dt); this.settled = true;
    const sway = quiet ? 0 : 1;
    c.px = damp(c.px, sway * this.mouse.x * 0.011, 3, dt); c.py = damp(c.py, sway * this.mouse.y * -0.009, 3, dt);
    c.push = damp(c.push || 0, 0, 1.1, dt);
    // (a resized window: the camera fits it in this very frame)
    const box = this.wrap(); if (box.clientWidth !== this.W || box.clientHeight !== this.H) this.fit(box.clientWidth, box.clientHeight);
    const W = this.W || 1, H = this.H || 1, sh = still ? 0 : this.fx.shake, t = this.time;
    const lens = this.lens = { p: Math.max(900, H * 1.9), ox: W / 2, oy: H * 0.32 };
    const tilt = c.tilt + c.py + sway * Math.sin(t * 0.31) * 0.0022, yaw = c.px + sway * Math.sin(t * 0.23) * 0.0022;
    this.M = mul(mul(mul(move(W / 2 + Math.sin(t * 71) * sh, H + Math.cos(t * 83) * sh * 0.7, (c.push || 0) * sway * 16), rotX(tilt)), rotY(yaw)), move(-W / 2, -H, 0));
    this.inv = invertRigid(this.M);
    if (this.dirty || this.time - this.laid > 0.4) this.layout();
    if (!this.W) return;
    const css = `matrix3d(${mul(cssPerspective(lens.p, lens.ox, lens.oy), this.M).map(v => +v.toFixed(6)).join(',')})`;
    if (css !== this.css) { this.css = css; view.els.table.style.transform = css; }
    this.VP = mul(projection(lens.p, lens.ox, lens.oy, W, H), this.M);
    const e = apply(this.inv, lens.ox, lens.oy, lens.p); this.eye = e;
    const r = apply(this.inv, 1, 0, 0), u = apply(this.inv, 0, -1, 0), z = apply(this.inv, 0, 0, 0);
    this.right = [r[0] - z[0], r[1] - z[1], r[2] - z[2]]; this.up = [u[0] - z[0], u[1] - z[1], u[2] - z[2]];

    for (const b of this.boards) { b.glow = damp(b.glow, g.over ? (g.winner === b.p || g.winners?.includes(b.p) ? 1.25 : 0) : g.active === b.p.idx && g.turn > 0 ? 1 : 0, 3.5, dt); b.lost = damp(b.lost, b.p.lost ? 1 : 0, 1.2, dt); }
    this.moving = false;
    for (const a of this.actors.values()) this.pose(a, dt, still);
    this.loose = this.loose.filter(x => {
      if (x.kind === 'shard') { x.t += dt; if (x.t < 0) this.pose(x.a, dt, still); return x.t < x.life; }
      const flying = !!x.a.fly; this.pose(x.a, dt, still, x.kind === 'gone'); return x.kind === 'echo' || (flying && !!x.a.fly);
    });
    if (still) { this.fx.clear(); this.air.clear(); }
    this.fx.step(dt); this.air.step(dt);
    if (!quiet) this.air.motes(W, H);
    if (!still) for (const f of this.flames()) if (Math.random() < dt * 20) this.air.part({ x: f.x + (Math.random() - 0.5) * 1.5, y: f.y - 2, z: f.z + 6, vz: 26, s: 8, s1: 3, c: [1.5, 0.62, 0.14], shape: SHAPE.flame, rot: 0, drag: 0.4, life: 0.42 });
  }
  pose(a, dt, still, leaving = false) {
    const p = a.p, t = a.t, time = this.time;
    if (a.born >= 0) { a.born += dt * 1.9; if (a.born >= 1) a.born = -1; }
    if (still) { a.p = { ...t }; a.fly = null; a.front = a.slot === 'spot'; a.el?.classList.remove('fly3'); a.flash = [0, 0, 0]; return; }
    a.flash = a.flash.map(v => (v < 0.01 ? 0 : v * Math.exp(-dt * 5)));
    a.bend = damp(a.bend, 0, 9, dt); a.twist = damp(a.twist, 0, 7, dt); a.lift = damp(a.lift, 0, 6, dt);
    if (a.fly) {
      const f = a.fly; f.k += dt / f.dur; this.moving = true;
      if (f.k >= 1) { if (leaving) { a.fly = null; return; } a.p = { ...a.t }; this.land(a); return; }
      const k = f.big ? (f.k < 0.62 ? smooth(f.k / 0.62) * 0.96 : 0.96 + 0.04 * ((f.k - 0.62) / 0.38) ** 3) : smooth(f.k), x0 = p.x, y0 = p.y;
      // (a big arrival climbs, hangs, and comes down hard)
      const h = f.big ? (f.k < 0.62 ? Math.sin(f.k / 0.62 * Math.PI / 2) : 1 - ((f.k - 0.62) / 0.38) ** 3) : 4 * k * (1 - k);
      p.x = mix(f.from.x, t.x, k); p.y = mix(f.from.y, t.y, k); p.z = mix(f.from.z, t.z, k) + f.arc * h; p.w = mix(f.from.w, t.w, f.to === 'spot' ? backOut(f.k) : k) * (f.big ? 1 + 0.25 * h : 1);
      const bell = Math.sin(Math.PI * k);
      p.rx = mix(f.from.rx, t.rx, k) - bell * (f.big ? 0.5 : 0.28); p.ry = mix(f.from.ry, near(f.from.ry, t.ry), k) + f.tilt * bell + (f.turns ? Math.PI * 2 * smooth(k) : 0); p.rz = mix(f.from.rz, near(f.from.rz, t.rz), k) + bell * f.tilt * 0.5;
      const sp = Math.hypot(p.x - x0, p.y - y0) / Math.max(dt, 0.004);
      a.bend = clamp(sp / 9000, 0, 0.16) * (f.k < 0.5 ? 1 : -0.6); a.twist = f.tilt * bell * 0.35;
      if ((f.big || f.to === 'battlefield') && Math.random() < 0.7) { const c = MAGIC[magicOf(a.o.card)[0]].c; this.fx.part({ x: p.x + (Math.random() - 0.5) * p.w, y: p.y + (Math.random() - 0.5) * p.w, z: p.z - 4, vz: -20, s: f.big ? 9 : 4.5, c: c.map(v => v * 2), life: 0.55 }); }
      return;
    }
    let x = t.x, y = t.y, z = t.z, rx = t.rx, ry = t.ry, rz = t.rz, w = t.w;
    if (a.slot === 'spot' || a.front) { z += Math.sin(time * 1.7 + a.phase) * 5; y += Math.cos(time * 1.3 + a.phase) * 3; rx = -this.cam.tilt + Math.sin(time * 1.1 + a.phase) * 0.05; ry += Math.sin(time * 0.9 + a.phase) * 0.13 + this.mouse.x * 0.08; }
    else {
      const over = this.hoverId === a.iid && document.body.dataset.motion !== 'still' ? 1 : 0; a.hover = damp(a.hover, over, 13, dt);
      if (a.hover > 0.01) { z += a.hover * (a.slot.startsWith('hand') ? 58 : 30); w *= 1 + 0.13 * a.hover; rx = mix(rx, -0.22, a.hover) ; ry += this.mouse.x * 0.16 * a.hover; this.moving = true; }
      if (a.attacking) { z += 24 + Math.sin(time * 3.4 + a.phase) * 3.5; rx -= 0.17; }
      if (a.blocking) { z += 17; rx -= 0.1; }
      if (a.chosen) z += 20;
    }
    if (a.strike) {
      const s = a.strike; s.k += dt / s.dur; this.moving = true;
      if (s.k >= 1) a.strike = null;
      else { const k = s.k < 0.32 ? (s.k / 0.32) ** 2 : 1 - smooth((s.k - 0.32) / 0.68); x = mix(t.x, s.x, k * s.reach); y = mix(t.y, s.y, k * s.reach); z += Math.sin(Math.min(1, s.k / 0.32) * Math.PI) * 46 + 12 * k; rx += -0.35 * k; p.x = x; p.y = y; a.bend = 0.1 * k; }
    }
    z += a.lift;
    const far = Math.abs(p.x - x) + Math.abs(p.y - y) + Math.abs(p.rz - near(p.rz, rz)) * 40; if (far > 0.6) this.moving = true;
    const turn = Math.abs(near(p.rz, rz) - p.rz);
    p.x = damp(p.x, x, 13, dt); p.y = damp(p.y, y, 13, dt); p.w = damp(p.w, w, 14, dt);
    p.z = damp(p.z, z + Math.min(26, turn * 26), 14, dt); p.rx = damp(p.rx, rx, 12, dt); p.ry = damp(p.ry, near(p.ry, ry), 10, dt); p.rz = damp(p.rz, near(p.rz, rz), 13, dt);
    if (turn > 0.2) a.twist = 0.08;
  }

  // ---------- drawing
  flames() { const y = 2, l = 52, r = this.W - 52; return [{ x: l, y, z: 40, s: 12, h: 38 }, { x: l + 40, y: y + 3, z: 27, s: 10, h: 25 }, { x: r, y, z: 40, s: 12, h: 38 }, { x: r - 40, y: y + 3, z: 27, s: 10, h: 25 }]; }
  light() {
    const H = /** @type {any} */ (this.hall), t = this.time, fl = k => 0.86 + 0.09 * Math.sin(t * 9.1 + k) + 0.07 * Math.sin(t * 15.7 + k * 2);
    const L = [{ x: 72, y: 24, z: 190, r: 660, c: H.a.map(v => v * 2.1 * fl(1)) }, { x: this.W - 72, y: 24, z: 190, r: 660, c: H.a.map(v => v * 2.1 * fl(4)) }];
    const b = this.boards.reduce((m, x) => (x.glow > (m?.glow || 0.02) ? x : m), null);
    if (b) L.push({ x: b.x + b.w / 2, y: b.y + b.h * 0.35, z: 150, r: 520, c: b.color.map(v => v * 0.8 * b.glow) });
    for (const x of [...this.fx.lights].filter(l => l.t >= 0).sort((p, q) => q.t / q.life - p.t / p.life).slice(-(6 - L.length))) { const k = (1 - x.t / x.life) ** 1.6; L.push({ ...x, c: x.c.map(v => v * k) }); }
    const lp = new Array(24).fill(0), lc = new Array(18).fill(0);
    L.slice(0, 6).forEach((l, i) => { lp[i * 4] = l.x; lp[i * 4 + 1] = l.y; lp[i * 4 + 2] = l.z; lp[i * 4 + 3] = l.r; for (let j = 0; j < 3; j++) lc[i * 3 + j] = l.c[j]; });
    const x0 = -160, y0 = -170, q = this.shadow;
    return { uVP: this.VP, uEye: this.eye, uKeyDir: [-0.33, -0.46, 0.824], uKeyCol: H.key, uSky: H.sky, uGround: H.ground, uEnvA: H.a, uEnvB: H.b, uLP: lp, uLC: lc, uShadow: 0, uShadowOn: q ? 1 : 0, uShadowBox: [x0, y0, 1 / (this.W + 320), 1 / (this.H + 300)], uShadowZ: [-60, 1 / 520], uTime: t };
  }
  bindTex(unit, tex) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); return unit; }
  matrix(p, w) { return mul(mul(mul(move(p.x, p.y, p.z), rotZ(p.rz)), rotY(p.ry)), rotX(p.rx)); }
  /** The picture for a card: the sharp one when it is drawn large. */
  face(a) {
    const c = a.o?.card; if (!c || (!c.imgNormal && !c.imgSmall)) return c?.name ? { tex: this.plainFace(c).tex } : null;
    const large = a.p.w * (devicePixelRatio || 1) > 105 || a.hover > 0.05;
    return (large && this.tex.get(c.imgNormal)) || this.tex.get(c.imgSmall) || this.tex.get(c.imgNormal);
  }
  /** Draws one card; `prog` is the lit card or its shadow. */
  card(prog, a, o = {}) {
    const p = a.p, w = p.w, h = w * RATIO, tall = o.tall || w * 0.03 + 0.8;
    let m = this.matrix(p, w), k = 1;
    if (a.born >= 0) { k = backOut(a.born); m = mul(m, scale(Math.max(0.05, k), Math.max(0.05, k), 1)); }
    if (prog === this.pr.depth) { prog.set({ uM: m, uDim: [w, h, tall], uBend: a.bend, uTwist: a.twist, uDissolve: 0 }); this.mCard.draw(); return; }
    const f = o.back ? null : this.face(a), pan = a.clip && !a.front && a.hover < 0.05 && !a.strike && !a.attacking ? a.clip : [-1e5, -1e5, 1e5, 1e5];
    this.bindTex(1, f?.tex || this.white()); this.bindTex(2, this.backTex);
    const glow = a.born >= 0 ? MAGIC[magicOf(a.o?.card)[0]].c.map(v => v * 1.6 * (1 - a.born)) : [0, 0, 0];
    prog.set({ uM: m, uDim: [w, h, tall], uBend: a.bend, uTwist: a.twist, uFace: 1, uBack: 2, uHas: f ? 1 : 0, uClip: pan, uFlash: a.flash.map((v, i) => v + glow[i]), uGlow: [0, 0, 0], uDissolve: 0, uGray: a.gray, uFoil: a.foil, uLayers: o.layers || 1, uAlpha: 1, uDim2: a.dim, uSelf: a.front || a.hover > 0.3 ? 0.6 : 0.5 });
    this.mCard.draw();
  }
  white() { return (this.drawn('white', () => { const c = document.createElement('canvas'); c.width = c.height = 4; const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')); x.fillStyle = '#100e14'; x.fillRect(0, 0, 4, 4); return c; })).tex; }

  /** Everything solid that lies on the boards; for the light's view (shadow) and the camera's. */
  things(prog, shadow) {
    for (const b of this.boards) {
      for (const z of ['library', 'graveyard', 'exile']) {
        const q = b.piles[z]; if (!q || !q.n) continue;
        const tall = clamp(1.5 + q.n * 0.24, 1.8, 24), top = q.top;
        const a = this.stand || (this.stand = new Actor(-2, null)); a.o = { card: z === 'library' ? {} : top?.card || {} }; a.p = { x: q.x, y: q.y, z: TOP + tall / 2, rx: 0, ry: z === 'library' ? Math.PI : 0, rz: 0, w: q.w }; a.gray = z === 'exile' ? 0.55 : z === 'graveyard' ? 0.25 : 0; a.dim = z === 'library' ? 1 : 0.85; a.hover = 0; a.front = false; a.clip = null; a.foil = 0;
        this.card(prog, a, { tall, layers: Math.min(26, q.n), back: z === 'library' });
      }
      const n = b.backs.length;
      b.backs.forEach((q, i) => { const a = this.stand2 || (this.stand2 = new Actor(-3, { card: {} })), f = i - (n - 1) / 2; a.p = { x: q.x, y: q.y + Math.abs(f) * 0.5, z: TOP + 6 + i * 0.35, rx: -0.22, ry: Math.PI, rz: f * 0.02, w: Math.max(q.w, 22) }; this.card(prog, a, { back: true }); });
    }
    for (const a of this.actors.values()) if (shadow || !a.front) this.card(prog, a);
    if (shadow) for (const x of this.loose) if (x.kind !== 'shard' || x.t < 0) this.card(prog, x.a);
  }

  draw() {
    const gl = this.gl, P = this.pr;
    if (!this.W || !this.targets || !this.backTex || !this.boards.length || gl.isContextLost()) return;
    const U = this.light();
    gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
    // 1. the lamp's view, for the shadows
    this.bindTex(0, null);
    this.shadow.bind(); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
    P.depth.use().set(U); this.things(P.depth, true);
    for (const f of this.flames()) { P.depth.set({ uM: mul(move(f.x, f.y, TOP - 6), scale(f.s, f.s, f.h)), uDim: [1, 1, 1], uBend: 0, uTwist: 0 }); this.mCandle.draw(); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    this.bindTex(0, this.shadow.tex);
    // 2. what flies in front of the boards goes on the front layer
    const front = this.fx.busy || this.ribbonsOn() || [...this.actors.values()].some(a => a.front) || this.loose.length > 0;
    if (front) { this.targets.scene.bind(); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.drawFront(U); this.finish(true); this.pen.clearRect(0, 0, this.front.width, this.front.height); this.pen.drawImage(this.canvas, 0, 0); this.inked = true; }
    else if (this.inked) { this.pen.clearRect(0, 0, this.front.width, this.front.height); this.inked = false; }
    // 3. the table itself
    gl.enable(gl.DEPTH_TEST); // (the finishing pass turns it off)
    this.targets.scene.bind(); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.drawBack(U); this.finish(false);
  }
  drawBack(U) {
    const gl = this.gl, P = this.pr, H = /** @type {any} */ (this.hall), W = this.W, h = this.H, S = P.solid.use().set(U);
    const pic = k => this.tex.get(`/skins/textures/${k}.jpg`, { repeat: true })?.tex || this.white();
    this.bindTex(1, pic(H.top)); this.bindTex(2, pic(H.mat)); this.bindTex(3, this.white());
    const day = this.view?.g.dayNight === 'night' ? 0.72 : 1;
    S.set({ uTexA: 1, uTexB: 2, uArt: 3, uMetalCol: H.metal, uArtOn: 0, uLost: 0, uActive: 0 });
    const tw = W + 90, th = h + 130;
    S.set({ uKind: 0, uM: move(W / 2, h / 2 - 18, -38), uDim: [tw, th, 56], uTint: H.tint.map(v => v * day), uRough: H.rough, uSeat: H.gem, uEmis: 0.5, uCenter: [W / 2, h / 2, Math.min(W, h) * 0.36, 0] }); this.mSlab.draw();
    for (const b of this.boards) {
      const art = this.tex.get(b.art);
      this.bindTex(3, art?.tex || this.white());
      S.set({ uKind: 1, uM: move(b.x + b.w / 2, b.y + b.h / 2, TOP - 3.5), uDim: [b.w, b.h, 7], uTint: H.matTint, uArtOn: art ? 1 : 0, uArtRatio: art ? art.w / art.h : 1.37, uSeat: b.color, uActive: b.glow, uLost: b.lost }); this.mSlab.draw();
      const face = this.tex.get(b.av.url), r = b.av.r; this.bindTex(3, face?.tex || this.white());
      S.set({ uKind: 2, uM: mul(move(b.av.x, b.av.y, TOP), mul(rotZ(0), scale(r, r, r * 0.6))), uDim: [1, 1, 1], uArtOn: face ? 1 : 0, uArtRatio: face ? face.w / face.h : 1 }); this.mMedal.draw();
    }
    for (const f of this.flames()) { S.set({ uKind: 3, uM: mul(move(f.x, f.y, TOP - 6), scale(f.s, f.s, f.h)), uDim: [1, 1, 1], uTint: [0.8, 0.68, 0.48], uEmis: 0.9 }); this.mCandle.draw(); }
    for (const [x, y, s, a] of [[W * 0.5, 2, 24, 0], [W * 0.5 - 24, 6, 15, -0.35], [W * 0.5 + 22, 5, 17, 0.3], [W * 0.27, 4, 13, 0.2], [W * 0.73, 4, 14, -0.2]]) { S.set({ uKind: 4, uM: mul(mul(move(x, y, TOP - 7), rotY(a)), scale(s * 0.62, s * 0.62, s * 1.9)), uDim: [1, 1, 1], uTint: H.gem, uEmis: 0.9 }); this.mCrystal.draw(); }
    // light lying under the cards
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    P.decal.use().set(U); gl.bindVertexArray(this.empty);
    for (const d of this.fx.decals) { if (d.t < 0) continue; P.decal.set({ uKind: d.kind, uT: d.t / d.life, uSeed: d.seed, uPower: d.power, uColor: d.c, uSize: [d.r, d.r], uInner: [1, 1], uM: mul(move(d.x, d.y, TOP + d.z), rotZ(d.rot)) }); gl.drawArrays(gl.TRIANGLES, 0, 6); }
    for (const a of this.actors.values()) {
      if (!a.halo || a.fly || a.front) continue;
      if (a.clip && (a.p.x < a.clip[0] || a.p.x > a.clip[2] || a.p.y < a.clip[1] || a.p.y > a.clip[3])) continue;
      const w = a.p.w / 2, k = w * RATIO, m = a.halo === HALO.boss ? 9 : 17;
      P.decal.set({ uKind: DECAL.halo, uT: 0, uSeed: a.phase, uPower: 1, uColor: a.halo, uSize: [w + m, k + m], uInner: [w, k], uM: mul(move(a.p.x, a.p.y, Math.max(TOP + 0.9, a.p.z - a.p.w * 0.015 - 0.6)), mul(rotZ(a.p.rz), rotX(a.p.rx))) }); gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
    P.card.use().set(U); this.things(P.card, false);
    // the hall, wherever nothing nearer was drawn
    P.room.use().set({ ...U, uAspect: W / h, uDrift: [this.cam.px * -6, this.cam.py * 4] }); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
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
    for (const x of this.loose) if (x.kind !== 'shard' || x.t < 0) this.card(P.card, x.a);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    P.shard.use().set(U);
    for (const x of this.loose) {
      if (x.kind !== 'shard' || x.t < 0) continue;
      const a = x.a, f = this.face(a); this.bindTex(1, f?.tex || this.white()); this.bindTex(2, this.backTex);
      P.shard.set({ uM: this.matrix(a.p, a.p.w), uDim: [a.p.w, a.p.w * RATIO, 1], uT: x.t / x.life, uMode: x.mode, uPush: x.push || [0, 0, 0], uGlow: x.glow, uFace: 1, uBack: 2, uHas: f ? 1 : 0 }); this.mShard.draw();
    }
    // arcs of light: attacks, blocks and what each spell on the stack is aimed at
    gl.depthMask(false); P.ribbon.use().set({ uVP: this.VP, uTime: U.uTime });
    /** @type {[P3[], number[]][]} */ const heads = []; const still = motionOff();
    if (!g.clock.ff) {
      for (const p of g.players) for (const o of p.battlefield) {
        if (o.attacking == null) continue;
        const a = this.actors.get(o.iid); if (!a) continue;
        const foe = o.attackingObj?.zone === 'battlefield' ? this.actors.get(o.attackingObj.iid)?.p : this.boards[o.attacking]?.av;
        const color = linear(p.color).map(v => 0.12 + v * 1.5);
        if (foe) { const path = arc({ x: a.t.x, y: a.t.y, z: 30 }, { x: foe.x, y: foe.y, z: 16 }, clamp(Math.hypot(foe.x - a.t.x, foe.y - a.t.y) * 0.16, 30, 120)); this.ribbon(path.slice(0, -2), 9, 0, color, still ? 0.7 : 1); heads.push([path, color]); }
        for (const b of o.blockedBy || []) { const q = this.actors.get(b.iid); if (q) this.ribbon(arc({ x: q.p.x, y: q.p.y, z: 26 }, { x: a.p.x, y: a.p.y, z: 34 }, 24, 12), 11, 1, [0.35, 0.8, 2.2], 1); }
      }
      for (const it of g.stack) for (const t of (it.targets || []).filter(Boolean)) {
        const from = this.loose.find(x => x.kind === 'echo' && x.iid === it.o.iid)?.a.p || this.actors.get(it.o.iid)?.p, to = t.obj ? this.actors.get(t.obj.iid)?.p : t.player != null ? this.boards[t.player]?.av : null;
        if (!from || !to || from === to) continue;
        const color = linear(it.p.color).map(v => 0.2 + v * 1.3), path = arc(from, { x: to.x, y: to.y, z: 16 }, 40); this.ribbon(path.slice(0, -1), 8, 2, color, 1); heads.push([path, color]);
      }
    }
    for (const b of this.fx.bolts) if (b.t >= 0) { const s = b.seed + Math.floor(b.t * 22) * 131; this.ribbon(jagged(b.a, b.b, s), 7, 4, b.c, 1 - b.t / b.life); this.ribbon(jagged(b.a, b.b, s + 57, 9, 0.16), 3.5, 4, b.c, 0.6 * (1 - b.t / b.life)); }
    gl.depthMask(true);
    if (heads.length) {
      P.solid.use().set({ ...U, uKind: 5, uMetal: 0.2, uRough: 0.3, uDim: [1, 1, 1], uTexA: 1, uTexB: 2, uArt: 1 });
      for (const [path, color] of heads) {
        const e = path[path.length - 1], b = path[path.length - 3], d = [e.x - b.x, e.y - b.y, e.z - b.z], l = Math.hypot(...d) || 1, k = d.map(v => v / l), s = Math.abs(k[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1];
        let u = [s[1] * k[2] - s[2] * k[1], s[2] * k[0] - s[0] * k[2], s[0] * k[1] - s[1] * k[0]]; const ul = Math.hypot(...u) || 1; u = u.map(v => v / ul); const q = [k[1] * u[2] - k[2] * u[1], k[2] * u[0] - k[0] * u[2], k[0] * u[1] - k[1] * u[0]], r = 10;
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
    P.down.use(); let src = T.scene.tex, sw = T.w, sh = T.h;
    B.forEach((b, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.fbo); gl.viewport(0, 0, b.w, b.h); this.bindTex(1, src); P.down.set({ uTex: 1, uPx: [1 / sw, 1 / sh], uCut: i ? 0 : 0.95 }); gl.drawArrays(gl.TRIANGLES, 0, 3); src = b.tex; sw = b.w; sh = b.h; });
    P.up.use(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = B.length - 1; i > 0; i--) { const d = B[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, d.fbo); gl.viewport(0, 0, d.w, d.h); this.bindTex(1, B[i].tex); P.up.set({ uTex: 1, uPx: [1 / B[i].w, 1 / B[i].h], uK: 0.85 }); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, T.w, T.h);
    this.bindTex(1, T.scene.tex); this.bindTex(2, B[0].tex);
    P.finish.use().set({ uTex: 1, uBloom: 2, uGlowK: 0.2, uTime: this.time, uFront: front ? 1 : 0, uVig: 0.34, uGrade: this.view?.g.dayNight === 'night' ? [0.8, 0.9, 1.15] : [1.04, 1, 0.96] }); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
/** The page's one 3D table; ui.js hands it each new game. */
export const table3d = new Table3D();
Fx.deep = (target, color, kind) => table3d.burst(target, color, kind);
