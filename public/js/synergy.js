// Synergy tags (FORGE-STUDY F21): what a card provides and what it wants, worked out from the game's own reading of its
// text (effects.js), so the draft AI and deck builders pick cards that work together. Our own tags:
//   counters  puts +1/+1 or other counters, or cares about them
//   tokens    creates tokens, or cares about them
//   graveyard fills the graveyard, or casts and returns cards from it
//   sacrifice sacrifices as a cost or an effect, or gains from things dying
//   lifegain  gains life, or cares about it
//   artifacts is or makes artifacts, or cares about them
//   spells    instants and sorceries, or cares about casting them
// A tag counts as "gives" or "wants"; two cards fit when one gives what the other wants or both share a theme.

const KINDS = {
  counters: ['counters', 'kindCounter28', 'proliferate', 'kwCounter', 'moveCounters'],
  tokens: ['token', 'treasure', 'clue', 'food', 'oppToken', 'copyToken', 'populate'],
  graveyard: ['mill', 'selfMill', 'reanimate', 'regrowth', 'discard', 'loot', 'surveil'],
  sacrifice: ['sacOwn', 'edict', 'sacrifice'],
  lifegain: ['gainLife', 'drain', 'lifelink'],
};

/** Every effect kind in a reading @param {any} x @param {Set<string>} [out] */
const kinds = (x, out = new Set(), seen = new Set()) => {
  if (!x || typeof x !== 'object' || seen.has(x)) return out;
  seen.add(x);
  if (Array.isArray(x)) { for (const v of x) kinds(v, out, seen); return out; }
  if (typeof x.k === 'string') out.add(x.k);
  for (const v of Object.values(x)) if (v && typeof v === 'object') kinds(v, out, seen);
  return out;
};

const CACHE = new WeakMap();
/** The synergy tags of a card (by its reading and its text) @param {any} c a card (with fx) */
export function tagsOf(c) {
  if (CACHE.has(c)) return CACHE.get(c);
  const fx = c.fx || {};
  const ks = kinds(fx);
  const text = String(c.text || '').toLowerCase();
  const tags = new Set();
  for (const [tag, list] of Object.entries(KINDS)) if (list.some(k => ks.has(k))) tags.add(tag);
  if (/\+1\/\+1 counter|proliferate/.test(text)) tags.add('counters');
  if (/\btokens?\b/.test(text)) tags.add('tokens');
  if (/from your graveyard|\bmill\b|flashback|escape|unearth|delve|in your graveyard/.test(text)) tags.add('graveyard');
  if (/\bsacrifice\b|whenever (?:a|another) creature (?:you control )?dies/.test(text) || fx.sacOutlet) tags.add('sacrifice');
  if (/gain(?:s)? \d+ life|gain life|lifelink|whenever you gain life/.test(text)) tags.add('lifegain');
  if (fx.type?.artifact || /\bartifacts?\b/.test(text)) tags.add('artifacts');
  if (fx.type?.instant || fx.type?.sorcery || /instant or sorcery|noncreature spell/.test(text)) tags.add('spells');
  CACHE.set(c, tags);
  return tags;
}

/** How well a card fits cards already chosen: shared tags, counted once each, with diminishing weight (0 to ~1.5)
 * @param {any} c @param {any[]} picks */
export function synergyBonus(c, picks) {
  if (!picks.length) return 0;
  const mine = tagsOf(c);
  if (!mine.size) return 0;
  const counts = new Map();
  for (const p of picks) for (const t of tagsOf(p)) counts.set(t, (counts.get(t) || 0) + 1);
  let s = 0;
  for (const t of mine) s += Math.min(0.5, 0.1 * (counts.get(t) || 0));
  return Math.min(1.5, s);
}
