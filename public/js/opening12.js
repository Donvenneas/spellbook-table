// The start of a game (Round 12, MANAFOLD-STUDY items 2104 and 2130): opening deals the table agrees on, and the
// turn order rolled on a d20. Both are opt-in table choices saved in the game's setup and its replay
// (setup.start12 = { deal, roll }), and every random number comes from the game's seeded generator, so a replay
// deals and rolls the same. A game without them plays exactly as before. Our own design: nothing copied.

/** The deals, from the least to the most generous (a tied vote takes the less generous one). */
export const DEALS = {
  honest: { label: 'Honest shuffle', blurb: 'Straight off the top of a shuffled library.', rank: 0 },
  lands3: { label: 'Three lands', blurb: 'At least three lands in every opening hand.', rank: 1 },
  color3: { label: 'Three in your colors', blurb: 'At least three lands that make your commander\'s colors.', rank: 2 },
  rock: { label: 'Two lands and a rock', blurb: 'At least two lands and a mana rock (an artifact that makes mana, mana value 3 or less).', rank: 3 },
};
export const DEAL_KEYS = Object.keys(DEALS);

/**
 * The table's deal from the seats' votes (null or missing: the seat doesn't vote). Most votes wins; a tie goes to the
 * less generous deal; no votes at all is an honest shuffle.
 * @param {(string | null | undefined)[]} votes
 */
export function tableDeal(votes) {
  const n = {};
  for (const v of votes) if (DEALS[v]) n[v] = (n[v] || 0) + 1;
  let best = 'honest', most = 0;
  for (const k of DEAL_KEYS) if ((n[k] || 0) > most) { best = k; most = n[k]; }
  return best;
}

/** A saved start12 value, checked (replays and old saves may hold anything). @returns {{ deal: string, roll: boolean } | null} */
export function cleanStart(s) {
  if (!s || typeof s !== 'object') return null;
  const deal = DEALS[s.deal] ? s.deal : 'honest';
  const roll = !!s.roll;
  return deal === 'honest' && !roll ? null : { deal, roll };
}

const isLand = o => !!o?.fx?.type?.land;
const BASIC_COLOR = { plains: 'W', island: 'U', swamp: 'B', mountain: 'R', forest: 'G' };
// A land that makes one of these colors (its mana ability, or its basic land types)
function makesColor(o, colors) {
  if (!isLand(o)) return false;
  if (!colors.size) return true;
  const m = o.fx.mana?.colors || [];
  if (m.some(c => colors.has(c))) return true;
  const t = String(o.card?.typeLine || '').toLowerCase();
  return Object.entries(BASIC_COLOR).some(([w, c]) => colors.has(c) && t.includes(w));
}
const isRock = o => !isLand(o) && !!o?.fx?.type?.artifact && !!o.fx.mana && !o.fx.mana.sac && (o.card?.cmc ?? 9) <= 3;

/**
 * Arrange the top `n` cards of a shuffled library (the end of p.library) so the hand about to be drawn meets the deal.
 * Swaps a card that doesn't help from the top with one that does from deeper down, picked with the game's generator.
 * Returns how many swaps were made (0 when the deal is already met or can't be).
 */
export function arrangeDeal(g, p, n, deal) {
  if (!DEALS[deal] || deal === 'honest' || n <= 0) return 0;
  const lib = p.library;
  const top = () => lib.slice(Math.max(0, lib.length - n));
  const identity = new Set((p.commanders || []).flatMap(c => c.colorIdentity || []));
  /** @type {[(o: any) => boolean, number][]} */
  const needs = deal === 'lands3' ? [[isLand, 3]] : deal === 'color3' ? [[o => makesColor(o, identity), 3]] : [[isLand, 2], [isRock, 1]];
  let swaps = 0;
  for (const [ok, want] of needs) {
    for (let guard = 0; guard < n; guard++) {
      const t = top();
      if (t.filter(ok).length >= Math.min(want, n)) break;
      const firstTop = lib.length - t.length;
      const deep = [];
      for (let i = 0; i < firstTop; i++) if (ok(lib[i])) deep.push(i);
      // (the cards in the top that may go: ones that help no requirement of this deal)
      const spare = [];
      for (let i = firstTop; i < lib.length; i++) if (!needs.some(([f]) => f(lib[i]))) spare.push(i);
      if (!deep.length || !spare.length) break;
      const a = deep[Math.floor(g.rand() * deep.length)], b = spare[Math.floor(g.rand() * spare.length)];
      [lib[a], lib[b]] = [lib[b], lib[a]];
      swaps++;
    }
  }
  return swaps;
}

/**
 * Turn order by d20 (103.1 lets the players agree how): every player rolls, the highest goes first, and players tied
 * for the highest roll again. Returns every round of rolls (for the dice on the table) and the seat that goes first.
 * @returns {{ rounds: { seat: number, roll: number }[][], first: number }}
 */
export function rollTurnOrder(g, seats) {
  const rounds = [];
  let who = [...seats];
  for (let k = 0; k < 20 && who.length > 1; k++) {
    const r = who.map(seat => ({ seat, roll: 1 + Math.floor(g.rand() * 20) }));
    rounds.push(r);
    const top = Math.max(...r.map(x => x.roll));
    who = r.filter(x => x.roll === top).map(x => x.seat);
  }
  // (twenty tied rounds in a row can't really happen; the first of those left goes first)
  return { rounds, first: who[0] ?? seats[0] };
}
