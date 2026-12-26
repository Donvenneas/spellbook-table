// Hostile names (Phase 10): puts HTML into every name the game takes from outside (players, decks, tags, folders, saved
// records, a friend's answers) and opens every screen, a game, its log, zones and results, looking for a name that became a
// page element. The content security policy would stop its script; this test makes sure there is nothing to stop.
//   node tests/inject.mjs "<path to chrome.exe>"     (not in CI: it needs a running server; the browser profile is thrown away)
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const exe = process.argv[2], base = 'http://localhost:8777';
if (!exe || !/chrome(\.exe)?$/i.test(exe)) { console.log('usage: node tests/inject.mjs <path to chrome>'); process.exit(2); }
const nap = t => new Promise(r => setTimeout(r, t)), profile = mkdtempSync(join(tmpdir(), 'ct-inject-')), port = 9377;
const proc = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--window-size=1500,900', 'about:blank'], { stdio: 'ignore' });
let bad = 0, seen = 0, shown = 0;
try {
  let tabs = null;
  for (let i = 0; i < 60 && !tabs; i++) { await nap(250); tabs = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json()).catch(() => null); }
  const ws = new WebSocket(tabs.find(x => x.type === 'page').webSocketDebuggerUrl);
  await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
  let id = 0; const wait = new Map(), errors = [];
  ws.onmessage = m => { const d = JSON.parse(String(m.data)); if (d.id) { wait.get(d.id)?.(d.result || d); wait.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description?.split('\n')[0] || 'error'); };
  const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async code => { const r = await send('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'page error'); return r.result?.value; };
  await send('Runtime.enable'); await send('Page.enable');
  // (the deck library is replaced by a made-up one: the real folder is never read or written)
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.EVIL = '<b class="pwn">x</b><img src="/pwn.png" class="pwn" onerror="window.PWN=1">"\\'><i class=pwn>'; { const f = window.fetch; window.fetch = (u, o) => String(u).startsWith('/api/library') ? Promise.resolve(new Response(JSON.stringify([{ name: EVIL, text: 'About\\nName ' + EVIL + '\\nFolder ' + EVIL + '\\nTags ' + EVIL + '\\nNotes ' + EVIL + '\\n\\nCommander\\n1 ' + EVIL + '\\n\\nDeck\\n99 Forest', modified: '2026-01-01T00:00:00Z' }]))) : f(u, o); }` });
  const open = async () => { await send('Page.navigate', { url: `${base}/?uitest` }); await nap(4500); };
  await open();
  await ev(`const { store } = await import('/js/util.js'), E = EVIL, now = Date.now();
    const seat = (you, won) => ({ name: E, deck: E, cmd: E, art: E, you, won, place: won ? 1 : 2, spells: 1, dealt: 1, life: 1, lost: E, colors: 'G', cards: [E], style: E });
    store('ct.history', [{ at: now, id: 'x', rounds: 3, reason: E, winner: 0, format: E, level: E, seats: [seat(true, true), seat(false, false)] }]);
    store('ct.learn', { [E]: { games: 3, wins: 1, cards: { [E]: [3, 1] }, at: now, styles: { [E]: [3, 1] } } });
    store('ct.rivals', { [E]: { name: E, games: 2, wins: 1, w: 1, l: 1, at: now } });
    store('ct.collection', { at: now, cards: { [E.toLowerCase()]: 2 } }); store('ct.cardMarks', { [E.toLowerCase()]: { fav: true, tags: [E] } });
    store('ct.savedDecks', [{ name: E, text: '1 Forest', from: E, at: now }]); store('ct.name', E);
    store('ct.cubes', [{ name: E, text: '1 Forest', cards: ['Forest'], at: now }]); store('ct.tables', [{ url: 'http://localhost/play.html#' + E, name: E, code: E, seat: 1, at: now }]);
    store('ct.people', { [E]: { games: 5, turns: 9, held: 3, used: 1, counters: 1, faced: 2, blocks: 1, chumps: 0, at: now } });
    store('ct.libVersions', { [E]: [{ at: now, text: '1 Forest' }] });
    const p = store('ct.prefs') || {}; Object.assign(p, { myName: E, tableName: E, tableWelcome14: E, sigil14: E, welcomed: true, toured: true }); store('ct.prefs', p);
    store('ct.seats', [0, 1, 2, 3].map(() => ({ name: E, source: '1 Forest', style: 'balanced', bracket: 3 }))); await new Promise(r => setTimeout(r, 500));`);
  await open();
  const look = async (/** @type {string} */ where) => {
    seen++;
    const n = await ev(`return { shown: /class="?pwn/.test(document.body.innerText), el: [...document.querySelectorAll('.pwn, img[src="/pwn.png"], img[src$="pwn.png"]')].slice(0, 3).map(e => (e.parentElement?.id || e.parentElement?.className || '?') + ' < ' + (e.closest('[id]')?.id || '?')), ran: !!window.PWN, attr: [...document.querySelectorAll('[onerror]')].length }`);
    if (n.shown) shown++;
    if (n.el.length || n.ran || n.attr) { bad++; console.log(`FAIL  ${where}: ${JSON.stringify(n)}`); await ev(`document.querySelectorAll('.pwn').forEach(e => e.remove())`); } else console.log(`ok    ${where}${n.shown ? ' (name shown as text)' : ''}`);
  };
  await look('start menu');
  const close = `document.querySelectorAll('.modal').forEach(m => { m.hidden = true; });`;
  for (const go of ['progress', 'builder', 'library', 'play', 'tables', 'display', 'learn', 'puzzles', 'help', 'wizard', 'draft', 'updates', 'keys']) {
    await ev(`${close} document.querySelector('#startMenu [data-go="${go}"]')?.click();`); await nap(900); await look(`screen: ${go}`);
    if (go === 'progress') for (const t of ['stats', 'achievements', 'ladder', 'challenges', 'looks', 'records', 'finishes', 'rivals', 'gauntlet', 'unlocks', 'badges']) { await ev(`document.querySelector('.prog-tab[data-tab="${t}"]')?.click();`); await nap(200); await look(`progress: ${t}`); }
    if (go === 'library') { for (const b of ['.libinfo', '.libhist']) { await ev(`document.querySelector('#libraryModal ${b}')?.click();`); await nap(300); await look(`library ${b}`); } for (const t of ['explore', 'drafts', 'saved']) { await ev(`document.querySelector('#libraryModal [data-lt="${t}"], #libraryModal [data-tab="${t}"]')?.click();`); await nap(400); await look(`library tab ${t}`); } }
  }
  for (const b of ['btnCollection', 'btnHistory']) { await ev(`${close} document.getElementById('${b}').click();`); await nap(2500); await look(b); }
  await ev(`${close}
    await ctTest.startPuzzle({ app: 'spellbook-table-puzzle', name: EVIL, goal: EVIL, players: [EVIL, EVIL].map(name => ({ name, commander: 'Kenrith, the Returned King', life: 20, battlefield: ['Serra Angel', 'Forest'], hand: ['Lightning Bolt'], graveyard: ['Sol Ring'] })) });`);
  await nap(3500); await look('table');
  await ev(`const g = ctTest.game(); g.log(g.pn(g.players[0]) + ' test'); g.addDamage?.(); ctTest.view().render(); document.querySelector('[data-zone="graveyard"]')?.click();`); await nap(600); await look('table: log and a zone');
  await ev(`const g = ctTest.game(); g.finish(g.players[0], EVIL.replace(/[<>]/g, c => c === '<' ? '&lt;' : '&gt;'));`); await nap(5000); await look('results');
  for (const e of [...new Set(errors)].slice(0, 8)) { bad++; console.log(`FAIL  page error: ${e}`); }
  ws.close();
} finally { proc.kill(); await nap(800); try { rmSync(profile, { recursive: true, force: true }); } catch { /* still closing */ } }
console.log(`Hostile names: ${seen} views, ${shown} of them showing a hostile name as text, ${bad} problems.`);
if (shown < 10) { bad++; console.log('FAIL  too few views showed the names: this test looked at nothing'); }
process.exit(bad ? 1 : 0);
