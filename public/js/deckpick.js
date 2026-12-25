// The deck chooser (Round 12, MANAFOLD-STUDY items 2116 to 2125): a window with your decks and a shelf of ready ones
// on the left, and the chosen deck on the right: its commander, bracket ("built for, plays like"), whether it fits
// the table and why not, four stat tiles, interaction against healthy ranges, plan chips, and Select. "Fix deck to
// fit" offers a copy with the cards that break the table swapped for same-type cards of about the same mana value,
// shown as a list of swaps before anything is saved. Our own design; nothing copied.
import { esc, symbolize } from './util.js';
import { cardBreaks, cleanRules } from './tablerules.js';
import { isRamp } from './handread.js';
import { deckSummary, fitsTable, builtVsPlays } from './table12.js';
import { deckText } from './cores.js';

const BRACKET_NAMES = { 1: 'Exhibition', 2: 'Core', 3: 'Upgraded', 4: 'Optimized', 5: 'cEDH' };
// (item 2118) healthy ranges for a 100-card Commander deck (a rule of thumb, like dechealth.js's template)
/** @type {Record<string, [number, number]>} */
export const INTERACTION_RANGES = { ramp: [8, 12], fast: [2, 5], tutors: [1, 4] };

const isLand = c => !!c?.fx?.type?.land;
const cardsOf = deck => [...(deck.commanders || []), ...(deck.cards || []).map(e => e.card)].filter(Boolean);
/** (item 2118) ramp, fast mana (mana for 0 or 1, or a ritual) and tutors */
export function interaction(deck, est) {
  const cards = cardsOf(deck).filter(c => !isLand(c));
  const ramp = cards.filter(isRamp).length;
  const fast = cards.filter(c => (c.fx?.mana && (c.cmc ?? 9) <= 1) || [...(c.fx?.spell || [])].some(e => e?.k === 'addMana' || e?.k === 'addManaN')).length;
  return { ramp, fast, tutors: est.tutors?.length || 0 };
}

/**
 * (item 2120) A copy of the deck that fits the table: each card that breaks a chosen table rule, each Game Changer
 * past the table's bracket (none in 1-2, three in 3), and each mass land destruction card below bracket 4, swapped
 * for the most played card of its main type, about its mana value and in its colors that breaks nothing and isn't in
 * the deck. Asks Scryfall (needs to be online). Returns the swaps and the new list as text; saves nothing.
 * @param {any} deck @param {{ bracket?: number | null, rules?: string[] }} table
 * @param {{ sf: (path: string) => Promise<any>, normalize: (raw: any) => any, estimateBracket: (d: any) => any }} deps
 */
export async function fixToFit(deck, table, { sf, normalize, estimateBracket }) {
  const rules = cleanRules(table.rules);
  const est = estimateBracket(deck);
  const b = table.bracket || 5;
  const out = new Set();
  for (const e of deck.cards) if (cardBreaks(e.card).some(k => rules.includes(k))) out.add(e.card.name);
  const gcCap = b <= 2 ? 0 : b === 3 ? 3 : Infinity;
  est.changers.filter(n => !(deck.commanders || []).some(c => c.name === n)).slice(gcCap === Infinity ? 99 : gcCap).forEach(n => out.add(n));
  if (b < 4) for (const n of est.mld || []) out.add(n);
  const have = new Set(cardsOf(deck).map(c => c.name));
  const ci = [...new Set((deck.commanders || []).flatMap(c => c.colorIdentity || []))].join('').toLowerCase() || 'c';
  const swaps = [];
  for (const name of out) {
    const e = deck.cards.find(x => x.card.name === name);
    if (!e || isLand(e.card)) continue;
    const t = ['creature', 'instant', 'sorcery', 'artifact', 'enchantment', 'planeswalker'].find(k => e.card.fx?.type?.[k]) || 'creature';
    const mv = Math.round(e.card.cmc ?? 2);
    let pick = null;
    try {
      const r = await sf('/cards/search?order=edhrec&q=' + encodeURIComponent(`legal:commander game:paper -is:digital -is:gamechanger id<=${ci} t:${t} mv>=${Math.max(0, mv - 1)} mv<=${mv + 1}`));
      for (const raw of r.data || []) {
        if (have.has(raw.name)) continue;
        if (cardBreaks(raw).some(k => rules.includes(k))) continue;
        pick = normalize(raw);
        break;
      }
    } catch { pick = null; }
    if (pick) { swaps.push({ out: name, in: pick.name, why: rules.length && cardBreaks(e.card).some(k => rules.includes(k)) ? 'table rule' : est.changers.includes(name) ? 'Game Changer' : 'land destruction' }); have.add(pick.name); e.__swap = pick; }
    else swaps.push({ out: name, in: null, why: 'no replacement found' });
  }
  const copy = { ...deck, cards: deck.cards.map(x => (x.__swap ? { card: x.__swap, qty: x.qty } : x)) };
  for (const x of deck.cards) delete x.__swap;
  return { swaps, text: deckText(copy), deck: copy };
}

/**
 * Open the chooser. opts.entries: [{ id, name, source, group: 'mine' | 'explore', commander, colors, bracket, builtFor }]
 * (builtFor: the bracket a list says it was built for). opts.load(entry) → deck. opts.table() → { bracket, rules }.
 * opts.onPick(entry, deck). opts.fix(deck) → { swaps, text }; opts.saveCopy(name, text).
 */
export function openDeckPicker(opts) {
  const { entries, load, table, onPick, estimateBracket, combosIn, fix, saveCopy, title = 'Choose a deck' } = opts;
  document.getElementById('deckPick')?.remove();
  const el = document.createElement('div');
  el.id = 'deckPick';
  el.className = 'modal';
  el.innerHTML = `<div class="modal-card dp-card"><h2>${esc(title)}</h2>
    <div class="dp-cols">
      <div class="dp-left">
        <input class="input" id="dpSearch" placeholder="Search decks, commanders, colors…" aria-label="Search decks" autofocus>
        <label class="dp-fitonly"><input type="checkbox" id="dpFitOnly"> Only decks that fit this table</label>
        <div id="dpList" class="dp-list" role="listbox" aria-label="Decks"></div>
      </div>
      <div class="dp-right" id="dpRight"><p class="muted">Choose a deck on the left to see its stats.</p></div>
    </div>
    <div class="modal-foot"><button class="btn ghost" id="dpCancel">Cancel</button></div></div>`;
  el.hidden = true;
  document.body.append(el);
  // (hidden, then shown: the window manager in dialogs.js sees it open and close)
  const close = () => { el.hidden = true; setTimeout(() => el.remove(), 0); };
  const $ = id => /** @type {HTMLElement} */ (el.querySelector('#' + id));
  const cache = new Map();
  /** @type {Map<string, { fits: boolean, why: string[] }>} */
  const fitMemo = new Map();
  let current = null;
  const pips = cs => (cs ? symbolize([...cs].map(c => `{${c}}`).join('')) : '');
  const row = e => {
    const f = fitMemo.get(e.id);
    return `<button type="button" class="dp-row${current === e.id ? ' on' : ''}" role="option" aria-selected="${current === e.id}" data-id="${esc(e.id)}">
      <b>${esc(e.name)}</b><span class="dp-meta">${pips(e.colors)}${e.bracket ? ` <i class="bdot b${e.bracket}" title="Bracket ${e.bracket}: ${BRACKET_NAMES[e.bracket] || ''}">${e.bracket}</i>` : ''}${e.power ? ` <small>✦ ${e.power} power</small>` : ''}</span>
      ${e.commander ? `<small class="muted">${esc(e.commander)}</small>` : ''}${f && !f.fits ? `<small class="dp-why">${esc(f.why.join(', '))}</small>` : ''}</button>`;
  };
  const renderList = () => {
    const q = /** @type {HTMLInputElement} */ ($('dpSearch')).value.trim().toLowerCase();
    const fitOnly = /** @type {HTMLInputElement} */ ($('dpFitOnly')).checked;
    const show = entries.filter(e => (!q || `${e.name} ${e.commander || ''} ${e.colors || ''}`.toLowerCase().includes(q)) && (!fitOnly || fitMemo.get(e.id)?.fits !== false));
    // (item 2121) decks known to fit come first in each group, then unknown, then the ones that don't
    const rank = e => (fitMemo.get(e.id)?.fits === false ? 2 : fitMemo.has(e.id) ? 0 : 1);
    const sec = (g, label) => {
      const list = show.filter(e => e.group === g).sort((a, b) => rank(a) - rank(b));
      return list.length ? `<h3>${label} <small class="muted">${list.length}</small></h3>${list.map(row).join('')}` : '';
    };
    $('dpList').innerHTML = sec('mine', 'Your decks') + sec('explore', 'Explore') || '<p class="muted">No decks match.</p>';
  };
  const renderRight = async e => {
    current = e.id;
    renderList();
    $('dpRight').innerHTML = '<p class="muted">Loading the deck…</p>';
    let deck;
    try { deck = cache.get(e.id) || await load(e); cache.set(e.id, deck); } catch (err) { $('dpRight').innerHTML = `<p class="warn">Couldn't load it: ${esc(err.message)}</p>`; return; }
    if (current !== e.id) return;
    const est = estimateBracket(deck);
    const sum = deckSummary(deck, estimateBracket, cs => combosIn(cs, deck.spellbook));
    e.power = sum.power;
    const t = table();
    const fit = fitsTable(deck, t, estimateBracket, cs => combosIn(cs, deck.spellbook));
    fitMemo.set(e.id, fit);
    const ia = interaction(deck, est);
    const spells = cardsOf(deck).filter(c => !isLand(c));
    const avg = spells.length ? spells.reduce((a, c) => a + (c.cmc ?? 0), 0) / spells.length : 0;
    const bar = (label, v, [lo, hi]) => `<div class="dp-bar"><span>${label}</span><span class="dp-track" style="--lo:${lo / (hi * 1.6)};--hi:${hi / (hi * 1.6)};--v:${Math.min(1, v / (hi * 1.6))}"><i></i></span><b class="${v < lo ? 'low' : v > hi ? 'high' : 'ok'}">${v}</b><small class="muted">${lo}–${hi}</small></div>`;
    const cmd = deck.commanders?.[0];
    const built = builtVsPlays(e.builtFor, est.bracket);
    $('dpRight').innerHTML = `<div class="dp-top">${cmd?.imgNormal ? `<img class="dp-cmd" src="${esc(cmd.imgNormal)}" alt="${esc(cmd.name)}">` : ''}
      <div><h3>${esc(e.name)}</h3><div class="muted">${esc((deck.commanders || []).map(c => c.name).join(' + '))}</div>
      <p><i class="bdot b${est.bracket}">${est.bracket}</i> Bracket ${est.bracket} · ${BRACKET_NAMES[est.bracket]}${built ? `<br><small class="muted">${esc(built)}</small>` : ''}</p>
      <p class="dp-fit ${fit.fits ? 'ok' : 'bad'}">${fit.fits ? '✓ Fits this table' : `▲ Doesn't fit this table: ${esc(fit.why.join(', '))}`}</p></div></div>
      <div class="stat-row dp-tiles">${[['Avg. MV', avg.toFixed(1), 'Average mana value of the nonland cards'], ['Game Changers', est.changers.length, est.changers.join(', ') || 'None'], ['Spice', sum.spice, 'How much of the deck touches a table rule, weighted by how much tables mind it (0-100)'], ['Power', sum.power, 'Our power estimate on one 0-100 scale: bracket, Game Changers, combos, tutors, fast mana and the curve']].map(([l, v, tt]) => `<div class="stat" title="${esc(String(tt))}"><b class="stat-v">${esc(String(v))}</b><span class="stat-l">${l}</span></div>`).join('')}</div>
      <div class="dp-ia"><b>Interaction</b> <small class="muted">healthy range</small>${bar('Ramp', ia.ramp, INTERACTION_RANGES.ramp)}${bar('Fast mana', ia.fast, INTERACTION_RANGES.fast)}${bar('Tutors', ia.tutors, INTERACTION_RANGES.tutors)}</div>
      ${sum.chips.length || sum.combos.length ? `<p class="dp-chips">${sum.chips.map(c => `<span class="chip">${esc(c)}</span>`).join('')}${sum.combos.map(c => `<span class="chip combo" title="A combo by what it does">${esc(c)}</span>`).join('')}</p>` : ''}
      <div class="dp-actions"><button class="btn primary" id="dpSelect">Select this deck</button>${!fit.fits && fix ? '<button class="btn" id="dpFix" title="A copy with the cards that break this table swapped for similar cards (asks Scryfall); nothing is saved until you choose">Fix deck to fit…</button>' : ''}</div>
      <div id="dpFixOut"></div>`;
    renderList();
    $('dpSelect').addEventListener('click', () => { close(); onPick(e, deck); });
    el.querySelector('#dpFix')?.addEventListener('click', async () => {
      $('dpFixOut').innerHTML = '<p class="muted">Looking for replacements…</p>';
      try {
        const r = await fix(deck);
        if (!r.swaps.length) { $('dpFixOut').innerHTML = '<p class="muted">Nothing to swap: the reasons are the bracket estimate itself (combos or extra turns that need more than single swaps).</p>'; return; }
        $('dpFixOut').innerHTML = `<h4>Swaps</h4><ul class="dp-swaps">${r.swaps.map(s => `<li><s>${esc(s.out)}</s> → ${s.in ? `<b>${esc(s.in)}</b>` : '<i>none found</i>'} <small class="muted">(${esc(s.why)})</small></li>`).join('')}</ul>
          <p><button class="btn primary" id="dpFixUse">Use the fixed copy</button> <button class="btn" id="dpFixSave">Save the copy to the library</button></p>`;
        $('dpFixUse').addEventListener('click', () => { close(); onPick({ ...e, name: `${e.name} (fixed)`, source: r.text }, r.deck); });
        $('dpFixSave').addEventListener('click', async () => { await saveCopy(`${e.name} (fixed)`, r.text); $('dpFixSave').textContent = 'Saved'; $('dpFixSave').setAttribute('disabled', ''); });
      } catch (err) { $('dpFixOut').innerHTML = `<p class="warn">${esc(err.message)}</p>`; }
    });
  };
  $('dpList').addEventListener('click', ev => {
    const b = /** @type {HTMLElement | null} */ (ev.target instanceof Element ? ev.target.closest('.dp-row') : null);
    const e = b && entries.find(x => x.id === b.dataset.id);
    if (e) renderRight(e);
  });
  $('dpSearch').addEventListener('input', renderList);
  $('dpFitOnly').addEventListener('change', renderList);
  $('dpCancel').addEventListener('click', () => el.remove());
  el.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } });
  renderList();
  requestAnimationFrame(() => { el.hidden = false; });
  return el;
}
