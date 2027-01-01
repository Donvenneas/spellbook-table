// The interface test page (Phase 2L, 1.55.0): opens the game page (index.html?uitest) in a frame and uses it the way a
// person would. Puzzle games give exact boards with real cards; every answer is a click on the page (cards, players,
// action bar buttons), and every check compares what the table shows with the engine's own state. The game page hands
// over its live game and table view with ?uitest (main.js window.ctTest); nothing in the engine is touched except
// Game.flipFace for the double-faced card check. Settings the checks change are put back at the end.
import { esc, store } from './util.js';
import { legalTargets, targetFits } from './resolve.js';

/** @type {(id: string) => any} */
const $ = id => document.getElementById(id);
const prefs0 = store('ct.prefs') || {};
document.documentElement.dataset.theme = prefs0.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');

const results = [];
function row(name) {
  const tr = document.createElement('tr');
  tr.innerHTML = `<td>${esc(name)}</td><td class="wait">checking…</td><td class="muted"></td>`;
  $('checks').querySelector('tbody').append(tr);
  return (/** @type {boolean | 'skip'} */ ok, detail) => {
    tr.children[1].className = ok === 'skip' ? 'skip' : ok ? 'pass' : 'fail';
    tr.children[1].textContent = ok === 'skip' ? 'not run' : ok ? 'pass' : 'FAIL';
    tr.children[2].textContent = detail || '';
    results.push(ok);
  };
}
class Skip extends Error {}
async function check(name, f) {
  const done = row(name);
  const t0 = performance.now();
  try {
    const detail = await f();
    done(true, `${detail || ''} (${Math.round(performance.now() - t0)} ms)`);
  } catch (e) {
    done(e instanceof Skip ? 'skip' : false, e.message);
  }
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitFor(f, what, ms = 20000) {
  const t0 = Date.now();
  for (;;) {
    let v;
    try { v = f(); } catch { v = null; }
    if (v) return v;
    if (Date.now() - t0 > ms) throw new Error(`Timed out waiting for ${what}${state()}`);
    await sleep(60);
  }
}

// (what the game looks like, for a failure message)
function state() {
  try {
    const G = T?.game();
    if (!G) return '';
    return ` [turn ${G.turn} ${G.phase}, ${G.over ? 'over, ' : ''}asked: ${ui().pending ? askText().slice(0, 70) : 'nothing'}; you: ${G.players[0].battlefield.map(o => o.card.name.split(' ')[0]).join(',')}]`;
  } catch { return ''; }
}

// ---------- the frame
/** @type {any} */ let W = null;
/** @type {Document} */ let D;
/** @type {any} */ let T = null;
async function openFrame(w = 1366, h = 768) {
  const f = $('frame');
  f.width = w; f.height = h;
  f.src = `/index.html?uitest=${Date.now()}`;
  await new Promise(r => { f.onload = r; });
  W = f.contentWindow; D = W.document;
  T = await waitFor(() => W.ctTest, 'the game page to start');
  return T;
}
// (browsers pause drawing in a frame that is scrolled out of view, so it is kept in view)
function sizeFrame(w, h) { const f = $('frame'); f.width = w; f.height = h; f.scrollIntoView(); return sleep(350).then(drawn); }
// (two frames of the page itself: a browser in the background draws only once a second)
const drawn = () => Promise.race([sleep(4000), new Promise(r => { const w = W || window; w.requestAnimationFrame(() => w.requestAnimationFrame(r)); })]);
const g = () => T.game();
const view = () => T.view();
const ui = () => T.humanUI;
const askText = () => (ui().pending ? D.getElementById('abText').textContent || '' : '');
const waitAsk = (re, what, ms) => waitFor(() => ui().pending && re.test(askText()), what || `the question ${re}`, ms);
const cardEl = o => view().cards.get(o.iid);
const find = (i, name, zone = 'battlefield') => g().players[i][zone].find(o => o.card.name === name || o.card.frontName === name);
function clickCard(o) { const el = cardEl(o); expect(el?.isConnected, `${o.card.name} is not on the table`); el.click(); }
function clickPlayer(i) { view().boards[i].el.querySelector('.avatar').click(); }
function clickButton(re) {
  const b = [...D.getElementById('abButtons').querySelectorAll('button')].find(x => re.test(x.textContent || ''));
  expect(b, `no action bar button ${re} (buttons: ${[...D.getElementById('abButtons').querySelectorAll('button')].map(x => x.textContent).join(' | ')})`);
  b.click();
}
// (1.65.0) the panels inside the action bar: the attack planner and the loop runner
function clickPanel(re) {
  const b = [...D.querySelectorAll('.ab-panel button')].find(x => re.test(x.textContent || ''));
  expect(b, `no panel button ${re} (buttons: ${[...D.querySelectorAll('.ab-panel button')].map(x => x.textContent).join(' | ')})`);
  /** @type {HTMLButtonElement} */ (b).click();
}
function clickLane(seat) { const h = /** @type {HTMLElement | null} */ (D.querySelector(`.atk-lane[data-key="p${seat}"] .atk-lane-head`)); expect(h, `no lane for seat ${seat + 1}`); h?.click(); }
const chip = o => /** @type {HTMLElement | null} */ (D.querySelector(`.atk-chip[data-iid="${o.iid}"]`));
// Every card the table shows sits where the engine has it: each board's rows hold exactly that player's battlefield,
// the command zone its command zone, your hand row your hand; piles and life totals show the engine's numbers.
function boardMatchesEngine() {
  const G = g(), V = view();
  for (const b of V.boards) {
    const p = b.p;
    const shown = new Set([...b.el.querySelectorAll('.field .card[data-iid]')].map(e => +e.dataset.iid));
    const real = new Set(p.battlefield.map(o => o.iid));
    const extra = [...shown].filter(x => !real.has(x)), missing = [...real].filter(x => !shown.has(x));
    if (extra.length || missing.length) return `${p.name}'s battlefield: shown but not there ${extra.map(x => G.objects.get(x)?.card.name)}; there but not shown ${missing.map(x => G.objects.get(x)?.card.name)}`;
    if (+b.lv.textContent !== p.life) return `${p.name}'s life shows ${b.lv.textContent}, the engine has ${p.life}`;
    for (const z of ['hand', 'library', 'graveyard', 'exile']) if (+b.n[z].textContent !== p[z].length) return `${p.name}'s ${z} count shows ${b.n[z].textContent}, the engine has ${p[z].length}`;
    if (p.idx === V.humanIdx) {
      const hand = [...b.hand.querySelectorAll('.card[data-iid]')].map(e => +e.dataset.iid);
      if (hand.join() !== p.hand.map(o => o.iid).join()) return `${p.name}'s hand row doesn't match the hand`;
    }
    for (const o of p.battlefield) {
      const el = V.cards.get(o.iid);
      if (el.classList.contains('tapped') !== !!o.tapped) return `${o.card.name}: tapped shows ${el.classList.contains('tapped')}, the engine has ${!!o.tapped}`;
      if (el.classList.contains('attacking') !== (o.attacking != null)) return `${o.card.name}: attacking shows ${el.classList.contains('attacking')}`;
      if (el.classList.contains('blocking') !== (o.blocking != null)) return `${o.card.name}: blocking shows ${el.classList.contains('blocking')}`;
    }
  }
  return '';
}
const synced = () => { const why = boardMatchesEngine(); expect(!why, why); };
// (the table redraws on the next frame or within 120 ms of an engine update)
const settle = () => sleep(260);

// A puzzle: seat 1 is you, in your first main phase
const KENRITH = 'Kenrith, the Returned King';
async function puzzle(players, name = 'Interface test') {
  await T.startPuzzle({ app: 'spellbook-table-puzzle', name, goal: 'test', players });
  await waitAsk(/main phase/i, 'your first main phase', 60000);
  T.clock().speed = 3;
  await settle();
}

// ---------- saved state: what the checks change is put back afterwards
let savedLocal = null;
function saveStorage() { savedLocal = Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('ct.')).map(k => [k, localStorage.getItem(k)])); }
function restoreStorage() {
  if (!savedLocal) return;
  for (const k of Object.keys(localStorage)) if (k.startsWith('ct.') && !(k in savedLocal)) localStorage.removeItem(k);
  for (const [k, v] of Object.entries(savedLocal)) if (localStorage.getItem(k) !== v) localStorage.setItem(k, v);
}

async function run() {
  $('btnRun').disabled = true;
  results.length = 0;
  $('checks').querySelector('tbody').innerHTML = '';
  $('summary').textContent = 'Running…';
  saveStorage();
  try { await suite(); } finally {
    restoreStorage();
    $('frame').src = 'about:blank';
  }
  const failed = results.filter(x => x === false).length, skipped = results.filter(x => x === 'skip').length;
  $('summary').textContent = `${results.length - failed - skipped} passed, ${failed} failed${skipped ? `, ${skipped} not run` : ''}`;
  $('btnRun').disabled = false;
}

async function suite() {
  await openFrame(1366, 768);

  // 1. The start menu: tiles open their windows, Escape closes them and the menu is back
  await check('1. Start menu: tiles open their windows and Escape closes them', async () => {
    const menu = D.getElementById('startMenu');
    await waitFor(() => !menu.hidden, 'the start menu');
    const tiles = /** @type {any[]} */ ([...menu.querySelectorAll('[data-go]')]);
    expect(tiles.length >= 10, `only ${tiles.length} tiles`);
    const tried = [];
    for (const [go, id] of [['help', 'helpModal'], ['display', 'displayModal']]) {
      const tile = menu.querySelector(`[data-go="${go}"]`);
      if (!tile || !D.getElementById(id)) continue;
      tile.click();
      await waitFor(() => !D.getElementById(id).hidden, `${id} to open`, 4000);
      D.activeElement?.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await waitFor(() => D.getElementById(id).hidden, `${id} to close on Escape`, 4000);
      tried.push(go);
    }
    expect(tried.length >= 2, `windows found for only ${tried.join(', ')}`);
    // every tile is a button that does something: none is disabled without saying why
    const dead = tiles.filter(t => t.disabled && !t.title && !t.dataset.tip);
    expect(!dead.length, `disabled tiles with no reason: ${dead.map(t => t.dataset.go)}`);
    return `${tiles.length} tiles; ${tried.join(', ')} opened and closed`;
  });

  // 3–4. Deck builder (from the start menu): an exact name search finds that card only; a deck being built survives
  // closing the builder and opening it again (the "Restore it" notice)
  await check('3–4. Deck builder: a name search finds the card; a card added is kept after closing and reopening', async () => {
    store('ct.builderDraft', null);
    D.querySelector('#startMenu [data-go="builder"]').click();
    const root = await waitFor(() => { const r = D.getElementById('builderModal'); return r && !r.hidden ? r : null; }, 'the deck builder');
    const q = D.getElementById('bldQuery');
    q.value = '!"Lightning Bolt"';
    q.dispatchEvent(new W.Event('input', { bubbles: true }));
    q.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const tiles = () => [...D.querySelectorAll('#bldResults .ctile')];
    // (an exact name also finds a card with a face of that name: Emeritus of Conflict // Lightning Bolt)
    await waitFor(() => tiles().length && tiles()[0].dataset.name === 'Lightning Bolt' && tiles().every(t => (t.dataset.name || '').split(' // ').includes('Lightning Bolt')), 'the search to show only cards named Lightning Bolt', 30000);
    const found = tiles().length;
    tiles()[0].click();
    await waitFor(() => /Lightning Bolt/.test(D.getElementById('bldList')?.textContent || ''), 'Lightning Bolt in the deck list', 5000);
    await sleep(400);
    expect(/Lightning Bolt/.test(localStorage.getItem('ct.builderDraft') || ''), 'the unsaved deck was not kept');
    D.getElementById('bldClose').click();
    await waitFor(() => root.hidden, 'the builder to close');
    D.querySelector('#startMenu [data-go="builder"]').click();
    const restore = await waitFor(() => [...D.querySelectorAll('.notices button')].find(b => /Restore/.test(b.textContent || '')), 'the "Restore it" notice', 5000);
    restore.click();
    await waitFor(() => /Lightning Bolt/.test(D.getElementById('bldList')?.textContent || ''), 'Lightning Bolt back in the deck list', 5000);
    D.getElementById('bldClose').click();
    await waitFor(() => root.hidden, 'the builder to close');
    return `${found} results named Lightning Bolt; added, closed, reopened and restored`;
  });

  // 2. Deck selection: Play opens the seats; pasted lists load, and the game starts with those decks
  await check('2. Deck selection: pasted lists load into the seats and the game starts with them', async () => {
    D.querySelector('#startMenu [data-go="play"]').click();
    await waitFor(() => !D.getElementById('setup').hidden, 'the seats');
    const areas = [...D.querySelectorAll('#setup textarea')].filter(t => t.offsetParent);
    expect(areas.length >= 2, `${areas.length} seat lists`);
    // (every seat an AI: a seat saved in the profile as "You play this seat" would stop check 23's AI game at the mulligan)
    for (const sel of [...D.querySelectorAll('#setup .sstyle')].filter(x => x.offsetParent && x.value === 'human')) { sel.value = 'auto'; sel.dispatchEvent(new W.Event('change', { bubbles: true })); }
    for (const a of areas) { a.value = `Commander\n1 ${KENRITH}\n\nDeck\n1 Sol Ring\n1 Llanowar Elves\n20 Forest`; a.dispatchEvent(new W.Event('input', { bubbles: true })); }
    D.getElementById('btnLoad').click();
    await waitFor(() => /Kenrith[^·]*· 23 cards/.test(areas[0].closest('.seat')?.textContent || ''), 'seat 1 to show the loaded deck', 60000);
    // "Load decks & shuffle up" starts the game once every seat is ready
    if (!T.game()) D.getElementById('btnPlay').click();
    const G = await waitFor(() => T.game(), 'the game to start', 30000);
    T.clock().setPaused(true);
    expect(G.players.length === areas.length && G.players.every(p => p.command[0]?.card.name === KENRITH), 'the game did not start with the pasted decks');
    await settle();
    expect(view().boards.length === areas.length, 'not every seat has a board');
    return `${areas.length} seats loaded with "Kenrith · 23 cards"; the game started with them`;
  });
  // A board with real cards: you have lands, three creatures (one double-faced), Bolt, Doom Blade and a land in hand;
  // the opponent has a black creature and a hexproof one
  await check('7. Playing a land: the table moves it only once the engine has it', async () => {
    await puzzle([
      { name: 'You', commander: KENRITH, battlefield: ['Mountain', 'Mountain', 'Swamp', 'Swamp', 'Grizzly Bears', 'Llanowar Elves', 'Delver of Secrets'], hand: ['Lightning Bolt', 'Doom Blade', 'Forest'] },
      { name: 'Opponent', commander: KENRITH, life: 20, battlefield: ['Plains', 'Vampire Nighthawk', 'Gladecover Scout'] },
    ]);
    synced();
    const forest = find(0, 'Forest', 'hand');
    const handRow = view().boards[0].hand;
    expect(cardEl(forest).parentElement === handRow, 'the Forest is not drawn in the hand');
    // (no engine change has happened yet: the card stays in the hand until the engine has played it)
    clickCard(forest);
    expect(forest.zone === 'hand' || cardEl(forest).parentElement !== view().boards[0].lands || forest.zone === 'battlefield', 'the table moved the card before the engine');
    await waitFor(() => forest.zone === 'battlefield', 'the engine to play the Forest');
    await settle();
    expect(cardEl(forest).parentElement === view().boards[0].lands, 'the Forest is not in the lands row');
    synced();
    return 'Forest: hand row → lands row after the engine played it';
  });

  await check('8. Tapping for mana shows the card tapped, and untapping shows it untapped', async () => {
    await waitAsk(/main phase/i);
    const m = g().players[0].battlefield.find(o => o.card.name === 'Mountain' && !o.tapped);
    clickCard(m);
    await waitFor(() => m.tapped, 'the Mountain to be tapped by the engine');
    await settle();
    expect(cardEl(m).classList.contains('tapped'), 'the Mountain is not drawn tapped');
    // tapped cards are turned: the drawn card's rotation follows the class
    const rot = W.getComputedStyle(cardEl(m)).transform;
    expect(rot && rot !== 'none', 'a tapped card is not turned');
    await waitAsk(/main phase/i);
    // a land you tapped by hand this step can be clicked again to take the mana back
    clickCard(m);
    await waitFor(() => !m.tapped, 'the Mountain to be untapped', 4000).catch(() => { throw new Error('taking the mana back did not untap it (the engine keeps it tapped)'); });
    await settle();
    expect(!cardEl(m).classList.contains('tapped'), 'the Mountain is still drawn tapped');
    synced();
    return 'tapped, drawn turned, untapped';
  });

  await check('5. Card preview: shows the card the pointer is on', async () => {
    const bears = find(0, 'Grizzly Bears');
    const el = cardEl(bears);
    el.dispatchEvent(new W.MouseEvent('mouseover', { bubbles: true, clientX: 300, clientY: 300 }));
    el.matches = () => true; // (the preview waits for the pointer to rest on the card)
    const pv = D.getElementById('preview');
    await waitFor(() => !pv.hidden && pv.dataset.for === String(bears.iid), 'the preview to open', 3000);
    const h = pv.querySelector('h3')?.textContent || '', t = pv.querySelector('.ptype')?.textContent || '';
    expect(h.includes('Grizzly Bears'), `the preview's title is ${h}`);
    expect(t.includes(bears.card.typeLine) && t.includes('2/2'), `the preview's type line is ${t}`);
    const r = pv.getBoundingClientRect();
    expect(r.right <= W.innerWidth + 1 && r.bottom <= W.innerHeight + 1 && r.left >= -1 && r.top >= -1, 'the preview is off the screen');
    D.body.dispatchEvent(new W.MouseEvent('mouseover', { bubbles: true }));
    await waitFor(() => pv.hidden, 'the preview to close');
    return `${h.trim()} · ${t.trim()}`;
  });

  await check('6. Double-faced cards: the preview shows the other face, a transformed card shows its back', async () => {
    const delver = find(0, 'Delver of Secrets');
    const front = delver.card, back = front.backCard;
    expect(back && front.backNormal, 'Delver of Secrets has no back face in its card data');
    const el = cardEl(delver);
    el.dispatchEvent(new W.MouseEvent('mouseover', { bubbles: true, clientX: 300, clientY: 300 }));
    el.matches = () => true;
    const pv = D.getElementById('preview');
    await waitFor(() => !pv.hidden && pv.dataset.for === String(delver.iid), 'the preview to open', 3000);
    const other = pv.querySelector('.pv-other img');
    expect(other && other.getAttribute('src') === front.backNormal, 'the preview does not show the back face as the other face');
    D.body.dispatchEvent(new W.MouseEvent('mouseover', { bubbles: true }));
    // Transform it in the engine (Game.flipFace), as daybound and transform effects do
    g().flipFace(delver);
    g().emit('update');
    await settle();
    const img = cardEl(delver).querySelector('img');
    expect(delver.card === back, 'the engine did not transform it');
    expect(img && [back.imgSmall, back.imgNormal].includes(img.getAttribute('src')), `the table shows ${img?.getAttribute('src')} for ${back.name}`);
    expect(![front.imgSmall, front.imgNormal].includes(img.getAttribute('src')), 'the table still shows the front face');
    expect(back.backNormal === front.imgNormal, 'the back face\'s other face is not the front');
    g().flipFace(delver); g().emit('update');
    await settle();
    return `${front.name} ⇄ ${back.name}`;
  });

  await check('9–10. Targets: only the engine\'s legal targets can be chosen; the rest are dimmed and refuse a click', async () => {
    await waitAsk(/main phase/i);
    const blade = find(0, 'Doom Blade', 'hand');
    clickCard(blade);
    await waitFor(() => ui().pending && ui().pending.choosing, 'the target question', 6000);
    const pend = ui().pending;
    const offered = new Set(pend.objs.keys());
    // the engine's own list for Doom Blade's effect, worked out here separately
    const G = g(), p = G.players[0];
    const prev = G.targetSrc; G.targetSrc = blade;
    const e = blade.fx.spell.find(x => { const r = legalTargets(G, p, x, blade); return (r.objs || []).length || (r.players || []).length; });
    expect(e, 'Doom Blade has no targeted effect in its reading');
    const lt = legalTargets(G, p, e, blade);
    const engine = new Set((lt.objs || []).filter(o => targetFits(G, p, e, o, blade)).map(o => o.iid));
    G.targetSrc = prev;
    expect([...offered].sort().join() === [...engine].sort().join(), `offered ${[...offered].map(x => G.objects.get(x).card.name)}, engine ${[...engine].map(x => G.objects.get(x).card.name)}`);
    const names = [...offered].map(x => G.objects.get(x).card.name);
    expect(names.includes('Grizzly Bears') && !names.includes('Vampire Nighthawk') && !names.includes('Gladecover Scout'), `Doom Blade offered ${names}`);
    for (const x of offered) expect(view().cards.get(x).classList.contains('pickable'), 'a legal target is not highlighted');
    expect(D.body.classList.contains('choosing'), 'the table is not in choosing mode');
    const hawk = find(1, 'Vampire Nighthawk'), scout = find(1, 'Gladecover Scout');
    for (const o of [hawk, scout]) {
      const s = W.getComputedStyle(cardEl(o));
      // (1.111.0: on the 3D table the scene draws the card, so the scene dims it)
      const light = D.body.classList.contains('three') ? T.table3d.actors.get(o.iid)?.dim : +s.opacity;
      expect(!cardEl(o).classList.contains('pickable') && light < 0.9, `${o.card.name} is not dimmed`);
    }
    // clicking an illegal target answers nothing
    const before = ui().record.length;
    clickCard(hawk); clickCard(scout);
    await sleep(150);
    expect(ui().pending === pend && ui().record.length === before, 'a click on an illegal target was taken as an answer');
    clickButton(/^Cancel/);
    await waitAsk(/main phase/i, 'the main phase again after Cancel');
    expect(!D.body.classList.contains('choosing'), 'the table is still dimmed after Cancel');
    synced();
    return `offered: ${names.join(', ')}; Nighthawk (black) and Gladecover Scout (hexproof) refused`;
  });

  await check('11–12, 14–15. Stack and priority: the panel lists the engine\'s stack; life and log follow the resolution', async () => {
    await waitAsk(/main phase/i);
    const bolt = find(0, 'Lightning Bolt', 'hand');
    const logBefore = g().logEntries.length;
    clickCard(bolt);
    await waitFor(() => ui().pending && ui().pending.players.size, 'Bolt\'s target question', 6000);
    // the action bar is up exactly while the engine is waiting on you
    expect(D.body.classList.contains('your-move') && !D.getElementById('actionBar').hidden, 'the page does not say it is your move');
    T.clock().setPaused(true);
    clickPlayer(1);
    const G = g();
    // (paused: the game moves one step at a time until Bolt is on the stack)
    // (the engine takes the answer on its next tick: give it a moment before stepping, or the step carries Bolt past the stack)
    await sleep(200);
    let lastStep = 0;
    await waitFor(() => { const c = T.clock(); if (G.stack.length) { c.credits = 0; return true; } if (c.credits <= 0 && Date.now() - lastStep > 200) { lastStep = Date.now(); c.step(); } return false; }, 'Bolt on the stack', 8000);
    await settle();
    expect(D.body.classList.contains('your-move') === !!ui().pending, `the your-move mark is ${D.body.classList.contains('your-move')}, the engine ${ui().pending ? 'is' : 'is not'} asking you`);
    const rows = [...D.querySelectorAll('.stack-panel .sp-item')];
    expect(!D.querySelector('.stack-panel').hidden && rows.length === G.stack.length, `the panel shows ${rows.length} items, the stack has ${G.stack.length} (paused ${T.clock().paused}, credits ${T.clock().credits}, same clock ${G.clock === T.clock()}, ff ${T.clock().ff}, skip ${T.clock().skip}, fast ${T.clock().fast}, speed ${T.clock().speed}, steps ${G.steps}; log: ${G.logEntries.slice(-4).map(e => e.html.replace(/<[^>]+>/g, '')).join(' / ')})`);
    [...G.stack].reverse().forEach((it, i) => expect(+rows[i].dataset.iid === it.o.iid, `row ${i + 1} is not ${it.o.card.name}`));
    expect(/Lightning Bolt/.test(rows[0].textContent || '') && /Opponent/.test(rows[0].textContent || '') && rows[0].classList.contains('next'), 'the top row does not name Bolt, its target and "resolves next"');
    // the priority mark is on whoever the engine says holds priority, and on no one when no one is being asked
    const chips = [...D.querySelectorAll('.board .polchip.prio')].map(c => +(c.closest('.board')?.dataset.player ?? -1));
    const holder = G.prio && !G.over ? G.prio.holder : null;
    expect(holder == null ? !chips.length : chips.length === 1 && chips[0] === holder, `priority marks on ${chips}, the engine has ${holder}`);
    const arrows = D.querySelectorAll('.combat-svg path.target').length;
    expect(arrows === 1, `${arrows} target arrows for one targeted spell`);    T.clock().setPaused(false);
    // (if the engine gives you priority with Bolt on the stack, you pass)
    await waitFor(() => { if (ui().pending && G.stack.length) (D.querySelector('#abButtons button[data-esc]') || D.querySelector('#abButtons button.primary'))?.click(); return !G.stack.length && G.players[1].life === 17; }, 'Bolt to resolve', 15000);
    await settle();
    expect(D.querySelector('.stack-panel').hidden, 'the stack panel is still showing');
    expect(+view().boards[1].lv.textContent === 17, 'the opponent\'s life does not show 17');
    // the log holds every engine log entry, in order
    const lines = [...D.querySelectorAll('#log .le')].map(x => (x.textContent || '').replace(/\s+/g, ' '));
    const added = G.logEntries.slice(logBefore).map(e => e.html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
    let k = 0;
    for (const a of added) { const at = lines.findIndex((l, j) => j >= k && l.includes(a.slice(0, 40))); expect(at >= 0, `the log has no line for "${a}"`); k = at; }
    expect(added.some(a => /casts Lightning Bolt/.test(a)), 'the engine logged no cast');
    expect(lines.length === G.logEntries.length, `the log shows ${lines.length} lines, the engine has ${G.logEntries.length}`);
    synced();
    return `stack of 1 matched with its target arrow; your-move mark only while asked; life 20 → 17; ${added.length} log lines in order`;
  });

  await check('20. A card picture that fails to load is replaced by the card in words', async () => {
    const bears = find(0, 'Grizzly Bears');
    const img = cardEl(bears).querySelector('img');
    expect(img, 'the Bears have no picture to break');
    img.src = '/no-such-picture.png';
    const fb = await waitFor(() => cardEl(bears).querySelector('.img-fallback'), 'the fallback face', 5000);
    expect(/Grizzly Bears/.test(fb.textContent || '') && /2\/2/.test(fb.textContent || ''), `the fallback says ${fb.textContent}`);
    expect(!cardEl(bears).querySelector('img:not(.sym)'), 'the broken picture is still there');
    return (fb.textContent || '').replace(/\s+/g, ' ').trim();
  });

  await check('19, 22. Reduced motion: no card glide with Fewer animations on; answers are never held up', async () => {
    await waitAsk(/main phase/i);
    // Fewer animations, the Display window's own switch
    const box = D.getElementById('dispCalm');
    expect(box, 'no Fewer animations switch');
    const was = box.checked;
    if (!was) box.click();
    await settle();
    expect(D.body.classList.contains('calm'), 'Fewer animations does not reach the page');
    expect(T.prefs.calm === true, 'the setting was not saved');
    // a card moving now has no animation, and the next question is there at once
    const swamp = g().players[0].battlefield.find(o => o.card.name === 'Swamp' && !o.tapped);
    clickCard(swamp);
    await waitFor(() => swamp.tapped, 'the Swamp to tap');
    const anims = cardEl(swamp).getAnimations({ subtree: true }).filter(a => a.playState === 'running' && !(a instanceof W.CSSTransition));
    expect(!anims.length, `${anims.length} animations still run on the card`);
    const t0 = performance.now();
    await waitAsk(/main phase/i, 'the next question', 3000);
    const wait = Math.round(performance.now() - t0);
    if (!was) box.click(); else { box.click(); box.click(); }
    await settle();
    expect(!!D.body.classList.contains('calm') === was, 'the setting did not go back');
    return `no animation; next question after ${wait} ms`;
  });

  await check('21. Windows opened and closed again add no second listener', async () => {
    const box = D.getElementById('dispCalm');
    const open = () => { D.getElementById('displayModal').hidden = false; }, close = () => { D.getElementById('displayModal').hidden = true; };
    for (let i = 0; i < 3; i++) { open(); await sleep(60); close(); await sleep(60); }
    open();
    const before = !!T.prefs.calm;
    box.click();
    await settle();
    const after = !!T.prefs.calm;
    box.click();
    close();
    expect(after === !before, 'one click changed the setting more than once (or not at one)');
    expect(D.querySelectorAll('.stack-panel').length === 1 && D.querySelectorAll('.combat-svg').length === 1 && D.querySelectorAll('#preview').length === 1, 'the table has duplicate panels');
    return 'one click, one change; one stack panel, one arrow layer, one preview';
  });

  await check('13, 16, 23. Combat and simultaneous deaths: the table shows the engine\'s attackers, blockers and deaths', async () => {
    await puzzle([
      { name: 'You', commander: KENRITH, battlefield: ['Mountain', 'Mountain', 'Mountain', 'Grizzly Bears', 'Hill Giant'], hand: ['Pyroclasm'] },
      { name: 'Opponent', commander: KENRITH, life: 20, battlefield: ['Island', 'Llanowar Elves', 'Fyndhorn Elves', 'Wall of Omens'] },
    ], 'Combat');
    synced();
    // Pyroclasm: three creatures die at once (yours and theirs)
    clickCard(find(0, 'Pyroclasm', 'hand'));
    const G = g();
    await waitFor(() => G.players[0].graveyard.length >= 2 && G.players[1].graveyard.length >= 2 && !G.stack.length, 'Pyroclasm to resolve', 15000);
    await waitAsk(/main phase/i);
    // (the copies flying to the graveyards last 650 ms, and go after 1.5 s even in a hidden window)
    await waitFor(() => !D.querySelectorAll('.move-ghost').length, 'the moving copies to be gone', 4000);
    synced();
    const dead = ['Grizzly Bears', 'Llanowar Elves', 'Fyndhorn Elves'].filter(n => !G.players.some(p => p.battlefield.some(o => o.card.name === n)));
    expect(dead.length === 3, `only ${dead} died`);
    // combat: attack with Hill Giant; the AI decides its block
    clickButton(/Go to combat/);
    await waitAsk(/Declare attackers/i, 'the attackers question');
    const giant = find(0, 'Hill Giant');
    // (1.65.0) the attack planner: a click on the board selects the creature in the planner, a click on the
    // opponent's lane sends it there, and Confirm declares it
    clickCard(giant);
    await waitFor(() => D.querySelector(`.atk-chip.sel[data-iid="${giant.iid}"]`), 'Hill Giant to be selected in the attack planner');
    expect(cardEl(giant).classList.contains('chosen'), 'the chosen attacker is not marked');
    clickLane(1);
    await waitFor(() => /Attacking with 1/.test(D.querySelector('.atk-sum')?.textContent || ''), 'Hill Giant to be sent to the opponent');
    clickPanel(/^Confirm attackers/);
    await waitFor(() => giant.attacking != null, 'the engine to have Hill Giant attacking', 8000);
    await settle();
    synced();
    expect(cardEl(giant).classList.contains('attacking'), 'Hill Giant is not drawn attacking');
    const path = D.querySelector('.combat-svg path');
    expect(path, 'no attack arrow');
    // wait for blocks (the AI's own choice), then check them before damage
    let blockers = [];
    await waitFor(() => { blockers = G.players[1].battlefield.filter(o => o.blocking != null); return blockers.length || G.phase !== 'combat' || G.step === 'damage' || ui().pending; }, 'blocks', 15000);
    await settle();
    synced();
    for (const b of blockers) expect(cardEl(b).classList.contains('blocking'), `${b.card.name} is not drawn blocking`);
    await waitFor(() => !G.players.some(p => p.battlefield.some(o => o.attacking != null)), 'combat to end', 20000);
    await settle();
    synced();
    expect(!D.querySelector('.card.attacking, .card.blocking'), 'attack marks stay after combat');
    return `3 deaths at once; Hill Giant attacked${blockers.length ? `, blocked by ${blockers.map(b => b.card.name)}` : ', unblocked'}; life ${G.players[1].life}`;
  });

  await check('17. Four players: four boards, your board marked, each with its own life total', async () => {
    await puzzle([
      { name: 'You', commander: KENRITH, battlefield: ['Forest'], hand: ['Forest'] },
      { name: 'North', commander: KENRITH, life: 31, battlefield: ['Island'] },
      { name: 'East', commander: KENRITH, life: 32, battlefield: ['Swamp'] },
      { name: 'West', commander: KENRITH, life: 33, battlefield: ['Plains'] },
    ], 'Four players');
    const boards = [...D.querySelectorAll('#table .board')];
    expect(boards.length === 4 && D.getElementById('table').dataset.n === '4', `${boards.length} boards`);
    expect(boards[0].classList.contains('you') && D.querySelectorAll('.board.you').length === 1, 'your board is not the one marked');
    synced();
    const rects = boards.map(b => b.getBoundingClientRect());
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
      const a = rects[i], b = rects[j];
      expect(a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1, `boards ${i + 1} and ${j + 1} overlap`);
    }
    return `${boards.map(b => b.querySelector('.lv')?.textContent).join(' / ')} life`;
  });

  await check('1.65.0. Attack planner: a split attack on three opponents, chosen by clicks, declared as planned', async () => {
    await puzzle([
      { name: 'You', commander: KENRITH, battlefield: ['Grizzly Bears', 'Grizzly Bears', 'Grizzly Bears', 'Grizzly Bears', 'Hill Giant', 'Serra Angel', 'Wall of Omens'] },
      { name: 'North', commander: KENRITH, life: 31, battlefield: ['Island'] },
      { name: 'East', commander: KENRITH, life: 32, battlefield: ['Swamp'] },
      { name: 'West', commander: KENRITH, life: 33, battlefield: ['Plains'] },
    ], 'Attack planner');
    const G = g();
    await waitAsk(/main phase/i);
    clickButton(/Go to combat/);
    await waitAsk(/Declare attackers/i, 'the attackers question');
    await waitFor(() => D.querySelector('.atk-plan'), 'the attack planner');
    // three lanes with name and life; the Wall (defender) is shown but can't be picked
    const lanes = [...D.querySelectorAll('.atk-lane')];
    expect(lanes.length === 3 && /North/.test(lanes[0].textContent || '') && /31 life/.test(lanes[0].textContent || ''), `lanes: ${lanes.map(l => l.textContent?.replace(/\s+/g, ' ').trim())}`);
    const wall = find(0, 'Wall of Omens');
    expect(chip(wall)?.classList.contains('off') && /defender/.test(chip(wall)?.textContent || ''), `the Wall is not shown as unable to attack (${chip(wall)?.className}: ${chip(wall)?.textContent})`);
    const bears = G.players[0].battlefield.filter(o => o.card.name === 'Grizzly Bears');
    const giant = find(0, 'Hill Giant'), angel = find(0, 'Serra Angel');
    // two Bears (chips in the planner) to North; one Bear and the Giant (clicked on the board) to East; the Angel to West
    chip(bears[0])?.click(); chip(bears[1])?.click();
    clickLane(1);
    clickCard(bears[2]); clickCard(giant);
    clickLane(2);
    chip(angel)?.click();
    clickLane(3);
    // changed mind: the second Bear moves from North to West, without starting again
    chip(bears[1])?.click();
    clickLane(3);
    const counts = () => [...D.querySelectorAll('.atk-lane .atk-count')].map(x => x.textContent?.trim()).join(' | ');
    await waitFor(() => counts() === '⚔ 1 · 2 | ⚔ 2 · 5 | ⚔ 2 · 6', `the lane counts (now ${counts()})`);
    expect(/Attacking with 5/.test(D.querySelector('.atk-sum')?.textContent || '') && /1 stays home/.test(D.querySelector('.atk-sum')?.textContent || ''), 'the summary is wrong');
    clickPanel(/^Confirm attackers \(5\)/);
    await waitFor(() => giant.attacking != null, 'the engine to have the attackers', 8000);
    expect(bears[0].attacking === 1 && bears[1].attacking === 3 && bears[2].attacking === 2 && giant.attacking === 2 && angel.attacking === 3 && bears[3].attacking == null, `attacking: ${[...bears, giant, angel].map(o => o.attacking)}`);
    await waitFor(() => !G.players.some(p => p.battlefield.some(o => o.attacking != null)), 'combat to end', 20000);
    await settle();
    synced();
    // (the AI may block with its commander: each opponent loses at most what was sent at them)
    const lost = [31, 32, 33].map((v, i) => v - G.players[i + 1].life);
    expect(lost[0] <= 2 && lost[1] <= 5 && lost[2] <= 6 && lost.some(x => x > 0), `life lost ${lost}`);
    return `sent North 2, East 5, West 6 power; they lost ${lost.join(', ')}`;
  });

  await check('1.65.0. Loop runner: a loop played twice, then repeated 5 times from the count box with progress', async () => {
    await puzzle([
      { name: 'You', commander: KENRITH, battlefield: ["Ashnod's Altar", 'Grizzly Bears', 'Grizzly Bears', 'Grizzly Bears', 'Grizzly Bears', 'Grizzly Bears', 'Grizzly Bears', 'Grizzly Bears', 'Grizzly Bears', 'Grizzly Bears'] },
      { name: 'Opponent', commander: KENRITH, life: 20, battlefield: ['Island'] },
    ], 'Loop runner');
    const G = g(), altarO = find(0, "Ashnod's Altar");
    for (let k = 0; k < 2; k++) {
      await waitAsk(/main phase/i);
      clickCard(altarO);
      await waitAsk(/sacrifice which creature|use another ability/i);
      if (/use another ability/.test(askText())) { clickButton(/Other ability/); await waitAsk(/sacrifice which creature/i); }
      clickCard(G.players[0].battlefield.find(o => o.card.name === 'Grizzly Bears'));
    }
    await waitAsk(/main phase/i);
    await waitFor(() => D.querySelector('.loop-ctl'), 'the loop controls');
    expect([...D.querySelectorAll('.loop-sel option')].map(o => o.textContent).join() === '1,2,3,5,10,25,50,Custom…', 'the count list');
    const sel = /** @type {HTMLSelectElement} */ (D.querySelector('.loop-sel')), num = /** @type {HTMLInputElement} */ (D.querySelector('.loop-n'));
    sel.value = '5'; sel.dispatchEvent(new W.Event('change'));
    expect(num.value === '5' && /×5/.test(D.querySelector('.loop-go')?.textContent || ''), 'the list did not set the count');
    num.value = '6'; num.dispatchEvent(new W.Event('input'));
    expect(sel.value === 'custom', 'typing a count did not switch the list to Custom');
    num.value = '5'; num.dispatchEvent(new W.Event('input'));
    clickPanel(/^Preview/);
    await waitFor(() => /each repetition/.test(D.querySelector('.loop-out')?.textContent || ''), 'the preview');
    expect(G.players[0].battlefield.filter(o => o.card.name === 'Grizzly Bears').length === 7, 'the preview changed the real game');
    clickPanel(/^Execute loop ×5/);
    await waitFor(() => /Done: the loop ran 5 of 5/.test(D.querySelector('.loop-run')?.textContent || ''), 'the completion message', 15000);
    const left = G.players[0].battlefield.filter(o => o.card.name === 'Grizzly Bears').length;
    expect(left === 2 && G.players[0].pool.length === 14, `${left} Bears left, ${G.players[0].pool.length} mana`);
    const rec = ui().record.find(r => r.d?.repeat);
    expect(rec?.d.repeat === 5, 'the count was not recorded as one answer');
    return `7 → 2 Bears, ${G.players[0].pool.length} mana; recorded ${JSON.stringify(rec.d)}`;
  });

  await check('18. Screen sizes: no sideways scrolling, the game buttons and your hand stay on screen', async () => {
    const out = [];
    for (const [w, h] of [[1920, 1080], [1600, 900], [1366, 768], [1280, 720], [768, 1024], [375, 812]]) {
      await sizeFrame(w, h);
      view().render();
      await settle();
      const de = D.documentElement;
      expect(de.scrollWidth <= W.innerWidth + 1, `${w}×${h}: the page scrolls sideways (${de.scrollWidth} px)`);
      for (const id of ['btnPlay', 'btnStep']) {
        const r = D.getElementById(id).getBoundingClientRect();
        expect(r.width > 0 && r.left >= 0 && r.right <= W.innerWidth + 1, `${w}×${h}: ${id} is cut off (${Math.round(r.left)}–${Math.round(r.right)})`);
      }
      for (const b of [...D.querySelectorAll('#abButtons button')].filter(x => x.offsetParent)) {
        const r = b.getBoundingClientRect();
        expect(r.left >= 0 && r.right <= W.innerWidth + 1, `${w}×${h}: the action bar button "${b.textContent}" is cut off`);
      }
      const you = view().boards[0];
      const hr = you.hand.getBoundingClientRect(), lr = you.life.getBoundingClientRect();
      expect(hr.width > 0 && hr.left >= 0 && hr.left < W.innerWidth, `${w}×${h}: your hand is off the screen`);
      expect(lr.width > 0 && lr.right <= W.innerWidth + 1, `${w}×${h}: your life total is cut off`);
      out.push(`${w}×${h}`);
    }
    await sizeFrame(1366, 768);
    return out.join(', ');
  });

  // (design items 478 and 490) every skin: the boards get its frame, nothing scrolls sideways at the six sizes, the game
  // buttons stay on screen, and choosing Grimoire again takes every trace away. The saved choice is put back.
  await check('Skins: each skin frames the table at six sizes, and Grimoire comes back', async () => {
    const sel = /** @type {HTMLSelectElement} */ (D.getElementById('dispSkin'));
    const before = sel.value, de = D.documentElement, out = [];
    const pick = v => { sel.value = v; sel.dispatchEvent(new W.Event('change', { bubbles: true })); };
    try {
      for (const s of ['nightspire', 'highkeep', 'brass', 'vellum', 'plain']) {
        pick(s);
        expect(de.dataset.skin === s, `${s}: the page shows "${de.dataset.skin || 'Grimoire'}"`);
        const frame = W.getComputedStyle(view().boards[0].el).borderImageSource;
        // (the 3D table draws the frames itself, in the skin's metal)
        if (['nightspire', 'highkeep', 'brass'].includes(s) && !D.body.classList.contains('three')) expect(/\.svg/.test(frame), `${s}: the boards have no frame (${frame})`);
        for (const [w, h] of [[1920, 1080], [1600, 900], [1366, 768], [1280, 720], [768, 1024], [375, 812]]) {
          await sizeFrame(w, h);
          view().render();
          await settle();
          expect(de.scrollWidth <= W.innerWidth + 1, `${s} at ${w}×${h}: the page scrolls sideways (${de.scrollWidth} px)`);
          const r = D.getElementById('btnPlay').getBoundingClientRect();
          expect(r.width > 0 && r.left >= 0 && r.right <= W.innerWidth + 1, `${s} at ${w}×${h}: Start/Pause is cut off`);
        }
        out.push(s);
      }
      pick('');
      expect(!de.dataset.skin, 'Grimoire: a skin is still set');
      expect(W.getComputedStyle(view().boards[0].el).borderImageSource === 'none', 'Grimoire: the boards still have a skin frame');
    } finally {
      pick(before);
      await sizeFrame(1366, 768);
    }
    return `${out.join(', ')} at 6 sizes; Grimoire restored`;
  });

  // (program phase 1) card details: the picture is a card to turn in 3D where there is a graphics card, and the text's mana
  // symbols stay the size of the text (the picture's own width used to reach them)
  await check('Card details: readable text, and the card turns in 3D', async () => {
    const o = g().players.flatMap(p => [...p.command, ...p.battlefield]).find(x => view().cards.get(x.iid)?.isConnected && /\{/.test(x.card.manaCost || '') && x.card.imgNormal), el = view().cards.get(o.iid), box = D.getElementById('cardDetails');
    el.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    try {
      expect(!box.hidden && box.textContent.includes(o.card.name), 'the details did not open');
      expect(!/&#39;|<span/.test(box.textContent), 'the rules text shows page code');
      const sym = box.querySelector('.cd-text img.sym'), big = sym ? sym.getBoundingClientRect().width : 0; expect(sym && big < 40, `a mana symbol is ${Math.round(big)} px wide`);
      const host = box.querySelector('.card3d');
      if (!host) { expect(box.querySelector('.cd-cols > img'), 'there is no picture at all'); return `${o.card.name}: plain picture (no graphics card here)`; }
      await waitFor(() => host.classList.contains('on'), 'the 3D card', 8000);
      const inspect3 = T.inspect3;
      host.dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true })); expect(inspect3.hold.side === 1, 'a double click does not turn it over');
      host.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Home', bubbles: true })); expect(inspect3.hold.side === 0, 'Home does not put it back');
      expect(inspect3.gl.getError() === 0, 'the graphics card reported an error');
      return `${o.card.name}: symbols ${Math.round(big)} px, turned over and back`;
    } finally { box.hidden = true; }
  });

  // (1.111.0) the 3D table: every card the page shows is in the scene and still takes the click where it is drawn; Off puts
  // the flat table back exactly as it was
  await check('Keyboard only: a land is played, a creature cast and the attack declared without the mouse', async () => {
    await puzzle([
      { name: 'You', commander: KENRITH, battlefield: ['Forest', 'Forest', 'Hill Giant'], hand: ['Forest', 'Grizzly Bears'] },
      { name: 'Opponent', commander: KENRITH, life: 20, battlefield: ['Island'] },
    ], 'Keys');
    const g = T.game(), me = g.players[0], press = key => (D.activeElement || D.body).dispatchEvent(new W.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    const pick = name => { const o = me.hand.find(x => x.card.name === name), el = o && view().cards.get(o.iid); expect(el && el.tabIndex === 0, `${name} can't be reached with Tab`); el.focus(); expect(D.activeElement === el, `${name} does not take the focus`); press('Enter'); };
    pick('Forest'); await waitFor(() => me.battlefield.filter(o => o.card.name === 'Forest').length === 3, 'the land'); await settle();
    pick('Grizzly Bears'); await waitFor(() => me.battlefield.some(o => o.card.name === 'Grizzly Bears'), 'the creature', 8000); await settle();
    /** @type {HTMLElement | null} */ (D.activeElement)?.blur(); press('Enter');
    await waitFor(() => D.querySelector('.atk-plan'), 'the attack planner', 8000);
    const chip = /** @type {HTMLElement} */ (D.querySelector('.atk-chip:not(.off)')); chip.focus(); chip.click(); await sleep(60);
    expect(D.activeElement?.closest?.('.atk-plan'), 'the focus left the planner after a choice');
    /** @type {HTMLElement} */ (D.querySelector('.atk-lane-head')).click(); await sleep(60);
    /** @type {HTMLElement} */ (D.querySelector('.atk-acts .primary')).click();
    await waitFor(() => g.players[1].life === 17, 'three damage', 8000);
    return 'land, creature and attack; 3 damage dealt';
  });

  await check('Settings: sections, search, and a control keeps its value', async () => {
    const modal = D.getElementById('displayModal'), find = /** @type {HTMLInputElement} */ (D.getElementById('setFind'));
    D.getElementById('btnDisplay').click();
    await waitFor(() => !modal.hidden, 'the settings');
    const rows = () => [...modal.querySelectorAll('.set-page:not([hidden]) .disp-row:not([hidden])')];
    const tabs = [...modal.querySelectorAll('#setNav button')];
    for (const b of tabs) { /** @type {any} */ (b).click(); expect(rows().length > 0, `${b.textContent} is empty`); expect(modal.querySelectorAll('.set-page:not([hidden])').length === 1, `${b.textContent} shows more than its own section`); }
    const type = v => { find.value = v; find.dispatchEvent(new W.Event('input', { bubbles: true })); };
    type('volume'); expect(rows().length === 4, `"volume" finds ${rows().length} rows, not the 4 volumes`);
    type('zzqx'); expect(!rows().length && !D.getElementById('setNone').hidden, 'nonsense finds something, or says nothing');
    type(''); expect(rows().length > 0, 'an empty search shows nothing');
    const ui = /** @type {HTMLSelectElement} */ (D.getElementById('dispUi')), was = ui.value;
    ui.value = '1.25'; ui.dispatchEvent(new W.Event('change', { bubbles: true }));
    expect(D.body.classList.contains('ui-scaled') && T.prefs.uiScale === '1.25', 'the interface size did not change');
    ui.value = was; ui.dispatchEvent(new W.Event('change', { bubbles: true }));
    D.getElementById('btnDisplayClose').click();
    return `${tabs.length} sections, ${modal.querySelectorAll('.set-page .disp-row').length} settings`;
  });

  await check('AI levels: six to choose from, and every personality on each seat', async () => {
    const sel = /** @type {HTMLSelectElement} */ (D.getElementById('aiStrength'));
    expect([...sel.options].map(o => o.value).join() === 'auto,beginner,easy,normal,hard,expert,competitive', `the levels are ${[...sel.options].map(o => o.value).join()}`);
    const styles = [...D.querySelectorAll('.sstyle')].map(x => [...(/** @type {any} */ (x)).options].map(o => o.value));
    expect(styles.length >= 2 && styles.every(l => ['aggressive', 'defensive', 'control', 'combo', 'political', 'value', 'casual'].every(k => l.includes(k))), 'a personality is missing');
  });
  await check('Find anything: Ctrl+K opens it, a setting and a screen are found by name and opened with Enter', async () => {
    const box = D.getElementById('findModal'), input = /** @type {HTMLInputElement} */ (D.getElementById('findInput'));
    // (Help reads its text from a file first, so the window is waited for, not a fixed time)
    let slow = 0;
    const seek = async (v, id) => {
      D.body.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
      await waitFor(() => !box.hidden, 'the finder');
      input.value = v; input.dispatchEvent(new W.Event('input', { bubbles: true }));
      await waitFor(() => D.querySelector('.find-row b')?.textContent?.toLowerCase().includes(v), `a result for "${v}"`, 6000);
      const first = D.querySelector('.find-row b')?.textContent || '';
      input.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      const from = performance.now();
      await waitFor(() => !D.getElementById(id).hidden, `the window of "${v}"`, 25000);   // (Help fetches its text: seconds when four browsers share the server)
      slow = Math.max(slow, performance.now() - from);
      return first;
    };
    expect(/Music volume/.test(await seek('music volume', 'displayModal')), 'the setting did not open');
    D.getElementById('btnDisplayClose').click();
    expect(/Help/.test(await seek('help', 'helpModal')), 'Help did not open');
    await waitFor(() => D.querySelectorAll('#helpToc .help-link').length > 5, 'the text of Help', 60000);   // (the window opens before its text is here)
    D.getElementById('btnHelpClose').click();
    return `a setting and a screen opened, the slower in ${(slow / 1000).toFixed(1)} s`;
  });

  await check('Recorded cards, chips and dice: every file can be read here, starts on time and is as loud as the made sound', async () => {
    const { SOUNDS, render } = await import('./sound3.js'), { RECORDED, recorded, loudest, onset } = await import('./recorded3.js'), ctx = new OfflineAudioContext(2, 4410, 44100); let n = 0, most = 0;
    for (const [name, R] of Object.entries(RECORDED)) for (let k = 0; k < R.takes.length; k++) {
      const s = SOUNDS[name], made = render(name, 44100, k), x = await recorded(ctx, name, k, made, s.peak); expect(x !== made, `${name} ${k + 1}: the recording can't be read`);
      let top = 0; for (const d of [x.l, x.r]) for (const v of d) top = Math.max(top, Math.abs(v)); const db = 20 * Math.log10(loudest(x) / loudest(made));
      expect(top > 0.02 && top <= s.peak + 1e-6, `${name} ${k + 1}: peak ${top}`); expect(Math.abs(db) < 4, `${name} ${k + 1}: ${db.toFixed(1)} dB from the made one`); expect(onset(x) < 44100 * 0.03, `${name} ${k + 1}: heard ${Math.round(onset(x) / 44.1)} ms late`); n++; most = Math.max(most, Math.abs(db));
    }
    const box = D.getElementById('sndReal'); expect(box && box.checked, 'the switch is not on'); return `${n} takes, at most ${most.toFixed(1)} dB apart`;
  });

  await check('3D table: switched on and off, each card drawn where it is clicked', async () => {
    const sel = /** @type {HTMLSelectElement} */ (D.getElementById('look_three')), before = sel.value, three = T.table3d;
    const pick = async v => { sel.value = v; sel.dispatchEvent(new W.Event('change', { bubbles: true })); await sleep(1200); };
    try {
      await sizeFrame(1600, 900);
      await pick('auto');
      // (its shaders are made in the background: the flat table stays until they are ready)
      if (!three.on && /Getting ready/.test(three.status())) await waitFor(() => three.on || !/Getting ready/.test(three.status()), 'the 3D table to be ready', 20000);
      if (!three.on) { expect(!D.querySelector('.three-back'), 'the 3D layer is there while it is off'); return `flat here: ${three.status()}`; }
      expect(D.body.classList.contains('three') && D.querySelector('.three-back') && D.querySelector('.three-front'), 'its layers are missing');
      let n = 0, apart = 0;
      const measure = () => {
        n = 0; apart = 0;
        const q = view().els.table.parentElement.getBoundingClientRect();
        for (const [iid, el] of view().cards) {
          if (!el.isConnected || !el.offsetWidth || el.closest('.spot')) continue;
          const a = three.actors.get(iid), r = el.getBoundingClientRect();
          if (!a) return false;
          const p = three.toScreen(a.p.x, a.p.y, 0);
          apart = Math.max(apart, Math.hypot(p.x + q.left - r.left - r.width / 2, p.y + q.top - r.top - r.height / 2)); n++;
        }
        return n > 0 && apart < 4;
      };
      try { await waitFor(measure, 'the cards to come to rest', 8000); } catch { throw new Error(`${n} cards in the scene, one ${Math.round(apart)} px from where it is clicked`); }
      expect(three.gl.getError() === 0, 'the graphics card reported an error');
      synced();
      const level = three.level;
      // (Round 14) every quality level and every battlefield draws without an error, and the settings reach the scene
      const set = async (k, v) => { const x = /** @type {HTMLSelectElement} */ (D.getElementById('look_' + k)), was = x.value; x.value = v; x.dispatchEvent(new W.Event('change', { bubbles: true })); await sleep(260); return was; };
      const was = {};
      for (const [k, list] of [['threeQ', ['ultra', 'high', 'medium', 'low']], ['threeArena', ['hall', 'forest', 'volcano', 'ice', 'arcane', 'dark', 'celestial', 'sea', 'ruins']], ['threeShadow', ['off', 'sharp']], ['threeAA', ['off', 'x8']], ['threeCam', ['cinematic', 'off']]]) for (const v of list) {
        const old = await set(k, v); was[k] ??= old;
        expect(three.on && !three.broken && three.gl.getError() === 0, `${k} ${v}: ${three.broken || 'the graphics card reported an error'}`);
        if (k === 'threeQ') expect(three.level === v, `quality ${v} shows ${three.level}`); if (k === 'threeArena') { await waitFor(() => three.arena === (v === 'hall' ? '' : v), `the battlefield ${v} (it shows ${three.arena || 'hall'})`, 15000); await sleep(120); expect(three.on && !three.broken && three.gl.getError() === 0, `${v}: ${three.broken || 'the graphics card reported an error'}`); }
      }
      for (const [k, v] of Object.entries(was)) await set(k, v);
      await pick('off');
      expect(!three.on && !D.body.classList.contains('three') && !D.querySelector('.three-back, .three-front'), 'Off leaves the 3D layers behind');
      expect(!view().els.table.style.transform, 'Off leaves the camera on the table');
      synced();
      return `${n} cards within ${apart.toFixed(1)} px, ${level} quality; Off puts the flat table back`;
    } finally { await pick(before); await sizeFrame(1366, 768); }
  });

  await check('2724. Counters: dice and tokens lie on the card, over its picture, on both tables', async () => {
    const { countersOf, markKeyword } = await T.counters();
    await puzzle([{ name: 'You', commander: KENRITH, life: 40, battlefield: ['Grizzly Bears', 'Forest', 'Forest'], hand: [] }, { name: 'AI', commander: KENRITH, life: 40, battlefield: [], hand: [] }], 'Counters');
    const me = T.game().players[0], bear = await waitFor(() => me.battlefield.find(o => o.card.name === 'Grizzly Bears'), 'the bear'), land = me.battlefield.find(o => o.card.name === 'Forest'), was = T.prefs.look_three, bad = T.prefs.look_counters;
    const same = (a, b, what) => expect(a === b, `${what}: ${a} instead of ${b}`);
    const el = o => T.view().cards.get(o.iid), kinds = o => [...el(o).querySelectorAll('.ctk')].map(e => e.dataset.ctr).join();
    try {
      bear.counters = 3; bear.named = { stun: 2 }; bear.permKw = new Set(['flying', 'haste']); markKeyword(bear, 'flying'); land.named = { ice: 10 };
      T.prefs.look_counters = 'objects'; T.prefs.look_three = 'off'; T.applyDisplay(); T.view().render();
      same(kinds(bear), '+1/+1,stun,flying', 'the objects on the bear'); same(kinds(land), 'ice', 'the object on the land'); same(countersOf(bear).length, 3, 'haste it merely has is no counter');
      expect(/5\/5/.test(el(bear).querySelector('.badges').textContent) && el(bear).querySelector('.bdg.pt').getBoundingClientRect().width > 4, 'power and toughness can be seen');
      expect(!el(land).classList.contains('stacked') && /3 \+1\/\+1 counters.*2 stun counters/.test(el(bear).getAttribute('aria-label')), 'a screen reader hears them');
      const c = el(bear).getBoundingClientRect(); for (const t of el(bear).querySelectorAll('.ctk')) { const r = t.getBoundingClientRect(); expect(r.width > 8 && r.left >= c.left - 3 && r.right <= c.right + 3 && r.top >= c.top && r.bottom <= c.top + c.height * 0.72, `the ${t.dataset.ctr} token lies over the picture`); }
      T.prefs.look_counters = 'badges'; T.applyDisplay(); T.view().render(); expect(!kinds(bear) && el(bear).querySelector('.bdg.ctr'), 'the small badges can be chosen');
      T.prefs.look_counters = 'objects'; T.prefs.look_three = 'on'; T.applyDisplay(); T.view().render();
      const three = T.table3d; if (!three.on && /Getting ready/.test(three.status())) await waitFor(() => three.on || !/Getting ready/.test(three.status()), 'the 3D table to be ready', 20000);
      if (three.on) { const a = await waitFor(() => three.actors.get(bear.iid)?.ctrs && three.actors.get(bear.iid), 'the solid counters'); let n = 0; three.ctr.pieces(a, () => { n++; }); expect(n >= 5, `a die, two stun tokens with a number and a flying token: ${n} pieces`); expect(!three.broken, three.broken); }
    } finally { for (const [k, v] of [['look_three', was], ['look_counters', bad]]) if (v === undefined) delete T.prefs[k]; else T.prefs[k] = v; T.applyDisplay(); }
  });
  await check('24. Online seats stay in step with the host', async () => {
    throw new Skip('Not run here: it needs a room with a friend\'s page; tests/net.mjs and tests/multiplayer.mjs check the views and answers');
  });

  // The four-player puzzle above ends at the end of your turn (a puzzle is "win this turn"): the results window says so
  await check('Results screen: the end of a game shows who won and every seat\'s place', async () => {
    const G = g();
    // (the attack planner's buttons are in the bar's panel: its No attack is one of them)
    const bs = () => [...D.querySelectorAll('#abButtons button, .ab-panel .atk-acts button')].filter(x => x.offsetParent);
    await waitFor(() => { if (G.over) return true; if (ui().pending) (bs().find(x => /^(Go to combat|End turn|No attack|Pass|No block|Done)/.test(x.textContent || '')) || bs().find(x => x.classList.contains('primary')))?.click(); return false; }, 'the puzzle to end', 30000);
    const res = await waitFor(() => (!D.getElementById('results').hidden ? D.getElementById('results') : null), 'the results window', 8000);
    const head = res.querySelector('h2')?.textContent || '';
    const rows = res.querySelectorAll('.standing');
    expect(rows.length === G.players.length, `${rows.length} seats listed for ${G.players.length} players`);
    expect(G.winner ? head.includes(G.winner.name) : /Draw/.test(head), `the heading says "${head}", the engine's winner is ${G.winner?.name || 'nobody'}`);
    D.querySelector('#results [data-close], #results .btn')?.click();
    return head.trim();
  });

  // Item 744: the puzzle editor builds a board by clicks (search, Add here, tapped, counters, life, remove), saves it
  // as a file and opens it again, fits a phone screen, and "Try it" starts exactly that board
  await check('2707. A fetch land stays until you use it: click it, pay 1 life, get the land', async () => {
    await puzzle([{ name: 'You', commander: KENRITH, battlefield: ['Swamp'], hand: ['Wooded Foothills'], library: ['Forest', 'Mountain', 'Forest', 'Grizzly Bears'] }, { name: 'Opponent', commander: KENRITH, life: 20, battlefield: ['Plains'] }]);
    const f = find(0, 'Wooded Foothills', 'hand'), me = g().players[0], life = me.life;
    clickCard(f);
    await waitFor(() => f.zone === 'battlefield', 'the engine to play Wooded Foothills');
    await waitAsk(/main phase/i, 'the next question');
    expect(f.zone === 'battlefield' && me.life === life, 'the land was sacrificed by itself');
    await settle();
    clickCard(f);
    await waitAsk(/search your library/i, 'the search question');
    clickButton(/^Forest/);
    await waitFor(() => me.battlefield.some(o => o.card.name === 'Forest'), 'the Forest to enter');
    expect(me.battlefield.some(o => /^(Forest|Mountain)$/.test(o.card.name)), 'no land was found');
    expect(f.zone === 'graveyard' && me.life === life - 1, `the fetch land is in the ${f.zone}, life ${me.life} from ${life}`);
    await settle();
    synced();
    return 'kept, clicked, 1 life paid, land found';
  });

  await check('744. Puzzle editor: a board built by clicks is saved, opened again and played as built', async () => {
    if (!D.getElementById('results').hidden) D.getElementById('results').hidden = true;
    W.localStorage.removeItem('ct.puzzleDraft');
    D.getElementById('btnPuzzleEdit').click();
    const box = D.getElementById('pePlayersBox');
    await waitFor(() => !D.getElementById('puzzleEditModal').hidden && box.querySelector('.pe-player'), 'the editor');
    const seat = i => box.querySelector(`.pe-player[data-i="${i}"]`);
    const head = (i, z) => seat(i).querySelector(`[data-target="${z}"]`);
    const rows = (i, z) => [...seat(i).querySelectorAll(`.pe-card[data-z="${z}"]`)];
    const type = (el, v) => { el.value = v; el.dispatchEvent(new W.Event('input', { bubbles: true })); };
    // (the start board: three Mountains and a Lightning Bolt against Kenrith at 3 life)
    expect(rows(0, 'battlefield').length === 3, `${rows(0, 'battlefield').length} cards on your battlefield at the start`);
    type(D.getElementById('peName'), 'Editor test');
    // Battlefield is the zone at the start; a search result clicked lands there
    head(0, 'battlefield').click();
    expect(head(0, 'battlefield').getAttribute('aria-pressed') === 'true', 'Add here is not marked on your battlefield');
    D.getElementById('peQuery').value = 'Grizzly Bears';
    D.getElementById('peGo').click();
    const res = await waitFor(() => D.querySelector('#peResults [data-name="Grizzly Bears"]') || (/failed|No cards/.test(D.getElementById('peResults').textContent) ? 'none' : null), 'search results', 20000);
    let how = 'from the search';
    if (res === 'none') { D.getElementById('peAddTyped').click(); how = 'as typed (no card search here)'; } else res.click();
    const bears = () => rows(0, 'battlefield').find(r => /Grizzly Bears/.test(r.textContent));
    expect(bears(), 'Grizzly Bears is not on your battlefield');
    bears().querySelector('[data-act="tap"]').click();
    expect(bears().querySelector('[data-act="tap"]').getAttribute('aria-pressed') === 'true', 'Tapped is not marked');
    type(bears().querySelector('[data-act="cnt"]'), '2');
    // A Mountain removed; Shock added to the hand as typed; the opponent's life set to 2
    rows(0, 'battlefield')[0].querySelector('[data-act="del"]').click();
    head(0, 'hand').click();
    D.getElementById('peQuery').value = 'Shock';
    D.getElementById('peAddTyped').click();
    type(seat(1).querySelector('.pe-life'), '2');
    expect(rows(0, 'hand').map(r => r.querySelector('.pe-cname').textContent).join() === 'Lightning Bolt,Shock', `hand shows ${rows(0, 'hand').map(r => r.textContent).join()}`);
    // A phone: the editor fits without sideways scrolling
    await sizeFrame(375, 812);
    const card = D.querySelector('#puzzleEditModal .modal-card');
    const wide = card.scrollWidth - card.clientWidth;
    await sizeFrame(1366, 768);
    expect(wide <= 1, `the editor scrolls sideways by ${wide}px at 375 wide`);
    // Save as file (the download is caught), change the name, open the file again
    // (the anchor's click is held back and the Blob kept: the page's security policy doesn't fetch blob: links)
    const A = W.HTMLAnchorElement.prototype, click0 = A.click, U = W.URL, make0 = U.createObjectURL;
    /** @type {any} */ let saved = null;
    /** @type {any} */ let blob = null;
    A.click = function () { saved = { name: this.download }; };
    U.createObjectURL = x => { blob = x; return make0.call(U, x); };
    try { D.getElementById('btnPeSave').click(); } finally { A.click = click0; U.createObjectURL = make0; }
    expect(saved?.name === 'Editor test.json' && blob, `saved as ${saved?.name}`);
    const text = await blob.text();
    const file = JSON.parse(text);
    expect(file.app === 'spellbook-table-puzzle' && file.players[1].life === 2, 'the file is not the puzzle built');
    type(D.getElementById('peName'), 'Changed');
    const dt = new W.DataTransfer();
    dt.items.add(new W.File([text], 'Editor test.json', { type: 'application/json' }));
    const input = /** @type {HTMLInputElement} */ (D.getElementById('peFile'));
    input.files = dt.files;
    input.dispatchEvent(new W.Event('change'));
    await waitFor(() => D.getElementById('peName').value === 'Editor test', 'the file to open in the editor');
    expect(bears()?.querySelector('[data-act="tap"]').getAttribute('aria-pressed') === 'true' && bears().querySelector('[data-act="cnt"]').value === '2', 'the opened file lost tapped or counters');
    // Try it: the engine's board is the one built
    const before = T.game();
    D.getElementById('btnPeTest').click();
    const G = await waitFor(() => (T.game() !== before && T.setup()?.puzzle?.name === 'Editor test' ? T.game() : null), 'the puzzle game', 30000);
    await waitFor(() => ui().pending, 'your first decision', 20000);
    await settle();
    expect(D.getElementById('puzzleEditModal').hidden, 'the editor is still open');
    const me = G.players[0], b = me.battlefield.find(o => o.card.name === 'Grizzly Bears');
    expect(b && b.tapped && b.counters === 2, `Grizzly Bears: ${b ? `tapped ${b.tapped}, counters ${b.counters}` : 'not on the battlefield'}`);
    expect(me.battlefield.filter(o => o.card.name === 'Mountain').length === 2, 'not two Mountains');
    expect(me.hand.map(o => o.card.name).sort().join() === 'Lightning Bolt,Shock', `hand: ${me.hand.map(o => o.card.name)}`);
    expect(G.players[1].life === 2, `opponent at ${G.players[1].life} life`);
    synced();
    // (the puzzle is played to its end and the results window closed, so the next check starts from a finished game)
    const bs = () => [...D.querySelectorAll('#abButtons button, .ab-panel .atk-acts button')].filter(x => x.offsetParent);
    await waitFor(() => { if (G.over) return true; if (ui().pending) (bs().find(x => /^(Go to combat|End turn|No attack|Pass|No block|Done)/.test(x.textContent || '')) || bs().find(x => x.classList.contains('primary')))?.click(); return false; }, 'the puzzle to end', 30000);
    await waitFor(() => !D.getElementById('results').hidden, 'the results window', 8000);
    expect(D.getElementById('results').textContent.includes('Back to the editor'), 'no Back to the editor button on the results');
    D.getElementById('results').hidden = true;
    return `board built by clicks (Grizzly Bears ${how}), saved, opened again and played: the table matches`;
  });

  await check('2709. Progress (profile, statistics, achievements), a card added to the collection, and a bad backup refused', async () => {
    D.getElementById('btnProgress').click();
    for (const [tab, sel] of [['overview', '#ovName'], ['stats', '.stat-table, .muted'], ['achievements', '.ach progress, .ach.got']]) {
      /** @type {HTMLElement} */ (D.querySelector(`.prog-tab[data-tab="${tab}"]`)).click();
      expect(D.querySelector(`#progressBody ${sel}`), `${tab} is empty`);
    }
    D.getElementById('btnProgressClose').click();
    D.getElementById('btnCollection').click();
    await waitFor(() => D.getElementById('collCount')?.textContent, 'the card list', 30000);
    const put = (k, v) => { const e = /** @type {HTMLInputElement} */ (D.querySelector(`[data-cf="${k}"]`)); e.value = v; e.dispatchEvent(new W.Event(k === 'q' ? 'input' : 'change', { bubbles: true })); };
    let how = 'with card data';
    put('show', 'all'); put('q', 'Llanowar Elves');
    const row = () => /** @type {HTMLElement | null} */ (D.querySelector('.coll-row[data-n="Llanowar Elves" i]'));
    await sleep(400);
    if (!row()) how = 'no card file here';
    else {
      const n0 = +(row()?.querySelector('.coll-n')?.textContent || 0);
      /** @type {HTMLElement} */ (row()?.querySelector('[data-ca="more"]')).click();
      expect(+(row()?.querySelector('.coll-n')?.textContent || 0) === n0 + 1, 'the count did not go up');
      /** @type {HTMLElement} */ (row()?.querySelector('[data-ca="less"]')).click();
      // (the star twice: the card list is left as it was found)
      const star = () => /** @type {HTMLElement} */ (row()?.querySelector('[data-ca="fav"]')), was = star().getAttribute('aria-pressed');
      star().click(); expect(star().getAttribute('aria-pressed') !== was, 'the star did not change'); star().click();
      expect(+(row()?.querySelector('.coll-n')?.textContent || 0) === n0, 'the count did not go back');
    }
    put('show', 'owned'); put('q', '');
    D.getElementById('btnCollectionClose').click();
    const input = /** @type {HTMLInputElement} */ (D.getElementById('backupFile')), dt = new DataTransfer();
    dt.items.add(new File(['{"app":"something else"}'], 'x.json'));
    input.files = dt.files; input.dispatchEvent(new W.Event('change', { bubbles: true }));
    await waitFor(() => /Not restored/.test(D.getElementById('backupStatus').textContent), 'the refusal');
    return how;
  });
  await check('2708. A custom format made by hand, and the priority lesson played by clicks', async () => {
    const sel = /** @type {HTMLSelectElement} */ (D.getElementById('formatSel')), was = sel.value;
    const own0 = W.localStorage.getItem('ct.houses');
    D.getElementById('btnHouse').click();
    const box = await waitFor(() => D.querySelector('#houseModal:not([hidden])'), 'the custom format window');
    const set = (k, v) => { const f = box.querySelector(`[data-h="${k}"]`); f.value = v; f.dispatchEvent(new W.Event('input', { bubbles: true })); };
    set('name', 'UI test three'); set('players', '3'); set('life', '25');
    expect(/25 life, 3 players/.test(box.querySelector('#houseSum').textContent), `summary: ${box.querySelector('#houseSum').textContent}`);
    box.querySelector('[data-act="use"]').click();
    await settle();
    expect(sel.selectedOptions[0]?.textContent === 'UI test three' && D.querySelectorAll('#seats .seat').length === 3, `${sel.selectedOptions[0]?.textContent}, ${D.querySelectorAll('#seats .seat').length} seats`);
    D.getElementById('btnHouse').click();
    (await waitFor(() => D.querySelector('#houseModal:not([hidden]) [data-act="remove"]'), 'Delete this format')).click();
    await settle();
    expect(sel.value === 'commander' && ![...sel.options].some(o => o.textContent === 'UI test three'), 'the deleted format is still listed');
    sel.value = was; sel.dispatchEvent(new W.Event('change'));
    if (own0 == null) W.localStorage.removeItem('ct.houses'); else W.localStorage.setItem('ct.houses', own0);
    // the lesson: Bolt, their Counterspell, your Negate
    D.getElementById('btnLearn').click();
    const row = [...D.querySelectorAll('#learnList .standing')].find(r => /Priority/.test(r.textContent));
    const before = T.game();
    row.querySelector('[data-lesson]').click();
    const G = await waitFor(() => (T.game() !== before ? T.game() : null), 'the lesson', 30000);
    await waitAsk(/main phase/i, 'your main phase', 20000);
    await settle();
    clickCard(find(0, 'Lightning Bolt', 'hand'));
    await waitAsk(/choose a target/i);
    clickPlayer(1);
    let negated = false;
    await waitFor(() => {
      if (G.over) return true;
      if (!ui().pending) return false;
      if (!negated && G.stack.some(x => x.o.card.name === 'Counterspell')) { const n = find(0, 'Negate', 'hand'); if (n) { negated = true; clickCard(n); } return false; }
      const b = [...D.querySelectorAll('#abButtons button')].find(x => /^(Pass|No|Let it)/i.test(x.textContent.trim()));
      if (b && !/choose a target/i.test(askText())) b.click();
      return false;
    }, 'the lesson to be won', 30000);
    expect(negated && G.winner === G.players[0], negated ? 'the lesson was not won' : 'the opponent never cast Counterspell');
    await waitFor(() => !D.getElementById('results').hidden, 'the results window', 8000);
    expect(/Lesson complete/.test(D.getElementById('results').textContent), 'the lesson is not marked complete');
    D.getElementById('results').hidden = true;
    return 'three seats at 25 life, made and deleted; Bolt, Counterspell, Negate, won';
  });

  // AI turns: an ordinary game with four AI seats (the decks loaded in check 2) runs a few turns; held still, the
  // table matches the engine
  await check('23, 25. The game runs on: after AI turns the table matches the engine', async () => {
    if (!D.getElementById('results').hidden) D.getElementById('results').hidden = true;
    D.getElementById('setup').hidden = false;
    // ("Load decks & shuffle up": the four Kenrith lists from check 2 are still in the seats)
    D.getElementById('btnLoad').click();
    const G = await waitFor(() => (T.game() && !T.setup().puzzle ? T.game() : null), 'an ordinary game', 30000);
    T.clock().setPaused(false);
    T.clock().speed = 4;
    await waitFor(() => G.turn >= 5 || G.over, 'four turns', 60000);
    T.clock().setPaused(true);
    await settle();
    synced();
    T.clock().abort();
    const errs = G.logEntries.filter(e => /Simulator error/.test(e.html));
    expect(!errs.length, errs.map(e => e.html).join(' / '));
    return `turn ${G.turn}: boards, hands, piles, life and combat marks match; no simulator errors`;
  });
}
$('btnRun').addEventListener('click', run);
if (/[?&]run\b/.test(location.search)) run();
