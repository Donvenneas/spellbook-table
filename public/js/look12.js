// How the table looks and moves (Round 12, MANAFOLD-STUDY items 2136 to 2170): the board view, the camera, motion
// levels, card close-ups, larger card text, card options, entrances, ambient glow, and graphics presets that set
// several of those together, with a device check that measures frames per second and suggests one. Everything here
// is presentation: body data attributes and classes the stylesheet reads, so nothing changes a game. Our own design.

/** The settings this module owns, with their choices (the first is the default). */
export const LOOK = {
  view: ['grid', 'focus'], camera: ['auto', 'tilted', 'flat'], motion: ['full', 'calm', 'still'],
  closeup: ['depth', 'tilt', 'flat'], cardText: ['off', 'table', 'all'], entrance: ['full', 'quick', 'off'],
  // (item 2724) counters as dice and other objects on the card, or as the small badges of before
  counters: ['objects', 'badges'],
  loopPlay: ['instant', 'quick', 'cinematic', 'full', 'calm'], glow: ['on', 'off'], depth: ['on', 'off'], res: ['auto', '100', '75', '50'], bgGlass: ['off', 'dark', 'glass'],
  three: ['auto', 'on', 'off'], threeQ: ['auto', 'ultra', 'high', 'medium', 'low'],
  // (Round 14) the battlefield, the camera, how strong effects are, and single graphics settings over the level's own
  threeArena: ['auto', 'random', 'hall', 'forest', 'volcano', 'ice', 'arcane', 'dark', 'celestial', 'sea', 'ruins'], threeTable: ['', 'walnut', 'slate', 'leather'], threeMat: ['', 'felt', 'leather', 'parchment'], threeCam: ['subtle', 'cinematic', 'off'], threeSense: ['normal', 'low', 'high'],
  threePace: ['auto', '0.5', '1', '1.5', '2'], threeLife: ['full', 'calm', 'off'], threePower: ['full', 'calm', 'light'], threeFlash: ['full', 'less'], threeFps: ['0', '30', '60', '120'],
  // (1.124.0) comfort: a still camera, larger numbers and longer ones; the frame graph
  threeSway: ['on', 'off'], threeNums: ['normal', 'large', 'largest'], threeStay: ['normal', 'long', 'longest'], threeGraph: ['off', 'on'],
  threeShadow: ['', 'sharp', 'soft', 'off'], threeBloom: ['', 'strong', 'soft', 'off'], threeParts: ['', 'many', 'some', 'few'], threeGlass: ['', 'on', 'off'], threeAA: ['', 'x8', 'x4', 'x2', 'off'], threeTex: ['', 'sharp', 'small'],
};
/** (item 2141) presets set several at once; changing one of those by hand makes the preset "custom" */
export const PRESETS = {
  high: { label: 'High', perf: false, glow: 'on', depth: 'on', closeup: 'depth', res: '100', entrance: 'full' },
  balanced: { label: 'Balanced', perf: false, glow: 'on', depth: 'on', closeup: 'tilt', res: 'auto', entrance: 'quick' },
  battery: { label: 'Battery saver', perf: true, glow: 'off', depth: 'off', closeup: 'flat', res: '50', entrance: 'off' },
};
export const PRESET_KEYS = ['perf', 'glow', 'depth', 'closeup', 'res', 'entrance'];

/** (items 3975 and 3976) how lively the 3D table is, in one press; soft: loud moments softened. Keys not named go back to their first choice. */
export const STYLES = {
  calm: { label: 'Calm', soft: true, set: { threeFlash: 'less', threePower: 'light', threeCam: 'off', threeSway: 'off', threeLife: 'calm', threePace: '0.5', threeParts: 'few' } },
  standard: { label: 'Standard', soft: false, set: {} },
  spectacle: { label: 'Spectacle', soft: false, set: { threeCam: 'cinematic', threeParts: 'many', threeBloom: 'strong', threeGlass: 'on', threeShadow: 'sharp' } },
};
export const STYLE_KEYS = ['threeFlash', 'threePower', 'threeCam', 'threeSway', 'threeLife', 'threePace', 'threeParts', 'threeBloom', 'threeGlass', 'threeShadow'];
/** Which style the settings match ('' when none). */
export const styleOf = prefs => Object.keys(STYLES).find(k => !!prefs.sndSoft === STYLES[k].soft && STYLE_KEYS.every(x => look(prefs, x) === (STYLES[k].set[x] ?? LOOK[x][0]))) || '';
/** Puts a style into prefs (the caller saves). */
export function applyStyle(prefs, key) { const s = STYLES[key]; if (!s) return; for (const x of STYLE_KEYS) prefs['look_' + x] = s.set[x] ?? LOOK[x][0]; prefs.sndSoft = s.soft; }

/** A saved value, or the default when it isn't one of the choices. */
export const look = (prefs, k) => (LOOK[k].includes(prefs['look_' + k]) ? prefs['look_' + k] : LOOK[k][0]);

/** Which preset the current settings match ('custom' when none). */
export function presetOf(prefs) {
  for (const [k, p] of Object.entries(PRESETS)) if (PRESET_KEYS.every(x => (x === 'perf' ? !!prefs.perfMode === p.perf : look(prefs, x) === p[x]))) return k;
  return 'custom';
}
/** Apply a preset's values to prefs (the caller saves). */
export function applyPreset(prefs, key) {
  const p = PRESETS[key];
  if (!p) return;
  prefs.perfMode = p.perf;
  for (const x of PRESET_KEYS) if (x !== 'perf') prefs['look_' + x] = p[x];
}

/**
 * Put the look on the page: body data attributes (data-view, data-camera, data-motion, data-closeup, data-cardtext,
 * data-entrance, data-res) and classes (perf, no-glow, no-depth, idband, no-reminder).
 * (item 2146) Auto camera: tilted only in the focus view on a wide screen.
 */
export function applyLook(prefs, body = document.body) {
  const d = body.dataset;
  d.view = look(prefs, 'view');
  const cam = look(prefs, 'camera');
  d.camera = cam === 'auto' ? (d.view === 'focus' && innerWidth >= 1100 ? 'tilted' : 'flat') : cam;
  d.motion = look(prefs, 'motion');
  d.closeup = prefs.perfMode ? 'flat' : look(prefs, 'closeup');
  d.cardtext = look(prefs, 'cardText');
  d.counters = look(prefs, 'counters');
  d.entrance = look(prefs, 'entrance');
  d.res = look(prefs, 'res');
  d.glass = look(prefs, 'bgGlass');
  body.classList.toggle('perf', !!prefs.perfMode);
  body.classList.toggle('no-glow', look(prefs, 'glow') === 'off' || !!prefs.perfMode);
  body.classList.toggle('no-depth', look(prefs, 'depth') === 'off' || !!prefs.perfMode);
  body.classList.toggle('idband', !!prefs.idBand);
  body.classList.toggle('hand-fan', !!prefs.handFan);
  body.classList.toggle('no-reminder', prefs.reminderText === false);
  body.classList.toggle('low-motion', !!prefs.lowMotion);
}

/**
 * (item 2142) Frames per second for a moment (requestAnimationFrame), and a preset to suggest. Nothing is sent
 * anywhere. Resolves { fps, suggest, say }.
 * @param {number} [ms]
 */
export function measureFps(ms = 1500) {
  return new Promise(res => {
    if (typeof requestAnimationFrame !== 'function') { res({ fps: 60, suggest: 'high', say: '' }); return; }
    let n = 0;
    const t0 = performance.now();
    const tick = t => {
      n++;
      if (t - t0 < ms) { requestAnimationFrame(tick); return; }
      const fps = Math.round((n * 1000) / (t - t0));
      const cores = navigator.hardwareConcurrency || 4;
      const suggest = fps >= 55 && cores >= 6 ? 'high' : fps >= 40 ? 'balanced' : 'battery';
      res({ fps, cores, suggest, say: `${fps} frames a second on ${cores} cores: ${PRESETS[suggest].label} should run smoothly${suggest !== 'high' ? '; High may stutter' : ''}.` });
    };
    requestAnimationFrame(tick);
  });
}

/**
 * (item 2147) Resolution "auto": watch frame times while the page is visible and drop the table to a lighter look
 * when frames slow down, back when they recover (body class res-low). Returns a stop function.
 */
export function watchFrames(body = document.body) {
  if (typeof requestAnimationFrame !== 'function') return () => {};
  let last = performance.now(), slow = 0, fast = 0, on = true;
  const tick = t => {
    if (!on) return;
    const dt = t - last; last = t;
    if (body.dataset.res === 'auto' && !document.hidden) {
      if (dt > 34) { slow++; fast = 0; } else { fast++; if (fast > 240) slow = 0; }
      if (slow > 45 && !body.classList.contains('res-low')) body.classList.add('res-low');
      if (fast > 600 && body.classList.contains('res-low')) { body.classList.remove('res-low'); fast = 0; }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return () => { on = false; };
}

/**
 * (item 2152) Card close-ups that turn with the pointer: "depth" tilts and lights the card, "tilt" only tilts it,
 * "flat" leaves it square. Works on any image marked .closeup12 (the card details picture, the hand fan).
 */
export function installTilt(doc = document) {
  doc.addEventListener('pointermove', e => {
    const mode = doc.body.dataset.closeup;
    const t = e.target instanceof Element ? /** @type {HTMLElement | null} */ (e.target.closest('.cd-cols > img, .hr-card')) : null;
    if (!t) return;
    if (mode === 'flat' || doc.body.dataset.motion === 'still' || doc.body.classList.contains('calm')) { t.style.removeProperty('--rx'); t.style.removeProperty('--ry'); return; }
    const r = t.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    t.style.setProperty('--rx', `${(-y * 12).toFixed(1)}deg`);
    t.style.setProperty('--ry', `${(x * 14).toFixed(1)}deg`);
    t.style.setProperty('--gx', `${Math.round((x + 0.5) * 100)}%`);
    t.style.setProperty('--gy', `${Math.round((y + 0.5) * 100)}%`);
  });
  doc.addEventListener('pointerout', e => {
    const t = e.target instanceof Element ? /** @type {HTMLElement | null} */ (e.target.closest('.cd-cols > img, .hr-card')) : null;
    if (t && !(e.relatedTarget instanceof Node && t.contains(e.relatedTarget))) { t.style.removeProperty('--rx'); t.style.removeProperty('--ry'); }
  });
}

/** (item 2163) a card that makes a big entrance: a creature of mana value 7 or more, or a Dragon or Eldrazi */
export function bigEntrance(card) {
  if (!card?.fx?.type?.creature) return false;
  return (card.cmc ?? 0) >= 7 || /\b(dragon|eldrazi|demon|angel)\b/i.test(card.typeLine || '');
}
