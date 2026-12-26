// Collection (item 147): the cards you own, imported from a ManaBox or Deckbox export, any CSV with a name and a
// quantity column, or a plain "4 Lightning Bolt" list. Kept in the browser profile by card name (front face, any
// printing). The builder marks owned cards and can show only those; the deck viewer lists what a deck is missing.
// No prices.
import { store } from './util.js';
import { parseText } from './decks.js';

const KEY = 'ct.collection';
const key = name => String(name || '').split(' // ')[0].trim().toLowerCase();
let cache = null;
const MARKS = 'ct.cardMarks', MAX_COPIES = 9999;
/** Counts that can be trusted: whole numbers above zero, under a card name (Phase 9) @param {any} c */
export function cleanCollection(c) {
  if (!c || typeof c !== 'object' || !c.cards || typeof c.cards !== 'object' || Array.isArray(c.cards)) return null;
  /** @type {Record<string, number>} */ const cards = {};
  for (const [k, n] of Object.entries(c.cards)) { const name = key(k), v = Math.floor(Number(n)); if (name && name !== '__proto__' && Number.isFinite(v) && v > 0) cards[name] = Math.min(MAX_COPIES, (cards[name] || 0) + v); }
  return { at: Number.isFinite(c.at) ? c.at : Date.now(), cards };
}
const load = () => (cache ||= cleanCollection(store(KEY)));
/** (after a restore, or a change in another tab) */
export const reloadCollection = () => { cache = null; };
const save = () => { if (cache) cache.at = Date.now(); const ok = store(KEY, cache) !== false; if (!ok) cache = null; return ok; };

// Reads an export; returns { unique, total }. replace: drop the old collection first (otherwise counts are added)
export function importCollection(text, { replace = true } = {}) {
  const parsed = parseText(text, { commander: false });
  const cards = replace ? {} : { ...(load()?.cards || {}) };
  let total = 0;
  for (const e of parsed.entries) {
    const name = e.name || e.ident?.name;
    if (!name) continue;
    const k = key(name);
    cards[k] = (cards[k] || 0) + (e.qty || 1);
    total += e.qty || 1;
  }
  for (const k of Object.keys(cards)) if (!(cards[k] > 0)) delete cards[k]; else cards[k] = Math.min(MAX_COPIES, cards[k]);
  if (!total) throw new Error('No cards found: export a CSV with a name and a quantity column, or a list like "4 Lightning Bolt".');
  cache = { at: Date.now(), cards };
  if (!save()) throw new Error('The browser could not save the collection (its storage is full or blocked). The one saved before is kept.');
  return summary();
}
export function clearCollection() { cache = null; store(KEY, null); }
export const hasCollection = () => Object.keys(load()?.cards || {}).length > 0;
export function summary() {
  const c = load();
  if (!c) return null;
  const v = Object.values(c.cards);
  return { unique: v.length, total: v.reduce((a, n) => a + n, 0), at: c.at };
}
// How many copies you own (0 when there's no collection or you own none)
/** Set how many copies you own (0 removes the card) @param {string} name @param {number} n */
export function setOwned(name, n) {
  const k = key(name), v = Math.max(0, Math.min(MAX_COPIES, Math.floor(Number(n)) || 0));
  if (!k) return 0;
  if (!load()) cache = { at: Date.now(), cards: {} };
  if (v) /** @type {any} */ (cache).cards[k] = v; else delete /** @type {any} */ (cache).cards[k];
  save();
  return v;
}
/** Every card you own, by lower-case front-face name */
export const ownedNames = () => Object.keys(load()?.cards || {});

// ---------- favorites and tags (any card, owned or not): { name: { fav, tags } }
const marks = () => { const m = store(MARKS); return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; };
/** @param {string} name @returns {{ fav: boolean, tags: string[] }} */
export const marksOf = (name, all = marks()) => { const m = Object.hasOwn(all, key(name)) ? all[key(name)] : null; return { fav: !!m?.fav, tags: Array.isArray(m?.tags) ? m.tags.filter((/** @type {any} */ t) => typeof t === 'string') : [] }; };
export const allMarks = marks;
/** @param {string} text a comma-separated list @returns {string[]} */
export const readTags = text => [...new Map(String(text || '').split(',').map(t => t.replace(/[<>\x00-\x1f]/g, '').trim().slice(0, 30)).filter(Boolean).map(t => [t.toLowerCase(), t])).values()].slice(0, 12);
/** @param {string} name @param {{ fav?: boolean, tags?: string[] }} change */
export function setMarks(name, change) {
  const all = marks(), k = key(name), m = { ...marksOf(name, all), ...change };
  if (!k || k === '__proto__') return m;
  if (m.fav || m.tags.length) all[k] = { ...(m.fav ? { fav: true } : {}), ...(m.tags.length ? { tags: m.tags } : {}) }; else delete all[k];
  store(MARKS, all);
  return m;
}
export const allTags = () => [...new Set(Object.keys(marks()).flatMap(k => marksOf(k).tags))].sort((a, b) => a.localeCompare(b));
/** The collection as a list any site reads @param {(k: string) => string} [nameOf] */
export const exportCollection = (nameOf = k => k) => Object.entries(load()?.cards || {}).map(([k, n]) => `${n} ${nameOf(k)}`).sort((a, b) => a.slice(a.indexOf(' ')).localeCompare(b.slice(b.indexOf(' ')))).join('\n');

export const owned = name => load()?.cards[key(name)] || 0;
const basic = c => /\bbasic\b/i.test(c.typeLine || '') && /\bland\b/i.test(c.typeLine || '');

// What a deck needs that the collection doesn't have: [{ name, need, have }] (basic lands left out)
export function missingCards(deck) {
  if (!hasCollection()) return [];
  const need = new Map();
  for (const { card, qty } of [...(deck.commanders || []).map(card => ({ card, qty: 1 })), ...deck.cards, ...(deck.sideboard || [])]) {
    if (basic(card)) continue;
    const e = need.get(card.name) || { name: card.name, need: 0, have: owned(card.name) };
    e.need += qty;
    need.set(card.name, e);
  }
  return [...need.values()].filter(e => e.have < e.need).sort((a, b) => a.name.localeCompare(b.name));
}
