// Every file from outside is on the register with its source, author, date, checksum and a licence this game may ship with
// (FX-ROADMAP section A).   node tests/assets.mjs
import { readFileSync, statSync } from 'node:fs';
import { ALLOWED, BUDGET, PLACES, REGISTER, filesIn, readRegister, sum } from '../tools/assets.mjs';

const bad = [], need = (c, m) => { if (!c) bad.push(m); }, reg = readRegister(), known = new Map(reg.files.map(f => [f.file, f]));
need(known.size === reg.files.length, 'a file is on the register twice');
const here = PLACES.flatMap(filesIn).filter(f => f !== REGISTER && !/\.txt$/.test(f));
for (const f of here) need(known.has(f), `${f} is not on the register`);
for (const f of reg.files) {
  need(here.includes(f.file), `${f.file} is on the register but not here`); if (!here.includes(f.file)) continue;
  for (const k of ['name', 'author', 'source', 'licence', 'got', 'sha256']) need(typeof f[k] === 'string' && f[k], `${f.file}: no ${k}`);
  need(ALLOWED.includes(f.licence), `${f.file}: "${f.licence}" is not a licence this game may ship with`);
  need(/^https:\/\//.test(f.source) && /^\d{4}-\d\d-\d\d$/.test(f.got), `${f.file}: source or date`); need(sum(f.file) === f.sha256, `${f.file} is not the file that was registered`);
  need(!/sonniss|pixabay/i.test(f.source), `${f.file}: its source doesn't allow raw files to be passed on`);
}
const { files } = await import('../public/js/recorded3.js'), sounds = filesIn('public/assets/sounds').filter(f => f.endsWith('.ogg')).map(f => f.slice(21, -4));
for (const f of files()) need(sounds.includes(f), `the game plays ${f}, which is not here`); for (const f of sounds) need(files().includes(f), `${f} is here but never played`);
for (const id of new Set(reg.files.filter(f => f.file.startsWith('public/assets/sounds/')).map(f => f.name))) need(filesIn('public/assets/sounds').includes(`public/assets/sounds/LICENSE-${id}.txt`), `${id}: its licence text is missing`);
const weight = filesIn('public/assets').reduce((n, f) => n + statSync(new URL(`../${f}`, import.meta.url)).size, 0); need(weight <= BUDGET, `public/assets weighs ${weight} bytes`);
const list = JSON.parse(readFileSync(new URL('../design/assets/shortlist.json', import.meta.url), 'utf8')).files;
for (const e of list) { need(ALLOWED.includes(e.licence) && /^https:\/\//.test(e.source) && e.author && e.what && e.items?.length, `shortlist ${e.id}: something is missing`); need(!e.url || (e.bytes > 0 && new URL(e.url).hostname === new URL(e.source).hostname), `shortlist ${e.id}: size or address`); }
for (const b of bad) console.log(`FAIL  ${b}`);
console.log(`Assets: ${bad.length ? `${bad.length} problems` : 'all good'} (${reg.files.length} files, ${list.length} on the shortlist, ${(weight / 1048576).toFixed(1)} of ${BUDGET / 1048576} MB).`);
process.exit(bad.length ? 1 : 0);
