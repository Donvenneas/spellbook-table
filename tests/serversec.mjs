// (Round 15, Phase 10) Hostile requests, the same list for all three servers: sent as raw bytes, because fetch tidies up a
// path and won't send a forged Host. Loaded by tests/servers.mjs; roomPort is the friends' port of an open room.
import net from 'node:net';

/** Sends bytes, returns { status, head, body } (status 0: the server closed without an answer) */
export const raw = (port, text, wait = 4000) => new Promise(res => {
  const s = net.connect(port, '127.0.0.1');
  const parts = [];
  const done = () => { clearTimeout(t); s.destroy(); const b = Buffer.concat(parts).toString('latin1'); const i = b.indexOf('\r\n\r\n'); res({ status: +(/^HTTP\/1\.\d (\d+)/.exec(b)?.[1] || 0), head: i < 0 ? b : b.slice(0, i), body: i < 0 ? '' : b.slice(i + 4) }); };
  const t = setTimeout(done, wait);
  s.on('data', d => parts.push(d)); s.on('error', done); s.on('close', done);
  s.on('connect', () => s.write(typeof text === 'string' ? Buffer.from(text, 'latin1') : text));
});
const req = (method, path, host, extra = '', body = '') => `${method} ${path} HTTP/1.1\r\nHost: ${host}\r\nConnection: close\r\n${extra}${body || /POST|PUT/.test(method) ? `Content-Length: ${Buffer.byteLength(body)}\r\n` : ''}\r\n${body}`;

export async function serverSecurity(test, base, roomPort, key) {
  const eq = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const ok = (c, what) => { if (!c) throw new Error(what); };
  const port = +new URL(base).port, host = `localhost:${port}`, lan = `localhost:${roomPort}`;
  const alive = async () => { eq((await fetch(base + '/api/room/status', { signal: AbortSignal.timeout(3000) })).status, 200, 'the server afterwards'); };

  // VERSION and server.py lie next to public/: the canaries. Neither may ever come back.
  await test('Security: no path leaves the public folder (17 spellings, both ports)', async () => {
    const paths = ['/../VERSION', '/..%2fVERSION', '/%2e%2e/VERSION', '/%2e%2e%2fVERSION', '/..\\VERSION', '/..%5cVERSION', '/%2e%2e%5cVERSION', '/js/../../VERSION', '/js/..%2f..%2fVERSION', '/js/..%5c..%5cVERSION', '/%252e%252e/VERSION', '/....//VERSION', '//../VERSION', '/../public/../server.py', '/..%c0%afVERSION', '/js/..;/..;/VERSION', '/../server.py%00.html'];
    const bad = [];
    for (const [p0, h] of [[port, host], [roomPort, lan]]) for (const p of paths) {
      const r = await raw(p0, req('GET', p, h));
      if (/^\s*\d+\.\d+\.\d+\s*$/.test(r.body) || /import http|ThreadingHTTPServer/.test(r.body)) bad.push(`${p0} ${p}: ${r.status}`);
      if (r.status === 200 && !/<html|<!doctype/i.test(r.body)) bad.push(`${p0} ${p}: 200`);
    }
    eq(bad, [], 'answers from outside'); await alive();
  });
  await test('Security: drive letters, streams and device names are not files', async () => {
    const bad = [];
    for (const p of ['/C:/Windows/win.ini', '/C:%5cWindows%5cwin.ini', '/index.html::$DATA', '/js/main.js::$DATA', '/%5c%5clocalhost%5cc$%5cWindows%5cwin.ini', '/CON', '/NUL', '/aux.html', '/index.html%00.js', '/index.html.', '/js']) {
      const r = await raw(port, req('GET', p, host));
      if (r.status === 200 && p !== '/index.html.') bad.push(`${p}: ${r.status}`);
      if (r.status >= 500) bad.push(`${p}: ${r.status}`);
    }
    eq(bad, [], 'answered'); await alive();
  });
  // DNS rebinding: a website whose name is pointed at 127.0.0.1 sends its own name as the Host
  await test('Security: another name in the Host header gets nothing from the host port', async () => {
    for (const h of ['evil.example', `evil.example:${port}`, `localhost.evil.example:${port}`, `127.0.0.1.evil.example`]) {
      const r = await raw(port, req('GET', '/api/library', h));
      ok(r.status !== 200, `${h}: ${r.status}`);
    }
    await alive();
  });
  await test('Security: a page on another site can\'t change anything (Origin, null Origin, look-alikes)', async () => {
    for (const o of ['https://evil.example', 'null', `http://localhost.evil.example:${port}`, `http://localhost:${port}.evil.example`, `http://localhost:${port + 1}`]) for (const [m, p, h] of [['POST', '/api/room/close', ''], ['POST', '/api/library?name=zz-evil', 'X-Spellbook-Table: library\r\n'], ['POST', '/api/update?step=check', 'X-Spellbook-Table: update\r\n']]) {
      const r = await raw(port, req(m, p, host, `Origin: ${o}\r\n${h}`, 'x'));
      ok(r.status !== 200, `${m} ${p} from ${o}: ${r.status}`);
    }
    const back = await raw(port, req('OPTIONS', '/api/library', host, 'Origin: https://evil.example\r\nAccess-Control-Request-Method: POST\r\n'));
    ok(!/access-control-allow-origin/i.test(back.head), 'no CORS permission'); await alive();
  });
  await test('Security: odd methods and broken requests do no harm', async () => {
    for (const m of ['PUT', 'TRACE', 'PATCH', 'CONNECT', 'FOO', 'DELETE']) {
      const r = await raw(port, req(m, '/index.html', host));
      ok(r.status < 200 || r.status >= 300 || /<html|<!doctype/i.test(r.body), `${m}: ${r.status}`);
      ok(!/^X-Probe/m.test(r.body), 'TRACE echoes');
    }
    for (const t of ['\r\n\r\n', 'GET\r\n\r\n', 'GET / HTTP/9.9\r\n\r\n', '\x00\x01\x02\xff\r\n\r\n', `POST /api/room/close HTTP/1.1\r\nHost: ${host}\r\nContent-Length: -5\r\n\r\n`, `POST /api/room/status HTTP/1.1\r\nHost: ${host}\r\nContent-Length: abc\r\n\r\n`, `GET /${'a'.repeat(20000)} HTTP/1.1\r\nHost: ${host}\r\n\r\n`]) for (const p of [port, roomPort]) await raw(p, t, 700);
    await alive();
  });
  await test('Security: a deck name can\'t point outside the library', async () => {
    const lib = async () => (await fetch(base + '/api/library').then(r => r.json())).map(d => d.name);
    const before = new Set(await lib());
    for (const n of ['../zz evil', '..\\..\\zz evil', '/zz evil', 'C:\\zz evil', 'zz evil/../../x', 'zz\u0000evil', '..', '.', 'CON', 'nul', 'zz evil:stream', '<script>zz', 'zz' + 'x'.repeat(5000)]) {
      const r = await fetch(`${base}/api/library?name=${encodeURIComponent(n)}`, { method: 'POST', headers: { 'X-Spellbook-Table': 'library' }, body: '1 Island\n' });
      const added = (await lib()).filter(x => !before.has(x));
      for (const x of added) await fetch(`${base}/api/library?name=${encodeURIComponent(x)}`, { method: 'DELETE', headers: { 'X-Spellbook-Table': 'library' } });
      if (r.status === 200) ok(added.length === 1 && !/[\\/:<>]/.test(added[0]), `${JSON.stringify(n).slice(0, 40)}: answered 200 but the library has ${JSON.stringify(added)}`);
      else ok(added.length === 0 && r.status < 500, `${JSON.stringify(n).slice(0, 40)}: ${r.status}, ${JSON.stringify(added)}`);
    }
    eq((await lib()).filter(x => !before.has(x)), [], 'left behind'); await alive();
  });
  await test('Security: strange seat numbers and codes from a friend are refused, not an error', async () => {
    for (const q of ['seat=-1', 'seat=99999999999999999999', 'seat=1.5', 'seat=__proto__', 'seat=%00', 'seat=', '', `seat=1&code=${'A'.repeat(4000)}`, 'seat=1&code=%C3%A9%C3%A9%C3%A9%C3%A9%C3%A9%C3%A9%C3%A9%C3%A9%C3%A9%C3%A9', `seat=1&seat=0&code=${key}x`]) {
      const r = await raw(roomPort, req('GET', `/api/room/view?${q}`, lan));
      ok(r.status === 403 || r.status === 400 || r.status === 404, `${q.slice(0, 50)}: ${r.status}`);
    }
    await alive();
  });
}
