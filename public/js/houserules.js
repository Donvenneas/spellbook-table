// Custom formats (Phase 8): a format of your own, built on one the game knows, with other life totals, hand size, players,
// deck rules, a ban list and a starting board.
//
// A custom format is written as a format key, "house:commander?l=30&h=5&…". The key goes wherever a format's name goes
// (the setup, replays, tournaments, batches, challenge links), so a game always carries the rules it was played by.
// Nothing here imports the format table: formats.js calls houseFormat with the base format.

/** Formats a custom one can be built on (not the ones with their own table: Kingdoms, planes, schemes, avatars, Momir) */
export const HOUSE_BASES = ['commander', 'commander1v1', 'duel', 'brawl', 'paupercommander', 'oathbreaker', 'tinyleaders', 'standard', 'pioneer', 'modern', 'legacy', 'vintage', 'pauper', 'premodern'];
export const HOUSE_LIMITS = /** @type {Record<string, [number, number]>} */ ({ life: [1, 200], hand: [1, 14], deck: [10, 250], copies: [1, 99], cmdDamage: [0, 99], poison: [1, 50], players: [2, 6], lands: [0, 5] });
const SHORT = /** @type {Record<string, string>} */ ({ life: 'l', hand: 'h', deck: 'd', copies: 'c', cmdDamage: 'g', poison: 'p', players: 's', lands: 'b' });
const MAX_NAMES = 100;

/** @typedef {{ base: string, name: string, life?: number, hand?: number, deck?: number, copies?: number, cmdDamage?: number, poison?: number, players?: number, lands?: number, freeMull?: boolean, exact?: boolean, any?: boolean, ban: string[], allow: string[] }} House */

const names = (/** @type {any} */ v) => [...new Set((Array.isArray(v) ? v : String(v || '').split(/[\n|]+/)).map(x => String(x).replace(/[\x00-\x1f<>]/g, '').replace(/^\d+x?\s+/, '').trim().slice(0, 80)).filter(Boolean))].slice(0, MAX_NAMES);

/** A custom format from anything (a form, a saved entry, a link): unknown fields are dropped, numbers kept in range
 * @param {any} raw @returns {House} */
export function cleanHouse(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  /** @type {any} */ const h = { base: HOUSE_BASES.includes(r.base) ? r.base : 'commander', name: String(r.name || '').replace(/[\x00-\x1f<>]/g, '').trim().slice(0, 40) };
  for (const [k, [lo, hi]] of Object.entries(HOUSE_LIMITS)) {
    if (r[k] === undefined || r[k] === null || r[k] === '') continue;
    const n = Math.round(+r[k]);
    if (Number.isFinite(n)) h[k] = Math.max(lo, Math.min(hi, n));
  }
  if (typeof r.freeMull === 'boolean') h.freeMull = r.freeMull;
  if (typeof r.exact === 'boolean') h.exact = r.exact;
  if (r.any === true) h.any = true;
  h.ban = names(r.ban);
  h.allow = names(r.allow).filter(n => !h.ban.includes(n));
  return h;
}

/** The format key that holds a custom format's rules @param {any} raw */
export function houseKey(raw) {
  const h = cleanHouse(raw), q = new URLSearchParams();
  if (h.name) q.set('n', h.name);
  for (const k of Object.keys(HOUSE_LIMITS)) if (/** @type {any} */ (h)[k] !== undefined) q.set(SHORT[k], String(/** @type {any} */ (h)[k]));
  if (h.freeMull !== undefined) q.set('m', h.freeMull ? '1' : '0');
  if (h.exact !== undefined) q.set('e', h.exact ? '1' : '0');
  if (h.any) q.set('a', '1');
  if (h.ban.length) q.set('x', h.ban.join('|'));
  if (h.allow.length) q.set('y', h.allow.join('|'));
  return `house:${h.base}?${q}`;
}
export const isHouse = (/** @type {any} */ key) => typeof key === 'string' && key.length < 12000 && /^house:[a-z0-9]+\?/.test(key) && HOUSE_BASES.includes(key.slice(6, key.indexOf('?')));

/** The rules in a key, or null when it isn't one @param {any} key @returns {House | null} */
export function parseHouse(key) {
  if (!isHouse(key)) return null;
  const q = new URLSearchParams(key.slice(key.indexOf('?') + 1));
  /** @type {any} */ const r = { base: key.slice(6, key.indexOf('?')), name: q.get('n') || '' };
  for (const [k, s] of Object.entries(SHORT)) if (q.has(s)) r[k] = q.get(s);
  if (q.has('m')) r.freeMull = q.get('m') === '1';
  if (q.has('e')) r.exact = q.get('e') === '1';
  if (q.get('a') === '1') r.any = true;
  r.ban = q.get('x') || ''; r.allow = q.get('y') || '';
  return cleanHouse(r);
}

/** The format a table with these rules plays @param {House} h @param {any} base the base format (formats.js) */
export function houseFormat(h, base) {
  const f = { ...base, house: h, base: h.base };
  f.name = h.name || `Custom ${base.name}`;
  if (h.life !== undefined) f.life = h.life;
  if (h.hand !== undefined) f.hand = h.hand;
  if (h.deck !== undefined) f.deck = h.deck;
  if (h.copies !== undefined) f.copies = h.copies;
  if (h.cmdDamage !== undefined && base.commander) f.cmdDamage = h.cmdDamage;
  if (h.poison !== undefined) f.poison = h.poison;
  if (h.players !== undefined) { f.seats = h.players; f.bo3 = h.players === 2; }
  if (h.lands) f.startLands = h.lands;
  if (h.freeMull !== undefined) f.freeMull = h.freeMull;
  if (h.exact !== undefined) f.exact = h.exact;
  if (h.any) f.anyCard = true;
  if (h.ban.length) f.ban = h.ban;
  if (h.allow.length) f.allow = h.allow;
  f.about = houseText(h, base);
  return f;
}

/** What is different from the base format, in words @param {House} h @param {any} base */
export function houseText(h, base) {
  const out = [];
  const add = (/** @type {any} */ v, /** @type {any} */ was, /** @type {string} */ t) => { if (v !== undefined && v !== was) out.push(t); };
  add(h.life, base.life, `${h.life} life`);
  add(h.hand, 7, `opening hands of ${h.hand}`);
  add(h.players, base.seats, `${h.players} players`);
  if (h.deck !== undefined && (h.deck !== base.deck || (h.exact !== undefined && h.exact !== !!base.exact))) out.push(`${(h.exact ?? base.exact) ? 'exactly' : 'at least'} ${h.deck} cards`);
  add(h.copies, base.copies, h.copies === 1 ? 'one of each card' : `up to ${h.copies} of each card`);
  if (base.commander) add(h.cmdDamage, base.cmdDamage, h.cmdDamage ? `${h.cmdDamage} commander damage` : 'no commander damage');
  add(h.poison, base.poison || 10, `${h.poison} poison counters`);
  if (h.lands) out.push(`${h.lands} land${h.lands === 1 ? '' : 's'} already in play`);
  add(h.freeMull, !!base.freeMull, h.freeMull ? 'first mulligan free' : 'no free mulligan');
  if (h.any) out.push('any card allowed');
  if (h.ban.length) out.push(`${h.ban.length} card${h.ban.length === 1 ? '' : 's'} banned here`);
  if (h.allow.length) out.push(`${h.allow.length} card${h.allow.length === 1 ? '' : 's'} allowed here`);
  return `${base.name} rules${out.length ? ` with ${out.join(', ')}` : ', unchanged'}`;
}

const nameIn = (/** @type {string[] | undefined} */ list, /** @type {string} */ name) => { const n = String(name || '').toLowerCase(), f = n.split(' // ')[0]; return !!list?.some(x => { const y = x.toLowerCase(); return y === n || y === f; }); };
export const houseBans = (/** @type {any} */ f, /** @type {string} */ name) => nameIn(f.ban, name);
export const houseAllows = (/** @type {any} */ f, /** @type {string} */ name) => nameIn(f.allow, name);

/** A deck built at random, made to fit a custom format: banned cards out, the size right, with the deck's own basic lands
 * @param {any} deck @param {any} f @returns {any} */
export function fitRandomDeck(deck, f) {
  if (!f.house) return deck;
  const basic = (/** @type {any} */ c) => /\bbasic\b/i.test(c.typeLine || '') && /\bland\b/i.test(c.typeLine || '');
  const cards = deck.cards.filter((/** @type {any} */ x) => !houseBans(f, x.card.name)).map((/** @type {any} */ x) => ({ ...x, qty: basic(x.card) ? x.qty : Math.min(x.qty, f.copies) }));
  const lands = cards.filter((/** @type {any} */ x) => basic(x.card));
  const size = () => (deck.commanders?.length || 0) + cards.reduce((/** @type {number} */ a, /** @type {any} */ x) => a + x.qty, 0);
  for (let i = 0; size() < f.deck && lands.length; i++) lands[i % lands.length].qty++;
  // (too many: spells and lands leave in turn, the least played spells first, so the mana stays in proportion)
  for (let i = 0; f.exact && size() > f.deck && i < 1000; i++) {
    const pool = i % 5 < 2 && lands.some((/** @type {any} */ x) => x.qty > 1) ? lands.filter((/** @type {any} */ x) => x.qty > 1) : cards.filter((/** @type {any} */ x) => !basic(x.card));
    const x = pool[pool.length - 1] || cards[cards.length - 1];
    if (--x.qty <= 0) cards.splice(cards.indexOf(x), 1);
  }
  return { ...deck, cards, sideboard: (deck.sideboard || []).filter((/** @type {any} */ x) => !houseBans(f, x.card.name)).map((/** @type {any} */ x) => ({ ...x, qty: Math.min(x.qty, f.copies) })) };
}
