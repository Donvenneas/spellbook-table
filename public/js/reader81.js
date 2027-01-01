// Rules 81 (fifteenth batch of the card audit, 2026-12-29): more words for the second reader, asked only for what the readers
// before it could not read, and only in games at rules 81 and later. play81.js plays what is new.
import { T } from './reader67.js';

/** @typedef {any} Env */
const C = (/** @type {string} */ t, x = {}) => ({ c: 'c67', t, ...x });
const YOU = { k: 'you' }, SELF = { k: 'ref', r: 'self' }, ATT = { k: 'ref', r: 'att' }, TURN = { c: 'c67', t: 'turn', you: true };
const N = (/** @type {string} */ w) => { const n = T.num(w); return typeof n === 'number' ? n : null; };
const all = (/** @type {any} */ f) => ({ k: 'all', f });

/** the same words in the order the readers know (used on whole lines that can't be read as they are) @param {string} s @returns {string} */
export function norm81(s) { return s; }
/** more ends of a noun phrase @param {any} cut @param {any} f @param {(c: any) => void} cmp @param {Env} env */
export function filt81(cut, f, cmp, env) { void cut; void f; void cmp; void env; }
/** @param {string} s */
export function front81(s) { return s; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function noun81(s, env, pol) { void s; void env; void pol; return null; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function who81(s, env, pol) { void s; void env; void pol; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function amount81(s, env) { void s; void env; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function count81(s, env) { void s; void env; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function cond81(s, env) { void env; return /^a black creature with flying is attacking$/.test(s) ? C('own', { id: 'blackfly81' }) : null; }
/** @param {string} s @param {Env} env @returns {any[] | null} */
export function trigger81(s, env) {
  void env; let m; s = s.replace(/^when(?:ever)? /, '');
  if (/^enchanted (?:artifact|permanent|enchantment) is put into a graveyard$/.test(s)) return [{ ev: 'die', att: true, creature: false }];
  if (/^a spell or ability an opponent controls causes you to discard a card$/.test(s)) return [{ ev: 'forced81' }];
  if (/^you collect evidence$/.test(s)) return [{ ev: 'evid81' }];
  if ((m = s.match(/^you clash( and win)?$/))) return [{ ev: 'clash81', won: !!m[1] }];
  return null;
}
/** @param {string} s @param {Env} env @param {any[]} ops @param {string[]} ss @param {number} i @returns {any} */
export function rider81(s, env, ops, ss, i) { void s; void env; void ops; void ss; void i; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function clause81(s, env) { void s; void env; return null; }
/** @param {string} s @param {any} w @param {Env} env @returns {any} */
export function does81(s, w, env) { void s; void w; void env; return null; }
/** @param {any} on @param {string} s @param {Env} env @returns {any} */
export function acts81(on, s, env) { void on; void s; void env; return null; }
/** @param {any} op @param {string} q @param {Env} env @param {string[]} qs @returns {any} */
export function pred81(op, q, env, qs) { void op; void q; void env; void qs; return null; }
/** @param {string} s @param {any} type @returns {any} */
export function static81(s, type) { void s; void type; return null; }
/** @param {string} s @param {any} type @returns {any} */
export function line81(s, type) { void s; void type; return null; }
void C; void YOU; void SELF; void ATT; void TURN; void N; void all;
