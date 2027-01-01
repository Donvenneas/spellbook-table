// Rules 80 (fourteenth batch of the card audit, 2026-12-29): more words for the second reader, asked only for what the readers
// before it could not read, and only in games at rules 80 and later. play80.js plays what is new.
import { T } from './reader67.js';

/** @typedef {any} Env */
const C = (/** @type {string} */ t, x = {}) => ({ c: 'c67', t, ...x });
const YOU = { k: 'you' }, SELF = { k: 'ref', r: 'self' }, ATT = { k: 'ref', r: 'att' }, TURN = { c: 'c67', t: 'turn', you: true };
const N = (/** @type {string} */ w) => { const n = T.num(w); return typeof n === 'number' ? n : null; };
const all = (/** @type {any} */ f) => ({ k: 'all', f });

/** the same words in the order the readers know (used on whole lines that can't be read as they are) @param {string} s @returns {string} */
export function norm80(s) { return s; }
/** more ends of a noun phrase @param {any} cut @param {any} f @param {(c: any) => void} cmp @param {Env} env */
export function filt80(cut, f, cmp, env) { void cut; void f; void cmp; void env; }
/** @param {string} s */
export function front80(s) { return s; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function noun80(s, env, pol) { void s; void env; void pol; return null; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function who80(s, env, pol) { void s; void env; void pol; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function amount80(s, env) { void s; void env; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function count80(s, env) { void s; void env; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function cond80(s, env) { void s; void env; return null; }
/** @param {string} s @param {Env} env @returns {any[] | null} */
export function trigger80(s, env) {
  let m; s = s.replace(/^when(?:ever)? /, '');
  if (/^enchanted (?:land|forest|plains|island|swamp|mountain) is put into a graveyard$/.test(s)) return [{ ev: 'die', att: true, creature: false }];
  if ((m = s.match(/^a permanent is returned to (a player's|your) hand$/))) return [{ ev: 'bounce80', you: m[1] === 'your' }];
  if (/^a nontoken permanent is put into a player's graveyard from the battlefield$/.test(s)) return [{ ev: 'scrap80' }];
  if (/^an aura becomes attached to ~$/.test(s)) return [{ ev: 'aura80' }];
  if (/^a spell you've cast is countered$/.test(s)) return [{ ev: 'stopped80' }];
  if ((m = s.match(/^an? (.+) you control is turned face up$/))) { const f = T.filt(m[1], env); return f ? [{ ev: 'faceUp', f: { ...f, ctl: 'you' } }] : null; }
  return null;
}
/** @param {string} s @param {Env} env @param {any[]} ops @param {string[]} ss @param {number} i @returns {any} */
export function rider80(s, env, ops, ss, i) { void s; void env; void ops; void ss; void i; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function clause80(s, env) { void s; void env; return null; }
/** @param {string} s @param {any} w @param {Env} env @returns {any} */
export function does80(s, w, env) { void s; void w; void env; return null; }
/** @param {any} on @param {string} s @param {Env} env @returns {any} */
export function acts80(on, s, env) { void on; void s; void env; return null; }
/** @param {any} op @param {string} q @param {Env} env @param {string[]} qs @returns {any} */
export function pred80(op, q, env, qs) { void op; void q; void env; void qs; return null; }
/** @param {string} s @param {any} type @returns {any} */
export function static80(s, type) { void s; void type; return null; }
/** @param {string} s @param {any} type @returns {any} */
export function line80(s, type) { void s; void type; return null; }
void C; void YOU; void SELF; void ATT; void TURN; void N; void all;
