// The battlefields of the 3D table (Round 14): eight places, each with its own ground, light, air and far view, and the
// candlelit hall each skin had before. The ground and the far view are drawn by the shaders below (no pictures to
// download); this file says how each place is lit, what floats in its air, and what stands around the table. A place
// answers the game: `mood` (table3d.js) carries the color of the last spells into its lava, runes, ice or water.
import { SHAPE, rnd, pick } from './fx3.js';

/** @typedef {[number, number, number]} RGB */
/**
 * @typedef {{ n: number, label: string, say: string, tone: string, matTint: RGB, metal: RGB, key: RGB, sky: RGB, ground: RGB, a: RGB, b: RGB, gem: RGB, rough: number,
 *   shaft: RGB, haze: RGB, grade: RGB, flame: RGB | null, props: string, air: number, mote: (w: number, h: number) => any }} Arena
 */
const drift = (w, h, o) => ({ x: rnd(0, w), y: rnd(0, h), z: rnd(20, 200), vx: rnd(-7, 7), vy: rnd(-7, 7), vz: rnd(1, 7), s: rnd(1.3, 3.2), a: rnd(0.15, 0.5), drag: 0, life: rnd(5, 11), ...o });

/** @type {Record<string, Arena>} */
export const ARENAS = {
  forest: { n: 1, label: 'Elder forest', say: 'moss, roots and fireflies', tone: 'forest', matTint: [0.5, 0.6, 0.42], metal: [0.66, 0.6, 0.36], key: [0.86, 0.95, 0.7], sky: [0.3, 0.4, 0.31], ground: [0.13, 0.17, 0.09], a: [0.78, 1, 0.5], b: [0.3, 0.75, 0.6], gem: [0.3, 1, 0.42], rough: 0.8,
    shaft: [0.5, 0.62, 0.3], haze: [0.1, 0.16, 0.09], grade: [0.97, 1.04, 0.94], flame: null, props: 'grove', air: 54,
    mote: (w, h) => (Math.random() < 0.55 ? drift(w, h, { s: rnd(3, 6), c: [1.3, 1.7, 0.4], vx: rnd(-22, 22), vy: rnd(-22, 22), a: rnd(0.5, 1), life: rnd(2, 5) }) : drift(w, h, { s: rnd(4, 7), c: pick([[0.2, 0.42, 0.08], [0.45, 0.36, 0.07]]), shape: SHAPE.leaf, add: 0, spin: rnd(-2, 2), vx: rnd(8, 30), vy: rnd(4, 18), vz: rnd(-9, 2), a: 0.75 })) },
  volcano: { n: 2, label: 'Ember caldera', say: 'black rock over moving lava', tone: 'volcano', matTint: [0.6, 0.46, 0.42], metal: [0.72, 0.42, 0.22], key: [1, 0.72, 0.5], sky: [0.38, 0.25, 0.22], ground: [0.3, 0.1, 0.04], a: [1, 0.45, 0.14], b: [1, 0.2, 0.08], gem: [1, 0.32, 0.06], rough: 0.7,
    shaft: [0.62, 0.22, 0.06], haze: [0.2, 0.06, 0.025], grade: [1.07, 0.98, 0.9], flame: [1.7, 0.6, 0.12], props: 'spires', air: 80,
    mote: (w, h) => (Math.random() < 0.8 ? drift(w, h, { z: rnd(0, 60), s: rnd(1.6, 3.6), c: [2.6, 0.9, 0.2], vx: rnd(-14, 26), vy: rnd(-26, 2), vz: rnd(18, 60), a: rnd(0.5, 1), life: rnd(2, 4.5) }) : drift(w, h, { s: rnd(16, 30), s1: 60, c: [0.06, 0.045, 0.04], shape: SHAPE.smoke, add: 0, a: 0.16, vz: 14 })) },
  ice: { n: 3, label: 'Frozen reach', say: 'blue ice, snow and northern lights', tone: 'ice', matTint: [0.5, 0.66, 0.84], metal: [0.72, 0.82, 0.92], key: [0.82, 0.92, 1], sky: [0.38, 0.48, 0.6], ground: [0.16, 0.22, 0.3], a: [0.6, 0.86, 1], b: [0.42, 1, 0.8], gem: [0.36, 0.84, 1], rough: 0.24,
    shaft: [0.3, 0.45, 0.6], haze: [0.12, 0.17, 0.23], grade: [0.94, 1, 1.07], flame: null, props: 'crystals', air: 90,
    mote: (w, h) => drift(w, h, { z: rnd(90, 260), s: rnd(2.4, 5.5), c: [0.95, 1.1, 1.25], shape: pick([SHAPE.flake, SHAPE.glow]), vx: rnd(-26, 2), vy: rnd(-6, 14), vz: rnd(-34, -14), spin: rnd(-1, 1), a: rnd(0.35, 0.8) }) },
  arcane: { n: 4, label: 'Arcane sanctum', say: 'dark marble and running runes', tone: 'arcane', matTint: [0.52, 0.46, 0.74], metal: [0.72, 0.62, 0.92], key: [0.84, 0.78, 1], sky: [0.34, 0.3, 0.5], ground: [0.13, 0.09, 0.24], a: [0.66, 0.42, 1], b: [0.3, 0.72, 1], gem: [0.6, 0.32, 1], rough: 0.3,
    shaft: [0.36, 0.24, 0.62], haze: [0.09, 0.06, 0.18], grade: [1, 0.97, 1.05], flame: [0.7, 0.4, 1.8], props: 'crystals', air: 50,
    mote: (w, h) => (Math.random() < 0.3 ? drift(w, h, { s: rnd(7, 12), c: [0.9, 0.55, 1.9], shape: SHAPE.rune, rot: 0, vz: rnd(6, 16), a: rnd(0.25, 0.6), life: rnd(3, 6) }) : drift(w, h, { s: rnd(1.6, 3.4), c: pick([[1.1, 0.7, 2], [0.5, 1.1, 2]]) })) },
  dark: { n: 5, label: 'Nightmare hollow', say: 'black stone, violet mist and grave light', tone: 'dark', matTint: [0.44, 0.4, 0.52], metal: [0.5, 0.48, 0.58], key: [0.74, 0.76, 0.96], sky: [0.25, 0.24, 0.35], ground: [0.09, 0.12, 0.09], a: [0.42, 0.95, 0.5], b: [0.62, 0.3, 1], gem: [0.35, 1, 0.42], rough: 0.55,
    shaft: [0.22, 0.2, 0.36], haze: [0.07, 0.045, 0.11], grade: [0.95, 0.98, 1.05], flame: [0.4, 1.6, 0.5], props: 'candles', air: 46,
    mote: (w, h) => (Math.random() < 0.35 ? drift(w, h, { z: rnd(4, 30), s: rnd(40, 70), s1: 110, c: [0.09, 0.05, 0.14], shape: SHAPE.smoke, a: 0.16, add: 0, vx: rnd(6, 20) }) : Math.random() < 0.2 ? drift(w, h, { s: rnd(7, 12), c: [0.4, 1.3, 0.55], shape: SHAPE.soul, rot: 0, vz: rnd(8, 20), a: 0.4, life: 4 }) : drift(w, h, { c: [0.6, 1.4, 0.6] })) },
  celestial: { n: 6, label: 'Celestial court', say: 'white marble, gold and open sky', tone: 'celestial', matTint: [0.84, 0.78, 0.66], metal: [1, 0.8, 0.42], key: [1, 0.94, 0.8], sky: [0.5, 0.49, 0.5], ground: [0.28, 0.24, 0.2], a: [1, 0.88, 0.58], b: [0.62, 0.76, 1], gem: [1, 0.78, 0.3], rough: 0.26,
    shaft: [0.72, 0.58, 0.32], haze: [0.2, 0.17, 0.13], grade: [1.03, 1.01, 0.96], flame: [1.7, 1.2, 0.5], props: 'pillars', air: 44,
    mote: (w, h) => (Math.random() < 0.22 ? drift(w, h, { s: rnd(6, 10), c: [1, 0.96, 0.86], shape: SHAPE.feather, add: 0, spin: rnd(-1, 1), vz: rnd(-14, -5), z: rnd(120, 240), a: 0.8 }) : drift(w, h, { s: rnd(2, 5), c: [1.7, 1.35, 0.7], shape: pick([SHAPE.glint, SHAPE.glow]), a: rnd(0.3, 0.8), life: rnd(2, 5) })) },
  sea: { n: 7, label: 'Sunken deep', say: 'sand, coral and light through water', tone: 'sea', matTint: [0.42, 0.62, 0.7], metal: [0.56, 0.72, 0.62], key: [0.62, 0.92, 1], sky: [0.24, 0.42, 0.48], ground: [0.08, 0.18, 0.2], a: [0.42, 0.95, 1], b: [0.3, 0.7, 0.95], gem: [0.2, 0.95, 0.9], rough: 0.5,
    shaft: [0.2, 0.52, 0.6], haze: [0.04, 0.16, 0.2], grade: [0.9, 1.02, 1.07], flame: null, props: 'coral', air: 60,
    mote: (w, h) => (Math.random() < 0.55 ? drift(w, h, { z: rnd(0, 40), s: rnd(2.5, 7), c: [0.6, 1.2, 1.4], shape: SHAPE.bubble, vz: rnd(20, 52), a: rnd(0.4, 0.9), life: rnd(3, 5) }) : drift(w, h, { c: [0.6, 1.1, 1.1] })) },
  ruins: { n: 8, label: 'Ancient ruins', say: 'broken paving, ivy and old gold', tone: 'ruins', matTint: [0.68, 0.6, 0.48], metal: [0.8, 0.62, 0.34], key: [1, 0.87, 0.66], sky: [0.4, 0.38, 0.36], ground: [0.2, 0.17, 0.11], a: [1, 0.76, 0.42], b: [0.5, 0.8, 0.62], gem: [0.3, 0.9, 0.72], rough: 0.75,
    shaft: [0.62, 0.46, 0.24], haze: [0.15, 0.12, 0.08], grade: [1.05, 1, 0.92], flame: [1.6, 0.68, 0.16], props: 'pillars', air: 50,
    mote: (w, h) => (Math.random() < 0.2 ? drift(w, h, { s: rnd(4, 7), c: [0.3, 0.4, 0.1], shape: SHAPE.leaf, add: 0, spin: rnd(-2, 2), vx: rnd(10, 30), vz: rnd(-8, 2), a: 0.7 }) : drift(w, h, { s: rnd(1.4, 3), c: [1.2, 0.9, 0.5], vx: rnd(2, 16) })) },
};
/** What Display → Battlefield offers: match the decks, the skin's own hall, any place, or another each game. */
export const ARENA_CHOICES = ['auto', 'hall', ...Object.keys(ARENAS), 'random'];
const FOR = { W: ['celestial', 'ruins'], U: ['sea', 'ice'], B: ['dark'], R: ['volcano'], G: ['forest'], C: ['ruins', 'arcane'] };
/**
 * The place for a game. "auto" goes by the commander's colors: one color its own place, more than one the first color's
 * or the sanctum. The same decks always meet in the same place.
 * @param {string} pick @param {string[]} hues the colors of the first seat's commander @param {number} [seed]
 */
export function arenaFor(pick, hues, seed = 0) {
  if (pick === 'hall') return '';
  if (ARENAS[pick]) return pick;
  const all = Object.keys(ARENAS), n = Math.abs(Math.floor(seed));
  if (pick === 'random') return all[n % all.length];
  const own = hues.filter(h => FOR[h]);
  if (own.length >= 4) return 'arcane';
  if (!own.length) return FOR.C[n % 2];
  const list = own.flatMap(h => FOR[h]);
  return list[n % list.length];
}

/** The solid things around the table: mesh, place, size, lean, turn, what it is made of (shaders3.js, "solid"), color, shine.
 * @typedef {{ m: string, x: number, y: number, s: [number, number, number], ry?: number, rz?: number, kind: number, tint: RGB, top?: RGB, moss?: number, emis?: number, glow?: RGB, z?: number }} Prop */
/** @param {string} name '' for the skin's own hall @param {number} W @param {RGB} gem @returns {{ props: Prop[], flames: { x: number, y: number, z: number }[] }} */
export function propsFor(name, W, gem) {
  /** @type {Prop[]} */ const P = []; /** @type {{ x: number, y: number, z: number }[]} */ const F = [];
  const A = ARENAS[name], add = (m, x, y, s, kind, tint, o = {}) => { P.push({ m, x, y, s, kind, tint, ...o }); };
  const crystals = (list, c, k = 1) => { for (const [x, y, s, a] of list) add('crystal', W * x, y, [s * 0.62, s * 0.62, s * 1.9 * k], 4, c, { ry: a, emis: 0.9 }); };
  const candle = (x, y, s, h, c = /** @type {RGB} */ ([0.8, 0.68, 0.48])) => { add('candle', x, y, [s, s, h], 3, c, { emis: 0.9 }); F.push({ x, y, z: h + 2 }); };
  const wax = c => { candle(52, 2, 12, 38, c); candle(92, 5, 10, 25, c); candle(W - 52, 2, 12, 38, c); candle(W - 92, 5, 10, 25, c); };
  const row = (n, f) => { for (let i = 0; i < n; i++) f(W * (i + 0.5) / n, i, ((i * 7919 + 13) % 97) / 97, ((i * 104729 + 5) % 89) / 89); };
  if (!A) { wax(); crystals([[0.5, 2, 24, 0], [0.485, 6, 15, -0.35], [0.514, 5, 17, 0.3], [0.27, 4, 13, 0.2], [0.73, 4, 14, -0.2]], gem); return { props: P, flames: F }; }
  if (A.props === 'grove') {
    row(9, (x, i, a, b) => { add('trunk', x + (a - 0.5) * 60, -30 - b * 26, [17 + a * 13, 17 + b * 13, 110 + a * 90], 6, [0.2, 0.13, 0.08], { rz: i, top: [0.07, 0.14, 0.03], moss: 0.45 }); });
    row(12, (x, i, a, b) => { add('shroom', x + (b - 0.5) * 70, 1 - a * 10, [6 + a * 6, 6 + a * 6, 12 + b * 12], 5, i % 3 ? [0.4, 0.16, 0.1] : [0.08, 0.3, 0.27], { emis: i % 3 ? 0 : 0.22, glow: [0.2, 0.9, 0.7] }); if (i % 2) add('rock', x, -6, [13 + a * 12, 11 + b * 9, 12 + a * 9], 6, [0.2, 0.19, 0.17], { rz: i, top: [0.07, 0.15, 0.03], moss: 1 }); });
  } else if (A.props === 'spires') {
    row(13, (x, i, a, b) => { add('crystal', x + (a - 0.5) * 50, -20 - b * 22, [20 + a * 15, 20 + b * 12, 52 + a * 80], 6, [0.075, 0.06, 0.062], { ry: (b - 0.5) * 0.5, rz: i, emis: 1.1, glow: [1.6, 0.34, 0.05] }); if (i % 2) add('rock', x, 0, [14 + b * 9, 11, 10 + a * 8], 6, [0.08, 0.065, 0.065], { rz: i, emis: 0.9, glow: [1.5, 0.3, 0.04] }); });
    for (const x of [58, W - 58]) { add('bowl', x, 2, [17, 17, 26], 5, A.metal, {}); F.push({ x, y: 2, z: 30 }, { x: x + 5, y: 3, z: 28 }); }
  } else if (A.props === 'crystals') {
    const ice = A.n === 3; row(ice ? 15 : 9, (x, i, a, b) => { const s = 12 + a * 17; add('crystal', x + (b - 0.5) * 40, -2 - b * 18, [s * 0.62, s * 0.62, s * (1.7 + b)], 4, i % 3 ? gem : A.b, { ry: (b - 0.5) * 0.8, emis: ice ? 0.4 : 0.9 }); });
    if (ice) row(10, (x, i, a, b) => { add('rock', x, -14, [24 + a * 20, 17 + b * 9, 13 + a * 12], 6, [0.4, 0.48, 0.58], { rz: i, top: [0.8, 0.87, 0.95], moss: 1 }); }); else wax([0.4, 0.34, 0.6]);
  } else if (A.props === 'candles') {
    wax([0.5, 0.48, 0.44]); candle(140, 0, 8, 19, [0.5, 0.48, 0.44]); candle(W - 140, 0, 8, 19, [0.5, 0.48, 0.44]);
    row(8, (x, i, a, b) => { if (Math.abs(x - W / 2) < W * 0.42) add('tomb', x + (a - 0.5) * 50, -10 - b * 10, [34, 11, 46 + a * 20], 6, [0.17, 0.165, 0.19], { ry: (b - 0.5) * 0.3, rz: (a - 0.5) * 0.3, top: [0.1, 0.15, 0.08], moss: 0.5, emis: 0.8, glow: [0.12, 0.8, 0.25] }); });
  } else if (A.props === 'pillars') {
    const old = A.n === 8, stone = /** @type {RGB} */ (old ? [0.42, 0.35, 0.26] : [0.8, 0.76, 0.69]);
    row(8, (x, i, a, b) => { const h = old ? 40 + 110 * a : 150; add('pillar', x, -20, [17, 17, h], 6, stone, { top: old ? [0.12, 0.2, 0.05] : [0.9, 0.7, 0.32], moss: old ? 0.8 : 0.5 }); if (old && i % 2) add('rock', x + 48, -2, [15 + b * 10, 11, 9 + a * 6], 6, stone, { rz: i, top: [0.12, 0.2, 0.05], moss: 0.9 }); });
    for (const x of [58, W - 58]) { add('bowl', x, 2, [17, 17, 26], 5, A.metal, {}); F.push({ x, y: 2, z: 30 }, { x: x - 5, y: 3, z: 28 }); }
  } else row(15, (x, i, a, b) => {
    const c = /** @type {RGB} */ ([[0.85, 0.3, 0.26], [0.86, 0.52, 0.22], [0.52, 0.26, 0.6]][i % 3]);
    if (i % 3 === 2) add('shroom', x, -4, [14 + a * 9, 14 + a * 9, 15 + b * 13], 6, c, { top: [0.9, 0.7, 0.5], moss: 0.3 }); else for (let k = 0; k < 4; k++) add('trunk', x + (k - 1.5) * 9, -6 - k * 2, [4, 4, 26 + ((a * 9 + k * 3) % 1) * 34], 6, c, { ry: (k - 1.5) * 0.26, rz: i + k });
    if (i % 2) add('rock', x + 30, -12, [18 + a * 12, 14, 12 + b * 8], 6, [0.2, 0.25, 0.24], { rz: i, top: [0.05, 0.2, 0.15], moss: 0.9 });
  });
  return { props: P, flames: F };
}

/** The ground of each place, for shaders3.js: changes the surface's color, normal, shine and own light at w (table pixels). */
export const GROUND = `
uniform int uArena; uniform vec4 uMood;
vec2 cells(vec2 p){ vec2 i=floor(p),f=fract(p); float a=8.,b=8.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(x,y); vec2 o=vec2(hash(i+g),hash(i+g+31.7)); float d=length(g+o-f); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return vec2(a,b-a); }
float caustic(vec2 p,float t){ float v=0.; for(int i=0;i<3;i++){ p=mat2(.8,.6,-.6,.8)*p*1.35+t*.23; vec2 q=p+vec2(sin(p.y*1.7+t),cos(p.x*1.5-t*.8))*.55; v+=abs(sin(q.x)*cos(q.y)); } return pow(max(0.,1.-v*.52),4.)*3.; }
void place(vec2 w,float t,inout vec3 base,inout vec3 n,inout float rough,inout float metal,inout vec3 emi){
  vec2 p=w/120.; vec3 mood=uMood.rgb*uMood.a; float f=fbm(p*1.3+7.);
  if(uArena==1){ // moss over old stone, with roots and small lights
    vec2 c=cells(p*.9+f*.5); float stone=smoothstep(.02,.16,c.y); float moss=smoothstep(.38,.62,f+.25*(1.-stone));
    base=mix(vec3(.12,.115,.1)*(.7+.6*noise(p*9.)),mix(vec3(.05,.11,.025),vec3(.13,.2,.04),noise(p*14.)),moss)*(.45+.55*stone); rough=.92;
    float root=smoothstep(.035,.0,abs(fbm(p*.7+3.)-.5)); base=mix(base,vec3(.1,.062,.032)*(.7+.6*noise(p*vec2(20.,4.))),root*.9);
    n=normalize(n+vec3(noise(p*7.)-.5,noise(p*7.+9.)-.5,0.)*.5);
    vec2 g=fract(p*2.3)-.5; float h=hash(floor(p*2.3)); emi=(vec3(.15,.75,.35)+mood*1.5)*smoothstep(.09,.0,length(g+vec2(h-.5,fract(h*7.)-.5)*.6))*step(.84,h)*(.6+.4*sin(t*1.4+h*40.));
    emi+=mood*root*.35; }
  else if(uArena==2){ // plates of basalt with lava moving between them
    vec2 q=p*.8+f*.35; vec2 c=cells(q); float gap=smoothstep(.15,.0,c.y); float flow=fbm(p*2.+vec2(t*.09,-t*.05));
    base=vec3(.055,.045,.045)*(.6+.9*noise(p*11.)); rough=.8; n=normalize(n+vec3(noise(p*8.)-.5,noise(p*8.+5.)-.5,0.)*.8);
    vec3 hot=mix(vec3(1.6,.16,.015),vec3(2.6,1.1,.22),smoothstep(.35,.75,flow)); emi=(hot+mood*vec3(2.,1.2,.8))*gap*(.35+.9*flow)*(.75+.25*sin(t*.8+f*9.)); emi+=vec3(.5,.07,.01)*smoothstep(.42,.0,c.y)*.16; }
  else if(uArena==3){ // blue ice with white cracks, snow drifted over it
    vec2 c=cells(p*.55+f*.3); float crack=smoothstep(.035,.0,c.y)+.5*smoothstep(.02,.0,abs(fbm(p*2.1)-.5));
    base=mix(vec3(.05,.16,.27),vec3(.16,.36,.5),fbm(p*1.7)); base+=vec3(.35,.45,.5)*crack*.45; float snow=smoothstep(.54,.68,fbm(p*.8+20.)); base=mix(base,vec3(.62,.7,.78),snow*.85); rough=mix(.12,.85,snow);
    n=normalize(n+vec3(noise(p*3.)-.5,noise(p*3.+4.)-.5,0.)*mix(.07,.4,snow)); emi=(vec3(.02,.1,.16)*(.6+.4*sin(t*.5+f*8.))+mood*.5)*(1.-snow)*(.25+crack); }
  else if(uArena==4||uArena==6){ // marble: dark with running runes, or white and gold under a chart of stars
    bool lit=uArena==6; float v=pow(1.-abs(2.*fbm(p*1.1+fbm(p*1.6)*1.4)-1.),9.);
    base=lit?mix(vec3(.5,.47,.43),vec3(.34,.3,.27),v*.8):mix(vec3(.045,.035,.085),vec3(.24,.18,.38),v); rough=lit?.2:.24; n=normalize(n+vec3(0.));
    vec2 q=abs(fract(w/210.)-.5); float seam=smoothstep(.49,.497,max(q.x,q.y)); base=mix(base,lit?vec3(.9,.64,.24):vec3(.2,.14,.34),seam); metal=lit?seam:0.;
    vec2 g=w/210.; vec2 id=floor(g); vec2 u=fract(g)-.5; float r=length(u), a=atan(u.y,u.x), hh=hash(id);
    float ring=smoothstep(.012,.004,abs(r-.36))+smoothstep(.01,.003,abs(r-.29)); float tick=step(.5,fract((a+t*.1*(hh>.5?1.:-1.))*2.86))*smoothstep(.016,.008,abs(r-.325));
    float on=step(.45,hh)*(.45+.55*sin(t*.7+hh*30.)); vec3 ink=lit?vec3(.75,.5,.14):vec3(.5,.26,1.1);
    if(lit){ base=mix(base,vec3(.95,.68,.26),clamp(ring,0.,1.)*.8); metal=max(metal,clamp(ring,0.,1.)*.9); emi=(ink*.16+mood)*tick*on; }
    else { emi=(ink*.5+mood*1.6)*(ring+tick)*max(.12,on); emi+=(ink*.3+mood)*v*.14; } }
  else if(uArena==5){ // cracked black stone, light of the grave seeping up
    vec2 c=cells(p*.75+f*.4); float gap=smoothstep(.07,.0,c.y); base=mix(vec3(.05,.047,.062),vec3(.1,.09,.12),noise(p*8.))*(1.-gap*.8); rough=.6-.25*fbm(p*2.);
    n=normalize(n+vec3(noise(p*6.)-.5,noise(p*6.+3.)-.5,0.)*.6); float s=smoothstep(.45,.8,fbm(p*.6+vec2(t*.03,0.))); emi=(mix(vec3(.08,.42,.13),vec3(.26,.1,.5),noise(p*.5))+mood*1.6)*gap*s*1.5;
    float mist=fbm(p*.9+vec2(t*.07,t*.04)); emi+=vec3(.05,.03,.085)*smoothstep(.4,.8,mist); }
  else if(uArena==7){ // rippled sand under water
    float rip=sin((p.y*7.+fbm(p*1.6)*7.+sin(p.x*1.4))); base=mix(vec3(.17,.17,.12),vec3(.27,.26,.18),noise(p*22.)*.6+.4*fbm(p*2.)); base*=.8+.2*rip; rough=.75; n=normalize(n+vec3(0.,cos(p.y*7.+fbm(p*1.6)*7.)*.25,0.));
    float weed=smoothstep(.6,.72,fbm(p*.9+11.)); base=mix(base,vec3(.03,.12,.09)*(.6+noise(p*18.)),weed*.8); float k=caustic(p*1.25,t*.9); emi=(vec3(.06,.2,.22)+mood*.35)*k*.6; }
  else { // old paving, moss in the joints, worn gold inlay
    vec2 g=w/92.; g.x+=.5*mod(floor(g.y),2.); vec2 id=floor(g),u=fract(g)-.5; float h=hash(id); vec2 e=abs(u); float joint=smoothstep(.44,.485,max(e.x,e.y)+(noise(p*9.)-.5)*.05);
    base=mix(vec3(.24,.2,.15),vec3(.34,.29,.21),h)*(.65+.55*fbm(p*4.+h*9.)); float cr=smoothstep(.022,.0,abs(fbm(p*1.9+h*3.)-.5)); base*=1.-.6*max(joint,cr); float moss=smoothstep(.45,.65,f)*max(joint,cr*.6); base=mix(base,vec3(.09,.15,.04),moss); rough=.86;
    n=normalize(n+vec3((h-.5)*.12+noise(p*8.)*.2-.1,(fract(h*9.)-.5)*.12,0.)); float gold=step(.8,h)*smoothstep(.012,.0,abs(length(u)-.26))*(1.-.7*smoothstep(.4,.6,noise(p*5.))); base=mix(base,vec3(.95,.66,.26),gold); metal=gold; rough=mix(rough,.34,gold); emi=(vec3(.08,.4,.3)+mood*1.6)*gold*(.4+.4*sin(t*.8+h*30.)); }
  base*=uArena==6?.42:uArena==3?.4:uArena==8?.62:uArena==7?.6:uArena==4?.85:uArena==5?.9:.72; emi*=uArena==2?.42:.8;
}
`;
/** A shader for one place only (0 the hall): its number becomes a constant, so the compiler leaves the other places out.
 * Direct3D's took ten seconds and more over all eight at once. @param {string} src @param {number} n */
export const forArena = (src, n) => src.replace('uniform int uArena;', `const int uArena=${n};`);
/** The far view of each place (s: 0 to 1 across and up; a: the picture's width over its height). */
export const VISTA = `
float ridge(float x,float s,float h){ return h*(.35+.65*fbm(vec2(x*s,s*7.3))); }
vec3 vista(vec2 s,float a,float t,vec3 mood){
  vec2 p=vec2(s.x*a,s.y); vec3 c=vec3(0.); float y=s.y;
  if(uArena==1){ c=mix(vec3(.02,.05,.025),vec3(.2,.32,.13),smoothstep(.1,1.05,y)); float sun=exp(-3.*length((p-vec2(a*.62,.98))*vec2(.8,1.3))); c+=vec3(.55,.6,.25)*sun;
    for(int i=0;i<4;i++){ float f=float(i), z=1.-f*.22; float x=p.x*(1.6+f*1.1)+f*13.7+sin(t*.05)*.02*f; float id=floor(x), u=fract(x)-.5+.2*(hash(vec2(id,f))-.5)+.04*sin(y*5.+id); float w=.05+.07*hash(vec2(id,f+4.)); float trunk=smoothstep(w,w*.7,abs(u)-.02*smoothstep(.3,.0,y)); float leaf=smoothstep(.45,.6,fbm(vec2(x*2.2,y*5.-f))+smoothstep(.55,1.,y)*.42-.2); vec3 q=mix(vec3(.13,.2,.09)*z,vec3(.006,.014,.008),f/3.); c=mix(c,q,max(trunk,leaf*step(.4,y))*(.55+.15*f)); c+=vec3(.05,.08,.03)*z*fbm(vec2(x*.6+t*.03,y*3.))*(1.-y)*.6; }
    float r=pow(.5+.5*sin((p.x+y*.55)*9.+fbm(vec2(p.x*3.,t*.05))*4.),5.); c+=vec3(.3,.34,.13)*r*smoothstep(.2,1.,y)*.35; }
  else if(uArena==2){ c=mix(vec3(.5,.13,.03),vec3(.045,.02,.03),smoothstep(.15,.95,y)); c*=.7+.6*fbm(vec2(p.x*1.6+t*.02,y*3.-t*.03)); float m=ridge(p.x,1.3,.5)+.22*exp(-9.*abs(p.x-a*.68)); float in1=smoothstep(m+.006,m-.006,y); c+=vec3(1.4,.4,.06)*exp(-26.*max(0.,y-m)*(.4+abs(p.x-a*.68)))*.5; vec3 rock=vec3(.028,.016,.018)*(.6+fbm(p*9.)); float river=smoothstep(.02,.0,abs(p.x-a*.68+.05*sin(y*22.)+.12*(fbm(vec2(y*5.,1.))-.5))); c=mix(c,rock+vec3(2.2,.7,.1)*river*(.7+.3*sin(t+y*30.)),in1); float m2=ridge(p.x+4.,2.6,.24); c=mix(c,vec3(.012,.007,.009),smoothstep(m2+.005,m2-.005,y)); }
  else if(uArena==3){ c=mix(vec3(.16,.27,.38),vec3(.012,.028,.07),smoothstep(.2,.95,y)); float st=step(.9975,hash(floor(p*190.))); c+=st*(.4+.4*sin(t*2.+p.x*90.))*smoothstep(.45,.8,y); for(int i=0;i<3;i++){ float f=float(i); float w=.68+.07*f+.09*sin(p.x*(1.7+f*.6)+t*.13+f*2.)+.05*fbm(vec2(p.x*3.+t*.06,f)); float d=y-w; c+=mix(vec3(.08,.75,.42),vec3(.3,.25,.8),clamp(d*4.+f*.25,0.,1.))*exp(-13.*max(d,0.))*smoothstep(-.02,.02,d)*(.35+.4*fbm(vec2(p.x*13.+t*.2,f*5.)))*.75; } float m=ridge(p.x,1.8,.55); float r=smoothstep(m+.004,m-.004,y); vec3 pk=mix(vec3(.1,.16,.24),vec3(.55,.66,.78),smoothstep(-.05,.12,fbm(p*7.)-.42+(y-m)*1.2+.12)); c=mix(c,pk*.6,r); float m2=ridge(p.x+9.,3.,.28); c=mix(c,vec3(.24,.33,.44),smoothstep(m2+.02,m2-.02,y)); }
  else if(uArena==4){ float q=fbm(p*2.+vec2(t*.015,0.)), q2=fbm(p*3.4-vec2(0.,t*.02)+q*2.); c=mix(vec3(.018,.01,.05),vec3(.2,.08,.4),smoothstep(.35,.8,q)*.8)+vec3(.05,.16,.34)*smoothstep(.45,.85,q2); c+=step(.9965,hash(floor(p*170.)))*vec3(.8,.75,1.)*(.4+.5*sin(t*1.5+p.y*70.)); vec2 o=vec2(a*.5,.62); for(int i=0;i<3;i++){ float R=.2+.13*float(i), d=length((p-o)*vec2(1.,1.7+.3*float(i))); float an=atan((p.y-o.y)*1.7,p.x-o.x)+t*.08*(i==1?-1.:1.); float seg=step(.35,fract(an*(3.+float(i)))); c+=(vec3(.42,.24,1.)+mood)*(smoothstep(.007,.0,abs(d-R))*.7+smoothstep(.02,.0,abs(d-R-.022))*seg*.3)*.8; } float m=ridge(p.x+2.,4.2,.22); c=mix(c,vec3(.012,.008,.03),smoothstep(m+.004,m-.004,y)); }
  else if(uArena==5){ c=mix(vec3(.06,.05,.09),vec3(.016,.014,.034),y); vec2 mo=vec2(a*.72,.76); float md=length(p-mo); c+=vec3(.55,.62,.7)*smoothstep(.1,.094,md)*(.65+.35*fbm(p*16.))+vec3(.12,.15,.2)*exp(-5.*md); c+=vec3(.06,.05,.085)*fbm(vec2(p.x*2.+t*.03,y*5.)); for(int i=0;i<3;i++){ float f=float(i),x=p.x*(2.4+f*1.7)+f*7.1,id=floor(x),u=abs(fract(x)-.5); float h=(.62-.15*f)*(.35+.65*hash(vec2(id,f+2.))); float w=.24*(1.-y/h)+.03; float sp=smoothstep(w,w-.03,u)*step(y,h); c=mix(c,vec3(.022-.007*f,.018-.006*f,.036-.011*f),sp); float wi=step(.93,hash(floor(vec2(x*18.,y*34.))))*sp; c+=vec3(.12,.5,.16)*wi*(.5+.5*sin(t+id)); } c+=vec3(.05,.09,.06)*smoothstep(.45,.0,y)*fbm(vec2(p.x*3.+t*.08,y*6.-t*.03)); }
  else if(uArena==6){ c=mix(vec3(.95,.72,.42),vec3(.2,.34,.62),smoothstep(.15,1.,y)); vec2 so=vec2(a*.5,.86); float sd=length(p-so); c+=vec3(1.,.82,.5)*(exp(-4.5*sd)*1.1+smoothstep(.065,.055,sd)); float an=atan(p.y-so.y,p.x-so.x); c+=vec3(.7,.55,.3)*pow(.5+.5*sin(an*22.+sin(t*.1)*2.),4.)*exp(-2.4*sd)*.5; for(int i=0;i<3;i++){ float f=float(i); float cl=fbm(vec2(p.x*(1.5+f)+t*(.012+.008*f)+f*5.,y*(4.+f*2.)+f)); c=mix(c,mix(vec3(.9,.8,.74),vec3(1.,.95,.88),cl),smoothstep(.5,.75,cl+.22*(1.-y)-.05)*(.55-.1*f)); } c*=.62; float x=abs(p.x-a*.5)-a*.36, u=abs(fract(x*2.6)-.5); float col=smoothstep(.17,.155,u)*step(0.,x)*step(y,.93); c=mix(c,vec3(.62,.55,.45)*(.55+.5*cos(u*9.))*(.8+.2*step(.5,fract(u*22.))),col*.95); c=mix(c,vec3(.6,.46,.24),step(0.,x+.04)*smoothstep(.93,.935,y)*step(y,.965)); }
  else if(uArena==7){ c=mix(vec3(.004,.035,.06),vec3(.07,.42,.5),pow(y,1.5)); float r=pow(.5+.5*sin((p.x-y*.35)*8.+fbm(vec2(p.x*2.6,t*.12))*5.),4.); c+=vec3(.16,.5,.52)*r*smoothstep(.1,1.,y)*.5; c+=vec3(.12,.36,.36)*pow(fbm(vec2(p.x*7.,y*7.)+t*.13),3.)*smoothstep(.7,1.,y)*2.; for(int i=0;i<2;i++){ float f=float(i),x=p.x*(3.+f*2.)+f*5.,id=floor(x),h=.18+.42*hash(vec2(id,f)); float u=fract(x)-.5+.13*sin(y*9.+t*.8+id*2.)*y; c=mix(c,vec3(.006,.05,.045)*(1.-.4*f),smoothstep(.06,.045,abs(u)+.012*sin(y*60.))*step(y,h)); } float arch=abs(length((p-vec2(a*.3,.2))*vec2(1.,.8))-.27); c=mix(c,vec3(.02,.09,.1),smoothstep(.045,.038,arch)*step(.12,y)*.8); float m=ridge(p.x+3.,2.4,.17); c=mix(c,vec3(.02,.075,.08),smoothstep(m+.01,m-.01,y)); }
  else { c=mix(vec3(.78,.46,.22),vec3(.16,.2,.32),smoothstep(.1,.95,y)); float sd=length(p-vec2(a*.3,.42)); c+=vec3(1.,.62,.28)*exp(-4.*sd)*.8; c+=vec3(.2,.13,.09)*fbm(vec2(p.x*2.+t*.01,y*6.)); c*=.75; float m=ridge(p.x,1.5,.34); c=mix(c,vec3(.17,.12,.12),smoothstep(m+.004,m-.004,y)); for(int i=0;i<2;i++){ float f=float(i),x=p.x*(2.2+f*1.5)+f*3.3,id=floor(x),u=abs(fract(x)-.5),h=(.75-.2*f)*(.4+.6*hash(vec2(id,f+7.))); float top=h+.02*noise(vec2(x*30.,1.)); float col=smoothstep(.12,.105,u)*step(y,top); vec3 st=vec3(.2,.15,.11)*(1.-.45*f)*(.55+.6*cos(u*13.))*(.7+.5*fbm(p*20.)); c=mix(c,st*.7,col*step(.3,hash(vec2(id,f+1.)))); c=mix(c,st*.5,smoothstep(.17,.16,u)*step(abs(y-top+.015),.018)*step(.3,hash(vec2(id,f+1.)))*step(.62,h)); } c=mix(c,vec3(.03,.05,.02),smoothstep(.5,.62,fbm(vec2(p.x*4.,y*4.+3.))+.4*smoothstep(.25,.0,y)-.1)*.8); }
  return c+mood*.12*smoothstep(0.,.8,y);
}
`;
