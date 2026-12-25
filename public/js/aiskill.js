// How well a pilot decides and what it likes (Phase 5 of the program). Two independent choices for an AI seat:
//  • a level (LEVELS): what the pilot notices and how well it judges. Every level plays by the same rules with the same
//    cards, mana and hidden cards; a lower one overlooks things a person learning the game overlooks.
//  • a personality (PERSONAS, next to the older play styles in ai.js): what it prefers and how it treats the table.
// The resolved numbers are saved with the game (seat.skill), so a replay plays the same after this table is tuned.
// Whether a pilot notices something is drawn from the game's seed, the turn and the object, not from the game's random
// numbers: asking twice gives the same answer, and asking changes nothing.
import { Agent } from './ai.js';

/** What a level changes (1 = always, 0 = never)
 * @typedef {{ see?: number, combo?: number, judge?: number, finish?: number, table?: number, land?: number, fight?: number, tempo?: number, mull?: number, sharp?: number }} Skill
 * see: notices a chance to answer a spell · combo: notices its own combo is ready · judge: how well it ranks permanents to
 * remove · finish: looks for the attack that finishes a player, with any number of attackers · table: thinks about who gains
 * from an attack at a table of three or more · land: remembers its land · fight: judges a combat; if not, it swings with
 * everything, sits still, or blocks badly · tempo: goes on after its first play of the turn · mull: sends back a bad hand ·
 * sharp: mulligans, tutors and counters for the fastest win (a cEDH pilot always does) */
/** @type {Record<string, { label: string, about: string, rating: number, noise: number, handicap: number, lookahead: boolean, skill: Skill, more?: Record<string, any> }>} */
export const LEVELS = {
  beginner: { label: 'Beginner', about: 'Learning the game: misses answers, combos and good attacks', rating: 1000, noise: 0.5, handicap: 1, lookahead: false, skill: { see: 0.25, combo: 0.1, judge: 0, finish: 0, table: 0, land: 0.85, fight: 0.2, tempo: 0.35, mull: 0.2 } },
  easy: { label: 'Easy', about: 'Knows the rules, often picks the second-best play', rating: 1200, noise: 0.35, handicap: 0.7, lookahead: false, skill: { see: 0.5, combo: 0.35, judge: 0.35, finish: 0.3, table: 0, land: 0.95, fight: 0.5, tempo: 0.7, mull: 0.6 } },
  normal: { label: 'Normal', about: 'A steady player with a few slips', rating: 1400, noise: 0.2, handicap: 0.4, lookahead: false, skill: { see: 0.7, combo: 0.7, judge: 0.7, finish: 0.7, table: 0.5, land: 1, fight: 0.78, tempo: 0.85, mull: 0.9 } },
  hard: { label: 'Hard', about: 'Its best play every time, without looking ahead', rating: 1550, noise: 0, handicap: 0, lookahead: false, skill: { see: 1, combo: 1, judge: 1, finish: 1, table: 1, land: 1 } },
  expert: { label: 'Expert', about: 'Also tries its best plays on a copy of the game first', rating: 1720, noise: 0, handicap: 0, lookahead: true, skill: { see: 1, combo: 1, judge: 1, finish: 1, table: 1, land: 1 } },
  competitive: { label: 'Competitive', about: 'Expert, playing for the fastest win and keeping its board safe: mulligans, tutors, counters', rating: 1750, noise: 0, handicap: 0, lookahead: true, skill: { see: 1, combo: 1, judge: 1, finish: 1, table: 1, land: 1, sharp: 1 }, more: { trickFear: true, guard: true } },
};
/** The names used before 1.117.0 */
export const levelOf = (/** @type {any} */ k) => (k === 'casual' ? 'easy' : k === 'strong' ? 'hard' : Object.hasOwn(LEVELS, k) ? k : null);

/** What a personality likes: factors on the worth of casting a card, and its manners
 * @type {Record<string, { like: Record<string, number>, hold?: boolean, manners?: 'political' | 'random' }>} */
export const PERSONAS = {
  control: { like: { answer: 1.3, draw: 1.25, creature: 0.85, big: 1.1 }, hold: true },
  value: { like: { draw: 1.25, engine: 1.35, ramp: 1.15 } },
  political: { like: { draw: 1.1, answer: 0.9 }, manners: 'political' },
  casual: { like: {}, manners: 'random' },
};
const KINDS = ['creature', 'big', 'draw', 'answer', 'ramp', 'engine'];

/** A number from 0 to 1 that is always the same for the same game, turn and thing @param {any} g @param {any[]} what */
export function dice(g, ...what) {
  let h = (g.seed ^ 0x5bd1e995) >>> 0;
  for (const c of what.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; h ^= h >>> 12; h = Math.imul(h, 0x297a2d39) >>> 0; h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
/** Does this pilot notice? (always, for a pilot without a level) @param {any} g @param {any} agent @param {any} p @param {keyof Skill} what @param {any} [thing] */
export const notices = (g, agent, p, what, thing = '') => { const k = agent.skill?.[what]; return k == null || k >= 1 || dice(g, p.idx, g.turn, what, thing) < k; };
/** How a pilot misjudges a permanent: a factor around 1 @param {any} g @param {any} agent @param {any} p @param {any} o */
export const misjudge = (g, agent, p, o) => { const k = agent.skill?.judge; return k == null || k >= 1 ? 1 : 1 + (1 - k) * 1.6 * (dice(g, p.idx, g.turn, 'judge', o.iid) - 0.5); };

/** What kinds a card is, for a personality's likes @param {any} c @returns {string[]} */
function kindsOf(c) {
  const f = c.fx, all = [...f.spell, ...f.etb], has = (/** @type {string[]} */ ...ks) => all.some(e => ks.includes(e.k));
  return KINDS.filter(k => (k === 'creature' ? f.type.creature : k === 'big' ? (c.card.cmc || 0) >= 5 : k === 'draw' ? has('draw', 'impulse') : k === 'answer' ? has('counter', 'remove', 'wipe', 'bounce', 'tuck')
    : k === 'ramp' ? f.mana || has('rampLand', 'treasure') : f.upkeep.length || f.endstep.length || f.onCast || f.onOppCast || f.etb.length));
}
/** A personality's factor on casting a card @param {any} g @param {any} agent @param {any} p @param {any} o */
export function liking(g, agent, p, o) {
  const t = PERSONAS[agent.style];
  if (!t) return 1;
  let f = 1;
  // (the casual pilot is a different player each game: its tastes come from the game's seed)
  for (const k of kindsOf(o)) f *= t.manners === 'random' ? 0.4 + 1.6 * dice(g, p.idx, 'taste', k) : t.like[k] || 1;
  if (t.manners === 'random') f *= 0.7 + 0.6 * dice(g, p.idx, g.turn, 'fancy', o.iid);
  return Math.max(0.3, Math.min(2.5, f));
}
/** Attack weights of a personality (combatai.js bestAttacks) @param {any} g @param {any} p @param {string} style */
export function fightWeights(g, p, style) {
  if (style === 'control') return { dmg: 1.4, loss: 1, back: 1.05 };
  if (style === 'value') return { dmg: 1.55, loss: 0.95, back: 0.85 };
  if (style === 'political') return { dmg: 1.6, loss: 0.85, back: 0.85 };
  if (style === 'casual') return { dmg: 1.3 + dice(g, p.idx, 'taste', 'dmg'), loss: 0.6 + 0.5 * dice(g, p.idx, 'taste', 'loss'), back: 0.4 + 0.8 * dice(g, p.idx, 'taste', 'back') };
  return null;
}
/** How a personality feels about attacking somebody at a table of three or more @param {any} g @param {any} agent @param {any} p @param {any} q */
export function manners(g, agent, p, q) {
  const m = PERSONAS[agent.style]?.manners;
  if (!m || g.alive().length < 3) return 1;
  // (political: leaves alone who left it alone, and answers in kind)
  if (m === 'political') { const n = p.grudge[q.idx] || 0; return n <= 0 ? 0.6 : Math.min(1.8, 1 + n * 0.08); }
  return 0.6 + 0.9 * dice(g, p.idx, g.round, 'whim', q.idx);
}

/** The attack of a pilot that misjudges this combat: everything at one player, or nothing @param {any} g @param {any} p */
export function wildAttack(g, p) {
  if (dice(g, p.idx, g.turn, 'mood') < 0.45) return [];
  const opps = g.opponents(p).filter((/** @type {any} */ q) => !g.dealBetween(p.idx, q.idx)), q = opps[Math.floor(dice(g, p.idx, g.turn, 'whom') * opps.length)];
  return q ? p.battlefield.filter((/** @type {any} */ o) => g.canAttack(o) && g.power(o) > 0).map((/** @type {any} */ o) => ({ o, target: q.idx })) : [];
}
/** The blocks of a pilot that misjudges this combat: none, or its best creature in front of the biggest attacker @param {any} g @param {any} q @param {any[]} attackers */
export function wildBlocks(g, q, attackers) {
  if (dice(g, q.idx, g.turn, 'guard') < 0.5) return [];
  const a = [...attackers].filter(x => !g.has(x, 'menace')).sort((x, y) => g.power(y) - g.power(x))[0];
  const b = a && q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && !o.tapped && g.canBlock(o, a)).sort((/** @type {any} */ x, /** @type {any} */ y) => g.power(y) - g.power(x))[0];
  return b ? [{ b, a }] : [];
}

// Who gains if q goes? (table sense) With three players left, taking out the weaker one hands the game to a third player who
// is well ahead of us: their attackers and answers were half of what held that player back. Not when q is a danger to us.
/** @param {any} g @param {any} agent @param {any} p @param {any} q */
export function kingmaking(g, agent, p, q) {
  if (g.kingdoms || !(agent.skill?.table > 0)) return false;
  const left = g.alive().filter((/** @type {any} */ x) => x !== p && x !== q && !(p.team != null && x.team === p.team));
  if (left.length !== 1) return false;
  const mine = g.tablePower(p), third = g.tablePower(left[0]);
  return third > mine * 1.6 && g.tablePower(q) < third && agent.nextAttackOn(g, p, q) < p.life && notices(g, agent, p, 'table', q.idx);
}

/** The numbers of a level for a seat, ready to be saved with the game @param {any} level */
export function levelSetup(level) {
  const l = LEVELS[levelOf(level) || ''];
  return l ? { noise: l.noise, handicap: l.handicap, lookahead: l.lookahead, skill: { ...l.skill, ...(l.more ? { more: l.more } : {}) } } : null;
}
const share = (/** @type {any} */ v) => Math.max(0, Math.min(1, +v || 0));
/** A pilot's saved numbers, made safe (a replay file is untrusted) @param {any} s @returns {any} */
export function cleanSkill(s) {
  if (!s || typeof s !== 'object') return null;
  /** @type {any} */ const out = {};
  for (const k of ['see', 'combo', 'judge', 'finish', 'table', 'land', 'fight', 'tempo', 'mull', 'sharp']) if (s[k] != null) out[k] = share(s[k]);
  if (s.more && typeof s.more === 'object') out.more = { laSamples: Math.max(1, Math.min(4, Math.floor(+s.more.laSamples) || 1)), trickFear: !!s.more.trickFear, guard: !!s.more.guard };
  return out;
}
/** Give a pilot its saved numbers @template T @param {T} agent @param {{ handicap?: number, skill?: any }} seat @returns {T} */
export function giveSkill(agent, seat) {
  const a = /** @type {any} */ (agent), k = cleanSkill(seat.skill);
  if (seat.handicap) a.handicap = seat.handicap;
  if (k) { const { more, ...rest } = k; a.skill = rest; if (more) { a.laSamples = more.laSamples; a.trickFear = more.trickFear; if (more.guard) a.combatTune = { dmg: 0.75, loss: 1.25, back: 1.2 }; } }
  return agent;
}
/** A pilot of a style at a level (tests and tools) @param {string} style @param {string} level */
export function pilot(style, level) {
  const s = levelSetup(level) || { noise: 0, handicap: 0, lookahead: false, skill: null };
  return giveSkill(new Agent(style, { noise: s.noise, lookahead: s.lookahead }), s);
}
