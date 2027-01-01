// Rules 78 (twelfth batch of the card audit, 2026-12-29): more words for the second reader, asked only for what the readers
// before it could not read, and only in games at rules 78 and later. play78.js plays what is new.
import { T } from './reader67.js';

/** @typedef {any} Env */
const C = (/** @type {string} */ t, x = {}) => ({ c: 'c67', t, ...x });
const YOU = { k: 'you' }, SELF = { k: 'ref', r: 'self' }, ATT = { k: 'ref', r: 'att' }, TURN = { c: 'c67', t: 'turn', you: true };
const N = (/** @type {string} */ w) => { const n = T.num(w); return typeof n === 'number' ? n : null; };
const all = (/** @type {any} */ f) => ({ k: 'all', f });

/** the same words in the order the readers know (used on whole lines that can't be read as they are) @param {string} s @returns {string} */
export function norm78(s) { return s; }
/** more ends of a noun phrase @param {any} cut @param {any} f @param {(c: any) => void} cmp @param {Env} env */
export function filt78(cut, f, cmp, env) { void cut; void f; void cmp; void env; }
/** @param {string} s */
export function front78(s) { return s; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function noun78(s, env, pol) { void s; void env; void pol; return null; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function who78(s, env, pol) { void s; void env; void pol; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function amount78(s, env) { void s; void env; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function count78(s, env) {
  void env;
  if (/^creature it devoured$/.test(s)) return { n: 'eaten78' };
  return null;
}
/** @param {string} s @param {Env} env @returns {any} */
export function cond78(s, env) {
  void env; let m;
  const own = (/** @type {string} */ id, /** @type {any} */ n = null) => C(id, n == null ? {} : { n });
  if ((m = s.match(/^there are fewer than (\w+) creature cards in your graveyard$/))) return own('fewCre78', N(m[1]));
  if ((m = s.match(/^you control (\w+) or more differently named lands$/))) return own('names78', N(m[1]));
  if ((m = s.match(/^(\w+) or more cards were put into your graveyard from anywhere other than the battlefield this turn$/))) return own('binned78', N(m[1]));
  if (/^a creature card left your graveyard this turn$/.test(s)) return C('creLeft74');
  if (/^you control no permanents other than ~ and have no cards in hand$/.test(s)) return own('barren78');
  if (/^an opponent was dealt noncombat damage last turn$/.test(s)) return own('burned78');
  if (/^there are no cards in your library$/.test(s)) return C('own', { id: 'nolib78' });
  if (/^you attacked with three or more merfolk this turn$/.test(s)) return own('merfolk78');
  if (/^(?:it's not your turn|during turns other than yours)$/.test(s)) return C('turn', { you: false });
  return null;
}
/** @param {string} s @param {Env} env @returns {any[] | null} */
export function trigger78(s, env) {
  let m; s = s.replace(/^when(?:ever)? /, '');
  if ((m = s.match(/^an? (permanent|creature) is turned face up$/))) return [{ ev: 'faceUp', f: { alts: [[m[1]]] } }];
  if (/^you sacrifice (?:a|one or more) blood tokens?$/.test(s)) return [{ ev: 'sac', who: 'you', f: { alts: [['blood', 'token']] }, once: /one or more/.test(s) }];
  if (/^an opponent copies an instant or sorcery spell$/.test(s)) return [{ ev: 'copied', who: 'opp', f: { alts: [['instant'], ['sorcery']] } }];
  if (/^~ becomes plotted$/.test(s)) return [{ ev: 'plotted78' }];
  void env; return null;
}
/** @param {string} s @param {Env} env @param {any[]} ops @param {string[]} ss @param {number} i @returns {any} */
export function rider78(s, env, ops, ss, i) { void s; void env; void ops; void ss; void i; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function clause78(s, env) {
  let m;
  if ((m = s.match(/^choose target (player|opponent) or planeswalker$/))) return { op: 'choose', on: { k: 'slot', i: T.addAim(env, { any: true, noCreature: true, opp: m[1] === 'opponent' }, -1) } };
  return null;
}
/** @param {string} s @param {any} w @param {Env} env @returns {any} */
export function does78(s, w, env) { void s; void w; void env; return null; }
/** @param {any} on @param {string} s @param {Env} env @returns {any} */
export function acts78(on, s, env) { void on; void s; void env; return null; }
/** @param {any} op @param {string} q @param {Env} env @param {string[]} qs @returns {any} */
export function pred78(op, q, env, qs) { void op; void q; void env; void qs; return null; }
/** @param {string} s @param {any} type @returns {any} */
export function static78(s, type) {
  void type; let m;
  if ((m = s.match(/^(?:enchanted|equipped) creature gets \+(\d+)\/\+(\d+) for each of its colors$/))) return { statics: [{ s: 'mod', on: ATT, p: +m[1], t: +m[2], per: { n: 'hues78' } }] };
  if ((m = s.match(/^(planeswalkers you control have|enchanted planeswalker has) "\[([+−-]?)(\d+)\]: (.+?)\.?"$/))) { const v = +m[3]; return { statics: [{ s: 'pw78', on: m[1].startsWith('e') ? ATT : all({ ctl: 'you', alts: [['planeswalker']] }), cost: m[2] && m[2] !== '+' ? -v : v, text: m[4].replace(/this planeswalker/g, '~') + '.' }] }; }
  return null;
}
/** @param {string} s @param {any} type @returns {any} */
export function line78(s, type) {
  let m;
  if ((m = s.match(/^enchanted (permanent|creature) can't attack, block, or crew vehicles(,? and its activated abilities can't be activated(?: unless they're mana abilities)?)?\.?$/))) { const l = T.line(`enchanted ${m[1]} can't attack or block${m[2] ? `, ${m[2].replace(/^,? /, '')}` : ''}.`, type); return l ? { ...l, statics: [...(l.statics || []), { s: 'noCrew78', on: ATT }] } : null; }
  return null;
}
void C; void YOU; void SELF; void ATT; void TURN; void N; void all;
