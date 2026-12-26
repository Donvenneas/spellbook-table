// The same answers from every server (items 201 and 202): run against a server that is already started.
//   py server.py --no-browser --port 8795          then   node tests/servers.mjs http://localhost:8795
//   powershell -File server.ps1 -Port 8796 -NoBrowser     node tests/servers.mjs http://localhost:8796
//   "Spellbook Table.exe" --no-window                     node tests/servers.mjs http://localhost:8777
// It opens a room with one online seat (and closes it again), so don't run it against a game in progress.
const base = (process.argv[2] || 'http://localhost:8777').replace(/\/$/, '');
const results = [];
const test = async (name, fn) => { try { const note = await fn(); results.push([name, null, note]); } catch (e) { results.push([name, e]); } };
const eq = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
const ok = (c, what) => { if (!c) throw new Error(what); };

await test('The page comes with a content security policy and nosniff', async () => {
  const r = await fetch(base + '/');
  const csp = r.headers.get('content-security-policy') || '';
  ok(/default-src 'self'/.test(csp) && /script-src 'self'/.test(csp) && !/script-src[^;]*unsafe/.test(csp), `policy: ${csp || 'none'}`);
  // (1.55.0) only the game's own pages may frame it (the interface test page does); other sites may not
  ok(/frame-ancestors 'self'(;|$)/.test(csp), `frame-ancestors: ${/frame-ancestors[^;]*/.exec(csp)?.[0] || 'none set'}`);
  eq(r.headers.get('x-content-type-options'), 'nosniff', 'X-Content-Type-Options');
});
await test('The deck-site proxy refuses a site that is not on the list', async () => {
  eq((await fetch(base + '/api/fetch?url=' + encodeURIComponent('https://example.com/'))).status, 400, 'status');
});
await test('Host-only calls from another website are refused', async () => {
  eq((await fetch(base + '/api/room/status', { headers: { Origin: 'https://example.com' } })).status, 403, 'status');
});

// (Phase 2O) The deck library writes a temporary file and swaps it in: a save, an overwrite and a delete leave exactly
// one deck file with the last text, and the temporary file never shows up as a deck. (A test deck, removed after.)
await test('The deck library saves, overwrites and deletes a deck, with no temporary file left', async () => {
  const name = 'zz servers test deck';
  const lib = () => fetch(base + '/api/library').then(r => r.json());
  const post = text => fetch(`${base}/api/library?name=${encodeURIComponent(name)}`, { method: 'POST', headers: { 'X-Spellbook-Table': 'library' }, body: text });
  try {
    eq((await post('1 Island\n')).status, 200, 'first save');
    eq((await post('1 Island\n1 Forest\n')).status, 200, 'overwrite');
    const mine = (await lib()).filter(d => d.name.startsWith(name));
    eq(mine.map(d => [d.name, d.text]), [[name, '1 Island\n1 Forest\n']], 'one deck, the last text');
    eq((await fetch(`${base}/api/library?name=${encodeURIComponent(name)}`, { method: 'POST', body: 'x' })).status, 400, 'a save without the header is refused');
  } finally {
    await fetch(`${base}/api/library?name=${encodeURIComponent(name)}`, { method: 'DELETE', headers: { 'X-Spellbook-Table': 'library' } });
  }
  eq((await lib()).filter(d => d.name.startsWith(name)).length, 0, 'deleted');
});

// (Round 15, Phase 11) Automatic backups: only the page's own names, whole files only. The names here are of the year 1999
// and are removed again; how many are kept is tested on a fresh copy (tests/release.mjs), never beside a player's own.
await test('Automatic backups: saved, listed, read back, deleted; other names, cut-off files and other pages refused', async () => {
  const name = 'before-1999-01-01-test', at = n => `${base}/api/backups${n ? `?name=${encodeURIComponent(n)}` : ''}`;
  const list = () => fetch(at('')).then(r => r.json());
  if ((await list()).filter(x => x.name.startsWith('before-')).length >= 3) return 'not run here: three backups made before a restore exist already';
  const post = (n, body, h = { 'X-Spellbook-Table': 'backups' }) => fetch(at(n), { method: 'POST', headers: h, body }).then(r => r.status);
  try {
    const big = JSON.stringify({ a: 'é'.repeat(3e6) });
    eq(await post(name, big), 200, 'a backup of 6 MB');
    ok(await fetch(at(name)).then(r => r.text()) === big, 'it comes back whole');
    ok((await list()).some(x => x.name === name && x.bytes === Buffer.byteLength(big)), 'it is listed');
    eq([await post(name, '{"a":1'), await post(name, '{}', {}), await post('../decks/x', '{}'), await post('auto-1999-01-01-TEST', '{}'), await post(name + '\n', '{}'), await post('', '{}')], [400, 400, 400, 400, 400, 400], 'refused');
    ok(await fetch(at(name)).then(r => r.text()) === big, 'a refused save leaves the last one');
    eq([(await fetch(at('auto-1999-01-01-none'))).status, (await fetch(at(''), { headers: { Origin: 'https://example.com' } })).status], [404, 403], 'missing, and another site');
  } finally { await fetch(at(name), { method: 'DELETE', headers: { 'X-Spellbook-Table': 'backups' } }); }
  ok(!(await list()).some(x => x.name === name), 'deleted');
});

// (item 203, S-5) An update must match the "<address>.sha256" published next to it: a missing or different checksum is
// refused before anything is saved. A small server on 127.0.0.1 (the one plain-http address the servers accept for
// updates) serves the test zips; an empty zip with the right checksum gets past the check and is then refused as "not
// Spellbook Table", so nothing is ever installed and the saved update address stays as it was.
await test('Updates: a missing or wrong checksum is refused, the right one passes the check', async () => {
  const { createServer } = await import('node:http');
  const { createHash } = await import('node:crypto');
  const zip = Buffer.from([0x50, 0x4b, 0x05, 0x06, ...new Array(18).fill(0)]);   // an empty zip file
  const sha = createHash('sha256').update(zip).digest('hex');
  const files = { '/nosum.zip': zip, '/bad.zip': zip, '/bad.zip.sha256': Buffer.from('0'.repeat(64) + '  bad.zip'), '/good.zip': zip, '/good.zip.sha256': Buffer.from(sha + '  good.zip') };
  const stub = createServer((req, res) => { const b = files[req.url]; res.writeHead(b ? 200 : 404); res.end(b || ''); });
  await new Promise(r => stub.listen(0, '127.0.0.1', r));
  const at = `http://127.0.0.1:${stub.address().port}`;
  const check = async url => { const r = await fetch(base + '/api/update?step=check', { method: 'POST', headers: { 'X-Spellbook-Table': 'update' }, body: url }); return [r.status, await r.text()]; };
  try {
    const before = (await (await fetch(base + '/api/update')).json()).url;
    let [st, text] = await check(at + '/nosum.zip');
    eq(st, 400, 'no checksum: status');
    ok(/No checksum is published/.test(text) && text.includes(sha), `no checksum: ${text.slice(0, 160)}`);
    [st, text] = await check(at + '/bad.zip');
    eq(st, 400, 'wrong checksum: status');
    ok(/doesn't match its published checksum/.test(text) && text.includes(sha), `wrong checksum: ${text.slice(0, 160)}`);
    [st, text] = await check(at + '/good.zip');
    eq(st, 400, 'right checksum, not an update: status');
    ok(/look like Spellbook Table/.test(text), `right checksum: ${text.slice(0, 160)}`);
    [st] = await check('http://example.com/update.zip');
    eq(st, 400, 'a plain http address elsewhere');
    eq((await (await fetch(base + '/api/update')).json()).url, before, 'the saved update address is unchanged');
  } finally { stub.close(); }
});

const open = await (await fetch(base + '/api/room/open', { method: 'POST', body: '1' })).json();
const lan = `http://localhost:${open.port}`, key = open.keys?.['1'];
try {
  await test('The friends\' server opens', async () => { ok(open.port && key, `open answered ${JSON.stringify(open).slice(0, 80)}`); });
  await test('Friends get the join page with the policy, never the host\'s page', async () => {
    const r = await fetch(lan + '/');
    ok(/default-src 'self'/.test(r.headers.get('content-security-policy') || ''), 'policy on the join page');
    for (const p of ['/index.html', '/INDEX.HTML', '/./index.html', '/js/../index.html', '/api/library', '/api/update'])
      eq((await fetch(lan + p)).status, 404, p);
  });
  await test('A friend cannot use host-only room calls', async () => {
    eq((await fetch(`${lan}/api/room/close`, { method: 'POST' })).status, 403, 'close');
    eq((await fetch(`${lan}/api/room/state?seat=1`, { method: 'POST', body: '{}' })).status, 403, 'state');
  });
  await test('A wrong seat key is refused', async () => {
    eq((await fetch(`${lan}/api/room/view?seat=1&code=AAAAAAAAAA`)).status, 403, 'status');
  });
  await test('A 150,000-character decklist from a friend arrives whole', async () => {
    const deck = '1 Island\n'.repeat(16667).slice(0, 150000);
    eq((await fetch(`${lan}/api/room/deck?seat=1&code=${key}`, { method: 'POST', body: deck })).status, 200, 'post');
    const back = await (await fetch(`${base}/api/room/deck?seat=1`)).text();
    eq(back.length, deck.length, 'length the host reads back');
  });
  await test('More than 262,144 bytes from a friend is refused with 413, not cut short', async () => {
    let status;
    try { status = (await fetch(`${lan}/api/room/deck?seat=1&code=${key}`, { method: 'POST', body: 'x'.repeat(300000) })).status; } catch { status = 'connection closed'; }
    ok(status === 413 || status === 'connection closed', `status ${status}`);
    eq((await (await fetch(`${base}/api/room/deck?seat=1`)).text()).length, 0, 'nothing stored');
  });
  // (S-8) A device that sends its request a byte at a time must not hold up the host's page or other friends, and is
  // cut off by a total deadline (10 seconds) however often it sends a byte.
  await test('A friend trickling a request a byte at a time holds up nobody and is cut off after about 10 s', async () => {
    const net = await import('node:net');
    const sock = net.connect(open.port, '127.0.0.1');
    let closedAt = 0;
    sock.on('error', () => {});
    sock.on('close', () => { closedAt = Date.now(); });
    await new Promise((res, rej) => { sock.once('connect', res); sock.once('error', rej); });
    const started = Date.now();
    const req = `POST /api/room/hello?seat=1&code=${key} HTTP/1.1\r\nHost: x\r\nContent-Length: 4000\r\n\r\n` + 'y'.repeat(4000);
    let i = 0;
    const drip = setInterval(() => { if (!closedAt && i < req.length) sock.write(req[i++]); }, 300);
    try {
      await new Promise(r => setTimeout(r, 1500));
      for (let n = 0; n < 3; n++) {
        let t = Date.now();
        eq((await fetch(`${base}/api/room/status`, { signal: AbortSignal.timeout(2000) })).status, 200, 'the host\'s status call');
        ok(Date.now() - t < 2000, `the host waited ${Date.now() - t} ms`);
        t = Date.now();
        eq((await fetch(`${lan}/api/room/view?seat=1&code=${key}`, { signal: AbortSignal.timeout(2000) })).status, 200, 'another friend\'s view');
        ok(Date.now() - t < 2000, `another friend waited ${Date.now() - t} ms`);
        await new Promise(r => setTimeout(r, 500));
      }
      while (!closedAt && Date.now() - started < 16000) await new Promise(r => setTimeout(r, 200));
      ok(closedAt, 'the trickling connection was still open after 16 s');
      const took = (closedAt - started) / 1000;
      ok(took >= 8 && took <= 13, `closed after ${took.toFixed(1)} s`);
      return `closed after ${took.toFixed(1)} s`;
    } finally { clearInterval(drip); sock.destroy(); }
  });
  await test('A name with a tab and a quote keeps the status answer valid JSON', async () => {
    await fetch(`${lan}/api/room/hello?seat=1&code=${key}`, { method: 'POST', body: 'Tab\there "quoted" \ back' });
    const st = await (await fetch(`${base}/api/room/status`)).json();
    ok(typeof st['1']?.name === 'string' && st['1'].name.includes('quoted'), `name: ${JSON.stringify(st['1'])}`);
  });
  // (Round 15, Phase 10) hostile requests as raw bytes
  const { serverSecurity } = await import('./serversec.mjs');
  await serverSecurity(test, base, open.port, key);
} finally {
  await fetch(base + '/api/room/close', { method: 'POST' }).catch(() => {});
}

{
  // (Round 15, Phase 6) a device that opens connections and says nothing: 64 at most are held, and once they are cut off
  // friends get in again
  const o = await (await fetch(base + '/api/room/open', { method: 'POST', body: '1' })).json();
  await test('A hundred idle connections: the host is not held up, and friends get in again after they are cut off', async () => {
    const net = await import('node:net');
    const socks = Array.from({ length: 100 }, () => { const s = net.connect(o.port, '127.0.0.1'); s.on('error', () => {}); return s; });
    let closed = 0;
    socks.forEach(s => s.on('close', () => { closed++; }));
    try {
      await new Promise(r => setTimeout(r, 1500));
      ok(closed >= 30, `${closed} of 100 were turned away`);
      const t = Date.now();
      eq((await fetch(`${base}/api/room/status`, { signal: AbortSignal.timeout(2000) })).status, 200, 'the host\'s status call');
      ok(Date.now() - t < 2000, 'the host waited');
      const from = Date.now();
      while (closed < 100 && Date.now() - from < 14000) await new Promise(r => setTimeout(r, 200));
      eq(closed, 100, 'connections closed');
      eq((await fetch(`http://localhost:${o.port}/api/room/view?seat=1&code=${o.keys['1']}`)).status, 200, 'a friend afterwards');
    } finally { socks.forEach(s => s.destroy()); }
  });
}
// (Round 15, Phase 6) what every server must do with online seats, the same list for all of them
const { roomProtocol } = await import('./roomproto.mjs');
await roomProtocol(test, base, o => `http://localhost:${o.port}`);

for (const [name, e, note] of results) console.log(`${e ? 'FAIL' : 'ok  '}  ${name}${e ? `\n        ${e.message}` : note ? ` (${note})` : ''}`);
const bad = results.filter(r => r[1]).length;
console.log(`Servers (${base}): ${results.length} tests, ${results.length - bad} passed, ${bad} failed.`);
process.exit(bad ? 1 : 0);
