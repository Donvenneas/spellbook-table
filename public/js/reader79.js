// Rules 79 (thirteenth batch of the card audit, 2026-12-29): more words for the second reader, asked only for what the readers
// before it could not read, and only in games at rules 79 and later. play79.js plays what is new.
import { T } from './reader67.js';

/** @typedef {any} Env */
const C = (/** @type {string} */ t, x = {}) => ({ c: 'c67', t, ...x });
const YOU = { k: 'you' }, SELF = { k: 'ref', r: 'self' }, ATT = { k: 'ref', r: 'att' }, TURN = { c: 'c67', t: 'turn', you: true };
const N = (/** @type {string} */ w) => { const n = T.num(w); return typeof n === 'number' ? n : null; };
const all = (/** @type {any} */ f) => ({ k: 'all', f });

/** the same words in the order the readers know (used on whole lines that can't be read as they are) @param {string} s @returns {string} */
export function norm79(s) { return s; }
/** more ends of a noun phrase @param {any} cut @param {any} f @param {(c: any) => void} cmp @param {Env} env */
export function filt79(cut, f, cmp, env) { void cut; void f; void cmp; void env; }
/** @param {string} s */
export function front79(s) { return s; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function noun79(s, env, pol) { void s; void env; void pol; return null; }
/** @param {string} s @param {Env} env @param {number} pol @returns {any} */
export function who79(s, env, pol) { void s; void env; void pol; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function amount79(s, env) { void s; void env; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function count79(s, env) { void s; void env; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function cond79(s, env) {
  void env;
  if (/^an opponent is poisoned$/.test(s)) return C('poisoned79');
  if (/^you had another creature enter the battlefield under your control this turn$/.test(s)) return C('company79');
  return null;
}
/** @param {string} s @param {Env} env @returns {any[] | null} */
export function trigger79(s, env) {
  void env; let m; s = s.replace(/^when(?:ever)? /, '');
  if (/^~ exploits a creature$/.test(s)) return [{ ev: 'exploit79', self: true }];
  if ((m = s.match(/^a creature you control exploits a (nontoken )?creature$/))) return [{ ev: 'exploit79', nontoken: !!m[1] }];
  if (/^an opponent casts a creature spell with flying$/.test(s)) return [{ ev: 'cast', who: 'opp', f: { alts: [['creature', 'spell']], x68: [{ t: 'flies79' }] } }];
  return null;
}
/** @param {string} s @param {Env} env @param {any[]} ops @param {string[]} ss @param {number} i @returns {any} */
export function rider79(s, env, ops, ss, i) { void s; void env; void ops; void ss; void i; return null; }
/** @param {string} s @param {Env} env @returns {any} */
export function clause79(s, env) { void s; void env; return null; }
/** @param {string} s @param {any} w @param {Env} env @returns {any} */
export function does79(s, w, env) { void s; void w; void env; return null; }
/** @param {any} on @param {string} s @param {Env} env @returns {any} */
export function acts79(on, s, env) { void on; void s; void env; return null; }
/** @param {any} op @param {string} q @param {Env} env @param {string[]} qs @returns {any} */
export function pred79(op, q, env, qs) { void op; void q; void env; void qs; return null; }
/** @param {string} s @param {any} type @returns {any} */
export function static79(s, type) {
  void type; let m;
  // ("enchanted land is a 2/2 blue Elemental creature with flying. It's still a land": the Zendikon Auras)
  if ((m = s.match(/^enchanted (?:land|artifact|mountain|forest|permanent) is an? (\d+)\/(\d+) ((?:(?:white|blue|black|red|green)(?:,? and |, )?)*) ?([a-z ]*?) ?creature(?: with ([a-z, ]+?))?(?:\.? (?:it's|that's) still an? (?:land|artifact))?$/))) {
    const cs = (m[3].match(/white|blue|black|red|green/g) || []).map(w => T.COL[w]), kws = m[5] ? m[5].split(/, and |, | and /) : [];
    if (kws.some(k => !T.KW67.includes(k))) return null;
    return { statics: [{ s: 'types', on: ATT, words: ['creature', ...m[4].split(' ').filter(Boolean)] }, { s: 'base68', on: ATT, p: +m[1], t: +m[2] }, ...(cs.length ? [{ s: 'dye79', on: ATT, c: cs }] : []), ...(kws.length ? [{ s: 'mod', on: ATT, kw: kws }] : [])] };
  }
  if ((m = s.match(/^enchanted creature gets -(\d+)\/-(\d+), where x is the number of (creature )?cards in its controller's graveyard$/)) || (m = s.match(/^enchanted creature gets -(\d+)\/-(\d+) for each (creature )?card in its controller's graveyard$/))) return { statics: [{ s: 'mod', on: ATT, p: -m[1], t: -m[2], per: { n: 'theirGy79', cre: !!m[3] } }] };
  return null;
}
/** @param {string} s @param {any} type @returns {any} */
export function line79(s, type) { void s; void type; return null; }
void C; void YOU; void SELF; void ATT; void TURN; void N; void all;
