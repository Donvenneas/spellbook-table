// Rules 73 (seventh batch of the card audit, 2026-12-28): more words for the second reader, asked only for what the readers
// before it could not read, and only in games at rules 73 and later. play73.js plays what is new.
import { T } from './reader67.js';

/** @typedef {any} Env */
const C = (/** @type {string} */ t, x = {}) => ({ c: 'c67', t, ...x });
const YOU = { k: 'you' }, SELF = { k: 'ref', r: 'self' }, ATT = { k: 'ref', r: 'att' }, TURN = { c: 'c67', t: 'turn', you: true };
const N = (/** @type {string} */ w) => { const n = T.num(w); return typeof n === 'number' ? n : null; };
const all = (/** @type {any} */ f) => ({ k: 'all', f });

/** a line whose usual reading is wrong @param {string} s @returns {string} */
export const fix73 = s => s.replace(/^when ~ leaves the battlefield, return the exiled card to its owner's hand\.$/, 'when ~ leaves the battlefield, §heldback.');
/** the same words in the order the readers know (used on whole lines that can't be read as they are) @param {string} s @returns {string} */
export function norm73(s) {
  s = s.replace(/you choose (an? (?:[a-z]+ )*card) from it with (mana value \d+ or (?:less|greater))/, 'you choose $1 with $2 from it').replace(/((?!library)\b[a-z]+,? )and\/or ((?!one or more|other|another|graveyard|hand|battlefield|library)[a-z]+)/g, '$1or $2').replace(/their other creature types/g, 'their other types');
  if (/^•/.test(s)) s = s.replace(/ x can't be 0\.(?= |$)/, '');
  const m = s.match(/^(.*?)(reveal|look at) the top (\w+(?: plus one)?) cards of your library(?:, where x is ([^.]+?))?(?: and separate them into two piles\. an opponent chooses one of those piles\. put that pile|\. an opponent separates those cards into two piles\. put one pile) into your hand and the other (into your graveyard|on the bottom of your library in any order)\.(.*)$/);
  if (m) s = `${m[1]}${/separate them/.test(s) ? 'you separate' : 'an opponent separates'} the top (${m[4] || m[3]}) cards of your library into two piles, one for your hand and one ${/graveyard/.test(m[5]) ? 'for your graveyard' : 'for the bottom'}.${m[6]}`;
  return s;
}
/** more ends of a noun phrase @param {any} cut @param {any} f @param {(c: any) => void} cmp @param {Env} env */
export function filt73(cut, f, cmp, env) {
  const x68 = (/** @type {any} */ t) => { (f.x68 ||= []).push(t); };
  cut(/ with flash or haste$/, () => { x68({ t: 'flashHaste73' }); });
  cut(/ but don't own$/, () => { x68({ t: 'notOwn73' }); });
  void cmp; void env;
}
/** @param {string} s */
export function front73(s) { return s; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function noun73(s, env, pol) { void s; void env; void pol; return null; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function who73(s, env, pol) { void s; void env; void pol; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function amount73(s, env) {
  let m;
  if ((m = s.match(/^(\d+) minus (.+)$/))) { const b = T.amount(m[2], env); return b != null ? { n: 'less73', a: +m[1], b } : null; }
  if (/^the highest life total among players$/.test(s)) return { n: 'topLife73' };
  if ((m = s.match(/^(two|three|four) times x$/))) return { n: 'prod', a: T.num(m[1]), b: T.amount('x', env) };
  if (/^the amount of damage dealt to (?:it|~) this turn$/.test(s)) return { n: 'hurtN73' };
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function count73(s, env) {
  let m;
  if ((m = s.match(/^(.+?) plus the number of (.+)$/))) { const a = T.count(m[1], env), b = T.count(m[2], env); return a != null && b != null ? { n: 'sum71', a, b } : null; }
  if ((m = s.match(/^(.+?) that died under your control this turn$/))) { const f = T.filt(m[1], env); return f ? { n: 'myDead73', f } : null; }
  if (/^cards in the chosen player's graveyard$/.test(s)) return { n: 'chosenGy73' };
  if (/^times you descended this turn$/.test(s)) return { n: 'desc73' };
  if (/^players? who lost life this turn$/.test(s)) return { n: 'lostPl73' };
  if (/^(?:experience counters?) you have$/.test(s)) return { n: 'pctr', kind: 'experience', w: YOU };
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function cond73(s, env) {
  let m;
  if ((m = s.match(/^your devotion to (white|blue|black|red|green) and (white|blue|black|red|green) is (less than|at least) (\w+)$/)) && N(m[4])) return C('devo73', { cs: [T.COL[m[1]], T.COL[m[2]]], op: m[3] === 'less than' ? '<' : '>=', n: N(m[4]) });
  if ((m = s.match(/^there are (\w+) or more creature cards total in all graveyards$/)) && N(m[1])) return C('gyCre73', { n: N(m[1]) });
  if ((m = s.match(/^there are at least (\w+) (.+? cards) in your graveyard$/)) && N(m[1])) return T.cond(`there are ${m[1]} or more ${m[2]} in your graveyard`, env);
  if ((m = s.match(/^there are (\w+) or more (\w+) counters among (.+)$/)) && N(m[1])) { const f = T.filt(m[3], env); return f ? C('among73', { n: N(m[1]), kind: m[2], f }) : null; }
  if ((m = s.match(/^(\w+) or more (equipment|auras) are attached to (?:it|~)$/)) && N(m[1])) return C('worn73', { n: N(m[1]), w: m[2] === 'auras' ? 'aura' : 'equipment' });
  if (/^it's an extra turn$/.test(s)) return C('extra73');
  if (/^an opponent searched their library this turn$/.test(s)) return C('oppSearch73');
  if (/^you had another creature enter the battlefield under your control last turn$/.test(s)) return C('lastEnter73');
  if (/^(?:~|it) has an? (even|odd) number of counters on it$/.test(s)) return C('evenCtr73', { odd: / odd /.test(s) });
  if (/^~ has one or more loyalty counters on (?:him|her|it)$/.test(s)) return T.cond('~ has one or more loyalty counters on it', env) || C('ctr', { of: SELF, kind: 'loyalty', op: '>=', n: 1 });
  if (/^~ is the first spell you've cast this game$/.test(s)) return C('firstSpell73');
  return null;
}
/** @param {string} s @param {Env} env @returns {any[] | null} */
export function trigger73(s, env) {
  let m; s = s.replace(/^(?:when|whenever) /, '');
  if (/^you pay life$/.test(s)) return [{ ev: 'paid73' }];
  if ((m = s.match(/^you roll an? (\d+) or (\d+)$/))) return [+m[1], +m[2]].map(n => ({ ev: 'rolled', roll68: n }));
  if ((m = s.match(/^a player casts a (.*?)spell that targets only a single creature other than ~$/))) return [{ ev: 'cast', who: 'any', f: T.filt((m[1] + 'spell').trim(), env), iff68: C('oneAim73') }];
  if (/^equipped creature and at least one other creature attack$/.test(s)) return [{ ev: 'youAttack', iff68: C('attAndMore73') }];
  if ((m = s.match(/^(two|three) or more (.+? you control) attack$/)) && N(m[1])) { const f = T.filt(m[2], env); return f ? [{ ev: 'youAttack', f, n: N(m[1]) }] : null; }
  if ((m = s.match(/^a creature you control becomes tapped for the first time (?:each turn|during each of your turns)$/))) return [{ ev: 'tapped', f: { ctl: 'you', alts: [['creature']] }, iff68: C('firstTap73', { mine: /your turns/.test(s) }) }];
  if ((m = s.match(/^a (time) counter is removed from ~ while it's exiled$/))) return null;
  return null;
}
/** @param {string} s @param {Env} env @param {any[]} ops @param {string[]} ss @param {number} i @returns {any} */
export function rider73(s, env, ops, ss, i) { void ops; void ss; void i; return /^if a creature (?:an opponent controls )?would die this turn, exile it instead\.?$/.test(s) ? [clause73(s.replace(/\.$/, ''), env)] : null; }
/** @param {string} s @param {Env} env @returns {any} */
export function clause73(s, env) {
  let m;
  if ((m = s.match(/^you (?:gain )?control (?:of )?(target player|target opponent) during that player's next turn$/))) { const w = T.who(m[1], env, -1); return w ? { op: 'puppet73', w } : null; }
  if (/^after that turn, that player takes an extra turn$/.test(s)) return { op: 'puppetTurn73' };
  if ((m = s.match(/^(target .+?|it|~) becomes all colors(?: until end of turn)?$/))) { const on = T.noun(m[1], env, 1); return on ? { op: 'hues73', on } : null; }
  if ((m = s.match(/^(you separate|an opponent separates) the top \((.+?)\) cards of your library into two piles, one for your hand and one for (your graveyard|the bottom)$/))) { const n = N(m[2]) ?? (/ plus one$/.test(m[2]) ? { n: 'sum71', a: T.amount(m[2].replace(/ plus one$/, ''), env), b: 1 } : T.amount(m[2], env)); return n != null ? { op: 'piles73', n, by: m[1] === 'you separate' ? 'you' : 'opp', to: m[3] === 'the bottom' ? 'bottom' : 'graveyard' } : null; }
  if ((m = s.match(/^if a creature (an opponent controls )?would die this turn, exile it instead$/))) return { op: 'exileAll73', opp: !!m[1] };
  if (/^until your next turn, prevent all damage that would be dealt to you$/.test(s)) return { op: 'safe73' };
  if ((m = s.match(/^(.+?) loses? a third of (?:their|your) life, rounded up$/))) { const w = T.who(m[1], env, -1); return w ? { op: 'third73', w } : null; }
  if (/^lands you control gain all basic land types until end of turn$/.test(s)) return { op: 'basics73' };
  if ((m = s.match(/^the next (.*?)spell (of the chosen type )?you cast this turn can be cast as though it had flash$/))) { const f = T.filt((m[1] + 'spell').trim(), env); return f ? { op: 'nextFlash73', f, ...(m[2] ? { chosen: true } : {}) } : null; }
  return null;
}
/** @param {string} s @param {any} w @param {Env} env @returns {any} */
export function does73(s, w, env) { void s; void w; void env; return null; }
/** @param {any} on @param {string} s @param {Env} env @returns {any} */
export function acts73(on, s, env) { void on; void s; void env; return null; }
/** @param {any} op @param {string} q @param {Env} env @param {string[]} qs @returns {any} */
export function pred73(op, q, env, qs) { void op; void q; void env; void qs; return null; }
/** @param {string} s @param {any} type @returns {any} */
export function static73(s, type) {
  let m; const env = T.newEnv(), one = (/** @type {any} */ x) => ({ statics: [x] });
  const join = (/** @type {(any | null)[]} */ l) => (l.every(x => x?.statics) ? { statics: l.flatMap(x => x.statics) } : null);
  // "during your turn, as long as C, S": both conditions
  if ((m = s.match(/^during your turn, as long as ([^,]+), (.+)$/)) && !/ is an? \d/.test(m[2])) { const c = T.cond(m[1], env), r = T.statics(m[2].replace(/^it /, '~ '), type); if (c && !env.aims.length && r?.statics && r.statics.every((/** @type {any} */ x) => !x.cond)) return { statics: r.statics.map((/** @type {any} */ x) => ({ ...x, cond: C('and', { a: TURN, b: c }) })) }; }
  if ((m = s.match(/^(.+?) as long as (.+ attached to it)$/))) { const c = T.cond(m[2], env), r = T.statics(m[1], type); if (c && r?.statics && r.statics.every((/** @type {any} */ x) => !x.cond)) return { statics: r.statics.map((/** @type {any} */ x) => ({ ...x, cond: c })) }; }
  if ((m = s.match(/^enchanted creature loses all abilities and is an? (\w+) artifact creature with base power and toughness (\d+)\/(\d+) in addition to its other types$/)) && T.word(m[1])) return join([T.statics('enchanted creature loses all abilities', type), one({ s: 'types', on: ATT, words: [T.word(m[1]), 'artifact'] }), one({ s: 'base68', on: ATT, p: +m[2], t: +m[3] })]);
  if (/^as long as enchanted creature is face down, it can't be turned face up$/.test(s)) return one({ s: 'noFaceUp73' });
  // keywords given to cards in hand or in the graveyard
  if ((m = s.match(/^(during your turn, )?each (.+?) cards? in your (hand|graveyard) has (cycling|flashback|miracle|evoke|foretell|scavenge|dredge|encore) (\{[^}]+\}(?:\{[^}]+\})*|\d+)$/)) || (m = s.match(/^(during your turn, )?(.+?) cards in your (hand|graveyard) have (cycling|flashback|miracle|evoke|foretell|scavenge|dredge|encore) (\{[^}]+\}(?:\{[^}]+\})*|\d+)$/))) { const f = T.filt(m[2] + ' card', env); return f ? one({ s: 'card73', z: m[3], f, kw73: m[4], cost: m[5].toUpperCase(), ...(m[1] ? { cond: TURN } : {}) }) : null; }
  if ((m = s.match(/^(during your turn, )?each (.+?) cards? in your (hand|graveyard)(?: without foretell)? has (flashback|escape|scavenge|foretell|miracle|encore)(?: \{x\}, where x is its mana value)?(?:\. (?:the|its) (?:flashback|escape|scavenge|foretell|miracle) cost is equal to (?:that card's|the card's|its) mana cost(?: plus exile (\w+) other cards from your graveyard)?(?: reduced by \{(\d)\})?)?$/)) && (/cost is equal|mana value/.test(s))) {
    // (Underworld Breach has rules of its own since the first reader)
    if (/^each nonland card in your graveyard has escape/.test(s)) return null;
    const f = T.filt(m[2] + ' card', env); return f ? one({ s: 'card73', z: m[3], f, kw73: m[4], cost: m[4] === 'encore' ? 'mv' : 'own', ...(m[5] ? { n: N(m[5]) } : {}), ...(m[6] ? { less: +m[6] } : {}), ...(m[1] ? { cond: TURN } : {}) }) : null; }
  // tokens
  if ((m = s.match(/^if one or more tokens would be created under your control, those tokens plus an? (?:(\d+)\/(\d+) (.+?) creature|(mutagen|food|clue|map|treasure)) token(?: with (.+?))? (?:is|are) created instead$/))) return one({ s: 'plusTok73', ...(m[4] ? { kind: m[4] } : { spec: { p: +m[1], t: +m[2], desc: m[3], kw: m[5] ? T.kwords(m[5]) || [] : [] } }) });
  if ((m = s.match(/^if one or more (artifact|creature) tokens would be created under your control, that many (\d+)\/(\d+) (.+?) creature tokens(?: with (.+?))? are created instead$/))) return one({ s: 'swapTok73', of: m[1], spec: { p: +m[2], t: +m[3], desc: m[4], kw: m[5] ? T.kwords(m[5]) || [] : [] } });
  // drawing, damage, life
  if (/^each player can't draw more than one card each turn$/.test(s)) return one({ s: 'oneDraw73' });
  if (/^if you would draw a card, exile the top two cards of your library instead\. you may play those cards this turn$/.test(s)) return one({ s: 'exDraw73', n: 2, play: true });
  if (/^if you would draw a card, exile the top card of your library face down instead$/.test(s)) return one({ s: 'exDraw73', n: 1 });
  if (/^if a source would deal damage to you, prevent that damage and put an incarnation counter on ~$/.test(s)) return one({ s: 'lives73' });
  if ((m = s.match(/^if another source you control would deal noncombat damage to a permanent or player, it deals that much damage plus (\d) to that permanent or player instead$/))) return one({ s: 'plusDmg73', n: +m[1] });
  if (/^as long as you have 0 or less life, all damage is dealt to you as though its source had infect$/.test(s)) return one({ s: 'unlife73' });
  if ((m = s.match(/^if an? (.+?) you control would deal combat damage to a player, instead that player mills that many cards$/))) { const f = T.filt(m[1], env); return f ? one({ s: 'millHit73', f }) : null; }
  if ((m = s.match(/^if you control a creature, damage that would reduce your life total to less than 1 reduces it to 1 instead$/))) { const r = T.statics('damage that would reduce your life total to less than 1 reduces it to 1 instead', type); return r?.statics ? { statics: r.statics.map((/** @type {any} */ x) => ({ ...x, cond: T.cond('you control a creature', env) })) } : null; }
  // casting and untapping
  if (/^players can cast spells only during their own turns$/.test(s)) return one({ s: 'ownTurn73' });
  if ((m = s.match(/^(?:as long as ~ is untapped, )?players can't untap more than (one|two) (permanent|creature)s? during their untap steps$/))) return one({ s: 'untapCap73', n: N(m[1]), w: m[2], ...(/^as long as ~ is untapped/.test(s) ? { cond: T.cond('~ is untapped', env) } : {}) });
  if ((m = s.match(/^each (.+? spell) (you cast|your opponents cast) (with .+?) costs? \{(\d)\} (less|more) to cast$/)) || (m = s.match(/^(.+? spell)s (you cast|your opponents cast) (with .+?) cost \{(\d)\} (less|more) to cast$/))) { const f = T.filt(`${m[1]} ${m[3]}`, env); return f ? one({ s: 'cost', f, n: (m[5] === 'more' ? 1 : -1) * +m[4], who: /you cast/.test(m[2]) ? 'you' : 'opp' }) : null; }
  if ((m = s.match(/^the first (.+?) spell (with .+? )?you cast during each of your turns costs \{(\d)\} less to cast$/))) { const f = T.filt(`${m[1]} spell${m[2] ? ' ' + m[2].trim() : ''}`, env); return f ? one({ s: 'cost', f, n: -m[3], who: 'you', nth68: 1, cond: TURN }) : null; }
  if ((m = s.match(/^if (.+?), ~ costs \{(\d+)\} less to cast$/))) { const c = T.cond(m[1], env); return c && !env.aims.length ? one({ s: 'selfCost', n: +m[2], cond: c }) : null; }
  if ((m = s.match(/^equip abilities you activate of other equipment cost \{(\d)\} less to activate$/))) return one({ s: 'equipOther73', n: +m[1] });
  if ((m = s.match(/^planeswalkers' loyalty abilities you activate cost an additional \[\+1\] to activate$/))) return one({ s: 'loyal73' });
  if ((m = s.match(/^you may look at an additional (one|two|three) cards? each time you surveil$/))) return one({ s: 'surveil73', n: N(m[1]) });
  if (/^your devotion to each color and each combination of colors is increased by one$/.test(s)) return one({ s: 'altar73' });
  if (/^you may play lands from the top of your library$/.test(s.replace(/^as long as .+?, /, ''))) { const c = s.match(/^as long as (.+?), you may/); const k = c ? T.cond(c[1], env) : null; return c && !k ? null : one({ s: 'top72', lands: true, f: { alts: [['land', 'spell']] }, ...(k ? { cond: k } : {}) }); }
  // counters as permanents enter
  if ((m = s.match(/^(each planeswalker you control|.+?s you control) enters? with an additional loyalty counter on (?:it|them)$/))) { const f = T.filt(m[1].replace(/^each /, ''), env); return f ? one({ s: 'moreIn70', f, kind73: 'loyalty' }) : null; }
  if ((m = s.match(/^(other .+? you control) enters? with an additional \+1\/\+1 counter on (?:it|them) for each (.+)$/))) { const f = T.filt(m[1], env), n = T.count(m[2], env); return f && n != null ? one({ s: 'moreIn70', f, n73: n }) : null; }
  // what it is
  if ((m = s.match(/^during your turn, (?:as long as (.+?), )?(?:he|she|it|~)'?s? (?:is )?an? (\d+)\/(\d+) (.+?) creature(?: (?:and|that) has (.+?))?$/))) {
    const c0 = m[1] ? T.cond(m[1], env) : null; if (m[1] && !c0) return null; const c = c0 ? C('and', { a: TURN, b: c0 }) : TURN, kw = m[5] ? T.kwords(m[5]) : [], w = m[4].split(' ').map(x => T.word(x)); if (!kw || !w.every(Boolean)) return null;
    return { statics: [{ s: 'types', on: SELF, words: [...w, 'creature'], cond: c }, { s: 'base68', on: SELF, p: +m[2], t: +m[3], cond: c }, ...(kw.length ? [{ s: 'mod', on: SELF, kw, cond: c }] : [])] };
  }
  if ((m = s.match(/^as long as ~ has (\w+) or more \+1\/\+1 counters on it, it's a 0\/0 creature in addition to its other types(?: and it has (.+?))?$/)) && N(m[1])) { const c = C('ctr', { of: SELF, kind: '+1/+1', op: '>=', n: N(m[1]) }), r = m[2] ? T.statics(`~ has ${m[2]}`, type) : { statics: [] }; return r?.statics ? { statics: [{ s: 'types', on: SELF, words: ['creature'], cond: c }, { s: 'base68', on: SELF, p: 0, t: 0, cond: c }, ...r.statics.map((/** @type {any} */ x) => ({ ...x, cond: c }))] } : null; }
  if ((m = s.match(/^enchanted creature is legendary, gets \+(\d)\/\+(\d), and has (.+)$/))) return join([one({ s: 'types', on: ATT, words: ['legendary'] }), T.statics(`enchanted creature gets +${m[1]}/+${m[2]} and has ${m[3]}`, type)]);
  if ((m = s.match(/^(each creature you control but don't own|.+? you control) gets? \+(\d)\/\+(\d), (?:has|have) (.+?), and (?:is|are) (?:an? )?([a-z]+?)s? in addition to (?:its|their) other types$/)) && T.word(m[5])) { const f = T.filt(m[1].replace(/^each /, ''), env), kw = T.kwords(m[4]); return f && kw ? { statics: [{ s: 'mod', on: all(f), p: +m[2], t: +m[3], kw }, { s: 'types', on: all(f), words: [T.word(m[5])] }] } : null; }
  if ((m = s.match(/^(.+? you control) are the chosen creature type in addition to their other types$/))) { const f = T.filt(m[1], env); return f ? one({ s: 'types', on: all(f), words: ['§chosen'] }) : null; }
  if ((m = s.match(/^~ isn't a creature unless (.+)$/)) || (m = s.match(/^as long as (.+?), ~ isn't a creature$/))) { const c = T.cond(m[1], env); return c ? one({ s: 'asleep73', c: / unless /.test(s) ? C('not', { a: c }) : c }) : null; }
  if ((m = s.match(/^~ has (hexproof|shroud|indestructible) unless it's attacking or blocking$/))) return one({ s: 'mod', on: SELF, kw: [m[1]], cond: C('not', { a: C('or', { a: C('is', { of: SELF, f: { alts: [['attacking']] } }), b: C('is', { of: SELF, f: { alts: [['blocking']] } }) }) }) });
  if ((m = s.match(/^~'s power and toughness are each equal to (.+)$/))) { const a = T.amount(m[1], env); return a != null && !env.aims.length ? one({ s: 'base68', on: SELF, p: a, t: a }) : null; }
  if ((m = s.match(/^~'s power is equal to (.+?) and its toughness is equal to that number plus 1$/))) { const a = T.amount(m[1], env); return a != null ? one({ s: 'base68', on: SELF, p: a, t: { n: 'sum71', a, b: 1 } }) : null; }
  if (/^~ can't attack during extra turns$/.test(s)) return one({ s: 'mod', on: SELF, cant: 'attack', cond: C('extra73') });
  if ((m = s.match(/^~ can't (attack|block|attack or block) unless (.+)$/))) { const c = T.cond(m[2].replace(/^it has/, '~ has'), env); return c && !env.aims.length ? one({ s: 'mod', on: SELF, cant: m[1], cond: C('not', { a: c }) }) : null; }
  if ((m = s.match(/^(.+? you control) have protection from ([a-z]+s)$/)) && T.word(m[2].replace(/s$/, ''))) { const f = T.filt(m[1], env), w = T.word(m[2]); return f && w ? one({ s: 'mod', on: all(f), prot70: [{ alts: [[w]] }] }) : null; }
  if (/^~ can't be sacrificed$/.test(s)) return one({ s: 'keep73' });
  if ((m = s.match(/^if a triggered ability of another shrine you control triggers while you control six or more shrines, that ability triggers an additional time$/))) return one({ s: 'twice68', w: 'shrine73' });
  // dying creatures of the opponents
  if ((m = s.match(/^if a (nontoken )?creature an opponent controls would die, instead exile (?:that card|it) and (create .+|put an? (\w+) counter on it)$/))) { const e = m[3] ? null : T.effects(m[2] + '.'); return m[3] || e ? one({ s: 'dieExile', on: all({ ctl: 'opp', alts: [[...(m[1] ? ['nontoken'] : []), 'creature']] }), then73: m[3] ? { ctr: m[3] } : { e } }) : null; }
  return null;
}
/** @param {string} s @param {any} type @returns {any} */
export function line73(s, type) {
  let m; const cut = (/** @type {string} */ x) => T.line(x, type);
  if (/^(?:if you would draw|if a source would|(?:during your turn, )?each .+? has (?:flashback|escape|scavenge|foretell|miracle)\.)/.test(s)) { const r = static73(s.replace(/\.$/, ''), type); if (r) return r; }
  // ward with another price (702.21)
  if ((m = s.match(/^((?:[a-z ]+, )*)ward—(.+?)\.?$/))) { const w = ward73(m[2]), k = m[1] ? T.kwords(m[1].replace(/, $/, '')) : []; if (w && k) return { set69: { ward73: w, ward: 0 }, ...(k.length ? { kws: k } : {}) }; }
  // "flying, lifelink, protection from vampires", "lifelink, hexproof from instants"
  if ((m = s.match(/^((?:[a-z ]+, )*)protection from ([a-z]+s)\.?$/)) && m[1] && T.word(m[2].replace(/s$/, ''))) { const k = T.kwords(m[1].replace(/, $/, '')); return k ? { kws: k, statics: [{ s: 'mod', on: SELF, prot70: [{ alts: [[T.word(m[2])]] }] }] } : null; }
  if ((m = s.match(/^((?:[a-z ]+, )+)(hexproof from .+?)\.?$/))) { const k = T.kwords(m[1].replace(/, $/, '')), r = cut(m[2]); return k && r?.statics ? { ...r, kws: k } : null; }
  if (/^if ~ is the first spell you've cast this game, you may cast it without paying its mana cost\.?$/.test(s)) return { alt: { cost: '', tag: 'first spell', cond: C('firstSpell73') } };
  // morph with another price (702.37)
  if ((m = s.match(/^morph—(.+?)\.?$/))) { const w = price73(m[1]); return w ? { set69: { morph: { cost: '{0}', price73: w } } } : null; }
  // behold (701.4): choose a permanent you control or reveal a card from your hand
  if ((m = s.match(/^as an additional cost to cast ~, behold an? (\w+)(?: or pay (\{\d\})| (and exile it))\.?$/)) && T.word(m[1])) { const w = T.word(m[1]); return { or: [{ text: `behold a ${m[1]}`, reveal: { alts: [[w, 'card']], zone: 'hand', zoneOf: 'you' }, beh73: { alts: [[w]] }, ...(m[3] ? { exile73: true } : {}) }, ...(m[2] ? [{ mana: m[2], text: `pay ${m[2]}` }] : [])] }; }
  if ((m = s.match(/^spend only (white|blue|black|red|green) mana on x\.?$/))) return { set69: { xOnly73: T.COL[m[1]] } };
  if ((m = s.match(/^(.+?\.) spend only (white|blue|black|red|green) mana on x\.$/))) { const r = cut(m[1]); return r ? { ...r, set69: { ...r.set69, xOnly73: T.COL[m[2]] } } : null; }
  if ((m = s.match(/^you may reveal ~ from your opening hand\. if you do, (?:at the beginning of (the|your) first (upkeep|main phase)(?: of the game)?, (.+)|(.+) at the beginning of your first upkeep\.)$/))) { const e = T.effects(m[3] || m[4] + '.'); return e ? { set69: { open73: { when: m[2] === 'main phase' ? 'your next main phase' : m[1] === 'the' ? "the next turn's upkeep" : 'your next upkeep', ops: e.flatMap((/** @type {any} */ x) => x.ops || []) } } } : null; }
  // cycling for something other than mana (702.29a)
  if ((m = s.match(/^cycling—(pay (\d+) life|sacrifice an? (land|creature|artifact))\.?$/))) return { set69: { cycling: { cost: '{0}', land: null, ...(m[2] ? { life73: +m[2] } : { sac73: m[3] }) } } };
  if (/^artifact landcycling (\{\d\})\.?$/.test(s)) return null;
  if (/^vanishing\.?$/.test(s)) return { set69: { kwN: { vanishing: true } } };
  if (/^cumulative upkeep—add \{r\}\.?$/.test(s)) return { set69: { cumulative: { add73: 'R' } } };
  if (/^cumulative upkeep—sacrifice a creature\.?$/.test(s)) return { set69: { cumulative: { sac73: 'creature' } } };
  if ((m = s.match(/^((?:~ enters tapped if|if) you control two or more other lands(?:, ~ enters tapped)?)\.?$/))) return { statics: [{ s: 'enterTapped', cond: C('cmp', { a: T.amount('the number of other lands you control', T.newEnv()), op: '>=', b: 2 }) }] };
  void cut; return null;
}
/** the price of a morph @param {string} t @returns {any} */
function price73(t) {
  let m; const w = ward73(t), env = T.newEnv(); if (w) return w;
  if ((m = t.match(/^pay (\d+) life$/))) return { k: 'life', n: +m[1], t };
  if ((m = t.match(/^reveal an? (.+ card) in your hand$/))) { const f = T.filt(m[1], env); return f ? { k: 'reveal', n: 1, f, t } : null; }
  if ((m = t.match(/^return (an?|two) (\w+) you control to (?:its|their) owner's hand$/))) { const f = T.filt(m[2].replace(/s$/, ''), env); return f ? { k: 'back', n: N(m[1] === 'an' ? 'a' : m[1]), f, t } : null; }
  if ((m = t.match(/^sacrifice another (.+)$/))) { const f = T.filt(m[1], env); return f ? { k: 'sac', n: 1, f, t } : null; }
  return null;
}
/** the price of ward: { k, n, f } or null @param {string} t @returns {any} */
export function ward73(t) {
  let m; const env = T.newEnv();
  if ((m = t.match(/^sacrifice (an?|two|three|four) (.+)$/))) { const f = T.filt(m[2].replace(/^(.+?)s?( with .+)?$/, (_, a, b) => a + (b || '')), env); return f ? { k: 'sac', n: N(m[1] === 'an' ? 'a' : m[1]), f, t } : null; }
  if ((m = t.match(/^discard (an?) (card|.+? card)( at random)?$/))) { const f = m[2] === 'card' ? null : T.filt(m[2], env); return m[2] === 'card' || f ? { k: 'discard', n: 1, f, rand: !!m[3], t } : null; }
  if ((m = t.match(/^blight (\d)$/))) return { k: 'blight', n: +m[1], t };
  if ((m = t.match(/^(?:you )?get (\w+) poison counters$/)) && N(m[1])) return { k: 'poison', n: N(m[1]), t };
  if ((m = t.match(/^collect evidence (\d+)$/))) return { k: 'evidence', n: +m[1], t };
  if ((m = t.match(/^waterbend \{(\d)\}$/))) return { k: 'bend', n: +m[1], t };
  if ((m = t.match(/^(discard a card) or pay \{(\d)\}$/))) return { k: 'discard', n: 1, f: null, orPay: +m[2], t };
  if (/^pay life equal to (?:this creature's|~'s|its|[a-z]+'s) power$/.test(t)) return { k: 'lifePower', n: 0, t };
  return null;
}
