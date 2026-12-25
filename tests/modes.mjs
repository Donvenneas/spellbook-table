// Every game mode on its own (Phase 8). For each format of formats.js: a legal deck passes the deck check, broken decks are
// refused for the right reason, a whole AI game is played to its end with that format's life, hands, seats and way to lose,
// and the same seed plays the same game again. Then custom formats (houserules.js), Limited (draft, sealed, cubes), the
// lessons and puzzles (each one won by its intended play), and best of three.
//   node tests/modes.mjs                 run them all (exit 1 on any failure)
//   node tests/modes.mjs vintage         only the tests whose name contains "vintage"
//   node tests/modes.mjs --report FILE   also write the compatibility matrix
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { card, scenario, P, find, settle, errors, logText, tgtPlayer, tgtObj } from './scenario.mjs';
import { Game, RULES } from '../public/js/engine.js';
import { Agent } from '../public/js/ai.js';
import { HumanAgent } from '../public/js/human.js';
import { normalize, randomConstructed } from '../public/js/scryfall.js';
import { FORMATS, formatOf, isFormat, baseKey, checkDeck, commanderOk } from '../public/js/formats.js';
import { HOUSE_BASES, HOUSE_LIMITS, cleanHouse, houseKey, parseHouse, isHouse, houseText, fitRandomDeck } from '../public/js/houserules.js';
import { checkInvariants } from '../public/js/invariants.js';
import { makeRng } from '../public/js/util.js';
import { makePack, runDraft, sealedPools, buildLimited, cubePacker, cubeNames, DECK_SIZE } from '../public/js/limited.js';
import { aiSideboard } from '../public/js/match.js';
import { dealRoles } from '../public/js/kingdoms.js';
import { momirSource } from '../public/js/momir.js';
import { slimAvatar, pickAvatars } from '../public/js/vanguard.js';
import { LESSONS, lessonPuzzle } from '../public/js/tutorial.js';
import { BUILT_IN, validPuzzle } from '../public/js/puzzles.js';
import { replayShapeProblem } from '../public/js/replaydata.js';

const args = process.argv.slice(2), ri = args.indexOf('--report');
const report = ri >= 0 ? args.splice(ri, 2)[1] : null;
const only = (args[0] || '').toLowerCase();
let failed = 0, ran = 0;
const matrix = /** @type {Record<string, any>} */ ({});
async function test(name, fn) {
  if (only && !name.toLowerCase().includes(only)) return;
  ran++;
  try { const note = await fn(); console.log(`  ok   ${name}${note ? ` — ${note}` : ''}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${e.stack?.split('\n').slice(0, process.env.LONG ? 99 : 3).join('\n       ')}`); }
}
const ok = (c, what) => { if (!c) throw new Error(what); };
const eq = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };

// ---------- decks from the saved card snapshot, legal in the format asked for
const SNAP = JSON.parse(readFileSync(new URL('./cards-snapshot.json', import.meta.url), 'utf8')).map(c => normalize({ ...c, image_uris: c.image_uris || {} }));
const BASIC = { W: 'Plains', U: 'Island', B: 'Swamp', R: 'Mountain', G: 'Forest' };
const land = n => ({ ...card(n), rarity: 'common' });
const isLand = c => /\bland\b/i.test(c.typeLine);
const legalIn = (c, f) => !f.legal || c.legalities?.[f.legal] === 'legal';
const cheap = c => (c.cmc || 0) >= 1 && (c.cmc || 0) <= 5 && !c.name.includes(' // ');
function deckFor(key, k = 0) {
  const f = formatOf(key), base = baseKey(key), rand = makeRng(900 + k);
  const shuffled = [...SNAP].sort((a, b) => (a.name < b.name ? -1 : 1)).map(c => [rand(), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const commanders = [];
  let colors = [['R', 'G'], ['W', 'B'], ['U', 'R'], ['G', 'W']][k % 4];
  if (f.commander) {
    const cmdr = base === 'oathbreaker' ? shuffled.find(c => /planeswalker/i.test(c.typeLine) && legalIn(c, f) && c.colorIdentity.length && commanderOk(c, key))
      : shuffled.find(c => /creature/i.test(c.typeLine) && c.colorIdentity.length === 2 && commanderOk(c, key) && (f.cmdRule === 'uncommon' || legalIn(c, f)) && (f.maxMv == null || c.cmc <= f.maxMv) && !c.name.includes(' // '));
    ok(cmdr, `no ${f.name} commander in the snapshot`);
    commanders.push(cmdr); colors = cmdr.colorIdentity;
    if (f.signature) commanders.push(shuffled.find(c => /\b(instant|sorcery)\b/i.test(c.typeLine) && legalIn(c, f) && c.colorIdentity.length && c.colorIdentity.every(x => colors.includes(x)) && cheap(c)));
  }
  const size = f.deck || 100, lands = f.lands || Math.round(size * 0.4), copies = Math.min(4, f.copies);
  const pool = shuffled.filter(c => !isLand(c) && cheap(c) && legalIn(c, f) && !commanders.includes(c) && c.colorIdentity.every(x => colors.includes(x)) && c.colorIdentity.length && (f.maxMv == null || c.cmc <= f.maxMv) && (!f.rarity || c.rarity === 'common'));
  // (six creatures to four other spells)
  const cr = pool.filter(c => /creature/i.test(c.typeLine)), ot = pool.filter(c => !/creature/i.test(c.typeLine));
  const cards = [];
  let left = size - lands - commanders.length;
  for (let i = 0; left > 0 && (cr.length || ot.length); i++) { const c = (i % 5 < 3 && cr.length ? cr : ot.length ? ot : cr).shift(); const q = Math.min(copies, left); cards.push({ card: c, qty: q }); left -= q; }
  const n = lands + left;
  colors.forEach((c, i) => cards.push({ card: land(BASIC[c]), qty: Math.floor(n / colors.length) + (i < n % colors.length ? 1 : 0) }));
  return { deckName: `${f.name} ${k + 1}`, commanders, cards, sideboard: [], format: key };
}
const PLANAR = JSON.parse(readFileSync(new URL('./planar-cards.json', import.meta.url), 'utf8'));
const AVATARS = JSON.parse(readFileSync(new URL('./vanguard-cards.json', import.meta.url), 'utf8')).map(slimAvatar);
const RAW = JSON.parse(readFileSync(new URL('./cards-snapshot.json', import.meta.url), 'utf8'));
const extras = (f, seed) => ({
  ...(f.planar ? { planar: { kind: f.planar, cards: PLANAR[f.planar].slice(0, 10) } } : {}),
  ...(f.vanguard ? { vanguard: pickAvatars(AVATARS, ['Gerrard', 'Serra Angel Avatar'], 2) } : {}),
  ...(f.momir ? { momir: { picks: [], source: momirSource(async () => RAW) } } : {}),
  ...(f.roles ? { roles: dealRoles(f.seats, makeRng(seed)) } : {}),
});
const decksOf = {};
const deckCached = (key, k) => ((decksOf[key] ||= [])[k] ||= deckFor(key, k));
async function play(key, seed, { seats = formatOf(key).seats, decks = null, maxRounds = 40 } = {}) {
  const f = formatOf(key);
  const broken = [];
  const g = new Game(Array.from({ length: seats }, (_, i) => { const d = decks ? decks[i % decks.length] : deckCached(key, i % 4); return { playerName: `P${i + 1}`, deckName: d.deckName, color: '#888', agent: new Agent(['aggressive', 'balanced', 'control', 'aggressive'][i % 4]), commanders: d.commanders, cards: d.cards }; }),
    { beat: async () => { if (!broken.length) broken.push(...checkInvariants(g)); } }, { seed, noLearning: true, format: key, maxRounds, ...extras(f, seed) });
  await g.run();
  const errs = errors(g);
  ok(!errs.length, `simulator errors: ${errs.slice(0, 2)}`);
  ok(!broken.length, `broken rules: ${broken.slice(0, 2).map(b => b.text || JSON.stringify(b))}`);
  ok(g.over, 'the game never ended');
  return { g, text: logText(g), hash: createHash('sha1').update(logText(g)).digest('hex').slice(0, 12) };
}

// ---------- every format
// (the two manual tables have no rules engine: manual only passes its deck check; Kingdoms is played by the engine too)
const ENGINE = Object.keys(FORMATS).filter(k => k !== 'manual' && k !== 'limited');
const LIFE = { commander: 40, standard: 20, pioneer: 20, modern: 20, legacy: 20, vintage: 20, pauper: 20, premodern: 20, brawl: 25, paupercommander: 30, duel: 20, commander1v1: 40, oathbreaker: 20, tinyleaders: 25, momir: 24, vanguard: 20, twohg: 30, archenemy: 20, planechase: 40, kingdoms: 40 };
for (const key of ENGINE) {
  const f = FORMATS[key];
  await test(`${key}: decks (a legal one passes, broken ones are named)`, async () => {
    eq(f.life, LIFE[key], 'starting life in the format table');
    const d = key === 'momir' ? { deckName: 'basics', commanders: [], cards: Object.values(BASIC).map(n => ({ card: land(n), qty: 12 })), sideboard: [] } : deckFor(key);
    decksOf[key] = key === 'momir' ? [d, d] : [d];
    eq(checkDeck(d, key), [], 'a legal deck');
    const change = fn => { const c = { ...d, commanders: [...d.commanders], cards: d.cards.map(x => ({ ...x })), sideboard: [] }; fn(c); return checkDeck(c, key).join(' '); };
    ok(/Deck has/.test(change(c => { c.cards[c.cards.length - 1].qty--; })), 'a deck one card short');
    if (f.exact) ok(/exactly/.test(change(c => { c.cards[c.cards.length - 1].qty++; })), 'a deck one card over');
    else ok(!change(c => { c.cards[c.cards.length - 1].qty += 5; }), 'a bigger deck is fine');
    if (f.copies < 99) ok(/More than/.test(change(c => { c.cards[0].qty = f.copies + 1; })), 'too many copies');
    if (f.legal && key !== 'momir') {
      const bad = RAW.find(c => ['not_legal', 'banned'].includes(c.legalities[f.legal]) && !c.name.includes(' // '));
      if (bad) ok(new RegExp(`Not legal in`).test(change(c => { c.cards.push({ card: normalize({ ...bad, image_uris: {} }), qty: 1 }); })), `${bad.name} isn't legal`);
      else ok(/Not legal in/.test(change(c => { const x = c.cards[0]; c.cards[0] = { ...x, card: { ...x.card, legalities: { ...x.card.legalities, [f.legal]: 'banned' } } }; })), 'a banned card');
    }
    if (f.commander) {
      ok(/need/.test(change(c => { c.commanders = []; })), 'no commander');
      const off = SNAP.find(c => c.colorIdentity.length && !c.colorIdentity.some(x => d.commanders[0].colorIdentity.includes(x)));
      ok(/color identity/.test(change(c => { c.cards.push({ card: off, qty: 1 }); })), 'off-color card');
      const bear = card('Grizzly Bears');
      if (key !== 'paupercommander') ok(!commanderOk(bear, key), 'an ordinary creature is no commander');
    }
    if (f.sideboard && f.sideboard < 99) ok(/Sideboard has/.test(change(c => { c.sideboard = [{ card: land('Island'), qty: f.sideboard + 1 }]; })), 'a sideboard too big');
    (matrix[key] ||= {}).decks = true;
  });
  await test(`${key}: a whole AI game by its own rules, the same twice`, async () => {
    if (key === 'momir') decksOf.momir ||= [0, 1].map(() => ({ deckName: 'basics', commanders: [], cards: Object.values(BASIC).map(n => ({ card: land(n), qty: 12 })) }));
    const a = await play(key, 81000);
    eq(a.g.players.length, f.seats, 'players');
    eq(a.g.startLife, f.life, 'starting life');
    if (!f.vanguard) ok(/keeps 7|mulligans/.test(a.text), 'hands of seven');
    if (f.commander) ok(/command zone/.test(a.text), 'commanders start in the command zone');
    if (f.teams) ok(/share 30 life/.test(a.text) && a.g.teams.length === 2, 'teams share life');
    if (f.planar === 'archenemy') ok(/is the archenemy \(40 life/.test(a.text) && a.g.teams[1].length === 3, 'one against three');
    if (f.planar === 'planechase') ok(/the game starts on/.test(a.text), 'a plane is face up');
    if (f.vanguard) ok(a.g.vg54, 'avatars in the command zone');
    if (f.momir) ok(a.g.players.some(p => p.battlefield.concat(p.graveyard, p.exile).length) && /Momir/.test(a.text), 'the Momir ability is used');
    if (f.roles) ok(a.g.kingdoms, 'roles dealt');
    // (a loaded replay has the picks already, so the second game gets a fresh list too)
    const b = await play(key, 81000);
    eq(b.hash, a.hash, 'the same seed plays the same game');
    (matrix[key] ||= {}).game = `${a.g.round} rounds`;
    return `${a.g.players.length} players, ${a.g.round} rounds, ${a.g.winner ? `won by ${a.g.winner.name}` : a.g.players.filter(p => !p.lost).length > 1 ? 'round limit' : 'ended'}`;
  });
  if (!f.momir) await test(`${key}: ways to lose (life, poison, commander damage)`, async () => {
    const n = f.seats;
    const g = await scenario(Array.from({ length: n }, () => ({ battlefield: ['Forest'], ...(f.commander ? { commander: 'Kenrith, the Returned King' } : {}) })), { format: key });
    const lost = async (i, set) => { set(P(g, i)); await settle(g); return P(g, i).lost; };
    if (!f.teams) {
      const lim = f.poison || 10;
      ok(!(await lost(1, p => { p.poison = lim - 1; })), `${lim - 1} poison is survived`);
      ok(!(await lost(1, p => { p.poison = 0; p.life = 1; })), '1 life is survived');
    }
    if (f.commander) {
      const src = P(g, 0).battlefield.find(o => o.isCommander);
      const over = f.cmdDamage || 21;
      ok(!(await lost(1, p => { p.life = 50; p.cmdDamage[src.iid] = over - 1; })), `${over - 1} commander damage is survived`);
      eq(await lost(1, p => { p.cmdDamage[src.iid] = over; }), f.cmdDamage > 0, f.cmdDamage ? `${over} commander damage loses` : `no commander damage rule in ${f.name}`);
    }
    if (n > 2 && !f.teams && !f.roles) ok(!g.over, 'the others play on');
    const g2 = await scenario(Array.from({ length: n }, () => ({ battlefield: ['Forest'], ...(f.commander ? { commander: 'Kenrith, the Returned King' } : {}) })), { format: key });
    P(g2, 1).life = 0; await settle(g2);
    ok(P(g2, 1).lost, '0 life loses');
    (matrix[key] ||= {}).lose = true;
  });
}
await test('vintage: restricted cards are one of a kind, across the sideboard too', async () => {
  const d = deckFor('vintage'), ring = SNAP.find(c => c.name === 'Sol Ring');
  eq(ring.legalities.vintage, 'restricted', 'Sol Ring is restricted');
  const with_ = (main, side) => checkDeck({ ...d, cards: [...d.cards, { card: ring, qty: main }], sideboard: side ? [{ card: ring, qty: side }] : [] }, 'vintage');
  eq(with_(1, 0), [], 'one copy');
  ok(/Restricted in Vintage \(one copy each\): Sol Ring/.test(with_(2, 0)), 'two copies');
  ok(/Restricted/.test(with_(1, 1)), 'one main, one side');
  ok(/Not legal in Legacy/.test(checkDeck({ ...d, cards: [...d.cards, { card: ring, qty: 1 }] }, 'legacy').join()), 'and banned in Legacy');
});
await test('vintage: a random deck never runs four of a restricted card', async () => {
  // (a scripted Scryfall: every search finds restricted cards first, as the real one does)
  const real = globalThis.fetch, json = d => new Response(JSON.stringify(d), { status: 200, headers: { 'Content-Type': 'application/json' } });
  const raw = c => ({ ...c, object: 'card', image_uris: {}, legalities: c.legalities }), restricted = RAW.filter(c => c.legalities.vintage === 'restricted');
  ok(restricted.length > 10, 'restricted cards in the snapshot');
  globalThis.fetch = /** @type {any} */ (async (url, o) => {
    if (/collection/.test(String(url))) return json({ object: 'list', data: JSON.parse(o.body).identifiers.map(i => raw({ ...RAW[0], name: i.name, type_line: `Basic Land — ${i.name}`, oracle_text: '', mana_cost: '', cmc: 0, id: i.name, oracle_id: i.name, legalities: { vintage: 'legal' } })) });
    const q = decodeURIComponent(String(url)), cr = !/-t:creature/.test(q) && /t:creature/.test(q), ld = /t:land -t:basic/.test(q);
    return json({ object: 'list', has_more: false, data: [...restricted, ...RAW.filter(c => c.legalities.vintage === 'legal')].filter(c => (ld ? /Land/.test(c.type_line) : /Creature/.test(c.type_line) === cr && !/Land/.test(c.type_line) && c.cmc <= 5)).slice(0, 900).map(raw) });
  });
  try { for (let s = 0; s < 4; s++) { const d = await randomConstructed(() => {}, FORMATS.vintage, makeRng(s)); const cards = d.cards.filter(x => x.card); ok(cards.length >= 9, 'spells found'); eq(checkDeck({ ...d, cards }, 'vintage').filter(w => /Restricted/.test(w)), [], d.deckName); } } finally { globalThis.fetch = real; }
});
await test('commander: partner pairs, two commanders without partner, three commanders', async () => {
  const mk = names => ({ deckName: 'x', commanders: names.map(n => normalize({ ...RAW.find(c => c.name === n), image_uris: {} })), cards: [{ card: land('Wastes'), qty: 100 - names.length }] });
  const partners = RAW.filter(c => /^Partner(?: \(|$)/m.test(c.oracle_text || '') && /Legendary Creature/.test(c.type_line)).slice(0, 2).map(c => c.name);
  const plain = RAW.filter(c => /Legendary Creature/.test(c.type_line) && !/partner|friends forever|background|companion/i.test(c.oracle_text || '') && !c.name.includes(' // ')).slice(0, 3).map(c => c.name);
  eq(partners.length, 2, 'partners in the snapshot');
  eq(checkDeck(mk(partners), 'commander'), [], `${partners.join(' and ')}`);
  ok(/can't be commanders together/.test(checkDeck(mk(plain.slice(0, 2)), 'commander')), 'no pairing');
  ok(/at most two/.test(checkDeck(mk(plain), 'commander')), 'three');
});
await test('commander tax: two more each time it is cast from the command zone', async () => {
  const g = await scenario([{ commander: 'Krenko, Tin Street Kingpin', commanderOut: false, battlefield: Array(9).fill('Mountain') }, { battlefield: ['Island'] }]);
  const c = P(g, 0).command[0];
  const taps = [];
  for (let k = 0; k < 2; k++) { const before = P(g, 0).battlefield.filter(o => o.tapped).length; await g.cast(P(g, 0), c, {}); while (g.stack.length) await g.resolveTop?.() ?? await settle(g); taps.push(P(g, 0).battlefield.filter(o => o.tapped).length - before); if (!k) { for (const o of P(g, 0).battlefield) o.tapped = false; g.move(c, 'command'); } }
  eq(taps, [3, 5], 'mana paid');
});

// ---------- custom formats
await test('house: any input becomes a safe key, and the key gives the rules back', async () => {
  const h = cleanHouse({ base: 'modern', name: 'Big <b>Hands</b>', life: '35', hand: 9, players: 3, poison: 5, ban: 'Shock\n2 Lightning Bolt\nShock', allow: ['Counterspell'], freeMull: true, junk: 1 });
  eq(h, { base: 'modern', name: 'Big bHands/b', life: 35, hand: 9, poison: 5, players: 3, freeMull: true, ban: ['Shock', 'Lightning Bolt'], allow: ['Counterspell'] }, 'cleaned');
  eq(parseHouse(houseKey(h)), h, 'round trip');
  for (const [k, [lo, hi]] of Object.entries(HOUSE_LIMITS)) { eq(cleanHouse({ [k]: -999 })[k], lo, `${k} low`); eq(cleanHouse({ [k]: 1e9 })[k], hi, `${k} high`); eq(cleanHouse({ [k]: 'x' })[k], undefined, `${k} nonsense`); }
  for (const bad of [null, '', 'house:', 'house:nope?l=3', 'house:kingdoms?l=3', 'house:commander', 'constructor', '__proto__', {}, `house:modern?x=${'a'.repeat(20000)}`]) { ok(!isFormat(bad), `not a format: ${String(bad).slice(0, 30)}`); eq(formatOf(bad).name, 'Commander', 'falls back to Commander'); }
  for (const b of HOUSE_BASES) { ok(isHouse(houseKey({ base: b })), b); const f = formatOf(houseKey({ base: b })); for (const k of ['life', 'seats', 'deck', 'copies', 'cmdDamage', 'legal', 'freeMull', 'commander']) eq(f[k], FORMATS[b][k], `unchanged ${b}: ${k}`); }
  eq(baseKey(houseKey({ base: 'duel' })), 'duel', 'base'); eq(baseKey('pauper'), 'pauper', 'a plain key is its own base');
});
await test('house: the deck check follows the custom size, copies, banned and allowed cards', async () => {
  const d = deckFor('modern'), shock = card('Shock');
  const key = x => houseKey({ base: 'modern', ...x });
  eq(checkDeck(d, key({})), [], 'unchanged');
  ok(/at least 80/.test(checkDeck(d, key({ deck: 80 }))), 'size');
  ok(/one copy/.test(checkDeck(d, key({ copies: 1 }))), 'copies');
  const first = d.cards[0].card.name;
  ok(checkDeck(d, key({ ban: [first] })).join().includes(`Banned at this table: ${first}`), 'banned here');
  ok(!commanderOk(card('Krenko, Tin Street Kingpin'), houseKey({ base: 'commander', ban: ['Krenko, Tin Street Kingpin'] })), 'a banned commander');
  const ring = SNAP.find(c => c.name === 'Sol Ring'), with_ = { ...d, cards: [...d.cards, { card: ring, qty: 1 }] };
  ok(/Not legal/.test(checkDeck(with_, key({}))), 'Sol Ring in Modern');
  eq(checkDeck(with_, key({ allow: ['sol ring'] })), [], 'allowed here');
  eq(checkDeck(with_, key({ any: true })), [], 'any card');
  ok(/Banned/.test(checkDeck(with_, key({ any: true, ban: ['Sol Ring'] }))), 'the ban list still counts');
  void shock;
});
await test('house: random decks are made to fit', async () => {
  for (const [base, x] of [['commander', { deck: 60, exact: true }], ['modern', { deck: 80 }], ['modern', { copies: 1 }], ['modern', { deck: 40, exact: true, copies: 2 }]]) {
    const d = deckFor(base), key = houseKey({ base, ...x, ban: [d.cards[0].card.name] });
    const fit = fitRandomDeck(d, formatOf(key));
    eq(checkDeck(fit, key), [], `${base} ${JSON.stringify(x)}`);
  }
});
await test('house: a three-player game with other life, hands, lands in play and no free mulligan', async () => {
  const key = houseKey({ base: 'commander', name: 'Quick three', players: 3, life: 25, hand: 5, lands: 2, cmdDamage: 10, freeMull: false });
  const seen = {};
  const decks = [0, 1, 2].map(k => deckFor('commander', k));
  const run = async () => {
    const r = await play(key, 82000, { decks });
    return r;
  };
  const a = await run(), b = await run();
  eq(b.hash, a.hash, 'the same twice');
  eq(a.g.players.length, 3, 'players');
  ok(/starts at 25 life/.test(a.text), 'life');
  eq((a.text.match(/starts with .* in play/g) || []).length, 3, 'lands in play');
  ok(/keeps [2-5]\b/.test(a.text) && !/keeps 7/.test(a.text), 'hands of five');
  void seen;
  const g = await scenario([{ commander: 'Kenrith, the Returned King' }, {}, {}], { format: key });
  const src = P(g, 0).battlefield.find(o => o.isCommander);
  P(g, 1).cmdDamage[src.iid] = 10; await settle(g);
  ok(P(g, 1).lost && !g.over, '10 commander damage loses, two play on');
});
await test('house: Modern for four (free for all) and Standard at 5 poison', async () => {
  const a = await play(houseKey({ base: 'modern', players: 4 }), 82100, { decks: [0, 1, 2, 3].map(k => deckFor('modern', k)) });
  eq(a.g.players.length, 4, 'players');
  const g = await scenario([{}, {}], { format: houseKey({ base: 'standard', poison: 5 }) });
  P(g, 1).poison = 5; await settle(g);
  ok(P(g, 1).lost, '5 poison');
  return `${a.g.round} rounds`;
});
for (const n of [2, 3, 5, 6]) await test(`house: Commander for ${n} players`, async () => {
  const a = await play(houseKey({ base: 'commander', players: n }), 82200 + n, { decks: [0, 1, 2, 3].map(k => deckFor('commander', k)), maxRounds: 25 });
  eq(a.g.players.length, n, 'players');
  return `${a.g.round} rounds`;
});
await test('house: a replay keeps the rules (its format is the key), and a wrong seat count is refused', async () => {
  const key = houseKey({ base: 'commander', players: 3 });
  const seat = i => ({ name: `P${i}`, style: 'balanced', deck: '1 Forest' });
  const shape = n => replayShapeProblem({ app: 'spellbook-table', version: 7, seed: 1, format: key, seats: Array.from({ length: n }, (_, i) => seat(i)) }, formatOf(key).seats);
  const three = shape(3), four = shape(4);
  ok(four && four !== three, `four seats refused: ${four}`);
  ok(!three, `three seats: ${three}`);
  ok(/3 players/.test(houseText(parseHouse(key), FORMATS.commander)), 'said in words');
});

// ---------- Limited
const POOL = SNAP.filter(c => !isLand(c) && c.colorIdentity.length <= 1 && cheap(c)).slice(0, 600).map(c => (c.fx ? c : { ...c, fx: card(c.name).fx }));
const limitedDeck = (pool, k) => {
  const d = buildLimited(pool), n = DECK_SIZE - d.cards.length;
  return { deckName: `Limited ${k}`, commanders: [], cards: [...[...new Set(d.cards)].map(c => ({ card: c, qty: d.cards.filter(x => x === c).length })), { card: land(BASIC[d.colors[0]]), qty: Math.ceil(n / 2) }, { card: land(BASIC[d.colors[1]]), qty: Math.floor(n / 2) }], sideboard: pool.filter(c => !d.cards.includes(c)).map(c => ({ card: c, qty: 1 })) };
};
await test('limited: a draft (packs passed left, right, left), decks of 40 and a game', async () => {
  const { analyzeCard } = await import('../public/js/effects.js');
  for (const c of POOL) c.fx ||= analyzeCard(c);
  let asked = 0;
  const picks = await runDraft(POOL, 8, 5, 0, (s, pack) => { asked++; return pack[0]; });
  const n = picks[0].length;
  ok(picks.every(p => p.length === n) && n >= 39 && asked === n, `every drafter picks ${n} cards, the person is asked each time`);
  eq(picks.map(p => p.map(c => c.name)), (await runDraft(POOL, 8, 5, 0, (s, pack) => pack[0])).map(p => p.map(c => c.name)), 'the same seed drafts the same');
  const decks = [1, 2].map(k => limitedDeck(picks[k], k));
  for (const d of decks) eq(checkDeck(d, 'limited'), [], d.deckName);
  ok(/Deck has/.test(checkDeck({ ...decks[0], cards: decks[0].cards.slice(1) }, 'limited')), 'a short deck');
  const a = await play('limited', 83000, { decks });
  eq(a.g.startLife, 20, 'life');
  matrix.limited = { decks: true, game: `${a.g.round} rounds`, lose: true };
  return `${n} picks each; ${a.g.round} rounds`;
});
await test('limited: sealed (six packs), and a cube never repeats a card', async () => {
  const pools = sealedPools(POOL, 2, 7);
  const one = makePack(POOL, makeRng(1)).length;
  ok(pools.every(p => p.length === one * 6), 'six packs each');
  const a = await play('limited', 83100, { decks: pools.map(limitedDeck) });
  ok(a.g.over, 'played');
  const cube = POOL.slice(0, 360), pack = cubePacker(cube, makeRng(3)), all = Array.from({ length: 24 }, pack).flat();
  eq(new Set(all).size, 360, 'every card once');
  eq(cubeNames('# list\n1 Shock\n2x Opt (XLN) 65\nMainboard\nCounterspell'), ['Shock', 'Opt', 'Counterspell'], 'cube list');
});
await test('best of three: the AI sideboards within the deck\'s size', async () => {
  const d = deckFor('modern'), side = SNAP.filter(c => !isLand(c) && legalIn(c, FORMATS.modern) && c.colorIdentity.every(x => 'RG'.includes(x)) && !d.cards.some(x => x.card.name === c.name)).slice(0, 5).map(c => ({ card: c, qty: 3 }));
  const r = aiSideboard({ ...d, sideboard: side }, SNAP.filter(c => /artifact creature/i.test(c.typeLine)).slice(0, 20));
  const deck = r.deck || r;
  eq(deck.cards.reduce((a, x) => a + x.qty, 0), 60, 'still 60 cards');
  eq(deck.sideboard.reduce((a, x) => a + x.qty, 0), 15, 'still 15 in the sideboard');
});

// ---------- lessons and puzzles: each one is won by the play it teaches
/** a person's seat that follows a script: each entry is [question, answer(opts, g)]; anything else is passed */
async function solve(pz, script, stopOpts = null) {
  ok(validPuzzle(pz), 'a valid board');
  const names = s => ['battlefield', 'hand', 'graveyard', 'library', 'libraryTop'].flatMap(z => (s[z] || []).map(e => (typeof e === 'string' ? e : e.name)));
  const asked = [], steps = [...script];
  let g = null;
  const pass = opts => { const b = opts.buttons || []; const x = b.find(y => /^(go to combat|end turn|pass|no|done|keep|continue|skip|ok)/i.test(y.label)) || b[b.length - 1]; return { button: x?.value }; };
  const ui = { panels: true, replaying: false, view: null, autoAnswers: new Map(), amend() {}, ask: async (text, opts) => {
    if (asked.length > 300) throw new Error(`stuck: ${asked.slice(-3).join(' / ')}`);
    asked.push(`${text.replace(/<[^>]+>/g, '').slice(0, 110)} [${(opts.buttons || []).map(x => x.label).join(' | ').slice(0, 160)}] ${JSON.stringify({ players: opts.players?.length ?? opts.players, ks: Object.keys(opts) })}`);
    if (steps.length && steps[0][0].test(text.replace(/<[^>]+>/g, ''))) { const a = steps.shift()[1](opts, g); if (a) return a; }
    return pass(opts);
  } };
  const you = new HumanAgent('balanced', ui, stopOpts || undefined);
  if (stopOpts) Object.assign(you, { hold: !!stopOpts.hold });
  g = new Game(pz.players.map((s, i) => { const list = names(s); return { playerName: s.name, deckName: 'board', color: '#888', agent: i ? new Agent('balanced') : you, commanders: s.commander ? [card(s.commander)] : [], cards: [...[...new Set(list)].map(n => ({ card: card(n), qty: list.filter(x => x === n).length })), { card: card('Wastes'), qty: 20 }] }; }),
    { beat: async () => {} }, { seed: 1, noLearning: true, puzzle: pz, format: pz.format || 'commander' });
  await g.run();
  ok(!errors(g).length, `simulator errors: ${errors(g)[0]}\n${asked.slice(-6).join("\n")}`);
  return { g, asked, left: steps.length };
}
const obj = (n, zone, i = 0) => (o, g) => { const x = g.players[i][zone].filter(y => y.card.name === n && !(zone === 'battlefield' && y.tapped)).pop(); if (!x) throw new Error(`${n} isn't there`); return { obj: x }; };
const b = re => o => { const x = o.buttons.find(y => re.test(y.label)); if (!x) throw new Error(`no button ${re}: ${o.buttons.map(y => y.label).join(' | ')}`); return { button: x.value }; };
const MAIN = /main phase/i, ATT = /Declare attackers/i, TGT = /target|choose|whom|where/i;
const player1 = (o, g) => (o.players?.length || !o.buttons?.some(x => /dummy|opponent/i.test(x.label)) ? { player: 1 } : b(/dummy|opponent/i)(o));
const attack = (...ns) => (o, g) => { const used = []; return { data: { attack: ns.map(n => { const x = g.players[0].battlefield.find(y => y.card.name === n && !used.includes(y)); used.push(x); return [x.iid, 1, null]; }) } }; };
const COMBAT = [MAIN, b(/go to combat/i)];
const PLAYS = {
  mana: [[MAIN, obj('Forest', 'hand')], [MAIN, obj('Grizzly Bears', 'hand')]],
  attack: [COMBAT, [ATT, attack('Hill Giant')]],
  block: [COMBAT, [ATT, attack('Grizzly Bears', 'Grizzly Bears')]],
  removal: [[MAIN, obj('Swords to Plowshares', 'hand')], [TGT, obj('Wall of Omens', 'battlefield', 1)], COMBAT, [ATT, attack('Hill Giant')]],
  trick: [[MAIN, obj('Giant Growth', 'hand')], [TGT, obj('Grizzly Bears', 'battlefield')], COMBAT, [ATT, attack('Grizzly Bears')]],
  command: [[MAIN, obj('Krenko, Tin Street Kingpin', 'command')]],
  fly: [COMBAT, [ATT, attack('Vampire Nighthawk')]],
  trigger: [[MAIN, obj('Shock', 'hand')], [TGT, player1], [MAIN, obj('Lava Spike', 'hand')], [TGT, player1]],
  stack: [[MAIN, obj('Lightning Bolt', 'hand')], [TGT, player1], [/respond|priority/i, obj('Reverberate', 'hand')], [/./, null], [/./, null]],
  priority: [[MAIN, obj('Lightning Bolt', 'hand')], [TGT, player1], [/Counterspell/i, obj('Negate', 'hand')]],
  cmddmg: [COMBAT, [ATT, attack('Kenrith, the Returned King')]],
  engine: [...['Grizzly Bears', 'Grizzly Bears', 'Grizzly Bears', 'Blood Artist'].flatMap(n => [[MAIN, obj('Goblin Bombardment', 'battlefield')], [/sacrifice/i, obj(n, 'battlefield')], [TGT, player1]])],
  exam: [[MAIN, obj('Lightning Bolt', 'hand')], [TGT, player1], [MAIN, obj('Lava Spike', 'hand')], [TGT, player1], [MAIN, obj('Shock', 'hand')], [TGT, player1]],
};
if (process.env.TRACE) globalThis.TRACE = true;
for (const l of LESSONS) await test(`lesson ${l.id}: won by the play it teaches, not by doing nothing`, async () => {
  const pz = lessonPuzzle(l), stop = l.hold ? { stops: {}, full: false, orderTriggers: false, hold: true } : null;
  const idle = await solve(pz, [], stop);
  ok(idle.g.winner !== idle.g.players[0], `ending the turn must not win it: ${idle.asked.join('\n  ')}\n${logText(idle.g)}`);
  const r = await solve(pz, (PLAYS[l.id] || []).filter(x => x[1]), stop);
  ok(r.g.winner === r.g.players[0], `not won.\nAsked:\n  ${r.asked.join('\n  ')}\n${logText(r.g).split('\n').slice(-12).join('\n')}`);
  if (l.id === 'priority') ok(/Counterspell/.test(logText(r.g)) && /Negate/.test(logText(r.g)), `the dummy must counter: ${logText(r.g)}`);
  if (l.id === 'stack') ok(/cop(y|ies)/i.test(logText(r.g)), 'the copy is made');
  return l.goal;
});

for (const pz of BUILT_IN) await test(`puzzle ${pz.name}: solvable, and not by passing`, async () => {
  const idle = await solve(pz, []);
  ok(idle.g.winner !== idle.g.players[0], 'passing must not win');
  // (Heliod and Ballista: X = 2, lifelink, then a ping for every counter the life gives back)
  const ping = [[MAIN, obj('Walking Ballista', 'battlefield')], [TGT, player1]];
  const sun = [[MAIN, obj('Walking Ballista', 'hand')], [/x\b|how much/i, b(/X = 2/)], [MAIN, obj('Heliod, Sun-Crowned', 'battlefield')], [TGT, obj('Walking Ballista', 'battlefield')], ...Array.from({ length: 25 }, () => ping).flat()];
  const r = await solve(pz, pz.name === 'Through the wall' ? [[MAIN, obj('Pacifism', 'hand')], [TGT, obj('Wall of Omens', 'battlefield', 1)], COMBAT, [ATT, attack('Grizzly Bears', 'Hill Giant')]] : pz.name === 'Sun-crowned' ? sun : PLAYS.exam);
  ok(r.g.winner === r.g.players[0], `not won: ${r.asked.join('\n  ')}\n${logText(r.g).split('\n').slice(-12).join('\n')}`);
});

if (report) {
  const row = k => { const f = FORMATS[k], m = matrix[k] || {}; return `| ${f.name} | ${f.manual && !f.roles ? '2–9' : f.minSeats ? `${f.minSeats}–${f.maxSeats}` : f.seats} | ${f.life} | ${f.exact ? 'exactly' : f.deck ? 'at least' : 'any'} ${f.deck || ''} | ${f.commander ? (f.cmdDamage ? `yes, ${f.cmdDamage} damage` : 'yes, no damage rule') : 'no'} | ${f.bo3 ? 'yes' : 'no'} | ${m.decks ? 'pass' : k === 'manual' ? 'takes any deck' : 'not run'} | ${m.game ? 'pass' : k === 'manual' ? 'no engine, by design' : 'not run'} | ${m.lose ? 'pass' : k === 'momir' ? 'tests/momir.mjs' : k === 'manual' ? 'by hand' : 'not run'} |`; };
  writeFileSync(report, `# Game modes: compatibility matrix\n\nWritten by \`node tests/modes.mjs --report\` at rules ${RULES}. "Pass" means the check ran and passed; a mode without passes is not called working.\n\n| Mode | Players | Life | Deck | Commander | Best of 3 | Deck check | AI game, twice the same | Ways to lose |\n|---|---|---|---|---|---|---|---|---|\n${Object.keys(FORMATS).map(row).join('\n')}\n`);
}
console.log(failed ? `\nGame modes: ${failed} of ${ran} FAILED.` : `\nGame modes: all ${ran} passed.`);
process.exit(failed ? 1 : 0);
