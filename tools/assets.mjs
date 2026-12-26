// Files from outside (FX-ROADMAP section A). Nothing is fetched unless it is on design/assets/shortlist.json and the owner has said
// yes to it: node tools/assets.mjs            what is on the shortlist, and what is here
//            node tools/assets.mjs get <folder> <id> …          fetches those zips into a new folder (never into the game)
//            node tools/assets.mjs surface <chrome.exe> <zip> <id> [size]   makes the game's two pictures from an ambientCG zip:
//              <id>.webp the color with its shade in it, <id>-map.webp red and green the normal, blue the roughness; checks the seam;
//              writes public/assets/surfaces and the register
//            node tools/assets.mjs sounds <zip> <id> <name> …   takes those recordings out of a zip, unchanged, with the pack's licence;
//              the game trims and levels them itself (public/js/recorded3.js)
//            node tools/assets.mjs register       works the checksums out again
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readZip } from './check-build.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), at = f => join(root, f);
export const REGISTER = 'public/assets/register.json';
/** Licences this game may ship with (3005): no NC, ND, SA or unknown ones. */
export const ALLOWED = ['CC0 1.0', 'CC BY 3.0', 'CC BY 4.0', 'OGA-BY 3.0', 'OFL 1.1'];
/** Where every file must be on the register. */
export const PLACES = ['public/assets', 'public/fonts', 'public/skins/fonts', 'public/skins/icons', 'public/skins/textures'];
/** The most that public/assets may weigh, in bytes (3015). */
export const BUDGET = 40 * 1048576;
/** (text files: the same whatever the line endings of this copy) @param {string} f */
export const sum = f => { const b = readFileSync(at(f)); return createHash('sha256').update(/\.(?:svg|txt|json)$/.test(f) ? b.toString('utf8').replaceAll('\r\n', '\n') : b).digest('hex'); };
/** @param {string} dir @returns {string[]} */
export const filesIn = dir => (existsSync(at(dir)) ? readdirSync(at(dir), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? filesIn(`${dir}/${e.name}`) : [`${dir}/${e.name}`])) : []);
export const readRegister = () => JSON.parse(readFileSync(at(REGISTER), 'utf8'));
const save = r => { r.files.sort((a, b) => (a.file < b.file ? -1 : 1)); writeFileSync(at(REGISTER), `{\n "about": ${JSON.stringify(r.about)},\n "files": [\n${r.files.map(f => `  ${JSON.stringify(f)}`).join(',\n')}\n ]\n}\n`); };
const today = () => new Date().toISOString().slice(0, 10);

/** Runs a function in a throwaway Chrome. @param {string} exe @param {Function} f @param {any} arg */
export async function inChrome(exe, f, arg) {
  if (!/^(google-)?chrom(e|ium)(\.exe)?$/i.test(basename(exe))) throw new Error('only Chrome or Chromium');
  const profile = mkdtempSync(join(tmpdir(), 'ct-asset-')), port = 9500 + (process.pid % 300), nap = t => new Promise(r => setTimeout(r, t));
  const proc = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    let t; for (let i = 0; i < 60 && !t; i++) { await nap(200); t = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json()).catch(() => null); }
    const ws = new WebSocket(t.find(x => x.type === 'page').webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
    const r = await new Promise(ok => { ws.onmessage = m => ok(JSON.parse(String(m.data)).result); ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: `(${f})(${JSON.stringify(arg)})`, awaitPromise: true, returnByValue: true } })); });
    ws.close(); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value;
  } finally { proc.kill(); await nap(800); try { rmSync(profile, { recursive: true, force: true }); } catch { /* still locked */ } }
}
/** (in the page) color, normal, roughness and shade become two pictures. */
async function pack({ color, normal, rough, shade, size }) {
  const read = async src => { if (!src) return null; const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, size, size); return x.getImageData(0, 0, size, size); };
  const [C, N, R, A] = [await read(color), await read(normal), await read(rough), await read(shade)], M = new ImageData(size, size); let light = 0;
  for (let i = 0; i < C.data.length; i += 4) {
    const a = A ? 0.45 + 0.55 * A.data[i] / 255 : 1; for (let k = 0; k < 3; k++) C.data[i + k] *= a;
    light += (C.data[i] * 0.3 + C.data[i + 1] * 0.59 + C.data[i + 2] * 0.11) / 255;
    M.data[i] = N ? N.data[i] : 128; M.data[i + 1] = N ? N.data[i + 1] : 128; M.data[i + 2] = R ? R.data[i] : 180; M.data[i + 3] = 255;
  }
  // the step from one edge to the other, against the steps inside: much more is a visible seam
  const step = (x0, y0, x1, y1) => { const i = (y0 * size + x0) * 4, j = (y1 * size + x1) * 4; return Math.abs(C.data[i] - C.data[j]) + Math.abs(C.data[i + 1] - C.data[j + 1]) + Math.abs(C.data[i + 2] - C.data[j + 2]); };
  let edge = 0, inside = 0; for (let k = 0; k < size; k++) { edge += step(0, k, size - 1, k) + step(k, 0, k, size - 1); for (let m = 1; m < 8; m++) { const q = Math.floor(size * m / 8); inside += (step(q, k, q - 1, k) + step(k, q, k, q - 1)) / 7; } }
  const out = (d, q) => { const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').putImageData(d, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; };
  return { color: out(C, 0.82), map: out(M, 0.88), light: light / (size * size), seam: edge / Math.max(1, inside) };
}
/** One of ambientCG's pictures inside its zip, as a data address. */
const inZip = (z, end) => { const n = [...z.keys()].find(k => k.endsWith(`_${end}.jpg`)); return n ? `data:image/jpeg;base64,${z.get(n)().toString('base64')}` : ''; };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, ...a] = process.argv.slice(2), list = JSON.parse(readFileSync(at('design/assets/shortlist.json'), 'utf8')).files, reg = readRegister();
  if (cmd === 'get') {
    const [dir, ...ids] = a; if (!dir || !ids.length) throw new Error('which folder, and which files?'); mkdirSync(dir, { recursive: true });
    for (const id of ids) {
      const e = list.find(x => x.id === id); if (!e?.url) throw new Error(`${id} is not on the shortlist, or is one to fetch by hand`); if (!ALLOWED.includes(e.licence)) throw new Error(`${id}: ${e.licence}`);
      const r = await fetch(e.url); if (!r.ok) throw new Error(`${id}: ${r.status}`); const b = Buffer.from(await r.arrayBuffer());
      if (Math.abs(b.length - e.bytes) > e.bytes * 0.02) throw new Error(`${id}: ${b.length} bytes, the source said ${e.bytes}`); writeFileSync(join(dir, `${id}.zip`), b); console.log(`${id}: ${(b.length / 1e6).toFixed(1)} MB`);
    }
  } else if (cmd === 'surface') {
    const [exe, zip, id, size = '1024'] = a, e = list.find(x => x.id === id); if (!e) throw new Error(`${id} is not on the shortlist`);
    const z = readZip(zip), color = inZip(z, 'Color'); if (!color) throw new Error('no color picture in this zip');
    const r = await inChrome(exe, pack, { color, normal: inZip(z, 'NormalGL'), rough: inZip(z, 'Roughness'), shade: inZip(z, 'AmbientOcclusion'), size: +size });
    if (r.seam > 1.8) throw new Error(`${id} does not tile: the step at its edge is ${r.seam.toFixed(1)} times those inside`);
    const name = id.toLowerCase(), put = (f, d) => { mkdirSync(at('public/assets/surfaces'), { recursive: true }); const p = `public/assets/surfaces/${f}`; writeFileSync(at(p), Buffer.from(d, 'base64')); reg.files = reg.files.filter(x => x.file !== p); reg.files.push({ file: p, name: id, what: e.what, author: e.author, source: e.source, licence: e.licence, got: today(), light: +r.light.toFixed(3), sha256: sum(p) }); return readFileSync(at(p)).length; };
    const n = put(`${name}.webp`, r.color) + put(`${name}-map.webp`, r.map); save(reg); console.log(`${id}: ${(n / 1024).toFixed(0)} KB, light ${r.light.toFixed(2)}, seam ${r.seam.toFixed(2)}`);
  } else if (cmd === 'sounds') {
    const [zip, id, ...names] = a, e = list.find(x => x.id === id); if (!e) throw new Error(`${id} is not on the shortlist`); if (!names.length) throw new Error('which recordings?');
    const z = readZip(zip), dir = 'public/assets/sounds', lic = [...z.keys()].find(k => /licen[cs]e[^/]*\.txt$/i.test(k)), words = lic ? z.get(lic)().toString('utf8') : '';
    if (!/CC0|Creative Commons Zero/i.test(words)) throw new Error(`${id}: its own licence file does not say CC0`); mkdirSync(at(dir), { recursive: true }); let n = 0;
    for (const name of names) {
      const k = [...z.keys()].find(x => x.endsWith(`/${name}.ogg`)); if (!k || !/^[a-z0-9-]+$/.test(name)) throw new Error(`no ${name} in this zip`); const b = z.get(k)(); if (b.toString('latin1', 0, 4) !== 'OggS') throw new Error(`${name} is not an Ogg file`);
      const p = `${dir}/${name}.ogg`; writeFileSync(at(p), b); n += b.length; reg.files = reg.files.filter(x => x.file !== p); reg.files.push({ file: p, name: id, what: name.replaceAll('-', ' '), author: e.author, source: e.source, licence: e.licence, got: today(), sha256: sum(p) });
    }
    writeFileSync(at(`${dir}/LICENSE-${id}.txt`), words.trim().replace(/[ \t\r]+$/gm, '') + '\n'); save(reg); console.log(`${names.length} recordings, ${(n / 1024).toFixed(0)} KB`);
  } else if (cmd === 'register') { for (const f of reg.files) f.sha256 = sum(f.file); save(reg); console.log(`${reg.files.length} files`); } else {
    for (const e of list) console.log(`${reg.files.some(f => f.name === e.id) ? 'here   ' : 'not yet'}  ${e.id.padEnd(12)} ${e.bytes ? `${(e.bytes / 1e6).toFixed(1)} MB` : 'by hand'.padEnd(6)}  ${e.licence}  ${e.what}`);
    console.log(`public/assets: ${(filesIn('public/assets').reduce((n, f) => n + readFileSync(at(f)).length, 0) / 1048576).toFixed(1)} of ${BUDGET / 1048576} MB`);
  }
}
