// Dice as solid objects (1.111.0): polished gem dice with engraved gold numbers that are thrown in, bounce, spin and come
// to rest on the number the engine already rolled. Four, six, eight, twelve and twenty sides are real solids; other dice
// keep the flat drawing (dice12.js). Only shows a roll, never makes one.
import { mul, move, scale, rotX, rotY, icosahedron, program, hardware3d, clamp, smooth } from './gl3.js';
import { PIPS } from './counterkit.js';

/** @typedef {[number, number, number]} V3 */
const sub = (a, b) => /** @type {V3} */ ([a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => /** @type {V3} */ ([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
const unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return /** @type {V3} */ ([a[0] / l, a[1] / l, a[2] / l]); };
const middle = list => /** @type {V3} */ (list.reduce((m, p) => [m[0] + p[0] / list.length, m[1] + p[1] / list.length, m[2] + p[2] / list.length], [0, 0, 0]));

/** The corners and faces of a die with this many sides, or null when it isn't one of the regular solids. */
export function solid(sides) {
  if (sides === 20) return icosahedron();
  if (sides === 4) { const k = 1 / Math.sqrt(3); return { points: [[k, k, k], [k, -k, -k], [-k, k, -k], [-k, -k, k]], faces: [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]] }; }
  if (sides === 8) return { points: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], faces: [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]] };
  if (sides === 6) return dual(/** @type {{ points: number[][], faces: number[][] }} */ (solid(8)));
  if (sides === 12) return dual(icosahedron());
  return null;
}
/** The solid with a corner in the middle of each face (a cube from an octahedron, twelve sides from twenty). */
function dual({ points, faces }) {
  const mids = faces.map(f => unit(middle(f.map(i => points[i]))));
  return {
    points: mids,
    faces: points.map((p, i) => {
      const n = unit(p), around = faces.map((f, k) => (f.includes(i) ? k : -1)).filter(k => k >= 0);
      const u = unit(sub(mids[around[0]], n.map(x => x * dot(mids[around[0]], n)))), v = cross(n, u);
      return around.sort((a, b) => Math.atan2(dot(mids[a], v), dot(mids[a], u)) - Math.atan2(dot(mids[b], v), dot(mids[b], u)));
    }),
  };
}

/**
 * Each face as { n: facing, u: up for its number, r: right, c: middle, size: distance from the middle to an edge, ring }.
 * Numbers sit so that opposite faces add up to sides + 1 where a face has an opposite one.
 */
export function dieFaces(sides) {
  const s = solid(sides); if (!s) return null;
  const list = s.faces.map(f => {
    const pts = f.map(i => /** @type {V3} */ (s.points[i])), c = middle(pts), n = unit(c), u = unit(sub(pts[0], c)), r = cross(u, n);
    const e = middle([pts[0], pts[1]]);
    return { n, u: sides === 6 ? unit(sub(e, c)) : u, r, c, size: Math.hypot(...sub(e, c)), ring: pts, value: 0 };
  });
  for (const f of list) f.r = cross(f.u, f.n);
  // (low numbers spread out over the die: steps of 7 or 3 share no factor with the number of faces)
  let low = 1; const step = sides === 20 ? 7 : sides === 12 ? 5 : 1;
  for (let i = 0; i < sides; i++) {
    const f = list[(i * step) % sides]; if (f.value) continue;
    const back = list.find(o => dot(o.n, f.n) < -0.999);
    if (back) { const flip = low % 2 === 0; f.value = flip ? sides + 1 - low : low; back.value = flip ? low : sides + 1 - low; low++; } else f.value = low++;
  }
  return list;
}
/** The turn that brings a face to look at you with its number upright (column-major). */
export const facing = f => [f.r[0], f.u[0], f.n[0], 0, f.r[1], f.u[1], f.n[1], 0, f.r[2], f.u[2], f.n[2], 0, 0, 0, 0, 1];
/** A turn by `t` about the axis `a`. */
export function about(a, t) {
  const [x, y, z] = unit(a), c = Math.cos(t), s = Math.sin(t), i = 1 - c;
  return [x * x * i + c, x * y * i + z * s, x * z * i - y * s, 0, x * y * i - z * s, y * y * i + c, y * z * i + x * s, 0, x * z * i + y * s, y * z * i - x * s, z * z * i + c, 0, 0, 0, 0, 1];
}
/**
 * Where a thrown die is at k (0 to 1): its offset from its resting place in die radii, and how much of its spin is left.
 * It falls in from one side, bounces twice, lower each time, and has stopped turning at the end.
 */
export function thrown(k, side = 1) {
  k = clamp(k);
  const hop = k < 0.36 ? 3.4 * (1 - (k / 0.36) ** 2) : k < 0.68 ? 1.25 * (1 - (((k - 0.52) / 0.16) ** 2)) : k < 0.88 ? 0.34 * (1 - (((k - 0.78) / 0.1) ** 2)) : 0;
  return { x: side * -3.2 * (1 - k) ** 1.7, y: Math.max(0, hop), spin: (1 - k) ** 1.45 };
}

const VS = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aT; layout(location=3) in float aE;
  uniform mat4 uM; uniform vec4 uView; uniform float uR; out vec3 vN,vP; out vec2 vT; out float vE;
  void main(){ vec3 p=(uM*vec4(aP,1.)).xyz; vP=p; vN=mat3(uM)*aN; vT=aT; vE=aE; float w=1.-p.z/(uR*9.); gl_Position=vec4((uView.xy*w+p.xy)*uView.zw*2.-w*vec2(1.),-p.z/(uR*6.)*w,w); }`;
const FS = `in vec3 vN,vP; in vec2 vT; in float vE; out vec4 o; uniform sampler2D uNums; uniform vec3 uColor; uniform float uR,uHigh,uTime;
  vec3 sky(vec3 d){ float t=d.y*.5+.5; vec3 c=mix(vec3(.05,.035,.03),vec3(.32,.36,.46),t*t); c+=vec3(3.2,2.7,2.)*pow(max(0.,dot(d,normalize(vec3(-.45,.7,.55)))),60.); c+=vec3(1.1,.55,.22)*pow(max(0.,dot(d,normalize(vec3(.8,.1,.35)))),14.); return c+vec3(.5,.55,.7)*smoothstep(.72,.8,d.y)*smoothstep(.94,.86,d.y); }
  void main(){
    vec3 n=normalize(vN),v=normalize(vec3(0.,0.,uR*9.)-vP); float edge=smoothstep(.1,.03,vE); float num=texture(uNums,vT).r*(1.-edge);
    float hx=dFdx(num),hy=dFdy(num); n=normalize(n+vec3(-hx,hy,0.)*.5);
    float f=.05+.95*pow(1.-max(dot(n,v),0.),5.); vec3 l=normalize(vec3(-.45,.7,.55)); float d=max(dot(n,l),0.);
    vec3 r=reflect(-v,n), t=refract(-v,n,.66);
    float veins=.5+.5*sin(vP.x/uR*7.+3.*sin(vP.y/uR*4.+vP.z/uR*3.));
    vec3 gem=uColor*(.16+.7*d)+uColor*sky(t)*1.1+uColor*veins*.1; vec3 c=gem+sky(r)*f*1.4;
    vec3 gold=vec3(1.,.72,.3); vec3 g=gold*(.22+.8*d)+gold*sky(r)*1.1; c=mix(c,g,max(num,edge*.85));
    c+=uColor*uHigh*(.18+.12*sin(uTime*6.))+gold*num*uHigh*.5;
    c=c/(1.+c*.35); o=vec4(pow(c,vec3(1./2.2)),1.);
  }`;

/** One canvas and one context serve every roll. @type {{ canvas: HTMLCanvasElement, gl: WebGL2RenderingContext, prog: any, dice: Map<number, any> } | null} */
let kit = null;
function makeKit() {
  if (kit && !kit.gl.isContextLost()) return kit;
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  canvas.className = 'dice3'; canvas.setAttribute('aria-hidden', 'true');
  return (kit = { canvas, gl, prog: program(gl, VS, FS, 'dice'), dice: new Map() });
}
/**
 * A die's triangles (place, facing, place on the sheet, how near the edge: nine numbers a corner) and its sheet of numbers,
 * white on black; pips: a six-sided die with dots (counters3.js).
 * @param {any[]} faces @param {number} sides
 */
export function dieSheet(faces, sides, pips = false) {
  const data = [], N = 5, cell = 204;
  const pic = document.createElement('canvas'); pic.width = pic.height = N * cell;
  const x = /** @type {CanvasRenderingContext2D} */ (pic.getContext('2d'));
  x.fillStyle = '#000'; x.fillRect(0, 0, pic.width, pic.height); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  faces.forEach((f, i) => {
    const cx = (i % N + 0.5) * cell, cy = (Math.floor(i / N) + 0.5) * cell, txt = String(f.value), big = f.size * (sides === 6 || sides === 12 ? 1 : 0.92);
    if (pips) for (const [a, b] of PIPS[f.value]) { x.beginPath(); x.arc(cx + a * cell * 0.115, cy + b * cell * 0.115, cell * 0.047, 0, 7); x.fill(); }
    else x.font = `700 ${Math.round(cell * 0.5 * (txt.length > 1 ? 0.8 : 1))}px Cinzel, Georgia, serif`; if (!pips) x.fillText(txt, cx, cy + cell * 0.03);
    // (6 and 9 are told apart by a line under them)
    if ((txt === '6' || txt === '9') && sides > 8) x.fillRect(cx - cell * 0.13, cy + cell * 0.24, cell * 0.26, cell * 0.035);
    const uv = p => { const q = sub(p, f.c), k = 0.5 / (big * 2.1); return [(cx + clamp(dot(q, f.r) * k, -0.5, 0.5) * cell * 0.98) / pic.width, (cy - clamp(dot(q, f.u) * k, -0.5, 0.5) * cell * 0.98) / pic.height]; };
    // (the picture is laid over the inner part of the face; corners are cut into rings so it never stretches)
    f.ring.forEach((p, j) => {
      const q = f.ring[(j + 1) % f.ring.length];
      const at = (a, k) => /** @type {V3} */ ([f.c[0] + (a[0] - f.c[0]) * k, f.c[1] + (a[1] - f.c[1]) * k, f.c[2] + (a[2] - f.c[2]) * k]);
      const put = (a, k) => { const w = at(a, k); data.push(...w, ...f.n, ...uv(w), (1 - k)); };
      for (const [k0, k1] of [[0, 0.5], [0.5, 1]]) { put(p, k0); put(p, k1); put(q, k1); if (k0) { put(p, k0); put(q, k1); put(q, k0); } }
    });
  });
  return { data, pic };
}
/** A die's mesh and its sheet of numbers. */
function dieOf(K, sides) {
  if (K.dice.has(sides)) return K.dice.get(sides);
  const faces = /** @type {NonNullable<ReturnType<typeof dieFaces>>} */ (dieFaces(sides)), gl = K.gl, { data, pic } = dieSheet(faces, sides);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  [[3, 0], [3, 12], [2, 24], [1, 32]].forEach(([n, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, off); });
  const die = { faces, tex, vao, count: data.length / 9 };
  K.dice.set(sides, die);
  return die;
}
const rgb = hex => { const m = /^#?([0-9a-f]{6})/i.exec(hex || ''), v = m ? parseInt(m[1], 16) : 0x8888aa; return [v >> 16, v >> 8 & 255, v & 255].map(c => (c / 255) ** 2.2); };

/** Whether this die can be thrown in 3D on this computer. */
export const canThrow = sides => (sides === 20 || !!solid(sides)) && hardware3d();

/**
 * Throws the dice over their places in the page.
 * @param {HTMLElement} box @param {{ el: Element, roll: number, color: string, high: boolean }[]} dice
 * @param {{ sides: number, ms: number, onKnock?: (n: number) => void }} o
 * @returns {{ stop: () => void } | null}
 */
export function throwDice(box, dice, o) {
  /** @type {ReturnType<typeof makeKit>} */
  let K = null;
  try { K = makeKit(); if (!K) return null; dieOf(K, o.sides); } catch { kit = null; return null; }
  const { gl, canvas, prog } = K, die = dieOf(K, o.sides), start = performance.now(), dpr = Math.min(2, devicePixelRatio || 1);
  box.prepend(canvas);
  const plan = dice.map((d, i) => ({ ...d, c: rgb(d.color), side: i < dice.length / 2 ? 1 : -1, rest: facing(die.faces.find(f => f.value === d.roll) || die.faces[0]), axis: [Math.sin(i * 2.4 + d.roll) + 0.4, Math.cos(i * 1.7) + 0.3, 0.5], turns: 11 + (i * 5 + d.roll) % 6, late: i * 0.035 }));
  let raf = 0, over = false, knocks = 0;
  const frame = now => {
    if (over || !box.isConnected || gl.isContextLost()) return;
    raf = requestAnimationFrame(frame);
    const w = innerWidth, h = innerHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    const t = (now - start) / o.ms;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, die.tex); gl.bindVertexArray(die.vao); prog.use();
    for (const d of plan) {
      const b = d.el.getBoundingClientRect(), R = Math.min(b.width, b.height) * 0.6, k = clamp((t - d.late) / (1 - d.late)), at = thrown(k, d.side), done = smooth((t - 1) * 3);
      const sway = done * (d.high ? 0.16 : 0.07);
      let m = mul(mul(rotY(Math.sin(now / 900 + d.late * 40) * sway), rotX(Math.cos(now / 1100 + d.late * 30) * sway)), mul(about(d.axis, at.spin * d.turns), d.rest));
      const s = R * (1 + done * (d.high ? 0.16 : 0));
      m = mul(move(at.x * R, at.y * R, 0), mul(m, scale(s, s, s)));
      prog.set({ uM: m, uView: [b.left + b.width / 2, h - b.top - b.height / 2, 1 / w, 1 / h], uR: R, uNums: 0, uColor: d.c, uHigh: d.high ? done : 0, uTime: now / 1000 });
      gl.drawArrays(gl.TRIANGLES, 0, die.count);
    }
    const n = t > 0.78 ? 3 : t > 0.68 ? 2 : t > 0.36 ? 1 : 0; if (n > knocks) { knocks = n; o.onKnock?.(n); }
  };
  raf = requestAnimationFrame(frame);
  return { stop() { over = true; cancelAnimationFrame(raf); canvas.remove(); } };
}
