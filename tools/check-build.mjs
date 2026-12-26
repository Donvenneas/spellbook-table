// Is the shareable zip complete and clean? (Round 15, Phase 11) Reads the zip itself, without unpacking it, and checks what a player
// would get: node tools/check-build.mjs "<zip>". make-shareable-zip.ps1 runs it at the end. Exit code 1 with the reasons when not.
import { readFileSync } from 'node:fs';
import { inflateRawSync, gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { posix } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Every file of a zip: name → its bytes (checked against the zip's own checksum) @param {string} file @returns {Map<string, () => Buffer>} */
export function readZip(file) {
  const b = readFileSync(file);
  let e = b.length - 22;
  while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not a zip, or cut off');
  const n = b.readUInt16LE(e + 10); let p = b.readUInt32LE(e + 16);
  const out = new Map();
  for (let i = 0; i < n; i++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error('damaged zip');
    const how = b.readUInt16LE(p + 10), crc = b.readUInt32LE(p + 16), size = b.readUInt32LE(p + 20), full = b.readUInt32LE(p + 24), nl = b.readUInt16LE(p + 28), at = b.readUInt32LE(p + 42);
    const name = b.toString('utf8', p + 46, p + 46 + nl);
    out.set(name, () => {
      const s = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28), raw = b.subarray(s, s + size), d = how === 8 ? inflateRawSync(raw) : raw;
      if (d.length !== full || crc32(d) !== crc) throw new Error(`${name} is damaged`);
      return d;
    });
    p += 46 + nl + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return out;
}
const T = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (/** @type {Buffer} */ d) => { let c = 0xffffffff; for (const x of d) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

/** @param {string} zip @returns {{ problems: string[], notes: string[] }} */
export function checkBuild(zip) {
  const problems = [], notes = [], z = readZip(zip), names = [...z.keys()];
  const need = (/** @type {any} */ c, /** @type {string} */ what) => { if (!c) problems.push(what); };
  const tops = new Set(names.map(n => n.split('/')[0]));
  need(tops.size === 1 && tops.has('Spellbook Table'), `one top folder "Spellbook Table" (found ${[...tops].join(', ')})`);
  const files = new Map(names.map(n => [n.slice(n.indexOf('/') + 1), /** @type {() => Buffer} */ (z.get(n))]));
  const text = (/** @type {string} */ f) => files.get(f)?.().toString('utf8') ?? '';
  // whole: every file unpacks to its checksum
  for (const [f, get] of files) { try { get(); } catch (err) { problems.push(`${f}: ${/** @type {Error} */ (err).message}`); } }
  // complete
  for (const f of ['Spellbook Table.exe', 'start.bat', 'server.ps1', 'server.py', 'start.sh', 'Start Spellbook Table.command', 'VERSION', 'README.md', 'cache/MagicCompRules.txt', 'public/index.html', 'public/play.html', 'public/js/main.js',
    'public/data/help.json', 'public/data/whatsnew.json', 'public/cards/default-cards.jsonl.gz', ...['README', 'INSTALL', 'KNOWN-ISSUES', 'VERSIONS', 'ARCHITECTURE', 'DEVELOPER', 'LICENSES'].map(n => `docs/${n}.md`)]) need(files.has(f), `missing: ${f}`);
  const base = 'public/', seen = new Set();
  const asset = (/** @type {string} */ from, /** @type {string} */ to) => {
    if (/^(?:[a-z]+:|\/\/|#|\/api\/)/i.test(to) || /[${}]/.test(to)) return;
    const f = to.startsWith('/') ? base + to.slice(1) : posix.join(posix.dirname(from), to), clean = f.replace(/[?#].*$/, '');
    seen.add(clean); need(files.has(clean), `${from} uses ${to}, which is not in the zip`);
  };
  for (const f of files.keys()) {
    if (!f.startsWith(base)) continue;
    if (/\.js$/.test(f)) for (const m of text(f).matchAll(/^\s*(?:import|export)\b[^'"`;]*?from\s*['"](\.[^'"]+)['"]|^\s*import\s*['"](\.[^'"]+)['"]|\bimport\(\s*['"](\.[^'"]+)['"]\s*\)|new URL\(\s*['"](\.[^'"]+)['"]\s*,\s*import\.meta/gm)) asset(f, m[1] || m[2] || m[3] || m[4]);
    if (/\.html$/.test(f)) for (const m of text(f).matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)="([^"]+)"/g)) asset(f, m[1]);
    if (/\.css$/.test(f)) for (const m of text(f).matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) asset(f, m[1]);
  }
  notes.push(`${files.size} files, ${seen.size} linked files found`);
  // right version, and the parts made at build time belong to it
  const version = text('VERSION').trim();
  need(/^\d+\.\d+\.\d+$/.test(version), `VERSION is "${version}"`);
  try { need(JSON.parse(text('public/data/whatsnew.json')).version === version, "What's new is from another version (node tools/whatsnew.mjs)"); } catch { problems.push('whatsnew.json can\'t be read'); }
  try { need(JSON.parse(text('public/data/help.json')).sections.length > 20, 'Help is nearly empty (node tools/help.mjs)'); } catch { problems.push('help.json can\'t be read'); }
  need(text('docs/VERSIONS.md').includes(`| ${version} |`), `docs/VERSIONS.md has no line for ${version}`);
  need(text('docs/KNOWN-ISSUES.md').includes(version), `docs/KNOWN-ISSUES.md is not about ${version}`);
  // the .exe is built from this source: every call of its source is in it, and the other servers answer the same ones
  const calls = (/** @type {string} */ s) => [...new Set([...s.matchAll(/['"](\/api\/[a-z0-9]+\/?)['"]/g)].map(m => m[1]))].sort(), exe = files.get('Spellbook Table.exe')?.() || Buffer.alloc(0), src = calls(text('launcher/SpellbookTable.cs'));
  for (const c of src) need(exe.includes(Buffer.from(c, 'utf16le')), `Spellbook Table.exe is older than its source: no ${c} (launcher\\build.ps1)`);
  for (const s of ['server.ps1', 'server.py']) for (const c of src) need(calls(text(s)).includes(c), `${s} has no ${c}`);
  try { const cards = gunzipSync(files.get('public/cards/default-cards.jsonl.gz')?.() || Buffer.alloc(0)).toString('utf8').split('\n').length; need(cards > 30000, `only ${cards} cards`); notes.push(`${cards} cards`); } catch { problems.push('the card database can\'t be unpacked'); }
  // clean
  for (const f of files.keys()) need(!/^(?:data|tests|\.git|\.claude|\.github)(?:\/|$)|^public\/roles\/|(?:^|\/)spellbook-backup-[^/]*\.json$|\.(?:log|tmp|docx|pdf|pem|key|env)$/i.test(f), `should not be in the zip: ${f}`);
  for (const f of files.keys()) if (/\.(?:js|html|css|md|json|py|ps1|cs|bat|sh|command)$/.test(f)) { const m = text(f).match(/[A-Z]:\\+Users\\+(?!<|\.\.\.|you\b|name\b)[\w.-]+/i); need(!m, `${f} names a home folder: ${m?.[0]}`); }
  // licences and the notice
  for (const d of ['public/fonts/', 'public/skins/fonts/']) for (const f of files.keys()) if (f.startsWith(d) && f.endsWith('.woff2')) { const stem = f.slice(d.length, -6).replace(/[^a-z]/gi, '').toLowerCase().slice(0, 8); need([...files.keys()].some(x => x.startsWith(d) && x.endsWith('.txt') && x.slice(d.length, -4).replace(/^(?:OFL|LICENSE)-/, '').replace(/[^a-z]/gi, '').toLowerCase().startsWith(stem)), `no licence beside ${f}`); }
  for (const f of ['public/index.html', 'public/play.html', 'README.md', 'docs/LICENSES.md']) need(/Not approved\/endorsed by Wizards/.test(text(f).replace(/\s+/g, ' ')), `${f} does not say the game is unofficial`);
  notes.push(`version ${version}`, `SHA-256 ${createHash('sha256').update(readFileSync(zip)).digest('hex')}`);
  return { problems, notes };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) { console.log('usage: node tools/check-build.mjs "<zip>"'); process.exit(2); }
  const { problems, notes } = checkBuild(process.argv[2]);
  for (const p of problems) console.log(`FAIL  ${p}`);
  console.log(`Build check: ${problems.length ? `${problems.length} problems` : 'passed'} (${notes.join(', ')}).`);
  process.exit(problems.length ? 1 : 0);
}
