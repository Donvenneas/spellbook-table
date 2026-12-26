// The deck window (Round 12, third study, MANAFOLD-STUDY sections M, N and O and items 2289, 2294 to 2303): three
// steps across the top (Commander, Wizard, Your deck). Commander: search by words, the most played and newest
// commanders, start from a combo, paste a list, an empty 99, or import a user's public Archidekt decks. Wizard: the
// brief (strategies with counts, playstyle, bracket, budget, mana base, card pool, Universes Beyond, lean) and Build.
// Your deck: the list with a reason on each card, suggestions named against the card they'd replace, goals, Optimize,
// the read-outs (wins by turn, bracket ladder, mana made against pips, prices, curve with changes), a maybe pile,
// undo and redo, three views, and Save, Put in seat, Open in builder, Share as a link and Save as a picture.
// The logic is in wizard13.js, tune13.js and deckread13.js; this file draws the window. Our own design and words.
import { sf, normalize, fetchCollection, pricesFor, notePrice, priceOfRaw } from './scryfall.js';
import { combosIn, COMBOS, RESULT_TEXT } from './combos.js';
import { estimateBracket } from './brackets.js';
import { deckScores } from './table12.js';
import { goldfishRuns } from './goldfish.js';
import { parseText, archidektDeckText } from './decks.js';
import { esc, symbolize, store } from './util.js';
import { notice } from './dialogs.js';
import { curveChart } from './deckcharts.js';
import { popularity } from './cmddraft.js';
import { tribesOf, parseQuery, dropChip, strategiesFor, coverage, LEANS, WIN_PLANS, PACES, PRESENCES, BRACKET_RULES, BUDGETS, MANA_BASES, CARD_POOLS, POOL_STEPS, poolLine, isUB, UB_QUERY, suggestName, assemble, asDeck, comboColors, popularBracket, landCount, roleTargets, strategyName, fitsStrategy } from './wizard13.js';
import { fitOf, liftTag, averageFit, sortForYou, roleBars, suggestSwaps, applySwaps, optimize, fixBudget, curveDelta, plainSearch, saveState } from './tune13.js';
import { ladderHtml, manaVsPips, manaVsPipsHtml, priceBySection, money, deckChips, winsByTurn, pipsHtml, typeOf, TYPE_TITLES, bracketLabel, subLevel } from './deckread13.js';
import { deckLink, deckPicture } from './share13.js';
import { glossify, priceAge, LEVEL_HELP } from './help14.js';

const isLand = c => !!c?.fx?.type?.land || /\bland\b/i.test(c?.typeLine || '');
const BRACKET_Q = { 1: '-is:gamechanger', 2: '-is:gamechanger', 3: '', 4: '', 5: '' };
const SEEN_KEY = 'ct.wizSeen';
const TOUR_KEY = 'ct.wizTour';
let el = null;
/** @type {any} */
let S = null;
/** @type {any} */
let O = {};

const $ = id => el.querySelector(`#${id}`);
async function searchAll(q, order = 'edhrec', pages = 1) {
  let path = `/cards/search?order=${order}&q=${encodeURIComponent(q)}`;
  const out = [];
  for (let p = 0; p < pages && path; p++) {
    let r;
    try { r = await sf(path); } catch (e) { if (/no cards|match|404/i.test(String(e.message))) break; throw e; }
    out.push(...(r.data || []));
    path = r.has_more && r.next_page ? r.next_page.replace('https://api.scryfall.com', '') : '';
  }
  return out;
}

function ensure() {
  if (el) return el;
  el = document.createElement('div');
  el.id = 'wizModal';
  el.className = 'modal wiz-modal';
  el.hidden = true;
  el.innerHTML = `<div class="modal-card wiz-card" role="dialog" aria-modal="true" aria-labelledby="wizTitle">
    <div class="modal-head wiz-head"><h2 id="wizTitle">Build a deck</h2>
      <ol class="wiz-steps" id="wizSteps" aria-label="Steps"></ol>
      <button class="btn ghost" id="wizClose" aria-label="Close" hidden>✕</button></div>
    <div class="wiz-body" id="wizBody"></div>
    <div class="wiz-drag-hint" id="wizHint" hidden></div></div>`;
  document.body.append(el);
  $('wizClose').addEventListener('click', close);
  el.addEventListener('click', onClick);
  el.addEventListener('input', onInput);
  el.addEventListener('change', onChange);
  el.addEventListener('keydown', e => {
    if (S?.step !== 'deck') return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) { e.preventDefault(); redo(); }
    else if (!e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(/** @type {HTMLElement} */ (e.target).tagName)) {
      const cards = [...el.querySelectorAll('#wizCards [data-card]')];
      const at = cards.indexOf(/** @type {HTMLElement} */ (document.activeElement)?.closest?.('[data-card]'));
      const go = i => { const c = /** @type {HTMLElement | undefined} */ (cards[Math.max(0, Math.min(cards.length - 1, i))]); if (c) { c.tabIndex = 0; c.focus(); } };
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); go(at + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); go(at - 1); }
      else if (e.key.toLowerCase() === 'm' && at >= 0) { e.preventDefault(); toMaybe(/** @type {HTMLElement} */ (cards[at]).dataset.card || ''); }
      else if (e.key.toLowerCase() === 's' && S.swaps.length) { e.preventDefault(); /** @type {HTMLElement | null} */ (el.querySelector('[data-act="swap"]'))?.click(); }
      else if (e.key === 'Enter' && at >= 0) { e.preventDefault(); whyCard(/** @type {HTMLElement} */ (cards[at]).dataset.card || ''); }
    }
  });
  // (item 2300) a card picked up says how to drop it; dropping it anywhere else puts it back
  el.addEventListener('dragstart', e => {
    const t = /** @type {HTMLElement} */ (e.target).closest?.('[data-card]');
    if (!t) return;
    e.dataTransfer?.setData('text/plain', t.dataset.card || '');
    S.drag = { name: t.dataset.card, from: t.dataset.from };
    const h = $('wizHint'); h.hidden = false;
    h.textContent = S.drag.from === 'maybe' ? 'Drop it on the deck to put it in. Drop it anywhere else to put it back.' : 'Drop it on Maybe to set it aside. Drop it anywhere else to put it back.';
  });
  el.addEventListener('dragend', () => { $('wizHint').hidden = true; S && (S.drag = null); });
  el.addEventListener('dragover', e => { if (S?.drag && /** @type {HTMLElement} */ (e.target).closest?.('[data-drop]')) e.preventDefault(); });
  el.addEventListener('drop', e => {
    const z = /** @type {HTMLElement} */ (e.target).closest?.('[data-drop]');
    if (!z || !S?.drag) return;
    e.preventDefault();
    const { name, from } = S.drag;
    if (z.dataset.drop === 'maybe' && from === 'deck') toMaybe(name);
    else if (z.dataset.drop === 'deck' && from === 'maybe') fromMaybe(name);
  });
  return el;
}
function close() { el.hidden = true; }

/**
 * opts: { deck (a loaded deck: opens on Your deck), seats: [names], seatIndex, avoid (table rules), seen: [{ commander,
 * bracket }], onUse(text, name, seat), onSave(text, name), openBuilder(deck), help(topic), step }
 */
export function openDeckWizard(opts = {}) {
  ensure();
  O = opts;
  S = { step: 'commander', query: null, results: [], shelf: 'popular', shelfCards: null, cmd: null, cmdRaw: null, pool: null, lands: null, basics: null,
    strats: [], chosen: [], name: '', brief: { plan: 'combat', pace: 'midrange', presence: 'straight', bracket: 3, budget: 0, manaBase: 'good', pool: 'legal', ub: true, lean: 0.5, coverage: 'balanced' },
    known: new Map(), entries: [], reasons: new Map(), maybe: [], hist: [], future: [], savedAt: 0, prices: new Map(), swaps: [], drawer: 'suggested',
    view: 'cards', sort: 'foryou', type: '', search: '', gold: null, preview: null, busy: '', comboQ: '', importU: '', paste: '' };
  if (opts.deck?.commanders?.length) openDeck(opts.deck);
  else render();
  el.hidden = false;
  if (!store(TOUR_KEY) && S.step === 'commander') setTimeout(() => { if (!el.hidden && S.step === 'commander') $('wizTourNote')?.removeAttribute('hidden'); }, 50);
}

// ---------- drawing
function stepsHtml() {
  const steps = [['commander', 'Commander'], ['wizard', 'Wizard'], ['deck', 'Your deck']];
  const at = steps.findIndex(s => s[0] === S.step);
  return steps.map(([k, label], i) => `<li><button class="wiz-step ${k === S.step ? 'on' : ''}" data-act="step" data-step="${k}" ${i > at && !(k === 'wizard' && S.cmd) && !(k === 'deck' && S.entries.length) ? 'disabled' : ''} aria-current="${k === S.step ? 'step' : 'false'}"><b>${i + 1}</b> ${label}</button></li>`).join('');
}
const help = topic => `<button class="wiz-help" data-act="help" data-topic="${esc(topic)}" title="Help: ${esc(topic)}" aria-label="Help: ${esc(topic)}">?</button>`;
function render() {
  $('wizSteps').innerHTML = stepsHtml();
  $('wizTitle').textContent = S.step === 'deck' ? (S.name || 'Your deck') : 'Build a deck';
  const body = $('wizBody');
  body.dataset.step = S.step;
  body.innerHTML = S.step === 'commander' ? commanderHtml() : S.step === 'wizard' ? wizardHtml() : deckHtml();
  if (S.step === 'commander' && !S.shelfCards) loadShelf();
}
function tile(card, act, extra = '') {
  return `<button class="wiz-tile" data-act="${act}" data-name="${esc(card.name)}" title="${esc(card.name)}">${card.imgNormal || card.imgSmall ? `<img src="${esc(card.imgNormal || card.imgSmall)}" alt="" loading="lazy">` : `<span class="wiz-noimg">${esc(card.name)}</span>`}<span class="wiz-tile-name">${esc(card.name)}</span>${extra}</button>`;
}

function commanderHtml() {
  const q = S.query;
  const combos = COMBOS.filter(c => !S.comboQ || `${c.pieces.join(' ')} ${c.note || ''}`.toLowerCase().includes(S.comboQ.toLowerCase())).slice(0, 8);
  return `<p class="wiz-tour" id="wizTourNote" hidden>New here? <button class="btn small" data-act="tour">Take the one-minute tour</button> <button class="btn small ghost" data-act="tourno">No thanks</button></p>
  <div class="wiz-start">
    <section class="wiz-panel wiz-main" data-tour="search"><span class="wiz-rec">Recommended</span><h3>Build with the Wizard</h3>
      <p class="muted">Pick a commander and a short brief. You get a full 100 with the reason each card is in, a bracket check and a mana base.</p>
      <div class="wiz-search"><input id="wizQ" class="input" placeholder="Commander, colors, theme, bracket or budget" aria-describedby="wizQEx" value="${esc(S.qText || '')}" autocomplete="off" spellcheck="false"><button class="btn primary" data-act="search">Search</button></div>
      <p class="wiz-example" id="wizQEx">e.g. <button class="linkish" data-act="example">esper control b3 $150</button> or <button class="linkish" data-act="example">vampires lifegain</button></p>
      ${q?.chips.length ? `<div class="wiz-chips">${q.chips.map(c => `<button class="wiz-chip" data-act="chip" data-k="${esc(c.k)}" title="Remove">${symbolize(c.label)} ✕</button>`).join('')}</div>` : ''}
      <div class="wiz-results">${S.busy === 'search' ? '<span class="rune" aria-hidden="true"></span> Searching…' : S.results.length ? S.results.map(x => tile(x.card, 'pick', x.rank ? `<small>${esc(popularity(x.rank))}</small>` : '')).join('') : q ? '<p class="muted">No commanders match. Remove a chip or try other words.</p>' : ''}</div>
      <h4>Commanders to try ${help('Deck Wizard')}</h4>
      <div class="seg" role="group" aria-label="Which commanders"><button class="${S.shelf === 'popular' ? 'on' : ''}" data-act="shelf" data-k="popular">Most played</button><button class="${S.shelf === 'new' ? 'on' : ''}" data-act="shelf" data-k="new">Newest</button></div>
      <div class="wiz-shelf">${S.shelfCards ? S.shelfCards.map((x, i) => tile(x.card, 'pick', `<small>#${i + 1}${x.rank ? ` · ${esc(popularity(x.rank))}` : ''}</small>`)).join('') : '<span class="rune" aria-hidden="true"></span>'}</div>
      <h4>Start from a combo</h4>
      <input class="input" id="wizComboQ" placeholder="Filter combos, e.g. Oracle or infinite mana" value="${esc(S.comboQ)}">
      <ul class="wiz-combos">${combos.map(c => `<li><button class="linkish" data-act="combo" data-i="${COMBOS.indexOf(c)}"><b>${esc(c.pieces.join(' + '))}</b></button> <span class="muted">${esc(RESULT_TEXT[c.result] || c.result || '')}${c.note ? `: ${esc(c.note)}` : ''}</span></li>`).join('')}</ul>
    </section>
    <section class="wiz-panel wiz-side"><h3>Start another way</h3>
      <details ${S.paste ? 'open' : ''}><summary><b>Paste a list</b><br><small class="muted">Moxfield, Archidekt or plain text. The Commander section, or the first line, leads.</small></summary>
        <textarea id="wizPaste" class="input" rows="7" spellcheck="false" placeholder="1 Edgar Markov&#10;1 Sol Ring&#10;…">${esc(S.paste)}</textarea>
        <p class="wiz-reading" id="wizReading" role="status">${readingAs(S.paste)}</p>
        <button class="btn small primary" data-act="pasteopen">Open it</button></details>
      <details><summary><b>An empty 99</b><br><small class="muted">Choose the commander above; the deck page suggests cards beside the list.</small></summary>
        <button class="btn small" data-act="empty" ${S.cmd ? '' : 'disabled'}>${S.cmd ? `Start empty with ${esc(S.cmd.name)}` : 'Pick a commander first'}</button></details>
      <details ${S.importU ? 'open' : ''}><summary><b>Import from a username</b><br><small class="muted">Every public deck of an Archidekt user, to pick from.</small></summary>
        <div class="wiz-search"><input id="wizUser" class="input" placeholder="Archidekt username" value="${esc(S.importU)}"><button class="btn small" data-act="user">List decks</button></div>
        <div id="wizUserOut">${S.userDecks ? userDecksHtml() : ''}</div>
        <p class="muted small">Moxfield blocks automated downloads: export a deck there and paste it instead.</p></details>
    </section></div>`;
}
function userDecksHtml() {
  if (S.userDecks.error) return `<p class="wz-warn">${esc(S.userDecks.error)}</p>`;
  if (!S.userDecks.list.length) return '<p class="muted">No public decks found.</p>';
  return `<ul class="wiz-userdecks">${S.userDecks.list.map(d => `<li><label><input type="checkbox" data-uid="${d.id}" checked> ${esc(d.name)} <small class="muted">${d.size || ''}</small></label></li>`).join('')}</ul>
    <button class="btn small primary" data-act="userimport">Save the ticked decks to the library</button> <span class="muted" id="wizUserSay" role="status"></span>`;
}
/** (item 2218) "Reading this as …" for a pasted list */
export function readingAs(text) {
  if (!String(text || '').trim()) return '';
  try {
    const p = parseText(text);
    const cmd = p.entries.filter(e => e.commander).map(e => e.name);
    const n = p.entries.filter(e => !e.side).reduce((a, e) => a + e.qty, 0);
    const lead = cmd.length ? cmd.join(' + ') : p.entries[0]?.name;
    return `Reading this as: <b>${esc(lead || '?')}</b> leads, ${n} card${n === 1 ? '' : 's'} understood${n + (cmd.length ? 0 : 0) >= 99 ? ', a Commander deck' : n >= 60 ? ', a 60-card deck' : ''}.`;
  } catch (e) { return `Couldn't read it yet: ${esc(e.message)}`; }
}

function wizardHtml() {
  const b = S.brief;
  const cov = coverage(S.strats.filter(s => S.chosen.includes(s.key)), b.coverage);
  const pop = popularBracket([...(O.seen || []), ...(store(SEEN_KEY) || [])], S.cmd?.name || '');
  return `<div class="wiz-brief">
    <aside class="wiz-cmd">${S.cmd ? tile(S.cmd, 'none') : ''}<button class="btn small" data-act="step" data-step="commander">Change</button></aside>
    <div class="wiz-form">
      <label class="wiz-field"><span>Name</span><input id="wizName" class="input" value="${esc(S.name)}" maxlength="60"><small class="muted">Suggested from the commander and strategy. Rename it any time.</small></label>
      <fieldset class="wiz-field"><legend>Strategy ${help('Deck Wizard')}</legend><small class="muted">Pick any number, at least one. The count is how many cards in its pool fit each.</small>
        <p class="muted wiz-ex14">${S.chosen.length ? `Example decks: ${S.chosen.map(k => `<button class="linkish" data-act="example" data-k="${esc(strategyName(k))}">${esc(strategyName(k))}</button>`).join(', ')}` : ''}</p>
        <div class="wiz-toggles">${S.pool ? S.strats.map(s => `<button class="wiz-toggle ${S.chosen.includes(s.key) ? 'on' : ''}" data-act="strat" data-k="${esc(s.key)}" aria-pressed="${S.chosen.includes(s.key)}">${esc(s.name)} <small>${s.count}</small></button>`).join('') || '<span class="muted">No clear themes: the build leans on staples.</span>' : '<span class="rune" aria-hidden="true"></span> Reading the commander\'s pool…'}</div></fieldset>
      <fieldset class="wiz-field"><legend>Coverage</legend><small class="muted">How much of the deck each strategy takes. A card that fits two counts for both.</small>
        <div class="seg">${Object.entries(LEANS).map(([k, l]) => `<button class="${b.coverage === k ? 'on' : ''}" data-act="brief" data-k="coverage" data-v="${k}">${l.label}</button>`).join('')}</div>
        <p class="wiz-cov">${cov.map(c => esc(c.text)).join(' · ') || 'Pick a strategy.'}</p></fieldset>
      <fieldset class="wiz-field"><legend>Playstyle</legend><small class="muted">Sets the curve, the land count and how much interaction goes in.</small>
        <div class="wiz-row"><span>Win plan</span><div class="seg">${Object.entries(WIN_PLANS).map(([k, l]) => `<button class="${b.plan === k ? 'on' : ''}" data-act="brief" data-k="plan" data-v="${k}">${l}</button>`).join('')}</div></div>
        <div class="wiz-row"><span>Pace</span><div class="seg">${Object.entries(PACES).map(([k, l]) => `<button class="${b.pace === k ? 'on' : ''}" data-act="brief" data-k="pace" data-v="${k}">${l.label}</button>`).join('')}</div></div>
        <div class="wiz-row"><span>Table presence</span><div class="seg">${Object.entries(PRESENCES).map(([k, l]) => `<button class="${b.presence === k ? 'on' : ''}" data-act="brief" data-k="presence" data-v="${k}">${l.label}</button>`).join('')}</div></div>
        <p class="muted">${esc(PRESENCES[b.presence].blurb)}</p></fieldset>
      <fieldset class="wiz-field"><legend>Bracket ${help('Brackets')}</legend><small class="muted">Your target. The build warns before a card pushes past it.</small>
        <div class="seg">${[1, 2, 3, 4, 5].map(n => `<button class="${b.bracket === n ? 'on' : ''}" data-act="brief" data-k="bracket" data-v="${n}">${n} ${BRACKET_RULES[n].name}</button>`).join('')}</div>
        <p>${glossify(esc(BRACKET_RULES[b.bracket].text), esc)}</p>${pop ? `<p class="muted">Most of your decks with this commander sit in bracket ${pop.bracket} (${pop.share}% of ${pop.of}).</p>` : ''}</fieldset>
      <fieldset class="wiz-field"><legend>Budget</legend><small class="muted">A ceiling for the whole list, at Scryfall's price estimate. Needs Scryfall online.</small>
        <select class="input" id="wizBudget">${Object.entries(BUDGETS).sort((x, y) => (+x[0] || 1e9) - (+y[0] || 1e9)).map(([k, l]) => `<option value="${k}" ${+k === b.budget ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></fieldset>
      <fieldset class="wiz-field"><legend>Mana base</legend><small class="muted">Land quality. It steps down by itself if the budget needs it.</small>
        <div class="seg">${Object.entries(MANA_BASES).map(([k, m]) => `<button class="${b.manaBase === k ? 'on' : ''}" data-act="brief" data-k="manaBase" data-v="${k}" title="${esc(m.blurb)}">${m.label}</button>`).join('')}</div>
        <p class="muted">${esc(MANA_BASES[b.manaBase].blurb)}</p></fieldset>
      <details class="wiz-field"><summary>More options · ${esc(poolLine(b.pool))}${b.ub ? '' : ' · no Universes Beyond'}</summary>
        <div class="wiz-row"><span>Card pool</span><div class="seg">${POOL_STEPS.map(k => `<button class="${b.pool === k ? 'on' : ''}" data-act="brief" data-k="pool" data-v="${k}" title="${esc(CARD_POOLS[k].blurb)}">${CARD_POOLS[k].label}</button>`).join('')}</div></div>
        <p class="muted">${esc(poolLine(b.pool))}: each step adds to the one before. ${esc(CARD_POOLS[b.pool].blurb)}</p>
        <label class="wiz-row"><input type="checkbox" id="wizUB" ${b.ub ? 'checked' : ''}> Universes Beyond cards (crossovers from other worlds)</label>
        <label class="wiz-row"><span>Wizard lean</span><small>Staples</small><input type="range" id="wizLean" min="0" max="10" value="${Math.round(b.lean * 10)}" aria-label="Wizard lean, from staples to theme cards"><small>Theme cards</small></label></details>
      <div class="wiz-go"><span class="muted">${esc([S.cmd?.name, S.chosen.map(strategyName).join(' + '), WIN_PLANS[b.plan], `B${b.bracket}`, b.budget ? `$${b.budget}` : ''].filter(Boolean).join(' · '))}</span>
        <button class="btn primary" data-act="build" ${S.pool && S.busy !== 'build' ? '' : 'disabled'}>${S.busy === 'build' ? 'Building…' : 'Build my deck'}</button></div>
    </div></div>`;
}

// ---------- Your deck
const all = () => S.entries.flatMap(e => Array(e.qty).fill(e.card));
const deckObj = () => ({ deckName: S.name, commanders: [S.cmd], cards: S.entries.map(e => ({ card: e.card, qty: e.qty })), sideboard: [], warnings: [], format: 'commander' });
const count = () => S.entries.reduce((a, e) => a + e.qty, 0) + 1;
const goals = () => ({ bracket: S.brief.bracket, budget: S.brief.budget, strategies: S.chosen, style: S.brief, avoid: O.avoid || [] });
const ctx = () => ({ cmd: S.cmd, strategies: S.chosen, style: S.brief });

function deckHtml() {
  const d = deckObj();
  const est = estimateBracket(d);
  const combos = combosIn([S.cmd, ...all()]) || [];
  const sc = deckScores(d, est, combos);
  const chips = deckChips(d, est, combos, S.gold);
  const prices = priceBySection(S.entries, S.prices, S.brief.budget, S.cmd);
  if (S.pricesAt && !prices.unknown) O.priced?.(S.name, prices.total);
  const wins = winsByTurn(S.gold);
  const colors = S.cmd.colorIdentity || [];
  const n = count();
  const sugg = S.swaps.length;
  const st = S.savedAt < 0 ? 'Not saved yet' : saveState(S.hist, S.savedAt);
  return `<header class="wiz-deckhead" style="${S.cmd.art ? `--art:url('${esc(S.cmd.art)}')` : ''}">
      <div class="wiz-dh-text"><input id="wizDeckName" class="wiz-dh-name" value="${esc(S.name)}" maxlength="60" aria-label="Deck name">
        <div class="wiz-dh-line">${pipsHtml(colors)} <span class="wiz-pill b${est.bracket}" role="button" tabindex="0" data-act="lvlhelp" title="${esc(est.reasons.join('; ') || 'No Game Changers, combos or land denial')}">${esc(bracketLabel(est.bracket, sc.power))}</span>
        <span class="muted" id="wizSaveState">${esc(st)}</span>
        <button class="wiz-pill sugg" data-act="drawer" data-k="suggested" ${sugg ? '' : 'disabled'}>✦ ${sugg} suggestion${sugg === 1 ? '' : 's'}</button>
        <span class="muted">${n} of 100</span></div></div>
      <div class="wiz-dh-acts"><button class="btn small" data-act="undo" ${S.hist.length ? '' : 'disabled'} title="Undo (Ctrl+Z)">↶</button><button class="btn small" data-act="redo" ${S.future.length ? '' : 'disabled'} title="Redo (Ctrl+Y)">↷</button>
        <button class="btn small" data-act="optimize" ${S.pool ? '' : 'disabled'} title="Apply the best swaps toward the goals, as one change you can undo">Optimize</button>
        <button class="btn small primary" data-act="save">Save</button>
        <span class="menu"><button class="btn small ghost" data-act="more" aria-haspopup="true">⋯</button><span class="wiz-menu" id="wizMore" hidden>
          ${(O.seats || []).map((s, i) => `<button data-act="seat" data-i="${i}">Put in seat ${i + 1}: ${esc(s)}</button>`).join('')}
          <button data-act="keep">Keep in Saved (not your library)</button><button data-act="builder">Open in the deck builder</button><button data-act="share">Copy a share link</button><button data-act="picture">Save the deck page as a picture</button><button data-act="copy">Copy as text</button></span></span></div>
    </header>
    <div class="wiz-deckgrid">
      <aside class="wiz-reads">
        <div class="wiz-big" title="${esc(wins.text)}"><span class="muted">Wins by turn ${help('Deck Wizard')}</span><b>${esc(wins.value)}</b><small>${esc(wins.text)}</small>
          <button class="btn small" data-act="gold" ${S.busy === 'gold' ? 'disabled' : ''}>${S.busy === 'gold' ? 'Measuring…' : S.gold ? 'Measure again' : 'Measure (20 solo runs)'}</button></div>
        ${ladderHtml(S.brief.bracket, est.bracket, sc.power)}
        <div class="wiz-chips">${chips.map(c => `<span class="wiz-chip static" title="${esc(c.title)}">${esc(c.label)}</span>`).join('')}</div>
        <div class="wiz-price ${prices.over > 0 ? 'over' : ''}"><span class="muted">Price</span><b>${money(prices.total)}</b>${S.brief.budget ? `<small>of ${money(S.brief.budget)}</small>` : ''}
          <p>${esc(prices.text)}${prices.unknown ? ` (${prices.unknown} without a price)` : ''}.${S.pricesAt ? ` <span class="muted">${esc(priceAge(S.pricesAt))}</span>` : prices.total ? '' : ' <span class="muted">Prices need Scryfall online; everything else here works without it.</span>'}</p><button class="btn tiny ghost" data-act="reprice" title="Ask Scryfall again">Refresh prices</button>${prices.over > 0 ? '<button class="btn small" data-act="fixbudget">Fix for me</button>' : ''}</div>
        <div class="wiz-curve" id="wizCurve">${curveHtml()}</div>
        <h4>Mana · made against pips ${help('Deck Wizard')}</h4>${manaVsPipsHtml(manaVsPips(S.entries, colors))}
      </aside>
      <section class="wiz-list" data-drop="deck">
        <div class="wiz-tools"><input id="wizSearch" class="input" placeholder="Search the deck, e.g. sac outlets under $5" value="${esc(S.search)}" aria-describedby="wizSearchChips">
          <select id="wizType" class="input" aria-label="Type"><option value="">All types</option>${Object.entries(TYPE_TITLES).map(([k, t]) => `<option value="${k}" ${S.type === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
          <select id="wizSort" class="input" aria-label="Sort"><option value="foryou" ${S.sort === 'foryou' ? 'selected' : ''}>For you</option><option value="mv" ${S.sort === 'mv' ? 'selected' : ''}>Mana value</option><option value="name" ${S.sort === 'name' ? 'selected' : ''}>Name</option><option value="price" ${S.sort === 'price' ? 'selected' : ''}>Price</option></select>
          <div class="seg" role="group" aria-label="View">${[['cards', 'Cards'], ['list', 'List'], ['combos', 'Combos']].map(([k, l]) => `<button class="${S.view === k ? 'on' : ''}" data-act="view" data-k="${k}">${l}</button>`).join('')}</div></div>
        <div class="wiz-chips" id="wizSearchChips">${plainSearch(S.search).chips.map(c => `<span class="wiz-chip static">${esc(c)}</span>`).join('')}</div>
        <div id="wizCards">${S.view === 'combos' ? combosHtml(combos) : sectionsHtml()}</div>
      </section>
      <aside class="wiz-goals"><h4>Goals ${help('Deck Wizard')}</h4>
        <p class="wiz-note">Moving a goal suggests swaps beside your deck. Your list stays as it is until you accept them.</p>
        <label class="wiz-field"><span>Bracket</span><select class="input" id="wizGoalBracket">${[1, 2, 3, 4, 5].map(b => `<option value="${b}" ${S.brief.bracket === b ? 'selected' : ''}>${b} ${BRACKET_RULES[b].name}</option>`).join('')}</select></label>
        <label class="wiz-field"><span>Budget</span><select class="input" id="wizGoalBudget">${Object.entries(BUDGETS).sort((x, y) => (+x[0] || 1e9) - (+y[0] || 1e9)).map(([k, l]) => `<option value="${k}" ${+k === S.brief.budget ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
        <div class="wiz-field"><span>Strategies</span><div class="wiz-toggles">${S.strats.map(s => `<button class="wiz-toggle ${S.chosen.includes(s.key) ? 'on' : ''}" data-act="goalstrat" data-k="${esc(s.key)}" aria-pressed="${S.chosen.includes(s.key)}">${esc(s.name)}</button>`).join('') || '<span class="muted">Loading the pool…</span>'}</div></div>
        <div class="wiz-bars">${roleBars(S.entries, ctx()).map(b => `<div class="wiz-bar ${b.state}" title="${esc(b.text)}"><span>${esc(b.label)}</span><span class="wiz-bar-track"><span class="wiz-bar-range" style="--a:${Math.min(100, b.min * 2)}%;--b:${Math.min(100, b.max * 2)}%"></span><span class="wiz-bar-fill" style="--w:${Math.min(100, b.n * 2)}%"></span></span><b>${b.n}</b><small>${b.min}–${b.max}</small></div>`).join('')}</div>
        <p class="wiz-lands">${landsLine()}</p>
      </aside>
    </div>
    <div class="wiz-drawer ${S.drawerOpen ? 'open' : ''}" data-drop="maybe">
      <div class="wiz-drawer-tabs"><button class="${S.drawer === 'maybe' ? 'on' : ''}" data-act="drawer" data-k="maybe">Maybe ${S.maybe.length}</button><button class="${S.drawer === 'suggested' ? 'on' : ''}" data-act="drawer" data-k="suggested">Suggested ${S.swaps.length}</button>
        <button class="btn small ghost" data-act="drawertoggle" aria-expanded="${!!S.drawerOpen}">${S.drawerOpen ? '▾' : '▴'}</button></div>
      <div class="wiz-drawer-body">${S.drawer === 'maybe' ? maybeHtml() : suggestedHtml()}</div></div>`;
}
function landsLine() {
  const spells = all().filter(c => !isLand(c));
  const avg = spells.length ? spells.reduce((a, c) => a + (c.cmc ?? 0), 0) / spells.length : 3;
  const lc = landCount(S.brief, avg, roleBars(S.entries, ctx()).find(b => b.key === 'ramp')?.n ?? 10);
  const now = S.entries.filter(e => isLand(e.card)).reduce((a, e) => a + e.qty, 0);
  return `Lands: <b>${now}</b>, suggested <b>${lc.n}</b> <button class="wiz-help" data-act="landwhy" aria-expanded="${!!S.landWhy}" title="Why">?</button>${S.landWhy ? `<span class="muted"> ${esc(lc.why.join(', '))}.</span>` : ''}`;
}
function curveHtml() {
  const p = S.preview;
  const rows = curveDelta(S.entries, p ? [p.add] : [], p ? [p.cut] : []);
  const spells = all().filter(c => !isLand(c));
  const avg = spells.length ? spells.reduce((a, c) => a + (c.cmc ?? 0), 0) / spells.length : 0;
  return `<h4>Mana curve <small class="muted">avg ${avg.toFixed(2)}${p ? ` · with ${esc(p.add.name)} for ${esc(p.cut.name)}` : ''}</small></h4>${curveChart(rows.map(r => r.after), { avg })}
    <p class="wiz-curve-delta" aria-live="polite">${rows.map(r => `<span class="${r.before !== r.after ? 'chg' : ''}">${r.mv}${r.mv === 7 ? '+' : ''}: ${esc(r.text)}</span>`).join('')}</p>`;
}
function sorted(list) {
  if (S.sort === 'foryou') return sortForYou(list, ctx());
  if (S.sort === 'name') return [...list].sort((a, b) => a.card.name.localeCompare(b.card.name));
  if (S.sort === 'price') return [...list].sort((a, b) => (S.prices.get(b.card.name) ?? -1) - (S.prices.get(a.card.name) ?? -1));
  return [...list].sort((a, b) => (a.card.cmc ?? 0) - (b.card.cmc ?? 0) || a.card.name.localeCompare(b.card.name));
}
function sectionsHtml() {
  const ps = plainSearch(S.search);
  const shown = S.entries.filter(e => (!S.type || typeOf(e.card) === S.type) && ps.test(e.card, S.prices.get(e.card.name) ?? null));
  const base = averageFit(S.pool ? S.pool.slice(0, 200).map(x => x.card) : all(), ctx());
  const secs = new Map();
  for (const e of shown) { const t = typeOf(e.card); if (!secs.has(t)) secs.set(t, []); secs.get(t).push(e); }
  const order = Object.keys(TYPE_TITLES);
  if (!shown.length) return `<p class="muted">${S.entries.length ? 'Nothing in the deck matches.' : 'The list is empty: add cards from Suggested below.'}</p>`;
  return [...secs].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).map(([t, list]) => {
    const n = list.reduce((a, e) => a + e.qty, 0), pr = list.reduce((a, e) => a + (S.prices.get(e.card.name) || 0) * e.qty, 0);
    return `<section class="wiz-sec"><h4>${TYPE_TITLES[t]} <small class="muted">${n}${pr ? ` · ${money(pr)}` : ''}</small> <small class="muted">${S.sort === 'foryou' ? '· for you' : ''}</small></h4>
      <div class="${S.view === 'cards' ? 'wiz-grid' : 'wiz-rows'}">${sorted(list).map(e => cardHtml(e, base)).join('')}</div></section>`;
  }).join('');
}
function cardHtml(e, base) {
  const c = e.card, lift = isLand(c) ? '' : liftTag(c, ctx(), base), price = S.prices.get(c.name), why = S.reasons.get(c.name) || '';
  if (S.view === 'list') return `<div class="wiz-rowc" draggable="true" data-card="${esc(c.name)}" data-from="deck"><span class="wiz-q">${e.qty}</span><b>${esc(c.name)}</b><span class="cost">${symbolize(c.manaCost || '')}</span>${lift ? `<span class="wiz-lift">${lift}</span>` : ''}<small class="muted">${esc(why)}</small><span class="wiz-pr">${price != null ? money(price) : ''}</span>${c.gameChanger ? '<span class="wiz-gc" title="Game Changer">GC</span>' : ''}<button class="btn tiny ghost" data-act="maybe" data-name="${esc(c.name)}" title="Set it aside in Maybe">Maybe</button></div>`;
  return `<div class="wiz-c" draggable="true" data-card="${esc(c.name)}" data-from="deck" title="${esc(`${c.name}${why ? ` — ${why}` : ''}`)}">${c.imgSmall || c.imgNormal ? `<img src="${esc(c.imgNormal || c.imgSmall)}" alt="${esc(c.name)}" loading="lazy">` : `<span class="wiz-noimg">${esc(c.name)}</span>`}
    ${e.qty > 1 ? `<span class="wiz-q">×${e.qty}</span>` : ''}${c.gameChanger ? '<span class="wiz-gc" title="Game Changer">GC</span>' : ''}
    <span class="wiz-c-foot">${lift ? `<span class="wiz-lift" title="How much better than a typical card in these colors it fits this deck (our own synergy score)">${lift}</span>` : ''}${why ? `<button class="wiz-why" data-act="why" data-name="${esc(c.name)}" title="Why this card?">${esc(why)}</button>` : ''}${price != null ? `<small class="wiz-pr">${money(price)}</small>` : ''}</span>
    <button class="wiz-c-x" data-act="maybe" data-name="${esc(c.name)}" title="Set it aside in Maybe" aria-label="Set ${esc(c.name)} aside">⇣</button></div>`;
}
function combosHtml(combos) {
  if (!S.cmd) return '';
  const names = new Set([S.cmd.name, ...all().map(c => c.name)].map(n => n.toLowerCase()));
  const close = COMBOS.filter(k => k.pieces.filter(p => names.has(p.toLowerCase())).length === k.pieces.length - 1).slice(0, 8);
  const row = (k, lit) => `<li class="wiz-combo"><span>${k.pieces.map(p => `<span class="wiz-piece ${names.has(p.toLowerCase()) ? 'lit' : ''}">${esc(p)}</span>`).join(' + ')}</span> <small class="muted">${esc(RESULT_TEXT[k.result] || '')}</small>${lit ? '' : ' <small>one card away</small>'}</li>`;
  return `<h4>In the deck: ${combos.length}</h4><ul class="wiz-combolist">${combos.map(k => row(k, true)).join('') || '<li class="muted">No combos we know of.</li>'}</ul>
    <h4>One card away</h4><ul class="wiz-combolist">${close.map(k => row(k, false)).join('') || '<li class="muted">None.</li>'}</ul>`;
}
function maybeHtml() {
  if (!S.maybe.length) return '<p class="muted">Drag a card here, or use ⇣ on it, to set it aside without counting it in the deck. Maybe cards are saved in a Maybeboard section, which games skip.</p>';
  return `<div class="wiz-strip">${S.maybe.map(n => { const c = S.known.get(n); return c ? `<div class="wiz-c small" draggable="true" data-card="${esc(n)}" data-from="maybe">${c.imgSmall ? `<img src="${esc(c.imgSmall)}" alt="${esc(n)}" loading="lazy">` : `<span class="wiz-noimg">${esc(n)}</span>`}<button class="btn tiny" data-act="unmaybe" data-name="${esc(n)}">Put back</button></div>` : ''; }).join('')}</div>`;
}
function suggestedHtml() {
  if (!S.pool) return `<p class="muted">${S.busy === 'pool' ? '<span class="rune" aria-hidden="true"></span> Reading the cards in these colors…' : 'Suggestions need the cards in the commander\'s colors (Scryfall online).'}</p>`;
  if (!S.swaps.length) return '<p class="muted">Nothing to suggest against these goals: the deck fits them.</p>';
  return `<div class="wiz-strip">${S.swaps.map((s, i) => `<div class="wiz-sugg" data-i="${i}">${s.add.imgSmall ? `<img src="${esc(s.add.imgSmall)}" alt="" loading="lazy">` : ''}<b>${esc(s.add.name)}</b>${s.cut ? `<span class="wiz-swap">⇅ ${esc(s.cut.name)}</span>` : '<span class="wiz-swap">Add</span>'}<small>${esc(s.why)}</small>
    <button class="btn tiny primary" data-act="swap" data-i="${i}">${s.cut ? 'Swap' : 'Add'}</button></div>`).join('')}</div>`;
}

// ---------- state changes
function snap() { return { entries: S.entries.map(e => [e.card.name, e.qty]), maybe: [...S.maybe] }; }
function restore(s) {
  S.entries = s.entries.map(([n, q]) => ({ card: S.known.get(n), qty: q })).filter(e => e.card);
  S.maybe = [...s.maybe];
}
function change(fn, label = '') {
  S.hist.push(snap()); S.future = [];
  fn();
  refreshSwaps();
  render();
  if (label) notice(label, { action: { label: 'Undo', run: undo } });
}
function undo() { if (!S.hist.length) return; S.future.push(snap()); restore(S.hist.pop()); refreshSwaps(); render(); }
function redo() { if (!S.future.length) return; S.hist.push(snap()); restore(S.future.pop()); refreshSwaps(); render(); }
function toMaybe(name) {
  change(() => { const e = S.entries.find(x => x.card.name === name); if (!e) return; if (e.qty > 1) e.qty--; else S.entries.splice(S.entries.indexOf(e), 1); if (!S.maybe.includes(name)) S.maybe.push(name); S.drawer = 'maybe'; S.drawerOpen = true; });
}
function fromMaybe(name) {
  change(() => { S.maybe = S.maybe.filter(n => n !== name); const c = S.known.get(name); if (!c) return; const e = S.entries.find(x => x.card.name === name); if (e) e.qty++; else S.entries.push({ card: c, qty: 1 }); });
}
function refreshSwaps() {
  if (!S.pool || !S.cmd) { S.swaps = []; return; }
  const d = deckObj();
  if (count() < 100) {
    // (an unfinished list: plain adds, best fit first, by the roles that are short)
    const have = new Set(S.entries.map(e => e.card.name));
    const bars = roleBars(S.entries, ctx());
    S.swaps = S.pool.filter(x => !have.has(x.card.name) && x.card.name !== S.cmd.name).map(x => ({ ...x, f: fitOf(x.card, ctx()) })).sort((a, b) => b.f - a.f).slice(0, 10)
      .map(x => { const short = bars.find(b => b.state === 'under' && fitsRole(b.key, x.card)); return { add: x.card, cut: null, why: short ? `Fills ${short.label.toLowerCase()}, ${short.n} of ${short.min}` : `A fit for ${S.cmd.name.split(',')[0]}`, addPrice: x.price ?? null }; });
    return;
  }
  S.swaps = suggestSwaps(d, S.pool, goals(), { prices: S.prices, combosIn, limit: 8 });
}
const fitsRole = (key, c) => (['ramp', 'draw', 'removal', 'wipe', 'tutor'].includes(key) ? roleBars([{ card: c, qty: 1 }], ctx()).find(b => b.key === key)?.n === 1 : fitsStrategy(key, c));

function listText() {
  const { text } = asDeck(S.cmd, S.entries, S.name);
  return S.maybe.length ? `${text}\n\nMaybeboard\n${S.maybe.map(n => `1 ${n}`).join('\n')}` : text;
}
function remember(name, bracket) {
  const seen = store(SEEN_KEY) || [];
  seen.push({ commander: name, bracket });
  store(SEEN_KEY, seen.slice(-200));
}

// ---------- loading
async function loadShelf() {
  const which = S.shelf;
  try {
    const raws = await searchAll(`is:commander legal:commander game:paper -is:digital${S.brief.ub ? '' : ` ${UB_QUERY}`}`, which === 'new' ? 'released' : 'edhrec', 1);
    if (S.shelf !== which) return;
    S.shelfCards = raws.slice(0, 12).map(r => ({ card: normalize(r), rank: r.edhrec_rank ?? null, raw: r }));
  } catch { S.shelfCards = []; }
  if (S.step === 'commander') render();
}
async function search() {
  const text = /** @type {HTMLInputElement} */ ($('wizQ')).value.trim();
  S.qText = text;
  S.query = parseQuery(text);
  await runQuery();
}
async function runQuery() {
  S.busy = 'search'; render();
  try {
    const raws = await searchAll(S.query.query, 'edhrec', 1);
    S.results = raws.slice(0, 18).map(r => ({ card: normalize(r), rank: r.edhrec_rank ?? null, raw: r }));
  } catch (e) { S.results = []; notice(`Couldn't search: ${e.message}`, { tone: 'bad' }); }
  S.busy = '';
  if (S.query.bracket) S.brief.bracket = S.query.bracket;
  if (S.query.budget) S.brief.budget = [100, 250, 500, 1000, 2000].find(b => b >= S.query.budget) || 2000;
  if (S.query.playstyle && WIN_PLANS[S.query.playstyle]) S.brief.plan = S.query.playstyle;
  render();
}
async function pickCommander(name) {
  const found = [...S.results, ...(S.shelfCards || [])].find(x => x.card.name === name);
  if (!found) return;
  S.cmd = found.card; S.cmdRaw = found.raw;
  S.known.set(S.cmd.name, S.cmd);
  S.pool = null; S.strats = []; S.chosen = [];
  S.name = suggestName(S.cmd, []);
  S.step = 'wizard';
  render();
  await loadPool();
  S.strats = strategiesFor(S.cmd, S.pool || []);
  const first = S.strats.filter(s => s.named || (s.own && !s.key.startsWith('tribe:'))).slice(0, 2);
  S.chosen = (first.length ? first : S.strats.slice(0, 1)).map(s => s.key);
  S.name = suggestName(S.cmd, S.chosen);
  if (S.query?.themes?.length) for (const t of S.query.themes) if (S.strats.some(s => s.key === t) && !S.chosen.includes(t)) S.chosen.push(t);
  if (S.step === 'wizard') render();
}
async function loadPool() {
  const ci = (S.cmd.colorIdentity || []).join('').toLowerCase() || 'c';
  const base = CARD_POOLS[S.brief.pool].query, ub = S.brief.ub ? '' : ` ${UB_QUERY}`;
  S.busy = 'pool';
  try {
    const raws = await searchAll(`${base} id<=${ci} -t:land${ub} ${BRACKET_Q[S.brief.bracket] || ''}`, 'edhrec', 3);
    // (the commander's own creature types get their own search, so a tribal deck has its tribe to pick from)
    const seen = new Set(raws.map(r => r.name));
    const named = tribesOf(S.cmd).filter(t => new RegExp(`\\b${t}s?\\b`, 'i').test(S.cmd.text || ''));
    for (const t of named.length ? named : tribesOf(S.cmd).slice(0, 1)) {
      const extra = await searchAll(`${base} id<=${ci} -t:land${ub} (t:${t.toLowerCase()} or o:"${t.toLowerCase()}") ${BRACKET_Q[S.brief.bracket] || ''}`, 'edhrec', 2).catch(() => []);
      for (const r of extra) if (!seen.has(r.name)) { seen.add(r.name); raws.push(r); }
    }
    S.pool = raws.filter(r => r.name !== S.cmd.name && (S.brief.ub || !isUB(r))).map(r => { notePrice(r.name, r.prices); const card = normalize(r); S.known.set(card.name, card); return { card, rank: r.edhrec_rank ?? null, price: priceOfRaw(r.prices) }; });
    const lraws = await searchAll(`${base} id<=${ci} t:land -t:basic${ub}`, 'edhrec', 1);
    S.lands = lraws.filter(r => S.brief.ub || !isUB(r)).map(r => { notePrice(r.name, r.prices); const card = normalize(r); S.known.set(card.name, card); return { card, price: priceOfRaw(r.prices) }; });
    const names = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Wastes'];
    const { cards, key } = await fetchCollection(names.map(name => ({ name })));
    S.basics = Object.fromEntries(['W', 'U', 'B', 'R', 'G', 'C'].map((c, i) => [c, cards.get(key({ name: names[i] }))]));
    for (const b of Object.values(S.basics)) if (b) S.known.set(b.name, b);
    S.poolKey = `${S.brief.pool}|${S.brief.ub}|${S.brief.bracket <= 2}`;
  } catch (e) { S.pool = S.pool || null; notice(`Couldn't read the cards in these colors: ${e.message}`, { tone: 'bad' }); }
  S.busy = '';
}
async function build() {
  S.busy = 'build'; render();
  if (S.poolKey !== `${S.brief.pool}|${S.brief.ub}|${S.brief.bracket <= 2}`) await loadPool();
  if (!S.pool) { S.busy = ''; render(); return; }
  // (a budget needs prices: the card file has none, so they are asked for now, kept for this session only)
  if (S.brief.budget > 0) {
    const need = [S.cmd, ...S.pool.map(x => x.card), ...(S.lands || []).map(x => x.card)].filter(c => !S.prices.has(c.name)).map(c => c.name);
    if (need.length) { const p = await pricesFor(need).catch(() => new Map()); for (const [n, v] of p) S.prices.set(n, v); }
    for (const x of [...S.pool, ...(S.lands || [])]) if (x.price == null) x.price = S.prices.get(x.card.name) ?? null;
  }
  const cmdPrice = priceOfRaw(S.cmdRaw?.prices) ?? S.prices.get(S.cmd.name) ?? null;
  const r = assemble({ ...S.brief, cmd: S.cmd, strategies: S.chosen, avoid: O.avoid || [], lean: S.brief.lean, cmdPrice: cmdPrice || 0, forced: S.forced || [] }, S.pool, S.lands || [], S.basics || {}, { combosIn });
  S.entries = r.entries.map(e => ({ card: e.card, qty: e.qty }));
  S.reasons = new Map(r.entries.map(e => [e.card.name, e.reason]));
  for (const e of r.entries) { S.known.set(e.card.name, e.card); if (e.price != null) S.prices.set(e.card.name, e.price); }
  if (cmdPrice != null) S.prices.set(S.cmd.name, cmdPrice);
  S.hist = []; S.future = []; S.savedAt = -1; S.maybe = [];
  S.busy = '';
  S.step = 'deck';
  refreshSwaps();
  render();
  O.tour14?.();
  if (r.steps.length || r.warnings.length) notice([...r.steps, ...r.warnings].join(' · '), { ms: 12000 });
  remember(S.cmd.name, S.brief.bracket);
  fillPrices();
}
async function fillPrices(again = false) {
  const names = [S.cmd.name, ...S.entries.map(e => e.card.name)].filter(n => again || !S.prices.has(n));
  if (!names.length) return;
  const p = await pricesFor(names, again).catch(() => new Map());
  for (const [n, v] of p) S.prices.set(n, v);
  if ([...p.values()].some(v => v != null)) S.pricesAt = Date.now();
  if (S.step === 'deck' && !el.hidden) render();
}
/** (item 2392) Why this card? Its reason, role and the strategies it fits, in a short note */
function whyCard(name) {
  const c = S.known.get(name);
  if (!c) return;
  const fits = S.chosen.filter(k => fitsStrategy(k, c)).map(strategyName);
  const why = S.reasons.get(name);
  notice(`${name}: ${why ? `${why}. ` : ''}${fits.length ? `Fits ${fits.join(' and ')}. ` : ''}${c.gameChanger ? 'A Game Changer (counts toward the bracket). ' : ''}Mana value ${c.cmc ?? 0}${S.prices.get(name) != null ? `, about ${money(S.prices.get(name))}` : ''}.`, { ms: 12000 });
}
/** open the deck page on a loaded deck (from the library, a seat or a share link) */
async function openDeck(deck) {
  S.cmd = deck.commanders[0];
  S.known.set(S.cmd.name, S.cmd);
  for (const e of deck.cards) S.known.set(e.card.name, e.card);
  S.entries = deck.cards.map(e => ({ card: e.card, qty: e.qty }));
  S.name = deck.deckName || suggestName(S.cmd);
  S.maybe = (deck.maybe || []).filter(n => S.known.has(n));
  S.savedAt = 0;
  S.step = 'deck';
  S.brief.bracket = estimateBracket(deck).bracket;
  render();
  fillPrices();
  S.busy = 'pool';
  try {
    const raw = await sf(`/cards/named?exact=${encodeURIComponent(S.cmd.name)}`).catch(() => null);
    S.cmdRaw = raw;
    await loadPool();
    S.strats = strategiesFor(S.cmd, S.pool || []);
    // (the strategies the list already leans on: the ones a fifth of its spells fit)
    const spells = all().filter(c => !isLand(c));
    S.chosen = S.strats.filter(s => spells.filter(c => fitsStrategy(s.key, c)).length >= Math.max(6, spells.length / 5)).slice(0, 3).map(s => s.key);
    refreshSwaps();
  } catch { /* offline: the page works without suggestions */ }
  S.busy = '';
  if (S.step === 'deck' && !el.hidden) render();
}
async function fromCombo(i) {
  const k = COMBOS[i];
  if (!k) return;
  S.busy = 'search'; render();
  try {
    const { cards, key } = await fetchCollection(k.pieces.map(name => ({ name })));
    const pieces = k.pieces.map(name => cards.get(key({ name }))).filter(Boolean);
    const ci = comboColors(pieces).toLowerCase() || 'c';
    S.query = parseQuery(''); S.qText = '';
    S.query.query = `is:commander legal:commander game:paper -is:digital id>=${ci}`;
    S.query.chips = [{ k: 'combo', label: `Fits ${k.pieces.join(' + ')}` }];
    S.forced = k.pieces;
    if (!S.brief.bracket || S.brief.bracket < 4) S.brief.bracket = 4;
    await runQuery();
    notice(`Commanders that can play ${k.pieces.join(' + ')}. The build puts the pieces in.`);
  } catch (e) { S.busy = ''; render(); notice(`Couldn't read the combo's cards: ${e.message}`, { tone: 'bad' }); }
}
async function listUserDecks() {
  const u = /** @type {HTMLInputElement} */ ($('wizUser')).value.trim();
  S.importU = u;
  if (!/^[\w.-]{2,40}$/.test(u)) { S.userDecks = { error: 'Type an Archidekt username (letters, numbers, - _ .).', list: [] }; render(); return; }
  $('wizUserOut').innerHTML = '<span class="rune" aria-hidden="true"></span> Asking Archidekt…';
  try {
    const r = await fetch('/api/fetch?url=' + encodeURIComponent(`https://archidekt.com/api/decks/v3/?ownerUsername=${encodeURIComponent(u)}&pageSize=50`));
    if (!r.ok) throw new Error(`Archidekt answered ${r.status}`);
    const j = await r.json();
    const list = (j.results || []).filter(d => !d.private && !d.unlisted).map(d => ({ id: Number(d.id), name: String(d.name || `Deck ${d.id}`).slice(0, 80), size: d.size || 0 })).filter(d => d.id > 0);
    S.userDecks = { list };
  } catch (e) { S.userDecks = { error: `Couldn't list the decks: ${e.message}. Check the name, or paste a deck instead.`, list: [] }; }
  render();
}
async function importUserDecks() {
  const ids = [...el.querySelectorAll('[data-uid]')].filter(x => /** @type {HTMLInputElement} */ (x).checked).map(x => +(/** @type {HTMLElement} */ (x)).dataset.uid);
  const say = t => { const s = $('wizUserSay'); if (s) s.textContent = t; };
  let n = 0;
  for (const id of ids) {
    say(`Importing ${n + 1} of ${ids.length}…`);
    try { const d = await archidektDeckText(id); await O.onSave?.(d.text, d.name); n++; } catch (e) { say(`Couldn't import deck ${id}: ${e.message}`); }
  }
  say(`Saved ${n} of ${ids.length} deck${ids.length === 1 ? '' : 's'} to the library.`);
}

// ---------- events
async function onClick(e) {
  const b = /** @type {HTMLElement} */ (e.target).closest('[data-act]');
  if (!b) { if (!/** @type {HTMLElement} */ (e.target).closest('.menu')) { const m = el.querySelector('#wizMore'); if (m) m.hidden = true; } return; }
  const act = b.dataset.act, k = b.dataset.k, name = b.dataset.name;
  switch (act) {
    case 'step': S.step = b.dataset.step; render(); break;
    case 'help': O.help?.(b.dataset.topic); break;
    case 'tour': store(TOUR_KEY, 1); O.tour?.(); break;
    case 'tourno': store(TOUR_KEY, 1); $('wizTourNote').hidden = true; break;
    case 'search': search(); break;
    case 'example': /** @type {HTMLInputElement} */ ($('wizQ')).value = b.textContent; search(); break;
    case 'chip': if (k === 'combo') { S.forced = []; S.query = null; S.results = []; render(); } else { S.query = dropChip(S.query, k); S.qText = ''; runQuery(); } break;
    case 'shelf': S.shelf = k; S.shelfCards = null; render(); break;
    case 'pick': pickCommander(name); break;
    case 'combo': fromCombo(+b.dataset.i); break;
    case 'pasteopen': {
      const text = /** @type {HTMLTextAreaElement} */ ($('wizPaste')).value;
      if (!O.loadDeck) break;
      b.setAttribute('disabled', '');
      try { const d = await O.loadDeck(text); if (!d.commanders?.length) throw new Error('No commander in the list'); S.hist = []; await openDeck(d); } catch (err) { notice(`Couldn't open it: ${err.message}`, { tone: 'bad' }); b.removeAttribute('disabled'); }
      break;
    }
    case 'empty': S.entries = []; S.reasons = new Map(); S.hist = []; S.savedAt = -1; S.step = 'deck'; refreshSwaps(); S.drawer = 'suggested'; S.drawerOpen = true; render(); break;
    case 'user': listUserDecks(); break;
    case 'userimport': importUserDecks(); break;
    case 'strat': S.chosen = S.chosen.includes(k) ? (S.chosen.length > 1 ? S.chosen.filter(x => x !== k) : S.chosen) : [...S.chosen, k]; S.name = suggestName(S.cmd, S.chosen); render(); break;
    case 'brief': S.brief[k] = ['bracket'].includes(k) ? +b.dataset.v : b.dataset.v; render(); break;
    case 'build': build(); break;
    case 'undo': undo(); break;
    case 'redo': redo(); break;
    case 'maybe': toMaybe(name); break;
    case 'unmaybe': fromMaybe(name); break;
    case 'drawer': S.drawer = k; S.drawerOpen = true; render(); break;
    case 'drawertoggle': S.drawerOpen = !S.drawerOpen; render(); break;
    case 'view': S.view = k; render(); break;
    case 'landwhy': S.landWhy = !S.landWhy; render(); break;
    case 'goalstrat': S.chosen = S.chosen.includes(k) ? S.chosen.filter(x => x !== k) : [...S.chosen, k]; refreshSwaps(); S.drawer = 'suggested'; S.drawerOpen = true; render(); break;
    case 'swap': {
      const s = S.swaps[+b.dataset.i];
      if (!s) break;
      S.known.set(s.add.name, s.add);
      if (s.addPrice != null) S.prices.set(s.add.name, s.addPrice);
      S.reasons.set(s.add.name, s.why);
      change(() => { S.entries = s.cut ? applySwaps(S.entries, [s]) : [...S.entries, { card: s.add, qty: 1 }]; S.preview = null; });
      break;
    }
    case 'optimize': {
      if (count() < 100) { notice('Optimize works on a full 100. Add cards from Suggested first.'); break; }
      const r = optimize(deckObj(), S.pool, goals(), { prices: S.prices, combosIn });
      if (!r.swaps.length) { notice('Nothing to change: the deck already fits its goals.'); break; }
      for (const s of r.swaps) { S.known.set(s.add.name, s.add); S.reasons.set(s.add.name, s.why); if (s.addPrice != null) S.prices.set(s.add.name, s.addPrice); }
      change(() => { S.entries = r.cards; }, `Optimized: ${r.swaps.length} swap${r.swaps.length === 1 ? '' : 's'}. ${r.diff.slice(0, 3).join('; ')}${r.diff.length > 3 ? '…' : ''}`);
      break;
    }
    case 'fixbudget': {
      const r = fixBudget(deckObj(), [...(S.pool || []), ...(S.lands || [])], S.brief.budget, S.prices, goals());
      if (!r.swaps.length) { notice('No cheaper cards in the same roles were found.', { tone: 'warn' }); break; }
      for (const s of r.swaps) { S.known.set(s.add.name, s.add); S.reasons.set(s.add.name, `${S.reasons.get(s.cut.name) || ''} (cheaper than ${s.cut.name})`.trim()); if (s.addPrice != null) S.prices.set(s.add.name, s.addPrice); }
      change(() => { S.entries = r.cards; }, `${r.swaps.length} swap${r.swaps.length === 1 ? '' : 's'} for the budget: about ${money(r.before)} → ${money(r.after)}${r.fits ? '' : ' (still over)'}.`);
      break;
    }
    case 'gold': {
      S.busy = 'gold'; render();
      try { S.gold = await goldfishRuns(deckObj(), { runs: 20 }); } catch (err) { notice(`Couldn't measure: ${err.message}`, { tone: 'bad' }); }
      S.busy = ''; render();
      break;
    }
    case 'save': {
      const text = listText();
      await O.onSave?.(text, S.name || 'New deck');
      S.savedAt = S.hist.length; remember(S.cmd.name, estimateBracket(deckObj()).bracket);
      render();
      break;
    }
    case 'more': { const m = $('wizMore'); m.hidden = !m.hidden; break; }
    case 'why': whyCard(name); break;
    case 'reprice': fillPrices(true); break;
    case 'example': O.example?.(b.dataset.k); break;
    case 'lvlhelp': notice(LEVEL_HELP, { ms: 12000 }); break;
    case 'seat': O.onUse?.(listText(), S.name, +b.dataset.i); $('wizMore').hidden = true; break;
    case 'builder': O.openBuilder?.(deckObj()); close(); break;
    case 'keep': O.keep?.(listText(), S.name || 'A deck'); $('wizMore').hidden = true; break;
    case 'copy': navigator.clipboard?.writeText(listText()).then(() => notice('Copied the list.'), () => notice("Couldn't copy.", { tone: 'bad' })); $('wizMore').hidden = true; break;
    case 'share': {
      $('wizMore').hidden = true;
      const url = await deckLink(listText(), S.name, O.by?.() || '');
      navigator.clipboard?.writeText(url).then(() => notice('Copied a link that opens this deck in Spellbook Table.'), () => notice(url, { ms: 20000 }));
      break;
    }
    case 'picture': {
      $('wizMore').hidden = true;
      const d = deckObj(), est = estimateBracket(d), combos = combosIn([S.cmd, ...all()]) || [], sc = deckScores(d, est, combos);
      await deckPicture({ name: S.name, cmd: S.cmd, bracket: bracketLabel(est.bracket, sc.power), chips: deckChips(d, est, combos, S.gold).map(c => c.label), curve: curveDelta(S.entries).map(r => r.after), count: count(), price: priceBySection(S.entries, S.prices, 0, S.cmd).total, roles: roleBars(S.entries, ctx()) });
      break;
    }
  }
}
function onInput(e) {
  const t = /** @type {HTMLInputElement} */ (e.target);
  if (t.id === 'wizPaste') { S.paste = t.value; $('wizReading').innerHTML = readingAs(t.value); }
  else if (t.id === 'wizComboQ') { S.comboQ = t.value; const pos = t.selectionStart; render(); const n = /** @type {HTMLInputElement} */ ($('wizComboQ')); n.focus(); n.setSelectionRange(pos, pos); }
  else if (t.id === 'wizSearch') { S.search = t.value; $('wizCards').innerHTML = S.view === 'combos' ? combosHtml(combosIn([S.cmd, ...all()]) || []) : sectionsHtml(); $('wizSearchChips').innerHTML = plainSearch(S.search).chips.map(c => `<span class="wiz-chip static">${esc(c)}</span>`).join(''); }
  else if (t.id === 'wizName' || t.id === 'wizDeckName') { S.name = t.value; if (t.id === 'wizDeckName') $('wizTitle').textContent = t.value || 'Your deck'; }
  else if (t.id === 'wizLean') S.brief.lean = +t.value / 10;
}
function onChange(e) {
  const t = /** @type {HTMLInputElement} */ (e.target);
  if (t.id === 'wizBudget' || t.id === 'wizGoalBudget') { S.brief.budget = +t.value; if (t.id === 'wizGoalBudget') { refreshSwaps(); S.drawer = 'suggested'; S.drawerOpen = true; } render(); }
  else if (t.id === 'wizGoalBracket') { S.brief.bracket = +t.value; refreshSwaps(); S.drawer = 'suggested'; S.drawerOpen = true; render(); }
  else if (t.id === 'wizUB') { S.brief.ub = t.checked; O.ub?.(t.checked); render(); }
  else if (t.id === 'wizType') { S.type = t.value; render(); }
  else if (t.id === 'wizSort') { S.sort = t.value; render(); }
}
// (item 2238) pointing at a suggestion shows what it would do to the curve
document.addEventListener('pointerover', e => {
  if (!el || el.hidden || S?.step !== 'deck') return;
  const row = /** @type {HTMLElement} */ (e.target).closest?.('.wiz-sugg');
  const s = row ? S.swaps[+(/** @type {HTMLElement} */ (row).dataset.i || -1)] : null;
  const next = s?.cut ? s : null;
  if (next === S.preview) return;
  S.preview = next;
  const box = el.querySelector('#wizCurve');
  if (box) box.innerHTML = curveHtml();
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && el && !el.hidden && /** @type {HTMLElement} */ (e.target).id === 'wizQ') { e.preventDefault(); search(); } });

export { subLevel, roleTargets };
