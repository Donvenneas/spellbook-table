// The second reader (rules 67, card audit of 2026-12-27). The first reader (effects.js) matches whole phrases, so a known
// trigger with a new effect, or a known effect with a new condition, is lost. This one reads a sentence by its parts:
// noun phrases ("another target nontoken creature an opponent controls with power 3 or less"), players, amounts,
// conditions and verbs, each by one function, so they combine freely.
// It is strict: a line is read only when every word of it is understood; otherwise it returns null and the line stays
// reported as not read. It only reads: play67.js plays the result, cards67.js decides which lines it is asked for.
//
// A reading of a body of text is { aims, ops }: aims are the targets, chosen as the spell or ability is put on the stack;
// ops are the actions in order. What an op acts on is a "noun":
//   { k: 'slot', i }        the target chosen for aims[i]          { k: 'slots', i: [..] }  several targets
//   { k: 'ref', r }         self (~), it, that, those, att (what it is attached to)
//   { k: 'all', f }         every object that fits the filter f     { k: 'pick', min, max, f }  chosen as it resolves
// A filter f: { alts: [[word, …], …], ctl, zone, zoneOf, other, cmp, kw, noKw, ctr, … } (play67.js fits67 checks it).
import { CREATURE_TYPES, OTHER_TYPES } from './subtypes67.js';
import { parseCostText, parseCond, needsTarget } from './effects.js';
import * as N68 from './reader68.js';
import * as N69 from './reader69.js';
import * as N70 from './reader70.js';
import * as N71 from './reader71.js';
import * as N72 from './reader72.js';
import * as N73 from './reader73.js';
import * as N74 from './reader74.js';
import * as N75 from './reader75.js';
import * as N76 from './reader76.js';
import * as N77 from './reader77.js';
import * as N78 from './reader78.js';
import * as N79 from './reader79.js';
import * as N80 from './reader80.js';
import * as N81 from './reader81.js';

/** the first reader, asked for a sentence this one can't read (cards67.js sets it) @type {(t: string) => any[] | null} */
let OLD = () => null;
/** @param {(t: string) => any[] | null} f */
export const setOld = f => { OLD = f; };
/** the rules version being read for (cards67.js sets it): the words of reader68.js count from rules 68 on */
export let V = 67;
/** @param {number} v @returns {number} the version before */
/** (rules 68, 69) the words of reader68.js, then those of reader69.js @param {string} k @param {...any} a @returns {any} */
const more = (k, ...a) => {
  const env = a.find(x => x && Array.isArray(x.aims)), n0 = env ? env.aims.length : 0, r = /** @type {any} */ (N68)[k + '68'](...a);
  if (r != null && r !== false || V < 69) return r; if (env) env.aims.length = n0;
  const r9 = /** @type {any} */ (N69)[k + '69'](...a); if (r9 != null && r9 !== false || V < 70) return r9; if (env) env.aims.length = n0;
  const r7 = /** @type {any} */ (N70)[k + '70'](...a); if (r7 != null && r7 !== false || V < 71) return r7; if (env) env.aims.length = n0;
  const r1 = /** @type {any} */ (N71)[k + '71'](...a); if (r1 != null && r1 !== false || V < 72) return r1; if (env) env.aims.length = n0;
  const r2 = /** @type {any} */ (N72)[k + '72'](...a); if (r2 != null && r2 !== false || V < 73) return r2; if (env) env.aims.length = n0;
  const r4n = /** @type {any} */ (N73)[k + '73'](...a); if (r4n != null && r4n !== false || V < 74) return r4n; if (env) env.aims.length = n0;
  const r75n = /** @type {any} */ (N74)[k + '74'](...a); if (r75n != null && r75n !== false || V < 75) return r75n; if (env) env.aims.length = n0;
  const r76n = /** @type {any} */ (N75)[k + '75'](...a); if (r76n != null && r76n !== false || V < 76) return r76n; if (env) env.aims.length = n0;
  const r77n = /** @type {any} */ (N76)[k + '76'](...a); if (r77n != null && r77n !== false || V < 77) return r77n; if (env) env.aims.length = n0;
  const r78n = /** @type {any} */ (N77)[k + '77'](...a); if (r78n != null && r78n !== false || V < 78) return r78n; if (env) env.aims.length = n0;
  const r79n = /** @type {any} */ (N78)[k + '78'](...a); if (r79n != null && r79n !== false || V < 79) return r79n; if (env) env.aims.length = n0;
  const r80n = /** @type {any} */ (N79)[k + '79'](...a); if (r80n != null && r80n !== false || V < 80) return r80n; if (env) env.aims.length = n0;
  const r81n = /** @type {any} */ (N80)[k + '80'](...a); if (r81n != null && r81n !== false || V < 81) return r81n; if (env) env.aims.length = n0;
  return /** @type {any} */ (N81)[k + '81'](...a);
};
export const setV = v => { const w = V; V = v; return w; };

/** @typedef {any} Noun */ /** @typedef {any} Amount */ /** @typedef {any} Filter */ /** @typedef {any} Who */
/** @typedef {{ aims: any[], x: any, subj: any, vars: Record<string, any>, spell?: boolean, trig?: any }} Env */

const NUMS = /** @type {Record<string, number>} */ ({ a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, twenty: 20 });
const NW = '(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fifteen|twenty|\\d+|x)';
export const KW67 = ['flying', 'first strike', 'double strike', 'deathtouch', 'haste', 'hexproof', 'indestructible', 'lifelink', 'menace', 'reach', 'trample', 'vigilance', 'shroud', 'fear', 'intimidate', 'shadow', 'horsemanship', 'skulk', 'infect', 'wither', 'defender', 'persist', 'undying', 'myriad', 'melee', 'battle cry', 'flanking', 'mentor', 'training', 'islandwalk', 'swampwalk', 'forestwalk', 'mountainwalk', 'plainswalk', 'banding', 'ingest', 'dethrone', 'decayed', 'changeling'];
const COLORS = ['white', 'blue', 'black', 'red', 'green'];
const COL = /** @type {Record<string, string>} */ ({ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' });
const TYPES = ['creature', 'artifact', 'enchantment', 'land', 'planeswalker', 'instant', 'sorcery', 'battle', 'permanent', 'card', 'spell', 'token', 'kindred', 'source'];
const STATES = ['tapped', 'untapped', 'attacking', 'blocking', 'blocked', 'unblocked', 'legendary', 'basic', 'snow', 'historic', 'colorless', 'multicolored', 'monocolored', 'modified', 'commander', 'outlaw', 'enchanted', 'equipped', 'suspected', 'goaded', 'face-down', 'nontoken'];
const PLURAL = /** @type {Record<string, string>} */ ({ elves: 'elf', dwarves: 'dwarf', wolves: 'wolf', werewolves: 'werewolf', mercenaries: 'mercenary', allies: 'ally', faeries: 'faerie', sorceries: 'sorcery', battles: 'battle', plains: 'plains', mice: 'mouse', oxen: 'ox', geese: 'goose', fungi: 'fungus', octopuses: 'octopus', cyclopes: 'cyclops', harpies: 'harpy', zombies: 'zombie', heroes: 'hero', foxes: 'fox', thalakos: 'thalakos', sphinxes: 'sphinx', phoenixes: 'phoenix', homunculi: 'homunculus', treefolk: 'treefolk', merfolk: 'merfolk', pegasi: 'pegasus', bonuses: 'bonus' });

/** a number word, or null @param {string} w @returns {number | { x: 1 } | null} */
export function num67(w) { w = w.trim(); return w === 'x' ? { x: 1 } : w in NUMS ? NUMS[w] : /^\d+$/.test(w) ? +w : null; }

/** one adjective or noun, singular, or null when it isn't a word the engine can check @param {string} w */
function word(w) {
  if (/^non-?/.test(w) && w !== 'non') { const x = word(w.replace(/^non-?/, '')); return x ? 'non:' + x : null; }
  if (TYPES.includes(w) || STATES.includes(w) || COLORS.includes(w)) return w;
  if (w in PLURAL) w = PLURAL[w];
  if (CREATURE_TYPES.has(w) || OTHER_TYPES.has(w)) return w;
  const s = w.replace(/s$/, '');
  if (TYPES.includes(s) || s === 'commander' || CREATURE_TYPES.has(s) || OTHER_TYPES.has(s)) return s;
  return null;
}
const isNoun = (/** @type {string} */ w) => TYPES.includes(w) || CREATURE_TYPES.has(w) || OTHER_TYPES.has(w) || w === 'commander' || w === 'outlaw';

/** "flying, first strike, and haste" → the keywords, or null @param {string} s @returns {string[] | null} */
export function kwords(s) {
  const out = [];
  for (const w of s.trim().split(/,? and |, /)) { const x = w.trim(); if (!KW67.includes(x)) return null; out.push(x); }
  return out.length ? out : null;
}

/** A noun phrase without its article: "nontoken creatures you control with power 2 or less" → a filter, or null
 * @param {string} s @param {Env} [env] @returns {Filter | null} */
export function filt(s, env = newEnv()) {
  s = ' ' + s.trim();
  /** @type {any} */ const f = {};
  let m;
  /** @param {any} c */ const cmp = c => { (f.cmp ||= []).push(c); };
  for (let go = true; go;) {
    go = false;
    const cut = (/** @type {RegExp} */ re, /** @type {(m: RegExpMatchArray) => any} */ fn) => {
      if (go) return;
      const x = s.match(re);
      if (!x) return;
      if (fn(x) === false) return;
      s = s.slice(0, x.index) + (x.groups?.keep || ''); go = true;
    };
    cut(/ (?:that )?you control$/, () => { f.ctl = 'you'; });
    cut(/ (?:that )?you own$/, () => { f.own = 'you'; });
    cut(/ you both own and control$/, () => { f.own = 'you'; f.ctl = 'you'; });
    cut(/ (?:that )?you don't control$/, () => { f.ctl = 'notyou'; });
    cut(/ you control but don't own$/, () => { f.ctl = 'you'; f.own = 'notyou'; });
    cut(/ (?:that )?(?:an opponent controls|your opponents control|each opponent controls|one of your opponents controls)$/, () => { f.ctl = 'opp'; });
    cut(/ (?:that player|the player|they|that opponent|the chosen player|target player|target opponent) controls?$/, x => { if (/target/.test(x[0])) { f.ctl = 'pl'; f.pl = addAim(env, { player: /opponent/.test(x[0]) ? 'opp' : 'any' }, 0); } else f.ctl = 'that'; });
    cut(/ (?:its|that [a-z]+'s) controller controls$/, () => { f.ctl = 'itsctl'; });
    cut(/ defending player controls$/, () => { f.ctl = 'def'; });
    cut(/ on the battlefield$/, () => { f.ctl = f.ctl || 'any'; });
    cut(/ (?:in|from) your (graveyard|hand|library)$/, x => { f.zone = x[1]; f.zoneOf = 'you'; });
    cut(/ (?:in|from) (?:a|any|all|a single) graveyards?$/, x => { if (/single/.test(x[0])) return false; f.zone = 'graveyard'; f.zoneOf = 'any'; });
    cut(/ (?:in|from) (?:an opponent's|your opponents'|each opponent's) graveyards?$/, () => { f.zone = 'graveyard'; f.zoneOf = 'opp'; });
    cut(/ (?:in|from) (?:that player's|their|defending player's) (graveyard|hand)$/, x => { f.zone = x[1]; f.zoneOf = /defending/.test(x[0]) ? 'def' : 'that'; });
    cut(/ (?:in|from) target (player|opponent)'s (graveyard|hand)$/, x => { f.zone = x[2]; f.zoneOf = 'pl'; f.pl = addAim(env, { player: x[1] === 'opponent' ? 'opp' : 'any' }, -1); });
    cut(/ (?:with|that has|that have|that each have) (mana value|power|toughness|base power|base toughness) (\d+|x) or (less|greater|more)$/, x => { cmp({ s: x[1], op: x[3] === 'less' ? '<=' : '>=', v: num67(x[2]) }); });
    cut(/ (?:with|that has|that have) (mana value|power|toughness) (\d+|x)$/, x => { cmp({ s: x[1], op: '=', v: num67(x[2]) }); });
    cut(/ with mana value (\d+) or (\d+)$/, x => { cmp({ s: 'mana value', op: 'in', v: [+x[1], +x[2]] }); });
    cut(/ with power or toughness (\d+) or (less|greater)$/, x => { f.pot = { n: +x[1], op: x[2] === 'less' ? '<=' : '>=' }; });
    cut(/ with total (?:mana value|power) .*$/, () => false);
    cut(/ with (?:an? )?(odd|even) mana values?$/, x => { f.parity = x[1]; });
    cut(/ with (mana value|power|toughness) (less than or equal to|greater than or equal to|less than|greater than|equal to) (.+)$/, x => {
      if (/ (?:with|that|from|you control) /.test(x[3].replace(/number of .*/, ''))) return false;
      const a = amount(x[3], env); if (a == null) return false;
      cmp({ s: x[1], op: { 'less than or equal to': '<=', 'greater than or equal to': '>=', 'less than': '<', 'greater than': '>', 'equal to': '=' }[x[2]], v: a });
    });
    cut(/ with (?:lesser|less) (power|mana value|toughness)$/, x => { cmp({ s: x[1], op: '<', v: { n: 'stat', s: x[1], of: { k: 'ref', r: 'trig' } } }); });
    cut(/ with (?:the )?greatest (power|toughness|mana value)(?: among (creatures|permanents|artifacts)(?: (?:they|you) control)?)?$/, x => { f.max = x[1]; });
    cut(/ (?:with|that has|that have) toughness greater than its power$/, () => { f.tgtp = true; });
    cut(/ with power greater than (?:its|their) base power$/, () => { f.boosted = true; });
    cut(/ (?:with|that has|that have) (?:(?:a|an) |one or more )?([+-]\d\/[+-]\d|[a-z-]+) counters? on (?:it|them|him|her)$/, x => { f.ctr = x[1]; if (x[1] === 'more' || !/^[+-]|^[a-z-]+$/.test(x[1])) return false; });
    cut(/ (?:with|that has|that have) (?:a counter|counters|one or more counters) on (?:it|them)$/, () => { f.ctr = 'any'; });
    cut(/ (?:with|that has|that have) no counters on (?:it|them)$/, () => { f.noCtr = 'any'; });
    cut(/ without (?:a|an) ([+-]\d\/[+-]\d|[a-z]+) counter on (?:it|them)$/, x => { f.noCtr = x[1]; });
    cut(/ without ([a-z ]+)$/, x => { const k = kwords(x[1]); if (!k) return false; f.noKw = [...(f.noKw || []), ...k]; });
    cut(/ (?:with|that has|that have) ([a-z, ]+)$/, x => {
      const alts = x[1].split(/,? or |, /); const k = alts.every(w => KW67.includes(w.trim())) ? alts.map(w => w.trim()) : null;
      if (k) { f.kw = k; return; }
      const all = kwords(x[1]); if (!all) return false; f.kwAll = all;
    });
    cut(/ (?:that's|that are|that is) (tapped|untapped|attacking|blocking|legendary|enchanted|equipped|modified|goaded|suspected|white|blue|black|red|green|colorless|multicolored|monocolored)$/, x => { (f.also ||= []).push(x[1]); });
    cut(/ (?:that isn't|that aren't|that's not) (?:an? )?([a-z]+)$/, x => { const w = word(x[1]); if (!w) return false; (f.also ||= []).push('non:' + w); });
    cut(/ (?:that's|that are) (?:an? )?([a-z]+)(?: or (?:an? )?([a-z]+))?$/, x => { const a = word(x[1]), b = x[2] ? word(x[2]) : null; if (!a || (x[2] && !b)) return false; f.alsoAny = [...(f.alsoAny || []), b ? [a, b] : [a]]; });
    cut(/ (?:that are|that's) enchanted or equipped$/, () => { f.alsoAny = [...(f.alsoAny || []), ['enchanted', 'equipped']]; });
    cut(/ that (?:entered(?: the battlefield)?(?: under your control)?) this turn$/, () => { f.entered = true; });
    cut(/ that (attacked|blocked|attacked or blocked) this turn$/, x => { f.did = x[1]; });
    cut(/ that was dealt damage this turn$/, () => { f.hurt = true; });
    cut(/ that(?:'s| is| are) attacking you$/, () => { f.atkYou = true; });
    cut(/ attacking you$/, () => { f.atkYou = true; });
    cut(/ (?:that's|that is )?blocking (?:it|~|this creature)$/, () => { f.blkSelf = true; });
    cut(/ (?:that's )?blocked by (?:it|~)$/, () => { f.blkBySelf = true; });
    cut(/ (?:that's|that are )?attached to (?:it|~|that creature|that permanent)$/, x => { f.on = /~/.test(x[0]) ? 'self' : 'it'; });
    cut(/ attached to (?:a )?creatures?(?: you control)?$/, () => { f.onAny = true; });
    cut(/ of the chosen type$/, () => { f.chosen = 'type'; });
    cut(/ of the chosen color$/, () => { f.chosen = 'color'; });
    cut(/ of that (?:creature )?type$/, () => { f.chosen = 'type'; });
    cut(/ named ([a-z' ,-]+)$/, x => { f.named = x[1].trim(); });
    cut(/ other than (?:~|this creature|it)$/, () => { f.other = true; });
    cut(/ exiled with ~$/, () => { f.zone = 'exile'; f.with = true; });
    cut(/ you own (?:in|from) exile$/, () => { f.zone = 'exile'; f.zoneOf = 'you'; });
    if (V >= 68) N68.filt68(cut, f, cmp, env);
    if (V >= 69) N69.filt69(cut, f, cmp, env);
    if (V >= 70) N70.filt70(cut, f, cmp, env);
    if (V >= 71) N71.filt71(cut, f, cmp, env);
    if (V >= 72) N72.filt72(cut, f, cmp, env);
    if (V >= 73) N73.filt73(cut, f, cmp, env);
    if (V >= 74) N74.filt74(cut, f, cmp, env);
    if (V >= 75) N75.filt75(cut, f, cmp, env);
    if (V >= 76) N76.filt76(cut, f, cmp, env);
    if (V >= 77) N77.filt77(cut, f, cmp, env);
    if (V >= 78) N78.filt78(cut, f, cmp, env);
    if (V >= 79) N79.filt79(cut, f, cmp, env);
    if (V >= 80) N80.filt80(cut, f, cmp, env);
    if (V >= 81) N81.filt81(cut, f, cmp, env);
  }
  s = s.trim().replace(/-/g, m0 => m0);
  if (V >= 68) s = N68.front68(s, f, cmp);
  if (V >= 69) s = N69.front69(s, f, cmp);
  if (V >= 70) s = N70.front70(s);
  if (V >= 71) s = N71.front71(s);
  if (V >= 72) s = N72.front72(s);
  if (V >= 74) s = N74.front74(s);
  if (V >= 75) s = N75.front75(s);
  if (V >= 76) s = N76.front76(s);
  if (V >= 77) s = N77.front77(s);
  if (V >= 78) s = N78.front78(s);
  if (V >= 79) s = N79.front79(s);
  if (V >= 80) s = N80.front80(s);
  if (V >= 81) s = N81.front81(s);
  if ((m = s.match(/^(?:other|another) (.*)$/))) { f.other = true; s = m[1]; }
  if (!s) return null;
  // alternatives: "artifact, creature, or enchantment", "red or green creature", "noncreature, nonland permanent"
  const parts = s.split(/,? (?:and\/or|or|and) |, /).map(x => x.trim()).filter(Boolean);
  /** @type {string[][]} */ let alts = [];
  /** @type {string[]} */ let pre = [];
  const last = parts.length - 1;
  for (let i = 0; i < parts.length; i++) {
    const ws = [];
    for (const t of parts[i].replace(/^(?:an?|other) /, '').split(/\s+/)) { const w = word(t); if (!w) return null; ws.push(w); }
    // (adjectives before a comma that say "not": they all apply to what follows)
    if (i < last && ws.every(w => w.startsWith('non')) && !/ or | and\/or /.test(s)) { pre.push(...ws); continue; }
    alts.push([...pre, ...ws]);
  }
  if (!alts.length) return null;
  const end = alts[alts.length - 1];
  const noun = end.filter(isNoun);
  if (!noun.length) return null;
  // ("attacking or blocking creature", "red or green creature": an alternative with no noun takes the last one's)
  if (alts.length > 1) alts = alts.map((a, i) => (i === alts.length - 1 || a.some(isNoun) ? a : [...a, ...noun]));
  // ("instant or sorcery card": the word card or spell belongs to every alternative; "nontoken artifact or creature")
  if (alts.length > 1 && end.includes('card')) alts = alts.map(a => (a.includes('card') ? a : [...a, 'card']));
  if (alts.length > 1 && alts[0][0] && /^(?:non:|nontoken|legendary|tapped|untapped|attacking)/.test(alts[0][0]) && !COLORS.includes(alts[0][0]) && !/^(?:attacking|blocking|tapped) or /.test(s)) { const a0 = alts[0][0]; if (alts[0].length > 1 && alts.slice(1).every(a => !a.some(w => w.startsWith('non')))) alts = alts.map((a, i) => (i ? [a0, ...a] : a)); }
  // (rules 74) "red instant or sorcery spell": both are red
  if (V >= 74 && alts.length === 2 && COLORS.includes(alts[0][0]) && alts[0][1] === 'instant' && alts[1][0] === 'sorcery') alts = [alts[0], [alts[0][0], ...alts[1]]];
  f.alts = alts;
  if (alts.every(a => a.includes('card')) && !f.zone) f.card = true;
  return f;
}
const newEnv = () => /** @type {Env} */ ({ aims: [], x: null, subj: null, vars: {} });

/** a target is chosen for this effect: its number among the aims @param {Env} env @param {any} aim @param {number} pol +1 good for it, -1 bad, 0 unknown */
function addAim(env, aim, pol = 0) { if (V >= 70 && aim.f && !aim.f.zone) { const last = !!aim.f.alts.at(-1)?.includes('spell'), inst = (/** @type {string[]} */ a) => a.includes('instant') || a.includes('sorcery'), sp = aim.f.alts.filter((/** @type {string[]} */ a) => a.includes('spell') || (last && inst(a))), pe = aim.f.alts.filter((/** @type {string[]} */ a) => !(a.includes('spell') || (last && inst(a)))); if (sp.length) { const { alts: _a, ...rest } = aim.f; aim = { ...aim, sp: { ...rest, alts: sp }, f: pe.length ? { ...rest, alts: pe } : null }; } } if (env.vars.eachOpp && aim.f) { for (let k = 1; k < 4; k++) env.aims.push({ ...aim, pol, up: true, opp: k }); aim = { ...aim, up: true, opp: 0 }; env.vars.multi = true; } env.aims.push({ ...aim, pol }); return env.aims.length - 1; }

const REFS = /^(?:it|he|she|him|her|that (?:creature|permanent|card|token|land|artifact|enchantment|planeswalker|spell|vehicle|equipment|aura|creature or planeswalker|creature card)|the (?:creature|token|card|permanent|exiled card|exiled creature|chosen creature|revealed card|discarded card|returned card|sacrificed creature|land|copy))$/;
const CHOSEN = /^(?:the chosen (?:cards?|creatures?|permanents?|lands?|artifacts?)|each chosen creature)$/;
const REFP = /^(?:they|them|those (?:creatures|permanents|cards|tokens|lands|artifacts)|the (?:tokens|cards|creatures|exiled cards|returned cards|revealed cards)|each of (?:them|those creatures|those permanents)|both creatures|the copies)$/;

/** two nouns joined by "and" @param {string} s @param {Env} env @param {number} pol @returns {Noun | null} */
function pair(s, env, pol) {
  for (const x of s.matchAll(/,? and /g)) {
    const n0 = env.aims.length, a = s.slice(0, x.index), b = s.slice(/** @type {number} */ (x.index) + x[0].length);
    if (!/^(?:~|it|target|another target|up to|enchanted|equipped|each|all|that)\b/.test(b) && !/\btarget\b/.test(b)) continue;
    const na = noun(a, env, pol), nb = na && noun(b, env, pol);
    if (na && nb) return { k: 'many', l: [na, nb] };
    env.aims.length = n0;
  }
  return null;
}
/** A noun phrase with its article, target word or pronoun, or null @param {string} s @param {Env} env @param {number} [pol] @returns {Noun | null} */
export function noun(s, env, pol = 0) {
  s = s.trim().replace(/ each$/, '');
  let m;
  if (s === '~' || s === 'this creature' || s === 'this permanent' || s === '~ itself' || s === 'itself') return { k: 'ref', r: 'self' };
  if (/^(?:enchanted|equipped|fortified) (?:creature|permanent|land|artifact|planeswalker|enchantment|creature or vehicle)$/.test(s)) return { k: 'ref', r: 'att' };
  if (CHOSEN.test(s)) return { k: 'ref', r: 'chosen' };
  if (/^~ (?:from|in) your graveyard$/.test(s)) return { k: 'ref', r: 'self', z: 'graveyard' };
  if (/^the sacrificed (?:creature|permanent|artifact|land|enchantment|token|card)$/.test(s)) return { k: 'ref', r: 'sacd' };
  if ((m = s.match(/^a second target (.+)$/))) { const f = filt(m[1], env); if (!f) return null; f.other = f.other || false; return { k: 'slot', i: addAim(env, { f, second: true }, pol) }; }
  if ((m = s.match(/^that ([a-z-]+)$/)) && word(m[1])) return { k: 'ref', r: 'that' };
  if ((m = s.match(/^those ([a-z-]+)$/)) && word(m[1])) return { k: 'ref', r: 'those' };
  if (REFS.test(s)) return { k: 'ref', r: /^that |^the /.test(s) ? 'that' : 'it' };
  // ("they each get +1/+1" needs something before it that they are: a plural nothing named is not understood)
  if (REFP.test(s)) { if (!env.vars.named && !env.trig) env.vars.lost = true; return { k: 'ref', r: 'those' }; }
  if (/^(?:the other creature|the other)$/.test(s)) return null;
  if (s === 'any target') return { k: 'slot', i: addAim(env, { any: true }, pol) };
  if (s === 'any other target') return { k: 'slot', i: addAim(env, { any: true, other: true }, pol) };
  if ((m = s.match(/^(?:target )?(player|opponent) or planeswalker$/)) && /^target/.test(s)) return { k: 'slot', i: addAim(env, { any: true, noCreature: true, opp: m[1] === 'opponent' }, pol) };
  // targets
  if ((m = s.match(/^(?:each of )?(up to )?(?:(one|two|three|four|five|six|x|any number of|one or two|one or more|one, two, or three) )?(another |other )?target (.+)$/)) || (m = s.match(/^(another )()()target (.+)$/))) {
    let [, up, n, oth, rest] = m;
    if (/^another /.test(s)) oth = 'another ';
    const n1 = env.aims.length, f = filt(rest, env);
    // (a spell on the stack isn't one of the things this reader can aim at: "target spell or nonland permanent")
    if (V >= 68 && V < 70 && f?.alts.some((/** @type {string[]} */ a) => a.includes('spell'))) { env.aims.length = n1; return null; }
    if (!f) { env.aims.length = n1; if (/ and /.test(rest)) return pair(s, env, pol); return null; }
    if (oth) f.other = true;
    const cnt = n === 'one or more' ? 4 : !n || n === 'one' ? 1 : n === 'any number of' ? 6 : n === 'one or two' ? 2 : /^one, two/.test(n) ? 3 : num67(n);
    if (cnt === null) return null;
    const min0 = up || n === 'any number of' ? 0 : n && /^one or|^one, two/.test(n) ? 1 : 99;
    if (typeof cnt === 'object') {
      const grp = env.aims.length, ids = [];
      for (let i = 0; i < 6; i++) ids.push(addAim(env, { f, up: true, grp, xth: i }, pol));
      return { k: 'slots', i: ids };
    }
    if (cnt === 1 && env.vars.eachOpp) { const i = addAim(env, { f }, pol); return { k: 'slots', i: [i, i - 1, i - 2, i - 3] }; }
    if (cnt === 1) return { k: 'slot', i: addAim(env, { f, ...(min0 === 0 ? { up: true } : {}) }, pol) };
    const grp = env.aims.length, ids = [];
    for (let i = 0; i < cnt; i++) ids.push(addAim(env, { f, grp, ...(i >= min0 ? { up: true } : {}) }, pol));
    return { k: 'slots', i: ids };
  }
  if ((m = s.match(/^(?:each|all|every) (.+)$/))) { const f = filt(m[1], env); return f ? { k: 'all', f } : null; }
  if ((m = s.match(new RegExp(`^(up to |any number of |exactly )?(${NW} )?(or more )?(.+)$`)))) {
    const any = m[1] === 'any number of ';
    const n = m[2] ? num67(m[2]) : 1;
    const rest = m[4], n0 = env.aims.length;
    const f = (!m[1] && !m[2]) || /^target /.test(rest) || n == null ? null : filt(rest, env);
    if (!f) env.aims.length = n0;
    if (f) return { k: 'pick', min: any || m[1] === 'up to ' ? 0 : n, max: any || m[3] ? 99 : n, f };
  }
  if ((m = s.match(/^another (.+)$/))) { const f = filt('other ' + m[1], env); return f ? { k: 'pick', min: 1, max: 1, f } : null; }
  // "~ and up to one other target creature", "target creature you control and target creature you don't control"
  { const no = pair(s, env, pol); if (no) return no; }
  // a bare plural is a group: "creatures you control", "other attacking Goblins"
  if (/\b(?:[a-z]+s|elves|dwarves|wolves|merfolk|allies|treefolk)\b/.test(s) && !/^(?:target|up|any|one|two|three|that|those|its|the|x|cards?)\b/.test(s)) { const n0 = env.aims.length, f = filt(s, env); if (f && !f.zone) return { k: 'all', f }; env.aims.length = n0; }
  return V >= 68 ? more('noun', s, env, pol) : null;
}

/** A player phrase, or null @param {string} s @param {Env} env @param {number} [pol] @returns {Who | null} */
export function who(s, env, pol = 0) {
  s = s.trim();
  let m;
  if ((m = s.match(/^each (opponent|player|other player|other opponent) (?:who (.+)|with (.+ in hand))$/))) {
    const c = cond67('that player ' + (m[2] || 'has ' + m[3]).replace(/^doesn't have/, 'has no').replace(/^does$/, ''), env);
    return c ? { k: m[1] === 'opponent' ? 'opps' : m[1] === 'player' ? 'each' : m[1] === 'other player' ? 'others' : 'oppsBut', cond: c } : null;
  }
  switch (s) {
    case 'you': return { k: 'you' };
    case 'each player': case 'all players': case 'players': return { k: 'each' };
    case 'each opponent': case 'each of your opponents': case 'your opponents': return { k: 'opps' };
    case 'each other player': return { k: 'others' };
    case 'each other opponent': return { k: 'oppsBut' };
    case 'that player': case 'that opponent': case 'the player': return { k: 'that' };
    case 'they': return { k: 'they' };
    case 'its controller': case "that creature's controller": case "that permanent's controller": case "that spell's controller": case "that land's controller": case "that artifact's controller": case 'their controller': case 'the controller': return { k: 'ctl' };
    case "that card's owner": case 'its owner': case "that creature's owner": case "that permanent's owner": return { k: 'own' };
    case 'defending player': case 'the defending player': return { k: 'def' };
    case "~'s controller": return { k: 'you' };
    case "enchanted creature's controller": case "enchanted permanent's controller": case "enchanted land's controller": return { k: 'attctl' };
    case 'enchanted player': case 'enchanted opponent': return { k: 'attpl' };
    case 'the active player': return { k: 'active' };
    case 'an opponent': case 'an opponent of your choice': return { k: 'opp1' };
    case 'target player': return { k: 'slot', i: addAim(env, { player: 'any' }, pol) };
    case 'target opponent': return { k: 'slot', i: addAim(env, { player: 'opp' }, pol) };
    case 'another target player': return { k: 'slot', i: addAim(env, { player: 'other' }, pol) };
    case 'any number of target players': case 'any number of target opponents': case 'up to two target players': { const l = []; for (let i = 0; i < (/two/.test(s) ? 2 : 4); i++) l.push(addAim(env, { player: /opponents$/.test(s) ? 'opp' : 'any', up: true, pgrp: true }, pol)); return { k: 'slots', i: l }; }
    case 'up to one target player': return { k: 'slot', i: addAim(env, { player: 'any', up: true }, pol) };
    default: return V >= 68 ? more('who', s, env, pol) : null;
  }
}
const WHO = "(?:you|each player|each opponent|each of your opponents|your opponents|each other player|each other opponent|that player|that opponent|the player|they|its controller|its owner|their controller|that (?:creature|permanent|spell|land|artifact)'s (?:controller|owner)|that card's owner|(?:the )?defending player|~'s controller|enchanted (?:creature|permanent|land)'s controller|enchanted player|the active player|an opponent|target player|target opponent|another target player|any number of target players|any number of target opponents|up to two target players|up to one target player|all players|players)";

/** the player words of a sentence, with those rules 68 adds */
const whoRe = () => (V >= 68 ? WHO.replace(/\)$/, "|that attacking player|the attacking player|the chosen player|the chosen opponent|that [a-z]+'s controller|the monarch|one or two target players|two target players|up to one target opponent|the player to your (?:left|right))") : WHO);

/** An amount: "3", "x", "twice the number of Goblins you control", "that creature's power", or null
 * @param {string} s @param {Env} env @returns {Amount | null} */
export function amount(s, env) {
  s = s.trim().replace(/^(?:an amount (?:of [a-z{}]+ )?)?equal to /, '');
  const n = num67(s);
  if (n != null) return n;
  let m;
  if (/^(?:that much|that many|the same number|this much)$/.test(s)) return { n: 'that' };
  if ((m = s.match(/^(?:twice|double) (.+)$/))) { const a = amount(m[1], env); return a == null ? null : { n: 'mul', k: 2, a }; }
  if ((m = s.match(/^three times (.+)$/))) { const a = amount(m[1], env); return a == null ? null : { n: 'mul', k: 3, a }; }
  if ((m = s.match(/^half (.+?),? rounded (up|down)$/))) { const a = amount(m[1], env); return a == null ? null : { n: 'half', up: m[2] === 'up', a }; }
  if ((m = s.match(/^(\d+|one|two|three) plus (.+)$/)) || (m = s.match(/^(.+) plus (\d+|one|two|three)$/))) { const a = amount(m[1], env), b = amount(m[2], env); return a == null || b == null ? null : { n: 'add', a, b }; }
  if ((m = s.match(/^that (?:creature|card|spell|permanent)'s power and toughness$/))) return null;
  if ((m = s.match(/^(.+) minus (\d+|one|two|three)$/))) { const a = amount(m[1], env), b = num67(m[2]); return a == null || typeof b !== 'number' ? null : { n: 'add', a, b: -b }; }
  if ((m = s.match(/^the number of (.+)$/))) return count(m[1], env);
  if ((m = s.match(/^the (greatest|highest) (power|toughness|mana value) among (.+)$/))) { const f = filt(m[3], env); return f ? { n: 'max', s: m[2], f } : null; }
  if ((m = s.match(/^the (?:total|combined) (power|toughness|mana value) of (.+)$/))) { const no = noun(m[2], env) || (() => { const f = filt(m[2], env); return f ? { k: 'all', f } : null; })(); return no ? { n: 'sum', s: m[1], of: no } : null; }
  if ((m = s.match(/^(.+?)(?:'s|s') (power|toughness|mana value|base power)$/))) { const no = noun(m[1], env); return no ? { n: 'stat', s: m[2], of: no } : null; }
  if ((m = s.match(/^its (power|toughness|mana value|base power)$/))) return { n: 'stat', s: m[1], of: { k: 'ref', r: 'it' } };
  if (/^(?:your life total)$/.test(s)) return { n: 'life', w: { k: 'you' } };
  if (/^(?:their life total|that player's life total|their life)$/.test(s)) return { n: 'life', w: { k: 'that' } };
  if (/^(?:their library|that player's library)$/.test(s)) return { n: 'lib', w: { k: 'that' } };
  if (/^(?:that damage|that life|the result|that result|that number|that excess damage)$/.test(s)) return { n: 'that' };
  if (/^the amount of mana spent to cast (?:~|it|that spell)$/.test(s)) return { n: 'spent', it: !/~$/.test(s) };
  if (/^the excess damage(?: dealt)?(?: this way)?$/.test(s)) return { n: 'excess' };
  if (/^(?:the (?:amount of )?|the total )?life (?:lost|gained) this way$/.test(s)) return { n: 'lifeWay' };
  if ((m = s.match(/^the (?:amount of )?(?:life you (gained|lost)) this turn$/))) return { n: 'turn', w: m[1] };
  if (/^the damage dealt(?: to (?:it|that creature|them))?(?: this way)?$/.test(s) || /^the amount of damage dealt this way$/.test(s)) return { n: 'dealt' };
  if ((m = s.match(/^your devotion to (white|blue|black|red|green)$/))) return { n: 'dev', c: COL[m[1]] };
  if (/^your speed$/.test(s)) return { n: 'speed' };
  return V >= 68 ? more('amount', s, env) : null;
}
/** what "the number of …" and "for each …" count @param {string} s @param {Env} env @returns {Amount | null} */
export function count(s, env) {
  let m;
  s = s.trim();
  if (V >= 68) { const c = more('count', s, env); if (c) return c; }
  if (/^cards? in your hand$/.test(s)) return { n: 'hand', w: { k: 'you' } };
  if (/^cards? in (?:that player's|their) hand$/.test(s)) return { n: 'hand', w: { k: 'that' } };
  if (/^cards? in (?:its controller's|enchanted player's) hand$/.test(s)) return { n: 'hand', w: { k: 'ctl' } };
  if ((m = s.match(/^cards? in target (player|opponent)'s hand$/))) return { n: 'hand', w: { k: 'slot', i: addAim(env, { player: m[1] === 'opponent' ? 'opp' : 'any' }, -1) } };
  if (/^counters? (?:it|~|that creature) had on (?:it|~)$/.test(s)) return { n: 'ctr', kind: 'any', of: { k: 'ref', r: 'it' } };
  if ((m = s.match(/^([+-]1\/[+-]1|[a-z]+) counters? (?:it|~|that creature) had on (?:it|~)$/))) return { n: 'ctr', kind: m[1], of: { k: 'ref', r: 'it' } };
  if (/^counters? removed this way$|^cards? (?:discarded|drawn|exiled|milled|returned|revealed) this way$/.test(s)) return { n: 'that' };
  if (/^creatures? blocking (?:it|~)$/.test(s)) return { n: 'blockers' };
  if (/^cards? revealed this way$|^(?:coins? that came up heads|flips? you won|flips? won)(?: this way)?$|^heads$/.test(s)) return { n: 'that' };
  if ((m = s.match(/^(.+? cards?) (?:in your graveyard and\/or in exile that you own|you own in exile and in your graveyard)$/))) { const f = filt(m[1], env); return f ? { n: 'add', a: { n: 'count', f: { ...f, zone: 'graveyard', zoneOf: 'you' } }, b: { n: 'count', f: { ...f, zone: 'exile', zoneOf: 'you' } } } : null; }
  if (/^cards? in all players' hands$/.test(s)) return { n: 'hand', w: { k: 'each' } };
  if (/^opponents? you have$/.test(s) || s === 'opponent' || s === 'opponents') return { n: 'opps' };
  if (s === 'player' || s === 'players' || s === 'players in the game') return { n: 'pls' };
  if ((m = s.match(/^([+-]\d\/[+-]\d|[a-z-]+) counters? on (.+)$/))) { const no = noun(m[2], env); return no ? { n: 'ctr', kind: m[1], of: no } : null; }
  if ((m = s.match(/^counters? on (.+)$/))) { const no = noun(m[1], env); return no ? { n: 'ctr', kind: 'any', of: no } : null; }
  if (/^(?:other )?spells? (?:you've cast|you cast) this turn$/.test(s)) return { n: 'cast', other: /^other/.test(s) };
  if ((m = s.match(/^([a-z, ]+?) spells? (?:you've cast|you cast) this turn$/))) { const f = filt(m[1] + ' spell', env); return f ? { n: 'cast', f } : null; }
  if (/^creatures? that died this turn$/.test(s)) return { n: 'died' };
  if (/^cards? you've drawn this turn$/.test(s)) return { n: 'drawn' };
  if (/^colors? of mana spent to cast (?:~|it)$/.test(s)) return { n: 'converge' };
  if (/^(?:basic )?land types? among lands you control$/.test(s)) return { n: 'domain' };
  if (/^card types? among cards in your graveyard$/.test(s)) return { n: 'gyTypes', w: { k: 'you' } };
  if (/^card types? among cards in all graveyards$/.test(s)) return { n: 'gyTypes', w: { k: 'each' } };
  if (/^colors? among permanents you control$/.test(s)) return { n: 'colors' };
  if (/^times? (?:it|~) was kicked$/.test(s)) return { n: 'kicked' };
  if ((m = s.match(/^(.+?) (?:destroyed|exiled|sacrificed|returned|discarded|milled|tapped|put into (?:a|your|their) graveyard|created|chosen|revealed)(?: from [a-z' ]+)? this way$/))) { const f = filt(m[1], env); return f || /^(?:cards?|creatures?|permanents?)$/.test(m[1]) ? { n: 'way', f: f || filt(m[1]) } : null; }
  if (/^cards? in your library$/.test(s)) return { n: 'lib', w: { k: 'you' } };
  if (/^(?:poison|experience|energy|rad) counters? (?:you have|they have|that player has)$/.test(s)) return { n: 'pctr', kind: s.split(' ')[0], w: { k: /you/.test(s) ? 'you' : 'that' } };
  if (/^creatures? in your party$/.test(s)) return { n: 'party' };
  if (/^aura and equipment attached to (.+)$/.test(s)) { const no = noun(s.slice(27), env); return no ? { n: 'attached', of: no } : null; }
  const f = filt(s, env);
  return f ? { n: 'count', f } : null;
}

/** A condition, or null when it can't be checked @param {string} s @param {Env} [env] @returns {any} */
export function cond67(s, env = newEnv()) {
  const n0 = env.aims.length, c = cond0(s, env); if (c || V < 68) return c;
  env.aims.length = n0; return more('cond', s.trim().replace(/[.,]$/, ''), env);
}
/** @param {string} s @param {Env} env @returns {any} */
function cond0(s, env) {
  s = s.trim().replace(/[.,]$/, '');
  let m;
  const C = (/** @type {string} */ t, x = {}) => ({ c: 'c67', t, ...x });
  /** @param {string} w */ const N = w => num67(w);
  if ((m = s.match(/^(.+?),? and (?!toughness|power)(.+)$/))) { const a = cond67(m[1], env), b = a && cond67(m[2], env); if (a && b) return C('and', { a, b }); }
  if (/ or /.test(s) && (m = s.match(/^(.+?),? or if (.+)$/))) { const a = cond67(m[1], env), b = a && cond67(m[2], env); if (a && b) return C('or', { a, b }); }
  // counting permanents
  if ((m = s.match(/^(you|an opponent|that player|defending player|no opponent|each opponent|its controller|enchanted player|they|your opponents) controls? (.+)$/))) {
    const w = m[1], rest = m[2];
    let x;
    if ((x = rest.match(/^(?:no|neither) (.+)$/))) { const f = filt(x[1], env); return f ? C('ctl', { w, f, op: '=', n: 0 }) : null; }
    if ((x = rest.match(/^more (.+?) than (?:you|each opponent|an opponent|any opponent|each other player|that player|they)(?: do| does)?$/))) { const f = filt(x[1], env); return f ? C('more', { w, f, than: /than (.+?)(?: do| does)?$/.exec(rest)?.[1] }) : null; }
    if ((x = rest.match(new RegExp(`^(?:at least )?(${NW}) (?:or (more|fewer|less) )?(.+)$`))) && (N(x[1]) != null)) {
      let r = x[3]; let dn = false;
      if (/ with different names$/.test(r)) { r = r.replace(/ with different names$/, ''); dn = true; }
      const f = filt(r, env); if (!f) return null;
      const one = /^an?$/.test(x[1]) && !x[2];
      return C('ctl', { w, f, op: x[2] === 'more' || one || /^at least/.test(rest) ? '>=' : x[2] ? '<=' : /^(?:exactly )/.test(rest) ? '=' : '>=', n: N(x[1]), ...(dn ? { dn } : {}) });
    }
    if ((x = rest.match(/^exactly (\w+) (.+)$/))) { const f = filt(x[2], env), n = N(x[1]); return f && n != null ? C('ctl', { w, f, op: '=', n }) : null; }
    if ((x = rest.match(/^another (.+)$/))) { const f = filt('other ' + x[1], env); return f ? C('ctl', { w, f, op: '>=', n: 1 }) : null; }
    if (/^your commander$/.test(rest)) return C('cmdr');
    return null;
  }
  if ((m = s.match(/^(your|an opponent's|that player's|defending player's|each opponent's) life total is (\w+) or (less|greater|more)$/)) && N(m[2]) != null) return C('life', { w: m[1], n: N(m[2]), op: m[3] === 'less' ? '<=' : '>=' });
  if ((m = s.match(/^(you|an opponent|a player|that player) (?:has|have) (\w+) or (less|more) life$/)) && N(m[2]) != null) return C('life', { w: m[1], n: N(m[2]), op: m[3] === 'less' ? '<=' : '>=' });
  if (/^you have more life than an opponent$/.test(s)) return C('lifeMore');
  if (/^an opponent has more life than you$/.test(s)) return C('lifeLess');
  if (/^you have at least (\d+) life more than your starting life total$/.test(s)) return C('lifeOver', { n: +(s.match(/\d+/)?.[0] || 0) });
  if ((m = s.match(/^(you|an opponent|that player|defending player|each player|they|its controller) (?:has|have) (no|\w+)(?: or (more|fewer|less))? cards in (?:your |their )?hand$/))) { const n = m[2] === 'no' ? 0 : N(m[2]); return n == null ? null : C('hand', { w: m[1], n, op: m[3] === 'more' ? '>=' : m[3] ? '<=' : '=' }); }
  if (/^you have more cards in hand than (?:each|an) opponent$/.test(s)) return C('handMore', { all: /each/.test(s) });
  if (/^it's your turn$/.test(s)) return C('turn', { you: true });
  if (/^it(?:'s not| isn't) your turn$/.test(s)) return C('turn', { you: false });
  if (/^it's (?:that player's|their) turn$/.test(s)) return C('turnThat');
  if (/^it's the first combat phase of the turn$/.test(s)) return C('firstCombat');
  if (/^it's your main phase$/.test(s)) return C('main');
  if (/^(?:you attacked|you've attacked)(?: with a creature)? this turn$/.test(s)) return C('attacked');
  if ((m = s.match(/^you attacked with (\w+) or more creatures this turn$/)) && N(m[1]) != null) return C('attackedN', { n: N(m[1]) });
  if ((m = s.match(/^(?:a|another) creature died(?: under your control)? this turn$/))) return C('died', { mine: /your/.test(s) });
  if (/^no creatures died this turn$/.test(s)) return C('not', { a: C('died') });
  if (/^you gained life this turn$/.test(s)) return C('gained', { n: 1 });
  if ((m = s.match(/^you gained (\w+) or more life this turn$/)) && N(m[1]) != null) return C('gained', { n: N(m[1]) });
  if (/^(?:an|that) opponent lost life this turn$/.test(s)) return C('oppLost', { n: 1 });
  if (/^you lost life this turn$/.test(s)) return C('lost');
  if (/^an opponent was dealt damage this turn$/.test(s)) return C('oppHurt');
  if (/^you've cast another spell this turn$/.test(s)) return C('castN', { n: 2 });
  if ((m = s.match(/^you've cast (\w+) or more spells this turn$/)) && N(m[1]) != null) return C('castN', { n: N(m[1]) });
  if ((m = s.match(/^you've cast (?:an?|another) (.+?) this turn$/))) { const f = filt(m[1], env); return f ? C('castF', { f, n: /another/.test(s) ? 2 : 1 }) : null; }
  if (/^you haven't cast a spell this turn$/.test(s)) return C('not', { a: C('castN', { n: 1 }) });
  if ((m = s.match(/^(you(?:'ve)?|a|an) (.+?) entered(?: the battlefield)? under your control this turn$/))) { const f = filt(m[2], env); return f ? C('ctl', { w: 'you', f: { ...f, entered: true }, op: '>=', n: 1 }) : null; }
  if (/^you descended this turn$/.test(s)) return C('desc');
  if ((m = s.match(/^you've drawn (\w+) or more cards this turn$/)) && N(m[1]) != null) return C('drawn', { n: N(m[1]) });
  // ~ itself, and "it"
  const REF = "(~|it|that creature|enchanted creature|equipped creature|that permanent|enchanted permanent|that card|the exiled card|this creature|he|she|that spell|the discarded card|the sacrificed creature)";
  if ((m = s.match(new RegExp(`^${REF} (is|was|isn't|wasn't|are|weren't) (.+)$`))) || (m = s.match(/^(it|that)('s) (not )?(.+)$/) ? (/** @type {any} */ (x => [x[0], x[1] === 'that' ? 'that creature' : 'it', x[3] ? "isn't" : 'is', x[4]]))(s.match(/^(it|that)('s) (not )?(.+)$/)) : null)) {
    const of = noun(m[1], env), neg = /n't/.test(m[2]), wh = m[3];
    if (!of) return null;
    const X = (/** @type {any} */ c) => (neg ? C('not', { a: c }) : c);
    if (wh === 'kicked') return X(C('kicked'));
    if (/^kicked twice$/.test(wh)) return null;
    if (/^(?:on the battlefield|still on the battlefield)$/.test(wh)) return X(C('zone', { of, z: 'battlefield' }));
    if ((/** @type {any} */ (m = wh.match(/^in (your|a|its owner's) (graveyard|hand|exile)$/)))) return X(C('zone', { of, z: m[2], mine: m[1] === 'your' }));
    if (wh === 'exiled') return X(C('zone', { of, z: 'exile' }));
    if (/^(?:tapped|untapped|attacking|blocking|enchanted|equipped|modified|legendary|suspected|goaded|monstrous|renowned|attacking alone|saddled|white|blue|black|red|green|colorless|multicolored)$/.test(wh)) return X(C('is', { of, f: { alts: [[wh]] } }));
    if (/^cast$/.test(wh)) return X(C('wasCast', { of }));
    const f = filt(wh.replace(/^(?:an?|another) /, ''), env);
    return f ? X(C('is', { of, f })) : null;
  }
  if ((m = s.match(new RegExp(`^${REF} (?:has|had) (?:an? )?([a-z ]+)$`))) && KW67.includes(m[2])) { const of = noun(m[1], env); return of ? C('kw', { of, kw: m[2] }) : null; }
  if ((m = s.match(new RegExp(`^${REF} (?:has|had) (no|an?|\\w+)(?: or (more|fewer|less))?(?: ([+-]\\d/[+-]\\d|[a-z-]+))? counters? on (?:it|them|him|her)$`)))) { const of = noun(m[1], env), n = m[2] === 'no' ? 0 : N(m[2]); return of && n != null ? C('ctr', { of, kind: m[4] || 'any', n: /** @type {any} */ (n) || 0, op: m[3] === 'more' || (/^an?$/.test(m[2]) && !m[3]) ? '>=' : m[3] ? '<=' : n === 0 ? '=' : '>=' }) : null; }
  if ((m = s.match(/^there (?:is|are) (no|an?|\w+)(?: or (more|fewer))? ([+-]\d\/[+-]\d|[a-z-]+) counters? on (.+)$/)) && !/^(?:card|creature)/.test(m[3])) { const of = noun(m[4], env), n = m[1] === 'no' ? 0 : N(m[1]); return of && n != null ? C('ctr', { of, kind: m[3], n, op: m[2] === 'fewer' ? '<=' : n === 0 ? '=' : '>=' }) : null; }
  if ((m = s.match(/^(.+?)'s (power|toughness|mana value) is (.+?)(?: or (greater|more|less))?$/)) || (m = s.match(/^its (power|toughness|mana value) (?:is|was) (.+?)(?: or (greater|more|less))?$/) ? (/** @type {any} */ (x => [x[0], 'it', x[1], x[2], x[3]]))(s.match(/^its (power|toughness|mana value) (?:is|was) (.+?)(?: or (greater|more|less))?$/)) : null)) {
    const of = noun(m[1], env); if (!of) return null;
    let r = m[3], op = m[4] ? (m[4] === 'less' ? '<=' : '>=') : '=';
    let x; if ((x = r.match(/^(greater|less) than (or equal to )?(.+)$/))) { op = (x[1] === 'less' ? '<' : '>') + (x[2] ? '=' : ''); r = x[3]; }
    const v = amount(r, env); return v == null ? null : C('stat', { of, s: m[2], op, v });
  }
  if ((m = s.match(new RegExp(`^${REF} (attacked|blocked|dealt damage|entered)(?: the battlefield| to an opponent)? this turn$`)))) { const of = noun(m[1], env); return of && m[2] !== 'dealt damage' ? C('didTurn', { of, d: m[2] }) : null; }
  if (/^you cast (?:it|~)(?: from (?:your hand|a hand))?$/.test(s)) return C('youCast', { hand: /hand/.test(s) });
  if (/^(?:it|~) was cast(?: from (?:your hand))?$/.test(s)) return C('youCast', { hand: /hand/.test(s) });
  if (/^(?:it|~) was cast from (?:your|a) graveyard$/.test(s)) return C('castZone', { z: 'graveyard' });
  if (/^(?:it|~) was cast from exile$/.test(s)) return C('castZone', { z: 'exile' });
  // graveyards
  if ((m = s.match(/^there (?:is|are) (no|\w+)(?: or (more|fewer))? (.+?) (in your graveyard|in all graveyards|on the battlefield|in a graveyard)$/))) { const n = m[1] === 'no' ? 0 : N(m[1]); const a = count(`${m[3]} ${m[4]}`, env); return n == null || !a ? null : C('cmp', { a, op: n === 0 ? '=' : m[2] === 'fewer' ? '<=' : '>=', b: n }); }
  if ((m = s.match(/^(?:an?|another) (.+?) (?:is|card is) in your graveyard$/))) { const f = filt(m[1].replace(/ card$/, '') + ' card in your graveyard', env); return f ? C('cmp', { a: { n: 'count', f }, op: '>=', b: 1 }) : null; }
  if ((m = s.match(/^there are (\w+) or more card types among cards in your graveyard$/)) && N(m[1]) != null) return C('cmp', { a: { n: 'gyTypes', w: { k: 'you' } }, op: '>=', b: N(m[1]) });
  if ((m = s.match(/^x is (\w+) or (more|greater|less)$/)) && N(m[1]) != null) return C('cmp', { a: { x: 1 }, op: m[2] === 'less' ? '<=' : '>=', b: N(m[1]) });
  if ((m = s.match(/^(?:it|that card|that creature) shares a (creature|card) type with (~|it|that creature|that card)$/))) return C('shares', { of: noun(m[2], env), what: m[1] });
  if (/^(?:that spell|a spell|it|that ability|that spell or ability) is countered this way$|^you countered (?:it|that spell) this way$/.test(s)) return C('did');
  if (/^(?:you|they|that player) (?:do|does)$/.test(s)) return C('did');
  if (/^(?:you|they|that player) (?:don't|doesn't|can't)$/.test(s)) return C('not', { a: C('did') });
  if (/^(?:its|~'s) surge cost was paid$/.test(s)) return C('altTag', { tag: 'surge' });
  if (/^tribute wasn't paid$/.test(s)) return C('noTribute');
  if (/^the result is (\d+) or (?:higher|greater|more)$/.test(s)) return C('cmp', { a: { n: 'that' }, op: '>=', b: +(s.match(/\d+/)?.[0] || 0) });
  if ((m = s.match(/^you (?:don't|didn't) put (?:the|a) card into your hand(?: this way)?$/))) return C('not', { a: C('did') });
  if ((m = s.match(/^(?:a|an) (.+?) card (?:is|was) (?:revealed|milled|discarded|exiled) this way$/))) { const f = filt(m[1] + ' card', env); return f ? C('cmp', { a: { n: 'way2', f }, op: '>=', b: 1 }) : null; }
  if ((m = s.match(/^the result is (\d+) or (less|lower|fewer)$/)) || (m = s.match(/^you roll a (\d+)()$/))) return C('cmp', { a: { n: 'that' }, op: m[2] ? '<=' : '=', b: +m[1] });
  if ((m = s.match(/^there (?:is|are) (\w+) or more cards exiled with ~$/)) && N(m[1]) != null) return C('cmp', { a: { n: 'count', f: { alts: [['card']], zone: 'exile', zoneOf: 'any', with: true } }, op: '>=', b: N(m[1]) });
  if (/^(?:it|~) was enchanted or equipped$/.test(s)) return null;
  if (/^you didn't cast a spell this turn$/.test(s)) return C('not', { a: C('castN', { n: 1 }) });
  if (/^(?:it|~) was foretold$/.test(s)) return C('castZone', { z: 'exile' });
  if (/^(?:it|~) was cast from a graveyard$/.test(s)) return C('castZone', { z: 'graveyard' });
  if (/^you're the monarch$/.test(s)) return C('monarch');
  if (/^there is no monarch$/.test(s)) return C('noMonarch');
  if (/^no spells were cast last turn$/.test(s)) return C('lastTurn', { op: '=', n: 0 });
  if (/^a player cast two or more spells last turn$/.test(s)) return C('lastTurn', { op: '>=', n: 2, one: true });
  if (/^a permanent (?:you controlled )?left the battlefield(?: under your control)? this turn$/.test(s)) return C('left');
  if (/^a nonland permanent left the battlefield this turn or a spell was warped this turn$/.test(s)) return C('void');
  if (/^you have a full party$/.test(s)) return C('cmp', { a: { n: 'party' }, op: '>=', b: 4 });
  if ((m = s.match(/^(?:at least )?(\w+)(?: or more)? mana was spent to cast (?:it|that spell|~)$/)) && N(m[1]) != null) return C('spent', { n: N(m[1]), it: !/~$/.test(s) });
  if ((m = s.match(/^((?:\{[wubrgc]\})+) (?:was|were) spent to cast (?:it|~)$/))) return C('spentCol', { syms: [...m[1].matchAll(/\{(.)\}/g)].map(x => x[1].toUpperCase()) });
  if ((m = s.match(/^§(\w+)$/))) return C('own', { id: m[1] });
  if ((m = s.match(/^you control the (.+?) with the greatest (power|toughness|mana value)(?: or tied for the greatest \2)?$/))) { const f = filt(m[1], env); return f ? C('greatest', { f, s: m[2] }) : null; }
  if (/^(?:it|~|that creature) had (?:one or more )?counters on it$/.test(s)) return C('ctr', { of: noun(/^~/.test(s) ? '~' : 'it', env), kind: 'any', n: 1, op: '>=' });
  if (/^you had a land enter(?: the battlefield)? under your control this turn$/.test(s)) return C('ctl', { w: 'you', f: { alts: [['land']], entered: true }, op: '>=', n: 1 });
  if (/^excess damage was dealt(?: to (?:it|that creature|a creature))? this way$/.test(s)) return C('excess');
  if ((m = s.match(/^(\w+) or more creatures died this turn$/)) && N(m[1]) != null) return C('cmp', { a: { n: 'died' }, op: '>=', b: N(m[1]) });
  if (/^(?:a|one or more) cards? left your graveyard this turn$/.test(s)) return C('gyLeft');
  if (/^you gained or lost life this turn$/.test(s)) return C('or', { a: C('gained', { n: 1 }), b: C('lost') });
  if (/^an opponent has more cards in hand than you$/.test(s)) return C('handLess');
  if (/^an opponent controls more lands than you$/.test(s)) return C('more', { w: 'an opponent', f: { alts: [['land']] }, than: 'you' });
  if ((m = s.match(/^x is (\d+)$/))) return C('cmp', { a: { x: 1 }, op: '=', b: +m[1] });
  if (/^(?:they|that player) (?:has|have) the most life$|^~ is attacking the player with the most life$/.test(s)) return null;
  if (/^your life total is less than or equal to half your starting life total$|^your life total is less than or equal to half your starting life total$/.test(s)) return C('lifeHalf');
  if (/^you haven't cast a spell from your hand this turn$/.test(s)) return null;
  if (/^you didn't cast (?:it|~) from your hand$/.test(s)) return C('not', { a: C('youCast', { hand: true }) });
  if (/^(?:it|that creature|that permanent) entered under your control$/.test(s)) return C('is', { of: noun('that creature', env), f: { ctl: 'you', alts: [['permanent']] } });
  if (/^(?:you controlled that permanent|you controlled it)$/.test(s)) return C('hadIt');
  if (/^(?:it|~) dealt damage to an opponent this turn$/.test(s)) return null;
  if (/^(?:it|~) is paired with another creature$/.test(s)) return C('paired');
  if (/^you win the (?:flip|clash)$|^you won$|^you win$/.test(s)) return C('won');
  if (/^you lose the flip$|^you lose$/.test(s)) return C('not', { a: C('won') });
  if (/^(?:the )?library has (\w+) or fewer cards$/.test(s)) return null;
  if (/^(?:it's|it is) (day|night)$/.test(s)) return C('day', { d: s.split(' ').pop() });
  if (/^you have the city's blessing$/.test(s)) return C('old', { o: { c: 'blessing' } });
  if (/^you have the initiative$/.test(s)) return C('init');
  // what the first reader already knows
  const o = parseCond(s);
  if (o && o.c && o.c !== '?') return C('old', { o });
  if (o?.c === '?' && (o.r || o.r24 || o.r25 || o.r44)) return C('old', { o });
  return null;
}

// ---------- verbs
const POSS = "(?:your|their|his or her|its owner's|their owner's|their owners'|its controller's|that player's|owner's|his|her)";
const EOT = /(?:,? (?:until end of turn|this turn|this combat))$/;
/** what a token is: "2/2 white knight creature token with vigilance", or null @param {string} s @param {Env} env @returns {any} */
function token(s, env) {
  let m, extra = /** @type {any} */ ({});
  s = s.trim();
  if ((m = s.match(/ (?:that's|that are) tapped and attacking(?: (that player|that opponent))?$/))) { extra.att = true; if (m[1]) extra.attThat = true; s = s.slice(0, m.index); }
  if ((m = s.match(/^(tapped (?:and attacking )?)/))) { extra.tapped = true; if (/attacking/.test(m[1])) extra.att = true; s = s.slice(m[1].length); }
  if ((m = s.match(/^(treasure|food|clue|blood|map|powerstone|gold|lander|mutagen) tokens?$/))) return { ...extra, kind: m[1] };
  if ((m = s.match(/^tokens? that(?:'s|'re| are) (?:a )?cop(?:y|ies) of (.+)$/))) {
    let rest = m[1], ex = null;
    if ((m = rest.match(/^(.+?),? except (.+)$/))) {
      rest = m[1]; ex = copyEx(m[2], env); if (!ex) return null;
    }
    const no = noun(rest, env, 1);
    return no ? { ...extra, copy: no, ex } : null;
  }
  // "named X"
  if ((m = s.match(/ named ([a-z' ,-]+?)(?= with | that|$)/))) { extra.name = m[1]; s = s.replace(m[0], ''); }
  // "with flying", 'with "text"', "with flying and "text""
  if ((m = s.match(/^(.*? tokens?) (?:with|that has|that have|and has|and have|it has|gains?) (.+)$/))) {
    let w = m[2]; s = m[1];
    const q = w.match(/(?:,? ?and )?(?:have |has )?"([^"]+)"$/);
    if (q) { extra.text = q[1]; w = w.slice(0, q.index).trim(); }
    if (w) { const k = kwords(w.replace(/,$/, '')); if (!k) return null; extra.kw = k; }
  }
  if (!(m = s.match(/^(legendary )?(\d+|x)\/(\d+|x) (.+?) tokens?$/))) return null;
  const P = num67(m[2]), T = num67(m[3]);
  const ws = m[4].split(/\s+/).filter(w => !['creature', 'and'].includes(w)).map(w => w.replace(/,$/, ''));
  if (!/\bcreature\b/.test(m[4]) || !ws.every(w => COLORS.includes(w) || ['colorless', 'artifact', 'enchantment'].includes(w) || CREATURE_TYPES.has(w) || OTHER_TYPES.has(w))) return null;
  return { ...extra, p: P, t: T, desc: (m[1] || '') + ws.join(' ') };
}

/** an ability in quotes: { w67 } triggers, { ab } activated, { st67 } static, or null @param {string} q @returns {any} */
function quoted(q) {
  const t = q.trim().replace(/[.,]$/, '') + '.';
  const k = kwords(t.slice(0, -1)); if (k) return { st67: [{ s: 'mod', on: { k: 'ref', r: 'self' }, kw: k }] };
  const u = line67(t, { creature: true }); if (!u) return null;
  return { ...(u.watch ? { w67: u.watch } : {}), ...(u.abilities ? { ab: u.abilities } : {}), ...(u.statics ? { st67: u.statics } : {}) };
}
/** "+2/+2 and gains trample" … what happens to a permanent, as one op @param {Noun} on @param {string} s @param {Env} env @returns {any} */
function predicate(on, s, env) {
  let dur = null, m;
  /** @type {any} */ let hold = null;
  s = s.trim().replace(/^(.+?),? until end of turn (for each .+|where x is .+)$/, '$1 $2 until end of turn');
  if ((m = s.match(/^(.+?),? for as long as (.+)$/))) {
    const h = /^~ remains tapped$/.test(m[2]) ? { tapped: true } : /^(?:you control ~|~ remains on the battlefield)$/.test(m[2]) ? {} : /^it has an? ([a-z]+) counter on it$/.test(m[2]) ? { ctr: m[2].split(' ')[3] } : null;
    if (!h) return null; hold = h; s = m[1];
  }
  if ((m = s.match(/,? until end of turn$/))) { dur = 'eot'; s = s.slice(0, m.index); }
  else if (hold) dur = 'hold';
  else if ((m = s.match(/,? until your next turn$/))) { dur = 'next'; s = s.slice(0, m.index); }
  /** @type {any} */ const op = { op: 'mod', on };
  const qs = /** @type {string[]} */ ([]);
  s = s.replace(/"([^"]*)"/g, (_, q) => { qs.push(q); return `§${qs.length - 1}§`; });
  const parts = s.split(/,? and (?=(?:gets?|gains?|has|have|loses?|can't|becomes?|must|doesn't|attacks?|blocks?|is|perpetually)\b)|, (?=(?:gets?|gains?|has|have|loses?|can't|becomes?|must|is)\b)/);
  let used = false, hard = 0;
  const fx = (/** @type {number} */ g) => { hard += g; };
  for (let q of parts) {
    q = q.trim();
    if (V >= 68) { const g = more('pred', op, q, env, qs); if (g) { if (g.dur) dur ||= g.dur; used = true; fx(g.good || 0); continue; } }
    if ((m = q.match(/^gets? ([+-](?:\d+|x))\/([+-](?:\d+|x))(?: for each (.+))?$/))) {
      const v = (/** @type {string} */ w) => { const n = num67(w.slice(1)); return n == null ? null : typeof n === 'object' ? (w[0] === '-' ? { n: 'mul', k: -1, a: n } : n) : w[0] === '-' ? -n : n; };
      op.p = v(m[1]); op.t = v(m[2]);
      if (m[3]) { const a = count(m[3], env); if (!a) return null; op.per = a; }
      fx(/^-/.test(m[1]) || /^-/.test(m[2]) ? -1 : 1);
      used = true;
    } else if ((m = q.match(/^(?:gains?|has|have) (?:(.+?),? and )?(§\d+§(?:,? and §\d+§)*)$/))) {
      if (m[1]) { const k = kwords(m[1]); if (!k) return null; op.kw = [...(op.kw || []), ...k]; }
      for (const x of m[2].matchAll(/§(\d+)§/g)) { const u = quoted(qs[+x[1]]); if (!u) return null; op.give = [...(op.give || []), u]; }
      used = true; fx(1);
    } else if ((m = q.match(/^(?:has|have) base power and toughness (\d+|x)\/(\d+|x)$/))) { op.base = { p: num67(m[1]), t: num67(m[2]) }; used = true;
    } else if ((m = q.match(/^(?:has|have) base power (\d+)$/))) { op.baseP = +m[1]; used = true;
    } else if ((m = q.match(/^(?:gains?|has|have) (?:your choice of )(.+)$/))) {
      const k = m[1].split(/,? or |, /); if (!k.every(w => KW67.includes(w.trim()))) return null;
      op.kwPick = k.map(w => w.trim()); used = true; fx(1);
    } else if ((m = q.match(/^(?:gains?|has|have) (.+)$/))) {
      let w = m[1], x;
      if ((x = w.match(/^(.*?)(?:,? and |^)protection from (white|blue|black|red|green|colorless|artifacts|creatures|everything|the color of your choice|the chosen color|all colors|multicolored)$/))) {
        op.prot = x[2]; w = x[1];
      }
      if (w) { const k = kwords(w); if (!k) return null; op.kw = [...(op.kw || []), ...k]; }
      used = true; fx(1);
    } else if (/^loses? all abilities$/.test(q)) { op.loseAll = true; used = true; fx(-1);
    } else if ((m = q.match(/^loses? (.+)$/))) { const k = kwords(m[1]); if (!k) return null; op.lose = k; used = true; fx(-1);
    } else if ((m = q.match(/^(?:can't be blocked)(?: this turn)?$/))) { op.kw = [...(op.kw || []), 'unblockable']; if (/this turn/.test(q)) dur ||= 'eot'; used = true; fx(1);
    } else if ((m = q.match(/^can't be blocked(?: this turn)? except by (.+?)(?: this turn)?$/)) || (m = q.match(/^can't be blocked by (.+?)(?: this turn)?$/))) {
      const f = filt(m[1], env); if (!f || /more than one|two or more/.test(q)) return null; op.evade = { f, except: /except/.test(q) }; if (/this turn/.test(q)) dur ||= 'eot'; used = true; fx(1);
    } else if ((m = q.match(/^can't (block|attack|attack or block|be blocked by more than one creature|be regenerated|transform)(?: (this turn|this combat))?$/))) {
      if (/more than|transform/.test(m[1])) return null;
      if (m[1] === 'be regenerated') op.noRegen = true; else { op.cant = m[1]; fx(-1); }
      if (m[2]) dur ||= 'eot'; used = true;
    } else if (/^(?:can block|can attack) (?:this turn )?as though (?:it|they) didn't have defender(?: this turn)?$/.test(q)) { op.unDefend = true; dur ||= 'eot'; used = true; fx(1);
    } else if (/^(?:attacks?|must attack)(?: that player)? (?:this turn|this combat|this combat if able|this turn if able|each combat if able)(?: if able)?$/.test(q)) { if (/that player/.test(q)) return null; op.must = 'attack'; dur ||= 'eot'; used = true; fx(-1);
    } else if ((m = q.match(/^(?:becomes?|is|are) (white|blue|black|red|green|colorless)$/))) { op.color = m[1]; used = true;
    } else if (/^becomes? the (?:creature )?type of your choice$/.test(q) || /^becomes? the creature type of your choice$/.test(q)) { op.typePick = true; used = true;
    } else if ((m = q.match(/^(?:becomes?|is|are) (?:an? )?([a-z ]*?)creatures?(?: with ([a-z, ]+))?(?: in addition to (?:its|their) other types)?$/)) && m[1].trim().split(/ /).every(w => !w || ['artifact', 'enchantment', 'legendary'].includes(w) || word(w))) {
      op.become = { p: null, t: null, words: ['creature', ...m[1].trim().split(/ /).filter(Boolean).map(w => word(w) || w)] }; if (m[2]) { const k = kwords(m[2]); if (!k) return null; op.kw = [...(op.kw || []), ...k]; } used = true; fx(1);
    } else if (/^becomes? the color of your choice$/.test(q)) { op.color = 'pick'; used = true;
    } else if ((m = q.match(/^becomes? (?:an? )?(\d+|x)\/(\d+|x) (.+?)(?: with (.+?))?(?: in addition to (?:its|their) other (?:types|colors and types|creature types))?(?:\. it's still a land)?$/))) {
      const ws = m[3].split(/\s+/).filter(w => w !== 'and'); if (!ws.every(w => COLORS.includes(w) || ['colorless', 'artifact', 'creature', 'creatures', 'enchantment', 'land'].includes(w) || word(w))) return null;
      op.become = { p: num67(m[1]), t: num67(m[2]), words: ws.map(w => word(w) || w) };
      if (m[4]) { const k = kwords(m[4]); if (!k) return null; op.kw = [...(op.kw || []), ...k]; }
      used = true; fx(1);
    } else { const g = V >= 68 ? more('pred', op, q, env, qs) : null; if (!g) return null; if (g.dur) dur ||= g.dur; used = true; fx(g.good || 0); }
  }
  if (!used) return null;
  if (hold) { if (op.give || op.become || op.must || op.evade || op.color) return null; op.hold = hold; }
  op.dur = dur; op.good = hard;
  // (a bonus with no end is a static ability, or a mistake: only the perpetual and counter effects last)
  return op;
}
/** @param {Env} env @param {any} t what target() read @param {number} pol */
const markAll = (env, t, pol) => { for (const x of [...(t.to || []), ...(t.who || [])]) for (const i of x.k === 'slot' ? [x.i] : x.k === 'slots' ? x.i : []) env.aims[i].pol = pol; };
const markPol = (/** @type {Env} */ env, /** @type {Noun|Who} */ no, /** @type {number} */ pol) => { if (no?.k === 'many') { for (const x of no.l) markPol(env, x, pol); return; } for (const i of no?.k === 'slot' ? [no.i] : no?.k === 'slots' ? no.i : []) env.aims[i].pol ||= Math.sign(pol); };

/** One clause ("destroy target creature", "each opponent loses 2 life"): an op, a list of ops, or null
 * @param {string} s @param {Env} env @returns {any} */
function clause(s, env) {
  // (rules 72) "a basic Forest card and a basic Plains card" is two cards, not one of the two
  if (V >= 72 && /^search your library for an? [^,]+? card and an? [^,]+? card\b/.test(s)) { const n0 = env.aims.length, r = N68.clause68(s, env); if (r) return r; env.aims.length = n0; const q = N72.two72(s); if (q) return q; }
  const n0 = env.aims.length, c = clause0(s, env); if (c || V < 68) return c;
  env.aims.length = n0; const d = more('clause', s.trim().replace(/[.,]$/, '').replace(/^(?:then|and|also|next) /, ''), env); if (!d) env.aims.length = n0; return d;
}
/** @param {string} s @param {Env} env @returns {any} */
function clause0(s, env) {
  s = s.trim().replace(/[.,]$/, '').replace(/^(?:then|and|also|next) /, '');
  let m;
  if (!s) return null;
  if ((m = s.match(/^create an? (cursed|monster|royal|sorcerer|virtuous|wicked|young hero) role token(?: attached to| and attach it to) (.+)$/))) { const good = m[1] === 'cursed' ? -1 : 1, no = noun(m[2], env, good); return no ? { op: 'role', role: m[1], on: no, w: { k: 'you' }, good } : null; }
  if ((m = s.match(/^for each (.+), (create an? (?:cursed|monster|royal|sorcerer|virtuous|wicked|young hero) role token) attached to (?:it|that creature)$/))) { const r = clause(`${m[2]} attached to each ${m[1]}`, env); if (r) return r; }
  // durations and delays said first
  if ((m = s.match(/^until end of turn, (.+)$/))) return clause(m[1].replace(EOT, '') + ' until end of turn', env);
  if ((m = s.match(/^at the beginning of (the next end step|your next upkeep|the next turn's upkeep|your next end step|your next main phase|that turn's end step|the end step of that turn), (.+)$/)) || (m = s.match(/^(.+?) at end of combat$/) ? (/** @type {any} */ (x => [x[0], 'end of combat', x[1]]))(s.match(/^(.+?) at end of combat$/)) : null) || (m = s.match(/^at end of combat, (.+)$/) ? (/** @type {any} */ (x => [x[0], 'end of combat', x[1]]))(s.match(/^at end of combat, (.+)$/)) : null) || (m = s.match(/^(.+?) at the beginning of (the next end step|your next upkeep|the next turn's upkeep|your next end step)$/) ? (/** @type {any} */ (x => [x[0], x[2], x[1]]))(s.match(/^(.+?) at the beginning of (the next end step|your next upkeep|the next turn's upkeep|your next end step)$/)) : null)) {
    const n = env.aims.length, b = body(m[2], env); if (!b || env.aims.length !== n) return null;
    return { op: 'later', when: m[1], body: b };
  }
  if ((m = s.match(/^for each opponent, (.*target .*)$/)) && /that player controls|that player's graveyard/.test(m[1])) {
    env.vars.eachOpp = true; const n0 = env.aims.length;
    const r = clause(m[1].replace(/that player controls/g, 'an opponent controls').replace(/that player's graveyard/g, "an opponent's graveyard"), env); env.vars.eachOpp = false;
    if (!r) env.aims.length = n0; return r;
  }
  if ((m = s.match(/^for each of (?:them|those [a-z]+), (create .+ cop(?:y|ies) of that .+)$/))) { const n0 = env.aims.length, b = clause(m[1], env); if (b && env.aims.length === n0) return { op: 'eachOf', body: [b].flat() }; return null; }
  if ((m = s.match(/^for each (.+?), (.+)$/))) {
    const a = /^(?:opponent|player)$/.test(m[1]) ? null : count(m[1], env);
    if (a && !(V >= 68 ? /that (?:creature|permanent|land|artifact|enchantment)\b|its / : /that (?:creature|player|permanent)|its /).test(m[2]) && !(V >= 68 && /that player/.test(m[2].replace(/^(each (?:opponent|player) .+ unless )that player /, '$1')))) { const n = env.aims.length, b = body(m[2], env); return b && env.aims.length === n ? { op: 'repeat', n: a, body: b } : null; }
    if (V < 68) return null;
  }
  // "… for each …" at the end of an amount, "…, where X is …"
  if (/^(?:~|it)'s owner shuffles (?:it|~) into their library$/.test(s)) return { op: 'move', on: { k: 'ref', r: 'self' }, to: 'shuffle', w: { k: 'you' } };
  if ((m = s.match(/^(.+?)'s (?:owner|controller) (shuffles it into their library|puts it on their choice of the top or bottom of their library|puts it on the bottom of their library|puts it on top of their library)$/))) { const no = noun(m[1], env, -1); return no ? { op: 'move', on: no, to: /shuffles/.test(m[2]) ? 'shuffle' : /top of/.test(m[2]) && !/choice/.test(m[2]) ? 'top' : 'bottom', w: { k: 'you' }, ...(/choice/.test(m[2]) ? { choice: true } : {}) } : null; }
  if (/^the next time an? |^damage can't be prevented this turn$|^your life total becomes /.test(s)) return does(s, { k: 'you' }, env);
  if ((m = s.match(/^creatures of (?:the creature type of your choice|that type) (get .+)$/))) { const op = predicate({ k: 'all', f: { alts: [['creature']], chosen: 'type' } }, m[1], env); return op ? [...(/choice/.test(s) ? [{ op: 'chooseType' }] : []), op] : null; }
  if ((m = s.match(/^(.+?) gets? ([+-]\d+\/[+-]\d+) or ([+-]\d+\/[+-]\d+) until end of turn$/))) { const no = noun(m[1], env, 0); const a = no && predicate(no, `gets ${m[2]} until end of turn`, env), b = a && predicate(/** @type {any} */ (no), `gets ${m[3]} until end of turn`, env); return a && b ? { op: 'or', w: { k: 'you' }, l: [[a], [b]] } : null; }
  // ---- players act
  if ((m = s.match(new RegExp(`^(${whoRe()}) (?:(may) )?(.+)$`))) && !(/^(?:they|you) gains? /.test(s) && kwords(s.replace(/^(?:they|you) gains? /, '').replace(EOT, ''))) && !(m[1] === 'they' && /^(?:get|gain|have|can't|are|fight|deal|explore|connive|become|attack|don't)\b/.test(m[3]) && !/life/.test(m[3]))) {
    const n = env.aims.length;
    const w = who(m[1], env);
    if (w) {
      const verb = imper(m[3]);
      const op = verb && does(verb, w, env);
      if (op) { for (const o of [op].flat()) if ((w.k === 'slot' || w.k === 'slots') && o.pol != null) markPol(env, w, o.pol); return m[2] ? { op: 'may', w, yes: [op].flat() } : op; }
    }
    env.aims.length = n;
  }
  if (/^each (?:opponent|player|other player) (?:who|with) /.test(s)) for (const v of s.matchAll(/ (?=(?:loses?|draws?|discards?|sacrifices?|gains?|mills?|gets?|creates?|exiles?|puts?|returns?|taps?|can't) )/g)) {
    const n = env.aims.length, w = who(s.slice(0, v.index), env), op = w && does(imper(s.slice(/** @type {number} */ (v.index) + 1)), w, env);
    if (op) return op; env.aims.length = n;
  }
  // ---- (sentences with a subject of their own)
  if (/^(?:there is an additional combat phase|after this phase, there is)/.test(s)) return does(s, { k: 'you' }, env);
  if ((m = s.match(/^(.+?) (?:becomes?|is|are|'s|'re) (?:an? )?([a-z ]+?) in addition to (?:its|their) other (?:types|creature types|colors and types)$/)) || (m = s.match(/^(it)'s (?:an? )?([a-z ]+?) in addition to its other (?:types|colors and types)$/))) {
    const ws = m[2].trim().split(' ').map(w => word(w) || (COLORS.includes(w) ? w : null)); const n0 = env.aims.length, on = noun(m[1], env, 1);
    if (on && ws.every(Boolean)) return { op: 'addType', on, words: ws }; env.aims.length = n0;
  }
  // ---- "have": "you may have it deal 3 damage", "have target creature get"
  if ((m = s.match(/^have (.+?) (deal|get|gain|become|lose|fight|draw|mill|discard|sacrifice|create|connive|explore|attack|put|exile|return) (.+)$/))) return clause(`${m[1]} ${m[2]}s ${m[3]}`, env);
  // ---- permanents act or are affected
  const re = /\b(?:gets?|gains?|has|have|loses?|deals?|fights?|becomes?|can't|can|doesn't|don't|attacks?|blocks?|must|explores?|connives?|phases? out|transforms?|endures?|perpetually|assigns?)\b/g;
  for (const v of s.matchAll(re)) {
    if (!v.index) continue;
    const n = env.aims.length;
    const on = noun(s.slice(0, v.index).trim(), env);
    if (on) {
      const op = acts(on, s.slice(v.index).trim(), env);
      if (op) return op;
    }
    env.aims.length = n;
  }
  // ---- you act
  const n = env.aims.length;
  const you = env.subj && !/^(?:you|it|~)\b/.test(s) ? env.subj : { k: 'you' };
  const op = does(s, you, env);
  if (op) return op;
  env.aims.length = n;
  if (you.k !== 'you') { const o2 = does(s, { k: 'you' }, env); if (o2) return o2; env.aims.length = n; }
  return null;
}
/** "draws a card" → "draw a card" @param {string} s */
function imper(s) {
  const w = s.split(' ')[0];
  const rest = s.slice(w.length);
  if (/^(?:puts|loses|exiles|sacrifices|creates|draws|gains|gets|mills|discards|reveals|shuffles|returns|chooses|taps|untaps|destroys|adds|investigates|scries|surveils|skips|searches|proliferates|takes|deals|casts|plays|looks|pays|wins|attaches|conjures|seeks|amasses|ventures|populates|explores|manifests|regenerates|transforms|rolls|flips|controls|goads|doubles|removes|separates|names|ends|assigns|copies)$/.test(w)) return (({ scries: 'scry', searches: 'search', amasses: 'amass', copies: 'copy' })[w] || w.replace(/s$/, '')) + rest.replace(/(, | and )(then )?(puts|reveals|shuffles|exiles) /g, (_, a, b, c) => `${a}${b || ''}${c.replace(/s$/, '')} `).replace(/ shuffles$/, ' shuffle');
  return s;
}

/** What a permanent does @param {Noun} on @param {string} s @param {Env} env @returns {any} */
function acts(on, s, env) {
  const n0 = env.aims.length, c = acts0(on, s, env); if (c || V < 68) return c;
  env.aims.length = n0; const d = more('acts', on, s, env); if (!d) env.aims.length = n0; return d;
}
/** @param {Noun} on @param {string} s @param {Env} env @returns {any} */
function acts0(on, s, env) {
  let m;
  s = s.replace(/^also /, '');
  // becoming a copy (707): "becomes a copy of target creature you control until end of turn, except it has flying"
  if ((m = s.match(/^becomes? a copy of (.+?)( until end of turn)?(?:, except (.+?))?( until end of turn)?$/))) {
    let ex = null; if (m[3]) { ex = copyEx(m[3], env); if (!ex) return null; }
    const n0 = env.aims.length, a = noun(m[1], env, 1); if (!a) { env.aims.length = n0; return null; }
    return { op: 'copyOf', on, a, eot: !!(m[2] || m[4]), ...(ex ? { ex } : {}) };
  }
  if ((m = s.match(/^deals? (.+)$/))) return damage(on, m[1], env);
  if ((m = s.match(/^fights? (.+)$/))) { const b = noun(m[1], env, -1); if (!b) return null; markPol(env, on, 1); return { op: 'fight', a: on, b }; }
  if (/^doesn't untap during (?:its|their) controller(?:'s|s') next untap step$/.test(s) || /^don't untap during their controllers?(?:'s|s'|') next untap steps?$/.test(s) || /^doesn't untap during your next untap step$/.test(s)) { markPol(env, on, -1); return { op: 'freeze', on }; }
  if (/^assigns? no combat damage this (?:turn|combat)$/.test(s)) return { op: 'noDmg', on };
  if ((m = s.match(/^(?:doesn't|don't) untap during (?:its|their) controllers?'s? untap steps? for as long as (~ remains tapped|you control ~|~ remains on the battlefield)$/))) { markPol(env, on, -1); return { op: 'mod', on, dur: 'hold', hold: /tapped/.test(m[1]) ? { tapped: true } : {}, noUntap: true, good: -1 }; }
  if (/^must be blocked this (?:turn|combat) if able$/.test(s)) return { op: 'lureNow', on };
  if (/^can block an additional creature this turn$/.test(s)) return { op: 'moreBlk', on, n: 1 };
  if (/^explores?$/.test(s)) { markPol(env, on, 1); return { op: 'old1', on, e: { k: 'explore' } }; }
  if (/^connives?$/.test(s)) { markPol(env, on, 1); return { op: 'connive', on, n: 1 }; }
  if ((m = s.match(/^endures? (\d+)$/))) return { op: 'endure', on, n: +m[1] };
  if (/^phases? out$/.test(s)) { markPol(env, on, 1); return { op: 'phase', on }; }
  if (/^transforms?$/.test(s)) return { op: 'transform', on };
  if (/^becomes? tapped$/.test(s)) { markPol(env, on, -1); return { op: 'tap', on }; }
  if (/^blocks? (?:~|it) this (?:turn|combat) if able$/.test(s)) { markPol(env, on, -1); return { op: 'mustBlock', on, me: true }; }
  if ((m = s.match(/^can't block (~|it) this turn$/))) { markPol(env, on, -1); return { op: 'noBlockMe', on }; }
  if (/^blocks? this (?:turn|combat) if able$/.test(s)) { markPol(env, on, -1); return { op: 'mustBlock', on }; }
  if ((m = s.match(/^perpetually (.+)$/))) { const op = predicate(on, m[1], env); if (!op || op.dur || op.cant || op.prot || op.color || op.become || op.must) return null; op.dur = 'perp'; markPol(env, on, op.good); return op; }
  if ((m = s.match(/^becomes? suspected$/))) return null;
  const op = predicate(on, s, env);
  if (!op) return null;
  if (!op.dur) {
    if (on.k === 'ref' && on.r === 'self' && op.become) op.dur = 'perm';
    else if (on.k === 'ref' && /^(?:it|that|those)$/.test(on.r) && op.kw && op.p == null && !op.cant && !op.lose && !op.become && !op.prot) op.dur = 'stay';
    else return null;
  }
  markPol(env, on, op.good);
  return op;
}

/** what a copy is "except": { kw, notLegend, p, t, words, only, keep } or null @param {string} s @param {Env} env @returns {any} */
function copyEx(s, env) {
  /** @type {any} */ const ex = {}, qs = /** @type {string[]} */ ([]);
  s = s.replace(/"([^"]*)"/g, (_, q) => { qs.push(q); return `§${qs.length - 1}§`; });
  for (const part of s.split(/,? and (?=it|they|the|this|his|her|is|has)|, (?=it|they|the|its)/)) {
    const w = part.trim().replace(/[.,]$/, '').replace(/^(?:is|has)\b/, x => `it ${x}`); let x;
    if (/^(?:it isn't|it's not|they aren't|the token isn't|the token's not|the tokens aren't|the copies aren't) legendary$/.test(w)) ex.notLegend = true;
    else if (/^(?:it|he|she|~) has (?:this ability|this ability and)$/.test(w)) ex.keep = true;
    else if ((x = w.match(/^(?:it|he|she|they|the tokens?) (?:has|have|gains?) ([a-z, ]+?)(?:,? and this ability)?$/)) && kwords(x[1])) { ex.kw = kwords(x[1]); if (/this ability$/.test(w)) ex.keep = true; }
    else if ((x = w.match(/^(?:it|he|she|they|the tokens?|those tokens) (?:has|have|gains?) (?:([a-z, ]+?),? and )?§(\d+)§$/))) { if (x[1]) { const k = kwords(x[1]); if (!k) return null; ex.kw = k; } const u = quoted(qs[+x[2]]); if (!u) return null; ex.give = [...(ex.give || []), u]; }
    else if (/^its name is ~$/.test(w)) ex.name = true;
    else if ((x = w.match(/^(?:it's|he's|she's|they're|it is|the token is) (?:an? )?(?:(\d+)\/(\d+) )?([a-z ]+?)(?: in addition to (?:its|his|her|their) other (?:types|creature types|colors and types))?$/)) && x[3].split(' ').every(y => word(y) || COLORS.includes(y))) { if (x[1]) Object.assign(ex, { p: +x[1], t: +x[2] }); ex.words = x[3].split(' ').map(y => word(y) || y); if (!/in addition/.test(w)) ex.only = true; }
    else return null;
  }
  return ex;
}
/** "3 damage to target creature", "damage equal to its power to any target" @param {Noun} from @param {string} s @param {Env} env */
function damage(from, s, env) {
  let m, per = null;
  if ((m = s.match(/^(.*?damage to .+?) for each (.+)$/))) { const n0 = env.aims.length; per = count(m[2], env); if (per && env.aims.length === n0) s = m[1]; else { env.aims.length = n0; per = null; } }
  /** @type {any} */ let n = null; let to = '';
  if ((m = s.match(/^(\d+|x|that much) damage divided as you choose among (one or two|one, two, or three|any number of|up to two|up to three) (?:other )?(targets?|target .+)$/)) || (m = s.match(/^damage equal to (.+?) divided as you choose among (one or two|one, two, or three|any number of) (?:other )?(targets?|target .+)$/))) {
    const a = amount(m[1], env), k = /two$/.test(m[2]) ? 2 : /three$/.test(m[2]) ? 3 : 5; if (a == null) return null;
    const f = /^targets?$/.test(m[3]) ? null : filt(m[3].replace(/^target /, ''), env); if (m[3].startsWith('target ') && !f) return null;
    const grp = env.aims.length, ids = []; for (let i = 0; i < k; i++) ids.push(addAim(env, { ...(f ? { f } : { any: true }), grp, ...(i > 0 || /^any|^up/.test(m[2]) ? { up: true } : {}), div: true }, -1));
    return { op: 'damage', from, n: a, to: [{ k: 'slots', i: ids }], who: [], div: true };
  }
  if ((m = s.match(/^(\d+|x|that much|twice that much|half that much) damage(?: divided as you choose among| divided evenly)? ?to (.+)$/)) && !/divided/.test(s)) { n = m[1] === 'half that much' ? { n: 'half', up: false, a: { n: 'that' } } : amount(m[1], env); to = m[2]; }
  else if ((m = s.match(/^damage to (.+?) equal to (.+)$/))) { to = m[1]; const t0 = env.aims.length; const tn = target(to, env); if (!tn) return null; const a = amount(m[2], env); if (a == null) { env.aims.length = t0; return null; } return { op: 'damage', from, n: a, ...tn }; }
  else if ((m = s.match(/^damage equal to (.+?) to (.+)$/))) {
    // (the first " to " that splits it into an amount and a recipient)
    const txt = s.slice('damage equal to '.length);
    for (const x of txt.matchAll(/ to /g)) { const n0 = env.aims.length, a = amount(txt.slice(0, x.index), env); const tn = a != null ? target(txt.slice(/** @type {number} */ (x.index) + 4), env) : null; if (a != null && tn) return { op: 'damage', from, n: a, ...tn }; env.aims.length = n0; }
    return null;
  } else return null;
  if (n == null) return null;
  const tn = target(to, env);
  return tn ? { op: 'damage', from, n: per ? { n: 'prod', a: n, b: per } : n, ...tn } : null;
}
/** who or what is dealt damage: { to: nouns, who: players } @param {string} s @param {Env} env @returns {any} */
function target(s, env) {
  const n0 = env.aims.length;
  /** @type {any} */ const r = { to: [], who: [] };
  if (/^you$/.test(s)) return { to: [], who: [{ k: 'you' }] };
  const one = (/** @type {string} */ x) => {
    const w = who(x, env, -1); if (w) { r.who.push(w); return true; }
    const no = noun(x, env, -1); if (no) { r.to.push(no); return true; }
    return false;
  };
  if (one(s)) return r;
  env.aims.length = n0;
  const ps = s.split(/,? and (?=each|you|to|that|its|target|~|any|up to)|, (?=each)/).map(x => x.replace(/^to /, ''));
  if (ps.length > 1 && ps.every(one)) return r;
  env.aims.length = n0;
  return null;
}

const AMT = '(\\d+|x|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|that much|that many|twice that many|twice that much)';
/** What a player does: s is an imperative ("draw two cards"), w the player @param {string} s @param {Who} w @param {Env} env @returns {any} */
function does(s, w, env) {
  const n0 = env.aims.length, c = does0(s, w, env); if (c || V < 68) return c;
  env.aims.length = n0; const d = more('does', s, w, env); if (!d) env.aims.length = n0; return d;
}
/** @param {string} s @param {Who} w @param {Env} env @returns {any} */
function does0(s, w, env) {
  let m;
  const A = (/** @type {string} */ x) => amount(x, env);
  const per = (/** @type {any} */ n, /** @type {string|undefined} */ f) => { if (!f) return n; const a = count(f, env); return a == null || n == null ? null : n === 1 ? a : { n: 'prod', a: n, b: a }; };
  const OK = (/** @type {any} */ n, /** @type {any} */ op) => (n == null ? null : op);
  // cards and life
  if ((m = s.match(new RegExp(`^draw (?:an )?${AMT} (?:additional )?cards?(?: for each (.+))?$`)))) { const n = per(A(m[1]), m[2]); return OK(n, { op: 'draw', w, n, pol: 1 }); }
  if ((m = s.match(/^draw cards equal to (.+)$/))) { const n = A(m[1]); return OK(n, { op: 'draw', w, n, pol: 1 }); }
  if ((m = s.match(new RegExp(`^draw (?:up to )${AMT} cards?$`)))) return { op: 'draw', w, n: A(m[1]), pol: 1 };
  if ((m = s.match(new RegExp(`^discard ${AMT} cards?( at random)?(?: for each (.+))?$`)))) { const n = per(A(m[1]), m[3]); return OK(n, { op: 'discard', w, n, rand: !!m[2], pol: -1 }); }
  if ((m = s.match(/^discard (?:an? )(.+? card)$/))) { const f = filt(m[1], env); return f ? { op: 'discard', w, n: 1, f, pol: -1 } : null; }
  if (/^discard (?:your|their|his or her) hand$/.test(s)) return { op: 'discard', w, n: 'all', pol: -1 };
  if (/^discard that card$/.test(s)) return { op: 'discardIt', w };
  if ((m = s.match(new RegExp(`^(gain|lose) ${AMT} life(?: for each (.+))?$`)))) { const n = per(A(m[2]), m[3]); return OK(n, { op: m[1], w, n, pol: m[1] === 'gain' ? 1 : -1 }); }
  if ((m = s.match(/^(gain|lose) life equal to (.+)$/))) { const n = A(m[2]); return OK(n, { op: m[1], w, n, pol: m[1] === 'gain' ? 1 : -1 }); }
  if ((m = s.match(/^lose half (?:your|their) life, rounded (up|down)$/))) return { op: 'lose', w, n: { n: 'half', up: m[1] === 'up', a: { n: 'life', w: { k: 'self' } } }, pol: -1 };
  if ((m = s.match(new RegExp(`^mill ${AMT} cards?(?: for each (.+))?$`)))) { const n = per(A(m[1]), m[2]); return OK(n, { op: 'mill', w, n, pol: -1 }); }
  if ((m = s.match(/^mill cards equal to (.+)$/))) { const n = A(m[1]); return OK(n, { op: 'mill', w, n, pol: -1 }); }
  if ((m = s.match(/^mill half (?:your|their) library, rounded (up|down)$/))) return { op: 'mill', w, n: { n: 'half', up: m[1] === 'up', a: { n: 'lib', w: { k: 'self' } } }, pol: -1 };
  if (/^(?:win|lose) the game$/.test(s)) return { op: s.startsWith('win') ? 'win' : 'loseGame', w, pol: s.startsWith('win') ? 1 : -1 };
  if ((m = s.match(/^get (.+)$/))) {
    let x;
    if ((x = m[1].match(/^((?:\{e\})+)$/))) return { op: 'pctr', w, kind: 'energy', n: x[1].length / 3, pol: 1 };
    if ((x = m[1].match(new RegExp(`^${AMT} (poison|experience|rad) counters?$`)))) return { op: 'pctr', w, kind: x[2], n: A(x[1]), pol: x[2] === 'experience' ? 1 : -1 };
    if ((x = m[1].match(new RegExp(`^${AMT} \\{e\\}$`)))) return { op: 'pctr', w, kind: 'energy', n: A(x[1]), pol: 1 };
    if ((x = m[1].match(/^\{e\} for each (.+)$/))) { const n = count(x[1], env); return OK(n, { op: 'pctr', w, kind: 'energy', n, pol: 1 }); }
  }
  // library keyword actions (the first reader's effects play them)
  if ((m = s.match(new RegExp(`^(scry|surveil) ${AMT}$`)))) { const n = A(m[2]); return OK(n, { op: 'lib', w, k: m[1], n, pol: 1 }); }
  if (/^(?:investigate|proliferate|populate)$/.test(s)) return { op: 'lib', w, k: s, n: 1, pol: 1 };
  if ((m = s.match(new RegExp(`^investigate (twice|${NW} times)$`)))) return { op: 'lib', w, k: 'investigate', n: m[1] === 'twice' ? 2 : num67(m[1].replace(' times', '')), pol: 1 };
  if (/^venture into the dungeon$/.test(s)) return { op: 'old', w, e: { k: 'venture' } };
  if (/^take the initiative$/.test(s)) return { op: 'old', w, e: { k: 'initiative' } };
  if (/^become the monarch$/.test(s)) return { op: 'monarch', w, pol: 1 };
  if (/^manifest dread$/.test(s)) return { op: 'old', w, e: { k: 'manifest', n: 1, dread: true } };
  if ((m = s.match(/^(manifest|cloak) the top card of your library$/))) return { op: 'old', w, e: { k: 'manifest', n: 1, cloak: m[1] === 'cloak' } };
  if (/^the ring tempts you$/.test(s)) return { op: 'old', w: { k: 'you' }, e: { k: 'ring' } };
  if (/^shuffle(?: your library)?$|^shuffle their library$/.test(s)) return { op: 'shuffle', w };
  if (/^shuffle (?:your|their) graveyard into (?:your|their) library$/.test(s)) return { op: 'gyShuffle', w, pol: 1 };
  if (/^put all (?:the )?cards from (?:your|their) graveyard on the bottom of (?:your|their) library in a random order$/.test(s)) return { op: 'gyBottom', w, pol: 1 };
  if (/^shuffle (?:your|their) hand and graveyard into (?:your|their) library$/.test(s)) return { op: 'allShuffle', w, pol: 1 };
  if (/^exile (?:your|their) graveyard$/.test(s)) return { op: 'exileGy', w, pol: -1 };
  if ((m = s.match(/^exile (?:all cards from )?(target player|target opponent|that player)'s graveyard$/))) { const q = who(m[1], env, -1); return q ? { op: 'exileGy', w: q } : null; }
  if (/^exile all graveyards$/.test(s)) return { op: 'exileGy', w: { k: 'each' } };
  if (/^skip (?:your|their) next (untap|draw) step$/.test(s)) return null;
  if (/^take an extra turn after this one$/.test(s)) return { op: 'extraTurn', w, pol: 1 };
  if ((m = s.match(/^can't cast spells this turn$/))) return { op: 'silence', w, pol: -1 };
  if ((m = s.match(/^can't gain life this turn$/))) return null;
  // impulse draws
  if ((m = s.match(/^exile the top (?:(\w+) )?cards? of (your|their|that player's|target opponent's|target player's|its owner's|each opponent's|each player's) library$/)) && (!m[1] || num67(m[1]) != null)) {
    let q = w;
    if (/target/.test(m[2])) q = who(m[2].replace(/'s$/, ''), env, -1); else if (/that|its/.test(m[2])) q = { k: 'that' }; else if (/each/.test(m[2])) q = who(m[2].replace(/'s$/, ''), env); else if (m[2] === 'their' && w.k === 'you') return null;
    return q ? { op: 'exTop', w: q, n: m[1] ? num67(m[1]) : 1 } : null;
  }
  if ((m = s.match(/^(?:until (the end of your next turn|end of turn), )?(play|cast) (?:it|that card|those cards|them|one of those cards|the exiled card|cards exiled this way|spells from among (?:them|those cards)|the exiled cards|the discarded card|the revealed card|that spell)(?: from exile)?( without paying (?:its|their) mana costs?)?(?: (this turn|until end of turn|until the end of your next turn|for as long as (?:it remains|they remain|that card remains|those cards remain) exiled))?( without paying (?:its|their) mana costs?)?$/)) && w.k === 'you') {
    if (m[3] && !m[5]) m[5] = m[3]; m.splice(3, 1);
    const u = m[1] || m[3] || ''; if (/one of/.test(s) || (!u && !m[4])) return null;
    if (!u) return m[2] === 'cast' ? { op: 'castFree' } : null;
    return { op: 'mayPlay', cast: m[2] === 'cast', until: /next turn/.test(u) ? 'next' : /as long/.test(u) ? 'ever' : 'turn', free: !!m[4] };
  }
  // tokens
  if ((m = s.match(new RegExp(`^create (a number of|${NW}|that many|twice that many) (.+)$`)))) {
    let rest = m[2], n = m[1] === 'a number of' ? null : A(m[1]), x;
    if (m[1] === 'a number of') { if (!(x = rest.match(/^(.+?) equal to (.+)$/))) return null; n = A(x[2]); rest = x[1]; }
    else if ((x = rest.match(/^(.+?) for each (.+)$/)) && !/"/.test(x[2])) { n = per(n, x[2]); rest = x[1]; }
    if (n == null) return null;
    const names = /** @type {any[]} */ ([]);
    for (const part of /"/.test(rest) ? [rest] : rest.split(/,? and (?=an? |one |two |three )/)) {
      const q = names.length ? part.match(new RegExp(`^(${NW}) (.+)$`)) : null;
      const t = token(q ? q[2] : part, env); if (!t || (names.length && !q)) return null;
      names.push({ op: 'token', w, n: q ? A(q[1]) : n, ...t, pol: 1 });
    }
    return names.length === 1 ? names[0] : names;
  }
  if ((m = s.match(/^create x (.+?), where x is (.+)$/))) { const n = A(m[2]), t = n != null && token(m[1], env); return t ? { op: 'token', w, n, ...t, pol: 1 } : null; }
  // counters
  if ((m = s.match(new RegExp(`^(?:put|distribute) (a number of|${NW}|that many|twice that many|another) (?:additional )?([+-]\\d\\/[+-]\\d|[a-z]+(?: strike)?) counters? on (.+)$`)))) {
    let n = m[1] === 'a number of' ? null : m[1] === 'another' ? 1 : A(m[1]), on = m[3], x;
    if (/^distribute/.test(s)) return null;
    if (m[1] === 'a number of') { if (!(x = on.match(/^(.+?) equal to (.+)$/))) return null; n = A(x[2]); on = x[1]; }
    else if ((x = on.match(/^(.+?) for each (.+)$/))) { n = per(n, x[2]); on = x[1]; }
    if (n == null) return null;
    const bad = /^-|^stun$|^bounty$|^detention$/.test(m[2]);
    const no = noun(on, env, bad ? -1 : 1); if (!no) return null;
    return { op: 'ctr', on: no, kind: m[2], n, w };
  }
  if ((m = s.match(new RegExp(`^remove (${NW}|all|any number of) (?:([+-]\\d\\/[+-]\\d|[a-z]+) )?counters? from (.+)$`)))) {
    if (m[1] === 'any number of') return null;
    const no = noun(m[3], env); return no ? { op: 'unctr', on: no, kind: m[2] || 'any', n: m[1] === 'all' ? 999 : A(m[1]) } : null;
  }
  if ((m = s.match(/^double the number of (?:([+-]\d\/[+-]\d|[a-z]+) )counters on (.+)$/))) { const no = noun(m[2], env, 1); return no ? { op: 'dblCtr', on: no, kind: m[1] } : null; }
  // permanents
  if ((m = s.match(/^exile (up to \w+|\w+) target (.*?)cards? from a single graveyard$/))) {
    const n = num67(m[1].replace('up to ', '')), f = filt(`${m[2]}card from a graveyard`, env); if (typeof n !== 'number' || !f) return null;
    const grp = env.aims.length, ids = []; for (let i = 0; i < n; i++) ids.push(addAim(env, { f, grp, single: true, ...(/^up to/.test(m[1]) ? { up: true } : {}) }, -1));
    return { op: 'exile', on: { k: 'slots', i: ids }, w };
  }
  // (warp and flip cards: "exile ~, then return him to the battlefield transformed under his owner's control")
  if (/^exile (?:~|it),? then return (?:it|him|her|them|~) to the battlefield transformed(?: under (?:its|his|her|their) owner's control)?$/.test(s)) return { op: 'flipBack' };
  if (/^flip (?:~|it)$/.test(s)) return { op: 'flip' };
  if ((m = s.match(/^(destroy|exile) (.+?)(?:\. (?:it|they) can't be regenerated)?$/))) {
    let on = m[2], face = false, until = false;
    if (/ face down$/.test(on)) return null;
    if (/ until ~ leaves the battlefield$/.test(on)) { until = true; on = on.replace(/ until ~ leaves the battlefield$/, ''); }
    let x;
    // "exile target creature and all other creatures its controller controls with the same name" is not read
    const no = noun(on, env, -1);
    if (no) { if (m[1] === 'destroy' && (no.f?.zone || (no.k === 'slot' && env.aims[no.i].f?.zone))) return null; return { op: m[1], on: no, w, ...(until ? { until } : {}), ...(face ? { face } : {}) }; }
    if ((x = on.match(/^(.+?) and (target .+|up to .+|~|another target .+|all .+|each .+)$/))) { const a = noun(x[1], env, -1), b = a && noun(x[2], env, -1); if (a && b) return [{ op: m[1], on: a, w, ...(until ? { until } : {}) }, { op: m[1], on: b, w, ...(until ? { until } : {}) }]; }
    return null;
  }
  if ((m = s.match(/^sacrifice (.+)$/))) {
    let on = m[1]; let x;
    if ((x = on.match(/^(.+?) of (?:your|their|his or her) choice(.*)$/))) on = x[1] + x[2];
    if (/^half /.test(on)) return null;
    const no = noun(on, env); return no && no.k !== 'slot' && no.k !== 'slots' ? { op: 'sac', w, on: no, pol: -1 } : null;
  }
  if ((m = s.match(/^(tap|untap) (.+)$/))) {
    const pol = m[1] === 'tap' ? -1 : 1;
    let x; if ((x = m[2].match(/^(.+?) and (.+)$/)) && !noun(m[2], { ...env, aims: [...env.aims] })) { const a = noun(x[1], env, pol), b = a && noun(x[2], env, pol); return a && b ? [{ op: m[1], on: a }, { op: m[1], on: b }] : null; }
    const no = noun(m[2], env, pol); if (no?.k === 'slot') env.aims[no.i].act = m[1]; return no ? { op: m[1], on: no } : null;
  }
  if (/^tap or untap /.test(s)) { const no = noun(s.slice(13), env, 0); return no ? { op: 'tapOrUntap', on: no } : null; }
  if ((m = s.match(/^regenerate (.+)$/))) { const no = noun(m[1], env, 1); return no ? { op: 'regen', on: no } : null; }
  if ((m = s.match(/^goad (.+)$/))) { const no = noun(m[1], env, -1); return no ? { op: 'goad', on: no } : null; }
  if ((m = s.match(/^transform (.+)$/))) { const no = noun(m[1], env); return no ? { op: 'transform', on: no } : null; }
  if ((m = s.match(/^suspect (.+)$/))) { const no = noun(m[1], env); return no ? { op: 'suspect', on: no } : null; }
  // movement between zones
  if ((m = s.match(new RegExp(`^(?:return|put) (.+?) (?:from (${POSS}|a|the|all|any|an opponent's) (graveyard|graveyards|hand|library|exile) )?(?:to|into|in|onto|on) (?:the |)(?:(top|bottom|battlefield)(?: of (${POSS}) library)?|(${POSS}) (hand|hands|graveyard|graveyards|library))( tapped(?: and attacking)?)?(?: under (your|its owner's|their owners'|their owner's) control)?( tapped(?: and attacking)?)?(?: with (?:an? |(\\w+) )(?:additional )?([+-]\\d\\/[+-]\\d|[a-z]+) counters? on (?:it|them))?(?: (?:in any order|in a random order))?$`)))) {
    const [, obj, fz, fz2, tb, , , zz, t1, under, t2, cn, ck] = m;
    let phrase = obj;
    if (fz2) phrase += /^(?:a|the|all|any)$/.test(fz) ? ` from ${fz === 'all' ? 'all graveyards' : fz === 'the' ? 'your graveyard' : 'a ' + fz2}` : ` from ${/^(?:their|his or her)$/.test(fz) && w.k !== 'that' && w.k !== 'you' ? 'your' : fz} ${fz2}`;
    if (/their|his or her/.test(fz || '') && w.k !== 'you' && w.k !== 'that' && w.k !== 'slot' && w.k !== 'each' && w.k !== 'opps') return null;
    const to = tb === 'battlefield' ? 'battlefield' : tb ? tb : /hand/.test(zz) ? 'hand' : /graveyard/.test(zz) ? 'graveyard' : 'libshuffle';
    if (to === 'libshuffle') return null;
    const tn = noun(phrase, env, to === 'battlefield' || (/your/.test(m[6] || '') && to === 'hand') ? 1 : 0);
    if (!tn) return null;
    // (what is returned must be a card somewhere else, or a permanent going to a hand or library)
    return { op: 'move', on: tn, to, w, ...(t1 || t2 ? { tapped: true } : {}), ...(/attacking/.test((t1 || '') + (t2 || '')) ? { att: true } : {}), ...(under ? { under: under === 'your' ? 'you' : 'owner' } : {}), ...(ck ? { ctr: { kind: ck, n: cn ? num67(cn) : 1 } } : {}), ...(/^put/.test(s) ? { put: true } : {}) };
  }
  if ((m = s.match(/^shuffle (.+?) into (?:its owner's|your|their owner's|their owners'|their) (?:library|libraries)$/))) { const no = noun(m[1], env, 0); return no ? { op: 'move', on: no, to: 'shuffle', w } : null; }
  if ((m = s.match(/^gain control of (.+?)(?: (until end of turn|for as long as you control ~|for as long as ~ remains on the battlefield|as long as you control ~))?$/))) { const no = noun(m[1], env, -1); return no ? { op: 'steal', on: no, w, dur: !m[2] ? 'perm' : /end of turn/.test(m[2]) ? 'eot' : 'src' } : null; }
  if ((m = s.match(/^(?:attach) (.+?) to (.+)$/))) { const a = noun(m[1], env), b = a && noun(m[2], env, 1); return a && b ? { op: 'attach', a, b } : null; }
  // looking at the library
  if ((m = s.match(/^look at the top (?:(\w+) )?cards? of (your|target player's|target opponent's|that player's) library$/)) && (!m[1] || num67(m[1]) != null)) { let q = w; if (m[2] !== 'your') { q = /** @type {any} */ (who(m[2].replace(/'s$/, ''), env)); } return q ? { op: 'look', w: q, n: m[1] ? num67(m[1]) : 1 } : null; }
  if ((m = s.match(/^reveal the top (?:(\w+) )?cards? of (your|their) library$/)) && (!m[1] || num67(m[1]) != null)) return { op: 'look', w, n: m[1] ? num67(m[1]) : 1, rev: true };
  if ((m = s.match(/^reveal the top card of (your|their) library and put (?:it|that card) into (?:your|their) hand$/))) return { op: 'look', w, n: 1, rev: true, take: { n: 1, to: 'hand' } };
  if (/^put (?:it|them|those cards) back in any order$/.test(s)) return { op: 'nop' };
  if (/^(?:look at (?:target player|target opponent|that player)'s hand)$/.test(s)) { const q = who(s.slice(8).replace(/'s hand$/, ''), env, -1); return q ? { op: 'peek', w: q } : null; }
  if (/^reveal (?:your|their) hand$/.test(s)) return { op: 'peek', w, pol: -1 };
  if ((m = s.match(/^search your (?:library and\/or graveyard|graveyard and\/or library|graveyard, hand, and\/or library|hand, graveyard, and\/or library|graveyard and library) for (an?|up to \w+) (.+?)(?:,| and) (?:reveal (?:it|them|that card)(?:,| and)?(?: and)? )?put (?:it|them|that card) (into your hand|onto the battlefield( tapped)?)$/))) { const f = filt(m[2].replace(/ cards? named/, ' card named'), env), n = num67(m[1].replace('up to ', '')); return f && !f.zone && n != null ? { op: 'search', w, n, f, to: /hand/.test(m[3]) ? 'hand' : 'battlefield', tapped: !!m[4], gy: true, ...(/hand,/.test(s) ? { hand: true } : {}), pol: 1 } : null; }
  if ((m = s.match(/^search (?:your|their) library for (.+?), (?:reveal (?:it|that card|them|those cards), )?(?:(?:and )?put (?:it|that card|them|those cards) (into (?:your|their) hand|onto the battlefield( tapped)?|on top of your library|into (?:your|their) graveyard)|exile it)(?:, then shuffle|, and shuffle|, then shuffle and put that card on top)?$/))) {
    let x = m[1].match(new RegExp(`^(up to )?(${NW}) (.+)$`)); if (!x) return null;
    const n = num67(x[2]), f = filt(x[3].replace(/ cards? named/, ' card named'), env); if (!f || n == null || f.zone || f.ctl) return null;
    if (!m[2]) return null;
    return { op: 'search', w, n, f, to: /hand/.test(m[2]) ? 'hand' : /battlefield/.test(m[2]) ? 'battlefield' : /graveyard/.test(m[2]) ? 'graveyard' : 'top', tapped: !!m[3], pol: 1 };
  }
  // reveal or exile until one is found; what is done with it is read by the next sentence (until67)
  if ((m = s.match(/^(reveal|exile) cards from the top of (your|their) library until (?:you|they) (?:reveal|exile) (?:an? |another )?(.+)$/))) { const f = filt(m[3], env); return f && !f.zone && !f.ctl ? { op: 'until', w, f, how: m[1] } : null; }
  if (/^learn$/.test(s) && w.k === 'you') return { op: 'may', w, yes: [{ op: 'discard', w: { k: 'you' }, n: 1, pol: -1 }], then: [{ op: 'draw', w: { k: 'you' }, n: 1, pol: 1 }], text: 'discard a card, then draw a card (learn)' };
  if (/^damage can't be prevented this turn$/.test(s)) return { op: 'noPrevent' };
  if ((m = s.match(/^(?:your|their) life total becomes (.+)$/)) || (m = s.match(/^have (?:your|their) life total become (.+)$/))) { const n = amount(m[1], env); return n == null ? null : { op: 'setLife', w, n }; }
  if ((m = s.match(/^the next time (?:an? (.*?)source|a source) of your choice would deal damage to (you|~|any target|target creature|target player|you or a permanent you control) this turn, prevent (?:that damage|(\d+) of that damage)$/))) { const f = filt((m[1] || '') + 'source', env); const to = f && target(m[2].replace(/ or a permanent.*/, ''), env); if (to) markAll(env, to, 1); return to ? { op: 'prevent', n: m[3] ? +m[3] : null, to, once: true, src: f } : null; }
  if ((m = s.match(/^reveal any number of (.+? cards?) in your hand$/))) { const f = filt(m[1], env); return f ? { op: 'revealN', w, f } : null; }
  if ((m = s.match(/^flip a coin until you lose a flip$/))) return { op: 'flipUntil' };
  if ((m = s.match(/^flip (\w+) coins$/)) && num67(m[1]) != null) return { op: 'flipN', n: num67(m[1]) };
  if (/^shuffle ~ into (?:its owner's|your) library$/.test(s)) return { op: 'move', on: { k: 'ref', r: 'self' }, to: 'shuffle', w };
  if ((m = s.match(/^put (.+?) into (?:its|their) owner's library (second|third|just beneath the top \w+ cards?) from the top$/))) { const no = noun(m[1], env, -1); return no && /^(?:second|third)$/.test(m[2]) ? { op: 'move', on: no, to: m[2], w } : null; }
  if ((m = s.match(/^put (?:that card|it) (?:on the battlefield|onto the battlefield) attached to (.+)$/))) return null;
  if ((m = s.match(/^return ~ from your graveyard to the battlefield attached to (.+)$/))) { const no = noun(m[1], env, 1); return no ? { op: 'backOn', on: no } : null; }
  if (/^choose a creature type(?: other than wall)?$/.test(s)) return { op: 'chooseType' };
  if ((m = s.match(/^prevent (?:the next (\d+|x)|all)( combat)? damage (?:that )?would be dealt(.*)$/)) || (m = s.match(/^prevent (?:the next (\d+|x)|all)( combat)? damage that would be dealt(.*)$/))) {
    let r = m[3].trim(); if (!/ ?this turn/.test(' ' + r)) return null;
    r = r.replace(/ ?this turn/, '').trim();
    /** @type {any} */ const op = { op: 'prevent', n: m[1] ? num67(m[1]) : null, ...(m[2] ? { combat: true } : {}) };
    if (r === '' ) return m[2] && !m[1] ? { op: 'old', w, e: { k: 'fog' } } : m[1] ? null : { ...op, all: true };
    let x;
    if ((x = r.match(/^to and dealt by (.+)$/))) { op.to = target(x[1], env); op.both = true; if (op.to) markAll(env, op.to, 1); return op.to ? op : null; }
    if ((x = r.match(/^by (.+)$/))) { op.by = noun(x[1], env, -1); return op.by ? op : null; }
    if ((x = r.match(/^to (.+?)(?: by (.+))?$/))) {
      const n0 = env.aims.length; op.to = target(x[1], env); if (!op.to) return null;
      for (let i = n0; i < env.aims.length; i++) env.aims[i].pol = 1;
      if (x[2]) { op.byF = filt(x[2], env); if (!op.byF) return null; }
      return op;
    }
    return null;
  }
  if ((m = s.match(/^put (?:its|that creature's|~'s|those) counters on (.+)$/))) { const no = noun(m[1], env, 1); return no ? { op: 'giveCtr', on: no } : null; }
  if ((m = s.match(/^move (an?|one|any number of|all|\w+) (?:([+-]\d\/[+-]\d|[a-z]+) )?counters? from (.+?) (?:onto|to) (.+)$/))) { const a = noun(m[3], env), b = a && noun(m[4], env, 1), n = /^all|^any/.test(m[1]) ? 999 : num67(m[1]); return a && b && n != null ? { op: 'moveCtr', a, b, n, kind: m[2] || 'any' } : null; }
  if ((m = s.match(/^(?:you )?choose (?:an?|target) (.+?) card from it$/))) { const f = filt(m[1] + ' card', env); return f ? { op: 'fromHand', f } : null; }
  if (/^choose a card from it$/.test(s)) return { op: 'fromHand', f: { alts: [['card']] } };
  if (/^choose (?:an opponent|target opponent|a player|target player|another target player|another player|an opponent at random|a player at random)$/.test(s)) { const q = who(s.replace(/^choose /, '').replace(/ at random$/, '').replace(/^(?:a|another) player$/, 'an opponent'), env, -1); return q ? { op: 'choosePl', w: q, ...(/random/.test(s) ? { rand: true, ...(V >= 68 && /a player at random/.test(s) ? { all68: true } : {}) } : {}) } : null; }
  s = s.replace(/^(switch .+?),? until end of turn$/, '$1');
  if ((m = s.match(/^choose (.+)$/)) && !/creature type$|^choose (?:an|target|another target|another) (?:opponent|player)|^choose a player| from it$|^choose (?:a|one|two) (?:color|of|card name|number|nonland card name)|choose one$/.test(s)) { const no = noun(m[1], env, 0); return no ? { op: 'choose', on: no } : null; }
  if (/^roll a (?:d20|d6|d8|d10|d12|d4|six-sided die|(?:four|eight|ten|twelve|twenty)-sided die|\d+-sided die)$/.test(s)) { const d = s.match(/\d+/)?.[0] || /** @type {any} */ ({ four: 4, six: 6, eight: 8, ten: 10, twelve: 12, twenty: 20 })[s.match(/(\w+)-sided/)?.[1] || 'six']; return { op: 'roll', d: +d }; }
  if ((m = s.match(/^cast (up to one |up to two |any number of |an? )?(.+?) from among (?:them|those cards|the exiled cards|cards exiled this way)( without paying (?:its|their) mana costs?)$/)) && w.k === 'you') { const f = filt(m[2].replace(/^spells?$/, 'spell'), env); return f ? { op: 'castAmong', f, n: /any/.test(m[1] || '') ? 99 : /two/.test(m[1] || '') ? 2 : 1 } : null; }
  if ((m = s.match(/^cast (an? (?:.+? )?spell(?: with .+?)?) from your hand( with .+?)? without paying its mana cost$/)) && w.k === 'you') { const f = filt(m[1].replace(/^an? /, '') + (m[2] || ''), env); return f ? { op: 'castHand', f } : null; }
  if ((m = s.match(/^(?:put|exile) (up to one |up to two |any number of |an? |one |two )?(.+?) from among (?:them|those cards|the milled cards|the revealed cards|cards milled this way|the cards milled this way) ?(into your hand|onto the battlefield( tapped)?|)(?: under your control)?$/)) && w.k === 'you') {
    const f = filt(m[2].replace(/^cards?$/, 'card'), env), n = /any/.test(m[1] || '') ? 99 : num67((m[1] || 'a').replace('up to ', '').trim()); if (!f || typeof n !== 'number' || (!m[3] && !/^exile/.test(s))) return null;
    return { op: 'among', f, n, up: /up to|any/.test(m[1] || ''), to: !m[3] ? 'exile' : /hand/.test(m[3]) ? 'hand' : 'battlefield', tapped: !!m[4] };
  }
  if ((m = s.match(/^put (an?|\w+) ([+-]\d\/[+-]\d|[a-z]+(?: strike)?) counters? and (an?|\w+) ([+-]\d\/[+-]\d|[a-z]+(?: strike)?) counters? on (.+)$/))) { const no = noun(m[5], env, 1), a = num67(m[1]), b = num67(m[3]); return no && a != null && b != null ? [{ op: 'ctr', on: no, kind: m[2], n: a, w }, { op: 'ctr', on: { k: 'ref', r: 'those' }, kind: m[4], n: b, w }] : null; }
  if ((m = s.match(/^put your choice of (?:an? )?(.+?) counter on (.+)$/))) { const l = m[1].split(/ counter(?: or |, )|,? or |, /).map(x => x.trim().replace(/^an? /, '')); const no = noun(m[2], env, 1); return no && l.length > 1 && l.every(x => KW67.includes(x) || x === '+1/+1') ? { op: 'ctr', on: no, kinds: l, kind: l[0], n: 1, w } : null; }
  if ((m = s.match(/^distribute (\w+) ([+-]1\/[+-]1) counters among (one or two|one, two, or three|any number of|up to two|up to three) target (.+)$/))) { const a = amount(m[1], env), f = filt(m[4], env), k = /two$/.test(m[3]) ? 2 : /three$/.test(m[3]) ? 3 : 5; if (a == null || !f) return null; const grp = env.aims.length, ids = []; for (let i = 0; i < k; i++) ids.push(addAim(env, { f, grp, ...(i > 0 || /^any|^up/.test(m[3]) ? { up: true } : {}), div: true }, m[2] === '+1/+1' ? 1 : -1)); return { op: 'ctr', on: { k: 'slots', i: ids }, kind: m[2], n: a, w, div: true }; }
  if ((m = s.match(/^switch (.+?)'s power and toughness$/)) || (m = s.match(/^switch the power and toughness of (.+)$/))) { const no = noun(m[1].replace(EOT, ''), env, 0); return no ? { op: 'switch', on: no } : null; }
  if (/^copy (?:it|that spell)$/.test(s)) return { op: 'copySpell' };
  if (/^exert (?:~|it)$/.test(s)) return { op: 'exert' };
  if (/^remove (?:it|~|that creature|target attacking creature) from combat$/.test(s)) { const no = noun(s.replace(/^remove | from combat$/g, ''), env, -1); return no ? { op: 'outCombat', on: no } : null; }
  if ((m = s.match(/^add ((?:\{[wubrgc]\} or )+\{[wubrgc]\})$/)) && w.k === 'you') return { op: 'mana', w, syms: [[...m[1].matchAll(/\{(.)\}/g)].map(x => x[1].toUpperCase()).join('')] };
  if ((m = s.match(/^add (\w+) mana in any combination of (\{[wubrgc]\}) and\/or (\{[wubrgc]\})$/)) && w.k === 'you') { const n = num67(m[1]); return n == null ? null : { op: 'mana', w, syms: [(m[2][1] + m[3][1]).toUpperCase()], n }; }
  if (/^skip your next turn$/.test(s)) return null;
  if ((m = s.match(/^search (?:your|their) library for (.+?)(?:,| and) (?:reveal (?:it|that card|them|those cards)(?:,| and)?(?: and)? )?put (?:it|that card|them|those cards) (into (?:your|their) hand|onto the battlefield( tapped)?)(?:,? (?:then|and) shuffle)?$/)) || (m = s.match(/^search (?:your|their) library for (.+?)(?:(?:,| and) reveal (?:it|that card|them|those cards))?$/))) {
    const x = m[1].match(new RegExp(`^(up to )?(${NW}|any number of|that many) (.+)$`)); if (!x) return null;
    const n = x[2] === 'any number of' ? 99 : amount(x[2], env), f = filt(x[3].replace(/ cards? named/, ' card named'), env); if (!f || n == null || f.zone || f.ctl || / and |,/.test(x[3].replace(/ and\/or /, ''))) return null;
    return { op: 'search', w, n, f, to: !m[2] ? null : /hand/.test(m[2]) ? 'hand' : 'battlefield', tapped: !!m[3], pol: 1 };
  }
  // fights and damage said as an order: "~ deals …" is in acts
  if ((m = s.match(/^§(\w+)$/))) return { op: 'own', w, id: m[1] };
  if (/^(?:there is an additional combat phase after this phase|after this phase, there is an additional combat phase)$/.test(s)) return { op: 'old', w: { k: 'you' }, e: { k: 'extraCombat', n: 1 } };
  if (/^have no maximum hand size for the rest of the game$/.test(s)) return { op: 'noMaxEver', w };
  if ((m = s.match(/^(discard .+|sacrifice .+|pay .+|exile .+|return .+|lose .+) or (discard .+|sacrifice .+|pay .+|exile .+|return .+|lose .+)$/))) { const n0 = env.aims.length, one = (/** @type {string} */ x) => { const p = payment(x); if (p?.cost.life && !p.cost.mana) return { op: 'lose', w, n: p.cost.life, pol: -1 }; return p ? null : does(x, w, env); }; const a = one(m[1]), b = a && one(m[2]); if (a && b && env.aims.length === n0) return { op: 'or', w, l: [[a].flat(), [b].flat()] }; env.aims.length = n0; }
  if (/^flip a coin$/.test(s)) return { op: 'coin' };
  if (/^clash with an opponent$/.test(s)) return { op: 'clash' };
  if (/^prevent all combat damage that would be dealt this turn$/.test(s)) return { op: 'old', w, e: { k: 'fog' } };
  if (/^reveal (?:it|that card|them|those cards|the card|~)$/.test(s)) return { op: 'nop' };
  if ((m = s.match(/^counter (that spell|target spell|target activated ability|it|target activated or triggered ability)$/)) && /that|it/.test(m[1])) return { op: 'counterIt' };
  if ((m = s.match(/^add (one mana of any color|(?:\{[wubrgc]\})+|(\w+) mana of any one color|(\w+) mana in any combination of colors)$/)) && w.k === 'you') {
    if (/^\{/.test(m[1])) return { op: 'mana', w, syms: [...m[1].matchAll(/\{(.)\}/g)].map(x => x[1].toUpperCase()) };
    const n = m[2] || m[3] ? num67(m[2] || m[3]) : 1; return n == null ? null : { op: 'mana', w, any: true, n };
  }
  if ((m = s.match(/^add (\{[wubrgc]\}) or (\{[wubrgc]\}) for each (.+)$/)) && w.k === 'you') { const n = count(m[3], env); return n ? { op: 'mana', w, syms: [(m[1][1] + m[2][1]).toUpperCase()], n } : null; }
  if ((m = s.match(/^add (?:an amount of )?(\{[wubrgc]\}) equal to (.+)$/)) && w.k === 'you') { const n = amount(m[2], env); return n != null ? { op: 'mana', w, syms: [m[1][1].toUpperCase()], n } : null; }
  if ((m = s.match(/^add (\{[wubrgc]\}) for each (.+)$/)) && w.k === 'you') { const n = count(m[2], env); return n ? { op: 'mana', w, syms: [m[1][1].toUpperCase()], n } : null; }
  return null;
}

/** Several clauses joined by commas, "and" and "then" @param {string} s @param {Env} env @returns {any[] | null} */
function clauses(s, env) {
  s = s.trim();
  const n = env.aims.length;
  const c = clause(s, env);
  if (c) return [c].flat();
  env.aims.length = n;
  for (const x of s.matchAll(/,? then |, and |; and |,? and |, /g)) {
    const left = s.slice(0, x.index), right = s.slice(/** @type {number} */ (x.index) + x[0].length);
    if ((left.match(/"/g) || []).length % 2) continue;
    env.aims.length = n;
    const a = clause(left, env);
    if (!a) continue;
    // (the second half keeps the first half's player: "each player loses 1 life and discards a card")
    const keep = env.subj;
    const p = left.match(new RegExp(`^(${whoRe()}) (?:may )?`));
    // (… and so do the third and the fourth)
    const w = p ? [a].flat()[0]?.w : env.subj && /^[a-z]+s\b/.test(right) ? env.subj : null;
    if (w) env.subj = w;
    let b = null;
    if (w && w.k !== 'you' && /^[a-z]+s\b/.test(right)) { const im = imper(right); const ops = im !== right ? clauses(im, env) : null; b = ops; }
    if (!b) { const mm = env.aims.length; b = clauses(right, env); if (!b) env.aims.length = mm; }
    env.subj = keep;
    if (b) {
      const first = [a].flat();
      // ("you may sacrifice a creature and draw a card": all of it is optional)
      if (first.length === 1 && first[0].op === 'may' && !/^(?:you|each|that|target|its|~|it) /.test(right)) return [{ ...first[0], yes: [...first[0].yes, ...b] }];
      return [...first, ...b];
    }
  }
  env.aims.length = n;
  return null;
}

/** the sentences of a text, quotes kept whole @param {string} t */
export function sentences(t) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < t.length; i++) { const ch = t[i]; cur += ch; if (ch === '"') q = !q; if (!q && ch === '.' && (i === t.length - 1 || /\s/.test(t[i + 1]))) { out.push(cur.trim().replace(/\.$/, '')); cur = ''; } }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const PAY = /^pay ((?:\{[^}]+\})+(?: and \d+ life)?|\d+ life)$/;
/** A payment inside an effect: "pay {2}", "pay 3 life", "sacrifice a creature", "discard a card" @param {string} s @returns {any} */
function payment(s) {
  const m = s.match(PAY);
  if (m && /\{x\}/.test(m[1])) return null;
  if (m && /\{e\}/.test(m[1])) return /^(?:\{e\})+$/.test(m[1]) ? { text: m[1].toUpperCase(), cost: { mana: '', life: 0, energy: m[1].length / 3 } } : null;
  if (m && / and /.test(m[1])) { const [a, b] = m[1].split(' and '); return { text: `${a.toUpperCase()} and ${b}`, cost: { ...parseCostText(a), life: +b.split(' ')[0] } }; }
  if (m) return { text: m[1].startsWith('{') ? m[1].toUpperCase() : s, cost: parseCostText(m[1].startsWith('{') ? m[1] : s) };
  return null;
}

/** A whole effect text: its sentences in order, or null when a word isn't understood @param {string} text @param {Env} env @returns {any[] | null} */
export function body(text, env) {
  text = text.trim().replace(/\s+/g, ' ');
  if (V >= 68) text = text.replace(/\bthis (?:saga|class|case|vehicle|land|artifact|enchantment|creature|aura|equipment|planeswalker|token)\b(?=[^"]*(?:"[^"]*"[^"]*)*$)/g, '~');
  /** @type {any[]} */ const ops = [];
  const ss = sentences(text), deep = env.vars.depth || 0;
  env.vars.depth = deep + 1;
  try {
  for (let i = 0; i < ss.length; i++) {
    let s = ss[i].trim(), m;
    if (!s) continue;
    // (rules 68) what follows "whenever … this turn, …" belongs to that trigger: "sacrifice them at the beginning of …"
    if (V >= 68 && i + 1 < ss.length && /^(?:until (?:your next turn|end of turn), )?when(?:ever)? /.test(s) && /this turn|your next turn|end of turn/.test(s)) { const n0 = env.aims.length, w = N68.watch68(ss.slice(i).join('. '), env); if (w) { ops.push(w); return ops; } env.aims.length = n0; }
    // (blight N, and "put a number of … counters equal to X on Y", in words the grammar has)
    s = s.replace(/\bblights (\d)\b/g, (_, n) => (n === '1' ? 'puts a -1/-1 counter on a creature they control' : `puts ${WORD_N[+n] || n} -1/-1 counters on a creature they control`)).replace(/\bblight (\d)\b/g, (_, n) => (n === '1' ? 'put a -1/-1 counter on a creature you control' : `put ${WORD_N[+n] || n} -1/-1 counters on a creature you control`))
      .replace(/^(.*\b)put a number of (\S+ )counters equal to (.+?) on ((?:another |up to one |target |each |~|it|that ).*)$/, '$1put x $2counters on $4, where x is $3').replace(/^(.*) and goad (them|it|that creature)$/, (a, b, c) => (/^(?:whenever|when|if)/.test(b) ? a : (ss.splice(i + 1, 0, `goad ${c}`), b)));
    // riders that belong to the sentence before
    const prev = ops[ops.length - 1];
    if (/^(?:it|they|that creature|those creatures|a creature destroyed this way) can't be regenerated(?: this turn)?$/.test(s) && prev) { const d = findOp(prev, ['destroy', 'damage']); if (!d) return null; d.noRegen = true; continue; }
    // (the copy keeps its targets: always a legal choice)
    if (/^you may choose new targets for (?:the copy|that copy|the copies)$/.test(s) && prev) { if (!findOp(prev, V >= 69 ? ['copySpell', 'copyAb68', 'copyN68', 'watch68', ...(V >= 70 ? ['copySp70'] : [])] : ['copySpell'])) return null; continue; }
    if (/^(?:it's|they're) still (?:a land|lands)$/.test(s) && prev) { if (!findOp(prev, ['mod'])) return null; continue; }
    if ((m = s.match(/^(look at the top [^,]*?library),? then (put .+)$/))) { s = m[1]; ss.splice(i + 1, 0, m[2]); }
    const un = prev && findOp(prev, ['until']);
    if (V >= 69 && un) { const r = N69.until69(un, s, env); if (r) { if (r !== true) ops.push(...r); continue; } }
    if (un && !(un.to && un.rest)) { const r = until(un, s, env); if (r === false) return null; if (r) continue; }
    if (/^if you search(?:ed)? your library this way, shuffle$/.test(s) && prev) continue;
    if (/^(?:then )?(?:shuffle|that player shuffles)(?: your library)?$/.test(s)) { ops.push({ op: 'shuffle', w: /that/.test(s) ? { k: 'that' } : { k: 'you' } }); continue; }
    if ((m = s.match(/^if (?:that creature|it|that permanent|that creature or planeswalker|an? (?:creature|permanent) dealt damage this way) would die this turn, exile it instead$/)) && prev) { const d = findOp(prev, ['damage', 'mod', 'fight']); if (!d) return null; ops.push({ op: 'exileIfDies' }); continue; }
    if (/^if this spell was kicked, /.test(s)) s = s.replace('this spell', 'it');
    if (/^(?:activate|this ability triggers|do this) only /.test(s)) return null;
    if (V >= 68) { const r = more('rider', s, env, ops, ss, i); if (r) { if (r !== true) ops.push(...r); continue; } }
    // "Look at the top N cards … Put one into your hand and the rest on the bottom" as one op
    // (a search whose cards the next sentence puts somewhere)
    const se = prev && findOp(prev, ['search']);
    if (se && !se.to && (m = s.match(/^(?:reveal (?:them|it|those cards|that card)(?:,| and)?(?: and)? )?(?:then )?put (?:them|it|those cards|that card) (into your hand|onto the battlefield( tapped)?)(?:,? (?:then|and) shuffle)?$/))) { se.to = /hand/.test(m[1]) ? 'hand' : 'battlefield'; se.tapped = !!m[2]; continue; }
    const lk = prev && findOp(prev, ['look']);
    if (lk && !(lk.take && lk.rest)) { const r = dig(lk, s, env); if (r === false) return null; if (r) continue; }
    if ((m = s.match(/^repeat the following process (x|\w+) times$/)) && i + 1 < ss.length) { const n0 = env.aims.length, n = amount(m[1], env), b = body(ss.slice(i + 1).join('. ') + '.', env); if (n == null || !b || env.aims.length !== n0) return null; ops.push({ op: 'repeat', n, body: b }); return ops; }
    if ((m = s.match(/^repeat this process (once|\w+ more times?)$/)) && ops.length) { const n = m[1] === 'once' ? 1 : num67(m[1].split(' ')[0]); if (typeof n !== 'number' || env.aims.length) return null; ops.push({ op: 'repeat', n, body: ops.slice() }); continue; }
    // "where X is …"
    let xw = null;
    if ((m = s.match(/^(.+?), where x is (.+?), (then|and) (.+)$/)) && amount(m[2], { ...env, aims: [...env.aims] }) != null) s = `${m[1]}, ${m[3]} ${m[4]}, where x is ${m[2]}`;
    if ((m = s.match(/^(.*?),? where x is (.+)$/)) && !/^create x/.test(s)) { xw = amount(m[2], env); if (xw == null) return null; s = m[1]; }
    const n0 = env.aims.length;
    let one = sentence(s, env, ops);
    if (!one) {
      env.aims.length = n0;
      // (a sentence only the first reader knows; inside a condition or a choice, only one without a target)
      const e = xw == null && !/^(?:if|when|otherwise)\b|\b(?:it|its|them|their|they|that|those|this way)\b/.test(s) ? OLD(s + '.') : null;
      if (!e || (deep > 0 && e.some(x => needsTarget(x)))) return null;
      one = [{ op: 'oldfx', e }];
    }
    if (env.vars.lost && !ops.some(namesObjects)) { env.vars.lost = false; if (deep === 0) return null; }
    env.vars.lost = false;
    // (what the first reader's effect made or moved isn't kept: "those tokens" after it would name something else)
    if (one.some(o => o.op !== 'oldfx' && (env.trig || env.aims.length ? THOSE : ITS).test(JSON.stringify(o))) && ops.findLast(namesObjects)?.op === 'oldfx') {
      // ("counter target spell. it …": the target the first reader's effect chose)
      const last = ops.findLast(namesObjects);
      if (env.trig || env.aims.length || last.e.filter((/** @type {any} */ x) => needsTarget(x)).length !== 1 || THOSE.test(JSON.stringify(one))) return null;
      one.unshift({ op: 'oldT' });
    }
    if (one.some(namesObjects)) env.vars.named = true;
    if (V >= 69 && xw != null) for (const a of env.aims.slice(n0)) if (a.xth != null) a.xw69 = xw;
    if (xw != null) one.push({ op: 'xw', a: xw, for: one.splice(0) });
    ops.push(...one);
  }
  // (a search that never said where its cards go is not understood)
  if (deep === 0 && ops.some(o => findOp(o, ['search'])?.to === null)) return null;
  return ops.length ? ops : null;
  } finally { env.vars.depth = deep; }
}
/** does an action leave objects a later "they" can mean? @param {any} o @returns {boolean} */
const THOSE = /"k":"ref","r":"(?:those|them)"/, ITS = /"k":"ref","r":"(?:those|them|it|that)"/;
const namesObjects = o => (V >= 68 && ['multi68', 'time68', 'revRand68', 'copyCard68', 'flashback68', 'kindTurn68', 'landType68', 'golem68', 'dblPow68', 'castSlot'].includes(o.op)) || ['token', 'mod', 'ctr', 'destroy', 'exile', 'move', 'tap', 'untap', 'damage', 'sac', 'search', 'look', 'until', 'exTop', 'mill', 'discard', 'choose', 'steal', 'fight', 'among', 'goad', 'regen', 'unctr', 'oldfx', 'peek', 'fromHand', 'phase', 'transform', 'connive', 'old1', 'freeze'].includes(o.op) || [o.for, o.yes, o.then, o.no, o.body].some(l => Array.isArray(l) && l.some(namesObjects));
/** what is done with the card found by an "until" @param {any} op @param {string} s @param {Env} env @returns {boolean | null} */
function until(op, s, env) {
  let m;
  s = s.replace(/^then /, '');
  const REST = '(?:the rest|all other cards (?:revealed|exiled) this way|the other cards|all the revealed cards that weren\'t cast this way|all (?:revealed )?cards not cast this way)';
  if ((m = s.match(new RegExp(`^(you may )?put (?:that card|it) (into your hand|onto the battlefield( tapped)?|into (?:your|their) hand)(?:,? (?:and|then) (?:put )?${REST} (on the bottom of (?:your|their) library(?: in (?:a random|any) order)?|into (?:your|their) graveyard))?$`)))) {
    op.to = /hand/.test(m[2]) ? 'hand' : 'battlefield'; op.may = !!m[1]; op.tapped = !!m[3]; if (m[4]) op.rest = /graveyard/.test(m[4]) ? 'graveyard' : 'bottom'; return true;
  }
  if ((m = s.match(new RegExp(`^put ${REST} (on the bottom of (?:your|their) library(?: in (?:a random|any) order)?|into (?:your|their) graveyard)$`)))) { op.rest = /graveyard/.test(m[1]) ? 'graveyard' : 'bottom'; return true; }
  if (/^you may cast (?:that card|it) without paying its mana cost$/.test(s)) { op.to = 'cast'; return true; }
  if (/^(?:shuffle|that player shuffles) the rest into (?:your|their) library$/.test(s)) { op.rest = 'shuffle'; return true; }
  return op.to || op.rest ? null : false;
}
/** the last op of one of these kinds in an op and what it holds @param {any} o @param {string[]} kinds @returns {any} */
function findOp(o, kinds) {
  if (!o) return null;
  if (kinds.includes(o.op)) return o;
  for (const l of [o.for, o.yes, o.then, o.no, o.body]) if (Array.isArray(l)) for (const x of [...l].reverse()) { const r = findOp(x, kinds); if (r) return r; }
  return null;
}

/** what is done with cards looked at or revealed: true = read into the look op, null = not about them, false = not understood
 * @param {any} op @param {string} s @param {Env} env @returns {boolean | null} */
function dig(op, s, env) {
  let m;
  s = s.replace(/^then /, '');
  const rest = (/** @type {string} */ r) => (/^on the bottom(?: of (?:your|their) library)?(?: in (?:any|a random) order)?$/.test(r) ? 'bottom' : /^into (?:your|their) graveyard$/.test(r) ? 'graveyard' : /^on top of your library in any order$|^back in any order$|^on top(?: of your library)?$/.test(r) ? 'top' : /^into your hand$/.test(r) ? 'hand' : null);
  if ((m = s.match(new RegExp(`^put (${NW}) of (?:them|those cards) into your hand and the (?:rest|other) (.+)$`)))) { op.take = { n: num67(m[1]), to: 'hand' }; op.rest = rest(m[2]); return op.rest ? true : false; }
  if ((m = s.match(new RegExp(`^(you may )?(?:reveal|put) (${NW}|up to ${NW}|any number of) (.+?) from among (?:them|those cards)(?: and put (?:it|them|that card|those cards))? (into your hand|onto the battlefield( tapped)?)(?: and (?:put )?the rest (.+))?$`)))) {
    const f = filt(m[3], env); if (!f) return false;
    const up = /^up to /.test(m[2]), n = m[2] === 'any number of' ? 99 : num67(m[2].replace('up to ', '')); if (n == null) return false;
    op.take = { n, f, up: up || !!m[1] || n === 99, to: /hand/.test(m[4]) ? 'hand' : 'battlefield', tapped: !!m[5] };
    if (m[6]) { op.rest = rest(m[6]); if (!op.rest) return false; }
    return true;
  }
  if (op.take && !op.rest && (m = s.match(/^put the (?:rest|other cards?|remaining cards) (.+)$/))) { op.rest = rest(m[1]); return op.rest ? true : false; }
  if (!op.take && (m = s.match(/^put (?:them|those cards) (.+)$/))) { op.rest = rest(m[1]); return op.rest ? true : false; }
  if (!op.take && op.n === 1 && (m = s.match(/^if it's (?:an? )?(.+?), (you may )?(?:reveal it and )?put (?:it|that card) (into your hand|onto the battlefield( tapped)?)$/))) { const f = filt(m[1].replace(/ card$/, '') + ' card', env); if (!f) return false; op.take = { n: 1, f, up: !!m[2], to: /hand/.test(m[3]) ? 'hand' : 'battlefield', tapped: !!m[4] }; op.rest ||= 'top'; return true; }
  if (op.n === 1 && (m = s.match(/^(?:otherwise|if you don't(?: put (?:it|the card|that card) into your hand)?|if it's not), (you may )?put (?:it|that card|the card) (.+)$/))) { const r = rest(m[2]); if (!r) return false; op.rest = r; if (m[1]) op.restMay = true; return true; }
  if (!op.take && (m = s.match(/^you may put (?:it|that card) (on the bottom of (?:your|their) library|into (?:your|their) graveyard)$/)) && op.n === 1) { op.rest = rest(m[1]); op.restMay = true; return true; }
  return op.take || op.rest || op.n === 1 ? null : false;
}

/** One sentence with its "if", "you may", "unless" @param {string} s @param {Env} env @param {any[]} ops what came before @returns {any[] | null} */
function sentence(s, env, ops) {
  let m;
  const prev = ops[ops.length - 1];
  s = s.replace(/^then,? /, '');
  // "If you do, …", "When you do, …", "If you don't, …", "Otherwise, …": the other half of what came before
  if ((m = s.match(/^when you pay this cost one or more times, (.+)$/)) && findOp(prev, ['payMany'])) { const b = body(m[1], env); if (!b) return null; const y = findOp(prev, ['payMany']); y.then = b; return []; }
  if ((m = s.match(/^(?:if|when) (?:you|they|that player|a player|the player|it) (?:do|does)(?: this| so)?, (.+)$/))) {
    const may = findOp(prev, ['may', 'pay', 'payMany']) || (prev && ['sac', 'discard', 'exile', 'unctr', 'move', 'tap', 'mill', 'exileGy', 'fight', 'destroy', 'lose', 'ctr', 'damage', 'search', 'counterIt', ...(V >= 69 ? ['payX69', 'one69', 'among', 'swap68'] : [])].includes(prev.op) ? prev : null);
    const a69 = env.aims.length, b = body(m[1], env); if (!b || !may) return null;
    // (rules 69: X is paid as it resolves, so a target can't depend on it here)
    if (may.op === 'payX69' && /"x":1/.test(JSON.stringify(env.aims.slice(a69)))) return null;
    if (may.op === 'may' || may.op === 'pay' || may.op === 'payMany') { may.then = [...(may.then || []), ...b]; return []; }
    return [{ op: 'ifdid', then: b }];
  }
  if ((m = s.match(/^(?:if (?:you|they|that player|the player) (?:don't|doesn't|can't)|otherwise), (.+)$/))) {
    const may = findOp(prev, ['if']) && /^otherwise/.test(s) ? findOp(prev, ['if']) : findOp(prev, ['may', 'pay', 'if']);
    const b = body(m[1], env); if (!b || !may) return null;
    may.no = [...(may.no || []), ...b]; return [];
  }
  if ((m = s.match(/^if (.+?), (.+?) instead$/)) || (m = s.match(/^(.+?) instead if (.+)$/) ? (/** @type {any} */ (x => [x[0], x[2], x[1]]))(s.match(/^(.+?) instead if (.+)$/)) : null)) {
    const c = cond67(m[1], env); if (!c || !prev) return null;
    // ("it deals 5 damage instead": the same recipients)
    let x; const d = findOp(prev, ['damage']);
    if (d && (x = m[2].match(/^(?:~|it) deals (\d+|x) damage(?: to (?:it|that creature|that player|that permanent or player|that creature or planeswalker))?$/))) { ops.pop(); return [{ op: 'if', c, then: [{ ...d, n: num67(x[1]) }], no: [prev] }]; }
    const g = findOp(prev, ['draw', 'gain', 'token', 'mod', 'mill', 'lose', 'ctr', ...(V >= 68 ? ['damage', 'discard', 'exTop', 'lib', 'move', 'destroy', 'look'] : [])]);
    const n0 = env.aims.length, b = body(m[2], env);
    if (!b || env.aims.length !== n0 || !g) return null;
    ops.pop(); return [{ op: 'if', c, then: b, no: [prev] }];
  }
  for (const x of s.startsWith('if ') ? s.matchAll(/, /g) : []) {
    const c = cond67(s.slice(3, x.index), env); if (!c) continue;
    const b = sentence(s.slice(/** @type {number} */ (x.index) + 2), env, []);
    if (b) return [{ op: 'if', c, then: b }];
  }
  if ((m = s.match(/^(.+?),? (?:only )?if (.+)$/)) && !/"/.test(s)) { const c = cond67(m[2], env); if (c) { const b = sentence(m[1], env, ops); if (b?.length) return [{ op: 'if', c, then: b }]; } }
  // "sacrifice it unless you control a Swamp": a condition, not a payment
  if ((m = s.match(/^(.+?) unless (.+)$/)) && !/"/.test(s)) { const n0 = env.aims.length, c = cond67(m[2], env); if (c) { const b = sentence(m[1], env, ops); if (b?.length) return [{ op: 'if', c: { c: 'c67', t: 'not', a: c }, then: b }]; } env.aims.length = n0; }
  // (rules 68) every way out: one of several, any player's, another player's damage; each player of a group answers alone
  if (V >= 70 && /^(?:counter .+ unless |each player chooses )/.test(s)) { const n0 = env.aims.length, r = N70.clause70(s, env); if (r) return [r]; env.aims.length = n0; }
  if (V >= 68 && /\bunless /.test(s) && !/"/.test(s)) { const n0 = env.aims.length, r = N68.unless68(s, env, (/** @type {string} */ x) => sentence(x, env, ops)); if (r) return r; env.aims.length = n0; }
  // "X unless that player pays {2}"
  if (!(V >= 68 && /^for each /.test(s)) && (m = s.match(new RegExp(`^(.+?) unless (${whoRe()}) (.+)$`)))) {
    const w0 = who(m[2], env), pay = payment(imper(m[3]));
    if (!w0) return null;
    const alt = pay ? null : does(imper(m[3]), w0, env);
    if (!pay && !(alt && ['sac', 'discard', 'move', 'exile', 'tap', 'or', 'lose', 'own'].includes(alt.op))) return null;
    const b = sentence(m[1], env, ops); if (!b) return null;
    return [{ op: 'pay', w: w0, ...(pay ? { pay } : { alt: [alt].flat() }), no: b, tax: true }];
  }
  // "you may pay {2}. If you do, …"
  if (V >= 68 && /^you may (?:cast|play|put)\b/.test(s)) { const n0 = env.aims.length, r = more('clause', s, env); if (r) return [r].flat(); env.aims.length = n0; }
  if (V >= 69 && /^you may pay (?:\{x\})+$/.test(s)) return [N69.clause69(s, env)];
  if ((m = s.match(new RegExp(`^(${whoRe()}) may (.+)$`)))) {
    const w = who(m[1], env); if (!w) return null;
    const pay = payment(m[2]);
    if (pay) return [{ op: 'pay', w, pay }];
    { const x = m[2].match(/^(pay .+) any number of times$/), p1 = x && payment(x[1]); if (p1) return [{ op: 'payMany', w, pay: p1 }]; }
    // "you may pay {2} and sacrifice a token"
    const two = m[2].match(/^(pay (?:\{[^}]+\})+) and (sacrifice .+|discard .+|exile .+)$/), p1 = two && payment(two[1]), a1 = two && p1 && does(two[2], w, env);
    if (a1) return [{ op: 'pay', w, pay: p1, also: [a1].flat() }];
    // "you may pay {2}. / you may discard a card. if you do" and "you may X": the whole rest is optional
    const keep = env.subj; env.subj = w;
    const ops1 = clauses(m[2], env); env.subj = keep;
    return ops1 ? [{ op: 'may', w, yes: ops1 }] : null;
  }
  if ((m = s.match(/^choose (.+)$/)) && !/creature type$|^choose (?:an|target|another target|another) (?:opponent|player)|^choose a player| from it$/.test(s)) {
    if (V >= 68) { const n0 = env.aims.length, r = more('clause', s, env); if (r) return [r].flat(); env.aims.length = n0; }
    const no = noun(m[1], env, 0); if (no) return [{ op: 'choose', on: no }];
    if (/^a color$/.test(m[1])) return [{ op: 'chooseColor' }];
    return null;
  }
  return clauses(s, env);
}

/** The effects of an ability or spell text, for the engine: the aims (one effect for each target), then the actions. Null
 * when a word isn't understood. @param {string} text @param {Partial<Env>} [ctx] @returns {any[] | null} */
export function effects67(text, ctx = {}) {
  const env = /** @type {Env} */ ({ ...newEnv(), ...ctx, aims: [] });
  const ops = body(text, env);
  if (!ops) return null;
  return pack67(env, ops, text);
}
/** @param {Env} env @param {any[]} ops @param {string} text */
export function pack67(env, ops, text) {
  /** @type {any[]} */ const out = [];
  // (a sentence of the first reader's is an effect of its own, so its targets are chosen as before)
  for (const o of ops) { if (o.op === 'oldfx') out.push(...o.e); else if (out.length && out[out.length - 1].k === 'do67') out[out.length - 1].ops.push(o); else out.push({ k: 'do67', since: 67, ops: [o], text }); }
  return [...env.aims.map((a, i) => ({ k: 'aim67', since: 67, tg: true, i, a, text, ...(a.up ? { upTo: 1 } : {}) })), ...out];
}

// ---------- triggers
/** "~ or another creature you control enters" … → [{ ev, … }] for play67.js match67, or null @param {string} s @param {Env} env @returns {any[] | null} */
export function trigger67(s, env) {
  const n0 = env.aims.length, t = trigger0(s, env); if (t || V < 68) return t;
  env.aims.length = n0; return more('trigger', s.trim(), env);
}
/** @param {string} s @param {Env} env @returns {any[] | null} */
function trigger0(s, env) {
  let m;
  const T = (/** @type {string} */ ev, x = {}) => [{ ev, ...x }];
  const F = (/** @type {string} */ x) => filt(x.replace(/^(?:one or more|an?|another) /, a => (a === 'another ' ? 'other ' : '')), env);
  const selfOr = (/** @type {string} */ x) => { if (x === '~') return { self: true }; if (/^~ or (?:equipped|enchanted) creature$/.test(x)) return { att: true, orSelf: true }; const q = x.match(/^~ or (another .+|an? .+)$/); if (q) { const f = F(q[1]); return f ? { f: { ...f, other: false }, orSelf: true } : null; } if (/^(?:enchanted|equipped|fortified) (?:creature|permanent|land|artifact|planeswalker)$/.test(x)) return { att: true }; if (x === 'your commander') return { f: { alts: [['commander']], own: 'you' } }; if (!/^(?:an?|another|one or more|the) /.test(x)) return null; const f = F(x); return f ? { f, once: /^one or more /.test(x) } : null; };
  const W = (/** @type {string} */ x) => ({ you: 'you', 'an opponent': 'opp', 'a player': 'any', 'each opponent': 'opp', 'each player': 'any', 'enchanted player': 'attpl', 'another player': 'opp', 'one or more opponents': 'opp', 'one or more players': 'any' })[x];
  s = s.trim();
  // steps
  if ((m = s.match(/^at the beginning of (.+)$/))) {
    const t = m[1];
    const step = (/** @type {string} */ ev, /** @type {string} */ whose) => T(ev, { whose });
    if (/^your upkeep$/.test(t)) return step('upkeep', 'you');
    if (/^each (?:player's )?upkeep$/.test(t)) return step('upkeep', 'any');
    if (/^each (?:opponent's|other player's) upkeep$/.test(t)) return step('upkeep', 'opp');
    if (/^the upkeep of enchanted (?:creature|permanent|land|artifact)'s controller$/.test(t)) return step('upkeep', 'attctl');
    if (/^enchanted player's upkeep$/.test(t)) return step('upkeep', 'attpl');
    if (/^your end step$/.test(t)) return step('endStep', 'you');
    if (/^(?:the|each) end step$|^each player's end step$/.test(t)) return step('endStep', 'any');
    if (/^each (?:opponent's|other player's) end step$/.test(t)) return step('endStep', 'opp');
    if (/^combat on your turn$/.test(t)) return step('begCombat', 'you');
    if (/^each combat$/.test(t)) return step('begCombat', 'any');
    if (/^combat on each opponent's turn$/.test(t)) return step('begCombat', 'opp');
    if (/^your (?:first|precombat) main phase$|^each of your main phases$/.test(t)) return /each/.test(t) ? [...step('main1', 'you'), ...step('main2', 'you')] : step('main1', 'you');
    if (/^each player's (?:first|precombat) main phase$/.test(t)) return step('main1', 'any');
    if (/^each of your postcombat main phases$/.test(t)) return step('main2', 'you');
    if (/^your (?:second|postcombat) main phase$/.test(t)) return step('main2', 'you');
    if (/^your draw step$/.test(t)) return step('drawStep', 'you');
    if (/^each player's draw step$/.test(t)) return step('drawStep', 'any');
    if (/^each opponent's draw step$/.test(t)) return step('drawStep', 'opp');
    return null;
  }
  s = s.replace(/^(?:when|whenever) /, '').replace(/^this (?:~|case|door|room|card)\b/, '~');
  if (/^a creature dealt damage by ~ this turn (?:dies|would die)$/.test(s)) return T('die', { f: { alts: [['creature']] }, bySelf: true });
  if ((m = s.match(/^(.+?) and (?=whenever |at the beginning )(.+)$/))) { const a = trigger67('when ' + m[1], env), b = a && trigger67(m[2], env); return a && b ? [...a, ...b] : null; }
  // two events: "enters or attacks", "enters or dies"
  if ((m = s.match(/^(~|equipped creature|enchanted creature|.+?) (enters|attacks|dies|blocks|enters under your control)(?: the battlefield)? or (attacks|dies|blocks|becomes blocked|is put into (?:a|your) graveyard from the battlefield|leaves the battlefield|becomes the target of a spell or ability|deals combat damage to a player)$/))) { const a = trigger67(`when ${m[1]} ${m[2]}`, env), b = a && trigger67(`when ${m[1]} ${m[3]}`, env); return a && b ? [...a, ...b] : null; }
  if ((m = s.match(/^(.+?) enters?(?: the battlefield)?( under your control| under an opponent's control)?(?: from (your graveyard|a graveyard|exile|your hand|anywhere other than your hand))?$/))) { const o = selfOr(m[1]); if (!o) return null; const from = m[3] ? { from: m[3] === 'exile' ? 'exile' : m[3] === 'your hand' ? 'hand' : /anywhere/.test(m[3]) ? 'nothand' : 'graveyard', ...(m[3] === 'your graveyard' ? { mine: true } : {}) } : {}; if (m[2] && o.f) o.f.ctl = /your/.test(m[2]) ? 'you' : 'opp'; return T('enter', { ...o, ...from }); }
  if ((m = s.match(/^(you|an opponent|a player) plays? a (land|card)( from exile| from your graveyard| from anywhere other than your hand)?(?: or casts? a spell\3)?$/)) && (m[2] === 'land' || m[3])) {
    const from = m[3] ? { from: /exile/.test(m[3]) ? 'exile' : /graveyard/.test(m[3]) ? 'graveyard' : 'nothand' } : {}, l = T('landPlay', { who: W(m[1]), ...from });
    return m[2] === 'card' || /casts?/.test(s) ? [...l, ...T('cast', { who: W(m[1]), f: { alts: [['spell']] }, ...from })] : l;
  }
  if ((m = s.match(/^(.+?) (?:die|dies|(?:is|are) put into (a|your|an opponent's) graveyard from the battlefield)$/))) { const o = selfOr(m[1]); if (!o) return null; if (m[2] === 'your' && o.f) o.f = { ...o.f, own: 'you' }; if (m[2] === "an opponent's") { if (!o.f) return null; o.f = { ...o.f, own: 'notyou' }; } return T('die', { ...o, creature: /dies?$/.test(s) }); }
  if ((m = s.match(/^(.+?) leaves? the battlefield(?: without dying)?$/))) { const o = selfOr(m[1]); return o ? T('leave', { ...o, noDie: /without/.test(s) }) : null; }
  if ((m = s.match(/^(.+?) attacks?(?: (alone|you|you or a planeswalker you control|one of your opponents|a player|an opponent))? and isn't blocked$/))) { const o = selfOr(m[1]); return o ? T('unblocked', o) : null; }
  if ((m = s.match(/^(.+?) attacks?(?: (alone|you|you or a planeswalker you control|one of your opponents|a player|an opponent))?(?: while (.+))?$/)) && m[1] !== 'you') { if (m[3]) return null; const o = selfOr(m[1]); return o ? T('attack', { ...o, ...(m[2] ? { how: m[2] } : {}) }) : null; }
  if ((m = s.match(/^you attack(?: with (?:(\w+) or more|one or more|an?) (.+?))?$/))) { if (!m[2]) return T('youAttack', {}); const f = filt(m[2], env), n = m[1] ? num67(m[1]) : 1; return f && typeof n === 'number' ? T('youAttack', { f, n }) : null; }
  if ((m = s.match(/^you attack a player$/))) return T('youAttack', {});
  if ((m = s.match(/^~ and at least (\w+) other creatures attack$/)) && typeof num67(m[1]) === 'number') return T('youAttack', { n: /** @type {number} */ (num67(m[1])) + 1, selfIn: true });
  if (/^a player attacks$/.test(s)) return T('youAttack', { who: 'any' });
  if (/^(?:a player attacks you|you're attacked|one or more creatures attack you)$/.test(s)) return T('youAttack', { who: 'any', atMe: true });
  if (/^an opponent attacks(?: with creatures)?$/.test(s)) return T('youAttack', { who: 'opp' });
  if ((m = s.match(/^(.+?) blocks?(?: (?:an?|one or more) (.+?))?$/)) && !/or becomes/.test(s)) { const o = selfOr(m[1]), f = m[2] ? filt(m[2], env) : null; return o && !(m[2] && !f) ? T('block', { ...o, ...(f ? { f2: f } : {}) }) : null; }
  if ((m = s.match(/^(.+?) becomes? blocked(?: by (?:an?|one or more) (.+?))?$/)) && !/blocks or/.test(s)) { const o = selfOr(m[1]), f = m[2] ? filt(m[2], env) : null; return o && !(m[2] && !f) ? T('blocked', { ...o, ...(f ? { f2: f } : {}) }) : null; }
  if ((m = s.match(/^(.+?) blocks or becomes blocked(?: by (?:an?|one or more) (.+?))?$/))) { const o = selfOr(m[1]), f = m[2] ? filt(m[2], env) : null; return o && !(m[2] && !f) ? [{ ev: 'block', ...o, ...(f ? { f2: f } : {}) }, { ev: 'blocked', ...o, ...(f ? { f2: f } : {}) }] : null; }
  if ((m = s.match(/^(.+?) deals? (combat |noncombat )?damage(?: to (a player|an opponent|one of your opponents|a creature|you|one or more creatures|a player or planeswalker|a planeswalker|that player|any target))?$/))) { const o = selfOr(m[1]); return o ? T('dmg', { ...o, combat: m[2] === 'combat ', ...(m[2] === 'noncombat ' ? { non: true } : {}), ...(m[3] ? { to: /creature/.test(m[3]) ? 'creature' : /oppon/.test(m[3]) ? 'opp' : m[3] === 'you' ? 'you' : m[3] === 'any target' ? 'any' : /^a planes/.test(m[3]) ? 'pw' : 'player' } : { to: 'any' }) }) : null; }
  if ((m = s.match(/^(.+?) (?:is|are) dealt (combat )?damage$/))) { const o = selfOr(m[1]); return o ? T('hurt', { ...o, combat: !!m[2] }) : /^(?:you|an opponent)$/.test(m[1]) ? T('plHurt', { who: m[1] === 'you' ? 'you' : 'opp' }) : null; }
  if ((m = s.match(/^a source deals damage to ~$/))) return T('hurt', { self: true });
  if ((m = s.match(/^an opponent is dealt noncombat damage$/))) return T('plHurt', { who: 'opp', non: true });
  if ((m = s.match(/^a source an opponent controls deals damage to you$/))) return T('dmg', { f: { alts: [['source']], ctl: 'opp' }, to: 'you' });
  if ((m = s.match(/^you're dealt (combat )?damage$/))) return T('plHurt', { who: 'you', combat: !!m[1] });
  if ((m = s.match(/^a creature dealt damage by ~ this turn dies$/))) return T('die', { f: { alts: [['creature']] }, bySelf: true });
  if ((m = s.match(/^(you|an opponent|a player|another player|enchanted player) (gains?|loses?) life$/))) return T(m[2].startsWith('g') ? 'gainLife' : 'loseLife', { who: W(m[1]) });
  if ((m = s.match(/^(you|an opponent|a player|enchanted player) draws? (?:a card|(?:your|their) (first|second|third) card (?:each|in a) turn)$/))) return T('draw', { who: W(m[1]), ...(m[2] ? { nth: { first: 1, second: 2, third: 3 }[m[2]] } : {}) });
  if ((m = s.match(/^(you|an opponent|a player|each player) discards? (?:a|an|one or more) (.*?)cards?$/))) { const f = m[2].trim() ? filt(m[2] + ' card', env) : null; return m[2].trim() && !f ? null : T('discard', { who: W(m[1]), ...(f ? { f } : {}), once: /one or more/.test(s) }); }
  if ((m = s.match(/^you discard ~$/))) return T('discardSelf');
  if (/^a spell or ability an opponent controls causes you to discard ~$/.test(s)) return T('discardSelf', { opp: true });
  if (/^you sacrifice ~$|^~ is sacrificed$/.test(s)) return T('sacSelf');
  if (/^you cast a spell that targets ~$/.test(s)) return T('heroic', { self: true });
  if ((m = s.match(/^you cast (?:an?|another) (.*?)spell that targets (~|(?:a|an|another) .+)$/))) { const o = selfOr(m[2]), f = m[1].trim() ? filt(m[1] + 'spell', env) : null; return o && (!m[1].trim() || f) ? T('heroic', { ...o, ...(f ? { f2: f } : {}) }) : null; }
  if ((m = s.match(/^a creature you control (explores|connives)$/))) return T(m[1] === 'explores' ? 'explored' : 'connived', { f: { alts: [['creature']], ctl: 'you' } });
  if (/^you exert (?:a creature|~)$/.test(s)) return T('exerted', /~/.test(s) ? { self: true } : { f: { alts: [['creature']], ctl: 'you' } });
  if (/^you win a coin flip$/.test(s)) return T('wonFlip'); if (/^you complete a dungeon$/.test(s)) return T('dungeon');
  if (/^you put a card into your hand from exile$/.test(s)) return null;
  if ((m = s.match(/^(you|an opponent|a player) sacrifices? (?:an?|another|one or more) (.+)$/))) { const f = filt((/ another /.test(s) ? 'other ' : '') + m[2], env); return f ? T('sac', { who: W(m[1]), f, once: /one or more/.test(s) }) : null; }
  if ((m = s.match(/^(you|an opponent|a player|another player|enchanted player) casts? (?:(?:an?|your|their) )?(?:(first|second|third) )?(.*?)(?:spell)( from exile| from (?:your|a|their) graveyard| from anywhere other than (?:your|their) hand| from (?:your|their) hand| you don't own| that's both \w+ and \w+)?( during an opponent's turn| during your turn)?(?: (?:each|this) turn| during each opponent's turn| each turn)?(?: with mana value (\d+) or (greater|less))?$/))) {
    if (/during each/.test(s)) return null;
    const f = filt(`${m[3]}spell`, env); if (!f) return null;
    if (m[6]) (f.cmp ||= []).push({ s: 'mana value', op: m[7] === 'less' ? '<=' : '>=', v: +m[6] });
    if (/don't own/.test(m[4] || '')) { f.own = 'notyou'; m[4] = ''; }
    if (/both/.test(m[4] || '')) { const cs = /** @type {string} */ (m[4]).match(/both (\w+) and (\w+)/); if (!cs || !COLORS.includes(cs[1]) || !COLORS.includes(cs[2])) return null; f.also = [cs[1], cs[2]]; m[4] = ''; }
    return T('cast', { who: W(m[1]), f, ...(m[2] ? { nth: { first: 1, second: 2, third: 3 }[m[2]] } : {}), ...(m[4] ? { from: /exile/.test(m[4]) ? 'exile' : /graveyard/.test(m[4]) ? 'graveyard' : /^ from (?:your|their) hand$/.test(m[4]) ? 'hand' : 'nothand' } : {}), ...(m[5] ? { whoseTurn: /opponent/.test(m[5]) ? 'opp' : 'you' } : {}) });
  }
  if ((m = s.match(/^you cast ~$/))) return T('castSelf');
  if (/^you scry$/.test(s)) return T('scry'); if (/^you surveil$/.test(s)) return T('surveil'); if (/^you scry or surveil$/.test(s)) return [...T('scry'), ...T('surveil')];
  if ((m = s.match(/^(.+?) becomes (tapped|untapped)$/))) { const o = selfOr(m[1]); return o ? T(m[2] === 'tapped' ? 'tapped' : 'untapped', o) : null; }
  if ((m = s.match(/^(.+?) becomes the target of (?:a|an) (spell or ability|spell|ability|aura spell)( an opponent controls)?$/))) { const o = selfOr(m[1]); return o && m[2] !== 'aura spell' && m[2] !== 'ability' ? T('targeted', { ...o, spell: m[2] === 'spell', opp: !!m[3] }) : null; }
  if (/^you cycle ~$/.test(s)) return T('cycleSelf');
  if ((m = s.match(/^(you|a player) cycles? (?:or discards? )?(?:a|another) card$/)) && !/discard/.test(s)) return T('cycle', { who: W(m[1]) });
  if ((m = s.match(/^(?:one or more )?([+-]\d\/[+-]\d) counters? (?:is|are) put on (.+)$/)) || (m = s.match(/^you put one or more ([+-]\d\/[+-]\d) counters on (.+)$/))) { const o = selfOr(m[2]); return o && m[1] === '+1/+1' ? T('ctrPut', { ...o, by: /^you put/.test(s) ? 'you' : null }) : null; }
  if (/^~ is turned face up$/.test(s)) return T('faceUp', { self: true });
  if ((m = s.match(/^(~ or another creature you control|a creature you control|another creature you control) is turned face up$/))) { const o = selfOr(m[1]); return o ? T('faceUp', o) : null; }
  if ((m = s.match(/^a permanent you control is turned face up$/))) return T('faceUp', { f: { alts: [['permanent']], ctl: 'you' } });
  if (/^~ becomes monstrous$/.test(s)) return T('monstrous');
  if ((m = s.match(/^you (tap|activate) .+$/))) return null;
  if ((m = s.match(/^you control no (.+)$/))) { const f = filt(m[1], env); return f ? T('state', { f }) : null; }
  if ((m = s.match(/^(?:a|one or more) (.+?) (?:is|are) put into (your|a|an opponent's) graveyard(?: from (anywhere|your library|anywhere other than the battlefield))?$/))) { const f = filt(m[1], env); return f ? T('toGy', { f, whose: m[2] === 'your' ? 'you' : m[2] === 'a' ? 'any' : 'opp', from: m[3] || 'anywhere', once: /^one or more/.test(s) }) : null; }
  if ((m = s.match(/^one or more (.+?) leave your graveyard$/)) ) { const f = filt(m[1], env); return f ? T('gyLeave', { f, once: true }) : null; }
  if (/^you create (?:a|one or more) tokens?$/.test(s)) return T('tokenMade', { who: 'you', once: /more/.test(s) });
  if (/^day becomes night or night becomes day$/.test(s)) return T('daynight');
  if (/^you win a (?:coin flip|clash)$/.test(s)) return null;
  if (/^you roll (?:a die|one or more dice)$/.test(s)) return T('rolled');
  if (/^you commit a crime$/.test(s)) return T('crime'); if (/^you proliferate$/.test(s)) return T('proliferate'); if (/^the ring tempts you$/.test(s)) return T('ring');
  if (/^you become the monarch$/.test(s)) return null;
  if ((m = s.match(/^the (\w+) ([a-z+/0-9-]+) counter is put on ~$/)) && ORD[m[1]]) return T('state', { c: { c: 'c67', t: 'ctr', of: { k: 'ref', r: 'self' }, kind: m[2], n: ORD[m[1]], op: '>=' } });
  if (/^(?:there (?:is|are) |you control |you have |~ has |~'s |no )/.test(s)) { const c = cond67(s.replace(/^no (.+) are on the battlefield$/, 'there are no $1 on the battlefield'), env); if (c && c.t !== 'old') return T('state', { c }); }
  return null;
}
const ORD = /** @type {Record<string, number>} */ ({ third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, tenth: 10, twelfth: 12 });

// ---------- whole lines
/** The end-of-line limits of a trigger or activated ability @param {string} s @returns {{ s: string, once?: boolean, act?: any } | null} */
function limits(s) {
  let m; /** @type {any} */ const r = { s: s.trim() };
  for (let go = true; go;) {
    go = false;
    const cut = (/** @type {RegExp} */ re, /** @type {(m: any) => any} */ fn) => { if (go) return; const x = r.s.match(re); if (x) { if (fn(x) === false) return; r.s = r.s.slice(0, x.index).trim(); go = true; } };
    cut(/\s?(?:this ability triggers|do this) only once each turn\.?$/, () => { r.once = true; });
    cut(/\s?activate (?:this ability )?only as a sorcery(?: and only once each turn)?\.?$/, x => { (r.act ||= {}).sorcery = true; if (/once/.test(x[0])) r.act.once = 1; });
    cut(/\s?activate (?:this ability )?only once each turn\.?$/, () => { (r.act ||= {}).once = 1; });
    cut(/\s?activate (?:this ability )?no more than (twice|three times) each turn\.?$/, x => { (r.act ||= {}).once = x[1] === 'twice' ? 2 : 3; });
    cut(/\s?activate (?:this ability )?only once\.?$/, () => { (r.act ||= {}).ever = true; });
    cut(/\s?activate (?:this ability )?only during your upkeep\.?$/, () => { (r.act ||= {}).only = { c: 'c67', t: 'step', s: 'upkeep', you: true }; });
    cut(/\s?activate (?:this ability )?only during (?:any|each player's) upkeep(?: step)?\.?$/, () => { (r.act ||= {}).only = { c: 'c67', t: 'step', s: 'upkeep' }; });
    cut(/\s?activate (?:this ability )?only during combat\.?$/, () => { (r.act ||= {}).only = { c: 'c67', t: 'step', s: 'combat' }; });
    cut(/\s?activate (?:this ability )?only during your turn(?:, before attackers are declared)?\.?$/, x => { (r.act ||= {}).only = { c: 'c67', t: /before/.test(x[0]) ? 'preAtk' : 'turn', you: true }; });
    cut(/\s?activate (?:this ability )?only ((?:as a sorcery|during |before |if |once|from your graveyard).+?)\.?$/, x => {
      const parts = x[1].split(/,? and only /); const a = /** @type {any} */ ({});
      for (const q of parts) {
        let c = null;
        if (q === 'as a sorcery') a.sorcery = true; else if (q === 'once each turn') a.once = 1; else if (q === 'once') a.ever = true;
        else if (WHEN[q]) c = WHEN[q]; else if (q.startsWith('if ')) { c = cond67(q.slice(3)); if (!c) return false; } else return false;
        if (c) a.only = a.only ? { c: 'c67', t: 'and', a: a.only, b: c } : c;
      }
      r.act = { ...(r.act || {}), ...a };
    });
    cut(/\s?this ability costs \{(\d+|x)\} less to activate(?: (for each|if|during your turn)(?: (.+?))?|, where x is (.+?))\.?$/, x => {
      const e = newEnv(); const per = x[4] ? amount(x[4], e) : x[2] === 'for each' ? count(x[3], e) : null, c = x[2] === 'if' ? cond67(x[3]) : x[2] === 'during your turn' ? WHEN['during your turn'] : null;
      if ((per == null && !c) || e.aims.length) return false; (r.act ||= {}).less = { n: x[1] === 'x' ? 1 : +x[1], ...(per != null ? { per } : {}), ...(c ? { cond: c } : {}) };
    });
    cut(/\s?activate (?:this ability )?only if (.+?)(?: and only once each turn)?\.?$/, x => { const c = cond67(x[1]); if (!c) return false; (r.act ||= {}).only = c; if (/once each turn/.test(x[0])) r.act.once = 1; });
  }
  if ((m = r.s.match(/activate only|any player may activate|triggers only/))) return null;
  return r;
}

/** Read one printed line (cleaned: lower case, ~ for the card). card67: { spell, aura, equipment, creature, name }.
 * Returns null, or what to add to the reading: { spell, etb, attack, dies, watch, abilities, statics, … }
 * @param {string} line @param {any} type @returns {any} */
export function line67(line, type) {
  if (V >= 68 && /^[^:"]*\bsacrifice (?:enchanted|equipped) /.test(line)) return null;
  const r = line0(line, type); return r || V < 68 ? r : more('line', line.trim(), type);
}
/** @param {string} line @param {any} type @returns {any} */
function line0(line, type) {
  let s = line.trim(), m;
  // an ability word names nothing the rules use
  s = s.replace(/^(when|whenever) this (?:~|case|door|card) /, '$1 ~ ');
  s = s.replace(/^(?!choose |max speed|visit|∞|forecast|channel|boast|exhaust|cohort|solved|to solve|renew|hero's reward|level|morph|squad|sneak|surge|awaken|prototype|craft|\{)[a-z0-9',!. ]{3,34} — (?=[{a-z~+])/, '');
  if (/^(?:max speed|visit|∞|forecast|channel|exhaust|solved|to solve|renew|level|\d+\+ \||boast|cohort) ?/.test(s) && / — |\|/.test(s)) return null;
  // ---- triggers
  if (/^(?:when|whenever|at the beginning of) /.test(s)) {
    const lim = limits(s); if (!lim) return null;
    s = lim.s;
    for (const x of s.matchAll(/, /g)) {
      const env = newEnv(), at = s.slice(0, x.index);
      const ev = trigger67(at, env);
      if (!ev || env.aims.length) continue;
      let rest = s.slice(/** @type {number} */ (x.index) + 2), iff = null;
      if (rest.startsWith('if ')) for (const y of rest.matchAll(/, /g)) { const c = cond67(rest.slice(3, y.index), env); if (!c || env.aims.length) { env.aims.length = 0; continue; } const r2 = rest.slice(/** @type {number} */ (y.index) + 2); const n2 = /** @type {Env} */ ({ ...newEnv(), trig: ev }); if (body(r2, n2)) { iff = c; rest = r2; break; } }
      const env2 = /** @type {Env} */ ({ ...newEnv(), trig: ev }), ops = body(rest, env2);
      if (!ops) continue;
      // (an ability about ~ in the graveyard works there, 113.6k)
      const gy = !ev.some(e => e.self || /^(?:die|leave|toGy|sacSelf|discardSelf|castSelf|cycleSelf)$/.test(e.ev)) && /~ (?:from|in|is in) your graveyard/.test(s) && !/if ~ is on the battlefield/.test(s);
      return { watch: ev.map(e => ({ ev: 'w67', w: gy ? { ...e, gy: true } : e, ...(iff ? { iff } : {}), ...(lim.once ? { turnOnce9: true } : {}), effects: pack67(env2, iff ? ops.map(o => (o.op === 'oldfx' ? o : { op: 'if', c: iff, then: [o] })) : ops, rest) })) };
    }
    return null;
  }
  // ---- a mana ability with something more: "{T}: Add {G}{G}. You gain 2 life." (the mana stays with the first reader)
  if ((m = s.match(/^([^":]*\{t\}[^":]*: add [^.]+\.) (.+)$/)) && !type.instant && !type.sorcery) {
    const env = newEnv(), ops = /activate only|spend this|this mana/.test(m[2]) ? null : body(m[2], env);
    if (ops && !env.aims.length && ops.every(o => ['gain', 'lose', 'freeze', 'ctr', 'unctr', 'pctr', 'draw', 'damage', 'lib', 'mill', 'if', 'token', 'later', 'sac', ...(V >= 72 ? ['own', 'roll'] : [])].includes(o.op))) return { rider: ops, keep: m[1] };
  }
  // ---- activated abilities
  // exert (701.43): "You may exert ~ as it attacks. When you do, …"
  if ((m = s.match(/^you may exert ~ as it attacks\.(?: when you do, (.+))?$/))) { const env = newEnv(), b = m[1] ? body(m[1], env) : []; if (!b) return null; for (const a of env.aims) a.up = true; return { watch: [{ ev: 'w67', w: { ev: 'attack', self: true }, effects: pack67(env, [{ op: 'may', w: { k: 'you' }, yes: [{ op: 'exert' }], then: b, text: 'exert it' }], s) }] }; }
  // abilities from the graveyard or the hand
  if ((m = s.match(/^([^":]+?), (exile ~ from your graveyard|discard ~|exile ~ from your hand): (.+)$/)) && !type.instant && !type.sorcery || (m = s.match(/^([^":]+?), (exile ~ from your graveyard|discard ~): (.+)$/))) {
    const costs = parseCostText(m[1]), lim = limits(m[3]); if (!costs || !lim || /\{x\}|\badd \{/.test(s)) return null;
    if (m[2] === 'exile ~ from your hand') return null;
    const env = newEnv(), ops = body(lim.s, env); if (!ops) return null;
    if (lim.act?.once || lim.act?.ever) return null;
    const x = { cost: costs.mana, costs: { ...costs, mana: '' }, effects: pack67(env, ops, lim.s), text: s, ...(lim.act?.sorcery ? { sorcery: true } : {}), ...(lim.act?.only ? { only: lim.act.only } : {}) };
    if (m[2] === 'discard ~') { const bare = !Object.entries(costs).some(([k, v]) => k !== 'mana' && v && !(Array.isArray(v) && !v.length)); return bare && !lim.act ? { channel: { cost: costs.mana, effects: x.effects } } : null; }
    return { gy: { ...x, exile: true } };
  }
  if ((m = s.match(/^([^":]+?): (return ~ from your graveyard to .+)$/)) || (m = s.match(/^([^":]+?): (.*~ from your graveyard .*)$/))) {
    const costs = parseCostText(m[1]), lim = limits(m[2]); if (!costs || !lim || lim.act?.once || lim.act?.ever || costs.tap || costs.sacSelf || /\{x\}/.test(m[1])) return null;
    const env = newEnv(), ops = body(lim.s, env); if (!ops) return null;
    return { gy: { cost: costs.mana, costs: { ...costs, mana: '' }, effects: pack67(env, ops, lim.s), text: s, ...(lim.act?.sorcery ? { sorcery: true } : {}), ...(lim.act?.only ? { only: lim.act.only } : {}) } };
  }
  if ((m = s.match(/^([^":]+?): (.+)$/)) && /\{|^(?:sacrifice|discard|pay|tap|untap|remove|exile|return|put|mill|exert)/.test(m[1]) && !type.instant && !type.sorcery) {
    if (/\badd (?:\{|one mana|x mana|two mana|three mana|that much|an amount|an additional)/.test(V >= 74 ? m[2].replace(/"[^"]*"/g, '') : m[2])) return null;
    const costs = parseCostText(m[1].replace(/^[a-z' ]+ — /, '')); if (!costs || /\{x\}/.test(m[1]) && !/\bx\b/.test(m[2]) && !(V >= 68 && /§/.test(m[2]))) return null;
    if (/pay (?:x|life equal)|exile a|among/.test(m[1])) return null;
    // (rules 74: X counters removed, X cards or permanents: the later readers know those costs)
    if (V >= 74 && /\bx\b/.test(m[1].replace(/\{x\}/g, ''))) return null;
    const lim = limits(m[2]); if (!lim || lim.once) return null;
    const env = newEnv(), ops = body(lim.s, env); if (!ops) return null;
    const a = lim.act || {};
    return { abilities: [{ cost: costs.mana, tap: !!costs.tap, sorcery: false, ...(a.sorcery ? { sorcery49: true } : {}), ...(a.only ? { only49: a.only } : {}), ...(a.once ? { max67: a.once } : {}), ...(a.less ? { less67: a.less } : {}), ...(a.ever ? { ever67: true } : {}), text: s.slice(m[1].length + 2), effects: pack67(env, ops, lim.s), costs, sacSelf: !!costs.sacSelf, life: costs.life || 0, discard: costs.discard?.n || 0, minRules: 67 }] };
  }
  { const k = /;/.test(s) || /, (?:and )?/.test(s) || !/ /.test(s) || KW67.includes(s.replace(/\.$/, '')) ? kwords(s.replace(/\.$/, '').replace(/;/g, ',')) : null; if (k) return { kws: k }; }
  const oc = orCost67(s); if (oc) return { or: oc };
  const al = altCost67(s, type); if (al) return al;
  const st = static67(s, type);
  if (st) return st;
  // ---- spells
  if (type.instant || type.sorcery) { const e = effects67(s, { spell: true }); return e ? { spell: e } : null; }
  return null;
}

/** "as an additional cost to cast ~, discard a card or pay {2}": the ways to pay it, or null @param {string} s @returns {any[] | null} */
function orCost67(s) {
  const m = s.match(/^as an additional cost to cast (?:~|this spell), (.+?)\.?$/); if (!m || /\bx\b|modified|behold|you may|choose/.test(m[1])) return null;
  const parts = m[1].split(/,? or (?=(?:pay|sacrifice|discard|exile|tap|reveal|blight|forage)\b)|, (?=(?:pay|sacrifice|discard|exile|tap|reveal|blight|forage)\b)/).map(x => x.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  const out = [];
  for (const t of parts) {
    let x;
    if ((x = t.match(/^pay ((?:\{[^}]+\})+)$/))) { out.push({ mana: x[1].toUpperCase(), text: t }); continue; }
    if (/^pay \d+ life$/.test(t) || t === 'forage' || /^exile \w+ cards? from your graveyard$/.test(t)) { const costs = parseCostText(t); if (!costs) return null; out.push({ costs, text: t }); continue; }
    if ((x = t.match(/^reveal an? (.+ card) from your hand$/))) { const f = filt(x[1]); if (!f) return null; out.push({ reveal: { ...f, zone: 'hand', zoneOf: 'you' }, text: t }); continue; }
    const env = newEnv(), ops = clauses(t.replace(/^blight (\d+)$/, (_, n) => (n === '1' ? 'put a -1/-1 counter on a creature you control' : `put ${WORD_N[+n] || n} -1/-1 counters on a creature you control`)), env);
    if (!ops || !ops.length || env.aims.length || ops.some(o => !['sac', 'discard', 'tap', 'ctr'].includes(o.op) || (o.on && o.on.k !== 'pick'))) return null;
    out.push({ ops, text: t });
  }
  return out;
}
const WORD_N = ['', 'a', 'two', 'three', 'four', 'five'];
/** alternative costs and the keyword abilities made of them @param {string} s @param {any} type @returns {any} */
function altCost67(s, type) {
  let m; s = s.replace(/\.$/, '');
  if ((m = s.match(/^surge ((?:\{[^}]+\})+)$/))) return { alt: { cost: m[1].toUpperCase(), tag: 'surge', cond: { c: 'c67', t: 'castN', n: 1 } } };
  if ((m = s.match(/^awaken (\d+)—((?:\{[^}]+\})+)$/))) return { alt: { cost: m[2].toUpperCase(), tag: 'awaken', more: awake(+m[1]) } };
  if ((m = s.match(/^prototype ((?:\{[^}]+\})+) — (\d+)\/(\d+)$/))) return { alt: { cost: m[1].toUpperCase(), tag: 'proto', pt: { p: +m[2], t: +m[3] } } };
  if ((m = s.match(/^squad ((?:\{[^}]+\})+)$/))) return { squad: m[1].toUpperCase() };
  if ((m = s.match(/^tribute (\d+)$/))) return { statics: [{ s: 'tribute', n: +m[1] }] };
  if ((m = s.match(/^amplify (\d+)$/))) return { statics: [{ s: 'amplify', n: +m[1] }] };
  if ((m = s.match(/^champion an? (.+)$/))) { const u = line67(`when ~ enters, sacrifice ~ unless you exile another ${m[1]} you control until ~ leaves the battlefield.`, type); return u; }
  if (/^double team$/.test(s)) return { watch: [{ ev: 'w67', w: { ev: 'attack', self: true }, effects: [{ k: 'do67', since: 67, ops: [{ op: 'doubleTeam' }], text: 'double team' }] }] };
  if ((m = s.match(/^(?:if (.+?), )?you may (.+?) rather than pay (?:~'s|its) mana cost(?: if (.+))?$/))) {
    const c = m[1] || m[3] ? cond67(m[1] || m[3]) : null; if ((m[1] || m[3]) && !c) return null;
    let mana = '', rest = m[2], x;
    if ((x = rest.match(/^pay ((?:\{[^}]+\})+)(?:(?:,)? and (.+))?$/))) { mana = x[1].toUpperCase(); rest = x[2] || ''; }
    const env = newEnv(), ops = rest ? clauses(rest, env) : [];
    if (!ops || env.aims.length || ops.some(o => !(['sac', 'discard', 'exile', 'move', 'tap', 'lose'].includes(o.op) && (!o.on || o.on.k === 'pick')))) { const life = rest.match(/^pay (\d+) life$/); if (!life) return null; return { alt: { cost: mana, costs: { life: +life[1] }, tag: 'instead', ...(c ? { cond: c } : {}) } }; }
    return { alt: { cost: mana, ops, tag: 'instead', ...(c ? { cond: c } : {}) } };
  }
  return null;
}
/** awaken (702.113): counters on target land you control, which becomes a 0/0 Elemental creature with haste @param {number} n */
const awake = n => [{ k: 'aim67', since: 67, tg: true, i: 0, a: { f: { ctl: 'you', alts: [['land']] }, pol: 1 }, text: 'awaken' }, { k: 'do67', since: 67, text: 'awaken', ops: [{ op: 'ctr', on: { k: 'slot', i: 0 }, kind: '+1/+1', n, w: { k: 'you' } }, { op: 'mod', on: { k: 'slot', i: 0 }, become: { p: 0, t: 0, words: ['elemental', 'creature'] }, kw: ['haste'], dur: 'perm', good: 1 }] }];
const TW = (/** @type {string} */ t, x = {}) => ({ c: 'c67', t, ...x });
/** the steps a "cast this only during …" names @type {Record<string, any>} */
const WHEN = { 'during combat': TW('step', { s: 'combat' }), 'during the declare attackers step': TW('atkStep'), 'during the declare blockers step': TW('blkStep'), 'during combat before blockers are declared': TW('atkStep'), 'during combat after blockers are declared': TW('blkStep'), 'during your turn': TW('turn', { you: true }), "during an opponent's turn": TW('turn', { you: false }), 'during your upkeep': TW('step', { s: 'upkeep', you: true }), "during combat on an opponent's turn": TW('and', { a: TW('step', { s: 'combat' }), b: TW('turn', { you: false }) }), 'during combat on your turn': TW('and', { a: TW('step', { s: 'combat' }), b: TW('turn', { you: true }) }), 'before attackers are declared': TW('preAtkAny'), 'before the combat damage step': TW('preDmg'), 'during your end step': TW('step', { s: 'end', you: true }) };
/** the permanents a static ability names: itself, what it is attached to, or a group @param {string} s @param {Env} env @returns {Noun | null} */
function group(s, env) {
  const on = noun(s, env); if (on && !env.aims.length && (on.k === 'all' || (on.k === 'ref' && /^(?:self|att)$/.test(on.r)))) return on.f?.zone ? null : on;
  env.aims.length = 0;
  if (/^(?:an?|one|target|up) /.test(s)) return null;
  const f = filt(s, env); return f && !f.zone && !env.aims.length ? { k: 'all', f } : null;
}
/** Static abilities @param {string} s @param {any} type @returns {any} */
function static67(s, type) {
  const r = static0(s, type); return r || V < 68 ? r : more('static', s.replace(/\.$/, ''), type);
}
/** @param {string} s @param {any} type @returns {any} */
function static0(s, type) {
  let m; const env = newEnv();
  s = s.replace(/\.$/, '');
  if ((m = s.match(/^(.+?) have base toughness (\d+)$/))) { const on = group(m[1], env); return on ? { statics: [{ s: 'mod', on, baseT: +m[2] }] } : null; }
  if ((m = s.match(/^each nonland permanent you control is all colors$/))) return { statics: [{ s: 'allColors', f: { ctl: 'you', alts: [['non:land', 'permanent']] } }] };
  if ((m = s.match(/^(?:activated abilities of (.+?)|(equip) abilities you activate) cost \{(\d+)\} less to activate(\. this effect can't reduce the mana in that cost to less than one mana)?$/))) { const f = m[2] ? null : filt(m[1], env); return m[2] || f ? { statics: [{ s: 'abLess', ...(f ? { f } : { equip: true }), n: +m[3], ...(m[4] ? { min1: true } : {}) }] } : null; }
  // when it may be cast
  if ((m = s.match(/^cast ~ only (during .+?|before .+?)(?: and only if (.+))?$/)) || (m = s.match(/^cast ~ only (if .+)$/) ? /** @type {any} */ ([0, null, s.replace(/^cast ~ only if /, '')]) : null)) {
    const w = m[1] ? WHEN[m[1]] : null, c = m[2] ? (/^you've been attacked this step$/.test(m[2]) ? { c: 'c67', t: 'atkMe' } : cond67(m[2], env)) : null;
    if ((m[1] && !w) || (m[2] && !c)) return null;
    return { statics: [{ s: 'castIf', cond: w && c ? { c: 'c67', t: 'and', a: w, b: c } : w || c }] };
  }
  if ((m = s.match(/^you can't cast ~ (unless|if) (.+)$/))) { const c = cond67(m[2], env); return c ? { statics: [{ s: 'castIf', cond: m[1] === 'unless' ? c : { c: 'c67', t: 'not', a: c } }] } : null; }
  if ((m = s.match(/^~ costs \{(\d+)\} less to cast if it targets (.+)$/))) { const f = filt(m[2].replace(/^(?:an?|another) /, ''), env); return f && !env.aims.length ? { statics: [{ s: 'selfCost', n: +m[1], cond: { c: 'c67', t: 'targets', f } }] } : null; }
  if ((m = s.match(/^you may cast ~ as though it had flash if (.+)$/)) && !/pay/.test(m[1])) { const c = cond67(m[1], env); return c && !env.aims.length ? { statics: [{ s: 'flashIf', cond: c }] } : null; }
  if (type.instant || type.sorcery) {
    if ((m = s.match(/^~ costs \{(\d+)\} less to cast if (.+)$/))) { const c = cond67(m[2], env); return c && !env.aims.length ? { statics: [{ s: 'selfCost', n: +m[1], cond: c }] } : null; }
    if ((m = s.match(/^~ costs (?:\{(\d+)\}|\{x\}) less to cast(?: for each (.+)|, where x is (.+))$/))) { const a = m[2] ? count(m[2], env) : amount(m[3], env); return a && !env.aims.length ? { statics: [{ s: 'selfCost', n: +(m[1] || 1), per: a }] } : null; }
    if (/^cast ~ only (?:during combat|during the declare attackers step|during the declare blockers step)/.test(s)) return null;
    return null;
  }
  if ((m = s.match(/^~ costs \{(\d+)\} less to cast if (.+)$/))) { const c = cond67(m[2], env); return c && !env.aims.length ? { statics: [{ s: 'selfCost', n: +m[1], cond: c }] } : null; }
  if ((m = s.match(/^~ costs (?:\{(\d+)\}|\{x\}) less to cast(?: for each (.+)|, where x is (.+))$/))) { const a = m[2] ? count(m[2], env) : amount(m[3], env); return a && !env.aims.length ? { statics: [{ s: 'selfCost', n: +(m[1] || 1), per: a }] } : null; }
  // "as long as COND, …" / "… as long as COND" / "during your turn, …"
  let cond = null, body0 = s;
  if ((m = s.match(/^as long as (.+?), (.+)$/))) { for (const x of s.slice(11).matchAll(/, /g)) { const c = cond67(s.slice(11, 11 + /** @type {number} */ (x.index)), env); if (c) { cond = c; body0 = s.slice(11 + /** @type {number} */ (x.index) + 2); break; } } if (!cond) return null; }
  else if ((m = s.match(/^during your turn, (.+)$/))) { cond = { c: 'c67', t: 'turn', you: true }; body0 = m[1]; }
  else if ((m = s.match(/^during turns other than yours, (.+)$/))) { cond = { c: 'c67', t: 'turn', you: false }; body0 = m[1]; }
  else if ((m = s.match(/^(.+?) as long as (.+)$/))) { cond = cond67(m[2], env); if (!cond) return null; body0 = m[1]; }
  if (env.aims.length) return null;
  const S = (/** @type {any} */ x) => ({ statics: [{ ...x, ...(cond ? { cond } : {}) }] });
  // enters
  if ((m = body0.match(/^~ enters(?: the battlefield)? with (?:(?:an additional )?(\w+)|a number of) (?:additional )?([+-]\d\/[+-]\d|[a-z]+(?: strike)?) counters? on (?:it|him|her|them)(?: for each (.+)| equal to (.+)| if (.+))?$/))) {
    let n = m[4] ? amount(m[4], env) : m[1] ? num67(m[1]) : null; if (n == null) return null;
    if (m[3]) { const a = count(m[3], env); if (!a) return null; n = n === 1 ? a : { n: 'prod', a: n, b: a }; }
    const c = m[5] ? cond67(m[5], env) : null; if ((m[5] && !c) || env.aims.length) return null;
    return { statics: [{ s: 'enterCtr', kind: m[2], n, ...(c ? { cond: c } : {}) }] };
  }
  if ((m = body0.match(/^if (.+?), (?:~|it) enters(?: the battlefield)? with (\w+) (?:additional )?([+-]\d\/[+-]\d|[a-z]+) counters? on it(?: and with ([a-z, ]+))?$/))) { const c = cond67(m[1], env), n = num67(m[2]), k = m[4] ? kwords(m[4]) : null; return c && n != null && !(m[4] && !k) && !env.aims.length ? { statics: [{ s: 'enterCtr', kind: m[3], n, cond: c, ...(k ? { kw: k } : {}) }] } : null; }
  if ((m = body0.match(/^~ enters(?: the battlefield)? tapped unless (.+)$/))) { const c = cond67(m[1], env); return c && !env.aims.length ? { statics: [{ s: 'enterTapped', cond: { c: 'c67', t: 'not', a: c } }] } : null; }
  if ((m = body0.match(/^(.+?) enter tapped$/))) { const f = filt(m[1], env); return f && !env.aims.length ? S({ s: 'othersTapped', f }) : null; }
  // power and toughness equal to a count
  if ((m = body0.match(/^~'s (power and toughness are each|power is|toughness is) equal to (.+)$/))) { const a = amount(m[2], env); return a != null && !env.aims.length ? { statics: [{ s: 'pt', which: m[1][0] === 't' ? 't' : /and/.test(m[1]) ? 'pt' : 'p', a }] } : null; }
  if ((m = body0.match(/^~'s power is equal to (.+?) and its toughness is equal to that number plus (\d+)$/))) { const a = amount(m[1], env); return a != null && !env.aims.length ? { statics: [{ s: 'pt', which: 'p', a }, { s: 'pt', which: 't', a: { n: 'add', a, b: +m[2] } }] } : null; }
  // restrictions on itself or a group
  if ((m = body0.match(/^~ can't (attack|block|attack or block) unless (.+)$/))) { const c = cond67(m[2], env); return c && !env.aims.length ? { statics: [{ s: 'cant', on: { k: 'ref', r: 'self' }, what: m[1], cond: { c: 'c67', t: 'not', a: c } }] } : null; }
  if ((m = body0.match(/^~ can('t)? block only creatures with flying$|^~ can block only creatures with flying$/))) return null;
  if ((m = body0.match(/^~ can block an additional creature each combat$/))) return S({ s: 'blockMore', n: 1 });
  if ((m = body0.match(/^~ can block any number of creatures$/))) return S({ s: 'blockMore', n: 99 });
  if ((m = body0.match(/^you may choose not to untap ~ during your untap step$/))) return S({ s: 'mayStay' });
  if ((m = body0.match(/^(~|enchanted creature|equipped creature) must be blocked if able$/)) || (m = body0.match(/^all creatures able to block (~|enchanted creature|equipped creature) do so$/))) return S({ s: 'lure', on: noun(m[1], env), all: /^all/.test(body0) });
  if ((m = body0.match(/^you may have ~ assign its combat damage as though it weren't blocked$/))) return S({ s: 'trampleAll' });
  if ((m = body0.match(/^(.+?) spells? (you cast |your opponents cast )?costs? \{(\d+)\} (more|less) to cast$/))) { const f = filt(m[1] + ' spell', env) || (/^$/.test(m[1]) ? { alts: [['spell']] } : null); return f && !env.aims.length ? S({ s: 'cost', f, n: (m[4] === 'more' ? 1 : -1) * +m[3], who: !m[2] ? 'any' : /you cast/.test(m[2]) ? 'you' : 'opp' }) : null; }
  if ((m = body0.match(/^if it's neither day nor night, it becomes (day|night) as ~ enters$/))) return { statics: [{ s: 'dayInit', d: m[1] }] };
  if ((m = body0.match(/^~ enters with your choice of (.+?) counter on it$/))) { const l = m[1].replace(/\ban? /g, '').split(/ counter(?: or |, or |, )|,? or |, /).map(x => x.trim()).filter(Boolean); return l.length > 1 && l.every(x => KW67.includes(x) || x === '+1/+1') ? { statics: [{ s: 'enterCtr', kinds: l, n: 1 }] } : null; }
  if ((m = body0.match(/^~ costs \{(\d+)\} (less|more) to cast$/)) && cond) return { statics: [{ s: 'selfCost', n: (m[2] === 'less' ? 1 : -1) * +m[1], cond }] };
  if ((m = s.match(/^~ costs \{(\d+)\} more to cast (?:if|for each) (?:it targets (.+)|target beyond the first)$/))) { if (!m[2]) return { statics: [{ s: 'strive', cost: `{${m[1]}}` }] }; const f = filt(m[2].replace(/^an? /, ''), env); return f ? { statics: [{ s: 'selfCost', n: -m[1], cond: { c: 'c67', t: 'targets', f } }] } : null; }
  if ((m = body0.match(/^(each creature you control|creatures you control|~|each other creature you control) can block an additional (?:creature|(\w+) creatures) each combat$/))) { const on = noun(m[1], env); return on ? S({ s: 'blockMore', on, n: m[2] ? num67(m[2]) : 1 }) : null; }
  if ((m = body0.match(/^(.+?) can attack as though (?:it|they) didn't have defender$/))) { const on = group(m[1], env); return on ? S({ s: 'undefend', on }) : null; }
  if ((m = body0.match(/^you have (shroud|hexproof)$/))) return S({ s: 'youHave', kw: m[1] });
  if ((m = body0.match(/^(your|each player's|each opponent's) maximum hand size is (?:(\w+)|(reduced|increased) by (\w+))$/))) { const n = num67(m[2] || m[4]); return typeof n === 'number' ? S({ s: 'handSize', who: m[1] === 'your' ? 'you' : /opp/.test(m[1]) ? 'opp' : 'any', ...(m[2] ? { to: n } : { by: m[3] === 'reduced' ? -n : n }) }) : null; }
  if ((m = body0.match(/^(you|each player|players|your opponents|each opponent) can't cast more than one (.*?)spell each turn$/))) { const f = m[2].trim() ? filt(m[2] + 'spell', env) : { alts: [['spell']] }; return f ? S({ s: 'castCap', f, who: m[1] === 'you' ? 'you' : /oppon/.test(m[1]) ? 'opp' : 'any' }) : null; }
  if (/^phasing$/.test(body0)) return { statics: [{ s: 'phasing' }] };
  if ((m = body0.match(/^(.+?) can't (attack|block|attack or block), and (?:its|their) activated abilities can't be activated(?: unless they're mana abilities)?$/))) { const on = group(m[1], env); return on ? { statics: [{ s: 'cant', on, what: m[2], ...(cond ? { cond } : {}) }, { s: 'lockAb', on, ...(/unless/.test(body0) ? { mana: true } : {}), ...(cond ? { cond } : {}) }] } : null; }
  if ((m = body0.match(/^(.+?)(?:'s|s') activated abilities can't be activated(?: unless they're mana abilities)?$/)) || (m = body0.match(/^activated abilities of (.+?) can't be activated(?: unless they're mana abilities)?$/))) { const on = group(m[1], env); return on ? S({ s: 'lockAb', on, ...(/unless/.test(body0) ? { mana: true } : {}) }) : null; }
  if ((m = body0.match(/^(.+?) doesn't untap during its controller's untap step and its activated abilities can't be activated$/))) { const on = group(m[1], env); return on ? { statics: [{ s: 'noUntap', on }, { s: 'lockAb', on }] } : null; }
  if ((m = body0.match(/^(.+?) loses all abilities and doesn't untap during its controller's untap step$/))) { const on = group(m[1], env); return on ? { statics: [{ s: 'noUntap', on }, { s: 'mod', on, loseAll: true }] } : null; }
  if ((m = body0.match(/^(~|enchanted creature|equipped creature|creatures you control|.+?) can't (attack|block|attack or block) alone$/))) { const on = group(m[1], env); return on ? S({ s: 'alone', on, what: m[2] }) : null; }
  if ((m = body0.match(/^~ (attacks|blocks|attacks or blocks) each combat if able$/)) && m[1] !== 'attacks') return m[1] === 'blocks' ? S({ s: 'mustBlock', on: { k: 'ref', r: 'self' } }) : { statics: [{ s: 'mustBlock', on: { k: 'ref', r: 'self' } }, { s: 'mustAttack', on: { k: 'ref', r: 'self' } }] };
  // "creatures with power less than ~'s power can't block it", "Walls can't block enchanted creature"
  if ((m = body0.match(/^(.+?) can't block (~|it|enchanted creature|equipped creature|creatures you control|[a-z ]+ creatures you control)$/))) { const f = filt(m[1], env), on = group(m[2] === 'it' ? '~' : m[2], env); return f && on && !env.aims.length ? S({ s: 'mod', on, evade: { f } }) : null; }
  // prevention and damage
  if (/^prevent all (?:combat )?damage that would be dealt /.test(body0)) {
    const combat = /^prevent all combat/.test(body0), r = body0.replace(/^prevent all (?:combat )?damage that would be dealt /, ''); let x;
    if ((x = r.match(/^to and dealt by (.+)$/))) { const on = group(x[1], env); return on ? S({ s: 'prevent', to: on, by: on, either: true, combat }) : null; }
    if ((x = r.match(/^by (.+)$/))) { const on = group(x[1], env); return on ? S({ s: 'prevent', by: on, combat }) : null; }
    if ((x = r.match(/^to (.+?)(?: by (.+))?$/))) { const you = x[1] === 'you' || x[1] === 'you and permanents you control', on = you ? null : group(x[1], env), byF = x[2] ? filt(x[2], env) : null; if ((!you && !on) || (x[2] && !byF) || env.aims.length) return null; return S({ s: 'prevent', ...(you ? { you: true } : { to: on }), ...(/ and permanents/.test(x[1]) ? { mine: true } : {}), ...(byF ? { byF } : {}), combat }); }
    return null;
  }
  if ((m = body0.match(/^if (?:an? )?(.+?) would deal (combat |noncombat )?damage to (you|~|a creature you control|you or a permanent you control|you or a creature you control), prevent (\d+) of that damage$/))) { const byF = filt(m[1], env); return byF && !env.aims.length ? S({ s: 'prevent', n: +m[4], byF, combat: m[2] === 'combat ', ...(m[3].startsWith('you') ? { you: true } : m[3] === '~' ? { to: { k: 'ref', r: 'self' } } : { to: { k: 'all', f: { ctl: 'you', alts: [['creature']] } } }) }) : null; }
  if ((m = body0.match(/^if damage would be dealt to ~, prevent that damage\. (?:remove|put) (an?|that many) ([+-]1\/[+-]1) counters? (?:from|on) (?:~|it)$/))) return S({ s: 'prevent', to: { k: 'ref', r: 'self' }, then: { put: /\. put/.test(body0), kind: m[2], many: m[1] === 'that many' } });
  if ((m = body0.match(/^if (~|enchanted creature|equipped creature|a creature dealt damage by ~ this turn|a creature you control|a nontoken creature you control|another creature you control) would die, exile it instead$/))) return S(m[1].startsWith('a creature dealt') ? { s: 'dieExile', hit: true } : { s: 'dieExile', on: m[1] === '~' || /^e/.test(m[1]) ? noun(m[1], env) : { k: 'all', f: filt(m[1].replace(/^an? /, '').replace(/^another/, 'other')) } });
  if (/^if a spell or ability an opponent controls causes you to discard ~, put it onto the battlefield instead of putting it into your graveyard$/.test(body0)) return { statics: [{ s: 'discardIn' }] };
  if (/^you don't lose the game for having 0 or less life$/.test(body0)) return S({ s: 'zeroOk' });
  if ((m = body0.match(/^(?:(.+?) )?spells (your opponents cast|you cast) that target (.+?) cost \{(\d+)\} (more|less) to cast$/))) { const f = m[1] ? filt(m[1] + ' spell', env) : { alts: [['spell']] }, tg = group(m[3].replace(/^an? /, ''), env); return f && tg ? S({ s: 'cost', f, tg, n: (m[5] === 'more' ? 1 : -1) * +m[4], who: /you cast/.test(m[2]) ? 'you' : 'opp' }) : null; }
  if ((m = body0.match(/^(.+?) spells? (you cast |your opponents cast )?costs? ((?:\{[wubrg]\})+) more to cast$/))) { const f = filt(m[1] + ' spell', env); return f ? S({ s: 'cost', f, n: 0, pips: [...m[3].matchAll(/\{(.)\}/g)].map(x => x[1].toUpperCase()), who: !m[2] ? 'any' : /you cast/.test(m[2]) ? 'you' : 'opp' }) : null; }
  if ((m = body0.match(/^spells you cast from (anywhere other than your hand|exile|your graveyard) cost \{(\d+)\} less to cast$/))) return S({ s: 'cost', f: { alts: [['spell']] }, n: -m[2], who: 'you', from: m[1] === 'exile' ? 'exile' : /graveyard/.test(m[1]) ? 'graveyard' : 'nothand' });
  if ((m = body0.match(/^you may cast (.+?) spells as though they had flash$/))) { const f = filt(m[1] + ' spell', env); return f ? S({ s: 'flashFor', f }) : null; }
  if ((m = body0.match(/^you have no maximum hand size$/))) return S({ s: 'noMax' });
  // bonuses
  // ("as long as ~ is paired with another creature, both creatures have …")
  if (/^(?:both creatures|each of those creatures) /.test(body0) && cond?.t === 'paired') { const op = predicate({ k: 'pair' }, body0.replace(/^(?:both creatures|each of those creatures) /, ''), env); if (!op || op.dur) return null; delete op.op; delete op.good; return { statics: [{ s: 'mod', ...op }] }; }
  const re = /\b(?:gets?|has|have|can't|attacks?|loses?|is|are|doesn't|don't)\b/g;
  for (const v of body0.matchAll(re)) {
    if (!v.index) continue;
    env.aims.length = 0;
    const subj = body0.slice(0, v.index).trim();
    let on = noun(subj, env);
    if (!on) { const f = /^(?:an?|one|target|up) /.test(subj) ? null : filt(subj, env); on = f ? { k: 'all', f } : null; }
    if (!on || env.aims.length || (on.k !== 'all' && !(on.k === 'ref' && /^(?:self|att)$/.test(on.r))) || on.f?.zone) {
      if (on?.k === 'ref' && on.r === 'it' && cond && /^(?:~|it) /.test(body0)) on = { k: 'ref', r: 'self' }; else continue;
    }
    const pred = body0.slice(v.index).trim();
    if (/^(?:doesn't|don't) untap during (?:its|their) controllers?(?:'s|') untap steps?$/.test(pred)) return S({ s: 'noUntap', on });
    if (/^attacks? each (?:combat|turn) if able$/.test(pred)) return S({ s: 'mustAttack', on });
    const op = predicate(on, pred, env);
    if (!op || op.dur || op.become || op.must || op.color || op.kwPick || op.noRegen || op.unDefend || env.aims.length) continue;
    delete op.op; delete op.dur; delete op.good;
    if (op.prot && !/^(?:white|blue|black|red|green|colorless|artifacts|creatures|everything|multicolored)$/.test(op.prot)) continue;
    return S({ s: 'mod', ...op });
  }
  return null;
}

/** the parts of this reader the words of rules 68 are made of (reader68.js) */
export const T = { trigger67, parseCostText, word, isNoun, newEnv, addAim, pair, who: (/** @type {string} */ s, /** @type {Env} */ e, /** @type {number} */ p = 0) => who(s, e, p), token, quoted, predicate, markPol, markAll, clause, clauses, imper, acts, copyEx, damage, target, does, sentence, payment, findOp, namesObjects, group, limits, filt, noun, amount, count, cond: cond67, body, kwords, num: num67, trigger: trigger67, line: line67, statics: static67, pack: pack67, effects: effects67, WHO, WHEN, NW, KW67, COL, COLORS, awake };
