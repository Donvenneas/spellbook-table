// Online seats, host side (item 199): a friend's answer counts only when it is one of the choices that were offered.
// A fake room hands RemoteUI.askLive whatever a hand-written request could send.
//   node tests/net.mjs
import { RemoteUI } from '../public/js/net.js';

const results = [];
const test = async (name, fn) => { try { await fn(); results.push([name, null]); } catch (e) { results.push([name, e]); } };
const eq = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };

// The friend answers the question that is waiting with `reply` (the id is filled in, as their page would)
const ask = async (reply, opts) => {
  let q = null;
  const room = { ask: async (seat, question) => { q = question; }, answer: async () => (q ? { id: q.id, ...reply } : null), seen: () => 0 };
  const ui = new RemoteUI(room, 1, 5);
  const hidden = { iid: 99, card: { name: 'A card in another library' } };
  ui.attach({ objects: new Map([[99, hidden], [7, opts.objs?.[0]]]), players: [{ name: 'P1' }, { name: 'P2' }], log() {}, emit() {} });
  const v = await ui.askLive('Choose', opts);
  return v.obj ? { obj: v.obj.iid } : v;
};
const sol = { iid: 7, card: { name: 'Sol Ring' } };
const buttons = [{ label: 'Attack P1', value: 0, primary: true }, { label: 'Pass', value: 'pass' }];

await test('An offered card is accepted', async () => eq(await ask({ obj: 7 }, { objs: [sol], buttons }), { obj: 7 }, 'answer'));
await test('A card that was not offered (any other object in the game) is refused', async () => eq(await ask({ obj: 99 }, { objs: [sol], buttons }), { button: 'cancel' }, 'answer'));
await test('An offered player is accepted', async () => eq(await ask({ player: 1 }, { players: [0, 1], buttons }), { player: 1 }, 'answer'));
await test('A player that was not offered is refused', async () => eq(await ask({ player: 3 }, { players: [0, 1], buttons }), { button: 'cancel' }, 'answer'));
await test('A player that is not a number is refused', async () => eq(await ask({ player: '__proto__' }, { players: [0, 1], buttons }), { button: 'cancel' }, 'answer'));
await test('A button is its index: the value 0 comes through as 0', async () => eq(await ask({ button: 0 }, { buttons }), { button: 0 }, 'answer'));
await test('A button index out of range, or not a whole number, is "cancel"', async () => {
  eq(await ask({ button: 5 }, { buttons }), { button: 'cancel' }, 'index 5');
  eq(await ask({ button: 'constructor' }, { buttons }), { button: 'cancel' }, 'a word');
});

// (security S1-5) the manual tabletop: a friend's move is applied by the host, then drawn into every page
const { Tabletop } = await import('../public/js/manual.js');
const deck = { commanders: [], cards: [{ card: { name: 'Forest' }, qty: 5 }] };
const table2 = () => new Tabletop([{ name: 'Host', color: '#888', deck }, { name: 'Friend', color: '#888', deck, remote: true }]);
await test('Tabletop: a friend\'s life or poison move must be a small whole number', async () => {
  const t = table2();
  const html = '<form method=post action="/api/room/close"><button>x</button></form>';
  eq([t.apply(1, { k: 'life', p: 1, d: html }), t.apply(1, { k: 'poison', p: 1, d: { x: 1 } }), t.apply(1, { k: 'life', p: 1, d: 1e9 }), t.apply(1, { k: 'life', p: 1, d: 1.5 })], [false, false, false, false], 'refused');
  eq([t.players[1].life, t.players[1].poison], [40, 0], 'unchanged');
  eq(t.apply(1, { k: 'life', p: 1, d: -3 }), true, 'a real move'); eq(t.players[1].life, 37, 'life');
});
await test('Tabletop: seats are whole-number indexes; a token carries no picture but the War Bear', async () => {
  const t = table2();
  eq([t.apply(1, { k: 'cmd', p: 1, from: '__proto__', d: 1 }), t.apply(1, { k: 'life', p: '1', d: 1 }), t.apply(1, { k: 'life', p: 0, d: 1 })], [false, false, false], 'refused');
  eq(t.apply(1, { k: 'token', p: 1, name: 'Soldier', img: '/api/room/close' }), true, 'token made');
  eq(t.players[1].zones.battlefield.at(-1).img, '', 'no picture');
});

// (1.125.1) timers.js on a page that is hidden: the page's own timers are as good as stopped, a worker keeps the time
await test('Timers: a hidden page keeps its speed, each job runs once, a cancelled one never', async () => {
  const G = /** @type {any} */ (globalThis), was = [G.window, G.document, G.Worker, G.setTimeout], real = G.setTimeout; let turn = () => {}, asked = 0;
  G.window = G; G.document = { hidden: false, addEventListener: (k, f) => { if (k === 'visibilitychange') turn = f; } };
  G.Worker = class { postMessage([id, ms]) { asked++; real(() => this.onmessage({ data: id }), ms); } };
  try {
    const T = await import('../public/js/timers.js?hidden'), ran = []; G.setTimeout = (f, ms) => real(f, G.document.hidden ? 60000 : ms);
    // (waiting when the page is hidden: the page's own timer is late, the worker's is not)
    G.setTimeout = (f, ms) => real(f, ms + 60000); T.after(20, () => ran.push('before')); eq(asked, 0, 'no worker while the page is shown'); G.document.hidden = true; turn();
    const t0 = Date.now(), stop = T.every(10, () => ran.push('tick')); T.after(15, () => ran.push('no'))(); for (let i = 0; i < 20; i++) await T.sleep(5); stop(); const n = ran.length; await T.sleep(40);
    eq(Date.now() - t0 < 2000, true, 'took ' + (Date.now() - t0) + ' ms'); eq(ran.filter(x => x === 'before').length, 1, 'the waiting job'); eq(ran.includes('no'), false, 'the cancelled job ran'); eq(ran.filter(x => x === 'tick').length > 4, true, 'ticks'); eq(ran.length, n, 'ran on after it was stopped');
  } finally { [G.window, G.document, G.Worker, G.setTimeout] = was; if (!was[0]) delete G.window; if (!was[1]) delete G.document; }
});

for (const [name, e] of results) console.log(`${e ? 'FAIL' : 'ok  '}  ${name}${e ? `\n        ${e.message}` : ''}`);
const bad = results.filter(r => r[1]).length;
console.log(`Online seats: ${results.length} tests, ${results.length - bad} passed, ${bad} failed.`);
process.exit(bad ? 1 : 0);
