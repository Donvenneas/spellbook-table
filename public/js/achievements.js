// Achievements (Phase 9): goals in eight groups, each with a number to reach and how far you are. They are earned by
// playing, kept with the badges (progress.js, ct.badges) and only for show. Everything is worked out from saved data, so an
// achievement can always be checked again: verify() lists the ones the data no longer supports (cleared history, for one).
import { store } from './util.js';
import { totals } from './stats16.js';

export const GROUPS = [['play', 'Playing'], ['combat', 'Combat'], ['commander', 'Commander'], ['deck', 'Deck building'], ['combo', 'Combos'], ['multi', 'Multiplayer'], ['collection', 'Collection'], ['learn', 'Lessons and challenges']];
/** What achievements read. libDecks: decks in the library (kept as a count, since the library is read from disk) */
export function achievementData() {
  const t = totals(), col = store('ct.collection')?.cards || {}, marks = store('ct.cardMarks') || {};
  const owned = Object.values(col).filter(n => /** @type {any} */ (n) > 0);
  return { t, unique: owned.length, cards: owned.reduce((/** @type {number} */ a, n) => a + /** @type {number} */ (n), 0), tagged: Object.values(marks).filter(m => /** @type {any} */ (m)?.tags?.length).length, libDecks: +(store('ct.libCount') || 0) || 0,
    versions: Math.max(0, ...Object.values(store('ct.libVersions') || {}).map(v => (Array.isArray(v) ? v.length : 0))), lessons: Object.keys(store('ct.tutorial') || {}).length, story: Object.keys(store('ct.story') || {}).length, challenges: +(store('ct.challenges')?.completed || 0) || 0 };
}
/** @typedef {ReturnType<typeof achievementData>} Data */
const feat = (/** @type {string} */ k) => (/** @type {Data} */ d) => d.t.feats[k] || 0;
const wins = (/** @type {any} */ table) => Object.values(table).filter(r => /** @type {any} */ (r).wins > 0).length;
/** @type {{ id: string, group: string, name: string, text: string, need: number, have: (d: Data) => number }[]} */
export const ACHIEVEMENTS = [
  { id: 'a-first-win', group: 'play', name: 'Opening Victory', text: 'Win a game', need: 1, have: d => d.t.wins },
  { id: 'a-games-25', group: 'play', name: 'Regular', text: 'Play 25 games', need: 25, have: d => d.t.games },
  { id: 'a-games-100', group: 'play', name: 'Fixture at the Table', text: 'Play 100 games', need: 100, have: d => d.t.games },
  { id: 'a-streak-5', group: 'play', name: 'Hot Hand', text: 'Win 5 games in a row', need: 5, have: d => d.t.best.streak },
  { id: 'a-formats-5', group: 'play', name: 'All-Rounder', text: 'Win in 5 different formats', need: 5, have: d => wins(d.t.byFormat) },
  { id: 'a-hard', group: 'play', name: 'Sharp Company', text: 'Beat pilots at Expert or Competitive', need: 1, have: feat('hardWin') },
  { id: 'a-damage-40', group: 'combat', name: 'Heavy Hitter', text: 'Deal 40 damage in one game', need: 40, have: d => d.t.best.damage },
  { id: 'a-damage-1000', group: 'combat', name: 'A Thousand Cuts', text: 'Deal 1,000 damage in all your games', need: 1000, have: d => d.t.damage },
  { id: 'a-close', group: 'combat', name: 'By a Thread', text: 'Win with 5 life or less', need: 1, have: feat('closeCall') },
  { id: 'a-poison', group: 'combat', name: 'Slow Venom', text: 'Win a game where poison finished an opponent', need: 1, have: feat('poisonKill') },
  { id: 'a-cmd-kill', group: 'commander', name: 'Led from the Front', text: 'Win a game where commander damage finished an opponent', need: 1, have: feat('commanderKill') },
  { id: 'a-cmd-5', group: 'commander', name: 'Many Banners', text: 'Win with 5 different commanders', need: 5, have: d => wins(d.t.byCommander) },
  { id: 'a-cmd-20', group: 'commander', name: 'Loyal Company', text: 'Play 20 games with one commander', need: 20, have: d => Math.max(0, ...Object.values(d.t.byCommander).map(r => /** @type {any} */ (r).games)) },
  { id: 'a-deck-1', group: 'deck', name: 'First Draft', text: 'Save a deck to your library', need: 1, have: d => d.libDecks },
  { id: 'a-deck-10', group: 'deck', name: 'Full Shelf', text: 'Have 10 decks in your library', need: 10, have: d => d.libDecks },
  { id: 'a-deck-versions', group: 'deck', name: 'Always Tinkering', text: 'Save 5 newer versions of one deck', need: 5, have: d => d.versions },
  { id: 'a-colors', group: 'deck', name: 'Whole Spectrum', text: 'Win with every color', need: 5, have: d => wins(d.t.byColor) },
  { id: 'a-combo', group: 'combo', name: 'It All Lines Up', text: 'Win a game in which you completed a combo', need: 1, have: feat('comboWin') },
  { id: 'a-combo-10', group: 'combo', name: 'Clockmaker', text: 'Complete 10 combos', need: 10, have: d => d.t.combos },
  { id: 'a-pod', group: 'multi', name: 'Last One Standing', text: 'Win a game with four or more players', need: 1, have: feat('podWin') },
  { id: 'a-pod-10', group: 'multi', name: 'Table Captain', text: 'Win 10 games with four or more players', need: 10, have: feat('podWin') },
  { id: 'a-big', group: 'multi', name: 'Crowded Table', text: 'Win a game with five or more players', need: 1, have: feat('bigTableWin') },
  { id: 'a-online', group: 'multi', name: 'Good Company', text: 'Finish a game with a friend online', need: 1, have: feat('online') },
  { id: 'a-col-100', group: 'collection', name: 'Shoebox', text: 'Own 100 different cards', need: 100, have: d => d.unique },
  { id: 'a-col-1000', group: 'collection', name: 'Binder Shelf', text: 'Own 1,000 different cards', need: 1000, have: d => d.unique },
  { id: 'a-col-tag', group: 'collection', name: 'Well Sorted', text: 'Tag 10 cards in your collection', need: 10, have: d => d.tagged },
  { id: 'a-learn-all', group: 'learn', name: 'Graduate', text: 'Complete 13 lessons', need: 13, have: d => d.lessons },
  { id: 'a-story', group: 'learn', name: 'Lantern Bearer', text: 'Win 8 story chapters', need: 8, have: d => d.story },
  { id: 'a-chal-25', group: 'learn', name: 'Steady Hand', text: 'Complete 25 challenges', need: 25, have: d => d.challenges },
];
/** Every achievement with its progress @param {Data} [d] @param {Record<string, number>} [got] */
export const achievementList = (d = achievementData(), got = store('ct.badges') || {}) => ACHIEVEMENTS.map(a => { const n = Math.max(0, Math.min(a.need, Math.floor(a.have(d)))); return { ...a, n, met: n >= a.need, at: Number.isFinite(got[a.id]) ? got[a.id] : null }; });
/** Give the ones just reached; returns their names. An earned one is never taken away @returns {string[]} */
export function checkAchievements(d = achievementData(), now = Date.now()) {
  const got = store('ct.badges') || {}, fresh = achievementList(d, got).filter(a => a.met && !a.at);
  if (!fresh.length) return [];
  for (const a of fresh) got[a.id] = now;
  store('ct.badges', got);
  return fresh.map(a => a.name);
}
/** Earned ones today's data doesn't show any more (a cleared history, a deleted collection): kept, but can be pointed out */
export const verifyAchievements = (d = achievementData(), got = store('ct.badges') || {}) => achievementList(d, got).filter(a => a.at && !a.met).map(a => a.id);
