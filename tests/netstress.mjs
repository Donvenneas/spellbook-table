// Online tables under stress (Round 15, Phase 6): whole games over real HTTP between the host's side (net.js Room and
// RemoteUI, the engine) and friends' pages (seatlink.js, the code play.html runs), with messages lost, delayed, repeated,
// forged and simultaneous, a server restarted in the middle, and a friend conceding during combat.
//   node tests/netstress.mjs [name filter]
//   node tests/netstress.mjs --real http://localhost:8777     one table on a running server instead of the tests' own
//   node tests/netstress.mjs --report program/phase-06-stress.md   writes the numbers down
// What must hold: every game ends without a simulator error; no answer is lost (nobody "took too long"); every page ends
// up showing exactly the host's table; the recorded answers play the same game again; forged messages change nothing.
import { writeFileSync } from 'node:fs';
import { card } from './scenario.mjs';
import { roomServer } from './roomserver.mjs';
import { roomProtocol } from './roomproto.mjs';
import { Game } from '../public/js/engine.js';
import { Agent } from '../public/js/ai.js';
import { HumanAgent } from '../public/js/human.js';
import { Room, RemoteUI, snapshot } from '../public/js/net.js';
import { SeatLink } from '../public/js/seatlink.js';
import { watchSync, fingerprint, lastMark, marksUpTo, cleanMarks } from '../public/js/sync16.js';
import { makeRng } from '../public/js/util.js';

const argv = process.argv.slice(2);
const flag = k => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : null; };
const REAL = flag('real')?.replace(/\/$/, ''), REPORT = flag('report');
const only = argv.find((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--'));
const results = [];
const test = async (name, fn) => {
  if (only && !name.toLowerCase().includes(only.toLowerCase())) return;
  const t = performance.now();
  try { results.push([name, null, await fn(), performance.now() - t]); } catch (e) { results.push([name, e, '', performance.now() - t]); }
};
const ok = (c, what) => { if (!c) throw new Error(what); };
const eq = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: got ${JSON.stringify(a)?.slice(0, 200)}, want ${JSON.stringify(b)?.slice(0, 200)}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const DECKS = [
  [['Forest', 17], ['Grizzly Bears', 10], ['Llanowar Elves', 7], ['Giant Growth', 6]],
  [['Mountain', 17], ['Lightning Bolt', 9], ['Goblin Guide', 8], ['Shivan Dragon', 6]],
  [['Island', 17], ['Counterspell', 8], ['Mulldrifter', 5], ['Spectral Sailor', 6], ['Divination', 4]],
  [['Swamp', 17], ['Doom Blade', 8], ['Vampire Nighthawk', 9], ['Sign in Blood', 6]],
];
const logOf = g => g.logEntries.filter(e => e.kind !== 'minor').map(e => e.html.replace(/<[^>]+>/g, ''));

// ---------- a bad connection. loss: the share of requests that never arrive, and as many again whose reply is lost
const counts = { tables: 0, requests: 0, lost: 0, replyLost: 0, repeated: 0, late: 0, forged: 0, answers: 0, views: 0, bytes: 0 };
const badLine = (rng, { loss = 0, delay = 0, repeat = 0 }) => async (url, opts = {}) => {
  counts.requests++;
  if (delay) await sleep(rng() * delay);
  if (rng() < loss) { counts.lost++; throw new Error('lost on the way'); }
  // (the same message once more, later: it may arrive after the next question)
  if (opts.method === 'POST' && rng() < repeat) { counts.repeated++; setTimeout(() => fetch(url, opts).then(r => { if (r.status === 409) counts.late++; }, () => {}), 20 + rng() * 250); }
  const r = await fetch(url, opts);
  if (rng() < loss) { counts.replyLost++; throw new Error('the reply was lost'); }
  return r;
};

// ---------- a friend's page: looks at the table and answers at random with something it was offered
class Friend {
  constructor(lan, seat, key, rng, line, { answers = true } = {}) {
    const send = badLine(rng, line);
    this.seat = seat; this.rng = rng; this.answers = answers; this.stop = false; this.away = false; this.revs = []; this.asked = new Set(); this.lossAt = [];
    this.url = a => `${lan()}/api/room/${a}?seat=${seat}&code=${key()}`;
    this.link = new SeatLink((action, opts = {}, more = '') => send(this.url(action) + more, opts), { again: 60, settled: 400 });
    this.done = this.loop();
  }
  async loop() {
    while (!this.stop) {
      if (!this.away) {
        const got = await this.link.poll();
        counts.views++;
        if (got.fresh) this.revs.push(this.link.rev);
        const q = this.link.question;
        if (got.ok && q && this.answers && !this.asked.has(q.id)) { this.asked.add(q.id); counts.answers++; await this.link.answer(q.id, this.pick(q)); }
      }
      await sleep(45);   // (about 20 looks a second, under the servers' limit; a real page looks every 0.6 s)
    }
  }
  pick(q) {
    const main = q.buttons.findIndex(b => b.primary), all = [...q.buttons.map((_, i) => ({ button: i })), ...q.objs.map(obj => ({ obj })), ...q.players.map(player => ({ player }))];
    if (!all.length) return { button: 'cancel' };
    return main >= 0 && this.rng() < 0.45 ? { button: main } : all[Math.floor(this.rng() * all.length)];
  }
}

// ---------- somebody who sends whatever they like
async function forger(lan, keys, rng, going) {
  const junk = ['{"id":"', '{"id":"1-1-1","button":0}', '{"manual":true,"seq":99,"act":{"k":"life","p":0,"d":-40}}', '[]', '\u0000\u0001', '{"__proto__":{"x":1}}', 'x'.repeat(5000), '{"id":"0-1-0","obj":1e99}'];
  while (going()) {
    const seat = Math.floor(rng() * 6) - 2, key = rng() < 0.5 ? keys()[String(1)] : 'AAAAAAAAAA';
    const action = ['answer', 'state', 'ask', 'close', 'rekey', 'open', 'undoack', 'status'][Math.floor(rng() * 8)];
    // (the tabletop's moves with a real key are allowed messages; a rules game throws them away)
    const r = await fetch(`${lan()}/api/room/${action}?seat=${seat}&code=${key}`, { method: 'POST', body: junk[Math.floor(rng() * junk.length)] }).catch(() => null);
    counts.forged++;
    if (r && action !== 'answer' && r.status === 200) throw new Error(`a forged ${action} was accepted`);
    await sleep(15 + rng() * 25);
  }
}

// ---------- one table: seats 1 and 3 are friends, the others the AI; two people watching
async function table(server, seed, { line = {}, rounds = 10, forge = false, during = null, friends = [1, 3], decision = 60 } = {}) {
  counts.tables++;
  const rng = makeRng(seed);
  const room = new Room(server.base);
  ok(await room.open([...friends, -1]), `the room opens (${room.error})`);
  const keys = () => room.keys, lan = () => (REAL ? `http://localhost:${room.port}` : server.lan);
  const uis = new Map(friends.map(s => { const u = new RemoteUI(room, s, decision); u.poll = 8; return [s, u]; }));
  const make = agentOf => new Game([0, 1, 2, 3].map(i => ({
    playerName: `P${i + 1}`, deckName: 'test', color: '#888', commanders: [], agent: agentOf(i),
    cards: DECKS[(i + seed) % 4].map(([n, qty]) => ({ card: card(n), qty })),
  })), { beat: async () => {} }, { seed, noLearning: true, format: 'commander', maxRounds: rounds });
  const human = u => new HumanAgent('balanced', u, {});
  const g = make(i => (uis.has(i) ? human(uis.get(i)) : new Agent('aggro')));
  for (const u of uis.values()) u.attach(g);
  const marks = {};
  watchSync(g, marks);
  let timer = null, over = false;
  const sentRevs = new Map(friends.concat(-1).map(s => [s, new Set()]));
  const push = async () => { timer = null; if (room.code) await Promise.all(room.seats.map(s => { const v = snapshot(g, s); sentRevs.get(s).add(v.rev); counts.bytes += 0; return room.state(s, v); })); };
  g.on('update', () => { timer ||= setTimeout(push, 15); });
  const people = [...friends.map(s => new Friend(lan, s, () => room.keys[s], makeRng(seed * 31 + s), line)), ...[1, 2].map(k => new Friend(lan, -1, () => room.keys['-1'], makeRng(seed * 77 + k), line, { answers: false }))];
  const watch = (async () => { while (!over) { await room.heal(); if (room.code) { room.presence = await room.status(); room.readRefusals(room.presence); for (const u of uis.values()) u.presence(); } await sleep(60); } })();
  const bad = forge ? forger(lan, keys, makeRng(seed ^ 0xbad), () => !over) : Promise.resolve();
  const extra = during?.({ g, room, uis, people, server }) || Promise.resolve();
  try {
    await push();
    await g.run();
    clearTimeout(timer);
    await push();
    // every page catches up with the last view
    const last = snapshot(g, 0).rev, want = new Map(room.seats.map(s => [s, JSON.stringify({ ...snapshot(g, s), rev: 0 })]));
    ok(last > 0, 'revision');
    const until = Date.now() + 8000;
    const shows = p => p.link.state && JSON.stringify({ ...p.link.state, rev: 0 }) === want.get(p.seat);
    while (Date.now() < until && !people.every(shows)) await sleep(25);
    for (const p of people) ok(shows(p), `seat ${p.seat}'s page does not show the host's table at the end`);
  } finally { over = true; people.forEach(p => { p.stop = true; }); await Promise.all([watch, bad, extra, ...people.map(p => p.done)]); await room.close(); }
  ok(g.over, 'the game is over');
  eq(g.logEntries.filter(e => /Simulator error/.test(e.html)).map(e => e.html), [], 'simulator errors');
  for (const p of people) {
    ok(p.revs.every((r, i) => !i || r > p.revs[i - 1]), `seat ${p.seat}: a view went back in time`);
    ok(p.revs.every(r => sentRevs.get(p.seat).has(r)), `seat ${p.seat} got a view that was never sent to it`);
  }
  const late = g.logEntries.filter(e => /took too long/.test(e.html)).length;
  // the recorded answers, played again without anybody connected
  const again = make(i => { if (!uis.has(i)) return new Agent('aggro'); const u = new RemoteUI(room, i); u.setRecord(structuredClone(uis.get(i).record), true); return human(u); });
  for (const [i, u] of uis) if (again.players[i].agent.ui !== u) again.players[i].agent.ui.attach(again);
  const saved = cleanMarks(JSON.parse(JSON.stringify(marksUpTo(marks, g.steps))));
  const sync = watchSync(again, saved, lastMark(saved));
  await again.run();
  eq(sync.broke, 0, 'the first turn that played back differently');
  ok(sync.checked >= g.turn - 1, `${sync.checked} of ${g.turn} turns compared`);
  const a = logOf(g).filter(l => !/connected|is back|took too long|left the table/.test(l)), b = logOf(again);
  const at = a.findIndex((l, i) => l !== b[i]);
  ok(at < 0 && a.length === b.length, `the game played again differs at line ${at}: "${a[at]}" / "${b[at]}"`);
  return { g, uis, late, people, room, turns: g.turn, answers: friends.reduce((n, s) => n + uis.get(s).record.length, 0) };
}
const server = async () => (REAL ? { base: REAL, lan: '', stop() {}, restart() { throw new Error('not on a real server'); } } : roomServer());
const withServer = async fn => { const s = await server(); try { return await fn(s); } finally { s.stop(); } };
const BAD = { loss: 0.08, delay: 25, repeat: 0.25 };

if (REAL) {
  await test('A table on the running server, with messages lost, late, repeated and forged', () => withServer(async s => {
    const r = await table(s, 4242, { line: BAD, forge: true });
    eq(r.late, 0, 'answers that never arrived');
    return `${r.turns} turns, ${r.answers} answers`;
  }));
} else {
  await test('The tests\' own room server keeps the protocol of the real ones', () => withServer(async s => {
    let n = 0;
    await roomProtocol(async (name, fn) => { try { await fn(); n++; } catch (e) { throw new Error(`${name}: ${e.message}`); } }, s.base, () => s.lan);
    return `${n} checks`;
  }));
  await test('Eight tables at once on bad connections: no answer lost, every page right, every game plays back the same', async () => {
    const all = await Promise.all(Array.from({ length: 8 }, (_, i) => withServer(s => table(s, 100 + i, { line: BAD }))));
    eq(all.reduce((n, r) => n + r.late, 0), 0, 'answers that never arrived');
    ok(counts.lost > 50 && counts.replyLost > 50 && counts.repeated > 20, `the connections were bad enough (${JSON.stringify(counts)})`);
    return `${all.reduce((n, r) => n + r.turns, 0)} turns, ${all.reduce((n, r) => n + r.answers, 0)} answers`;
  });
  await test('Forged and stolen messages change nothing', () => withServer(async s => {
    const r = await table(s, 210, { line: { repeat: 0.3 }, forge: true });
    eq(r.late, 0, 'answers that never arrived');
    ok(r.room.history.some(e => e.kind === 'late'), 'the host\'s history says answers came too late');
    return `${counts.forged} forged messages`;
  }));
  await test('The server is restarted three times in the middle of a game: the same links go on', () => withServer(async s => {
    let n = 0;
    const r = await table(s, 320, { during: async ({ g, room }) => { for (; n < 3; n++) { const at = g.turn + 3; while (g.turn < at && !g.over) await sleep(5); if (g.over) return; const keys = { ...room.keys }; s.restart(); while (room.history.reduce((k, e) => k + (/restarted/.test(e.text) ? e.n : 0), 0) <= n && !g.over) await sleep(10); eq(room.keys, keys, 'the keys'); } } });
    eq(n, 3, 'restarts'); eq(r.late, 0, 'answers that never arrived');
  }));
  await test('Another window takes the room: this one notices and does not fight over it', () => withServer(async s => {
    const a = new Room(s.base), b = new Room(s.base);
    await a.open([1]); await b.open([1]);
    eq([await a.heal(), a.code, await a.heal()], ['taken', null, 'ok'], 'the first window');
    eq(await b.heal(), 'ok', 'the second'); ok(b.code, 'its room is open');
  }));
  await test('The server does not answer: said once, and the room is opened again when it is back', () => withServer(async s => {
    const r = new Room(s.base), key = (await r.open([1]), r.keys[1]);
    const base = r.base; r.base = 'http://127.0.0.1:9';
    eq([await r.heal(), await r.heal()], ['down', 'ok'], 'while it is away');
    r.base = base; s.restart();
    eq([await r.heal(), r.keys[1]], ['reopened', key], 'back');
  }));
  await test('A friend concedes while attackers or blockers are being chosen: the game goes on, and plays back the same', async () => {
    const out = await Promise.all([1, 2, 3, 4].map(k => withServer(s => table(s, 430 + k, { during: async ({ g, uis }) => {
      const u = uis.get(1);
      while (!g.over && !(g.phase === 'combat' && u.waiting && g.turn > 3)) await sleep(1);
      if (!g.over) u.concede();
    } }))));
    const gone = out.filter(r => r.g.players[1].conceded);
    ok(gone.length >= 3, `${gone.length} of 4 conceded in combat`);
    for (const r of gone) ok(r.uis.get(1).record.some(x => x.c === 1) && !r.g.players[1].battlefield.length, 'the concession is recorded and their board is gone');
    return `${gone.length} concessions in combat`;
  });
  await test('A friend is away for a while: the AI answers, and the seat is theirs again when they are back', () => withServer(async s => {
    let left = false, back = false, by = 0;
    const r = await table(s, 540, { rounds: 14, during: async ({ g, room, uis, people }) => {
      const u = uis.get(1), seen = room.seen.bind(room);
      while (g.turn < 4 && !g.over) await sleep(2);
      people[0].away = true; left = true;
      // (twelve seconds without a look count as gone: the test says so at once)
      room.seen = i => (i === 1 && people[0].away ? 60 : seen(i));
      while (!u.offline && !g.over) await sleep(2);
      const n = u.record.length;
      while (g.turn < 8 && !g.over) await sleep(2);
      by = u.record.length - n;
      people[0].away = false;
      while (u.offline && !g.over) await sleep(2);
      const asked = people[0].asked.size;
      while (people[0].asked.size === asked && !g.over) await sleep(2);
      back = people[0].asked.size > asked;
    } });
    ok(left && by > 0 && back, `left ${left}, the AI answered ${by}, back ${back}`);
    ok(r.room.history.some(e => e.kind === 'away') && r.room.history.some(e => e.kind === 'back'), 'both are in the history');
    return `the AI gave ${by} answers`;
  }));
  await test('Fingerprints find the turn a game stops being the same', async () => {
    const play = async (marks, until, meddle) => {
      const g = new Game([0, 1].map(i => ({ playerName: `P${i + 1}`, deckName: 'test', color: '#888', commanders: [], agent: new Agent('aggro'), cards: DECKS[i].map(([n, qty]) => ({ card: card(n), qty })) })), { beat: async () => {} }, { seed: 5, noLearning: true, format: 'commander', maxRounds: 8 });
      let told = 0;
      const s = watchSync(g, marks, until, t => { told = t; });
      g.on('turn', () => { if (meddle && g.turn === 6) g.players[0].life -= 1; });
      await g.run();
      return { g, s, told };
    };
    const marks = {};
    await play(marks, 0);
    const until = lastMark(marks), copy = () => cleanMarks(JSON.parse(JSON.stringify(marks)));
    const same = await play(copy(), until);
    eq([same.told, same.s.checked], [0, Object.keys(marks).length], 'the same game');
    eq((await play(copy(), until, true)).told, 7, 'one life changed during turn 6');
    eq(cleanMarks({ 1: [3, 'abcdef01'], x: [1, 'abcdef01'], 2: ['1', 'abcdef01'], 3: [1, '<b>'], __proto__: [1, 'abcdef01'] }), { 1: [3, 'abcdef01'] }, 'marks from a damaged file');
    eq(marksUpTo({ 1: [3, 'a'], 2: [9, 'b'] }, 5), { 1: [3, 'a'] }, 'marks after a rewind');
    ok(/^[0-9a-f]{8}$/.test(fingerprint(same.g)), 'fingerprint');
  });
  await test('A friend\'s page waits longer after each failure, and drops views that are older', async () => {
    const answers = [{ state: { rev: 5 }, ver: 1 }, null, null, { state: { rev: 4 }, ver: 2 }, { state: null, same: true, ver: 1 }, { state: { rev: 6 }, ver: 3 }];
    const asked = [];
    const l = new SeatLink(async (a, o, more) => { asked.push(more); const x = answers.shift(); if (!x) throw new Error('down'); return new Response(JSON.stringify({ question: null, host: 0, ...x })); });
    await l.poll(); eq([l.rev, l.wait], [5, 600], 'first');
    await l.poll(); await l.poll(); eq([l.fails, l.wait], [2, 1800], 'after two failures');
    const r = await l.poll(); eq([r.back, r.fresh, l.rev], [true, false, 5], 'an older view');
    await l.poll(); eq(l.rev, 5, 'unchanged');
    await l.poll(); eq([l.rev, l.ver], [6, 3], 'a newer one');
    eq(asked, ['&have=0', '&have=1', '&have=1', '&have=1', '&have=1', '&have=1'], 'what it says it has');
  });
}

for (const [name, e, note, ms] of results) console.log(`${e ? 'FAIL' : 'ok  '}  ${name}${e ? `\n        ${e.message}` : note ? ` (${note})` : ''} [${(ms / 1000).toFixed(1)} s]`);
const bad = results.filter(r => r[1]).length;
const line = `${counts.tables} tables; ${counts.requests} requests from pages, ${counts.lost} lost, ${counts.replyLost} replies lost, ${counts.repeated} repeated (${counts.late} of them refused as too late), ${counts.forged} forged messages; ${counts.answers} answers`;
console.log(`${line}\nOnline stress: ${results.length} tests, ${results.length - bad} passed, ${bad} failed.`);
if (REPORT) writeFileSync(REPORT, `# Phase 6: online stress test\n\nWritten by \`node tests/netstress.mjs --report ${REPORT}\`.\n\n${line}.\n\n| Test | Result | Numbers | Seconds |\n|---|---|---|---|\n${results.map(([n, e, note, ms]) => `| ${n} | ${e ? `**failed**: ${e.message}` : 'passed'} | ${note || ''} | ${(ms / 1000).toFixed(1)} |`).join('\n')}\n`);
process.exit(bad ? 1 : 0);
