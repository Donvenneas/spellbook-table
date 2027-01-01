// The screens' shared helpers from program phase 4: the Settings window's sections and search, and Find anything
// (Ctrl+K). Only the interface: nothing here reads or changes a game.
import { esc } from './util.js';

/** Shorter text without accents or case, so "Séance" is found by "seance". */
export const plain = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}+]+/gu, ' ').trim();

/**
 * How well a name fits what was typed: 0 is no match, higher is better. Every word typed must start a word of the name
 * (best) or be somewhere inside it; "extra" holds words that count but never beat the name itself.
 */
export function score(name, typed, extra = '') {
  const q = plain(typed), n = plain(name), all = `${n} ${plain(extra)}`;
  if (!q) return 0;
  if (n === q) return 100;
  if (n.startsWith(q)) return 80 - Math.min(20, n.length / 4);
  let s = 0;
  const words = q.split(' ');
  for (const w of words) {
    if (` ${n}`.includes(` ${w}`)) s += 10;
    else if (w.length > 1 && n.includes(w)) s += 5;
    else if (` ${all}`.includes(` ${w}`)) s += 3;
    else return 0;
  }
  return s / words.length * 4 + (n.includes(q) ? 8 : 0);
}

/** The best entries for what was typed: at most `each` of a kind, kinds in the order of their best entry. */
export function rank(entries, typed, each = 6) {
  const found = entries.map((e, i) => ({ e, i, s: score(e.name, typed, e.words) * (e.weight || 1) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s || a.i - b.i);
  /** @type {Map<string, any[]>} */ const kinds = new Map();
  for (const { e } of found) { const l = kinds.get(e.kind) || []; if (l.length < each) l.push(e); kinds.set(e.kind, l); }
  return [...kinds].flatMap(([, l]) => l);
}

// ---------- Settings
const $ = id => /** @type {any} */ (document.getElementById(id));
const label = row => [...row.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').trim() || row.querySelector('b')?.textContent || '';
/** Shows one section of the Settings window. */
export function showSettings(key) {
  $('setFind').value = '';
  for (const p of $('setPages').querySelectorAll('.set-page')) { p.hidden = p.dataset.set !== key; for (const r of p.querySelectorAll('.disp-row')) r.hidden = false; }
  for (const b of $('setNav').querySelectorAll('button')) { const on = b.dataset.set === key; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; }
  $('setNone').hidden = true; $('setPages').scrollTop = 0;
}
/** Every setting as an entry for Find anything. */
export const settingEntries = open => [...$('setPages').querySelectorAll('.set-page')].flatMap(p => [...p.querySelectorAll('.disp-row')].map(r => ({
  kind: 'Setting', name: label(r), words: `${r.title} ${r.textContent} ${p.dataset.set}`, note: p.querySelector('h3')?.firstChild?.textContent?.trim() || '',
  run: () => { open(); showSettings(p.dataset.set); const d = r.closest('details'); if (d) d.open = true; r.scrollIntoView({ block: 'center' }); r.classList.add('found16'); setTimeout(() => r.classList.remove('found16'), 2400); r.querySelector('input, select, button')?.focus({ preventScroll: true }); },
})));
export function startSettings() {
  // (what a tooltip says is shown under the row: touch screens have no tooltips)
  for (const r of $('setPages').querySelectorAll('.disp-row[title]')) { if (r.querySelector('.muted')) continue; const s = document.createElement('span'); s.className = 'muted'; s.textContent = r.title; r.append(s); r.removeAttribute('title'); }
  let was = 'general';
  $('setNav').addEventListener('click', e => { const b = e.target.closest?.('[data-set]'); if (b) { was = b.dataset.set; showSettings(was); } });
  $('setFind').addEventListener('input', () => {
    const q = $('setFind').value;
    if (!plain(q)) { showSettings(was); return; }
    let any = false;
    for (const p of $('setPages').querySelectorAll('.set-page')) {
      let here = false;
      for (const r of p.querySelectorAll('.disp-row')) { const hit = score(label(r), q, `${r.textContent} ${p.dataset.set}`) > 0; r.hidden = !hit; here ||= hit; if (hit) { const d = r.closest('details'); if (d) d.open = true; } }
      p.hidden = !here; any ||= here;
    }
    for (const b of $('setNav').querySelectorAll('button')) b.classList.remove('active');
    $('setNone').hidden = any;
  });
}

// ---------- Find anything (Ctrl+K)
/**
 * @param {{ entries: () => any[] | Promise<any[]>, cards: (q: string) => Promise<any[]> }} from the entries that are
 * always there (screens, settings, decks, help), and a card search. An entry: { kind, name, note, words, run }.
 */
export function startFinder(from) {
  const box = $('findModal'), input = $('findInput'), list = $('findList');
  let entries = [], shown = [], at = 0, turn = 0;
  /** the screens, settings and topics being collected: until they are here no row is shown, or Enter would open a card instead of Help @type {Promise<void> | null} */ let loading = null;
  const draw = () => {
    let kind = '';
    list.innerHTML = shown.map((e, i) => `${e.kind === kind ? '' : `<div class="find-kind" role="presentation">${esc(kind = e.kind)}</div>`}<div class="find-row" role="option" id="find-${i}" data-i="${i}" aria-selected="${i === at}"><b>${esc(e.name)}</b><span class="muted">${esc(e.note || '')}</span></div>`).join('')
      || `<p class="muted find-none">${loading ? 'Looking…' : plain(input.value) ? 'Nothing found. Cards need the card database (Updates).' : 'Type the name of a screen, setting, deck, card or help topic.'}</p>`;
    input.setAttribute('aria-activedescendant', shown.length ? `find-${at}` : '');
    list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  };
  const look = async () => {
    const q = input.value, mine = ++turn;
    if (loading) { draw(); return; }
    shown = plain(q) ? rank(entries, q) : entries.filter(e => e.kind === 'Screen').slice(0, 8); at = 0; draw();
    if (plain(q).length < 2) return;
    const cards = await from.cards(q).catch(() => []);
    if (mine !== turn || box.hidden || !cards.length) return;
    const exact = plain(cards[0].name) === plain(q);
    shown = exact ? [...cards, ...shown] : [...shown, ...cards]; draw();
  };
  const go = i => { const e = shown[i]; if (!e) return; box.hidden = true; setTimeout(() => e.run(), 0); };
  input.addEventListener('input', look);
  input.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) at = (at + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length; draw(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (loading) loading.then(() => { if (!box.hidden) go(0); }); else go(at); }
    else if (e.key === 'Escape') { e.preventDefault(); box.hidden = true; }
  });
  list.addEventListener('click', e => { const r = e.target.closest?.('.find-row'); if (r) go(+r.dataset.i); });
  $('btnFindClose').addEventListener('click', () => { box.hidden = true; });
  const open = async () => { input.value = ''; entries = []; shown = []; at = 0; box.hidden = false; draw(); setTimeout(() => input.focus(), 0); loading = Promise.resolve(from.entries()).catch(() => []).then((/** @type {any[]} */ l) => { entries = l; loading = null; if (!box.hidden) look(); }); draw(); await loading; };
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); e.stopPropagation(); if (box.hidden) open(); else box.hidden = true; } }, true);
  return open;
}
