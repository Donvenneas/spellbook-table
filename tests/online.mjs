// A real online game between two browsers on this PC (studio M-1, Sprint 3): the host page runs the game with seat 1
// played by a friend (a puzzle board: one turn for seat 1, in its first main phase; seat 2 is the host's AI); the friend's page (play.html on the friends' port, as a join link opens it) sees the table and
// answers. Headless Chrome with a throwaway profile, two pages, only Node (the DevTools protocol, as browsers.mjs).
// Not in CI: needs a running server (Spellbook Table.exe --no-window, start.bat or server.py) and Chrome.
//   node tests/online.mjs "C:\Program Files\Google\Chrome\Application\chrome.exe" [http://localhost:8777]
// Microsoft Edge is never launched (the project's rules).
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [exe, base = 'http://localhost:8777'] = process.argv.slice(2);
if (!exe || /msedge/i.test(exe)) { console.log('usage: node tests/online.mjs <path to chrome.exe> [http://localhost:8777]'); process.exit(2); }
const sleep = t => new Promise(r => setTimeout(r, t));
const profile = mkdtempSync(join(tmpdir(), 'ct-online-'));
const port = 9343;
const proc = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--window-size=1500,1000', 'about:blank'], { stdio: 'ignore' });

// A tiny JSON-over-WebSocket client for one page: send(method, params) → result
async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error(`can't connect to ${url}`)); });
  let id = 0;
  const waiting = new Map();
  ws.onmessage = m => { const d = JSON.parse(String(m.data)); if (d.id && waiting.has(d.id)) { const w = waiting.get(d.id); waiting.delete(d.id); d.error ? w.rej(new Error(JSON.stringify(d.error).slice(0, 300))) : w.res(d.result); } };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; waiting.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.split('\n')[0] || r.exceptionDetails.text);
    return r.result?.value;
  };
  return { send, evaluate, go: url => send('Page.navigate', { url }), close: () => ws.close() };
}
async function waitFor(page, expr, what, ms = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { const v = await page.evaluate(expr).catch(() => null); if (v) return v; await sleep(400); }
  throw new Error(`timed out waiting for ${what}`);
}

const results = [];
const check = (name, cond, detail = '') => { results.push([name, !!cond, detail]); };
const KENRITH = 'Kenrith, the Returned King';
const PUZZLE = {
  app: 'spellbook-table-puzzle', name: 'Online test', goal: 'test',
  players: [
    { name: 'Friend', commander: KENRITH, battlefield: ['Forest', 'Grizzly Bears'], hand: ['Forest', 'Llanowar Elves'] },
    { name: 'Host AI', commander: KENRITH, battlefield: ['Mountain', 'Mountain', 'Mountain'], hand: ['Shivan Dragon', 'Fireball'] },
  ],
};
let host, guest;
try {
  let targets;
  for (let i = 0; i < 50 && !targets; i++) { await sleep(300); targets = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json()).catch(() => null); }
  const version = (await fetch(`http://127.0.0.1:${port}/json/version`).then(r => r.json())).Browser;
  console.log(`${version} (headless, throwaway profile), server ${base}`);
  host = await connect(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  const second = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' }).then(r => r.json());
  guest = await connect(second.webSocketDebuggerUrl);

  // 1. The host starts a two-seat game; seat 1 is "A friend plays this seat (online)"
  await host.go(`${base}/?uitest`);
  await waitFor(host, '!!window.ctTest', 'the host page', 120000);
  await host.evaluate(`ctTest.startPuzzle(${JSON.stringify(PUZZLE)}, { seatStyles: ['remote', 'balanced'] }).then(() => true)`);
  const room = await waitFor(host, `(() => { const r = ctTest.room(); return r.code && r.port ? { port: r.port, key: r.keys[0] } : null; })()`, 'the room to open', 180000);
  check('The host opens a room for the friend\'s seat', room.port && room.key, `friends' port ${room.port}`);
  await host.evaluate('ctTest.clock().speed = 3, true');

  // 2. The friend opens the join link (as from the invite, on this PC) and takes the seat
  const link = `http://localhost:${room.port}/play.html?code=${room.key}&seat=0`;
  await guest.go(link);
  await waitFor(guest, "!!document.getElementById('btnJoin')", 'the join page');
  await guest.evaluate("document.getElementById('joinName').value = 'Friend', document.getElementById('btnJoin').click(), true");
  const ids = await host.evaluate(`(() => { const g = ctTest.game(); const f = g.players[0], h = g.players[1];
    return { forest: f.hand.find(o => o.card.name === 'Forest').iid, elves: f.hand.find(o => o.card.name === 'Llanowar Elves').iid,
      hostHand: h.hand.map(o => ({ iid: o.iid, name: o.card.name })), hostLib: h.library.slice(-5).map(o => o.card.name) }; })()`);
  await waitFor(guest, `!!document.querySelector('.card[data-iid="${ids.elves}"]')`, "the friend's own hand on their page", 60000);
  check("The friend's page shows the table and the friend's own hand", true);

  // 3. Hidden information: the host's hand and library never reach the friend's page
  const page = await guest.evaluate('document.documentElement.innerHTML');
  const leaked = [...ids.hostHand.map(c => c.name), ...ids.hostLib].filter(n => n !== 'Forest' && n !== 'Mountain' && page.includes(n));
  const leakedIids = ids.hostHand.filter(c => page.includes(`data-iid="${c.iid}"`)).map(c => c.name);
  check("The host's hand and library are not on the friend's page", !leaked.length && !leakedIids.length, leaked.concat(leakedIids).join(', '));

  // 4. The friend answers every question from their page: plays the Forest when it is offered, else the main button
  let answers = 0, played = false;
  const t0 = Date.now();
  while (Date.now() - t0 < 240000) {
    const st = await host.evaluate(`(() => { const g = ctTest.game(); return { round: g.round, turn: g.turn, over: g.over, forest: g.objects.get(${ids.forest})?.zone }; })()`);
    if (st.forest === 'battlefield') played = true;
    if (st.over) break;
    const did = await guest.evaluate(`(() => {
      if (document.getElementById('actionBar').hidden) return null;
      const land = document.querySelector('.card.pickable[data-iid="${ids.forest}"]');
      // (once: on the battlefield a click taps it for mana and the next takes the mana back, without end)
      if (land && !${played}) { land.click(); return 'land'; }
      const b = document.querySelector('#abButtons .btn.primary') || document.querySelector('#abButtons [data-b]');
      if (b) { b.click(); return 'button'; }
      return null; })()`);
    if (did) answers++;
    await sleep(500);
  }
  const end = await host.evaluate(`(() => { const g = ctTest.game(); return { turn: g.turn, over: g.over, forest: g.objects.get(${ids.forest})?.zone,
    log: g.logEntries.slice(-3).map(e => e.html.replace(/<[^>]+>/g, '').slice(0, 120)), errors: g.logEntries.filter(e => /Simulator error/.test(e.html)).map(e => e.html.replace(/<[^>]+>/g, '').slice(0, 160)) }; })()`);
  check("The friend's answers reach the host's game: the Forest clicked on the friend's page is played", end.forest === 'battlefield', `${answers} answers sent; the Forest is in ${end.forest}`);
  check("The friend's turn ends from their page and the puzzle is judged", end.over && end.log.some(l => /Puzzle failed|Lesson complete|wins/.test(l)), end.log.join(' / '));
  check('No simulator errors on the host', !end.errors.length, end.errors.join(' / '));

  // 5. The friend's page follows the host's table: the friend's lands as the engine has them
  await sleep(1500);
  const hostLands = await host.evaluate(`ctTest.game().players[0].battlefield.filter(o => o.fx.type.land).map(o => o.iid).sort((a, b) => a - b)`);
  const shown = await guest.evaluate(`JSON.stringify(${JSON.stringify(hostLands)}.filter(i => !document.querySelector('.card[data-iid="' + i + '"]')))`);
  check("The friend's page shows the friend's lands as the host's engine has them", shown === '[]', `missing on the page: ${shown}`);

  // 6. (Round 15, Phase 6) A full game with a friend whose connection is bad, a restarted server and a reloaded host page.
  // The friend's page answers by itself (the main button, or the first choice)
  await host.evaluate(`(async () => {
    const $ = i => document.getElementById(i), wait = t => new Promise(r => setTimeout(r, t));
    ctTest.room().close(); localStorage.removeItem('ct.autosave');
    location.reload();
  })()`).catch(() => {});
  await sleep(3000);
  await waitFor(host, '!!window.ctTest', 'the host page', 120000);
  await host.evaluate(`(async () => {
    const $ = i => document.getElementById(i), wait = t => new Promise(r => setTimeout(r, t));
    $('btnCedh').click(); await wait(800);
    document.querySelectorAll('.sstyle').forEach((s, i) => { s.value = i === 1 ? 'remote' : 'balanced'; s.dispatchEvent(new Event('change', { bubbles: true })); });
    $('btnLoad').click(); return true;
  })()`);
  const r2 = await waitFor(host, `(() => { const r = ctTest.room(), g = ctTest.game(); return r.code && g && !g.puzzle && r.keys[1] ? { port: r.port, key: r.keys[1] } : null; })()`, 'the second table', 180000);
  await guest.go(`http://localhost:${r2.port}/play.html?code=${r2.key}&seat=1`);
  await waitFor(guest, "!!document.getElementById('btnJoin')", 'the join page');
  const play = `(() => {
    const real = window.fetch; window.lost = { refused: 0, failed: 0, on: true };
    // a third of what the page sends is refused by the tunnel or breaks off
    window.fetch = (u, o) => { if (window.lost.on && /api.room/.test(u)) { const x = Math.random(); if (x < 0.2) { window.lost.refused++; return Promise.resolve(new Response('Bad gateway', { status: 502 })); } if (x < 0.33) { window.lost.failed++; return Promise.reject(new TypeError('network')); } } return real(u, o); };
    if (!document.getElementById('joinModal').hidden) { document.getElementById('joinName').value = 'Friend'; document.getElementById('btnJoin').click(); }
    window.sentN = 0;
    setInterval(() => { if (document.getElementById('actionBar').hidden) return; const b = document.querySelector('#abButtons .btn.primary') || document.querySelector('#abButtons [data-b]') || document.querySelector('.card.pickable'); if (b) { window.sentN++; b.click(); } }, 250);
    return true; })()`;
  await guest.evaluate(play);
  const state = `(() => { const g = ctTest.game(); return g ? { turn: g.turn, over: g.over, rec: ctTest.setup().remoteDecisions?.[1]?.length || 0, late: g.logEntries.filter(e => /took too long/.test(e.html)).length, notes: ctTest.room().history.map(e => e.text), broke: g.logEntries.filter(e => /did not play back/.test(e.html)).length } : null; })()`;
  await host.evaluate('ctTest.clock().speed = 50, true');
  const s1 = await waitFor(host, `(() => { const s = ${state}; return s && (s.rec >= 6 || s.over) ? s : null; })()`, 'six answers over a bad connection', 120000);
  const lost = await guest.evaluate('window.lost');
  check('A friend with a third of their messages lost still gives every answer', s1.rec >= 6 && !s1.late, `${s1.rec} answers, ${s1.late} timed out, ${lost.refused} refused and ${lost.failed} broken requests`);
  // the server forgets the room, as when it is restarted
  await host.evaluate("fetch('/api/room/close', { method: 'POST', body: '' }).then(() => true)");
  const s2 = await waitFor(host, `(() => { const s = ${state}; return s && s.notes.some(t => /restarted/.test(t)) && (s.rec > ${s1.rec + 2} || s.over) ? s : null; })()`, 'answers after the server was restarted', 90000);
  check('The server forgets the room: it is opened again and the same link goes on', s2.rec > s1.rec, `${s2.rec} answers; keys the same: ${await host.evaluate('ctTest.room().keys[1]') === r2.key}`);
  // the host's page is reloaded and the game resumed from the start menu
  await host.evaluate('ctTest.clock().setPaused(true), true');
  await sleep(1500);
  const before = await host.evaluate(state);
  await guest.evaluate('window.lost.on = false, true');
  await host.go(`${base}/?uitest&again`);
  await sleep(14500);
  const label = await guest.evaluate("document.getElementById('connLabel').textContent");
  await waitFor(host, "!!window.ctTest && !document.getElementById('smResume').hidden", 'the Resume button', 60000);
  check("While the host's page is away the friend's page says so", /quiet for/.test(label), label);
  await host.evaluate("document.getElementById('smResume').click(), true");
  const s3 = await waitFor(host, `(() => { const s = ${state}; return s && s.turn >= ${before.turn} && ctTest.room().code ? s : null; })()`, 'the resumed game', 120000);
  check('The host page is reloaded: the game is back at the same turn, checked against its fingerprints, with the same link', !s3.broke && await host.evaluate('ctTest.room().keys[1]') === r2.key, `turn ${before.turn} then ${s3.turn}, ${Object.keys(await host.evaluate('ctTest.setup().marks')).length} turns fingerprinted`);
  await host.evaluate('ctTest.clock().speed = 50, ctTest.clock().setPaused(false), true');
  const s4 = await waitFor(host, `(() => { const s = ${state}; return s && (s.rec > ${before.rec + 1} || s.over) ? s : null; })()`, 'answers after the reload', 90000);
  check('The friend goes on playing without touching their page', s4.rec > before.rec || s4.over, `${before.rec} answers before, ${s4.rec} now`);
  await host.evaluate("ctTest.clock().setPaused(true), document.getElementById('tlInvite').click(), document.querySelector('.net-history').open = true, true");
  await sleep(2500);
  check('The Invite window shows the connection history', (await host.evaluate("document.querySelectorAll('#netHistory16 li').length")) > 0, await host.evaluate("[...document.querySelectorAll('#netHistory16 li')].slice(0, 3).map(l => l.textContent).join(' / ')"));
} catch (e) {
  results.push(['The online game ran', false, e.message]);
} finally {
  try { await host?.evaluate('ctTest.clock().abort(), ctTest.room().close(), true'); } catch { /* page gone */ }
  try { host?.close(); guest?.close(); } catch { /* closed */ }
  proc.kill();
  await sleep(1500);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* still locked */ }
}
for (const [name, pass, detail] of results) console.log(`${pass ? 'ok  ' : 'FAIL'}  ${name}${detail ? ` (${detail})` : ''}`);
const bad = results.filter(r => !r[1]).length;
console.log(`Online game (two browsers): ${results.length} checks, ${results.length - bad} passed, ${bad} failed.`);
process.exitCode = bad ? 1 : 0;
