// The living picture behind the start menu (Round 14): one of the 3D table's battlefields (arenas3.js), its far view
// above and its ground below, drawn by one small shader at a low size and 30 pictures a second. It only draws while the
// menu shows and the page is looked at, holds still with Fewer animations or reduced motion, and stays away with a skin
// (skins bring their own page), high contrast, Performance mode, the 3D table turned off, or no graphics card.

import { ARENAS, GROUND, VISTA, forArena } from './arenas3.js';
import { prepare, hardware3d } from './gl3.js';
import { NOISE } from './shaders3.js';

export const VS = 'out vec2 vS; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vS=p*.5+.5; gl_Position=vec4(p,0.,1.); }';
export const FS = `${NOISE}${GROUND}${VISTA}in vec2 vS; out vec4 o; uniform float uTime,uAspect; uniform vec2 uLook; uniform vec3 uDust;
  void main(){
    float low=.36+uLook.y*.02; vec3 c, far=max(vista(vec2(vS.x+uLook.x*.03,clamp((vS.y-low)/(1.-low),0.,1.2)),uAspect,uTime,vec3(0.)),0.);
    if(vS.y>low) c=far;
    else { // the ground runs away to the horizon and fades into the far view
      float z=.32/(low-vS.y+.012); vec2 w=vec2(((vS.x-.5)*uAspect+uLook.x*.05)*z*330.,-z*330.+uTime*5.); vec3 n=vec3(0.,0.,1.),emi=vec3(0.),b=vec3(.2); float r=.6,m=0.; place(w,uTime,b,n,r,m,emi);
      vec3 sky=max(vista(vec2(vS.x,.1+(low-vS.y)*1.6),uAspect,uTime,vec3(0.)),0.); float up=max(n.z,0.); c=b*(.5+.9*up)*(sky*1.6+.12)+emi*.7+sky*(1.-r)*.3; c=mix(max(vista(vec2(vS.x,.02),uAspect,uTime,vec3(0.)),0.),c,smoothstep(0.,.2,low-vS.y)); }
    for(int i=0;i<34;i++){ float f=float(i), k=.4+hash(vec2(f,3.)); vec2 q=vec2(fract(hash(vec2(f,1.))+uTime*.008*(k-.8)+uLook.x*.02*k+.02*sin(uTime*.4*k+f)),fract(hash(vec2(f,2.))+uTime*.014*k)); float d=length((vS-q)*vec2(uAspect,1.)); c+=uDust*smoothstep(.006*k,.0,d)*(.5+.5*sin(uTime*k*1.7+f*5.)); }
    c*=.42; c=c/(1.+c*.6); vec2 e=vS-vec2(.5,.52); c*=1.-.75*smoothstep(.25,.95,length(e*vec2(1.05,1.25)));
    o=vec4(pow(max(c,0.),vec3(.4545))+(hash(gl_FragCoord.xy+fract(uTime))-.5)/160.,1.);
  }`;

export class MenuScene {
  /** @param {HTMLElement} menu the start menu @param {() => any} prefs */
  constructor(menu, prefs) {
    this.menu = menu; this.prefs = prefs; /** @type {any} */ this.gl = null; /** @type {any} */ this.pr = null; this.raf = 0; this.last = 0; this.dead = false; /** @type {any} */ this.made = null; /** @type {any} */ this.soon = 0; this.look = [0, 0]; this.aim = [0, 0];
    const again = () => this.check();
    new MutationObserver(again).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
    new MutationObserver(again).observe(document.documentElement, { attributes: true, attributeFilter: ['data-skin', 'data-theme'] });
    new MutationObserver(again).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-motion'] });
    document.addEventListener('visibilitychange', again); addEventListener('resize', again);
    menu.addEventListener('pointermove', e => { this.aim = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true });
    this.check();
  }
  /** Shown here and now? */
  wanted() {
    const b = document.body.classList;
    return !this.dead && !this.menu.hidden && !document.hidden && innerWidth > 700 && !document.documentElement.dataset.skin && this.prefs().look_three !== 'off' && !b.contains('contrast') && !b.contains('perf') && hardware3d();
  }
  still() { const b = document.body; return ['calm', 'less-motion', 'low-motion'].some(c => b.classList.contains(c)) || b.dataset.motion === 'still' || matchMedia('(prefers-reduced-motion: reduce)').matches; }
  /** The battlefield chosen in Display, or a different one each day. */
  arena() { const pick = this.prefs().look_threeArena; return ARENAS[pick] ? pick : Object.keys(ARENAS)[Math.floor(Date.now() / 864e5) % Object.keys(ARENAS).length]; }
  check() {
    cancelAnimationFrame(this.raf); const want = this.wanted(); if (!want) this.menu.classList.remove('live3');
    if (!want) { this.free(); return; }
    try { if (!this.gl) this.setup(); if (!this.ready()) return; this.menu.classList.add('live3'); this.draw(performance.now()); } catch (e) { this.dead = true; this.free(); this.menu.classList.remove('live3'); console.warn('Menu scene:', e); return; }
    if (!this.still()) this.raf = requestAnimationFrame(t => this.tick(t));
  }
  setup() {
    const c = this.canvas = document.createElement('canvas'); c.className = 'menu3'; c.setAttribute('aria-hidden', 'true'); this.menu.prepend(c);
    const gl = this.gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) throw new Error('no WebGL 2');
    this.pr = null; this.vao = gl.createVertexArray();
    c.addEventListener('webglcontextlost', () => { this.dead = true; this.check(); });
  }
  /** Is the day's battlefield ready to draw? It is made in the background; until then the menu keeps its plain page. */
  ready() {
    const name = this.arena(), gl = this.gl;
    if (this.made?.name !== name || this.made.gl !== gl) { this.made = { name, gl, p: prepare(gl, VS, forArena(FS, ARENAS[name].n), 'menu') }; }
    if (!this.made.p.ready()) { clearTimeout(this.soon); this.soon = setTimeout(() => this.check(), 80); return false; }
    this.pr = this.made.p.done(); return true;
  }
  /** Gives the graphics card its memory back while the menu is away. */
  free() { if (!this.gl) return; const gl = this.gl; this.gl = null; this.canvas?.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  tick(t) { if (!this.gl) return; this.raf = requestAnimationFrame(x => this.tick(x)); if (t - this.last < 31) return; this.last = t; this.draw(t); }
  draw(t) {
    const gl = this.gl, c = /** @type {HTMLCanvasElement} */ (this.canvas), k = Math.min(1, 960 / innerWidth), w = Math.round(innerWidth * k), h = Math.round(innerHeight * k), name = this.arena(), A = ARENAS[name];
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    for (const i of [0, 1]) this.look[i] += (this.aim[i] - this.look[i]) * 0.05;
    gl.viewport(0, 0, w, h); gl.bindVertexArray(this.vao);
    this.pr.use().set({ uArena: A.n, uMood: [0, 0, 0, 0], uTime: 20 + (t / 1000) % 3600, uAspect: innerWidth / innerHeight, uLook: this.look, uDust: A.shaft.map(v => v * 0.5) }); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
