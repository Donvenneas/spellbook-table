// Opening-hand read (Round 12, item 2101): when a person decides whether to keep a hand, a short read of it —
// lands, ramp, plays you can make by turn three, the average mana value, whether the lands make the colors the
// cheap spells need, about which turn the commander comes down — and a verdict with its reason. It only advises:
// the game never reads it, so nothing here changes outcomes or replays. The rules of thumb are our own (from
// studying how other Commander tables help with mulligans; nothing copied).
//
// It sees only what the deciding player knows: their hand, their commander and how many lands are left in
// their own library (from the decklist, not the order).

import { tagsOf } from './synergy.js';

const COLORS = ['W', 'U', 'B', 'R', 'G'];
const THEME_NAMES = { counters: 'counters', tokens: 'tokens', graveyard: 'the graveyard', sacrifice: 'sacrifice', lifegain: 'lifegain', artifacts: 'artifacts', spells: 'spells' };

// (item 2129) the deck's themes: synergy tags that at least a fifth of its spells share (the commander counts twice)
export function deckThemes(cards, commanders = []) {
  const spells = cards.filter(c => !isLand(c));
  if (spells.length < 10) return [];
  const n = new Map();
  for (const c of [...spells, ...commanders, ...commanders]) for (const t of tagsOf(c)) n.set(t, (n.get(t) || 0) + 1);
  return [...n].filter(([, k]) => k >= spells.length * 0.2).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t]) => t);
}

// The colors a mana cost asks for. A hybrid symbol ({W/U}) can be paid with either color, a two-brid ({2/W})
// or Phyrexian ({W/P}) one without its color, so those don't make a color required.
/** @param {string} cost @returns {{ need: Set<string>, either: string[][] }} */
export function costColors(cost) {
  const need = new Set(), either = [];
  for (const m of String(cost || '').matchAll(/\{([^}]+)\}/g)) {
    const s = m[1].toUpperCase();
    if (COLORS.includes(s)) need.add(s);
    else if (/^[WUBRG]\/[WUBRG]$/.test(s)) either.push(s.split('/'));
  }
  return { need, either };
}

const isLand = c => !!c?.fx?.type?.land;
const fx = c => c?.fx || {};
const findsLand = c => [...(fx(c).spell || []), ...(fx(c).etb || []), ...(fx(c).abilities || []).flatMap(a => a?.effects || [])].some(e => e?.k === 'rampLand');
// Ramp: a nonland card that makes mana (a rock or a dork, not a one-shot like Dark Ritual) or puts a land onto the battlefield
export const isRamp = c => !isLand(c) && ((fx(c).mana && !fx(c).mana.sac) || findsLand(c));

/**
 * @param {{ hand: any[], library?: any[], commanders?: any[], mulligans?: number, freeMull?: boolean, deal?: string | null }} opts
 *   cards (the card records, with .fx, .cmc, .manaCost, .name, .colorIdentity)
 */
export function readHand({ hand, library = [], commanders = [], mulligans = 0, freeMull = false, deal = null }) {
  const identity = new Set(commanders.flatMap(c => c.colorIdentity || []));
  const lands = hand.filter(isLand);
  const spells = hand.filter(c => !isLand(c));
  const ramp = spells.filter(isRamp);
  // The colors the hand's lands (and cheap rocks and dorks) can make, inside the commander's colors when there is one
  const have = new Set();
  const addColors = cs => { for (const x of cs) if (COLORS.includes(x) && (!identity.size || identity.has(x))) have.add(x); };
  for (const l of lands) {
    if (fx(l).mana) addColors(fx(l).mana.colors || []);
    else if (findsLand(l)) addColors(identity.size ? [...identity] : COLORS);   // (a fetch land finds a land in your colors)
  }
  for (const r of ramp) if ((r.cmc ?? 0) <= 2 && fx(r).mana) addColors(fx(r).mana.colors || []);
  const castable = c => {
    const { need, either } = costColors(c.manaCost);
    return [...need].every(x => have.has(x)) && either.every(pair => pair.some(x => have.has(x)));
  };
  // Mana by turn three: the land drops the hand already holds (up to three) and one more from cheap ramp
  const manaBy3 = Math.min(3, lands.length) + (ramp.some(r => (r.cmc ?? 0) <= 2) && lands.length >= 1 ? 1 : 0);
  const early = spells.filter(c => (c.cmc ?? 0) <= Math.min(3, manaBy3) && castable(c));
  const missing = [...new Set(spells.filter(c => (c.cmc ?? 0) <= 3 && !castable(c)).flatMap(c => [...costColors(c.manaCost).need].filter(x => !have.has(x))))];
  const avgMv = spells.length ? spells.reduce((a, c) => a + (c.cmc ?? 0), 0) / spells.length : 0;

  // About when the commander can be cast: expected lands (the hand's, then the library's share of each draw,
  // one land drop a turn) plus the hand's cheap ramp from turn three
  let cmdTurn = null;
  const cmd = commanders.length ? commanders.reduce((a, c) => ((c.cmc ?? 0) < (a.cmc ?? 0) ? c : a)) : null;
  if (cmd) {
    const libLands = library.filter(isLand).length;
    const p = library.length ? libLands / library.length : 0.38;
    const rampN = Math.min(2, ramp.filter(r => (r.cmc ?? 0) <= 3).length);
    for (let t = 1; t <= 15; t++) {
      const mana = Math.min(t, lands.length + p * (t - 1)) + (t >= 3 ? rampN : 0);
      if (mana + 0.25 >= (cmd.cmc ?? 0)) { cmdTurn = t; break; }
    }
  }

  // The verdict. After two mulligans a hand with lands is kept unless it can't do anything.
  const size = hand.length, L = lands.length, R = ramp.length;
  const late = mulligans >= 2;
  let verdict, why;
  if (L === 0) { verdict = 'mulligan'; why = 'No lands.'; }
  else if (L === 1 && R === 0) { verdict = late ? 'risky' : 'mulligan'; why = 'One land and no ramp: you need to draw lands right away.'; }
  else if (L >= size - 1 && size >= 5) { verdict = late ? 'risky' : 'mulligan'; why = `${L} lands out of ${size}: almost nothing to cast.`; }
  else if (L === 1) { verdict = 'risky'; why = 'One land, held up by ramp. It works if the ramp is cheap enough to cast.'; }
  else if (L === 2 && R === 0) { verdict = 'risky'; why = early.length >= 2 ? 'Two lands and no ramp, but cheap plays: keep if you feel lucky.' : 'Two lands and no ramp: you need to draw lands.'; }
  else if (missing.length && early.length === 0) { verdict = 'risky'; why = `The lands don't make ${missing.map(x => `{${x}}`).join('')} for the cheap spells.`; }
  else if (early.length >= 2 && !missing.length && L <= 5) { verdict = 'strong'; why = `${L} land${L === 1 ? '' : 's'}${R ? ` and ${R} ramp` : ''}, with ${early.length} plays by turn three.`; }
  else { verdict = 'solid'; why = `${L} land${L === 1 ? '' : 's'}${R ? ` and ${R} ramp` : ''}${early.length ? `, ${early.length} play${early.length === 1 ? '' : 's'} by turn three` : ', but little to do early'}.`; }
  // (item 2129) a hand that has nothing for the deck's plan says so, without changing the verdict
  const themes = deckThemes([...hand, ...library], commanders);
  const onTheme = themes.length ? spells.filter(c => themes.some(t => tagsOf(c).has(t))).length : null;
  const themeNote = themes.length && onTheme === 0 && spells.length >= 2 ? `Little here plays to the deck's plan (${themes.map(t => THEME_NAMES[t] || t).join(', ')}).` : '';
  const LABEL = { strong: 'Strong hand', solid: 'Solid hand', risky: 'Risky hand', mulligan: 'Mulligan this' };
  return {
    lands: L, ramp: R, early: early.length, avgMv, have: [...have], missing, cmdTurn, cmdName: cmd?.name || null,
    verdict, label: LABEL[verdict], why, keep: verdict !== 'mulligan', themes, onTheme, themeNote,
    // (item 2135) how this table deals opening hands, when it isn't an honest shuffle
    deal,
    // (Commander's first mulligan is free: you draw seven again and bottom none)
    freeNext: freeMull && mulligans === 0,
  };
}

// The read as HTML for the keep / mulligan question (esc: the page's escaper; sym: turns {G} into a symbol)
/** @param {ReturnType<typeof readHand>} r @param {(s: string) => string} esc @param {(s: string) => string} [sym] */
export function handReadHtml(r, esc, sym = s => s) {
  const tile = (v, l, t) => `<span class="hr-tile" title="${esc(t)}"><b>${esc(String(v))}</b><small>${esc(l)}</small></span>`;
  // (data-plain: the read in one line for a friend's page, which shows plain text only)
  const plain = `${r.label}: ${r.why} ${r.lands} lands, ${r.ramp} ramp, ${r.early} plays by turn 3${r.cmdTurn ? `, commander about turn ${r.cmdTurn}` : ''}.${r.themeNote ? ` ${r.themeNote}` : ''}`;
  return `<div class="hand-read hr-${r.verdict}" role="group" aria-label="Hand read" data-plain="${esc(plain)}">`
    + `<div class="hr-tiles">${tile(r.lands, 'lands', 'Lands in this hand')}${tile(r.ramp, 'ramp', 'Mana rocks, mana creatures and spells that put lands onto the battlefield')}${tile(r.early, 'plays by T3', 'Spells of mana value 3 or less that the lands in this hand can pay for by turn three')}${tile(r.avgMv.toFixed(1), 'avg MV', 'Average mana value of the spells in this hand')}${r.cmdTurn ? tile(`T${r.cmdTurn}`, 'commander', `About when ${r.cmdName} can be cast with these lands, the lands left in your library and the ramp in hand`) : ''}</div>`
    + `<div class="hr-verdict"><b>${esc(r.label)}</b> — ${esc(r.why)}${r.have.length ? ` <span class="muted">Colors: ${sym(r.have.map(x => `{${x}}`).join(''))}</span>` : ''}${r.freeNext ? ' <span class="muted">Your first mulligan is free.</span>' : ''}${r.themeNote ? `<br><span class="muted">${esc(r.themeNote)}</span>` : ''}</div>`
    + `<div class="muted hr-note">${r.deal ? `Deal: ${esc(r.deal)}. ` : ''}Advice only: the choice is yours.</div></div>`;
}

// (item 2126) the opening hand as a fanned spread of card pictures above the read; lands are lit softly
/** @param {any[]} cards @param {(s: string) => string} esc */
export function handFanHtml(cards, esc) {
  const n = cards.length;
  if (!n) return '';
  return `<div class="hr-fan" aria-hidden="true">${cards.map((c, i) => {
    const a = n > 1 ? (i - (n - 1) / 2) * Math.min(7, 40 / n) : 0;
    const img = c.imgSmall || c.imgNormal || '';
    return `<span class="hr-card${isLand(c) ? ' land' : ''}" style="--a:${a.toFixed(1)}deg;--y:${Math.abs(a / 3).toFixed(1)}px" title="${esc(c.name)}">${img ? `<img src="${esc(img)}" alt="" decoding="async" loading="lazy">` : `<b>${esc(c.name)}</b>`}</span>`;
  }).join('')}</div>`;
}
