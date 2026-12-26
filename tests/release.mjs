// The finished zip as a player meets it (Round 15, Phase 11): node tests/release.mjs "<path to chrome.exe>" "<zip>" ["<path to python>"]
// Not in CI (needs Chrome, Python and git). It unpacks the zip into a temporary folder and never touches this one:
//   new install     every server starts from it, the first start works with no error, a game is played and counted
//   sudden end      the browser is killed in a game: the next start says so and the game can be resumed
//   lost profile    a new browser finds the automatic backup, restores it, and has everything again
//   backups         how many are kept
//   update          version 1.112.0 (from git) with real saves is updated by its own Updates call, and keeps them
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync, existsSync, readdirSync, cpSync } from 'node:fs';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { readZip, checkBuild } from '../tools/check-build.mjs';

const [chrome, zip, python = process.platform === 'win32' ? 'py' : 'python3'] = process.argv.slice(2);
if (!chrome || !zip || /msedge/i.test(chrome)) { console.log('usage: node tests/release.mjs "<path to chrome.exe>" "<zip>" ["<path to python>"]'); process.exit(2); }
const WIN = process.platform === 'win32', OLD = '4be4b18', OLD_VERSION = '1.112.0';
const sleep = (/** @type {number} */ t) => new Promise(r => setTimeout(r, t));
const work = mkdtempSync(join(tmpdir(), 'ct-release-')), procs = /** @type {any[]} */ ([]), results = /** @type {any[]} */ ([]);
const test = async (/** @type {string} */ name, /** @type {() => Promise<any>} */ f) => {
  const t = Date.now();
  try { const note = await f(); results.push([name, null]); console.log(`ok    ${name}${note ? ` (${note})` : ''} ${Math.round((Date.now() - t) / 1000)} s`); }
  catch (e) { results.push([name, e]); console.log(`FAIL  ${name}\n        ${/** @type {Error} */ (e).message}`); }
};
const ok = (/** @type {any} */ c, /** @type {string} */ what) => { if (!c) throw new Error(what); };
const eq = (/** @type {any} */ a, /** @type {any} */ b, /** @type {string} */ what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); };
const run = (/** @type {string} */ cmd, /** @type {string[]} */ args, /** @type {any} */ opts = {}) => { const p = spawn(cmd, args, { stdio: 'ignore', ...opts }); procs.push(p); return p; };
const stop = async (/** @type {any} */ p) => { if (p.exitCode === null && p.signalCode === null) { p.kill(); await new Promise(r => { p.on('exit', r); setTimeout(r, 3000); }); } };
const up = async (/** @type {number} */ port) => { for (let i = 0; i < 80; i++) { const r = await fetch(`http://localhost:${port}/api/update`).then(x => x.json()).catch(() => null); if (r?.version) return r.version; await sleep(250); } throw new Error(`nothing answers on port ${port}`); };
const unpack = (/** @type {string} */ to) => { for (const [n, get] of readZip(zip)) { const f = join(to, ...n.split('/').slice(1)); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, get()); } };
const server = (/** @type {string} */ dir, /** @type {number} */ port) => run(python, ['server.py', '--no-browser', '--port', String(port)], { cwd: dir });

/** A browser with the profile folder it is given @param {string} profile */
async function browser(profile) {
  const port = 9500 + Math.floor(Math.random() * 400);
  const proc = run(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--window-size=1400,900', 'about:blank']);
  let t = /** @type {any} */ (null);
  for (let i = 0; i < 80 && !t; i++) { await sleep(250); t = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json()).catch(() => null); }
  const ws = new WebSocket(t.find((/** @type {any} */ x) => x.type === 'page').webSocketDebuggerUrl);
  await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
  let id = 0; const wait = new Map(), errors = /** @type {string[]} */ ([]);
  ws.onmessage = m => {
    const d = JSON.parse(String(m.data));
    if (d.id) { wait.get(d.id)?.(d); wait.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  };
  const send = (/** @type {string} */ method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await send('Runtime.enable'); await send('Page.enable');
  const ev = async (/** @type {string} */ expression) => {
    const r = /** @type {any} */ (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }));
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'page error');
    return r.result?.result?.value;
  };
  const until = async (/** @type {string} */ expr, /** @type {string} */ what, ms = 60000) => {
    for (const t0 = Date.now(); ;) { const v = await ev(expr).catch(() => null); if (v) return v; if (Date.now() - t0 > ms) throw new Error(`waited ${ms / 1000} s for ${what}`); await sleep(300); }
  };
  return {
    errors, ev, until,
    go: async (/** @type {string} */ url) => { await send('Page.navigate', { url }); await until("document.readyState === 'complete' && !!document.getElementById('startMenu')", 'the page'); await sleep(1500); },
    close: async () => { await Promise.race([send('Browser.close'), sleep(3000)]); await Promise.race([new Promise(r => proc.on('exit', r)), sleep(4000)]); await stop(proc); await sleep(500); },
    // (the whole browser at once, as when the PC loses power; Windows ends its helper processes with it)
    kill: async () => { if (WIN) { try { execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* gone */ } } await stop(proc); await sleep(1000); },
  };
}
// (through the game's own store: the history is in the browser's database, not in localStorage)
const get = (/** @type {string} */ k) => `(await import('/js/util.js')).store(${JSON.stringify(k)})`;
const value = (/** @type {string} */ expr) => `(async () => ${expr})()`;
const click = (/** @type {string} */ id) => `document.getElementById(${JSON.stringify(id)}).click()`;
const DECK = (/** @type {string} */ c, /** @type {string} */ land, /** @type {string[]} */ cards) => `1 ${c} *CMDR*\n${cards.map(x => `1 ${x}`).join('\n')}\n${99 - cards.length} ${land}`;
const RED = DECK('Krenko, Mob Boss', 'Mountain', ['Sol Ring', 'Lightning Bolt', 'Hill Giant', 'Goblin Guide', 'Shivan Dragon', 'Mogg Fanatic', 'Raging Goblin', 'Goblin Chieftain', 'Siege-Gang Commander', 'Fireball']);
const GREEN = DECK('Ezuri, Renegade Leader', 'Forest', ['Sol Ring', 'Llanowar Elves', 'Elvish Mystic', 'Grizzly Bears', 'Giant Spider', 'Craterhoof Behemoth', 'Elvish Archdruid', 'Cultivate', 'Rampant Growth', 'Giant Growth']);
/** Two decks saved in the library and seated, then a game watched to its end, or left running @param {any} b @param {boolean} end */
async function play(b, end) {
  await b.ev(`(async () => {
    const s = ${get('ct.seats')} || [], decks = [${JSON.stringify(RED)}, ${JSON.stringify(GREEN)}];
    localStorage.setItem('ct.seats', JSON.stringify((Array.isArray(s) && s.length ? s : Array.from({ length: 4 }, () => ({}))).slice(0, 4).map((x, i) => ({ ...x, source: decks[i % 2], style: 'auto' }))));
    const L = await import('/js/library.js'); await L.saveDeck('Release red', decks[0]); await L.saveDeck('Release green', decks[1]); })()`);
  await b.ev('location.reload()'); await sleep(3000);
  await b.ev(click('btnLoad'));
  await b.until("!document.getElementById('btnPlay').disabled", 'the game to start', 120000);
  if (!end) return;
  const n = await b.ev(value(`(${get('ct.history')} || []).length`));
  await sleep(1500); await b.ev(click('tlEnd')); await b.until(value(`(${get('ct.history')} || []).length > ${n}`), 'the game to be counted', 120000);
}
const mine = `(async () => ({ decks: (await (await fetch('/api/library')).json()).map(d => d.name).sort(), games: (${get('ct.history')} || []).length, ids: (${get('ct.history')} || []).map(h => h.at), seats: (${get('ct.seats')} || []).map(s => s.source.length) }))()`;
const ended = value(`(${get('ct.errors')} || []).filter(e => e.kind === 'ended')`);

try {
  await test('The zip passes the build check', async () => { const { problems, notes } = checkBuild(zip); eq(problems, [], 'problems'); return notes.slice(0, 3).join(', '); });
  const fresh = join(work, 'New install'), version = readZip(zip).get('Spellbook Table/VERSION')?.().toString().trim() || '';
  unpack(fresh);

  // ---------- each server from the unpacked folder
  const ports = /** @type {[string, number, () => any][]} */ ([['server.py', 8871, () => server(fresh, 8871)]]);
  if (WIN) {
    ports.push(['server.ps1', 8872, () => run('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'server.ps1', '-Port', '8872', '-NoBrowser'], { cwd: fresh })]);
    ports.push(['Spellbook Table.exe', 8777, () => {
      if (/Spellbook Table\.exe/i.test(execFileSync('tasklist', ['/FI', 'IMAGENAME eq Spellbook Table.exe']).toString())) throw new Error('not run: a Spellbook Table.exe is open, and only one can run. Close it first');
      return run(join(fresh, 'Spellbook Table.exe'), ['--no-window'], { cwd: fresh });
    }]);
  }
  for (const [name, port, start] of ports) await test(`${name} starts from a new folder and passes the server tests`, async () => {
    const p = start(), at = `http://localhost:${port}`;
    try {
      eq(await up(port), version, 'version');
      const out = await new Promise(r => { let s = ''; const t = spawn(process.execPath, ['tests/servers.mjs', at]); t.stdout.on('data', d => { s += d; }); t.on('exit', c => r(c ? s.split('\n').filter(l => /FAIL|^ {6}/.test(l)).join(' ') || 'failed' : '')); });
      eq(out, '', 'server tests');
      // how many backups are kept: ten, and three of those made before a restore
      const head = { 'X-Spellbook-Table': 'backups' }, days = Array.from({ length: 12 }, (_, i) => i + 10);
      for (const d of days) for (const kind of d < 15 ? ['auto', 'before'] : ['auto']) { await fetch(`${at}/api/backups?name=${kind}-1999-01-${d}-keep`, { method: 'POST', headers: head, body: '{}' }); await sleep(25); }
      const list = (await (await fetch(`${at}/api/backups`)).json()).map((/** @type {any} */ x) => x.name);
      eq([list.filter((/** @type {string} */ x) => x[0] === 'a').length, list.includes('auto-1999-01-10-keep'), list[0], list.filter((/** @type {string} */ x) => x[0] === 'b').length], [10, false, 'auto-1999-01-21-keep', 3], 'kept');
      for (const n of list) await fetch(`${at}/api/backups?name=${n}`, { method: 'DELETE', headers: head });
    } finally { await stop(p); }
  });

  // ---------- a new player, a crash, a lost profile
  const one = join(work, 'profile one'), site = 'http://localhost:8873/';
  let srv = server(fresh, 8873); await up(8873);
  let b = await browser(one), before = /** @type {any} */ (null);
  const welcome = "document.getElementById('firstRunModal') && !document.getElementById('firstRunModal').hidden";
  await test('First start: the welcome questions, the notice that the game is unofficial, no error', async () => {
    await b.go(site); await b.until(welcome, 'the welcome window');
    ok(await b.ev("/Not approved\\/endorsed by Wizards/.test(document.querySelector('footer.credit').textContent)"), 'no notice');
    await b.ev(click('frGo')); await sleep(500); eq(await b.ev("document.getElementById('firstRunModal').hidden"), true, 'closed'); eq(b.errors, [], 'errors');
  });
  await test('A game of four AI pilots, with the cards in the package, is played and counted', async () => {
    await play(b, true); before = await b.ev(mine); eq([before.decks, before.games], [['Release green', 'Release red'], 1], 'saved'); eq(b.errors, [], 'errors');
  });
  await test('An automatic backup is made', async () => {
    const list = await b.until("fetch('/api/backups').then(r => r.json()).then(l => l.length ? l : null)", 'a backup', 90000);
    ok(/^auto-\d{4}-\d\d-\d\d-[a-z0-9]{4}$/.test(list[0].name) && existsSync(join(fresh, 'data', 'backups', list[0].name + '.json')), `found ${list[0].name}`);
  });
  await test('The browser is killed in the middle of a game: the next start knows, and the game goes on', async () => {
    await b.close(); b = await browser(one); await b.go(site); await sleep(1000); await play(b, false); await sleep(40000); await b.kill();
    b = await browser(one); await b.go(site); ok(!await b.ev("document.getElementById('smResume').hidden"), 'no Resume'); await sleep(27000);
    const e = await b.ev(ended); eq(e.length, 1, 'sudden ends in the record');
    await b.ev(click('smResume')); await b.until("!document.getElementById('btnPlay').disabled", 'the resumed game'); eq(b.errors, [], 'errors'); return e[0].text;
  });
  await test('A game closed as usual leaves no sudden end', async () => {
    await b.close(); b = await browser(one); await b.go(site); await sleep(27000); eq((await b.ev(ended)).length, 1, 'sudden ends in the record');
  });
  await test('A new browser without saves finds the backup and restores everything', async () => {
    before = await b.ev(mine); await b.close(); b = await browser(join(work, 'profile two')); await b.go(site);
    eq(await b.ev(value(`(${get('ct.history')} || []).length`)), 0, 'games before'); await b.until(welcome, 'the welcome window'); await b.ev(click('frGo'));
    const press = (/** @type {string} */ words) => `(x => x ? (x.click(), true) : false)([...document.querySelectorAll('button')].find(x => x.offsetParent && /^(?:${words})$/.test(x.textContent.trim())))`;
    await b.until(press('Restore it…'), 'the offer'); await b.until(press('Restore'), 'the question'); await b.until(press('Open again'), 'the result'); await sleep(4000);
    const now = await b.ev(mine); eq([now.decks, now.ids, now.seats], [before.decks, before.ids, before.seats], 'after restoring'); eq(b.errors, [], 'errors');
  });
  await b.close(); await stop(srv);

  // ---------- an old version with real saves, updated by its own Updates call
  const old = join(work, 'Old version'), oldSite = 'http://localhost:8874/', oldProfile = join(work, 'profile old');
  await test(`${OLD_VERSION} with saves is updated to the new version, which keeps them`, async () => {
    mkdirSync(old); execFileSync('git', ['archive', '--format=zip', '-o', join(work, 'old.zip'), OLD]);
    for (const [n, read] of readZip(join(work, 'old.zip'))) if (!n.endsWith('/')) { const f = join(old, ...n.split('/')); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, read()); }
    cpSync(join(fresh, 'public', 'cards'), join(old, 'public', 'cards'), { recursive: true });
    srv = server(old, 8874); eq(await up(8874), OLD_VERSION, 'old version');
    b = await browser(oldProfile); await b.go(oldSite); await sleep(1000); await b.ev("document.getElementById('frGo')?.click()"); await play(b, true);
    const was = await b.ev(mine); eq([was.games, was.decks.length], [1, 2], 'saved in the old version'); await b.close();
    const bytes = readFileSync(zip), sha = createHash('sha256').update(bytes).digest('hex');
    const stub = createServer((q, r) => { r.writeHead(200); r.end(q.url?.endsWith('.sha256') ? `${sha}  new.zip` : bytes); });
    await new Promise(r => stub.listen(0, '127.0.0.1', () => r(0)));
    const ask = async (/** @type {string} */ step, body = '') => { const r = await fetch(`${oldSite}api/update?step=${step}`, { method: 'POST', headers: { 'X-Spellbook-Table': 'update' }, body }), t = await r.text(); if (!r.ok) throw new Error(`${step}: ${t}`); return JSON.parse(t); };
    eq((await ask('check', `http://127.0.0.1:${/** @type {any} */ (stub.address()).port}/new.zip`)).version, version, 'checked');
    const done = await ask('apply'); stub.close(); ok(done.changed > 50, `changed ${done.changed}`);
    ok(readdirSync(join(old, 'data', 'update')).some(x => x.startsWith('backup-')), 'no copy of the old files');
    await stop(srv); srv = server(old, 8874); eq(await up(8874), version, 'after the update');
    b = await browser(oldProfile); await b.go(oldSite);
    const now = await b.ev(mine); eq([now.decks, now.ids, now.seats], [was.decks, was.ids, was.seats], 'kept');
    eq(await b.ev("import('/js/backup.js').then(m => m.checkData())"), [], 'damaged records');
    await play(b, true); eq((await b.ev(mine)).games, 2, 'a new game is counted too'); eq(b.errors, [], 'errors'); await b.close(); return `${done.changed} files changed`;
  });
  await stop(srv);
} finally {
  for (const p of procs) await stop(p);
  await sleep(1000);
  try { rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch { console.log(`left behind: ${work}`); }
}
const bad = results.filter(r => r[1]).length;
console.log(`Release test: ${results.length} tests, ${results.length - bad} passed, ${bad} failed.`);
process.exit(bad ? 1 : 0);
