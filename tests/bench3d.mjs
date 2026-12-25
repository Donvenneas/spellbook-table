// How fast the 3D table draws, measured in an installed Chrome (headless, throwaway profile). Not in CI: it needs a real
// graphics card and a running server. Numbers for reports, not pass or fail.
//   node tests/bench3d.mjs "C:\Program Files\Google\Chrome\Application\chrome.exe" [http://localhost:8777] [levels: ultra,high,medium,low]
// Each frame is timed until the graphics card has finished it (a pixel is read back), so the numbers don't depend on the
// screen's own refresh rate. Only Chrome is accepted (the project's rules).
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

const [exe, base = 'http://localhost:8777', levels = 'high,medium,low'] = process.argv.slice(2);
if (!exe || !/^(google-)?chrom(e|ium)(\.exe)?$/i.test(basename(exe))) { console.log('usage: node tests/bench3d.mjs <path to Chrome> [address] [levels]'); process.exit(2); }
const sleep = t => new Promise(r => setTimeout(r, t));
const profile = mkdtempSync(join(tmpdir(), 'ct-bench-')), port = 9351;
const proc = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--window-size=1920,1080', '--enable-precise-memory-info', '--js-flags=--expose-gc', 'about:blank'], { stdio: 'ignore' });

// Runs in the page: four boards of real cards, then three scenes of 150 frames each
const inPage = async levels => {
  const w = /** @type {any} */ (window), zz = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !w.ctTest; i++) await zz(100);
  const T = w.ctTest, K = 'Kenrith, the Returned King';
  const board = ['Serra Angel', 'Shivan Dragon', 'Grizzly Bears', 'Llanowar Elves', 'Air Elemental', 'Sol Ring', 'Birds of Paradise', 'Solemn Simulacrum', 'Forest', 'Island', 'Swamp', 'Mountain', 'Plains', 'Forest', 'Island'];
  await T.startPuzzle({ app: 'spellbook-table-puzzle', name: 'bench', goal: 'bench', players: ['You', 'North', 'East', 'West'].map(name => ({ name, commander: K, life: 40, battlefield: board, hand: name === 'You' ? ['Lightning Bolt', 'Counterspell', 'Giant Growth'] : [] })) });
  await zz(5000);
  const t = T.table3d, out = [];
  if (!t.on) return { error: `the 3D table is off: ${t.status()}` };
  const gl = t.gl, info = gl.getExtension('WEBGL_debug_renderer_info'), px = new Uint8Array(4);
  let calls = 0;
  for (const k of ['drawElements', 'drawArrays', 'drawArraysInstanced', 'drawElementsInstanced']) { const f = gl[k].bind(gl); gl[k] = (...a) => { calls++; return f(...a); }; }
  cancelAnimationFrame(t.raf); t.frame = () => {};
  const run = (n, before) => {
    const ms = []; calls = 0; let most = 0;
    for (let i = 0; i < n; i++) { before?.(i); const a = performance.now(); t.last = 1; t.time += 1 / 60; t.advance(1 / 60, false, false); t.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - a); most = Math.max(most, t.fx.parts.length); }
    ms.sort((a, b) => a - b);
    return { mean: ms.reduce((a, b) => a + b, 0) / n, p95: ms[Math.floor(n * 0.95)], calls: Math.round(calls / n), parts: most };
  };
  const spot = () => ({ x: t.W * Math.random(), y: t.H * Math.random(), z: 10 });
  for (const level of levels) {
    if (t.preset) t.preset(level); else { t.quality = level; t.level = level; }
    t.targets = null; t.size(); run(20);
    const quiet = run(150);
    const storm = run(150, i => { if (i % 6 === 0) t.fx.magic(spot(), 'WUBRG'[(i / 6) % 5], 90, 1); if (i % 15 === 0) t.fx.clash(spot(), [1, 0.4, 0.2], 1); });
    t.fx.clear();
    const men = [...t.actors.values()].filter(a => a.o?.fx?.type?.creature && a.slot.startsWith('battlefield')), keep = new Map(t.actors);
    const wipe = run(150, i => { if (i === 5) for (const a of men) t.moved({ iid: a.iid, owner: a.o.owner, from: 'battlefield', to: 'graveyard', died: true }); });
    t.fx.clear(); t.loose = []; t.actors = keep; t.dirty = true;
    out.push({ level, size: `${t.targets.w}x${t.targets.h}`, quiet, storm, wipe });
  }
  // do long games leave anything behind? (3,000 frames of the busiest scene)
  w.gc?.(); const m0 = w.performance.memory?.usedJSHeapSize || 0;
  for (let k = 0; k < 10; k++) { run(300, i => { if (i % 6 === 0) t.fx.magic(spot(), 'WUBRG'[(i / 6) % 5], 90, 1); }); await zz(0); }
  t.fx.clear(); run(5); await zz(200); w.gc?.();
  return { card: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '?', actors: t.actors.size, out, heapMB: ((w.performance.memory?.usedJSHeapSize || 0) - m0) / 1048576, textures: t.tex.size, left: [t.fx.parts.length, t.fx.decals.length, t.fx.lights.length, t.loose.length], error: gl.getError() ? 'WebGL error' : '' };
};

let ws;
try {
  let targets;
  for (let i = 0; i < 50 && !targets; i++) { await sleep(300); targets = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json()).catch(() => null); }
  ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error("can't reach Chrome")); });
  let id = 0; const wait = new Map();
  ws.onmessage = m => { const d = JSON.parse(String(m.data)); if (d.id) { wait.get(d.id)?.(d.result || d); wait.delete(d.id); } };
  const send = (method, params = {}) => new Promise(res => { wait.set(++id, res); ws.send(JSON.stringify({ id, method, params })); });
  await send('Page.navigate', { url: `${base}/?uitest` }); await sleep(2500);
  const r = await send('Runtime.evaluate', { expression: `(${inPage})(${JSON.stringify(levels.split(','))})`, awaitPromise: true, returnByValue: true });
  const v = r.result?.value; if (!v || r.exceptionDetails) throw new Error(r.exceptionDetails?.exception?.description || 'no answer');
  if (!v.out) throw new Error(v.error);
  console.log(`${v.card}\n${v.actors} cards on four boards`);
  console.log('level    picture      scene    mean ms  95% ms  frames/s possible  draw calls  particles');
  for (const l of v.out) for (const k of ['quiet', 'storm', 'wipe']) { const s = l[k]; console.log(`${l.level.padEnd(8)} ${l.size.padEnd(12)} ${k.padEnd(8)} ${s.mean.toFixed(2).padStart(7)} ${s.p95.toFixed(2).padStart(7)} ${String(Math.round(1000 / s.mean)).padStart(18)} ${String(s.calls).padStart(11)} ${String(s.parts).padStart(10)}`); }
  console.log(`after 3,000 more busy frames: memory ${v.heapMB >= 0 ? '+' : ''}${v.heapMB.toFixed(1)} MB, ${v.textures} pictures kept, left over: ${v.left.join('/')} (particles/marks/lights/cards)${v.error ? `, ${v.error}` : ''}`);
} catch (e) { console.log(`FAIL  ${e.message}`); process.exitCode = 1; } finally {
  try { ws?.close(); } catch { /* closed */ }
  proc.kill(); await sleep(1200);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* still locked */ }
}
