// The one mixing desk for everything heard (program phase 3): music, effects and the place's own air each have a fader,
// under one master and one limiter, in one audio context. music.js and sound3.js play into it; the Display window and the
// top bar move its faders. Nothing starts until the person's first click or key, as browsers ask.

/** @typedef {'master' | 'music' | 'fx' | 'amb'} Fader */
/** How loud a sound is played: its place in the mix, softened when loud moments are not wanted. @param {number} peak @param {number} vol @param {boolean} soft */
export const loudness = (peak, vol, soft) => (soft && peak > 0.3 ? vol * (0.3 + (peak - 0.3) * 0.15) / peak : vol);

export const Mixer = {
  /** @type {AudioContext | null} */ ctx: null,
  /** @type {any} */ bus: null,
  /** @type {Record<Fader, number>} */ level: { master: 1, music: 1, fx: 1, amb: 1 },
  /** the Sound switch */ on: false,
  /** loud moments played softly */ soft: false,
  /** @type {any} */ resting: 0,
  /** Makes the desk (once) and wakes it. Throws where there is no audio; the callers go on without sound. */
  start() {
    if (this.ctx) { if (this.on && this.ctx.state === 'suspended') this.ctx.resume()?.catch?.(() => {}); return this.ctx; }
    const ctx = this.ctx = new AudioContext(), gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = 0.002; lim.release.value = 0.18;
    const master = gain(this.on ? this.level.master : 0), duck = gain(1), music = gain(this.level.music), fx = gain(this.level.fx), amb = gain(this.level.amb);
    music.connect(duck).connect(master); fx.connect(master); amb.connect(master); master.connect(lim).connect(ctx.destination);
    this.bus = { master, duck, music, fx, amb };
    return ctx;
  },
  /** Moves a fader, 0 to 1. @param {Fader} name @param {number} v */
  set(name, v) {
    this.level[name] = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 1));
    if (this.ctx) this.bus[name].gain.setTargetAtTime(name === 'master' && !this.on ? 0 : this.level[name], this.ctx.currentTime, 0.05);
  },
  /** The Sound switch: fades out, then lets the audio device rest. @param {boolean} on */
  power(on) {
    this.on = on; clearTimeout(this.resting); if (!this.ctx) return;
    if (on) this.ctx.resume()?.catch?.(() => {}); else this.resting = setTimeout(() => { if (!this.on) this.ctx?.suspend()?.catch?.(() => {}); }, 1500);
    this.bus.master.gain.setTargetAtTime(on ? this.level.master : 0, this.ctx.currentTime, on ? 0.1 : 0.25);
  },
  /** The music steps back for a moment, so a cue is heard. @param {number} seconds @param {number} [to] */
  duck(seconds, to = 0.35) {
    if (!this.ctx) return; const g = this.bus.duck.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.06); g.setTargetAtTime(1, t + seconds, 0.6);
  },
};
