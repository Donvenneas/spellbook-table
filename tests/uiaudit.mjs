// An audit of every screen (program phase 4): opens each one in headless Chrome at several sizes and in both themes, and
// measures what can be measured: text that is hard to read against its background (WCAG 4.5:1, or 3:1 for large text),
// controls without a name for screen readers, text under 11 pixels, targets under 24 pixels, and content that runs off
// the side. Pictures go to a folder. Needs a running server, not in CI.
//   node tests/uiaudit.mjs "<path to chrome.exe>" [folder for pictures] [screen name filter] [sizes: 1600x900,390x844]
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [exe, folder = '', filter = '', wanted = '1600x900,1280x720,820x1180,390x844'] = process.argv.slice(2);
if (!exe || !/chrome(\.exe)?$/i.test(exe)) { console.log('usage: node tests/uiaudit.mjs <path to chrome> [folder] [filter] [sizes]'); process.exit(2); }
const base = 'http://localhost:8777', nap = t => new Promise(r => setTimeout(r, t));
if (folder) mkdirSync(folder, { recursive: true });

const go = k => `document.querySelector('#startMenu [data-go="${k}"]').click()`;
const BOARD = `ctTest.startPuzzle({app:'spellbook-table-puzzle',name:'Audit',goal:'win',players:['You','North','East'].map((n,i)=>({name:n,commander:'Kenrith, the Returned King',life:i?20:40,battlefield:['Serra Angel','Shivan Dragon','Sol Ring','Forest','Island','Mountain','Mountain'],hand:i?[]:['Lightning Bolt','Grizzly Bears','Forest']}))})`;
/** How each screen is opened. */
const SCREENS = {
  menu: '0', profile: go('progress'), builder: go('builder'), library: go('library'), seats: go('play'), lobby: go('tables'), settings: go('display'),
  learn: go('learn'), puzzles: go('puzzles'), help: go('help'), wizard: go('wizard'), draft: go('draft'), shortcuts: go('keys'),
  collection: `${go('play')};document.getElementById('btnCollection').click()`, history: `${go('play')};document.getElementById('btnHistory').click()`,
  // (a made-up game, so the tables have rows; this browser profile is thrown away)
  profileStats: `(async()=>{(await import('/js/stats16.js')).recordHistory({at:Date.now(),id:'audit',rounds:7,winner:0,format:'modern',level:'hard',seats:[{name:'You',deck:'Burn',cmd:'',you:true,won:true,place:1,spells:9,dealt:41,life:3,colors:'R',cards:['Lightning Bolt']},{name:'North',deck:'Elves',place:2}]});${go('progress')};document.querySelector('.prog-tab[data-tab="stats"]').click()})()`,
  profileAchievements: `${go('progress')};document.querySelector('.prog-tab[data-tab="achievements"]').click()`,
  collectionCards: `(async()=>{(await import('/js/collection.js')).importCollection('4 Lightning Bolt\\n1 Sol Ring');${go('play')};document.getElementById('btnCollection').click()})()`,
  updates: go('updates'),
  table: BOARD, results: `(async()=>{await ${BOARD};const g=ctTest.game();await new Promise(r=>setTimeout(r,1500));g.finish(g.players[0],'the audit')})()`,
};

/** Runs in the page: measures the top layer that is showing. */
function measure() {
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && +s.opacity > 0.15 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && !e.closest('[aria-hidden="true"], [inert]'); };
  const top = [...document.querySelectorAll('.modal, [role="dialog"]')].filter(m => !m.hidden && vis(m)).pop() || document.querySelector('#startMenu:not([hidden])') || document.body;
  const parse = c => {
    const m = /rgba?\(([^)]+)\)/.exec(c); if (m) { const v = m[1].split(/[ ,/]+/).map(Number); return [v[0], v[1], v[2], v[3] ?? 1]; }
    const k = /color\(srgb ([^)]+)\)/.exec(c); if (k) { const v = k[1].split(/[ /]+/).map(Number); return [v[0] * 255, v[1] * 255, v[2] * 255, v[3] ?? 1]; }
    return null;
  };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const over = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  // the colors behind an element (a gradient has several), or null when a picture is behind it (then it is judged by eye)
  const behind = e => {
    const stack = []; let stops = null;
    for (let n = e; n; n = n.parentElement) { const s = getComputedStyle(n), c = parse(s.backgroundColor); if (s.backgroundImage !== 'none') { const g = /url\(/.test(s.backgroundImage) ? [] : (s.backgroundImage.match(/rgba?\([^)]+\)|color\(srgb [^)]+\)/g) || []).map(parse).filter(Boolean); if (!g.length || g.some(x => x[3] < 0.99)) { if (!g.length || g.some(x => x[3] > 0.35)) return null; } else { stops = g; break; } } if (c && c[3] > 0) { stack.push(c); if (c[3] >= 0.99) break; } }
    if (!stops && (!stack.length || stack.at(-1)[3] < 0.99)) return null;
    stack.reverse(); return (stops || [[255, 255, 255, 1]]).map(b => stack.reduce((x, c) => over(c, x), b));
  };
  const say = e => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''} "${(e.textContent || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 28)}"`;
  const out = { contrast: [], unnamed: [], small: [], tiny: [], off: [] }, seen = new Set(), put = (k, key, s) => { if (seen.has(k + key)) return; seen.add(k + key); out[k].push(s); };
  for (const e of top.querySelectorAll('*')) {
    if (!vis(e)) continue;
    const s = getComputedStyle(e), r = e.getBoundingClientRect(), key = e.tagName + e.className;
    if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1) && !e.closest('option, select')) {
      const px = parseFloat(s.fontSize); if (px < 11) put('tiny', key, `${px.toFixed(1)}px ${say(e)}`);
      const fg = parse(s.color), bg = behind(e); let dim = 1; for (let n = e; n && n !== document.body; n = n.parentElement) dim *= +getComputedStyle(n).opacity;
      if (fg && fg[3] > 0 && bg && !e.closest('[disabled], [aria-disabled="true"]')) {
        const ratio = Math.min(...bg.map(x => { const a = lum(over([fg[0], fg[1], fg[2], fg[3] * dim], x)), b = lum(x); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); })), big = px >= 24 || (px >= 18.5 && +s.fontWeight >= 700);
        if (ratio < (big ? 3 : 4.5)) put('contrast', key + s.color, `${ratio.toFixed(2)} ${say(e)}`);
      }
    }
    if (e.matches('button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=tab], [tabindex="0"]')) {
      const name = e.getAttribute('aria-label') || e.getAttribute('title') || e.textContent.trim() || (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`)?.textContent) || e.closest('label')?.textContent.trim() || (e.getAttribute('aria-labelledby') || '').split(' ').map(i => document.getElementById(i)?.textContent || '').join('') || e.getAttribute('placeholder');
      if (!name) put('unnamed', key + e.id, say(e));
      const l = e.closest('label')?.getBoundingClientRect(), after = getComputedStyle(e, '::after'), grow = after.content !== 'none' && after.position === 'absolute' ? -2 * Math.min(0, parseFloat(after.top) || 0) : 0, wide = after.content !== 'none' && after.position === 'absolute' ? -2 * Math.min(0, parseFloat(after.left) || 0) : 0;
      // (a label counts as part of its control; so does an invisible margin drawn with ::after)
      const t = { width: Math.max(r.width + wide, l?.width || 0), height: Math.max(r.height + grow, l?.height || 0) }; if ((t.width < 23.5 || t.height < 23.5) && s.display !== 'inline') put('small', key, `${Math.round(t.width)}x${Math.round(t.height)} ${say(e)}`);
    }
    if (r.right > innerWidth + 2 && !e.closest('.table-wrap')) { let held = false; for (let n = e.parentElement; n && !held; n = n.parentElement) held = /auto|scroll|hidden|clip/.test(getComputedStyle(n).overflowX); if (!held) put('off', key, `${Math.round(r.right - innerWidth)}px ${say(e)}`); }
  }
  if (document.documentElement.scrollWidth > innerWidth + 1) out.off.push(`${document.documentElement.scrollWidth - innerWidth}px the whole page`);
  return { top: top.id || String(top.className) || top.tagName, ...out };
}

/** One Chrome works through its share of the screens. */
async function worker(k, jobs, results) {
  const port = 9360 + k, profile = mkdtempSync(join(tmpdir(), 'ct-audit-'));
  const proc = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  try {
    let t; for (let i = 0; i < 60 && !t; i++) { await nap(250); t = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json()).catch(() => null); }
    const ws = new WebSocket(t.find(x => x.type === 'page').webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
    let id = 0; const w = new Map(); ws.onmessage = m => { const d = JSON.parse(String(m.data)); w.get(d.id)?.(d.result); w.delete(d.id); };
    const send = (method, params = {}) => /** @type {Promise<any>} */ (new Promise((ok, no) => { const i = ++id, x = setTimeout(() => no(new Error(`${method} took over 25 s`)), 25000); w.set(i, r => { clearTimeout(x); ok(r); }); ws.send(JSON.stringify({ id: i, method, params })); }));
    const ev = expression => send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    for (let j; (j = jobs.shift());) {
      const [name, size, theme] = j, [W, H] = size.split('x').map(Number);
      try {
        await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 600 });
        await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
        await send('Page.navigate', { url: `${base}/?uitest` }); await nap(300);
        await ev(`(async()=>{for(let i=0;i<120&&!window.ctTest;i++) await new Promise(r=>setTimeout(r,100));})()`);
        const r0 = await ev(SCREENS[name]); if (r0?.exceptionDetails) throw new Error(r0.exceptionDetails.exception?.description?.split('\n')[0] || 'failed to open');
        await nap(name === 'results' ? 4500 : name === 'table' ? 2500 : name === 'builder' ? 4000 : 1300);
        const r = (await ev(`(${measure})()`)).result?.value; if (!r) throw new Error('not measured');
        results.push({ name, size, theme, ...r });
        if (folder) writeFileSync(join(folder, `${name}-${size}-${theme}.jpg`), Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 72 })).data, 'base64'));
      } catch (e) { results.push({ name, size, theme, failed: `${name} ${size} ${theme}: ${e.message}` }); }
    }
    ws.close();
  } finally { proc.kill(); await nap(600); try { rmSync(profile, { recursive: true, force: true }); } catch { /* still closing */ } }
}

const jobs = Object.keys(SCREENS).filter(n => n.includes(filter)).flatMap(n => wanted.split(',').flatMap(s => ['light', 'dark'].map(t => [n, s, t]))), n = jobs.length;
/** @type {any[]} */ const results = [];
await Promise.all(Array.from({ length: Math.min(6, n) }, (_, k) => worker(k, jobs, results)));
let total = 0;
for (const [k, title] of Object.entries({ contrast: 'hard to read', unnamed: 'no name', tiny: 'text under 11px', small: 'target under 24px', off: 'runs off the side' })) {
  const at = new Map();
  for (const r of results) for (const x of r[k] || []) { const key = x.replace(/^[\d.x]+(px)? /, ''); if (!at.has(key)) at.set(key, { x, where: new Set() }); at.get(key).where.add(`${r.name} ${r.size.split('x')[0]}${r.theme[0]}`); }
  if (!at.size) continue;
  total += at.size; console.log(`\n${title}: ${at.size}`);
  for (const { x, where } of at.values()) console.log(`  ${x}  [${[...where].slice(0, 3).join(', ')}${where.size > 3 ? ` +${where.size - 3}` : ''}]`);
}
for (const r of results) if (r.failed) { total++; console.log(`FAILED ${r.failed}`); }
console.log(`\n${n} views of ${new Set(results.map(r => r.name)).size} screens: ${total} findings.`);
process.exit(total ? 1 : 0);
