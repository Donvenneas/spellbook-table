// Rules 65 (program Phase 7, the rules and card audit): corrected readings of cards that counted as fully read but played
// differently from what is printed. A check of every word of the text against the reading (tests/coverage.mjs, "words")
// and boards played with the real cards found them. Two kinds of correction, both applied by overrides.js withOverride
// after the card's own entry, only in games at rules 65 and later (older games and replays keep the old reading):
//   WORDS  a wording shared by many cards: [pattern on the cleaned text, (fx, match, text) => void]
//   CARDS  one card: { front name: (fx) => void }
// New effect kinds are registered here (registry.js) and end in 65; the statics are fields ending in 65 that the engine
// asks for (engine.js, resolve.js, mana.js). refine65 always works on a copy: a card's shared reading is never changed.

import { cloned68 } from './play68.js';
import { registerEffect } from './registry.js';
import { each64 } from './effects.js';
import { wipeWhere57, wipeWorth57 } from './cards51.js';

const COLOR = /** @type {Record<string, string>} */ ({ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' });
const SIMPLE = ['flying', 'first strike', 'double strike', 'deathtouch', 'haste', 'hexproof', 'indestructible', 'lifelink', 'menace', 'reach', 'trample', 'vigilance', 'shroud', 'myriad'];

/** The text the patterns see: lower case, no reminder text, the card's own name as ~ @param {any} card */
function clean(card) {
  let t = String(card.text || '').toLowerCase().replace(/\([^)]*\)/g, '').replace(/\u2212/g, '-');
  const n = String(card.frontName || card.name || '').toLowerCase();
  for (const x of [n, n.split(',')[0]]) if (x.length > 2) t = t.split(x).join('~');
  return t;
}
/** Every list of effects in a reading, replaced by what f makes of it (nested ones first)
 * @param {any} fx @param {(list: any[]) => any[]} f */
function eachList(fx, f) {
  /** @param {any[]} l @returns {any[]} */
  const go = l => f(l.map(e => {
    if (!e || typeof e !== 'object') return e;
    const c = { ...e };
    for (const k of ['effects', 'else', 'refuse']) if (Array.isArray(c[k])) c[k] = go(c[k]);
    if (Array.isArray(c.modes)) c.modes = c.modes.map((/** @type {any[]} */ m) => go(m));
    return c;
  }));
  for (const k of ['spell', 'spell13', 'etb', 'attack', 'upkeep', 'endstep', 'dies', 'landfall', 'combatDamage', 'castSelf', 'onUnlock']) if (Array.isArray(fx[k])) fx[k] = go(fx[k]);
  for (const k of ['abilities', 'abilities7', 'pw', 'watch', 'onCast27']) if (Array.isArray(fx[k])) fx[k] = fx[k].map((/** @type {any} */ a) => (a?.effects ? { ...a, effects: go(a.effects) } : a));
  for (const k of ['onCast', 'onOppCast', 'onDeath', 'onOppDraw', 'channel', 'sacOutlet', 'renew']) if (fx[k]?.effects) fx[k] = { ...fx[k], effects: go(fx[k].effects) };
  for (const k of ['modes', 'etbModes']) if (fx[k]?.modes) fx[k] = { ...fx[k], modes: fx[k].modes.map((/** @type {any[]} */ m) => go(m)) };
  if (Array.isArray(fx.saga)) fx.saga = fx.saga.map((/** @type {any[]} */ c) => go(c));
}
/** @param {any} fx @param {(e: any) => any} f */
const eachEffect = (fx, f) => eachList(fx, l => l.map(e => f(e) || e));
const NUM = /** @type {Record<string, number>} */ ({ a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 });

// ---------- the shorthands the cards below use
const C = (/** @type {string} */ id, extra = {}) => ({ c: 'f65', id, ...extra });
const IF = (/** @type {any} */ cond, /** @type {any[]} */ effects, /** @type {any[]|undefined} */ no = undefined) => ({ k: 'if', cond, effects, ...(no ? { else: no } : {}) });
/** one or more players each do something, in turn order: act = [['lose', 3], ['discard', 1], ['draw', 2], ['gain', 3],
 * ['mill', 4], ['exileTop', 2], ['sac', 1, 'creature']] @param {string} who @param {any[]} act */
const SEQ = (who, act, extra = {}) => ({ k: 'seq65', since: 65, who, act, ...(who.startsWith('target') ? { tg: true } : {}), ...extra });
/** "… unless they discard a card / sacrifice a creature": the player chooses @param {string} who @param {any} pay @param {any} hit */
const UNLESS = (who, pay, hit) => ({ k: 'unless65', since: 65, who, pay, hit, ...(who.startsWith('target') ? { tg: true } : {}) });
/** a card from your graveyard: to your hand or onto the battlefield @param {string[]} types */
const GY = (types, extra = {}) => ({ k: 'gy65', since: 65, types, ...extra });
const REDRAW = (extra = {}) => ({ k: 'redraw65', since: 65, ...extra });
const TOKEN = (/** @type {any} */ n, /** @type {any} */ p, /** @type {any} */ t, /** @type {string} */ desc, /** @type {string[]} */ kw = [], extra = {}) => ({ k: 'token', n, p, t, desc, kw, ...extra });
const PW = (/** @type {any} */ fx, /** @type {number} */ i, /** @type {any[]} */ effects) => { if (fx.pw?.[i]) fx.pw[i] = { ...fx.pw[i], effects }; };
const AB = (/** @type {any} */ fx, /** @type {number} */ i, /** @type {any[]} */ effects) => { if (fx.abilities?.[i]) fx.abilities[i] = { ...fx.abilities[i], effects }; };
const DAMAGED = (/** @type {any[]} */ effects) => ({ ev: 'attachedDamage', effects });
const ATTACKS = (/** @type {any[]} */ effects) => ({ ev: 'attachedAttacks', effects });
const FIRST = (/** @type {any[]} */ effects, /** @type {any} */ cond = null) => [IF(C('firstAttack'), cond ? [IF(cond, effects)] : effects)];

// ---------- wordings many cards share
/** @type {[RegExp, (fx: any, m: RegExpMatchArray, t: string) => void][]} */
const WORDS = [
  // "each player discards their hand, then draws seven cards": the wheel already draws for everybody (Wheel of Fortune
  // and Reforge the Soul drew seven more for their caster)
  [/discards? (?:their|his or her|your) hand,? then draws? /, fx => eachList(fx, l => (l.some(e => e?.k === 'wheel') ? l.filter((e, i) => !(e?.k === 'draw' && l[i - 1]?.k === 'wheel' && e.n === l[i - 1].n)) : l))],
  // a search's mana value, power or toughness limit (Chord of Calling, Fierce Empath, Recruiter of the Guard)
  [/search your library for (?:a|an) [^.]*?cards? with (mana value|power|toughness) (?:equal to 1 plus the sacrificed [a-z]+'s mana value|(x|\d+)(?: or (less|greater))?)/, (fx, m, t) => {
    const stat = m[1] === 'mana value' ? 'mv' : m[1];
    const plus = /where x is (\d+) plus the sacrificed [a-z]+'s mana value/.exec(t);
    const v = m[2] == null ? 'sac+1' : m[2] !== 'x' ? +m[2] : plus ? 'sac+' + plus[1] : 'X';
    if (v === 'X' && /where x is/.test(t)) return;
    const fit = { stat, ...(m[3] === 'less' ? { max: v } : m[3] === 'greater' ? { min: v } : { is: v }) };
    eachEffect(fx, e => (e?.k === 'tutor' && !e.mv64 && !e.fit51 && !e.fit65 ? { ...e, fit65: fit } : null));
  }],
  // keywords listed after a comma or a power bonus: "gets +4/+4, has flying and first strike, and …"
  [/(?:equipped|enchanted) creature (?:gets|has) [^.\n"]*/g, (fx, m, t) => {
    if (!fx.attachBuff) return;
    /** @type {Set<string>} */ const kw = new Set(fx.attachBuff.kw || []);
    for (const [s] of t.matchAll(/(?:^|[.\n])[^.\n]*?(?:equipped|enchanted) creature (?:gets|has) [^.\n"]*/g)) {
      if (/as long as|if |during|whenever/.test(s)) continue;
      const has = s.match(/\bhas ([^"]*)/)?.[1];
      if (has) for (const w of has.split(/, and |, | and /)) if (SIMPLE.includes(w.trim())) kw.add(w.trim());
      const pr = s.match(/protection from ([^"]*)/)?.[1];
      if (pr && !/that's not in/.test(pr)) {
        const q = pr.split(/, and (?:from )?| and (?:from )?|, (?:from )?/).map(w => w.trim()).map(w => COLOR[w] || (/^(?:creature|instant|sorcerie|artifact|enchantment|planeswalker|land)s$/.test(w) ? w.replace('sorceries', 'sorcery').replace(/s$/, '') : w === 'everything' || w === 'multicolored' ? w : null)).filter(Boolean);
        if (q.length) fx.attachProt65 = { q, ...(/doesn't remove/.test(t) ? { keeps: true } : {}) };
      }
    }
    fx.attachBuff = { ...fx.attachBuff, kw: [...kw] };
  }],
  // a clone that may copy only your own permanents, or only an opponent's (Spark Double, Sakashima, Imposter Mech)
  [/you may have (?:~|this [a-z]+) enter[^.]* as a copy of (?:a|an|another) [^.,]*?(you control|an opponent controls)/, (fx, m) => { fx.clone65 = { ...fx.clone65, ...(m[1] === 'you control' ? { own: true } : { opp: true }) }; }],
  // "choose one that hasn't been chosen (this turn)": the modes used are remembered (Monument to Endurance)
  [/choose one that hasn't been chosen( this turn)?/, (fx, m) => eachEffect(fx, e => (e?.k === 'modal' ? { ...e, once65: m[1] ? 'turn' : 'stay' } : null))],
  // "when this creature enters or dies": the second half was lost (Stitcher's Supplier, Mogg War Marshal)
  [/when (?:~|this creature) enters or dies,/, fx => { if (fx.etb?.length && !fx.dies?.length) fx.dies = structuredClone(fx.etb); }],
  // "target creature that player controls", of the player just dealt damage (Mistblade Shinobi, Sigil of Sleep)
  [/deals? (?:combat )?damage to a player[^]*target [^.\n]*that player controls/, fx => eachEffect(fx, e => (['goad', 'bounce', 'remove', 'steal', 'tap'].includes(e?.k) ? { ...e, that65: true } : null))],
  // a land sacrificed as it enters, then the search and the life (Obscura Storefront): the search was done as it was played
  [/when (?:~|this land) enters, sacrifice it\. when you do, search/, fx => { fx.fetch = false; fx.etb = [{ k: 'sacSelf' }, ...fx.etb]; }],
  // an Aura that goads (the Impetus cycle)
  [/enchanted creature [^.\n]*?is goaded/, fx => { fx.goadAttached65 = true; }],
  // "… for each …": every amount that was read as one
  [/for each /, (fx, m, t) => forEach65(fx, t)],
  // "draw three cards, then put two cards from your hand on top of your library" (Brainstorm kept all three)
  [/draw (?:two|three|four|five) cards, then put (a|two|three) cards? from your hand on (top|the bottom) of your library/, (fx, m) => eachList(fx, l => l.flatMap(e => (e?.k === 'draw' ? [e, { k: 'putBack65', since: 65, n: NUM[m[1]], bottom: m[2] !== 'top' }] : [e])))],
  // amass (701.47): the counters go on the Army you have; a new one is made only without one, of the type named
  // (Orcish Bowmasters and Sauron made a new token every time, always an Orc)
  [/amass (?:([a-z]+?)s )?(?:\d+|x)\b/, (fx, m) => eachEffect(fx, e => (e?.k === 'token' && e.desc === 'orc army' ? { k: 'amass65', since: 65, n: e.p, type: m[1] || 'zombie' } : null))],
  // "proliferate twice"
  [/proliferate twice/, fx => eachList(fx, l => l.flatMap(e => (e?.k === 'proliferate' ? [e, { ...e }] : [e])))],
  // tokens that enter tapped, and those "tapped and attacking" (Hero of Bladehold, Leonin Warleader)
  [/creates? (?:[a-z]+|x|\d+) tapped (?!and attacking)[^.]*?creature tokens?/, fx => eachEffect(fx, e => (e?.k === 'token' ? { ...e, tapped65: true } : null))],
  [/creature tokens?[^.]*? (?:that's|that are) tapped and attacking/, (fx, m, t) => { if (!/for each opponent/.test(t)) eachEffect(fx, e => (e?.k === 'token' && !e.attacking ? { ...e, att65: true } : null)); }],
  [/tapped treasure tokens?/, fx => eachEffect(fx, e => (e?.k === 'treasure' ? { ...e, tapped: true } : null))],
  // "with changeling", "with decayed", "with defender" on a token
  [/creature tokens? with (changeling|decayed|defender)\b/, (fx, m) => eachEffect(fx, e => (['token', 'oppToken'].includes(e?.k) && !(e.kw || []).includes(m[1]) ? { ...e, kw: [...(e.kw || []), m[1]] } : null))],
  // a triggered ability for spells of a mana value (Y'shtola, Jin-Gitaxias, Sanctum of Ugin)
  [/whenever you cast an? ([\w ]*?)spell with mana value (\d+) or greater/, (fx, m, t) => { if (fx.onCast && !/mana value \d, \d/.test(t)) fx.onCast = { ...fx.onCast, mv65: { min: +m[2] } }; }],
];

// "… for each <what>" read as one: Brass's Bounty made one Treasure, Aetherflux Reservoir always gained 1. The amounts
// draw and treasure already count (effects.js each64) are extended to every kind of effect
/** What "for each <what>" counts, as a mana.js dynValue amount, or null @param {string} what @returns {any} */
function each65(what) {
  let m;
  const w = what.trim().replace(/this turn$/, 'this turn');
  if (/^\+1\/\+1 counter on (?:it|~|this [a-z]+)$/.test(w)) return { dyn: 'f65', id: 'counters' };
  if (/^spell you've cast this turn$/.test(w)) return { dyn: 'f65', id: 'spells' };
  if (/^creature that died this turn$/.test(w)) return { dyn: 'f65', id: 'died' };
  if (/^1 life your opponents have lost this turn$/.test(w)) return { dyn: 'f65', id: 'oppLost' };
  if (/^card in your hand$/.test(w)) return { dyn: 'hand' };
  if ((m = /^([a-z]+) card in your graveyard$/.exec(w))) return { dyn: 'f65', id: 'gy', what: m[1] };
  if ((m = /^(colorless|white|blue|black|red|green|artifact|legendary|attacking) creature you control$/.exec(w))) return m[1] === 'attacking' ? null : { dyn: 'f65', id: 'mine', whats: [m[1], 'creature'] };
  return each64(w);
}
// (the effects that can carry the amount, and the words that say which one it is)
const PER = /** @type {[RegExp, string[]][]} */ ([
  [/\bcreates? an? [^.]*treasure token/, ['treasure']], [/\bcreates? an? [^.]*(?:food|clue|blood|map) token/, ['artifactToken']],
  [/\bcreates? an? [^.]*creature token/, ['token']], [/\bgains? \d+ life\b/, ['gain']], [/\bloses? \d+ life\b/, ['drain', 'loseLife', 'loseThat', 'loseSelf', 'loseEach']],
  [/\bdeals? \d+ damage\b/, ['damage']], [/\bgets? -\d+\/-\d+ /, ['shrink', 'shrinkAll']], [/\bgets? \+\d+\/\+\d+ /, ['pump', 'teamPump', 'pumpSelf', 'pumpTrig']],
  [/\bput an? \+1\/\+1 counter/, ['counters']], [/\badd (?:\{|one mana)/, ['addMana']], [/\bmills? (?:a|one|two|three) cards?/, ['mill']],
]);
/** @param {any} fx @param {string} t */
function forEach65(fx, t) {
  for (const sen of t.split(/\n|\. |, then |; /)) {
    const s = sen.replace(/ until end of turn/g, ''), pre = /^(?:.*, )?for each ([^,.:"]+), (?:you )?([^"]+)$/.exec(s);
    // ("For each land you control, create a Treasure token" says it the other way round)
    const m = pre && !/ opponent| player/.test(pre[1]) ? ['', pre[2], pre[1]] : /^(.*?) for each ([^,.:"]+?)\.?$/.exec(s);
    if (!m) continue;
    const d = each65(m[2]);
    if (!d) continue;
    if (/enters with an? \+1\/\+1 counter on it$/.test(m[1]) && fx.entersCounters === 1) { fx.entersDyn65 = d; continue; }
    const kinds = PER.find(([re]) => re.test(m[1] + ' '))?.[1];
    if (!kinds) continue;
    // (the first effect of the kind with a plain number, once: a card's other effects keep theirs)
    let done = false;
    eachEffect(fx, e => {
      // (a token of the size the sentence names: Garruk's Beast is one, his Wurms are one for each land)
      const size = e?.k === 'token' ? /\b(\d+\/\d+)\b/.exec(m[1])?.[1] : null;
      if (size && size !== `${e.p}/${e.t}`) return null;
      if (done || !kinds.includes(e?.k) || e.until || e.per65 || e.nPer || e.nPer29 || e.nPer64 || e.xw || typeof (e.k === 'addMana' ? 1 : e.n ?? e.p) !== 'number') return null;
      done = true;
      return { ...e, per65: d };
    });
  }
}
/** The amounts of an effect with per65, counted as it resolves (resolve.js doEffect) @param {any} e @param {(d: any) => number} X */
export function per65(e, X) {
  const k = Math.max(0, X(e.per65)), r = { ...e, per65: undefined };
  if (e.k === 'addMana') r.syms = Array.from({ length: k }, () => e.syms).flat();
  else if (['shrink', 'shrinkAll', 'pump', 'teamPump', 'pumpSelf', 'pumpTrig'].includes(e.k)) { r.p = (e.p || 0) * k; r.t = (e.t || 0) * k; }
  else r.n = (e.n || 0) * k;
  return r;
}

// ---------- cards
/** @type {Record<string, (fx: any) => void>} */
export const CARDS65 = {
  // draws, discards and life for the right player
  'archon of cruelty': fx => { fx.etb = [SEQ('targetOpp', [['sac', 1, 'creature or planeswalker'], ['discard', 1], ['lose', 3]]), { k: 'draw', n: 1 }, { k: 'gain', n: 3 }]; fx.attack = structuredClone(fx.etb); },
  'dark deal': fx => { fx.spell = [REDRAW({ who: 'each', less: 1 })]; },
  'tolarian winds': fx => { fx.spell = [REDRAW()]; },
  'forgotten creation': fx => { fx.upkeep = [REDRAW({ may: true })]; },
  'daretti, scrap savant': fx => PW(fx, 0, [REDRAW({ max: 2 })]),
  'fable of the mirror-breaker': fx => { if (fx.saga?.[1]) fx.saga[1] = [REDRAW({ max: 2 })]; },
  'god-eternal bontu': fx => { fx.etb = [REDRAW({ sac: true })]; },
  'the meathook massacre': fx => { fx.onDeath = { who: 'any', effects: [IF(C('trigMine'), [SEQ('opps', [['lose', 1]])], [{ k: 'gain', n: 1 }])] }; },
  'parasitic impetus': fx => { fx.watch = [ATTACKS([SEQ('attachedCtl', [['lose', 2]]), { k: 'gain', n: 2 }])]; },
  'revenge of ravens': fx => { fx.watch = [{ ev: 'allyAttacks', who: 'opp', atMe: true, effects: [SEQ('trigCtl', [['lose', 1]]), { k: 'gain', n: 1 }] }]; },
  'ob nixilis, the fallen': fx => { fx.landfall = [SEQ('targetPlayer', [['lose', 3]]), { k: 'counters', n: 3, on: '~' }]; },
  'lifeblood hydra': fx => { fx.dies = [{ k: 'gain', n: { dyn: 'selfPower' } }, { k: 'draw', n: { dyn: 'selfPower' } }]; },
  'castle locthwain': fx => AB(fx, 0, [{ k: 'draw', n: 1 }, { k: 'loseSelf', n: { dyn: 'hand' } }]),
  'midnight reaper': fx => { fx.onDeath = { ...fx.onDeath, effects: [{ k: 'loseSelf', n: 1, dmg61: true }, { k: 'draw', n: 1 }] }; },
  'sire of stagnation': fx => { fx.watch = [{ ev: 'enter', what: 'land', ctl: 'opp', effects: [SEQ('trigCtl', [['exileTop', 2]]), { k: 'draw', n: 2 }] }]; },
  'riot control': fx => { fx.spell = fx.spell.map((/** @type {any} */ e) => (e.k === 'gain' ? { k: 'gain', n: { dyn: 'f65', id: 'oppCreatures' } } : e)); },
  'dwynen, gilt-leaf daen': fx => { fx.attack = [{ k: 'gain', n: { dyn: 'f65', id: 'attackingElves' } }]; },
  'descent into avernus': fx => { fx.upkeep = [fx.upkeep[0], { k: 'avernus65', since: 65 }, ...fx.upkeep.slice(1)]; },
  'sword of war and peace': fx => { fx.watch = [DAMAGED([{ k: 'swordHand65', since: 65 }, { k: 'gain', n: { dyn: 'hand' } }])]; },
  'altar of dementia': fx => { if (fx.sacOutlet) fx.sacOutlet = { ...fx.sacOutlet, effects: [SEQ('targetPlayer', [['mill', { dyn: 'sacPower' }]])] }; },
  'singularity rupture': fx => { fx.spell = [...fx.spell, { k: 'millHalf', who: 'each opponent' }]; },
  // "unless they …"
  'painful quandary': fx => { fx.onOppCast = { ...fx.onOppCast, effects: [UNLESS('that', { discard: 1 }, { lose: 5 })] }; },
  'court of ambition': fx => { fx.upkeep = [IF({ c: 'monarch' }, [UNLESS('opps', { discard: 2 }, { lose: 6 })], [UNLESS('opps', { discard: 1 }, { lose: 3 })])]; },
  'mogis, god of slaughter': fx => { fx.watch = [{ ev: 'upkeep', whose: 'opp', effects: [UNLESS('active', { sac: 'creature' }, { damage: 2 })] }]; },
  // conditions the reading had dropped (the effect happened every time)
  'ghirapur orrery': fx => { fx.watch = [{ ev: 'upkeep', whose: 'any', effects: [IF(C('activeNoHand'), [{ k: 'drawThat', n: 3 }])] }]; },
  'twilight prophet': fx => { fx.upkeep = [IF({ c: 'blessing' }, [{ k: 'prophet65', since: 65 }])]; },
  'keeper of the accord': fx => { fx.watch = fx.watch.map((/** @type {any} */ w, /** @type {number} */ i) => ({ ...w, effects: [IF(C('activeMore', { what: i ? 'land' : 'creature' }), w.effects)] })); },
  "archaeomancer's map": fx => { fx.watch = fx.watch.map((/** @type {any} */ w) => ({ ...w, effects: [IF(C('trigMore', { what: 'land' }), w.effects)] })); },
  'essence flux': fx => { fx.spell = [{ k: 'blink65', since: 65, tg: true, subs: ['spirit'], then: 'counter' }]; },
  'splash portal': fx => { fx.spell = [{ k: 'blink65', since: 65, tg: true, subs: ['bird', 'frog', 'otter', 'rat'], then: 'draw' }]; },
  'earthbender ascension': fx => { const [a, ...rest] = fx.landfall; fx.landfall = [a, IF({ c: '?', text: 'it has four or more quest counters on it', r25: { c: 'named', n: 4, kind: 'quest' } }, rest)]; },
  'kuja, genome sorcerer': fx => { fx.endstep = fx.endstep.filter((/** @type {any} */ e) => !e.until).map((/** @type {any} */ e) => (e.k === 'transform' ? IF({ c: 'control', n: 4, what: 'wizard' }, [e]) : e.k === 'token' ? { ...e, tapped65: true } : e)); },
  'aurelia, the warleader': fx => { fx.attack = FIRST([{ k: 'extraCombat', untap: true }]); },
  'godo, bandit warlord': fx => { fx.attack = FIRST([{ k: 'untap65', since: 65, what: 'samurai', self: true }, { k: 'extraCombat' }]); },
  'fear of missing out': fx => { fx.attack = FIRST([...fx.attack], C('gyTypes', { n: 4 })); },
  'scourge of the throne': fx => { fx.attack = FIRST([{ k: 'untap65', since: 65, what: 'attacking' }, { k: 'extraCombat' }], C('defMostLife')); },
  'genji glove': fx => { fx.watch = [ATTACKS([IF(C('firstCombat'), [{ k: 'untapAttached' }, { k: 'extraCombat' }])])]; },
  'hellkite charger': fx => { fx.attack = fx.attack.map((/** @type {any} */ e) => (e.k === 'payFor' ? { ...e, effects: [{ k: 'untap65', since: 65, what: 'attacking' }, ...e.effects] } : e)); },
  'port razer': fx => { fx.combatDamage = [{ k: 'untapAll', what: 'creatures' }, ...fx.combatDamage]; },
  'bloodthirster': fx => { fx.combatDamage = [{ k: 'untap65', since: 65, what: 'none', self: true }, ...fx.combatDamage]; },
  'ingenious prodigy': fx => { fx.upkeep = [{ k: 'prodigy65', since: 65 }]; },
  "white sun's twilight": fx => { fx.spell = [{ k: 'gain', n: 'X' }, TOKEN('X', 1, 1, 'colorless phyrexian mite artifact', ['toxic 1'], { text26: "this creature can't block." }), IF({ c: 'x', n: 5 }, [{ k: 'wipe65', since: 65, id: 'notTokens' }])]; },
  // spells of a mana value
  "kozilek's unsealing": fx => { fx.onCast27 = [{ ...fx.onCast27[0], mv65: { min: 4, max: 6 } }]; fx.onCast = { ...fx.onCast, mv65: { min: 7 } }; },
  'up the beanstalk': fx => { fx.onCast = { what: 'any', mv65: { min: 5 }, effects: [{ k: 'draw', n: 1 }] }; },
  'pollywog prodigy': fx => { fx.watch = fx.watch.map((/** @type {any} */ w) => (w.ev === 'anyCast' ? { ...w, mv65: { underPower: true } } : w)); },
  'sanctum of ugin': fx => { fx.onCast = { ...fx.onCast, mv65: { min: 7 }, effects: [{ k: 'sanctum65', since: 65 }] }; },
  'protean hulk': fx => { fx.dies = [{ k: 'hulk65', since: 65, total: 6 }]; },
  // wipes that took too much
  'force of despair': fx => { fx.spell = [{ k: 'wipe65', since: 65, id: 'new' }]; },
  'zombie apocalypse': fx => { fx.spell = [...fx.spell, { k: 'wipe65', since: 65, id: 'human' }]; },
  'split up': fx => { fx.modes = { n: 1, modes: [[{ k: 'wipe65', since: 65, id: 'tapped' }], [{ k: 'wipe65', since: 65, id: 'untapped' }]] }; },
  'perplexing test': fx => { fx.modes = { n: 1, modes: [[{ k: 'wipe65', since: 65, id: 'token', bounce: true }], [{ k: 'wipe65', since: 65, id: 'nontoken', bounce: true }]] }; },
  // cards put back from the graveyard
  'takenuma, abandoned mire': fx => { fx.channel = { ...fx.channel, effects: [...fx.channel.effects, GY(['creature', 'planeswalker'])] }; },
  'grapple with the past': fx => { fx.spell = [...fx.spell, GY(['creature', 'land'])]; },
  'tyvar, jubilant brawler': fx => PW(fx, 1, [...fx.pw[1].effects, GY(['creature'], { bf: true, mv: 2 })]),
  'overlord of the balemurk': fx => { for (const k of ['etb', 'attack']) fx[k] = [...fx[k], GY(['creature', 'planeswalker'], { notSub: 'avatar' })]; },
  'blossoming tortoise': fx => { for (const k of ['etb', 'attack']) fx[k] = [...fx[k], GY(['land'], { bf: true, tapped: true })]; },
  // attacking tokens for each opponent
  'adeline, resplendent cathar': fx => { fx.watch = [{ ev: 'youAttack', effects: [{ k: 'tokenEach65', since: 65, p: 1, t: 1, desc: 'white human' }] }]; },
  'ainok strike leader': fx => { fx.watch = [{ ev: 'youAttack', effects: [IF(C('selfOrCmdAttacks'), [{ k: 'tokenEach65', since: 65, p: 1, t: 1, desc: 'red goblin' }])] }]; },
  // abilities an Aura or Equipment gives in quotes
  'the reaver cleaver': fx => { fx.watch = [...fx.watch, DAMAGED([{ k: 'treasure', n: { dyn: 'trigN' } }])]; },
  'sticky fingers': fx => { fx.watch = [...fx.watch, DAMAGED([{ k: 'treasure', n: 1 }])]; },
  'diamond pick-axe': fx => { fx.watch = [...fx.watch, ATTACKS([{ k: 'treasure', n: 1 }])]; },
  'bear umbra': fx => { fx.watch = [...fx.watch, ATTACKS([{ k: 'untapAll', what: 'lands' }])]; },
  'snake umbra': fx => { fx.watch = [...fx.watch, { ...DAMAGED([{ k: 'draw', n: 1 }]), anyDamage: true }]; },
  // keywords and protection
  "akroma's will": fx => { fx.modes = { ...fx.modes, modes: [[{ k: 'teamPump', p: 0, t: 0, kw: ['flying', 'vigilance', 'double strike'] }], [{ k: 'teamPump', p: 0, t: 0, kw: ['lifelink', 'indestructible'] }, { k: 'teamProt65', since: 65, q: ['W', 'U', 'B', 'R', 'G'] }]] }; },
  "akroma's memorial": fx => { fx.anthemProt65 = { q: ['B', 'R'] }; },
  "commander's plate": fx => { fx.attachProt65 = { notIdentity: true }; },
  'feline sovereign': fx => { fx.anthemProt65 = { q: ['sub:dog'], other: true, tribe: 'cat' }; },
  'darksteel mutation': fx => { fx.attachBuff = { p: 0, t: 0, kw: ['indestructible'] }; },
  'rising of the day': fx => { fx.anthems65 = [{ p: 0, t: 0, kw: ['haste'] }]; },
  'flowering of the white tree': fx => { fx.anthems65 = [{ what: 'legendary', p: 2, t: 1, kw: [] }]; fx.wardGrant = { what: 'legendary creature', n: 1, life: 0 }; },
  "saryth, the viper's fang": fx => { fx.anthems65 = [{ other: true, tribe: 'tapped', p: 0, t: 0, kw: ['deathtouch'] }]; AB(fx, 0, [{ k: 'untapOther65', since: 65, tg: true }]); },
  'jetmir, nexus of revels': fx => { fx.anthems65 = [3, 6].map(n => ({ p: 1, t: 0, kw: [n === 3 ? 'vigilance' : 'trample'], cond: { c: 'control', n, what: 'creature' } })); },
  'voice of the blessed': fx => { fx.condBuffs65 = [{ cond: { c: '?', text: '~ has four or more +1/+1 counters on it', r: { c: 'selfCounters', min: 4 } }, p: 0, t: 0, kw: ['flying', 'vigilance'] }]; },
  'sting, the glinting dagger': fx => { fx.attachBuff = { p: 1, t: 1, kw: ['haste'] }; fx.sting65 = ['goblin', 'orc']; },
  "elspeth, sun's champion": fx => PW(fx, 2, [{ k: 'emblem65', since: 65, id: 'elspeth' }]),
  // planeswalker abilities and modes that did nothing
  'ajani, strength of the pride': fx => {
    PW(fx, 0, [{ k: 'gain', n: { dyn: 'f65', id: 'creaturesAndPw' } }]);
    PW(fx, 1, [TOKEN(1, 2, 2, 'white cat soldier', [], { name25: "ajani's pridemate", text26: 'whenever you gain life, put a +1/+1 counter on ~.' })]);
    PW(fx, 2, [{ k: 'ajani65', since: 65 }]);
  },
  'ugin, the spirit dragon': fx => { PW(fx, 1, [{ k: 'wipe65', since: 65, id: 'colored', mode: 'exile' }]); PW(fx, 2, [{ k: 'gain', n: 7 }, { k: 'draw', n: 7 }, { k: 'fromHand', what: 'permanent', n: 7 }]); },
  'teferi, time raveler': fx => PW(fx, 1, [{ k: 'bounce65', since: 65, tg: true, upTo: 1 }, { k: 'draw', n: 1 }]),
  'oko, thief of crowns': fx => { PW(fx, 1, [{ k: 'elk65', since: 65, tg: true }]); PW(fx, 2, [{ k: 'okoSwap65', since: 65, tg: true }]); },
  'liliana, dreadhorde general': fx => PW(fx, 2, [{ k: 'keepOneEach65', since: 65 }]),
  "heliod's intervention": fx => { fx.modes = { n: 1, modes: [[{ k: 'destroyX65', since: 65 }], [SEQ('targetPlayer', [['gain', { dyn: 'twiceX' }]])]] }; },
  'will of the mardu': fx => { fx.modes = { ...fx.modes, modes: [[{ k: 'warriors65', since: 65, tg: true }], [{ k: 'damage', n: { dyn: 'countWhere', what: 'creature', where: 'you' }, to: 'target creature' }]] }; },
  // ---- the second batch
  'halana and alena, partners': fx => { fx.watch = [{ ev: 'begCombat', whose: 'you', effects: [{ k: 'mate65', since: 65, tg: true, n: 'power', kw: ['haste'] }] }]; },
  'drakuseth, maw of flames': fx => { fx.attack = [fx.attack[0], { k: 'damage', n: 3, to: 'any target', upTo: 1 }, { k: 'damage', n: 3, to: 'any target', upTo: 1, more: true }]; },
  'rosie cotton of south lane': fx => { fx.watch = fx.watch.map((/** @type {any} */ w) => ({ ...w, effects: [{ k: 'mate65', since: 65, tg: true, n: 1, kw: [] }] })); },
  'battle angels of tyr': fx => { fx.combatDamage = fx.combatDamage.map((/** @type {any} */ e, /** @type {number} */ i) => IF(C('trigMost', { what: ['hand', 'lands', 'life'][i] }), [e])); },
  'firemane commando': fx => { fx.watch = [{ ev: 'youAttack', min: 2, effects: [{ k: 'draw', n: 1 }] }, { ev: 'youAttack', who: 'opp', min: 2, effects: [IF(C('notAtMe'), [SEQ('active', [['draw', 1]])])] }]; },
  'haliya, guided by light': fx => { fx.endstep = [IF({ c: 'gainedN', n: 3 }, [{ k: 'draw', n: 1 }])]; },
  'den of the bugbear': fx => AB(fx, 0, [{ k: 'animate', p: 3, t: 2, kw: [] }, { k: 'giveAttack65', since: 65, effects: [TOKEN(1, 1, 1, 'red goblin', [], { att65: true })] }]),
  'raging ravine': fx => AB(fx, 0, [{ k: 'animate', p: 3, t: 3, kw: [] }, { k: 'giveAttack65', since: 65, effects: [{ k: 'counters', n: 1, on: '~' }] }]),
  'talion, the kindly lord': fx => { fx.etb = [{ k: 'choose65', since: 65, opts: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], ai: '2', ask: 'choose a number' }]; fx.watch = fx.watch.map((/** @type {any} */ w) => ({ ...w, effects: [IF(C('talion'), w.effects)] })); },
  'frostcliff siege': fx => { fx.etb = [{ k: 'choose65', since: 65, opts: ['Jeskai', 'Temur'], ai: 'Jeskai', ask: 'choose Jeskai or Temur' }]; fx.anthems65 = [{ p: 1, t: 0, kw: ['trample', 'haste'], cond: C('chose', { v: 'Temur' }) }]; fx.watch = [{ ev: 'allyCombat', once: true, effects: [IF(C('chose', { v: 'Jeskai' }), [{ k: 'draw', n: 1 }])] }]; },
  'contagion engine': fx => { fx.etb = [{ k: 'minusAll65', since: 65, tg: true }]; },
  'replicating ring': fx => { fx.upkeep = [{ k: 'namedCounter', kind: 'night' }, IF({ c: '?', text: 'it has eight or more night counters on it', r25: { c: 'named', n: 8, kind: 'night' } }, [{ k: 'rings65', since: 65 }])]; },
  'narset, parter of veils': fx => PW(fx, 0, [{ k: 'look65', since: 65, n: 4, take: 1, where: 'spell' }]),
  'genesis wave': fx => { fx.spell = [{ k: 'look65', since: 65, n: 'X', take: 99, where: 'permanentX', bf: true, rest: 'graveyard' }]; },
  'ramos, dragon engine': fx => { fx.onCast = { ...fx.onCast, effects: [{ k: 'ramos65', since: 65 }] }; },
  'brago, king eternal': fx => { fx.combatDamage = [{ k: 'brago65', since: 65 }]; },
  'crowded crypt': fx => AB(fx, 0, [{ ...fx.abilities[0].effects[0], n: { dyn: 'f65', id: 'named', kind: 'corpse' } }]),
  'molten duplication': fx => { fx.spell = [{ ...fx.spell[0], rid65: { types: ['Artifact'] } }]; },
  'feldon of the third path': fx => AB(fx, 0, [{ k: 'feldon65', since: 65 }]),
  "irenicus's vile duplication": fx => { fx.spell = [{ ...fx.spell[0], notLegend: true, rid65: { kw: ['flying'] } }]; },
  'the jolly balloon man': fx => AB(fx, 0, [{ ...fx.abilities[0].effects[0], haste: true, rid65: { kw: ['flying'], pt: '1', color: 'R', sub: 'Balloon' } }]),
  'anim pakal, thousandth moon': fx => { fx.watch = fx.watch.map((/** @type {any} */ w) => ({ ...w, effects: [IF(C('attacksNot', { what: 'gnome' }), w.effects)] })); },
  "black mage's rod": fx => { fx.watch = [{ ev: 'anyCast', what: 'noncreature', who: 'you', effects: [IF(C('attached'), [{ k: 'damage', n: 1, to: 'each opponent' }])] }]; },
  'summon: bahamut': fx => { fx.saga[3] = [{ k: 'damage', n: { dyn: 'f65', id: 'otherMv' }, to: 'each opponent' }]; },
  'summon: titan': fx => { fx.saga[2] = [{ k: 'pump', p: { dyn: 'count', what: 'land' }, t: { dyn: 'count', what: 'land' }, kw: ['trample'], tg: true, tr: { ctl: 'you', other: true } }]; },
  'summon: primal odin': fx => { fx.saga[1] = [{ k: 'choose65', since: 65, opts: ['Zantetsuken'], ai: 'Zantetsuken' }]; fx.combatDamage = [IF(C('chose', { v: 'Zantetsuken' }), [{ k: 'odin65', since: 65 }])]; },
  "vraska, betrayal's sting": fx => { PW(fx, 1, [{ k: 'treasure65', since: 65, tg: true }]); PW(fx, 2, [{ k: 'poison65', since: 65, tg: true, to: 9 }]); },
  'tezzeret the seeker': fx => PW(fx, 2, [{ k: 'tezz65', since: 65 }]),
  'liliana of the dark realms': fx => PW(fx, 1, [{ k: 'swampShift65', since: 65, tg: true }]),
  'vein ripper': fx => { fx.ward = 0; fx.wardSac65 = 'creature'; },
  'sauron, the dark lord': fx => { fx.ward = 0; fx.wardSac65 = 'legendary artifact or legendary creature'; },
  // clones that change what they copy
  'mockingbird': fx => { fx.clone65 = { spent: true, kw: ['flying'], sub: 'Bird' }; },
  'phyrexian metamorph': fx => { fx.clone = 'artifact or creature'; fx.clone65 = { types: ['Artifact'] }; },
  'spark double': fx => { fx.clone65 = { ...fx.clone65, own: true, pw: true, notLegend: true, counter: 1 }; },
  'auton soldier': fx => { fx.clone65 = { types: ['Artifact'], notLegend: true, kw: ['myriad'] }; },
  // ---- the third batch: what the unbiased sample found
  'grand arbiter augustin iv': fx => { fx.costReduces65 = [{ what: 'white', n: 1 }, { what: 'blue', n: 1 }]; },
  'daxos, blessed by the sun': fx => { fx.onDeath = { who: 'yours', other: true, what: 'creature', effects: [{ k: 'gain', n: 1 }] }; },
  'syr konrad, the grim': fx => { const hit = [{ k: 'damage', n: 1, to: 'each opponent' }]; fx.watch = [{ ev: 'toGy', who: 'any', what: 'creature', notBf65: true, effects: hit }, { ev: 'gyLeave', what: 'creature', effects: hit }]; },
  'grasp of fate': fx => { fx.etb = [{ k: 'perOpp65', since: 65, effect: { k: 'remove', mode: 'exile', what: 'nonland permanent', untilLeaves: true, tg: true } }]; },
  "windgrace's judgment": fx => { fx.spell = [{ k: 'perOpp65', since: 65, effect: { k: 'remove', mode: 'destroy', what: 'nonland permanent', tg: true } }]; },
  'guardian augmenter': fx => { fx.anthem = { ...fx.anthem, p: 2, t: 2 }; },
  'ratadrabik of urborg': fx => { fx.onDeath = { ...fx.onDeath, effects: [{ ...fx.onDeath.effects[0], notLegend: true, rid65: { pt: '2', color: 'B', sub: 'Zombie' } }] }; },
  'the scarab god': fx => AB(fx, 0, [{ k: 'scarab65', since: 65 }]),
  'adagia, windswept bastion': fx => AB(fx, 1, [{ ...fx.abilities[1].effects[0], rid65: { types: ['Legendary'] } }]),
  'alela, cunning conqueror': fx => { fx.onCast = { ...fx.onCast, turnOnce9: true, effects: [IF(C('notMyTurn'), fx.onCast.effects)] }; },
  'flare of fortitude': fx => { fx.spell = [{ k: 'lifeStill65', since: 65 }, ...fx.spell]; },
  'valakut awakening': fx => { fx.spell = [{ k: 'redraw65', since: 65, bottom: true }]; },
  'ultima, origin of oblivion': fx => { fx.attack = [{ k: 'blight65', since: 65, tg: true }]; },
  'fabled passage': fx => AB(fx, 0, [...fx.abilities[0].effects, { k: 'untapNew65', since: 65, lands: 4 }]),
  'krosan verge': fx => AB(fx, 0, [...fx.abilities[0].effects, { ...fx.abilities[0].effects[0], subs: ['plains'] }]),
  'field of ruin': fx => AB(fx, 0, [...fx.abilities[0].effects, { k: 'eachBasic65', since: 65 }]),
  'supernatural stamina': fx => { fx.spell = [{ k: 'stamina65', since: 65, tg: true }]; },
  'malakir rebirth': fx => { fx.spell = [fx.spell[0], { k: 'grantDies26', tapped: true, since: 26, tg: true }]; },
  'shared animosity': fx => { fx.watch = [{ ...fx.watch[0], effects: [{ k: 'animosity65', since: 65 }] }]; },
  'coalition relic': fx => { fx.watch = [{ ...fx.watch[0], effects: [{ k: 'relic65', since: 65 }] }]; },
  'rhys the redeemed': fx => AB(fx, 1, [{ k: 'copyTokens65', since: 65 }]),
  'ocelot pride': fx => { fx.endstep = [IF({ c: 'gainedLife' }, [TOKEN(1, 1, 1, 'white cat'), IF({ c: 'blessing' }, [{ k: 'copyTokens65', since: 65, any: true, fresh: true }])])]; },
  'renewed solidarity': fx => { fx.endstep = [{ k: 'copyTokens65', since: 65, any: true, fresh: true, chosen: true }]; },
  'master of ceremonies': fx => { fx.upkeep = [{ k: 'ceremonies65', since: 65 }]; },
  'the battle of bywater': fx => eachEffect(fx, e => (e?.k === 'artifactToken' ? { ...e, per65: { dyn: 'count', what: 'creature' } } : null)),
  'eldritch evolution': fx => eachEffect(fx, e => (e?.k === 'tutor' ? { ...e, bf: true } : null)),
  'echo of eons': fx => { fx.spell = [{ k: 'timetwist65', since: 65, n: 7 }]; },
  'silundi vision': fx => { fx.spell = [{ ...fx.spell[0], types: ['instant', 'sorcery'] }]; },
  "heroes' podium": fx => eachEffect(fx, e => (e?.k === 'dig' ? { k: 'look65', since: 65, n: e.n, take: 1, where: 'legend' } : null)),
  'adaptive omnitool': fx => eachEffect(fx, e => (e?.k === 'dig' ? { ...e, types: ['artifact'] } : null)),
  'ravenous squirrel': fx => { fx.watch = [{ ...fx.watch[0], any65: ['artifact', 'creature'] }]; },
  'loran of the third path': fx => AB(fx, 0, [{ k: 'draw', n: 1 }, SEQ('targetOpp', [['draw', 1]])]),
  'rakdos, patron of chaos': fx => { fx.endstep = [{ k: 'rakdos65', since: 65, tg: true }]; },
  'well of lost dreams': fx => { fx.watch = [{ ...fx.watch[0], effects: [{ k: 'well65', since: 65 }] }]; },
  'arbor elf': fx => AB(fx, 0, [{ k: 'untapT65', since: 65, tg: true, what: 'forest' }]),
  'wirewood lodge': fx => AB(fx, 0, [{ k: 'untapT65', since: 65, tg: true, what: 'elf' }]),
  "minamo, school at water's edge": fx => AB(fx, 0, [{ k: 'untapT65', since: 65, tg: true, what: 'legendary' }]),
  "patriar's seal": fx => AB(fx, 0, [{ k: 'untapT65', since: 65, tg: true, what: 'legendary creature', own: true }]),
  "witch's clinic": fx => AB(fx, 0, [{ k: 'clinic65', since: 65, tg: true }]),
  'dragonfire blade': fx => { fx.equip = '{4}'; },
  'mangara, the diplomat': fx => { fx.watch = [{ ...fx.watch[0], atMe65: 2 }]; },
  'hermes, overseer of elpis': fx => { fx.watch = [{ ...fx.watch[0], what: 'bird' }]; },
  'aurelia, the law above': fx => { fx.watch = [fx.watch[0], { ...fx.watch[1], effects: [{ k: 'damage', n: 3, to: 'each opponent' }, ...fx.watch[1].effects] }]; },
  'geode rager': fx => { fx.landfall = [{ k: 'goadPlayer65', since: 65, tg: true }]; },
  'ghostly flicker': fx => { fx.spell = [{ k: 'flicker65', since: 65, tg: true }, { k: 'flicker65', since: 65, tg: true, second: true }]; },
  'sword of wealth and power': fx => { fx.watch = [{ ...fx.watch[0], effects: [{ k: 'treasure', n: 1 }, { k: 'nextCopy61', since: 61 }] }]; },
  'fatal push': fx => { const r = fx.spell[0]; fx.spell = [{ k: 'if', cond: { c: 'revolt' }, effects: [{ ...r, maxMv65: 4 }], instead: true, else: [{ ...r, maxMv65: 2 }] }]; fx.unread = (fx.unread || []).filter((/** @type {string} */ l) => !/revolt/i.test(l)); },
  'shamanic revelation': fx => { fx.spell = [fx.spell[0], { ...fx.spell[1], per65: { dyn: 'f65', id: 'mine', whats: ['creature'], pow: 4 } }]; },
  'edgar markov': fx => { fx.onCast = { ...fx.onCast, what: 'vampire', eminence65: true }; },
  'cosmogrand zenith': fx => { fx.onCast = { ...fx.onCast, what: 'any', nth65: 2 }; },
  'traveling chocobo': fx => { fx.trigTwice = { ...fx.trigTwice, what: 'land or bird' }; },
  'weapons manufacturing': fx => { fx.watch = [{ ev: 'enter', what: 'artifact', nontoken: true, ctl: 'you', effects: [{ k: 'munitions65', since: 65 }] }]; },
};

/** Does a game at rules 65 read this card differently? The corrected copy, or the card itself @param {any} card */
/** (rules 67) does this card have an entry of its own here? @param {string} name */
export const has65 = name => Object.prototype.hasOwnProperty.call(CARDS65, name);
export function refine65(card) {
  const own = CARDS65[String(card?.frontName || card?.name || '').toLowerCase()];
  const t = card?.text ? clean(card) : '';
  const words = card?.isToken || !t ? [] : WORDS.filter(([re]) => { re.lastIndex = 0; return re.test(t); });
  if (!own && !words.length) return card;
  /** @type {any} */ const fx = structuredClone(card.fx);
  for (const [re, f] of words) { re.lastIndex = 0; const m = t.match(re); if (m) f(fx, m, t); }
  if (own) own(fx);
  /** @type {any} */ const v = Object.create(Object.getPrototypeOf(card));
  for (const k of Reflect.ownKeys(card)) Object.defineProperty(v, k, /** @type {PropertyDescriptor} */ (Object.getOwnPropertyDescriptor(card, k)));
  Object.defineProperty(v, 'fx', { value: fx, enumerable: true, writable: true, configurable: true });
  return v;
}

// ---------- questions the engine asks (all only in games at rules 65 and later, as only their readings have the fields)
/** A spell's mana value against a trigger's words (engine.js onCast, triggers.js anyCast) @param {any} g @param {any} w @param {any} o @param {any} s */
export function mvFits65(g, w, o, s) {
  const mv = (o.card.cmc || 0) + (/\{x\}/i.test(o.card.manaCost || '') ? o.castX || 0 : 0);
  if (w.underPower) return mv < g.power(s);
  return (w.min == null || mv >= w.min) && (w.max == null || mv <= w.max);
}
/** A search's limit worked out as it resolves (resolve.js tutor) @param {any} p @param {any} e @param {(n: any) => number} X */
export function tutorLimit65(p, e, X) {
  const v = (/** @type {any} */ n) => (n == null ? null : /^sac/.test(n) ? (e.sacMv ?? p.lastSacMv ?? -99) + +String(n).slice(4) : X(n));
  return { stat: e.fit65.stat, min: v(e.fit65.min), max: v(e.fit65.max), is: v(e.fit65.is) };
}
/** @param {any} g @param {any} l @param {any} o */
export function tutorFits65(g, l, o) {
  const v = l.stat === 'mv' ? o.card.cmc || 0 : l.stat === 'power' ? g.basePower(o.card) : g.baseToughness(o.card);
  return (l.min == null || v >= l.min) && (l.max == null || v <= l.max) && (l.is == null || v === l.is);
}
/** Protection given by Auras, Equipment and "creatures you control have protection from …" (engine.js protQualities)
 * @param {any} g @param {any} o @param {any} [src] the source asked about (an Aura that says it isn't removed) */
export function protGiven65(g, o, src) {
  if (o.zone !== 'battlefield') return [];
  /** @type {string[]} */ const out = [];
  for (const a of g.attachments(o)) {
    const pr = a.fx.attachProt65;
    if (!pr || (pr.keeps && src === a)) continue;
    if (pr.notIdentity) {
      const q = g.players[a.controller];
      const id = new Set([...(q.commanders || []), ...q.command.filter((/** @type {any} */ x) => x.isCommander).map((/** @type {any} */ x) => x.card)].flatMap((/** @type {any} */ c) => c.colorIdentity || []));
      if (id.size || (q.commanders || []).length) out.push(...'WUBRG'.split('').filter(c => !id.has(c)));
    } else out.push(...pr.q);
  }
  if (o.fx.type.creature) for (const s of g.players[o.controller].battlefield) {
    const pr = s.fx.anthemProt65;
    if (pr && !(pr.other && s === o) && (!pr.tribe || g.isA(o, pr.tribe)) && !g.abilitiesOff(s)) out.push(...pr.q);
  }
  return out;
}
/** Sting: first strike while blocking or blocked by a Goblin or Orc @param {any} g @param {any} o */
export function sting65(g, o) {
  return g.attachments(o).some((/** @type {any} */ a) => a.fx.sting65 && [...(o.blockedBy || []), ...(o.blocking != null ? [g.objects.get(o.blocking)] : [])].some(x => x && a.fx.sting65.some((/** @type {string} */ t) => g.isA(x, t))));
}
/** @param {any} g @param {any} p @param {any} src @param {any} c @param {any} ctx */
export function cond65(g, p, src, c, ctx) {
  const act = g.players[g.active], trig = ctx.trig || {};
  const count = (/** @type {any} */ q, /** @type {string} */ w) => q.battlefield.filter((/** @type {any} */ o) => g.isA(o, w)).length;
  switch (c.id) {
    case 'activeNoHand': return !act.hand.length;
    case 'activeMore': return act !== p && count(act, c.what) > count(p, c.what);
    case 'trigMore': { const q = trig.o ? g.players[trig.o.controller] : null; return !!q && q !== p && count(q, c.what) > count(p, c.what); }
    // (a creature that died: whose it was as it left)
    case 'trigMine': return trig.p === p.idx;
    case 'trigMost': {
      const q = g.players[trig.target ?? -1], n = (/** @type {any} */ x) => (c.what === 'hand' ? x.hand.length : c.what === 'life' ? x.life : count(x, 'land'));
      return !!q && g.alive().every((/** @type {any} */ x) => x === q || n(q) > n(x));
    }
    case 'notMyTurn': return g.active !== p.idx;
    case 'notAtMe': return !act.battlefield.some((/** @type {any} */ o) => o.attacking === p.idx);
    case 'attacksNot': return p.battlefield.some((/** @type {any} */ o) => o.attacking != null && !g.isA(o, c.what));
    case 'attached': return !!src.attachedTo;
    case 'chose': return src.chose65 === c.v;
    // (the spell's mana value, power or toughness; Talion's chosen number)
    case 'talion': { const x = trig.o, n = +(src.chose65 || 0); return !!x && !!n && [x.card.cmc || 0, ...(x.fx.type.creature ? [g.basePower(x.card), g.baseToughness(x.card)] : [])].includes(n); }
    // (the first time this creature is declared as an attacker this turn: counted by combat.js)
    case 'firstAttack': return (src.attacks65?.turn === g.turn ? src.attacks65.n : 1) === 1;
    case 'firstCombat': return (g.combats65?.turn === g.turn ? g.combats65.n : 1) === 1;
    case 'gyTypes': return ['artifact', 'battle', 'creature', 'enchantment', 'instant', 'land', 'planeswalker', 'sorcery'].filter(t => p.graveyard.some((/** @type {any} */ o) => o.fx.type[t])).length >= c.n;
    case 'defMostLife': { const q = g.players[src.attacking ?? -1]; return !!q && g.alive().every((/** @type {any} */ x) => x.life <= q.life); }
    case 'selfOrCmdAttacks': return src.attacking != null || p.battlefield.some((/** @type {any} */ o) => o.isCommander && o.owner === p.idx && o.attacking != null);
    default: return false;
  }
}
/** Amounts { dyn: 'f65', id } (mana.js dynValue) @param {any} g @param {any} p @param {any} d */
export function dyn65(g, p, d, src) {
  const n = (/** @type {any} */ q, /** @type {(o: any) => boolean} */ f) => q.battlefield.filter(f).length;
  if (d.id === 'oppCreatures') return g.opponents(p).reduce((/** @type {number} */ s, /** @type {any} */ q) => s + n(q, o => !!o.fx.type.creature), 0);
  if (d.id === 'creaturesAndPw') return n(p, o => !!o.fx.type.creature) + n(p, o => !!o.fx.type.planeswalker);
  if (d.id === 'named') return src?.named?.[d.kind] || 0;
  if (d.id === 'counters') return Math.max(0, src?.zone === 'battlefield' ? src.counters : src?.lki?.counters ?? src?.lastCounters ?? 0);
  if (d.id === 'spells') return g.castThisTurn(p).length;
  if (d.id === 'died') return g.died65?.turn === g.turn ? g.died65.n : 0;
  if (d.id === 'oppLost') return g.opponents(p).reduce((/** @type {number} */ s, /** @type {any} */ q) => s + (q.lostLifeTurn === g.turn ? q.lostAmt || 0 : 0), 0);
  if (d.id === 'gy') return p.graveyard.filter((/** @type {any} */ o) => d.what === 'permanent' ? o.fx.type.permanent : o.fx.type[d.what] || o.fx.subtypes.includes(d.what)).length;
  if (d.id === 'mine') return n(p, o => (d.pow == null || g.power(o) >= d.pow) && d.whats.every((/** @type {string} */ w) => g.isA(o, w) || (w === 'colorless' && !g.colorsOf(o).length) || (COLOR[w] && g.colorsOf(o).includes(COLOR[w]))));
  if (d.id === 'otherMv') return p.battlefield.reduce((/** @type {number} */ s, /** @type {any} */ o) => s + (o === src ? 0 : o.card.cmc || 0), 0);
  if (d.id === 'attackingElves') return n(p, o => o.attacking != null && g.isA(o, 'elf'));
  return 0;
}
/** The player an attacking token attacks: the one its maker attacks, else the attacked opponent with the least life
 * @param {any} g @param {any} p @param {any} src */
export function attackedBy65(g, p, src) {
  if (g.phase !== 'combat' || g.active !== p.idx) return null;
  if (src.attacking != null) return src.attacking;
  const at = p.battlefield.filter((/** @type {any} */ o) => o.attacking != null).map((/** @type {any} */ o) => g.players[o.attacking]).filter((/** @type {any} */ q) => q && !q.lost);
  return at.sort((/** @type {any} */ a, /** @type {any} */ b) => a.life - b.life || a.idx - b.idx)[0]?.idx ?? null;
}
/** The colors in a token's words ("green and white citizen") @param {string} desc */
export const tokenColors65 = desc => Object.entries(COLOR).filter(([w]) => new RegExp(`\\b${w}\\b`).test(desc || '')).map(([, c]) => c);

/** What a clone or a token copy is "except": a copy of the card with the changes, so the copied card is never touched
 * @param {any} o @param {any} r { types, sub, kw, pt, color, notLegend } */
export function except65(o, r) {
  const c = { ...o.card };
  let line = c.typeLine || '';
  const type = { ...o.fx.type };
  if (r.notLegend) { line = line.replace(/\bLegendary /, ''); type.legendary = false; }
  for (const t of r.types || []) if (!type[t.toLowerCase()]) { line = line.replace(/(Token |Legendary )*/, m => m + t + ' '); type[t.toLowerCase()] = true; }
  if (r.sub) line = / — /.test(line) ? line + ' ' + r.sub : line + ' — ' + r.sub;
  if (r.pt) { c.power = r.pt; c.toughness = r.pt; }
  if (r.color) c.colors = [...new Set([...(c.colors || []), r.color])];
  c.typeLine = line;
  o.fx = { ...o.fx, type, subtypes: r.sub ? [...(o.fx.subtypes || []), r.sub.toLowerCase()] : o.fx.subtypes };
  c.fx = o.fx;
  o.card = c;
  if (r.counter) { if (type.creature) o.counters += r.counter; if (type.planeswalker) o.loyalty = +(c.loyalty || 0) + r.counter; }
  if (r.kw) o.permKw = new Set([...(o.permKw || []), ...r.kw]);
  if (r.subs68 || r.give68 || r.vehicle68) cloned68(o.game, o, r);
}
/** What a clone copies (707.9): the permanents its words allow. A person chooses one, or none ("you may"); the AI takes the
 * most valuable @param {any} g @param {any} p @param {any} o @param {(x: any) => boolean} wanted */
export async function cloneModel65(g, p, o, wanted) {
  const r = o.fx.clone65 || {}, spent = (o.card.cmc || 0) + (o.castX || 0);
  const pool = g.alive().flatMap((/** @type {any} */ q) => q.battlefield).filter((/** @type {any} */ x) => x !== o && (wanted(x) || (r.pw && x.fx.type.planeswalker))
    && !(r.own && x.controller !== p.idx) && !(r.opp && x.controller === p.idx) && !(r.spent && (x.card.cmc || 0) > spent));
  if (!pool.length) return null;
  if (human(g, p)) return (await g.pickCards(p, pool, 1, `${g.cn(o)}: choose what it copies (cancel to copy nothing)`))[0] || null;
  return p.agent.pickBest(g, pool.filter((/** @type {any} */ x) => !x.fx.clone));
}
/** "Choose one that hasn't been chosen (this turn)": the modes still free, and the note of the ones taken (triggers.js
 * modesNow59). The note belongs to this turn, or to this stay on the battlefield @param {any} g @param {any} src @param {any} e */
export function modesLeft65(g, src, e) {
  const used = src.modes65?.key === (e.once65 === 'turn' ? g.turn : src.enteredTurn) ? src.modes65.used : [];
  return { ...e, modes: e.modes.filter((/** @type {any} */ m) => !used.includes(JSON.stringify(m))) };
}
/** @param {any} g @param {any} src @param {any} e @param {any[]} got */
export function modesUsed65(g, src, e, got) {
  const key = e.once65 === 'turn' ? g.turn : src.enteredTurn;
  if (src.modes65?.key !== key) src.modes65 = { key, used: [] };
  for (const m of e.modes) if (m.some((/** @type {any} */ x) => got.includes(x)) || JSON.stringify(m) === JSON.stringify(got)) src.modes65.used = [...src.modes65.used, JSON.stringify(m)];
}
/** Myriad (702.116): for each opponent other than the defending player, a copy that's tapped and attacking that player,
 * exiled at end of combat (combat.js, as attackers are declared) @param {any} g @param {any} p @param {any[]} attackers */
export function myriad65(g, p, attackers) {
  if (g.opponents(p).length < 2) return;
  for (const o of attackers) if (o.zone === 'battlefield' && g.has(o, 'myriad')) g.queue.push({ o, effects: [{ k: 'myriad65', since: 65, not: o.attacking }], label: 'myriad', p });
}

// ---------- effects
registerEffect('myriad65', {
  since: 65, describe: () => 'for each opponent other than the defending player, a token copy that is tapped and attacking that player',
  resolve(g, p, src, e) {
    for (const q of g.opponents(p)) {
      if (q.idx === e.not) continue;
      const c = g.createCopy(p, src, false);
      Object.assign(c, { tapped: true, attacking: q.idx, blockedBy: [], blocked: false });
      (g.endCombat26 ||= []).push(c);
      g.log(`${g.cn(src)}: a copy attacks ${g.pn(q)} (myriad)`, { kind: 'minor', rule: '702.116a' });
      g.trigger(c, 'etb');
    }
  },
  aiWorth: () => 2,
});
const mates = (/** @type {any} */ g, /** @type {any} */ p, /** @type {any} */ src) => ({ objs: p.battlefield.filter((/** @type {any} */ o) => o !== (src || g.targetSrc) && o.fx.type.creature && g.canTarget(p, o)) });
registerEffect('mate65', {
  since: 65, describe: e => `put ${e.n === 'power' ? 'its power in' : e.n} +1/+1 counter${e.n === 1 ? '' : 's'} on another target creature you control${e.kw.length ? `, which gains ${e.kw.join(' and ')}` : ''}`,
  targets: (g, p, e, src) => mates(g, p, src),
  async resolve(g, p, src, e, ctx, tgt) {
    if (tgt?.obj?.zone !== 'battlefield') return;
    const t = { ...ctx, targets: [{ obj: tgt.obj }] };
    await g.doEffect(p, src, { k: 'counters', n: e.n === 'power' ? Math.max(0, g.power(src)) : e.n, on: 'target creature', tg: true }, t, 0);
    if (e.kw.length) await g.doEffect(p, src, { k: 'pump', p: 0, t: 0, kw: e.kw, tg: true }, t, 0);
  },
  aiWorth: () => 2,
});
registerEffect('giveAttack65', {
  since: 65, describe: () => 'it has an attack trigger until end of turn',
  // (animate, just before, gave the land its own copy of the reading; the copy goes with the animation)
  resolve(g, p, src, e) { if (src.zone === 'battlefield' && src.fx !== src.card.fx) src.fx = { ...src.fx, attack: [...e.effects] }; },
  aiWorth: () => 0.5,
});
registerEffect('choose65', {
  since: 65, describe: e => e.ask || 'it gains an ability',
  async resolve(g, p, src, e) {
    src.chose65 = e.ai;
    if (e.opts.length > 1 && human(g, p)) { const r = await p.agent.ui.ask(`${g.cn(src)}: ${e.ask}`, { buttons: e.opts.map((/** @type {string} */ v) => ({ label: v, value: v })) }); if (e.opts.includes(r?.button)) src.chose65 = r.button; }
    g.log(`${g.pn(p)} chooses ${src.chose65} (${g.cn(src)})`, { kind: 'minor' });
  },
  aiWorth: () => 1,
});
registerEffect('minusAll65', {
  since: 65, describe: () => 'put a -1/-1 counter on each creature target player controls',
  targets: (g, p) => ({ players: g.alive().map((/** @type {any} */ q) => q.idx) }),
  resolve(g, p, src, e, ctx, tgt) {
    const q = g.players[tgt?.player ?? -1];
    if (!q) return;
    const hit = q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature);
    for (const o of hit) o.counters--;
    g.log(`${g.cn(src)} puts a -1/-1 counter on ${hit.length} creature${hit.length === 1 ? '' : 's'} of ${g.pn(q)}`, { kind: 'removal' });
  },
  aiWorth: () => 3,
});
registerEffect('rings65', {
  since: 65, describe: () => 'remove the night counters and create eight Replicated Ring tokens',
  resolve(g, p, src) { if (src.named) src.named.night = 0; for (let i = 0; i < 8; i++) g.createNamedArtifact65(p, 'Replicated Ring', '{T}: Add one mana of any color.', src); },
  aiWorth: () => 8,
});
const LOOK = /** @type {Record<string, { text: string, fits: (o: any, x: number) => boolean }>} */ ({
  spell: { text: 'noncreature, nonland', fits: o => !o.fx.type.creature && !o.fx.type.land },
  legend: { text: 'legendary creature', fits: o => !!o.fx.type.creature && !!o.fx.type.legendary },
  permanentX: { text: 'permanent cards with mana value X or less', fits: (o, x) => !!o.fx.type.permanent && (o.card.cmc || 0) <= x },
});
registerEffect('look65', {
  since: 65, describe: e => `look at the top ${e.n} cards; ${e.bf ? 'put any number of' : 'take a'} ${LOOK[e.where].text} ${e.bf ? 'onto the battlefield, the rest into your graveyard' : 'card, the rest on the bottom'}`,
  async resolve(g, p, src, e, ctx, tgt, X) {
    const x = X('X'), n = Math.min(X(e.n), p.library.length);
    if (n <= 0) return;
    const seen = p.library.slice(-n), pool = seen.filter((/** @type {any} */ o) => LOOK[e.where].fits(o, x));
    const take = human(g, p) || e.take < 99 ? await g.pickCards(p, pool, Math.min(e.take, pool.length), `${g.cn(src)}: choose from the top ${n} cards`) : pool;
    const rest = seen.filter((/** @type {any} */ o) => !take.includes(o));
    g.together(() => { for (const o of take) g.move(o, e.bf ? 'battlefield' : 'hand', e.bf ? { under: p.idx } : {}); });
    if (e.rest === 'graveyard') for (const o of rest) g.move(o, 'graveyard');
    else { p.library = p.library.filter((/** @type {any} */ o) => !rest.includes(o)); p.library.unshift(...rest); }
    g.log(`${g.cn(src)}: ${g.pn(p)} looks at ${n} cards and takes ${take.length}`, { kind: 'minor' });
    if (e.bf) for (const o of take) if (o.zone === 'battlefield') g.trigger(o, 'etb');
  },
  aiWorth: (g, p, e) => (e.bf ? 5 : 2),
});
// "For each opponent, … up to one target nonland permanent that player controls" (Grasp of Fate, Windgrace's Judgment)
registerEffect('perOpp65', {
  since: 65, describe: e => `for each opponent, ${e.effect.mode} up to one nonland permanent that player controls`,
  async resolve(g, p, src, e, ctx) {
    for (const q of g.opponents(p)) {
      const prev = g.targetSrc;
      g.targetSrc = src;
      /** @type {any[]} */ let pool;
      try { pool = q.battlefield.filter((/** @type {any} */ o) => !o.fx.type.land && g.canTarget(p, o)); } finally { g.targetSrc = prev; }
      const [o] = human(g, p) ? await g.pickCards(p, pool, 1, `${g.cn(src)}: choose up to one nonland permanent of ${g.pn(q)}`) : pool.sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a) || a.iid - b.iid);
      if (o) await g.doEffect(p, src, e.effect, { ...ctx, targets: [{ obj: o }] }, 0);
    }
  },
  aiWorth: (g, p) => g.opponents(p).length * 3,
});
registerEffect('scarab65', {
  since: 65, describe: () => 'exile a creature card from a graveyard and create a 4/4 black Zombie copy of it',
  async resolve(g, p, src) {
    const [o] = await g.pickCards(p, g.alive().flatMap((/** @type {any} */ q) => q.graveyard).filter((/** @type {any} */ x) => x.fx.type.creature), 1, `${g.cn(src)}: choose a creature card in a graveyard`);
    if (!o) return;
    g.move(o, 'exile');
    const c = g.createCopy(p, o, false);
    except65(c, { pt: '4', color: 'B', sub: 'Zombie' });
    g.log(`${g.cn(src)}: ${g.pn(p)} creates a 4/4 Zombie copy of ${g.cn(o)}`, { kind: 'minor', rule: '707.2' });
    g.trigger(c, 'etb');
  },
  aiWorth: (g) => (g.alive().some((/** @type {any} */ q) => q.graveyard.some((/** @type {any} */ o) => o.fx.type.creature)) ? 5 : -1),
});
registerEffect('lifeStill65', {
  since: 65, describe: () => "your life total can't change this turn",
  resolve(g, p) { p.lifeStill65 = g.turn; },
  aiWorth: () => 1,
});
registerEffect('blight65', {
  since: 65, describe: () => 'target land loses its types and abilities and has "{T}: Add {C}"',
  targets: (g, p) => ({ objs: g.players.flatMap((/** @type {any} */ q) => q.battlefield).filter((/** @type {any} */ o) => o.fx.type.land && g.canTarget(p, o)) }),
  aiTarget: (g, p, e, objs) => objs.filter((/** @type {any} */ o) => o.controller !== p.idx && !o.named?.blight).sort((/** @type {any} */ a, /** @type {any} */ b) => p.agent.value(g, b) - p.agent.value(g, a) || a.iid - b.iid)[0] || null,
  resolve(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (o?.zone !== 'battlefield') return;
    (o.named ||= {}).blight = (o.named.blight || 0) + 1;
    const base = o.card, text = '{T}: Add {C}.';
    if (!o.baseCard) o.baseCard = base;
    /** @type {any} */ const v = { ...base, typeLine: `${base.fx.type.legendary ? 'Legendary ' : ''}Land`, text, fullText: text, keywords: [], produced: ['C'], backCard: null };
    v.fx = g.plainFx65(v);
    o.card = v; o.fx = v.fx;
    g.log(`${g.cn(src)} puts a blight counter on ${g.cn(o)}: it only makes {C}`, { kind: 'removal' });
  },
  aiWorth: () => 2,
});
registerEffect('untapNew65', {
  since: 65, describe: e => `untap that land if you control ${e.lands} or more lands`,
  resolve(g, p, src, e) {
    const l = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.land), o = l[l.length - 1];
    if (l.length >= e.lands && o?.tapped && o.enteredTurn === g.turn) g.untapObj(o);
  },
  aiWorth: () => 0,
});
registerEffect('eachBasic65', {
  since: 65, describe: () => 'each player searches for a basic land card and puts it onto the battlefield',
  async resolve(g, p, src, e, ctx) { for (const q of g.order(p.idx)) if (!q.lost) await g.doEffect(q, src, { k: 'rampLand', n: 1, bf: true, basic: true }, ctx, 0); },
  aiWorth: () => 1,
});
registerEffect('putBack65', {
  since: 65, describe: e => `put ${e.n === 1 ? 'a card' : `${e.n} cards`} from your hand on ${e.bottom ? 'the bottom' : 'top'} of your library`,
  async resolve(g, p, src, e) {
    const hand = p.hand.filter((/** @type {any} */ o) => o !== src), n = Math.min(e.n, hand.length);
    if (!n) return;
    // (the AI puts back what it would discard first)
    let pick = human(g, p) ? await g.pickCards(p, hand, n, `${g.cn(src)}: choose ${n} card${n === 1 ? '' : 's'} to put back (the last one ends up on top)`) : (await p.agent.chooseDiscard(g, p, n)) || [];
    pick = pick.filter((/** @type {any} */ o) => hand.includes(o));
    for (const o of hand) if (pick.length < n && !pick.includes(o)) pick.push(o);
    for (const o of pick) { g.move(o, 'library'); p.library = p.library.filter((/** @type {any} */ x) => x !== o); if (e.bottom) p.library.unshift(o); else p.library.push(o); }
    g.log(`${g.pn(p)} puts ${n} card${n === 1 ? '' : 's'} back on ${e.bottom ? 'the bottom' : 'top'} of their library (${g.cn(src)})`, { kind: 'minor' });
  },
  aiWorth: (g, p, e) => -0.6 * e.n,
});
registerEffect('stamina65', {
  since: 65, describe: () => 'target creature gets +2/+0 and returns tapped when it dies this turn',
  targets: (g, p) => ({ objs: g.players.flatMap((/** @type {any} */ q) => q.battlefield).filter((/** @type {any} */ o) => o.fx.type.creature && g.canTarget(p, o)) }),
  async resolve(g, p, src, e, ctx, tgt) {
    if (tgt?.obj?.zone !== 'battlefield') return;
    const t = { ...ctx, targets: [{ obj: tgt.obj }] };
    await g.doEffect(p, src, { k: 'pump', p: 2, t: 0, kw: [], tg: true }, t, 0);
    await g.doEffect(p, src, { k: 'grantDies26', tapped: true, tg: true, since: 26 }, t, 0);
  },
  aiWorth: () => 1.5,
});
// Shared Animosity: +1/+0 for each other attacking creature that shares a creature type with it
registerEffect('animosity65', {
  since: 65, describe: () => 'it gets +1/+0 for each other attacking creature that shares a creature type with it',
  resolve(g, p, src, e, ctx) {
    const o = ctx.trig?.o;
    if (o?.zone !== 'battlefield') return;
    const n = g.players.flatMap((/** @type {any} */ q) => q.battlefield).filter((/** @type {any} */ x) => x !== o && x.attacking != null && (g.has(x, 'changeling') || g.has(o, 'changeling') || x.fx.subtypes.some((/** @type {string} */ s) => g.isA(o, s)))).length;
    o.tempP += n;
    if (n) g.log(`${g.cn(o)} gets +${n}/+0 (${g.cn(src)})`, { kind: 'minor' });
  },
  aiWorth: () => 1,
});
// Coalition Relic: remove all charge counters, one mana of any color for each
registerEffect('relic65', {
  since: 65, describe: () => 'remove all charge counters; add one mana of any color for each',
  async resolve(g, p, src, e, ctx) { const n = src.named?.charge || 0; if (!n) return; src.named.charge = 0; await g.doEffect(p, src, { k: 'addMana', syms: Array(n).fill('*') }, ctx, 0); },
  aiWorth: () => 1,
});
// Rhys, Ocelot Pride, Renewed Solidarity: "for each creature token …, create a token that's a copy of it"
registerEffect('copyTokens65', {
  since: 65, describe: e => `for each ${e.any ? '' : 'creature '}token you control${e.fresh ? ' that entered this turn' : ''}, create a copy of it`,
  resolve(g, p, src, e) {
    const l = p.battlefield.filter((/** @type {any} */ o) => o.token && (e.any || o.fx.type.creature) && (!e.fresh || o.enteredTurn === g.turn) && (!e.chosen || (src.chosenType && g.isA(o, src.chosenType))));
    const made = l.map((/** @type {any} */ o) => g.createCopy(p, o, false));
    if (made.length) g.log(`${g.pn(p)} creates ${made.length} token copies (${g.cn(src)})`, { kind: 'minor', rule: '707.2' });
    for (const c of made) g.trigger(c, 'etb');
  },
  aiWorth: (g, p) => p.battlefield.filter((/** @type {any} */ o) => o.token && o.fx.type.creature).length * 1.5,
});
// Master of Ceremonies: each opponent chooses money, friends or secrets; you and they each get it
registerEffect('ceremonies65', {
  since: 65, describe: () => 'each opponent chooses a Treasure, a Citizen or a card; you and that player each get it',
  async resolve(g, p, src, e, ctx) {
    const MODES = [{ k: 'treasure', n: 1 }, TOKEN(1, 1, 1, 'green and white citizen'), { k: 'draw', n: 1 }], NAMES = ['money', 'friends', 'secrets'];
    /** @type {[any, number][]} */ const picks = [];
    for (const q of g.opponents(p)) {
      let i = q.hand.length < 3 ? 2 : 0;
      if (human(g, q)) { const r = await q.agent.ui.ask(`${g.cn(src)}: choose for you and ${g.pn(p)}`, { buttons: NAMES.map((n, k) => ({ label: n[0].toUpperCase() + n.slice(1), value: String(k) })) }); if (r?.button != null && MODES[+r.button]) i = +r.button; }
      picks.push([q, i]);
      g.log(`${g.pn(q)} chooses ${NAMES[i]} (${g.cn(src)})`, { kind: 'minor' });
    }
    for (const [q, i] of picks) for (const w of [p, q]) await g.doEffect(w, src, MODES[i], ctx, 0);
  },
  aiWorth: (g, p) => g.opponents(p).length,
});
registerEffect('timetwist65', {
  since: 65, describe: e => `each player shuffles their hand and graveyard into their library, then draws ${e.n}`,
  resolve(g, p, src, e) {
    const who = g.order(p.idx).filter((/** @type {any} */ q) => !q.lost);
    for (const q of who) { for (const o of [...q.hand, ...q.graveyard]) if (o !== src) g.move(o, 'library'); g.shuffle65(q); }
    g.log(`${g.cn(src)}: each player shuffles their hand and graveyard into their library and draws ${e.n}`, { kind: 'removal' });
    for (const q of who) g.draw(q, e.n, true);
  },
  aiWorth: (g, p, e) => (e.n - p.hand.length) * 1.5,
});
registerEffect('untapT65', {
  since: 65, describe: e => `untap target ${e.what}`,
  targets: (g, p, e) => ({ objs: (e?.own ? [p] : g.players).flatMap((/** @type {any} */ q) => q.battlefield).filter((/** @type {any} */ o) => String(e?.what || 'permanent').split(' ').every(w => g.isA(o, w)) && g.canTarget(p, o)) }),
  // (the AI: a tapped one of its own, the land or creature that makes the most mana first)
  aiTarget: (g, p, e, objs) => objs.filter((/** @type {any} */ o) => o.controller === p.idx && o.tapped).sort((/** @type {any} */ a, /** @type {any} */ b) => (b.fx.mana?.amount || 0) - (a.fx.mana?.amount || 0) || p.agent.value(g, b) - p.agent.value(g, a) || a.iid - b.iid)[0] || null,
  resolve(g, p, src, e, ctx, tgt) { if (tgt?.obj?.zone === 'battlefield') g.untapObj(tgt.obj); },
  aiWorth: (g, p, e) => (p.battlefield.some((/** @type {any} */ o) => o.tapped && String(e.what).split(' ').every(w => g.isA(o, w))) ? 1.2 : -1),
});
registerEffect('clinic65', {
  since: 65, describe: () => 'target commander gains lifelink until end of turn',
  targets: (g, p) => ({ objs: g.players.flatMap((/** @type {any} */ q) => q.battlefield).filter((/** @type {any} */ o) => o.isCommander && g.canTarget(p, o)) }),
  async resolve(g, p, src, e, ctx, tgt) { if (tgt?.obj) await g.doEffect(p, src, { k: 'pump', p: 0, t: 0, kw: ['lifelink'], tg: true }, { ...ctx, targets: [{ obj: tgt.obj }] }, 0); },
  aiWorth: () => 0.8,
});
registerEffect('rakdos65', {
  since: 65, describe: () => 'target opponent may sacrifice two nonland, nontoken permanents; if they don\'t, draw two cards',
  targets: (g, p) => ({ players: g.opponents(p).map((/** @type {any} */ q) => q.idx) }),
  async resolve(g, p, src, e, ctx, tgt) {
    const q = g.players[tgt?.player ?? -1];
    if (!q || q.lost) return;
    const pool = q.battlefield.filter((/** @type {any} */ o) => !o.fx.type.land && !o.token).sort((/** @type {any} */ a, /** @type {any} */ b) => q.agent.value(g, a) - q.agent.value(g, b) || a.iid - b.iid);
    /** @type {any[]} */ let give = [];
    if (pool.length >= 2) {
      if (human(g, q)) { const r = await q.agent.ui.ask(`${g.cn(src)}: sacrifice two nonland, nontoken permanents, or ${g.pn(p)} draws two cards?`, { buttons: [{ label: 'Sacrifice two', value: 'yes' }, { label: 'Let them draw', value: 'no', primary: true }] }); if (r?.button === 'yes') give = await g.pickCards(q, pool, 2, `${g.cn(src)}: choose two permanents to sacrifice`); } else if (q.agent.value(g, pool[0]) + q.agent.value(g, pool[1]) < 3) give = pool.slice(0, 2);
    }
    if (give.length === 2) for (const o of give) g.sacrifice(q, o); else g.draw(p, 2);
  },
  aiWorth: () => 3,
});
registerEffect('well65', {
  since: 65, describe: () => 'you may pay {X} up to the life gained; draw X cards',
  async resolve(g, p, src, e, ctx) {
    let x = Math.min(ctx.trig?.n || 0, 20);
    while (x > 0 && !g.planPayment(p, { generic: x, pips: [], x: 0 })) x--;
    if (!x) return;
    if (human(g, p)) { const r = await p.agent.ui.ask(`${g.cn(src)}: pay how much to draw that many cards?`, { buttons: [...Array(x + 1).keys()].reverse().map(n => ({ label: n ? `Pay {${n}}` : 'Nothing', value: String(n) })) }); x = Math.min(x, Math.max(0, +(r?.button ?? 0) || 0)); }
    const plan = x && g.planPayment(p, { generic: x, pips: [], x: 0 });
    if (!plan) return;
    g.commitPayment(p, plan);
    g.draw(p, x);
  },
  aiWorth: () => 2,
});
registerEffect('goadPlayer65', {
  since: 65, describe: () => 'goad each creature target player controls',
  targets: (g, p) => ({ players: g.opponents(p).map((/** @type {any} */ q) => q.idx) }),
  async resolve(g, p, src, e, ctx, tgt) {
    const q = g.players[tgt?.player ?? -1];
    for (const o of q?.battlefield.filter((/** @type {any} */ x) => x.fx.type.creature) || []) await g.doEffect(p, src, { k: 'goad' }, { ...ctx, targets: [{ obj: o }] }, 0);
  },
  aiWorth: () => 2,
});
// Ghostly Flicker: two target artifacts, creatures and/or lands you control (the second must be another one)
registerEffect('flicker65', {
  since: 65, describe: () => 'exile target artifact, creature or land you control, then return it to the battlefield',
  targets: (g, p, e, src) => ({ objs: p.battlefield.filter((/** @type {any} */ o) => o !== src && (o.fx.type.artifact || o.fx.type.creature || o.fx.type.land) && g.canTarget(p, o)) }),
  async resolve(g, p, src, e, ctx, tgt) {
    let o = tgt?.obj;
    const done = ctx.flick65 ||= [];
    if (e.second && done.includes(o?.iid)) o = p.battlefield.filter((/** @type {any} */ x) => (x.fx.type.artifact || x.fx.type.creature || x.fx.type.land) && !done.includes(x.iid) && g.canTarget(p, x)).sort((/** @type {any} */ a, /** @type {any} */ b) => (b.fx.etb?.length || 0) - (a.fx.etb?.length || 0) || a.iid - b.iid)[0];
    if (!o || o.zone !== 'battlefield') return;
    done.push(o.iid);
    await g.doEffect(p, src, { k: 'blink', what: 'permanent' }, { ...ctx, targets: [{ obj: o }] }, 0);
  },
  aiWorth: () => 1.5,
});
registerEffect('amass65', {
  since: 65, describe: e => `amass ${e.type}s ${e.n}`,
  async resolve(g, p, src, e, ctx, tgt, X) {
    const armies = () => p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && g.isA(o, 'army'));
    if (!armies().length) await g.doEffect(p, src, { k: 'token', n: 1, p: 0, t: 0, desc: `black ${e.type} army`, kw: [] }, ctx, 0);
    const a = armies().sort((/** @type {any} */ x, /** @type {any} */ y) => g.power(y) - g.power(x) || x.iid - y.iid)[0], n = Math.max(0, X(e.n));
    if (!a) return;
    if (!g.isA(a, e.type)) a.fx = { ...a.fx, subtypes: [...a.fx.subtypes, e.type] };
    if (n) { const k = g.moreCounters(a, n); a.counters += k; g.log(`${g.pn(p)} amasses ${e.type}s ${n}: ${g.cn(a)} is ${g.power(a)}/${g.toughness(a)}`, { kind: 'minor', rule: '701.47' }); }
  },
  aiWorth: (g, p, e) => 1 + (typeof e.n === 'number' ? e.n : 2),
});
registerEffect('ramos65', {
  since: 65, describe: () => "a +1/+1 counter for each of the spell's colors",
  async resolve(g, p, src, e, ctx) { const n = ctx.trig?.o ? g.colorsOf(ctx.trig.o).length : 0; if (n) await g.doEffect(p, src, { k: 'counters', n, on: '~' }, ctx, 0); },
  aiWorth: () => 1,
});
registerEffect('brago65', {
  since: 65, describe: () => 'exile any number of nonland permanents you control, then return them',
  async resolve(g, p, src, e, ctx) {
    const pool = p.battlefield.filter((/** @type {any} */ o) => !o.fx.type.land && g.canTarget(p, o));
    const pick = human(g, p) ? await g.pickCards(p, pool, pool.length, `${g.cn(src)}: exile and return any number of nonland permanents`) : pool.filter((/** @type {any} */ o) => !o.token && o !== src && (o.fx.etb?.length || (o.tapped && o.fx.mana) || (o.fx.type.planeswalker && o.loyalty < +(o.card.loyalty || 0))));
    for (const o of pick) if (o.zone === 'battlefield') await g.doEffect(p, src, { k: 'blink', what: 'permanent' }, { ...ctx, targets: [{ obj: o }] }, 0);
  },
  aiWorth: () => 3,
});
registerEffect('feldon65', {
  since: 65, describe: () => 'a token copy of a creature card in your graveyard, with haste, sacrificed at the next end step',
  async resolve(g, p, src) {
    const [o] = await g.pickCards(p, p.graveyard.filter((/** @type {any} */ x) => x.fx.type.creature), 1, `${g.cn(src)}: choose a creature card in your graveyard to copy`);
    if (!o) return;
    const c = g.createCopy(p, o, false);
    except65(c, { types: ['Artifact'], kw: ['haste'] });
    (g.endSac ||= []).push(c);
    g.log(`${g.pn(p)} creates a token copy of ${g.cn(o)} (${g.cn(src)})`, { kind: 'minor', rule: '707.2' });
    g.trigger(c, 'etb');
  },
  aiWorth: (g, p) => (p.graveyard.some((/** @type {any} */ o) => o.fx.type.creature) ? 3 : -1),
});
registerEffect('odin65', {
  since: 65, describe: () => 'that player loses the game',
  resolve(g, p, src, e, ctx) { const q = g.players[ctx.trig?.target ?? -1]; if (q && !q.lost) g.lose(q, `${src.card.name}`, '104.3e'); },
  aiWorth: () => 20,
});
registerEffect('poison65', {
  since: 65, describe: e => `target player gets poison counters up to ${e.to}`,
  targets: (g, p) => ({ players: g.alive().filter((/** @type {any} */ q) => q !== p).map((/** @type {any} */ q) => q.idx) }),
  resolve(g, p, src, e, ctx, tgt) { const q = g.players[tgt?.player ?? -1]; if (q && (q.poison || 0) < e.to) { q.poison = e.to; g.log(`${g.cn(src)}: ${g.pn(q)} has ${e.to} poison counters`, { kind: 'removal', rule: '122.1f' }); } },
  aiWorth: () => 9,
});
registerEffect('treasure65', {
  since: 65, describe: () => 'target creature becomes a Treasure artifact and loses its other types and abilities',
  targets: (g, p) => ({ objs: g.players.flatMap((/** @type {any} */ q) => q.battlefield).filter((/** @type {any} */ o) => o.fx.type.creature && g.canTarget(p, o)) }),
  aiTarget: (g, p, e, objs) => objs.filter((/** @type {any} */ o) => o.controller !== p.idx).sort((/** @type {any} */ a, /** @type {any} */ b) => p.agent.value(g, b) - p.agent.value(g, a) || a.iid - b.iid)[0] || null,
  resolve(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (o?.zone !== 'battlefield') return;
    const base = o.card, text = '{T}, Sacrifice this artifact: Add one mana of any color.';
    if (!o.baseCard) o.baseCard = base;
    /** @type {any} */ const v = { ...base, typeLine: `${base.fx.type.legendary ? 'Legendary ' : ''}Artifact — Treasure`, text, fullText: text, keywords: [], produced: ['W', 'U', 'B', 'R', 'G'], power: null, toughness: null, backCard: null };
    v.fx = g.plainFx65(v);
    o.card = v; o.fx = v.fx;
    g.log(`${g.cn(src)}: ${g.cn(o)} becomes a Treasure`, { kind: 'removal', rule: '613.1' });
  },
  aiWorth: () => 4,
});
registerEffect('tezz65', {
  since: 65, describe: () => 'artifacts you control become 5/5 artifact creatures until end of turn',
  resolve(g, p, src) {
    const l = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.artifact);
    for (const o of l) { o.animPT = { p: 5, t: 5, turn: g.turn, ts: ++g.tsN }; if (!o.fx.type.creature) { o.crewed = true; o.fx = { ...o.card.fx, type: { ...o.card.fx.type, creature: true } }; } }
    g.log(`${g.cn(src)}: ${l.length} artifacts become 5/5 creatures until end of turn`, { kind: 'minor' });
  },
  // (worth it as a finish: enough untapped artifacts that can attack)
  aiWorth: (g, p) => { const n = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.artifact && !o.sick && !o.tapped).length; return n * 5 >= Math.min(...g.opponents(p).map((/** @type {any} */ q) => q.life), 999) ? 20 : n - 5; },
});
registerEffect('swampShift65', {
  since: 65, describe: () => 'target creature gets +X/+X or -X/-X, where X is the number of Swamps you control',
  targets: (g, p) => ({ objs: g.players.flatMap((/** @type {any} */ q) => q.battlefield).filter((/** @type {any} */ o) => o.fx.type.creature && g.canTarget(p, o)) }),
  aiTarget: (g, p, e, objs) => objs.filter((/** @type {any} */ o) => o.controller !== p.idx).sort((/** @type {any} */ a, /** @type {any} */ b) => p.agent.value(g, b) - p.agent.value(g, a) || a.iid - b.iid)[0] || null,
  async resolve(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj, n = p.battlefield.filter((/** @type {any} */ x) => g.isA(x, 'swamp')).length;
    if (o?.zone !== 'battlefield') return;
    let sign = o.controller === p.idx ? 1 : -1;
    if (human(g, p)) { const r = await p.agent.ui.ask(`${g.cn(src)}: ${g.cn(o)} gets +${n}/+${n} or -${n}/-${n}?`, { buttons: [{ label: `+${n}/+${n}`, value: 'plus' }, { label: `-${n}/-${n}`, value: 'minus' }] }); if (r?.button) sign = r.button === 'plus' ? 1 : -1; }
    o.tempP += sign * n; o.tempT += sign * n;
    g.log(`${g.cn(o)} gets ${sign > 0 ? '+' : '-'}${n}/${sign > 0 ? '+' : '-'}${n} until end of turn (${g.cn(src)})`, { kind: 'minor' });
  },
  aiWorth: (g, p) => Math.min(4, p.battlefield.filter((/** @type {any} */ x) => g.isA(x, 'swamp')).length),
});
const human = (/** @type {any} */ g, /** @type {any} */ q) => q.agent.human && q.agent.ui && !g.sim;
const lose = (/** @type {any} */ g, /** @type {any} */ q, /** @type {number} */ n, /** @type {any} */ src) => { if (n > 0) { q.life -= n; g.emit('life', { p: q.idx, d: -n }); g.log(`${g.pn(q)} loses ${n} life (${g.cn(src)})`, { kind: 'minor' }); } };
const isWhat = (/** @type {any} */ g, /** @type {any} */ o, /** @type {string} */ what) => what.split(' or ').some(w => (w === 'nonland permanent' ? !o.fx.type.land : g.isA(o, w)));
/** One permanent of theirs the player gives up: a person picks, the AI its least valuable @param {any} g @param {any} q @param {string} what @param {any} src */
async function giveUp(g, q, what, src) {
  const pool = q.battlefield.filter((/** @type {any} */ o) => isWhat(g, o, what)).sort((/** @type {any} */ a, /** @type {any} */ b) => q.agent.value(g, a) - q.agent.value(g, b) || a.iid - b.iid);
  if (!pool.length) return null;
  let o = pool[0];
  if (human(g, q) && pool.length > 1) { const [x] = await g.pickCards(q, pool, 1, `${g.cn(src)}: choose a ${what} to sacrifice`); if (x && pool.includes(x)) o = x; }
  g.sacrifice(q, o);
  return o;
}
/** The players an effect of these kinds is about @param {any} g @param {any} p @param {any} src @param {any} e @param {any} ctx @param {any} tgt */
function whoIs(g, p, src, e, ctx, tgt) {
  const at = (/** @type {any} */ i) => (i != null && g.players[i] && !g.players[i].lost ? [g.players[i]] : []);
  switch (e.who) {
    case 'targetOpp': case 'targetPlayer': return at(tgt?.player);
    case 'opps': return g.order(p.idx).filter((/** @type {any} */ q) => q !== p && !q.lost);
    case 'each': return g.order(p.idx).filter((/** @type {any} */ q) => !q.lost);
    case 'active': return at(g.active);
    case 'attachedCtl': return at(src.attachedTo?.controller ?? ctx.trig?.o?.controller);
    case 'trigCtl': return at(ctx.trig?.o?.controller);
    case 'that': { const q = g.thatPlayer(p, ctx); return q ? [q] : []; }
    default: return [p];
  }
}
const playersFor = (/** @type {any} */ g, /** @type {any} */ p, /** @type {any} */ e) => ({ players: g.alive().filter((/** @type {any} */ q) => e?.who !== 'targetOpp' || q !== p).map((/** @type {any} */ q) => q.idx) });
const ACT = /** @type {Record<string, (n: any, w?: string) => string>} */ ({ lose: n => `lose ${n} life`, gain: n => `gain ${n} life`, draw: n => `draw ${n}`, discard: n => `discard ${n}`, mill: n => `mill ${n}`, exileTop: n => `exile the top ${n} cards of their library`, sac: (n, w) => `sacrifice a ${w}` });
const WHO = /** @type {Record<string, string>} */ ({ targetOpp: 'target opponent', targetPlayer: 'target player', opps: 'each opponent', each: 'each player', active: 'that player', attachedCtl: "the creature's controller", trigCtl: 'its controller', that: 'that player' });
const say = (/** @type {any} */ n) => (typeof n === 'object' ? 'that much' : n);

registerEffect('seq65', {
  since: 65, targets: playersFor,
  describe: e => `${WHO[e.who] || 'you'}: ${e.act.map((/** @type {any[]} */ a) => ACT[a[0]](say(a[1]), a[2])).join(', ')}`,
  async resolve(g, p, src, e, ctx, tgt, X) {
    for (const q of whoIs(g, p, src, e, ctx, tgt)) for (const [act, amount, what] of e.act) {
      const n = X(amount);
      if (q.lost) break;
      if (act === 'lose') lose(g, q, n, src);
      else if (act === 'gain') { const k = g.lifeGain(q, n); q.life += k; g.emit('life', { p: q.idx, d: k }); g.log(`${g.pn(q)} gains ${k} life (${g.cn(src)})`, { kind: 'minor' }); }
      else if (act === 'draw') g.draw(q, n);
      else if (act === 'discard') g.discard(q, (await q.agent.chooseDiscard(g, q, Math.min(n, q.hand.length))) || []);
      else if (act === 'mill') { const k = Math.min(n, q.library.length); for (let i = 0; i < k; i++) g.move(q.library[q.library.length - 1], 'graveyard'); g.log(`${g.pn(q)} mills ${k} (${g.cn(src)})`, { kind: 'minor', rule: '701.13a' }); }
      else if (act === 'exileTop') { const k = Math.min(n, q.library.length); for (let i = 0; i < k; i++) g.move(q.library[q.library.length - 1], 'exile'); g.log(`${g.pn(q)} exiles the top ${k} of their library (${g.cn(src)})`, { kind: 'minor' }); }
      else if (act === 'sac') for (let i = 0; i < n; i++) await giveUp(g, q, what, src);
    }
  },
  aiWorth: (g, p, e) => {
    const k = e.who === 'opps' ? g.opponents(p).length : 1;
    const one = e.act.reduce((/** @type {number} */ s, /** @type {any[]} */ [a, n]) => s + (typeof n === 'number' ? n : 2) * ({ lose: 0.5, gain: 0.3, draw: 1.5, discard: 1.2, mill: 0.1, exileTop: 0.1, sac: 2.5 }[/** @type {'lose'} */ (a)] || 0), 0);
    return e.act.some((/** @type {any[]} */ a) => a[0] === 'gain') ? one : one * k;
  },
});

registerEffect('unless65', {
  since: 65, targets: playersFor,
  describe: e => `${WHO[e.who]} ${e.hit.lose ? `loses ${e.hit.lose} life` : `is dealt ${e.hit.damage} damage`} unless they ${e.pay.discard ? `discard ${e.pay.discard === 1 ? 'a card' : `${e.pay.discard} cards`}` : `sacrifice a ${e.pay.sac}`}`,
  async resolve(g, p, src, e, ctx, tgt) {
    const n = e.hit.lose || e.hit.damage;
    for (const q of whoIs(g, p, src, e, ctx, tgt)) {
      const pool = e.pay.sac ? q.battlefield.filter((/** @type {any} */ o) => isWhat(g, o, e.pay.sac)) : [];
      const can = e.pay.discard ? q.hand.length >= e.pay.discard : pool.length > 0;
      let pay = false;
      if (can) {
        // (the AI: pays when the life matters, or when what it gives up is worth little)
        const cheap = e.pay.discard ? q.hand.filter((/** @type {any} */ o) => o.fx.type.land).length > 2 || q.hand.length > 6 : pool.some((/** @type {any} */ o) => o.token && q.agent.value(g, o) < 2);
        pay = q.life - n <= Math.max(5, (g.startLife || 40) / 5) || cheap;
        if (human(g, q)) {
          const what = e.pay.discard ? `Discard ${e.pay.discard === 1 ? 'a card' : `${e.pay.discard} cards`}` : `Sacrifice a ${e.pay.sac}`;
          const r = await q.agent.ui.ask(`${g.cn(src)}: ${what.toLowerCase()}, or ${e.hit.lose ? `lose ${n} life` : `take ${n} damage`}?`, { buttons: [{ label: what, value: 'pay', primary: true }, { label: e.hit.lose ? `Lose ${n} life` : `Take ${n} damage`, value: 'no' }] });
          pay = r?.button === 'pay';
        }
      }
      if (pay && e.pay.discard) { g.discard(q, (await q.agent.chooseDiscard(g, q, e.pay.discard)) || []); continue; }
      if (pay) { await giveUp(g, q, e.pay.sac, src); continue; }
      if (e.hit.lose) lose(g, q, n, src); else { g.damagePlayer(q, n, src, false); g.log(`${g.cn(src)} deals ${n} damage to ${g.pn(q)}`, { kind: 'minor' }); }
    }
  },
  aiWorth: (g, p, e) => (e.hit.lose || e.hit.damage) * 0.4,
});

// "Discard your hand / up to two cards, then draw that many cards"; Bontu: "sacrifice any number of other permanents"
registerEffect('redraw65', {
  since: 65,
  describe: e => `${e.who === 'each' ? 'each player discards their hand, then draws' : e.sac ? 'sacrifice any number of other permanents, then draw' : e.max ? `discard up to ${e.max} cards, then draw` : 'discard your hand, then draw'} that many cards${e.less ? ' minus one' : ''}`,
  async resolve(g, p, src, e) {
    if (e.sac) {
      const pool = p.battlefield.filter((/** @type {any} */ o) => o !== src);
      const pick = human(g, p) ? await g.pickCards(p, pool, pool.length, `${g.cn(src)}: sacrifice any number of other permanents, then draw that many cards`) : pool.filter((/** @type {any} */ o) => o.token && !o.fx.mana && p.agent.value(g, o) < 1.5);
      for (const o of pick) if (o.zone === 'battlefield') g.sacrifice(p, o);
      if (pick.length) g.draw(p, pick.length);
      return;
    }
    // (Valakut Awakening: to the bottom of the library, then that many plus one)
    if (e.bottom) {
      const lands = p.battlefield.filter((/** @type {any} */ o) => o.fx.mana).length;
      const pick = human(g, p) ? await g.pickCards(p, [...p.hand], p.hand.length, `${g.cn(src)}: put any number of cards on the bottom of your library, then draw that many plus one`) : p.hand.filter((/** @type {any} */ o) => o !== src && (o.fx.type.land ? lands >= 5 : (o.card.cmc || 0) > lands + 3));
      for (const o of pick) { g.move(o, 'library'); p.library = p.library.filter((/** @type {any} */ x) => x !== o); p.library.unshift(o); }
      g.draw(p, pick.length + 1);
      return;
    }
    const who = e.who === 'each' ? g.order(p.idx).filter((/** @type {any} */ q) => !q.lost) : [p];
    if (e.may && p.hand.length) {
      // (worth it for the AI when most of the hand is lands it doesn't need or cards it can't cast)
      let yes = p.hand.filter((/** @type {any} */ o) => o.fx.type.land || (o.card.cmc || 0) > p.battlefield.filter((/** @type {any} */ x) => x.fx.mana).length + 2).length * 2 > p.hand.length;
      if (human(g, p)) { const r = await p.agent.ui.ask(`${g.cn(src)}: discard your hand and draw ${p.hand.length}?`, { buttons: [{ label: 'Discard and draw', value: 'yes', primary: true }, { label: 'No', value: 'no' }] }); yes = r?.button === 'yes'; }
      if (!yes) return;
    }
    /** @type {[any, number][]} */ const got = [];
    for (const q of who) {
      let cards = [...q.hand];
      if (e.max) cards = human(g, q) ? await g.pickCards(q, cards, e.max, `${g.cn(src)}: discard up to ${e.max} cards, then draw that many`) : (await q.agent.chooseDiscard(g, q, Math.min(e.max, cards.length))) || [];
      got.push([q, cards.length]);
      if (cards.length) g.discard(q, cards, null);
    }
    for (const [q, n] of got) if (n - (e.less || 0) > 0) g.draw(q, n - (e.less || 0));
  },
  aiWorth: (g, p, e) => (e.sac ? 1 : e.max ? 1.5 : Math.max(-2, 3 - p.hand.length * 0.5)),
});

registerEffect('gy65', {
  since: 65,
  describe: e => `return a ${e.types.join(' or ')} card${e.mv != null ? ` with mana value ${e.mv} or less` : ''} from your graveyard ${e.bf ? `to the battlefield${e.tapped ? ' tapped' : ''}` : 'to your hand'}`,
  async resolve(g, p, src, e) {
    const pool = p.graveyard.filter((/** @type {any} */ o) => o !== src && e.types.some((/** @type {string} */ t) => o.fx.type[t]) && (e.mv == null || (o.card.cmc || 0) <= e.mv) && !(e.notSub && o.fx.type.creature && !o.fx.type.planeswalker && o.fx.subtypes.includes(e.notSub)));
    const [o] = await g.pickCards(p, pool, 1, `${g.cn(src)}: choose a card to return from your graveyard`);
    if (!o || o.zone !== 'graveyard') return;
    if (!e.bf) { g.move(o, 'hand'); g.log(`${g.pn(p)} returns ${g.cn(o)} to their hand (${g.cn(src)})`, { kind: 'minor' }); return; }
    g.move(o, 'battlefield', { tapped: !!e.tapped, under: p.idx });
    if (o.zone !== 'battlefield') return;
    if (e.tapped) o.tapped = true;
    g.log(`${g.pn(p)} returns ${g.cn(o)} to the battlefield (${g.cn(src)})`, { kind: 'minor' });
    g.trigger(o, 'etb');
  },
  aiWorth: (g, p, e) => (e.bf ? 2.5 : 1.5),
});

// Wipes with their printed limits. The AI's worth is the board it would leave (cards51.js wipeWorth57)
const WIPE = /** @type {Record<string, { text: string, fits: (g: any, o: any, x: number, src: any) => boolean }>} */ ({
  new: { text: 'creatures that entered this turn', fits: (g, o) => !!o.fx.type.creature && o.enteredTurn === g.turn },
  human: { text: 'Humans', fits: (g, o) => g.isA(o, 'human') },
  tapped: { text: 'tapped creatures', fits: (g, o) => !!o.fx.type.creature && !!o.tapped },
  untapped: { text: 'untapped creatures', fits: (g, o) => !!o.fx.type.creature && !o.tapped },
  token: { text: 'creature tokens', fits: (g, o) => !!o.fx.type.creature && !!o.token },
  nontoken: { text: 'nontoken creatures', fits: (g, o) => !!o.fx.type.creature && !o.token },
  colored: { text: "permanents with mana value X or less that are one or more colors", fits: (g, o, x) => (o.card.cmc || 0) <= x && g.colorsOf(o).length > 0 },
  notTokens: { text: 'other creatures', fits: () => false },
});
registerEffect('wipe65', {
  since: 65,
  describe: e => `${e.bounce ? "return to their owners' hands" : e.mode || 'destroy'} all ${WIPE[e.id].text}`,
  async resolve(g, p, src, e, ctx, tgt, X) {
    const w = WIPE[e.id], x = X('X');
    // (White Sun's Twilight: every creature but the Mites this spell just made)
    const mine = new Set((ctx.made65 || []).map((/** @type {any} */ o) => o.iid));
    const fits = e.id === 'notTokens' ? (/** @type {any} */ o) => !!o.fx.type.creature && !mine.has(o.iid) : (/** @type {any} */ o) => w.fits(g, o, x, src);
    let n = 0;
    if (e.bounce) { const hit = g.alive().flatMap((/** @type {any} */ q) => q.battlefield).filter(fits); g.together(() => { for (const o of hit) if (o.zone === 'battlefield') { g.move(o, 'hand'); n++; } }); } else n = wipeWhere57(g, p, src, { mode: e.mode || 'destroy' }, fits);
    g.log(`${g.cn(src)}: ${e.bounce ? 'returns' : e.mode === 'exile' ? 'exiles' : 'destroys'} all ${w.text} — ${n} gone`, { kind: 'removal' });
    await g.beat(0.8);
  },
  aiWorth: (g, p, e, src) => {
    if (e.id === 'notTokens') return wipeWorth57(g, p, o => !!o.fx.type.creature);
    const x = g.xNow ?? p.agent.xOverride ?? 3;
    return wipeWorth57(g, p, o => o !== src && WIPE[e.id].fits(g, o, x, src), e.bounce ? 'exile' : e.mode || 'destroy');
  },
});

registerEffect('untap65', {
  since: 65,
  describe: e => `untap ${e.what === 'attacking' ? 'all attacking creatures' : `it${e.what === 'none' ? '' : ` and all ${e.what} you control`}`}`,
  resolve(g, p, src, e) {
    for (const o of p.battlefield) if ((e.self && o === src) || (e.what === 'attacking' ? o.attacking != null : e.what !== 'none' && g.isA(o, e.what))) g.untapObj(o);
  },
  aiWorth: () => 1,
});
registerEffect('untapOther65', {
  since: 65, describe: () => 'untap another target creature or land you control',
  targets: (g, p, e, src) => ({ objs: p.battlefield.filter((/** @type {any} */ o) => o !== (src || g.targetSrc) && (o.fx.type.creature || o.fx.type.land) && g.canTarget(p, o)) }),
  resolve(g, p, src, e, ctx, tgt) { if (tgt?.obj?.zone === 'battlefield') g.untapObj(tgt.obj); },
  aiWorth: (g, p) => (p.battlefield.some((/** @type {any} */ o) => o.tapped && (o.fx.type.land || o.fx.type.creature)) ? 1 : -1),
});

// "For each opponent, create a 1/1 … that's tapped and attacking that player" (Adeline)
registerEffect('tokenEach65', {
  since: 65, describe: e => `for each opponent, a ${e.p}/${e.t} ${e.desc} token that's tapped and attacking that player`,
  async resolve(g, p, src, e, ctx) {
    for (const q of g.opponents(p)) await g.doEffect(p, src, TOKEN(1, e.p, e.t, e.desc, [], { att65: true, attWho65: q.idx }), ctx, 0);
  },
  aiWorth: (g, p) => g.opponents(p).length * 1.5,
});

// Essence Flux, Splash Portal: blink, then something if it is of a type
registerEffect('blink65', {
  since: 65, describe: e => `exile target creature you control, then return it to the battlefield; if it's a ${e.subs.join(' or ')}, ${e.then === 'draw' ? 'draw a card' : 'put a +1/+1 counter on it'}`,
  targets: (g, p) => ({ objs: p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && g.canTarget(p, o)) }),
  async resolve(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (!o || o.zone !== 'battlefield') return;
    await g.doEffect(p, src, { k: 'blink', what: 'creature' }, { ...ctx, targets: [{ obj: o }] }, 0);
    if (!e.subs.some((/** @type {string} */ s) => g.isA(o, s))) return;
    if (e.then === 'draw') g.draw(p, 1); else if (o.zone === 'battlefield') { const k = g.moreCounters(o, 1); o.counters += k; g.fire('counterPut', { o, p: o.controller, by: p.idx, n: k }); }
  },
  aiWorth: (g, p) => (p.battlefield.some((/** @type {any} */ o) => o.fx.type.creature && !o.token && o.fx.etb?.length) ? 2.5 : -1),
});
registerEffect('bounce65', {
  since: 65, describe: () => "return up to one target artifact, creature or enchantment to its owner's hand",
  targets: (g, p) => ({ objs: g.players.flatMap((/** @type {any} */ q) => q.battlefield).filter((/** @type {any} */ o) => (o.fx.type.artifact || o.fx.type.creature || o.fx.type.enchantment) && g.canTarget(p, o)) }),
  aiTarget: (g, p, e, objs) => objs.filter((/** @type {any} */ o) => o.controller !== p.idx).sort((/** @type {any} */ a, /** @type {any} */ b) => p.agent.value(g, b) - p.agent.value(g, a) || a.iid - b.iid)[0] || null,
  resolve(g, p, src, e, ctx, tgt) { const o = tgt?.obj; if (o?.zone !== 'battlefield') return; g.move(o, 'hand'); g.log(`${g.cn(src)} returns ${g.cn(o)} to its owner's hand`, { kind: 'removal' }); },
  aiWorth: () => 2,
});

registerEffect('prophet65', {
  since: 65, describe: () => "put the top card of your library into your hand; each opponent loses life equal to its mana value and you gain that much",
  resolve(g, p, src) {
    const c = p.library[p.library.length - 1];
    if (!c) return;
    const n = c.card.cmc || 0;
    g.move(c, 'hand');
    g.log(`${g.pn(p)} reveals ${g.cn(c)} and puts it into their hand (${g.cn(src)})`, { kind: 'minor' });
    for (const q of g.opponents(p)) lose(g, q, n, src);
    if (n) { const k = g.lifeGain(p, n); p.life += k; g.emit('life', { p: p.idx, d: k }); }
  },
  aiWorth: () => 4,
});
registerEffect('prodigy65', {
  since: 65, describe: () => 'you may remove a +1/+1 counter from it; if you do, draw a card',
  async resolve(g, p, src) {
    if (src.zone !== 'battlefield' || !(src.counters > 0)) return;
    let yes = src.counters > 1 || p.hand.length < 3;
    if (human(g, p)) { const r = await p.agent.ui.ask(`${g.cn(src)}: remove a +1/+1 counter to draw a card?`, { buttons: [{ label: 'Remove it and draw', value: 'yes', primary: true }, { label: 'No', value: 'no' }] }); yes = r?.button === 'yes'; }
    if (yes) { src.counters--; g.draw(p, 1); }
  },
  aiWorth: () => 1,
});
registerEffect('avernus65', {
  since: 65, describe: () => 'each player creates a Treasure for each descent counter',
  async resolve(g, p, src, e, ctx) { const n = src.named?.descent || 0; for (const q of g.order(p.idx)) if (!q.lost) await g.doEffect(q, src, { k: 'treasure', n }, ctx, 0); },
  aiWorth: () => 1,
});
registerEffect('swordHand65', {
  since: 65, describe: () => 'damage to that player equal to the cards in their hand',
  resolve(g, p, src, e, ctx) { const q = g.players[ctx.trig?.target ?? -1]; if (q && !q.lost && q.hand.length) { const n = q.hand.length; g.damagePlayer(q, n, src, false); g.log(`${g.cn(src)} deals ${n} damage to ${g.pn(q)}`, { kind: 'damage' }); } },
  aiWorth: () => 2,
});
registerEffect('sanctum65', {
  since: 65, describe: () => 'you may sacrifice this land to search for a colorless creature card',
  async resolve(g, p, src, e, ctx) {
    if (src.zone !== 'battlefield') return;
    let yes = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.land).length >= 8 && p.library.some((/** @type {any} */ o) => o.fx.type.creature && !(o.card.colors || []).length);
    if (human(g, p)) { const r = await p.agent.ui.ask(`${g.cn(src)}: sacrifice it to search for a colorless creature card?`, { buttons: [{ label: 'Sacrifice and search', value: 'yes', primary: true }, { label: 'No', value: 'no' }] }); yes = r?.button === 'yes'; }
    if (!yes) return;
    g.sacrifice(p, src);
    await g.doEffect(p, src, { k: 'tutor', types: ['creature'], subs26: [['colorless']] }, ctx, 0);
  },
  aiWorth: () => 1,
});

// Protean Hulk: any number of creature cards with total mana value 6 or less
registerEffect('hulk65', {
  since: 65, describe: e => `search for any number of creature cards with total mana value ${e.total} or less and put them onto the battlefield`,
  async resolve(g, p, src, e) {
    g.fire('search', { p: p.idx });
    let left = e.total;
    /** @type {any[]} */ const got = [];
    for (let k = 0; k < 20; k++) {
      const pool = p.library.filter((/** @type {any} */ o) => o.fx.type.creature && (o.card.cmc || 0) <= left && !got.includes(o));
      if (!pool.length) break;
      let o = null;
      if (human(g, p)) {
        const r = await p.agent.chooseCardsAsync(g, p, pool, 1, `${g.cn(src)}: choose a creature card (mana value ${left} or less in total left; cancel to stop)`);
        o = r === null ? p.agent.pickBest(g, pool) : r[0] || null;
      } else {
        const want = p.agent.pickTutor(g, p, { types: ['creature'], bf: true });
        o = want && pool.includes(want) ? want : p.agent.pickBest(g, pool);
      }
      if (!o) break;
      got.push(o); left -= o.card.cmc || 0;
    }
    if (g.opponents(p).some((/** @type {any} */ q) => q.battlefield.some((/** @type {any} */ o) => o.fx.searchHate))) { for (const o of got) g.move(o, 'exile'); g.shuffle65(p); return; }
    g.shuffle65(p);
    g.together(() => { for (const o of got) g.move(o, 'battlefield', { under: p.idx }); });
    g.log(`${g.pn(p)} puts ${got.length ? got.map(o => g.cn(o)).join(', ') : 'nothing'} onto the battlefield (${g.cn(src)})`, { kind: 'minor' });
    for (const o of got) if (o.zone === 'battlefield') g.trigger(o, 'etb');
  },
  aiWorth: () => 6,
});

registerEffect('teamProt65', {
  since: 65, describe: e => `creatures you control gain protection from ${e.q.length === 5 ? 'each color' : e.q.join(', ')} until end of turn`,
  resolve(g, p, src, e) { for (const o of p.battlefield) if (o.fx.type.creature) o.tempProt = { turn: g.turn, q: [...(o.tempProt?.turn === g.turn ? o.tempProt.q : []), ...e.q] }; g.log(`${g.cn(src)}: creatures ${g.pn(p)} controls gain protection from each color`, { kind: 'minor' }); },
  aiWorth: (g, p) => p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature).length * 0.5,
});

// Planeswalker abilities
registerEffect('ajani65', {
  since: 65, describe: () => 'with 15 life more than you started with, exile Ajani and each artifact and creature your opponents control',
  resolve(g, p, src) {
    if (p.life < (g.startLife || 40) + 15) { g.log(`${g.cn(src)}: ${g.pn(p)} doesn't have 15 more life than they started with`, { kind: 'minor' }); return; }
    const hit = [src, ...g.opponents(p).flatMap((/** @type {any} */ q) => q.battlefield.filter((/** @type {any} */ o) => o.fx.type.artifact || o.fx.type.creature))];
    g.together(() => { for (const o of hit) if (o.zone === 'battlefield') g.move(o, 'exile'); });
    g.log(`${g.cn(src)} exiles every artifact and creature ${g.pn(p)}'s opponents control`, { kind: 'removal' });
  },
  aiWorth: (g, p) => (p.life >= (g.startLife || 40) + 15 ? 5 + g.opponents(p).reduce((/** @type {number} */ s, /** @type {any} */ q) => s + q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature).length, 0) : -100),
});
registerEffect('emblem65', {
  since: 65, describe: () => 'emblem: creatures you control get +2/+2 and have flying',
  resolve(g, p, src, e) { (p.emblems65 ||= []).push(e.id); g.log(`${g.pn(p)} gets an emblem (${g.cn(src)})`, { kind: 'removal', rule: '114.1' }); },
  aiWorth: () => 10,
});
registerEffect('elk65', {
  since: 65, describe: () => 'target artifact or creature loses all abilities and becomes a green 3/3 Elk creature',
  targets: (g, p) => ({ objs: g.players.flatMap((/** @type {any} */ q) => q.battlefield).filter((/** @type {any} */ o) => (o.fx.type.artifact || o.fx.type.creature) && g.canTarget(p, o)) }),
  // (the AI: an opponent's best creature or artifact worth more than a 3/3, else its own Food or other small artifact)
  aiTarget: (g, p, e, objs) => {
    const v = (/** @type {any} */ o) => p.agent.value(g, o);
    const foe = objs.filter((/** @type {any} */ o) => o.controller !== p.idx).sort((/** @type {any} */ a, /** @type {any} */ b) => v(b) - v(a) || a.iid - b.iid)[0];
    const own = objs.filter((/** @type {any} */ o) => o.controller === p.idx && o.token && !(o.fx.type.creature && g.power(o) >= 3)).sort((/** @type {any} */ a, /** @type {any} */ b) => v(a) - v(b) || a.iid - b.iid)[0];
    return foe && (v(foe) > 6 || !own) ? foe : own || null;
  },
  resolve(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (!o || o.zone !== 'battlefield') return;
    // (a copy of the card with a new face; the printed card comes back when it leaves: zones.js leaveBattlefield, baseCard)
    const base = o.card, elk = ELK(g, base);
    if (!o.baseCard) o.baseCard = base;
    o.card = elk; o.fx = elk.fx;
    g.log(`${g.cn(src)}: ${g.cn(o)} becomes a green 3/3 Elk with no abilities`, { kind: 'removal', rule: '613.1' });
  },
  aiWorth: () => 4,
});
/** @param {any} g @param {any} base */
function ELK(g, base) {
  const art = !!base.fx.type.artifact, leg = !!base.fx.type.legendary;
  const v = { ...base, name: base.name, typeLine: `${leg ? 'Legendary ' : ''}${art ? 'Artifact ' : ''}Creature — Elk`, text: '', fullText: '', keywords: [], produced: [], power: '3', toughness: '3', colors: ['G'], backCard: null };
  v.fx = g.plainFx65(v);
  return v;
}
registerEffect('okoSwap65', {
  since: 65, describe: () => 'exchange control of your least valuable artifact or creature and target creature an opponent controls with power 3 or less',
  targets: (g, p) => ({ objs: g.opponents(p).flatMap((/** @type {any} */ q) => q.battlefield).filter((/** @type {any} */ o) => o.fx.type.creature && g.power(o) <= 3 && g.canTarget(p, o)) }),
  async resolve(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj, pool = p.battlefield.filter((/** @type {any} */ x) => (x.fx.type.artifact || x.fx.type.creature) && g.canTarget(p, x));
    if (!o || o.zone !== 'battlefield' || o.controller === p.idx || !pool.length) return;
    let mine = [...pool].sort((a, b) => p.agent.value(g, a) - p.agent.value(g, b) || a.iid - b.iid)[0];
    if (human(g, p) && pool.length > 1) { const [x] = await g.pickCards(p, pool, 1, `${g.cn(src)}: give which artifact or creature for ${g.cn(o)}?`); if (x) mine = x; }
    await g.doEffect(p, mine, { k: 'exchange', what: 'creature' }, { ...ctx, targets: [{ obj: o }] }, 0);
  },
  aiWorth: () => 3,
});
registerEffect('keepOneEach65', {
  since: 65, describe: () => 'each opponent keeps one permanent of each permanent type and sacrifices the rest',
  async resolve(g, p, src) {
    for (const q of g.opponents(p)) {
      const keep = new Set();
      for (const t of ['land', 'creature', 'artifact', 'enchantment', 'planeswalker', 'battle']) {
        const pool = q.battlefield.filter((/** @type {any} */ o) => o.fx.type[t]);
        if (!pool.length) continue;
        let k = [...pool].sort((a, b) => q.agent.value(g, b) - q.agent.value(g, a) || a.iid - b.iid)[0];
        if (human(g, q) && pool.length > 1) { const [x] = await g.pickCards(q, pool, 1, `${g.cn(src)}: keep which ${t}?`); if (x) k = x; }
        keep.add(k);
      }
      const rest = q.battlefield.filter((/** @type {any} */ o) => !keep.has(o));
      g.together(() => { for (const o of rest) if (o.zone === 'battlefield') g.sacrifice(q, o); });
      g.log(`${g.pn(q)} keeps ${keep.size} and sacrifices ${rest.length} (${g.cn(src)})`, { kind: 'removal' });
    }
  },
  aiWorth: () => 12,
});

// Heliod's Intervention: destroy X target artifacts and/or enchantments (picked as it resolves)
registerEffect('destroyX65', {
  since: 65, describe: () => 'destroy X target artifacts and/or enchantments',
  async resolve(g, p, src, e, ctx, tgt, X) {
    const n = X('X'), prev = g.targetSrc;
    g.targetSrc = src;
    /** @type {any[]} */ let pool;
    try { pool = g.players.flatMap((/** @type {any} */ q) => q.battlefield).filter((/** @type {any} */ o) => (o.fx.type.artifact || o.fx.type.enchantment) && g.canTarget(p, o)); } finally { g.targetSrc = prev; }
    const pick = human(g, p) ? await g.pickCards(p, pool, n, `${g.cn(src)}: choose up to ${n} artifacts and enchantments to destroy`) : pool.filter(o => o.controller !== p.idx).sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a) || a.iid - b.iid).slice(0, n);
    g.together(() => { for (const o of pick) if (o.zone === 'battlefield') g.destroy(o); });
    g.log(`${g.cn(src)} destroys ${pick.length} permanent${pick.length === 1 ? '' : 's'}`, { kind: 'removal' });
  },
  aiWorth: (g, p) => Math.min(3, g.opponents(p).flatMap((/** @type {any} */ q) => q.battlefield).filter((/** @type {any} */ o) => o.fx.type.artifact || o.fx.type.enchantment).length) * 2 - 1,
});
registerEffect('warriors65', {
  since: 65, describe: () => 'create a 1/1 red Warrior for each creature target player controls',
  targets: (g, p) => ({ players: g.alive().map((/** @type {any} */ q) => q.idx) }),
  async resolve(g, p, src, e, ctx, tgt) { const q = g.players[tgt?.player ?? -1]; if (q) await g.doEffect(p, src, TOKEN(q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature).length, 1, 1, 'red warrior'), ctx, 0); },
  aiWorth: (g) => Math.max(0, ...g.alive().map((/** @type {any} */ q) => q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature).length)),
});
// Weapons Manufacturing: "a colorless artifact token named Munitions with 'When this token leaves the battlefield, it deals
// 2 damage to any target.'"
registerEffect('munitions65', {
  since: 65, describe: () => 'create a Munitions artifact token (2 damage to any target when it leaves)',
  resolve(g, p, src) { g.createNamedArtifact65(p, 'Munitions', 'When ~ leaves the battlefield, it deals 2 damage to any target.', src); },
  aiWorth: () => 1.5,
});
