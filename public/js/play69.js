// Plays the words reader69.js adds (rules 69): play68.js asks here for what it does not know itself, and the engine for the
// rules a permanent changes (damage that hits something else, a second kicker, cards that go to exile, no extra turns).
import { parseCost } from './basics.js';
import { fits67, cond, num, players67, pool67, stat67, statics67, addCounters67, run67 } from './play67.js';
import { on68 } from './play68.js';
import * as P70 from './play70.js';
import * as P74 from './play74.js';
import * as P72 from './play72.js';

const onBf = (/** @type {any} */ o) => o?.zone === 'battlefield';
const all = (/** @type {any} */ g) => g.alive().flatMap((/** @type {any} */ q) => q.battlefield);
const has = (/** @type {any} */ g, /** @type {string} */ kind) => statics67(g).filter(({ x }) => x.s === kind);
const mine = (/** @type {any} */ g, /** @type {string} */ kind, /** @type {any} */ p) => has(g, kind).filter(({ s, x }) => s.controller === p.idx && !g.abilitiesOff(s) && (!x.cond || cond(g, p, s, x.cond)));
const sum = (/** @type {any[]} */ l) => l.reduce((a, b) => a + b, 0);
/** do two creatures share a creature type? @param {any} g @param {any} a @param {any} b */
const share = (g, a, b) => !!a.fx.type.creature && !!b.fx.type.creature && ((a.fx.kw.has('changeling') && (b.fx.subtypes.length > 0 || b.fx.kw.has('changeling'))) || (b.fx.kw.has('changeling') && a.fx.subtypes.length > 0) || a.fx.subtypes.some((/** @type {string} */ t) => b.fx.subtypes.includes(t)));

// ---------- filters, players, amounts, conditions
/** @param {any} g @param {any} p @param {any} src @param {any} o @param {any} t @param {any} R @returns {boolean} */
export function fits69(g, p, src, o, t, R) {
  switch (t.t) {
    case 'sharesMine69': return p.battlefield.some((/** @type {any} */ x) => x !== o && share(g, x, o)) !== !!t.no;
    case 'onlyName69': return !g.players[o.controller].battlefield.some((/** @type {any} */ x) => x !== o && x.card.name === o.card.name);
    case 'hasAb69': return (o.fx.abilities || []).length > 0 || !!o.fx.equip || (!!o.fx.mana && !o.fx.type.basic);
    case 'among69': return (R.pile || R.it || []).includes(o);
    case 'fromHand69': return o.castFrom === 'hand' || o.zone === 'hand';
    case 'offHand69': return ['graveyard', 'exile'].includes(o.zone);
    case 'selfName69': return o !== src && o.card.name === src?.card.name;
    default: return P70.fits70(g, p, src, o, t, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} w @param {any} R @returns {any[]} */
export function players69(g, p, src, w, R) {
  void src;
  if (w.k === 'youAtk69') { const q = g.players[R?.trig?.p ?? g.active]; return [p, q].filter((x, i, a) => x && !x.lost && a.indexOf(x) === i); }
  if (w.k === 'friend69' || w.k === 'foe69') return g.order(g.active).filter((/** @type {any} */ q) => !q.lost && (g.friends69 || [p.idx]).includes(q.idx) === (w.k === 'friend69'));
  return P70.players70(g, p, src, w, R);
}
/** @param {any} g @param {any} p @param {any} src @param {any} a @param {any} R @returns {number} */
export function num69(g, p, src, a, R) {
  const tN = (/** @type {any} */ v) => (v?.turn === g.turn ? v.n : 0);
  switch (a.n) {
    case 'party69': { const l = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature), ts = new Set(l.flatMap((/** @type {any} */ o) => o.fx.subtypes)); return l.length ? Math.max(l.filter((/** @type {any} */ o) => o.fx.kw.has('changeling')).length, ...[...ts].map(t => l.filter((/** @type {any} */ o) => g.isA(o, t)).length)) : 0; }
    case 'lostOpp69': return sum(g.opponents(p).map((/** @type {any} */ q) => tN(q.lost69)));
    case 'dmgOpp69': return sum(g.opponents(p).map((/** @type {any} */ q) => tN(a.nc ? q.nonHit69 : q.allHit69)));
    case 'gained69': return tN(p.gained69);
    case 'pctrOpp69': return sum(g.opponents(p).map((/** @type {any} */ q) => q[a.kind] || 0));
    case 'pool69': return (p.pool || []).filter((/** @type {any} */ u) => !a.c || (u.colors.length === 1 && u.colors[0] === a.c)).length;
    case 'hitOpps69': return g.opponents(p).filter((/** @type {any} */ q) => q.combatHit69 === g.turn).length;
    case 'died69': return tN(a.nt ? g.diedNt69 : g.died69);
    case 'casts69': { const q = a.that ? players67(g, p, src, { k: 'that' }, R)[0] : p; return q ? g.castThisTurn(q).filter((/** @type {any} */ o) => fits67(g, p, src, o, a.f, R)).length : 0; }
    case 'lostTheir69': return tN(players67(g, p, src, { k: 'that' }, R)[0]?.lost69 ?? (R.aim?.(0)?.player != null ? g.players[R.aim(0).player].lost69 : null));
    case 'theirs69': return R.me == null ? 0 : (R.it || []).filter((/** @type {any} */ o) => R.ctl?.get(o.iid) === R.me).length;
    case 'pow69': return 2 ** Math.min(12, R.x ?? R.ctx?.x ?? src?.castX ?? 0);
    case 'removed69': return src?.removed69 || 0;
    default: return P70.num70(g, p, src, a, R);
  }
}
/** @param {any} g @param {any} p @param {any} src @param {any} c @param {any} R @param {(no: any) => any} one @returns {boolean} */
export function cond69(g, p, src, c, R, one) {
  switch (c.t) {
    case 'solved69': return !!src?.solved69;
    case 'atkN69': return new Set(g.players.flatMap((/** @type {any} */ q) => [...q.battlefield, ...q.graveyard, ...q.exile]).filter((/** @type {any} */ o) => o.atk68?.turn === g.turn)).size >= c.n;
    case 'colors69': return new Set(p.battlefield.flatMap((/** @type {any} */ o) => g.colorsOf(o)).filter((/** @type {string} */ x) => x !== 'C')).size >= c.n;
    case 'trigN69': return c.op === '=' ? R.trig?.n === c.n : (R.trig?.n || 0) >= c.n;
    case 'atkOpp69': { const q = g.players[R.trig?.p ?? g.active]; return !!q && q !== p && g.opponents(p).includes(q); }
    case 'dealt69': return !!src && src.dealt69 === src.ts;
    case 'excess69': if (!(R.excess > 0)) return false; R.n = R.excess; return true;   // ("create that many": the excess)
    case 'disc69': return (c.any ? g.alive() : g.opponents(p)).some((/** @type {any} */ q) => q.disc68?.turn === g.turn);
    case 'plHitBy69': return (g.hits69?.turn === g.turn ? g.hits69.l : []).some((/** @type {any} */ o) => fits67(g, p, src, o, c.f, R));
    case 'creMana69': return (((c.it && R.trig?.o) || src)?.creMana69 || 0) >= c.n;
    case 'fromGy69': return (R.trig?.os || [R.trig?.o]).some((/** @type {any} */ o) => o && (o.from67 === 'graveyard' || o.castFrom === 'graveyard'));
    case 'allLife69': return g.alive().every((/** @type {any} */ q) => q.life <= c.n);
    case 'noneCtl69': return g.alive().some((/** @type {any} */ q) => !q.battlefield.some((/** @type {any} */ o) => fits67(g, p, src, o, c.f, R)));
    case 'loyal69': return p.loyal69 === g.turn;
    case 'ctrOn69': return src?.ctrOn69 === g.turn;
    case 'susp69': return src?.zone === 'exile' && (src.timeCounters || 0) > 0;
    case 'did69': return !!R.did;
    case 'kick69': return !!src?.kicks69?.includes(c.cost);
    case 'excessOn69': { const o = R.trig?.that || R.it?.[0]; return !!o && o.excess69 === g.turn; }
    case 'stepNow69': return c.s === 'combat' ? g.phase === 'combat' : g.phase === 'combat' && all(g).some((/** @type {any} */ o) => o.attacking != null) && !all(g).some((/** @type {any} */ o) => o.blocking != null);
    case 'turnsMe69': return (p.turnsTaken67 || 0) >= c.n;
    case 'common69': { /** @type {Record<string, number>} */ const n = { W: 0, U: 0, B: 0, R: 0, G: 0 }; for (const o of all(g)) for (const k of g.colorsOf(o)) if (k in n) n[k]++; return n[c.col] > 0 && n[c.col] === Math.max(...Object.values(n)); }
    default: return P70.cond70(g, p, src, c, R, one);
  }
}
/** @param {any} g @param {any} w @param {any} s @param {any} q @param {any} info @param {string} ev @param {any} h @returns {any[]} */
export function match69(g, w, s, q, info, ev, h) {
  void ev;
  switch (w.ev) {
    case 'milled69': { if (w.who && !h.whoOk(w.who, info.p)) return []; const l = info.os.filter((/** @type {any} */ o) => fits67(g, q, s, o, w.f, { trig: info })); return l.length ? [{ os: l, n: l.length, p: info.p, o: l[0] }] : []; }
    case 'minus69': return h.obj(info.o) ? [{ o: info.o, that: info.o, n: info.n, p: info.o.controller }] : [];
    case 'youTarget69': return info.target === q.idx && g.opponents(q).some((/** @type {any} */ x) => x.idx === info.p) ? [{ p: info.p, o: info.o }] : [];
    case 'hurtBy69': { const by = info.src50; return by && h.obj(info.o) && g.opponents(q).some((/** @type {any} */ x) => x.idx === by.controller) ? [{ o: by, that: by, p: by.controller, n: info.n }] : []; }
    default: return P70.match70(g, w, s, q, info, ev, h);
  }
}
/** marks kept for later questions, from the events @param {any} g @param {string} ev @param {any} info */
export function marks69(g, ev, info) {
  if (g.rules >= 70) P70.marks70(g, ev, info);
  const add = (/** @type {any} */ t, /** @type {string} */ k, /** @type {number} */ n) => { t[k] = { turn: g.turn, n: (t[k]?.turn === g.turn ? t[k].n : 0) + n }; };
  if (ev === 'playerDamaged50' && info.o) {
    const q = g.players[info.target]; info.o.dealt69 = info.o.ts;
    if (q) { add(q, 'allHit69', info.n || 0); if (!info.combat) add(q, 'nonHit69', info.n || 0); else { q.combatHit69 = g.turn; if (g.hits69?.turn !== g.turn) g.hits69 = { turn: g.turn, l: [] }; g.hits69.l.push(info.o); } }
  } else if (ev === 'damaged') { if (info.src50) info.src50.dealt69 = info.src50.ts; if (info.o.fx.type.creature && info.o.damage > g.toughness(info.o)) info.o.excess69 = g.turn; }
  else if (ev === 'loseLife') add(g.players[info.p], 'lost69', info.n || 0);
  else if (ev === 'gainLife') add(g.players[info.p], 'gained69', info.n || 0);
  else if (ev === 'leaveBf' && info.to === 'graveyard' && info.o.fx.type.creature) { add(g, 'died69', 1); if (!info.o.token) add(g, 'diedNt69', 1); }
  else if ((ev === 'counterPut' || ev === 'anyCtr68' || ev === 'minusPut50') && info.o) info.o.ctrOn69 = g.turn;
  else if (ev === 'loyalty68' || ev === 'loyalty') { const q = g.players[info.p]; if (q) q.loyal69 = g.turn; }
}

// ---------- actions
/** @param {any} g @param {any} R @param {any} op @param {any} h the tools of play67.js one67 @returns {Promise<any>} */
export async function one69(g, R, op, h) {
  const { p, src } = R, { S, N, who, get, objs, note, life, yes, pick } = h;
  const ask = async (/** @type {any} */ q, /** @type {string} */ t, /** @type {string[]} */ l, /** @type {number} */ ai) => (q.agent.pick67Async ? await q.agent.pick67Async(g, q, src, t, l) : ai);
  switch (op.op) {
    case 'friends69': {
      // (an AI pilot calls itself a friend and everybody else a foe; a person says it for each player)
      const l = []; for (const q of g.order(p.idx)) if (!q.lost && await ask(p, `${q.name}: friend or foe?`, ['Friend', 'Foe'], q === p ? 0 : 1) === 0) l.push(q.idx);
      g.friends69 = l; g.log(`${S}: friends ${l.map((/** @type {number} */ i) => g.pn(g.players[i])).join(', ') || 'none'}`, { kind: 'minor' }); return true;
    }
    case 'one69': { const l = (R.it || []).filter((/** @type {any} */ o) => !onBf(o)); if (!l.length) return false; const o = op.rand ? l[Math.floor(g.rand() * l.length)] : (await pick(g, p, l, 1, 1, `${S}: choose one`, 1))[0]; R.it = o ? [o] : []; return !!o; }
    case 'payX69': {
      let most = 0; const cost = (/** @type {number} */ x) => ({ generic: x * op.k, pips: [], x: 0 });
      while (most < 60 && g.planPayment(p, cost(most + 1))) most++;
      const x = p.agent.pick67Async ? await ask(p, `${src.card.name}: pay how much for X?`, Array.from({ length: most + 1 }, (_, i) => String(i)), 0) : Math.max(0, op.cap69 != null ? Math.min(most, op.cap69) : most);
      if (!x) { R.xw = 0; R.n = 0; return false; }
      g.commitPayment(p, g.planPayment(p, cost(x))); R.xw = x; R.n = x; g.log(`${g.pn(p)} pays {${x * op.k}} (${S}: X = ${x})`, { kind: 'minor' }); return true;
    }
    case 'join69': {
      let n = 0;
      for (const q of g.order(p.idx)) {
        if (q.lost) continue; let most = 0; while (most < 60 && g.planPayment(q, { generic: most + 1, pips: [], x: 0 })) most++;
        const x = q.agent.pick67Async ? await ask(q, `${src.card.name}: pay any amount of mana (every player uses the total)`, Array.from({ length: most + 1 }, (_, i) => String(i)), 0) : q === p ? most : 0;
        if (x) { g.commitPayment(q, g.planPayment(q, { generic: x, pips: [], x: 0 })); n += x; g.log(`${g.pn(q)} pays {${x}} (${S})`, { kind: 'minor' }); }
      }
      R.n = n; return n > 0;
    }
    case 'redir69': { const to = objs(g, R, op.on)[0]; if (!onBf(to)) return false; (g.redir69 ||= []).push({ turn: g.turn, n: N(op.n), from: op.from === 'you' ? { pl: p.idx } : { o: src.iid }, to: to.iid }); g.log(`${S}: the next ${N(op.n)} damage is dealt to ${g.cn(to)} instead`, { kind: 'minor', rule: '614.9' }); return true; }
    case 'stealCard69': {
      const q = players67(g, p, src, { k: 'that' }, R)[0]; if (!q) return false;
      const [o] = await pick(g, p, [...q.graveyard, ...q.hand].filter((/** @type {any} */ x) => fits67(g, p, src, x, op.f, R)), 1, 1, `${S}: exile a card from ${q.name}'s graveyard or hand`, 1);
      if (!o) return false; g.move(o, 'exile'); o.with67 = src.iid; R.it = [o]; g.log(`${S} exiles ${g.cn(o)}`, { kind: 'removal' }); return true;
    }
    case 'ownCtl69': { let n = 0; for (const o of all(g)) { if (o.controller === o.owner || g.players[o.owner].lost || (op.w === 'creature' && !o.fx.type.creature) || (op.w === 'nontoken' && o.token)) continue; const q = g.players[o.owner]; await h.old({ k: 'steal', what: 'permanent', temp: false }, q, src, [{ obj: o }]); n++; } return n > 0; }
    case 'untilN69': {
      let got = 0;
      for (const q of who()) {
        const seen = [], hit = [];
        while (q.library.length > seen.length && hit.length < op.n && seen.length < 400) { const o = q.library[q.library.length - 1 - seen.length]; seen.push(o); if (fits67(g, p, src, o, op.f, R)) hit.push(o); }
        g.log(`${g.pn(q)} reveals ${seen.length} card${seen.length === 1 ? '' : 's'}, down to ${hit.map(o => g.cn(o)).join(', ') || 'nothing'} (${S})`, { kind: 'minor' });
        const rest = seen.filter(o => !hit.includes(o)); for (const o of rest) { q.library.splice(q.library.indexOf(o), 1); } for (let k = rest.length; k > 0; k--) q.library.unshift(...rest.splice(Math.floor(g.rand() * rest.length), 1));
        for (const o of hit) { g.move(o, op.to || 'hand', op.to === 'battlefield' ? { under: q.idx, tapped: op.tapped } : {}); if (onBf(o)) g.trigger(o, 'etb'); }
        R.it = hit; got += hit.length;
      }
      R.n = got; return got > 0;
    }
    case 'plot69': { const l = (R.it || []).filter((/** @type {any} */ o) => o.zone === 'exile' && !o.fx.type.land); for (const o of l) { o.foretold = g.turn; o.plot69 = true; o.mayPlay = { p: o.owner, until: Infinity }; g.log(`${g.cn(o)} becomes plotted (${S})`, { kind: 'minor', rule: '702.170c' }); } return l.length > 0; }
    case 'piles69': {
      const l = (R.it || R.pile || []).filter((/** @type {any} */ o) => !onBf(o)); if (!l.length) return false;
      const v = (/** @type {any} */ o) => p.agent.value(g, o) + (o.card.cmc || 0) * 0.3, q = p.agent.weakestOpponent(g, p); /** @type {any[][]} */ let two = [[], []];
      const w = (/** @type {any[]} */ x) => sum(x.map(o => v(o) + 0.5));
      if (q?.agent.chooseCardsAsync) { const a = (await q.agent.chooseCardsAsync(g, q, l, l.length, `${S}: choose the cards of the first pile`)) || []; two = [a, l.filter((/** @type {any} */ o) => !a.includes(o))]; } else for (const o of [...l].sort((a, b) => v(b) - v(a))) (w(two[0]) <= w(two[1]) ? two[0] : two[1]).push(o);
      const i = await ask(p, `${src.card.name}: which pile goes to your hand?`, two.map(x => x.map(o => o.card.name).join(', ') || 'no cards'), w(two[0]) >= w(two[1]) ? 0 : 1);
      for (const o of two[i]) if (o.zone !== 'hand') g.move(o, 'hand');
      for (const o of two[1 - i]) { if (op.other === 'bottom') { if (o.zone === 'library') { const lib = g.players[o.owner].library; lib.splice(lib.indexOf(o), 1); lib.unshift(o); } else g.move(o, 'library', { bottom: true }); } else g.move(o, 'graveyard'); }
      g.log(`${g.pn(p)} takes ${two[i].map(o => g.cn(o)).join(', ') || 'nothing'} (${S})`, { kind: 'minor', rule: '700.3' }); R.it = two[i]; return true;
    }
    case 'keepOne69': {
      const gone = [];
      for (const q of g.order(g.active)) {
        if (q.lost) continue; const pool = q.battlefield.filter((/** @type {any} */ o) => fits67(g, q, src, o, { ...op.f, ctl: null }, R)), keep = new Set();
        for (const f of op.l) { const [o] = await pick(g, q, pool.filter((/** @type {any} */ x) => !keep.has(x) && fits67(g, q, src, x, { ...f, ctl: null }, R)), 1, 1, `${S}: choose one to keep`, 1); if (o) keep.add(o); }
        gone.push(...pool.filter((/** @type {any} */ o) => !keep.has(o)));
      }
      g.together(() => { for (const o of gone) if (onBf(o)) g.sacrifice(g.players[o.controller], o, ` (${S})`); }); R.it = gone; R.n = gone.length; return gone.length > 0;
    }
    case 'even69': {
      const of = (/** @type {any} */ q) => (op.hand ? q.hand.filter((/** @type {any} */ o) => o !== src) : q.battlefield.filter((/** @type {any} */ o) => fits67(g, q, src, o, op.f, R)));
      const n = Math.min(...g.alive().map((/** @type {any} */ q) => of(q).length)); let any = false;
      for (const q of g.order(g.active)) { if (q.lost) continue; const l = of(q), k = l.length - n; if (k <= 0) continue; any = true; const give = await pick(g, q, l, k, k, `${S}: choose ${k} to ${op.hand ? 'discard' : 'sacrifice'}`, -1); if (op.hand) g.discard(q, give, ` (${S})`); else for (const o of give) if (onBf(o)) g.sacrifice(q, o, ` (${S})`); }
      return any;
    }
    case 'castIf69': { let n = 0; for (const o of (R.it || [])) { const mv = o.card.cmc || 0, v = N(op.v); if (o.fx.type.land || !['exile', 'graveyard', 'hand'].includes(o.zone) || !(op.lt ? mv < v : mv <= v)) continue; if (op.gone68) o.gone68 = true; if (await yes(g, p, o, `cast ${o.card.name} without paying its mana cost`, () => true) && await g.cast(p, o, { mode: { alt: 'free' } })) n++; } return n > 0; }
    case 'freeOne69': { const l = p.exile.concat(...g.players.filter((/** @type {any} */ q) => q !== p).map((/** @type {any} */ q) => q.exile)).filter((/** @type {any} */ o) => o.with67 === src.iid && !o.fx.type.land); for (const o of l) o.mayPlay = { p: p.idx, until: g.turn, castOnly: true, free: op.free, anyMana: true, one68: `${src.iid}:${g.steps}`, back69: o.mayPlay || null }; if (l.length) g.log(`${g.pn(p)} may cast one of ${l.length} card${l.length === 1 ? '' : 's'} exiled with ${S}${op.free ? ' without paying its mana cost' : ''}`, { kind: 'minor' }); return l.length > 0; }
    case 'solve69': if (!onBf(src) || src.solved69) return false; src.solved69 = true; g._st67 = null; g.log(`${S} is solved`, { kind: 'cast', rule: '719.3b' }); return true;
    case 'top69': {
      const q = who()[0], o = q?.library[q.library.length - 1]; if (!o) return false; g.log(`${g.pn(q)} reveals ${g.cn(o)} (${S})`, { kind: 'minor' });
      const go = (/** @type {string} */ to) => { g.move(o, to, to === 'battlefield' ? { under: q.idx, tapped: op.tapped } : {}); if (onBf(o)) g.trigger(o, 'etb'); }; R.it = [o];
      if (fits67(g, p, src, o, op.f, R) && (!op.may || await yes(g, p, src, `put ${o.card.name} ${op.to === 'hand' ? 'into your hand' : 'onto the battlefield'}`, () => true))) { go(op.to); return true; }
      if (op.other) { if (!op.omay || await yes(g, p, src, `put ${o.card.name} into your ${op.other}`, () => (o.card.cmc || 0) > 5 || !!o.fx.type.land)) go(op.other); } else await h.run(g, R, op.no);
      return false;
    }
    case 'noGainEver69': for (const q of who()) { q.noGainEver69 = true; g.log(`${g.pn(q)} can't gain life for the rest of the game (${S})`, { kind: 'removal' }); } return true;
    case 'hidden69': { if (src.hidden25 == null) return false; await h.old({ k: 'playHidden', cond: null }); return true; }
    case 'noHex69': p.noHex69 = g.turn; g.log(`${S}: hexproof doesn't stop ${g.pn(p)} this turn`, { kind: 'minor' }); return true;
    case 'peekOne69': for (const q of who()) { const o = q.hand[Math.floor(g.rand() * q.hand.length)]; if (o) { if (p.agent.human) o.seenBy67 = p.idx; g.log(`${g.pn(p)} looks at a card in ${g.pn(q)}'s hand (${S})`, { kind: 'minor' }); } } return true;
    case 'vote69': {
      /** @type {Map<any, number>} */ const n = new Map(), pool = pool67(g, p, src, op.f, R); if (!pool.length) return false;
      for (const q of g.order(p.idx)) {
        if (q.lost) continue; const v = (/** @type {any} */ o) => p.agent.value(g, o), l = [...pool].sort((a, b) => (Number(a.controller === q.idx) - Number(b.controller === q.idx)) || v(b) - v(a) || a.iid - b.iid);
        const c = q.agent.chooseCardsAsync ? (await q.agent.chooseCardsAsync(g, q, pool, 1, `${S}: vote for a permanent`))?.[0] || l[0] : l[0]; n.set(c, (n.get(c) || 0) + 1); g.log(`${g.pn(q)} votes for ${g.cn(c)} (${S})`, { kind: 'minor', rule: '701.38a' });
      }
      const most = Math.max(...n.values()); R.it = [...n].filter(([, k]) => k === most).map(([o]) => o); R.n = R.it.length; return true;
    }
    case 'keepHit69': R.hit69 = R.it; return true;
    case 'castHit69': { const o = (R.hit69 || []).find((/** @type {any} */ x) => x.zone === 'exile'); return !!o && !!await g.cast(p, o, { mode: { alt: 'free' } }); }
    case 'noCtr69': { let n = 0; for (const q of who()) for (const k of ['poison', 'energy', 'experience', 'rad']) if (q[k] > 0) { n += q[k]; q[k] = 0; } if (n) g.log(`${S}: ${n} counter${n === 1 ? '' : 's'} removed from players`, { kind: 'minor' }); return n > 0; }
    case 'evid69': return evidence(g, p, op.n);
    case 'exBottom69': { const l = []; for (const q of who()) { const o = q.library[0]; if (!o) continue; g.move(o, 'exile'); o.with67 = src.iid; if (op.hide68) o.seenBy57 = p.idx; l.push(o); } R.it = l; R.pile = l; R.n = l.length; if (l.length) g.log(`${S}: ${l.length} card${l.length === 1 ? '' : 's'} exiled from the bottom of a library`, { kind: 'minor' }); return l.length > 0; }
    case 'typeNow69': { const l = objs(g, R, op.on).filter(onBf), t = src.typeNow67 || src.chosenType; if (!t) return false; for (const o of l) o.subTurn64 = { turn: g.turn, subs: [t] }; g._st67 = null; note(g, R, l); if (l.length) g.log(`${l.map((/** @type {any} */ o) => g.cn(o)).slice(0, 6).join(', ')}: ${t} until end of turn (${S})`, { kind: 'minor' }); return l.length > 0; }
    case 'diffPow69': { const seen = new Set(), l = []; for (const o of [...p.battlefield].filter(x => x.fx.type.creature).sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a))) if (!seen.has(g.power(o))) { seen.add(g.power(o)); l.push(o); } R.it = l; R.n = l.length; return l.length > 0; }
    case 'unctrN69': {
      const c = counters(src, op.kind), k = p.agent.pick67Async ? await ask(p, `${src.card.name}: remove how many ${op.kind} counters?`, Array.from({ length: c + 1 }, (_, i) => String(c - i)), 0).then((/** @type {number} */ i) => c - i) : c;
      if (src.named) src.named = { ...src.named, [op.kind]: c - k }; src.removed69 = k; return true;
    }
    case 'craft69': {
      const l = await pick(g, p, craftPool(g, p, src, op), op.n, op.up ? 99 : op.n, `${S}: exile what it is crafted with`, -1);
      g.together(() => { g.move(src, 'exile'); for (const o of l) g.move(o, 'exile'); }); for (const o of l) o.with67 = src.iid; src.craft69 = l.map((/** @type {any} */ o) => o.iid);
      g.log(`${g.pn(p)} exiles ${S} and ${l.map((/** @type {any} */ o) => g.cn(o)).join(', ')} to craft`, { kind: 'minor', rule: '702.167a' }); return true;
    }
    case 'crafted69': {
      const back = (src.frontCard || src.card).backCard; if (src.zone !== 'exile' || !back) return false;
      g.move(src, 'battlefield', { under: src.owner }); if (!onBf(src)) return false;
      src.frontCard ||= src.card; src.card = back; src.fx = back.fx; if (back.fx.type.planeswalker) src.loyalty = Number(back.loyalty) || 0; g._st67 = null;
      g.log(`${g.cn(src)} is crafted`, { kind: 'cast', rule: '702.167a' }); g.trigger(src, 'etb'); return true;
    }
    default: void get; void life; return P70.one70(g, R, op, h);
  }
}
const counters = (/** @type {any} */ o, /** @type {string} */ k) => o.named?.[k] || 0;
/** what a craft cost may exile: permanents its controller has and cards in their graveyard (702.167a) @param {any} g @param {any} p @param {any} src @param {any} op @returns {any[]} */
const craftPool = (g, p, src, op) => [...p.battlefield, ...p.graveyard].filter((/** @type {any} */ o) => o !== src && fits67(g, p, src, o, op.f));
/** can this cost be paid? undefined: not one of these @param {any} g @param {any} p @param {any} src @param {any} op @returns {boolean | undefined} */
export function canDo69(g, p, src, op) {
  if (op.op === 'craft69') return !!(src.frontCard || src.card).backCard && craftPool(g, p, src, op).length >= op.n;
  if (op.op === 'unctrN69') return counters(src, op.kind) > 0;
  if (op.op === 'evid69') return sum(p.graveyard.map((/** @type {any} */ o) => o.card.cmc || 0)) >= op.n;
  if (op.op === 'discard' && op.f) return p.hand.filter((/** @type {any} */ o) => o !== src && fits67(g, p, src, o, op.f)).length >= (typeof op.n === 'number' ? op.n : 1);
  return undefined;
}
/** collect evidence N: exile cards with total mana value N or more from the graveyard, as few as it takes (701.59a)
 * @param {any} g @param {any} p @param {number} n @returns {Promise<boolean>} */
async function evidence(g, p, n) {
  const mv = (/** @type {any} */ o) => o.card.cmc || 0; if (sum(p.graveyard.map(mv)) < n) return false;
  let l = p.agent.chooseCardsAsync ? (await p.agent.chooseCardsAsync(g, p, p.graveyard, p.graveyard.length, `Collect evidence ${n}: exile cards with total mana value ${n} or more`)) || [] : [];
  if (sum(l.map(mv)) < n) { l = []; for (const o of [...p.graveyard].filter(o => mv(o) > 0).sort((a, b) => p.agent.value(g, a) / mv(a) - p.agent.value(g, b) / mv(b) || a.iid - b.iid)) { if (sum(l.map(mv)) >= n) break; l.push(o); } for (const o of [...l]) if (sum(l.map(mv)) - mv(o) >= n) l.splice(l.indexOf(o), 1); }
  for (const o of l) g.move(o, 'exile'); g.log(`${g.pn(p)} collects evidence ${n} (${l.map((/** @type {any} */ o) => g.cn(o)).join(', ')})`, { kind: 'minor', rule: '701.59a' }); if (g.rules >= 81) g.fire('evid81', { p: p.idx }); return true;
}

// ---------- additional costs a player may pay (601.2b): "Kicker—Sacrifice a creature", "you may collect evidence 6", a second kicker
/** @param {any} g @param {any} p @param {any} o @param {any} a @returns {any[] | null} what it can be paid with */
function wayTo(g, p, o, a) {
  const f = (/** @type {any[]} */ l) => l.filter(x => x !== o && fits67(g, p, o, x, a.f));
  switch (a.act) {
    case 'evidence': return sum(p.graveyard.filter((/** @type {any} */ x) => x !== o).map((/** @type {any} */ x) => x.card.cmc || 0)) >= a.n ? [] : null;
    case 'blight': { const l = p.battlefield.filter((/** @type {any} */ x) => x.fx.type.creature); return l.length ? l : null; }
    case 'reveal': { const l = [...f(p.hand), ...(a.ctl ? p.battlefield.filter((/** @type {any} */ x) => fits67(g, p, o, x, { ...a.f, card: false, alts: a.f.alts.map((/** @type {string[]} */ y) => y.filter(z => z !== 'card')) })) : [])]; return l.length ? l : null; }
    case 'sac': { const l = f(p.battlefield); return l.length ? l : null; }
    case 'tap': { const l = f(p.battlefield).filter(x => !x.tapped); return l.length ? l : null; }
    case 'discard': { const l = f(p.hand); return l.length ? l : null; }
    case 'exileGy': { const l = f(p.graveyard); return l.length ? l : null; }
    default: return null;
  }
}
/** is it worth it to an AI pilot? Costs that take nothing always are; a sacrifice when something nearly worthless is there */
const worth = (/** @type {any} */ g, /** @type {any} */ p, /** @type {any} */ a, /** @type {any[]} */ l) => (['evidence', 'reveal', 'exileGy', 'tap'].includes(a.act) ? true : a.act === 'blight' ? l.some(x => g.toughness(x) > a.n) : Math.min(...l.map(x => p.agent.value(g, x))) < 2);
/** asks for each and adds a second kicker's mana to the cost @param {any} g @param {any} p @param {any} o @param {any} c the cost @param {(c: any, help?: any) => any} can @returns {Promise<{ c: any, pay: any[], help: any }>} */
export async function extras69(g, p, o, c, can) {
  const pay = []; /** @type {any} */ let help = null; o.kicks69 = o.kicked && o.fx.kicker ? [o.fx.kicker] : [];
  if (o.fx.kicker2) { const more = g.addCost(c, parseCost(o.fx.kicker2)); if (can(more) && (p.agent.confirm67Async ? await p.agent.confirm67Async(g, p, o, `pay ${o.fx.kicker2} for its other kicker`) : true)) { c = more; o.kicked = true; o.kicks69.push(o.fx.kicker2); } }
  for (const a of o.fx.extra69 || []) {
    if (a.act === 'waterbend') { const more = g.addCost(c, { generic: a.n, pips: [], x: 0 }), h = bend69(p, o); if (can(more, h) && (p.agent.confirm67Async ? await p.agent.confirm67Async(g, p, o, a.text) : true)) { c = more; help = h; o.kicked = true; } continue; }
    // ("if you revealed a Dragon card or controlled a Dragon as you cast it")
    if (a.act === 'reveal' && p.battlefield.some((/** @type {any} */ x) => fits67(g, p, o, x, { ...a.f, card: false, alts: a.f.alts.map((/** @type {string[]} */ y) => y.filter(z => z !== 'card')) }))) { o.kicked = true; continue; }
    const l = wayTo(g, p, o, a); if (l && (p.agent.confirm67Async ? await p.agent.confirm67Async(g, p, o, a.text) : worth(g, p, a, l))) { pay.push(a); o.kicked = true; } }
  return { c, pay, help };
}
/** waterbend: untapped artifacts and creatures can be tapped for {1} each (701.67a) @param {any} p @param {any} o */
export const bend69 = (p, o) => p.battlefield.filter((/** @type {any} */ x) => x !== o && !x.tapped && (x.fx.type.artifact || x.fx.type.creature) && !x.fx.mana).map((/** @type {any} */ x) => ({ src: x, colors: ['C'], convoke: true }));
/** @param {any} g @param {any} p @param {any} o @param {any[]} pay */
export async function payExtras69(g, p, o, pay) {
  const pick = async (/** @type {any[]} */ l, /** @type {string} */ t) => { if (l.length < 2) return l[0]; const r = p.agent.chooseCardsAsync ? (await p.agent.chooseCardsAsync(g, p, l, 1, `${g.cn(o)}: ${t}`)) || [] : []; return l.includes(r[0]) ? r[0] : [...l].sort((a, b) => p.agent.value(g, a) - p.agent.value(g, b) || a.iid - b.iid)[0]; };
  for (const a of pay) {
    const l = wayTo(g, p, o, a); if (!l) { o.kicked = false; continue; }
    if (a.act === 'evidence') { await evidence(g, p, a.n); continue; }
    const big = a.act === 'blight' && !p.agent.chooseCardsAsync ? l.filter(x => g.toughness(x) > a.n) : l, x = await pick(big.length ? big : l, a.text); if (!x) continue;
    if (a.act === 'blight') addCounters67(g, x, '-1/-1', a.n, p); else if (a.act === 'sac') g.sacrifice(p, x, ` (for ${o.card.name})`); else if (a.act === 'tap') { x.tapped = true; g.fire('tapped', { o: x, p: p.idx }); } else if (a.act === 'discard') g.discard(p, [x], ` (for ${o.card.name})`); else if (a.act === 'exileGy') g.move(x, 'exile');
    g.log(`${g.pn(p)}: ${a.text} for ${g.cn(o)} (${g.cn(x)})`, { kind: 'minor', rule: '601.2f' });
  }
}
/** mana from creatures spent on a spell (Inga and Esika) @param {any} o @param {any} plan */
export function paid69(o, plan) { o.creMana69 = plan.free ? 0 : [...(plan.used || [])].filter(i => { const u = plan.units[i]; return !!(u?.src?.fx?.type.creature || u?.ref?.cre69); }).length; }

// ---------- rules other modules ask about
/** Damage dealt to something else instead (614.9). undefined: nothing changes @param {any} g @param {{ q?: any, o?: any }} to @param {number} n @param {any} src @param {boolean} combat @returns {any} */
export function deflect69(g, to, n, src, combat) {
  if (g.deflect69 || n <= 0) return undefined;
  if (g.rules >= 70 && to.o && onBf(to.o) && P70.prevCtr70(g, to.o, n)) return false;
  const go = (/** @type {any} */ s, /** @type {number} */ k) => { g.deflect69 = true; try { g.log(`${k} damage is dealt to ${g.cn(s)} instead`, { kind: 'minor', rule: '614.9' }); return g.damageObj(s, k, src, combat); } finally { g.deflect69 = false; } };
  const who = to.q || g.players[to.o.controller], me = mine(g, 'toMe69', who).find(({ s, x }) => (x.att ? !!to.q && onBf(s.attachedTo) : s !== to.o)); if (me) return go(me.x.att ? me.s.attachedTo : me.s, n);
  for (const r of g.redir69 || []) {
    if (r.turn !== g.turn || r.n <= 0 || !(to.q ? r.from.pl === to.q.idx : r.from.o === to.o.iid)) continue;
    const s = g.objects.get(r.to); if (!onBf(s) || s === to.o) continue;
    const k = Math.min(n, r.n); r.n -= k; go(s, k); if (n - k <= 0) return true;
    return to.q ? g.damagePlayer(to.q, n - k, src, combat) : g.damageObj(to.o, n - k, src, combat);
  }
  return undefined;
}
/** "Damage that would be dealt by ~ can't be prevented" @param {any} src */
export const sure69 = src => P72.bane72(src) || (src?.fx?.st67 || []).some((/** @type {any} */ x) => x.s === 'noPrev69');
/** an opponent of Tainted Remedy's controller loses the life instead @param {any} g @param {any} p @param {number} n @returns {boolean} */
export function gainLose69(g, p, n) {
  if (n <= 0 || !has(g, 'gainLose69').some(({ s }) => g.opponents(p).some((/** @type {any} */ q) => q.idx === s.controller) && !g.abilitiesOff(s))) return false;
  p.life -= n; g.emit('life', { p: p.idx, d: -n }); g.log(`${g.pn(p)} loses ${n} life instead of gaining it`, { kind: 'minor', rule: '614.1a' }); g.fire('loseLife', { p: p.idx, n }); return true;
}
/** how many cards a draw of n becomes: 0 when that player can't draw @param {any} g @param {any} p @param {number} n */
export function draws69(g, p, n) {
  if (g.rules >= 72) { n = P72.draw72(g, p, n); if (!n) return 0; }
  if (has(g, 'noDraw69').some(({ s, x }) => (x.who === 'any' || s.controller !== p.idx) && !g.abilitiesOff(s))) return 0;
  if (g.rules >= 70) n = P70.alms70(g, p, n);
  return n * 2 ** Math.min(6, mine(g, 'draw2x69', p).length);
}
/** spells that can't be countered because of a permanent @param {any} g @param {any} item */
export const uncount69 = (g, item) => has(g, 'uncount69').some(({ s, x }) => (x.who === 'any' || (item.p?.idx ?? item.o.controller) === s.controller) && !g.abilitiesOff(s) && x.l.some((/** @type {any} */ f) => fits67(g, g.players[s.controller], s, item.o, f)));
/** exiled instead of put into a graveyard @param {any} g @param {any} o */
export const gyExile69 = (g, o) => (o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'gySelf69') || has(g, 'gyAll69').some(({ s }) => s.controller === o.owner && !g.abilitiesOff(s));
/** extra turns are skipped @param {any} g */
export const noExtra69 = g => has(g, 'noExtra69').some(({ s }) => !g.abilitiesOff(s));
/** counters of this kind can't be put on it @param {any} g @param {any} o @param {string} kind */
export const noCtr69 = (g, o, kind) => on68(g, o, 'noCtrs69').some(({ x }) => x.kind === kind || x.kind === '*');
/** "Cowards can't block Warriors" @param {any} g @param {any} b @param {any} a */
export const pairBlock69 = (g, b, a) => has(g, 'pairBlk69').some(({ s, x }) => !g.abilitiesOff(s) && fits67(g, g.players[s.controller], s, b, x.b) && fits67(g, g.players[s.controller], s, a, x.a));
/** mana that stays as steps end: null = the older rules decide @param {any} g @param {any} p @returns {any[] | null} */
export function pool69(g, p) {
  const l = mine(g, 'keepMana68', p); if (!l.length) return null;
  let u = p.pool || [];
  for (const { x } of l) if (x.to69) return u.map((/** @type {any} */ y) => ({ ...y, colors: [x.to69] }));
  if (l.some(({ x }) => !x.c69)) return null;
  const cs = l.map(({ x }) => x.c69); u = u.filter((/** @type {any} */ y) => y.keepTurn === g.turn || cs.includes('*') || (y.colors.length === 1 && cs.includes(y.colors[0]))); return u;
}
/** "If ~ would enter, sacrifice two untapped lands instead": what an AI pilot needs before it plays such a land @param {any} g @param {any} p @param {any} o @returns {{ n: number, l: any[] } | null} */
export function enterSac69(g, p, o) {
  const x = (o.fx.st67 || []).find((/** @type {any} */ y) => y.s === 'enterSac69'); if (!x) return null;
  return { n: x.n, l: p.battlefield.filter((/** @type {any} */ y) => y !== o && fits67(g, p, o, y, x.f)) };
}
/** @param {any} g @param {any} p @param {any} o @returns {Promise<boolean>} false: it goes to the graveyard */
export async function paySac69(g, p, o) {
  const w = enterSac69(g, p, o); if (!w) return true;
  if (w.l.length < w.n) return false;
  let l = p.agent.chooseCardsAsync ? ((await p.agent.chooseCardsAsync(g, p, w.l, w.n, `${g.cn(o)}: sacrifice ${w.n} or it goes to the graveyard`)) || []).filter((/** @type {any} */ x) => w.l.includes(x)) : [...w.l].sort((a, b) => p.agent.value(g, a) - p.agent.value(g, b) || a.iid - b.iid).slice(0, w.n);
  if (l.length < w.n) return false;
  for (const x of l.slice(0, w.n)) g.sacrifice(p, x, ` (for ${o.card.name})`); return true;
}
/** amounts of damage a permanent changes, for resolve.js moreDamageOps @param {any} g @param {any} src @param {number} victim @param {boolean} toPlayer @param {boolean} combat @returns {any[]} */
export function dmgOps69(g, src, victim, toPlayer, combat) {
  const out = g.rules >= 72 ? P72.dmgOps72(g, src, victim, toPlayer, combat) : [];
  for (const { s, x } of has(g, 'dmg69')) {
    if (g.abilitiesOff(s) || (x.combat && !combat)) continue; const p = g.players[s.controller], opp = g.opponents(p).some((/** @type {any} */ q) => q.idx === victim);
    if (!(x.to === 'any' || (x.to === 'player' && toPlayer) || (x.to === 'opp' && toPlayer && opp) || (x.to === 'oppAll' && opp))) continue;
    if (x.on ? (x.on.r === 'self' ? s !== src : s.attachedTo !== src) : !fits67(g, p, s, src, x.f)) continue;
    if (x.mul) { for (let k = x.mul; k > 1; k--) if (k === x.mul) out.push({ mul: x.mul }); } else { const n = num(g, p, s, x.plus); if (n > 0) out.push({ plus: n }); }
  }
  return out;
}
/** the legend rule leaves this one alone @param {any} g @param {any} o */
export const legendOk69 = (g, o) => (g.rules >= 74 && P74.noLegends74(g)) || (g.rules >= 70 && g.players[o.controller].legend70 === g.turn) || has(g, 'noLegend69').some(({ s, x }) => s.controller === o.controller && !g.abilitiesOff(s) && fits67(g, g.players[s.controller], s, o, x.f));
/** hexproof doesn't stop p from targeting o @param {any} g @param {any} p @param {any} o */
export const noHex69 = (g, p, o) => o.fx.type.creature && o.controller !== p.idx && (p.noHex69 === g.turn || has(g, 'noHex69').some(({ s }) => s.controller !== o.controller && !g.abilitiesOff(s)));
/** its ward doesn't trigger @param {any} g @param {any} o */
export const noWard69 = (g, o) => (g.rules >= 72 && o.bare72 === g.turn) || !!o.fx.type.creature && has(g, 'noHex69').some(({ s, x }) => x.ward && s.controller !== o.controller && !g.abilitiesOff(s));
/** how many loyalty abilities a planeswalker may use each turn @param {any} g @param {any} p */
export const loyalN69 = (g, p) => 1 + Number(mine(g, 'loyal2x69', p).length > 0);
/** what a permanent untaps during other players' untap steps (Murkfiend Liege) @param {any} g @param {any} p whose step it is */
export function untapOther69(g, p) { for (const { s, x } of has(g, 'untapOth69')) if (s.controller !== p.idx && !g.abilitiesOff(s)) for (const o of g.players[s.controller].battlefield) if (o.tapped && fits67(g, g.players[s.controller], s, o, x.f)) g.untapObj(o); }
/** equip costs that depend on the target (without one yet: the cheapest) @param {any} g @param {any} p @param {any} eq @param {any} target @param {any} c the cost @returns {any} */
export function equip69(g, p, eq, target, c) {
  if (g.rules >= 72) c = P72.equip72(g, p, eq, target, c);
  const less = (/** @type {any} */ t) => sum(has(g, 'equipLess69').filter(({ s, x }) => s.controller === p.idx && !g.abilitiesOff(s) && (x.on.k === 'ref' ? (x.on.r === 'self' ? s === t : s.attachedTo === t) : fits67(g, p, s, t, x.on.f))).map(({ x }) => x.n)) + ((eq.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'equipColors69') ? g.colorsOf(t).filter((/** @type {string} */ k) => k !== 'C').length : 0);
  const n = target ? less(target) : Math.max(0, ...p.battlefield.filter((/** @type {any} */ x) => x.fx.type.creature && x !== eq).map(less)); return n ? { ...c, generic: Math.max(0, c.generic - n) } : c;
}
/** "during your turn, you may play cards you don't own with stash counters on them from exile" @param {any} g */
export function plays69(g) {
  for (const q of g.players) for (const o of q.exile) if (o.mayPlay && 'back69' in o.mayPlay && o.mayPlay.until < g.turn) o.mayPlay = o.mayPlay.back69;
  for (const { s, x } of has(g, 'perm68')) if (x.w === 'stash69' && g.active === s.controller) for (const q of g.players) for (const o of q.exile) if (o.owner !== s.controller && o.named?.stash && (!o.mayPlay || o.mayPlay.until < g.turn)) o.mayPlay = { p: s.controller, until: g.turn, anyMana: true };
}
/** suspended cards with a trigger of their own in exile (Nihilith) @param {any} g @param {(s: any, q: any, fx: any) => void} see */
export function suspended69(g, see) { for (const q of g.alive()) for (const s of q.exile) if (s.timeCounters > 0 && s.fx.w67) { const l = s.fx.w67.filter((/** @type {any} */ w) => /susp69/.test(JSON.stringify(w.iff || ''))); if (l.length) see(s, q, { w67: l }); } }
/** "hexproof from activated and triggered abilities" @param {any} p @param {any} o @param {any} src */
export const hexAb69 = (p, o, src) => o.controller !== p.idx && src?.zone === 'battlefield' && (o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'hexAb69');
/** "If ~ would be destroyed, regenerate it" @param {any} g @param {any} o */
export const regen69 = (g, o) => !g.abilitiesOff(o) && (o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'regen69');
