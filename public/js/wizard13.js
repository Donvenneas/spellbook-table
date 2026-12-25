// Deck Wizard (Round 12, third study, MANAFOLD-STUDY items 2204 to 2218, 2231, 2232): build a whole Commander deck
// around one commander from a short brief: strategies (its synergy themes and creature types), a playstyle (win plan,
// pace, table presence), a bracket target, a budget for the whole list, the mana base quality, the card pool and
// whether Universes Beyond cards come in. Every card picked carries the reason it is there.
// Pure functions: the window (deckwiz13.js) fetches the pool from Scryfall and passes it in, so the tests run them
// without a browser or a network. Our own design, names and wording; nothing copied. A built deck is an ordinary list:
// a game saves it like any other deck, so replays stay exact.
import { tagsOf, synergyBonus } from './synergy.js';
import { roleOf, THEME_NAMES } from './cmddraft.js';
import { cardBreaks, cleanRules } from './tablerules.js';

const isLand = c => !!c?.fx?.type?.land || /\bland\b/i.test(c?.typeLine || '');
const shortName = name => String(name || '').split(' // ')[0].split(',')[0].trim();
const WUBRG = 'WUBRG';
const sortColors = s => [...new Set(String(s).toUpperCase())].filter(c => WUBRG.includes(c)).sort((a, b) => WUBRG.indexOf(a) - WUBRG.indexOf(b)).join('');

// ---------- (2205) commander search by words
const COLOR_WORDS = {
  white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G', colorless: '',
  azorius: 'WU', dimir: 'UB', rakdos: 'BR', gruul: 'RG', selesnya: 'GW', orzhov: 'WB', izzet: 'UR', golgari: 'BG', boros: 'RW', simic: 'GU',
  esper: 'WUB', grixis: 'UBR', jund: 'BRG', naya: 'RGW', bant: 'GWU', abzan: 'WBG', jeskai: 'URW', sultai: 'BGU', mardu: 'RWB', temur: 'GUR',
};
// theme words → a chip and an oracle-text search (control and aggro are playstyles, not text)
const THEME_WORDS = {
  tokens: ['tokens', 'o:token'], token: ['tokens', 'o:token'], counters: ['counters', 'o:counter'], graveyard: ['graveyard', 'o:graveyard'],
  reanimator: ['graveyard', 'o:graveyard'], lifegain: ['lifegain', '(o:"gain" o:"life")'], artifacts: ['artifacts', 'o:artifact'],
  spells: ['spells', '(o:instant or o:sorcery)'], spellslinger: ['spells', '(o:instant or o:sorcery)'], sacrifice: ['sacrifice', 'o:sacrifice'],
  aristocrats: ['sacrifice', 'o:sacrifice'], landfall: ['landfall', 'o:landfall'], voltron: ['voltron', '(o:equip or o:aura)'],
  control: ['control', ''], aggro: ['aggro', ''], combo: ['combo', ''], midrange: ['midrange', ''],
};
/**
 * (item 2205) Read a commander search: colors ("esper", "mono red", "wub"), themes, a bracket ("B3", "bracket 3"), a
 * budget ("$150") and any other words (a creature type or a name), into a Scryfall query and removable chips.
 * @param {string} text
 */
export function parseQuery(text) {
  const out = { colors: null, themes: /** @type {string[]} */ ([]), playstyle: '', bracket: null, budget: null, words: /** @type {string[]} */ ([]), chips: /** @type {{ k: string, label: string }[]} */ ([]), query: '' };
  const toks = String(text || '').toLowerCase().replace(/[,;]/g, ' ').split(/\s+/).filter(Boolean);
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    let m;
    if (t === 'mono' && COLOR_WORDS[toks[i + 1]] !== undefined) { out.colors = COLOR_WORDS[toks[++i]]; continue; }
    if (COLOR_WORDS[t] !== undefined) { out.colors = sortColors((out.colors || '') + COLOR_WORDS[t]); continue; }
    if (/^[wubrg]{2,5}$/.test(t) && toks.length > 1) { out.colors = sortColors(t); continue; }
    if ((m = t.match(/^b([1-5])$/))) { out.bracket = +m[1]; continue; }
    if (t === 'bracket' && /^[1-5]$/.test(toks[i + 1] || '')) { out.bracket = +toks[++i]; continue; }
    if ((m = t.match(/^\$(\d+)$/)) || (m = t.match(/^(\d+)\$$/))) { out.budget = +m[1]; continue; }
    if (THEME_WORDS[t]) { const [k] = THEME_WORDS[t]; if (['control', 'aggro', 'combo', 'midrange'].includes(k)) out.playstyle = k; else if (!out.themes.includes(k)) out.themes.push(k); continue; }
    if (t.length > 1) out.words.push(t.replace(/[^a-z'-]/g, ''));
  }
  out.words = out.words.filter(Boolean);
  if (out.colors != null) out.chips.push({ k: 'colors', label: out.colors ? out.colors.split('').map(c => `{${c}}`).join('') : 'Colorless' });
  for (const t of out.themes) out.chips.push({ k: `theme:${t}`, label: t[0].toUpperCase() + t.slice(1) });
  if (out.playstyle) out.chips.push({ k: 'playstyle', label: out.playstyle[0].toUpperCase() + out.playstyle.slice(1) });
  if (out.bracket) out.chips.push({ k: 'bracket', label: `Bracket ${out.bracket}` });
  if (out.budget) out.chips.push({ k: 'budget', label: `Up to $${out.budget}` });
  for (const w of out.words) out.chips.push({ k: `word:${w}`, label: `"${w}"` });
  out.query = commanderQuery(out);
  return out;
}
const singular = w => w.replace(/ies$/, 'y').replace(/ves$/, 'f').replace(/(?<!s)s$/, '');
/** The Scryfall query for a read search (chips removed are left out by the caller before this) @param {any} q */
export function commanderQuery(q) {
  const parts = ['is:commander', 'legal:commander', 'game:paper', '-is:digital'];
  if (q.colors != null) parts.push(`id=${(q.colors || 'c').toLowerCase()}`);
  for (const t of q.themes) { const e = Object.values(THEME_WORDS).find(([k]) => k === t); if (e?.[1]) parts.push(e[1]); }
  if (q.bracket && q.bracket <= 2) parts.push('-is:gamechanger');
  // (a commander that costs less than a tenth of the whole budget leaves room for the rest)
  if (q.budget) parts.push(`usd<=${Math.max(1, Math.round(q.budget / 10))}`);
  for (const w of q.words) { const s = singular(w); parts.push(`(t:${s} or o:${s} or name:${w})`); }
  return parts.join(' ');
}
/** Drop one chip from a read search and give back the new query @param {any} q @param {string} k */
export function dropChip(q, k) {
  const n = { ...q, themes: [...q.themes], words: [...q.words] };
  if (k === 'colors') n.colors = null;
  else if (k === 'bracket') n.bracket = null;
  else if (k === 'budget') n.budget = null;
  else if (k === 'playstyle') n.playstyle = '';
  else if (k.startsWith('theme:')) n.themes = n.themes.filter(t => t !== k.slice(6));
  else if (k.startsWith('word:')) n.words = n.words.filter(w => w !== k.slice(5));
  n.chips = q.chips.filter(c => c.k !== k);
  n.query = commanderQuery(n);
  return n;
}

// ---------- (2206, 2207) strategies and how much of the deck fits each
const TRIBE_SKIP = new Set(['Legendary', 'Creature', 'Artifact', 'Enchantment', 'Planeswalker', 'Human', '—', 'Kindred', 'Tribal']);
/** The commander's creature types worth building around (Human is too common to count) */
export function tribesOf(cmd) {
  const sub = String(cmd?.typeLine || '').split(/[—-]/)[1] || '';
  return sub.split(/\s+/).map(s => s.trim()).filter(s => s && !TRIBE_SKIP.has(s)).slice(0, 2);
}
const plural = t => (/(?:f)$/.test(t) ? t.replace(/f$/, 'ves') : /(?:s|x|ch|sh)$/.test(t) ? `${t}es` : /[^aeiou]y$/.test(t) ? t.replace(/y$/, 'ies') : /man$/.test(t) ? t.replace(/man$/, 'men') : `${t}s`);
export const strategyName = key => (key.startsWith('tribe:') ? plural(key.slice(6)) : THEME_NAMES[key] || key);
/** Does a card fit a strategy key (a synergy tag or "tribe:Vampire") */
export function fitsStrategy(key, c) {
  if (!c) return false;
  if (key.startsWith('tribe:')) { const t = key.slice(6); return new RegExp(`\\b${t}s?\\b`, 'i').test(c.typeLine || '') || new RegExp(`\\b${t}s?\\b`, 'i').test(c.text || '') || (c.keywords || []).includes('Changeling'); }
  return tagsOf(c).has(key);
}
/**
 * (item 2206) The strategies a commander can build around, each with how many cards in its pool fit; the commander's
 * own creature types and themes first. @param {any} cmd @param {{ card: any }[]} pool
 */
export function strategiesFor(cmd, pool) {
  const keys = [...tribesOf(cmd).map(t => `tribe:${t}`), ...tagsOf(cmd), 'counters', 'tokens', 'graveyard', 'sacrifice', 'lifegain', 'artifacts', 'spells'];
  const own = new Set([...tribesOf(cmd).map(t => `tribe:${t}`), ...tagsOf(cmd)]);
  // (a creature type the commander's own text names comes first: Edgar Markov makes Vampires)
  const named = new Set(tribesOf(cmd).filter(t => new RegExp(`\\b${t}s?\\b`, 'i').test(cmd.text || '')).map(t => `tribe:${t}`));
  return [...new Set(keys)].map(key => ({ key, name: strategyName(key), count: pool.filter(x => fitsStrategy(key, x.card)).length, own: own.has(key), named: named.has(key) }))
    .filter(s => s.count >= 6 || s.own).sort((a, b) => (+b.named - +a.named) || (+b.own - +a.own) || b.count - a.count);
}
export const LEANS = { light: { label: 'Light', share: 8 }, balanced: { label: 'Balanced', share: 12 }, heavy: { label: 'Heavy', share: 22 } };
/**
 * (item 2207) "Vampires · about 12 cards": how many deck slots each chosen strategy takes at a lean, never more than
 * the pool has. @param {{ key: string, count: number }[]} chosen @param {string} lean
 */
export function coverage(chosen, lean = 'balanced') {
  const share = (LEANS[lean] || LEANS.balanced).share;
  return chosen.map(s => ({ key: s.key, name: strategyName(s.key), cards: Math.min(s.count, share), text: `${strategyName(s.key)} · about ${Math.min(s.count, share)} cards` }));
}

// ---------- (2208, 2232) playstyle, role targets and the land count
export const WIN_PLANS = { combat: 'Combat', combo: 'Combo', control: 'Control' };
export const PACES = { fast: { label: 'Fast', lands: 33, cap: 4, high: 4 }, midrange: { label: 'Midrange', lands: 36, cap: 6, high: 8 }, slow: { label: 'Slow', lands: 38, cap: 9, high: 14 } };
export const PRESENCES = {
  lowkey: { label: 'Low key', blurb: 'Answers first, threats late. Stay off the radar.' },
  straight: { label: 'Straight up', blurb: 'Flexible threats and answers. Play your own game.' },
  threatening: { label: 'Threatening', blurb: 'Pressure from the start. More threats, fewer answers.' },
};
/** (item 2208) the role targets a playstyle asks for @param {{ plan?: string, pace?: string, presence?: string }} style */
export function roleTargets(style = {}) {
  const t = { ramp: 10, draw: 10, removal: 8, wipe: 2, tutor: 0, creatures: 22 };
  if (style.plan === 'control') { t.draw += 2; t.removal += 3; t.wipe += 2; t.creatures -= 8; }
  if (style.plan === 'combo') { t.draw += 2; t.tutor = 4; t.creatures -= 6; }
  if (style.plan === 'combat') { t.creatures += 6; t.wipe = Math.max(1, t.wipe - 1); }
  if (style.pace === 'fast') { t.ramp -= 1; t.draw -= 1; }
  if (style.pace === 'slow') { t.ramp += 2; t.wipe += 1; }
  if (style.presence === 'lowkey') { t.removal += 2; t.wipe += 1; t.creatures -= 3; }
  if (style.presence === 'threatening') { t.removal -= 1; t.creatures += 4; }
  return t;
}
/**
 * (item 2232) The suggested land count with the sum shown: the pace's base, the curve, the ramp.
 * @param {{ pace?: string }} style @param {number} avgMv @param {number} ramp
 */
export function landCount(style = {}, avgMv = 3, ramp = 10) {
  const pace = PACES[style.pace || 'midrange'] || PACES.midrange;
  const curve = Math.round((avgMv - 3) * 2);
  const rampCut = Math.max(0, Math.floor((ramp - 10) / 3));
  const n = Math.max(30, Math.min(40, pace.lands + curve - rampCut));
  const why = [`${pace.label} pace: ${pace.lands}`, `${curve >= 0 ? '+' : '−'}${Math.abs(curve)} for an average mana value of ${avgMv.toFixed(2)}`];
  if (rampCut) why.push(`−${rampCut} for ${ramp} ramp cards`);
  if (n !== pace.lands + curve - rampCut) why.push(`kept between 30 and 40`);
  return { n, why, text: `${n} lands: ${why.join(', ')}` };
}

// ---------- (2209) the bracket target and what would push a deck past it
export const BRACKET_RULES = {
  1: { name: 'Exhibition', changers: 0, combos: 'none', mld: false, extra: 0, text: 'Ultra-casual and themed. No Game Changers, combos, chained extra turns or mass land denial.' },
  2: { name: 'Core', changers: 0, combos: 'none', mld: false, extra: 1, text: 'About a preconstructed deck. No Game Changers, no two-card combos, no mass land denial, extra turns not chained.' },
  3: { name: 'Upgraded', changers: 3, combos: 'late', mld: false, extra: 1, text: 'Up to three Game Changers. No two-card infinite combos before the late game. No mass land denial.' },
  4: { name: 'Optimized', changers: 99, combos: 'any', mld: true, extra: 99, text: 'High power. Anything legal goes.' },
  5: { name: 'cEDH', changers: 99, combos: 'any', mld: true, extra: 99, text: 'Competitive: built to win as fast and as surely as possible.' },
};
const MLD = /destroy all lands|each player sacrifices (?:all|five|four|three|x) lands|destroy all nonbasic lands/i;
const EXTRA = /take an extra turn/i;
/**
 * (item 2209) Why adding a card would push a list past its bracket target, or '' when it doesn't.
 * @param {any[]} cards the cards already in (commander included) @param {any} card @param {number} bracket
 * @param {(cards: any[]) => any[]} [combosIn]
 */
export function wouldPush(cards, card, bracket, combosIn) {
  const r = BRACKET_RULES[bracket];
  if (!r || bracket >= 4) return '';
  if (card.gameChanger && cards.filter(c => c.gameChanger).length >= r.changers) return r.changers ? `a fourth Game Changer (bracket ${bracket} allows ${r.changers})` : `a Game Changer (none in bracket ${bracket})`;
  if (MLD.test(card.text || '')) return `mass land denial (bracket 4 and up)`;
  if (EXTRA.test(card.text || '') && cards.filter(c => EXTRA.test(c.text || '')).length >= r.extra) return 'extra turns that could chain';
  if (combosIn) {
    const two = combosIn([...cards, card].map(c => ({ name: c.name }))).filter(k => k.pieces.length === 2 && k.pieces.some(p => p.toLowerCase() === card.name.toLowerCase()));
    if (two.length) {
      if (r.combos === 'none') return `a two-card combo (${two[0].pieces.join(' + ')})`;
      const mv = two[0].pieces.reduce((a, p) => a + ([...cards, card].find(c => c.name.toLowerCase() === p.toLowerCase())?.cmc ?? 0), 0);
      if (mv <= 6) return `an early two-card combo (${two[0].pieces.join(' + ')})`;
    }
  }
  return '';
}

// ---------- (2210, 2211, 2212, 2213) budget, mana base, card pool, Universes Beyond
export const BUDGETS = { 100: 'Budget: up to ~$100', 250: 'Casual: up to ~$250', 500: 'Mid: up to ~$500', 1000: 'High: up to ~$1,000', 2000: 'Collector: up to ~$2,000', 0: 'No ceiling' };
export const MANA_BASES = {
  basic: { label: 'Basic', blurb: 'Basics, Command Tower and the cheapest taplands', query: '(t:land -t:basic usd<=1)', max: 6 },
  good: { label: 'Good', blurb: 'Pain lands, check lands, slow lands and their kin', query: '(t:land -t:basic usd<=8)', max: 12 },
  optimized: { label: 'Optimized', blurb: 'Fetches, shocks, triomes and the original duals', query: '(t:land -t:basic)', max: 18 },
};
export const MANA_STEPS = ['optimized', 'good', 'basic'];
export const CARD_POOLS = {
  legal: { label: 'Legal', blurb: 'Commander-legal paper cards.', query: 'legal:commander game:paper -is:digital' },
  rule0: { label: 'Rule 0', blurb: 'Also banned cards, for a table that agrees (Rule 0).', query: '(legal:commander or banned:commander) game:paper -is:digital' },
  anything: { label: 'Anything', blurb: 'Also acorn and joke cards, for a table that agrees.', query: '(legal:commander or banned:commander or is:funny) -is:digital' },
};
export const POOL_STEPS = ['legal', 'rule0', 'anything'];
/** (item 2212) "Legal → Rule 0 → Anything": each step adds to the one before */
export const poolLine = key => POOL_STEPS.slice(0, POOL_STEPS.indexOf(key) + 1).map(k => CARD_POOLS[k].label).join(' → ');
/** (item 2213) a Universes Beyond card: Scryfall marks crossover printings with the triangle security stamp */
export const isUB = raw => raw?.security_stamp === 'triangle' || /universes ?beyond/i.test(raw?.promo_types?.join(' ') || '');
export const UB_QUERY = '-stamp:triangle';

// ---------- (2214) the deck's name
/** "Edgar Markov Vampires" from the commander and its first strategy */
export function suggestName(cmd, strategies = []) {
  const s = strategies[0];
  return `${shortName(cmd?.name)}${s ? ` ${strategyName(typeof s === 'string' ? s : s.key)}` : ''}`.slice(0, 60);
}

// ---------- (2204, 2231) the build
const ROLE_KEY = { Ramp: 'ramp', 'Card draw': 'draw', Removal: 'removal', Counterspell: 'removal', 'Board wipe': 'wipe', Tutor: 'tutor' };
export const roleKey = c => ROLE_KEY[roleOf(c)] || (c?.fx?.type?.creature || /\bcreature\b/i.test(c?.typeLine || '') ? 'creatures' : 'other');
const ROLE_WORDS = { ramp: 'Ramp', draw: 'Card draw', removal: 'Removal', wipe: 'Board wipe', tutor: 'Tutor' };

/**
 * How well a card fits a brief, 0 to 100: popularity (its place in the pool's EDHREC order) blended with how well it
 * fits the chosen strategies and the commander, by the Wizard's lean (0 staples, 1 theme cards).
 * @param {{ card: any, rank?: number | null }} x @param {number} i its place in the pool @param {number} of the pool's size
 * @param {{ cmd: any, strategies: string[], lean?: number }} brief
 */
export function cardScore(x, i, of, brief) {
  const pop = 1 - i / Math.max(1, of);
  const fits = brief.strategies.filter(k => fitsStrategy(k, x.card)).length;
  const theme = Math.min(1, fits * 0.7 + synergyBonus(x.card, [brief.cmd]) / 3);
  const lean = brief.lean ?? 0.5;
  return Math.round(100 * ((1 - lean) * pop + lean * theme));
}

/**
 * (item 2204) Build a whole list around a commander. pool: the nonland cards in its colors in EDHREC order
 * ([{ card, rank, price }]); lands: nonbasic land candidates in EDHREC order (same shape); basics: { W: card, … }.
 * brief: { cmd, strategies, plan, pace, presence, bracket, budget (whole list, 0 = none), manaBase, lean (0..1),
 * avoid (table rules), forced (card names that must go in, e.g. a combo's pieces) }.
 * Returns { entries: [{ card, qty, reason, role, price }], lands, landWhy, total, steps, warnings, targets }.
 * @param {any} brief @param {{ card: any, rank?: number | null, price?: number | null }[]} pool
 * @param {{ card: any, price?: number | null }[]} lands @param {Record<string, any>} basics
 * @param {{ combosIn?: (cards: any[]) => any[] }} [deps]
 */
export function assemble(brief, pool, lands, basics, deps = {}) {
  const cmd = brief.cmd;
  const avoid = cleanRules(brief.avoid || []);
  const bracket = brief.bracket || 4;
  const targets = roleTargets(brief);
  const steps = [], warnings = [];
  const ok = x => !isLand(x.card) && x.card.name !== cmd.name && !(avoid.length && cardBreaks(x.card).some(k => avoid.includes(k)));
  const cands = pool.filter(ok).map((x, i, all) => ({ ...x, score: cardScore(x, i, all.length, brief), role: roleKey(x.card) }));
  const byName = new Map(cands.map(x => [x.card.name, x]));
  const picked = [], have = () => [cmd, ...picked.map(p => p.card)];
  const counts = { ramp: 0, draw: 0, removal: 0, wipe: 0, tutor: 0, creatures: 0, other: 0 };
  const pace = PACES[brief.pace || 'midrange'] || PACES.midrange;
  let high = 0;
  const take = (x, reason) => { picked.push({ card: x.card, qty: 1, reason, role: x.role, price: x.price ?? null, score: x.score }); counts[x.role] = (counts[x.role] || 0) + 1; if ((x.card.cmc ?? 0) > pace.cap) high++; byName.delete(x.card.name); };
  const allowed = x => { const why = wouldPush(have(), x.card, bracket, deps.combosIn); if (why) return false; if ((x.card.cmc ?? 0) > pace.cap && high >= pace.high) return false; return true; };
  // the forced cards first (a combo's pieces): they may break the bracket, which is pointed out instead
  for (const name of brief.forced || []) {
    const x = byName.get(name) || cands.find(c => c.card.name.toLowerCase() === String(name).toLowerCase());
    if (!x || !byName.has(x.card.name)) continue;
    const why = wouldPush(have(), x.card, bracket, deps.combosIn);
    if (why) warnings.push(`${x.card.name} is ${why}; it stays in because you started from it.`);
    take(x, 'Combo piece you started from');
  }
  const avg0 = 3; // (the land count is set after the spells, from their real average)
  const landsGuess = landCount(brief, avg0, targets.ramp).n;
  const spellSlots = 99 - landsGuess;
  // the roles, by their targets, best fit first
  for (const role of ['ramp', 'draw', 'removal', 'wipe', 'tutor']) {
    const want = targets[role] || 0;
    const list = [...byName.values()].filter(x => x.role === role).sort((a, b) => b.score - a.score);
    for (const x of list) {
      if (counts[role] >= want || picked.length >= spellSlots) break;
      if (!allowed(x)) continue;
      take(x, `${ROLE_WORDS[role]} (${counts[role] + 1} of ${want})`);
    }
  }
  // then the strategies and the rest, by score; creatures up to the playstyle's count first
  const rest = [...byName.values()].sort((a, b) => b.score - a.score);
  for (const x of rest) {
    if (picked.length >= spellSlots) break;
    if (!byName.has(x.card.name) || !allowed(x)) continue;
    if (x.role === 'creatures' && counts.creatures >= targets.creatures + 6) continue;
    const fits = brief.strategies.filter(k => fitsStrategy(k, x.card));
    const reason = x.card.gameChanger ? `Game Changer${fits.length ? `; fits ${strategyName(fits[0])}` : ''}` : fits.length ? `Fits ${fits.map(strategyName).join(' and ')}` : x.score >= 50 ? 'A staple in these colors' : 'Fills the curve';
    take(x, reason);
  }
  if (picked.length < spellSlots) warnings.push(`Only ${picked.length} spells fit the brief; the rest are lands.`);
  // the lands, now that the curve is known
  const spells = picked.map(p => p.card);
  const avg = spells.length ? spells.reduce((a, c) => a + (c.cmc ?? 0), 0) / spells.length : 3;
  const lc = landCount(brief, avg, counts.ramp);
  const nLands = 99 - picked.length;
  let manaBase = brief.manaBase || 'good';
  const colors = (cmd.colorIdentity || []).filter(c => WUBRG.includes(c));
  const pickLands = mb => {
    const cap = colors.length <= 1 ? Math.min(4, MANA_BASES[mb].max) : MANA_BASES[mb].max;
    const priceCap = mb === 'basic' ? 1 : mb === 'good' ? 8 : Infinity;
    return lands.filter(x => isLand(x.card) && !/\bbasic\b/i.test(x.card.typeLine || '') && (x.price == null || x.price <= priceCap) && !(avoid.length && cardBreaks(x.card).some(k => avoid.includes(k))))
      .filter(x => !colors.length || !(x.card.produced || []).length || (x.card.produced || []).some(c => colors.includes(c) || c === 'C')).slice(0, cap);
  };
  let nonbasic = pickLands(manaBase);
  // (2210) the whole list against its budget: swap the costliest spells for cheaper ones in the same role, then step
  // the mana base down
  const priceOf = list => list.reduce((a, p) => a + (p.price || 0) * (p.qty || 1), 0);
  let total = priceOf(picked) + priceOf(nonbasic) + (brief.cmdPrice || 0);
  if (brief.budget > 0 && total > brief.budget) {
    const spare = [...byName.values()].filter(x => x.price != null).sort((a, b) => b.score - a.score);
    const dear = [...picked].filter(p => p.price != null && !(brief.forced || []).includes(p.card.name)).sort((a, b) => (b.price || 0) - (a.price || 0));
    for (const p of dear) {
      if (total <= brief.budget) break;
      const alt = spare.find(x => byName.has(x.card.name) && x.role === p.role && (x.price || 0) < (p.price || 0) / 3 && allowed(x));
      if (!alt) continue;
      picked.splice(picked.indexOf(p), 1);
      take(alt, `${p.reason} (in place of ${p.card.name}, for the budget)`);
      steps.push(`${p.card.name} → ${alt.card.name}: saves about $${Math.round((p.price || 0) - (alt.price || 0))}`);
      total = priceOf(picked) + priceOf(nonbasic) + (brief.cmdPrice || 0);
    }
    for (let k = MANA_STEPS.indexOf(manaBase) + 1; total > brief.budget && k < MANA_STEPS.length; k++) {
      manaBase = MANA_STEPS[k];
      nonbasic = pickLands(manaBase);
      total = priceOf(picked) + priceOf(nonbasic) + (brief.cmdPrice || 0);
      steps.push(`Mana base stepped down to ${MANA_BASES[manaBase].label} for the budget`);
    }
    if (total > brief.budget) warnings.push(`About $${Math.round(total)}, over the $${brief.budget} ceiling: the cheapest swaps ran out.`);
  }
  nonbasic = nonbasic.slice(0, Math.max(0, nLands - Math.max(colors.length * 3, 8)));
  const entries = [...picked.map(({ score, ...p }) => p),
    ...nonbasic.map(x => ({ card: x.card, qty: 1, reason: `Mana base (${MANA_BASES[manaBase].label})`, role: 'land', price: x.price ?? null }))];
  // basics split by the colored pips the spells ask for
  const pips = Object.fromEntries(colors.map(c => [c, 0]));
  for (const c of spells) for (const m of String(c.manaCost || '').matchAll(/\{([WUBRG])(?:\/[WUBRGP2])?\}/g)) if (m[1] in pips) pips[m[1]]++;
  const basicN = nLands - nonbasic.length;
  const sum = Object.values(pips).reduce((a, n) => a + n, 0);
  const keys = colors.length ? colors : ['C'];
  let given = 0;
  keys.forEach((c, i) => {
    const q = i === keys.length - 1 ? basicN - given : Math.round(basicN * (sum ? (pips[c] || 0) / sum : 1 / keys.length));
    given += q;
    const b = basics[c] || basics.C;
    if (b && q > 0) entries.push({ card: b, qty: q, reason: 'Basic land', role: 'land', price: 0 });
  });
  return { entries, lands: nLands, landWhy: lc, total: Math.round(total), steps, warnings, targets, manaBase, counts, avg };
}

/** A built deck as a loaded-deck object and as text @param {any} cmd @param {any[]} entries @param {string} name */
export function asDeck(cmd, entries, name) {
  const cards = entries.map(e => ({ card: e.card, qty: e.qty }));
  const text = ['Commander', `1 ${cmd.name}`, '', 'Deck', ...entries.map(e => `${e.qty} ${e.card.name}`)].join('\n');
  return { deck: { deckName: name, commanders: [cmd], cards, sideboard: [], warnings: [], format: 'commander' }, text };
}

/** (item 2216) the colors a combo needs: the union of its pieces' color identities @param {any[]} pieces cards */
export const comboColors = pieces => sortColors(pieces.flatMap(c => c.colorIdentity || []).join(''));

/**
 * (item 2302) "Most decks with this commander you have built or played sit in bracket 3": from our own data (the
 * library's About sections and the game history), never outside numbers. @param {{ commander: string, bracket: number }[]} seen
 * @param {string} commander
 */
export function popularBracket(seen, commander) {
  const n = new Map();
  for (const s of seen) if (s.bracket && String(s.commander).toLowerCase() === String(commander).toLowerCase()) n.set(s.bracket, (n.get(s.bracket) || 0) + 1);
  const top = [...n].sort((a, b) => b[1] - a[1])[0];
  if (!top) return null;
  const all = [...n.values()].reduce((a, b) => a + b, 0);
  return { bracket: top[0], share: Math.round((top[1] / all) * 100), of: all };
}
