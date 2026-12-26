// The self-test and interface pages in Chrome and Firefox, all four at once (tests/browsers.mjs does each).
// Not in CI: it needs a running server and the installed browsers.   node tests/pages.mjs [http://localhost:8777]
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
const base = process.argv[2] || 'http://localhost:8777';
const PATHS = { chrome: ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'], firefox: ['C:/Program Files/Mozilla Firefox/firefox.exe', '/usr/bin/firefox', '/Applications/Firefox.app/Contents/MacOS/firefox'] };
let bad = 0;
await Promise.all(Object.entries(PATHS).flatMap(([kind, list]) => {
  const exe = list.find(p => existsSync(p));
  if (!exe) { console.log(`not run  ${kind}: not installed here`); return []; }
  return ['selftest', 'uitest'].map(page => new Promise(done => {
    let out = ''; const p = spawn(process.execPath, ['tests/browsers.mjs', kind, exe, base, page]);
    p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
    p.on('close', code => { if (code) bad++; console.log(`${code ? 'FAIL' : 'ok  '}  ${out.trim()}\n`); done(0); });
  }));
}));
process.exit(bad ? 1 : 0);
