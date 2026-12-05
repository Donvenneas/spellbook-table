// Builds the card database that ships with the game (public/cards/), so card lookups, searches, random decks, the deck
// builder, Draft / Sealed and the card list (cards.html) work on a PC with no internet connection (bulk.js
// importBundled). Three of Scryfall's free files, each card checked (carddata.js check) and slimmed to the fields the
// game reads (bulk.js readCards), saved as gzipped JSON Lines:
//   oracle-cards.jsonl.gz   one entry per card (Scryfall's "Oracle Cards", tokens left out): card data by name
//   default-cards.jsonl.gz  every printing of every set (Scryfall's "Default Cards": tokens, emblems, art cards and
//                           digital-only printings included); the game's printings file is its paper, non-token part
//   sets.json               every set Scryfall lists, with its count of printings, the count in this bundle and the
//                           checks of the last build (every set's count must match Scryfall's own)
// make-shareable-zip.ps1 runs it when the files are missing or more than a week old; run it by hand with
//   node tools/bundle-cards.mjs [--force] [--if-old] [--report]   (--report rewrites the read-out without downloading)
// It also writes readout.txt: every set (newest first) with every printing in it, for reading without the game.
// Card pictures are not included (they would take several GB); they still come from Scryfall when online.
import { writeFileSync, readFileSync, mkdirSync, existsSync, renameSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bulkMeta, readCards } from '../public/js/bulk.js';
import { acceptList, CARD_SCHEMA } from '../public/js/carddata.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'public', 'cards');
const ORACLE = join(dir, 'oracle-cards.jsonl.gz'), INFO = join(dir, 'oracle-cards.json');
const PRINTS = join(dir, 'default-cards.jsonl.gz'), SETS = join(dir, 'sets.json'), READOUT = join(dir, 'readout.txt');
const WEEK = 7 * 24 * 3600 * 1000;
const args = process.argv.slice(2);
const force = args.includes('--force'), ifOld = args.includes('--if-old'), reportOnly = args.includes('--report');
const SKIP = new Set(['token', 'double_faced_token', 'emblem', 'art_series']);

// (Scryfall asks API clients for a User-Agent and an Accept header; a generic name, nothing about this PC)
const realFetch = globalThis.fetch;
globalThis.fetch = (url, init = {}) => realFetch(url, { ...init, headers: { 'User-Agent': 'SpellbookTable/1.0', Accept: 'application/json;q=0.9,*/*;q=0.8', ...(init.headers || {}) } });

const readJson = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
const save = (file, buf) => { writeFileSync(file + '.tmp', buf); renameSync(file + '.tmp', file); };
const gz = list => gzipSync(Buffer.from(list.map(c => JSON.stringify(c)).join('\n') + '\n'), { level: 9 });
const mb = n => `${(n / 1048576).toFixed(1)} MB`;

if (reportOnly) {
  const j = readJson(SETS);
  if (j && existsSync(PRINTS)) writeReadout((await readCards(new Blob([readFileSync(PRINTS)]), () => true)).list, j);
  printReport(j);
  process.exit(0);
}

const oldInfo = readJson(INFO), oldSets = readJson(SETS);
const have = existsSync(ORACLE) && existsSync(PRINTS) && oldSets?.sets?.length;
if (ifOld && !force && have && oldInfo && Date.now() - Date.parse(oldInfo.built) < WEEK) {
  console.log(`Card database is up to date (${oldInfo.count} cards, ${oldSets.totals.printings} printings in ${oldSets.sets.length} sets, Scryfall's files of ${oldInfo.updated.slice(0, 10)}).`);
  process.exit(0);
}
mkdirSync(dir, { recursive: true });

// ---------- Oracle Cards: one entry per card
const oInfo = await bulkMeta('oracle-cards');
let oracle;
if (!force && existsSync(ORACLE) && oldInfo?.updated === oInfo.updated_at && oldInfo.schema === CARD_SCHEMA) {
  console.log(`Oracle Cards: unchanged (${oldInfo.count} cards).`);
  oracle = oldInfo;
} else {
  console.log(`Downloading Scryfall's Oracle Cards file of ${oInfo.updated_at.slice(0, 10)}…`);
  const { list, report } = await download(oInfo, c => !SKIP.has(c.layout));
  report.duplicateOracle = list.length - new Set(list.map(c => c.oracle_id || c.id)).size;
  const verdict = acceptList(report, { previous: oldInfo?.count || 0 });
  if (!verdict.ok) throw new Error(`Scryfall's Oracle Cards file was not used: ${verdict.reason}. The bundled files are unchanged.`);
  const body = gz(list);
  save(ORACLE, body);
  oracle = { schema: CARD_SCHEMA, source: 'Scryfall bulk data: oracle-cards', updated: oInfo.updated_at, count: list.length, invalid: report.invalid, bytes: body.length };
  console.log(`  ${list.length} cards, ${mb(body.length)}.`);
}

// ---------- Sets
console.log('Asking Scryfall for its list of sets…');
const sr = await fetch('https://api.scryfall.com/sets');
if (!sr.ok) throw new Error(`Scryfall's set list failed (HTTP ${sr.status})`);
const setList = (await sr.json()).data;
if (!Array.isArray(setList) || setList.length < 500) throw new Error("Scryfall's set list wasn't usable");

// ---------- Default Cards: every printing of every set
const pInfo = await bulkMeta('default-cards');
console.log(`Downloading Scryfall's Default Cards file of ${pInfo.updated_at.slice(0, 10)} (every printing; the largest file)…`);
/** @type {Map<string, {all: number, token: number, digital: number, paper: number}>} printings in the file per set, before checks */
const raw = new Map();
const { list: prints, report: pReport } = await download(pInfo, c => {
  const s = String(c?.set || '?');
  const t = raw.get(s) || { all: 0, token: 0, digital: 0, paper: 0 };
  t.all++;
  if (SKIP.has(c?.layout)) t.token++;
  else if (c?.digital || !(c?.games || []).includes('paper')) t.digital++;
  else t.paper++;
  raw.set(s, t);
  return true;
});
const pVerdict = acceptList(pReport, { previous: oldSets?.totals?.printings || 0 });
if (!pVerdict.ok) throw new Error(`Scryfall's Default Cards file was not used: ${pVerdict.reason}. The bundled files are unchanged.`);
const pBody = gz(prints);
save(PRINTS, pBody);
console.log(`  ${prints.length} printings, ${mb(pBody.length)}.`);

// ---------- Checks: every set Scryfall lists against the printings in the bundle
/** @type {Map<string, number>} */
const kept = new Map();
for (const c of prints) kept.set(c.set, (kept.get(c.set) || 0) + 1);
const oracleIds = new Set();
const oracleList = await readCards(new Blob([readFileSync(ORACLE)]), () => true);
for (const c of oracleList.list) oracleIds.add(c.oracle_id);
const printOracle = new Set(prints.map(c => c.oracle_id).filter(Boolean));
const noPrinting = [...oracleIds].filter(id => !printOracle.has(id)).length;
const sets = setList.map(s => {
  const t = raw.get(s.code) || { all: 0, token: 0, digital: 0, paper: 0 };
  const bundled = kept.get(s.code) || 0;
  return {
    code: s.code, name: s.name, released: s.released_at || '', type: s.set_type, digital: !!s.digital, parent: s.parent_set_code || null,
    block: s.block || null, scryfall: s.card_count || 0, bundled, paper: t.paper, tokens: t.token, digitalOnly: t.digital, damaged: t.all - bundled,
    ok: bundled === (s.card_count || 0),
  };
}).sort((a, b) => (b.released || '').localeCompare(a.released || '') || a.name.localeCompare(b.name));
const unlisted = [...kept.keys()].filter(code => !setList.some(s => s.code === code));
const mismatched = sets.filter(s => !s.ok);
const paperUnique = new Set(prints.filter(c => !SKIP.has(c.layout) && !c.digital && (c.games || []).includes('paper')).map(c => c.oracle_id)).size;
const totals = {
  sets: sets.length, setsWithCards: sets.filter(s => s.scryfall > 0).length, cards: oracle.count, paperCards: paperUnique,
  printings: prints.length, scryfallPrintings: sets.reduce((a, s) => a + s.scryfall, 0),
  paperPrintings: sets.reduce((a, s) => a + s.paper, 0), tokenPrintings: sets.reduce((a, s) => a + s.tokens, 0),
  digitalPrintings: sets.reduce((a, s) => a + s.digitalOnly, 0), damaged: pReport.invalid,
};
const checks = {
  everySetMatches: !mismatched.length, mismatched: mismatched.map(s => `${s.code} (${s.name}): Scryfall ${s.scryfall}, bundled ${s.bundled}`),
  printingsOutsideListedSets: unlisted, everyCardHasAPrinting: !noPrinting, cardsWithoutPrinting: noPrinting,
  duplicatePrintings: pReport.duplicateIds, damagedLeftOut: pReport.invalid,
};
const built = new Date().toISOString();
writeFileSync(SETS, JSON.stringify({ schema: CARD_SCHEMA, source: 'Scryfall: /sets and bulk data default-cards', updated: pInfo.updated_at, built,
  bytes: pBody.length, totals, checks, sets }) + '\n');
writeFileSync(INFO, JSON.stringify({ ...oracle, built }, null, 1) + '\n');
writeReadout(prints, readJson(SETS));
printReport(readJson(SETS));

// Every set with every printing in it, in plain text (the same list cards.html saves)
function writeReadout(list, j) {
  const by = new Map();
  for (const c of list) { const l = by.get(c.set) || []; l.push(c); by.set(c.set, l); }
  const cn = (a, b) => {
    const x = parseInt(a.collector_number, 10), y = parseInt(b.collector_number, 10);
    return (Number.isFinite(x) && Number.isFinite(y) && x !== y) ? x - y : String(a.collector_number).localeCompare(String(b.collector_number)) || a.name.localeCompare(b.name);
  };
  const t = j.totals;
  const lines = [`Spellbook Table card database: Scryfall's files of ${j.updated.slice(0, 10)}`,
    `${t.cards} unique cards (${t.paperCards} on paper), ${t.printings} printings in ${t.setsWithCards} sets: ${t.paperPrintings} paper, ${t.tokenPrintings} tokens/emblems/art cards, ${t.digitalPrintings} digital only`,
    `Every set's count matches Scryfall's: ${j.checks.everySetMatches ? 'yes' : 'no'}`, ''];
  for (const st of j.sets) {
    lines.push(`== ${st.code.toUpperCase()}  ${st.name}  (${st.released || 'no date'}, ${st.type.replace(/_/g, ' ')}${st.digital ? ', digital' : ''}): ${st.bundled} of ${st.scryfall} printings`);
    for (const c of (by.get(st.code) || []).sort(cn)) lines.push(`  ${String(c.collector_number || '').padStart(5)}  ${c.name}  [${c.rarity || ''}]  ${c.mana_cost || c.card_faces?.[0]?.mana_cost || ''}  ${c.type_line || ''}`);
  }
  save(READOUT, lines.join('\n') + '\n');
  console.log(`Read-out: ${lines.length} lines in public/cards/readout.txt`);
}

function printReport(j) {
  if (!j) { console.log('No bundled card database yet: run node tools/bundle-cards.mjs'); return; }
  const t = j.totals, k = j.checks;
  console.log(`\nCard database (Scryfall's files of ${j.updated.slice(0, 10)}):`);
  console.log(`  ${t.cards} cards (${t.paperCards} on paper), ${t.printings} printings in ${t.setsWithCards} sets with cards (${t.sets} sets listed)`);
  console.log(`  printings: ${t.paperPrintings} paper cards, ${t.tokenPrintings} tokens, emblems and art cards, ${t.digitalPrintings} digital only`);
  console.log(`  check: every set's count matches Scryfall's: ${k.everySetMatches ? 'yes' : `NO (${k.mismatched.length})`}; every card has a printing: ${k.everyCardHasAPrinting ? 'yes' : `NO (${k.cardsWithoutPrinting})`}; damaged left out: ${k.damagedLeftOut}; duplicates: ${k.duplicatePrintings}`);
  for (const m of k.mismatched.slice(0, 20)) console.log(`    ${m}`);
}

async function download(info, keep) {
  const r = await fetch(info.url);
  if (!r.ok) throw new Error(`The card file download failed (HTTP ${r.status})`);
  return readCards(await r.blob(), keep);
}
