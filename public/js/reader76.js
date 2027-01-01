// Rules 76 (tenth batch of the card audit, 2026-12-28): more words for the second reader, asked only for what the readers
// before it could not read, and only in games at rules 76 and later. play76.js plays what is new.
import { T } from './reader67.js';

/** @typedef {any} Env */
const C = (/** @type {string} */ t, x = {}) => ({ c: 'c67', t, ...x });
const YOU = { k: 'you' }, SELF = { k: 'ref', r: 'self' }, ATT = { k: 'ref', r: 'att' }, TURN = { c: 'c67', t: 'turn', you: true };
const N = (/** @type {string} */ w) => { const n = T.num(w); return typeof n === 'number' ? n : null; };
const all = (/** @type {any} */ f) => ({ k: 'all', f });

/** the short name a legend is called by in its own text ("whenever Éomer attacks"): set for each card by cards67.js */
export const SHORT76 = { re: /** @type {RegExp | null} */ (null) };
/** @param {string} name @param {boolean} legend */
export function short76(name, legend) { const w = legend ? name.toLowerCase().split(/ the | of |, /)[0] : ''; SHORT76.re = w.length > 2 && w !== name.toLowerCase() ? new RegExp(`(?<![\\p{L}~-])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}-])`, 'gu') : null; }
/** the same words in the order the readers know (used on whole lines that can't be read as they are) @param {string} s @returns {string} */
export function norm76(s) {
  if (SHORT76.re) s = s.replace(SHORT76.re, '~');
  s = s.replace(/^([^"]*) and ~ must be blocked by two or more creatures if able/, '$1 and ~ must be blocked by two or more creatures if able');
  return s;
}
/** more ends of a noun phrase @param {any} cut @param {any} f @param {(c: any) => void} cmp @param {Env} env */
export function filt76(cut, f, cmp, env) { void cut; void f; void cmp; void env; }
/** @param {string} s */
export function front76(s) { return s; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function noun76(s, env, pol) { void s; void env; void pol; return null; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function who76(s, env, pol) { void s; void env; void pol; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function amount76(s, env) { void s; void env; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function count76(s, env) { void s; void env; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function cond76(s, env) {
  let m; void env;
  if ((m = s.match(/^an opponent controls at least (\w+) more lands than you$/)) && N(m[1])) return C('landsLess76', { n: N(m[1]) });
  return null;
}
/** @param {string} s @param {Env} env @returns {any[] | null} */
export function trigger76(s, env) {
  s = s.replace(/^(?:when|whenever) /, '');
  if (/^a creature you control fights$/.test(s)) return [{ ev: 'fought76', f: { ctl: 'you', alts: [['creature']] } }];
  void env; return null;
}
/** @param {string} s @param {Env} env @param {any[]} ops @param {string[]} ss @param {number} i @returns {any} */
export function rider76(s, env, ops, ss, i) { void s; void env; void ops; void ss; void i; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function clause76(s, env) { void s; void env; return null; }
/** @param {string} s @param {any} w @param {Env} env @returns {any} */
export function does76(s, w, env) { void s; void w; void env; return null; }
/** @param {any} on @param {string} s @param {Env} env @returns {any} */
export function acts76(on, s, env) { void on; void s; void env; return null; }
/** @param {any} op @param {string} q @param {Env} env @param {string[]} qs @returns {any} */
export function pred76(op, q, env, qs) { void op; void q; void env; void qs; return null; }
/** @param {string} s @param {any} type @returns {any} */
export function static76(s, type) {
  let m; const env = T.newEnv(), one = (/** @type {any} */ x) => ({ statics: [x] });
  if ((m = s.match(/^((?:other )?.+? you control) have evolve$/))) { const f = T.filt(m[1], env); return f ? one({ s: 'evolve76', f }) : null; }
  if ((m = s.match(/^each (.+?) cards? in your graveyard has (unearth|embalm|eternalize) ((?:\{[^}]+\})+)$/)) || (m = s.match(/^(.+?) cards in your graveyard have (unearth|embalm|eternalize) ((?:\{[^}]+\})+)$/))) { const f = T.filt(m[1] + ' card', env); return f ? one({ s: 'card73', z: 'graveyard', f, kw73: m[2], cost: m[3].toUpperCase() }) : null; }
  void type; return null;
}
/** @param {string} s @param {any} type @returns {any} */
export function line76(s, type) { void s; void type; return null; }
void C; void YOU; void SELF; void ATT; void TURN; void N; void all;
