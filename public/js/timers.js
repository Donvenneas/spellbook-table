// Timers a game waits on (1.125.1). A browser slows the timers of a hidden page (minimised, or behind another tab) to one a
// second and later one a minute, and an online game would stop for everyone while the host looks at something else. Timers of
// a worker keep their speed, so while the page is hidden a worker (timerworker.js) keeps the time beside the page's own timer;
// whichever is first runs the job, once. Without a page (Node, workers) these are plain timers.

/** @typedef {{ f: () => void, due: number, own: any }} Job */
/** @type {Map<number, Job>} */ const jobs = new Map();
const page = typeof window !== 'undefined' && typeof document !== 'undefined' && typeof document.addEventListener === 'function';
let n = 0; /** @type {Worker | null | undefined} */ let clock;

function keeper() {
  if (clock !== undefined) return clock;
  try {
    clock = new Worker(new URL('./timerworker.js', import.meta.url));
    clock.onmessage = e => run(e.data);
    clock.onerror = () => { clock = null; };
  } catch { clock = null; }
  return clock;
}
/** @param {number} id */
function run(id) { const j = jobs.get(id); if (!j) return; jobs.delete(id); clearTimeout(j.own); j.f(); }

/** Runs f once in ms milliseconds, also while the page is hidden. @param {number} ms @param {() => void} f @returns {() => void} call it to cancel */
export function after(ms, f) {
  ms = ms > 0 ? ms : 0; const id = ++n;
  jobs.set(id, { f, due: Date.now() + ms, own: setTimeout(() => run(id), ms) });
  if (page && document.hidden) keeper()?.postMessage([id, ms]);
  return () => { const j = jobs.get(id); if (j) { jobs.delete(id); clearTimeout(j.own); } };
}
/** Runs f every ms milliseconds, also while the page is hidden. @param {number} ms @param {() => void} f @returns {() => void} call it to stop */
export function every(ms, f) {
  let stop = () => {}, on = true;
  const next = () => { stop = after(ms, () => { if (!on) return; next(); f(); }); };
  next(); return () => { on = false; stop(); };
}
/** @param {number} ms */
export const sleep = ms => new Promise(r => { after(ms, () => r(undefined)); });

// (jobs that were waiting when the page was hidden)
if (page) document.addEventListener('visibilitychange', () => { if (document.hidden && jobs.size) { const c = keeper(), t = Date.now(); if (c) for (const [id, j] of jobs) c.postMessage([id, Math.max(0, j.due - t)]); } });
