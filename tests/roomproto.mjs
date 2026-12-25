// What every local server must do with online seats (Round 15, Phase 6): asked of Spellbook Table.exe, server.ps1 and
// server.py by tests/servers.mjs, and of the tests' own room server by tests/netstress.mjs.
const ok = (c, what) => { if (!c) throw new Error(what); };
const eq = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); };

export async function roomProtocol(test, base, lanOf) {
  const host = async (action, body, q = '') => fetch(`${base}/api/room/${action}${q}`, body === undefined ? {} : { method: 'POST', body });
  const J = async r => JSON.parse(await r.text());
  const open = await J(await host('open', '1,2,-1'));
  const lan = lanOf(open), key = open.keys['1'];
  const friend = (action, body, { seat = 1, code = open.keys[String(seat)], more = '' } = {}) => fetch(`${lan}/api/room/${action}?seat=${seat}&code=${code}${more}`, body === undefined ? {} : { method: 'POST', body });
  const Q = id => JSON.stringify({ id, text: 'Choose', buttons: [], objs: [], players: [] });
  const A = (id, button) => JSON.stringify({ id, button });
  // (a new second, so the calls of one check don't count in the next)
  const nextSecond = () => new Promise(r => setTimeout(r, 1010 - (Date.now() % 1000)));
  try {
    await test('Room: the host can ask which room is open; a friend cannot', async () => {
      eq((await J(await host('info'))).code, open.code, 'code');
      eq((await fetch(`${lan}/api/room/info`)).status, 403, 'a friend');
    });
    await test('Room: an unchanged view is not sent again', async () => {
      await host('state', JSON.stringify({ rev: 1, big: 'x'.repeat(50000) }), '?seat=1');
      const a = await J(await friend('view'));
      ok(a.state?.rev === 1 && a.ver > 0 && a.same === false, `first look: ${JSON.stringify(a).slice(0, 90)}`);
      const text = await (await friend('view', undefined, { more: `&have=${a.ver}` })).text(), b = JSON.parse(text);
      ok(b.state === null && b.same === true && b.ver === a.ver, 'second look: "same", without the view');
      ok(text.length < 200, `${text.length} bytes`);
      await host('state', '{"rev":2}', '?seat=1');
      const c = await J(await friend('view', undefined, { more: `&have=${a.ver}` }));
      ok(c.state?.rev === 2 && c.ver > a.ver, 'a new view comes');
      return `${text.length} bytes instead of ${JSON.stringify(a).length}`;
    });
    await test('Room: a friend learns how long the host\'s page has been quiet', async () => {
      const v = await J(await friend('view'));
      ok(Number.isInteger(v.host) && v.host >= 0 && v.host <= 2, `host: ${v.host}`);
    });
    await test('Room: an answer to a question that is over is refused, and does not replace the good one', async () => {
      await host('ask', Q('q-old'), '?seat=1');
      eq((await friend('answer', A('q-old', 0))).status, 200, 'old question, in time');
      await host('ask', Q('q-new'), '?seat=1');
      eq(await (await host('answer', undefined, '?seat=1')).text(), 'null', 'the old answer is gone with its question');
      eq((await friend('answer', A('q-new', 2))).status, 200, 'the new answer');
      eq((await friend('answer', A('q-old', 1))).status, 409, 'the old one, delayed');
      eq((await friend('answer', A('q-new', 3))).status, 200, 'sent again: no complaint');
      eq(await J(await host('answer', undefined, '?seat=1')), { id: 'q-new', button: 2 }, 'the first answer counts');
      await host('ask', 'null', '?seat=1');
      eq((await friend('answer', A('q-new', 2))).status, 409, 'nothing is being asked');
      ok((await J(await host('status')))['1'].late >= 2, 'the host can see how many came too late');
    });
    await test('Room: twenty answers at the same moment give exactly one', async () => {
      await nextSecond();
      await host('ask', Q('q-many'), '?seat=1');
      const st = (await Promise.all(Array.from({ length: 20 }, (_, i) => friend('answer', A('q-many', i))))).map(r => r.status);
      ok(st.every(s => s === 200), `statuses ${[...new Set(st)]}`);
      const got = await J(await host('answer', undefined, '?seat=1'));
      ok(got.id === 'q-many' && got.button >= 0 && got.button < 20, JSON.stringify(got));
      eq(await (await host('answer', undefined, '?seat=1')).text(), 'null', 'nothing more is waiting');
      await host('ask', 'null', '?seat=1');
    });
    await test('Room: messages that are not answers never reach the host', async () => {
      await nextSecond();
      await host('ask', Q('q-bad'), '?seat=1');
      for (const b of ['', 'null', '[]', '{}', '{"id":', '{"id":7}', '{"button":0}', ' {"id":"q-bad","button":0}', '\u0000', '{"id":"q-bad2","button":0}', 'x'.repeat(200000)])
        eq((await friend('answer', b)).status, 409, `body ${JSON.stringify(b).slice(0, 30)}`);
      eq(await (await host('answer', undefined, '?seat=1')).text(), 'null', 'nothing is waiting');
      await host('ask', 'null', '?seat=1');
    });
    await test('Room: the tabletop\'s numbered moves need no question', async () => {
      const m = { manual: true, seq: 1, act: { k: 'life', p: 1, d: -1 } };
      eq((await friend('answer', JSON.stringify(m))).status, 200, 'status');
      eq(await J(await host('answer', undefined, '?seat=1')), m, 'the move');
    });
    await test('Room: one seat\'s key opens no other seat, and a new key closes the old link', async () => {
      eq((await friend('view', undefined, { seat: 2, code: key })).status, 403, 'seat 2 with seat 1\'s key');
      eq((await friend('answer', A('x', 0), { seat: 2, code: key })).status, 403, 'an answer for seat 2');
      const k2 = (await J(await host('rekey', '', '?seat=2'))).key;
      eq((await friend('view', undefined, { seat: 2 })).status, 403, 'the old link');
      eq((await friend('view', undefined, { seat: 2, code: k2 })).status, 200, 'the new link');
      open.keys['2'] = k2;
    });
    await test('Room: a page that floods the server is slowed down; the other seats are not', async () => {
      await nextSecond();
      const st = (await Promise.all(Array.from({ length: 60 }, () => friend('view')))).map(r => r.status);
      ok(st.filter(s => s === 429).length >= 10, `${st.filter(s => s === 429).length} of 60 refused`);
      eq((await friend('view', undefined, { seat: 2 })).status, 200, 'seat 2');
      ok((await J(await host('status')))['1'].fast >= 10, 'the host can see it');
      await nextSecond();
      eq((await friend('view')).status, 200, 'a second later it is let in again');
      return `${st.filter(s => s === 429).length} of 60 refused`;
    });
    await test('Room: opened again with the same keys, the links still work', async () => {
      await host('close', '');
      eq((await friend('view')).status, 403, 'closed');
      eq((await J(await host('info'))).code, null, 'no room');
      const again = await J(await host('open', `1=${key},2,-1`));
      eq(again.keys['1'], key, 'the key');
      eq((await friend('view')).status, 200, 'the old link');
    });
    await test('Room: guessing join codes does not lock out a friend with the right one', async () => {
      await nextSecond();
      const st = [];
      for (let i = 0; i < 40; i++) st.push((await friend('view', undefined, { code: `AAAAAAAA${String.fromCharCode(65 + (i % 8))}B` })).status);
      ok(st.includes(429) && !st.includes(200), `statuses ${[...new Set(st)]}`);
      eq((await friend('view')).status, 200, 'the friend');
    });
  } finally { await host('close', '').catch(() => {}); }
}
