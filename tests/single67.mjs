// The cards of public/js/single67.js, single68.js and single70.js (rules 67 to 71): every entry names a card, its rewritten lines are read, and every action
// it uses exists. tests/cardplay.mjs plays them in small games.
//   node tests/single67.mjs
import { readFileSync } from 'node:fs';
import { CARDS67 } from '../public/js/single67.js';
import { OWN67, OWNC67 } from '../public/js/play67.js';
import { unit67 } from '../public/js/cards67.js';
import { CARDS68 } from '../public/js/single68.js';
import { CARDS69 } from '../public/js/single69.js';
import { CARDS70 } from '../public/js/single70.js';
import { CARDS71 } from '../public/js/single71.js';
import { CARDS72 } from '../public/js/single72.js';
import { CARDS73 } from '../public/js/single73.js';
import { CARDS74 } from '../public/js/single74.js';
import { CARDS75 } from '../public/js/single75.js';
import { CARDS76 } from '../public/js/single76.js';
import { CARDS77 } from '../public/js/single77.js';
import { CARDS78 } from '../public/js/single78.js';
import { CARDS79 } from '../public/js/single79.js';
import { CARDS80 } from '../public/js/single80.js';
import { CARDS81 } from '../public/js/single81.js';
import { setV } from '../public/js/reader67.js';
const src = readFileSync(new URL('../public/js/play81.js', import.meta.url), 'utf8') + readFileSync(new URL('../public/js/reader81.js', import.meta.url), 'utf8') + readFileSync(new URL('../public/js/single67.js', import.meta.url), 'utf8') + readFileSync(new URL('../public/js/single68.js', import.meta.url), 'utf8') + readFileSync(new URL('../public/js/single69.js', import.meta.url), 'utf8') + readFileSync(new URL('../public/js/single70.js', import.meta.url), 'utf8') + readFileSync(new URL('../public/js/single71.js', import.meta.url), 'utf8') + readFileSync(new URL('../public/js/single72.js', import.meta.url), 'utf8') + readFileSync(new URL('../public/js/single73.js', import.meta.url), 'utf8') + readFileSync(new URL('../public/js/single74.js', import.meta.url), 'utf8') + readFileSync(new URL('../public/js/single75.js', import.meta.url), 'utf8') + readFileSync(new URL('../public/js/single76.js', import.meta.url), 'utf8') + readFileSync(new URL('../public/js/single77.js', import.meta.url), 'utf8') + readFileSync(new URL('../public/js/single78.js', import.meta.url), 'utf8') + readFileSync(new URL('../public/js/single79.js', import.meta.url), 'utf8') + readFileSync(new URL('../public/js/single80.js', import.meta.url), 'utf8') + readFileSync(new URL('../public/js/single81.js', import.meta.url), 'utf8') + readFileSync(new URL('../public/js/reader74.js', import.meta.url), 'utf8');
const bad = [];
let lines = 0;
for (const [name, e] of [...Object.entries(CARDS67), ...Object.entries(CARDS68), ...Object.entries(CARDS69), ...Object.entries(CARDS70), ...Object.entries(CARDS71), ...Object.entries(CARDS72), ...Object.entries(CARDS73), ...Object.entries(CARDS74), ...Object.entries(CARDS75), ...Object.entries(CARDS76), ...Object.entries(CARDS77), ...Object.entries(CARDS78), ...Object.entries(CARDS79), ...Object.entries(CARDS80), ...Object.entries(CARDS81)]) {
  setV(CARDS81[name] === e ? 81 : CARDS80[name] === e ? 80 : CARDS79[name] === e ? 79 : CARDS78[name] === e ? 78 : CARDS77[name] === e ? 77 : CARDS76[name] === e ? 76 : CARDS75[name] === e ? 75 : CARDS74[name] === e ? 74 : CARDS73[name] === e ? 73 : CARDS72[name] === e ? 72 : CARDS71[name] === e ? 71 : CARDS70[name] === e ? 70 : CARDS69[name] === e ? 69 : CARDS68[name] === e ? 68 : 67);
  if (name !== name.toLowerCase()) bad.push(`${name}: the key must be lower case`);
  for (const [re, to] of e.rw || []) for (const t of [to].flat()) {
    if (t === '§§') continue;   // (said by the entry's fx)
    lines++;
    const read = (/^(?:when|whenever|at the beginning) /.test(t) ? ['creature', 'saga'] : ['creature', 'instant', 'planeswalker', 'saga']).some(k => unit67(t.split(' ⏎ '), { [k]: true }));
    // (a trigger that a later version learned to read: the entry plays from then on)
    const was = read ? 0 : setV(74), later = !read && ['creature', 'saga'].some(k => unit67(t.split(' ⏎ '), { [k]: true })); if (was) setV(was);
    if (!read && !later) bad.push(`${name}: not read: ${t}`);
    for (const m of t.matchAll(/(if )?§(\w+)/g)) if (!(m[1] ? OWNC67 : OWN67)[m[2]]) bad.push(`${name}: no ${m[1] ? 'condition' : 'action'} ${m[2]}`);
    void re;
  }
}
for (const k of [...Object.keys(OWN67), ...Object.keys(OWNC67)]) if (!src.includes(`§${k}`) && !src.includes(`id: '${k}'`) && !src.includes(`said1('${k}'`) && !src.includes(`'${k}'`) && !['kharn', 'karmic', 'triplept', 'blade', 'heldback', 'giftland'].includes(k)) bad.push(`${k} is used by no card`);
// (one name for two actions: the later file would change the older card)
{ const seen = new Map(); for (const m of src.matchAll(/^ {2}(?:async )?(\w+)\(g, R/gm)) { if (seen.has(m[1])) bad.push(`two actions are called ${m[1]}`); seen.set(m[1], 1); } }
for (const b of bad) console.log(`FAIL ${b}`);
console.log(`Single cards: ${Object.keys(CARDS67).length + Object.keys(CARDS68).length + Object.keys(CARDS69).length + Object.keys(CARDS70).length + Object.keys(CARDS71).length + Object.keys(CARDS72).length + Object.keys(CARDS73).length + Object.keys(CARDS74).length + Object.keys(CARDS75).length + Object.keys(CARDS76).length + Object.keys(CARDS77).length + Object.keys(CARDS78).length + Object.keys(CARDS79).length + Object.keys(CARDS80).length + Object.keys(CARDS81).length} entries, ${lines} lines read again, ${bad.length} problems`);
process.exit(bad.length ? 1 : 0);
