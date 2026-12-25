// Tables and the lobby (Round 12, third study, MANAFOLD-STUDY sections P and Q, items 2244 to 2266): a table as a
// card (name, bracket with Low / Mid / High, seats taken or the turn, each seat's player, commander and status, table
// rules, budget, bot seats, chat), the list of tables you know (your own, and ones whose links you were sent), grouped
// by bracket, filtered and paged, and the check for a newer version that lets a game in progress finish first.
// There is no shared server: every table runs on its host's PC, so a table you didn't host is known from its link
// (the card travels in the link after #, which never reaches a server). Pure functions; our own design and wording.
import { subLevel, ROMAN, BRACKET_NAMES } from './deckread13.js';

/** (item 2251) a table name, cleaned like chat: no control characters, at most 40 characters */
export const cleanTableName = s => String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
/** (item 2255) a player's initials for a seat with no avatar */
export function initials(name) {
  const w = String(name || '?').replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).filter(Boolean);
  if (!w.length) return '?';
  return (w.length === 1 ? w[0].slice(0, 2) : w[0][0] + w[1][0]).toUpperCase();
}
/**
 * (item 2249) A seat's status in words: "Open seat", "Choosing a commander", "Ready", "Here from the beginning",
 * "Down to 0 life", "Conceded", "AI · drop in".
 * @param {{ who?: string, deck?: boolean | null, lost?: boolean, lossReason?: string, conceded?: boolean, joinedAt?: number | null, started?: boolean }} s
 */
export function seatStatus(s) {
  if (s.lost) return s.conceded ? 'Conceded' : /life/i.test(s.lossReason || '') || !s.lossReason ? 'Down to 0 life' : `Out: ${String(s.lossReason).slice(0, 40)}`;
  if (s.who === 'open') return 'Open seat';
  if (s.who === 'AI') return s.started ? 'AI · drop in' : 'AI';
  // (a seat known only from a link: whether it has a deck isn't known)
  if (!s.started) return s.deck ? 'Ready' : s.deck === false ? 'Choosing a commander' : 'Seated';
  return s.joinedAt ? 'Joined during the game' : 'Here from the beginning';
}

/**
 * (items 2244, 2245, 2250, 2256, 2257, 2260, 2262) A table as a card.
 * t: { name, host, bracket, power, rules: [labels], budget, strict, chat: 'text' | 'voice', voice (a link), turn, started,
 * seats: [{ name, color, who: 'host' | 'friend' | 'AI' | 'open', commander, deck, lost, conceded, lossReason, joinedAt }] }
 */
export function tableCard(t) {
  const seats = t.seats || [];
  const people = seats.filter(s => s.who === 'host' || s.who === 'friend').length;
  const bots = seats.filter(s => s.who === 'AI' && !s.lost).length;
  const bracket = t.bracket || null;
  return {
    name: cleanTableName(t.name) || (cleanTableName(t.host) ? `${cleanTableName(t.host)}'s table` : 'A Spellbook table'),
    bracket, sub: bracket && t.power != null ? subLevel(t.power, bracket) : '',
    label: bracket ? `Bracket ${bracket}${t.power != null ? ` ${subLevel(t.power, bracket)}` : ''}` : 'Any bracket',
    taken: `${people}/${seats.length}`,
    status: t.drafting ? 'Drafting' : t.started ? (t.over ? 'Finished' : `Turn ${t.turn || 1}`) : 'open',
    drafting: !!t.drafting,
    full: seats.length > 0 && !seats.some(s => s.who === 'open' || (s.who === 'AI' && t.started && !s.lost)),
    rules: t.rules?.length ? t.rules : ['Anything goes'],
    welcome: cleanTableName(t.welcome || '').length ? String(t.welcome).replace(/[\u0000-\u001f\u007f<>]/g, ' ').slice(0, 120) : '',
    mismatch: !t.strict,
    budget: t.budget || '',
    chat: t.chat === 'voice' ? 'Voice elsewhere' : 'Text',
    voice: t.chat === 'voice' && /^https:\/\/[^\s"'<>]{4,200}$/.test(t.voice || '') ? t.voice : '',
    bots, botLine: bots ? `${t.started ? 'Drop in · ' : ''}${bots} bot seat${bots === 1 ? '' : 's'}` : '',
    seats: seats.map((s, i) => ({ level: Number.isInteger(s.level) ? s.level : null, seat: i, name: s.name || (s.who === 'open' ? 'Open seat' : `Seat ${i + 1}`), initials: initials(s.name), color: s.color || '', host: s.who === 'host', ai: s.who === 'AI', commander: s.commander || '', status: seatStatus({ ...s, started: !!t.started }) })),
    turnOrder: Array.isArray(t.order) && t.order.length ? t.order : null,
  };
}

/** (item 2246) tables grouped under their bracket, highest first, with counts ("Bracket IV · Optimized · 2 tables") */
export function groupByBracket(cards) {
  const groups = new Map();
  for (const c of cards) { const k = c.bracket || 0; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(c); }
  return [...groups].sort((a, b) => b[0] - a[0]).map(([b, list]) => ({ bracket: b, title: b ? `Bracket ${ROMAN[b]}` : 'Any bracket', name: b ? BRACKET_NAMES[b] : '', count: list.length, text: `${list.length} table${list.length === 1 ? '' : 's'}`, cards: list }));
}

/**
 * (item 2247) Filters: bracket, budget, disliked plays (a table must keep these off), chat kind, and which tables to
 * show (all, mismatched welcome, in progress, full).
 * @param {any[]} cards @param {{ bracket?: number | null, budget?: string, avoid?: string[], chat?: string, show?: string }} f
 */
export function filterTables(cards, f = {}) {
  return cards.filter(c => {
    if (f.bracket && c.bracket !== f.bracket) return false;
    if (f.budget && c.budget && c.budget !== f.budget) return false;
    if (f.avoid?.length && !f.avoid.every(a => c.rules.some(r => r.toLowerCase() === a.toLowerCase()))) return false;
    if (f.chat && f.chat !== 'any' && (f.chat === 'voice') !== (c.chat === 'Voice elsewhere')) return false;
    if (f.show === 'mismatched' && !c.mismatch) return false;
    if (f.show === 'progress' && c.status === 'open') return false;
    if (f.show === 'full' && !c.full) return false;
    if (f.show === 'drafts' && !c.drafting) return false;
    return true;
  });
}

/** (item 2252) one page of a list, with the page count */
export function paginate(list, page = 1, per = 8) {
  const pages = Math.max(1, Math.ceil(list.length / per));
  const p = Math.min(Math.max(1, page), pages);
  return { page: p, pages, items: list.slice((p - 1) * per, p * per) };
}

/** (item 2244) a table card packed into a join link's fragment ("#t=…"), and read back (untrusted: cleaned) */
export function packTable(t) {
  const c = { w: String(t.welcome || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').slice(0, 120), n: cleanTableName(t.name), h: cleanTableName(t.host), b: t.bracket || 0, p: t.power ?? null, r: (t.rules || []).slice(0, 8).map(cleanTableName), u: cleanTableName(t.budget), s: t.strict ? 1 : 0, c: t.chat === 'voice' ? 'v' : 't', v: t.chat === 'voice' ? String(t.voice || '').slice(0, 200) : '', k: (t.seats || []).slice(0, 9).map(s => [cleanTableName(s.name), s.who === 'host' ? 'h' : s.who === 'friend' ? 'f' : s.who === 'AI' ? 'a' : 'o', cleanTableName(s.commander), Number.isInteger(s.level) ? s.level : 0]) };
  const json = JSON.stringify(c);
  const b = btoa(unescape(encodeURIComponent(json)));
  return b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function unpackTable(str) {
  try {
    const s = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
    if (!/^[A-Za-z0-9+/]{8,6000}$/.test(s)) return null;
    const json = decodeURIComponent(escape(atob(s)));
    const c = JSON.parse(json);
    const who = { h: 'host', f: 'friend', a: 'AI', o: 'open' };
    return { welcome: typeof c.w === 'string' ? c.w.replace(/[\u0000-\u001f\u007f<>]/g, ' ').slice(0, 120) : '', name: cleanTableName(c.n), host: cleanTableName(c.h), bracket: [1, 2, 3, 4, 5].includes(c.b) ? c.b : null, power: Number.isFinite(c.p) ? Math.max(0, Math.min(100, c.p)) : null,
      rules: Array.isArray(c.r) ? c.r.slice(0, 8).map(cleanTableName).filter(Boolean) : [], budget: cleanTableName(c.u), strict: !!c.s, chat: c.c === 'v' ? 'voice' : 'text',
      voice: c.c === 'v' && /^https:\/\/[^\s"'<>]{4,200}$/.test(c.v || '') ? c.v : '',
      seats: Array.isArray(c.k) ? c.k.slice(0, 9).map(k => ({ name: cleanTableName(k?.[0]), who: who[k?.[1]] || 'open', commander: cleanTableName(k?.[2]), level: Number.isInteger(k?.[3]) && k[3] > 0 && k[3] < 1000 ? k[3] : null })) : [] };
  } catch { return null; }
}
/** the table card in a join link, if it has one */
export const tableFromLink = url => unpackTable((String(url || '').match(/#(?:.*&)?t=([A-Za-z0-9_-]+)/) || [])[1]);

/**
 * (item 2259) A newer version on disk: the page asks the local server now and then. A game in progress finishes on the
 * version it started on; the reload is offered when it ends (or now, when no game is running).
 * @param {string} loaded the version this page started with @param {string} onDisk @param {boolean} playing
 */
export function versionNote(loaded, onDisk, playing) {
  if (!loaded || !onDisk || loaded === onDisk) return null;
  return playing ? { text: `Version ${onDisk} is ready. This game finishes on ${loaded}; reload when it ends.`, reload: false } : { text: `Version ${onDisk} is ready.`, reload: true };
}

/**
 * (item 2263) A short recap for someone dropping in during a game: the turn, each player's life, who is out and how,
 * and the last few things that happened. @param {any} snap a seat's view (net.js snapshot)
 */
export function recap(snap) {
  if (!snap?.players) return null;
  const out = snap.players.filter(p => p.lost).map(p => `${p.name}${p.lossReason ? ` (${p.lossReason})` : ''}`);
  const lines = (snap.log || []).filter(e => e.kind !== 'minor').slice(-6).map(e => e.text);
  return {
    title: `Turn ${snap.turn || 1}`,
    life: snap.players.map(p => ({ name: p.name, color: p.color, life: p.life, lost: !!p.lost })),
    out, lines,
    text: `Turn ${snap.turn || 1}. ${snap.players.filter(p => !p.lost).map(p => `${p.name} ${p.life}`).join(', ')}.${out.length ? ` Out: ${out.join(', ')}.` : ''}`,
  };
}
