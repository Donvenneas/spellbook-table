// Card hints for the AI pilots (FORGE-STUDY F13, rules 52): what a card wants that its text alone doesn't tell the AI.
// Our own hint names and our own list, written from how the cards play:
//   sacFirst      how much better it is to sacrifice this than its value says (it comes back, or leaving is its point)
//   discardFirst  how much better it is to discard this (it is cast from the graveyard, or put back from there)
//   keepOut       true: the deck builder doesn't pick it for AI decks (the AI can't use it well, or the engine plays
//                 it only in part)
// Used by Agent.pickSacrifice and chooseDiscard from rules 52, and by builder.js; older games play as before.

/** @type {Record<string, { sacFirst?: number, discardFirst?: number, keepOut?: boolean }>} keyed by lower-case name */
export const AI_HINTS = {
  // comes back from the graveyard by itself
  'bloodghast': { sacFirst: 6, discardFirst: 6 },
  'reassembling skeleton': { sacFirst: 6 },
  'gravecrawler': { sacFirst: 5 },
  'nether traitor': { sacFirst: 5 },
  'prized amalgam': { sacFirst: 4, discardFirst: 4 },
  'ichorid': { discardFirst: 4 },
  'squee, goblin nabob': { discardFirst: 6 },
  'kitchen finks': { sacFirst: 4 },
  'young wolf': { sacFirst: 3 },
  'geralf\'s messenger': { sacFirst: 3 },
  'murderous redcap': { sacFirst: 3 },
  // leaving is the point, or it already did its work
  'sakura-tribe elder': { sacFirst: 5 },
  'solemn simulacrum': { sacFirst: 4 },
  'burnished hart': { sacFirst: 3 },
  'wurmcoil engine': { sacFirst: 3 },
  'kokusho, the evening star': { sacFirst: 3 },
  'myr retriever': { sacFirst: 3 },
  'mulldrifter': { sacFirst: 3 },
  'mitotic slime': { sacFirst: 3 },
  'doomed traveler': { sacFirst: 4 },
  'carrion feeder': { sacFirst: 1 },
  // better in the graveyard than in the hand (flashback, reanimation targets, Incarnations, madness)
  'anger': { discardFirst: 6 },
  'wonder': { discardFirst: 6 },
  'brawn': { discardFirst: 6 },
  'genesis': { discardFirst: 5 },
  'filth': { discardFirst: 5 },
  'griselbrand': { discardFirst: 6 },
  'archon of cruelty': { discardFirst: 6 },
  'atraxa, grand unifier': { discardFirst: 5 },
  'sire of insanity': { discardFirst: 3 },
  'fiery temper': { discardFirst: 4 },
  'deep analysis': { discardFirst: 4 },
  'roar of the wurm': { discardFirst: 4 },
  'krosan reclamation': { discardFirst: 2 },
};

/** The hints for a card, or {} @param {any} o an object or card */
export function aiHint(o) {
  const c = o?.card || o;
  return AI_HINTS[String(c?.frontName || c?.name || '').toLowerCase()] || {};
}

// (FORGE-STUDY F31) cards the coverage checks find misread (aikeepout.js, generated) count as keepOut too
import { KEEP_OUT } from './aikeepout.js';
/** Should the AI leave this card out of the decks it drafts and builds? @param {any} o an object or card */
export function keepOutOfAi(o) {
  const c = o?.card || o;
  const n = String(c?.frontName || c?.name || '').toLowerCase();
  return !!AI_HINTS[n]?.keepOut || KEEP_OUT.has(n) || KEEP_OUT.has(String(c?.name || '').toLowerCase());
}
