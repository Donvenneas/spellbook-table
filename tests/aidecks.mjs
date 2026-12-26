// Decks for the AI benchmark (tests/aibench.mjs), built from the 3,500-card snapshot by rules, not taken from anyone's list:
// each plan names its colors and what it wants, and gets the most-played cards that fit. The same snapshot always gives the
// same decks. The four built-in cEDH decks (golden-cards.json) stand in for the combo archetype.
import { readFileSync } from 'node:fs';
import { normalize } from '../public/js/scryfall.js';
import { parseText } from '../public/js/decks.js';
import { CEDH_PRESETS } from '../public/js/presets.js';

const read = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const has = (c, ...ks) => [...c.fx.spell, ...c.fx.etb].some(e => ks.includes(e.k));
const small = c => c.fx.type.creature && c.cmc <= 3 && (+c.power || 0) >= 2, big = c => c.fx.type.creature && c.cmc >= 5 && (+c.power || 0) >= 5;
const answer = c => has(c, 'remove', 'bounce', 'tuck') || (has(c, 'damage') && !c.fx.type.creature);
// name, color identity, commander wish, [what, how many] in order; ramp and lands are added to every deck
const PLANS = [
  ['Aggro', 'RW', c => c.cmc <= 4, [[small, 30], [c => c.fx.type.equipment || c.fx.anthem, 9], [answer, 10], [c => c.fx.type.creature && c.cmc <= 4, 8]]],
  ['Control', 'UB', c => c.cmc <= 6, [[c => has(c, 'counter'), 13], [c => has(c, 'wipe'), 5], [answer, 14], [c => has(c, 'draw'), 13], [c => big(c), 8]]],
  ['Value', 'BG', c => c.cmc <= 6, [[c => c.fx.type.creature && c.fx.etb.length, 22], [c => has(c, 'draw'), 10], [answer, 10], [c => c.fx.upkeep.length || c.fx.onCast, 6], [c => c.fx.type.creature, 6]]],
  ['Stompy', 'RG', c => c.cmc >= 4, [[big, 20], [c => c.fx.type.creature && c.fx.mana, 8], [answer, 8], [c => c.fx.type.creature && c.cmc >= 3, 14]]],
  ['Tokens', 'GW', c => c.cmc <= 6, [[c => has(c, 'token', 'tokens', 'createToken'), 18], [c => c.fx.anthem, 7], [c => c.fx.type.creature && c.cmc <= 4, 18], [answer, 9]]],
  ['Fliers', 'WU', c => c.cmc <= 6, [[c => c.fx.type.creature && c.fx.kw.has('flying'), 22], [c => has(c, 'counter'), 7], [answer, 9], [c => has(c, 'draw'), 8], [c => c.fx.type.creature, 6]]],
];

/** @returns {{ name: string, deck: { deckName: string, commanders: any[], cards: any[] } }[]} */
export function archetypes() {
  const cards = read('./cards-snapshot.json').map(normalize).filter(c => c.fx && !c.fx.unsupported?.length);
  const basics = { W: 'Plains', U: 'Island', B: 'Swamp', R: 'Mountain', G: 'Forest' };
  const basic = n => cards.find(c => c.name === n) || normalize({ id: n, oracle_id: n, name: n, layout: 'normal', mana_cost: '', cmc: 0, type_line: `Basic Land — ${n}`, oracle_text: `({T}: Add {${Object.keys(basics).find(k => basics[k] === n)}}.)`, colors: [], color_identity: [Object.keys(basics).find(k => basics[k] === n)], keywords: [] });
  return PLANS.map(([name, ci, lead, wants]) => {
    const fits = c => (c.color_identity || c.colorIdentity || c.ci || []).every(x => ci.includes(x));
    const pool = cards.filter(c => fits(c) && !c.fx.type.land), used = new Set(), deck = [];
    const commander = pool.find(c => c.fx.type.creature && /Legendary/.test(c.type_line || c.typeLine || c.type || '') && (c.color_identity || c.colorIdentity || c.ci).length === ci.length && lead(c));
    used.add(commander.name);
    const take = (f, n) => { for (const c of pool) { if (n <= 0) break; if (used.has(c.name) || !f(c)) continue; used.add(c.name); deck.push(c); n--; } };
    take(c => c.fx.mana && !c.fx.type.creature && c.cmc <= 3, 7);
    for (const [f, n] of wants) take(f, n);
    take(() => true, 63 - deck.length);
    const lands = cards.filter(c => c.fx.type.land && !c.fx.type.basic && fits(c) && c.fx.mana && (c.color_identity || c.colorIdentity || c.ci || []).length === 2).slice(0, 6);
    const left = 99 - 63 - lands.length, half = Math.ceil(left / 2);
    return { name, deck: { deckName: name, commanders: [commander], cards: [...deck.slice(0, 63), ...lands].map(card => ({ card, qty: 1 })).concat([{ card: basic(basics[ci[0]]), qty: half }, { card: basic(basics[ci[1]]), qty: left - half }]) } };
  });
}
/** The built-in cEDH decks, by their commanders' names */
export function combos() {
  const cards = read('./golden-cards.json'), find = n => { const k = n.toLowerCase(); return cards[k] || Object.values(cards).find(c => c.name.toLowerCase().split(' // ')[0] === k.split(' // ')[0]); };
  return CEDH_PRESETS.map(p => {
    const commanders = [], main = [];
    for (const e of parseText(p.list).entries) { const c = normalize(find(e.name)); if (e.commander) commanders.push(c); else main.push({ card: c, qty: e.qty }); }
    return { name: 'Combo', deck: { deckName: commanders.map(c => c.name).join(' & '), commanders, cards: main } };
  });
}
