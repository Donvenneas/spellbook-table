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

let failed = 0;
for (const t of tests) {
  if (filter && !t.name.toLowerCase().includes(filter)) continue;
  try { await t.fn(); console.log(`  ok   ${t.name}`); } catch (e) { failed++; console.log(`  FAIL ${t.name}: ${e.message}`); }
}
console.log(failed ? `${failed} failed.` : 'Table helpers: all passed.');
process.exit(failed ? 1 : 0);
