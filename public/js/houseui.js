// The custom format window (Phase 8): a form for houserules.js, and the custom formats saved on this PC
import { esc, store } from './util.js';
import { FORMATS, formatOf } from './formats.js';
import { HOUSE_BASES, HOUSE_LIMITS, cleanHouse, houseKey, parseHouse, isHouse, houseText } from './houserules.js';

const KEY = 'ct.houses', MAX = 20;
/** Saved custom formats, newest first @returns {string[]} */
export const savedHouses = () => { const l = store(KEY); return Array.isArray(l) ? l.filter(isHouse).slice(0, MAX) : []; };
/** Keep one (an edited one takes its old place) @param {string} key @param {string | null} [old] */
export function saveHouse(key, old = null) {
  const l = savedHouses().filter(k => k !== key), i = old ? l.indexOf(old) : -1;
  if (i >= 0) l[i] = key; else l.unshift(key);
  store(KEY, l.slice(0, MAX));
}
export const removeHouse = (/** @type {string} */ key) => { store(KEY, savedHouses().filter(k => k !== key)); };

const FIELDS = /** @type {[string, string, string][]} */ ([
  ['life', 'Starting life', ''], ['hand', 'Opening hand', 'cards'], ['players', 'Players', ''], ['lands', 'Lands already in play', 'taken from each library'],
  ['deck', 'Deck size', 'cards'], ['copies', 'Copies of a card', 'at most'], ['cmdDamage', 'Commander damage that loses', '0 turns it off'], ['poison', 'Poison counters that lose', ''],
]);
/** What a field holds in the base format @param {any} b @param {string} k */
const was = (b, k) => ({ life: b.life, hand: 7, players: b.seats, lands: 0, deck: b.deck, copies: b.copies, cmdDamage: b.cmdDamage, poison: b.poison || 10 })[/** @type {'life'} */ (k)];

/** @type {HTMLElement | null} */ let el = null;
/** Open the window. onUse gets the format key @param {{ key?: string, onUse: (key: string) => void, onRemove?: (key: string) => void }} opts */
export function openHouse(opts) {
  if (!el) {
    el = document.createElement('div');
    el.id = 'houseModal'; el.className = 'modal'; el.hidden = true;
    document.body.append(el);
  }
  const root = el, old = isHouse(opts.key) ? /** @type {string} */ (opts.key) : null;
  let h = cleanHouse(old ? parseHouse(old) : { base: HOUSE_BASES.includes(opts.key || '') ? opts.key : 'commander' });
  const $ = (/** @type {string} */ s) => /** @type {any} */ (root.querySelector(s));
  const draw = () => {
    const b = FORMATS[h.base];
    root.innerHTML = `<div class="modal-card house-card"><h2>${old ? 'Edit your format' : 'A format of your own'}</h2>
      <p class="muted">Start from a format, then change what your table plays differently. The rules are saved with every game, replay and challenge link.</p>
      <div class="house-grid">
        <label>Name <input class="input" data-h="name" maxlength="40" placeholder="Custom ${esc(b.name)}" value="${esc(h.name)}"></label>
        <label>Based on <select class="input" data-h="base">${HOUSE_BASES.map(k => `<option value="${k}" ${k === h.base ? 'selected' : ''}>${esc(FORMATS[k].name)}</option>`).join('')}</select></label>
        ${FIELDS.filter(([k]) => k !== 'cmdDamage' || b.commander).map(([k, label, note]) => `<label>${label}${note ? ` <span class="muted">(${note})</span>` : ''} <input class="input" type="number" inputmode="numeric" data-h="${k}" min="${HOUSE_LIMITS[k][0]}" max="${HOUSE_LIMITS[k][1]}" value="${/** @type {any} */ (h)[k] ?? was(b, k)}"></label>`).join('')}
      </div>
      <div class="house-checks">
        <label><input type="checkbox" data-h="exact" ${(h.exact ?? !!b.exact) ? 'checked' : ''}> Decks have exactly that many cards</label>
        <label><input type="checkbox" data-h="freeMull" ${(h.freeMull ?? !!b.freeMull) ? 'checked' : ''}> First mulligan is free</label>
        <label><input type="checkbox" data-h="any" ${h.any ? 'checked' : ''}> Any card is legal (except the banned list below)</label>
      </div>
      <div class="house-grid">
        <label>Banned here <textarea class="input" data-h="ban" rows="4" placeholder="One card name on each line">${esc(h.ban.join('\n'))}</textarea></label>
        <label>Allowed here, whatever ${esc(b.name)} says <textarea class="input" data-h="allow" rows="4" placeholder="One card name on each line">${esc(h.allow.join('\n'))}</textarea></label>
      </div>
      <p id="houseSum" role="status"></p>
      <div class="modal-foot"><button class="btn ghost" data-close>Cancel</button>${old ? '<button class="btn ghost danger" data-act="remove">Delete this format</button>' : ''}<button class="btn primary" data-act="use">Use this format</button></div></div>`;
    sum();
  };
  const read = () => {
    const base = $('[data-h="base"]').value, b = FORMATS[base];
    /** @type {any} */ const r = { base, name: $('[data-h="name"]').value, ban: $('[data-h="ban"]').value, allow: $('[data-h="allow"]').value, any: $('[data-h="any"]').checked };
    // (only what differs from the base is kept, so the summary says what is really different)
    for (const [k] of FIELDS) { const f = $(`[data-h="${k}"]`); if (f && f.value !== '' && +f.value !== was(b, k)) r[k] = f.value; }
    for (const k of ['exact', 'freeMull']) if ($(`[data-h="${k}"]`).checked !== !!b[k]) r[k] = $(`[data-h="${k}"]`).checked;
    return cleanHouse(r);
  };
  const sum = () => { h = read(); $('#houseSum').textContent = `${houseText(h, FORMATS[h.base])}.`; };
  root.oninput = sum;
  root.onchange = e => { const t = /** @type {any} */ (e.target); if (t.dataset?.h === 'base') { const keep = read(); h = cleanHouse({ base: keep.base, name: keep.name, ban: keep.ban, allow: keep.allow, any: keep.any }); draw(); $('[data-h="base"]').focus(); } };
  root.onclick = e => {
    const b = /** @type {HTMLElement} */ (e.target).closest?.('button');
    if (!b) return;
    if (b.matches('[data-close]')) root.hidden = true;
    else if (b.dataset.act === 'use') { const key = houseKey(read()); saveHouse(key, old); root.hidden = true; opts.onUse(key); }
    else if (b.dataset.act === 'remove' && old) { removeHouse(old); root.hidden = true; opts.onRemove?.(old); }
  };
  draw();
  root.hidden = false;
}
/** The options for a format list: the formats, the saved custom ones, and a way to make one @param {string} current */
export function formatOptions(current) {
  const opt = (/** @type {string} */ k, /** @type {any} */ f) => `<option value="${esc(k)}" ${k === current ? 'selected' : ''}>${esc(f.name)}${f.seats === 2 && !f.house ? ' (1 v 1)' : ''}</option>`;
  const own = [...new Set([...(isHouse(current) ? [current] : []), ...savedHouses()])];
  return Object.entries(FORMATS).map(([k, f]) => opt(k, f)).join('') + `<optgroup label="Your formats">${own.map(k => opt(k, formatOf(k))).join('')}<option value="+new">Make a format…</option></optgroup>`;
}
