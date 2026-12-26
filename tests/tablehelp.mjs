// Table helpers from the Round 12 study of online Commander tables (items 2101 to 2103), with real cards:
//   the opening-hand read (handread.js: lands, ramp, plays by turn three, colors, the commander's turn, a verdict),
//   table rules (tablerules.js: which cards and decks break each rule, two-card combos, old or odd saved lists),
//   and that a person's keep / mulligan question carries the read while its buttons stay as they were.
//   node tests/tablehelp.mjs [name filter]   (exit 1 on any failure)
import { card, scenario } from './scenario.mjs';
import { readHand, handReadHtml, costColors, isRamp } from '../public/js/handread.js';
import { TABLE_RULES, RULE_KEYS, cardBreaks, deckBreaks, breaksText, cleanRules } from '../public/js/tablerules.js';
import { combosIn } from '../public/js/combos.js';
import { HumanAgent } from '../public/js/human.js';
import { esc } from '../public/js/util.js';
import { Game } from '../public/js/engine.js';
import { Agent } from '../public/js/ai.js';
import { DEALS, tableDeal, cleanStart, arrangeDeal, rollTurnOrder } from '../public/js/opening12.js';
import { readFileSync } from 'node:fs';
import { normalize } from '../public/js/scryfall.js';
import { commanderPool, makePack, aiKeep, deckPanel, finishList, fitScore, popularity, roleOf, rng as draftRng, PACK_SIZE, KEEP } from '../public/js/cmddraft.js';
import { deckSummary, fitsTable, tableLine, builtVsPlays } from '../public/js/table12.js';
import { estimateBracket } from '../public/js/brackets.js';
import { boards, earnedFinishes, finishFor, deckRank } from '../public/js/records12.js';
import { prioStates, suggestedOrder } from '../public/js/tableview12.js';
import { outShort, reactionAllowed } from '../public/js/util.js';
import { look, presetOf, applyPreset } from '../public/js/look12.js';
import { parseQuery, dropChip, strategiesFor, coverage, roleTargets, landCount, wouldPush, assemble, asDeck, suggestName, tribesOf, fitsStrategy, poolLine, isUB, popularBracket, comboColors } from '../public/js/wizard13.js';
import { fitOf, liftTag, sortForYou, roleBars, suggestSwaps, applySwaps, optimize, fixBudget, curveDelta, plainSearch, saveState } from '../public/js/tune13.js';
import { subLevel, playsLike, manaVsPips, priceBySection, deckChips, winsByTurn, typeOf } from '../public/js/deckread13.js';
import { tableCard, groupByBracket, filterTables, paginate, packTable, unpackTable, tableFromLink, seatStatus, initials, cleanTableName, versionNote, recap } from '../public/js/lobby13.js';
import { packDeck, unpackDeck, deckFromHash } from '../public/js/share13.js';
import { board, numberOne, playerLevel, eventNow, countdown } from '../public/js/records12.js';
import { cardOfTheGame, lifeSeries, cmdDamageGrid, turnSummary, manaReady, styleWord, botLevel, tableTalk } from '../public/js/play14.js';
import { SIGILS, sigilsFor, sigilShown, unlockProgress, rankUp, seasonMarks, eventBonus, SLEEVES } from '../public/js/looks14.js';
import { LEVELS, levelLabel, hostSummary, cleanHostPrefs, nearestLevel, cleanWelcome } from '../public/js/host14.js';
import { budgetWord, playsByDeck, mostPlayed, preconShelf, builderInitials, filterShelf, surprise, preconIsUB } from '../public/js/shelves14.js';
import { quietNow, glossify, friendsChecklist, newSince, priceAge, staleLink, cleanOffers, PLAIN_BRACKETS } from '../public/js/help14.js';
import { BACKS, unlocked } from '../public/js/cosmetics.js';

const ok = (cond, what) => { if (!cond) throw new Error(what); };
const filter = (process.argv[2] || '').toLowerCase();
const tests = [];
const test = (name, fn) => tests.push({ name, fn });
const cards = names => names.map(n => card(n));
const lib = (lands, other) => [...Array(lands).fill('Forest'), ...Array(other).fill('Grizzly Bears')].map(n => card(n));

// ---------- opening-hand read
test('cost colors: plain, hybrid and Phyrexian symbols', () => {
  const a = costColors('{2}{G}{G}');
  ok(a.need.has('G') && a.need.size === 1, 'green needed');
  const b = costColors('{G/U}{2/W}{B/P}');
  ok(b.need.size === 0 && b.either.length === 1, 'hybrid is either color; two-brid and Phyrexian need no color');
});
test('ramp: rocks, dorks and land fetchers count, rituals and lands do not', () => {
  ok(isRamp(card('Sol Ring')) && isRamp(card('Llanowar Elves')) && isRamp(card('Cultivate')), 'rock, dork, land spell');
  ok(!isRamp(card('Forest')) && !isRamp(card('Lightning Bolt')), 'a land and a burn spell are not ramp');
});
test('no lands: mulligan', () => {
  const r = readHand({ hand: cards(['Grizzly Bears', 'Grizzly Bears', 'Llanowar Elves', 'Cultivate', 'Craterhoof Behemoth', 'Counterspell', 'Lightning Bolt']) });
  ok(r.verdict === 'mulligan' && !r.keep && r.lands === 0, `got ${r.verdict}`);
});
test('one land and no ramp: mulligan, but risky after two mulligans', () => {
  const hand = cards(['Forest', 'Grizzly Bears', 'Grizzly Bears', 'Craterhoof Behemoth', 'Avenger of Zendikar', 'Lightning Bolt', 'Counterspell']);
  ok(readHand({ hand }).verdict === 'mulligan', 'seven cards');
  ok(readHand({ hand: hand.slice(0, 5), mulligans: 2 }).verdict === 'risky', 'five cards after two mulligans');
});
test('six lands of seven: flood', () => {
  const r = readHand({ hand: cards(['Forest', 'Forest', 'Forest', 'Forest', 'Forest', 'Forest', 'Grizzly Bears']) });
  ok(r.verdict === 'mulligan' && /almost nothing/.test(r.why), r.why);
});
test('three lands, ramp and cheap plays: strong, with the commander turn', () => {
  const hand = cards(['Forest', 'Forest', 'Evolving Wilds', 'Llanowar Elves', 'Rampant Growth', 'Grizzly Bears', 'Craterhoof Behemoth']);
  const r = readHand({ hand, library: lib(33, 59), commanders: cards(['Lumra, Bellow of the Woods']) });
  ok(r.verdict === 'strong', `got ${r.verdict}: ${r.why}`);
  ok(r.lands === 3 && r.ramp === 2 && r.early === 3, `counts ${r.lands}/${r.ramp}/${r.early}`);
  ok(r.cmdTurn && r.cmdTurn >= 2 && r.cmdTurn <= 5, `Lumra (6 mana) about turn ${r.cmdTurn}`);
  ok(r.have.join('') === 'G', 'Evolving Wilds finds a land in the commander\'s colors');
});
test('two lands, no ramp: risky', () => {
  const r = readHand({ hand: cards(['Forest', 'Forest', 'Grizzly Bears', 'Craterhoof Behemoth', 'Avenger of Zendikar', 'Cultivate', 'Kodama\'s Reach']).filter(c => !isRamp(c)).concat(cards(['Time Warp', 'Counterspell'])) });
  ok(r.verdict === 'risky', `got ${r.verdict}: ${r.why}`);
});
test('lands that miss the cheap spells\' colors: risky', () => {
  const r = readHand({ hand: cards(['Forest', 'Forest', 'Forest', 'Counterspell', 'Lightning Bolt', 'Time Warp', 'Control Magic']) });
  ok(r.verdict === 'risky' && r.missing.includes('U') && r.missing.includes('R'), `got ${r.verdict}, missing ${r.missing}`);
});
test('the commander turn follows the lands left in the library', () => {
  const hand = cards(['Forest', 'Forest', 'Forest', 'Grizzly Bears', 'Grizzly Bears', 'Grizzly Bears', 'Grizzly Bears']);
  const cmd = cards(['Lumra, Bellow of the Woods']);
  const rich = readHand({ hand, library: lib(60, 30), commanders: cmd }).cmdTurn;
  const poor = readHand({ hand, library: lib(5, 85), commanders: cmd }).cmdTurn;
  ok(rich && (!poor || poor > rich), `land-rich library turn ${rich}, land-poor ${poor}`);
});
test('the read as HTML: tiles, verdict, escaped names, the free mulligan', () => {
  const r = readHand({ hand: cards(['Forest', 'Forest', 'Forest', 'Grizzly Bears', 'Llanowar Elves', 'Grizzly Bears', 'Cultivate']), commanders: cards(['Lumra, Bellow of the Woods']), freeMull: true });
  const html = handReadHtml({ ...r, cmdName: '<b>x</b>' }, esc);
  ok(html.includes('hr-strong') || html.includes('hr-solid'), 'verdict class');
  ok(html.includes('plays by T3') && html.includes('commander'), 'tiles');
  ok(!html.includes('<b>x</b>') && html.includes('&lt;b&gt;x&lt;/b&gt;'), 'names escaped');
  ok(/first mulligan is free/.test(html), 'free mulligan noted');
});
test('a person\'s keep question carries the read; the buttons are unchanged', async () => {
  const g = await scenario([{ hand: ['Forest', 'Forest', 'Grizzly Bears'], filler: 20 }, {}]);
  const p = g.players[0];
  let asked = null;
  const agent = new HumanAgent('balanced', { ask: async (text, opts) => { asked = { text, opts }; return { button: true }; } });
  const keep = await agent.keepHand(g, p);
  ok(keep === true, 'keeps');
  ok(asked && /Opening hand/.test(asked.text) && /hand-read/.test(asked.text), 'the read is in the question');
  ok(asked.opts.buttons.length === 2 && asked.opts.buttons[0].label === 'Keep' && asked.opts.buttons[0].primary && !asked.opts.buttons[1].primary, 'Keep stays the main button (an absent seat takes it)');
});

// ---------- table rules
test('each rule finds its cards', () => {
  const has = (n, k) => ok(cardBreaks(card(n)).includes(k), `${n} should break ${k} (got ${cardBreaks(card(n)).join(', ') || 'none'})`);
  has('Winter Orb', 'denial');
  has('Blood Moon', 'denial');
  has('Time Warp', 'extraTurns');
  has('Control Magic', 'theft');
  has('Act of Treason', 'theft');
  has('Threaten', 'theft');
  has('Expropriate', 'theft');
  has('Underworld Dreams', 'punisher');
});
test('ordinary cards break nothing', () => {
  for (const n of ['Forest', 'Sol Ring', 'Llanowar Elves', 'Cultivate', 'Grizzly Bears', 'Counterspell', 'Lightning Bolt', 'Rhystic Study', 'Craterhoof Behemoth', 'Avenger of Zendikar', 'Command Tower']) {
    ok(!cardBreaks(card(n)).length, `${n} broke ${cardBreaks(card(n)).join(', ')}`);
  }
});
test('a Scryfall record is read too (random decks test those)', () => {
  ok(cardBreaks({ name: 'X', oracle_text: 'Target opponent mills ten cards.' }).includes('mill'), 'mill from oracle_text');
  ok(cardBreaks({ name: 'Y', card_faces: [{ oracle_text: 'Flip a coin.' }, { oracle_text: '' }] }).includes('chaos'), 'chaos from a face');
  ok(!cardBreaks({ name: 'Z', oracle_text: 'Mill three cards.' }).includes('mill'), 'milling yourself is fine');
});
test('a deck: the rules it breaks, with the cards, combos through the combo book', () => {
  const deck = { commanders: [card('Atraxa, Praetors\' Voice')], cards: cards(['Winter Orb', 'Time Warp', 'Thassa\'s Oracle', 'Demonic Consultation', 'Sol Ring']).map(c => ({ card: c, qty: 1 })) };
  const all = deckBreaks(deck, RULE_KEYS, combosIn);
  const keys = all.map(b => b.key);
  ok(keys.includes('denial') && keys.includes('extraTurns'), `got ${keys}`);
  if (combosIn([card('Thassa\'s Oracle'), card('Demonic Consultation')]).some(c => c.pieces.length === 2)) ok(keys.includes('combos'), 'the two-card combo is found');
  ok(!deckBreaks(deck, [], combosIn).length, 'no rules, nothing broken');
  ok(/^Against the table rules: /.test(breaksText(all)) && breaksText([]) === '', 'the sentence');
});
test('saved preferences are cleaned', () => {
  ok(cleanRules(['theft', 'nonsense', 'mill']).join() === 'mill,theft', 'known keys, in order');
  ok(cleanRules(null).length === 0 && cleanRules('theft').length === 0, 'not a list');
  ok(RULE_KEYS.every(k => TABLE_RULES[k].label && TABLE_RULES[k].blurb), 'every rule has a label and a blurb');
});


// ---------- the start of a game (items 2104, 2130)
class Keeper extends Agent { keepHand() { return true; } }
// A land-poor deck (10 Forests, a Sol Ring and 88 Grizzly Bears) and Lumra, so an honest shuffle rarely deals 3 lands
function poorSeats(n = 4) {
  return Array.from({ length: n }, (_, i) => ({ playerName: `P${i + 1}`, deckName: 'poor', color: '#888', agent: new Keeper('balanced'), commanders: [card('Lumra, Bellow of the Woods')],
    cards: [{ card: card('Forest'), qty: 10 }, { card: card('Sol Ring'), qty: 1 }, { card: card('Grizzly Bears'), qty: 88 }] }));
}
async function started(start12, seed = 7) {
  const g = new Game(poorSeats(), { beat: async () => {} }, { seed, noLearning: true, format: 'commander', start12 });
  await g.setup();
  return g;
}
const lands = p => p.hand.filter(o => o.fx.type.land).length;
test('deal vote: most votes, ties to the less generous, abstentions', () => {
  ok(tableDeal([]) === 'honest' && tableDeal([null, undefined]) === 'honest', 'no votes');
  ok(tableDeal(['lands3', null, null]) === 'lands3', 'one vote, others abstain');
  ok(tableDeal(['rock', 'lands3']) === 'lands3', 'tie goes to the less generous');
  ok(tableDeal(['rock', 'rock', 'lands3']) === 'rock', 'most votes');
  ok(tableDeal(['bogus']) === 'honest', 'unknown deals ignored');
  ok(cleanStart(null) === null && cleanStart({ deal: 'honest', roll: false }) === null, 'nothing chosen: null');
  ok(cleanStart({ deal: 'x', roll: 1 })?.deal === 'honest' && cleanStart({ deal: 'x', roll: 1 }).roll === true, 'cleaned');
});
test('three lands: every opening hand has at least three', async () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const g = await started({ deal: 'lands3', roll: false }, seed);
    ok(g.players.every(p => lands(p) >= 3), `seed ${seed}: ${g.players.map(lands)}`);
    ok(g.players.every(p => p.hand.length + p.library.length === 99), 'no card lost or added');
  }
});
test('two lands and a rock', async () => {
  const g = await started({ deal: 'rock', roll: false }, 3);
  ok(g.players.every(p => lands(p) >= 2 && p.hand.some(o => o.card.name === 'Sol Ring')), g.players.map(p => p.hand.map(o => o.card.name).join('/')).join(' | '));
});
test('three in your colors uses the commander\'s colors', async () => {
  const g = await started({ deal: 'color3', roll: false }, 9);
  ok(g.players.every(p => lands(p) >= 3), `${g.players.map(lands)}`);
});
test('the deal is the same every time for a seed (replays deal the same)', async () => {
  const a = await started({ deal: 'lands3', roll: true }, 11), b = await started({ deal: 'lands3', roll: true }, 11);
  ok(a.players.map(p => p.hand.map(o => o.card.name).join()).join('|') === b.players.map(p => p.hand.map(o => o.card.name).join()).join('|'), 'same hands');
  ok(a.active === b.active && JSON.stringify(a.turnRoll12) === JSON.stringify(b.turnRoll12), 'same rolls');
});
test('no start choices: the game starts exactly as before', async () => {
  const a = await started(null, 5), b = await started({ deal: 'honest', roll: false }, 5);
  ok(a.start12 === null && b.start12 === null, 'nothing kept');
  ok(a.active === b.active && a.players.map(p => p.hand.map(o => o.iid).join()).join('|') === b.players.map(p => p.hand.map(o => o.iid).join()).join('|'), 'same hands and first player');
  ok(a.turnRoll12 === null, 'no roll');
});
test('d20 turn order: highest goes first, ties roll again, logged', async () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const g = await started({ deal: 'honest', roll: true }, seed);
    const r = g.turnRoll12;
    ok(r && r.rounds.length >= 1, 'rolled');
    const last = r.rounds[r.rounds.length - 1];
    const top = Math.max(...last.map(x => x.roll));
    ok(last.filter(x => x.roll === top).length === 1 && last.find(x => x.roll === top).seat === g.active, `seed ${seed}: the single highest goes first`);
    for (let k = 1; k < r.rounds.length; k++) {
      const prev = r.rounds[k - 1], hi = Math.max(...prev.map(x => x.roll));
      ok(r.rounds[k].map(x => x.seat).join() === prev.filter(x => x.roll === hi).map(x => x.seat).join(), 'only the tied players roll again');
    }
    ok(r.rounds.flat().every(x => x.roll >= 1 && x.roll <= 20), 'd20');
    ok(g.logEntries.some(e => /Turn order, d20/.test(e.html)) && g.logEntries.some(e => /rolled highest and goes first/.test(e.html)), 'logged');
  }
  const forced = rollTurnOrder({ rand: (() => { const q = [0.95, 0.95, 0.1, 0.5, 0.2]; return () => q.shift() ?? 0.3; })() }, [0, 1, 2]);
  ok(forced.rounds.length === 2 && forced.rounds[1].length === 2 && forced.first === 0, 'a tie between seats 0 and 1 is rolled again');
});
test('a best-of-three first player is kept over the roll', async () => {
  const g = new Game(poorSeats(2), { beat: async () => {} }, { seed: 3, noLearning: true, format: 'commander', firstPlayer: 1, start12: { deal: 'honest', roll: true } });
  await g.setup();
  ok(g.active === 1 && g.turnRoll12 === null, 'chosen player goes first, no roll');
});
test('the keep question names the deal and the free mulligan', async () => {
  const g = await scenario([{ hand: ['Forest', 'Forest', 'Grizzly Bears'], filler: 20 }, {}]);
  g.start12 = { deal: 'lands3', roll: false };
  let asked = null;
  const agent = new HumanAgent('balanced', { ask: async (text, opts) => { asked = { text, opts }; return { button: true }; } });
  await agent.keepHand(g, g.players[0]);
  ok(/Deal: Three lands/.test(asked.text), 'deal named');
  ok(/hr-fan/.test(asked.text), 'the hand is fanned');
  ok(asked.opts.buttons[1].label === 'Mulligan (free)', `second button: ${asked.opts.buttons[1].label}`);
  ok(/data-plain="[^"]+"/.test(asked.text), 'a plain line for friends');
});

// ---------- Commander Draft (items 2196 to 2200), with a stand-in for Scryfall over the saved snapshot
const SNAP = JSON.parse(readFileSync(new URL('./cards-snapshot.json', import.meta.url), 'utf8'));
const fakeSf = async path => {
  const q = decodeURIComponent(path.split('q=')[1] || '');
  const id = (q.match(/id<=(\w+)/) || [])[1] || 'wubrg';
  const allowed = new Set(id.toUpperCase().split(''));
  const data = SNAP.filter(c => !/Land/.test(c.type_line || '') && (c.color_identity || []).every(x => allowed.has(x)) && c.legalities?.commander !== 'banned').map((c, i) => ({ ...c, edhrec_rank: c.edhrec_rank ?? i + 1, legalities: c.legalities || {}, image_uris: c.image_uris || {} }));
  return { data, has_more: false };
};
const norm = raw => normalize({ ...raw, legalities: raw.legalities || {}, image_uris: raw.image_uris || {} });
test('draft: a commander\'s pool, themes, packs of twelve, keep five, a 100-card list', async () => {
  const cmd = card('Lumra, Bellow of the Woods');
  const { themes, pool } = await commanderPool(cmd, { sf: fakeSf, normalize: norm });
  ok(pool.length > 100 && pool.every(x => (x.card.colorIdentity || []).every(c => c === 'G')), `pool in Lumra's colors (${pool.length})`);
  ok(themes.length >= 3 && themes.some(t => t.key === 'staples'), `themes ${themes.map(t => t.key)}`);
  const st = { cmd, themes, pool, picks: [], shown: [] };
  const r = draftRng(42);
  for (let k = 0; k < 13; k++) {
    const pk = makePack(st, k, r);
    ok(pk.cards.length === PACK_SIZE && new Set(pk.cards.map(x => x.card.name)).size === PACK_SIZE, `pack ${k + 1}: twelve different cards`);
    ok(pk.cards.every(x => !st.picks.some(c => c.name === x.card.name)), 'nothing already picked');
    const keep = aiKeep(pk, cmd, st.picks);
    ok(keep.length === KEEP, 'keeps five');
    st.picks.push(...keep);
  }
  ok(new Set(st.picks.map(c => c.name)).size === 65, 'sixty-five different picks');
  const d = deckPanel(st);
  ok(d.picks === 65 && d.curve.reduce((a, n) => a + n, 0) === 65 && d.roles.length === 4, 'the deck panel counts');
  const text = finishList(cmd, st.picks, []);
  const total = text.split('\n').map(l => +(l.match(/^(\d+) /) || [0, 0])[1]).reduce((a, n) => a + n, 0);
  ok(total === 100 && /^Commander\n1 Lumra/.test(text) && /\d+ Forest$/m.test(text), `a 100-card list (${total})`);
});
test('draft: table rules leave cards out of every pack; helpers read sensibly', async () => {
  const cmd = card('Atraxa, Praetors\' Voice');
  const { pool } = await commanderPool(cmd, { sf: fakeSf, normalize: norm }, ['extraTurns', 'theft']);
  ok(!pool.some(x => ['Time Warp', 'Control Magic', 'Expropriate'].includes(x.card.name)), 'extra turns and theft left out');
  ok(roleOf(card('Sol Ring')) === 'Ramp' && roleOf(card('Swords to Plowshares')) === 'Removal' && roleOf(card('Wrath of God')) === 'Board wipe' && roleOf(card('Counterspell')) === 'Counterspell', 'roles');
  ok(popularity(1) === 'top 1%' && popularity(3000) === 'top 10%' && popularity(null) === '', 'popularity');
  const f = fitScore(card('Grizzly Bears'), cmd, []);
  ok(f >= 0 && f <= 100, 'fit 0-100');
});

// ---------- table and deck helpers (items 2106 to 2124)
test('deck summary: no card names but the commander; fits the table or says why', () => {
  const deck = { commanders: [card('Atraxa, Praetors\' Voice')], cards: ['Winter Orb', 'Time Warp', 'Sol Ring', 'Rhystic Study', 'Llanowar Elves'].map(n => ({ card: card(n), qty: 1 })) };
  const sum = deckSummary(deck, estimateBracket, cs => []);
  const json = JSON.stringify(sum);
  ok(!/Winter Orb|Time Warp|Rhystic|Sol Ring/.test(json), 'no other card names');
  ok(sum.commander.startsWith('Atraxa') && sum.colors === 'WUBG' && sum.power >= 1 && sum.power <= 100, `summary ${json}`);
  const fit = fitsTable(deck, { bracket: 2, rules: ['denial'] }, estimateBracket);
  ok(!fit.fits && fit.why.includes('Resource denial'), `why: ${fit.why}`);
  ok(fitsTable(deck, { bracket: null, rules: [] }, estimateBracket).fits, 'no limits: fits');
  ok(builtVsPlays(5, 4) === 'Built for bracket 5 (cEDH), plays like 4 (Optimized)' && builtVsPlays(3, 3) === '', 'built vs plays');
  ok(tableLine({ bracket: 3, rules: ['mill'], deal: 'Three lands', roll: true, players: 4 }) === 'Commander · Bracket 3 · Table rules 1 · Deal: three lands · d20 for first · 4 players', tableLine({ bracket: 3, rules: ['mill'], deal: 'Three lands', roll: true, players: 4 }));
});
test('priority list: passed players count back from the holder', () => {
  const g = { over: false, prio: { holder: 2, passes: 2 }, players: [0, 1, 2, 3].map(i => ({ idx: i, name: `P${i}`, color: '#888', lost: i === 1 })) };
  const s = prioStates(g, 2);
  ok(s.map(x => `${x.idx}:${x.state}`).join() === '2:your call,3:passed,0:passed', s.map(x => `${x.idx}:${x.state}`).join());
  const one = prioStates({ ...g, prio: { holder: 2, passes: 1 } }, -1);
  ok(one.find(x => x.idx === 0).state === 'passed' && one.find(x => x.idx === 3).state === 'to answer' && one[0].state === 'deciding', 'one pass: seat 0 passed (seat 1 is out), seat 3 still to answer');
});
test('suggested hand order: lands first, then mana value', () => {
  const h = ['Craterhoof Behemoth', 'Forest', 'Llanowar Elves', 'Cultivate'].map((n, i) => ({ iid: i, card: card(n), fx: card(n).fx }));
  ok(suggestedOrder(h).map(o => o.card.name).join() === 'Forest,Llanowar Elves,Cultivate,Craterhoof Behemoth', 'order');
});
test('records, ranks and finishes', () => {
  const H = [{ rounds: 9, seats: [{ deck: 'A', you: true, place: 1 }] }, { rounds: 7, seats: [{ deck: 'A', you: true, place: 1 }] }, { rounds: 8, seats: [{ deck: 'B', you: true, place: 2 }] }, { rounds: 6, seats: [{ deck: 'A', you: true, place: 1 }] }, { rounds: 5, seats: [{ deck: 'C', you: false, place: 1 }] }];
  const b = boards(H);
  ok(b.games === 4 && b.wins === 3 && b.bestStreak === 2 && b.byWins[0].deck === 'A' && b.fastest[0].fastest === 6, JSON.stringify(b));
  ok(earnedFinishes(2).length === 0 && earnedFinishes(5).length === 2 && finishFor('ember', 5) === null && finishFor('rime', 5) === 'rime', 'finishes by level');
  ok(deckRank(1) === 'New' && deckRank(8) === 'Veteran', 'ranks');
});
test('small helpers: how a player went out, reaction limits, look presets', () => {
  ok(outShort('was dealt lethal damage: 0 life') === 'Down to 0 life' && outShort('Conceded') === 'Conceded' && outShort('21 commander damage from X') === 'Commander damage' && outShort('drew from an empty library') === 'Decked', 'out chips');
  const t = 1e6;
  ok(reactionAllowed(t) && !reactionAllowed(t + 500) && reactionAllowed(t + 2000), 'one every 1.5 s');
  const pr = {}; applyPreset(pr, 'battery');
  ok(presetOf(pr) === 'battery' && look(pr, 'closeup') === 'flat' && pr.perfMode === true, 'battery preset');
  pr.look_glow = 'on';
  ok(presetOf(pr) === 'custom', 'changing one by hand is custom');
  ok(look({ look_view: 'nonsense' }, 'view') === 'grid', 'unknown saved values fall back');
});

// ---------- third study (MANAFOLD-STUDY sections M to V, items 2204 to 2303)
const cmd = card('Edgar Markov');
const poolOf = names => names.map((n, i) => ({ card: card(n), rank: i + 1, price: null }));
test('commander search by words: colors, themes, bracket, budget and other words become chips and a query', () => {
  const q = parseQuery('esper control b3 $150 vampires');
  ok(q.colors === 'WUB' && q.playstyle === 'control' && q.bracket === 3 && q.budget === 150 && q.words.includes('vampires'), JSON.stringify(q));
  ok(q.query.includes('id=wub') && q.query.includes('usd<=15') && q.query.includes('t:vampire'), q.query);
  const d = dropChip(q, 'colors');
  ok(d.colors === null && !d.query.includes('id=') && !d.chips.some(c => c.k === 'colors'), 'a removed chip leaves the query');
  ok(parseQuery('mono red tokens').colors === 'R' && parseQuery('mono red tokens').themes[0] === 'tokens', 'mono and a theme');
});
test('strategies: the creature types a commander names come first, with how many pool cards fit', () => {
  ok(tribesOf(cmd).includes('Vampire'), 'Edgar is a Vampire');
  const pool = poolOf(['Blood Artist', 'Cordial Vampire', 'Viscera Seer', 'Vampire Nighthawk', 'Bloodline Keeper', 'Captivating Vampire', 'Sol Ring', 'Swords to Plowshares']);
  const st = strategiesFor(cmd, pool);
  ok(st[0].key === 'tribe:Vampire' && st[0].count === 6 && st[0].named, JSON.stringify(st.slice(0, 2)));
  ok(fitsStrategy('tribe:Vampire', card('Cordial Vampire')) && !fitsStrategy('tribe:Vampire', card('Sol Ring')), 'fit by type');
  ok(coverage([{ key: 'tribe:Vampire', count: 30 }], 'heavy')[0].text === 'Vampires · about 22 cards', 'coverage line');
});
test('playstyle sets role targets and the land count shows its sum', () => {
  const c = roleTargets({ plan: 'control', pace: 'slow', presence: 'lowkey' });
  ok(c.removal > roleTargets({}).removal && c.wipe > roleTargets({}).wipe, 'control asks for more answers');
  const l = landCount({ pace: 'fast' }, 2.4, 13);
  ok(l.n === 33 - 1 - 1 && l.why.length >= 2 && /lands/.test(l.text), l.text);
  ok(landCount({ pace: 'slow' }, 5, 10).n === 40, 'kept between 30 and 40');
});
test('bracket target: Game Changers, land denial and two-card combos are pointed out before they go in', () => {
  ok(/Game Changer/.test(wouldPush([cmd], card('Rhystic Study'), 2)), 'no Game Changers in bracket 2');
  ok(wouldPush([cmd, card('Demonic Consultation')], card("Thassa's Oracle"), 3, combosIn).includes('two-card combo'), 'early combo in 3');
  ok(wouldPush([cmd], card('Rhystic Study'), 4) === '', 'anything goes in 4');
});
test('the build: 99 cards around the commander, each with a reason, roles first, inside the bracket', () => {
  const names = ['Sol Ring', 'Arcane Signet', 'Cultivate', "Night's Whisper", 'Swords to Plowshares', 'Lightning Bolt', 'Wrath of God', 'Blood Artist', 'Cordial Vampire', 'Viscera Seer', 'Vampire Nighthawk', 'Bloodline Keeper', 'Captivating Vampire', 'Rhystic Study', 'Smothering Tithe', 'Demonic Tutor', 'Mana Crypt', 'Anointed Procession'];
  const basics = { W: card('Plains'), B: card('Swamp'), R: card('Mountain'), C: card('Plains') };
  const r = assemble({ cmd, strategies: ['tribe:Vampire'], plan: 'combat', pace: 'midrange', presence: 'straight', bracket: 2, budget: 0, manaBase: 'good', lean: 0.6 }, poolOf(names), [{ card: card('Godless Shrine'), price: 15 }, { card: card('Command Tower'), price: 0.3 }], basics, { combosIn });
  const n = r.entries.reduce((a, e) => a + e.qty, 0);
  ok(n === 99, `99 cards, got ${n}`);
  ok(r.entries.every(e => e.reason), 'every card has a reason');
  ok(!r.entries.some(e => e.card.gameChanger), 'bracket 2: no Game Changers');
  ok(r.entries.find(e => e.card.name === 'Sol Ring')?.reason.startsWith('Ramp'), 'ramp is named');
  ok(r.entries.find(e => e.card.name === 'Blood Artist')?.reason.includes('Vampires'), 'theme is named');
  ok(!r.entries.some(e => e.card.name === 'Godless Shrine'), 'good mana base: no $15 shock');
  const { text, deck } = asDeck(cmd, r.entries, 'T');
  ok(text.startsWith('Commander\n1 Edgar Markov') && deck.cards.length === r.entries.length, 'as text and a deck');
  ok(suggestName(cmd, ['tribe:Vampire']) === 'Edgar Markov Vampires', suggestName(cmd, ['tribe:Vampire']));
});
test('the build keeps a whole-list budget by swapping dear cards and stepping the mana base down', () => {
  const pool = [{ card: card('Mana Crypt'), rank: 1, price: 180 }, { card: card('Sol Ring'), rank: 2, price: 2 }, { card: card('Arcane Signet'), rank: 3, price: 1 }, { card: card('Blood Artist'), rank: 4, price: 1 }];
  const r = assemble({ cmd, strategies: [], bracket: 4, budget: 60, manaBase: 'optimized' }, pool, [{ card: card('Godless Shrine'), price: 15 }], { W: card('Plains'), B: card('Swamp'), R: card('Mountain') }, {});
  ok(r.total <= 60 || r.warnings.length, `about $${r.total}`);
  ok(r.steps.length > 0, 'the steps are said');
});
test('tuning: fit tags, sorting for you, roles against ranges, swaps named against what they replace', () => {
  const ctx = { cmd, strategies: ['tribe:Vampire'] };
  ok(fitOf(card('Cordial Vampire'), ctx) > fitOf(card('Lightning Bolt'), ctx), 'a Vampire fits better');
  ok(liftTag(card('Cordial Vampire'), ctx, 10).startsWith('+') && liftTag(card('Lightning Bolt'), ctx, 90) === '', 'fit tag');
  const entries = [{ card: card('Lightning Bolt'), qty: 1 }, { card: card('Cordial Vampire'), qty: 1 }];
  ok(sortForYou(entries, ctx)[0].card.name === 'Cordial Vampire', 'for you first');
  const deck = { commanders: [cmd], cards: [...Array(98).fill(0).map(() => ({ card: card('Swamp'), qty: 1 })).slice(0, 60), { card: card('Grizzly Bears'), qty: 1 }, { card: card('Lightning Bolt'), qty: 1 }] };
  const bars = roleBars(deck.cards, ctx);
  ok(bars.find(b => b.key === 'ramp')?.state === 'under', 'no ramp is under the range');
  const sw = suggestSwaps(deck, poolOf(['Sol Ring', 'Arcane Signet', 'Blood Artist']), { bracket: 4, strategies: ['tribe:Vampire'] }, { combosIn });
  ok(sw.length && sw.every(x => x.add && x.cut && x.why), JSON.stringify(sw.map(x => [x.add.name, x.cut.name, x.why])));
  const after = applySwaps(deck.cards, sw);
  ok(after.reduce((a, e) => a + e.qty, 0) === deck.cards.reduce((a, e) => a + e.qty, 0), 'swaps keep the count');
  ok(deck.cards.some(e => e.card.name === 'Grizzly Bears'), 'suggestions never change the list itself');
  const o = optimize(deck, poolOf(['Sol Ring', 'Arcane Signet']), { bracket: 4 }, { combosIn });
  ok(o.diff.length === o.swaps.length && o.cards !== deck.cards, 'optimize is a diff on a copy');
});
test('budget fix, curve with changes, plain-words search, save state', () => {
  const deck = { commanders: [cmd], cards: [{ card: card('Mana Crypt'), qty: 1 }, { card: card('Swamp'), qty: 30 }] };
  const prices = new Map([['Mana Crypt', 180], ['Sol Ring', 2], ['Edgar Markov', 10]]);
  const f = fixBudget(deck, poolOf(['Sol Ring']), 50, prices);
  ok(f.swaps[0]?.add.name === 'Sol Ring' && f.after < f.before && f.fits, JSON.stringify([f.before, f.after]));
  const cd = curveDelta([{ card: card('Grizzly Bears'), qty: 2 }], [card('Wrath of God')], [card('Grizzly Bears')]);
  ok(cd[2].text === '2→1' && cd[4].text === '0→1', JSON.stringify(cd.map(x => x.text)));
  const ps = plainSearch('ramp under 3 mana');
  ok(ps.chips.includes('Ramp') && ps.test(card('Sol Ring')) && !ps.test(card('Cultivate')), 'ramp under 3 mana');
  ok(plainSearch('sac outlets under $5').test(card('Viscera Seer'), 1) && !plainSearch('sac outlets under $5').test(card('Viscera Seer'), 9), 'price words');
  ok(saveState([], 0) === 'No changes yet' && saveState([1, 2], 2) === 'All changes saved' && saveState([1, 2, 3], 1) === '2 changes not saved', 'save state');
});
test('read-outs: sub-levels, plays like, mana made against pips, prices by type, chips, wins by turn', () => {
  ok(subLevel(52, 3) === 'Low' && subLevel(60, 3) === 'Mid' && subLevel(75, 3) === 'High', 'Low / Mid / High');
  ok(playsLike(3, 4, 61) === 'Plays like a low 4' && playsLike(4, 3, 50) === '', playsLike(3, 4, 61));
  const mv = manaVsPips([{ card: card('Plains'), qty: 10 }, { card: card('Swamp'), qty: 2 }, { card: card('Night\'s Whisper'), qty: 3 }], ['W', 'B']);
  ok(mv.find(r => r.color === 'B')?.short && !mv.find(r => r.color === 'W')?.short, JSON.stringify(mv));
  const p = priceBySection([{ card: card('Sol Ring'), qty: 1 }, { card: card('Swamp'), qty: 10 }, { card: card('Blood Artist'), qty: 1 }], new Map([['Sol Ring', 2], ['Blood Artist', null]]), 1, null);
  ok(p.total === 2 && p.unknown === 1 && p.over === 1 && p.rows.length === 3, JSON.stringify(p));
  ok(typeOf(card('Godless Shrine')) === 'land' && typeOf(card('Sol Ring')) === 'artifact', 'types');
  const d = { commanders: [cmd], cards: [{ card: card('Sol Ring'), qty: 1 }, { card: card('Rhystic Study'), qty: 1 }] };
  const chips = deckChips(d, estimateBracket(d), [], null);
  ok(chips.some(c => c.k === 'gc') && chips.some(c => c.k === 'speed'), JSON.stringify(chips));
  ok(winsByTurn({ runs: 20, win: [5, 6], avgWin: 5.5 }).value === '5.5' && winsByTurn(null).value === '–', 'wins by turn');
});
test('share links: a deck packs into the part after # and back; damage is refused', async () => {
  const p = await packDeck('Commander\n1 Edgar Markov\n\nDeck\n99 Swamp', 'Vamps');
  const back = await unpackDeck(p);
  ok(back?.name === 'Vamps' && back.text.includes('99 Swamp'), 'round trip');
  ok(deckFromHash(`#deck=${p}`) === p && deckFromHash('#other=1') === '', 'from the address');
  ok(await unpackDeck('d1.@@@') === null && await unpackDeck('zz') === null, 'damaged links');
});
test('tables: cards, statuses, groups, filters, pages, the card in a link', () => {
  const t = { name: 'High <power>', host: 'Sam', bracket: 4, power: 72, rules: ['No extra turns'], strict: false, started: true, turn: 9, seats: [{ name: 'Sam Jones', who: 'host', commander: 'Korvold' }, { name: 'Bot', who: 'AI', commander: 'Edgar Markov' }, { name: 'Ana', who: 'friend', lost: true, lossReason: 'life total 0' }] };
  const c = tableCard(t);
  ok(c.name === 'High power' && c.label === 'Bracket 4 Mid' && c.status === 'Turn 9' && c.botLine === 'Drop in · 1 bot seat' && c.mismatch, JSON.stringify(c).slice(0, 300));
  ok(c.seats[0].host && c.seats[0].initials === 'SJ' && c.seats[2].status === 'Down to 0 life', 'seats');
  ok(seatStatus({ who: 'friend', started: false }) === 'Seated' && seatStatus({ who: 'friend', started: false, deck: false }) === 'Choosing a commander' && seatStatus({ who: 'friend', started: true }) === 'Here from the beginning', 'statuses');
  const cards = [c, tableCard({ ...t, bracket: 2, started: false, strict: true, chat: 'voice', voice: 'https://example.org/room' })];
  ok(groupByBracket(cards).map(g => g.title).join(',') === 'Bracket IV,Bracket II', 'grouped highest first');
  ok(filterTables(cards, { bracket: 2 }).length === 1 && filterTables(cards, { show: 'mismatched' }).length === 1 && filterTables(cards, { chat: 'voice' }).length === 1 && filterTables(cards, { show: 'progress' }).length === 1, 'filters');
  ok(filterTables(cards, { avoid: ['No extra turns'] }).length === 2, 'disliked plays');
  const pg = paginate(Array.from({ length: 19 }, (_, i) => i), 3, 8);
  ok(pg.pages === 3 && pg.items.length === 3 && pg.page === 3, 'pages');
  const link = `http://10.0.0.2:8777/play.html?code=K&seat=1#t=${packTable(t)}`;
  const back = tableFromLink(link);
  ok(back?.name === 'High power' && back.bracket === 4 && back.seats[1].who === 'AI', 'the card in a link');
  ok(unpackTable('!!!') === null && cleanTableName('a\u0000b<c>') === 'a b c' && initials('') === '?', 'untrusted text');
});
test('version handover and the drop-in recap', () => {
  ok(versionNote('1.0', '1.0', true) === null, 'same version');
  ok(versionNote('1.0', '1.1', true)?.reload === false && versionNote('1.0', '1.1', false)?.reload === true, 'a game finishes first');
  const r = recap({ turn: 5, players: [{ name: 'A', life: 30 }, { name: 'B', life: 0, lost: true, lossReason: 'life' }], log: [{ text: 'A casts Sol Ring', kind: 'cast' }] });
  ok(r?.title === 'Turn 5' && r.out[0].startsWith('B') && r.lines.length === 1 && /A 30/.test(r.text), JSON.stringify(r));
});
test('records: boards by kind with commanders, number one, level, event weekends and countdowns', () => {
  const h = [
    { rounds: 6, seats: [{ you: true, deck: 'Vamps', cmd: 'Edgar Markov', place: 1, draft: true }] },
    { rounds: 9, seats: [{ you: true, deck: 'Elves', cmd: 'Lathril', place: 2 }] },
    { rounds: 7, seats: [{ you: true, deck: 'Vamps', cmd: 'Edgar Markov', place: 1 }] },
  ];
  const b = board(h);
  ok(b.top[0].deck === 'Vamps' && b.top[0].wins === 2 && b.top[0].cmd === 'Edgar Markov' && b.rest.length === 0, JSON.stringify(b.top));
  ok(board(h, 'draft').games === 1, 'draft board');
  ok(numberOne(h)?.deck === 'Vamps' && numberOne([]) === null, 'number one');
  const lv = playerLevel(h);
  ok(lv.points === 10 + 25 + 10 + 10 + 8 + 10 + 25 && lv.level === 2, JSON.stringify(lv));
  const fri = eventNow(new Date(2026, 11, 26, 12)), thu = eventNow(new Date(2026, 11, 24, 12));
  ok(fri.live && !thu.live && fri.id === thu.id && /^Ends in/.test(fri.countdown) && /^Starts in 12 h/.test(thu.countdown), JSON.stringify([fri.countdown, thu.countdown]));
  ok(countdown(new Date(2027, 0, 1), new Date(2026, 11, 24)).includes('days'), 'days');
});
test('small Wizard helpers: card pool line, crossovers, popular bracket from your own decks, combo colors', () => {
  ok(poolLine('anything') === 'Legal → Rule 0 → Anything', poolLine('anything'));
  ok(isUB({ security_stamp: 'triangle' }) && !isUB({ security_stamp: 'oval' }), 'triangle stamp');
  const pb = popularBracket([{ commander: 'Edgar Markov', bracket: 3 }, { commander: 'edgar markov', bracket: 3 }, { commander: 'Edgar Markov', bracket: 4 }], 'Edgar Markov');
  ok(pb?.bracket === 3 && pb.share === 67 && pb.of === 3, JSON.stringify(pb));
  ok(comboColors([card("Thassa's Oracle"), card('Demonic Consultation')]) === 'UB', 'combo colors');
});

// ---------- fourth study (MANAFOLD-STUDY sections W to AE, items 2304 to 2403)
test('card of the game: the winning combo, else the most damage from the log, else the most cast', () => {
  const winner = { idx: 0, name: 'Ana', battlefield: [{ card: { name: 'Craterhoof' } }], graveyard: [], command: [], exile: [], hand: [] };
  const g = { winner, players: [winner], logEntries: [{ html: '<b>Craterhoof</b> deals 12 combat damage to Bo' }, { html: 'Craterhoof deals 4 damage to Cy' }] };
  ok(cardOfTheGame(g)?.name === 'Craterhoof' && /16 damage/.test(cardOfTheGame(g).why), JSON.stringify(cardOfTheGame(g)));
  ok(cardOfTheGame(g, { combo: { pieces: ['A', 'B'], last: 'B' } })?.name === 'B', 'combo first');
  ok(cardOfTheGame({ ...g, logEntries: [] }, { casts: new Map([['0:Sol Ring', 2]]) })?.name === 'Sol Ring', 'most cast');
  ok(cardOfTheGame({ ...g, winner: null }) === null, 'no winner');
});
test('life over the game, commander damage grid, turn summary', () => {
  const ls = lifeSeries([{ name: 'A', color: 'red', log: [{ turn: 0, life: 40 }, { turn: 2, life: 31 }] }, { name: 'B', color: 'blue', log: [{ turn: 0, life: 40 }] }]);
  ok(ls.turns === 2 && ls.series[0].points.join() === '40,40,31' && ls.series[1].points.join() === '40,40,40', JSON.stringify(ls));
  const objects = new Map([[7, { owner: 1 }]]);
  const grid = cmdDamageGrid({ players: [{ name: 'A', cmdDamage: { 7: 15 } }, { name: 'B', cmdDamage: {} }], objects });
  ok(grid.any && grid.rows[0].cells[1] === 15 && grid.rows[1].cells.every(c => c === 0), JSON.stringify(grid));
  const t = turnSummary({ casts: [{ p: 1, name: 'Sol Ring' }], life: { 1: -3, 0: -5 }, out: [2] }, [{ idx: 0, name: 'You' }, { idx: 1, name: 'Bo' }, { idx: 2, name: 'Cy' }], 0);
  ok(t.includes('Bo cast Sol Ring and lost 3 life') && t.includes('you lost 5 life') && t.includes('Cy is out'), t);
  ok(turnSummary({ casts: [], life: {}, out: [] }, [], 0) === '', 'nothing new');
});
test('mana you can make: untapped lands and rocks by color, any-color sources apart', () => {
  const p = { battlefield: [{ card: card('Forest'), fx: card('Forest').fx }, { card: card('Command Tower'), fx: card('Command Tower').fx }, { card: card('Sol Ring'), fx: card('Sol Ring').fx }, { card: card('Swamp'), fx: card('Swamp').fx, tapped: true }] };
  const m = manaReady(p);
  ok(m.G === 1 && m.C === 1 && m.total === 3 && m.B === 0, JSON.stringify(m));
});
test('AI seats: style words, levels on the players scale, table talk from public facts', () => {
  ok(styleWord('aggro') === 'Aggressive' && styleWord('control') === 'Control' && styleWord('') === 'Steady', 'style words');
  ok(botLevel(4, 0) > botLevel(2, 0.2) && botLevel(5, 0) <= 60, 'levels');
  ok(tableTalk({ threat: 'Ana' }).includes('Ana') && tableTalk({ holding: true }) === 'Holding up mana.' && tableTalk({}) === '', 'talk');
});
test('looks earned by playing: sigils, sleeves by level, unlock progress, rank-ups, season marks, event bonus', () => {
  ok(sigilsFor(12).map(s => s.id).join() === 'none,spark,leaf', 'sigils by level');
  ok(sigilShown('crown', 12).id === 'none' && sigilShown('leaf', 12).id === 'leaf', 'a locked sigil is not shown');
  const sl = BACKS.find(b => b.id === 'sl-linen');
  ok(sl && !unlocked(sl, { badges: {}, level: 2 }) && unlocked(sl, { badges: {}, level: 3 }), 'sleeves join the backs, by level');
  ok(unlocked(SLEEVES.find(x => x.id === 'sl-champion'), { badges: {}, ranks: ['Champion'] }), 'deck rank unlock');
  ok(unlockProgress({ unlock: { level: 10 } }, { level: 4 }).text === 'Level 4 of 10', 'progress');
  const rn = l => (l >= 5 ? 'Seasoned' : l >= 3 ? 'Proven' : 'New');
  ok(rankUp(2, 3, rn)?.newRank && rankUp(3, 4, rn)?.newRank === false && rankUp(3, 3, rn) === null, 'rank-up');
  ok(seasonMarks([{ season: 1, formats: { commander: { games: 3, peak: 1600, rank: 'Gold' } } }, { season: 2, formats: { commander: { games: 0 } } }]).length === 1, 'season marks');
  ok(eventBonus('draftWin', { draft: true }) === 1 && eventBonus('quick', { rounds: 9 }) === 0 && eventBonus('', {}) === 0, 'event bonus');
});
test('cosmetics never reach a replay: replayData names no sleeve, sigil, playmat or finish', () => {
  const src = readFileSync(new URL('../public/js/main.js', import.meta.url), 'utf8');
  const i = src.indexOf('function replayData()');
  const body = src.slice(i, src.indexOf('\n}\n', i));
  ok(i > 0 && !/sigil|deckBacks|deckMats|finish|playmat|sleeve/i.test(body), 'replay data stays free of looks');
});
test('hosting: level stops, the summary, remembered settings cleaned, the welcome line', () => {
  ok(LEVELS.length === 10 && levelLabel(LEVELS[4]) === 'Bracket 3 · Mid' && LEVELS[9].bracket === 5, 'stops');
  ok(nearestLevel(4, 74) === 7 && nearestLevel(4, 66) === 6, String(nearestLevel(4, 74)));
  const sum = hostSummary({ level: LEVELS[4], budget: 'Mid budget', chat: 'voice', players: 4, bots: true, rules: ['combos'] });
  ok(sum === 'Bracket 3 Mid · Mid budget · Voice · 4 players · bots fill empty seats · 1 table rule', sum);
  ok(hostSummary({ level: LEVELS[4], precons: true, budget: 'Qqq', players: 2 }).startsWith('Precons only (Bracket 2)') && !hostSummary({ level: LEVELS[4], precons: true, budget: 'Qqq', players: 2 }).includes('Qqq'), 'precons lock the rest');
  const c = cleanHostPrefs({ players: 9, level: 99, chat: 'smoke', name: 'a<b>', welcome: 'hi\u0000there' });
  ok(c.players === 4 && c.level === 4 && c.chat === 'text' && c.name === 'a b ' && c.welcome === 'hi there', JSON.stringify(c));
  ok(cleanWelcome('x'.repeat(200)).length === 120, 'welcome length');
});
test('deck shelves: budget words, plays here, precons newest first, initials, filters, surprise', () => {
  ok(budgetWord(80) === 'Shoestring' && budgetWord(500) === 'Mid' && budgetWord(5000) === 'Big spender' && budgetWord(null) === '', 'budget words');
  const h = [{ at: 2, seats: [{ you: true, deck: 'Vamps', place: 1 }] }, { at: 3, seats: [{ you: true, deck: 'Vamps', place: 2 }] }, { at: 4, seats: [{ you: true, deck: 'Elves', place: 1 }] }];
  ok(playsByDeck(h).get('Vamps')?.games === 2 && playsByDeck(h).get('Vamps')?.wins === 1 && mostPlayed(h)[0].deck === 'Vamps', 'plays');
  const p = preconShelf([{ name: 'Old', released: '2020-01-01' }, { name: 'New', released: '2026-12-01' }], new Date(2026, 11, 24));
  ok(p[0].name === 'New' && p[0].fresh && !p[1].fresh, 'newest first');
  ok(preconIsUB({ name: 'Fallout: Science!' }) && !preconIsUB({ name: 'Elven Council' }), 'crossovers');
  ok(builderInitials("from Sam Jones's link") === 'SJ' && builderInitials('Explore') === '', 'initials');
  ok(filterShelf([{ name: 'Vampire Bloodline', bracket: 2, budgetWord: 'Mid' }, { name: 'Elves', bracket: 5 }], { q: 'vamp', bracket: 2 }).length === 1, 'filters');
  ok(surprise([1, 2, 3], () => 0.99) === 3 && surprise([]) === null, 'surprise');
});
test('comfort and help: quiet hours, glossary, checklist, new-since dots, price age, stale links, offers', () => {
  ok(quietNow({ from: 22, to: 8 }, new Date(2026, 0, 1, 23)) && quietNow({ from: 22, to: 8 }, new Date(2026, 0, 1, 7)) && !quietNow({ from: 22, to: 8 }, new Date(2026, 0, 1, 12)) && !quietNow(null), 'quiet hours');
  const gl = glossify('No Game Changers and no stax here.', esc);
  ok(gl.includes('class="gloss"') && (gl.match(/class="gloss"/g) || []).length === 2, gl);
  const ck = friendsChecklist({ roomOpen: true, linkCopied: false, joined: 1, friends: 2, decks: 0, started: false });
  ok(ck[0].done && !ck[1].done && ck[2].text.includes('1 of 2') && !ck[2].done, 'checklist');
  ok(newSince('1.108.0', { wizard: '1.109.0', cmddraft: '1.108.0' }).join() === 'wizard' && newSince('1.110.0', { wizard: '1.109.0' }).length === 0, 'new since');
  ok(priceAge(Date.now() - 3 * 60000).includes('3 minutes') && priceAge(0) === '', 'price age');
  ok(staleLink(Date.now() - 8 * 864e5) && !staleLink(Date.now()), 'stale links');
  ok(JSON.stringify(cleanOffers({ tilt: 'no', notify: 'maybe', evil: 'yes' })) === '{"tilt":"no"}', 'offers cleaned');
  ok(PLAIN_BRACKETS[2] === 'Casual', 'plain words');
});
test('table cards carry the host level and the welcome line; share links carry who shared', async () => {
  const t = { name: 'T', welcome: 'No stax <please>', seats: [{ name: 'Sam', who: 'host', level: 7 }] };
  const back = unpackTable(packTable(t));
  ok(back?.welcome === 'No stax  please ' && back.seats[0].level === 7, JSON.stringify(back));
  ok(tableCard(back).seats[0].level === 7 && tableCard(back).welcome, 'on the card');
  const sh = await unpackDeck(await packDeck('1 Sol Ring', 'X', 'Sam'));
  ok(sh?.by === 'Sam', 'by');
});

let failed = 0;
for (const t of tests) {
  if (filter && !t.name.toLowerCase().includes(filter)) continue;
  try { await t.fn(); console.log(`  ok   ${t.name}`); } catch (e) { failed++; console.log(`  FAIL ${t.name}: ${e.message}`); }
}
console.log(failed ? `${failed} failed.` : 'Table helpers: all passed.');
process.exit(failed ? 1 : 0);
