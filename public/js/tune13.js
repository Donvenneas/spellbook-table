// Tuning a deck (Round 12, third study, MANAFOLD-STUDY items 2219 to 2233 and 2238): suggestions with a reason, each
// named against the card it would replace so the list stays at 100; goals (bracket, budget, strategies, role
// targets) that propose swaps and never change the list until they are accepted; Optimize and "fix for me" on the
// budget; roles against healthy ranges; sorting by fit with a fit tag; a plain-words deck search; the curve a change
// would make. Pure functions over loaded cards, so the tests run them without a browser. Our own design and wording.
import { synergyBonus } from './synergy.js';
import { fitsStrategy, strategyName, roleKey, roleTargets, wouldPush } from './wizard13.js';
import { cardBreaks, cleanRules } from './tablerules.js';

const isLand = c => !!c?.fx?.type?.land || /\bland\b/i.test(c?.typeLine || '');
const shortName = name => String(name || '').split(' // ')[0].split(',')[0].trim();
const ROLE_WORDS = { ramp: 'Ramp', draw: 'Card draw', removal: 'Removal', wipe: 'Board wipes', tutor: 'Tutors', creatures: 'Creatures' };

/**
 * (items 2228, 2229) How well a card fits this deck, 0 to 100: the chosen strategies, then synergy with the commander.
 * @param {any} card @param {{ cmd: any, strategies?: string[] }} ctx
 */
export function fitOf(card, ctx) {
  const ks = ctx.strategies || [];
  const fits = ks.filter(k => fitsStrategy(k, card)).length;
  return Math.round(Math.min(100, fits * 35 + (synergyBonus(card, [ctx.cmd, ctx.cmd]) / 1.5) * 50));
}
/**
 * (item 2229) The fit tag: how far a card sits above the typical card of the pool, in points ("+64%"). Our own synergy
 * score, not anyone's play statistics. @param {any} card @param {any} ctx @param {number} base the pool's average fit
 */
export function liftTag(card, ctx, base) {
  const d = fitOf(card, ctx) - base;
  return d > 0 ? `+${d}%` : '';
}
export const averageFit = (cards, ctx) => (cards.length ? Math.round(cards.reduce((a, c) => a + fitOf(c, ctx), 0) / cards.length) : 0);

/** (item 2228) entries sorted "for you": best fit first, then mana value, then name */
export function sortForYou(entries, ctx) {
  return [...entries].sort((a, b) => fitOf(b.card, ctx) - fitOf(a.card, ctx) || (a.card.cmc ?? 0) - (b.card.cmc ?? 0) || a.card.name.localeCompare(b.card.name));
}

/**
 * (item 2224) Strategies and roles against their healthy ranges: "Ramp 10, 8–12", with under / ok / over.
 * @param {{ card: any, qty: number }[]} entries @param {{ cmd: any, strategies?: string[], style?: any }} ctx
 */
export function roleBars(entries, ctx) {
  const t = roleTargets(ctx.style || {});
  const n = { ramp: 0, draw: 0, removal: 0, wipe: 0, tutor: 0 };
  const strat = Object.fromEntries((ctx.strategies || []).map(k => [k, 0]));
  for (const { card, qty } of entries) {
    if (isLand(card)) continue;
    const r = roleKey(card);
    if (r in n) n[r] += qty;
    for (const k of Object.keys(strat)) if (fitsStrategy(k, card)) strat[k] += qty;
  }
  const bar = (key, label, count, min, max) => ({ key, label, n: count, min, max, state: count < min ? 'under' : count > max ? 'over' : 'ok', text: `${label} ${count}, ${min}–${max}` });
  const out = Object.entries(strat).map(([k, c]) => bar(k, strategyName(k), c, 8, 44));
  for (const [k, lo, hi] of /** @type {[string, number, number][]} */ ([['ramp', t.ramp - 2, t.ramp + 2], ['draw', t.draw - 3, t.draw], ['removal', t.removal - 2, t.removal + 2], ['wipe', Math.max(1, t.wipe - 1), t.wipe + 1]])) out.push(bar(k, ROLE_WORDS[k], n[k], lo, hi));
  if (t.tutor) out.push(bar('tutor', ROLE_WORDS.tutor, n.tutor, t.tutor - 2, t.tutor + 2));
  return out;
}

/**
 * (items 2219, 2220, 2223) Swaps toward the goals: each a card to add, the card it replaces and why. The list itself is
 * never changed here. goals: { bracket, budget (whole list, 0 = none), strategies, style, avoid }.
 * pool: candidates [{ card, price }] in EDHREC order; prices: name → price (null unknown).
 * @param {{ commanders: any[], cards: { card: any, qty: number }[] }} deck @param {{ card: any, price?: number | null }[]} pool
 * @param {any} goals @param {{ prices?: Map<string, number | null>, combosIn?: any, limit?: number }} [opts]
 */
export function suggestSwaps(deck, pool, goals = {}, opts = {}) {
  const cmd = deck.commanders[0];
  if (!cmd) return [];
  const ctx = { cmd, strategies: goals.strategies || [], style: goals.style || {} };
  const prices = opts.prices || new Map();
  const avoid = cleanRules(goals.avoid || []);
  const inDeck = new Set(deck.cards.map(e => e.card.name));
  const all = [cmd, ...deck.cards.flatMap(e => Array(e.qty).fill(e.card))];
  const bars = Object.fromEntries(roleBars(deck.cards, ctx).map(b => [b.key, b]));
  const priceOf = c => prices.get(c.name) ?? null;
  const total = deck.cards.reduce((a, e) => a + (priceOf(e.card) || 0) * e.qty, 0) + (priceOf(cmd) || 0);
  const overBudget = goals.budget > 0 && total > goals.budget;
  // (a card's worth to this deck: fit, its role while that role is short, and where it sits in the pool's popularity)
  const rank = new Map(pool.map((x, i) => [x.card.name, 1 - i / Math.max(1, pool.length)]));
  const worth = c => fitOf(c, ctx) + Math.round((rank.get(c.name) ?? 0.3) * 40) + (bars[roleKey(c)]?.state === 'under' ? 25 : 0) - (bars[roleKey(c)]?.state === 'over' ? 15 : 0);
  // the cuts: nonland, not the commander, weakest first; a card over the budget or past the bracket goes first
  const cuts = deck.cards.filter(e => !isLand(e.card) && !(goals.keep || []).includes(e.card.name)).map(e => ({ card: e.card, w: worth(e.card) - (wouldPush(all.filter(c => c !== e.card), e.card, goals.bracket || 4, opts.combosIn) ? 200 : 0) - (overBudget ? Math.min(60, (priceOf(e.card) || 0) / 2) : 0) - (avoid.length && cardBreaks(e.card).some(k => avoid.includes(k)) ? 200 : 0) }))
    .sort((a, b) => a.w - b.w);
  const out = [];
  const usedCut = new Set();
  const cands = pool.filter(x => !isLand(x.card) && !inDeck.has(x.card.name) && x.card.name !== cmd.name && !(avoid.length && cardBreaks(x.card).some(k => avoid.includes(k))))
    .map(x => ({ ...x, w: worth(x.card) })).sort((a, b) => b.w - a.w);
  for (const x of cands) {
    if (out.length >= (opts.limit ?? 8)) break;
    if (wouldPush(all, x.card, goals.bracket || 4, opts.combosIn)) continue;
    const role = roleKey(x.card);
    // (the same role first, so a swap keeps the deck's shape; then any weaker card)
    const cut = cuts.find(c => !usedCut.has(c.card.name) && roleKey(c.card) === role && c.w < x.w - 8) || cuts.find(c => !usedCut.has(c.card.name) && c.w < x.w - 20);
    if (!cut) continue;
    const addP = x.price ?? priceOf(x.card), cutP = priceOf(cut.card);
    if (goals.budget > 0 && addP != null && cutP != null && total - cutP + addP > goals.budget) continue;
    usedCut.add(cut.card.name);
    const b = bars[role];
    const fits = (goals.strategies || []).filter(k => fitsStrategy(k, x.card));
    const why = b?.state === 'under' ? `Fills ${b.label.toLowerCase()}, ${b.n} of ${b.min}` : fits.length && !(goals.strategies || []).some(k => fitsStrategy(k, cut.card)) ? `Fits ${strategyName(fits[0])}; ${cut.card.name} doesn't` : fitOf(x.card, ctx) > fitOf(cut.card, ctx) ? `A closer fit for ${shortName(cmd.name)}` : 'Played more in these colors';
    out.push({ add: x.card, cut: cut.card, why, addPrice: addP, cutPrice: cutP, role });
  }
  return out;
}

/** Apply swaps to a copy of the list (the commander and lands kept); returns the new entries */
export function applySwaps(entries, swaps) {
  const out = entries.map(e => ({ ...e }));
  for (const s of swaps) {
    const i = out.findIndex(e => e.card.name === s.cut.name);
    if (i < 0) continue;
    if (out[i].qty > 1) out[i].qty--; else out.splice(i, 1);
    out.push({ card: s.add, qty: 1 });
  }
  return out;
}

/**
 * (item 2225) Optimize: the best swaps toward the goals, applied to a copy and shown as a diff to keep or undo.
 * @param {any} deck @param {any[]} pool @param {any} goals @param {any} [opts]
 */
export function optimize(deck, pool, goals, opts = {}) {
  const swaps = suggestSwaps(deck, pool, goals, { ...opts, limit: opts.limit ?? 10 });
  return { swaps, cards: applySwaps(deck.cards, swaps), diff: swaps.map(s => `−${s.cut.name} +${s.add.name} (${s.why})`) };
}

/**
 * (item 2226) Fix for me on the budget: swap the costliest nonland cards for cheaper ones in the same role until the
 * whole list fits under the ceiling, or nothing cheaper is left. @param {any} deck @param {any[]} pool
 * @param {number} ceiling @param {Map<string, number | null>} prices @param {any} [goals]
 */
export function fixBudget(deck, pool, ceiling, prices, goals = {}) {
  const cmd = deck.commanders[0];
  const ctx = { cmd, strategies: goals.strategies || [] };
  const priceOf = c => prices.get(c.name) ?? null;
  let total = deck.cards.reduce((a, e) => a + (priceOf(e.card) || 0) * e.qty, 0) + (priceOf(cmd) || 0);
  const start = total;
  const inDeck = new Set(deck.cards.map(e => e.card.name));
  const swaps = [];
  const dear = deck.cards.filter(e => priceOf(e.card) != null && !/\bbasic\b/i.test(e.card.typeLine || '')).sort((a, b) => (priceOf(b.card) || 0) - (priceOf(a.card) || 0));
  for (const e of dear) {
    if (!(ceiling > 0) || total <= ceiling) break;
    const p = priceOf(e.card) || 0;
    const land = isLand(e.card);
    const alt = pool.map(x => ({ ...x, price: x.price ?? priceOf(x.card) })).filter(x => !inDeck.has(x.card.name) && x.price != null && x.price < p / 3 && isLand(x.card) === land && (land || roleKey(x.card) === roleKey(e.card)))
      .sort((a, b) => fitOf(b.card, ctx) - fitOf(a.card, ctx))[0];
    if (!alt) continue;
    inDeck.add(alt.card.name);
    total += (alt.price || 0) - p;
    swaps.push({ add: alt.card, cut: e.card, why: `saves about $${Math.round(p - (alt.price || 0))}`, addPrice: alt.price, cutPrice: p, role: roleKey(e.card) });
  }
  return { swaps, cards: applySwaps(deck.cards, swaps), before: Math.round(start), after: Math.round(total), fits: !(ceiling > 0) || total <= ceiling };
}

/**
 * (item 2238) The mana curve before and after a change: one [before, after] pair per mana value (0 to 7+).
 * @param {{ card: any, qty: number }[]} entries @param {any[]} add @param {any[]} cut
 */
export function curveDelta(entries, add = [], cut = []) {
  const curve = list => { const c = Array(8).fill(0); for (const { card, qty } of list) if (!isLand(card)) c[Math.min(7, Math.floor(card.cmc ?? 0))] += qty; return c; };
  const before = curve(entries);
  const after = curve(applySwaps(entries, add.map((a, i) => ({ add: a, cut: cut[i] })).filter(s => s.cut)));
  return before.map((b, i) => ({ mv: i, before: b, after: after[i], text: b === after[i] ? `${b}` : `${b}→${after[i]}` }));
}

/**
 * (item 2230) A plain-words deck search: "sac outlets under $5", "ramp", "draw under 3 mana", "creatures",
 * "game changers", "removal". Returns the chips read and a test for a card (with its price, when known).
 * @param {string} text
 */
export function plainSearch(text) {
  const t = String(text || '').toLowerCase();
  const tests = [], chips = [];
  let m;
  /** @type {[RegExp, string, string][]} */
  const ROLE_SAYS = [[/\bramp\b|mana rocks?|dorks?/, 'ramp', 'Ramp'], [/\bdraw\b|card draw/, 'draw', 'Card draw'], [/removal|kill spells?|answers?/, 'removal', 'Removal'], [/wipes?|board wipes?|sweepers?/, 'wipe', 'Board wipes'], [/tutors?/, 'tutor', 'Tutors']];
  for (const [re, k, label] of ROLE_SAYS) if (re.test(t)) { tests.push(c => roleKey(c) === k); chips.push(label); }
  if (/sac(?:rifice)? outlets?/.test(t)) { tests.push(c => !!c.fx?.sacOutlet || /sacrifice (?:a|another) (?:creature|permanent|artifact)\s*:|, sacrifice (?:a|another) creature:/i.test(c.text || '')); chips.push('Sacrifice outlets'); }
  for (const [w, re] of /** @type {[string, RegExp][]} */ ([['creatures', /\bcreatures?\b/], ['instants', /\binstants?\b/], ['sorceries', /\bsorcer(?:y|ies)\b/], ['artifacts', /\bartifacts?\b/], ['enchantments', /\benchantments?\b/], ['lands', /\blands?\b(?! ?ramp)/], ['planeswalkers', /\bplaneswalkers?\b/]]))
    if (re.test(t)) { const ty = w.replace(/ies$/, 'y').replace(/s$/, ''); tests.push(c => new RegExp(`\\b${ty}\\b`, 'i').test(c.typeLine || '')); chips.push(w[0].toUpperCase() + w.slice(1)); }
  if (/game ?changers?|\bgc\b/.test(t)) { tests.push(c => !!c.gameChanger); chips.push('Game Changers'); }
  if ((m = t.match(/(?:under|below|less than|<)\s*\$\s*(\d+(?:\.\d+)?)/))) { const cap = +m[1]; tests.push((c, price) => price != null && price < cap); chips.push(`Under $${cap}`); }
  if ((m = t.match(/(?:under|below|less than)\s*(\d+)\s*mana/)) || (m = t.match(/mv\s*<\s*(\d+)/))) { const cap = +m[1]; tests.push(c => (c.cmc ?? 0) < cap); chips.push(`Under ${cap} mana`); }
  if ((m = t.match(/(\d+)\s*mana\b(?! or)/)) && !/under|below|less/.test(t)) { const v = +m[1]; tests.push(c => (c.cmc ?? 0) === v); chips.push(`${v} mana`); }
  // whatever is left is matched against names and text
  const words = t.replace(/sac(?:rifice)? outlets?|game ?changers?|card draw|board wipes?|mana rocks?|(?:under|below|less than)\s*\$?\s*\d+(?:\.\d+)?\s*(?:mana)?|\d+\s*mana|\$\s*\d+/g, ' ')
    .split(/\s+/).filter(w => w.length > 2 && !/^(ramp|draw|removal|wipes?|tutors?|creatures?|instants?|sorcer(?:y|ies)|artifacts?|enchantments?|lands?|planeswalkers?|the|and|with|for|cards?|outlets?|kill|spells?|answers?|sweepers?|dorks?|rocks?)$/.test(w));
  for (const w of words) { tests.push(c => `${c.name} ${c.text || ''} ${c.typeLine || ''}`.toLowerCase().includes(w)); chips.push(`"${w}"`); }
  return { chips, test: (/** @type {any} */ c, /** @type {number | null} */ price = null) => tests.every(f => f(c, price)) };
}

/** (item 2227) the save state line: "All changes saved" / "No changes yet" / "3 changes not saved" */
export function saveState(history, savedAt) {
  if (!history.length) return 'No changes yet';
  const n = history.length - savedAt;
  return n === 0 ? 'All changes saved' : n > 0 ? `${n} change${n === 1 ? '' : 's'} not saved` : 'Changed since saving';
}
