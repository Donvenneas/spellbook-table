// Rebuilds FORGE-CHECKLIST.md. Usage: node tools/forge-checklist.mjs <folder> .
// <folder> holds Forge's list files, downloaded by hand as data (names only are read, nothing is copied):
// ApiType.java, TriggerType.java, ReplacementType.java, StaticAbilityMode.java, Keyword.java, AiProps.java,
// AiPlayDecision.java, GameType.java, CardSplitType.java from github.com/Card-Forge/forge (master), and
// dir_cost.txt, dir_ai.txt, dir_simulation.txt, dir_res.txt: the file names in forge-game/.../game/cost,
// forge-ai/.../ai, forge-ai/.../ai/simulation and forge-gui/res, one per line. Keep the folder outside the project.
import fs from 'fs';
const [, , L, ROOT] = process.argv;
const rd = f => fs.readFileSync(`${L}/${f}`, 'utf8');
const js = fs.readdirSync(`${ROOT}/public/js`).filter(f => f.endsWith('.js'))
  .map(f => fs.readFileSync(`${ROOT}/public/js/${f}`, 'utf8')).join('\n').toLowerCase();
const flat = js.replace(/[^a-z0-9]/g, '');
const audit = {};
for (const line of fs.readFileSync(`${ROOT}/COMPLETE_MECHANICS_AUDIT.md`, 'utf8').split('\n')) {
  const m = line.match(/^\| ([a-z][a-z0-9 '’\-/]+?) \| (\d) ([a-z ,]+?) \|/i);
  if (m) audit[m[1].toLowerCase()] = `${m[2]} ${m[3]}`;
}
const words = s => s.replace(/_/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').toLowerCase().trim();
const STOP = new Set(['the', 'a', 'of', 'to', 'and', 'or', 'in', 'on', 'for', 'if', 'with', 'by', 'from', 'only', 'when', 'is', 'be', 'can', 'cant', 'all', 'one', 'each', 'other', 'chance', 'max', 'min']);
function status(name) {
  const w = words(name);
  if (audit[w]) return `audit: ${audit[w]}`;
  const glued = w.replace(/[^a-z0-9]/g, '');
  if (glued.length >= 3 && (js.includes(w) || flat.includes(glued))) return 'named in our code (check)';
  const key = w.split(/\s+/).filter(x => x.length >= 3 && !STOP.has(x));
  const hits = key.filter(x => js.includes(x));
  if (key.length && hits.length === key.length) return 'its words appear in our code (check)';
  return 'no trace by name';
}
const sections = [];
const enumNames = (src, re) => [...src.matchAll(re)].map(m => m[1]);
const body = src => src.slice(src.indexOf('{') + 1);
sections.push(['Effects (what a spell or ability does)',
  'Forge has one effect per kind of action. Check each against resolve.js / registry.js and add any kind no card of ours can do yet.',
  enumNames(body(rd('ApiType.java')), /^\s{4}([A-Z][A-Za-z]+)\s*\(/gm), n => `Effect: ${words(n)}`]);
sections.push(['Triggers (events abilities wait for)',
  'Check each event against triggers.js watchers; an event we never raise can\'t trigger anything.',
  enumNames(body(rd('TriggerType.java')), /^\s{4}([A-Z][A-Za-z]+)\s*\(/gm), n => `Trigger on: ${words(n)}`]);
sections.push(['Replacement effects (events that can be changed)',
  'Check each event type against replacements.js (rules 14).',
  enumNames(body(rd('ReplacementType.java')), /^\s{4}([A-Z][A-Za-z]+)\s*\(/gm), n => `Replace: ${words(n)}`]);
sections.push(['Static abilities (rules that are always on)',
  'Check each against forbids.js, layers.js, mana.js and combat.js.',
  enumNames(body(rd('StaticAbilityMode.java')), /^\s{4}([A-Z][A-Za-z]+),/gm), n => `Static: ${words(n)}`]);
sections.push(['Keywords and named mechanics',
  'Status from COMPLETE_MECHANICS_AUDIT.md where the audit lists it; otherwise a text check. Any "no trace" keyword goes into the audit.',
  enumNames(rd('Keyword.java'), /^\s{4}[A-Z_0-9]+\("([^"]+)"/gm), n => `Keyword: ${n}`]);
sections.push(['Cost parts',
  'Check each against costs.js COST_PARTS and the reader.',
  rd('dir_cost.txt').split('\n').map(s => s.trim()).filter(s => /^Cost[A-Z]/.test(s) && !/Part|Payment|Decision|Adjustment|Visitor/.test(s)).map(s => s.replace(/^Cost|\.java$/g, '')),
  n => `Cost: ${words(n)}`]);
sections.push(['AI behaviour settings',
  'Each is a decision Forge lets a profile tune. Ask: does our AI make this decision, and should it be a knob in pilots.js?',
  enumNames(rd('AiProps.java'), /^\s{4}([A-Z][A-Z0-9_]+)\s*\(/gm), n => `AI decision: ${words(n)}`]);
sections.push(['AI reasons to play or wait',
  'Forge records why each play was made or refused. Compare with Agent.refused and the "why the AI passed" idea (F17).',
  enumNames(rd('AiPlayDecision.java'), /^\s{4}([A-Z][A-Za-z]+)[,;]/gm), n => `AI reason: ${words(n)}`]);
sections.push(['AI parts and plans',
  'Forge\'s AI is split into these parts and plans. Each is a question: do we have the same skill, and is it tested in tests/ai.mjs?',
  [...rd('dir_ai.txt').split('\n'), ...rd('dir_simulation.txt').split('\n')].map(s => s.trim()).filter(s => s.endsWith('.java') && !/^(package-info|AiProps|AiPlayDecision|LobbyPlayerAi|PlayerControllerAi|SpellApiToAi|AIOption)\.java$/.test(s)).map(s => s.replace(/\.java$/, '')),
  n => `AI part: ${words(n)}`]);
sections.push(['Game modes',
  'Check each against formats.js and the setup screen.',
  enumNames(rd('GameType.java'), /^\s{4}([A-Z][A-Za-z0-9]+)\s+\(/gm), n => `Mode: ${words(n)}`]);
sections.push(['Data Forge ships',
  'Each folder is a kind of data. We write our own where it fits; nothing is copied.',
  rd('dir_res.txt').split('\n').map(s => s.trim()).filter(s => s && !/\./.test(s)), n => `Data: ${words(n)}`]);
sections.push(['Card layouts',
  'Check each against carddata.js face layouts.',
  enumNames(rd('CardSplitType.java'), /^\s{4}([A-Z][A-Za-z]+)\s*\(/gm), n => `Layout: ${words(n)}`]);

const CHECKED = JSON.parse(fs.readFileSync(new URL('./forge-checklist-checked.json', import.meta.url), 'utf8'));
let n = 41, out = [], tally = {}; const start = [], checked = {};
for (const [title, intro, list, fmt] of sections) {
  const seen = new Set();
  out.push(`\n## ${title}\n\n${intro}\n\n| # | Item | Our status |\n|---|---|---|`);
  for (const name of list) {
    const k = words(name); if (seen.has(k)) continue; seen.add(k);
    const auto = status(name), item = fmt(name), hand = CHECKED[item];
    const st = hand ? `**checked: ${hand[0]}**: ${hand[1]}` : auto;
    const tk = hand ? `checked ${hand[0]}` : auto.replace(/^audit: (\d).*/, 'audit status $1'); tally[tk] = (tally[tk] || 0) + 1;
    if (hand) (checked[hand[0]] ||= []).push(`F${n} ${item}: ${hand[1]}`);
    else if (/^audit: [2-5]|no trace/.test(auto) && /^(Effects|Triggers|Replacement|Static|Keywords|Cost)/.test(title)) start.push(`F${n} ${item} (${auto.replace('audit: ', '')})`);
    out.push(`| F${n++} | ${item} | ${st} |`);
  }
}
const total = n - 41;
const head = `# Forge checklist: F41 to F${n - 1}

Asked for on 2026-12-05 ("the next 1000 things that can be learned"). FORGE-STUDY.md has the designed ideas (F1 to F40).
This file is the long tail: every entry in Forge's own lists of effects, triggers, replacements, static abilities,
keywords, costs, AI settings, AI parts, game modes, data folders and card layouts, one line each, ${total} in all.

**Ideas only (Forge is GPL-3.0).** Only the names of the lists were read, as data, from github.com/Card-Forge/forge
(master, 2026-12-05); no code, card script, reminder text or profile value is copied. Each line says, in plain words,
what Forge handles; building it means our own design behind a new rules version.

**Every line is checked (2026-12-06).** Rules lines (effects, triggers, replacements, statics, keywords, costs) were
checked with card evidence: Forge's script for each of our 3,500 snapshot cards (all of them have one) says which of
these the card uses, and the line counts how many of those cards our reader fully reads. A card counts against a line
when any part of it is unread, so a low share points at the cards to look at, not always at the line itself. 104 lines
also carry a note written by hand, and the AI, mode, data and layout lines were checked against our code by hand.
The card cross-check is FORGE-CARDS.md and the AI study FORGE-AI.md. Verdicts are in tools/forge-checklist-checked.json.

Totals: ${Object.entries(tally).sort().map(([k, v]) => `${k} ${v}`).join(', ')}.
`;
const ORDER = ['gap', 'rare gap', 'partly', 'edges', 'card fixes', 'rare', 'handled', 'out of scope'];
const MEANS = {
  gap: 'real gaps with Commander-legal cards people play: worth items',
  'rare gap': 'real gaps, but few cards and none or almost none in the 3,500 most played',
  partly: 'some of it is here (AI and modes mostly); the note says what is missing',
  edges: 'the mechanic is played; the audit names edge cases still unread',
  'card fixes': 'the mechanic works on most cards; the note names the cards that are misread or partly read (tests/card-coverage.md)',
  rare: 'no card among the 3,500 most played uses it, so it is not verified either way',
  handled: 'here, verified by the played cards that use it or found in our code',
  'out of scope': 'Un-sets, digital-only (Alchemy), Conspiracy drafts or Forge\'s own internals',
};
const LIST = new Set(['gap', 'rare gap', 'partly', 'edges']);
const checkedText = `\n## Verdicts\n\n| Verdict | Lines | Meaning |\n|---|---|---|\n${ORDER.filter(v => checked[v]).map(v => `| ${v} | ${checked[v].length} | ${MEANS[v]} |`).join('\n')}\n` +
  ORDER.filter(v => checked[v] && LIST.has(v)).map(v => `\n### ${v[0].toUpperCase() + v.slice(1)} (${checked[v].length})\n\n${checked[v].map(x => `- ${x}`).join('\n')}\n`).join('') +
  `\nThe ${['card fixes', 'rare', 'handled', 'out of scope'].map(v => checked[v]?.length || 0).reduce((a, b) => a + b, 0)} lines that are card fixes, rare, handled or out of scope are listed in the tables below with their note.\n`;
const startText = checkedText + (start.length ? `\n## Where to start\n\nRules lines not yet checked by hand that the audit marks incomplete, misread, not simulated or missing, or with no trace by name: ${start.length} lines.\n\n${start.map(x => `- ${x}`).join('\n')}\n` : '');
fs.writeFileSync(`${ROOT}/FORGE-CHECKLIST.md`, head + startText + out.join('\n') + '\n');
console.log(total, tally, sections.map(s => `${s[0].split(' ')[0]} ${s[2].length}`).join(', '));
