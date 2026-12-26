// Table setup helpers (Round 12, MANAFOLD-STUDY items 2106 to 2124): what a deck shows the table before a game (its
// bracket, Game Changers, colors and combos by what they do, never its cards), whether it fits the table (bracket,
// table rules, budget style), the one-line table summary, a "spice" score and a power estimate on one scale.
// Pure functions: the caller passes estimateBracket and combosIn, so this file loads in tests without a browser.
// Our own design and wording; nothing copied.
import { cleanRules, deckBreaks, TABLE_RULES } from './tablerules.js';
import { tagsOf } from './synergy.js';

const BRACKET_NAMES = { 1: 'Exhibition', 2: 'Core', 3: 'Upgraded', 4: 'Optimized', 5: 'cEDH' };
const RESULT_WORDS = { win: 'wins the game', damage: 'infinite damage', drain: 'infinite life drain', attack: 'infinite attackers', mill: 'mills the table', mana: 'infinite mana' };
const THEME_WORDS = { counters: 'Counters', tokens: 'Tokens', graveyard: 'Graveyard', sacrifice: 'Sacrifice', lifegain: 'Lifegain', artifacts: 'Artifacts', spells: 'Spells' };

const allCards = deck => [...(deck.commanders || []), ...(deck.cards || []).flatMap(e => Array(Math.max(1, e.qty || 1)).fill(e.card))].filter(Boolean);
const isLand = c => !!c?.fx?.type?.land;

/**
 * (item 2119) Two to four short tags of how a deck plays: its main synergy themes, how it wins, how fast it starts.
 * @param {any} deck @param {{ pieces: string[], result?: string }[]} combos
 */
export function planChips(deck, combos = []) {
  const cards = allCards(deck).filter(c => !isLand(c));
  const n = new Map();
  for (const c of cards) for (const t of tagsOf(c)) n.set(t, (n.get(t) || 0) + 1);
  const out = [...n].filter(([, k]) => k >= Math.max(6, cards.length * 0.15)).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t]) => THEME_WORDS[t] || t);
  const lands = allCards(deck).filter(isLand).length;
  if (lands >= 40 || cards.some(c => /landfall|whenever a land enters/i.test(c.text || ''))) out.push('Lands');
  if (combos.some(c => c.pieces.length === 2)) out.push('Sudden combo turn');
  const cheap = cards.filter(c => (c.cmc ?? 9) <= 2).length;
  if (cards.length && cheap / cards.length >= 0.35) out.push('Can start quickly');
  return [...new Set(out)].slice(0, 4);
}

/**
 * (item 2117) The deck's "spice": how many cards touch a table rule, weighted by how disliked that rule tends to be
 * (TABLE_RULES weights), on 0 to 100. And a power estimate on 0 to 100 from the bracket, Game Changers, two-card
 * combos, tutors, fast mana and the curve.
 */
export function deckScores(deck, est, combos = []) {
  const cards = allCards(deck);
  let spice = 0;
  for (const c of cards) for (const k of Object.keys(TABLE_RULES)) if (k !== 'combos' && TABLE_RULES[k].re?.test(c.text || '')) spice += (TABLE_RULES[k].weight || 50) / 25;
  spice += combos.filter(c => c.pieces.length === 2).length * (TABLE_RULES.combos.weight || 80) / 20;
  const spells = cards.filter(c => !isLand(c));
  const avg = spells.length ? spells.reduce((a, c) => a + (c.cmc ?? 0), 0) / spells.length : 3;
  const fast = spells.filter(c => (c.cmc ?? 9) <= 1 && c.fx?.mana && !c.fx.mana.sac).length;
  const power = 20 + est.bracket * 10 + Math.min(12, est.changers.length * 3) + Math.min(12, (est.tutors?.length || 0) * 2)
    + Math.min(10, est.twoCard * 4) + Math.min(8, fast * 2) + Math.round((3.4 - avg) * 6);
  return { spice: Math.max(0, Math.min(100, Math.round(spice))), power: Math.max(1, Math.min(100, Math.round(power))) };
}

/**
 * (items 2106, 2122) What the table sees of a deck: its commander (public anyway), colors, bracket, Game Changer
 * count, combos by what they do, plan chips and scores. Never the other cards.
 * @param {any} deck @param {(d: any) => any} estimateBracket @param {(cards: any[]) => any[]} combosIn
 */
export function deckSummary(deck, estimateBracket, combosIn) {
  const est = estimateBracket(deck);
  const combos = combosIn(allCards(deck)) || [];
  const colors = [...new Set((deck.commanders || []).flatMap(c => c.colorIdentity || []))];
  const order = 'WUBRG';
  return {
    commander: (deck.commanders || []).map(c => c.name).join(' + '),
    colors: colors.sort((a, b) => order.indexOf(a) - order.indexOf(b)).join(''),
    bracket: est.bracket, bracketName: BRACKET_NAMES[est.bracket] || '',
    changers: est.changers.length,
    combos: [...new Set(combos.map(c => RESULT_WORDS[c.result] || 'a combo'))].slice(0, 3),
    twoCard: est.twoCard,
    chips: planChips(deck, combos),
    ...deckScores(deck, est, combos),
  };
}

/**
 * (items 2106, 2113, 2121) Whether a deck fits the table: its bracket against the table's (when one is set), the
 * table rules it breaks. Returns the reasons it doesn't.
 * @param {any} deck @param {{ bracket?: number | null, rules?: string[] }} table
 * @param {(d: any) => any} estimateBracket @param {(cards: any[]) => any[]} [combosIn]
 */
export function fitsTable(deck, table, estimateBracket, combosIn) {
  const why = [];
  const est = estimateBracket(deck);
  if (table.bracket && est.bracket > table.bracket) why.push(`Bracket ${est.bracket}`);
  for (const b of deckBreaks(deck, cleanRules(table.rules), combosIn)) why.push(b.label);
  return { fits: !why.length, why, bracket: est.bracket };
}

/** (item 2124) "Built for 5, plays like 4" when a list's source says one bracket and our estimate another. */
export function builtVsPlays(builtFor, plays) {
  return builtFor && plays && builtFor !== plays ? `Built for bracket ${builtFor} (${BRACKET_NAMES[builtFor]}), plays like ${plays} (${BRACKET_NAMES[plays]})` : '';
}

/**
 * (item 2110) The table in one line: "Commander · Bracket 3 · Budget: under $10 a card · Table rules 2 · Deal: three
 * lands · d20 · 4 players".
 */
export function tableLine({ format = 'Commander', bracket = null, budget = '', rules = [], deal = '', roll = false, players = 4, precons = false, rule0 = false }) {
  return [format, precons ? 'Precons only' : bracket ? `Bracket ${bracket}` : 'Any bracket', budget && `Budget: ${budget}`, rules.length && `Table rules ${rules.length}`,
    deal && `Deal: ${deal.toLowerCase()}`, roll && 'd20 for first', rule0 && 'Rule 0', `${players} players`].filter(Boolean).join(' · ');
}
