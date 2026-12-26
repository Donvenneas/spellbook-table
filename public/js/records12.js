// Your own records and earned finishes (Round 12, MANAFOLD-STUDY items 2169, 2201, 2202). Boards made from the game
// history kept on this PC (no accounts, nothing online): your decks by wins, your best win streak, the commanders
// you play most, your quickest wins. And holo finishes for a deck's commander, earned by playing that deck (its
// mastery level, learn.js): no shop, no currency. Names and look are our own.

import { gamePoints } from './stats16.js';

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

// ---------- Round 12, third study (MANAFOLD-STUDY items 2270, 2276 to 2285)
/**
 * (items 2270, 2277, 2278, 2280) A board of one kind: 'games' (every game you played), 'draft' (games with a deck you
 * drafted in Commander Draft). Every deck you played, best first, with its commander; the caller shows the top ten and
 * 11 to 100 apart. @param {any[]} history @param {string} kind
 */
export function board(history, kind = 'games') {
  const mine = (history || []).filter(h => h?.seats?.some(s => s.you && (kind !== 'draft' || s.draft)));
  const decks = new Map();
  for (const h of mine) {
    const me = h.seats.find(s => s.you);
    const d = decks.get(me.deck) || { deck: me.deck, cmd: me.cmd || '', art: me.art || '', games: 0, wins: 0, fastest: null };
    d.games++;
    if (me.cmd && !d.cmd) { d.cmd = me.cmd; d.art = me.art || ''; }
    if (me.place === 1) { d.wins++; if (h.rounds && (d.fastest == null || h.rounds < d.fastest)) d.fastest = h.rounds; }
    decks.set(me.deck, d);
  }
  const all = [...decks.values()].sort((a, b) => b.wins - a.wins || a.games - b.games || String(a.deck).localeCompare(String(b.deck))).slice(0, 100);
  return { games: mine.length, wins: all.reduce((a, d) => a + d.wins, 0), top: all.slice(0, 10), rest: all.slice(10), all };
}
/** (item 2281) the number one line of your board, for the start screen ("your champion"), or null */
export function numberOne(history) { return board(history).top.find(d => d.wins > 0) || null; }

/**
 * (item 2276) Your level from playing: points for games played and won (more for wins with a drafted deck), on a
 * gently rising curve. No currency: points can't be spent. @param {any[]} history @param {number} [puzzles] puzzles solved
 */
export function playerLevel(history, puzzles = 0, old = /** @type {any} */ (null)) {
  // (Phase 9: games older than the history list still count: a level never falls because the list is full)
  let pts = +old?.points || 0;
  for (const h of history || []) {
    const me = h?.seats?.find(s => s.you);
    if (!me) continue;
    pts += gamePoints(me);
  }
  pts += puzzles * 15;
  // level n needs 50 * n * (n - 1) / 2 points: 0, 50, 150, 300, 500…
  let level = 1;
  while (pts >= 25 * level * (level + 1)) level++;
  const from = 25 * (level - 1) * level, to = 25 * level * (level + 1);
  return { level, points: pts, into: pts - from, need: to - from, share: (pts - from) / (to - from) };
}

/**
 * (items 2284, 2285) Event weekends without currency: from the calendar alone (Friday to Sunday), alternating
 * themes by week; they only add a challenge. Returns the current or next event with a countdown.
 * @param {Date} [now]
 */
export const EVENTS = [
  { id: 'draftwknd', name: 'Draft weekend', text: 'Win a game with a deck you drafted in Commander Draft.', kind: 'draftWin' },
  { id: 'b2wknd', name: 'Bracket 2 weekend', text: 'Win a game at a bracket 2 table.', kind: 'bracket2Win' },
  { id: 'quickwknd', name: 'Quick-play weekend', text: 'Win a game by round 7.', kind: 'quick' },
];
export function eventNow(now = new Date()) {
  const day = now.getDay(); // 0 Sunday … 6 Saturday
  // this weekend's Friday (the one now running, or the next)
  const fri = day === 5 || day === 6 || day === 0 ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((day + 2) % 7)) : new Date(now.getFullYear(), now.getMonth(), now.getDate() + (5 - day));
  const end = new Date(fri.getFullYear(), fri.getMonth(), fri.getDate() + 3);
  const week = Math.floor((fri.getTime() / 86400000 + 4) / 7);
  const ev = EVENTS[((week % EVENTS.length) + EVENTS.length) % EVENTS.length];
  const live = now >= fri && now < end;
  return { ...ev, live, starts: fri, ends: end, countdown: countdown(live ? end : fri, now, live) };
}
/** (item 2285) "Starts in 22 h" / "Ends in 3 h 10 min" */
export function countdown(at, now = new Date(), live = false) {
  const ms = Math.max(0, at.getTime() - now.getTime());
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
  const t = h >= 48 ? `${Math.round(h / 24)} days` : h ? `${h} h${m && h < 10 ? ` ${m} min` : ''}` : `${m} min`;
  return `${live ? 'Ends' : 'Starts'} in ${t}`;
}
