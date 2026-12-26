// The puzzle editor (item 744, FORGE-STUDY F27; it replaces item 130's text boxes): a person builds a board by clicks.
// Search for a card (the saved card file first, then Scryfall), click it, and it goes to the zone chosen with "Add
// here": a player's battlefield, hand, graveyard, exile, the top of the library (in order) or the rest of the library,
// or the commander. Battlefield cards can be tapped and given +1/+1 counters; each player has a name, life and a
// commander that may start on the battlefield. The board is plain puzzle JSON (puzzles.js): "Try it" plays it, "Save
// as file" downloads it, "Open a file" loads one back (checked by cleanPuzzle, since files are untrusted), and the
// draft is kept between visits. Nothing here touches a game: a puzzle is started the same way as any other.
import { sf, normalize } from './scryfall.js';
import { usable } from './carddata.js';
import { esc, store } from './util.js';
import { cleanPuzzle, validPuzzle, boardToPuzzle, PUZZLE_ZONES } from './puzzles.js';

const ZONE_LABEL = { battlefield: 'Battlefield', hand: 'Hand', graveyard: 'Graveyard', exile: 'Exile', libraryTop: 'Library top', library: 'Rest of library', commander: 'Commander' };
const ZONE_NOTE = { libraryTop: 'first is drawn first', library: 'shuffled; 20 Wastes fill a short one' };
export const PE_START = {
  app: 'spellbook-table-puzzle', name: 'My puzzle', goal: 'win this turn',
  players: [
    { name: 'You', commander: 'Krenko, Tin Street Kingpin', battlefield: ['Mountain', 'Mountain', 'Mountain'], hand: ['Lightning Bolt'] },
    { name: 'Opponent', commander: 'Kenrith, the Returned King', life: 3, battlefield: ['Plains'] },
  ],
};
const entryName = e => (typeof e === 'string' ? e : e.name);
// (a battlefield entry is a name, or { name, tapped, counters } when either is set)
const entryOf = (name, tapped, counters) => (tapped || counters ? { name, ...(tapped ? { tapped: true } : {}), ...(counters ? { counters } : {}) } : name);

/**
 * @param {{ $: (id: string) => any, startPuzzle: Function, download: Function, getGame: () => any, challenge: (pz: any) => Promise<string> }} deps
 */
export function initPuzzleEditor({ $, startPuzzle, download, getGame, challenge }) {
  /** @type {any} */ let pz = null;
  let target = { seat: 0, zone: 'battlefield' };
  let searchNo = 0;
  const say = t => { $('peStatus').textContent = t; };
  const keep = () => store('ct.puzzleDraft', pz);
  const seatName = i => pz.players[i]?.name || `Player ${i + 1}`;

  function open() {
    pz = cleanPuzzle(store('ct.puzzleDraft')) || structuredClone(PE_START);
    target = { seat: 0, zone: 'battlefield' };
    render();
    say('');
    $('puzzleEditModal').hidden = false;
    $('peQuery').focus();
  }
  function close() { keep(); $('puzzleEditModal').hidden = true; }

  function showTarget() {
    if (target.seat >= pz.players.length) target = { seat: 0, zone: 'battlefield' };
    $('peTarget').innerHTML = `Adding to <b>${esc(seatName(target.seat))}</b> · <b>${ZONE_LABEL[target.zone]}</b>`;
    for (const b of $('pePlayersBox').querySelectorAll('[data-target]')) {
      const on = +b.closest('.pe-player').dataset.i === target.seat && b.dataset.target === target.zone;
      b.setAttribute('aria-pressed', String(on));
    }
  }

  function cardRow(z, e, k, n) {
    const name = entryName(e);
    const bf = z === 'battlefield' ? `<button type="button" class="btn small ghost pe-tap" data-act="tap" aria-pressed="${!!e.tapped}" title="Starts tapped">Tapped</button><label class="pe-ctr" title="+1/+1 counters">+1/+1 <input type="number" class="input pe-cnt" data-act="cnt" min="0" max="99" value="${e.counters || 0}" aria-label="+1/+1 counters on ${esc(name)}"></label>` : '';
    const up = z === 'libraryTop' && k > 0 ? `<button type="button" class="btn small ghost pe-up" data-act="up" aria-label="Move ${esc(name)} up" title="Move up">↑</button>` : '';
    return `<li class="pe-card${e.tapped ? ' is-tapped' : ''}" data-z="${z}" data-k="${k}"><span class="pe-cname">${z === 'libraryTop' ? `${k + 1}. ` : ''}${esc(name)}</span>${bf}${up}<button type="button" class="btn small ghost pe-del" data-act="del" aria-label="Remove ${esc(name)} (${n})" title="Remove">×</button></li>`;
  }

  function render() {
    $('peName').value = pz.name || '';
    $('peGoal').value = pz.goal || '';
    $('peHint').value = pz.hint || '';
    $('pePlayers').value = String(pz.players.length);
    $('pePlayersBox').innerHTML = pz.players.map((p, i) => `<section class="pe-player" data-i="${i}" aria-label="${esc(p.name || `Player ${i + 1}`)}">
      <div class="pe-row"><label>${i ? `Opponent ${i}` : 'Seat 1 (you, to move)'} <input class="input pe-pname" data-f="name" value="${esc(p.name || '')}" maxlength="40"></label><label>Life <input class="input pe-life" data-f="life" type="number" value="${p.life ?? ''}" placeholder="40" title="Empty: the format's starting life"></label></div>
      <div class="pe-row"><label class="pe-cmdl">Commander <input class="input pe-cmd" data-f="commander" value="${esc(p.commander || '')}" maxlength="120"></label><button type="button" class="btn small ghost pe-zhead" data-target="commander" aria-pressed="false" title="The next card you pick becomes this commander">Pick</button><label class="pe-cob"><input type="checkbox" class="pe-cob-in" data-f="cob" ${p.commanderOnBattlefield ? 'checked' : ''}> on the battlefield</label></div>
      ${PUZZLE_ZONES.map(z => {
        const list = p[z] || [];
        return `<div class="pe-zone" data-z="${z}"><button type="button" class="pe-zhead" data-target="${z}" aria-pressed="false"><b>${ZONE_LABEL[z]}</b> <span class="pe-n">${list.length}</span>${ZONE_NOTE[z] ? ` <small class="muted">${ZONE_NOTE[z]}</small>` : ''}<span class="pe-here">Add here</span></button>${list.length ? `<ul class="pe-cards">${list.map((e, k) => cardRow(z, e, k, i + 1)).join('')}</ul>` : ''}</div>`;
      }).join('')}
    </section>`).join('');
    showTarget();
  }

  // Adds a card where "Add here" points (or makes it the commander)
  function add(name) {
    name = String(name || '').trim().slice(0, 120);
    if (!name) return;
    const p = pz.players[target.seat];
    if (target.zone === 'commander') {
      p.commander = name;
      target = { seat: target.seat, zone: 'battlefield' };
      say(`${name} is ${seatName(target.seat)}'s commander.`);
    } else {
      (p[target.zone] ||= []).push(name);
      say(`${name} added to ${seatName(target.seat)}'s ${ZONE_LABEL[target.zone].toLowerCase()}.`);
    }
    keep();
    render();
  }

  async function search() {
    const q = $('peQuery').value.trim();
    if (!q) return;
    const mine = ++searchNo;
    $('peResults').innerHTML = '<p class="muted">Searching…</p>';
    try {
      const j = await sf(`/cards/search?order=edhrec&q=${encodeURIComponent(q)}`);
      if (mine !== searchNo) return;
      const cards = (Array.isArray(j?.data) ? j.data : []).filter(usable).map(normalize).slice(0, 60);
      $('peResults').innerHTML = cards.length
        ? cards.map(c => `<button type="button" class="pe-res" data-name="${esc(c.name)}" title="Add ${esc(c.name)}">${c.imgSmall ? `<img src="${esc(c.imgSmall)}" alt="" loading="lazy">` : ''}<span><b>${esc(c.name)}</b><small class="muted">${esc(c.typeLine || '')}</small></span></button>`).join('')
        : '<p class="muted">No cards match.</p>';
    } catch (err) {
      if (mine !== searchNo) return;
      const none = /no cards/i.test(err.message);
      $('peResults').innerHTML = `<p class="muted">${none ? 'No cards match.' : `Search failed: ${esc(err.message)}.`} “Add as typed” adds the name as you wrote it.</p>`;
    }
  }

  // The board as it stands (head fields are read on every change, so pz is always current)
  function current() { return cleanPuzzle(pz) || pz; }

  $('btnPuzzleEdit').addEventListener('click', open);
  $('btnPeClose').addEventListener('click', close);
  $('peGo').addEventListener('click', search);
  $('peQuery').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); search(); } });
  $('peAddTyped').addEventListener('click', () => add($('peQuery').value));
  $('peResults').addEventListener('click', e => { const b = e.target.closest('[data-name]'); if (b) add(b.dataset.name); });
  for (const [id, f] of [['peName', 'name'], ['peGoal', 'goal'], ['peHint', 'hint']]) {
    $(id).addEventListener('input', () => { const v = $(id).value; if (f === 'hint' && !v.trim()) delete pz.hint; else pz[f] = v; keep(); });
  }
  $('pePlayers').addEventListener('change', () => {
    const n = Math.max(2, Math.min(4, +$('pePlayers').value || 2));
    while (pz.players.length < n) pz.players.push({ name: `Opponent ${pz.players.length}`, commander: 'Kenrith, the Returned King', battlefield: [] });
    pz.players.length = n;
    keep();
    render();
  });
  // Player fields: typing changes the board without drawing it again (the field keeps its focus)
  $('pePlayersBox').addEventListener('input', e => {
    const el = e.target, box = el.closest('.pe-player');
    if (!box) return;
    const p = pz.players[+box.dataset.i];
    if (el.dataset.f === 'name') { p.name = el.value; box.setAttribute('aria-label', el.value); showTarget(); }
    else if (el.dataset.f === 'life') { if (el.value === '') delete p.life; else p.life = Math.round(+el.value) || 0; }
    else if (el.dataset.f === 'commander') p.commander = el.value;
    else if (el.dataset.f === 'cob') { if (el.checked) p.commanderOnBattlefield = true; else delete p.commanderOnBattlefield; }
    else if (el.dataset.act === 'cnt') {
      const li = el.closest('.pe-card'), list = p.battlefield, k = +li.dataset.k;
      const n = Math.max(0, Math.min(99, Math.round(+el.value) || 0));
      list[k] = entryOf(entryName(list[k]), !!list[k].tapped, n);
    }
    keep();
  });
  $('pePlayersBox').addEventListener('click', e => {
    const head = e.target.closest('[data-target]');
    const box = e.target.closest('.pe-player');
    if (!box) return;
    const i = +box.dataset.i, p = pz.players[i];
    if (head) { target = { seat: i, zone: head.dataset.target }; showTarget(); $('peQuery').focus(); return; }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act || act === 'cnt') return;
    const li = e.target.closest('.pe-card'), z = li.dataset.z, k = +li.dataset.k, list = p[z];
    if (act === 'del') { list.splice(k, 1); if (!list.length) delete p[z]; }
    else if (act === 'up' && k > 0) [list[k - 1], list[k]] = [list[k], list[k - 1]];
    else if (act === 'tap') list[k] = entryOf(entryName(list[k]), !list[k].tapped, list[k].counters || 0);
    keep();
    render();
    // (keep the keyboard where it was: the same button on the redrawn row, or the zone's head after a removal)
    const again = $('pePlayersBox').querySelector(`.pe-player[data-i="${i}"] .pe-card[data-z="${z}"][data-k="${act === 'up' ? k - 1 : k}"] [data-act="${act}"]`)
      || $('pePlayersBox').querySelector(`.pe-player[data-i="${i}"] [data-target="${z}"]`);
    again?.focus();
  });
  $('btnPeFromBoard').addEventListener('click', () => {
    const g = getGame();
    if (!g) { say('No game on the table to copy.'); return; }
    pz = cleanPuzzle(boardToPuzzle(g, pz.name || 'Board')) || pz;
    keep();
    render();
    say('The board on the table is copied in, with seat 1 to move.');
  });
  $('btnPeLoad').addEventListener('click', () => $('peFile').click());
  $('peFile').addEventListener('change', async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const got = cleanPuzzle(JSON.parse(await file.text()));
      if (!got) throw new Error("it isn't a Spellbook Table puzzle");
      pz = got;
      keep();
      render();
      say(`Opened ${file.name}.`);
    } catch (err) { say(`Couldn't open it: ${err.message}`); }
  });
  $('btnPeTest').addEventListener('click', async () => {
    const board = current();
    keep();
    if (!validPuzzle(board)) { say('Every player needs a commander (and 2 to 4 players).'); return; }
    try {
      await startPuzzle(board, { after: () => ({ html: 'Change the board, or save it as a file.', buttons: [{ label: 'Back to the editor', primary: true, fn: open }], noRematch: false }) }, say);
      $('puzzleEditModal').hidden = true;
    } catch (err) { say(`Couldn't start it: ${err.message}`); }
  });
  $('btnPeSave').addEventListener('click', () => {
    const board = current();
    keep();
    download(`${board.name.replace(/[^\w -]+/g, '').trim() || 'puzzle'}.json`, JSON.stringify(board, null, 1));
    say('Saved as a file. Load it with “Open a file” here or “Load a puzzle file” in Puzzles.');
  });
  $('btnPeLink').addEventListener('click', async () => {
    const link = await challenge(current());
    try { await navigator.clipboard.writeText(link); say('Challenge link copied: it opens this puzzle on any PC running Spellbook Table.'); } catch { say(link); }
  });
  return { open, add, state: () => pz };
}
