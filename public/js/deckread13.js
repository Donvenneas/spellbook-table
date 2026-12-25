// Reading a deck at a glance (Round 12, third study, MANAFOLD-STUDY items 2234 to 2243 and 2245): the goldfish
// "wins by turn" number, a bracket ladder with Low / Mid / High inside each bracket, the mana the lands and rocks make
// against the pips the spells ask for, prices by card type against the ceiling, and short chips for speed, Game
// Changers and combos. Numbers in, words and HTML out; every chart says its values in text too. Our own design.
import { esc, symbolize } from './util.js';

const isLand = c => !!c?.fx?.type?.land || /\bland\b/i.test(c?.typeLine || '');
const WUBRG = ['W', 'U', 'B', 'R', 'G'];
const NAMES = { W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green' };
export const BRACKET_NAMES = { 1: 'Exhibition', 2: 'Core', 3: 'Upgraded', 4: 'Optimized', 5: 'cEDH' };
export const ROMAN = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V' };

/**
 * (item 2245) Low, Mid or High inside a bracket, from the power estimate (table12.js deckScores: 20 + 10 a bracket,
 * plus up to about 50 for Game Changers, tutors, combos, fast mana and the curve). @param {number} power @param {number} bracket
 */
export function subLevel(power, bracket) {
  const rest = power - (20 + bracket * 10);
  return rest < 8 ? 'Low' : rest < 20 ? 'Mid' : 'High';
}
export const bracketLabel = (bracket, power) => `Bracket ${bracket}${power != null ? ` ${subLevel(power, bracket)}` : ''}`;

/**
 * (item 2235) "Plays like a low 4": where the estimate sits against the target, or '' when it is at or under it.
 * @param {number} target @param {number} est @param {number} power
 */
export function playsLike(target, est, power) {
  if (!target || est <= target) return '';
  return `Plays like a ${subLevel(power, est).toLowerCase()} ${est}`;
}
/** (item 2235) the ladder B2 to B5, top down, with the estimate and the target marked */
export function ladderHtml(target, est, power) {
  const note = playsLike(target, est, power);
  return `<div class="wz-ladder" role="img" aria-label="Bracket ladder: estimate ${esc(bracketLabel(est, power))}${target ? `, target ${target}` : ''}${note ? `. ${esc(note)}` : ''}">${[5, 4, 3, 2].map(b =>
    `<span class="wz-rung ${b === est ? 'est' : ''} ${b === target ? 'target' : ''}" title="Bracket ${b}: ${BRACKET_NAMES[b]}"><b>B${b}</b>${b === est ? `<small>${subLevel(power, b)}</small>` : ''}${b === target && b !== est ? '<small>target</small>' : ''}</span>`).join('')}
    ${note ? `<span class="wz-plays">▲ ${esc(note)}</span>` : ''}</div>`;
}

/**
 * (item 2236) For each of the commander's colors: the share of colored mana the deck's sources make (lands and rocks,
 * from each card's "produces" data) against the share of colored pips its spells ask for. A color made far less than
 * it is needed is pointed out. @param {{ card: any, qty: number }[]} entries @param {string[]} colors
 */
export function manaVsPips(entries, colors) {
  const made = Object.fromEntries(colors.map(c => [c, 0])), pips = Object.fromEntries(colors.map(c => [c, 0]));
  for (const { card, qty } of entries) {
    const prod = (card.produced || []).filter(c => c in made);
    // (a source that makes several colors counts a share for each)
    for (const c of prod) made[c] += qty / prod.length;
    if (isLand(card)) continue;
    for (const m of String(card.manaCost || '').matchAll(/\{([WUBRG])(?:\/[WUBRGP2])?\}/g)) if (m[1] in pips) pips[m[1]] += qty;
  }
  const sm = Object.values(made).reduce((a, n) => a + n, 0), sp = Object.values(pips).reduce((a, n) => a + n, 0);
  return colors.filter(c => WUBRG.includes(c)).map(c => {
    const m = sm ? Math.round((made[c] / sm) * 100) : 0, p = sp ? Math.round((pips[c] / sp) * 100) : 0;
    return { color: c, name: NAMES[c], made: m, pips: p, short: p - m >= 15, text: `${NAMES[c]}: ${m}% of the mana made, ${p}% of the pips` };
  });
}
export function manaVsPipsHtml(rows) {
  if (!rows.length) return '<p class="muted">A colorless deck: no colored pips to match.</p>';
  return `<div class="wz-mvp">${rows.map(r => `<div class="wz-mvp-row ${r.short ? 'short' : ''}" title="${esc(r.text)}"><span>${symbolize(`{${r.color}}`)}</span>
    <span class="wz-mvp-bars"><span class="wz-made" style="--w:${r.made}%;--c:var(--mana-${r.color.toLowerCase()})"></span><span class="wz-pips" style="--w:${r.pips}%"></span></span>
    <b>${r.made}%</b><small>pips ${r.pips}%</small></div>`).join('')}${rows.some(r => r.short) ? `<p class="wz-warn">${rows.filter(r => r.short).map(r => `${r.name} is asked for more than it is made`).join('; ')}.</p>` : ''}</div>`;
}

const TYPES = ['creature', 'planeswalker', 'instant', 'sorcery', 'artifact', 'enchantment', 'battle', 'land'];
export const TYPE_TITLES = { creature: 'Creatures', planeswalker: 'Planeswalkers', instant: 'Instants', sorcery: 'Sorceries', artifact: 'Artifacts', enchantment: 'Enchantments', battle: 'Battles', land: 'Lands', other: 'Other' };
export const typeOf = c => (isLand(c) ? 'land' : TYPES.find(t => new RegExp(`\\b${t}\\b`, 'i').test(c.typeLine || '')) || 'other');
/**
 * (item 2237) Each type section's count and estimated price, and the whole list against its ceiling. Unknown prices
 * are counted and said, never guessed. @param {{ card: any, qty: number }[]} entries @param {Map<string, number | null>} prices
 * @param {number} [ceiling] @param {any} [cmd]
 */
export function priceBySection(entries, prices, ceiling = 0, cmd = null) {
  const sec = {};
  let total = cmd ? prices.get(cmd.name) || 0 : 0, unknown = 0;
  for (const { card, qty } of entries) {
    const t = typeOf(card);
    const s = (sec[t] ||= { type: t, title: TYPE_TITLES[t], n: 0, price: 0 });
    s.n += qty;
    const p = prices.get(card.name);
    if (p == null) { if (!/\bbasic\b/i.test(card.typeLine || '')) unknown += qty; continue; }
    s.price += p * qty; total += p * qty;
  }
  const rows = Object.values(sec).sort((a, b) => TYPES.indexOf(a.type) - TYPES.indexOf(b.type));
  const over = ceiling > 0 ? Math.round(total - ceiling) : 0;
  return { rows, total: Math.round(total), unknown, ceiling, over, text: ceiling > 0 ? (over > 0 ? `About $${Math.round(total)}: over the $${ceiling} ceiling by $${over}` : `About $${Math.round(total)} of $${ceiling}`) : `About $${Math.round(total)}` };
}
export const money = n => (n == null ? '' : n >= 100 ? `$${Math.round(n).toLocaleString('en-US')}` : n >= 10 ? `$${Math.round(n)}` : `$${(+n).toFixed(2)}`);

/**
 * (items 2234, 2240, 2241, 2242) The deck's chips: speed and consistency in plain words, the Game Changer count and the
 * combos with how early they can start. est: estimateBracket's answer; combos: combosIn's answer; gold: a goldfish
 * result (or null). @param {any} deck @param {any} est @param {any[]} combos @param {any} [gold]
 */
export function deckChips(deck, est, combos, gold = null) {
  const cards = deck.cards.flatMap(e => Array(e.qty).fill(e.card));
  const spells = cards.filter(c => !isLand(c));
  const cheap = spells.filter(c => (c.cmc ?? 9) <= 2).length;
  const chips = [];
  if (gold?.avgWin != null && gold.avgWin <= 6) chips.push({ k: 'speed', label: 'Wins quickly', title: `Alone at the table it won by turn ${gold.avgWin.toFixed(1)} on average` });
  else if (spells.length && cheap / spells.length >= 0.33) chips.push({ k: 'speed', label: 'Can start quickly', title: `${cheap} of ${spells.length} spells cost 2 or less` });
  if ((est.tutors?.length || 0) >= 3) chips.push({ k: 'tutors', label: 'Tutors for key pieces', title: est.tutors.join(', ') });
  if (est.changers.length) chips.push({ k: 'gc', label: `✦ ${est.changers.length} GC`, title: `Game Changers: ${est.changers.join(', ')}` });
  if (combos.length) {
    const mv = c => c.pieces.reduce((a, p) => a + (cards.find(x => x.name.toLowerCase() === String(p).toLowerCase())?.cmc ?? 0), 0);
    const early = Math.min(...combos.map(mv));
    chips.push({ k: 'combos', label: `${combos.length} combo${combos.length === 1 ? '' : 's'}`, title: `${combos.map(c => c.pieces.join(' + ')).join('; ')}. The cheapest comes together with ${early} mana.` });
  }
  return chips;
}
/** (item 2234) the large "wins by turn" number, from goldfishRuns' answer */
export function winsByTurn(gold) {
  if (!gold) return { value: '–', text: 'Not measured yet' };
  if (gold.avgWin == null) return { value: '10+', text: `No win within ten turns in ${gold.runs} solo runs` };
  return { value: gold.avgWin.toFixed(1), text: `Won by turn ${gold.avgWin.toFixed(1)} on average in ${gold.win.length} of ${gold.runs} solo runs (nobody in the way)` };
}

/** (item 2239) the deck's colors as small symbols @param {string[]} colors */
export const pipsHtml = colors => (colors.length ? symbolize(colors.filter(c => WUBRG.includes(c)).map(c => `{${c}}`).join('')) : symbolize('{C}'));
