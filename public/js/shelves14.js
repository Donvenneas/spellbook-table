// Deck shelves (Round 12, fourth study, MANAFOLD-STUDY section Y, items 2331 to 2342): the Explore tab as shelves of
// deck tiles (built-in lists, official precons newest first, cEDH lists, decks you kept, most played here), each tile
// with its bracket, Game Changers, a budget word and the games it played here. Pure; our own design and words. Prices
// are Scryfall's estimate asked in the moment and never kept.

/** (item 2333) a budget word for a whole deck's estimated price */
export function budgetWord(price) {
  if (price == null) return '';
  return price < 100 ? 'Shoestring' : price < 300 ? 'Budget' : price < 800 ? 'Mid' : price < 2000 ? 'Collector' : 'Big spender';
}

/**
 * (items 2334, 2338) games and wins per deck name from the game history (your seat only)
 * @param {any[]} history @returns {Map<string, { games: number, wins: number, last: number }>}
 */
export function playsByDeck(history) {
  const m = new Map();
  for (const h of history || []) {
    const me = h?.seats?.find(s => s.you);
    if (!me?.deck) continue;
    const d = m.get(me.deck) || { games: 0, wins: 0, last: 0 };
    d.games++; if (me.place === 1) d.wins++; d.last = Math.max(d.last, h.at || 0);
    m.set(me.deck, d);
  }
  return m;
}
/** (item 2334) the most played decks here, with wins */
export const mostPlayed = (history, n = 12) => [...playsByDeck(history)].sort((a, b) => b[1].games - a[1].games || b[1].wins - a[1].wins).slice(0, n).map(([deck, d]) => ({ deck, ...d }));

/**
 * (items 2335, 2336) precons newest first, "new" for the last 60 days, crossovers (Universes Beyond) marked.
 * @param {{ name: string, file: string, set?: string, released?: string, ub?: boolean }[]} list @param {Date} [now]
 */
export function preconShelf(list, now = new Date()) {
  return [...list].sort((a, b) => String(b.released || '').localeCompare(String(a.released || '')))
    .map(d => ({ ...d, fresh: !!d.released && (now.getTime() - new Date(d.released).getTime()) / 864e5 <= 60, ub: !!d.ub }));
}
/** (item 2336) a crossover precon, from its set's name or type (Universes Beyond sets are named after their world) */
export const UB_WORDS = /\b(warhammer|lord of the rings|lotr|doctor who|fallout|assassin'?s creed|final fantasy|marvel|spider-?man|star trek|avatar|transformers|jurassic|walking dead|street fighter|stranger things|tales of middle-earth)\b/i;
export const preconIsUB = d => UB_WORDS.test(`${d.name} ${d.setName || ''}`);

/** (item 2339) initials for who built a kept deck ("from Sam's link" → SA) */
export const builderInitials = from => { const m = String(from || '').match(/^from ([^'’]+)['’]s/i); if (!m) return ''; const w = m[1].trim().split(/\s+/); return (w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase(); };

/** (item 2340) a shelf's full list filtered by words, bracket and budget word */
export function filterShelf(items, { q = '', bracket = null, budget = '' } = {}) {
  const words = String(q).toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter(x => (!bracket || x.bracket === bracket) && (!budget || x.budgetWord === budget) && words.every(w => `${x.name} ${x.commander || ''} ${x.note || ''}`.toLowerCase().includes(w)));
}

/** (item 2341) "Surprise me": one tile of a shelf, from a seed (Math.random by default; nothing about a game) */
export const surprise = (items, r = Math.random) => (items.length ? items[Math.floor(r() * items.length)] : null);
