// Release safety net (Round 15, Phase 11): automatic backups and a record of errors, both only on this PC.
//
// Automatic backups: a copy of everything you made (backup.js) goes to data\backups through the local server when the
// game starts, after games and when you leave, but only when something changed. The newest ten days are kept. A browser profile that
// starts empty while backups exist (a new default browser, a cleared or damaged profile) is offered the newest one.
//
// Error record: the last 60 different errors, warnings, failed requests, long stalls and sessions that ended without closing.
// Personal details are taken out before anything is written. Nothing is ever sent: the player reads it in Updates, or
// saves a problem report and shares it by hand.
import { store } from './util.js';
import { makeBackup } from './backup.js';

// ---------- automatic backups
/** The state of this browser profile's backups @returns {{ id: string, sum: string, at: number }} */
export function backupState() {
  const s = store('ct.autoBackup');
  return s && typeof s === 'object' && /^[a-z0-9]{4}$/.test(s.id) ? s : { id: Math.random().toString(36).slice(2).padEnd(4, '0').slice(0, 4), sum: '', at: 0 };
}
const two = (/** @type {number} */ n) => String(n).padStart(2, '0');
/** @param {'auto' | 'before'} kind @param {string} id @param {Date} [d] */
export const backupName = (kind, id, d = new Date()) => `${kind}-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${id}`;
const head = { 'X-Spellbook-Table': 'backups' };
const at = (/** @type {string} */ name) => '/api/backups' + (name ? `?name=${encodeURIComponent(name)}` : '');
/** The automatic backups, newest first; an empty list when the server is older or away
 * @returns {Promise<{ name: string, bytes: number, modified: string }[]>} */
export async function listBackups() {
  try { const r = await fetch(at('')); const j = r.ok ? await r.json() : []; return Array.isArray(j) ? j.filter(x => /^(auto|before)-/.test(x?.name)) : []; } catch { return []; }
}
/** @param {string} name */
export async function getBackup(name) { const r = await fetch(at(name)); if (!r.ok) throw new Error('That backup could not be read.'); return r.text(); }

/** Is there anything of the player's own to keep? (a fresh profile has settings and today's challenges at most) @param {{ data: Record<string, any>, decks: any[] }} b */
export const worthKeeping = b => b.decks.length > 0 || Object.keys(b.data).some(k => !['ct.prefs', 'ct.seats', 'ct.name', 'ct.host14', 'ct.challenges'].includes(k));

let busy = false;
/** Save a backup when something changed since the last one. Returns its name, or '' (nothing to do, or it failed: the next
 * try comes by itself) @param {() => Promise<{ name: string, text: string }[]>} decks @param {{ kind?: 'auto' | 'before', force?: boolean }} [opts] */
export async function autoBackup(decks, { kind = 'auto', force = false } = {}) {
  if (busy) return '';
  busy = true;
  try {
    // (a library that can't be read is not saved as "no decks")
    const b = makeBackup(await decks(), { version: '' }), was = backupState();
    if (!worthKeeping(b) || (!force && b.sum === was.sum)) return '';
    const name = backupName(kind, was.id);
    const r = await fetch(at(name), { method: 'POST', headers: head, body: JSON.stringify(b) });
    if (!r.ok) return '';
    if (kind === 'auto') store('ct.autoBackup', { id: was.id, sum: b.sum, at: Date.now() });
    return name;
  } catch { return ''; } finally { busy = false; }
}
/** The backup to offer a profile that has nothing of its own, or null @param {{ name: string, bytes: number, modified: string }[]} list */
export function backupToOffer(list) { return !store('ct.autoBackup') && !worthKeeping({ ...makeBackup([]), decks: [] }) ? list.find(x => x.name.startsWith('auto-')) || null : null; }

// ---------- the error record
export const ERRORS = 'ct.errors', MAX_ERRORS = 60;
/** Take out what could name a person or a computer @param {any} s */
export const scrub = s => String(s)
  .replace(/[A-Za-z]:[\\/]+(?:Users|Documents and Settings)[\\/]+[^\\/"'\s]+/gi, 'C:\\Users\\<user>')
  .replace(/\/(?:home|Users)\/[^/"'\s]+/g, '/home/<user>')
  .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '<email>')
  .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '<ip>')
  .replace(/([?&](?:code|key|token|k)=)[^&\s"']+/gi, '$1<hidden>');
/** @typedef {{ at: number, first: number, kind: string, text: string, n: number }} ErrorEntry */
/** @type {ErrorEntry[] | null} */ let list = null;
/** Newest first @returns {ErrorEntry[]} */
export function errorList() {
  if (!list) { const v = store(ERRORS); list = Array.isArray(v) ? v.filter(x => x && typeof x.text === 'string' && typeof x.at === 'number').slice(0, MAX_ERRORS) : []; }
  return list;
}
let writing = 0;
const write = () => { writing = 0; store(ERRORS, errorList()); };
/** Note one thing that went wrong; the same thing again only raises its count
 * @param {'error' | 'warning' | 'network' | 'stall' | 'ended'} kind @param {any} text @param {number} [now] */
export function noteError(kind, text, now = Date.now()) {
  const t = scrub(text).slice(0, 600), l = errorList(), i = l.findIndex(x => x.kind === kind && x.text === t);
  const e = i >= 0 ? l.splice(i, 1)[0] : { at: now, first: now, kind, text: t, n: 0 };
  e.at = now; e.n++;
  l.unshift(e);
  // (warnings go first when it is full: an error is worth more)
  while (l.length > MAX_ERRORS) { let j = l.length - 1; while (j > 0 && l[j].kind !== 'warning') j--; l.splice(j > 0 ? j : l.length - 1, 1); }
  // (written at most every two seconds, and at once for an error: the page may be about to go)
  if (typeof window === 'undefined') return;
  if (kind === 'error') { clearTimeout(writing); write(); } else if (!writing) writing = window.setTimeout(write, 2000);
}
export function clearErrors() { list = []; clearTimeout(writing); writing = 0; store(ERRORS, []); }

const PULSE = 'ct.running';
/** Watch this page: errors, failed requests, long stalls, and a mark that is taken away when the page closes, so the next start
 * knows when the last one didn't @param {{ now?: () => string }} [opts] now: what is going on, in a few words */
export function watchErrors({ now = () => '' } = {}) {
  addEventListener('error', e => noteError('error', `${e.message} (${(e.filename || '').replace(/^.*\/js\//, 'js/')}:${e.lineno})`));
  addEventListener('unhandledrejection', e => noteError('error', `Unhandled: ${e.reason?.stack || e.reason}`));
  const ce = console.error.bind(console), cw = console.warn.bind(console);
  console.error = (...a) => { noteError('error', a.map(x => x?.stack || x).join(' ')); ce(...a); };
  console.warn = (...a) => { noteError('warning', a.map(x => x?.stack || x).join(' ')); cw(...a); };
  try {
    new PerformanceObserver(l => {
      for (const e of /** @type {any[]} */ (l.getEntries())) if (e.responseStatus >= 400) { const u = new URL(e.name); noteError('network', `${e.responseStatus} from ${u.host === location.host ? '' : u.host}${u.pathname}`); }
    }).observe({ type: 'resource', buffered: true });
  } catch { /* not in this browser */ }
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.duration > 2000) noteError('stall', `The page stood still for ${Math.round(e.duration / 1000)} s${now() ? ` (${now()})` : ''}`); }).observe({ type: 'longtask' }); } catch { /* not in this browser */ }
  // The mark: { id, at, now }, renewed every 10 s. Another open window renews its own, so a mark left from before is a session that
  // ended without closing only when nobody has renewed it 25 s after this page started
  const id = Math.random().toString(36).slice(2), left = store(PULSE);
  const beat = () => store(PULSE, { id, at: Date.now(), now: now() });
  setTimeout(() => {
    const cur = store(PULSE);
    if (left?.id && cur?.id === left.id && cur.at === left.at) noteError('ended', `The game ended without closing (the browser or PC stopped, or lost power)${left.now ? `: ${left.now}` : ''}`, left.at);
    beat(); setInterval(beat, 10000);
  }, 25000);
  addEventListener('pagehide', () => { if (writing) { clearTimeout(writing); write(); } if (store(PULSE)?.id === id) store(PULSE, null); });
}
