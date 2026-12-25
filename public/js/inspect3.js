// The card inspector in 3D (program phase 1): the picture in the card details window and in the deck builder's inspector
// becomes the solid card, drawn with the 3D table's own card shader, so its foil, holographic or etched finish and its
// thickness can be looked at from every side. Drag turns it, the wheel comes nearer, a double click (or Enter) turns it
// over, the arrow keys turn it, Home puts it back. The page's <img> stays where it was as the card's text for screen
// readers and as the fallback: without a graphics card, in High contrast, in Performance mode or with flat close-ups
// nothing here runs. One canvas serves every window; it only draws while it can be seen and something moves.

import { mul, move, rotX, rotY, scale, projection, program, cardGeo, mesh, textureStore, shadowTarget, hardware3d, clamp } from './gl3.js';
import { SHADERS } from './shaders3.js';
import { MAGIC } from './fx3.js';
import { lookOf } from './cardlook3.js';
import { wayOf } from './creatures3.js';
import { motionOff } from './fx.js';

const RATIO = 1.396, ROOM = 1.5; // the canvas is this much wider than the card, so a turned corner isn't cut off
/** The table's card shader ends in high-range color; here the last step to the screen's range is part of it. */
export const FACE = SHADERS.card[1].replace('o=vec4(c*uAlpha,uAlpha);', 'c=max(c,0.); float pk=max(c.r,max(c.g,c.b)); c/=1.+max(0.,pk-.8)*.7; c=clamp(c,0.,1.); o=vec4(mix(12.92*c,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)),1.);');

/** How the card is held: free of the page, so the tests can turn it. */
export class Hold {
  constructor() { this.reset(); }
  reset() { this.yaw = 0; this.pitch = 0; this.vy = 0; this.vp = 0; this.zoom = 1; this.side = 0; this.y = 0; this.p = 0; this.z = 1; this.free = 0; }
  /** Turned by a drag of dx, dy pixels on a card w pixels wide. */
  drag(dx, dy, w) { const k = Math.PI / Math.max(80, w); this.vy = dx * k; this.vp = -dy * k * 0.7; this.yaw += this.vy; this.pitch = clamp(this.pitch + this.vp, -1.1, 1.1); this.free = 1; }
  /** Let go: it settles with the nearest side facing you. */
  release() { this.side = Math.round((this.yaw + clamp(this.vy * 6, -0.9, 0.9)) / Math.PI); this.free = 0; }
  flip() { this.side = Math.round(this.yaw / Math.PI) + 1; this.free = 0; }
  nudge(dx, dy) { this.yaw = clamp(this.yaw + dx, this.side * Math.PI - 1.3, this.side * Math.PI + 1.3); this.pitch = clamp(this.pitch + dy, -1.1, 1.1); this.free = 1; }
  near(k) { this.zoom = clamp(this.zoom * k, 1, 2.2); }
  /** One step of time; ax and ay lean it towards the pointer. Returns whether it still moves. */
  step(dt, ax = 0, ay = 0) {
    if (!this.free) { const k = 1 - Math.exp(-dt * 5.5); this.yaw += (this.side * Math.PI + ax * 0.42 - this.yaw) * k; this.pitch += (ay * -0.3 - this.pitch) * k; }
    const k = 1 - Math.exp(-dt * 16), oy = this.y, op = this.p, oz = this.z;
    this.y += (this.yaw - this.y) * k; this.p += (this.pitch - this.p) * k; this.z += (this.zoom - this.z) * k;
    return Math.abs(this.y - oy) + Math.abs(this.p - op) + Math.abs(this.z - oz) > 1e-4 || Math.abs(this.yaw - this.y) > 1e-3;
  }
  /** Is the back towards you? */
  get turned() { return Math.abs(Math.round(this.yaw / Math.PI)) % 2 === 1; }
}

class Inspector {
  constructor() {
    this.hold = new Hold(); /** @type {any} */ this.gl = null; this.dead = false; this.raf = 0; this.last = 0; this.time = 0;
    /** @type {HTMLElement | null} */ this.host = null; /** @type {HTMLImageElement | null} */ this.img = null; /** @type {any} */ this.card = null;
    this.aim = [0, 0]; /** @type {MutationObserver | null} */ this.eyes = null;
  }
  wanted() {
    const b = document.body;
    return !this.dead && b.dataset.closeup !== 'flat' && !b.classList.contains('contrast') && !b.classList.contains('perf') && hardware3d();
  }
  /** Shows a card in 3D in place of its picture. @param {HTMLImageElement | null} img @param {any} card @returns {boolean} whether it did */
  attach(img, card) {
    if (!img || !card || !this.wanted()) return false;
    try { if (!this.gl) this.setup(); } catch (e) { this.dead = true; console.warn('3D card inspector:', e); return false; }
    this.detach();
    const host = this.host = document.createElement('div');
    host.className = 'card3d'; host.tabIndex = 0; host.setAttribute('role', 'group');
    host.setAttribute('aria-label', `${card.name}, in 3D: arrow keys turn it, Enter turns it over, Home puts it back`);
    const hint = document.createElement('small'); hint.className = 'card3d-hint'; hint.textContent = 'Drag to turn · double-click to flip · wheel to zoom';
    img.replaceWith(host); img.draggable = false; host.append(img, /** @type {HTMLCanvasElement} */ (this.canvas), hint); this.img = img; this.card = card; this.look = lookOf(card); this.hold.reset(); this.aim = [0, 0];
    this.eyes ||= new MutationObserver(() => this.wake());
    this.eyes.disconnect(); this.eyes.observe(img, { attributes: true, attributeFilter: ['src'] });
    this.listen(host); this.wake();
    return true;
  }
  detach() { cancelAnimationFrame(this.raf); this.raf = 0; this.canvas?.remove(); this.host?.classList.remove('on'); this.host = null; }
  listen(host) {
    const h = this.hold; let from = /** @type {{ x: number, y: number } | null} */ (null);
    host.addEventListener('dragstart', e => e.preventDefault()); // (the browser's own picture drag would end the turn)
    host.addEventListener('pointerdown', e => { if (e.button) return; from = { x: e.clientX, y: e.clientY }; try { host.setPointerCapture(e.pointerId); } catch { /* gone already */ } host.classList.add('held'); });
    host.addEventListener('pointermove', e => {
      if (from) { h.drag(e.clientX - from.x, e.clientY - from.y, host.clientWidth); from = { x: e.clientX, y: e.clientY }; }
      else { const r = host.getBoundingClientRect(); this.aim = [clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1), clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1)]; }
      this.wake();
    });
    const up = () => { if (!from) return; from = null; h.release(); host.classList.remove('held'); this.wake(); };
    host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
    host.addEventListener('pointerleave', () => { this.aim = [0, 0]; this.wake(); });
    host.addEventListener('dblclick', () => { h.flip(); this.wake(); });
    host.addEventListener('wheel', e => { e.preventDefault(); h.near(Math.exp(-e.deltaY * 0.0012)); this.wake(); }, { passive: false });
    host.addEventListener('keydown', e => {
      const go = { ArrowLeft: () => h.nudge(-0.22, 0), ArrowRight: () => h.nudge(0.22, 0), ArrowUp: () => h.nudge(0, 0.16), ArrowDown: () => h.nudge(0, -0.16), Enter: () => h.flip(), Home: () => h.reset(), '+': () => h.near(1.15), '=': () => h.near(1.15), '-': () => h.near(1 / 1.15) }[e.key];
      if (!go) return; e.preventDefault(); e.stopPropagation(); go(); this.wake();
    });
  }
  setup() {
    const c = this.canvas = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true');
    const gl = this.gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true });
    if (!gl) throw new Error('no WebGL 2');
    this.pr = program(gl, SHADERS.card[0], FACE, 'inspector'); this.mesh = mesh(gl, cardGeo(0.055, RATIO, 0.012));
    this.tex = textureStore(gl, 12, () => this.wake()); this.blank = shadowTarget(gl, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const back = document.createElement('canvas'); back.width = 256; back.height = 357; const x = /** @type {CanvasRenderingContext2D} */ (back.getContext('2d')), g = x.createRadialGradient(128, 178, 10, 128, 178, 214);
    g.addColorStop(0, '#a86a2c'); g.addColorStop(0.35, '#5a3517'); g.addColorStop(1, '#2c1a0c'); x.fillStyle = g; x.fillRect(0, 0, 256, 357);
    x.strokeStyle = '#d9b566'; x.lineWidth = 3; x.strokeRect(17, 17, 222, 323); x.lineWidth = 1.5; x.strokeRect(24, 24, 208, 309); x.beginPath(); x.ellipse(128, 178, 62, 88, 0, 0, 7); x.stroke();
    this.back = this.tex.upload(back);
    c.addEventListener('webglcontextlost', () => { this.dead = true; this.detach(); });
  }
  flip() { this.hold.flip(); this.wake(); }
  wake() { if (!this.raf && this.host) { this.last = 0; this.raf = requestAnimationFrame(t => this.tick(t)); } }
  tick(t) {
    this.raf = 0;
    const host = this.host; if (!host?.isConnected || !host.clientWidth || document.hidden) return; // (woken again by the next card or pointer)
    const dt = this.last ? Math.min(0.05, (t - this.last) / 1000) : 0.016; this.last = t; const still = motionOff(); if (!still) this.time += dt;
    // (with Fewer animations the card turns only when a person turns it)
    const moving = this.hold.step(still ? 1 : dt, still ? 0 : this.aim[0], still ? 0 : this.aim[1]);
    const ready = this.draw(); host.classList.toggle('on', ready);
    if (moving || !still || !ready) this.raf = requestAnimationFrame(x => this.tick(x));
  }
  /** @returns {boolean} whether the card's picture is there (until then the page's own shows) */
  draw() {
    const gl = this.gl, c = /** @type {HTMLCanvasElement} */ (this.canvas), host = /** @type {HTMLElement} */ (this.host), h = this.hold, card = this.card;
    const w = host.clientWidth, dpr = Math.min(2, devicePixelRatio || 1), W = w * ROOM, H = w * RATIO * ROOM, pw = Math.round(W * dpr), ph = Math.round(H * dpr);
    if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
    const face = this.tex.get(this.img?.src), other = card.backNormal && card.backNormal !== this.img?.src ? this.tex.get(card.backNormal) : null;
    if (!face) return false;
    const t = this.time, p = 1500, cx = W / 2, cy = H / 2, sway = motionOff() || h.free ? 0 : 1;
    const m = mul(mul(move(cx, cy, (h.z - 1) * 420), rotY(h.y + Math.sin(t * 0.7) * 0.05 * sway)), rotX(h.p + Math.cos(t * 0.55) * 0.025 * sway));
    const hue = MAGIC[this.look.hues[0]].c, lp = new Array(24).fill(0), lc = new Array(18).fill(0);
    [[cx - W * 0.5, cy - H * 0.35, 420, 1600, 0.75, 0.62, 0.48], [cx + W * 0.55, cy + H * 0.2, 260, 1200, ...hue.map(v => v * 0.55)]].forEach((l, i) => { for (let k = 0; k < 4; k++) lp[i * 4 + k] = l[k]; for (let k = 0; k < 3; k++) lc[i * 3 + k] = l[4 + k]; });
    gl.viewport(0, 0, pw, ph); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    [this.blank.tex, face.tex, other?.tex || this.back].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); });
    const kind = this.look.kind, foil = this.look.legend ? 0.8 : 0;
    this.pr.use().set({ uVP: projection(p, cx, cy, W, H), uM: m, uEye: [cx, cy, p], uKeyDir: [-0.33, -0.46, 0.824], uKeyCol: [0.95, 0.88, 0.76], uSky: [0.42, 0.42, 0.46], uGround: [0.2, 0.18, 0.18], uEnvA: [1, 0.78, 0.5], uEnvB: hue,
      uLP: lp, uLC: lc, uShadow: 0, uShadowOn: 0, uShadowBox: [0, 0, 1, 1], uShadowZ: [0, 1], uFace: 1, uBack: 2, uHas: 1, uDim: [w, w * RATIO, w * 0.024], uBend: 0, uTwist: 0, uClip: [-1e5, -1e5, 1e5, 1e5], uFlash: [0, 0, 0], uGlow: [0, 0, 0],
      uDissolve: 0, uGray: 0, uFoil: foil, uFin: this.look.finish === 'holo' ? 2 : this.look.finish === 'etched' ? 3 : 0, uEdge: [0, 0, 0], uPhase: 0, uArt: wayOf(kind).art, uLife: kind && !motionOff() ? 0.7 : 0, uLayers: 1, uAlpha: 1, uDim2: 1, uSelf: 0.45, uTime: t });
    this.mesh.draw();
    return true;
  }
}
/** The page's one inspector (ui.js's card details window, builder.js's inspector). */
export const inspect3 = new Inspector();
