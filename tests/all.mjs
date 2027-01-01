// Every Node suite CI runs, in parallel: node tests/all.mjs [name filter] [--jobs N] [--json file]
// The list is read from .github/workflows/selftest.yml, so the two can't drift apart. Golden games run in 12 parts.
// Exit code 1 when any suite fails; the last lines of a failed suite are printed.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const jobs = Math.max(1, Number(opt('--jobs')) || Math.max(2, Math.floor(cpus().length * 0.6)));
const json = opt('--json');
const filter = args[0] || '';

const yml = readFileSync(join(root, '.github/workflows/selftest.yml'), 'utf8');
const suites = [...new Set([...yml.matchAll(/run: node (tests\/[\w-]+\.mjs)/g)].map(m => m[1]))];
const work = suites.filter(s => s.includes(filter)).flatMap(s =>
  s.endsWith('/golden.mjs') ? Array.from({ length: 12 }, (_, i) => [s, '--part', `${i + 1}/12`]) : [[s]]);
if (!work.length) { console.error(`No suite matches "${filter}".`); process.exit(1); }

const results = [];
const run = cmd => new Promise(done => {
  const t = Date.now();
  const p = spawn(process.execPath, cmd, { cwd: root });
  let out = '';
  p.stdout.on('data', d => { out += d; });
  p.stderr.on('data', d => { out += d; });
  p.on('close', code => {
    const last = out.trim().split('\n').slice(-1)[0]?.slice(0, 160) || '';
    const r = { suite: cmd.join(' '), ok: code === 0, seconds: Math.round((Date.now() - t) / 100) / 10, last };
    results.push(r);
    console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${String(r.seconds).padStart(6)} s  ${r.suite}  ${last}`);
    if (!r.ok) console.log(out.trim().split('\n').slice(-25).map(l => '       ' + l).join('\n'));
    done();
  });
});

// (the stress and loops suites measure time, so they run by themselves at the end: beside the others they timed a busy computer)
const alone = work.filter(w => /\/(?:stress|loops)\.mjs$/.test(w[0])), queue = work.filter(w => !alone.includes(w));
const t0 = Date.now();
await Promise.all(Array.from({ length: jobs }, async () => { while (queue.length) await run(queue.shift()); }));
for (const w of alone) await run(w);
const bad = results.filter(r => !r.ok);
if (json) writeFileSync(json, JSON.stringify(results.sort((a, b) => a.suite < b.suite ? -1 : 1), null, 1));
console.log(`\n${results.length - bad.length} of ${results.length} runs passed (${suites.filter(s => s.includes(filter)).length} suites) in ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(bad.length ? 1 : 0);
