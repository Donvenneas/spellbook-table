// Plays the words reader77.js adds (rules 77): play76.js asks here for what it does not know itself.
import { fits67, cond, num, statics67, addCounters67, counters67, takeCounters } from './play67.js';
import { effects67, setV } from './reader67.js';
import { shuffle } from './util.js';
import { registerEffect } from './registry.js';
import * as P78 from './play78.js';

const onBf = (/** @type {any} */ o) => o?.zone === 'battlefield';
const all = (/** @type {any} */ g) => g.alive().flatMap((/** @type {any} */ q) => q.battlefield);
const has = (/** @type {any} */ g, /** @type {string} */ kind) => statics67(g).filter(({ s, x }) => x.s === kind && !g.abilitiesOff(s) && (!x.cond || cond(g, g.players[s.controller], s, x.cond)));
const mine = (/** @type {any} */ g, /** @type {string} */ kind, /** @type {any} */ p) => has(g, kind).filter(({ s }) => s.controller === p.idx);

/** @param {any} g @param {any} p @param {any} src @param {any} o @param {any} t @param {any} R @returns {boolean} */
export function fits77(g, p, src, o, t, R) { void g; void p; void src; void o; void R; void t; return P78.fits78(g, p, src, o, t, R); }
/** @param {any} g @param {any} p @param {any} src @param {any} a @param {any} R @returns {number} */
export function num77(g, p, src, a, R) {
  void R;
  switch (a.n) {
    case 'half77': return g.opponents(p).filter((/** @type {any} */ q) => q.life < (g.startLife ?? 40) / 2).length;
    case 'sevens77': return Math.floor(p.graveyard.length / 7);
    case 'alrund77': return p.hand.length + p.exile.filter((/** @type {any} */ o) => o.foretold != null).length;
    case 'polukranos77': return src?.escaped || src?.castFrom === 'graveyard' ? 12 : 6;
    default: return P78.num78(g, p, src, a, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} c @param {any} R @param {(no: any) => any} one @returns {boolean} */
export function cond77(g, p, src, c, R, one) { void g; void p; void src; void c; void R; void one; return P78.cond78(g, p, src, c, R, one); }
/** @param {any} g @param {any} w @param {any} s @param {any} q @param {any} info @param {string} ev @param {any} h @returns {any[]} */
export function match77(g, w, s, q, info, ev, h) { void g; void s; void ev; return w.ev === 'exhaust77' ? (info.p === q.idx ? h.T() : []) : P78.match78(g, w, s, q, info, ev, h); }
/** @param {any} g @param {string} ev @param {any} info */
export function marks77(g, ev, info) {
  if (g.rules >= 78) P78.marks78(g, ev, info);
  const o = info.o, p = g.players[info.p];
  if (ev === 'crime' && p) p.crime77 = g.turn;
  if (ev === 'discard' && p) p.disc77 = g.turn;
  if (ev === 'exiled75' && !o?.token) g.exiled77 = g.turn;
  if (ev === 'enter' && o) { const q = g.players[o.controller]; if (o.fx.type.land) q.lands77 = { turn: g.turn, n: (q.lands77?.turn === g.turn ? q.lands77.n : 0) + 1 }; }
  // (Nullstone Gargoyle: the first noncreature spell of a turn, whoever casts it)
  if (ev === 'anyCast' && o && !o.fx.type.creature && g.nonc77?.turn !== g.turn) g.nonc77 = { turn: g.turn, first: o.iid };
  // (earthbend: "when it dies or is exiled, return it to the battlefield tapped")
  if (ev === 'leaveBf' && o?.earth77 != null) { const q = g.players[o.earth77]; o.earth77 = null; if ((info.to === 'graveyard' || info.to === 'exile') && !o.token && !q.lost) g.queue.push({ o, effects: [{ k: 'earthback77', since: 77, text: 'return it to the battlefield tapped' }], label: 'earthbend', p: q }); }
  if (ev === 'toGy' && o) o.gyC77 = g.phase === 'combat' ? (g.combatKey77 = `${g.turn}:${g.combats65?.n || 0}`) : null;
  // (Fresh Meat, Kami of Transience: what went to its owner's graveyard from the battlefield this turn)
  if (ev === 'leaveBf' && o && info.to === 'graveyard') { const d = g.dead77?.turn === g.turn ? g.dead77 : (g.dead77 = { turn: g.turn, own: {} }); if (o.fx.type.creature) d.own[o.owner] = (d.own[o.owner] || 0) + 1; if (o.fx.type.enchantment) g.players[o.owner].ench77 = g.turn; }
  // (Face Yourself: "at the beginning of the end step, if you don't control a planeswalker, sacrifice this token")
  if (ev === 'endStep' && g.face77?.length) for (const c of [...g.face77]) { if (!onBf(c)) { g.face77.splice(g.face77.indexOf(c), 1); continue; } const q = g.players[c.controller]; if (!q.battlefield.some((/** @type {any} */ x) => x.fx.type.planeswalker)) g.sacrifice(q, c, ' (Face Yourself)'); }
}
/** @param {any} g @param {any} R @param {any} op @param {any} h the tools of play67.js one67 @returns {Promise<any>} */
export async function one77(g, R, op, h) { void g; void R; void op; void h; return P78.one78(g, R, op, h); }
/** kept up to date whenever the state is checked @param {any} g */
export function state77(g) {
  if (g.rules >= 78) P78.state78(g);
  // (The War Games: goaded for as long as the Saga stays)
  if (g.goad77?.length) g.goad77 = g.goad77.filter((/** @type {any} */ o) => { const w = o.goaded?.saga77; if (!onBf(o) || !w) return false; const s = g.objects.get(w.iid); if (onBf(s) && s.ts === w.ts) return true; o.goaded = null; return false; });
  // (Intet: the card may be played only while Intet stays on the battlefield)
  if (g.while77?.length) g.while77 = g.while77.filter((/** @type {any} */ o) => { const w = o.mayPlay?.while77; if (o.zone !== 'exile' || !w) return false; const s = g.objects.get(w.iid); if (onBf(s) && s.ts === w.ts) return true; o.mayPlay = null; return false; });
}
void fits67; void num; void addCounters67; void onBf; void all; void mine;
/** @type {Map<string, any[]>} */ const SAID77 = new Map();
/** what a sentence means, read at rules 77 (for entries that do part of their work in plain words) @param {string} t @returns {any[]} */
export function said77(t) { let l = SAID77.get(t); if (!l) { const was = setV(77); try { l = (effects67(t) || []).flatMap((/** @type {any} */ e) => e.ops || []); } finally { setV(was); } if (!l.length) throw new Error(`not read: ${t}`); SAID77.set(t, l); } return l; }

// ---------- rules other modules ask about
/** as a turn begins: who is the monarch, how many untapped lands each player has, who lost life in the turn before @param {any} g */
export function turnStart77(g) {
  g.start77 = { turn: g.turn, monarch: g.monarch ?? null, lands: g.players.map((/** @type {any} */ q) => q.battlefield.filter((/** @type {any} */ o) => o.fx.type.land && !o.tapped).length) };
  for (const q of g.players) if (q.lostLifeTurn === g.turn - 1) q.lostLast77 = g.turn - 1;
  if (g.free77?.length) g.free77 = g.free77.filter((/** @type {any} */ x) => x.p !== g.active);
}
/** the choice a card asks for as it enters: True-Name Nemesis @param {any} g @param {any} p @param {any} o */
export async function asks77(g, p, o) {
  if (!(o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'foe77')) return;
  const l = [...g.opponents(p).filter((/** @type {any} */ q) => !q.lost), p]; let i = 0;
  const foe = p.agent.strongestOpponent?.(g, p) || p.agent.weakestOpponent(g, p); if (foe) i = Math.max(0, l.indexOf(foe));
  if (p.agent.pick67Async) i = await p.agent.pick67Async(g, p, o, `${o.card.name}: choose a player`, l.map(q => q.name));
  o.foe77 = l[i]?.idx; g.log(`${g.cn(o)} has protection from ${g.pn(l[i])}`, { kind: 'minor', rule: '702.16k' });
}
/** protection from a player: whatever that player controls or owns outside the battlefield (702.16k) @param {any} g @param {any} o @param {any} src */
export function foe77(g, o, src) {
  if (g.abilitiesOff(o) || !(o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'foe77')) return false;
  if (o.foe77 == null) o.foe77 = (g.players[o.controller].agent.weakestOpponent(g, g.players[o.controller]) || g.opponents(g.players[o.controller])[0])?.idx;
  return src.controller === o.foe77;
}
/** can't be blocked until its goader's next turn (Sly Instigator) @param {any} g @param {any} a */
export const free77 = (g, a) => !!g.free77?.some((/** @type {any} */ x) => x.iid === a.iid && x.ts === a.ts);
/** damage that becomes counters: Ugin's Conjurant, Phyrexian Hydra; Soul-Scar Mage @param {any} g @param {any} o @param {number} n @param {any} src @param {boolean} combat @returns {boolean} */
export function shed77(g, o, n, src, combat) {
  if (!onBf(o)) return false;
  const w = g.abilitiesOff(o) ? null : (o.fx.st67 || []).find((/** @type {any} */ y) => y.s === 'shed77' && y.swans);
  if (w) { const q = g.players[src?.controller ?? -1]; g.log(`${n} damage to ${g.cn(o)} is prevented`, { kind: 'minor', rule: '615.1' }); if (q && !q.lost) g.draw(q, n); return true; }
  const x = g.abilitiesOff(o) ? null : (o.fx.st67 || []).find((/** @type {any} */ y) => y.s === 'shed77');
  if (x?.pummel) { if (!(o.counters > 0)) return false; const k = Math.min(o.counters, n); o.counters -= k; o.lost79 = k; g.log(`${n} damage to ${g.cn(o)} is prevented: it loses ${k} +1/+1 counters`, { kind: 'minor', rule: '615.1' }); g.queue.push({ o, effects: [{ k: 'do67', since: 67, ops: x.pummel, text: 'it deals that much damage to any target' }], label: 'counters removed', p: g.players[o.controller] }); return true; }
  if (x?.one || x?.sekki) {   // (rules 78: Oathsworn Knight loses one counter, Sekki makes Spirits)
    if (x.one && !(o.counters > 0)) return false;
    const k = x.one ? 1 : Math.min(Math.max(0, o.counters), n); o.counters -= k; g.log(`${n} damage to ${g.cn(o)} is prevented: it loses ${k} +1/+1 counter${k === 1 ? '' : 's'}`, { kind: 'minor', rule: '615.1' });
    if (x.sekki) g.queue.push({ o, effects: [{ k: 'token', n, p: 1, t: 1, desc: 'colorless spirit', kw: [] }], label: 'damage prevented', p: g.players[o.controller] }); return true;
  }
  if (x && (x.minus || o.counters > 0)) {
    if (x.minus) addCounters67(g, o, '-1/-1', n, g.players[o.controller]); else o.counters -= Math.min(o.counters, n);
    g.log(`${n} damage to ${g.cn(o)} is prevented: ${x.minus ? 'it gets that many -1/-1 counters' : 'it loses that many +1/+1 counters'}`, { kind: 'minor', rule: '615.1' }); return true;
  }
  if (!combat && o.fx.type.creature && src && src.controller != null && src.controller !== o.controller && has(g, 'scar77').some(({ s }) => s.controller === src.controller && g.opponents(g.players[s.controller]).includes(g.players[o.controller]))) { addCounters67(g, o, '-1/-1', n, g.players[src.controller]); g.log(`${n} damage to ${g.cn(o)} becomes -1/-1 counters`, { kind: 'minor', rule: '614.1a' }); return true; }
  return false;
}
/** spells nobody may cast now: Basandra (during combat), City of Solitude (on another player's turn), Innocuous Researcher @param {any} g @param {any} p */
export function noCast77(g, p) {
  if (p.quietOn77) { if (g.active === p.idx && (p.turnsTaken67 || 0) > p.quiet77) p.quietOn77 = false; else return true; }
  if (g.phase === 'combat' && has(g, 'peace77').length) return true;
  return g.active !== p.idx && has(g, 'solitude77').length > 0;
}
/** abilities nobody may activate now (City of Solitude) @param {any} g @param {any} o */
export const locked77 = (g, o) => o.controller !== g.active && has(g, 'solitude77').length > 0;
/** "If you would lose the game, instead …": Lich's Mirror, Exquisite Archangel @param {any} g @param {any} q @returns {boolean} */
export function save77(g, q) {
  const s = mine(g, 'save77', q)[0]; if (!s || q.conceded) return false;
  q.drewFromEmpty = false; const o = s.s;
  if (s.x.how === 'angel') { g.move(o, 'exile'); q.life = g.startLife ?? 40; }
  else {
    const l = [...q.hand, ...q.graveyard, ...all(g).filter((/** @type {any} */ x) => x.owner === q.idx)];
    g.together(() => { for (const x of l) g.move(x, 'library'); }); shuffle(q.library, g.rand); g.draw(q, 7); q.life = 20;
  }
  g.emit('life', { p: q.idx, d: 0 });
  g.log(`${g.pn(q)} would lose the game: ${g.cn(o)} saves them at ${q.life} life`, { kind: 'loss', rule: '614.1a' }); return true;
}

// ---------- earthbend (rules 77; before, it made a token creature) and amass inside other words
registerEffect('earthbend77', {
  since: 77, describe: e => `earthbend ${e.n}`,
  async resolve(g, p, src, e, ctx, tgt, X) {
    const n = Math.max(0, X(e.n)), l = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.land && g.canTarget(p, o, src)); if (!l.length) return;
    // (the AI keeps one land growing once it has few lands to spare; otherwise it wakes an untapped basic land)
    const grown = l.filter((/** @type {any} */ o) => o.earth77 != null).sort((/** @type {any} */ a, /** @type {any} */ b) => g.power(b) - g.power(a)), rest = l.filter((/** @type {any} */ o) => !o.fx.type.creature).sort((/** @type {any} */ a, /** @type {any} */ b) => (a.tapped ? 1 : 0) - (b.tapped ? 1 : 0) || (a.fx.type.basic ? 0 : 1) - (b.fx.type.basic ? 0 : 1) || a.iid - b.iid);
    let o = grown.length && (l.length < 5 || n < 2) ? grown[0] : rest[0] || grown[0] || l[0];
    if (p.agent.chooseCardsAsync) o = (await p.agent.chooseCardsAsync(g, p, l, 1, `${src.card.name}: earthbend ${n} which land?`))?.[0] || o;
    o.fxMod67 = true; o.fx = { ...o.fx, type: { ...o.fx.type, creature: true }, kw: new Set([...o.fx.kw, 'haste']) }; o.animPT = { p: 0, t: 0, turn: Infinity, ts: ++g.tsN }; o.earth77 = p.idx; g._st67 = null;
    if (n) addCounters67(g, o, '+1/+1', n, p); (ctx.made65 ||= []).push(o);
    g.log(`${g.pn(p)} earthbends ${n}: ${g.cn(o)} is a ${g.power(o)}/${g.toughness(o)} creature`, { kind: 'minor' });
    g.fire('earthbend77', { o, p: p.idx, n });
  },
  aiWorth: (g, p, e) => 1 + (typeof e.n === 'number' ? e.n : 2),
});
registerEffect('earthback77', {
  since: 77, describe: () => 'return it to the battlefield tapped',
  async resolve(g, p, src) { if (!['graveyard', 'exile'].includes(src.zone)) return; g.move(src, 'battlefield', { under: p.idx, tapped: true }); if (onBf(src)) { src.tapped = true; g.trigger(src, 'etb'); g.log(`${g.cn(src)} returns tapped`, { kind: 'minor' }); } },
  aiWorth: () => 1,
});
/** "earthbend N" and "amass Goblins N" were read as a new token: the effect they are at rules 77 @param {any} e @param {any} src @returns {any} */
export function restate77(e, src) {
  if (e.desc === 'land elemental') return { k: 'earthbend77', since: 77, n: e.p };
  if (e.desc === 'orc army') return { k: 'amass65', since: 65, n: e.p, type: (/amass (zombie|orc|goblin)/i.exec(`${src?.card?.text || ''} ${src?.card?.fullText || ''}`)?.[1] || 'zombie').toLowerCase() };
  return null;
}
const KW77 = new Set(['flying', 'first strike', 'double strike', 'deathtouch', 'haste', 'hexproof', 'indestructible', 'lifelink', 'menace', 'reach', 'trample', 'vigilance', 'shadow', 'decayed']);
/** "Remove an indestructible counter": keyword counters are kept apart from the other named ones, so before rules 77 nobody could pay this (Arwen, the Myojin) @param {any} g @param {any} o @param {{ kind: string, n: number }} c @returns {boolean | null} null: another kind of counter */
export const canCtr77 = (g, o, c) => (KW77.has(c.kind) ? Math.max(o.named?.[c.kind] || 0, counters67(g, o, c.kind)) >= c.n : null);
/** @param {any} o @param {{ kind: string, n: number }} c */
export const payCtr77 = (o, c) => takeCounters(o, c.kind, c.n);
/** damage to a player that goes elsewhere: Delaying Shield's counters, Immortal Coil's graveyard @param {any} g @param {any} q @param {number} n @returns {boolean} */
export function bank77(g, q, n) {
  const h = mine(g, 'bank77', q)[0]; if (!h) return false; const { s, x } = h;
  if (x.how === 'delay') { addCounters67(g, s, 'delay', n, q); g.log(`${n} damage to ${g.pn(q)} becomes delay counters`, { kind: 'minor', rule: '614.1a' }); return true; }
  const l = [...q.graveyard].sort((/** @type {any} */ a, /** @type {any} */ b) => q.agent.value(g, a) - q.agent.value(g, b)).slice(0, n); for (const o of l) g.move(o, 'exile');
  g.log(`${n} damage to ${g.pn(q)} is prevented: ${l.length} cards of their graveyard are exiled`, { kind: 'minor', rule: '615.1' }); return true;
}
/** a player with protection from a creature type (Gor Muldrak) @param {any} g @param {any} q @param {any} src */
export const youProt77 = (g, q, src) => !!src?.fx && mine(g, 'youProt77', q).some(({ x }) => g.isA(src, x.sub));
