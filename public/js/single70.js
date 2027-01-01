// Rules 70: cards with words no other card has, fourth batch (single67.js says how an entry is written; `ok` names lines the
// first reader already plays right). tests/single67.mjs reads every entry; tests/single70.mjs plays them.
import { OWN67 } from './play67.js';
const V = (/** @type {any[]} */ ...ops) => ({ k: 'do67', since: 67, ops, text: '' });

/** @type {Record<string, { rw?: [RegExp, string | string[]][], ok?: RegExp, fx?: (fx: any, t: any) => void, all?: boolean, mana?: boolean, noMana?: boolean, lines68?: any[] }>} */
export const CARDS70 = {
  'pick your poison': { all: true },
  'brotherhood regalia': { rw: [[/^equipped creature has ward/, ['equipped creature is an assassin in addition to its other types.', 'equipped creature can\'t be blocked.']]], fx: fx => { fx.attachWard61 = 2; } },
  'kozilek, the great distortion': { rw: [[/^discard a card with mana value x/, 'discard a card with the mana value of the spell: counter target spell.']] },
  "galadriel's dismissal": { rw: [[/^target creature phases out/, []]], fx: fx => { const k = { c: 'c67', t: 'kicked' }; fx.spell = [{ k: 'aim67', since: 67, tg: true, i: 0, a: { f: { alts: [['creature']] }, up: true, when69: { c: 'c67', t: 'not', a: k }, pol: 1 }, text: 'dismissal', upTo: 1 }, { k: 'aim67', since: 67, tg: true, i: 1, a: { player: 'any', when69: k, pol: -1 }, text: 'dismissal' }, { ...V({ op: 'own', w: { k: 'you' }, id: 'dismissal' }), text: 'dismissal' }]; } },
  'delay': { ok: /^counter target spell/ }, 'zirda, the dawnwaker': { ok: /^abilities you activate that aren't/ }, 'dance of the dead': { ok: /^when ~ enters, if it's on the battlefield/ },
  'yenna, redtooth regent': { all: true }, 'sauron, the dark lord': { all: true },
  'karn, the great creator': { rw: [[/^\+1:/, '+1: choose up to one target noncreature artifact. §karnUp.'], [/^[−-]2:/, '−2: §karnWish.']] },
  'chthonian nightmare': { rw: [[/^pay x \{e\}, sacrifice/, '{0}, sacrifice a creature, return ~ to its owner\'s hand: choose target creature card in your graveyard with mana value less than or equal to the number of {e} you have. §chth. activate only as a sorcery.']] },
  'spell queller': { rw: [[/^when ~ leaves the battlefield/, 'when ~ leaves the battlefield, §queller.']] },
  'krark, the thumbless': { rw: [[/^whenever you cast an instant or sorcery/, 'whenever you cast an instant or sorcery spell, §krark.']] },
  'ral, monsoon mage': { rw: [[/^whenever you cast an instant or sorcery/, 'whenever you cast an instant or sorcery spell during your turn, §ral.']] },
  'liliana, heretical healer': { rw: [[/^whenever another nontoken creature/, 'whenever another nontoken creature you control dies, §lili.']] },
  'aetherworks marvel': { rw: [[/^\{t\}, pay six/, '{t}, pay {e}{e}{e}{e}{e}{e}: look at the top six cards of your library. you may cast a spell from among them without paying its mana cost. put the rest on the bottom of your library in a random order.']] },
  'stargaze': { rw: [[/^look at twice x/, '§stargaze.']] },
  'creative technique': { rw: [[/^shuffle your library, then reveal/, 'shuffle your library. reveal cards from the top of your library until you reveal a nonland card. exile that card and put the rest on the bottom of your library in a random order. you may cast the exiled card without paying its mana cost.']] },
  'repulsive mutation': { rw: [[/^put x \+1/, "put x +1/+1 counters on target creature you control. counter up to one target spell unless its controller pays mana equal to the greatest power among creatures you control."]] },
  'invert polarity': { rw: [[/^choose target spell/, 'choose target spell. §invert.']] },
  'wild ricochet': { rw: [[/^you may choose new targets/, 'choose target instant or sorcery spell. §ricochet.']] },
};
Object.assign(OWN67, /** @type {Record<string, any>} */ ({
  dismissal(g, R, t) { const o = R.aim(0)?.obj, q = R.aim(1)?.player, l = q != null ? g.players[q].battlefield.filter((/** @type {any} */ x) => x.fx.type.creature) : o && t.onBf(o) ? [o] : []; for (const p of g.players) { const m = l.filter((/** @type {any} */ x) => x.controller === p.idx); if (m.length) g.phaseOut(p, m); } return l.length > 0; },
  // Karn's +1: an artifact creature as large as its mana value until his controller's next turn
  karnUp(g, R, t) { const o = R.aim(0)?.obj; if (!t.onBf(o)) return false; const v = o.card.cmc || 0, was = o.fx; o.fx = { ...o.fx, type: { ...o.fx.type, creature: true, artifact: true } }; o.set50 = { p: v, t: v, ts: ++g.tsN }; o.karn70 = { fx: was, made: o.fx, by: R.p.idx, n: (R.p.turnsTaken67 || 0) + 1 }; g._st67 = null; g.log(`${g.cn(o)} is a ${v}/${v} creature until ${g.pn(R.p)}'s next turn (${t.S})`, { kind: 'minor' }); return true; },
  async karnWish(g, R, t) { const [o] = await t.pick(g, R.p, R.p.exile.filter((/** @type {any} */ x) => x.fx.type.artifact && !x.hiddenExile), 0, 1, `${t.S}: an artifact card you own in exile`, 1); if (!o) return false; g.move(o, 'hand'); g.log(`${t.S} puts ${g.cn(o)} into its owner's hand`, { kind: 'minor' }); return true; },
  chth(g, R, t) { const o = R.aim(0)?.obj, p = R.p, v = o?.card.cmc || 0; if (o?.zone !== 'graveyard' || (p.energy || 0) < v) return false; p.energy -= v; g.move(o, 'battlefield', { under: p.idx }); if (t.onBf(o)) g.trigger(o, 'etb'); g.log(`${g.pn(p)} pays ${v} energy: ${t.S} returns ${g.cn(o)}`, { kind: 'minor' }); return true; },
  async queller(g, R, t) { let any = false; for (const q of g.players) for (const o of [...q.exile]) if (o.with67 === R.src.iid && !o.fx.type.land) { const w = g.players[o.owner]; if (!w.lost && await t.yes(g, w, o, `cast ${o.card.name} without paying its mana cost`, () => true)) any = !!await g.cast(w, o, { mode: { alt: 'free' } }) || any; } return any; },
  async krark(g, R, t) {
    const o = R.trig?.o, it = g.stack.find((/** @type {any} */ x) => x.o === o && !x.ability), win = g.rand() < 0.5; g.log(`${g.pn(R.p)} flips a coin and ${win ? 'wins' : 'loses'} (${t.S})`, { kind: 'minor', rule: '705.2' });
    if (win) { g.fire('wonFlip67', { p: R.p.idx }); if (o) await t.old({ k: 'copyTrig' }); return true; }
    if (!it) return false; t.offStack(g, o); g.move(o, 'hand'); g.log(`${g.cn(o)} returns to its owner's hand`, { kind: 'minor' }); return true;
  },
  async ral(g, R, t) { const win = g.rand() < 0.5; g.log(`${g.pn(R.p)} flips a coin and ${win ? 'wins' : 'loses'} (${t.S})`, { kind: 'minor', rule: '705.2' }); if (!win) { g.damagePlayer(R.p, 1, R.src, false); return true; } g.fire('wonFlip67', { p: R.p.idx }); if (t.onBf(R.src) && await t.yes(g, R.p, R.src, 'exile Ral and return him transformed', () => true)) await t.run(g, R, [{ op: 'flipBack' }]); return true; },
  async lili(g, R, t) { if (!t.onBf(R.src) || !R.src.card.backCard) return false; await t.run(g, R, [{ op: 'flipBack' }]); if (t.onBf(R.src)) await t.old({ k: 'token', n: 1, p: 2, t: 2, desc: 'black zombie', kw: [] }); return true; },
  async stargaze(g, R, t) { const { p } = R, x = R.x ?? R.ctx?.x ?? R.src.castX ?? 0, top = p.library.slice(-Math.min(2 * x, p.library.length)).reverse(); if (!x || !top.length) return false; const l = await t.pick(g, p, top, Math.min(x, top.length), x, `${t.S}: put ${x} cards into your hand`, 1); for (const o of top) g.move(o, l.includes(o) ? 'hand' : 'graveyard'); t.life(g, p, -x); g.log(`${g.pn(p)} takes ${l.length} of ${top.length} cards and loses ${x} life (${t.S})`, { kind: 'minor' }); return true; },
  async invert(g, R, t) { const o = R.aim(0)?.spell?.o; if (!o) return false; const win = g.rand() < 0.5; g.log(`${g.pn(R.p)} flips a coin and ${win ? 'wins' : 'loses'} (${t.S})`, { kind: 'minor', rule: '705.2' }); const on = { k: 'slot', i: 0 }; if (win) g.fire('wonFlip67', { p: R.p.idx }); await t.run(g, R, win ? [{ op: 'stealSp70', on }, { op: 'newAim70', on }] : [{ op: 'counter70', on }]); return true; },
  async ricochet(g, R, t) { const on = { k: 'slot', i: 0 }; await t.run(g, R, [{ op: 'newAim70', on }, { op: 'copySp70', on, n: 1 }]); return true; },
}));
