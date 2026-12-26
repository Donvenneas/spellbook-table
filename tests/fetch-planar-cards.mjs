// Downloads a few scheme and plane cards for tests/modes.mjs (tests/planar-cards.json).
//   node tests/fetch-planar-cards.mjs
import { writeFileSync } from 'node:fs';
const out = {};
for (const [kind, q] of [['archenemy', 't:scheme -t:ongoing game:paper'], ['planechase', 't:plane game:paper']]) {
  const r = await fetch(`https://api.scryfall.com/cards/search?unique=cards&q=${encodeURIComponent(q)}`, { headers: { Accept: 'application/json', 'User-Agent': 'SpellbookTable-tests/1.0' } });
  if (!r.ok) throw new Error(`Scryfall answered ${r.status}`);
  out[kind] = (await r.json()).data.slice(0, 40).map(c => ({ id: c.id, name: c.name, typeLine: c.type_line, text: c.oracle_text, set: c.set, cn: c.collector_number }));
  await new Promise(res => setTimeout(res, 150));
}
writeFileSync(new URL('./planar-cards.json', import.meta.url), JSON.stringify(out).replace(/\},\{/g, '},\n{') + '\n');
console.log(Object.entries(out).map(([k, l]) => `${k} ${l.length}`).join(', '));
