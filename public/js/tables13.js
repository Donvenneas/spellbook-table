// "Find a table" (Round 12, third study, MANAFOLD-STUDY items 2244 to 2258): the tables you know as cards (the one you
// host, live, and the ones whose join links you were sent or pasted, from the card each link carries after #),
// grouped by bracket or listed, filtered by bracket, budget, disliked plays and chat, paged, with a join card that says
// whether your deck fits before you sit. There is no shared table server (each table runs on its host's PC, and the
// game uses no hosted service), so a list of strangers' tables isn't possible; this lists the tables you were invited
// to. Our own design and wording.
import { tableCard, groupByBracket, filterTables, paginate, tableFromLink } from './lobby13.js';
import { esc } from './util.js';
import { staleLink } from './help14.js';
import { store } from './util.js';

const KEY = 'ct.tables';
let el = null;
/** @type {any} */
let O = {};
const S = { view: 'tables', page: 1, per: 8, f: { bracket: null, budget: '', avoid: [], chat: 'any', show: 'all' }, open: -1 };
const $ = id => el.querySelector(`#${id}`);

/** the tables whose links you kept: [{ url, card (unpacked), at }] */
export function savedTables() { return (store(KEY) || []).filter(t => t && typeof t.url === 'string' && t.card); }
export function keepTableLink(url) {
  const card = tableFromLink(url);
  if (!card || !/^https?:\/\/[^\s"'<>]{4,400}$/.test(url)) return false;
  const list = savedTables().filter(t => t.url !== url);
  list.unshift({ url, card, at: Date.now() });
  store(KEY, list.slice(0, 40));
  return true;
}

function ensure() {
  if (el) return el;
  el = document.createElement('div');
  el.id = 'tablesModal';
  el.className = 'modal tables-modal';
  el.hidden = true;
  el.innerHTML = `<div class="modal-card tables-card" role="dialog" aria-modal="true" aria-labelledby="tablesTitle">
    <div class="modal-head"><div><h2 id="tablesTitle">Find a table</h2><p class="muted" id="tablesOnline"></p></div><button class="btn ghost" id="tablesClose" hidden>Close</button></div>
    <details class="tables-filters14" id="tablesFilters"><summary>All filters <span id="tablesFilterN"></span></summary>
    <div class="tables-bar">
      <div class="seg" role="group" aria-label="View"><button data-act="view" data-k="tables">Tables</button><button data-act="view" data-k="brackets">Brackets</button></div>
      <button class="btn small primary" data-act="host">Host a table</button>
      <label>Bracket <select class="input" id="tfBracket"><option value="">Any level</option>${[2, 3, 4, 5].map(b => `<option value="${b}">Bracket ${b}</option>`).join('')}</select></label>
      <label>Budget <select class="input" id="tfBudget"><option value="">No max</option></select></label>
      <label>Keeps off <select class="input" id="tfAvoid"><option value="">Any</option></select></label>
      <div class="seg" role="group" aria-label="Chat"><button data-act="chat" data-k="any">Any</button><button data-act="chat" data-k="voice">Voice</button><button data-act="chat" data-k="text">Text</button></div>
      <label>Show <select class="input" id="tfShow"><option value="all">All</option><option value="mismatched">Mismatched welcome</option><option value="progress">Games in progress</option><option value="full">Full tables</option><option value="drafts">Commander Drafts</option></select></label>
    </div></details>
    <div class="tables-add"><input class="input" id="tablesLink" placeholder="Paste a join link a friend sent you" autocomplete="off"><button class="btn small" data-act="add">Add</button><span class="muted" id="tablesSay" role="status"></span></div>
    <div id="tablesBody" class="tables-body"></div>
    <div id="tablesPages" class="tables-pages"></div></div>`;
  document.body.append(el);
  $('tablesClose').addEventListener('click', () => { el.hidden = true; });
  el.addEventListener('click', onClick);
  el.addEventListener('change', () => {
    S.f.bracket = +(/** @type {HTMLSelectElement} */ ($('tfBracket')).value) || null;
    S.f.budget = /** @type {HTMLSelectElement} */ ($('tfBudget')).value;
    const av = /** @type {HTMLSelectElement} */ ($('tfAvoid')).value;
    S.f.avoid = av ? [av] : [];
    S.f.show = /** @type {HTMLSelectElement} */ ($('tfShow')).value;
    S.page = 1; render();
  });
  return el;
}

/**
 * opts: { mine: () => table object for the table you host (or null), online: () => number of people connected,
 * fit: (card) => { fits, why } for your deck, host: () => void, dropIn: (seat) => void, rules: [labels] }
 */
export function openTables(opts) {
  ensure();
  O = opts;
  /** @type {HTMLSelectElement} */ ($('tfAvoid')).innerHTML = `<option value="">Any</option>${(opts.rules || []).map(r => typeof r === 'string' ? `<option>${esc(r)}</option>` : `<option value="${esc(r.label)}">${esc(r.label)} · mind ${r.weight ?? 50}</option>`).join('')}`;
  // (item 2308) phones: the filters start folded behind one button
  /** @type {HTMLDetailsElement} */ ($('tablesFilters')).open = typeof innerWidth !== 'number' || innerWidth > 700;
  el.hidden = false;
  render();
  opts.tour?.();
}
function cards() {
  const out = [];
  const mine = O.mine?.();
  if (mine) out.push({ ...tableCard(mine), mine: true, url: '' });
  for (const t of savedTables()) out.push({ ...tableCard(t.card), url: t.url, at: t.at });
  return out;
}
function cardHtml(c, i) {
  const fit = O.fit?.(c);
  const said = `${c.name}, ${c.label}, ${c.taken} seats taken, ${c.status === 'open' ? 'open' : c.status}${c.rules.length ? `, keeps off ${c.rules.join(', ')}` : ''}${c.welcome ? `. ${c.welcome}` : ''}`;
  const stale = !c.mine && staleLink(c.at);
  return `<article class="tcard ${c.mine ? 'mine' : ''} ${stale ? 'stale14' : ''}" data-i="${i}" aria-label="${esc(said)}">${stale ? '<p class="tstale">Kept over a week ago: the host\'s address may have changed. Ask for a new link if it doesn\'t open.</p>' : ''}
    <header><b>${esc(c.label)}</b><span class="muted">${esc(c.taken)} · ${esc(c.status)}</span></header>
    <h3>${esc(c.name)}${c.mine ? ' <small class="muted">(yours)</small>' : ''}</h3>${c.welcome ? `<p class="twelcome">“${esc(c.welcome)}”</p>` : ''}
    <ul class="tseats">${c.seats.map(s => `<li style="${s.color ? `--pc:${esc(s.color)}` : ''}"><span class="tav" aria-hidden="true">${esc(s.ai ? '✦' : s.initials)}${s.level ? `<i class="tlv" title="Level ${s.level}">${s.level}</i>` : ''}</span><span><b>${esc(s.ai ? s.commander || 'AI' : s.name)}</b>${s.host ? ' <span class="thost">Host</span>' : ''}<small>${esc(s.ai ? s.status : [s.commander, s.status].filter(Boolean).join(' · '))}</small></span>${c.mine && s.ai && c.status !== 'open' && !/Down|Conceded/.test(s.status) ? `<button class="btn tiny" data-act="dropin" data-seat="${s.seat}" title="Open this seat to a friend">Drop in</button>` : ''}</li>`).join('')}</ul>
    <footer><span class="trules">${c.rules.map(r => esc(r)).join(' · ')}</span>${c.mismatch ? '<span class="ttag">Mismatch OK</span>' : ''}${c.budget ? `<span class="ttag">${esc(c.budget)}</span>` : ''}<span class="ttag">${esc(c.chat)}</span>
      ${fit && !c.mine ? `<span class="ttag ${fit.fits ? 'ok' : 'bad'}">${fit.fits ? 'Your deck fits' : `Doesn't fit: ${esc(fit.why.join(', '))}`}</span>` : ''}
      <button class="btn small ${c.mine ? '' : 'primary'}" data-act="${c.mine ? 'invite' : 'join'}" data-i="${i}">${c.mine ? 'Invite' : c.botLine && c.status !== 'open' ? esc(c.botLine) : 'Join'}</button>${c.mine ? '' : `<button class="btn tiny ghost" data-act="forget" data-i="${i}" title="Take it off this list">✕</button>`}</footer>
    ${c.turnOrder ? `<p class="torder muted">Turn order (d20): ${c.turnOrder.map(n => esc(n)).join(' → ')}</p>` : ''}
    ${S.open === i ? joinCardHtml(c, fit) : ''}</article>`;
}
/** (item 2254) the join card: the table's rules, budget, bracket and seats, and whether your deck fits, before you sit */
function joinCardHtml(c, fit) {
  return `<div class="tjoin"><p><b>${esc(c.label)}</b> · ${esc(c.rules.join(', '))}${c.budget ? ` · ${esc(c.budget)}` : ''} · ${c.mismatch ? 'decks outside the bracket are welcome' : 'only decks in the bracket sit down'}</p>
    ${fit ? `<p class="${fit.fits ? 'ok' : 'bad'}">${fit.fits ? 'The deck in your seat 1 fits this table.' : `The deck in your seat 1 doesn't fit: ${esc(fit.why.join(', '))}.`}</p>` : '<p class="muted">Load a deck in seat 1 to see whether it fits.</p>'}
    ${c.voice ? `<p>Voice: the host's room at <a href="${esc(c.voice)}" target="_blank" rel="noopener noreferrer">${esc(c.voice.replace(/^https:\/\//, '').slice(0, 50))}</a></p>` : ''}
    <a class="btn primary" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">Sit down</a></div>`;
}
function render() {
  const all = cards();
  const budgets = [...new Set(all.map(c => c.budget).filter(Boolean))];
  const bsel = /** @type {HTMLSelectElement} */ ($('tfBudget'));
  const keep = bsel.value;
  bsel.innerHTML = `<option value="">No max</option>${budgets.map(b => `<option ${b === keep ? 'selected' : ''}>${esc(b)}</option>`).join('')}`;
  el.querySelectorAll('[data-act="view"]').forEach(b => b.classList.toggle('on', /** @type {HTMLElement} */ (b).dataset.k === S.view));
  el.querySelectorAll('[data-act="chat"]').forEach(b => b.classList.toggle('on', /** @type {HTMLElement} */ (b).dataset.k === S.f.chat));
  const n = O.online?.() ?? 0;
  $('tablesOnline').textContent = `${n} ${n === 1 ? 'person' : 'people'} at your table now · ${all.length} table${all.length === 1 ? '' : 's'} you know`;
  // (item 2258) an online game you were hosting, unfinished: rejoin it, and friends rejoin with the same links
  const rj = O.rejoin?.();
  const rejoin = rj ? `<div class="tables-rejoin"><b>Your table is waiting</b> <span class="muted">${esc(rj.names.join(', '))} · turn ${rj.turn}. Friends rejoin with the same links once you open it.</span> <button class="btn small primary" data-act="rejoin">Rejoin your table</button></div>` : '';
  const nf = [S.f.bracket, S.f.budget, S.f.avoid.length, S.f.chat !== 'any', S.f.show !== 'all'].filter(Boolean).length;
  $('tablesFilterN').textContent = nf ? `(${nf})` : '';
  const shown = filterTables(all, S.f);
  const idx = c => all.indexOf(c);
  if (!all.length) { $('tablesBody').innerHTML = rejoin + '<div class="empty-state"><b>No tables yet</b><span>Host one, or paste a join link a friend sent you. Every table runs on its host\'s PC, so only tables you are invited to show here.</span><button class="btn small" data-act="draftsolo">Or draft solo with AI drafters</button></div>'; $('tablesPages').innerHTML = ''; return; }
  if (S.view === 'brackets') {
    $('tablesBody').innerHTML = rejoin + groupByBracket(shown).map(g => `<section class="tgroup"><h3>${esc(g.title)} <span class="muted">${esc(g.name)} · ${esc(g.text)}</span></h3><div class="tgrid">${g.cards.map(c => cardHtml(c, idx(c))).join('')}</div></section>`).join('') || '<p class="muted">No tables match the filters.</p>';
    $('tablesPages').innerHTML = '';
    return;
  }
  const pg = paginate(shown, S.page, S.per);
  $('tablesBody').innerHTML = `${rejoin}<div class="tgrid">${pg.items.map(c => cardHtml(c, idx(c))).join('')}</div>${shown.length ? '' : '<p class="muted">No tables match the filters.</p>'}`;
  $('tablesPages').innerHTML = pg.pages > 1 || shown.length > 8 ? `${Array.from({ length: pg.pages }, (_, k) => `<button class="btn tiny ${k + 1 === pg.page ? 'primary' : ''}" data-act="page" data-k="${k + 1}" aria-label="Page ${k + 1}">${k + 1}</button>`).join('')} <button class="btn tiny ghost" data-act="per">${S.per === 8 ? 'Show 24' : 'Show 8'}</button>` : '';
}
function onClick(e) {
  const b = /** @type {HTMLElement} */ (e.target).closest('[data-act]');
  if (!b) { const card = /** @type {HTMLElement} */ (e.target).closest('.tcard'); if (card && !/** @type {HTMLElement} */ (e.target).closest('a')) { const i = +(card.dataset.i || -1); S.open = S.open === i ? -1 : i; render(); } return; }
  const all = cards();
  switch (b.dataset.act) {
    case 'view': S.view = b.dataset.k; render(); break;
    case 'chat': S.f.chat = b.dataset.k; render(); break;
    case 'page': S.page = +b.dataset.k; render(); break;
    case 'per': S.per = S.per === 8 ? 24 : 8; S.page = 1; render(); break;
    case 'host': el.hidden = true; O.host?.(); break;
    case 'rejoin': el.hidden = true; O.onRejoin?.(); break;
    case 'draftsolo': el.hidden = true; O.draft?.(); break;
    case 'invite': el.hidden = true; O.invite?.(); break;
    case 'dropin': el.hidden = true; O.dropIn?.(+b.dataset.seat); break;
    case 'join': { const c = all[+b.dataset.i]; S.open = +b.dataset.i; render(); if (c?.url) { /* the join card shows; Sit down opens the link */ } break; }
    case 'forget': { const c = all[+b.dataset.i]; store(KEY, savedTables().filter(t => t.url !== c?.url)); render(); break; }
    case 'add': {
      const url = /** @type {HTMLInputElement} */ ($('tablesLink')).value.trim();
      const ok = keepTableLink(url);
      $('tablesSay').textContent = ok ? 'Added.' : 'That link has no table card. Ask the host for a new link from their Invite window (links from 1.109.0 carry the table).';
      if (ok) /** @type {HTMLInputElement} */ ($('tablesLink')).value = '';
      render();
      break;
    }
  }
}
