// How fast the 3D table draws, measured in an installed Chrome (headless, throwaway profile). Not in CI: it needs a real
// graphics card and a running server. Numbers for reports, not pass or fail.
//   node tests/bench3d.mjs "C:\Program Files\Google\Chrome\Application\chrome.exe" [http://localhost:8777] [levels: ultra,high,medium,low] [--as gl|software] [--size 1366x768]
// --as gl draws through OpenGL instead of Direct3D (another driver path); --as software draws on the processor alone,
// the worst case; --size sets the window, to stand in for a smaller or larger screen.
// Each frame is timed until the graphics card has finished it (a pixel is read back), so the numbers don't depend on the
// screen's own refresh rate. Only Chrome is accepted (the project's rules).
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

const argv = process.argv.slice(2), opt = name => { const i = argv.indexOf(name); return i < 0 ? '' : argv.splice(i, 2)[1]; };
// --cards 200 (or 400): that many permanents on the four boards; --history <file>: adds this run to the file and warns when a level
// got 15% slower than the last run on the same card, size and board
const as = opt('--as'), many = Math.min(800, +opt('--cards') || 0), history = opt('--history'), size = (opt('--size') || '1920x1080').replace('x', ',');
const PATHS = { gl: ['--use-angle=gl'], software: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
const [exe, base = 'http://localhost:8777', levels = 'high,medium,low'] = argv;
if (!exe || !/^(google-)?chrom(e|ium)(\.exe)?$/i.test(basename(exe))) { console.log('usage: node tests/bench3d.mjs <path to Chrome> [address] [levels]'); process.exit(2); }
const sleep = t => new Promise(r => setTimeout(r, t));
const profile = mkdtempSync(join(tmpdir(), 'ct-bench-')), port = 9351;
const proc = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', `--window-size=${size}`, ...(PATHS[as] || []), '--enable-precise-memory-info', '--js-flags=--expose-gc', 'about:blank'], { stdio: 'ignore' });

// Runs in the page: four boards of real cards, then three scenes of 150 frames each
/** (filled in by the script) @type {number} */ let MANY;
const inPage = async (levels, frames) => {
  const w = /** @type {any} */ (window), zz = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !w.ctTest; i++) await zz(100);
  const T = w.ctTest, K = 'Kenrith, the Returned King';
  const board = ['Serra Angel', 'Shivan Dragon', 'Grizzly Bears', 'Llanowar Elves', 'Air Elemental', 'Sol Ring', 'Birds of Paradise', 'Solemn Simulacrum', 'Forest', 'Island', 'Swamp', 'Mountain', 'Plains', 'Forest', 'Island'];
  if (MANY) for (let i = board.length; i < Math.round(MANY / 4); i++) board.push(board[i % 15]);
  await T.startPuzzle({ app: 'spellbook-table-puzzle', name: 'bench', goal: 'bench', players: ['You', 'North', 'East', 'West'].map(name => ({ name, commander: K, life: 40, battlefield: board, hand: name === 'You' ? ['Lightning Bolt', 'Counterspell', 'Giant Growth'] : [] })) });
  await zz(5000);
  const t = T.table3d, out = [];
  if (!t.on) { t.settings({ ...T.prefs, look_three: 'on' }); await zz(1500); } // (Auto stays flat without a graphics card)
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
    t.targets = null; t.size(); run(Math.min(20, frames));
    const quiet = run(frames);
    const storm = run(frames, i => { if (i % 6 === 0) t.fx.magic(spot(), 'WUBRG'[(i / 6) % 5], 90, 1); if (i % 15 === 0) t.fx.clash(spot(), [1, 0.4, 0.2], 1); });
    t.fx.clear();
    const men = [...t.actors.values()].filter(a => a.o?.fx?.type?.creature && a.slot.startsWith('battlefield')), keep = new Map(t.actors);
    const wipe = run(frames, i => { if (i === 5) for (const a of men) t.moved({ iid: a.iid, owner: a.o.owner, from: 'battlefield', to: 'graveyard', died: true }); });
    t.fx.clear(); t.loose = []; t.actors = keep; t.dirty = true;
    out.push({ level, size: `${t.targets.w}x${t.targets.h}`, quiet, storm, wipe });
  }
  // do long games leave anything behind? (3,000 frames of the busiest scene)
  w.gc?.(); const m0 = w.performance.memory?.usedJSHeapSize || 0;
  for (let k = 0; k < (frames < 150 ? 0 : 10); k++) { run(300, i => { if (i % 6 === 0) t.fx.magic(spot(), 'WUBRG'[(i / 6) % 5], 90, 1); }); await zz(0); }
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
  const r = await send('Runtime.evaluate', { expression: `(${String(inPage).replaceAll('MANY', String(many))})(${JSON.stringify(levels.split(','))}, ${as === 'software' ? 12 : 150})`, awaitPromise: true, returnByValue: true });
  const v = r.result?.value; if (!v || r.exceptionDetails) throw new Error(r.exceptionDetails?.exception?.description || 'no answer');
  if (!v.out) throw new Error(v.error);
  console.log(`${v.card}\n${v.actors} cards on four boards`);
  console.log('level    picture      scene    mean ms  95% ms  frames/s possible  draw calls  particles');
  for (const l of v.out) for (const k of ['quiet', 'storm', 'wipe']) { const s = l[k]; console.log(`${l.level.padEnd(8)} ${l.size.padEnd(12)} ${k.padEnd(8)} ${s.mean.toFixed(2).padStart(7)} ${s.p95.toFixed(2).padStart(7)} ${String(Math.round(1000 / s.mean)).padStart(18)} ${String(s.calls).padStart(11)} ${String(s.parts).padStart(10)}`); }
  console.log(`after ${as === 'software' ? 'no' : '3,000'} more busy frames: memory ${v.heapMB >= 0 ? '+' : ''}${v.heapMB.toFixed(1)} MB, ${v.textures} pictures kept, left over: ${v.left.join('/')} (particles/marks/lights/cards)${v.error ? `, ${v.error}` : ''}`);
  if (history) {
    /** @type {{ card: string, size: string, cards: number, version: string, made: string, ms: Record<string, number[]> }[]} */ let runs = [];
    try { runs = JSON.parse(readFileSync(history, 'utf8')); } catch { /* the first one */ }
    const now = { card: v.card, size, cards: v.actors, version: readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim(), made: new Date().toISOString().slice(0, 10), ms: Object.fromEntries(v.out.map(l => [l.level, ['quiet', 'storm', 'wipe'].map(k => +l[k].mean.toFixed(2))])) };
    const same = runs.filter(r => r.card === now.card && r.size === now.size && r.cards === now.cards).slice(-3), last = same.at(-1); let slower = 0;
    // (against the middle of the last three: single runs of the same version differ by up to 40%)
    const usual = (l, i) => { const a = same.map(r => r.ms[l]?.[i]).filter(Boolean).sort((x, y) => x - y); return a[a.length >> 1]; };
    if (last) for (const [l, ms] of Object.entries(now.ms)) ms.forEach((x, i) => { const was = usual(l, i); if (was && x > was * 1.15 && x - was > 0.3) { slower++; console.log(`WARNING  ${l}, ${['quiet', 'storm', 'wipe'][i]}: ${x} ms, was ${was} ms in ${last.version} (${Math.round((x / was - 1) * 100)}% slower)`); } });
    console.log(last ? slower ? 'Slower than last time: run it again alone before believing it.' : `No level is 15% slower than in ${last.version}.` : 'First run on this graphics card, size and board.');
    runs.push(now); writeFileSync(history, `[\n${runs.slice(-60).map(r => JSON.stringify(r)).join(',\n')}\n]\n`);
  }
} catch (e) { console.log(`FAIL  ${e.message}`); process.exitCode = 1; } finally {
  try { ws?.close(); } catch { /* closed */ }
  proc.kill(); await sleep(1200);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* still locked */ }
}
