// Rules 74 (eighth batch of the card audit, 2026-12-28): more words for the second reader, asked only for what the readers
// before it could not read, and only in games at rules 74 and later. play74.js plays what is new.
import { T } from './reader67.js';
import { ward73 } from './reader73.js';
import { GRANT } from './reader68.js';
/** what restricted mana may be spent on (mana68.js reads it) @type {{ read?: (s: string) => any }} */
export const ONLY = {};

/** @typedef {any} Env */
const C = (/** @type {string} */ t, x = {}) => ({ c: 'c67', t, ...x });
const YOU = { k: 'you' }, SELF = { k: 'ref', r: 'self' }, ATT = { k: 'ref', r: 'att' }, TURN = { c: 'c67', t: 'turn', you: true };
const N = (/** @type {string} */ w) => { const n = T.num(w); return typeof n === 'number' ? n : null; };
const all = (/** @type {any} */ f) => ({ k: 'all', f });

/** the same words in the order the readers know (used on whole lines that can't be read as they are) @param {string} s @returns {string} */
export function norm74(s) {
  s = s.replace(/^when ~ enter, /, 'when ~ enters, ').replace(/^(.*choose (?:one or both|one or more|two))\. each mode must target a different player\.$/, '$1 —');
  s = s.replace(/(^|[.,] )until your next turn, ((?:it|~|that [a-z]+|target [^.,]+?|those [a-z]+|creatures you control) (?:gains?|gets?|has|have) [^.,"]+)/g, '$1$2 until your next turn');
  s = s.replace(/ and if it would die this turn, exile it instead/, '. if it would die this turn, exile it instead').replace(/it can't be regenerated this turn,(?=\.)/, "it can't be regenerated this turn");
  s = s.replace(/put (an? \+1\/\+1 counter) on (the (?:chosen )?creature you control) if (it has [^.]+|the gift was promised)\./, 'if $3, put $1 on $2.').replace(/(the creature you control) (gets [^.]+? until end of turn) if (it's an? [a-z]+)\./, 'if $3, $1 $2.');
  s = s.replace(/the owner of (target [^.]+?) puts it into their library second from the top or on the bottom/, "$1's owner puts it into their library second from the top or on the bottom");
  s = s.replace(/(search [^.]+?'s library for [^.]+? cards?), exile them, then that player shuffles/, '$1 and exile them. then that player shuffles');
  s = s.replace(/would be put into (?:their|your|its owner's) graveyard, exile it instead/, 'would be put into a graveyard, exile it instead').replace(/(cast to|to cast) (?:him|her)\b/g, '$1 ~');
  return s;
}
/** more ends of a noun phrase @param {any} cut @param {any} f @param {(c: any) => void} cmp @param {Env} env */
export function filt74(cut, f, cmp, env) {
  const x68 = (/** @type {any} */ t) => { (f.x68 ||= []).push(t); };
  cut(/ named ~$/, () => { x68({ t: 'namesake74' }); });
  cut(/ with (?:a morph ability|morph)$/, () => { x68({ t: 'morph74' }); });
  cut(/ (?:in|from) each graveyard$/, () => { f.zone = 'graveyard'; f.zoneOf = 'any'; });
  cut(/ that (?:was|were) put (?:there|into your graveyard) from the battlefield this turn$/, () => { x68({ t: 'fellNow74' }); });
  cut(/ with the greatest mana value among creatures and planeswalkers (?:they control|that player controls)$/, () => { f.max = 'mana value'; });
  cut(/ with toxic$/, () => { x68({ t: 'toxic74' }); });
  cut(/ with base power (\d+)$/, (/** @type {any} */ m) => { x68({ t: 'bpow74', n: +m[1] }); });
    cut(/ (?:you own|your opponents own|an opponent owns) in exile$/, (/** @type {any} */ m) => { f.zone = 'exile'; f.zoneOf = /you own/.test(m[0]) ? 'you' : 'opp'; });
  cut(/ put into your graveyard from anywhere other than the battlefield this turn$| that (?:were|was) put there from anywhere other than the battlefield this turn$/, () => { x68({ t: 'binned74' }); });
  cut(/ with \{x\} in (?:its|their) mana costs?$/, () => { x68({ t: 'xcost74' }); });
  void cmp; void env;
}
/** @param {string} s */
export function front74(s) { return s; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function noun74(s, env, pol) {
  void pol;
  if (/^the (?:chosen )?creature you control$/.test(s) && env.aims[0]?.f?.ctl === 'you') return { k: 'slot', i: 0 };
  if (/^the (?:chosen )?creature (?:you don't control|an opponent controls)$/.test(s) && env.aims[1] && env.aims[1].f?.ctl !== 'you') return { k: 'slot', i: 1 };
  return null;
}
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function who74(s, env, pol) {
  void env; void pol;
  return /^the (?:land|creature|permanent|artifact|enchantment|spell|aura)'s controller$/.test(s) ? { k: 'ctl' } : null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function amount74(s, env) {
  let m;
  if ((m = s.match(/^(one|two|three|\d) plus the number of (cards named ~ .+)$/))) { const f = T.filt(m[2], env); return f && N(m[1]) ? { n: 'add', a: N(m[1]), b: { n: 'count', f } } : null; }
  if ((m = s.match(/^the (highest|lowest) life total among (your opponents|all players|players|opponents)$/))) return { n: 'lifeEdge74', low: m[1] === 'lowest', opp: /opponents/.test(m[2]) };
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function count74(s, env) {
  if (/^cards? named ~ in (?:your|all|each) graveyards?$/.test(s)) { const f = T.filt(s, env); return f ? { n: 'count', f } : null; }
  let m;
  if (/^cards? your opponents own in exile$/.test(s)) return { n: 'oppExile74' };
  if ((m = s.match(/^different mana values? among (.+)$/))) { const f = T.filt(m[1], env); return f ? { n: 'mvs74', f } : null; }
  if (/^spells? you've cast (?:from anywhere other than your hand this turn|this turn from anywhere other than your hand)$/.test(s)) return { n: 'castElse74' };
  if (/^rad counters? among players$/.test(s)) return { n: 'rads74' };
  if (/^times? you've cast your commander from the command zone this game$/.test(s)) return { n: 'cmdCasts74' };
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function cond74(s, env) {
  let m;
  if ((m = s.match(/^any player controls an? (.+)$/))) { const f = T.filt(m[1], env); return f ? C('cmp', { a: { n: 'count', f: { ...f, ctl: 'any' } }, op: '>=', b: 1 }) : null; }
  if (/^you lost life last turn$/.test(s)) return C('lostLast74');
  if ((m = s.match(/^an? (.+?) enters this way$/))) { const f = T.filt(m[1], env); return f ? C('is', { of: { k: 'ref', r: 'it' }, f }) : null; }
  if ((m = s.match(/^you have exactly (\w+) cards in hand$/)) && N(m[1])) return C('hand', { w: 'you', n: N(m[1]), op: '=' });
  if (/^a player has more life than each other player$/.test(s)) return C('topLife74');
  if ((m = s.match(/^(\w+) or more damage was dealt to (?:it|~) this turn$/)) && N(m[1])) return C('cmp', { a: { n: 'hurtN73' }, op: '>=', b: N(m[1]) });
  if ((m = s.match(/^the (?:chosen )?creature you control entered this turn$/)) && env.aims[0]?.f?.ctl === 'you') return C('didTurn', { of: { k: 'slot', i: 0 }, d: 'entered' });
  if (/^you've played a land or cast a spell this turn from anywhere other than your hand$|^you played a land or cast a spell this turn from anywhere other than your hand$/.test(s)) return C('else74');
  if ((m = s.match(/^a player has (\w+) or fewer cards in hand$/)) && N(m[1])) return C('anyHand74', { n: N(m[1]) });
  if ((m = s.match(/^an opponent cast an? (.+?) this turn$/))) { const f = T.filt(m[1], env); return f ? C('oppCast74', { f }) : null; }
  if ((m = s.match(/^you've paid or lost (\w+) or more \{e\} this turn$/)) && N(m[1])) return C('spentE74', { n: N(m[1]) });
  if (/^that creature has toxic$/.test(s)) return C('is', { of: { k: 'ref', r: 'it' }, f: { alts: [['creature']], x68: [{ t: 'toxic74' }] } });
  if (/^(?:~|it) isn't prepared$/.test(s)) return C('not', { a: C('prep74') });
  if (/^a player has no cards in hand$/.test(s)) return C('anyHand74', { n: 0 });
  if (/^you have max speed$/.test(s)) return C('maxSpeed74');
  if (/^a creature left the battlefield under your control this turn$/.test(s)) return C('creLeft74');
  if ((m = s.match(/^an opponent cast (two|three) or more spells this turn$/)) && N(m[1])) return C('oppCastN74', { n: N(m[1]) });
  if (/^a creature card was put into your graveyard from anywhere this turn$/.test(s)) return C('gyCre74');
  if (/^a permanent was put into your hand from the battlefield this turn$/.test(s)) return C('bounced74');
  return null;
}
/** @param {string} s @param {Env} env @returns {any[] | null} */
export function trigger74(s, env) {
  s = s.replace(/^(?:when|whenever) /, '');
  const both = (/** @type {string} */ a, /** @type {string} */ b) => { const x = T.trigger67(a, env), y = x && T.trigger67(b, env); return x && y ? [...x, ...y] : null; };
  if (/^you play a card$/.test(s)) return both('whenever you play a land', 'whenever you cast a spell');
  if (/^you cast or cycle ~$/.test(s)) return both('when you cast ~', 'when you cycle ~');
  if (/^a time counter is removed from ~ while it's exiled$/.test(s)) return [{ ev: 'tick74', self: true }];
  if (/^you put a \+1\/\+1 counter on ~$/.test(s)) return null;
  let m;
  if (/^you investigate$/.test(s)) return [{ ev: 'invest74' }];
  if ((m = s.match(/^(.+?) becomes the target of an instant or sorcery spell$/))) { const f = m[1] === '~' ? null : T.filt(m[1].replace(/^an? /, ''), env); return m[1] === '~' || f ? [{ ev: 'targeted', ...(f ? { f } : { self: true }), spell: true, inst74: true }] : null; }
  if (/^you get one or more \{e\}$/.test(s)) return [{ ev: 'gotE74' }];
  if (/^you get one or more \{e\} during your turn$/.test(s)) return [{ ev: 'gotE74', iff68: C('turn', { you: true }) }];
  if (/^you tap (?:an untapped creature|one or more untapped creatures) (?:an opponent controls|your opponents control)$/.test(s)) return [{ ev: 'tapBy74', f: { ctl: 'opp', alts: [['creature']] } }];
  if (/^you cast your first spell with \{x\} in its mana cost each turn$/.test(s)) return [{ ev: 'cast', who: 'you', f: { alts: [['spell']], x68: [{ t: 'xcost74' }] }, iff68: C('firstX74') }];
  if ((m = s.match(/^~ or another (.+?) is turned face up$/))) { const f = T.filt(m[1], env); return f ? [{ ev: 'faceUp', f }] : null; }
  if ((m = s.match(/^a player casts a spell with mana value equal to the number of ([a-z]+) counters on ~$/))) return [{ ev: 'cast', who: 'any', f: { alts: [['spell']] }, iff68: C('chalice74', { kind: m[1] }) }];
  return null;
}
/** @param {string} s @param {Env} env @param {any[]} ops @param {string[]} ss @param {number} i @returns {any} */
export function rider74(s, env, ops, ss, i) {
  void env; void ss; void i; const prev = ops[ops.length - 1];
  // "Add {R}{R}. Spend this mana only to cast Dragon spells."
  if (prev?.op === 'mana' && /^spend this mana only |^this mana can't be spent /.test(s)) { const o = ONLY.read?.(s); if (!o) return null; prev.op = 'mana74'; prev.only = o; return true; }
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function clause74(s, env) {
  let m;
  if (/^(?:those|the chosen) creatures fight each other$/.test(s)) return env.aims.length === 2 ? { op: 'fight', a: { k: 'slot', i: 0 }, b: { k: 'slot', i: 1 } } : null;
  if ((m = s.match(/^(target .+?)'s owner puts it into their library second from the top or on the bottom$/))) { const on = T.noun(m[1], env, -1); return on ? { op: 'second74', on } : null; }
  if ((m = s.match(/^turn (~|it|target .+?) face down$/))) { const on = T.noun(m[1], env, -1); return on ? { op: 'down74', on } : null; }
  if (/^for each kind of counter on target permanent or player, give that permanent or player another counter of that kind$/.test(s)) return { op: 'own', w: YOU, id: 'prolif74' };
  if (/^for each kind of counter on target permanent, put another counter of that kind on it or remove one from it$/.test(s)) return { op: 'own', w: YOU, id: 'nudge74' };
  if ((m = s.match(/^create (an?|two|three|x) (tapped )?(\d+)\/(\d+) (.+? vehicle) artifact tokens? with (?:([a-z, ]+?),? and )?crew (\d+)$/))) { const n = T.num(m[1]), kw = m[6] ? T.kwords(m[6]) : []; return n != null && kw ? { op: 'veh74', w: YOU, n, p: +m[3], t: +m[4], desc: m[5].replace(/ ?vehicle/, '') + ' artifact vehicle', kw, crew: +m[7], ...(m[2] ? { tapped: true } : {}) } : null; }
  if ((m = s.match(/^search (target player|target opponent|that player)'s library for (up to )?(\w+) (.*?cards?)(?:, where x is (.+?),)? and exile (?:it|them)$/))) {
    const w = T.who(m[1], env, -1), n = m[5] ? T.amount(m[5], env) : T.num(m[3]), f = /^cards?$/.test(m[4]) ? null : T.filt(m[4], env); return w && n != null && (f || /^cards?$/.test(m[4])) ? { op: 'xlib74', w, n, f, up: !!m[2] } : null; }
  if ((m = s.match(/^prevent the next (\w+) damage that would be dealt this turn to any number of targets, divided as you choose(?:, where x is (.+))?$/))) { const n = m[2] ? T.amount(m[2], env) : N(m[1]); return n != null ? { op: 'divide74', n } : null; }
  if ((m = s.match(/^prevent all damage (target spell|target creature|target .+?) would deal this turn$/))) { const on = T.noun(m[1], env, -1); return on ? { op: 'mute74', on } : null; }
  if ((m = s.match(/^prevent all damage an? (?:(.+?) )?source of your choice would deal this turn$/))) return { op: 'mute74', pick: true, ...(m[1] ? { c: m[1] } : {}) };
  if ((m = s.match(/^the next time an? (?:(white|blue|black|red|green|colorless|artifact) )?source of your choice( of the chosen color)? would deal damage( to you)? this turn, prevent that damage$/))) return { op: 'mute74', pick: true, next: true, ...(m[1] ? { c: m[1] } : {}), ...(m[2] ? { chosen: true } : {}), ...(m[3] ? { you: true } : {}) };
  if (/^destroy one of them at random$/.test(s)) return { op: 'random74' };
  if ((m = s.match(/^(target .+?) blocks (target .+?) this turn if able$/))) { const a = T.noun(m[1], env, -1), b = a && T.noun(m[2], env, 1); return a && b ? { op: 'blk74', a, b } : null; }
  if (/^this turn, each creature you control enters with an additional \+1\/\+1 counter on it$/.test(s)) return { op: 'moreNow74' };
  if ((m = s.match(/^(?:that creature|it) enters with (an|two|three) additional \+1\/\+1 counters? on it$/))) return { op: 'ctrIn74', n: m[1] === 'an' ? 1 : N(m[1]) };
  if (/^a creature dealt damage this way can't be regenerated this turn$|^it can't be regenerated this turn$/.test(s)) return { op: 'mod', on: { k: 'ref', r: 'it' }, noRegen: true, dur: 'eot', good: -1 };
  if (/^look at target face-down creature$/.test(s)) { const on = T.noun('target face-down creature', env, -1); return on ? { op: 'peek74', on } : null; }
  if ((m = s.match(/^(target opponent|that player) exiles (an? .+? they control(?: with the greatest .+)?)$/))) { const w = T.who(m[1], env, -1), f = w && T.filt(m[2].replace(/^an? /, ''), env); return w && f ? { op: 'giveUp74', w, f: { ...f, ctl: null } } : null; }
  if ((m = s.match(/^add (two|three|four|five|six|seven) (\{[wubrgc]\})$/))) return { op: 'mana', w: YOU, syms: Array(N(m[1])).fill(m[2][1].toUpperCase()) };
  if ((m = s.match(/^add (one|two|three|four|five|x) mana of (?:any (?:one )?color|in any combination of colors|different colors)$/)) || (m = s.match(/^add (two|three|four|five|x) mana in any combination of colors$/))) return { op: 'mana74', w: YOU, n: T.num(m[1]), any: true };
  if ((m = s.match(/^the next (.+? spell) you cast this turn can be cast without paying its mana cost$/))) { const f = T.filt(m[1], env); return f ? { op: 'nextFree74', f } : null; }
  if (/^if a source you control would deal damage this turn, it deals double that damage(?: to that permanent or player)? instead$/.test(s)) return { op: 'dblTurn74' };
  return null;
}
/** @param {string} s @param {any} w @param {Env} env @returns {any} */
export function does74(s, w, env) {
  let m; void env;
  // artifact tokens with words of their own
  if ((m = s.match(/^create (an?|two|three|four|x) (tapped )?((?:colorless|white|blue|black|red|green|snow|legendary) )*artifact tokens? named ([a-z0-9' ,-]+?) with (".+")$/))) { const n = T.num(m[1]), qs = [...m[5].matchAll(/"([^"]+)"/g)].map(x => x[1]); return n != null && qs.length ? { op: 'thing74', w, n, name: m[4], text: qs.join('\n'), ...(m[2] ? { tapped: true } : {}) } : null; }
  return null;
}
/** @param {any} on @param {string} s @param {Env} env @returns {any} */
export function acts74(on, s, env) { void on; void s; void env; return null; }
/** @param {any} op @param {string} q @param {Env} env @param {string[]} qs @returns {any} */
export function pred74(op, q, env, qs) { void op; void q; void env; void qs; return null; }
/** @param {string} s @param {any} type @returns {any} */
export function static74(s, type) {
  let m; const env = T.newEnv(), one = (/** @type {any} */ x) => ({ statics: [x] });
  if ((m = s.match(/^creatures with (flying|horsemanship) can block only creatures with \1$/))) return one({ s: 'onlyBlk74', w: m[1] });
  if ((m = s.match(/^(enchanted creature|~) can block only creatures with (flying)$/))) return one({ s: 'onlyBlk74', w: m[2], on: m[1] === '~' ? SELF : ATT });
  if ((m = s.match(/^creatures with (\w+walk) can be blocked as though they didn't have \1$/))) return one({ s: 'noWalk74', w: m[1] });
  if (/^creatures with landwalk abilities can be blocked as though they didn't have those abilities$/.test(s)) return one({ s: 'noWalk74', w: 'all' });
  if (/^~ can block creatures with shadow as though (?:it|~|they) had shadow$/.test(s)) return one({ s: 'seeShadow74' });
  if (/^all damage that would be dealt to you is dealt to ~ instead$/.test(s)) return one({ s: 'pariah74' });
  if (/^if damage would be dealt to ~, put that many \+1\/\+1 counters on it instead$/.test(s)) return one({ s: 'phyto74' });
  if ((m = s.match(/^prevent all damage that would be dealt to ~ by (creatures it's blocking|enchanted creatures|creatures|artifact creatures|.+? creatures)$/))) { const f = m[1].startsWith('creatures it') ? { alts: [['creature']] } : T.filt(m[1], env); return f ? one({ s: 'guard74', f, ...(/blocking/.test(m[1]) ? { blk: true } : {}) }) : null; }
  if (/^players can't play lands$/.test(s)) return one({ s: 'noLands74' });
  if (/^~ can't have counters put on it$/.test(s)) return one({ s: 'noCtrs69', on: SELF, kind: '*' });
  if (/^~ can't be the target of aura spells$/.test(s)) return one({ s: 'noAura74' });
  if (/^damage isn't removed from creatures your opponents control during cleanup steps$/.test(s)) return one({ s: 'fester74' });
  if (/^you may look at (?:each )?cards? exiled with ~$/.test(s)) return one({ s: 'peek74' });
  if (/^your opponents can't cast spells with the same name as the exiled card$/.test(s)) return one({ s: 'barred74' });
  if (/^~ is all colors$/.test(s)) return one({ s: 'allColors', f: { alts: [['permanent']], x68: [{ t: 'self74' }] } });
  if ((m = s.match(/^players can't untap more than (one|two) (artifact|land|enchantment)s? during their untap steps$/))) return one({ s: 'untapCap73', n: N(m[1]), w: m[2] });
  if ((m = s.match(/^as long as (.+?), it can attack as though it didn't have defender$/)) || (m = s.match(/^~ can attack as though it didn't have defender as long as (.+)$/))) { const c = T.cond(m[1], env); return c && !env.aims.length ? one({ s: 'undefend', on: SELF, cond: c }) : null; }
  if ((m = s.match(/^each (?:other )?(.+?) enters with an additional ([a-z]+(?: strike)?) counter on it$/)) && /you control/.test(m[1])) { const f = T.filt((/^each other/.test(s) ? 'other ' : '') + m[1], env); return f ? one({ s: 'moreIn70', f, kind73: m[2] }) : null; }
  if ((m = s.match(/^each (creature you control that's an? .+?) enters with an additional \+1\/\+1 counter on it$/))) { const f = T.filt(m[1], env); return f ? one({ s: 'moreIn70', f }) : null; }
  if ((m = s.match(/^as long as (.+?), (~ gets \+\d+\/\+\d+), is (white|blue|black|red|green), and has (".+"|[a-z, ]+)$/))) { const c = T.cond(m[1], env), a = T.statics(m[2], type), h = T.statics('~ has ' + m[4], type); return c && a?.statics && h?.statics ? { statics: [...a.statics, ...h.statics, { s: 'color74', c: T.COL[m[3]] }].map((/** @type {any} */ x) => ({ ...x, cond: c })) } : null; }
  if ((m = s.match(/^you control enchanted ([a-z]+)$/))) return { set69: { controlAura: true } };
  if (/^you may play lands from your graveyard$/.test(s)) return one({ s: 'gyLand70', f: { alts: [['land']] } });
  if ((m = s.match(/^double all damage (?:that )?(~|.+?) would deal$/))) { const att = /^(?:equipped|enchanted) creature$/.test(m[1]), f = m[1] === '~' || att ? null : T.filt(m[1], env); return m[1] === '~' || att || f ? one({ s: 'dbl74', ...(f ? { f } : att ? { worn: true } : { self: true }) }) : null; }
  if ((m = s.match(/^if a source would deal damage to (the chosen player|enchanted player)(?: or a permanent (?:they|that player) controls?)?, it deals double that damage(?: to that (?:permanent or )?player(?: or permanent)?)? instead$/))) return one({ s: 'dbl74', any: true, to: /chosen/.test(m[1]) ? 'chosen' : 'att', ...(/permanent they|permanent that/.test(s) ? { perms: true } : {}) });
  if ((m = s.match(/^if a source you control would deal noncombat damage to an opponent or a permanent an opponent controls, (?:instead it|it) deals that much damage plus (\d|x)(?: instead)?(?:, where x is (.+))?$/))) { const n = m[2] ? T.amount(m[2], env) : N(m[1]); return n != null ? one({ s: 'burn74', n }) : null; }
  if ((m = s.match(/^as long as (.+?), (if a source you control would deal noncombat damage .+)$/))) { const c = T.cond(m[1], env), r = c && T.statics(m[2], type); return r?.statics ? { statics: r.statics.map((/** @type {any} */ x) => ({ ...x, cond: c })) } : null; }
  if (/^you can't win the game and your opponents can't lose the game$/.test(s)) return one({ s: 'noLose74' });
  if (/^as long as you're the monarch, damage doesn't cause you to lose life$/.test(s)) return one({ s: 'noHurt74', cond: C('monarch') });
  if ((m = s.match(/^~ isn't legendary if it's a token$/))) return one({ s: 'plainTok74' });
  if ((m = s.match(/^(.+?) enter(?:s)? with (an|two|three) additional \+1\/\+1 counters? on (?:it|them)(?: for each (.+))?$/)) && /you control/.test(m[1]) && !/^as long|^during/.test(s)) { const f = T.filt(m[1].replace(/^each /, ''), env), n = m[3] ? T.count(m[3], env) : N(m[2] === 'an' ? 'a' : m[2]); return f && n != null ? one({ s: 'moreIn70', f, n73: n }) : null; }
  if ((m = s.match(/^if you would create (?:one or more|a food) tokens?, instead create (?:those tokens plus an additional|a food token and a) (food|treasure|clue|blood|map) token$/))) return one({ s: 'plusTok73', kind: m[1], ...(/a food token, /.test(s) ? { of74: 'food' } : {}) });
  if ((m = s.match(/^during your end step, (.+?) can't be sacrificed$/))) { const f = T.filt(m[1], env); return f ? one({ s: 'keepAll74', f, cond: C('step', { s: 'end', you: true }) }) : null; }
  if ((m = s.match(/^(foods|treasures|clues|maps) you control have "(\{t\}, sacrifice ~: add [^"]+?)\.?"$/))) { const on = T.group(m[1] + ' you control', env), l = GRANT.read?.(m[2] + '.'); return on && l ? one({ s: 'mana68', on, l }) : null; }
  // "creatures you control are artifacts in addition to their other types. The same is true for … that aren't on the battlefield"
  if ((m = s.match(/^(.+? you control) are (the chosen type|[a-z]+)( in addition to their other types)?\. the same is true for (.+)$/)) || (m = s.match(/^(lands you control) and land cards you own that aren't on the battlefield are ([a-z]+)( in addition to their other types)$/)) || (m = s.match(/^(nonland permanents you control) and permanent spells you control are ([a-z]+)( in addition to their other types)$/))) {
    const f = T.filt(m[1], env), w = m[2] === 'the chosen type' ? '§chosen' : T.word(m[2]); return f && w && !(w in T.COL) ? { statics: [{ s: 'types', on: all(f), words: [w], ...(m[3] ? {} : { only74: true }) }, { s: 'every74', f: { ...f, ctl: null }, w, ...(m[3] ? {} : { only: true }), ...(/permanent spells you control are/.test(s) ? { spells: true } : {}) }] } : null;
  }
  // spells and lands from among the cards exiled with it
  if ((m = s.match(/^(during your turn, |once each turn, )?you may (play (?:lands and cast (.+? )?spells from among )?|cast (?:(.+? )?spells from among )?)?(?:the )?cards (?:you own )?exiled with ~(?:,? and you may cast them as though they had flash)?((?:,? and |\. (?:if you cast a spell this way, )?)(?:you may spend mana as though it were mana of any (?:color|type)(?: to cast (?:it|them|those spells|that spell))?|mana of any type can be spent to cast (?:it|them|those spells)))?$/)) && m[2]) {
    const w = (m[3] || m[4] || '').trim(), f = w ? T.filt(w + ' spell', env) : null; if (w && !f) return null;
    return one({ s: 'exPlay74', ...(f ? { f } : {}), lands: /^play/.test(m[2]), ...(m[5] ? { any: true } : {}), ...(/had flash/.test(s) ? { flash: true } : {}), ...(m[1]?.startsWith('once') ? { once: true } : {}), ...(m[1]?.startsWith('during') ? { mine: true } : {}) });
  }
  if ((m = s.match(/^you may cast (.+? spells) from among cards you own exiled with ~\. if you cast a spell this way, that creature enters with a finality counter on it$/))) { const f = T.filt(m[1].replace(/spells$/, 'spell'), env); return f ? one({ s: 'exPlay74', f, final: true }) : null; }
  if ((m = s.match(/^once each turn, you may pay (\{0\}) rather than pay the mana cost for an? (.+? spell) you cast from exile$/))) { const f = T.filt(m[2], env); return f ? one({ s: 'alt74', f, cost: '{0}', once: true, from: 'exile' }) : null; }
  if (/^you may pay eight \{e\} rather than pay the mana cost for permanent spells you cast$/.test(s)) return one({ s: 'alt74', f: { alts: [['permanent', 'spell']] }, cost: '', costs: { energy: 8 } });
  if ((m = s.match(/^once during each of your turns, you may cast an? (.+? spell) by paying life equal to its mana value rather than paying its mana cost$/))) { const f = T.filt(m[1], env); return f ? one({ s: 'alt74', f, cost: '', life: true, once: true, cond: TURN }) : null; }
  if ((m = s.match(/^you may cast the first (.+? spell) you cast each turn as though it had flash$/))) { const f = T.filt(m[1], env); return f ? one({ s: 'flash74', f, first: true }) : null; }
  if ((m = s.match(/^once during each of your turns, you may cast an? (.+? spell) from among cards in your graveyard that were put there from anywhere other than the battlefield this turn$/))) { const f = T.filt(m[1], env); return f ? one({ s: 'gyOnce70', f: { ...f, x68: [...(f.x68 || []), { t: 'binned74' }] } }) : null; }
  if (/^players skip their untap steps$/.test(s)) return one({ s: 'noUntap74' });
  if (/^you can't play lands$/.test(s)) return one({ s: 'noLands74', you: true });
  if (/^the "legend rule" doesn't apply$/.test(s)) return one({ s: 'noLegends74' });
  if (/^during each opponent's end step, you may cast spells as though they had flash$/.test(s)) return one({ s: 'flash74', f: { alts: [['spell']] }, cond: C('and', { a: C('step', { s: 'end' }), b: C('turn', { you: false }) }) });
  if (/^cycling abilities you activate cost \{2\} less to activate$/.test(s)) return one({ s: 'cycleLess74', n: 2 });
  if ((m = s.match(/^players can't (?:cast spells|play lands or cast spells) from (graveyards|graveyards or libraries|exile)( or activate abilities of cards in graveyards)?$/))) return one({ s: 'noFrom74', z: m[1] === 'exile' ? ['exile'] : m[1] === 'graveyards' ? ['graveyard'] : ['graveyard', 'library'] });
  if ((m = s.match(/^prevent all noncombat damage that would be dealt to (.+? you control)$/))) { const f = T.filt(m[1], env); return f ? one({ s: 'prevent', non: true, to: all(f) }) : null; }
  if (/^if (?:equipped creature|enchanted creature) would be dealt damage, prevent that damage and put that many \+1\/\+1 counters on it$/.test(s)) return one({ s: 'prevent', to: ATT, then: { kind: '+1/+1', put: true, many: true } });
  if (/^if a creature would deal combat damage to ~, prevent that damage and put a \+1\/\+1 counter on ~$/.test(s)) return one({ s: 'prevent', combat: true, to: SELF, byF: { alts: [['creature']] }, then: { kind: '+1/+1', put: true } });
  if (/^if ~ would be dealt damage, prevent that damage and remove a \+1\/\+1 counter from it$/.test(s)) return one({ s: 'prevent', to: SELF, then: { kind: '+1/+1' } });
  if (/^if damage would be dealt to ~ while it has a \+1\/\+1 counter on it, prevent that damage and remove a \+1\/\+1 counter from ~$/.test(s)) return one({ s: 'prevent', to: SELF, cond: C('ctr', { of: SELF, kind: '+1/+1', op: '>=', n: 1 }), then: { kind: '+1/+1' } });
  if ((m = s.match(/^(.+? spells) with mana value (\d+) or greater can't be cast$/)) || (m = s.match(/^(.+? spells) (with) \{x\} in their mana costs can't be cast$/))) { const f = T.filt(m[1].replace(/spells$/, 'spell') + (m[2] === 'with' ? ' with {x} in its mana cost' : ' with mana value ' + m[2] + ' or greater'), env); return f ? one({ s: 'noCastF74', f }) : null; }
  if ((m = s.match(/^enchanted player can't cast more than one spell each turn$/))) return one({ s: 'oneSpell74' });
  return null;
}
/** @param {string} s @param {any} type @returns {any} */
export function line74(s, type) {
  let m; const cut = (/** @type {string} */ x) => T.line(x, type);
  if ((m = s.match(/^((?:enchanted|equipped) creature gets) ([+-]\d+\/[+-]\d+) as long as (.+?)\. otherwise, it gets ([+-]\d+\/[+-]\d+)\.?$/))) { const c = T.cond(m[3].replace(/^it's/, 'enchanted creature is').replace(/^enchanted creature is attacking$/, 'enchanted creature is attacking'), T.newEnv()), a = T.statics(m[1] + ' ' + m[2], type), b = T.statics(m[1] + ' ' + m[4], type); return c && a?.statics && b?.statics ? { statics: [...a.statics.map((/** @type {any} */ x) => ({ ...x, cond: c })), ...b.statics.map((/** @type {any} */ x) => ({ ...x, cond: C('not', { a: c }) }))] } : null; }
  if ((m = s.match(/^sneak ((?:\{[^}]+\})+)\.?$/))) return { set69: { sneak74: m[1].toUpperCase() } };
  if ((m = s.match(/^if (.+), you may cast ~ without paying its mana cost( and as though it had flash)?\.?$/))) { const c = T.cond(m[1], T.newEnv()); return c ? { alt: { cost: '', tag: 'free', cond: c }, ...(m[2] ? { statics: [{ s: 'flashIf', cond: c, c }] } : {}) } : null; }
  if ((m = s.match(/^(.+?:.+?\.) only your opponents may activate this ability( and only as a sorcery)?\.?$/))) { const r = cut(m[1] + (m[2] ? ' activate only as a sorcery.' : '')); return r?.abilities ? { abilities: r.abilities.map((/** @type {any} */ a) => ({ ...a, any70: true, opp74: true })) } : null; }
  if ((m = s.match(/^((?:\{\d+\})+, \{t\}) or (\{[wubrg]\}, \{t\}): (.+)$/))) { const a = cut(m[1] + ': ' + m[3]), b = cut(m[2] + ': ' + m[3]); return a?.abilities && b?.abilities ? { abilities: [...a.abilities, ...b.abilities] } : null; }
  if ((m = s.match(/^renew — (.+)$/))) { const r = cut(m[1]); return r?.gy ? r : null; }
  if ((m = s.match(/^channel — ([^:"]+), discard ~: (.+)$/)) || (m = s.match(/^([^:"]+), (?:exile ~ from your hand): (.+)$/))) { const h = hand74(m[1], m[2], /^channel/.test(s) ? 'discard' : 'exile'); return h ? { hand74: h } : null; }
  if ((m = s.match(/^echo—(.+?)\.?$/))) { const w = price74(m[1]); return w ? { set69: { echo: '{0}', echo74: w } } : null; }
  if ((m = s.match(/^you may cast ~ from your graveyard by discarding (\w+) cards? in addition to paying its other costs\.?$/)) && N(m[1])) return { statics: [{ s: 'gySelf72', c: C('own', { id: 'cards74', w: N(m[1]) }), disc74: N(m[1]) }] };
  if (/^you may cast ~ from your graveyard\. if you do, it enters with a finality counter on it\.?$/.test(s)) return { statics: [{ s: 'gySelf72', c: C('own', { id: 'always74' }), final74: true }] };
  if ((m = s.match(/^flashback ((?:\{[^}]+\})+)\. ~ costs \{x\} less to cast this way, where x is the greatest mana value of a commander you own on the battlefield or in the command zone\.?$/))) return { set69: { flashback: m[1].toUpperCase(), flashLess74: true }, kws: ['flashback'] };
  if ((m = s.match(/^~ enters tapped\. as it enters, choose a color\.?$/))) return { set69: { entersTapped: true, chooses: 'a color' } };
  if (/^(?:if you would create|double all damage|you may cast .+ from among|lands you control and|nonland permanents you control and|.+ you control are .+\. the same is true|you may (?:play|cast) (?:lands and|cards|.*spells from)|during your turn, you may cast|once each turn, you may cast)/.test(s)) { const r = static74(s.replace(/\.$/, ''), type); if (r) return r; }
  if ((m = s.match(/^as an additional cost to cast ~, you may behold an? ([a-z-]+)\.?$/))) return { set69: { behold42: { what: m[1], may: true } } };
  if (/^companion — /.test(s)) return { statics: [] };
  { const r = cost74(s, type); if (r) return r; }
  return null;
}
void TURN; void all;
/** an ability used from the hand @param {string} cost @param {string} text @param {string} how */
function hand74(cost, text, how) {
  const costs = T.parseCostText(cost); if (!costs || costs.tap) return null;
  const sorc = / activate only as a sorcery\.?$/.test(text), e = T.effects(text.replace(/ activate only as a sorcery\.?$/, '')); if (!e) return null;
  return { cost: costs.mana, costs: { ...costs, mana: '' }, effects: e, how, ...(sorc ? { sorcery: true } : {}), text };
}
/** prices other than mana @param {string} t */
const price74 = t => ward73(t);
/** costs of activated abilities the first reader has no words for: each becomes one part { k, … } (play74.js pays them)
 * @param {string} t @returns {any} */
export function part74(t) {
  let m; const env = T.newEnv();
  if (/^exile the top creature card of your graveyard$/.test(t)) return { k: 'top', n: 1, z: 'graveyard', cre: true };
  if ((m = t.match(/^exile the top (?:(\w+) )?cards? of your (library|graveyard)$/))) return { k: 'top', n: m[1] ? N(m[1]) : 1, z: m[2] };
  if ((m = t.match(/^exile (an?|two|three) (.*?cards?) from your hand$/))) { const f = T.filt(m[2].replace(/cards$/, 'card'), env); return f ? { k: 'handOut', n: N(m[1] === 'an' ? 'a' : m[1]), f, to: 'exile' } : null; }
  if ((m = t.match(/^reveal x (.+ cards?) from your hand$/))) { const f = T.filt(m[1], env); return f ? { k: 'revealX', f } : null; }
  if (/^tap enchanted (?:land|creature|permanent)$/.test(t)) return { k: 'tapAtt' };
  if ((m = t.match(/^remove all ([+-]1\/[+-]1|[a-z]+) counters from ~$/))) return { k: 'unctr', kind: m[1], all: true };
  if ((m = t.match(/^remove (?:x|one or more|any number of) ([+-]1\/[+-]1|[a-z]+) counters from ~$/))) return { k: 'unctr', kind: m[1], x: true };
  if ((m = t.match(/^put (an?|two|three) ([+-]\d\/[+-]\d|[a-z]+) counters? on ~$/))) return { k: 'ctr', kind: m[2], n: N(m[1] === 'an' ? 'a' : m[1]) };
  if ((m = t.match(/^put (an?) (-1\/-1) counter on a creature you control$/)) || (m = t.match(/^blight (\d)()$/))) return { k: 'blight', n: /^blight/.test(t) ? +m[1] : 1 };
  if (/^put a card an opponent owns from exile into that player's graveyard$/.test(t)) return { k: 'process' };
  if ((m = t.match(/^discard (an?|two|three) (.+? card)s?( at random)?$/))) { const f = T.filt(m[2], env); return f ? { k: 'handOut', n: N(m[1] === 'an' ? 'a' : m[1]), f, to: 'graveyard', rand: !!m[3] } : null; }
  if ((m = t.match(/^discard x cards$/))) return { k: 'handX' };
  if ((m = t.match(/^return (an?|two|three) (.+?) you control to (?:its|their) owner's hand$/))) { const f = T.filt(m[2].replace(/s$/, ''), env); return f ? { k: 'back', n: N(m[1] === 'an' ? 'a' : m[1]), f } : null; }
  if ((m = t.match(/^sacrifice (an?|another|two|three|four|five) (.+)$/))) { const f = T.filt(m[2].replace(/^(\w+?)s( you control)?$/, '$1'), env); return f ? { k: 'sac', n: N(/^an/.test(m[1]) ? 'a' : m[1]), f, ...(m[1] === 'another' ? { other: true } : {}) } : null; }
  if ((m = t.match(/^sacrifice x (.+)$/))) { const f = T.filt(m[1].replace(/s$/, ''), env); return f ? { k: 'sac', x: true, f } : null; }
  if ((m = t.match(/^tap (an?|another|two|three|four|five|x) (?:other )?untapped (.+?) you control$/))) { const f = T.filt(m[2].replace(/s$/, ''), env); return f ? { k: 'tapThem', ...(m[1] === 'x' ? { x: true } : { n: N(/^an/.test(m[1]) ? 'a' : m[1]) }), f } : null; }
  if ((m = t.match(/^exile (an?|two|three|four|x) (.*?cards?) from your graveyard$/))) { const f = T.filt(m[2].replace(/cards$/, 'card'), env); return f ? { k: 'gyOut', ...(m[1] === 'x' ? { x: true } : { n: N(m[1] === 'an' ? 'a' : m[1]) }), f } : null; }
  if ((m = t.match(/^exile (an?|another) (.+?) you control$/))) { const f = T.filt(m[2], env); return f ? { k: 'fieldOut', n: 1, f } : null; }
  return null;
}
/** an activated ability with such a cost @param {string} s @param {any} type */
function cost74(s, type) {
  if (type.instant || type.sorcery) return null;
  const m = s.match(/^([^:"]+): (.+)$/); if (!m || /^(?:when|whenever|at) /.test(s) || /\badd (?:\{|one mana|two mana|x mana)/.test(m[2])) return null;
  const known = [], more = []; let x = false;
  for (const p of m[1].replace(/^(?!channel|boast|exhaust|renew|forecast|cohort)[a-z' ]+ — /, '').split(/, (?![^{]*\})/)) { if (T.parseCostText(p) && !/\bx\b|^exile (?:an?|another) |^sacrifice (?:x|\w+ (?:non|other))/.test(p)) known.push(p); else { const w = part74(p); if (!w) return null; if (w.x || w.k === 'revealX' || w.k === 'handX' || w.all) x = true; more.push(w); } }
  if (!more.length || (x && /\{x\}/.test(m[1]))) return null;
  const body = x ? m[2] : m[2]; const r = T.line(`${known.join(', ') || '{0}'}${x ? ', {x}' : ''}: ${body}`, type), a = r?.abilities?.[0]; if (!a) return null;
  if (x) a.effects = JSON.parse(JSON.stringify(a.effects).replace(/\{"n":"that"\}/g, '{"x":1}'));
  a.costs = { ...a.costs, mana: String(a.costs.mana || '').replace(/\{X\}/i, ''), c74: more }; a.cost = String(a.cost || '').replace(/\{X\}/i, ''); if (x) a.x74 = true; if (!known.length) a.cost = ''; a.text = m[2];
  return { abilities: [a] };
}
