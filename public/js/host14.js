// Hosting a table (Round 12, fourth study, MANAFOLD-STUDY section X, items 2319 to 2330): the steps of the bracket and
// level slider, the summary under the host sheet, what Precons only locks, the last table remembered, the host's
// welcome line and table rules with their weights. Pure; the sheet itself is in main.js. Our own design and words.
import { BRACKET_NAMES } from './deckread13.js';

/** (item 2320) the slider's stops: Bracket 2 Low … Bracket 4 High, then Bracket 5; power is the middle of each level */
export const LEVELS = [2, 3, 4].flatMap(b => ['Low', 'Mid', 'High'].map((l, i) => ({ bracket: b, level: l, power: 20 + b * 10 + [4, 14, 26][i] })))
  .concat([{ bracket: 5, level: '', power: 90 }]);
export const levelLabel = s => `Bracket ${s.bracket}${s.level ? ` · ${s.level}` : ''}`;
/** (item 2320) the bar graph behind the slider: each stop's height from its power */
export const levelBars = () => LEVELS.map(s => ({ ...s, h: Math.round((s.power / 90) * 100) }));
/** the stop nearest a bracket and power */
export function nearestLevel(bracket, power) {
  let best = 0, d = Infinity;
  LEVELS.forEach((s, i) => { const e = Math.abs(s.bracket - (bracket || 3)) * 100 + Math.abs(s.power - (power ?? s.power)); if (e < d) { d = e; best = i; } });
  return best;
}
/** (item 2324) the line under the slider */
export const levelHelp = s => `${levelLabel(s)} (${BRACKET_NAMES[s.bracket]}): the power level you want opponents to bring. It shapes friends' decks and the AI's.`;

/**
 * (item 2323) The sheet's summary line: "Bracket 3 Mid · Collector budget · Voice · 4 players · bots fill".
 * @param {{ level: any, budget?: string, chat?: string, players: number, bots?: boolean, precons?: boolean, rules?: string[] }} t
 */
export function hostSummary(t) {
  return [t.precons ? 'Precons only (Bracket 2)' : levelLabel(t.level).replace(' · ', ' '), !t.precons && t.budget, t.chat === 'voice' ? 'Voice' : 'Text chat', `${t.players} players`, t.bots && 'bots fill empty seats', !t.precons && t.rules?.length && `${t.rules.length} table rule${t.rules.length === 1 ? '' : 's'}`].filter(Boolean).join(' · ');
}
/** (item 2325) what Precons only locks, with the reason */
export const PRECON_LOCKS = { budget: 'Precons only turns off the budget', rules: 'Precons only turns off table rules', level: 'Precons only locks the table to Bracket 2' };

/** (item 2329) the host's welcome line, cleaned like chat: no control characters or angle brackets, 120 characters */
export const cleanWelcome = s => String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
/** (item 2327) the last table's settings, cleaned (untrusted: from the browser profile) */
export function cleanHostPrefs(x) {
  const o = x && typeof x === 'object' ? x : {};
  return {
    name: String(o.name || '').replace(/[\u0000-\u001f<>]/g, ' ').slice(0, 40),
    players: [2, 3, 4].includes(o.players) ? o.players : 4,
    level: Number.isInteger(o.level) && o.level >= 0 && o.level < LEVELS.length ? o.level : 4,
    budget: ['', 'casual', 'mid', 'collector'].includes(o.budget) ? o.budget : '',
    chat: o.chat === 'voice' ? 'voice' : 'text',
    bots: o.bots !== false,
    precons: !!o.precons,
    welcome: cleanWelcome(o.welcome),
  };
}
export const HOST_DEFAULTS = cleanHostPrefs({});

/** (item 2326) a table rule's label with how much tables mind it ("Two-card combos · mind 80") */
export const ruleWithWeight = r => `${r.label} · mind ${r.weight ?? 50}`;
