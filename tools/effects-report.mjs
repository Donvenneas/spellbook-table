// Which effect each of the 500 most played cards gets on the 3D table (FX-ROADMAP item 3985).
//   node tools/effects-report.mjs [how many]   writes tests/effects-report.md
// Reads the card snapshot the tests use, in its own order (most played first), with the readers the game uses.
import { readFileSync, writeFileSync } from 'node:fs';
import { normalize } from '../public/js/scryfall.js';
import { lookOf } from '../public/js/cardlook3.js';

const many = +process.argv[2] || 500, file = f => new URL(`../${f}`, import.meta.url), esc = s => String(s).replace(/\|/g, '\\|');
const rows = JSON.parse(readFileSync(file('tests/cards-snapshot.json'), 'utf8')).slice(0, many).map((r, i) => {
  const c = normalize({ ...r, legalities: {}, image_uris: {} }), l = lookOf(c), spell = l.types.instant || l.types.sorcery;
  return { n: i + 1, name: c.name, shape: spell ? 'spell' : l.shape, hues: l.hues.join(''), school: l.school, kind: l.kind, more: [l.bolt && spell ? `throws ${l.bolt}` : '', l.big ? 'big entrance' : '', l.legend ? 'legendary' : '', l.finish].filter(Boolean).join(', ') };
});
const count = k => { /** @type {Record<string, number>} */ const n = {}; for (const r of rows) if (r[k]) n[r[k]] = (n[r[k]] || 0) + 1; return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([w, x]) => `${w} ${x}`).join(', '); };
const spells = rows.filter(r => r.shape === 'spell');
writeFileSync(file('tests/effects-report.md'), `# The effect each of the ${rows.length} most played cards gets

Made by \`node tools/effects-report.mjs\`; don't edit it by hand. "School" is what the card's text does (\`cardlook3.js\`), which chooses the
picture; the colors choose its light. "Arcane" means the reader knows no better than the card's colors.

- Schools: ${count('school')}.
- Kinds of creature: ${count('kind')}.
- Spells without a school of their own: ${spells.filter(r => r.school === 'arcane').length} of ${spells.length}.

| # | Card | Shape | Colors | School | Creature kind | More |
|---|---|---|---|---|---|---|
${rows.map(r => `| ${r.n} | ${esc(r.name)} | ${r.shape} | ${r.hues} | ${r.school} | ${r.kind} | ${r.more} |`).join('\n')}
`);
console.log(`tests/effects-report.md: ${rows.length} cards, ${spells.length} spells, ${spells.filter(r => r.school === 'arcane').length} without a school.`);
