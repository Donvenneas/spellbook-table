// Adds cards to tests/interaction-cards.json from the bundled database (public/cards), without going online.
//   node tools/interaction-cards-local.mjs "Card A" "Card B" …      or  --from tests/file.mjs  (every card name in quotes there)
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const root = new URL('../', import.meta.url), FILE = new URL('tests/interaction-cards.json', root);
const out = JSON.parse(readFileSync(FILE, 'utf8')), args = process.argv.slice(2);
const db = new Map(gunzipSync(readFileSync(new URL('public/cards/oracle-cards.jsonl.gz', root))).toString('utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).flatMap(c => (c.name.includes(' // ') ? [[c.name.toLowerCase(), c], [c.name.split(' // ')[0].toLowerCase(), c]] : [[c.name.toLowerCase(), c]])));
let names = args;
if (args[0] === '--from') { const s = readFileSync(new URL(args[1], root), 'utf8'); names = [...s.matchAll(/'((?:[^'\\\n]|\\.)+)'/g)].map(m => m[1].replace(/\\'/g, "'")).filter(n => /^[A-Z]/.test(n) && db.has(n.toLowerCase())); }
const have = new Set([...JSON.parse(readFileSync(new URL('tests/cards-snapshot.json', root), 'utf8')), ...Object.values(JSON.parse(readFileSync(new URL('tests/golden-cards.json', root), 'utf8')))].flatMap((/** @type {any} */ c) => [c.name.toLowerCase(), c.name.split(' // ')[0].toLowerCase()]));
const keep = ['id', 'oracle_id', 'name', 'layout', 'mana_cost', 'cmc', 'type_line', 'oracle_text', 'power', 'toughness', 'loyalty', 'defense', 'colors', 'color_identity', 'keywords', 'produced_mana', 'game_changer', 'rarity', 'attraction_lights'];
const pick = (/** @type {any} */ o, /** @type {string[]} */ ks) => Object.fromEntries(ks.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
let n = 0;
for (const name of new Set(names)) {
  const c = db.get(name.toLowerCase()); if (!c) { console.warn(`not found: ${name}`); continue; }
  if (have.has(name.toLowerCase()) || out[c.name.toLowerCase()]) continue;
  const b = /** @type {any} */ (pick(c, keep)); b.legalities = { commander: c.legalities?.commander };
  if (c.card_faces) b.card_faces = c.card_faces.map((/** @type {any} */ f) => pick(f, ['name', 'mana_cost', 'type_line', 'oracle_text', 'colors', 'power', 'toughness', 'loyalty', 'defense']));
  out[c.name.toLowerCase()] = b; n++;
}
writeFileSync(FILE, JSON.stringify(out, null, 0).replace(/\},"/g, '},\n"') + '\n');
console.log(`Interaction cards: ${n} added, ${Object.keys(out).length} saved.`);
