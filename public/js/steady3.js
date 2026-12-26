// What keeps the 3D table steady (FX-ROADMAP section U): the limit on flashes, the choice of a lighter picture when
// frames run late, the graphics card's own timer, the frame graph and the graphics report. Nothing here reads or
// changes a game.

/**
 * No more than three flashes in any second of real time in any one place (WCAG 2.3.1). A light, or light lying on the
 * table, asks as it goes off; past two it becomes a soft glow that swells and fades instead (beams and sparks, which
 * don't ask, leave room for the third).
 */
export class FlashGuard {
  constructor(most = 2) { this.most = most; /** when and where the last ones went off, in real seconds @type {{ t: number, x: number, y: number, r: number }[]} */ this.at = []; this.softened = 0; }
  /** @param {number} now @param {{ x: number, y: number, r: number }} q */
  ask(now, q) {
    this.at = this.at.filter(e => now - e.t < 1.05 && e.t <= now);
    const near = this.at.filter(e => Math.hypot(e.x - q.x, e.y - q.y) < (e.r + q.r) * 0.8);
    // (the parts of one burst go off together and are seen as one)
    if (near.length && now - near[near.length - 1].t < 0.05) return true;
    if (near.length >= this.most) { this.softened++; return false; }
    this.at.push({ t: now, x: q.x, y: q.y, r: q.r }); return true;
  }
  clear() { this.at = []; }
}
/** How much of the screen's brightness a light is: its strongest color over the size of what it reaches. @param {{ c: number[], r: number }} l */
export const glare = l => Math.max(...l.c) * Math.min(1, l.r / 900) ** 2;

/** The steps of the picture's size, as parts of the level's own. */
export const SIZES = [1, 0.85, 0.7];
/**
 * Auto graphics: decides from the time each frame took when the picture gets smaller, when the level goes down, and
 * when the picture may grow again. Growing too early is answered with a longer wait, so it never swings to and fro.
 */
export class Pace {
  constructor() { this.reset(); }
  reset() { this.late = 0; this.good = 0; this.size = 0; this.wait = 8; this.calm = 0; this.grew = Infinity; }
  /**
   * @param {number} s seconds since the last frame @param {number} gpu the graphics card's own time in milliseconds (0: not known)
   * @returns {'' | 'size' | 'level'} what changed
   */
  frame(s, gpu = 0) {
    this.calm += s; this.grew += s;
    if (s > 0.027) { this.late++; this.good = 0; this.calm = 0; } else if (++this.good > 200) { this.late = 0; this.good = 0; }
    if (this.late > (this.size < SIZES.length - 1 ? 25 : 70)) {
      this.late = 0; this.good = 0; this.calm = 0;
      if (this.grew < 20) this.wait = Math.min(240, this.wait * 2);
      this.grew = Infinity;
      if (this.size < SIZES.length - 1) { this.size++; return 'size'; }
      this.size = 0; return 'level';
    }
    // (with the card's own time known, only when the larger picture would surely fit in a sixtieth of a second)
    if (this.size && this.calm > this.wait && (!gpu || gpu * (SIZES[this.size - 1] / SIZES[this.size]) ** 2 < 11)) { this.size--; this.calm = 0; this.grew = 0; return 'size'; }
    return '';
  }
}
/** The level to start with, from what a picture at High took in the first three seconds. @param {number} ms */
export const levelFor = ms => (ms <= 12 ? 'high' : ms <= 22 ? 'medium' : 'low');
/** @param {number[]} list */
export const middle = list => { const a = [...list].sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; };
/** How many pictures the graphics card keeps, by the device's memory in GB (browsers say at most 8; unknown counts as enough). @param {number} [gb] */
export const picturesFor = gb => (!gb || gb >= 8 ? 260 : gb >= 4 ? 170 : 100);

/** How long the graphics card takes for each part of a picture. It answers a few frames later, so nothing waits for it. */
export class GpuTimer {
  /** @param {WebGL2RenderingContext} gl */
  constructor(gl) {
    this.gl = gl; this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.on = false; this.open = null; this.n = 0;
    /** @type {{ q: WebGLQuery, name: string, frame: number }[]} */ this.waiting = []; /** @type {WebGLQuery[]} */ this.free = [];
    /** milliseconds, smoothed @type {Record<string, number>} */ this.ms = {}; /** the last whole picture */ this.last = 0; this.total = 0; this.count = 0;
    this.sum = { frame: -1, ms: 0, /** @type {Record<string, number>} */ by: {} };
  }
  /** A new picture; is it timed? @param {boolean} every */
  start(every) { this.n++; this.on = !!this.ext && (every || this.n % 6 === 0) && this.waiting.length < 40; }
  /** The next part begins (and the one before ends). @param {string} name */
  pass(name) {
    if (!this.on) return; this.end(); const q = this.free.pop() || this.gl.createQuery(); if (!q) return;
    this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q); this.open = { q, name, frame: this.n };
  }
  end() { if (!this.open) return; this.gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.waiting.push(this.open); this.open = null; }
  /** Takes the answers that are ready. */
  read() {
    if (!this.waiting.length) return; const gl = this.gl;
    if (gl.getParameter(this.ext.GPU_DISJOINT_EXT)) { for (const w of this.waiting) gl.deleteQuery(w.q); this.waiting = []; this.sum.frame = -1; return; }
    while (this.waiting.length && gl.getQueryParameter(this.waiting[0].q, gl.QUERY_RESULT_AVAILABLE)) {
      const w = /** @type {{ q: WebGLQuery, name: string, frame: number }} */ (this.waiting.shift()), ms = gl.getQueryParameter(w.q, gl.QUERY_RESULT) / 1e6, s = this.sum; this.free.push(w.q);
      if (w.frame !== s.frame) { this.done(); s.frame = w.frame; s.ms = 0; s.by = {}; }
      s.ms += ms; s.by[w.name] = (s.by[w.name] || 0) + ms;
    }
  }
  done() {
    const s = this.sum; if (s.frame < 0) return; const k = this.count++ ? 0.15 : 1; this.last = s.ms; this.total += (s.ms - this.total) * k;
    for (const n of new Set([...Object.keys(s.by), ...Object.keys(this.ms)])) this.ms[n] = (this.ms[n] || 0) + ((s.by[n] || 0) - (this.ms[n] || 0)) * (n in this.ms ? 0.15 : 1);
  }
}

/** The last two hundred frames, for the graph and the report. */
export class Frames {
  constructor(n = 200) { this.gap = new Float32Array(n); this.work = new Float32Array(n); this.i = 0; this.n = 0; }
  /** @param {number} gap milliseconds since the last frame @param {number} work the page's own time for it */
  add(gap, work) { this.gap[this.i] = gap; this.work[this.i] = work; this.i = (this.i + 1) % this.gap.length; this.n = Math.min(this.gap.length, this.n + 1); }
  /** @param {'gap' | 'work'} what */
  list(what) { return Array.from({ length: this.n }, (_, k) => this[what][(this.i - this.n + k + this.gap.length) % this.gap.length]); }
  say() { const g = this.list('gap').sort((a, b) => a - b), w = this.list('work').sort((a, b) => a - b), at = (l, k) => l[Math.min(l.length - 1, Math.floor(l.length * k))] || 0; return { fps: at(g, 0.5) ? 1000 / at(g, 0.5) : 0, slow: at(g, 0.95), work: at(w, 0.5), workSlow: at(w, 0.95) }; }
}
/** Draws the graph: a bar for each frame, lines at 60 and 30 a second. @param {CanvasRenderingContext2D} x @param {Frames} f @param {string[]} lines */
export function drawGraph(x, f, lines) {
  const W = x.canvas.width, H = x.canvas.height, top = 16 * lines.length + 12, h = H - top - 6, y = ms => H - 6 - Math.min(1, ms / 50) * h, gaps = f.list('gap'), work = f.list('work'), w = W / f.gap.length;
  x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(10,10,14,.86)'; x.fillRect(0, 0, W, H);
  gaps.forEach((g, i) => { x.fillStyle = g > 34 ? '#ff8a70' : g > 17.5 ? '#ffd166' : '#7bd88f'; x.fillRect(i * w, y(g), Math.max(1, w - 0.4), H - 6 - y(g)); x.fillStyle = '#4a9eff'; x.fillRect(i * w, y(work[i]), Math.max(1, w - 0.4), H - 6 - y(work[i])); });
  x.fillStyle = 'rgba(255,255,255,.55)'; for (const ms of [16.7, 33.3]) x.fillRect(0, y(ms), W, 1);
  x.fillStyle = '#fff'; x.font = '12px ui-monospace, Consolas, monospace'; x.textBaseline = 'top'; lines.forEach((l, i) => x.fillText(l, 8, 8 + i * 16, W - 16));
}

/**
 * The graphics report: what the 3D table runs on and how fast, as plain text to paste into a message. It holds no name,
 * address, path, deck or card.
 * @param {any} t the Table3D @param {{ version?: string, agent?: string, look?: Record<string, any> }} [o]
 */
export function graphicsReport(t, { version = '', agent = '', look = {} } = {}) {
  const gl = t.gl, info = gl?.getExtension('WEBGL_debug_renderer_info'), n = v => (Number.isFinite(v) ? v.toFixed(1) : '?'), s = t.shown.say(), g = t.timer, out = [`Spellbook Table ${version || '?'}: graphics report`];
  out.push(`3D table: ${t.status() || 'not started'}`, `Browser: ${(/(?:Chrome|Firefox|Version)\/\d+/.exec(agent) || ['unknown'])[0].replace('Version', 'Safari').replace('/', ' ')} on ${/Windows|Mac|Android|Linux|iPhone|iPad/.exec(agent)?.[0] || 'another system'}`);
  if (gl && !gl.isContextLost()) out.push(`Graphics card: ${String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).slice(0, 120)}`, `Largest picture: ${gl.getParameter(gl.MAX_TEXTURE_SIZE)}`);
  if (t.targets) out.push(`Picture: ${t.targets.w}x${t.targets.h}, ${t.targets.scene.samples ?? t.opt.samples} samples, shadows ${t.opt.shadow || 'off'}, size step ${Math.round(SIZES[t.auto.size] * 100)}%`);
  if (t.shown.n) out.push(`Frames: ${n(s.fps)} a second, slow ones ${n(s.slow)} ms; the page's own work ${n(s.work)} ms, slow ones ${n(s.workSlow)} ms`);
  out.push(g?.count ? `Graphics card's time: ${n(g.total)} ms (${Object.entries(g.ms).map(([k, v]) => `${k} ${n(v)}`).join(', ')})` : "Graphics card's time: this browser doesn't tell");
  out.push(`On the table: ${t.actors.size} cards, ${t.fx.parts.length} particles, ${t.tex?.size ?? 0} pictures kept; context lost ${t.lost || 0} times; flashes softened ${t.fx.guard.softened}`);
  const set = Object.entries(look).filter(([k, v]) => /^look_(?:three|res|camera)\w*$/.test(k) && /^[\w. -]{0,20}$/.test(String(v))); if (set.length) out.push(`Settings: ${set.map(([k, v]) => `${k.slice(5)} ${v === '' ? 'by level' : v}`).join(', ')}`);
  return out.join('\n');
}
