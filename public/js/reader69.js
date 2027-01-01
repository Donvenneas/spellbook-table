// Rules 69 (third batch of the card audit, 2026-12-27): more words for the second reader, asked only for what reader67.js and
// reader68.js could not read, and only in games at rules 69 and later. The parts are the same; play69.js plays what is new.
import { T } from './reader67.js';

/** @typedef {any} Env */
const C = (/** @type {string} */ t, x = {}) => ({ c: 'c67', t, ...x });
const YOU = { k: 'you' }, SELF = { k: 'ref', r: 'self' }, THAT = { k: 'ref', r: 'that' }, THOSE = { k: 'ref', r: 'those' }, IT = { k: 'ref', r: 'it' };
const not = (/** @type {any} */ a) => C('not', { a });
const N = (/** @type {string} */ w) => { const n = T.num(w); return typeof n === 'number' ? n : null; };

/** more ends of a noun phrase @param {any} cut @param {any} f @param {(c: any) => void} cmp @param {Env} env */
export function filt69(cut, f, cmp, env) {
  const x68 = (/** @type {any} */ t) => { (f.x68 ||= []).push(t); };
  cut(/ without ([a-z]+) or ([a-z]+)$/, (/** @type {any} */ m) => { const k = T.kwords(`${m[1]} and ${m[2]}`), k2 = k || (/walk$/.test(m[2]) && T.kwords(m[1]) ? [m[1], m[2]] : null); if (!k2) return false; f.noKw = [...(f.noKw || []), ...k2]; });
  cut(/ from the battlefield$/, () => { if (f.zone) return false; f.ctl = f.ctl || 'any'; });
  cut(/ that shares? a creature type with (?:a|another) creature you control$/, () => { x68({ t: 'sharesMine69' }); });
  cut(/ that doesn't share a creature type with a creature you control$/, () => { x68({ t: 'sharesMine69', no: true }); });
  cut(/ that doesn't have the same name as another permanent you control$/, () => { x68({ t: 'onlyName69' }); });
  cut(/ with (?:one or more|a) (.+? )?activated abilit(?:y|ies)$/, (/** @type {any} */ m) => { if (m[1]) return false; x68({ t: 'hasAb69' }); });
  cut(/ among (?:them|those cards)$/, () => { x68({ t: 'among69' }); });
  void cmp; void env;
}
/** @param {string} s @param {any} f @param {(c: any) => void} cmp */
export function front69(s, f, cmp) {
  void f; void cmp;
  // "green and/or blue creature", "instant and/or sorcery cards"
  const m = s.match(/^ ?(other )?(nontoken )?(white|blue|black|red|green) and\/or (white|blue|black|red|green) (.+)$/); if (m) return `${m[1] || ''}${m[2] || ''}${m[3]} ${m[5]} or ${m[2] || ''}${m[4]} ${m[5]}`;
  return s;
}
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function noun69(s, env, pol) {
  let m;
  if (/^one of (?:them|those (?:creatures|cards|permanents|tokens))$/.test(s)) return IT;
  if ((m = s.match(/^~ and (.+? you control)$/))) { const f = T.filt(m[1], env); return f ? { k: 'many', l: [SELF, { k: 'all', f }] } : null; }
  if (/^the revealed card$/.test(s)) return { k: 'ref', r: 'revealed69' };
  if ((m = s.match(/^two target (creature cards) that share a creature type (from your graveyard)$/))) { const f = T.filt(`${m[1]} ${m[2]}`, env); if (!f) return null; const g = env.aims.length, i = [T.addAim(env, { f, grp: g }, pol), T.addAim(env, { f, grp: g, share69: true }, pol)]; return { k: 'slots', i }; }
  if ((m = s.match(/^two target (.+?) controlled by the same (player|opponent)$/))) { const f = T.filt(m[1] + (m[2] === 'opponent' ? ' an opponent controls' : ''), env); if (!f) return null; const g = env.aims.length, i = [T.addAim(env, { f, grp: g }, pol), T.addAim(env, { f, grp: g, same69: true }, pol)]; return { k: 'slots', i }; }
  if (/^(?:the|that) top creature card of your graveyard$/.test(s)) return { k: 'topGy69' };
  return null;
}
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function who69(s, env, pol) {
  if (s === 'you and the attacking player') return { k: 'youAtk69' };
  if (s === 'each friend' || s === 'each foe') return { k: s === 'each friend' ? 'friend69' : 'foe69' };
  if (s === 'each player who paid mana' || s === 'the attacking player') return s === 'the attacking player' ? { k: 'atkPl68' } : null;
  void env; void pol; return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function amount69(s, env) {
  let m;
  if (/^(?:the )?amount of life (?:they|that player) lost this turn$/.test(s)) return { n: 'lostTheir69' };
  if ((m = s.match(/^(?:the )?number of (.+?) they controlled that were (?:destroyed|exiled|sacrificed) this way$/))) return { n: 'theirs69' };
  if (/^2ˣ$/.test(s)) return { n: 'pow69' };
  if (/^(?:the )?total amount of mana paid this way$/.test(s)) return { n: 'that' };
  if (/^(?:the )?amount of mana spent to cast (?:it|~|her|him|them)$/.test(s)) return { n: 'spent', it: false };
  if (/^(?:the )?greatest number of creatures you control that (?:have a creature type in common|share a creature type)$/.test(s)) return { n: 'party69' };
  if (/^(?:the )?total amount of life your opponents lost this turn$/.test(s)) return { n: 'lostOpp69' };
  if (/^(?:the )?damage dealt to your opponents this turn$|^(?:the )?total amount of (?:noncombat )?damage dealt to your opponents this turn$/.test(s)) return { n: 'dmgOpp69', nc: /noncombat/.test(s) };
  if (/^(?:the )?amount of life you(?:'ve)? gained this turn$/.test(s)) return { n: 'gained69' };
  if ((m = s.match(/^(?:the )?total number of (.+)$/))) return T.count(m[1], env);
  if ((m = s.match(/^(?:the )?greatest number of counters on (.+)$/))) return null;
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function count69(s, env) {
  let m;
  if ((m = s.match(/^(poison|energy|experience|rad) counters? your opponents have$/))) return { n: 'pctrOpp69', kind: m[1] };
  if ((m = s.match(/^unspent (white|blue|black|red|green) mana you have$/))) return { n: 'pool69', c: T.COLORS && { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' }[m[1]] };
  if (/^unspent mana you have$/.test(s)) return { n: 'pool69' };
  if ((m = s.match(/^(.+?) attached to (it|~|that creature)$/))) { const f = T.filt(m[1].replace(/ and /, ' or '), env); return f ? { n: 'count', f: { ...f, on: m[2] === '~' ? 'self' : 'it' } } : null; }
  if ((m = s.match(/^opponents? (?:that were|who were|that was) dealt combat damage this turn$/))) return { n: 'hitOpps69' };
  if ((m = s.match(/^(?:nontoken )?creatures? that died this turn$/))) return { n: 'died69', nt: /nontoken/.test(s) };
  if ((m = s.match(/^(.+?) you've cast this turn$/))) { const f = T.filt(m[1], env); return f ? { n: 'casts69', f } : null; }
  if (/^spells? (?:they've|that player has) cast this turn$/.test(s)) return { n: 'casts69', f: { alts: [['spell']] }, that: true };
  if (/^flips? you w[io]n$/.test(s)) return { n: 'that' };
  if (/^1 life your opponents have lost this turn$/.test(s)) return { n: 'lostOpp69' };
  if (/^.+? they controlled that were (?:destroyed|exiled|sacrificed) this way$/.test(s)) return { n: 'theirs69' };
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function cond69(s, env) {
  let m;
  if (/^~ is solved$/.test(s)) return C('solved69');
  if ((m = s.match(/^the tokens? (?:is|are|isn't|aren't) (.+)$/))) return T.cond(`it ${/n't/.test(s.split(m[1])[0]) ? "isn't" : 'is'} ${m[1]}`, env);
  if ((m = s.match(/^(?:it|that card|that permanent) (?:enters|entered) as an? (.+)$/))) return T.cond('it is a ' + m[1], env);
  if (/^(?:three|four|five|six) or more creatures attacked this turn$/.test(s)) return C('atkN69', { n: N(s.split(' ')[0]) });
  if ((m = s.match(/^there are (five) colors among permanents you control$/))) return C('colors69', { n: 5 });
  if ((m = s.match(/^you've cast (\w+) or more (\w+) and (\w+) spells this turn$/)) && N(m[1])) { const f = T.filt(`${m[2]} or ${m[3]} spell`, env); return f ? C('cmp', { a: { n: 'casts69', f: { alts: [[m[2], 'spell'], [m[3], 'spell']] } }, op: '>=', b: N(m[1]) }) : null; }
  if ((m = s.match(/^there are (\w+) or more cards in your graveyard$/))) return T.cond(`${m[1]} or more cards are in your graveyard`, env);
  if ((m = s.match(/^you've gained (\d+) or more life this turn$/))) return C('cmp', { a: { n: 'gained69' }, op: '>=', b: +m[1] });
  if ((m = s.match(/^that creature is legendary$/))) return T.cond('it is legendary', env);
  if (/^you've lost life this turn$/.test(s)) return T.cond('you lost life this turn', env);
  if (/^(?:it|~) hasn't dealt damage yet$/.test(s)) return not(C('dealt69'));
  if (/^~ attacked or blocked this combat$|^~ attacked or blocked this turn$/.test(s)) return C('or', { a: C('didTurn', { of: SELF, d: 'attacked' }), b: C('didTurn', { of: SELF, d: 'blocked' }) });
  if (/^excess damage was dealt to (?:a permanent|a creature|it|that creature) this way$/.test(s)) return C('excess69');
  if ((m = s.match(/^you had (an? .+?) enter(?: the battlefield)? under your control this turn$/))) { const f = T.filt(m[1].replace(/^an? /, ''), env); return f ? C('ctl', { w: 'you', f: { ...f, entered: true }, op: '>=', n: 1 }) : null; }
  if ((m = s.match(/^your team controls another (.+)$/))) return T.cond('you control another ' + m[1], env);
  if ((m = s.match(/^(an opponent|a player) discarded a card this turn$/))) return C('disc69', { any: m[1] === 'a player' });
  if ((m = s.match(/^a player was dealt combat damage by an? (.+?) this turn$/))) { const f = T.filt(m[1], env); return f ? C('plHitBy69', { f }) : null; }
  if ((m = s.match(/^(\w+) or more mana from creatures was spent to cast (?:it|~|that spell)$/)) && N(m[1])) return C('creMana69', { n: N(m[1]), it: !/~/.test(s) });
  if ((m = s.match(/^there are (\w+) or more counters among (.+)$/)) && N(m[1])) { const f = T.filt(m[2].replace(/ and /, ' or '), env); return f ? C('cmp', { a: { n: 'ctr', kind: 'any', of: { k: 'all', f } }, op: '>=', b: N(m[1]) }) : null; }
  if (/^one or more of them entered from a graveyard or was cast from a graveyard$|^(?:they|it|that creature) (?:entered|were cast|was cast) (?:from|or were cast from) a graveyard$|^they entered or were cast from a graveyard$|^it entered or was cast from a graveyard$/.test(s)) return C('fromGy69');
  if (/^each player has (\d+) or less life$/.test(s)) return C('allLife69', { n: +/** @type {any} */ (s.match(/\d+/))[0] });
  if ((m = s.match(/^(?:any|a) player controls no (.+)$/))) { const f = T.filt(m[1], env); return f ? C('noneCtl69', { f }) : null; }
  if (/^you didn't activate a loyalty ability of a planeswalker this turn$/.test(s)) return not(C('loyal69'));
  if (/^a counter was put on ~ this turn$/.test(s)) return C('ctrOn69');
  if (/^~ is suspended$/.test(s)) return C('susp69');
  if ((m = s.match(/^(?:a|an|that) (?:permanent's )?(?:ability|spell) (?:is|was) countered this way$|^that spell is countered this way$/))) return C('did69');
  if (/^you revealed an? .+? card or controlled an? .+? as you cast ~$|^(?:an? .+? )(?:was|were) beheld$|^you beheld an? .+$|^~'s additional cost was paid$|^evidence was collected$|^you collected evidence$|^~ was kicked$|^it was kicked$/.test(s)) return C('extra68', { w: 'kicked' });
  if ((m = s.match(/^(?:it|~) was kicked with its ((?:\{[^}]+\})+) kicker$/))) return C('kick69', { cost: m[1].toUpperCase() });
  if ((m = s.match(/^(?:you're|you are) (?:the player )?with the most (life|cards in hand)$/))) return null;
  if (/^the player has (\w+) or more cards in hand$/.test(s)) return T.cond(s.replace('the player', 'that player'), env);
  if ((m = s.match(/^the chosen (?:number|word|type) (?:is|was) (.+)$/))) return null;
  if (/^you (?:had|have) cast (?:it|~) from (?:exile)$/.test(s)) return null;
  if ((m = s.match(/^that (?:creature|permanent) was dealt excess damage this turn$/))) return C('excessOn69');
  if (/^you (?:pay|paid)$/.test(s)) return C('did69');
  if ((m = s.match(/^an? (.+?) cards? (?:is|was) put into (?:a|your) graveyard this way$/))) { const f = T.filt(m[1], env); return f ? C('cmp', { a: { n: 'way2', f }, op: '>=', b: 1 }) : null; }
  if ((m = s.match(/^(?:he|she|they|it)'s (?:an? )?(.+)$/)) && !/^(?:not|your)/.test(m[1])) return T.cond('it is a ' + m[1], env);
  return null;
}
/** @param {string} s @param {Env} env @returns {any[] | null} */
export function trigger69(s, env) {
  let m; const E = (/** @type {string} */ ev, x = {}) => [{ ev, ...x }];
  if ((m = s.match(/^when(?:ever)? (.+?) deals? (\d+) or more (combat )?damage to (.+)$/)) || (m = s.match(/^when(?:ever)? (.+?) deals? exactly (\d+) (combat )?damage to (.+)$/))) { const t = T.trigger(`whenever ${m[1]} deals ${m[3] || ''}damage to ${m[4]}`, env), c = C('trigN69', { op: /exactly/.test(s) ? '=' : '>=', n: +m[2] }); return t && t.map((/** @type {any} */ w) => ({ ...w, iff68: w.iff68 ? C('and', { a: c, b: w.iff68 }) : c })); }
  if ((m = s.match(/^when(?:ever)? (?:a|one or more) -1\/-1 counters? (?:is|are) put on (.+)$/))) { const t = T.trigger(`whenever ${m[1]} becomes tapped`, env); return t && t.map((/** @type {any} */ w) => ({ ...w, ev: 'minus69' })); }
  if (/^whenever an opponent attacks another one of your opponents$/.test(s)) return E('youAttack', { who: 'opp', at68: 'opp' });
  if ((m = s.match(/^whenever one or more (tokens|.+?) you control attack a player$/))) { const f = T.filt(m[1] + ' you control', env); return f ? E('youAttack', { who: 'you', f, n: 1 }) : null; }
  if ((m = s.match(/^when(?:ever)? ~ enters during (?:the )?(declare attackers step|combat)$/))) return E('enter', { self: true, iff68: C('stepNow69', { s: m[1] === 'combat' ? 'combat' : 'attackers' }) });
  s = s.replace(/^(?:when|whenever) /, '');
  if (/^a player attacks$/.test(s)) return E('youAttack', { who: 'any' });
  if ((m = s.match(/^an army you control (.+)$/))) return T.trigger('whenever a creature you control ' + m[1], env)?.map((/** @type {any} */ w) => ({ ...w, f: { ...w.f, alts: [['army']] } })) || null;
  if (/^a source an opponent controls deals damage to you or a permanent you control$/.test(s)) return [...(T.trigger('whenever a source an opponent controls deals damage to you', env) || []), { ev: 'hurtBy69', f: { ctl: 'you', alts: [['permanent']] } }];
  if ((m = s.match(/^a source an opponent controls deals damage to (?:~|another (?:permanent|creature) you control)$/)) && /~$/.test(s)) return E('hurtBy69', { self: true });
  if (/^you or a permanent you control becomes the target of a spell or ability an opponent controls$/.test(s)) return [...(T.trigger('whenever a permanent you control becomes the target of a spell or ability an opponent controls', env) || []), { ev: 'youTarget69' }];
  if (/^you become the target of a spell or ability(?: an opponent controls)?$/.test(s)) return E('youTarget69', {});
  if ((m = s.match(/^(you|an opponent|a player) discards? (?:one or more|an?) (.+?) cards?(?: for the first time each turn)?$/))) return null;
  if ((m = s.match(/^one or more nonland cards are milled$/))) return E('milled69', { f: { alts: [['non:land', 'card']] } });
  if ((m = s.match(/^(a player|you|an opponent) mills? (?:one or more )(.+? )?cards?$/))) { const f = m[2] ? T.filt(m[2] + 'card', env) : { alts: [['card']] }; return f ? E('milled69', { f, who: m[1] === 'you' ? 'you' : /opp/.test(m[1]) ? 'opp' : 'any' }) : null; }
  if ((m = s.match(/^(.+?) enters?, (?:if|and) (?:it|they) .+$/))) return null;
  if ((m = s.match(/^you roll one or more dice$/))) return E('rolled', { roll68: 1, up68: true });
  return null;
}
/** @param {string} s @param {Env} env @param {any[]} ops @param {string[]} ss @param {number} i @returns {any} */
export function rider69(s, env, ops, ss, i) {
  let m; const prev = ops[ops.length - 1]; if (!prev) return null; void i; void ss;
  { const n = s.replace(/^(.*?)\bthe tokens? created this way\b/, (_, a) => a + 'it').replace(/^it also (gets|gains) /, 'it $1 ').replace(/^tokens created this way /, 'those tokens '); if (n !== s) { const r = T.sentence(n, env, ops); return r || null; } }
  if ((m = s.match(/^if (.+?), instead (.+)$/))) {
    // ("destroy target artifact. If …, instead destroy two target artifacts": the second target only when it holds)
    const c = T.cond(m[1], env), two = c && m[2].match(/^(destroy|exile|return) two target (.+?)( from your graveyard to your hand| to their owners' hands)?$/), d = two && prev.op === (two[1] === 'return' ? 'move' : two[1]) && prev.on?.k === 'slot';
    if (d) { const ft = T.filt(two[2].replace(/ cards\b/, ' card') + (/graveyard/.test(two[3] || '') ? ' from your graveyard' : ''), env); if (!ft) return null; const i0 = prev.on.i; env.aims[i0].grp = i0; env.aims[i0].alt69 = { c, f: ft }; const i = T.addAim(env, { f: ft, grp: i0, up: true, when69: c }, -1); prev.on = { k: 'slots', i: [i0, i] }; return true; }
    return T.sentence(`if ${m[1]}, ${m[2]} instead`, env, ops);
  }
  if ((m = s.match(/^(?:if (.+?), )?it enters with (an|two|three|four) additional \+1\/\+1 counters? on it$/)) && ['move', 'until', 'look', 'top69', 'among', 'if'].includes(prev.op)) { const c = m[1] ? T.cond(m[1], env) : null; if (m[1] && !c) return null; const x = { op: 'ctr', on: IT, kind: '+1/+1', n: T.num(m[2] === 'an' ? 'a' : m[2]), w: YOU }; return c ? [{ op: 'if', c, then: [x] }] : [x]; }
  if ((m = s.match(/^if it's (?:an? )?(.+?)(?: card)?, (you may )?put (?:it|that card) (onto the battlefield( tapped)?|into your hand)$/)) && prev.op === 'look' && prev.n === 1 && !prev.take && /^otherwise, /.test(ss[i + 1] || '')) {
    const f = T.filt(m[1] + ' card', env); if (!f) return null; const o = ss[i + 1].replace(/^otherwise, /, '').replace(/\.$/, ''), x = o.match(/^(you may )?put (?:it|that card) into your (hand|graveyard)$/), b = x ? null : T.body(o, { ...T.newEnv(), trig: env.trig }); if (!x && !b) return null;
    ops.pop(); ops.push({ op: 'top69', w: prev.w, f, may: !!m[2], to: /hand/.test(m[3]) ? 'hand' : 'battlefield', tapped: !!m[4], ...(x ? { other: x[2], omay: !!x[1] } : { no: b }) }); ss.splice(i + 1, 1); return true;
  }
  if (/^if that spell would be put into your graveyard, exile it instead$/.test(s)) { const d = T.findOp(prev, ['castSlot', 'castFree', 'castIf69', 'castAmong', 'mayPlay', 'castHand']); if (!d) return null; d.gone68 = true; return true; }
  if (/^the token enters tapped and attacking(?: that player)?$/.test(s)) return [{ op: 'state68', tapped: true, att: true }];
  if (/^each opponent attacking that player does the same$/.test(s) && prev.w?.k === 'you') return [{ op: 'if', c: C('atkOpp69'), then: [{ ...prev, w: { k: 'atkPl68' } }] }];
  if (/^(?:you may|if (.+?), you may|then if (.+?), you may) play the exiled card without paying its mana cost$/.test(s)) return null;
  if ((m = s.match(/^(you may )?exile (an?|one|two|three|up to \w+|any number of) (.+?) from among (?:them|those cards)$/)) && prev.op === 'look' && !prev.take) { const f = T.filt(m[3], env), up = /^(?:up|any)/.test(m[2]), n = m[2] === 'any number of' ? 99 : T.num(m[2].replace('up to ', '')); return f && typeof n === 'number' ? [{ op: 'among', f, n, up: up || !!m[1], to: 'exile' }] : null; }
  if (/^you may cast the exiled card without paying its mana cost$/.test(s) && T.findOp(prev, ['among', 'rest68'])) return [{ op: 'castFree' }];
  if (/^if you don't(?: cast (?:it|that card)(?: this way)?)?, put (?:it|that card) into your hand$/.test(s) && T.findOp(prev, ['castIf69', 'may'])) return [{ op: 'handIf68' }];
  if (/^if that spell would be put into a graveyard, exile it instead$/.test(s) && T.findOp(prev, ['castSlot', 'castFree', 'castIf69', 'castAmong'])) { /** @type {any} */ (T.findOp(prev, ['castSlot', 'castFree', 'castIf69', 'castAmong'])).gone68 = true; return true; }
  if (/^until end of turn, you don't lose this mana as steps(?: and phases)? end$/.test(s)) { const d = T.findOp(prev, ['mana']); if (!d) return null; d.keep68 = true; return true; }
  if (/^(?:if you do, )?it becomes plotted$/.test(s)) return [{ op: 'plot69' }];
  if ((m = s.match(/^(?:put|return) those (?:land )?cards onto the battlefield( tapped)? and the rest on the bottom of your library in a random order$/)) && prev.op === 'untilN69') { prev.to = 'battlefield'; prev.tapped = !!m[1]; return true; }
  if ((m = s.match(/^put one pile into your hand and the other (into your graveyard|on the bottom of your library(?: in any order)?)$/)) && prev.op === 'piles69') { prev.to = 'hand'; prev.other = /grave/.test(m[1]) ? 'graveyard' : 'bottom'; return true; }
  if (/^put that pile into your hand and the other into your graveyard$/.test(s) && prev.op === 'piles69') { prev.to = 'hand'; prev.other = 'graveyard'; return true; }
  if (/^you may choose new targets for (?:the copies|the copy|it|that copy)$/.test(s) && T.findOp(prev, ['watch68', 'copyN68', 'copySpell', 'copyAb68'])) return true;
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function clause69(s, env) {
  let m;
  if ((m = s.match(/^(~|it) deals damage to (.+?) equal to (.+)$/))) { const n = T.amount(m[3], env), r = n == null ? null : T.clause(`${m[1]} deals 1 damage to ${m[2]}`, env); return r && !Array.isArray(r) && r.op === 'damage' ? { ...r, n } : null; }
  if ((m = s.match(/^(~|it) deals (that much|\d+|x) damage to any other target$/))) { const n = T.amount(m[2], env), i = T.addAim(env, { any: true, other: true }, -1); return { op: 'damage', from: m[1] === '~' ? SELF : IT, n, to: [{ k: 'slot', i }], who: [] }; }
  if ((m = s.match(/^they can't gain life for the rest of the game$/)) || (m = s.match(/^(?:that player|target player|target opponent|players) can't gain life for the rest of the game$/))) { const w = /^they|^that/.test(s) ? { k: 'that' } : T.who(s.split(" can't")[0], env, -1); return w ? { op: 'noGainEver69', w } : null; }
  if (/^(?:then )?you may play the exiled card without paying its mana cost$/.test(s)) return { op: 'hidden69' };
  if (/^until end of turn, your opponents and creatures your opponents control with hexproof can be the targets of spells and abilities you control as though they didn't have hexproof$/.test(s)) return { op: 'noHex69' };
  if ((m = s.match(/^each player votes for (?:an? )?(.+)$/)) || (m = s.match(/^starting with you, each player votes for (?:an? )?(.+? you don't control)$/))) { const f = T.filt(m[1], env); return f ? { op: 'vote69', f } : null; }
  if (/^exile each permanent with the most votes or tied for most votes$/.test(s)) return { op: 'exile', on: THOSE, w: YOU };
  if ((m = s.match(/^(you|you and the attacking player) each (draw .+?) and (lose|gain) (\d+) life$/))) { const w = T.who(m[1], env, 1), a = w && T.does(m[2], w, env), b = w && T.does(`${m[3]} ${m[4]} life`, w, env); return a && b ? [a, b].flat() : null; }
  if ((m = s.match(/^(until end of turn, )?(it|that creature|target .+?) gains (.+?) and (becomes an? .+? in addition to its other types)(?: until end of turn)?$/))) return T.clause(`${m[1] || ''}${m[2]} ${m[4]} and gains ${m[3]}${m[1] ? '' : ' until end of turn'}`, env);
  if ((m = s.match(/^until end of turn, you may cast (a spell|spells) from among (?:those cards|them|cards exiled with ~)(, and mana of any type can be spent to cast (?:those spells|that spell)|, and you may spend mana as though it were mana of any color to cast (?:those spells|that spell))?( without paying (?:its|their) mana costs?)?$/))) return /exiled with ~/.test(s) ? { op: 'freeOne69', free: !!m[3], any: !!m[2] } : { op: 'mayPlay', w: YOU, cast: true, until: 'turn', free: !!m[3], ...(m[1] === 'a spell' ? { one68: true } : {}), ...(m[2] ? { any68: true } : {}) };
  if ((m = s.match(/^return (two target creature cards that share a creature type from your graveyard) to your hand$/))) { const on = noun69(m[1], env, 1); return on ? { op: 'move', on, to: 'hand', w: YOU } : null; }
  if ((m = s.match(/^choose (two target .+? controlled by the same (?:player|opponent))$/))) { const on = noun69(m[1], env, -1); return on ? { op: 'choose', on } : null; }
  if ((m = s.match(/^for each player, choose friend or foe$/))) return { op: 'friends69' };
  if (/^choose one of (?:them|those cards|the exiled cards)( at random)?$/.test(s)) return { op: 'one69', rand: /random/.test(s) };
  if ((m = s.match(/^you may pay (\{x\}(?:\{x\})?)$/))) return { op: 'payX69', k: m[1].length / 3 };
  if (/^starting with you, each player may pay any amount of mana$/.test(s)) return { op: 'join69' };
  if (/^pay any amount of mana$/.test(s)) return { op: 'payX69', k: 1, must: true };
  if ((m = s.match(/^the next (\d+|x) damage that would be dealt to (~|you|target creature) this turn is dealt to (target .+?|~|its owner|you) instead$/)) && m[2] !== 'target creature' && !/owner|you$/.test(m[3])) { const on = T.noun(m[3], env, 0), n = T.amount(m[1], env); return on ? { op: 'redir69', n, from: m[2], on } : null; }
  if ((m = s.match(/^you choose (an? .*?card) from that player's graveyard or hand and exile it$/))) { const f = T.filt(m[1].replace(/^an? /, ''), env); return f ? { op: 'stealCard69', f } : null; }
  if ((m = s.match(/^prevent all combat damage (target .+?|~|that creature|it) would deal this turn$/))) { const by = T.noun(m[1], env, -1); return by ? { op: 'prevent', by, combat: true, n: null } : null; }
  if (/^each player gains control of all (creatures|permanents|nontoken permanents) they own$/.test(s)) return { op: 'ownCtl69', w: /creatures/.test(s) ? 'creature' : /nontoken/.test(s) ? 'nontoken' : 'permanent' };
  if ((m = s.match(/^(target opponent|target player|that player|each opponent|an opponent) becomes the monarch$/))) { const w = T.who(m[1], env, -1); return w ? { op: 'monarch', w } : null; }
  if ((m = s.match(/^attach up to one target (.+?) to (~|it|that creature)$/))) { const f = T.filt(m[1], env); return f ? { op: 'attach', a: { k: 'slot', i: T.addAim(env, { f, up: true }, 1) }, b: m[2] === '~' ? SELF : IT } : null; }
  if ((m = s.match(/^you may tap or untap (.+)$/))) { const on = T.noun(m[1], env, 0); return on ? { op: 'tapOrUntap', on, may69: true } : null; }
  if ((m = s.match(/^remove (.+?) from combat$/))) { const on = T.noun(m[1], env, 0); return on ? { op: 'outCombat', on } : null; }
  if ((m = s.match(/^convert (~|it|target .+)$/))) { const on = T.noun(m[1], env, 1); return on ? { op: 'transform', on } : null; }
  if (/^return the top creature card of your graveyard to the battlefield$/.test(s)) return { op: 'move', on: { k: 'topGy69' }, to: 'battlefield', w: YOU };
  if (/^choose a creature type other than wall$/.test(s)) return { op: 'chooseType' };
  if (/^an opponent separates (?:those cards|them) into two piles$/.test(s)) return { op: 'piles69' };
  if ((m = s.match(/^(target .+?|~|it|enchanted creature) has base power and toughness (\d+)\/(\d+) until end of turn and gains (.+?) until end of turn$/))) return T.clause(`until end of turn, ${m[1]} has base power and toughness ${m[2]}/${m[3]} and gains ${m[4]}`, env);
  if ((m = s.match(/^each player chooses (an? .+?) from among (?:the )?(.+?) they control, then sacrifices the rest$/))) { const l = m[1].split(/,? and |, /).map(x => T.filt(x.replace(/^an? /, ''), env)), f = T.filt(m[2], env); return f && l.every(Boolean) ? { op: 'keepOne69', l, f } : null; }
  if ((m = s.match(/^each player chooses a number of (lands|creatures) they control equal to the number of \1 controlled by the player who controls the fewest, then sacrifices the rest$/))) return { op: 'even69', f: { alts: [[m[1].slice(0, -1)]] } };
  if (/^players discard cards the same way$/.test(s)) return { op: 'even69', hand: true };
  if (/^(?:players )?sacrifice creatures the same way$/.test(s)) return { op: 'even69', f: { alts: [['creature']] } };
  if ((m = s.match(/^you may cast (?:it|that card|the exiled card|that spell) without paying its mana cost if (?:that spell's|the spell's|its) mana value is (\d+ or less|less than .+|less than or equal to .+)$/))) { const x = m[1].match(/^(\d+) or less$/), a = x ? +x[1] : T.amount(m[1].replace(/^less than (?:or equal to )?/, ''), env); return a == null ? null : { op: 'castIf69', v: a, lt: /^less than (?!or)/.test(m[1]) }; }
  if ((m = s.match(/^each opponent loses all counters$/))) return { op: 'noCtr69', w: { k: 'opps' } };
  if ((m = s.match(/^put (~|it)'s counters on (that creature|it|target .+)$/))) return null;
  if ((m = s.match(/^target (.+?) becomes? an? ([a-z]+) until end of turn$/)) && T.word(m[2]) === 'coward') return T.clause(`target ${m[1]} becomes a coward creature until end of turn`, env);
  if ((m = s.match(/^add (that much|x|an amount of) mana in any combination of \{([wubrg])\} and\/or \{([wubrg])\}$/))) { const n = T.amount(m[1] === 'x' ? 'x' : 'that much', env); return n == null ? null : { op: 'mana', w: YOU, syms: [(m[2] + m[3]).toUpperCase()], n }; }
  if ((m = s.match(/^add (that much|that many|x|five|six|seven|eight|ten) \{([wubrgc])\}$/))) { const n = T.amount(m[1], env); return n == null ? null : { op: 'mana', w: YOU, syms: [m[2].toUpperCase()], n }; }
  if ((m = s.match(/^add \{([wubrgc])\} for each (.+?) removed this way$/))) return { op: 'mana', w: YOU, syms: [m[1].toUpperCase()], n: { n: 'that' } };
  if ((m = s.match(/^add (\{[wubrgc]\}), then add an additional \1 for each .+? counter removed this way$/))) return { op: 'mana', w: YOU, syms: [m[1][1].toUpperCase()], n: { n: 'add', a: { n: 'that' }, b: 1 } };
  if ((m = s.match(/^you may cast (?:it|that card) by discarding a card rather than paying its mana cost$/))) return { op: 'may', w: YOU, yes: [{ op: 'keepHit69' }, { op: 'discard', w: YOU, n: 1, pol: -1 }, { op: 'castHit69' }] };
  return null;
}
/** @param {string} s @param {any} w @param {Env} env @returns {any} */
export function does69(s, w, env) {
  let m; const NW = T.NW;
  if (/^draw 2ˣ cards$/.test(s)) return { op: 'draw', w, n: { n: 'pow69' }, pol: 1 };
  if ((m = s.match(/^put all (.+?) from among (?:them|those cards|the exiled cards) (onto the battlefield( tapped)?|into (?:your|their) hand)$/))) { const f = T.filt(m[1], env); return f ? { op: 'among', f, n: 99, up: false, to: /hand/.test(m[2]) ? 'hand' : 'battlefield', tapped: !!m[3] } : null; }
  if ((m = s.match(/^look at a card at random in (target player's|target opponent's|that player's) hand$/))) { const q = T.who(m[1].replace(/'s$/, ''), env, -1); return q ? { op: 'peekOne69', w: q } : null; }
  if ((m = s.match(/^exile cards from the top of (?:your|their) library until (?:you|they) exile (?:an? |another )?(.+)$/))) { const f = T.filt(m[1], env); return f && !f.zone && !f.ctl ? { op: 'until', w, f, how: 'exile' } : null; }
  if ((m = s.match(new RegExp(`^reveal cards from the top of (?:your|their) library until (?:you|they) reveal (${NW}) (.+?)$`)))) { const f = T.filt(m[2], env), n = N(m[1]); return f && n && n > 1 ? { op: 'untilN69', w, f, n } : null; }
  if ((m = s.match(/^choose any number of creatures with different powers$/))) return { op: 'diffPow69', w };
  if (/^collect evidence (\d+)$/.test(s)) return { op: 'evid69', w, n: +s.split(' ')[2] };
  if ((m = s.match(/^exile the bottom card of (?:your|their) library( face down)?$/))) return { op: 'exBottom69', w, hide68: !!m[1] };
  if ((m = s.match(new RegExp(`^put (${NW}) \\+1/\\+1 counters? on each of up to (${NW}|x) target (.+?)$`)))) return null;
  if (/^lose all counters$/.test(s)) return { op: 'noCtr69', w };
  if (/^reveal a land card from (?:your|their) hand$/.test(s)) return null;
  if ((m = s.match(/^exile (an?|one|two|three) (.+? )?cards? from (?:your|their) hand face down$/))) return null;
  return null;
}
/** @param {any} on @param {string} s @param {Env} env @returns {any} */
export function acts69(on, s, env) {
  let m;
  if (/^becomes? that type(?: until end of turn)?$/.test(s)) return { op: 'typeNow69', on };
  if ((m = s.match(/^has base power and toughness (\d+)\/(\d+) until end of turn and gains (.+?) until end of turn$/))) return T.predicate(on, `has base power and toughness ${m[1]}/${m[2]} and gains ${m[3]} until end of turn`, env);
  if ((m = s.match(/^phases? out instead$/))) return { op: 'phase', on };
  return null;
}
/** @param {any} op @param {string} q @param {Env} env @param {string[]} qs @returns {any} */
export function pred69(op, q, env, qs) {
  void op; void env; void qs; void q; return null;
}
/** @param {string} s @param {any} type @returns {any} */
export function static69(s, type) {
  let m; const env = T.newEnv(); const one = (/** @type {any} */ x) => ({ statics: [x] });
  if ((m = s.match(/^(.+?) spells you cast(?: from your (hand))? have (convoke|improvise|cascade|storm|delve)$/))) { const l = m[1].split(/,? and |, /).map(x => T.filt(x + ' spell', env)); if (!l.every(Boolean)) return null; const f = { alts: l.flatMap(x => x.alts), ...(m[2] ? { x68: [{ t: 'fromHand69' }] } : {}) }; return one({ s: 'spellKw', f, kw: m[3], fam69: true }); }
  if ((m = s.match(/^players can't cast (.*?)spells from graveyards or exile$/))) { const f = m[1].trim() ? T.filt(m[1] + 'spell', env) : { alts: [['spell']] }; return f ? one({ s: 'noCast68', who: 'any', f: { ...f, x68: [...(f.x68 || []), { t: 'offHand69' }] } }) : null; }
  if ((m = s.match(/^the "legend rule" doesn't apply to (.+? you control)$/))) { const f = T.filt(m[1], env); return f ? one({ s: 'noLegend69', f }) : null; }
  if ((m = s.match(/^all damage that would be dealt to you is dealt to (equipped|enchanted) creature instead$/))) return one({ s: 'toMe69', att: true });
  if ((m = s.match(/^if (.+?) would deal (combat )?damage to (.+?), it deals (double|triple|twice) that (?:much )?damage(?: to .+?)? instead$/)) || (m = s.match(/^if (.+?) would deal (combat )?damage to (.+?), it deals that much damage plus (.+?)(?: to .+?)? instead$/))) {
    const to = /** @type {Record<string, string>} */ ({ 'an opponent': 'opp', 'a permanent or player': 'any', 'a player': 'player', 'an opponent or a permanent an opponent controls': 'oppAll' })[m[3]], who = m[1] === '~' ? SELF : /^(?:enchanted|equipped) creature$/.test(m[1]) ? { k: 'ref', r: 'att' } : null, f = who ? null : T.filt(m[1].replace(/^(?:an? |another )/, a => (a === 'another ' ? 'other ' : '')), env);
    if (!to || (!who && !f)) return null; const mul = /^(double|twice)$/.test(m[4]) ? 2 : m[4] === 'triple' ? 3 : 0, plus = mul ? null : /^\d+$/.test(m[4]) ? +m[4] : T.amount(m[4].replace(/^an amount of damage equal to /, ''), env); if (!mul && plus == null) return null;
    return one({ s: 'dmg69', ...(who ? { on: who } : { f }), to, ...(m[2] ? { combat: true } : {}), ...(mul ? { mul } : { plus }) });
  }
  if ((m = s.match(/^(creatures your opponents control) can be the targets of spells and abilities as though they didn't have hexproof(\. ward abilities of those creatures don't trigger)?$/))) return one({ s: 'noHex69', ward: !!m[2] });
  if (/^you may activate the loyalty abilities of planeswalkers you control twice each turn rather than only once$/.test(s)) return one({ s: 'loyal2x69' });
  if (/^you may cast spells from your hand without paying their mana costs$/.test(s)) return one({ s: 'perm68', w: 'freeAll69' });
  if (/^hexproof from each color$/.test(s)) return T.statics('~ has hexproof from white and from blue and from black and from red and from green', type);
  if ((m = s.match(/^untap all (.+ you control) during each other player's untap step$/))) { const f = T.filt(m[1], env); return f ? one({ s: 'untapOth69', f }) : null; }
  if ((m = s.match(/^equip abilities you activate that target (.+?) cost \{(\d+)\} less to activate$/))) { const on = m[1] === '~' ? SELF : m[1] === 'enchanted creature' ? { k: 'ref', r: 'att' } : T.group(m[1], env); return on ? one({ s: 'equipLess69', on, n: +m[2] }) : null; }
  if ((m = s.match(/^hexproof from (.+)$/))) return T.statics(`~ has hexproof from ${m[1]}`, type);
  if (/^if ~ would be destroyed, regenerate it$/.test(s)) return one({ s: 'regen69' });
  if ((m = s.match(/^if you weren't the starting player, ~ costs \{(\d+)\} less to cast$/))) return one({ s: 'selfCost', n: +m[1], cond: C('notFirst68') });
  if ((m = s.match(/^(?:(during your turn), )?((?:.+? )?spells) you cast cost \{(\d+)\} less to cast for each (.+)$/))) { const l = m[2].replace(/ ?spells$/, '').split(/,? and |, /).map(x => T.filt(`${x} spell`.trim(), env)), a = T.count(m[4], env) || T.count(m[4].replace(/^time /, 'times '), env); m = [m[0], m[1], m[3]]; const f = l.every(Boolean) ? { alts: l.flatMap(x => x.alts), ...(l.length === 1 ? l[0] : {}) } : null; return f && a ? one({ s: 'cost', f, n: 0, ...(m[1] ? { cond: C('turn', { you: true }) } : {}), less68: +m[2] === 1 ? a : { n: 'mul', k: +m[2], a }, who: 'you' }) : null; }
  if ((m = s.match(/^~ enters with (an?|two|three|four|five) (\+1\/\+1|[a-z]+) counters? on it if (.+)$/))) { const c = T.cond(m[3], env), n = T.num(m[1] === 'an' ? 'a' : m[1]); return c && typeof n === 'number' ? one({ s: 'enterCtr', kind: m[2], n, cond: c }) : null; }
  if ((m = s.match(/^spells with the chosen name can't be cast$/))) return one({ s: 'noCast68', who: 'any', f: { alts: [['spell']], x68: [{ t: 'chosenName' }] } });
  if ((m = s.match(/^your opponents can't cast spells with the same name as a card exiled with ~$/))) return one({ s: 'noCast68', who: 'opp', f: { alts: [['spell']], x68: [{ t: 'imprintName' }] } });
  if ((m = s.match(/^(.+?)s can't block (.+?)s$/)) && T.isNoun?.(m[1]) !== false) { const a = T.filt(m[1], env), b = T.filt(m[2], env); if (a && b && !/~|you|each/.test(m[1])) return one({ s: 'pairBlk69', b: a, a: b }); }
  if (/^if an opponent would gain life, that player loses that much life instead$/.test(s)) return one({ s: 'gainLose69' });
  if ((m = s.match(/^(players|each player|each opponent|your opponents) can't draw cards$/))) return one({ s: 'noDraw69', who: /oppon/.test(m[1]) ? 'opp' : 'any' });
  if (/^if you would draw a card, draw two cards instead$/.test(s)) return one({ s: 'draw2x69' });
  if ((m = s.match(/^(?:(.+?) )?spells(?: you control)? can't be countered$/))) { const l = m[1] ? m[1].split(/,? and |, /).map(x => T.filt(x + ' spell', env)) : [{ alts: [['spell']] }]; return l.every(Boolean) ? one({ s: 'uncount69', l, who: /you control/.test(s) ? 'you' : 'any' }) : null; }
  if (/^damage that would be dealt by ~ can't be prevented$/.test(s)) return one({ s: 'noPrev69' });
  if (/^all damage that would be dealt to you and other permanents you control is dealt to ~ instead$/.test(s)) return one({ s: 'toMe69' });
  if (/^if ~ would be put into a graveyard from anywhere, exile it instead$/.test(s)) return one({ s: 'gySelf69' });
  if (/^if a card or token would be put into your graveyard from anywhere, exile it instead$/.test(s)) return one({ s: 'gyAll69' });
  if (/^if a player would begin an extra turn, that player skips that turn instead$/.test(s)) return one({ s: 'noExtra69' });
  if ((m = s.match(/^you don't lose unspent (?:(white|blue|black|red|green) )?mana as steps and phases end$/))) return one({ s: 'keepMana68', ...(m[1] ? { c69: { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' }[m[1]] } : { c69: '*' }) });
  if (/^if you would lose unspent mana, that mana becomes red instead$/.test(s)) return one({ s: 'keepMana68', to69: 'R' });
  if ((m = s.match(/^~ enters with twice x (\+1\/\+1|[a-z]+) counters on it$/))) return one({ s: 'enterCtr', kind: m[1], n: { n: 'mul', k: 2, a: T.amount('x', env) } });
  if ((m = s.match(/^you can't cast ~ during your first, second, or third turns? of the game$/))) return one({ s: 'castIf', cond: C('turnsMe69', { n: 4 }) });
  if ((m = s.match(/^if ~ would enter, sacrifice (an?|two) (.+?) instead\. if you do, put ~ onto the battlefield\. if you don't, put it into its owner's graveyard$/))) { const f = T.filt(m[2], env); return f ? one({ s: 'enterSac69', n: m[1] === 'two' ? 2 : 1, f }) : null; }
  if ((m = s.match(/^if ~ was kicked with its ((?:\{[^}]+\})+) kicker, it enters with (an?|two|three) \+1\/\+1 counters? on it and with (.+)$/))) { const c = C('kick69', { cost: m[1].toUpperCase() }), n = T.num(m[2].replace(/^an$/, 'a')); const g = m[3].startsWith('"') ? T.statics(`~ has ${m[3]}`, type) : T.statics(`~ has ${m[3]}`, type); return g?.statics && typeof n === 'number' ? { statics: [{ s: 'enterCtr', kind: '+1/+1', n, cond: c }, ...g.statics.map((/** @type {any} */ x) => ({ ...x, cond: x.cond ? C('and', { a: c, b: x.cond }) : c }))] } : null; }
  if ((m = s.match(/^(~|.+? you control) can't have (-1\/-1) counters put on (?:it|them)$/))) { const on = m[1] === '~' ? SELF : T.group(m[1], env); return on ? one({ s: 'noCtrs69', on, kind: m[2] }) : null; }
  if ((m = s.match(/^(.+?) gets? ([+-]\d+)\/([+-]\d+) as long as (white|blue|black|red|green) is the most common color among all permanents or is tied for most common$/))) { const on = m[1] === '~' ? SELF : null; return on ? one({ s: 'mod', on, p: +m[2], t: +m[3], cond: C('common69', { col: { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' }[m[4]] }) }) : null; }
  return null;
}
/** @param {string} s @param {any} type @returns {any} */
export function line69(s, type) {
  let m; const cut = (/** @type {string} */ x) => T.line(x, type);
  if ((m = s.match(/^to solve — (.+?)\.?$/))) { const c = T.cond(m[1]); return c ? { watch: [{ ev: 'w67', w: { ev: 'endStep', whose: 'you' }, iff: C('and', { a: not(C('solved69')), b: c }), effects: [{ k: 'do67', since: 67, ops: [{ op: 'solve69' }], text: 'the case is solved' }] }] } : null; }
  if ((m = s.match(/^solved — (.+)$/))) {
    const r = cut(m[1].replace(/\bthis case\b/g, '~')), c = C('solved69'), and = (/** @type {any} */ d) => (d ? C('and', { a: c, b: d }) : c); if (!r) return null; /** @type {any} */ const out = {};
    for (const [k, v] of Object.entries(r)) { if (k === 'watch') out.watch = v.map((/** @type {any} */ w) => ({ ...w, iff: and(w.iff) })); else if (k === 'statics') out.statics = v.map((/** @type {any} */ x) => ({ ...x, cond: and(x.cond) })); else if (k === 'abilities') out.abilities = v.map((/** @type {any} */ a) => ({ ...a, only49: and(a.only49) })); else return null; } return out;
  }
  if ((m = s.match(/^waterbend (\{\d+\})(?:, (\{t\}))?: (.+)$/))) { const r = cut(`${m[1]}${m[2] ? ', {t}' : ''}: ${m[3]}`); return r?.abilities ? { abilities: r.abilities.map((/** @type {any} */ a) => ({ ...a, wb69: true })) } : null; }
  if ((m = s.match(/^as an additional cost to cast ~, reveal an? (.+? card) from your hand\.?$/))) { const f = T.filt(m[1]); return f ? { or: [{ text: `reveal ${m[1]}`, reveal: f }] } : null; }
  if ((m = s.match(/^kicker—(.+?)\.?$/)) || (m = s.match(/^as an additional cost to cast ~, you may ((?:collect evidence|blight|reveal|sacrifice|discard|exile|tap|waterbend) .+?)\.?$/))) {
    const a = act69(m[1]); return a ? { set69: { extra69: [a] } } : null;
  }
  if ((m = s.match(/^((?:grandeur — )?)discard another card named ~(, sacrifice .+?)?: (.+)$/))) { const r = cut(`${m[2] ? m[2].slice(2) : '{0}'}: ${m[3]}`); return r?.abilities ? { abilities: r.abilities.map((/** @type {any} */ a) => ({ ...a, pay68: [...(a.pay68 || []), { op: 'discard', w: YOU, n: 1, f: { alts: [['card']], x68: [{ t: 'selfName69' }] }, pol: -1 }], costText68: 'discard another card named ~' })) } : null; }
  if ((m = s.match(/^craft with (.+?) ((?:\{[^}]+\})+)$/))) {
    let x = m[1], n = 1, up = false; const w = x.match(/^(one or more|two|three|four or more|one) (.+)$/); if (w) { x = w[2].replace(/^(\w+)s\b/, '$1'); n = w[1] === 'two' ? 2 : w[1] === 'three' ? 3 : /^four/.test(w[1]) ? 4 : 1; up = /or more/.test(w[1]); }
    const f = T.filt(x.replace(/ with activated abilities$/, '')); if (!f) return null;
    return { abilities: [{ cost: m[2].toUpperCase(), tap: false, sorcery: true, sacSelf: false, life: 0, discard: 0, minRules: 69, text: s, pay68: [{ op: 'craft69', f, n, up }], costText68: 'exile ~ and what it is crafted with', effects: [{ k: 'do67', since: 67, ops: [{ op: 'crafted69' }], text: 'return it to the battlefield transformed' }] }] };
  }
  // storage counters: "{1}, Remove X storage counters from ~: Add X mana …", "{T}, Remove any number of storage counters from ~: Add {U} for each …"
  if ((m = s.match(/^(?:(\{\d+\}|\{t\}|\{\d+\}, \{t\}), )?remove (any number of|x) (storage|charge|[a-z]+) counters from ~: (add .+)$/))) { const e = T.effects(m[4].replace(/\bx mana\b/, 'that much mana')); const x = e && e.length === 1 ? JSON.parse(JSON.stringify(e).replace(/\{"n":"that"\}/g, '{"n":"removed69"}')) : null; return x ? { noMana69: true, abilities: [{ cost: (m[1] || '').match(/\{\d+\}/)?.[0] || '', tap: /\{t\}/.test(m[1] || ''), sorcery: false, sacSelf: false, life: 0, discard: 0, minRules: 69, text: s, pay68: [{ op: 'unctrN69', kind: m[3] }], costText68: `remove ${m[3]} counters`, effects: x }] } : null; }
  if ((m = s.match(/^tap two untapped artifacts and\/or creatures you control: (.+)$/))) { const r = cut(`{0}: ${m[1]}`); return r?.abilities ? { abilities: r.abilities.map((/** @type {any} */ a) => ({ ...a, pay68: [{ op: 'tap', on: { k: 'pick', min: 2, max: 2, f: { ctl: 'you', alts: [['artifact'], ['creature']], also: ['untapped'] } } }], costText68: 'tap two untapped artifacts and/or creatures' })) } : null; }
  if ((m = s.match(/^put a card from your hand on top of your library: (.+)$/))) { const r = cut(`{0}: ${m[1]}`); return r?.abilities ? { abilities: r.abilities.map((/** @type {any} */ a) => ({ ...a, pay68: [{ op: 'move', on: { k: 'pick', min: 1, max: 1, f: { zone: 'hand', zoneOf: 'you', alts: [['card']] } }, to: 'top', w: YOU }], costText68: 'put a card from your hand on top of your library' })) } : null; }
  if ((m = s.match(/^(.+?)\. do this only once each turn\.?$/)) && /^whenever /.test(m[1])) { const r = cut(m[1] + '.'); return r?.watch ? { watch: r.watch.map((/** @type {any} */ w) => ({ ...w, turnOnce9: true })) } : null; }
  return null;
}

/** what an "until" found, when what follows isn't one of until()'s words @param {any} op @param {string} s @param {Env} env @returns {any} */
export function until69(op, s, env) {
  if (op.to || op.rest) return null; void env;
  let m; s = s.replace(/^then /, '');
  if (/^exile that card and put the rest on the bottom of your library in a random order$/.test(s)) { op.to = 'exile'; op.rest = 'bottom'; return true; }
  if ((m = s.match(/^you may cast (?:it|that card) without paying its mana cost if .+$/)) || (m = s.match(/^you may cast (?:it|that card) by discarding a card .+$/))) { const r = clause69(s, env); return r ? [r] : null; }
  if ((m = s.match(/^(?:you may cast (?:it|that card) this turn|until end of turn, you may (?:play|cast) (?:it|that card))$/))) return [{ op: 'mayPlay', w: YOU, cast: true, until: 'turn' }];
  if (/^(?:put|return) (?:it|that card) into your hand$/.test(s) && op.how === 'exile') { op.to = 'hand'; return true; }
  return null;
}
/** an optional additional cost: { act, text } @param {string} t @returns {any} */
function act69(t) {
  let m;
  if ((m = t.match(/^collect evidence (\d+)$/))) return { act: 'evidence', n: +m[1], text: t };
  if ((m = t.match(/^waterbend \{(\d+)\}$/))) return { act: 'waterbend', n: +m[1], text: t };
  if ((m = t.match(/^blight (\d+)$/))) return { act: 'blight', n: +m[1], text: t };
  if ((m = t.match(/^reveal an? (.+? card) from your hand(?: or choose an? (.+?) you control)?$/))) { const f = T.filt(m[1]); return f ? { act: 'reveal', f, ctl: !!m[2], text: t } : null; }
  if ((m = t.match(/^sacrifice an? (.+)$/))) { const f = T.filt(m[1]); return f ? { act: 'sac', f, text: t } : null; }
  if ((m = t.match(/^tap an untapped (.+?) you control$/))) { const f = T.filt(m[1]); return f ? { act: 'tap', f, text: t } : null; }
  if ((m = t.match(/^discard an? (.*?)card$/))) { const f = T.filt(m[1] + 'card'); return f ? { act: 'discard', f, text: t } : null; }
  if ((m = t.match(/^exile an? (.+?) from your graveyard$/))) { const f = T.filt(m[1]); return f ? { act: 'exileGy', f, text: t } : null; }
  return null;
}
