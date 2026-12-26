// Round 12, fourth study (MANAFOLD-STUDY sections W, Z, AA to AE): the page side of phones and touch, comfort
// settings, offers answered once, and the table extras during and after a game (mana you can make, the turn summary,
// who is ahead, AI seats that wave and talk and show when they think, chips with level and sigil, sleeves and playmats
// per deck, the victory screen with the card of the game, the life chart and the commander damage grid, rank-ups).
// Only looks, sounds and help: nothing here answers a question or changes a game, so replays stay exact.
import { esc, store, sleep } from './util.js';
import { setTilt, canOfferTilt, installSheets, installLongPress, installPinch, setVibrate, vibrate, wantsLandscapeHint, installBoardSwipe, narrow } from './touch14.js';
import { OFFERS, cleanOffers, quietNow, PLAIN_BRACKETS, glossify } from './help14.js';
import { cardOfTheGame, lifeSeries, lifeChartSvg, cmdDamageGrid, turnSummary, manaReady, styleWord, botLevel, AI_PACES, tableTalk } from './play14.js';
import { sigilShown, playmatById, rankUp } from './looks14.js';
import { threatFeatures, threatMult, learnedThreat } from './threat.js';

/** @type {any} */ let D = {};
const $ = id => document.getElementById(id);
const offers = () => cleanOffers(D.prefs.offers14);
function answer(k, v) { D.prefs.offers14 = { ...offers(), [k]: v }; D.save(); renderOffers(); }

// ---------- settings (items 2304, 2313, 2358, 2361, 2366, 2367, 2376, 2378 to 2381, 2386 to 2388)
const SETTINGS = [
  ['c14_tilt', 'tilt14', 'Tilt'], ['c14_vibrate', 'vibrate14', 'Vibration cues'], ['c14_glare', 'glare14', 'Reduce glare'], ['c14_letters', 'letters14', 'Mana symbols with letters'],
  ['c14_plain', 'plain14', 'Plain words for brackets'], ['c14_mana', 'manaBar14', 'Mana you can make'], ['c14_summary', 'turnSum14', 'Turn summary'], ['c14_ahead', 'ahead14', 'Who is ahead'],
  ['c14_wave', 'wave14', 'AI seats wave'], ['c14_talk', 'talk14', 'AI table talk'],
];
function applyComfort() {
  const p = D.prefs;
  document.body.classList.toggle('glare14', !!p.glare14);
  document.body.classList.toggle('letters14', !!p.letters14);
  document.body.classList.toggle('plain14', !!p.plain14);
  setVibrate(!!p.vibrate14);
  if (p.letters14) letterPips(document.body);
  if (p.plain14) plainBrackets(document.body);
}
function renderOffers() {
  const o = offers();
  const box = $('c14_offers');
  if (box) box.textContent = Object.keys(o).length ? Object.entries(o).map(([k, v]) => `${OFFERS[k]}: ${v === 'yes' ? 'yes' : 'not now'}`).join(' · ') : 'none yet';
}
/** (item 2381) a letter beside each colored mana symbol */
function letterPips(root) {
  for (const img of root.querySelectorAll('img.sym:not([data-l14])')) {
    img.setAttribute('data-l14', '1');
    const m = /\/([WUBRGC])\.svg/.exec(img.getAttribute('src') || '');
    if (!m) continue;
    const b = document.createElement('b');
    b.className = 'pipl14';
    b.textContent = m[1];
    b.setAttribute('aria-hidden', 'true');
    img.after(b);
  }
}
/** (item 2387) plain words beside bracket numbers in the bracket menus */
function plainBrackets(root) {
  for (const o of root.querySelectorAll('select option')) {
    const t = o.textContent || '';
    const m = /^(?:Bracket )?([1-5])\b/.exec(t);
    if (!m || o.dataset.p14 || !/bracket|exhibition|core|upgraded|optimized|cedh/i.test(`${t} ${o.parentElement?.id || ''} ${o.parentElement?.className || ''}`)) continue;
    o.dataset.p14 = '1';
    o.textContent = `${t} (${PLAIN_BRACKETS[+m[1]]})`;
  }
}

/**
 * Start once at page load. deps: { prefs, save, notice, getGame, getView, getSetup, showBubble, hostSay }
 */
export function startExtras14(deps) {
  D = deps;
  for (const [id, key, label] of SETTINGS) {
    const el = /** @type {HTMLInputElement | null} */ ($(id));
    if (!el) continue;
    el.checked = !!D.prefs[key];
    el.addEventListener('change', async () => {
      const before = !!D.prefs[key];
      D.prefs[key] = el.checked;
      if (key === 'tilt14') { const ok = await setTilt(el.checked); if (el.checked && !ok) { el.checked = false; D.prefs[key] = false; D.notice('This device or browser gives no tilt readings.'); } answer('tilt', el.checked ? 'yes' : 'no'); }
      D.save(); applyComfort();
      // (item 2388) the change, with a way back for a few seconds
      D.notice(`Changed: ${label} · ${el.checked ? 'on' : 'off'}`, { ms: 5000, action: { label: 'Undo', run: () => { el.checked = before; el.dispatchEvent(new Event('change')); } } });
    });
  }
  const quiet = /** @type {HTMLSelectElement | null} */ ($('c14_quiet'));
  if (quiet) {
    quiet.value = D.prefs.quiet14 ? `${D.prefs.quiet14.from}-${D.prefs.quiet14.to}` : '';
    quiet.addEventListener('change', () => { const [a, b] = quiet.value.split('-').map(Number); D.prefs.quiet14 = quiet.value ? { from: a, to: b } : null; D.save(); });
  }
  const pace = /** @type {HTMLSelectElement | null} */ ($('c14_pace'));
  if (pace) { pace.value = AI_PACES[D.prefs.aiPace14] ? D.prefs.aiPace14 : 'quick'; pace.addEventListener('change', () => { D.prefs.aiPace14 = pace.value; D.save(); }); }
  $('c14_offersReset')?.addEventListener('click', () => { D.prefs.offers14 = {}; D.save(); renderOffers(); D.notice('Each offer will be asked once more.'); });
  renderOffers();
  applyComfort();
  if (D.prefs.tilt14) setTilt(true);
  // letters and plain words follow whatever is drawn later
  let t = 0;
  new MutationObserver(() => { if (t || !(D.prefs.letters14 || D.prefs.plain14)) return; t = requestAnimationFrame(() => { t = 0; applyComfort(); }); }).observe(document.body, { childList: true, subtree: true });
  // (items 2305, 2311, 2312, 2309) phones and touch
  // (items 2309, 2310) the board strip and the hand at the bottom: touch devices only (a narrow desktop window keeps its layout)
  document.body.classList.toggle('phone14', typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
  installSheets();
  installLongPress();
  installPinch('#preview, .cd12-card-pick, .wiz-c');
  installBoardSwipe(() => (narrow() && document.body.classList.contains('phone14') ? $('table') : null), () => boardDots());
  // (item 2304) the tilt offer, once, on a touch device
  setTimeout(() => {
    if (canOfferTilt(D.prefs.offers14) && !D.uitest) offerBar('Tilt your phone to make your cards come to life?', 'Turn on', async () => { const ok = await setTilt(true); D.prefs.tilt14 = ok; D.save(); answer('tilt', 'yes'); const c = /** @type {HTMLInputElement | null} */ ($('c14_tilt')); if (c) c.checked = ok; }, () => answer('tilt', 'no'));
  }, 2500);
  // (item 2317) installing the game as an app, offered once where the browser allows it
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    if (offers().install || D.uitest) return;
    const ev = /** @type {any} */ (e);
    offerBar('Add Spellbook Table to your home screen?', 'Add', () => { ev.prompt?.(); answer('install', 'yes'); }, () => answer('install', 'no'));
  });
}
/** (item 2379) an offer bar: two buttons, the answer remembered */
function offerBar(text, yes, onYes, onNo) {
  document.querySelector('.offer14')?.remove();
  const bar = document.createElement('div');
  bar.className = 'offer14';
  bar.setAttribute('role', 'dialog');
  bar.setAttribute('aria-label', text);
  bar.innerHTML = `<span>${esc(text)}</span><button class="btn small ghost" data-o="no">Not now</button><button class="btn small primary" data-o="yes">${esc(yes)}</button>`;
  bar.addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('[data-o]'); if (!b) return; bar.remove(); (b.dataset.o === 'yes' ? onYes : onNo)(); });
  document.body.append(bar);
}
function boardDots() {
  const t = $('table');
  let d = $('boardDots14');
  if (!t || !narrow()) { if (d) d.hidden = true; return; }
  if (!d) { d = document.createElement('div'); d.id = 'boardDots14'; d.className = 'board-dots14'; d.setAttribute('aria-hidden', 'true'); document.body.append(d); }
  const n = t.querySelectorAll('.board').length, at = Math.round(t.scrollLeft / Math.max(1, t.clientWidth * 0.9));
  d.hidden = n < 2;
  d.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i === at ? 'on' : ''}"></i>`).join('');
}

// ---------- (item 2360) the emote wheel: hold J, or press and hold your avatar; six emotes, rate-limited by main.js
const EMOTES = ['👍', '😮', '😂', '🔥', '🤔', '👋'];
let wheel = /** @type {HTMLElement | null} */ (null);
function openWheel(x, y) {
  closeWheel();
  wheel = document.createElement('div');
  wheel.className = 'wheel14';
  wheel.setAttribute('role', 'menu');
  wheel.setAttribute('aria-label', 'Emotes');
  wheel.style.left = `${x}px`; wheel.style.top = `${y}px`;
  wheel.innerHTML = EMOTES.map((e, i) => `<button role="menuitem" style="--a:${i * 60}deg" data-emote="${e}" aria-label="Send ${e}">${e}</button>`).join('');
  wheel.addEventListener('click', ev => { const b = /** @type {HTMLElement} */ (ev.target).closest('[data-emote]'); if (b) { D.emote?.(b.dataset.emote); closeWheel(); } });
  document.body.append(wheel);
  /** @type {HTMLElement | null} */ (wheel.querySelector('button'))?.focus();
}
function closeWheel() { wheel?.remove(); wheel = null; }
/** (item 2374) the AI's last reason for each seat, when Explain is on */
const lastWhy = new Map();
export function installGameKeys14() {
  document.addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 'j' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(/** @type {HTMLElement} */ (e.target).tagName) || !D.getGame?.()) return;
    if (wheel) { closeWheel(); return; }
    openWheel(innerWidth / 2, innerHeight / 2);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && wheel) closeWheel(); });
  document.addEventListener('click', e => { if (wheel && !wheel.contains(/** @type {Node} */ (e.target))) closeWheel(); });
  let hold = 0;
  document.addEventListener('pointerdown', e => {
    const av = /** @type {HTMLElement | null} */ (/** @type {any} */ (e.target).closest?.('.board .avatar'));
    const g = D.getGame?.(), me = D.getSetup?.()?.human;
    if (!av || !g || me == null || me < 0 || +(av.closest('.board')?.getAttribute('data-player') ?? -1) !== me) return;
    clearTimeout(hold);
    hold = setTimeout(() => { const r = av.getBoundingClientRect(); openWheel(r.left + r.width / 2, r.top + r.height / 2); }, 500);
  });
  document.addEventListener('pointerup', () => clearTimeout(hold));
  // tapping an AI seat's line in the log: why it did that
  document.addEventListener('click', e => {
    const line = /** @type {HTMLElement | null} */ (/** @type {any} */ (e.target).closest?.('#log .le:not(.turn)'));
    const g = D.getGame?.(), setup = D.getSetup?.();
    if (!line || !g || !setup) return;
    const text = line.textContent || '';
    const p = g.players.find(q => text.startsWith(q.name) && !setup.humans.includes(q.idx) && !setup.remote.includes(q.idx));
    if (!p) return;
    if (!g.explain) { D.notice('Turn on Explain (Display) and the log says why each AI seat makes its plays.', { ms: 6000 }); return; }
    const why = lastWhy.get(p.idx);
    if (why) D.notice(why, { ms: 9000 });
  });
}
/** (item 2386) quiet now? (main.js asks before a chime or a notification) */
export const quiet14 = () => quietNow(D.prefs?.quiet14);
/** (item 2313) a buzz for your call */
export const buzz14 = () => vibrate(40);

/** (item 2376) extra wait after a step on an AI seat's turn, by the AI pace setting (timing only) */
export function paceWait(game, setup, ff) {
  if (ff || !game || !setup) return 0;
  const w = AI_PACES[D.prefs?.aiPace14]?.wait || 0;
  if (!w) return 0;
  const ai = !setup.humans?.includes(game.active) && !setup.remote?.includes(game.active);
  return ai ? w * 400 : 0;
}

// ---------- during a game (items 2343, 2347, 2358, 2361 to 2363, 2366, 2367, 2372, 2375, 2378)
/**
 * Called by main.js after a new table is drawn. ctx: { game, view, setup, level, sigil, deckLooks: (seat) => { back,
 * playmat }, isAI: (seat) => boolean, isAway: (seat) => boolean }
 */
export function onGame14(ctx) {
  const { game: g, view } = ctx;
  if (!g || !view) return;
  // (item 2315) once, on a phone held upright: sideways shows more of the table
  if (!D.uitest && wantsLandscapeHint(D.prefs.offers14)) offerBar('Turn your phone sideways to see the whole table.', 'Got it', () => answer('landscape', 'yes'), () => answer('landscape', 'no'));
  const seen = { casts: new Map(), combo: null };
  g.seen14 = seen;
  let since = { casts: [], life: {}, out: [] };
  view.boards.forEach(b => {
    const i = b.p.idx;
    // (item 2309) on a narrow screen your own board comes first in the strip
    if (ctx.setup.humans?.includes(i)) b.el.classList.add('me14');
    const looks = ctx.deckLooks?.(i) || {};
    if (looks.back) b.el.style.setProperty('--card-back', looks.back);
    const mat = playmatById(looks.playmat);
    if (mat.css && mat.css !== 'art') { b.el.style.setProperty('--mat14', mat.css); b.el.classList.add('mat14'); }
    // (items 2362, 2372, 2370, 2371) the chips by the name: your level and sigil, or ✦ with the AI's style and level
    const name = b.el.querySelector('.pname');
    if (name && !name.querySelector('.chip14')) {
      const chip = document.createElement('span');
      chip.className = 'chip14';
      if (ctx.isAI(i)) { const lv = botLevel(ctx.setup.seats[i]?.bracket, ctx.setup.seats[i]?.noise || 0, ctx.setup.strength); chip.innerHTML = `<b aria-label="AI">✦</b> ${esc(styleWord(b.p.style))} · lv ${lv}`; chip.title = `An AI pilot: plays ${styleWord(b.p.style).toLowerCase()}, level ${lv} on the players' scale`; }
      else if (ctx.setup.humans?.includes(i)) { const s = sigilShown(ctx.sigil, ctx.level); chip.innerHTML = `${s.svg ? `<img src="${s.svg}" alt="${esc(s.name)}" class="sigil14">` : ''} lv ${ctx.level}`; chip.title = `Level ${ctx.level}${s.svg ? `, ${s.name} sigil` : ''}`; }
      else chip.remove();
      if (chip.innerHTML) name.append(chip);
    }
  });
  g.on('cast', ({ o, p }) => {
    const k = `${p.idx}:${o.card?.name}`;
    seen.casts.set(k, (seen.casts.get(k) || 0) + 1);
    since.casts.push({ p: p.idx, name: o.card?.name || '' });
    // (item 2361) a wave from an AI seat at a big play
    if (D.prefs.wave14 && ctx.isAI(p.idx) && (o.card?.cmc ?? 0) >= 6 && !g.clock?.ff) bubble(view, p.idx, ['🔥', '😤', '✨'][(o.card?.cmc ?? 0) % 3]);
  });
  g.on('combo', ({ p, combo, stage }) => { if (stage === 'start' && combo) seen.combo = { pieces: combo.pieces, last: combo.last, p: p?.idx }; });
  g.on('life', ({ p, d }) => { since.life[p] = (since.life[p] || 0) + d; });
  g.on('loss', x => { const i = x?.p?.idx ?? x?.idx ?? x; if (Number.isInteger(i)) { since.out.push(i); if (D.prefs.wave14 && ctx.isAI(i) && !g.clock?.ff) bubble(view, i, '👋'); } });
  g.on('turn', p => {
    const me = ctx.setup.human;
    // (item 2366) your turn: what changed since your last one
    if (p.idx === me && me >= 0 && D.prefs.turnSum14 && !g.clock?.ff && g.turn > 2) { const t = turnSummary(since, g.players, me); if (t) D.notice(t, { ms: 9000 }); }
    if (p.idx === me) since = { casts: [], life: {}, out: [] };
    // (item 2378) a line of table talk from an AI seat starting its turn, from public facts only
    if (D.prefs.talk14 && ctx.isAI(p.idx) && !g.clock?.ff && Math.random() < 0.25) {
      const others = g.players.filter(q => q !== p && !q.lost);
      const top = aheadShares(g).sort((a, b) => b.share - a.share)[0];
      const line = tableTalk({ threat: top && top.p !== p.idx && top.share > 0.4 ? g.players[top.p].name : null, holding: p.battlefield.filter(o => o.fx?.type?.land && !o.tapped).length >= 4, life: p.life, lowest: others.sort((a, b) => a.life - b.life)[0]?.name || null });
      if (line) bubble(view, p.idx, line);
    }
  });
  // (item 2313) a buzz when you're attacked
  g.on('battle', x => { const me = ctx.setup.human; if (me >= 0 && x?.p?.idx !== me && (x?.attackers || []).some(a => a?.attacking === me)) vibrate(80); });
  g.on('log', e => { if (e?.kind === 'why' && e.p != null) lastWhy.set(e.p, String(e.html || '').replace(/<[^>]+>/g, '').trim()); });
  g.on('update', () => afterRender(ctx));
}
function bubble(view, i, text) { const b = view.boards[i]?.el; if (b) D.showBubble(b, text); }
/** (item 2358) each player's share of the table's threat, from the same public features the AI's threat read uses */
export function aheadShares(g) {
  const table = learnedThreat();
  const raw = g.players.map(q => { if (q.lost) return 0; const f = threatFeatures(g, q); return (1 + Object.values(f).reduce((a, b) => a + b, 0)) * threatMult(table, g, q); });
  const sum = raw.reduce((a, b) => a + b, 0) || 1;
  return raw.map((r, p) => ({ p, share: r / sum }));
}
let raf = 0;
function afterRender(ctx) {
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    const { game: g, view } = ctx;
    if (!view?.boards) return;
    for (const b of view.boards) {
      const i = b.p.idx;
      // (item 2363) the AI seat whose turn it is pulses gently while it plays
      b.el.classList.toggle('thinking14', !g.over && g.active === i && ctx.isAI(i));
      // (item 2375) a friend's seat the AI is playing
      const away = ctx.isAway?.(i);
      b.el.classList.toggle('ai-playing14', !!away);
      // (item 2367) the mana your untapped sources can make
      let bar = /** @type {HTMLElement | null} */ (b.el.querySelector('.manabar14'));
      if (D.prefs.manaBar14 && ctx.setup.humans?.includes(i)) {
        if (!bar) { bar = document.createElement('div'); bar.className = 'manabar14'; b.el.querySelector('.handbar')?.prepend(bar); }
        const m = manaReady(b.p);
        const html = `<span class="muted">Can make</span>${['W', 'U', 'B', 'R', 'G', 'C'].filter(c => m[c]).map(c => `<span class="mb14 mb-${c.toLowerCase()}" title="${m[c]} source${m[c] === 1 ? '' : 's'} of ${c}">${c}<b>${m[c]}</b></span>`).join('')}${m.any ? `<span class="mb14 mb-any" title="${m.any} of any color">★<b>${m.any}</b></span>` : ''}<b class="mb-total" title="Untapped mana sources">${m.total}</b>`;
        if (bar.dataset.v !== html) { bar.dataset.v = html; bar.innerHTML = html; }
      } else bar?.remove();
    }
    // (item 2358) who is ahead
    let ahead = $('ahead14');
    if (D.prefs.ahead14 && !g.over) {
      if (!ahead) { ahead = document.createElement('div'); ahead.id = 'ahead14'; ahead.className = 'ahead14'; ahead.setAttribute('role', 'img'); document.body.append(ahead); }
      const sh = aheadShares(g);
      ahead.setAttribute('aria-label', `Who is ahead: ${sh.map(x => `${g.players[x.p].name} ${Math.round(x.share * 100)}%`).join(', ')}`);
      ahead.innerHTML = sh.map(x => `<span style="--w:${(x.share * 100).toFixed(1)}%;--pc:${esc(g.players[x.p].color)}" title="${esc(g.players[x.p].name)}: ${Math.round(x.share * 100)}%"></span>`).join('');
      ahead.hidden = false;
    } else if (ahead) ahead.hidden = true;
  });
}

// ---------- after a game (items 2348, 2355 to 2357, 2359)
/**
 * The victory screen's extras as HTML. info: { game, view, setup, rank: { before, after, rankName } | null }
 */
export function resultsExtras14(info) {
  const { game: g, view } = info;
  if (!g) return '';
  const w = g.winner;
  const cmd = w?.command?.[0]?.card || w?.battlefield?.find(o => o.isCommander)?.card || null;
  const how = g.winReason || (w ? 'the last one standing' : '');
  const cotg = cardOfTheGame(g, g.seen14 || {});
  const seats = (view?.boards || []).map(b => ({ name: b.p.name, color: b.p.color, log: b.lifeLog || [] }));
  const life = seats.length ? lifeChartSvg(lifeSeries(seats), esc) : '';
  const grid = cmdDamageGrid(g);
  const up = info.rank ? rankUp(info.rank.before, info.rank.after, info.rank.rankName) : null;
  return `<div class="victory14" style="${cmd?.art ? `--art:url('${esc(cmd.art)}')` : ''}">
      ${w ? `<div class="v14-head"><small>Turn ${g.turn} · round ${g.round}</small><b>${esc(w.name)}</b><span>${esc(how)}</span></div>` : ''}
    </div>
    ${up ? `<div class="match-box rankup14">⬆ <b>${esc(info.rank.deck || 'Your deck')}</b> reached level ${up.level}${up.newRank ? ` and the <b>${esc(up.rank)}</b> rank (was ${esc(up.from)})` : ''}. See Progress → Looks for what it unlocks.</div>` : ''}
    ${cotg ? `<div class="match-box cotg14"><small class="muted">Card of the game</small> <b>${esc(cotg.name)}</b> <span class="muted">${esc(cotg.why)}</span></div>` : ''}
    <details class="match-box"><summary>Life over the game${grid.any ? ' and commander damage' : ''}</summary>${life}
      ${grid.any ? `<table class="cmdgrid14"><caption class="muted">Commander damage: rows took it, columns dealt it</caption><thead><tr><th></th>${grid.names.map(n => `<th>${esc(n)}</th>`).join('')}</tr></thead><tbody>${grid.rows.map(r => `<tr><th style="--pc:${esc(r.color)}">${esc(r.name)}</th>${r.cells.map(c => `<td class="num ${c >= 21 ? 'bad' : ''}">${c || ''}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''}</details>`;
}
export { glossify, sleep };
