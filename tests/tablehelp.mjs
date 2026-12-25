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

let failed = 0;
for (const t of tests) {
  if (filter && !t.name.toLowerCase().includes(filter)) continue;
  try { await t.fn(); console.log(`  ok   ${t.name}`); } catch (e) { failed++; console.log(`  FAIL ${t.name}: ${e.message}`); }
}
console.log(failed ? `${failed} failed.` : 'Table helpers: all passed.');
process.exit(failed ? 1 : 0);
