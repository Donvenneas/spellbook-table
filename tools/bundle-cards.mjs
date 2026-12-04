// Builds the card database that ships with the game (public/cards/), so card lookups, searches, random decks and the
// deck builder work on a PC with no internet connection (bulk.js importBundled). It is Scryfall's "Oracle Cards" bulk
// file (one entry per card), checked card by card (carddata.js check) and slimmed to the fields the game reads
// (bulk.js readCards), saved as gzipped JSON Lines with a small description file beside it.
// make-shareable-zip.ps1 runs it when the file is missing or more than a week old; run it by hand with
//   node tools/bundle-cards.mjs [--force]
// Card pictures are not included (they would take several GB); they still come from Scryfall when online.
import { writeFileSync, readFileSync, mkdirSync, existsSync, renameSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bulkMeta, readCards } from '../public/js/bulk.js';
import { acceptList, CARD_SCHEMA } from '../public/js/carddata.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'public', 'cards');
const FILE = join(dir, 'oracle-cards.jsonl.gz'), INFO = join(dir, 'oracle-cards.json');
const WEEK = 7 * 24 * 3600 * 1000;
const force = process.argv.includes('--force');
const ifOld = process.argv.includes('--if-old');

// (Scryfall asks API clients for a User-Agent and an Accept header; a generic name, nothing about this PC)
const realFetch = globalThis.fetch;
globalThis.fetch = (url, init = {}) => realFetch(url, { ...init, headers: { 'User-Agent': 'SpellbookTable/1.0', Accept: 'application/json;q=0.9,*/*;q=0.8', ...(init.headers || {}) } });

let old = null;
try { old = JSON.parse(readFileSync(INFO, 'utf8')); } catch { /* none yet */ }
if (ifOld && !force && old && existsSync(FILE) && Date.now() - Date.parse(old.built) < WEEK) {
  console.log(`Card database is up to date (${old.count} cards, Scryfall's file of ${old.updated}).`);
  process.exit(0);
}
const info = await bulkMeta('oracle-cards');
if (!force && old && existsSync(FILE) && old.updated === info.updated_at && old.schema === CARD_SCHEMA) {
  writeFileSync(INFO, JSON.stringify({ ...old, built: new Date().toISOString() }, null, 1) + '\n');
  console.log(`Card database is up to date (${old.count} cards, Scryfall's file of ${old.updated}).`);
  process.exit(0);
}
console.log(`Downloading Scryfall's Oracle Cards file of ${info.updated_at}…`);
const r = await fetch(info.url);
if (!r.ok) throw new Error(`The card file download failed (HTTP ${r.status})`);
const blob = new Blob([await r.arrayBuffer()]);
const SKIP = new Set(['token', 'double_faced_token', 'emblem', 'art_series']);
const { list, report } = await readCards(blob, c => !SKIP.has(c.layout));
report.duplicateOracle = list.length - new Set(list.map(c => c.oracle_id || c.id)).size;
const verdict = acceptList(report, { previous: old?.count || 0 });
if (!verdict.ok) throw new Error(`Scryfall's card file was not used: ${verdict.reason}. The bundled file is unchanged.`);
const body = gzipSync(Buffer.from(list.map(c => JSON.stringify(c)).join('\n') + '\n'), { level: 9 });
mkdirSync(dir, { recursive: true });
// (written beside and swapped in, so a failed run never leaves half a file)
writeFileSync(FILE + '.tmp', body);
renameSync(FILE + '.tmp', FILE);
const meta = { schema: CARD_SCHEMA, source: 'Scryfall bulk data: oracle-cards', updated: info.updated_at, count: list.length, invalid: report.invalid,
  bytes: body.length, built: new Date().toISOString() };
writeFileSync(INFO, JSON.stringify(meta, null, 1) + '\n');
console.log(`Card database: ${list.length} cards (${report.invalid} damaged left out), ${(body.length / 1048576).toFixed(1)} MB in public/cards.`);
