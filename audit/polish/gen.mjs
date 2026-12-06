import { SECTIONS } from './polish-data.mjs';
import { writeFileSync } from 'node:fs';
const out = process.argv[2];
const PH = { 1: 'Foundations', 2: 'Core feel', 3: 'Polish', 4: 'Extended' };
const order = [...SECTIONS].sort((a, b) => a.phase - b.phase || a.id.localeCompare(b.id));
let n = 1001; const rows = [];
for (const s of order) { s.from = n; for (const [g, items] of s.groups) for (const it of items) { const i = it.indexOf(' — '); rows.push({ n, sec: s.id, group: g, phase: s.phase, title: it.slice(0, i), detail: it.slice(i + 3) }); n++; } s.to = n - 1; s.count = s.to - s.from + 1; }
const total = rows.length;
let md = `# Polish roadmap (Round 11)

Asked for 2026-12-06: "audit and find at least 1000 improvements: images, sounds, music, AI bots, menus/view for each card
zone (graveyard and exile viewing), menu screens (simplify or add drop-down menus), card effects and sound effects for
different actions like burn spells, attacking and blocking; improve offline mode; create a working roadmap".

**${total} items, numbered ${rows[0].n} to ${rows.at(-1).n}** (earlier lists use 1 to 571, so the numbers never clash).

## Rules for every session

- Read CLAUDE.md first. Its hard rules win: free only, nothing downloaded at runtime that isn't free, no trackers, and
  **nothing taken from MTG Arena, Moxgate or Forge** — no sound files, art, music, names or layouts. Every sound and
  piece of music is synthesized with Web Audio (like ui.js \`Sound\` and music.js); every picture is drawn by our own
  tools or SVG. The game folder's neighbouring installs of other clients are never read for assets.
- Replays must stay exact: sound, music and effects never use the game's random numbers or change decisions. AI
  changes are gated by a rules version or a new style, and \`node tests/golden.mjs\`, \`ai.mjs\` and \`hidden.mjs\` pass.
- Everything visual respects Fewer animations and \`prefers-reduced-motion\` (fx.js \`motionOff\`), and every sound has
  a mute and a caption option (K).
- Work in batches of 10 to 25 items from one section, in phase order below. Tick each with a one-line "Done:" note,
  as DESIGN-ROADMAP does, and add a whatsnew.json entry per batch.
- Check each batch with the \`test-spellbook-table\` skill, \`tests/ids.mjs\`, \`tests/csslint.mjs\`, uitest and the
  browser pane at phone, tablet and desktop sizes. The \`design-worker\` agent fits sections D to H and K; \`ai-evaluator\`
  fits I.
- Items that turn out to be done already: tick them with "Done: already there (where)".

## Breakdown

| Section | Area | Phase | Items | Numbers |
|---|---|---|---:|---|
${order.map(s => `| ${s.id} | ${s.title} | ${s.phase}. ${PH[s.phase]} | ${s.count} | ${s.from}–${s.to} |`).join('\n')}
| | **Total** | | **${total}** | |

By what was asked for:

| Asked for | Sections | Items |
|---|---|---:|
| Sound effects for actions (burn, attack, block, ...) | A, B | ${count('A', 'B')} |
| Card effects (visual) per action and mechanic | D, N | ${count('D', 'N')} |
| Music | C | ${count('C')} |
| Images and art | E | ${count('E')} |
| Zone viewers (graveyard, exile, library, command...) | F | ${count('F')} |
| Menus and screens (simpler, drop-downs) | G, O, P | ${count('G', 'O', 'P')} |
| AI bots | I | ${count('I')} |
| Offline mode | J | ${count('J')} |
| Table play feel, accessibility, speed, online, tests | H, K, L, M, Q | ${count('H', 'K', 'L', 'M', 'Q')} |

## Phases

1. **Foundations** (A, J, M): the sound engine and mixer, the offline app shell and data, and the tests every later
   batch relies on. Start with A1–A9 and A31 (event map), then J1–J9 (service worker and manifest), then M1–M5.
2. **Core feel** (B, D, F, G, I): sounds and effects per action, zone viewers, menus and the AI. Suggested first
   batches: B "Combat" and "Damage, life and burn" with D "Combat" and "Spells by kind" (burn, attack and block first);
   F "Viewer basics" 1–10 with "Graveyard" and "Exile"; G "Start menu" and "In-game menus"; I "Decisions".
3. **Polish** (C, E, H, K, L): music, art, table information, accessibility and speed.
4. **Extended** (N, O, P, Q): a signature per mechanic, builder, modes and online.

## What the audit found (2026-12-06, version 1.97.0)

- **Sound**: ui.js \`Sound\` has 13 tone lists (cast, land, combat, damage, removal, death, combo, win, loss, politics,
  your turn, click) played as plain oscillator notes; only cast, land and click are called directly, the rest come from
  log kinds. No noise sources, filters, panning, mixer buses, or per-action sounds for burn, blocks, counters, tokens.
- **Music**: music.js composes one 8-bar loop per skin with a combat layer; no menu, draft or results pieces, and the
  music shares the Sound switch.
- **Effects**: fx.js has 7 particle kinds (cast, clash, charge, hit, death, heal, combo) and ambient motes; ui.js has
  ghost copies flying to graveyard and exile. No projectiles (a burn spell doesn't travel to its target), no
  counterspell, exile, bounce, board-wipe or keyword effects.
- **Zone viewers**: \`openZone\` shows one player's hand, graveyard, exile or library in a modal with a name/type filter
  and four sorts. No side panel, player switching, all-graveyards view, cause/turn markers, castable highlights or acting
  from the viewer; exile isn't grouped by what exiled it.
- **Menus**: 28 modal windows and about 120 buttons; the start menu already has More decks, Other modes and Tour menus.
  No command palette, settings sections, right-click card menu or game menu on Esc.
- **AI**: five styles, strengths Beginner to full, look-ahead, pilots, per-deck learning, deals. No named characters,
  no control/midrange/tokens/voltron styles, no "why did the AI do that", no hint or post-game review.
- **Offline**: bundled card database, printings, card cache, boosters, cEDH data, rulings (localStorage, 300 cards) and
  an offline chip. No service worker, no web app manifest, no single "ready for offline" view or download, no LAN play
  without the tunnel, no offline test.
- **Images**: Scryfall pictures with a local cache and drawn skins; no drawn fallback frame for missing pictures,
  no token art fallback, no playmats or avatar set.

`;
function count(...ids) { return order.filter(s => ids.includes(s.id)).reduce((a, s) => a + s.count, 0); }
for (const s of order) {
  md += `## ${s.id}. ${s.title} (items ${s.from}–${s.to}, phase ${s.phase})\n\n${s.why}\n\n`;
  for (const [g] of s.groups) {
    md += `### ${g}\n\n`;
    for (const r of rows.filter(r => r.sec === s.id && r.group === g)) md += `- [ ] **${r.n}. ${r.title}.** ${cap(r.detail)}\n`;
    md += '\n';
  }
}
md += `## Not on this list, on purpose

- A shop, currency, paid cosmetics, accounts or trackers: ruled out by the project. Cosmetics are earned by playing.
- Sound files, music, art, names or layouts from MTG Arena or other clients, including the Steam install next to this
  folder: ruled out by the project.
- A framework or build step: the project stays plain ES modules.
`;
md = md.replace(/A31/g, "1031").replace(/A32/g, "1032").replace("Start with A1–A9 and 1031 (event map), then J1–J9 (service worker and manifest), then M1–M5.", "Start with 1001–1009 and 1031 (event map), then 1041–1049 (service worker and manifest), then 1084–1088.");
writeFileSync(out, md);
writeFileSync('rows.json', JSON.stringify({ sections: order.map(({ groups, ...s }) => ({ ...s, groups: groups.map(g => g[0]) })), rows }));
console.log(total, order.map(s => s.id + ':' + s.count).join(' '));

function cap(d){return (d[0].toUpperCase()+d.slice(1)).replace(/\.?$/, ".");}
