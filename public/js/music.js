// Background music, played live with Web Audio (no audio files to download): score3.js writes each bar for the skin's
// piece and the place the person is in (start menu, deck builder, table, last duel, victory, defeat), and this plays the
// notes. Layers swell with combat and with how tense the game is. A change of place waits for the next bar, so the music
// never jumps. It plays through mixer3.js and follows the Sound switch.
import { compose, SCENES, STYLES } from './score3.js';
import { Mixer } from './mixer3.js';

let ctx = null, out = null, verb = null, echo = null, noise = null;
let timer = null, nextBar = 0, bar = 0, heat = 0, battleUntil = 0, style = 'grimoire', scene = 'menu', sceneBars = 0;

function impulse(seconds = 2.8) {
  const len = ctx.sampleRate * seconds, buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6; }
  return buf;
}
function setup() {
  ctx = Mixer.start();
  out = ctx.createGain(); out.gain.value = 0; out.connect(Mixer.bus.music);
  verb = ctx.createConvolver(); verb.buffer = impulse();
  const wet = ctx.createGain(); wet.gain.value = 0.55; verb.connect(wet).connect(out);
  // An echo for the arpeggio, a dotted eighth behind (it follows the tempo)
  echo = ctx.createDelay(1.5); const fb = ctx.createGain(), back = ctx.createGain(); fb.gain.value = 0.38; back.gain.value = 0.35;
  echo.connect(fb).connect(echo); echo.connect(back).connect(out); back.connect(verb);
  // The drum skin's slap, made once
  const len = Math.floor(ctx.sampleRate * 0.12); noise = ctx.createBuffer(1, len, ctx.sampleRate); const d = noise.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
}
/** One note, unplugged when it has ended. @param {import('./score3.js').Note} n @param {number} t @param {number} beat */
function play(n, t, beat) {
  const dur = Math.max(0.03, n.dur * beat), o = ctx.createOscillator(), g = ctx.createGain(), used = [o, g];
  if (n.layer === 'drum') {
    o.type = 'sine'; o.frequency.setValueAtTime(n.f * 2.2, t); o.frequency.exponentialRampToValueAtTime(n.f, t + 0.12);
    g.gain.setValueAtTime(n.gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); o.connect(g).connect(out);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), k = ctx.createGain(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = 900; k.gain.value = n.gain * 0.5; s.connect(f).connect(k).connect(out); s.start(t); used.push(s, f, k);
    o.start(t); o.stop(t + 0.75);
  } else {
    o.type = n.type; o.frequency.value = n.f; o.detune.value = n.detune || 0;
    if (n.filter) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = n.filter; f.Q.value = 0.7; o.connect(f).connect(g); used.push(f); } else o.connect(g);
    const a = Math.min(n.attack, dur * 0.5), r = Math.min(n.release, dur - a);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(n.gain, t + a); g.gain.setValueAtTime(n.gain, t + dur - r); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(out);
    for (const [k, to] of [[n.verb, verb], [n.echo, echo]]) if (k) { const s = ctx.createGain(); s.gain.value = k; g.connect(s).connect(to); used.push(s); }
    o.start(t); o.stop(t + dur + 0.05);
  }
  o.onended = () => { for (const x of used) x.disconnect(); };
}
/** One bar, in the manner that fits this moment. */
function playBar(t) {
  let w = { scene, tension: 0 }; try { w = Music.where() || w; } catch { /* the page is changing: stay as we are */ }
  const to = SCENES[w.scene] ? w.scene : 'table';
  if (to !== scene) { scene = to; sceneBars = 0; bar = 0; }
  const target = performance.now() < battleUntil && (scene === 'table' || scene === 'duel') ? 1 : scene === 'table' || scene === 'duel' ? (w.tension || 0) * 0.5 : 0;
  heat += (target - heat) * (target > heat ? 0.75 : 0.4); if (heat < 0.02) heat = 0;
  const W = SCENES[scene], beat = 60 / W.bpm;
  // (a triumph or a lament is told four times over and then falls quiet; the menu's piece follows once the person goes there)
  const fade = scene === 'win' || scene === 'loss' ? Math.max(0, 1 - Math.max(0, sceneBars - 12) / 4) : 1;
  echo.delayTime.setTargetAtTime(beat * 0.75, t, 0.05);
  if (fade > 0) for (const n of compose(style, scene, bar, heat)) play(fade < 1 ? { ...n, gain: n.gain * fade } : n, t + n.at * beat, beat);
  bar++; sceneBars++; return beat * 4;
}
function tick() {
  if (!ctx || ctx.state === 'suspended') return;
  if (nextBar < ctx.currentTime - 0.1) nextBar = ctx.currentTime + 0.05; // (the page slept: go on from here, not all at once)
  // (a hidden page is woken once a second, so it looks further ahead)
  const ahead = document.hidden ? 1.6 : 0.35;
  while (nextBar < ctx.currentTime + ahead) nextBar += playBar(nextBar);
}

export const Music = {
  playing: false,
  /** Where the person is and how tense the game is; main.js answers. @type {() => { scene: string, tension: number }} */
  where: () => ({ scene: 'menu', tension: 0 }),
  // Music volume 0–1 (Display window; item 127)
  get volume() { return Mixer.level.music; },
  setVolume(v) { Mixer.set('music', v); },
  start() {
    try {
      if (!ctx) setup(); else Mixer.start();
      if (this.playing) return;
      this.playing = true; nextBar = ctx.currentTime + 0.1;
      out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0.55, ctx.currentTime, 1.2);
      timer = setInterval(tick, 60);
    } catch { /* audio unavailable */ }
  },
  stop() {
    if (!ctx || !this.playing) return;
    this.playing = false; out.gain.setTargetAtTime(0, ctx.currentTime, 0.4); clearInterval(timer);
  },
  // Combat: the battle layers come in for the next several seconds
  battle(seconds = 9) { battleUntil = performance.now() + seconds * 1000; },
  // The skin's piece; it takes over from the next bar
  setStyle(name) { style = STYLES[name] ? name : 'grimoire'; },
  /** For the tests. */
  get now() { return { style, scene, bar, heat }; },
};
