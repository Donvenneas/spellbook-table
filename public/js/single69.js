// Rules 69: cards with words no other card has, third batch (single67.js says how an entry is written, single68.js holds the
// second batch). tests/single67.mjs reads every entry; tests/single69.mjs plays them.
import { OWN67, OWNC67 } from './play67.js';
const V = (/** @type {any[]} */ ...ops) => [{ k: 'do67', since: 67, ops, text: '' }];
const stat = (/** @type {any} */ x) => (/** @type {any} */ fx) => { fx.st67 = [...(fx.st67 || []), x]; };

/** @type {Record<string, { rw?: [RegExp, string | string[]][], fx?: (fx: any, t: any) => void, all?: boolean, mana?: boolean, noMana?: boolean, lines68?: any[] }>} */
export const CARDS69 = {
  "tergrid's lantern": { all: true },
  'twinning staff': { rw: [[/^if you would copy/, []]], fx: fx => { fx.copyPlus = true; } },
  'delina, wild mage': { rw: [[/^whenever ~ attacks/, 'whenever ~ attacks, choose target creature you control. §delina.'], [/^1—14 \|/, []], [/^15—20 \|/, []]] },
  'hit the mother lode': { rw: [[/^discover 10/, '§lode.']] },
  'volatile stormdrake': { rw: [[/^flying, hexproof from/, []], [/^when ~ enters/, 'when ~ enters, exchange control of ~ and target creature an opponent controls. §stormdrake.']], fx: fx => { fx.kw = new Set([...fx.kw, 'flying']); stat({ s: 'hexAb69' })(fx); } },
  'starfall invocation': { rw: [[/^destroy all creatures/, 'destroy all creatures. if the gift was promised, §starfall.']] },
  'the chain veil': { rw: [[/^\{4\}, \{t\}/, '{4}, {t}: §chainVeil.']] },
  'expropriate': { rw: [[/dilemma —/, '§expropriate.'], [/^for each time vote/, []]], fx: fx => { fx.spell = [...fx.spell, { k: 'exileSelf' }]; } },
  'tinybones, bauble burglar': { rw: [[/^whenever an opponent discards/, 'whenever an opponent discards a card, §stash.'], [/^during your turn, you may play/, []]], fx: stat({ s: 'perm68', w: 'stash69' }) },
  ...Object.fromEntries(['fear', 'flight', 'lifelink', 'indestructibility', 'vigilance', 'holy strength'].map(k => [k, /** @type {any} */ ({ rw: k === 'fear' || k === 'lifelink' || k === 'vigilance' ? [[/^enchanted creature has ~/, k === 'fear' ? "enchanted creature can't be blocked except by artifact creatures and/or black creatures." : `enchanted creature has ${k}.`]] : [] })])),
  'relentless dead': { rw: [[/^when ~ dies, you may pay \{x\}/, 'when ~ dies, §relentless.']] },
  'planar nexus': { rw: [[/^~ is every nonbasic/, []]], fx: stat({ s: 'types', on: { k: 'ref', r: 'self' }, words: ['cave', 'desert', 'gate', 'lair', 'locus', 'mine', 'power-plant', 'sphere', 'tower', "urza's"] }) },
  'scholar of new horizons': { rw: [[/^\{t\}, remove a counter/, '{t}, remove a counter from a permanent you control: if an opponent controls more lands than you, search your library for a plains card, put it onto the battlefield tapped, then shuffle. otherwise, search your library for a plains card, put it into your hand, then shuffle.']] },
  'thornbite staff': { rw: [[/^equipped creature has/, ['equipped creature has "{2}, {t}: ~ deals 1 damage to any target."', 'equipped creature has "whenever a creature dies, untap ~."']]] },
  "worldsoul's rage": { rw: [[/^~ deals x damage/, '~ deals x damage to any target. §worldsoul.']] },
  'gathering stone': { rw: [[/^when ~ enters and at the beginning/, ['when ~ enters, §gather.', 'at the beginning of your upkeep, §gather.']]] },
  'stonespeaker crystal': { rw: [[/^\{2\}, \{t\}, sacrifice ~/, '{2}, {t}, sacrifice ~: choose any number of target players. §exGys. draw a card.']] },
  'fangs of kalonia': { rw: [[/^put a \+1\/\+1 counter/, 'put a +1/+1 counter on target creature you control. double the number of +1/+1 counters on it.']] },
  'dance of the dead': { rw: [[/^when this aura leaves/, []], [/^when ~ leaves/, []]] },
  "council's judgment": { rw: [[/council —/, "starting with you, each player votes for a nonland permanent you don't control. exile each permanent with the most votes or tied for most votes."]] },
  'dragonfire blade': { rw: [[/^equipped creature gets/, 'equipped creature gets +2/+2 and has hexproof from monocolored.'], [/^equip \{4\}/, []]], fx: fx => { fx.equip = '{4}'; fx.attachBuff = null; stat({ s: 'equipColors69' })(fx); } },
};
Object.assign(OWNC67, /** @type {Record<string, any>} */ ({
}));
Object.assign(OWN67, /** @type {Record<string, any>} */ ({
  // Delina: a tapped and attacking copy of the chosen creature for each roll; from 15 on she may roll again
  async delina(g, R, t) {
    const m = R.aim(0)?.obj; if (!t.onBf(m)) return false;
    for (let again = true, k = 0; again && k < 30 && t.onBf(m); k++) {
      const n = 1 + Math.floor(g.rand() * 20); g.fire('rolled67', { p: R.p.idx, n }); g.log(`${g.pn(R.p)} rolls a d20: ${n} (${t.S})`, { kind: 'minor', rule: '706.2' });
      const c = g.createCopy(R.p, m, false); c.fx = { ...c.fx, type: { ...c.fx.type, legendary: false } }; c.tapped = true; if (R.src.attacking != null) { c.attacking = R.src.attacking; c.attackingObj = R.src.attackingObj || null; } g.trigger(c, 'etb');
      (g.later67 ||= []).push({ p: R.p.idx, src: R.src, when: 'end of combat', body: [{ op: 'exile', on: { k: 'ref', r: 'it' }, w: { k: 'you' } }], it: [{ iid: c.iid, ts: c.ts }], pl: null, n: null });
      again = n >= 15 && await t.yes(g, R.p, R.src, 'roll again', () => true);
    }
    return true;
  },
  // Hit the Mother Lode: discover 10, then Treasures for what is missing to 10
  async lode(g, R, t) {
    const { p } = R, out = []; let hit = null;
    while (p.library.length) { const o = p.library[p.library.length - 1]; g.move(o, 'exile'); out.push(o); if (!o.fx.type.land && (o.card.cmc || 0) <= 10) { hit = o; break; } }
    g.log(`${t.S}: discover 10 finds ${hit ? g.cn(hit) : 'nothing'}`, { kind: 'minor', rule: '701.57a' });
    const rest = out.filter(o => o !== hit); for (const o of rest) g.move(o, 'library', { bottom: true });
    if (!hit) return false; const mv = hit.card.cmc || 0;
    if (!(await t.yes(g, p, hit, `cast ${hit.card.name} without paying its mana cost (else it goes to your hand)`, () => true) && await g.cast(p, hit, { mode: { alt: 'free' } })) && hit.zone === 'exile') g.move(hit, 'hand');
    if (mv < 10) { const n0 = p.battlefield.length; await t.old({ k: 'artifactToken', kind: 'treasure', n: 10 - mv }); for (const o of p.battlefield.slice(n0)) if (o.token && o.fx.subtypes.includes('treasure')) o.tapped = true; }
    return true;
  },
  // Volatile Stormdrake: the exchange, four energy, and the creature stays only for energy equal to its mana value
  async stormdrake(g, R, t) {
    const { p, src } = R, o = R.aim(0)?.obj; if (!t.onBf(o) || o.controller !== p.idx) return false; p.energy = (p.energy || 0) + 4; g.log(`${g.pn(p)} gets four energy (${t.S})`, { kind: 'minor' }); const v = o.card.cmc || 0;
    if (p.energy >= v && await t.yes(g, p, src, `pay ${v} energy to keep ${o.card.name}`, () => true)) { p.energy -= v; g.log(`${g.pn(p)} pays ${v} energy`, { kind: 'minor' }); } else g.sacrifice(p, o, ` (${t.S})`);
    return true;
  },
  // Starfall Invocation: one of your creature cards comes back
  async starfall(g, R, t) { const l = R.p.graveyard.filter((/** @type {any} */ o) => o.fx.type.creature && o.gy68?.turn === g.turn && o.gy68.from === 'battlefield' && o.diedStep69 !== 0), [o] = await t.pick(g, R.p, l, 1, 1, `${t.S}: return a creature card`, 1); if (!o) return false; g.move(o, 'battlefield', { under: R.p.idx }); if (t.onBf(o)) g.trigger(o, 'etb'); g.log(`${t.S} returns ${g.cn(o)}`, { kind: 'minor' }); return true; },
  // Relentless Dead: X is the mana value of another Zombie card in the graveyard
  async relentless(g, R, t) { const { p, src } = R, l = p.graveyard.filter((/** @type {any} */ o) => o !== src && o.fx.type.creature && g.isA(o, 'zombie') && g.planPayment(p, { generic: o.card.cmc || 0, pips: [], x: 0 })), [o] = await t.pick(g, p, l, 0, 1, `${t.S}: pay {X} to return a Zombie card with mana value X`, 1); if (!o) return false; const x = o.card.cmc || 0; if (x) g.commitPayment(p, g.planPayment(p, { generic: x, pips: [], x: 0 })); g.move(o, 'battlefield', { under: p.idx }); if (t.onBf(o)) g.trigger(o, 'etb'); g.log(`${g.pn(p)} pays {${x}}: ${t.S} returns ${g.cn(o)}`, { kind: 'minor' }); return true; },
  chainVeil(g, R, t) { let n = 0; for (const o of R.p.battlefield) if (o.fx.type.planeswalker) { o.veil69 = { turn: g.turn, n: (o.veil69?.turn === g.turn ? o.veil69.n : 0) + 1 }; o.usedPW = false; n++; } g.log(`${t.S}: ${n} planeswalker${n === 1 ? '' : 's'} may use a loyalty ability once more`, { kind: 'minor', rule: '606.3' }); return n > 0; },
  // Expropriate: an extra turn for each time vote, a permanent of the voter for each money vote
  async expropriate(g, R, t) {
    const { p, src } = R; let time = 0; const money = [];
    for (const q of g.order(p.idx)) { if (q.lost) continue; const i = q.agent.pick67Async ? await q.agent.pick67Async(g, q, src, 'Vote for time or money', ['Time', 'Money']) : q === p ? 0 : 1; g.log(`${g.pn(q)} votes for ${i ? 'money' : 'time'} (${t.S})`, { kind: 'minor', rule: '701.38a' }); if (i) money.push(q); else time++; }
    for (let k = 0; k < time; k++) await t.old({ k: 'extraTurn', n: 1 });
    for (const q of money) { const [o] = await t.pick(g, p, g.alive().flatMap((/** @type {any} */ x) => x.battlefield).filter((/** @type {any} */ x) => x.owner === q.idx), 1, 1, `${t.S}: gain control of a permanent ${q.name} owns`, 1); if (o && o.controller !== p.idx) await t.old({ k: 'steal', what: 'permanent', temp: false }, p, src, [{ obj: o }]); }
    return true;
  },
  stash(g, R, t) { const o = R.trig?.o; if (!o || o.zone !== 'graveyard') return false; g.move(o, 'exile'); o.named = { ...(o.named || {}), stash: 1 }; o.with67 = R.src.iid; g.log(`${t.S} exiles ${g.cn(o)} with a stash counter`, { kind: 'minor' }); return true; },
  async worldsoul(g, R, t) { const { p } = R, x = R.x ?? R.ctx?.x ?? R.src.castX ?? 0, l = await t.pick(g, p, [...p.hand, ...p.graveyard].filter((/** @type {any} */ o) => o.fx.type.land), 0, x, `${t.S}: put up to ${x} land cards onto the battlefield tapped`, 1); for (const o of l) { g.move(o, 'battlefield', { under: p.idx, tapped: true }); if (t.onBf(o)) g.trigger(o, 'etb'); } if (l.length) g.log(`${t.S}: ${l.map((/** @type {any} */ o) => g.cn(o)).join(', ')} enter tapped`, { kind: 'minor' }); return l.length > 0; },
  async gather(g, R, t) {
    const { p, src } = R, o = p.library[p.library.length - 1]; if (!o) return false;
    if (src.chosenType && g.isA(o, src.chosenType) && await t.yes(g, p, src, `reveal ${o.card.name} and put it into your hand`, () => true)) { g.move(o, 'hand'); g.log(`${g.pn(p)} reveals ${g.cn(o)} and takes it (${t.S})`, { kind: 'minor' }); return true; }
    if (await t.yes(g, p, src, `put ${o.card.name} from the top of your library into your graveyard`, () => p.agent.chooseScry(g, p, [o], 'surveil').away.length > 0)) { g.move(o, 'graveyard'); g.log(`${g.pn(p)} puts ${g.cn(o)} into the graveyard (${t.S})`, { kind: 'minor' }); } return false;
  },
  exGys(g, R, t) { let n = 0; const qs = (R.pls || []).map((/** @type {number} */ i) => g.players[i]), l = qs.length ? qs : g.opponents(R.p); for (const q of l) for (const o of [...q.graveyard]) { g.move(o, 'exile'); n++; } g.log(`${t.S} exiles ${n} card${n === 1 ? '' : 's'} from graveyards`, { kind: 'minor' }); return n > 0; },
}));
