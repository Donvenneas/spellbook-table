// The audit of every card in the shipped database (public/cards, about 35,900 cards): what works, what works partly, what
// plays wrong and what the game does not know. Written for people: CARD-AUDIT.md (the summary, the groups and the most
// played cards of each) and audit/cards/card-audit.csv (one line for every card, with what is missing).
//   node tools/card-audit.mjs                 both files (about half a minute, on several cores)
//   node tools/card-audit.mjs "Card Name" …   only prints these cards
// The readings come from tests/coverage.mjs --all; planes, schemes and vanguards have readers of their own (planar.js,
// vanguard.js) and are added here. "Works" means: every sentence is read, by a reader that refuses words it does not know,
// and no known misreading applies. It is not a proof that every interaction is right; tests/cardplay.mjs plays the cards.
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { spawn } from 'node:child_process';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RULES } from '../public/js/engine.js';
import { normalize } from '../public/js/scryfall.js';
import { partsOf, planeFx67 } from '../public/js/planar.js';
import { avatarCard, avatarReading } from '../public/js/vanguard.js';

const names = process.argv.slice(2).map(s => s.toLowerCase());
const root = (/** @type {string} */ f) => fileURLToPath(new URL(`../${f}`, import.meta.url));

/** @typedef {{ name: string, type: string, set: string, legal: boolean, rank: number, status: string, why: string[] }} Row */

// ---------- the ordinary cards: tests/coverage.mjs in parts
async function ordinary() {
  const n = Math.max(2, Math.min(8, Math.floor(cpus().length * 0.6))), dir = mkdtempSync(join(tmpdir(), 'card-audit-'));
  try {
    const parts = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((ok, no) => {
      const f = join(dir, `${i}.json`), p = spawn(process.execPath, [root('tests/coverage.mjs'), '--all', '--part', `${i + 1}/${n}`, '--json', f], { stdio: ['ignore', 'ignore', 'inherit'] });
      p.on('close', c => (c ? no(new Error(`coverage part ${i + 1} ended with ${c}`)) : ok(JSON.parse(readFileSync(f, 'utf8')).cards)));
    })));
    return parts.flat().map((/** @type {any} */ c) => /** @type {Row} */ ({ name: c.n, type: c.t, set: c.set, legal: !!c.l, rank: c.r, status: STATUS[c.s], why: c.m }));
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
// full: works; restriction: a printed limit is not kept, so the card is stronger than printed; unhandled: an effect is read
// that no engine module plays; unsupported: none of its text does anything (its body and mana still do)
const STATUS = /** @type {Record<string, string>} */ ({ full: 'works', partial: 'partly', restriction: 'limit', unhandled: 'partly', incorrect: 'wrong', unsupported: 'missing' });
const WORDS = /** @type {Record<string, string>} */ ({ works: 'Works', partly: 'Works partly', limit: 'Works, but a printed limit is not kept', wrong: 'Plays wrong', missing: 'Its text is not in the game' });

// ---------- planes, schemes and vanguards
function special() {
  const raws = gunzipSync(readFileSync(root('public/cards/oracle-cards.jsonl.gz'))).toString('utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).filter((/** @type {any} */ c) => /^(planar|scheme|vanguard)$/.test(c.layout));
  return raws.map((/** @type {any} */ raw) => {
    const c = normalize({ ...raw, legalities: raw.legalities || {}, image_uris: {} });
    /** @type {string[]} */ let why; let any = true;
    if (raw.layout === 'vanguard') { const r = avatarReading(avatarCard(c)); why = r.ok ? [] : [r.why]; any = r.ok; }
    else { const p = partsOf(c, RULES), left = planeFx67(p.unread, c).left; why = left; any = left.length < p.read.length + p.unread.length; }
    return /** @type {Row} */ ({ name: raw.name, type: raw.type_line || raw.layout, set: raw.set, legal: false, rank: 1e6, status: !why.length ? 'works' : any ? 'partly' : 'missing', why });
  });
}

// ---------- what the cards that do not work have in common, by the first pattern that fits
const GROUPS = /** @type {[string, RegExp][]} */ ([
  ['Digital-only words (conjure, seek, perpetual, spellbook, intensity, heist, specialize, boon)', /\bconjure|\bseeks?\b|perpetual|spellbook|intensity|\bheist|speciali[sz]e|\bboon\b|draft a card/i],
  ['Joke-set words (contraptions, stickers, attractions, augment, dexterity, outside help)', /contraption|sticker|attraction|augment|assemble|flip ~? ?onto|balance|high five|person outside|unstable|wager|outside the game from|watermark|flavor text|\bart\b|sleeve|rock-paper/i],
  ['Draft and hidden-agenda cards', /hidden agenda|draft(?:ed)?\b|as you draft|conspiracy/i],
  ['Votes, bids and secret choices', /\bvotes?\b|\bbids?\b|secretly/i],
  ['Playing or casting cards from unusual places', /you may (?:play|cast) |may cast (?:that|it|the|a|this|spells)|without paying/i],
  ['Copies with changes, or of unusual things', /\bcop(?:y|ies|ied)\b/i],
  ['Triggers the engine does not watch for', /^(?:when|whenever|at the beginning)/i],
  ['"Instead" and other replacement effects', /\binstead\b|\bwould\b|\bas ~ enters\b|enters? (?:tapped|with|as)/i],
  ['Rules for casting: costs, limits, permission', /\bcosts?\b|can't (?:cast|be cast)|as though (?:it|they) had flash|spend (?:this )?mana|only /i],
  ['Rules for attacking and blocking', /attack|block/i],
  ['Activated abilities with an effect not read', /^[^"]*\{[^}]+\}[^"]*:|^(?:sacrifice|discard|pay|tap|remove|exile)[^.]*:/i],
  ['Choices: colors, names, types, piles, opponents\' choices', /\bchooses?\b|\bpiles?\b|\bnamed?\b/i],
  ['Searching, looking at and reordering cards', /search|reveal|look at|library/i],
  ['Permanents that become something else', /\bbecomes?\b|loses all|is every|in addition to/i],
  ['Everything else', /./],
]);
const NOT_READ = /^(?:known defect|"|a |an |the |warp|fx\.|its |\d)/;
const groupOf = (/** @type {Row} */ r) => { const t = r.why.find(w => !NOT_READ.test(w)) || r.why[0] || ''; return r.why.length && NOT_READ.test(r.why[0]) && r.status === 'wrong' ? 'Read, but not as printed' : (GROUPS.find(([, re]) => re.test(t)) || ['Everything else'])[0]; };

const rows = [...await ordinary(), ...special()].sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
if (names.length) { for (const r of rows) if (names.includes(r.name.toLowerCase()) || names.includes(r.name.split(' // ')[0].toLowerCase())) console.log(`${r.name}: ${WORDS[r.status]}${r.why.length ? `\n   ${r.why.join('\n   ')}` : ''}`); process.exit(0); }

const KEYS = ['works', 'partly', 'limit', 'wrong', 'missing'];
const isSpecial = (/** @type {Row} */ r) => r.rank === 1e6;
const num = (/** @type {number} */ n) => n.toLocaleString('en-US'), pct = (/** @type {number} */ a, /** @type {number} */ b) => `${(100 * a / Math.max(1, b)).toFixed(1)}%`;
const tally = (/** @type {Row[]} */ l) => KEYS.map(k => l.filter(r => r.status === k).length);
const line = (/** @type {string} */ name, /** @type {Row[]} */ l) => { const t = tally(l); return `| ${name} | ${num(l.length)} | ${num(t[0])} (${pct(t[0], l.length)}) | ${t.slice(1).map(num).join(' | ')} |`; };
const legal = rows.filter(r => r.legal), nowhere = rows.filter(r => !r.legal && !isSpecial(r)), extra = rows.filter(isSpecial);
const md = (/** @type {string} */ s) => s.replace(/\|/g, '\\|').replace(/\s+/g, ' ');
const out = [
  '# Card audit: every card in the database', '',
  `Made by \`node tools/card-audit.mjs\` at rules ${RULES}. ${num(rows.length)} cards; the list of all of them, one line each with what is missing, is \`audit/cards/card-audit.csv\`.`, '',
  '- **Works**: every sentence of the card is read and played.', '- **Works partly**: some of its sentences are played, the others do nothing.', '- **Limit not kept**: it plays, but without a printed limit or drawback, so it is stronger than printed.', '- **Plays wrong**: a part is read as something other than printed.', '- **Not in the game**: none of its text is played. A creature is still a creature with its power and toughness.', '',
  '"Works" is measured by the readers, which refuse words they do not know, and by games the cards are played in (`tests/cardplay.mjs`). It does not prove every interaction with every other card.', '',
  '## The numbers', '', '| Cards | How many | Work | Work partly | Limit not kept | Play wrong | Not in the game |', '|---|---|---|---|---|---|---|',
  line('Legal in some format', legal), ...[[0, 500], [500, 1000], [1000, 2000], [2000, 5000], [5000, 10000]].map(([a, b]) => line(`… most played ${num(a + 1)} to ${num(b)}`, legal.slice(a, b))),
  line('Legal nowhere (joke, digital and test cards)', nowhere), line('Planes and phenomena', extra.filter(r => !/scheme|vanguard/i.test(r.type))), line('Schemes', extra.filter(r => /scheme/i.test(r.type))), line('Vanguards', extra.filter(r => /vanguard/i.test(r.type))), line('**All**', rows), '',
  '## What the cards that do not fully work have in common', '', 'Cards legal in some format, by the first sentence that is not played as printed.', '', '| Group | Cards | The most played of them |', '|---|---|---|',
];
/** @type {Map<string, Row[]>} */ const groups = new Map();
for (const r of legal) if (r.status !== 'works') { const g = groupOf(r); groups.set(g, [...(groups.get(g) || []), r]); }
for (const [g, l] of [...groups].sort((a, b) => b[1].length - a[1].length)) out.push(`| ${g} | ${num(l.length)} | ${l.slice(0, 6).map(r => md(r.name)).join('; ')} |`);
out.push('', '## The 300 most played cards that do not fully work', '', 'What is listed is what the game does not do, or does differently.', '', '| Card | State | What is missing or wrong |', '|---|---|---|');
for (const r of legal.filter(x => x.status !== 'works').slice(0, 300)) out.push(`| ${md(r.name)} | ${WORDS[r.status]} | ${md(r.why.join(' / ')).slice(0, 260)} |`);
writeFileSync(root('CARD-AUDIT.md'), out.join('\n') + '\n');
const q = (/** @type {string} */ s) => { const t = /^[=+\-@]/.test(s) ? `'${s}` : s; return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
mkdirSync(root('audit/cards'), { recursive: true });
writeFileSync(root('audit/cards/card-audit.csv'), ['Card,Type,Set,Legal somewhere,State,What is missing or wrong', ...rows.map(r => [q(r.name), q(r.type), r.set, r.legal ? 'yes' : 'no', q(WORDS[r.status]), q(r.why.join(' / ').replace(/\s+/g, ' '))].join(','))].join('\n') + '\n');
const t = tally(rows); console.log(`Card audit: ${num(rows.length)} cards; ${KEYS.map((k, i) => `${WORDS[k].toLowerCase()} ${num(t[i])}`).join('; ')}. CARD-AUDIT.md and audit/cards/card-audit.csv written.`);
