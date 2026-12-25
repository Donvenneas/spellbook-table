// Commander Draft (Round 12, MANAFOLD-STUDY items 2168 and 2196 to 2200): open a commander pack and choose your
// commander from six; the other players at the pod take three of the rest. Then each player opens thirteen packs made
// for their own commander, each built around one of its themes (or staples and interaction), and keeps 5 of the 12
// cards in each, for 65 picks; lands fill the deck to 100. Every card shows how popular it is in Commander (Scryfall's
// EDHREC rank), its role and how well it fits the commander and the picks so far; a panel follows the deck as it takes
// shape. Table rules (tablerules.js) can leave strategies out of every pack. The AI drafters pick for their own
// commanders. The decks are ordinary lists afterwards, saved with the game like any other deck, so replays stay exact.
// Our own design and names; nothing copied. Needs Scryfall (or the card file for searches it can answer).
import { tagsOf, synergyBonus } from './synergy.js';
import { isRamp } from './handread.js';
import { cardBreaks, cleanRules } from './tablerules.js';

export const PACKS = 13, PACK_SIZE = 12, KEEP = 5;
const THEME_NAMES = { counters: 'Counters matter', tokens: 'Tokens', graveyard: 'Graveyard', sacrifice: 'Sacrifice', lifegain: 'Lifegain', artifacts: 'Artifacts', spells: 'Spells matter', staples: 'Staples', interaction: 'Interaction', ramp: 'Ramp and lands' };
const isLand = c => !!c?.fx?.type?.land;
/** (item 2198) a card's role in a deck, in a word or two */
export function roleOf(c) {
  const ks = new Set([...(c.fx?.spell || []), ...(c.fx?.etb || []), ...(c.fx?.abilities || []).flatMap(a => a?.effects || [])].map(e => e?.k));
  if (isRamp(c)) return 'Ramp';
  if (ks.has('wipe')) return 'Board wipe';
  if (ks.has('counter')) return 'Counterspell';
  if (ks.has('remove') || ks.has('bounce')) return 'Removal';
  if (ks.has('draw') || ks.has('drawEach')) return 'Card draw';
  if (/search your library for (?:a|an) (?![^.]*\bland\b)/i.test(c.text || '')) return 'Tutor';
  const t = [...tagsOf(c)][0];
  return t ? `${THEME_NAMES[t] || t} synergy` : c.fx?.type?.creature ? 'Creature' : 'Spell';
}
const ROLE_KEY = { Ramp: 'ramp', 'Card draw': 'draw', Removal: 'removal', Counterspell: 'removal', 'Board wipe': 'wipe' };
/** (item 2199) role targets and the synergy range, for the live deck panel */
/** @type {Record<string, [string, number]>} */
export const ROLE_TARGETS = { ramp: ['Ramp', 10], draw: ['Card draw', 10], removal: ['Targeted removal', 8], wipe: ['Board wipes', 3] };
export const SYNERGY_RANGE = [12, 30];

/** A seeded generator (the draft's own, so a draft can be repeated from its seed) */
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const pickN = (list, n, r) => { const a = [...list]; const out = []; while (a.length && out.length < n) out.push(a.splice(Math.floor(r() * a.length), 1)[0]); return out; };

/**
 * (item 2196) The commander pack: six commanders, each with its popularity and plan chips.
 * deps: { sf, normalize }. Returns [{ card, rank, chips }].
 */
export async function commanderPack({ sf, normalize }, avoid = []) {
  const rules = cleanRules(avoid);
  const out = [];
  const seen = new Set();
  for (let tries = 0; out.length < 6 && tries < 18; tries++) {
    const raw = await sf('/cards/random?q=' + encodeURIComponent('is:commander legal:commander game:paper t:creature -is:digital'));
    if (!raw || seen.has(raw.name) || (rules.length && cardBreaks(raw).some(k => rules.includes(k)))) continue;
    seen.add(raw.name);
    const card = normalize(raw);
    out.push({ card, rank: raw.edhrec_rank ?? null, chips: [...tagsOf(card)].slice(0, 3).map(t => THEME_NAMES[t] || t) });
  }
  return out;
}

/**
 * (items 2197, 2200) Everything a commander's packs are made from: the most played legal cards in its colors (two
 * pages of Scryfall's EDHREC order), minus the table rules' strategies, grouped by theme. Returns
 * { themes: [{ key, name }], pool: [{ card, rank }] }.
 */
export async function commanderPool(cmd, { sf, normalize }, avoid = []) {
  const rules = cleanRules(avoid);
  const ci = (cmd.colorIdentity || []).join('').toLowerCase() || 'c';
  const pool = [];
  let path = '/cards/search?order=edhrec&q=' + encodeURIComponent(`legal:commander game:paper -is:digital id<=${ci} -t:land`);
  for (let page = 0; page < 2 && path; page++) {
    const r = await sf(path);
    for (const raw of r.data || []) {
      if (raw.name === cmd.name) continue;
      if (rules.length && cardBreaks(raw).some(k => rules.includes(k))) continue;
      pool.push({ card: normalize(raw), rank: raw.edhrec_rank ?? null });
    }
    path = r.has_more && r.next_page ? r.next_page.replace('https://api.scryfall.com', '') : '';
  }
  // the commander's themes: its own synergy tags first, then the ones its pool shares most
  const n = new Map();
  for (const { card } of pool) for (const t of tagsOf(card)) n.set(t, (n.get(t) || 0) + 1);
  const own = [...tagsOf(cmd)];
  const ranked = [...new Set([...own, ...[...n].sort((a, b) => b[1] - a[1]).map(([t]) => t)])].filter(t => (n.get(t) || 0) >= 12).slice(0, 3);
  const themes = [...ranked.map(key => ({ key, name: THEME_NAMES[key] || key })), { key: 'interaction', name: THEME_NAMES.interaction }, { key: 'ramp', name: THEME_NAMES.ramp }, { key: 'staples', name: THEME_NAMES.staples }];
  return { themes, pool };
}

const fitsTheme = (key, card) => key === 'staples' ? true : key === 'interaction' ? ['Removal', 'Counterspell', 'Board wipe', 'Card draw'].includes(roleOf(card)) : key === 'ramp' ? isRamp(card) : tagsOf(card).has(key);

/**
 * (item 2197) The next pack: twelve cards of one theme (themes take turns), none already picked or seen in this
 * pack's run, with a few staples mixed in when a theme runs short. Returns { theme, cards: [{ card, rank }] }.
 */
export function makePack(state, k, r) {
  const theme = state.themes[k % state.themes.length];
  const used = new Set(state.picks.map(c => c.name).concat(state.shown || []));
  const fresh = state.pool.filter(x => !used.has(x.card.name));
  let cards = pickN(fresh.filter(x => fitsTheme(theme.key, x.card)), PACK_SIZE, r);
  if (cards.length < PACK_SIZE) cards = cards.concat(pickN(fresh.filter(x => !cards.includes(x)), PACK_SIZE - cards.length, r));
  (state.shown ||= []).push(...cards.map(x => x.card.name));
  return { theme, cards };
}

/** (item 2198) how well a card fits a commander and the picks so far, 0 to 100: a share of the commander's themes
 * (its synergy tags and the pool's), then the synergy with the commander and the picks */
export function fitScore(card, cmd, picks, themes = []) {
  const tags = tagsOf(card);
  const theme = themes.filter(t => tags.has(t.key)).length ? 40 : 0;
  return Math.round(Math.min(100, theme + (synergyBonus(card, [cmd, cmd, ...picks]) / 1.5) * 60));
}
/** (item 2198) popularity from Scryfall's EDHREC rank: "top 2%" of Commander cards (about 30,000 ranked) */
export const popularity = rank => (rank == null ? '' : rank <= 300 ? `top ${Math.max(1, Math.round(rank / 300))}%` : `top ${Math.min(99, Math.round(rank / 300))}%`);

/** The AI drafter's five: best fit first, then the most played */
export function aiKeep(pack, cmd, picks, themes = []) {
  return [...pack.cards].sort((a, b) => fitScore(b.card, cmd, picks, themes) - fitScore(a.card, cmd, picks, themes) || (a.rank ?? 1e9) - (b.rank ?? 1e9)).slice(0, KEEP).map(x => x.card);
}

/**
 * (item 2199) The live panel's numbers: picks, the mana curve, each theme against the synergy range, and the roles
 * against their targets.
 */
export function deckPanel(state) {
  const curve = Array(8).fill(0);
  for (const c of state.picks) if (!isLand(c)) curve[Math.min(7, Math.floor(c.cmc ?? 0))]++;
  const themes = state.themes.filter(t => !['staples', 'interaction', 'ramp'].includes(t.key)).map(t => ({ ...t, n: state.picks.filter(c => tagsOf(c).has(t.key)).length }));
  const roles = Object.entries(ROLE_TARGETS).map(([k, [label, want]]) => ({ k, label, want, n: state.picks.filter(c => ROLE_KEY[roleOf(c)] === k).length }));
  return { picks: state.picks.length, of: PACKS * KEEP, curve, themes, roles };
}

/** The finished list: commander, the picks, and lands (basics in its colors, plus a few of the most played nonbasics) */
export function finishList(cmd, picks, lands = []) {
  const basic = { W: 'Plains', U: 'Island', B: 'Swamp', R: 'Mountain', G: 'Forest' };
  const colors = (cmd.colorIdentity || []).filter(c => basic[c]);
  const names = colors.length ? colors.map(c => basic[c]) : ['Wastes'];
  const room = 99 - picks.length - lands.length;
  const lines = ['Commander', `1 ${cmd.name}`, '', 'Deck', ...picks.map(c => `1 ${c.name}`), ...lands.map(n => `1 ${n}`)];
  names.forEach((n, i) => { const q = Math.floor(room / names.length) + (i < room % names.length ? 1 : 0); if (q > 0) lines.push(`${q} ${n}`); });
  return lines.join('\n');
}

export { rng, THEME_NAMES };
