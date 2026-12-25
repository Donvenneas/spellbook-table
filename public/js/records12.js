// Your own records and earned finishes (Round 12, MANAFOLD-STUDY items 2169, 2201, 2202). Boards made from the game
// history kept on this PC (no accounts, nothing online): your decks by wins, your best win streak, the commanders
// you play most, your quickest wins. And holo finishes for a deck's commander, earned by playing that deck (its
// mastery level, learn.js): no shop, no currency. Names and look are our own.

/** Finishes, unlocked by a deck's mastery level */
export const FINISHES = [
  { id: 'rime', name: 'Rime', level: 3, blurb: 'A cold silver sheen that drifts across the card.' },
  { id: 'spectrum', name: 'Spectrum', level: 5, blurb: 'Rainbow light that follows the card as it moves.' },
  { id: 'ember', name: 'Ember', level: 8, blurb: 'A slow gold glow, like metal fresh from the forge.' },
];
/** The finishes a deck has earned, from its mastery level. @param {number} level */
export const earnedFinishes = level => FINISHES.filter(f => level >= f.level);
/** (item 2202) the deck's rank name from its mastery level */
export function deckRank(level) {
  return level >= 15 ? 'Legend' : level >= 10 ? 'Champion' : level >= 8 ? 'Veteran' : level >= 5 ? 'Seasoned' : level >= 3 ? 'Proven' : 'New';
}
/** The finish to show for a deck: the chosen one if it's earned, else none. */
export function finishFor(choice, level) {
  return earnedFinishes(level).find(f => f.id === choice)?.id || null;
}

/**
 * (item 2201) Local boards from the history list (ct.history entries: { at, rounds, winner, seats: [{ name, deck, place,
 * you, friend }] }), for the games you played.
 */
export function boards(history) {
  const mine = (history || []).filter(h => h?.seats?.some(s => s.you));
  const decks = new Map();
  for (const h of mine) {
    const me = h.seats.find(s => s.you);
    const d = decks.get(me.deck) || { deck: me.deck, games: 0, wins: 0, fastest: null };
    d.games++;
    if (me.place === 1) { d.wins++; if (h.rounds && (d.fastest == null || h.rounds < d.fastest)) d.fastest = h.rounds; }
    decks.set(me.deck, d);
  }
  // best streak of wins in a row (oldest first)
  let streak = 0, best = 0;
  for (const h of [...mine].reverse()) { const won = h.seats.find(s => s.you)?.place === 1; streak = won ? streak + 1 : 0; best = Math.max(best, streak); }
  const list = [...decks.values()];
  return {
    games: mine.length,
    wins: list.reduce((a, d) => a + d.wins, 0),
    bestStreak: best,
    byWins: [...list].sort((a, b) => b.wins - a.wins || a.games - b.games).slice(0, 5),
    byRate: list.filter(d => d.games >= 3).map(d => ({ ...d, rate: d.wins / d.games })).sort((a, b) => b.rate - a.rate || b.games - a.games).slice(0, 5),
    mostPlayed: [...list].sort((a, b) => b.games - a.games).slice(0, 5),
    fastest: list.filter(d => d.fastest != null).sort((a, b) => a.fastest - b.fastest).slice(0, 5),
  };
}
