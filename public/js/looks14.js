// Things earned by playing (Round 12, fourth study, MANAFOLD-STUDY section Z, items 2343 to 2354): sleeves (card
// backs for one deck), sigils beside your name, playmats, a second card that wears a deck's finish, the rank-up moment,
// unlock progress, season marks and the event weekend's mastery bonus. All drawn here (CSS and SVG), all ours, never
// sold: nothing has a price and nothing can be bought. Looks only: no game reads any of this, so replays never change.

const svg = body => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${body}</svg>`)}`;

/** (item 2343) sleeves: card backs unlocked by your level (they join cosmetics.js BACKS with a { level } unlock) */
export const SLEEVES = [
  { id: 'sl-linen', name: 'Linen sleeve', unlock: { level: 3 }, css: 'repeating-linear-gradient(0deg, #d9cfb8 0 2px, #c9bea4 2px 4px), repeating-linear-gradient(90deg, #d9cfb8 0 2px, #c4b89c 2px 4px)' },
  { id: 'sl-ink', name: 'Ink wash sleeve', unlock: { level: 6 }, css: 'radial-gradient(ellipse at 30% 20%, #3c4a66 0 30%, transparent 31%), radial-gradient(ellipse at 70% 80%, #26304a 0 35%, transparent 36%), #141a2a' },
  { id: 'sl-verdant', name: 'Verdant sleeve', unlock: { level: 9 }, css: 'repeating-radial-gradient(circle at 50% 50%, #234d2a 0 6px, #2f6a38 6px 9px), #234d2a' },
  { id: 'sl-dusk', name: 'Dusk sleeve', unlock: { level: 12 }, css: 'linear-gradient(160deg, #3a1e4f 0%, #8a3d5a 55%, #e8945a 100%)' },
  { id: 'sl-frost', name: 'Frost sleeve', unlock: { level: 16 }, css: 'repeating-linear-gradient(60deg, #cfe6f5 0 2px, transparent 2px 10px), repeating-linear-gradient(-60deg, #cfe6f5 0 2px, transparent 2px 10px), #6f97b8' },
  { id: 'sl-obsidian', name: 'Obsidian sleeve', unlock: { level: 22 }, css: 'conic-gradient(from 30deg, #121212, #3a3a46, #121212, #2a2a33, #121212)' },
  { id: 'sl-champion', name: 'Champion sleeve', unlock: { deckRank: 'Champion' }, css: 'radial-gradient(circle at 50% 50%, #ffe08a 0 10%, #b8862b 11% 14%, transparent 15%), repeating-linear-gradient(45deg, #5a1218 0 6px, #7a1c24 6px 12px)' },
];

/** (item 2345) sigils beside your name, earned at levels 5, 10, 20 and 40 */
export const SIGILS = [
  { id: 'none', name: 'None', level: 0, svg: '' },
  { id: 'spark', name: 'Spark', level: 5, svg: svg('<path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" fill="#ffd36b"/>') },
  { id: 'leaf', name: 'Sprout', level: 10, svg: svg('<path d="M4 20C4 9 11 4 20 4c0 9-6 16-16 16z" fill="#7ad67a"/><path d="M4 20L15 9" stroke="#1f5a24" stroke-width="1.5"/>') },
  { id: 'tower', name: 'Keep', level: 20, svg: svg('<path d="M6 21V8h2V5h2v3h4V5h2v3h2v13z" fill="#d8d2c4"/><rect x="10.5" y="15" width="3" height="6" fill="#4a463e"/>') },
  { id: 'crown', name: 'Crown', level: 40, svg: svg('<path d="M3 18l-1-10 6 5 4-8 4 8 6-5-1 10z" fill="#ffe08a" stroke="#9a6a10"/>') },
];
export const sigilsFor = level => SIGILS.filter(s => level >= s.level);
export const sigilById = id => SIGILS.find(s => s.id === id) || SIGILS[0];
/** the sigil to show: the chosen one if earned, none otherwise */
export const sigilShown = (id, level) => (sigilById(id).level <= level ? sigilById(id) : SIGILS[0]);

/** (item 2347) playmats: patterns behind your board, earned by level, or the commander's own art */
export const PLAYMATS = [
  { id: 'none', name: 'The table', level: 0, css: '' },
  { id: 'art', name: 'Your commander\'s art', level: 0, css: 'art' },
  { id: 'felt', name: 'Green felt', level: 2, css: 'radial-gradient(ellipse at 50% 40%, #2f5f3a, #17331f)' },
  { id: 'map', name: 'Old map', level: 7, css: 'repeating-linear-gradient(0deg, rgba(90,60,20,.18) 0 1px, transparent 1px 28px), repeating-linear-gradient(90deg, rgba(90,60,20,.18) 0 1px, transparent 1px 28px), linear-gradient(#d8c59c, #b89d6a)' },
  { id: 'night', name: 'Night sky', level: 14, css: 'radial-gradient(circle at 20% 30%, #fff 0 1px, transparent 2px), radial-gradient(circle at 75% 60%, #fff 0 1px, transparent 2px), radial-gradient(circle at 45% 80%, #cfe 0 1px, transparent 2px), linear-gradient(#0b1230, #1b2350)' },
  { id: 'circle', name: 'Summoning circle', level: 25, css: 'radial-gradient(circle at 50% 50%, transparent 0 30%, rgba(255,211,107,.35) 30.5% 31%, transparent 31.5% 40%, rgba(255,211,107,.25) 40.5% 41%, transparent 41.5%), #1a1420' },
];
export const playmatById = id => PLAYMATS.find(p => p.id === id) || PLAYMATS[0];

/** (item 2348) a deck's rank before and after a game, or null when it didn't change */
export function rankUp(before, after, rankName) {
  if (after <= before) return null;
  const a = rankName(before), b = rankName(after);
  return a === b ? { level: after, rank: b, newRank: false } : { level: after, rank: b, newRank: true, from: a };
}

/**
 * (item 2349) How far you are toward a locked look: { have, need, text }. ctx: { level, maxMastery, games, bestRank }
 * @param {{ unlock?: any }} item @param {any} ctx
 */
export function unlockProgress(item, ctx) {
  const u = item.unlock || {};
  if (u.level) return { have: Math.min(ctx.level || 1, u.level), need: u.level, text: `Level ${ctx.level || 1} of ${u.level}` };
  if (u.games) return { have: Math.min(ctx.games || 0, u.games), need: u.games, text: `${ctx.games || 0} of ${u.games} games` };
  if (u.mastery) return { have: Math.min(ctx.maxMastery || 0, u.mastery), need: u.mastery, text: `Best deck level ${ctx.maxMastery || 0} of ${u.mastery}` };
  if (u.deckRank) return { have: ctx.bestRank === u.deckRank ? 1 : 0, need: 1, text: `A deck at the ${u.deckRank} rank` };
  return { have: 0, need: 1, text: '' };
}

/** (item 2353) season marks: one for each ranked season you finished with games in it (progress.js ladder().past) */
export function seasonMarks(past) {
  return (past || []).filter(s => Object.values(s.formats || {}).some(f => f.games > 0)).map(s => ({ season: s.season, best: Object.values(s.formats).sort((a, b) => b.peak - a.peak)[0]?.rank || '' }));
}

/**
 * (item 2352) The event weekend's bonus: games with its theme count double toward a deck's rank (a separate count, so
 * deck learning and the AI are untouched). Returns the bonus games to add. @param {string} eventKind @param {any} r a game result
 */
export function eventBonus(eventKind, r) {
  if (!eventKind) return 0;
  if (eventKind === 'draftWin' && r.draft) return 1;
  if (eventKind === 'bracket2Win' && r.bracket === 2) return 1;
  if (eventKind === 'quick' && r.rounds <= 7) return 1;
  return 0;
}
