// Table rules (Round 12, item 2102): strategies a player can ask to keep off the table — the "rule 0" talk before
// a Commander game. Random decks for the seats are built without cards of those kinds, and any deck in a seat
// that has them is pointed out with the cards that do it (a person's own deck is never changed; they decide).
// The kinds and the card tests are our own (from studying how online Commander tables are matched; nothing copied).
//
// The rules only shape decks before the game starts. The decks are saved in the game setup like any other deck,
// so replays stay exact and the engine never reads this file.

// weight (Round 12, item 2112): how much tables tend to mind each one, on our own 0-100 scale (a rough order from
// rule-0 talk, not a survey): shown beside each rule and used for a deck's spice score (table12.js)
/** @type {Record<string, { label: string, blurb: string, weight: number, re?: RegExp }>} */
export const TABLE_RULES = {
  denial: {
    label: 'Resource denial',
    weight: 85,
    blurb: 'Stax and prison pieces, land destruction, taxes on spells and attacks.',
    re: /\b(?:players|opponents|your opponents|each opponent) can't (?:cast|play|untap|search|draw more)|\bdon't untap during (?:their|its controller's|their controllers') untap steps?|\bdoesn't untap during (?:its controller's|their) untap step|\bdestroy (?:target|all|each) (?:nonbasic )?lands?\b|each player sacrifices (?:all|a|two|three|four|five|x) lands?|spells? (?:your opponents cast |each opponent casts |players cast )?cost \{\d\} more|can't cast more than one spell each turn|can't attack you[^.]*unless (?:their controller )?pays|nonbasic lands are (?:plains|islands|swamps|mountains|forests)|skip (?:their|your) untap steps?/i,
  },
  combos: {
    label: 'Two-card combos',
    weight: 80,
    blurb: 'Two cards that win the game or go infinite together (three-card combos are fine).',
  },
  mill: {
    label: 'Milling opponents',
    weight: 70,
    blurb: 'Decking players as the plan (milling yourself is fine).',
    re: /\b(?:target opponent|each opponent|each other player|that player|defending player) mills?\b|\bputs? the top [^.]* of (?:target player's|target opponent's|each opponent's|their) library into (?:their|his or her) graveyard/i,
  },
  extraTurns: {
    label: 'Extra turns',
    weight: 75,
    blurb: 'Taking another turn after this one.',
    re: /\btakes? an extra turn\b|\bextra turn after this one\b/i,
  },
  chaos: {
    label: 'Chaos',
    weight: 60,
    blurb: 'Coin flips, dice and random effects that scramble the table.',
    re: /\bflip (?:a|two|x|that many) coins?\b|\broll (?:a|two|x) (?:d\d+|six-sided|twenty-sided|dice|die)\b|\bchosen at random\b|\bexchange control of\b|\beach player shuffles (?:their hand|all cards)/i,
  },
  theft: {
    label: 'Theft',
    weight: 55,
    blurb: "Taking opponents' permanents or casting their spells.",
    re: /\bgain control of (?:target|all|each|any number of|up to|it|(?:that|a|an) (?:creature|permanent|artifact|nonland permanent))\b|\byou control enchanted (?:creature|permanent|artifact|land|planeswalker)\b|\b(?:an opponent|target opponent|each opponent|that player)(?: owns|'s library)[^.]*\. you may (?:cast|play)\b|\bcast (?:spells|cards) (?:from among cards )?(?:your opponents own|an opponent owns)/i,
  },
  punisher: {
    label: 'Punishing draws and spells',
    weight: 45,
    blurb: 'Hurting players for drawing, casting or holding cards.',
    re: /\bwhenever (?:an opponent|a player|each opponent) (?:draws|casts)[^.]*?(?:loses? \d+ life|deals? \d+ damage|damage to (?:that player|them))|\b(?:loses|deals?) \d+ (?:life|damage)[^.]* for each card in (?:their|that player's) hand/i,
  },
};
export const RULE_KEYS = Object.keys(TABLE_RULES);

// A card's rules text: a normalized card (.text) or a Scryfall record (oracle_text, or its faces)
function textOf(c) {
  if (!c) return '';
  if (typeof c.text === 'string' && c.text) return c.text;
  if (c.oracle_text) return c.oracle_text;
  return (c.card_faces || []).map(f => f.oracle_text || '').join('\n');
}

/** The table-rule kinds (other than combos) a single card belongs to. @returns {string[]} */
export function cardBreaks(c) {
  // (reminder text and split second's "players can't cast spells" while it is on the stack say nothing about the plan)
  const t = textOf(c).replace(/\([^)]*\)/g, '').replace(/as long as this spell is on the stack, players can't[^.]*\./gi, '');
  if (!t.trim()) return [];
  const out = RULE_KEYS.filter(k => TABLE_RULES[k].re?.test(t));
  // (an extra-turn spell read by effects.js counts too, whatever its wording)
  if (!out.includes('extraTurns') && c.fx && [...(c.fx.spell || []), ...(c.fx.etb || [])].some(e => e?.k === 'extraTurn')) out.push('extraTurns');
  return out;
}

/** Keep only known rule keys (saved preferences and old saves may hold anything). @returns {string[]} */
export function cleanRules(list) { return Array.isArray(list) ? RULE_KEYS.filter(k => list.includes(k)) : []; }

/**
 * Which of the chosen rules a deck breaks, with the cards that do it.
 * @param {{ commanders: any[], cards: { card: any }[] }} deck
 * @param {string[]} avoid
 * @param {(cards: any[]) => { pieces: string[], label: string }[]} [combosIn]
 * @returns {{ key: string, label: string, cards: string[] }[]}
 */
export function deckBreaks(deck, avoid, combosIn) {
  const rules = cleanRules(avoid);
  if (!rules.length || !deck) return [];
  const all = [...(deck.commanders || []), ...(deck.cards || []).map(e => e.card)].filter(Boolean);
  const out = [];
  for (const k of rules) {
    if (k === 'combos') {
      if (!combosIn) continue;
      const two = combosIn(all).filter(c => c.pieces.length === 2);
      if (two.length) out.push({ key: k, label: TABLE_RULES[k].label, cards: two.slice(0, 4).map(c => c.label) });
      continue;
    }
    const names = [...new Set(all.filter(c => cardBreaks(c).includes(k)).map(c => c.name))];
    if (names.length) out.push({ key: k, label: TABLE_RULES[k].label, cards: names });
  }
  return out;
}

/** A short sentence for a deck that breaks the table rules ('' when it doesn't). */
export function breaksText(breaks) {
  if (!breaks.length) return '';
  return 'Against the table rules: ' + breaks.map(b => `${b.label.toLowerCase()} (${b.cards.slice(0, 3).join(', ')}${b.cards.length > 3 ? `, and ${b.cards.length - 3} more` : ''})`).join('; ');
}
