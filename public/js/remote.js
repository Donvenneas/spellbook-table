// The page a friend opens to play one seat of a game hosted on someone else's PC.
// It polls the host for this seat's view of the table and any question waiting for this player,
// draws the table with the same look as the host, and sends answers back.
import { esc, onlyBold, symbolize, store, installImageFallback, outShort, reactionAllowed } from './util.js';
import { after } from './timers.js';
import { countersHtml, counterSvg, sayCounter, counterIcon } from './counterkit.js';
import { startI18n } from './i18n.js';
import { startModals, askUser } from './dialogs.js';
import { renderTabletop } from './manual.js';
import { recap } from './lobby13.js';
import { SeatLink } from './seatlink.js';

/** @type {(id: string) => any} */
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
// A link carries ?code=…&seat=…; a join code ("K7Q2XF9ABM-2": the seat's own key, then the seat number,
// 0 for spectators) can be typed instead
let code = params.get('code'), seat = +params.get('seat');
if (!code && params.get('j')) [code, seat] = parseJoin(params.get('j'));
/** @returns {[string | null, number]} */
function parseJoin(s) {
  const m = String(s).toUpperCase().replace(/[\s-]/g, '').match(/^([A-Z0-9]{10})(\d)$/);
  return m ? [m[1], +m[2] - 1] : [null, NaN];
}
// (Phase 6) every call gives up after 8 seconds: on a phone that changes networks a request can hang for minutes, and the
// page would stop asking
const api = (action, opts = {}, more = '') => fetch(`/api/room/${action}?code=${encodeURIComponent(code || '')}&seat=${seat}${more}`, { ...opts, ...(AbortSignal.timeout ? { signal: AbortSignal.timeout(8000) } : {}) });

const link = new SeatLink(api);
let snap = null, question = null, answered = null, seenAt = 0, lastLog = '';
const boardHtml = new Map();
const cardData = new Map();

// ---------- theme
const prefs = store('ct.prefs') || {};
function applyTheme(t) { document.documentElement.dataset.theme = t; $('btnTheme').textContent = t === 'dark' ? '☀' : '☾'; }
// Skins (design items 482-484): the host's skin comes with the link (?skin=); the friend can choose their own,
// saved on this device. Nightspire, Highkeep and Brass Meridian follow the theme; the others are dark.
const SKINS = ['nightspire', 'highkeep', 'brass', 'vellum', 'plain'], LIGHT_SKINS = ['nightspire', 'highkeep', 'brass'];
const hostSkin = SKINS.includes(params.get('skin') || '') ? params.get('skin') : '';
function applySkin() {
  const own = store('ct.friendSkin') || '';
  const s = own === 'grimoire' ? '' : SKINS.includes(own) ? own : hostSkin;
  if (s) document.documentElement.dataset.skin = s; else delete document.documentElement.dataset.skin;
  const t = prefs.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  applyTheme(s && !LIGHT_SKINS.includes(s) ? 'dark' : t);
}
$('friendSkin').value = store('ct.friendSkin') || '';
$('friendSkin').addEventListener('change', e => { store('ct.friendSkin', e.target.value); applySkin(); });
applySkin();
// The friend page follows a language chosen on this device, else the browser's own language
startI18n(prefs.lang || (navigator.language || 'en').slice(0, 2));
$('btnTheme').addEventListener('click', () => { prefs.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; store('ct.prefs', prefs); applySkin(); });

// ---------- joining
$('joinName').value = store('ct.name') || '';
// Seat -1 is a spectator: the whole table, no hands, no decisions. Seat -2 is the streamer view (item 142): every
// hand, a minute or so late, without the chat and buttons
const watching = seat < 0, streamer = seat === -2;
if (streamer) {
  document.body.classList.add('streamer');
  store('ct.joined', `${code}/${seat}`);
}
if (watching) {
  document.querySelector('.topbar .tag').textContent = 'spectator';
  $('joinModal').querySelector('h2').textContent = 'Watch the game';
  $('joinText').textContent = 'You\'re watching someone\'s Spellbook Table. You\'ll see every board, but nobody\'s hand. You can still chat.';
  $('btnJoin').textContent = 'Watch';
}
if (!code || Number.isNaN(seat)) {
  $('joinText').textContent = 'Type the join code the host gave you (or open the link or QR code they shared).';
  $('joinCode').hidden = false;
}
$('btnJoin').addEventListener('click', async () => {
  if (!$('joinCode').hidden) {
    const [c, s] = parseJoin($('joinCode').value);
    if (!c) { $('joinText').textContent = 'That code doesn\'t look right: it\'s ten letters or numbers, a dash, and your seat number (like K7Q2XF9ABM-2).'; return; }
    // Reload with the full link so a refresh or a dropped connection rejoins the same seat
    store('ct.name', $('joinName').value.trim() || 'Friend');
    store('ct.joined', `${c}/${s}`);
    location.replace(`play.html?code=${c}&seat=${s}${hostSkin ? `&skin=${hostSkin}` : ''}`);
    return;
  }
  const name = $('joinName').value.trim() || 'Friend';
  store('ct.name', name);
  store('ct.joined', `${code}/${seat}`);
  await api('hello', { method: 'POST', body: name }).catch(() => {});
  $('joinModal').hidden = true;
});
// Reopening the same link (after a dropped connection or a closed tab) rejoins straight away
if (code && store('ct.joined') === `${code}/${seat}`) $('btnJoin').click();
$('joinName').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnJoin').click(); });

// ---------- drawing the table
const PHASES = { untap: 'Untap', upkeep: 'Upkeep', draw: 'Draw', main1: 'Main 1', combat: 'Combat', main2: 'Main 2', end: 'End' };
function cardHtml(c, extra = '') {
  cardData.set(c.iid, c);
  const cls = ['card', c.tapped && 'tapped', c.attacking && 'attacking', c.blocking && 'blocking', c.sick && 'sick', c.commander && 'commander', extra].filter(Boolean).join(' ');
  let badges = '';
  if (c.damage) badges += `<span class="bdg dmg">-${c.damage}</span>`;
  if (c.pt) badges += `<span class="bdg pt">${c.pt}</span>`;
  const face = c.faceDown ? `<div class="tkn fd"><b>Face down${c.peek ? `<br><small>${esc(c.peek)}</small>` : ''}</b></div>` : c.img ? `<img decoding="async" src="${esc(c.img)}" alt="${esc(c.name)}" draggable="false">` : `<div class="tkn" style="background-image:url('${esc(c.art)}')"><b>${esc(c.name)}</b></div>`;
  return `<div class="${cls}${c.img ? '' : ' noimg'}" data-iid="${c.iid}">${face}${c.ctrs ? `<div class="ctks">${countersHtml(c.ctrs)}</div>` : ''}<div class="badges">${badges}</div></div>`;
}
// A public zone's cards as a tooltip (a face-down card is listed without its name)
const zoneTitle = (zone, names) => (names?.length ? `${zone}: ${names.map(n => n ?? 'a face-down card').join(', ')}` : zone);
function rowHtml(cards, stack) {
  let prev = null;
  return cards.map(c => { const h = cardHtml(c, stack && prev === c.name && !c.ctrs ? 'stacked' : ''); prev = c.ctrs ? null : c.name; return h; }).join('');
}

// (Round 12, items 2106 and 2113) the table and every seat's deck as the table sees it (never the cards), and whether
// yours fits the table's bracket and table rules
function renderLobbyTable() {
  const box = $('lobbyTable');
  if (!box) return;
  const l = snap;
  const sum = x => x ? `<span class="lt-sum">${esc(x.commander || '')}${x.colors ? ` · ${symbolize([...x.colors].map(c => `{${c}}`).join(''))}` : ''} · Bracket ${x.bracket} ${esc(x.bracketName || '')} · ${x.changers} Game Changer${x.changers === 1 ? '' : 's'}${x.combos?.length ? ` · combos: ${x.combos.map(esc).join(', ')}` : ''}${x.chips?.length ? ` · ${x.chips.map(esc).join(', ')}` : ''} · power ${x.power}</span>` : '<span class="muted">no deck yet</span>';
  const fit = l.fit ? (l.fit.fits ? '<p class="lt-fit ok">✓ Your deck fits this table.</p>' : `<p class="lt-fit bad">✗ Your deck doesn't fit this table: ${l.fit.why.map(esc).join(', ')}.${l.table?.strict ? ' The host only seats decks that fit.' : ''}</p>`) : '';
  const html = `${l.table?.line ? `<p class="muted">Table: ${esc(l.table.line)}</p>` : ''}${fit}${(l.seats || []).length ? `<ul class="lt-seats">${l.seats.map(x => `<li style="--pc:${esc(x.color)}"><b>${esc(x.name)}</b> <small class="muted">${esc(x.who)}</small> ${sum(x.summary)}</li>`).join('')}</ul><p class="muted small">Opponents see each deck's bracket, Game Changer count, colors and combos by what they do, never its cards.</p>` : ''}`;
  // (Round 12, items 2249, 2250, 2255, 2256, 2257, 2260) the table as a card: name, bracket level, each seat's status
  const c = l.table?.card;
  const card = c ? `<div class="lt-card">${c.welcome ? `<p class="twelcome">“${esc(c.welcome)}”</p>` : ''}<b>${esc(c.name)}</b> <span class="muted">${esc(c.label)} · ${esc(c.taken)}${c.botLine ? ` · ${esc(c.botLine)}` : ''}</span>
    <ul class="tseats">${c.seats.map(x => `<li style="${x.color ? `--pc:${esc(x.color)}` : ''}"><span class="tav" aria-hidden="true">${esc(x.ai ? '✦' : x.initials)}${x.level ? `<i class="tlv">${x.level}</i>` : ''}</span><span><b>${esc(x.name)}</b>${x.host ? ' <span class="thost">Host</span>' : ''}<small>${esc([x.commander, x.status].filter(Boolean).join(' · '))}</small></span></li>`).join('')}</ul>
    <p>${c.mismatch ? '<span class="ttag">Mismatch OK</span>' : '<span class="ttag">Strict bracket</span>'} <span class="ttag">${esc(c.chat)}</span>${c.voice ? ` <a href="${esc(c.voice)}" target="_blank" rel="noopener noreferrer">Join the host's voice room</a>` : ''}</p></div>` : '';
  const all = card + html;
  if (box.dataset.v !== all) { box.dataset.v = all; box.innerHTML = all; }
}
// The lobby before the game: choose your deck (paste a list, or one from the host's library)
function renderLobby() {
  const l = snap;
  $('turnLabel').textContent = 'Lobby: waiting for the host to start';
  if ($('table').dataset.lobby === '1') { $('lobbyChosen').textContent = l.chosen ? `The host has your deck: ${l.chosen}.` : ''; renderLobbyTable(); return; }
  $('table').dataset.lobby = '1';
  $('table').innerHTML = `<div class="lobby">
    <h2>Choose your deck</h2>
    <p class="muted">You're in seat ${l.seat + 1} (${esc(l.name)}). Paste a decklist (any common export: Moxfield, Archidekt, MTG Arena, MTGO…) or pick one of the host's saved decks. You can change it until the game starts.</p>
    ${l.library?.length ? `<label>From the host's library <select id="lobbyLib" class="input"><option value="">—</option>${l.library.map(n => `<option>${esc(n)}</option>`).join('')}</select></label>` : ''}
    <textarea id="lobbyText" class="input" spellcheck="false" placeholder="1 Atraxa, Praetors' Voice *CMDR*&#10;1 Sol Ring&#10;…"></textarea>
    <p><button class="btn primary" id="btnLobbySend">Use this deck</button> <span id="lobbyChosen" class="muted">${l.chosen ? `The host has your deck: ${esc(l.chosen)}.` : ''}</span></p>
    <div id="lobbyTable" class="lobby-table"></div>
  </div>`;
  renderLobbyTable();
  $('btnLobbySend').addEventListener('click', async () => {
    const lib = $('lobbyLib')?.value;
    const body = lib ? `library:${lib}` : $('lobbyText').value.trim();
    if (!body) return;
    await api('deck', { method: 'POST', body }).catch(() => {});
    $('lobbyChosen').textContent = 'Sent. The host loads it when the game starts.';
  });
}

// ---------- the Tabletop (manual.js): you move your own cards; each move goes to the host, and the
// next one waits until the host's state says the last was applied
let mSeq = 0, mSending = false, mAct = null, mAt = 0;
const mQueue = [];
let lastManual = '';
function renderManual() {
  // (only when something changed: an open card menu stays open between polls)
  const key = JSON.stringify(snap);
  if (key === lastManual) return;
  lastManual = key;
  $('turnLabel').textContent = `Tabletop · turn ${snap.turn} · ${snap.players[snap.active]?.name || ''}`;
  $('table').dataset.lobby = '';
  boardHtml.clear();
  $('actionBar').hidden = true;
  renderTabletop($('table'), snap, { canAct: i => !watching && i === seat, act: a => { mQueue.push(a); pumpManual(); } });
}
async function pumpManual() {
  const acked = snap?.acks?.[seat] || 0;
  // (after a reload, carry on from what the host already applied)
  if (acked > mSeq) mSeq = acked;
  // (Phase 6) a move that got lost on the way is sent again with the same number: the host applies each number once
  const again = acked < mSeq && mAct && Date.now() - mAt > 3000;
  if (mSending || !again && (!mQueue.length || acked < mSeq)) return;
  mSending = true;
  if (!again) { mAct = mQueue.shift(); mSeq++; }
  const act = mAct;
  mAt = Date.now();
  await api('answer', { method: 'POST', body: JSON.stringify({ manual: true, seq: mSeq, act }) }).catch(() => {});
  mSending = false;
}

function render() {
  if (!snap) return;
  if (snap.lobby) return renderLobby();
  // (deals belong to rules-engine games; the tabletop has none)
  $('btnDealOpen').hidden = watching || !!snap.manual;
  if (snap.manual) { renderManual(); pumpManual(); return; }
  if ($('table').dataset.lobby === '1') { $('table').dataset.lobby = ''; $('table').innerHTML = ''; boardHtml.clear(); }
  const me = snap.players[seat];
  $('btnConcede').hidden = watching || snap.over || !me || me.lost || me.conceded;
  $('btnLeave12').hidden = watching || snap.over || !me || me.lost || me.conceded || left12;
  // (Round 12, item 2263) dropping in during a game: a short recap of what happened so far, once
  if (!recapShown && !snap.over && (snap.turn || 0) > 1) { recapShown = true; const r = recap(snap); if (r) showRecap(r); }
  $('turnLabel').textContent = snap.over ? (snap.draw ? 'The game is a draw' : snap.winners?.length > 1 ? `${snap.winners.map(i => snap.players[i].name).join(', ')} win` : snap.winner != null ? `${snap.players[snap.winner].name} wins` : 'Game over')
    : snap.turn ? `Turn ${snap.turn} · Round ${snap.round} · ${snap.players[snap.active].name} · ${PHASES[snap.phase] || ''}` : 'Shuffling up…';
  const table = $('table');
  if (table.children.length !== snap.players.length) {
    // Seen from your own seat: you at the bottom left, the next players clockwise from there
    const n = snap.players.length;
    table.dataset.n = n;
    const pos = i => (seat < 0 ? i : n > 4 ? (i - seat + n) % n : [2, 0, 1, 3][(i - seat + n) % n] ?? i);
    table.innerHTML = snap.players.map(p => `<div class="board-slot ${p.idx === seat ? 'me' : ''}" data-slot="${p.idx}" style="order:${pos(p.idx)}"></div>`).join('');
    boardHtml.clear();
  }
  for (const p of snap.players) {
    const bf = p.battlefield;
    const n = bf.filter(c => c.zone !== 'lands').length;
    const cw = n > 22 ? '44px' : n > 16 ? '50px' : n > 10 ? '58px' : '66px';
    const hand = Array.isArray(p.hand)
      ? `<span class="zlabel">${p.idx === seat ? 'Your hand' : 'Hand'}</span>${rowHtml(p.hand)}`
      : `<span class="zlabel">Hand · ${p.hand}</span>${'<span class="back"></span>'.repeat(Math.min(p.hand, 15))}`;
    const chips = (snap.priority === p.idx && !p.lost && !snap.over ? '<span class="polchip prio" title="This player has priority: they may respond, or pass">◆ Priority</span>' : '')
      + (p.conceded && !p.lost ? '<span class="polchip">🏳 Conceding</span>' : '')
      + (p.offline && !p.lost ? '<span class="polchip" title="This player\'s page has stopped checking in">⚠ Disconnected</span>' : '')
      + (p.lost ? `<span class="polchip out" title="${esc(p.lossReason || '')}">${esc(outShort(p.lossReason))}</span>` : '')
      + (p.ctrs || []).map(c => `<span class="polchip ${c.kind === 'poison' ? 'poison' : ''}" title="${esc(sayCounter(c))}">${counterIcon(c.kind)} ${esc(c.kind[0].toUpperCase() + c.kind.slice(1))} ${c.n}</span>`).join('')
      + (p.exileCtrs || []).slice(0, 5).map(x => `<span class="polchip" title="In exile: ${esc(x.ctrs.map(c => sayCounter(c)).join('; '))}">${x.ctrs.slice(0, 3).map(c => `<span class="ctk-i">${counterSvg(c.kind, c.n)}</span>`).join('')} ${esc((x.name || 'Face-down card').split(',')[0])}</span>`).join('')
      + (p.roleChip || '') + (snap.archenemy === p.idx && !p.lost ? '<span class="polchip arch">🎯 Archenemy</span>' : '')
      + p.cmdDamage.map(c => `<span class="cmdchip ${c.n >= (snap.cmdLimit || 21) - 6 ? 'hot' : ''}" style="--cc:var(--bad)">⚔ ${esc(c.name.split(',')[0])} ${c.n}/${snap.cmdLimit || 21}</span>`).join('');
    const html = `<div class="board ${snap.active === p.idx && !snap.over ? 'active' : ''} ${p.idx === seat ? 'you' : ''} ${p.waiting ? 'thinking' : ''}" data-player="${p.idx}" style="--pc:${p.color};--cw:${cw};--art:url('${esc(p.art)}')">
      <div class="bhead">
        <div class="avatar" style="background-image:url('${esc(p.art)}')"></div>
        <div class="who" title="${esc(p.deckName)}"><div class="pname">${esc(p.name)}</div>${p.bank != null ? `<span class="tclock ${p.bank < 30 ? 'low' : ''}" title="Time bank (turn clock)">⏱ ${Math.floor(p.bank / 60)}:${String(p.bank % 60).padStart(2, '0')}</span>` : ''}</div>
        <div class="mana" title="Untapped mana available">${p.mana ? `<span class="pip">⚡${p.mana}</span>` : ''}</div>
        <div class="stats"><span class="zbtn" title="Library">📚 Library <b>${p.library}</b></span><span class="zbtn" title="${esc(zoneTitle('Graveyard', p.graveyardCards))}">🪦 Graveyard <b>${p.graveyard}</b></span><span class="zbtn" title="${esc(zoneTitle('Exile', p.exileCards))}">⊘ Exile <b>${p.exile}</b></span></div>
        <div class="life ${p.life <= 10 ? 'low' : ''}"><small>LIFE</small><span class="lv">${p.life}</span></div>
      </div>
      <div class="cmdchips">${chips}</div>
      <div class="bbody">
        <div class="cmdzone"><div class="zlabel">Command</div><div class="zone-command">${rowHtml(p.command)}</div><div class="tax">${p.command.map(c => (c.tax ? `Tax +${c.tax}` : '')).filter(Boolean).join(' · ')}</div></div>
        <div class="field">
          <div class="row creatures" data-label="Creatures">${rowHtml(bf.filter(c => c.zone === 'creatures'))}</div>
          <div class="row others" data-label="Other permanents">${rowHtml(bf.filter(c => c.zone === 'others'))}</div>
          <div class="row lands" data-label="Lands">${rowHtml([...bf.filter(c => c.zone === 'lands')].sort((a, b) => a.name.localeCompare(b.name)), true)}</div>
        </div>
      </div>
      <div class="handrow">${hand}</div>
      ${p.lost ? `<div class="elim">Eliminated<small>${esc(p.lossReason)}</small></div>` : snap.over && (snap.winners || [snap.winner]).includes(p.idx) ? `<div class="elim winner">🏆 Winner<small>${esc(p.name)}</small></div>` : ''}
    </div>`;
    if (boardHtml.get(p.idx) !== html) { table.querySelector(`[data-slot="${p.idx}"]`).innerHTML = html; boardHtml.set(p.idx, html); }
  }
  // The stack, shown in the middle of the table
  const spot = snap.stack.map(s => `<div class="spot" style="--pc:${s.color}"><img decoding="async" src="${esc(s.img)}" alt="${esc(s.name)}"><div class="cap">${s.ability ? `${esc(s.name)}: ${esc(s.label.slice(0, 48))}` : `${esc(s.who)} casts ${esc(s.name)}`}</div></div>`).join('');
  if ($('spotlight').dataset.v !== spot) { $('spotlight').innerHTML = spot; $('spotlight').dataset.v = spot; }
  // Log
  const logKey = snap.log.map(e => e.text).join('\n');
  if (logKey !== lastLog) {
    lastLog = logKey;
    $('log').innerHTML = snap.log.map(e => `<div class="le ${e.kind}" ${e.color ? `style="--pc:${e.color}"` : ''}>${esc(e.text)}</div>`).join('');
    $('log').scrollTop = $('log').scrollHeight;
  }
  renderQuestion();
  // The host nudged you: a flash and a short beep
  if (lastNudges != null && (snap.nudges || 0) > lastNudges) nudged();
  lastNudges = snap.nudges || 0;
  // Speech bubbles for new chat messages
  const chat = snap.chat || [];
  const newest = chat.length ? chat[chat.length - 1].id : 0;
  if (lastBubble == null) lastBubble = newest;
  for (const m of chat) if (m.id > lastBubble && m.seat >= 0) bubble(document.querySelector(`.board[data-player="${m.seat}"]`), m.text);
  lastBubble = Math.max(lastBubble, newest);
}
let lastBubble = null;
let lastNudges = null;
let nudgeNote = false;
function nudged() {
  // (the note stays in the action bar until you answer)
  nudgeNote = true;
  renderQuestion();
  document.body.classList.add('nudged');
  setTimeout(() => document.body.classList.remove('nudged'), 1600);
  bubble(document.querySelector(`.board[data-player="${seat}"]`), '⏰ The host nudged you: it\'s your decision');
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), gn = ac.createGain();
    o.frequency.value = 880; gn.gain.value = 0.08;
    o.connect(gn).connect(ac.destination);
    o.start(); o.stop(ac.currentTime + 0.25);
  } catch { /* no sound available */ }
}
function bubble(board, text) {
  if (!board) return;
  const r = board.getBoundingClientRect();
  const b = document.createElement('div');
  b.className = 'say-bubble';
  b.textContent = text;
  Object.assign(b.style, { left: `${r.left + r.width / 2}px`, top: `${r.top + 8}px` });
  document.body.append(b);
  setTimeout(() => b.remove(), 3700);
}

// ---------- asking the host to undo your last decision
if (watching) $('btnAskUndo').hidden = true;
$('btnAskUndo').addEventListener('click', async () => {
  await api('undo', { method: 'POST', body: '' }).catch(() => {});
  $('btnAskUndo').textContent = 'Asked the host…';
  $('btnAskUndo').disabled = true;
});
function undoReply(r) {
  if (!r) return;
  $('btnAskUndo').disabled = false;
  $('btnAskUndo').textContent = r === 'allowed' ? 'Undone ✓ (ask again?)' : 'The host said no';
  setTimeout(() => { $('btnAskUndo').textContent = 'Undo my last decision'; }, 4000);
}

// ---------- (Round 12, item 2261) leaving the table: the AI keeps playing your seat; not conceding
let left12 = false, recapShown = false;
$('btnLeave12').addEventListener('click', async () => {
  if (!(await askUser('The AI plays your seat for the rest of the game. You can still watch from this page.', { title: 'Leave the table?', confirm: 'Leave' }))) return;
  await sendChat('/leave');
  left12 = true;
  $('btnLeave12').hidden = true;
});
function showRecap(r) {
  const box = document.createElement('div');
  box.className = 'recap12';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'The game so far');
  box.innerHTML = `<b>The game so far · ${esc(r.title)}</b><ul>${r.life.map(p => `<li style="--pc:${esc(p.color || '')}"${p.lost ? ' class="out"' : ''}><span>${esc(p.name)}</span><b>${p.lost ? 'out' : p.life}</b></li>`).join('')}</ul>
    ${r.lines.length ? `<p class="muted">Lately:</p><ol>${r.lines.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}<button class="btn small primary">Got it</button>`;
  box.querySelector('button').addEventListener('click', () => box.remove());
  document.body.append(box);
  setTimeout(() => box.remove(), 30000);
}
// ---------- conceding (104.3a): the host's game takes your seat out at your next decision
$('btnConcede').addEventListener('click', async () => {
  const a = await askUser('Concede: you lose this game and the others play on. Leave the table: the AI keeps playing your seat and you can watch.', { title: 'Concede or leave?', confirm: 'Concede', danger: true, also: 'Leave the table' });
  if (a === 'also') { await sendChat('/leave'); left12 = true; $('btnLeave12').hidden = true; return; }
  if (!a) return;
  await sendChat('/concede');
  $('btnConcede').hidden = true;
});

// ---------- chat
async function sendChat(text) {
  text = text.trim().slice(0, 200);
  if (!text) return;
  // (one message a second is let through: a second one, such as Concede right after a hello, is tried again)
  for (let i = 0; i < 4; i++) {
    const r = await api('chat', { method: 'POST', body: `${store('ct.name') || (watching ? 'Spectator' : 'Friend')}\n${text}` }).catch(() => null);
    if (r?.ok || r?.status === 403) return;
    await new Promise(res => setTimeout(res, 1200));
  }
  banner14(`Your message didn't get through: "${text.slice(0, 60)}"`, true);
}
$('chatInput').addEventListener('keydown', e => { if (e.key === 'Enter') { sendChat(e.target.value); e.target.value = ''; } });
$('chatBox').addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b && reactionAllowed()) sendChat(b.dataset.say); });
// Table talk: offer another player a deal (the host puts it to them at the start of the next turn)
if (watching) $('btnDealOpen').hidden = true;
$('btnDealOpen').addEventListener('click', () => {
  if (!snap?.players) return;
  $('dealTo').innerHTML = snap.players.filter(p => p.idx !== seat && !p.lost).map(p => `<option value="${p.idx}">${esc(p.name)}</option>`).join('');
  $('dealForm').hidden = !$('dealForm').hidden;
});
$('btnDealSend').addEventListener('click', () => {
  sendChat(`/deal ${$('dealTo').value} ${$('dealKind').value} ${$('dealRounds')?.value ?? 2}`);
  $('dealForm').hidden = true;
});

// ---------- your decisions
// Sideboarding between best-of-three games (item 135): two lists, click a card to move one copy across
let sbDraft = null;
function renderSideboard() {
  const sb = question.sideboard;
  if (!sbDraft || sbDraft.id !== question.id) sbDraft = { id: question.id, main: sb.main.map(x => [...x]), side: sb.side.map(x => [...x]) };
  const count = rows => rows.reduce((a, [, n]) => a + n, 0);
  const col = (rows, from) => rows.filter(([, n]) => n > 0).map(([name, n]) => `<button class="btn small sb-card" data-from="${from}" data-name="${esc(name)}">${n} ${esc(name)}</button>`).join('');
  const short = count(sbDraft.main) < sb.min;
  $('abText').innerHTML = `<b>Sideboard</b> for the next game: click a card to move one copy across. Deck ${count(sbDraft.main)}${short ? ` (at least ${sb.min})` : ''} · sideboard ${count(sbDraft.side)}
    <div class="sb-cols"><div><b>Deck</b><div>${col(sbDraft.main, 'main')}</div></div><div><b>Sideboard</b><div>${col(sbDraft.side, 'side')}</div></div></div>`;
  const btns = `<button class="btn primary" data-sb="play" ${short ? 'disabled' : ''}>Play these</button><button class="btn" data-sb="keep">Keep my deck</button>`;
  $('abButtons').innerHTML = btns; $('abButtons').dataset.v = '';
  $('actionBar').hidden = false;
}
document.addEventListener('click', e => {
  const tg = /** @type {any} */ (e.target);
  const c = tg.closest?.('.sb-card');
  if (c && sbDraft) {
    const from = c.dataset.from === 'main' ? sbDraft.main : sbDraft.side, to = c.dataset.from === 'main' ? sbDraft.side : sbDraft.main;
    const row = from.find(([n]) => n === c.dataset.name);
    if (row && row[1] > 0) { row[1]--; const t = to.find(([n]) => n === c.dataset.name); if (t) t[1]++; else to.push([c.dataset.name, 1]); }
    renderSideboard();
    return;
  }
  const b = tg.closest?.('[data-sb]');
  if (b && sbDraft && question?.sideboard) answer(b.dataset.sb === 'play' ? { button: 0, sideboard: { main: sbDraft.main.filter(([, n]) => n > 0), side: sbDraft.side.filter(([, n]) => n > 0) } } : { button: 1 });
});
// Drafting with friends (item 136): the pack in front of you; click a card to pick it
let draftShown = null;
function renderDraftPick() {
  const d = question.draft;
  draftShown = question.id;
  $('abText').innerHTML = `${onlyBold(question.text)} <span class="muted">(${d.picks.length} picked so far)</span>
    <div class="lim-grid draft-pack">${d.pack.map(c => `<div class="lim-card" data-pick="${esc(c.name)}" title="${esc(c.name)}">${c.img ? `<img decoding="async" src="${esc(c.img)}" alt="${esc(c.name)}" loading="lazy">` : ''}<span class="lim-name">${esc(c.name)}</span></div>`).join('')}</div>
    ${d.picks.length ? `<p class="muted">Your picks: ${d.picks.map(esc).join(', ')}</p>` : ''}`;
  $('abButtons').innerHTML = ''; $('abButtons').dataset.v = '';
  $('actionBar').hidden = false;
}
document.addEventListener('click', e => {
  const c = /** @type {any} */ (e.target).closest?.('[data-pick]');
  if (c && question?.draft && question.id !== answered) answer({ draftPick: c.dataset.pick });
});
function renderQuestion() {
  document.title = question && question.id !== answered && !watching ? '● Your call · Spellbook Table' : baseTitle14;
  document.querySelectorAll('.pickable').forEach(e => e.classList.remove('pickable'));
  if (!question || question.id === answered) { $('actionBar').hidden = true; return; }
  if (question.sideboard) { if (sbDraft?.id !== question.id) renderSideboard(); return; }
  if (question.draft) { if (draftShown !== question.id) renderDraftPick(); return; }
  if (seenAt === 0) seenAt = Date.now();
  // The host sends bold text only; anything else is stripped
  // (item 2101) the host's opening-hand read comes as one plain line (its data-plain); the fan of pictures is left out
  const raw = String(question.text);
  const read = raw.indexOf('<div class="hr-fan"') >= 0 ? raw.indexOf('<div class="hr-fan"') : raw.indexOf('<div class="hand-read');
  const plain = read >= 0 ? (raw.match(/data-plain="([^"]*)"/)?.[1] || '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') : '';
  const text = onlyBold(read >= 0 ? raw.slice(0, read) : raw) + (plain ? ` <span class="muted">${esc(plain)}</span>` : '');
  // (item 2127) the keep question says what happens when time runs out
  const keepQ = /Opening hand/.test(raw);
  const left = Math.max(0, Math.round(question.timeout - (Date.now() - seenAt) / 1000));
  $('abText').innerHTML = `${nudgeNote ? '<b class="nudge-note">⏰ The host nudged you.</b> ' : ''}${text} <span class="muted">(${question.bank ? `time bank ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : keepQ ? `keeps this hand in ${left}s` : `${left}s`})</span>`;
  const btns = question.buttons.map((b, i) => `<button class="btn ${b.primary ? 'primary' : ''}" data-b="${i}">${esc(b.label)}</button>`).join('');
  if ($('abButtons').dataset.v !== btns) { $('abButtons').innerHTML = btns; $('abButtons').dataset.v = btns; }
  for (const iid of question.objs) document.querySelectorAll(`.card[data-iid="${iid}"]`).forEach(e => e.classList.add('pickable'));
  for (const pl of question.players) document.querySelector(`.board[data-player="${pl}"]`)?.classList.add('pickable');
  $('actionBar').hidden = false;
}
async function answer(a) {
  if (!question) return;
  const id = question.id;
  answered = id;
  seenAt = 0;
  nudgeNote = false;
  $('actionBar').hidden = true;
  document.querySelectorAll('.pickable').forEach(e => e.classList.remove('pickable'));
  await link.answer(id, a);
}
$('abButtons').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) answer({ button: +b.dataset.b }); });
document.addEventListener('click', e => {
  if (!question || question.id === answered) return;
  const card = e.target.closest('.card.pickable[data-iid]');
  if (card) return answer({ obj: +card.dataset.iid });
  const board = e.target.closest('.board.pickable[data-player]');
  if (board && !e.target.closest('.card')) answer({ player: +board.dataset.player });
});
document.addEventListener('keydown', e => {
  if ($('actionBar').hidden || e.target.matches?.('input')) return;
  const btns = [...$('abButtons').children];
  let b = null;
  if (e.key === ' ' || e.key === 'Enter') b = btns.find(x => x.classList.contains('primary')) || btns[0];
  else if (/^[1-9]$/.test(e.key)) b = btns[+e.key - 1];
  if (b) { e.preventDefault(); b.click(); }
});

// ---------- card preview on hover
const pv = $('preview');
document.addEventListener('mouseover', e => {
  const t = e.target.closest('[data-iid]');
  const c = t && cardData.get(+t.dataset.iid);
  if (!c) { pv.hidden = true; return; }
  pv.innerHTML = `<div class="imgs">${c.img ? `<img decoding="async" class="big" src="${esc(c.img)}" alt="">` : ''}</div>
    <div class="ptext"><h3><span>${esc(c.name)}</span><span>${symbolize(c.cost || '')}</span></h3><div class="ptype">${esc(c.type || '')}${c.pt ? ` · ${esc(c.pt)}` : ''}</div><div class="oracle">${symbolize(c.text || '')}</div></div>`;
  pv.hidden = false;
  const r = pv.getBoundingClientRect();
  let x = e.clientX + 18;
  if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 18;
  pv.style.left = `${Math.max(8, x)}px`;
  pv.style.top = `${Math.max(8, Math.min(e.clientY - r.height / 2, innerHeight - r.height - 8))}px`;
});

// (1.55.0) a card picture that fails to load shows the card's face in words
installImageFallback(host => { const c = host && cardData.get(+(host.dataset.iid || 0)); return c ? { name: c.name, manaCost: c.cost, typeLine: c.type, pt: c.pt, colors: [] } : null; });

// ---------- (Round 12, fourth study) tab title, reconnecting banner, version notice, problem report, drop-in chips
const baseTitle14 = document.title;
let lostAt14 = 0, verSaid14 = false, myVer14 = '';
fetch('data/whatsnew.json', { cache: 'no-store' }).then(r => r.json()).then(j => { myVer14 = String(j.version || ''); }).catch(() => {});
function banner14(text, close = false) {
  const b = document.createElement('div');
  b.className = 'banner14';
  b.setAttribute('role', 'status');
  b.innerHTML = `<span>${esc(text)}</span>${close ? '<button class="btn tiny ghost">OK</button>' : ''}`;
  b.querySelector('button')?.addEventListener('click', () => b.remove());
  document.body.append(b);
  return b;
}
let reconnEl = /** @type {HTMLElement | null} */ (null), reconnTimer = 0;
function reconn14(on) {
  if (!on) { reconnEl?.remove(); reconnEl = null; clearInterval(reconnTimer); return; }
  if (reconnEl) return;
  reconnEl = banner14('Reconnecting… your seat is kept.');
  reconnTimer = setInterval(() => { if (reconnEl) /** @type {HTMLElement} */ (reconnEl.firstElementChild).textContent = `Reconnecting… ${Math.round((Date.now() - lostAt14) / 1000)} s. Your seat is kept: the AI plays it meanwhile.`; }, 1000);
}
// (item 2403) a problem report from this page, saved here for the host (nothing is sent)
{
  const b = document.createElement('button');
  b.className = 'btn tiny ghost report14';
  b.textContent = 'Save a problem report';
  b.title = 'Saves a file about this page (your browser, screen and the last things the table showed) to give the host. Nothing is sent.';
  b.addEventListener('click', () => {
    const report = { kind: 'Spellbook Table friend page report', version: myVer14, at: new Date().toISOString(), seat, watching, screen: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio }, agent: navigator.userAgent, connection: $('connLabel').textContent, turn: snap?.turn ?? null, players: (snap?.players || []).map(p => ({ name: p.name, life: p.life, lost: !!p.lost })), log: (snap?.log || []).slice(-30).map(e => e.text) };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(report, null, 1)], { type: 'application/json' }));
    a.download = 'spellbook-table-friend-report.json';
    document.body.append(a); a.click(); a.remove();
  });
  $('connLabel').after(b);
}
// (item 2364) watching: AI seats show Drop in; tapping asks the host
document.addEventListener('click', e => {
  const b = /** @type {HTMLElement} */ (e.target).closest?.('[data-dropin14]');
  if (!b) return;
  sendChat(`/dropin ${b.dataset.dropin14}`);
  b.textContent = 'Asked the host…'; b.setAttribute('disabled', '');
});
function dropChips14() {
  if (!watching || streamer || !snap?.ai14) return;
  for (const i of snap.ai14) {
    const slot = document.querySelector(`[data-slot="${i}"]`);
    if (slot && !slot.querySelector('[data-dropin14]')) slot.insertAdjacentHTML('afterbegin', `<button class="btn tiny dropin14" data-dropin14="${i}" title="Ask the host to let you play this AI seat">✦ Drop in</button>`);
  }
}
// ---------- polling the host
/** @type {(() => void) | null} */ let pollTimer = null;
let polling = false;
async function poll() {
  polling = true;
  const got = await link.poll();
  polling = false;
  if (got.ok) {
    // The host's own page looks in every second or two. When it has gone quiet, nothing on this page can move
    const quiet = link.host > 12;
    $('connLabel').textContent = quiet ? `● connected, but the host's page has been quiet for ${link.host} s (closed or minimised?)` : '● connected';
    $('connLabel').style.color = quiet ? 'var(--warn)' : 'var(--good)';
    if (got.back && !watching && $('joinModal').hidden) api('hello', { method: 'POST', body: store('ct.name') || 'Friend' }).catch(() => {});
    reconn14(false);
    if (link.state?.ver14 && myVer14 && link.state.ver14 !== myVer14 && !verSaid14) { verSaid14 = true; banner14(`The host is on version ${link.state.ver14}; this page is ${myVer14}. Reload it between games.`, true); }
    snap = link.state;
    undoReply(got.undoReply);
    if (!link.question || link.question.id !== question?.id) seenAt = 0;
    question = link.question;
    // (a slip while drawing must not stop the page asking)
    try { render(); dropChips14(); } catch (e) { console.error(e); }
  } else {
    $('connLabel').textContent = `● ${got.error}, retrying…`;
    $('connLabel').style.color = 'var(--bad)';
    lostAt14 = link.lostAt;
    if (Date.now() - lostAt14 > 2500) reconn14(true);
  }
  pollTimer = after(link.wait, poll);
}
// Coming back to the page, or back online, asks at once
const pollNow = () => { if (document.hidden || polling) return; link.fails = 0; pollTimer?.(); poll(); };
document.addEventListener('visibilitychange', pollNow);
addEventListener('online', pollNow);
poll();
setInterval(() => { if (question && question.id !== answered) renderQuestion(); }, 1000);

startModals();
