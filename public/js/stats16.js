// Statistics and match history (Phase 9). Every finished game you played or watched is one entry in ct.history, newest
// first. The last 500 are kept whole; an older one is added to the running totals in ct.statsOld before it leaves the
// list, so statistics cover every game and never shrink. No page, no engine: plain data in, plain data out.
import { store } from './util.js';
import { baseKey } from './formats.js';

export const HISTORY = 'ct.history', OLD = 'ct.statsOld', HIST_MAX = 500;
const num = (/** @type {any} */ v) => (Number.isFinite(+v) && +v > 0 ? +v : 0);
const str = (/** @type {any} */ v, n = 120) => (typeof v === 'string' ? v.slice(0, n) : '');

/** Is this a readable entry? @param {any} h */
export const goodEntry = h => !!h && typeof h === 'object' && !Array.isArray(h) && Number.isFinite(h.at) && Array.isArray(h.seats) && h.seats.length > 0 && h.seats.every((/** @type {any} */ s) => s && typeof s === 'object');
/** Entries that can be used, in order @returns {any[]} */
export const history = () => { const l = store(HISTORY); return Array.isArray(l) ? l.filter(goodEntry) : []; };

/** What happened to you in a game: null when you only watched @param {any} h */
export function yourGame(h) {
  const i = h.seats.findIndex((/** @type {any} */ s) => s.you);
  if (i < 0) return null;
  const me = h.seats[i];
  const won = typeof me.won === 'boolean' ? me.won : h.winner === i || me.place === 1;
  return { i, me, won, draw: !won && (h.winner == null) && !h.seats.some((/** @type {any} */ s) => s.won) };
}

/** @returns {any} */
export const emptyTotals = () => ({ v: 1, games: 0, watched: 0, wins: 0, losses: 0, draws: 0, points: 0, rounds: 0, spells: 0, damage: 0, combos: 0, online: 0, secs: 0, timed: 0, first: null, last: null, byFormat: {}, byDeck: {}, byCommander: {}, byLevel: {}, byColor: {}, bySeats: {}, cards: {}, feats: {}, best: { damage: 0, spells: 0, fastest: null, streak: 0, longest: 0 }, run: 0 });
const row = (/** @type {any} */ t, /** @type {string} */ k, /** @type {any} */ g) => { if (!k || k === '__proto__') return; const r = Object.hasOwn(t, k) ? t[k] : (t[k] = { games: 0, wins: 0, draws: 0, rounds: 0 }); r.games++; if (g.won) r.wins++; if (g.draw) r.draws++; r.rounds += g.rounds; r.last = Math.max(r.last || 0, g.at); };

/** Level points for one game you played @param {any} me your seat */
export const gamePoints = me => 10 + (me.place === 1 ? 25 : me.place === 2 ? 8 : 0) + (me.draft && me.place === 1 ? 10 : 0);
/** Things you did in one game that achievements look for @param {any} h @param {any} y */
export function featsOf(h, y) {
  const out = [], others = h.seats.filter((/** @type {any} */ _, /** @type {number} */ i) => i !== y.i);
  if (!y.won) return h.online ? ['online'] : [];
  if (h.online) out.push('online', 'onlineWin');
  if (others.some((/** @type {any} */ s) => /combat damage from/.test(s.lost || ''))) out.push('commanderKill');
  if (others.some((/** @type {any} */ s) => /poison/.test(s.lost || ''))) out.push('poisonKill');
  if (others.some((/** @type {any} */ s) => /library|draw/.test(s.lost || ''))) out.push('millKill');
  if (num(y.me.combos)) out.push('comboWin');
  if (num(y.me.life) > 0 && y.me.life <= 5) out.push('closeCall');
  if (h.seats.length >= 4) out.push('podWin');
  if (h.seats.length >= 5) out.push('bigTableWin');
  if (['expert', 'competitive'].includes(h.level)) out.push('hardWin');
  if (y.me.draft) out.push('draftWin');
  return out;
}

/** Add one game to the totals (games must be added oldest first, for the streaks) @param {any} t @param {any} h */
export function addGame(t, h) {
  const y = yourGame(h), rounds = num(h.rounds);
  t.first = t.first == null ? h.at : Math.min(t.first, h.at); t.last = Math.max(t.last || 0, h.at);
  if (!y) { t.watched++; return t; }
  const g = { won: y.won, draw: y.draw, rounds, at: h.at }, me = y.me;
  t.games++; if (g.won) t.wins++; else if (g.draw) t.draws++; else t.losses++;
  t.points += gamePoints(me); t.rounds += rounds; t.spells += num(me.spells); t.damage += num(me.dealt); t.combos += num(me.combos);
  if (h.online) t.online++;
  if (num(h.secs)) { t.secs += num(h.secs); t.timed++; }
  row(t.byFormat, h.format ? baseKey(str(h.format, 12000)) : 'unknown', g);
  row(t.byDeck, str(me.deck) || 'Unnamed deck', g);
  if (me.cmd) row(t.byCommander, str(me.cmd), g);
  if (h.level) row(t.byLevel, str(h.level, 20), g);
  row(t.bySeats, String(h.seats.length), g);
  for (const c of str(me.colors, 5)) row(t.byColor, c, g);
  for (const c of Array.isArray(me.cards) ? new Set(me.cards.slice(0, 150)) : []) row(t.cards, str(c), g);
  for (const f of featsOf(h, y)) t.feats[f] = (t.feats[f] || 0) + 1;
  t.best.damage = Math.max(t.best.damage, num(me.dealt)); t.best.spells = Math.max(t.best.spells, num(me.spells)); t.best.longest = Math.max(t.best.longest, rounds);
  if (g.won && rounds) t.best.fastest = t.best.fastest == null ? rounds : Math.min(t.best.fastest, rounds);
  t.run = g.won ? t.run + 1 : 0;
  t.best.streak = Math.max(t.best.streak, t.run);
  return t;
}
/** Saved totals that can be trusted, or fresh ones @param {any} o */
export function cleanTotals(o) {
  const t = emptyTotals();
  if (!o || typeof o !== 'object' || o.v !== 1) return t;
  for (const k of Object.keys(t)) {
    if (k === 'v') continue;
    const a = /** @type {any} */ (t)[k], b = o[k];
    if (typeof a === 'number') /** @type {any} */ (t)[k] = num(b);
    else if (k === 'first' || k === 'last') /** @type {any} */ (t)[k] = Number.isFinite(b) ? b : null;
    else if (k === 'best') { for (const x of Object.keys(t.best)) t.best[x] = Number.isFinite(b?.[x]) ? b[x] : t.best[x]; }
    else if (k === 'feats') { for (const [x, n] of Object.entries(b || {})) if (num(n)) t.feats[x] = num(n); }
    else if (b && typeof b === 'object') for (const [x, r] of Object.entries(b)) if (r && num(/** @type {any} */ (r).games)) { const q = /** @type {any} */ (r); a[x] = { games: num(q.games), wins: Math.min(num(q.wins), num(q.games)), draws: num(q.draws), rounds: num(q.rounds), last: num(q.last) }; }
  }
  t.games = t.wins + t.losses + t.draws;
  return t;
}
/** Every game: the older totals plus the list @param {any[]} [list] @param {any} [old] */
export function totals(list = history(), old = store(OLD)) {
  const t = cleanTotals(old);
  for (let i = list.length - 1; i >= 0; i--) addGame(t, list[i]);
  return t;
}
/** Save one finished game; games past the limit go into the older totals first @param {any} entry @param {number} [max] */
export function recordHistory(entry, max = HIST_MAX) {
  const list = history();
  // (the same game reported twice, by a page that was restored for example, is kept once)
  if (entry.id && list.some(h => h.id === entry.id)) return false;
  list.unshift(entry);
  if (list.length > max) {
    const old = cleanTotals(store(OLD));
    for (let i = list.length - 1; i >= max; i--) addGame(old, list[i]);
    // (totals first: if the second write failed, the list still has the game, and trimming is tried again next time)
    if (store(OLD, { ...old, upTo: list[max].at }) === false) return store(HISTORY, list) !== false;
    list.length = max;
  }
  return store(HISTORY, list) !== false;
}
export function clearHistory() { store(HISTORY, []); store(OLD, null); }

/** The history entry of a finished game @param {any} g @param {any} setup @param {{ secs?: number, now?: number }} [extra] */
export function gameEntry(g, setup, { secs = 0, now = Date.now() } = {}) {
  return {
    at: now, id: `${setup.seed}-${setup.startedAt || now}`, rounds: g.round, reason: g.winReason || '', winner: g.winner?.idx ?? null, online: setup.remote.length > 0,
    format: setup.format || 'commander', level: setup.strength || '', ...(secs > 0 ? { secs: Math.round(secs) } : {}),
    seats: g.players.map((/** @type {any} */ p, /** @type {number} */ i) => {
      const you = setup.humans.includes(i), cs = p.commanders || [];
      const colors = [...new Set(cs.length ? cs.flatMap((/** @type {any} */ c) => c.colorIdentity || []) : (setup.seats[i].deck?.cards || []).filter((/** @type {any} */ x) => !/\bland\b/i.test(x.card.typeLine || '')).flatMap((/** @type {any} */ x) => x.card.colors || []))];
      return {
        name: p.name, deck: p.deckName, cmd: cs.map((/** @type {any} */ c) => c.name).join(' + '), art: cs[0]?.art || '', draft: (setup.draft12 || []).includes(i), style: setup.seats[i].style,
        place: p.place || (g.winner === p ? 1 : null), won: g.winner === p || !!g.winners?.includes(p), you, friend: setup.remote.includes(i), bracket: setup.seats[i].bracket,
        spells: p.stats.spells, dealt: p.stats.damage, taken: p.stats.taken || 0, combos: p.stats.combos || 0, life: p.life, lost: p.lossReason || '',
        ...(you ? { colors: ['W', 'U', 'B', 'R', 'G'].filter(c => colors.includes(c)).join(''), cards: [...new Set(p.castNames || [])].slice(0, 150) } : {}),
      };
    }),
  };
}
/** Rows of one table, most played first @param {any} table @param {number} [n] */
export const topRows = (table, n = 10) => Object.entries(table).map(([key, r]) => ({ key, .../** @type {any} */ (r), rate: r.games ? r.wins / r.games : 0 })).sort((a, b) => b.games - a.games || b.wins - a.wins || a.key.localeCompare(b.key)).slice(0, n);
/** The cards you win with: played in at least `min` games @param {any} t @param {number} [min] */
export const favoriteCards = (t, min = 3, n = 10) => Object.entries(t.cards).filter(([, r]) => /** @type {any} */ (r).games >= min).map(([key, r]) => ({ key, .../** @type {any} */ (r), rate: /** @type {any} */ (r).wins / /** @type {any} */ (r).games })).sort((a, b) => b.rate - a.rate || b.games - a.games || a.key.localeCompare(b.key)).slice(0, n);
