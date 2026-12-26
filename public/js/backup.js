// Backup and repair (Phase 9). A backup is one JSON file with everything you made or earned: settings, decks, collection,
// history, statistics, achievements, custom formats. Caches of public card data are left out (the game can fetch them
// again), and so are room keys and the unfinished game. A backup file is untrusted when it is read back: only the keys
// listed here are taken, each only when it has the right shape.
import { store } from './util.js';
import { goodEntry, cleanTotals, HISTORY, OLD } from './stats16.js';
import { cleanCollection } from './collection.js';
import { isHouse } from './houserules.js';

export const APP = 'spellbook-table-backup', VERSION = 1, MAX_FILE = 60e6;
const obj = (/** @type {any} */ v) => !!v && typeof v === 'object' && !Array.isArray(v), arr = Array.isArray, text = (/** @type {any} */ v) => typeof v === 'string', numb = (/** @type {any} */ v) => Number.isFinite(v);
const each = (/** @type {(v: any) => boolean} */ f) => (/** @type {any} */ v) => obj(v) && Object.values(v).every(f);
/** What is backed up: key → [what it is, is the value usable] @type {Record<string, [string, (v: any) => boolean]>} */
export const KEEP = {
  'ct.prefs': ['settings', obj], 'ct.seats': ['seats', v => arr(v) || obj(v)], 'ct.sources': ['seats', obj], 'ct.name': ['settings', text], 'ct.host14': ['settings', obj],
  [HISTORY]: ['match history', v => arr(v)], [OLD]: ['statistics', obj], 'ct.learn': ['deck records', each(obj)], 'ct.people': ['deck records', obj], 'ct.threat': ['deck records', obj], 'ct.rivals': ['deck records', each(obj)],
  'ct.ladder': ['ranks', v => obj(v) && (v.formats === undefined || obj(v.formats))], 'ct.limLadder': ['ranks', obj], 'ct.challenges': ['challenges', obj], 'ct.badges': ['achievements', each(numb)], 'ct.eventBonus14': ['achievements', obj], 'ct.cupWon': ['achievements', () => true], 'ct.reports12': ['achievements', () => true],
  'ct.daily': ['puzzles', obj], 'ct.gauntlet': ['modes', obj], 'ct.tutorial': ['modes', obj], 'ct.story': ['modes', obj], 'ct.expedition': ['modes', obj], 'ct.expeditionStats': ['modes', obj], 'ct.cubes': ['decks', arr], 'ct.cup': ['modes', obj], 'ct.cupDraft': ['modes', arr], 'ct.tourney': ['modes', text],
  'ct.collection': ['collection', v => !!cleanCollection(v)], 'ct.cardMarks': ['collection', each(obj)], 'ct.savedDecks': ['decks', arr], 'ct.libVersions': ['decks', each(arr)], 'ct.houses': ['custom formats', v => arr(v)], 'ct.builderSearches': ['settings', () => true],
};
/** Everything else saved, and why it is not backed up (tests/progress.mjs fails when a new key is in neither list) */
export const SKIP = {
  caches: ['ct.otags2', 'ct.precons', 'ct.preconList', 'ct.rulings', 'ct.cedh', 'ct.sets', 'ct.i18nCards2', 'ct.cardsStaleBefore', 'ct.metaTrend', 'ct.spellbook', 'ct.bulk', 'ct.prints', 'ct.cards.meta', 'ct.vanguard', 'ct.planar.archenemy', 'ct.planar.planechase'],
  'this PC or this visit only': ['ct.autosave', 'ct.reloadResume', 'ct.joined', 'ct.tables', 'ct.builderDraft', 'ct.puzzleDraft', 'ct.handView', 'ct.friendSkin', 'ct.wizSeen', 'ct.wizTour', 'ct.tour14deck', 'ct.tour14tables', 'ct.libCount', 'ct.repaired', 'ct.autoBackup', 'ct.errors', 'ct.running', 'ct.gpu3'],
};
const hash = (/** @type {string} */ s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h.toString(16); };

/** @param {{ name: string, text: string }[]} decks the deck library @param {{ version?: string, now?: number }} [opts] */
export function makeBackup(decks, { version = '', now = Date.now() } = {}) {
  /** @type {Record<string, any>} */ const data = {};
  for (const [k, [, good]] of Object.entries(KEEP)) { const v = store(k); if (v != null && good(v)) data[k] = v; }
  const body = { data, decks: decks.map(d => ({ name: d.name, text: d.text })) };
  return { app: APP, v: VERSION, game: version, at: now, sum: hash(JSON.stringify(body)), ...body };
}
/** Read a backup file. Throws with the reason when it can't be used @param {string} file */
export function readBackup(file) {
  if (file.length > MAX_FILE) throw new Error('That file is too big to be a backup.');
  /** @type {any} */ let b;
  try { b = JSON.parse(file); } catch { throw new Error('That file is damaged or cut off: it can\'t be read.'); }
  if (!obj(b) || b.app !== APP) throw new Error("That isn't a Spellbook Table backup.");
  if (!(b.v >= 1 && b.v <= VERSION)) throw new Error('That backup was made by a newer version of the game. Update the game first.');
  if (!obj(b.data) || !arr(b.decks)) throw new Error('That backup is damaged: parts of it are missing.');
  /** @type {Record<string, any>} */ const data = {}; const left = [];
  for (const [k, v] of Object.entries(b.data)) { if (Object.hasOwn(KEEP, k) && KEEP[k][1](v)) data[k] = v; else left.push(k); }
  const decks = b.decks.filter((/** @type {any} */ d) => obj(d) && text(d.name) && d.name.trim() && text(d.text) && d.text.length < 500000);
  const changed = b.sum !== hash(JSON.stringify({ data: b.data, decks: b.decks }));
  return { at: numb(b.at) ? b.at : 0, game: text(b.game) ? b.game.slice(0, 20) : '', data, decks, left: [...left, ...(decks.length < b.decks.length ? [`${b.decks.length - decks.length} decks`] : [])], changed };
}
/** Put a backup back. What is saved now is replaced key by key; if one write fails, everything goes back as it was
 * @param {ReturnType<typeof readBackup>} b */
export function restoreData(b) {
  const before = Object.fromEntries(Object.keys(KEEP).map(k => [k, store(k)]));
  for (const k of Object.keys(KEEP)) {
    if (!(k in b.data) && before[k] == null) continue;
    if (store(k, k in b.data ? b.data[k] : null) === false) { for (const [x, v] of Object.entries(before)) store(x, v); throw new Error('The browser could not save everything (its storage is full or blocked), so nothing was changed.'); }
  }
  return Object.keys(b.data).length;
}
/** @param {ReturnType<typeof readBackup>} b */
export function backupSummary(b) {
  const h = b.data[HISTORY]?.length || 0, c = b.data['ct.collection'] ? Object.keys(b.data['ct.collection'].cards || {}).length : 0;
  return [`${b.decks.length} deck${b.decks.length === 1 ? '' : 's'}`, `${h} game${h === 1 ? '' : 's'}`, `${c} card${c === 1 ? '' : 's'} in the collection`, `${Object.keys(b.data['ct.badges'] || {}).length} badges and achievements`].join(', ');
}

// ---------- checking and repairing what is saved
/** Look for damaged records. With repair, fix them (the damaged value is kept once under ct.repaired, in case)
 * @param {{ repair?: boolean }} [opts] @returns {{ key: string, what: string, fix: string }[]} */
export function checkData({ repair = false } = {}) {
  /** @type {{ key: string, what: string, fix: string, value?: any }[]} */ const out = [];
  const bad = (/** @type {string} */ key, /** @type {string} */ what, /** @type {string} */ fix, /** @type {any} */ value) => out.push({ key, what, fix, value });
  for (const [k, [what, good]] of Object.entries(KEEP)) { const v = store(k); if (v != null && !good(v)) bad(k, `The saved ${what} can't be read`, 'start fresh', null); }
  const seen = new Set(), hist = store(HISTORY);
  if (arr(hist)) {
    const ok = hist.filter(goodEntry), uniq = ok.filter(h => { const id = h.id || JSON.stringify([h.at, h.rounds, h.seats.map((/** @type {any} */ s) => [s.name, s.deck])]); if (seen.has(id)) return false; seen.add(id); return true; });
    const n = hist.length - ok.length, d = ok.length - uniq.length, sorted = [...uniq].sort((a, b) => b.at - a.at);
    if (n || d || sorted.some((h, i) => h !== uniq[i])) bad(HISTORY, [n ? `${n} unreadable game${n === 1 ? '' : 's'}` : '', d ? `${d} game${d === 1 ? '' : 's'} recorded twice` : '', !n && !d ? 'Games out of order' : ''].filter(Boolean).join(', '), 'take them out and sort the list', sorted);
  }
  const old = store(OLD);
  if (obj(old)) { const c = cleanTotals(old), { upTo } = old, want = JSON.stringify(upTo === undefined ? c : { ...c, upTo }); if (want !== JSON.stringify(old)) bad(OLD, 'Statistics that don\'t add up', 'correct the sums', JSON.parse(want)); }
  const col = store('ct.collection'), cc = cleanCollection(col);
  if (cc && JSON.stringify(cc.cards) !== JSON.stringify(col.cards)) { const n = Object.keys(col.cards).filter(k => cc.cards[k] !== col.cards[k]).length; bad('ct.collection', `${n} card count${n === 1 ? '' : 's'} that can't be right`, 'correct or drop them', cc); }
  const houses = store('ct.houses');
  if (arr(houses) && houses.some(k => !isHouse(k))) bad('ct.houses', 'A damaged custom format', 'take it out', houses.filter(isHouse));
  const learn = store('ct.learn');
  if (obj(learn)) { const w = Object.entries(learn).filter(([, d]) => !obj(d) || !numb(/** @type {any} */ (d).games) || !numb(/** @type {any} */ (d).wins) || /** @type {any} */ (d).wins > /** @type {any} */ (d).games || !obj(/** @type {any} */ (d).cards)).map(([k]) => k); if (w.length && !out.some(x => x.key === 'ct.learn')) bad('ct.learn', `${w.length} deck record${w.length === 1 ? '' : 's'} that can't be right`, 'forget them', Object.fromEntries(Object.entries(learn).filter(([k]) => !w.includes(k)))); }
  const saved = store('ct.savedDecks');
  if (arr(saved) && saved.some(d => !text(d?.name) || !text(d?.text))) bad('ct.savedDecks', 'A damaged saved deck', 'take it out', saved.filter(d => text(d?.name) && text(d?.text)));
  if (repair && out.length) {
    store('ct.repaired', { at: Date.now(), was: Object.fromEntries(out.map(x => [x.key, store(x.key)])) });
    for (const x of out) store(x.key, x.value);
  }
  return out.map(({ key, what, fix }) => ({ key, what, fix }));
}
/** Library decks that hold no cards or can't be read @param {{ name: string, text: string }[]} decks @param {(t: string) => { entries: any[] }} parse */
export const badDecks = (decks, parse) => decks.filter(d => { try { return !parse(d.text).entries.length; } catch { return true; } }).map(d => d.name);
