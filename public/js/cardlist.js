// The card list page (cards.html, 1.94.0): every set and every printing in the card database that came with the game
// (public/cards, tools/bundle-cards.mjs), read from this folder with no internet connection, with the checks of the
// last build against Scryfall's own counts. The printings are checked card by card on the way in (bulk.js readCards).
import { readCards } from './bulk.js';
import { esc } from './util.js';

const $ = id => /** @type {any} */ (document.getElementById(id));
const TOKENS = new Set(['token', 'double_faced_token', 'emblem', 'art_series']);
const kindOf = c => TOKENS.has(c.layout) ? 'tokens' : c.digital || !(c.games || []).includes('paper') ? 'digital' : 'paper';
const num = n => Number(n || 0).toLocaleString();
const SHOW = 400;

/** @type {any} */ let info = null;
/** @type {Map<string, any[]>} */ const bySet = new Map();
/** @type {any[]} */ let all = [];
const open = new Set();

async function start() {
  try {
    const r = await fetch('cards/sets.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    info = await r.json();
  } catch {
    $('clStatus').textContent = 'No card database in this folder. Build it with: node tools/bundle-cards.mjs (or the shareable zip, which includes it).';
    return;
  }
  showTotals();
  render();
  try {
    const r = await fetch('cards/default-cards.jsonl.gz');
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const t0 = performance.now();
    const { list, report } = await readCards(await r.blob(), () => true, s => { $('clStatus').textContent = s; });
    all = list.sort((a, b) => a.set.localeCompare(b.set) || cmpNumber(a.collector_number, b.collector_number) || a.name.localeCompare(b.name));
    for (const c of all) { const l = bySet.get(c.set) || []; l.push(c); bySet.set(c.set, l); }
    $('clStatus').textContent = `Read ${num(all.length)} printings in ${((performance.now() - t0) / 1000).toFixed(1)} s from this folder${report.invalid ? `, ${num(report.invalid)} damaged left out` : ', none damaged'}.`;
    $('btnClText').disabled = false;
    render();
  } catch (e) {
    $('clStatus').textContent = `The printings couldn't be read: ${e?.message || e}`;
  }
}

function cmpNumber(a, b) {
  const x = parseInt(a, 10), y = parseInt(b, 10);
  return (Number.isFinite(x) && Number.isFinite(y) && x !== y) ? x - y : String(a).localeCompare(String(b));
}

function showTotals() {
  const t = info.totals, k = info.checks;
  const tile = (n, label) => `<div><b>${num(n)}</b><span class="muted">${esc(label)}</span></div>`;
  $('clTotals').innerHTML = tile(t.cards, 'unique cards') + tile(t.paperCards, 'unique cards on paper') + tile(t.setsWithCards, 'sets')
    + tile(t.printings, 'printings in all') + tile(t.paperPrintings, 'paper printings') + tile(t.tokenPrintings, 'tokens, emblems, art cards') + tile(t.digitalPrintings, 'digital-only printings');
  const row = (ok, what, detail = '') => `<tr><td class="${ok ? 'pass' : 'fail'}">${ok ? 'pass' : 'fail'}</td><td>${esc(what)}</td><td class="muted">${esc(detail)}</td></tr>`;
  $('clChecks').innerHTML = `<h3>Checks of this copy (Scryfall's files of ${esc(new Date(info.updated).toLocaleDateString())})</h3><table><tbody>
    ${row(k.everySetMatches, "Every set has as many printings as Scryfall lists for it", k.everySetMatches ? `${num(info.sets.length)} sets, ${num(t.scryfallPrintings)} printings` : k.mismatched.slice(0, 5).join('; '))}
    ${row(!k.printingsOutsideListedSets.length, 'Every printing belongs to a listed set', k.printingsOutsideListedSets.join(', '))}
    ${row(k.everyCardHasAPrinting, 'Every unique card has at least one printing', k.cardsWithoutPrinting ? `${k.cardsWithoutPrinting} without` : '')}
    ${row(!k.damagedLeftOut, 'No damaged cards', k.damagedLeftOut ? `${k.damagedLeftOut} left out` : 'every card passed the data checks')}
    ${row(!k.duplicatePrintings, 'No printing twice', k.duplicatePrintings ? `${k.duplicatePrintings} twice` : '')}
  </tbody></table>`;
}

function render() {
  const q = $('clSearch').value.trim().toLowerCase();
  const kind = $('clKind').value;
  const head = $('clTable').tHead, body = $('clTable').tBodies[0];
  const setHit = s => !q || s.code.toLowerCase() === q || s.name.toLowerCase().includes(q);
  const cardHit = c => (kind === 'all' || kindOf(c) === kind) && (!q || c.name.toLowerCase().includes(q));
  // A search that names cards but no set: the matching printings, across sets
  const sets = info.sets.filter(s => setHit(s));
  if (q && !sets.length && all.length) {
    const found = all.filter(cardHit);
    head.innerHTML = '<tr><th>Card</th><th>Set</th><th>Number</th><th>Rarity</th><th>Cost</th><th>Type</th></tr>';
    const setName = new Map(info.sets.map(s => [s.code, s.name]));
    body.innerHTML = found.slice(0, SHOW).map(c => `<tr><td>${esc(c.name)}</td><td>${esc(setName.get(c.set) || c.set)} <span class="muted">${esc(c.set.toUpperCase())}</span></td><td>${esc(c.collector_number || '')}</td><td>${esc(c.rarity || '')}</td><td>${esc(c.mana_cost || c.card_faces?.[0]?.mana_cost || '')}</td><td>${esc(c.type_line || '')}</td></tr>`).join('')
      + `<tr><td colspan="6" class="muted">${num(found.length)} printing${found.length === 1 ? '' : 's'} of ${num(new Set(found.map(c => c.oracle_id || c.name)).size)} card${found.length === 1 ? '' : 's'}${found.length > SHOW ? ` (the first ${SHOW} shown)` : ''}.</td></tr>`;
    return;
  }
  head.innerHTML = '<tr><th>Released</th><th>Code</th><th>Set</th><th>Type</th><th class="num">Scryfall</th><th class="num">Here</th><th>Check</th></tr>';
  const kindCount = s => kind === 'all' ? s.bundled : kind === 'paper' ? s.paper : kind === 'tokens' ? s.tokens : s.digitalOnly;
  body.innerHTML = sets.filter(s => kindCount(s) > 0).map(s => {
    const rows = [`<tr><td>${esc(s.released)}</td><td>${esc(s.code.toUpperCase())}</td><td><button class="set-btn" data-set="${esc(s.code)}" aria-expanded="${open.has(s.code)}">${esc(s.name)}</button></td><td class="muted">${esc(s.type.replace(/_/g, ' '))}${s.digital ? ', digital' : ''}</td><td class="num">${num(s.scryfall)}</td><td class="num">${num(kindCount(s))}</td><td class="${s.ok ? 'pass' : 'fail'}">${s.ok ? 'match' : 'differs'}</td></tr>`];
    if (open.has(s.code)) {
      // (the set itself matched the search: all of its cards of the kind shown)
      const cards = (bySet.get(s.code) || []).filter(c => kind === 'all' || kindOf(c) === kind);
      rows.push(`<tr class="cards"><td></td><td colspan="6">${!all.length ? '<span class="muted">Still reading the printings…</span>' : `<table><tbody>${cards.map(c => `<tr><td class="num">${esc(c.collector_number || '')}</td><td>${esc(c.name)}</td><td>${esc(c.rarity || '')}</td><td>${esc(c.mana_cost || c.card_faces?.[0]?.mana_cost || '')}</td><td>${esc(c.type_line || '')}</td><td class="muted">${esc(kindOf(c))}</td></tr>`).join('')}</tbody></table>`}</td></tr>`);
    }
    return rows.join('');
  }).join('') || '<tr><td colspan="7" class="muted">Nothing matches.</td></tr>';
}

// The full read-out: every set, then every printing in it
function fullText() {
  const t = info.totals;
  const lines = [`Spellbook Table card database: Scryfall's files of ${info.updated.slice(0, 10)}`,
    `${t.cards} unique cards (${t.paperCards} on paper), ${t.printings} printings in ${t.setsWithCards} sets: ${t.paperPrintings} paper, ${t.tokenPrintings} tokens/emblems/art cards, ${t.digitalPrintings} digital only`,
    `Every set's count matches Scryfall's: ${info.checks.everySetMatches ? 'yes' : 'no'}`, ''];
  for (const s of info.sets) {
    lines.push(`== ${s.code.toUpperCase()}  ${s.name}  (${s.released || 'no date'}, ${s.type.replace(/_/g, ' ')}${s.digital ? ', digital' : ''}): ${s.bundled} of ${s.scryfall} printings`);
    for (const c of bySet.get(s.code) || []) lines.push(`  ${String(c.collector_number || '').padStart(5)}  ${c.name}  [${c.rarity || ''}]  ${c.mana_cost || ''}  ${c.type_line || ''}`);
  }
  return lines.join('\n') + '\n';
}

$('clSearch').addEventListener('input', render);
$('clKind').addEventListener('change', render);
$('clTable').addEventListener('click', e => {
  const b = e.target.closest('.set-btn');
  if (!b) return;
  if (open.has(b.dataset.set)) open.delete(b.dataset.set); else open.add(b.dataset.set);
  render();
});
$('btnClText').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([fullText()], { type: 'text/plain' }));
  a.download = `spellbook-table-every-card-${info.updated.slice(0, 10)}.txt`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});
start();
