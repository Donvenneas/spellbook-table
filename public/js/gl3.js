// A small WebGL 2 toolkit for the 3D table (table3d.js) and the 3D dice (dice3.js): matrices that match the browser's
// own CSS 3D maths, meshes built in code, a texture store and the render targets. Written for this game; no library.
// Matrices are column-major, the order both WebGL and CSS matrix3d() use. The page's axes are kept throughout:
// x to the right, y down the screen, z out of the screen towards the person.

/** @typedef {Float32Array | number[]} Mat */

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = k => { k = clamp(k); return k * k * (3 - 2 * k); };
/** Slows down into place, going a little past it first. */
export const backOut = (k, s = 1.4) => { k = clamp(k) - 1; return k * k * ((s + 1) * k + s) + 1; };

/** The angle b, turned whole circles to lie nearest a. */
export const near = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d; };

/** a × b @param {Mat} a @param {Mat} b */
export function mul(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}
export const move = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export const scale = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
export const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
export const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
export const rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
/** The point (x, y, z) through m, with the perspective divide. @param {Mat} m */
export function apply(m, x, y, z) {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, (m[2] * x + m[6] * y + m[10] * z + m[14]) / w];
}
/** The inverse of a rotation and a move (no scaling, no perspective). @param {Mat} m */
export function invertRigid(m) {
  const r = [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, 0, 0, 0, 1];
  for (let i = 0; i < 3; i++) r[12 + i] = -(r[i] * m[12] + r[4 + i] * m[13] + r[8 + i] * m[14]);
  return r;
}
/** CSS perspective(p) seen from the point (ox, oy). */
export const cssPerspective = (p, ox, oy) => mul(mul(move(ox, oy, 0), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, -1 / p, 0, 0, 0, 1]), move(-ox, -oy, 0));
/** The clip-space matrix that puts every point where CSS perspective(p) from (ox, oy) puts it in a w × h box. */
export function projection(p, ox, oy, w, h, near = 60, far = 9000) {
  const a = (far + near) / (far - near), b = -2 * far * near / (far - near);
  return [2 * p / w, 0, 0, 0, 0, -2 * p / h, 0, 0, 1 - 2 * ox / w, -(1 - 2 * oy / h), -a, -1, -p, p, a * p + b, p];
}

// ---------- programs
/** Starts making a program without waiting for it: ready() says when it is done, done() hands it over (and waits if need be).
 * @param {WebGL2RenderingContext} gl */
export function prepare(gl, vs, fs, name = '') {
  const side = gl.getExtension('KHR_parallel_shader_compile'), make = (type, src) => {
    const s = /** @type {WebGLShader} */ (gl.createShader(type));
    gl.shaderSource(s, `#version 300 es\nprecision highp float;\nprecision highp int;\n${src}`);
    gl.compileShader(s); return s;
  };
  const p = /** @type {WebGLProgram} */ (gl.createProgram());
  const parts = [make(gl.VERTEX_SHADER, vs), make(gl.FRAGMENT_SHADER, fs)]; for (const s of parts) gl.attachShader(p, s);
  gl.linkProgram(p); /** @type {ReturnType<typeof wrap> | null} */ let made = null;
  return {
    ready: () => !!made || !side || gl.isContextLost() || !!gl.getProgramParameter(p, side.COMPLETION_STATUS_KHR),
    done() {
      if (made) return made;
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) { for (const s of parts) if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`3D shader ${name}: ${gl.getShaderInfoLog(s)}`); throw new Error(`3D program ${name}: ${gl.getProgramInfoLog(p)}`); }
      for (const s of parts) gl.deleteShader(s);
      return made = wrap(gl, p);
    },
  };
}
/** A program, made at once. @param {WebGL2RenderingContext} gl */
export const program = (gl, vs, fs, name = '') => prepare(gl, vs, fs, name).done();
/** @param {WebGL2RenderingContext} gl @param {WebGLProgram} p */
function wrap(gl, p) {
  /** @type {Record<string, { loc: WebGLUniformLocation | null, type: number, size: number }>} */
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
  for (let i = 0; i < n; i++) { const a = /** @type {WebGLActiveInfo} */ (gl.getActiveUniform(p, i)); const k = a.name.replace(/\[0\]$/, ''); u[k] = { loc: gl.getUniformLocation(p, a.name), type: a.type, size: a.size }; }
  return {
    p,
    use() { gl.useProgram(p); return this; },
    /** Sets the uniforms this program has; names it doesn't use are skipped. @param {Record<string, any>} vals */
    set(vals) {
      for (const k in vals) {
        const x = u[k], v = vals[k];
        if (!x || v === undefined) continue;
        switch (x.type) {
          case gl.FLOAT: if (typeof v === 'number') gl.uniform1f(x.loc, v); else gl.uniform1fv(x.loc, v); break;
          case gl.FLOAT_VEC2: gl.uniform2fv(x.loc, v); break;
          case gl.FLOAT_VEC3: gl.uniform3fv(x.loc, v); break;
          case gl.FLOAT_VEC4: gl.uniform4fv(x.loc, v); break;
          case gl.FLOAT_MAT4: gl.uniformMatrix4fv(x.loc, false, v); break;
          default: gl.uniform1i(x.loc, v);
        }
      }
      return this;
    },
  };
}

// ---------- meshes: { pos, nor, uv, extra } as plain arrays, then buffers
/** @typedef {{ pos: number[], nor: number[], uv: number[], ex: number[], idx: number[] }} Geo */
/** @returns {Geo} */
const geo = () => ({ pos: [], nor: [], uv: [], ex: [], idx: [] });
/** @param {Geo} g */
function vert(g, x, y, z, nx, ny, nz, u, v, a = 0, b = 0, c = 0, d = 0) {
  g.pos.push(x, y, z); g.nor.push(nx, ny, nz); g.uv.push(u, v); g.ex.push(a, b, c, d);
  return g.pos.length / 3 - 1;
}

/** Half the width of a rounded 1 × 1 rectangle at height y (corner radii rx, ry). */
const halfWidth = (y, rx, ry) => { const d = Math.abs(y) - (0.5 - ry); return d <= 0 ? 0.5 : 0.5 - rx + rx * Math.sqrt(Math.max(0, 1 - (d / ry) ** 2)); };

/**
 * A playing card: 1 wide, 1 tall, 1 thick (scaled to size when drawn), rounded corners, and enough rows to bend.
 * extra.x says which part a corner belongs to: 0 the face, 1 the back, 2 the edge. bevel: how far the faces are set in
 * from the edge, as a part of the width, so the edge is rounded off and catches the light.
 */
export function cardGeo(radius = 0.055, ratio = 1.396, bevel = 0) {
  const g = geo(), ry = radius / ratio, ys = [];
  for (let i = 0; i <= 7; i++) ys.push(-0.5 + ry * (1 - Math.cos(i / 7 * Math.PI / 2)));
  for (let i = 1; i < 12; i++) ys.push(-0.5 + ry + (1 - 2 * ry) * i / 12);
  for (let i = 7; i >= 0; i--) ys.push(0.5 - ry * (1 - Math.cos(i / 7 * Math.PI / 2)));
  const cols = 6;
  for (const side of [0, 1]) {
    const start = g.pos.length / 3, z = side ? -0.5 : 0.5;
    for (const y of ys) { const w = halfWidth(y, radius, ry); for (let c = 0; c <= cols; c++) { const x = (-w + 2 * w * c / cols) * (1 - 2 * bevel), q = y * (1 - 2 * bevel / ratio); vert(g, x, q, z, 0, 0, side ? -1 : 1, side ? 0.5 - x : x + 0.5, q + 0.5, side); } }
    for (let r = 0; r < ys.length - 1; r++) for (let c = 0; c < cols; c++) { const a = start + r * (cols + 1) + c, b = a + cols + 1; g.idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  // the edge, walked once around
  const ring = [...ys.map(y => [halfWidth(y, radius, ry), y]), ...[...ys].reverse().map(y => [-halfWidth(y, radius, ry), y])];
  const s = g.pos.length / 3;
  ring.forEach(([x, y], i) => {
    const [px, py] = ring[(i + ring.length - 1) % ring.length], [qx, qy] = ring[(i + 1) % ring.length];
    let nx = qy - py, ny = -(qx - px); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const bx = x * (1 - 2 * bevel), by = y * (1 - 2 * bevel / ratio), h = Math.SQRT1_2;
    for (const [px2, py2, z, k] of bevel ? [[bx, by, 0.5, h], [x, y, 0.18, 0], [x, y, -0.18, 0], [bx, by, -0.5, -h]] : [[x, y, 0.5, 0], [x, y, -0.5, 0]]) vert(g, px2, py2, z, k ? nx * h : nx, k ? ny * h : ny, k, px2 + 0.5, py2 + 0.5, 2);
  });
  const rows = bevel ? 4 : 2;
  for (let i = 0; i < ring.length; i++) for (let k = 0; k < rows - 1; k++) { const a = s + i * rows + k, b = s + ((i + 1) % ring.length) * rows + k; g.idx.push(a, a + 1, b, b, a + 1, b + 1); }
  return g;
}

/** A card broken into flat pieces: extra = the piece's centre (x, y) and two random numbers, for the vertex shader. */
export function shardGeo(nx = 7, ny = 10, rnd = Math.random) {
  const g = geo(), P = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const ex = i > 0 && i < nx, ey = j > 0 && j < ny;
    P.push([i / nx - 0.5 + (ex ? (rnd() - 0.5) * 0.75 / nx : 0), j / ny - 0.5 + (ey ? (rnd() - 0.5) * 0.75 / ny : 0)]);
  }
  const tri = (a, b, c) => {
    const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, r = rnd(), q = rnd();
    for (const p of [a, b, c]) g.idx.push(vert(g, p[0], p[1], 0, 0, 0, 1, p[0] + 0.5, p[1] + 0.5, x, y, r, q));
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = P[j * (nx + 1) + i], b = P[j * (nx + 1) + i + 1], c = P[(j + 1) * (nx + 1) + i], d = P[(j + 1) * (nx + 1) + i + 1];
    if (rnd() < 0.5) { tri(a, b, c); tri(b, d, c); } else { tri(a, b, d); tri(a, d, c); }
  }
  return g;
}

/** A solid turned on a lathe: profile is [radius, z] from the bottom up; sharp corners stay sharp. */
export function latheGeo(profile, seg = 40) {
  const g = geo();
  for (let k = 0; k < profile.length - 1; k++) {
    const [r0, z0] = profile[k], [r1, z1] = profile[k + 1], l = Math.hypot(r1 - r0, z1 - z0) || 1, nr = (z1 - z0) / l, nz = -(r1 - r0) / l, s = g.pos.length / 3;
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), n = Math.sin(a);
      vert(g, c * r0, n * r0, z0, c * nr, n * nr, nz, r0 * c * 0.5 + 0.5, r0 * n * 0.5 + 0.5, k, z0);
      vert(g, c * r1, n * r1, z1, c * nr, n * nr, nz, r1 * c * 0.5 + 0.5, r1 * n * 0.5 + 0.5, k, z1);
    }
    for (let i = 0; i < seg; i++) { const a = s + i * 2; g.idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  return g;
}

/** Flat-shaded triangles from corners and faces (crystals, dice). uv holds each corner's place in its own face. */
export function facetGeo(points, faces) {
  const g = geo();
  faces.forEach((f, k) => {
    const [a, b, c] = f.slice(0, 3).map(i => points[i]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1, mid = f.reduce((m, i) => [m[0] + points[i][0] / f.length, m[1] + points[i][1] / f.length, m[2] + points[i][2] / f.length], [0, 0, 0]);
    n = n.map(x => x / l);
    if (n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] < 0) n = n.map(x => -x);
    const s = f.map((i, j) => { const t = j / f.length * Math.PI * 2 - Math.PI / 2; return vert(g, points[i][0], points[i][1], points[i][2], n[0], n[1], n[2], 0.5 + 0.5 * Math.cos(t), 0.5 + 0.5 * Math.sin(t), k); });
    for (let j = 1; j < f.length - 1; j++) g.idx.push(s[0], s[j], s[j + 1]);
  });
  return g;
}

/** A twenty-sided die of radius 1: its twelve corners and twenty faces. */
export function icosahedron() {
  const t = (1 + Math.sqrt(5)) / 2, k = 1 / Math.hypot(1, t);
  const points = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(p => p.map(x => x * k));
  const faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  return { points, faces };
}
/** A crystal: a six-sided column with a point. */
export function crystalGeo() {
  const pts = [], f = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; pts.push([Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0]); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; pts.push([Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.62 + (i % 2) * 0.08]); }
  pts.push([0.05, -0.04, 1]);
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; f.push([i, j, 6 + j, 6 + i], [6 + i, 6 + j, 12]); }
  return facetGeo(pts, f);
}

/** @param {WebGL2RenderingContext} gl @param {Geo} g */
export function mesh(gl, g) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  /** @type {[number[], number][]} */
  const parts = [[g.pos, 3], [g.nor, 3], [g.uv, 2], [g.ex, 4]];
  const bufs = parts.map(() => gl.createBuffer()), index = gl.createBuffer();
  parts.forEach(([data, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, bufs[i]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.idx), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  let many = null;
  return {
    draw() { gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, g.idx.length, gl.UNSIGNED_SHORT, 0); },
    /** Draws n of it at once; buf holds 24 numbers each: a matrix, then two sets of four (shaders3.js, "depth"). */
    drawMany(buf, n) {
      if (!n) return;
      if (!many) {
        many = gl.createVertexArray(); gl.bindVertexArray(many);
        parts.forEach(([, size], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, bufs[i]); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, 0, 0); });
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, 96, i * 16); gl.vertexAttribDivisor(4 + i, 1); }
      }
      gl.bindVertexArray(many); gl.drawElementsInstanced(gl.TRIANGLES, g.idx.length, gl.UNSIGNED_SHORT, 0, n);
    },
  };
}

// ---------- textures
/**
 * Pictures by address, loaded once, the least recently used dropped when there are too many. get() answers at once:
 * the texture, or null while it loads (or if it can't be loaded).
 * paced: pictures wait, already read, until pump() (once a frame) hands them to the graphics card a few at a time.
 * @param {WebGL2RenderingContext} gl
 */
export function textureStore(gl, max = 260, onLoad = () => {}, paced = false) {
  /** @type {Map<string, { tex: WebGLTexture | null, state: 'loading' | 'ready' | 'bad', used: number, w: number, h: number, retry: number }>} */
  const all = new Map();
  const an = gl.getExtension('EXT_texture_filter_anisotropic');
  const aniso = an ? Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 0;
  let clock = 0, mark = 0;
  /** @type {(() => void)[]} */ let queue = [];
  /** @param {TexImageSource} src */
  const upload = (src, { repeat = false, srgb = true, premultiply = false } = {}) => {
    const tex = gl.createTexture();
    // (a slot of its own: the ones a frame is using keep their textures)
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
    gl.texImage2D(gl.TEXTURE_2D, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    if (an && aniso) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, aniso);
    return tex;
  };
  const trim = () => {
    if (all.size <= max) return;
    // (never one the last frame used: a board with more pictures than fit would load them again and again)
    for (const [k, e] of [...all].filter(([, x]) => x.state !== 'loading' && x.used <= mark).sort((a, b) => a[1].used - b[1].used).slice(0, all.size - max)) { gl.deleteTexture(e.tex); all.delete(k); }
  };
  return {
    upload,
    /** @param {string | null | undefined} url */
    get(url, opts = {}) {
      if (!url) return null;
      let e = all.get(url);
      if (e && e.state === 'bad' && performance.now() > e.retry) { all.delete(url); e = undefined; }
      if (!e) {
        const made = e = { tex: null, state: /** @type {'loading' | 'ready' | 'bad'} */ ('loading'), used: clock, w: 0, h: 0, retry: 0 };
        all.set(url, made);
        const img = new Image();
        // (a friend's page loads Scryfall's pictures itself; WebGL may only read them when asked for this way)
        if (/^https?:/.test(url) && !url.startsWith(location.origin)) img.crossOrigin = 'anonymous';
        img.decoding = 'async';
        const bad = () => { made.state = 'bad'; made.retry = performance.now() + 20000; };
        const give = () => {
          if (gl.isContextLost()) return;
          try { made.tex = upload(img, opts); made.w = img.naturalWidth; made.h = img.naturalHeight; made.state = 'ready'; trim(); onLoad(); } catch { bad(); }
        };
        img.onload = () => { if (paced) img.decode().then(() => queue.push(give), bad); else give(); };
        img.onerror = bad;
        img.src = url;
      }
      e.used = ++clock;
      return e.state === 'ready' ? e : null;
    },
    /** Hands waiting pictures over: at least one, and more while it is quick. @param {number} [ms] */
    pump(ms = 3) {
      const t = performance.now(); if (queue.length) do /** @type {() => void} */ (queue.shift())(); while (queue.length && performance.now() - t < ms);
      mark = clock;
    },
    get waiting() { return queue.length; },
    get size() { return all.size; },
  };
}

// ---------- render targets
/** A picture to draw into: half-float color, no depth. @param {WebGL2RenderingContext} gl */
export function target(gl, w, h, internal = gl.RGBA16F, filter = gl.LINEAR) {
  const tex = gl.createTexture(), fbo = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, internal, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { tex, fbo, w, h, free() { gl.deleteTexture(tex); gl.deleteFramebuffer(fbo); } };
}
/** A smoothed-edge target with depth, resolved into a plain one. @param {WebGL2RenderingContext} gl */
export function sceneTarget(gl, w, h, samples) {
  const out = target(gl, w, h), fbo = gl.createFramebuffer(), col = gl.createRenderbuffer(), dep = gl.createRenderbuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.bindRenderbuffer(gl.RENDERBUFFER, col); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA16F, w, h);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, col);
  gl.bindRenderbuffer(gl.RENDERBUFFER, dep); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dep);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  return {
    ok, w, h, tex: out.tex,
    bind() { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, w, h); },
    resolve() {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, out.fbo);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    },
    free() { out.free(); gl.deleteFramebuffer(fbo); gl.deleteRenderbuffer(col); gl.deleteRenderbuffer(dep); },
  };
}
/** @param {WebGL2RenderingContext} gl */
export function shadowTarget(gl, size) {
  const tex = gl.createTexture(), fbo = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
  gl.drawBuffers([gl.NONE]);
  return { tex, size, bind() { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, size, size); }, free() { gl.deleteTexture(tex); gl.deleteFramebuffer(fbo); } };
}

/** Whether this browser draws WebGL 2 on a real graphics card (a software renderer would crawl). */
let supported = /** @type {boolean | null} */ (null);
export function hardware3d() {
  if (supported !== null) return supported;
  supported = false;
  try {
    const c = document.createElement('canvas'), gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    const e = gl.getExtension('WEBGL_debug_renderer_info'), name = String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '');
    supported = !!gl.getExtension('EXT_color_buffer_float') && !/swiftshader|llvmpipe|software|basic render/i.test(name);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { /* no WebGL here */ }
  return supported;
}
