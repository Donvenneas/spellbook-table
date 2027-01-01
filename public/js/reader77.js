// Rules 77 (eleventh batch of the card audit, 2026-12-29): more words for the second reader, asked only for what the readers
// before it could not read, and only in games at rules 77 and later. play77.js plays what is new.
import { T } from './reader67.js';

/** @typedef {any} Env */
const C = (/** @type {string} */ t, x = {}) => ({ c: 'c67', t, ...x });
const YOU = { k: 'you' }, SELF = { k: 'ref', r: 'self' }, ATT = { k: 'ref', r: 'att' }, TURN = { c: 'c67', t: 'turn', you: true };
const N = (/** @type {string} */ w) => { const n = T.num(w); return typeof n === 'number' ? n : null; };
const all = (/** @type {any} */ f) => ({ k: 'all', f });

/** the same words in the order the readers know (used on whole lines that can't be read as they are) @param {string} s @returns {string} */
export function norm77(s) { return s; }
/** more ends of a noun phrase @param {any} cut @param {any} f @param {(c: any) => void} cmp @param {Env} env */
export function filt77(cut, f, cmp, env) { void cut; void f; void cmp; void env; }
/** @param {string} s */
export function front77(s) { return s; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function noun77(s, env, pol) { void s; void env; void pol; return null; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function who77(s, env, pol) { void s; void env; void pol; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function amount77(s, env) { void s; void env; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function count77(s, env) { void s; void env; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function cond77(s, env) { void s; void env; return null; }
/** @param {string} s @param {Env} env @returns {any[] | null} */
export function trigger77(s, env) { void env; return /^(?:when|whenever )?you activate an exhaust ability$/.test(s) ? [{ ev: 'exhaust77' }] : null; }
/** @param {string} s @param {Env} env @param {any[]} ops @param {string[]} ss @param {number} i @returns {any} */
export function rider77(s, env, ops, ss, i) { void s; void env; void ops; void ss; void i; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function clause77(s, env) { void s; void env; return null; }
/** @param {string} s @param {any} w @param {Env} env @returns {any} */
export function does77(s, w, env) { void s; void w; void env; return null; }
/** @param {any} on @param {string} s @param {Env} env @returns {any} */
export function acts77(on, s, env) { void on; void s; void env; return null; }
/** @param {any} op @param {string} q @param {Env} env @param {string[]} qs @returns {any} */
export function pred77(op, q, env, qs) { void op; void q; void env; void qs; return null; }
/** @param {string} s @param {any} type @returns {any} */
export function static77(s, type) { void s; void type; return null; }
/** @param {string} s @param {any} type @returns {any} */
export function line77(s, type) { void s; void type; return null; }
void C; void YOU; void SELF; void ATT; void TURN; void N; void all;
