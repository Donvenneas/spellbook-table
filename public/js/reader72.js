// Rules 72 (sixth batch of the card audit, 2026-12-28): more words for the second reader, asked only for what the readers
// before it could not read, and only in games at rules 72 and later. play72.js plays what is new.
import { T } from './reader67.js';

/** @typedef {any} Env */
const C = (/** @type {string} */ t, x = {}) => ({ c: 'c67', t, ...x });
const YOU = { k: 'you' }, SELF = { k: 'ref', r: 'self' }, THAT = { k: 'ref', r: 'that' }, IT = { k: 'ref', r: 'it' };

/** more ends of a noun phrase @param {any} cut @param {any} f @param {(c: any) => void} cmp @param {Env} env */
export function filt72(cut, f, cmp, env) {
  const x68 = (/** @type {any} */ t) => { (f.x68 ||= []).push(t); };
  cut(/ (?:that's |that is |that are )?enchanted by an aura$/, () => { if (f.ctl !== 'you') return false; f.ctl = null; x68({ t: 'myAura71' }); });
  cut(/ blocking or$/, () => { if (!f.blkBySelf) return false; f.blkBySelf = false; x68({ t: 'fightMe72' }); });
  cut(/ that doesn't have the same name as another permanent$/, () => { x68({ t: 'oneName72' }); });
  cut(/ that entered this turn$/, () => { x68({ t: 'new72' }); });
  cut(/ with toughness greater than its power$/, () => { x68({ t: 'thick72' }); });
  void cmp; void env;
}
/** @param {string} s */
export function front72(s) { return s; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function noun72(s, env, pol) { void s; void env; void pol; return null; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function who72(s, env, pol) { void s; void env; void pol; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function amount72(s, env) {
  let m;
  if ((m = s.match(/^(the number of .+?) plus (the number of .+)$/))) { const a = T.amount(m[1], env), b = T.amount(m[2], env); return a == null || b == null ? null : { n: 'sum71', a, b }; }
  if ((m = s.match(/^(the number of .+?) or (the number of .+?), whichever is greater$/))) { const a = T.amount(m[1], env), b = T.amount(m[2], env); return a == null || b == null ? null : { n: 'max72', a, b }; }
  if (/^the greatest mana value among (?:your commanders|commanders you control)$/.test(s)) return { n: 'cmdMv72' };
  if (/^the amount of mana spent to cast (?:~|her|him|it)$/.test(s)) return { n: 'spent72' };
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function count72(s, env) {
  let m;
  if (/^players? who (?:has|have) lost the game$/.test(s)) return { n: 'lostPl72' };
  if ((m = s.match(/^(cards? .+?|.+?) or (cards? .+?|.+?), whichever is greater$/))) { const a = T.count(m[1], env), b = T.count(m[2], env); return a == null || b == null ? null : { n: 'max72', a, b }; }
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function cond72(s, env) {
  let m;
  if ((m = s.match(/^the roll is (\d+) to (\d+)$/))) return C('roll72', { lo: +m[1], hi: +m[2] });
  if ((m = s.match(/^there are (\w+) or more counters among (.+)$/)) && typeof T.num(m[1]) === 'number') { const f = T.filt(m[2], env); return f ? C('ctrs72', { f, n: T.num(m[1]) }) : null; }
  if (/^your life total is less than your starting life total$/.test(s)) return C('life72', { op: '<', by: 0 });
  if (/^your life total is greater than your starting life total$/.test(s)) return C('life72', { op: '>', by: 0 });
  if ((m = s.match(/^your life total is at least (\d+) greater than your starting life total$/))) return C('life72', { op: '>=', by: +m[1] });
  if (/^you(?:'ve| have) paid or lost four or more \{e\} this turn$/.test(s)) return null;
  return null;
}
/** @param {string} s @param {Env} env @returns {any[] | null} */
export function trigger72(s, env) {
  let m; s = s.replace(/^(?:when|whenever) /, '');
  if (/^~ enters during the declare attackers step$/.test(s)) return [{ ev: 'enter', self: true, iff68: C('atkStep72') }];
  if (/^at the beginning of enchanted (?:player|opponent)'s end step$/.test(s)) return [{ ev: 'endStep', whose: 'attpl' }];
  if (/^a creature an opponent controls is exiled from the battlefield$/.test(s)) return [{ ev: 'leave', f: { ctl: 'opp', alts: [['creature']] }, tos68: ['exile'] }];
  if (/^the final chapter ability of a saga you control resolves$/.test(s)) return [{ ev: 'final72' }];
  if (/^you lose control of ~$/.test(s)) return [{ ev: 'lostCtl72' }, { ev: 'leave', self: true }];
  if (/^you foretell a card$/.test(s)) return [{ ev: 'foretold72' }];
  if (/^you activate a ninjutsu ability$/.test(s)) return [{ ev: 'ninja72' }];
  if (/^you untap one or more permanents during your untap step$/.test(s)) return [{ ev: 'untapStep72' }];
  if (/^one or more creatures you control fight or become blocked$/.test(s)) return [{ ev: 'blocked', f: { ctl: 'you', alts: [['creature']] }, once: true }, { ev: 'fought72', f: { ctl: 'you', alts: [['creature']] }, once: true }];
  if ((m = s.match(/^you cast (a|an) (.*?)spell with (cascade|convoke|flashback)$/))) { const f = T.filt((m[2] + 'spell').trim(), env); return f ? [{ ev: 'cast', who: 'you', f, iff68: C('spellKw72', { kw: m[3] }) }] : null; }
  if (/^an opponent mills a nonland card$/.test(s)) return [{ ev: 'milled72' }];
  void env; return null;
}
/** @param {string} s @param {Env} env @param {any[]} ops @param {string[]} ss @param {number} i @returns {any} */
export function rider72(s, env, ops, ss, i) {
  const prev = ops[ops.length - 1]; if (!prev) return null; void env; void ss; void i;
  if (/^(?:it's|that land is) an island in addition to its other types for as long as it has a flood counter on it$/.test(s) && T.findOp(prev, ['ctr'])?.kind === 'flood') return [{ op: 'flood72' }];
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function clause72(s, env) {
  let m;
  if (/^~ deals x damage divided evenly, rounded down, among any number of targets$/.test(s)) { const g = env.aims.length, i = [0, 1, 2, 3, 4, 5].map(k => T.addAim(env, { any: true, grp: g, ...(k ? { up: true } : {}) }, -1)); return { op: 'even72', i }; }
  if ((m = s.match(/^(you gets? an emblem with ")(.+?)" and "(.+)"$/))) { const l = [m[2], m[3]].map(x => T.clause(`you get an emblem with "${x}"`, env)); return l.every(Boolean) ? l.flat() : null; }
  if ((m = s.match(/^you get an emblem with "(.+? you control have (?:[a-z, ]+ and )?)'(.+)'\.?"$/))) { const r = T.statics(`${m[1]}"${m[2].replace(/\bthis (?:land|creature)\b/g, '~')}"`, {}); return r?.statics ? { op: 'emblem68', w: YOU, fx: { st67: r.statics } } : null; }
  if ((m = s.match(/^(choose target .+?), then (roll a d\d+)$/))) { const a = T.sentence(m[1], env, []), b = a && T.clause(m[2], env); return b ? [a, b].flat() : null; }
  // a die-roll table: "row72 1 9: draw two cards¶ you gain 3 life" (cards67.js makes the rows)
  if ((m = s.match(/^row72 (\d+) (\d+): (.+)$/))) {
    /** @type {any[]} */ const ops = []; for (const x of m[3].split('¶').map(y => y.trim()).filter(Boolean)) { const r = T.sentence(x, env, ops); if (!r) return null; ops.push(...r); }
    return ops.length ? { op: 'if', c: C('roll72', { lo: +m[1], hi: +m[2] }), then: ops } : null;
  }
  if (/^until end of turn, permanents your opponents control lose hexproof, indestructible, protection, shroud, and ward$|^permanents your opponents control lose hexproof, indestructible, protection, shroud, and ward until end of turn$/.test(s)) return { op: 'bareOpps72' };
  if ((m = s.match(/^(target .+?|it|~) gains all creature types until end of turn$/))) { const on = T.noun(m[1], env, 1); return on ? { op: 'types72', on, all: true } : null; }
  if ((m = s.match(/^(target .+?) loses all creature types until end of turn$/))) { const on = T.noun(m[1], env, -1); return on ? { op: 'types72', on } : null; }
  if ((m = s.match(/^you and (that player|target opponent|target player) each (.+)$/))) { const w = T.who(m[1], env, 1), a = w && T.does(m[2], YOU, env), b = a && T.does(m[2], w, env); return b ? [a, b].flat() : null; }
  return null;
}
/** @param {string} s @param {any} w @param {Env} env @returns {any} */
export function does72(s, w, env) { void s; void w; void env; return null; }
/** @param {any} on @param {string} s @param {Env} env @returns {any} */
export function acts72(on, s, env) { void on; void s; void env; return null; }
/** @param {any} op @param {string} q @param {Env} env @param {string[]} qs @returns {any} */
export function pred72(op, q, env, qs) { void op; void q; void env; void qs; return null; }
/** @param {string} s @param {any} type @returns {any} */
export function static72(s, type) {
  let m; const env = T.newEnv(), one = (/** @type {any} */ x) => ({ statics: [x] });
  const both = (/** @type {string[]} */ l) => { const r = l.map(x => T.statics(x, type)); return r.every(x => x?.statics) ? { statics: r.flatMap(x => x.statics) } : null; };
  // casting and activating
  if (/^during your turn, you may activate equip abilities any time you could cast an instant$/.test(s)) return one({ s: 'equipFast72' });
  if (/^you may pay \{0\} rather than pay the equip cost of the first equip ability you activate during each of your turns$/.test(s)) return one({ s: 'equipFree72' });
  if (/^you may activate loyalty abilities of (~|planeswalkers you control) on any player's turn any time you could cast an instant$/.test(s)) return one({ s: 'loyFast72', self: /of ~/.test(s) });
  if (/^as long as ~ entered this turn, you may activate (?:her|his|its) loyalty abilities any time you could cast an instant$/.test(s)) return one({ s: 'loyFast72', self: true, fresh: true });
  if ((m = s.match(/^you may cast ~ as though it had flash if it targets (.+)$/))) { const f = T.filt(m[1].replace(/^an? /, ''), env); return f ? one({ s: 'flashAim72', f }) : null; }
  if ((m = s.match(/^any player may cast (.*?)spells as though they had flash$/))) { const f = T.filt((m[1] + 'spell').trim(), env); return f ? one({ s: 'flashAll72', f }) : null; }
  if ((m = s.match(/^(ninjutsu abilities|unlock costs|sneak abilities) you (?:activate|pay) cost \{(\d)\} less(?: to activate)?$/)) && !/sneak/.test(m[1])) return one({ s: /ninj/.test(m[1]) ? 'ninjaLess72' : 'unlockLess72', n: +m[2] });
  if ((m = s.match(/^each creature card in your hand has ninjutsu ((?:\{[^}]+\})+)$/))) return one({ s: 'ninjaAll72', cost: m[1].toUpperCase() });
  if ((m = s.match(/^each creature card in your hand has cycling ((?:\{[^}]+\})+)$/))) return null;
  if ((m = s.match(/^activated abilities of (.+?) cost \{x\} less to activate, where x is ~'s power(?:\. this effect can't reduce the mana in that cost to less than one mana)?$/))) { const f = T.filt(m[1], env); return f ? one({ s: 'abLess72', f, by: 'power' }) : null; }
  if ((m = s.match(/^the first activated ability of an? (.+?) you activate each turn costs \{(\d)\} less to activate$/))) { const f = T.filt(m[1], env); return f ? one({ s: 'abLess72', f, n: +m[2], first: true }) : null; }
  if (/^players can't pay life or sacrifice (creatures|nonland permanents) to cast spells or activate abilities$/.test(s)) return one({ s: 'noPay72', w: /creatures/.test(s) ? 'creature' : 'nonland' });
  if (/^each spell that would cost less than three mana to cast costs three mana to cast$/.test(s.replace(/^as long as ~ is untapped, /, ''))) return one({ s: 'three72', ...(/^as long as ~ is untapped/.test(s) ? { cond: T.cond('~ is untapped', env) } : {}) });
  if (/^the first spell you cast each turn has cascade$/.test(s)) return one({ s: 'casc72' });
  if ((m = s.match(/^you may cast (.+?) from the top of your library$/))) { const f = T.filt(m[1], env); return f ? one({ s: 'top72', f }) : null; }
  if ((m = s.match(/^once each turn, you may cast an? (.+?) from the top of your library$/))) { const f = T.filt(m[1], env); return f ? one({ s: 'top72', f, once: true }) : null; }
  if (/^you may play cards from the top of your library$/.test(s.replace(/^as long as you've cast a spell this turn, /, ''))) return one({ s: 'top72', lands: true, f: { alts: [['spell']] }, ...(/^as long/.test(s) ? { cast: true } : {}) });
  // dice, coins, energy
  if (/^if you would roll one or more dice, instead roll that many dice plus one and ignore the lowest roll$/.test(s)) return one({ s: 'dice72' });
  if (/^if you would flip a coin, instead flip two coins and ignore one$/.test(s)) return one({ s: 'coins72' });
  if ((m = s.match(/^if you would get one or more \{e\} ?, you get (that many plus one|twice that many) \{e\} instead$/))) return one({ s: 'energy72', x2: /twice/.test(m[1]) });
  if (/^if you would draw a card while you have no cards in hand, draw two cards instead$/.test(s)) return one({ s: 'draw72' });
  if ((m = s.match(/^if you would gain life while you have (\d+) or less life, you gain twice that much life instead$/))) return one({ s: 'gain72', n: +m[1] });
  // damage
  if ((m = s.match(/^~ doesn't untap during your untap step (?:if|as long as) (.+)$/))) { const c = T.cond(m[1].replace(/^it /, '~ '), env); return c ? one({ s: 'noUntap', on: SELF, cond: c }) : null; }
  if (/^you may play lands and cast permanent spells from your graveyard$/.test(s)) return one({ s: 'gyAll72' });
  if (/^untap all permanents you control during each other player's untap step$/.test(s) || /^untap all permanents you control during each opponent's untap step$/.test(s)) return one({ s: 'untapOth69', f: { alts: [['permanent']] } });
  if (/^creatures with power greater than the number of cards in your hand can't attack$/.test(s)) return one({ s: 'bridge72' });
  if (/^~ costs \{x\} less to cast, where x is the difference$/.test(s.replace(/^if your life total is less than your starting life total, /, ''))) return one({ s: 'selfCost', n: 1, per: { n: 'lifeGap72' } });
  if (/^enchanted creature's controller may have it assign its combat damage as though it weren't blocked$/.test(s)) return one({ s: 'trampleAll', on: { k: 'ref', r: 'att' } });
  if ((m = s.match(/^you may cast ~ from your graveyard as long as (.+)$/))) { const c = T.cond(m[1], env); return c ? one({ s: 'gySelf72', c }) : null; }
  if (/^as a historic permanent you control enters, it becomes a 7\/7 dinosaur creature in addition to its other types$/.test(s)) return one({ s: 'dino72' });
  if ((m = s.match(/^(?:as long as it's your turn, )?spells your opponents cast (during your turn )?cost \{(\d)\} more to cast$/))) return one({ s: 'cost', f: { alts: [['spell']] }, n: +m[2], who: 'opp', ...(m[1] || /^as long/.test(s) ? { cond: { c: 'c67', t: 'turn', you: true } } : {}) });
  if (/^~ can't be attacked as long as it's attached to a creature$/.test(s)) return one({ s: 'safe72' });
  if (/^the first instant or sorcery spell you cast each turn costs \{u\} less to cast for each land you control with a flood counter on it$/.test(s)) return one({ s: 'tide72' });
  if ((m = s.match(/^prevent all noncombat damage that would be dealt to you and (other permanents|creatures) you control$/))) return { statics: [{ s: 'prevent', you: true, non: true }, { s: 'prevent', non: true, to: { k: 'all', f: T.filt(m[1] === 'creatures' ? 'creatures you control' : 'other permanents you control', env) } }] };
  if (/^if damage would be dealt to you, prevent that damage and mill twice that many cards$/.test(s)) return one({ s: 'millFor72' });
  if (/^if a source would deal damage to you or a planeswalker you control, prevent all but 1 of that damage$/.test(s)) return one({ s: 'but172' });
  if (/^all damage is dealt as though its source had wither$/.test(s)) return one({ s: 'wither72' });
  if (/^stun counters can't be removed from permanents your opponents control$/.test(s)) return one({ s: 'stunStay72' });
  if (/^damage isn't removed from ~ during cleanup steps$/.test(s)) return one({ s: 'scar72' });
  if ((m = s.match(/^if a creature you control that entered this turn would deal damage, it deals twice that much damage instead$/))) return one({ s: 'fresh72' });
  // triggers that happen again
  if ((m = s.match(/^if (a creature you control attacking|a creature you control dealing combat damage to a player|a player drawing a card) causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time$/))) return one({ s: 'twice68', w: /attacking/.test(m[1]) ? 'atk72' : /damage/.test(m[1]) ? 'dmg72' : 'draw72' });
  // combat
  if ((m = s.match(/^each opponent who cast a spell this turn can't attack with creatures$/))) return one({ s: 'castNoAtk72' });
  if (/^each opponent who attacked with a creature this turn can't cast spells$/.test(s)) return one({ s: 'atkNoCast72' });
  if (/^~ can attack players who attacked you during their last turn as though it didn't have defender$/.test(s)) return one({ s: 'sentinel72' });
  if (/^each creature with one or more counters on it can't attack you or planeswalkers you control unless its controller pays \{x\}, where x is the number of counters on that creature$/.test(s)) return one({ s: 'nils72' });
  // what permanents are
  if ((m = s.match(/^(equipment|vehicles) you control have (equip|crew) (\{\d\}|\d)$/))) return m[1] === 'equipment' ? one({ s: 'equipAll72', cost: m[3] }) : one({ s: 'types', on: { k: 'all', f: T.filt('vehicles you control', env) }, words: [], with72: { crew: +m[3] } });
  if ((m = s.match(/^each (land|nonland creature) with an everything counter on it is every (?:land|creature) type(?: in addition to its other types)?$/))) { const f = T.filt(m[1] + ' with an everything counter on it', env); return f ? one({ s: 'types', on: { k: 'all', f }, words: m[1] === 'land' ? ['plains', 'island', 'swamp', 'mountain', 'forest'] : ['changeling'] }) : null; }
  if (/^each other creature you control has hexproof from each of its colors$/.test(s)) return one({ s: 'hexOwn72' });
  if (/^auras attached to permanents you control have umbra armor$/.test(s)) return one({ s: 'umbra72' });
  if ((m = s.match(/^as long as the top card of your library is an? ([a-z]+) card, ~ has all activated abilities of that card$/)) && T.word(m[1])) return one({ s: 'snoop72', w: T.word(m[1]) });
  if ((m = s.match(/^(?!as long as |during )(~|other .+?|.+? you control) enters? with an additional \+1\/\+1 counter on (?:it|them)(?: for each mana from a treasure spent to cast them)?$/)) && /^other |you control/.test(m[1])) { const f = T.filt(m[1], env); return f ? one({ s: 'moreIn70', f, ...(/treasure/.test(s) ? { tre72: true } : {}) }) : null; }
  // a condition in front of one of these
  if ((m = s.match(/^(as long as .+?|during your turn), (.+)$/))) { const c = m[1] === 'during your turn' ? T.cond('it\'s your turn', env) : T.cond(m[1].replace(/^as long as /, ''), env), r = c && static72(m[2], type); if (r && r.statics.every((/** @type {any} */ x) => !x.cond && ['moreIn70', 'top72'].includes(x.s))) return { statics: r.statics.map((/** @type {any} */ x) => ({ ...x, cond: c })) }; }
  // "… . The same is true for … you own that aren't on the battlefield"
  void both; return null;
}
/** @param {string} s @param {any} type @returns {any} */
export function line72(s, type) {
  let m;
  // (the engine's own words for Forge Anew and the like end with a full stop)
  if (/^(?:if damage would be dealt|if a source would deal|activated abilities of|each creature with one or more)/.test(s)) { const r = static72(s.replace(/\.$/, ''), type); if (r) return r; }
  if ((m = s.match(/^at (?:the )?end of combat( on your turn)?, (.+)$/))) { const e = T.effects(m[2]); return e ? { watch: [{ ev: 'w67', w: { ev: 'endCombat', whose: m[1] ? 'you' : 'any' }, effects: e }] } : null; }
  if ((m = s.match(/^firebending x, where x is (.+?)\.?$/))) { const n = T.amount(m[1], T.newEnv()); return n == null ? null : { watch: [{ ev: 'w67', w: { ev: 'attack', self: true }, effects: [{ k: 'do67', since: 67, ops: [{ op: 'mana', w: YOU, syms: ['R'], n, keep68: true }], text: s }] }] }; }
  // devour of one kind of permanent (702.82c)
  if ((m = s.match(/^devour (food|land|artifact) (\d+)\.?$/))) return { watch: [{ ev: 'w67', w: { ev: 'enter', self: true }, effects: [{ k: 'do67', since: 67, ops: [{ op: 'devour72', w: m[1], n: +m[2] }], text: `devour ${m[1]} ${m[2]}` }] }] };
  // "equip shaman, warlock, or wizard {1}": a cheaper equip for some creatures (702.6d)
  if ((m = s.match(/^equip ([a-z, ]+?) ((?:\{[^}]+\})+)\.?$/))) { const l = m[1].split(/, or |, | or /).map(x => T.word(x)); return l.every(Boolean) ? { statics: [{ s: 'equipFor72', f: { alts: l.map(x => [x]) }, cost: m[2].toUpperCase() }] } : null; }
  return null;
}
void THAT; void IT; void YOU; void SELF;
/** "search your library for an A card and a B card, reveal those cards, put them into your hand, then shuffle" @param {string} s @returns {any} */
export function two72(s) {
  const m = s.match(/^search your library for an? (.+? card) and an? (.+? card)(?:, reveal (?:those cards|them))?, put them (into your hand|onto the battlefield( tapped)?)(?:, then shuffle)?$/); if (!m) return null;
  const a = T.filt(m[1]), b = T.filt(m[2]); return a && b ? { op: 'multi68', w: YOU, l: [{ f: a, n: 1 }, { f: b, n: 1 }], to: /hand/.test(m[3]) ? 'hand' : 'battlefield', ...(m[4] ? { tapped: true } : {}) } : null;
}
