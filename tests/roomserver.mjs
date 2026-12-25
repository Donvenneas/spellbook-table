// The online-seat part of the local server (/api/room/...), in Node, for the tests that need several rooms at once or a
// server that can be restarted. The real ones are Spellbook Table.exe, server.ps1 and server.py; tests/roomproto.mjs asks
// all four the same questions, so this one can't quietly behave differently.
//   const s = await roomServer(); s.base (the host's address) · s.lan() (the friends') · s.restart() · s.stop()
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newKey = () => [...randomBytes(10)].map(b => CHARS[b % 32]).join('');
const questionId = t => /^\{"id":"([^"]{1,100})"/.exec(t || '')?.[1] ?? null;
const SEAT_RATE = 30, WATCH_RATE = 300, BODY_MAX = 262144;

export async function roomServer() {
  let ver = Date.now(), room, hostSeen = 0;
  const fresh = () => { room = { code: null, seats: new Map(), chat: [], chatId: 0, fails: [] }; hostSeen = 0; };
  fresh();
  const seat = (k = newKey()) => ({ key: k, state: 'null', question: 'null', qid: null, answer: null, name: '', seen: 0, lastChat: 0, undoAsk: 0, undoReply: null, deck: null, ver: ++ver, late: 0, fast: 0, win: 0, calls: 0 });
  const err = (s, e) => [s, JSON.stringify({ error: e })];
  const ago = t => (t ? Math.floor((Date.now() - t) / 1000) : -1);
  function call(method, action, q, body, local) {
    const n = parseInt(q.get('seat') || '0', 10) || 0, s = room.seats.get(n), post = method === 'POST';
    if (action === 'view' || action === 'hello' || (post && ['answer', 'chat', 'undo', 'deck'].includes(action))) {
      if (!room.code || !s || (q.get('code') || '').toUpperCase() !== s.key) {
        const now = Date.now();
        room.fails = [...room.fails.filter(t => now - t < 60000), now];
        return room.fails.length > 30 ? err(429, 'Too many wrong join codes. Wait a minute and try again.') : err(403, 'This game isn\'t open, or the link is out of date.');
      }
      const sec = Math.floor(Date.now() / 1000);
      if (s.win !== sec) { s.win = sec; s.calls = 0; }
      if (++s.calls > (n >= 0 ? SEAT_RATE : WATCH_RATE)) { s.fast++; return err(429, 'Too many requests. Slow down.'); }
      if (n >= 0) s.seen = Date.now();
      if (action === 'view') {
        const same = q.get('have') === String(s.ver), u = s.undoReply;
        s.undoReply = null;
        return [200, `{"state":${same ? 'null' : s.state},"same":${same},"ver":${s.ver},"host":${ago(hostSeen)},"question":${s.question},"undoReply":${JSON.stringify(u)}}`];
      }
      if (action === 'undo') { if (n >= 0) { s.undoAsk = Date.now(); s.undoReply = null; } return [200, '{}']; }
      if (action === 'deck') { if (n >= 0 && body.length <= 200000) s.deck = body; return [200, '{}']; }
      if (action === 'hello') { if (n >= 0) s.name = body.slice(0, 40); return [200, '{}']; }
      if (action === 'chat') {
        if (Date.now() - s.lastChat < 1000) return err(429, 'Slow down');
        s.lastChat = Date.now();
        const i = body.indexOf('\n'), clean = t => t.replace(/[\x00-\x1f]/g, ' ');
        const text = clean(i >= 0 ? body.slice(i + 1) : body).trim().slice(0, 200);
        if (text) { room.chat.push({ id: ++room.chatId, seat: n, name: clean(i > 0 ? body.slice(0, i) : '').slice(0, 24), text }); room.chat.splice(0, room.chat.length - 50); }
        return [200, '{}'];
      }
      if (!body.startsWith('{"manual":true')) {
        if (!s.qid || questionId(body) !== s.qid) { s.late++; return err(409, 'That question is over.'); }
        if (s.answer != null) return [200, '{}'];
      }
      s.answer = body;
      return [200, '{}'];
    }
    if (!local) return err(403, 'Only the host can do that.');
    hostSeen = Date.now();
    switch (action) {
      case 'info': return [200, JSON.stringify({ code: room.code, protocol: 2 })];
      case 'open': {
        fresh(); hostSeen = Date.now();
        room.code = randomBytes(3).toString('hex').toUpperCase();
        for (const part of body.split(',')) { const [a, k] = part.trim().split('='); if (/^-?\d+$/.test(a)) room.seats.set(+a, seat(k?.length === 10 && [...k].every(c => CHARS.includes(c)) ? k : undefined)); }
        return [200, JSON.stringify({ code: room.code, keys: Object.fromEntries([...room.seats].map(([k, v]) => [k, v.key])), port: lanPort, ips: ['127.0.0.1'] })];
      }
      case 'close': { const f = room.fails; fresh(); room.fails = f; return [200, '{}']; }
      case 'rekey': if (!s) return err(404, 'No such seat.'); s.key = newKey(); s.name = ''; s.seen = 0; s.answer = null; return [200, JSON.stringify({ key: s.key })];
      case 'state': if (s) { s.state = body || 'null'; s.ver = ++ver; } return [200, '{}'];
      case 'ask': if (s) { s.question = body || 'null'; s.answer = null; s.qid = questionId(body); } return [200, '{}'];
      case 'answer': { const a = s?.answer ?? 'null'; if (s) s.answer = null; return [200, a]; }
      case 'deck': { const d = s?.deck ?? ''; if (s) s.deck = null; return [200, d]; }
      case 'undoack': if (s) { s.undoAsk = 0; s.undoReply = body === 'yes' ? 'allowed' : 'declined'; } return [200, '{}'];
      case 'chat': return [200, JSON.stringify(room.chat.filter(c => c.id > n))];
      case 'status': return [200, JSON.stringify(Object.fromEntries([...room.seats].filter(([k]) => k >= 0).map(([k, v]) => [k, { name: v.name, seen: ago(v.seen), undo: ago(v.undoAsk), deck: v.deck != null, late: v.late, fast: v.fast }])))];
    }
    return err(404, 'unknown');
  }
  const handler = local => (req, res) => {
    const chunks = [];
    let size = 0;
    req.on('data', c => { size += c.length; if (size <= BODY_MAX || local) chunks.push(c); });
    req.on('error', () => {});
    req.on('end', () => {
      const u = new URL(req.url, 'http://x');
      const [status, body] = size > BODY_MAX && !local ? [413, ''] : u.pathname.startsWith('/api/room/') ? call(req.method, u.pathname.slice(10), u.searchParams, Buffer.concat(chunks).toString('utf8'), local) : [404, ''];
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(body);
    });
  };
  const listen = local => new Promise(res => { const s = createServer(handler(local)); s.listen(0, '127.0.0.1', () => res(s)); });
  const host = await listen(true), friends = await listen(false);
  const port = s => /** @type {any} */ (s.address()).port;
  const lanPort = port(friends);
  return {
    base: `http://127.0.0.1:${port(host)}`, lan: `http://127.0.0.1:${lanPort}`,
    // (what a restart does to it: the room and everything in it are forgotten)
    restart: fresh,
    stop: () => { for (const s of [host, friends]) { s.closeAllConnections(); s.close(); } },
  };
}
