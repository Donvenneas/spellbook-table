// Tools for the single cards of the audit, from rules 75 on (single67.js to single74.js each hold a copy of their own, which
// replays read): choosing, moving, searching, copying. `g` is the game, `R` what resolves, `t` the tools of play67.js one67.
import { said75, noSearch75 } from './play75.js';
import { parseCost } from './basics.js';
import { shuffle } from './util.js';

export const cre = (/** @type {any} */ q) => q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature);
export const every = (/** @type {any} */ g) => g.alive().flatMap((/** @type {any} */ q) => q.battlefield);
export const spell = (/** @type {any} */ o) => o.fx.type.instant || o.fx.type.sorcery, perm = (/** @type {any} */ o) => !spell(o);
export const top = (/** @type {any} */ q, n = 1) => (n > 0 ? q.library.slice(-Math.min(n, q.library.length || 1)).reverse() : []);
/** @param {any} g @param {any} t @param {string} x */
export const log = (g, t, x) => g.log(`${t.S}: ${x}`, { kind: 'minor' });
/** a choice from a list of words @param {any} g @param {any} q @param {any} src @param {string} text @param {string[]} l @param {number} ai */
export const askOf = async (g, q, src, text, l, ai) => (q.agent.pick67Async ? await q.agent.pick67Async(g, q, src, text, l) : ai);
/** @param {any} g @param {any} R @param {any} t @param {string} s @param {any} [x] */
export const say = async (g, R, t, s, x = {}) => t.run(g, { ...R, ctl: new Map(), ...x }, said75(s));
/** @param {any} g @param {any} t @param {any} p @param {any} o @param {any} [opts] */
export function put(g, t, p, o, opts = {}) { g.move(o, 'battlefield', { under: p.idx, ...opts }); if (!t.onBf(o)) return false; g.trigger(o, 'etb'); log(g, t, `${g.cn(o)} enters`); return true; }
/** @param {any} g @param {any} t @param {any} p @param {any} o @param {boolean} [sure] */
export const freeCast = async (g, t, p, o, sure = false) => !o.fx.type.land && (sure || await t.yes(g, p, o, `cast ${o.card.name} without paying its mana cost`, () => true)) && !!await g.cast(p, o, { mode: { alt: 'free' } });
/** @param {any} g @param {any} R @param {string} when @param {any[]} body @param {any[]} l */
export const later = (g, R, when, body, l) => { (g.later67 ||= []).push({ p: R.p.idx, src: R.src, when, body, it: l.map(c => ({ iid: c.iid, ts: c.zone === 'battlefield' ? c.ts : null })), pl: null, n: null, turn: g.turn, phase: g.phase }); };
export const THOSE = { k: 'ref', r: 'those' }, YOU = { k: 'you' };
export const xOf = (/** @type {any} */ R) => R.x ?? R.ctx?.x ?? R.src.castX ?? 0;
export const target = (/** @type {any} */ g, /** @type {any} */ R) => { const q = g.players[R.aim(0)?.player ?? -1]; return q && !q.lost ? q : null; };
export const kw = (/** @type {any} */ o, /** @type {string[]} */ ...l) => { o.tempKw = new Set([...(o.tempKw || []), ...l]); };
export const foes = (/** @type {any} */ g, /** @type {any} */ p) => g.order(p.idx).filter((/** @type {any} */ q) => !q.lost && g.opponents(p).includes(q));
export const alive = (/** @type {any} */ g, /** @type {any} */ p) => g.order(p.idx).filter((/** @type {any} */ q) => !q.lost);
export const sub = (/** @type {any} */ o, /** @type {string[]} */ ...w) => { o.addSub67 = [...new Set([...(o.addSub67 || []), ...w])]; };
export const bottom = (/** @type {any} */ g, /** @type {any[]} */ l) => { for (const o of shuffle(l.filter(x => ['library', 'exile'].includes(x.zone)), g.rand)) g.move(o, 'library', { bottom: true }); };
export const byVal = (/** @type {any} */ g, /** @type {any} */ p) => (/** @type {any} */ a, /** @type {any} */ b) => p.agent.value(g, b) - p.agent.value(g, a);
export const person = (/** @type {any} */ p) => !!p.agent.chooseCardsAsync;
/** a token copy, with its triggers @param {any} g @param {any} p @param {any} m @param {(c: any) => void} [change] */
export function copy(g, p, m, change) { const c = g.createCopy(p, m, false); if (!c) return null; change?.(c); g.trigger(c, 'etb'); return c; }
/** a card face down onto the battlefield @param {any} g @param {any} p @param {any} o */
export function faceDown(g, p, o) { g.makeFaceDown(o, 'manifest'); g.move(o, 'battlefield', { under: p.idx }); if (o.zone !== 'battlefield') { g.restoreFace(o); return false; } return true; }
/** any target chosen now @param {any} g @param {any} p @param {any} src @param {string} text @param {number} n @param {(o: any) => boolean} [fit] */
export async function anyHit(g, p, src, text, n, fit = o => o.fx.type.creature || o.fx.type.planeswalker) {
  const qs = foes(g, p), l = every(g).filter((/** @type {any} */ o) => fit(o) && g.canTarget(p, o, src)), kill = l.filter((/** @type {any} */ o) => o.controller !== p.idx && o.fx.type.creature && g.toughness(o) - o.damage <= n).sort(byVal(g, p))[0];
  const names = [...qs.map((/** @type {any} */ q) => q.name), p.name, ...l.map((/** @type {any} */ o) => o.card.name)], i = await askOf(g, p, src, text, names, kill && p.agent.value(g, kill) > 2 ? qs.length + 1 + l.indexOf(kill) : 0);
  if (i < qs.length) g.damagePlayer(qs[i], n, src, false); else if (i === qs.length) g.damagePlayer(p, n, src, false); else g.damageObj(l[i - qs.length - 1], n, src);
}
export const hasX = (/** @type {any} */ o) => /\{X\}/i.test(o?.card.manaCost || '');
/** a spell or ability on the stack, chosen now @param {any} g @param {any} R @param {any[]} its @param {string} text @param {(x: any) => number} [score] @returns {Promise<any>} */
export async function pickOf(g, R, its, text, score = x => (x.p === R.p ? 0 : 1) + R.p.agent.value(g, x.o) * 0.1) { if (!its.length) return null; const l = [...its].sort((a, b) => score(b) - score(a)); return l[await askOf(g, R.p, R.src, text, l.map(x => `${x.o.card.name}${x.ability ? ` (${x.label || 'ability'})` : ''}`), 0)] || null; }
/** @param {any} g @param {any} R @param {any} t @param {(x: any) => any} ok */
export const pickAb = (g, R, t, ok) => pickOf(g, R, g.stack.filter((/** @type {any} */ x) => x.ability && !x.countered && ok(x)), `${t.S}: which ability?`);
/** a copy of an ability, with new targets @param {any} g @param {any} p @param {any} it @param {any} t */
export async function copyAb(g, p, it, t) { await g.stackAbility(p, it.o, it.effects, `${it.label || 'ability'} (copy)`, 'ability', it.trig || null, it.x || 0); g.log(`${t.S} copies ${g.cn(it.o)}'s ability`, { kind: 'minor', rule: '707.10' }); }
/** the color this player needs most now @param {any} g @param {any} R @returns {Promise<string>} */
export async function oneColor(g, R) { const { p } = R, C = ['W', 'U', 'B', 'R', 'G'], n = (/** @type {string} */ c) => p.hand.reduce((/** @type {number} */ s, /** @type {any} */ o) => s + parseCost(o.card.manaCost || '').pips.filter((/** @type {string[]} */ y) => y.includes(c)).length, 0); return C[await askOf(g, p, R.src, 'Which color?', ['White', 'Blue', 'Black', 'Red', 'Green'], C.indexOf([...C].sort((a, b) => n(b) - n(a))[0]))] || 'W'; }
/** a search of the library: up to n cards, shuffled after @param {any} g @param {any} R @param {any} t @param {(o: any) => any} ok @param {number} n @param {string} what @returns {Promise<any[]>} */
export async function fetch(g, R, t, ok, n, what) { const { p } = R; if (noSearch75(g, p)) return []; g.fire('search', { p: p.idx }); const l = await t.pick(g, p, p.library.filter(ok), 0, n, `${t.S}: ${what}`, 1); const keep = new Set(l); const rest = p.library.filter((/** @type {any} */ o) => !keep.has(o)); shuffle(rest, g.rand); p.library.splice(0, p.library.length, ...rest, ...l); return l; }
/** the cards from the top until n fit (they stay where they are) @param {any} q @param {(o: any) => any} ok @param {number} n @returns {any[]} */
export function until(q, ok, n) { const out = []; for (let i = q.library.length - 1, k = 0; i >= 0 && k < n; i--) { out.push(q.library[i]); if (ok(q.library[i])) k++; } return out; }
/** @param {any} g @param {any} p @param {any} o a card cast for its mana cost now, whatever the timing */
export async function payCast(g, p, o) { const was = o.mayPlay; o.mayPlay = { p: p.idx, until: g.turn, castOnly: true }; const m = g.castMode(p, o), ok = m ? await g.cast(p, o, { mode: m }) : false; if (!ok) o.mayPlay = was; return !!ok; }
/** @param {any} g @param {any} p @param {any} o @param {any} t */
export function faceUp(g, p, o, t) { g.restoreFace(o); log(g, t, `${g.cn(o)} is turned face up`); if (o.fx.turnedUp?.length) g.queue.push({ o, effects: o.fx.turnedUp, label: 'turned face up', p }); g.fire('faceUp67', { o, p: p.idx }); }
/** the tokens made while fn runs @param {any} g @param {() => any} fn @returns {Promise<any[]>} */
export async function fresh(g, fn) { const was = new Set(every(g)); await fn(); return every(g).filter((/** @type {any} */ o) => o.token && !was.has(o)); }
/** a token with counters of its own @param {any} g @param {any} t @param {any} q @param {any} src @param {any} spec @param {number} n */
export async function grown(g, t, q, src, spec, n) { const l = await fresh(g, () => t.old({ k: 'token', n: 1, ...spec }, q, src)); for (const o of l) if (n) t.addCounters(g, o, '+1/+1', n, q); return l; }
/** @param {any} g @param {any} R @param {any} t */
export async function birds(g, R, t) { for (const q of alive(g, R.p)) { const l = await fresh(g, () => t.old({ k: 'token', n: 1, p: 2, t: 2, desc: 'black bird', kw: ['flying'] }, q)); for (const o of l) { o.tapped = true; o.goaded = { by: R.p.idx, until: Infinity }; } } return true; }
/** one effect that runs an action of this file @param {string} id @param {string} text @returns {any[]} */
export function said1(id, text) { return [{ k: 'do67', since: 67, ops: [{ op: 'own', w: { k: 'you' }, id }], text }]; }
/** two permanents change controllers @param {any} g @param {any} t @param {any} src @param {any} a @param {any} b */
export async function trade(g, t, src, a, b) { const x = g.players[a.controller], y = g.players[b.controller]; await t.old({ k: 'steal', what: 'permanent' }, x, src, [{ obj: b }]); await t.old({ k: 'steal', what: 'permanent' }, y, src, [{ obj: a }]); }
/** cards from the top until a creature card, which enters; the rest shuffled in or put on the bottom @param {any} g @param {any} t @param {any} q @param {boolean} mix */
export function turnInto(g, t, q, mix) { if (!q || q.lost) return false; const ok = (/** @type {any} */ o) => o.fx.type.creature, seen = until(q, ok, 1), o = seen.find(ok); if (o) put(g, t, q, o); if (mix) shuffle(q.library, g.rand); else bottom(g, seen); return !!o; }
/** the first n creature cards of the library enter, the rest is shuffled @param {any} g @param {any} t @param {any} p @param {number} n */
export function allCreatures(g, t, p, n) { if (!n) return false; const ok = (/** @type {any} */ o) => o.fx.type.creature, l = until(p, ok, n).filter(ok); g.together(() => { for (const o of l) g.move(o, 'battlefield', { under: p.idx }); }); for (const o of l) if (t.onBf(o)) g.trigger(o, 'etb'); shuffle(p.library, g.rand); log(g, t, `${l.length} creatures enter`); return l.length > 0; }
/** a copy of an instant or sorcery card is cast without paying @param {any} g @param {any} p @param {any} o @param {any} t */
export async function runCard(g, p, o, t) { log(g, t, `${g.pn(p)} casts a copy of ${g.cn(o)}`); await g.runEffects(p, o, o.fx.modes && !o.fx.spell?.length ? p.agent.chooseModes(g, p, o, o.fx.modes) : o.fx.spell, { x: 0, copy: true }); }
/** Pox and its kin: life, then hand, then permanents @param {any} g @param {any} R @param {any} t @param {(n: number) => number} round @param {(q: any) => any[]} what */
export async function pox(g, R, t, round, what) { const qs = alive(g, R.p); for (const q of qs) t.life(g, q, -round(Math.max(0, q.life) / 2)); for (const q of qs) { const h = q.hand.filter((/** @type {any} */ o) => o !== R.src), n = round(h.length / 2), d = n ? await q.agent.chooseDiscard(g, q, n) : []; if (d?.length) g.discard(q, d, t.S); } const gone = /** @type {any[]} */ ([]); for (const q of qs) { const l = what(q), n = round(l.length / 2); for (const o of await t.pick(g, q, l, n, n, `${t.S}: sacrifice ${n}`, -1)) gone.push([q, o]); } g.together(() => { for (const [q, o] of gone) g.sacrifice(q, o, ` (${t.S})`); }); return true; }
export const p0 = (/** @type {any} */ g, /** @type {any} */ q, /** @type {any} */ o) => q.agent.value(g, o) * 0.2;
