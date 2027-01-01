// Counters as dice and other objects (item 2724): counterkit.js (which object stands for which counter, and which counters
// a card has) and counters3.js (their solids). node tests/counters.mjs [name filter]
import { readFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { KINDS, BODIES, COLORS, SIGNS, MOST, countersOf, playerCounters, markKeyword, lookOfCounter, outline, seatOf, diceFor, places, laid, counterSvg, countersHtml, sayCounter, short } from '../public/js/counterkit.js';
import { pressGeo, tenFaces } from '../public/js/counters3.js';
import { facing } from '../public/js/dice3.js';
import { addCounters67 } from '../public/js/play67.js';
import { snapshot } from '../public/js/net.js';

const only = process.argv[2] || ''; let good = 0, bad = 0;
const ok = (/** @type {any} */ x, /** @type {string} */ m) => { if (!x) throw new Error(m); };
const eq = (/** @type {any} */ a, /** @type {any} */ b, /** @type {string} */ m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} instead of ${JSON.stringify(b)}`);
const test = (/** @type {string} */ name, /** @type {() => void} */ f) => { if (!name.includes(only)) return; try { f(); good++; console.log(`  ok    ${name}`); } catch (e) { bad++; console.log(`  FAIL  ${name}: ${/** @type {Error} */ (e).message}`); } };
const perm = (/** @type {any} */ x = {}) => ({ iid: 1, ts: 1, zone: 'battlefield', owner: 0, controller: 0, counters: 0, card: { name: 'X' }, fx: { type: { creature: true, permanent: true }, kw: new Set() }, ...x });
const list = (/** @type {any} */ o) => countersOf(o).map(c => `${c.n} ${c.kind}`).join(', ');

test('objects: every kind has a body, a color and a sign that exist, and no two look the same', () => {
  const seen = new Map();
  for (const [k, l] of KINDS) {
    ok(BODIES[l.body] || ['d6', 'd20'].includes(l.body), `${k}: body ${l.body}`); ok(COLORS[l.color], `${k}: color ${l.color}`); ok(SIGNS[l.sign] || !BODIES[l.body], `${k}: sign ${l.sign}`);
    const how = JSON.stringify(l); ok(!seen.has(how), `${k} looks like ${seen.get(how)}`); seen.set(how, k);
  }
});
test('objects: every counter printed on a card is on the list', () => {
  const file = new URL('../public/cards/oracle-cards.jsonl.gz', import.meta.url), text = existsSync(file) ? gunzipSync(readFileSync(file)).toString() : '';
  // (without the big database, which is not in git: the 3,500 most played cards)
  const cards = text ? text.split('\n').filter(Boolean).map(l => JSON.parse(l)) : Object.values(JSON.parse(readFileSync(new URL('./cards-snapshot.json', import.meta.url), 'utf8')).cards || JSON.parse(readFileSync(new URL('./cards-snapshot.json', import.meta.url), 'utf8')));
  // words that come before "counter" and are no kind
  const no = new Set("a an of more those each with its had no another may two three four five six x and instead additional that have all has then one moved get would as don't many different named token creature's keyword mana the or his her their your target spell noncreature those's other fair's put kinds any".split(' '));
  const miss = new Map(); let found = 0;
  for (const c of cards) for (const t of [c.oracle_text, c.text, ...(c.card_faces || []).map((/** @type {any} */ f) => f.oracle_text)]) {
    for (const m of String(t || '').toLowerCase().replace(/\([^)]*\)/g, '').matchAll(/(?:\ban? |\b(?:two|three|four|five|x|that many) )((?:first |double )?[a-z][a-z-]*) counters? (?:on|from)\b/g)) { if (no.has(m[1])) continue; found++; if (!KINDS.has(m[1])) miss.set(m[1], c.name); }
  }
  ok(found > 50, `only ${found} counters read`); eq([...miss], [], 'kinds without an object');
});
test('objects: a kind nobody knows, and +X/+Y ones, still get an object, always the same', () => {
  eq(lookOfCounter('zork'), lookOfCounter('zork'), 'stable'); ok(lookOfCounter('zork').letters === 'ZO' && BODIES[lookOfCounter('zork').body], 'its letters');
  eq([lookOfCounter('+0/+1').letters, lookOfCounter('+0/+1').color, lookOfCounter('-0/-2').color], ['+0/+1', 'green', 'black'], 'slabs with their numbers');
  const evil = counterSvg('<img src=x onerror=alert(1)>', 2) + countersHtml([{ kind: '"><script>', n: 1 }]); ok(!/<img|<script/.test(evil), 'a name is never HTML');
});
test('outlines: whole, inside their box and seen from the middle, so a solid can be pressed from each', () => {
  for (const b of Object.keys(BODIES)) {
    const p = outline(b), cy = seatOf(b)[0]; ok(p.length >= 4, b);
    p.forEach((q, i) => { const r = p[(i + 1) % p.length]; ok(q[0] >= 0 && q[0] <= 24 && q[1] >= 0 && q[1] <= 24, `${b} leaves its box`); ok((q[0] - 12) * (r[1] - cy) - (q[1] - cy) * (r[0] - 12) > 0, `${b} folds over at corner ${i}`); });
    const g = pressGeo(b), n = g.pos.length / 3; ok([...g.pos, ...g.nor, ...g.uv].every(Number.isFinite) && g.nor.length === n * 3 && g.uv.length === n * 2 && g.ex.length === n * 4 && g.idx.every(i => i < n) && n < 65536, `${b}: its solid`);
    for (let i = 0; i < n; i++) ok(Math.abs(Math.hypot(g.nor[i * 3], g.nor[i * 3 + 1], g.nor[i * 3 + 2]) - 1) < 1e-6, `${b}: a side without a direction`);
  }
});
test('dice: they show exactly the number, up to 99', () => {
  for (let n = 1; n < 100; n++) { const d = diceFor(n); ok(d.length, `${n}`); eq(d.length === 2 ? d[0].value * 10 + d[1].value : d[0].value, n, 'shown'); ok(d.every(x => x.value <= (x.sides === 10 ? 9 : x.sides)), `${n} is on the die`); }
  eq(diceFor(100), [], 'a slab from 100'); eq(diceFor(3, true)[0].sides, 20, 'loyalty is always the large die'); eq([999, 1000, 2500000, 1e30].map(short), ['999', '1k', '2M', '∞'], 'short numbers');
});
test('dice: the ten-sided die has 0 to 9, flat faces, opposite ones adding up to 9, each turned towards you upright', () => {
  const f = tenFaces(); eq(f.map(x => x.value).sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 'numbers');
  for (const x of f) {
    const dot = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a.reduce((s, v, i) => s + v * b[i], 0);
    for (const p of x.ring) ok(Math.abs(dot(x.n, p) - dot(x.n, x.c)) < 1e-9, `face ${x.value} is bent`);
    const back = f.find(o => dot(o.n, x.n) < -0.999); ok(back && back.value + x.value === 9, `opposite ${x.value}`);
    const m = facing(x), to = (/** @type {number[]} */ v) => [0, 1, 2].map(i => m[i] * v[0] + m[4 + i] * v[1] + m[8 + i] * v[2]); ok(to(x.n)[2] > 0.999 && to(x.u)[1] > 0.999, `face ${x.value} looks away`);
  }
});
test('places: inside the picture, never over one another, however many kinds', () => {
  for (let k = 1; k < 12; k++) { const p = places(k); eq(p.length, Math.min(k, MOST), 'places');
    p.forEach((a, i) => { ok(Math.abs(a.x) + a.s / 2 <= 0.5 && a.y - a.s / 2 >= -0.6 && a.y + a.s / 2 <= 0.16, `place ${i} of ${k} leaves the picture`); p.slice(i + 1).forEach(b => ok(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) >= a.s - 1e-9, `${k}: two places overlap`)); }); }
  const many = Array.from({ length: 9 }, (_, i) => ({ kind: [...KINDS.keys()][i], n: 1 })), l = laid(many); eq([l.shown.length, l.more], [5, 4], 'nine kinds: five and "+4"'); ok(/\+4</.test(countersHtml(many)), 'the slab says how many more');
});
test('reading: each way the engine keeps counters', () => {
  eq(list(perm({ counters: 3, named: { stun: 2, oil: 0 } })), '3 +1/+1, 2 stun', 'numbers and names'); eq(list(perm({ counters: -2 })), '2 -1/-1', 'minus');
  eq(list(perm({ loyalty: 4, fx: { type: { planeswalker: true } } })), '4 loyalty', 'loyalty'); eq(list(perm({ defense: 5, fx: { type: { battle: true } } })), '5 defense', 'defense');
  eq(list(perm({ lore: 2, fx: { type: {}, saga: [[], [], []] } })), '2 lore', 'a Saga'); eq(list(perm({ timeCounters: 3, age: 1 })), '3 time, 1 age', 'time and age'); eq(list(perm({ timeCounters: 3, fx: { type: {}, kwN: { fading: 3 } } })), '3 fade', 'fading');
  eq(list(perm({ impending: 4 })), '4 time', 'impending'); eq(list(perm()), '', 'none');
  eq(playerCounters({ poison: 3, energy: 0, rad: 2 }), [{ kind: 'poison', n: 3 }, { kind: 'rad', n: 2 }], 'a player'); ok(/ten and the player loses/.test(sayCounter({ kind: 'poison', n: 3 })), 'what it does');
});
test('reading: a keyword is a counter only when one was put there, and is gone when the permanent comes back', () => {
  const o = perm({ permKw: new Set(['haste']) }); eq(list(o), '', 'a creature that just has haste');
  const g = { rules: 77, moreCounters: (/** @type {any} */ _o, /** @type {number} */ n) => n, fire() {}, players: [{}] };
  addCounters67(g, o, 'flying', 1, { idx: 0 }); eq(list(o), '1 flying', 'a flying counter'); o.permKw = new Set(['haste']); eq(list(o), '', 'removed');
  o.permKw = new Set(['flying']); o.ts = 2; eq(list(o), '', 'a new object that was given flying'); markKeyword(o, 'flying'); eq(list(o), '1 flying', 'and a counter again');
});
test('reading: in exile only a suspended card shows its time counters', () => {
  const o = perm({ zone: 'exile', timeCounters: 2 }), game = { players: [{ suspended: /** @type {any[]} */ ([]) }] }; o.game = game; eq(list(o), '', 'an old number'); game.players[0].suspended.push(o); eq(list(o), '2 time', 'suspended');
});
test('online: a friend sees every counter, and never the name of a face-down card in exile', () => {
  const base = { castCount: {}, cmdDamage: {}, hand: [], library: [], graveyard: [], command: [], agent: {}, life: 40, color: '#fff' };
  const mk = (/** @type {any} */ x) => perm({ fx: { type: { creature: true }, kw: new Set() }, card: { name: 'Secret Name', typeLine: '' }, ...x });
  const p = [0, 1].map(idx => ({ ...base, idx, name: `P${idx}`, energy: idx, battlefield: idx ? [mk({ named: { shield: 1 }, counters: 2, card: { name: 'Bear', typeLine: '' } })] : [], exile: idx ? [mk({ zone: 'exile', owner: 1, faceDown: true, named: { void: 1 } })] : [] }));
  const g = { players: p, stack: [], logEntries: [], objects: new Map(), power: () => 1, toughness: () => 1, availableMana: () => 0, format: {} }, s = snapshot(g, 0), q = s.players[1];
  eq(q.battlefield[0].ctrs, [{ kind: '+1/+1', n: 2 }, { kind: 'shield', n: 1 }], 'on the bear'); eq(q.ctrs, [{ kind: 'energy', n: 1 }], 'the player'); eq(q.exileCtrs, [{ name: null, ctrs: [{ kind: 'void', n: 1 }] }], 'in exile'); ok(!JSON.stringify(s).includes('Secret Name'), 'the hidden name was sent');
});
console.log(`Counters: ${good} passed, ${bad} failed.`); process.exit(bad ? 1 : 0);
