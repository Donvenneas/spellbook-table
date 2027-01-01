// Counters as solid objects on the 3D table (item 2724): real dice for +1/+1, -1/-1 and loyalty, and for every other kind
// a token pressed from the outline counterkit.js draws on the flat table: a metal rim round an enamel face with the sign
// sunk into it, piled up to three high, with a plate for the number. They lie on their card and move with it, always
// with the number upright, and a die tumbles when its number changes. table3d.js calls lay() when it reads the page,
// cast() for the shadows and draw() for the picture. Only shows a game, never changes one.
import { mul, move, scale, rotY, rotZ, mesh, clamp, smooth } from './gl3.js';
import { dieFaces, dieSheet, facing, about } from './dice3.js';
import { BODIES, COLORS, SIGNS, countersOf, diceFor, laid, lookOfCounter, outline, places, seatOf, short, MOST, LIFT } from './counterkit.js';

/** @typedef {[number, number, number]} V3 */
const lin = (/** @type {string} */ hex) => { const v = parseInt(hex.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255].map(c => (c / 255) ** 2.2); };
const IVORY = lin('#fff3d8'), DARK = lin('#1d160f'), HOT = lin('#ff6a58');
const PALE = new Set(['white', 'bone', 'yellow', 'silver', 'gold', 'cyan', 'pink', 'amber']);
/** how thick a token is, for its width */ export const THICK = 0.13;

/**
 * A token pressed from an outline: 1 wide and 1 high about its middle, from z 0 to 1. The rim is part 0, the face part 1.
 * uv is the place in the outline's own box, so the sign lies where the flat table draws it.
 * @param {string} body
 */
export function pressGeo(body) {
  const pts = outline(body), cy = seatOf(body)[0], n = pts.length, g = { pos: [], nor: [], uv: [], ex: [], idx: [] };
  // (each corner's outward direction, between its two edges')
  const out = pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], e = [[p, a], [b, p]].map(([q, r]) => { const d = [q[0] - r[0], q[1] - r[1]], l = Math.hypot(d[0], d[1]) || 1; return [d[1] / l, -d[0] / l]; });
    let v = [e[0][0] + e[1][0], e[0][1] + e[1][1]]; const l = Math.hypot(v[0], v[1]) || 1; v = v.map(x => x / l); return v[0] * (p[0] - 12) + v[1] * (p[1] - cy) < 0 ? v.map(x => -x) : v;
  });
  // [how far out, height, how much the light sees the side, and the top, part]
  const rings = [[1, 0, 1, 0, 0], [1, 0.6, 1, 0.25, 0], [0.95, 0.9, 0.7, 0.75, 0], [0.89, 1, 0, 1, 0], [0.85, 0.93, -0.6, 0.8, 0], [0.84, 0.88, 0, 1, 1]];
  for (const [k, z, a, b, part] of rings) pts.forEach((p, i) => {
    const x = 12 + (p[0] - 12) * k, y = cy + (p[1] - cy) * k, l = Math.hypot(a, b);
    g.pos.push(x / 24 - 0.5, y / 24 - 0.5, z); g.nor.push(out[i][0] * a / l, out[i][1] * a / l, b / l); g.uv.push(x / 24, y / 24); g.ex.push(part, 0, 0, 0);
  });
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, s = r * n, t = s + n; g.idx.push(s + i, s + j, t + i, t + i, s + j, t + j); }
  const mid = g.pos.length / 3, last = (rings.length - 1) * n;
  g.pos.push(0, cy / 24 - 0.5, 0.88); g.nor.push(0, 0, 1); g.uv.push(0.5, cy / 24); g.ex.push(1, 0, 0, 0);
  for (let i = 0; i < n; i++) g.idx.push(mid, last + i, last + (i + 1) % n);
  return g;
}

/** The ten faces of a ten-sided die (two crowns of five kites), numbered 0 to 9 with opposite faces adding up to 9. */
export function tenFaces() {
  const h = (1 - Math.cos(Math.PI / 5)) / (1 + Math.cos(Math.PI / 5)), at = (/** @type {number} */ j) => /** @type {V3} */ ([Math.cos(j * Math.PI / 5), Math.sin(j * Math.PI / 5), (j % 2 ? -1 : 1) * h]);
  const cross = (/** @type {V3} */ a, /** @type {V3} */ b) => /** @type {V3} */ ([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]), dot = (/** @type {V3} */ a, /** @type {V3} */ b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = (/** @type {V3} */ a) => /** @type {V3} */ (a.map(x => x / (Math.hypot(...a) || 1)));
  return Array.from({ length: 10 }, (_, j) => {
    const pole = /** @type {V3} */ ([0, 0, j % 2 ? 1 : -1]), ring = [pole, at(j + 9), at(j), at(j + 1)], c = /** @type {V3} */ ([0, 1, 2].map(k => ring.reduce((s, p) => s + p[k], 0) / 4));
    const d = (/** @type {number} */ k) => /** @type {V3} */ (ring[k].map((x, i) => x - ring[0][i])); let n = unit(cross(d(1), d(3))); if (dot(n, c) < 0) n = /** @type {V3} */ (n.map(x => -x));
    const u0 = /** @type {V3} */ (pole.map((x, i) => x - c[i])), u = unit(/** @type {V3} */ (u0.map((x, i) => x - n[i] * dot(u0, n))));
    // (the face opposite j is j + 5)
    return { n, u, r: cross(u, n), c, size: 0.42, ring, value: j < 5 ? j : 14 - j };
  });
}
/** How far a die's middle is from its faces. @param {any[]} faces */
const inside = faces => faces[0].n.reduce((/** @type {number} */ s, /** @type {number} */ x, /** @type {number} */ i) => s + x * faces[0].c[i], 0);
/** How large each die is for its place: the radius round its corners, in place widths. */
const ROUND = /** @type {Record<string, number>} */ ({ 6: 0.7, 20: 0.56, 10: 0.42 });

export class Counters3 {
  /** @param {any} table the 3D table (its graphics card, textures and card matrices) */
  constructor(table) {
    this.t = table;
    /** @type {Map<string, any>} */ this.meshes = new Map(); /** @type {Map<string, WebGLTexture>} */ this.pics = new Map(); /** @type {Map<number, any>} */ this.dice = new Map();
  }
  /** Reads the counters of the card an actor stands for. @param {any} a @param {boolean} still nothing tumbles */
  lay(a, still) {
    const list = document.body.dataset.counters === 'badges' || !a.o ? [] : countersOf(a.o), key = list.map(c => `${c.kind}:${c.n}`).join('|');
    if (a.ctrKey === key) return;
    const was = new Map((a.ctrs?.list || []).map((/** @type {any} */ c) => [c.kind, c]));
    const { shown, more } = laid(list), first = a.ctrKey === undefined;
    a.ctrKey = key; if (!list.length) { a.ctrs = null; return; }
    a.ctrs = { more, list: shown.map(c => { const w = /** @type {any} */ (was.get(c.kind)); return { ...c, spin: !still && !first && (!w || w.n !== c.n) ? 1 : w?.spin || 0 }; }), at: places(list.length) };
  }
  /** Time passes: a die that was turned comes to rest. @returns {boolean} whether something still moves */
  step(/** @type {any} */ a, /** @type {number} */ dt) { let on = false; for (const c of a.ctrs?.list || []) if (c.spin > 0) { c.spin = Math.max(0, c.spin - dt / 0.7); on = true; } return on; }

  press(/** @type {string} */ body) { let m = this.meshes.get(body); if (!m) this.meshes.set(body, m = mesh(this.t.gl, /** @type {any} */ (pressGeo(body)))); return m; }
  die(/** @type {number} */ sides) {
    let d = this.dice.get(sides);
    if (!d) {
      const faces = sides === 10 ? tenFaces() : /** @type {any[]} */ (dieFaces(sides)), { data, pic } = dieSheet(faces, sides, sides === 6), n = data.length / 9, g = { pos: [], nor: [], uv: [], ex: [], idx: [] };
      for (let i = 0; i < n; i++) { const v = data.slice(i * 9, i * 9 + 9); g.pos.push(v[0], v[1], v[2]); g.nor.push(v[3], v[4], v[5]); g.uv.push(v[6], v[7]); g.ex.push(v[8], 0, 0, 0); g.idx.push(i); }
      this.dice.set(sides, d = { faces, in: inside(faces), mesh: mesh(this.t.gl, /** @type {any} */ (g)), tex: this.t.tex.upload(pic, { srgb: false }) });
    }
    return d;
  }
  /** A picture of what is sunk into a face, white on black. @param {string} key @param {(x: CanvasRenderingContext2D) => void} make */
  pic(key, make) {
    let t = this.pics.get(key);
    if (t) { this.pics.delete(key); this.pics.set(key, t); return t; }
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
    x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128); x.fillStyle = x.strokeStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.scale(128 / 24, 128 / 24); make(x);
    t = /** @type {WebGLTexture} */ (this.t.tex.upload(c, { srgb: false })); this.pics.set(key, t);
    if (this.pics.size > 400) { const [k, old] = /** @type {[string, WebGLTexture]} */ (this.pics.entries().next().value); this.t.gl.deleteTexture(old); this.pics.delete(k); }
    return t;
  }
  sign(/** @type {string} */ kind, /** @type {boolean} */ many) {
    return this.pic(`${kind}|${many ? 1 : 0}`, x => {
      const l = lookOfCounter(kind), [cy, k] = seatOf(l.body), up = many ? LIFT : 0, s = k * (many ? 0.86 : 1), d = SIGNS[l.sign];
      if (l.letters) { x.font = `900 ${l.letters.length > 2 ? 6.2 : many ? 8 : 9.5}px Arial,sans-serif`; x.fillText(l.letters, 12, cy - up + 0.3); return; }
      if (!d) return;
      x.translate(12 - 12 * s, cy - up - 12 * s); x.scale(s, s);
      if (d[0] === '~') { x.lineWidth = 2.9; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D(d.slice(1))); } else x.fill(new Path2D(d), 'evenodd');
    });
  }
  /** a number for a slab w wide and h high (the slab's own outline is 21.6 by 14 of the 24) */
  number(/** @type {string} */ text, /** @type {number} */ w, /** @type {number} */ h) {
    return this.pic(`#${text}`, x => { x.translate(12, 12); x.scale((h / 14) / (w / 21.6), 1); x.font = '900 11.5px Arial,sans-serif'; x.fillText(text, 0, 0.5); });
  }

  /**
   * Everything that lies on a card, one piece at a time: the mesh, its place, its size, and how it looks.
   * @param {any} a @param {(m: any, at: number[], dim: number[], look: any) => void} put
   */
  pieces(a, put) {
    const q = a.ctrs; if (!q || a.slot === 'spot') return;
    const p = a.p, w = p.w; let base = this.t.matrix(p, w); if (w < 14) return;
    // (a face-down card lies on its face: its counters are on the side you see)
    if (Math.cos(p.ry) < 0) base = mul(base, rotY(Math.PI));
    const top = (w * 0.03 + 0.8) / 2, few = this.t.level === 'low';
    const slab = (/** @type {string} */ text, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ wide, /** @type {number} */ high, /** @type {string} */ color) => {
      const dim = [wide / 0.9, high / (14 / 24), high * 0.3]; put(this.press('brick'), mul(mul(base, move(x, y, z)), rotZ(-p.rz)), dim, { tint: lin(COLORS[color][0]), rim: lin(color === 'black' ? '#d8c08a' : COLORS[color][1]), ink: IVORY, tex: this.number(text, wide, high), kind: 0 });
    };
    q.at.forEach((/** @type {any} */ at, /** @type {number} */ i) => {
      const c = q.list[i], x = at.x * w, y = at.y * w, s = at.s * w;
      if (!c || (q.more && i === MOST - 1)) { slab(`+${q.more}`, x, y, top, s * 0.9, s * 0.6, 'black'); return; }
      const l = lookOfCounter(c.kind), [face, rim] = COLORS[l.color], dice = l.body === 'd6' || l.body === 'd20' ? diceFor(c.n, l.body === 'd20') : [];
      const hop = c.spin > 0 ? Math.abs(Math.sin(c.spin * Math.PI * 2)) * c.spin * s * 0.9 : 0;
      if (dice.length) { dice.forEach((d, k) => {
        const D = this.die(d.sides), r = s * ROUND[d.sides], side = dice.length > 1 ? (k ? 0.36 : -0.36) * s : 0, f = D.faces.find((/** @type {any} */ e) => e.value === d.value) || D.faces[0];
        let turn = facing(f); if (c.spin > 0) turn = mul(about([Math.sin(a.phase + k) + 0.2, 0.9, Math.cos(a.phase * 2)], smooth(c.spin) * 9), turn);
        // (the page counts down, a die's faces count up: one turn over puts the number the right way)
        const m = mul(mul(mul(base, move(x, y, top + D.in * r + hop)), rotZ(-p.rz + (dice.length > 1 ? 0 : 0.1 * Math.sin(a.phase * 3 + i)))), mul(move(side, 0, 0), mul(scale(r, -r, r), turn)));
        put(D.mesh, m, [1, 1, 1], { tint: lin(face), rim: lin(rim), ink: l.color === 'black' ? HOT : IVORY, tex: D.tex, kind: 1 });
      }); return; }
      if (!BODIES[l.body]) { slab(short(c.n), x, y, top + hop, s * 1.05, s * 0.68, l.color); return; }
      const pile = few ? 1 : Math.min(3, c.n), h = s * THICK, many = c.n > 1, turn = rotZ(-p.rz), look = { tint: lin(face), rim: lin(l.color === 'black' ? '#a79fc0' : rim).map(v => v * 1.6 + 0.04), ink: PALE.has(l.color) ? DARK : IVORY, tex: this.sign(c.kind, many), kind: 0 };
      for (let k = 0; k < pile; k++) put(this.press(l.body), mul(mul(base, move(x + (pile - 1 - k) * s * 0.035, y + (pile - 1 - k) * s * 0.03, top + k * h + (k === pile - 1 ? hop : 0))), turn), [s, s, h], look);
      if (many) { const t = short(c.n), wide = s * (6.2 + t.length * 5.2) / 24; const d = 6.9 / 24 * s, dx = Math.sin(p.rz) * d, dy = Math.cos(p.rz) * d; slab(t, x + dx, y + dy, top + pile * h * 0.96 + hop, wide, s * 0.44, 'black'); }
    });
  }
  /** What the shadow picture needs: each mesh with its places. @param {Iterable<any>} actors @returns {Map<any, { m: number[], dim: number[] }[]>} */
  shadows(actors) { const by = new Map(); for (const a of actors) if (a.ctrs) this.pieces(a, (mesh, m, dim) => { let l = by.get(mesh); if (!l) by.set(mesh, l = []); l.push({ m, dim }); }); return by; }
  /** Draws them; `prog` is the token shader, already set to the table's light. @param {any} prog @param {Iterable<any>} actors */
  draw(prog, actors) {
    for (const a of actors) {
      if (!a.ctrs) continue;
      const free = !a.clip || a.front || a.hover >= 0.05 || a.strike || a.attacking;
      prog.set({ uClip: free ? [-1e5, -1e5, 1e5, 1e5] : a.clip, uDim2: clamp(a.dim + 0.12), uSelf: a.front ? 0.45 : 0.34 });
      this.pieces(a, (mesh, m, dim, l) => { this.t.bindTex(1, l.tex); prog.set({ uM: m, uDim: dim, uTint: l.tint, uRim: l.rim, uInk: l.ink, uSign: 1, uKind: l.kind }); mesh.draw(); });
    }
  }
}
