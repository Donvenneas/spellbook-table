// Pilot profiles (FORGE-STUDY F11, F12): the numbers that make the play styles different, in one documented table instead
// of literals spread through ai.js. The built-in values are exactly the ones the code used before, so games and replays
// are unchanged. A pilot can be given its own profile (Agent.profile, e.g. from tools/tune.mjs --a '{"profile":{...}}');
// a knob given as [min, max] is drawn once per game from the game's seeded random numbers (F12), so the pilot is less
// predictable while a replay of the same game draws the same value. Built-in profiles have no ranges.

/** Combat moods (Agent.planAttacks / planBlocks: the style, escalating to aggressive as a game runs long) */
export const MOODS = {
  aggressive: {
    guardAt: null,       // keep creatures home once the danger reaches this share of our life (null: never)
    guardShare: 0.4,     // share of untapped creatures kept home as guards
    tradeAttack: true,   // attack into a trade, or with any creature of power >= bigAttack
    bigAttack: 3,
    aloneTrade: false,   // attack into a trade when it is our only able attacker
    noExtraBlocks: true, // block only what threatens lethal (no value blocks)
    cmdLethalAt: 21,     // commander damage at which a commander's hit counts as lethal
    bufferMax: false,    // life buffer: max(4, other attackers) when true, min(4, …) when false
  },
  balanced: { guardAt: 0.75, guardShare: 0.4, tradeAttack: false, bigAttack: 3, aloneTrade: true, noExtraBlocks: false, cmdLethalAt: 21, bufferMax: false },
  defensive: { guardAt: 0.5, guardShare: 0.6, tradeAttack: false, bigAttack: 3, aloneTrade: false, noExtraBlocks: false, cmdLethalAt: 18, bufferMax: true },
};

/** Style knobs outside combat */
export const STYLE_KNOBS = {
  aggressive: {
    noWinDeal: 0.45,     // chance to accept a "no win this turn" deal
    dealScale: 0.4,      // the odds of accepting any other deal are multiplied by this
    skipCounter: 0.5,    // chance to keep a counterspell when the spell neither hurts us nor targets us
  },
  political: { noWinDeal: 0.85, dealScale: 1.15, skipCounter: 0 },
  casual: { noWinDeal: 0.6, dealScale: 0.9, skipCounter: 0.25 },
  default: { noWinDeal: 0.75, dealScale: 1, skipCounter: 0 },
};

/** A knob's value for this game: a range [min, max] is drawn once per game and seat from the seeded random numbers
 * @param {any} g @param {any} agent @param {string} key @param {any} v */
function settle(g, agent, key, v) {
  if (!Array.isArray(v)) return v;
  const tag = `${g.players.findIndex((/** @type {any} */ q) => q.agent === agent)}:${key}`;
  const drawn = (g.knobs52 ||= {});
  if (!(tag in drawn)) drawn[tag] = v[0] + (v[1] - v[0]) * g.rand();
  return drawn[tag];
}

/** The combat mood's knobs for an agent (its own profile first) @param {any} g @param {any} agent @param {string} mood */
export function moodKnobs(g, agent, mood) {
  const base = /** @type {any} */ (MOODS)[mood] || MOODS.balanced;
  const own = agent.profile?.moods?.[mood];
  if (!own) return base;
  return Object.fromEntries(Object.keys(base).map(k => [k, settle(g, agent, `${mood}.${k}`, k in own ? own[k] : base[k])]));
}

/** The style knobs for an agent @param {any} g @param {any} agent */
export function styleKnobs(g, agent) {
  const base = /** @type {any} */ (STYLE_KNOBS)[agent.style] || STYLE_KNOBS.default;
  const own = agent.profile?.knobs;
  if (!own) return base;
  return Object.fromEntries(Object.keys(base).map(k => [k, settle(g, agent, k, k in own ? own[k] : base[k])]));
}
