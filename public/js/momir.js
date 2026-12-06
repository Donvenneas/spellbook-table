// Momir Basic (ROADMAP 742, FORGE-STUDY F24, rules 53; our own version of the idea, nothing copied).
// Each player has a deck of basic lands and 24 life, and the same ability (an avatar beside the table, in no zone):
//   {X}, Discard a card: Create a token that's a copy of a creature card with mana value X chosen at random.
//   Activate only as a sorcery and only once each turn.
// The creature comes from the whole card database (the bundled offline file, bulk.js), picked with the game's own
// seeded random numbers: exactly one number is drawn per activation, whatever happens. Each pick is saved, with the
// card's Scryfall data and its hash, in the game's setup (and so in its replay and autosave). A replay or a rebuilt
// game (undo, "what if") uses the saved picks in order, so it plays the same creatures even after the card database
// changes; only a pick past the saved ones (or one whose X differs: an undone game that went another way) asks the
// database again.
//
// The game gets opts.momir = { picks, source }: picks is the setup's list (appended to as the game goes), source an
// async function (x) => the database's creature cards with mana value x, in a fixed order (momirPool below). Look-ahead
// copies of the game have no Momir (lookahead.js leaves it out), so a simulation never draws a creature.
import { normalize, slimCard, cardDataHash } from './scryfall.js';
import { analyzeCard } from './effects.js';
import { registerEffect } from './registry.js';
import { esc } from './util.js';

export const MOMIR_RULES = 53;
export const MOMIR_TEXT = "{X}, Discard a card: Create a token that's a copy of a creature card with mana value X chosen at random. Activate only as a sorcery and only once each turn.";
// (the highest X the game offers; there are no creatures with mana value 17 or more but one at 15 and 16)
export const MOMIR_MAX_X = 16;

// ---------- the creature pool (setup screen and tests)
const NOT_CARDS = new Set(['token', 'double_faced_token', 'emblem', 'art_series', 'planar', 'scheme', 'vanguard', 'reversible_card']);
/** Is a database card a creature card Momir can pick? (paper or not, but no tokens, Un-cards, Alchemy or extras) @param {any} c */
export function momirCreature(c) {
  if (!c || NOT_CARDS.has(c.layout)) return false;
  const front = (c.card_faces?.[0]?.type_line || c.type_line || '').split('—')[0];
  if (!/\bcreature\b/i.test(front)) return false;
  if (!Number.isInteger(c.cmc)) return false;
  // (silver-bordered, acorn and digital-only cards are "not legal" in every format; vintage keeps every real card)
  if (c.legalities && c.legalities.vintage === 'not_legal') return false;
  return true;
}
/** The creature cards of a card list by mana value, each sorted by name then id (a fixed order) @param {any[]} list */
export function momirPool(list) {
  /** @type {Map<number, any[]>} */ const by = new Map();
  for (const c of list || []) if (momirCreature(c)) { if (!by.has(c.cmc)) by.set(c.cmc, []); by.get(c.cmc).push(c); }
  for (const l of by.values()) l.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return by;
}
/** An opts.momir source from a card list (loaded once, on first use) @param {() => Promise<any[] | null>} load */
export function momirSource(load) {
  /** @type {Promise<Map<number, any[]>> | null} */ let pool = null;
  const f = async (/** @type {number} */ x) => { pool ||= load().then(l => momirPool(l || [])); return (await pool).get(x) || []; };
  // (how many creatures there are at each mana value: public knowledge the AI may use)
  f.counts = async () => { pool ||= load().then(l => momirPool(l || [])); return new Map([...(await pool)].map(([k, v]) => [k, v.length])); };
  return f;
}

// ---------- in the game (engine.js calls these)
const AVATAR = { id: 'momir-avatar', name: 'Momir Vig avatar', typeLine: 'Vanguard', text: '', manaCost: '', cmc: 0, colors: [], colorIdentity: [], power: null, toughness: null };
/** @param {any} g @param {any} opts */
export function setupMomir(g, opts) {
  if (!opts || g.rules < MOMIR_RULES || !g.format.momir) return;
  const card = { ...AVATAR, fx: null };
  card.fx = analyzeCard(card);
  card.text = MOMIR_TEXT;
  g.momir = {
    picks: Array.isArray(opts.picks) ? opts.picks : [],
    source: typeof opts.source === 'function' ? opts.source : null,
    counts: opts.counts || null,
    n: 0,
    avatars: g.players.map((/** @type {any} */ p) => { const o = g.mk(card, p); o.zone = 'avatar'; return o; }),
  };
}

/** May p activate the Momir ability now? (its main phase, empty stack, once each turn, a card to discard) @param {any} g @param {any} p */
export function canMomir(g, p) {
  const M = g.momir;
  if (!M || g.sim || g.over || p.lost) return false;
  if (g.players[g.active] !== p || !['main1', 'main2'].includes(g.phase) || g.stack.length) return false;
  return p.momirTurn !== g.turn && p.hand.length > 0;
}
/** The most X p can pay now @param {any} g @param {any} p */
export function momirMaxX(g, p) {
  let x = 0;
  while (x < MOMIR_MAX_X && g.planPayment(p, { generic: 0, pips: [], x: 1 }, x + 1)) x++;
  return x;
}

/** p activates the ability: pays {X}, discards the card (costs), and the ability goes on the stack
 * @param {any} g @param {any} p @param {number} x @param {any} discard */
export async function momirActivate(g, p, x, discard) {
  if (!canMomir(g, p) || !p.hand.includes(discard)) return false;
  x = Math.max(0, Math.floor(+x || 0));
  if (x > momirMaxX(g, p)) return false;
  const plan = x ? g.planPayment(p, { generic: 0, pips: [], x: 1 }, x) : true;
  if (!plan) return false;
  const src = g.momir.avatars[p.idx];
  p.momirTurn = g.turn;
  if (x) g.commitPayment(p, plan);
  g.log(`${g.pn(p)} activates Momir with X = ${x}, discarding ${g.cn(discard)}`, { kind: 'cast', p: p.idx });
  g.discard(p, [discard]);
  await g.stackAbility(p, src, [{ k: 'momir53', x }], `Momir (X = ${x})`, 'ability', null, x);
  await g.sba();
  return true;
}

// The creature for an activation: the saved pick when there is one, else one from the database (one random number
// either way, so the game's random numbers stay in step)
/** @param {any} g @param {number} x */
export async function momirPick(g, x) {
  const M = g.momir;
  const r = g.rand();
  const k = M.n++;
  const saved = M.picks[k];
  if (saved && saved.x === x) {
    if (!saved.card) return null;
    return normalize(saved.card);
  }
  M.picks.length = k;
  const list = M.source ? await M.source(x) : [];
  if (!list.length) { M.picks.push({ x, card: null }); return null; }
  const raw = list[Math.min(list.length - 1, Math.floor(r * list.length))];
  const src = slimCard(raw);
  M.picks.push({ x, card: src, hash: cardDataHash(src) });
  return normalize(src);
}

registerEffect('momir53', {
  since: MOMIR_RULES,
  describe: e => `create a token copy of a random creature card with mana value ${e.x}`,
  aiWorth: (g, p, e) => 1 + 1.2 * (e.x || 0),
  resolve: async (g, p, src, e) => {
    const card = await momirPick(g, e.x || 0);
    if (!card) { g.log(`Momir: there is no creature card with mana value ${e.x || 0}, so nothing is created`, { kind: 'minor', p: p.idx }); return; }
    const t = g.createCopy(p, { card }, false);
    g.log(`${g.pn(p)} gets a token copy of ${g.cn(t)} (Momir, mana value ${e.x || 0}${card.power != null ? `, ${esc(String(card.power))}/${esc(String(card.toughness))}` : ''})`, { kind: 'cast', p: p.idx, rule: '707.2' });
    g.trigger(t, 'etb');
  },
});

// A replay's saved picks: damaged or edited ones (a card whose data doesn't match its hash) @param {any} momir
export function momirPickProblems(momir) {
  if (!momir) return [];
  if (!Array.isArray(momir.picks)) return ['its Momir picks are not a list'];
  const bad = momir.picks.filter((/** @type {any} */ m) => !m || !Number.isInteger(m.x) || (m.card && cardDataHash(m.card) !== m.hash));
  return bad.length ? [`${bad.length} saved Momir creature${bad.length === 1 ? '' : 's'} don't match ${bad.length === 1 ? 'its' : 'their'} hash: the file was damaged or edited`] : [];
}
