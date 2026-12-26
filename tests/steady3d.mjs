// The 3D table under strain, in an installed Chrome (FX-ROADMAP items 3951, 3952, 3961 to 3963): a storm of fifty
// spells, a board wipe and a fight are drawn frame by frame at a steady sixty a second, and the brightness of the whole
// screen is measured from the picture itself; then the graphics card is taken away in the middle of a storm and given
// back. Not in CI: it needs a running server and a graphics card. Never Microsoft's browser.
//   node tests/steady3d.mjs "<path to chrome.exe>" [http://localhost:8777] [parts,decals,shake: left out, to find what flashes]
// A flash is counted the way WCAG 2.3.1 describes it: a pair of opposing changes in relative brightness of a tenth or
// more, where the darker one is below 0.8. More than three in any one second, over a quarter of any window a third of
// the screen wide and high, fails.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

const [exe, base = 'http://localhost:8777', without = ''] = process.argv.slice(2), port = 9353 + (process.pid % 97);
if (!exe || !/^(google-)?chrom(e|ium)(\.exe)?$/i.test(basename(exe))) { console.log('usage: node tests/steady3d.mjs <path to Chrome> [address]'); process.exit(2); }
const sleep = t => new Promise(r => setTimeout(r, t)), profile = mkdtempSync(join(tmpdir(), 'ct-steady-'));
const proc = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--window-size=1600,900', 'about:blank'], { stdio: 'ignore' });

/** (filled in by the script) @type {string} */ let WITHOUT;
const inPage = async () => {
  const w = /** @type {any} */ (window), zz = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !w.ctTest; i++) await zz(100);
  const T = w.ctTest, K = 'Kenrith, the Returned King', men = ['Serra Angel', 'Shivan Dragon', 'Grizzly Bears', 'Llanowar Elves', 'Air Elemental', 'Solemn Simulacrum', 'Sol Ring', 'Forest', 'Island', 'Swamp', 'Mountain', 'Plains'];
  await T.startPuzzle({ app: 'spellbook-table-puzzle', name: 's', goal: 's', players: ['You', 'North', 'East', 'West'].map(name => ({ name, commander: K, life: 40, battlefield: men, hand: name === 'You' ? ['Lightning Bolt'] : [] })) });
  const t = T.table3d; t.settings({ ...T.prefs, look_three: 'on', look_threeQ: 'high' });
  for (let i = 0; i < 80 && !t.on; i++) await zz(250);
  if (!t.on) return { error: `the 3D table is off: ${t.status()}` };
  await zz(4000);
  const S = await import('/js/spells3.js'), { lookOf } = await import('/js/cardlook3.js'), { stage } = await import('/js/stage3.js');
  const small = document.createElement('canvas'), GW = 48, GH = 27; small.width = GW; small.height = GH;
  const pen = /** @type {CanvasRenderingContext2D} */ (small.getContext('2d', { willReadFrequently: true })), lin = v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  // (shrunk in halves, so every pixel counts: one step would sample a few and see card edges flicker)
  const mids = [2, 4, 8, 16].map(k => { const c = document.createElement('canvas'); c.width = Math.ceil(t.canvas.width / k); c.height = Math.ceil(t.canvas.height / k); return { c, x: /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')) }; });
  const table = Array.from({ length: 256 }, (_, i) => lin(i));
  const frameOf = t.frame; t.frame = () => {}; cancelAnimationFrame(t.raf);
  const light = () => { let from = null; for (const m of mids) { m.x.clearRect(0, 0, m.c.width, m.c.height); if (from) m.x.drawImage(from, 0, 0, m.c.width, m.c.height); else { m.x.drawImage(t.canvas, 0, 0, m.c.width, m.c.height); m.x.drawImage(t.front, 0, 0, m.c.width, m.c.height); } from = m.c; } pen.drawImage(from, 0, 0, GW, GH); const d = pen.getImageData(0, 0, GW, GH).data, o = new Float32Array(GW * GH); for (let i = 0; i < o.length; i++) o[i] = 0.2126 * table[d[i * 4]] + 0.7152 * table[d[i * 4 + 1]] + 0.0722 * table[d[i * 4 + 2]]; return o; };
  const without = WITHOUT; if (without.includes('shake')) Object.defineProperty(t.fx, 'shake', { get: () => 0, set() {} }); for (const k of ['parts', 'decals', 'rays', 'bolts', 'domes', 'lights', 'waves']) if (without.includes(k)) t.fx[k === 'parts' ? 'part' : k.slice(0, -1)] = () => {};
  /** Draws a scene of so many seconds and measures it. */
  const film = async (name, seconds, go) => {
    t.fx.clear(); t.loose = []; t.mood.a = 0; stage.heat = 0; let clock = 0; stage.now = () => clock * 1000;
    const N = seconds * 60, cell = GW * GH, high = new Float32Array(cell), low = new Float32Array(cell), way = new Int8Array(cell), turns = Array.from({ length: cell }, () => /** @type {number[]} */ ([]));
    let mean0 = 0, top = 0, worst = 0, at = 0, jump = 0; const means = [];
    for (let f = 0; f < 20; f++) { t.advance(1 / 60, false, false); t.draw(); }
    for (let f = 0; f < N; f++) {
      clock += 1 / 60; go(f); t.advance(1 / 60, false, false); t.draw(); const L = light(); let sum = 0;
      for (let i = 0; i < cell; i++) {
        const v = L[i]; sum += v; if (!f) { high[i] = low[i] = v; continue; }
        // (a change counts once it has gone a tenth from the last turning point)
        if (way[i] >= 0) { if (v > high[i]) high[i] = v; if (high[i] - v >= 0.1 && v < 0.8) { if (way[i]) turns[i].push(f); way[i] = -1; low[i] = v; if (!turns[i].length) turns[i].push(f); } if (!way[i] && v - low[i] >= 0.1 && low[i] < 0.8) { way[i] = 1; turns[i].push(f); high[i] = v; } if (!way[i] && v < low[i]) low[i] = v; }
        else { if (v < low[i]) low[i] = v; if (v - low[i] >= 0.1 && low[i] < 0.8) { way[i] = 1; high[i] = v; turns[i].push(f); } }
      }
      const m = sum / cell; if (!f) mean0 = m; means.push(m); top = Math.max(top, m);
      if (f % 6 === 0) { // the last second: flashes in each part of the screen
        const n = turns.map(q => { let k = 0; for (let i = q.length - 1; i >= 0 && q[i] > f - 60; i--) k++; return k >> 1; });
        const ww = GW / 3, hh = GH / 3; for (let y = 0; y <= GH - hh; y += 3) for (let x = 0; x <= GW - ww; x += 4) { const c = []; for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) c.push(n[(y + j) * GW + x + i]); c.sort((a, b) => b - a); const q = c[Math.floor(c.length / 4)]; if (q > worst) { worst = q; at = f / 60; } }
        await zz(0);
      }
    }
    for (let f = 6; f < means.length; f++) jump = Math.max(jump, means[f] - Math.min(...means.slice(f - 6, f)));
    return { name, flashes: worst, at, before: mean0, top, jump };
  };
  const spot = (i, k) => ({ x: t.W * (0.12 + 0.76 * ((i * 0.618 + k) % 1)), y: t.H * (0.15 + 0.7 * ((i * 0.382 + k) % 1)), z: 14 }), air = { x: t.W / 2, y: t.H / 2, z: 150 };
  const card = (school, h) => ({ ...lookOf({ name: 's', typeLine: 'Sorcery', text: '', colors: [h], cmc: 4 }), hues: [h], school }), mid = { x: t.W / 2, y: t.H / 2, z: 4 }, R = Math.hypot(t.W, t.H) * 0.5, out = [];
  const names = ['burn', 'draw', 'ramp', 'token', 'pump', 'shield', 'time', 'heal', 'copy', 'reanimate'];
  const storm = f => { if (f % 10 || f >= 500) return; const i = f / 10, h = 'WUBRG'[i % 5], room = stage.room(), b = t.boards[i % t.boards.length]; if (i % 2) S.hurl(t.fx, air, spot(i, 0.1), card('burn', h), room, () => t.fx.magic(spot(i, 0.1), h, 90, room)); else S.unfold(t.fx, card(names[(i / 2) % names.length], h), { from: air, home: spot(i, 0.3), field: { x: b.x, y: b.y, w: b.w, h: b.h }, library: b.piles.library, graveyard: b.piles.graveyard, hand: b.hand, mid, span: R }, room); };
  out.push(await film('a storm of fifty spells', 11, storm));
  out.push(await film('Wrath of God', 4, f => { if (f === 20) S.sweep(t.fx, mid, R, card('wipe', 'W'), 1); }));
  out.push(await film('a wipe in all five colors', 4, f => { if (f === 20) S.sweep(t.fx, mid, R, { ...card('wipe', 'W'), hues: ['W', 'U', 'B', 'R', 'G'] }, 1); }));
  out.push(await film('ten blows in a second and a half', 4, f => { if (f >= 20 && f < 110 && f % 9 === 2) t.fx.clash(spot(f, 0.4), [1, 0.4, 0.2], 1); }));
  out.push(await film('a combo and its portal', 5, f => { if (f === 20) t.fx.portal(mid, [0.4, 0.7, 1]); }));
  // the graphics card goes away in the middle of a storm, and comes back
  t.fx.clear(); delete stage.now; t.frame = frameOf; t.last = 0; t.raf = requestAnimationFrame(x => t.frame(x)); await zz(500);
  const seen = t.frames, take = t.gl.getExtension('WEBGL_lose_context'), beat = setInterval(() => { for (let i = 0; i < 4; i++) t.fx.magic(spot(Math.random() * 90, 0.2), 'WUBRG'[i], 90, 1); }, 60);
  await zz(400); take.loseContext(); await zz(700); const gone = t.gl.isContextLost(), life = T.game().players.map(p => p.life).join(); take.restoreContext();
  let back = 0; const t0 = performance.now(); while (performance.now() - t0 < 15000 && !back) { await zz(100); if (t.on && !t.gl.isContextLost() && t.actors.size) back = performance.now() - t0; }
  await zz(1500); clearInterval(beat); t.fx.clear(); await zz(400); cancelAnimationFrame(t.raf); t.draw(); const lit = light().reduce((a, b) => a + b, 0) / (GW * GH);
  return { out, lost: { gone, back: Math.round(back), frames: t.frames - seen, lit, same: life === T.game().players.map(p => p.life).join(), error: t.gl.getError(), broken: t.broken || '' } };
};

let ws, bad = 0;
try {
  let targets; for (let i = 0; i < 50 && !targets; i++) { await sleep(300); targets = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json()).catch(() => null); }
  ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error("can't reach Chrome")); });
  let id = 0; const wait = new Map(); ws.onmessage = m => { const d = JSON.parse(String(m.data)); if (d.id) { wait.get(d.id)?.(d.result || d); wait.delete(d.id); } };
  const send = (method, params = {}) => new Promise(res => { wait.set(++id, res); ws.send(JSON.stringify({ id, method, params })); });
  await send('Page.navigate', { url: `${base}/?uitest` }); await sleep(2500);
  const r = await send('Runtime.evaluate', { expression: `(${String(inPage).replace('WITHOUT', JSON.stringify(without))})()`, awaitPromise: true, returnByValue: true }), v = r.result?.value;
  if (!v || r.exceptionDetails) throw new Error(r.exceptionDetails?.exception?.description || 'no answer'); if (v.error) throw new Error(v.error);
  for (const s of v.out) { const ok = s.flashes <= 3; if (!ok) bad++; console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${s.name}: ${s.flashes} flashes in the worst second${s.flashes ? ` (at ${s.at.toFixed(1)} s)` : ''}; brightness of the whole screen ${s.before.toFixed(3)}, at most ${s.top.toFixed(3)}, quickest rise ${s.jump.toFixed(3)} in a tenth of a second`); }
  const l = v.lost, ok = l.gone && l.back && l.lit > 0.002 && l.same && !l.error && !l.broken; if (!ok) bad++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  graphics card lost in a storm: ${ok ? `drawing again ${l.back} ms after it came back, the game unchanged` : JSON.stringify(l)}`);
} catch (e) { bad++; console.log(`FAIL  ${e.message}`); } finally {
  try { ws?.close(); } catch { /* closed */ }
  proc.kill(); await sleep(1000); try { rmSync(profile, { recursive: true, force: true }); } catch { /* still locked */ }
}
process.exit(bad ? 1 : 0);
