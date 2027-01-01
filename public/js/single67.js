// Rules 67: cards with words no other card has, one entry each, after both readers (cards67.js refine67).
//   { front name (lower case): { rw: [[pattern on the cleaned line, the same line in words the reader knows], …],
//                                fx: (fx, tools) => void } }
// rw: "§name" in a line is an action (OWN67) or a condition (OWNC67) written below for that card alone; one line may become
// several. fx: last changes to the reading, a copy that may be changed. tests/single67.mjs reads and plays every entry.
import { OWN67, OWNC67 } from './play67.js';

/** a mana ability used by hand beside the one the payment planner uses @param {string} cost @param {string} syms @param {any} [only] */
const MANA = (cost, syms, only = null) => ({ cost: cost.replace(/\{T\}/, ''), tap: /\{T\}/.test(cost), sorcery: false, text: `add ${syms}`, effects: [{ k: 'addMana', syms: syms.split('') }], mana61: true, minRules: 67, ...(only ? { only49: only } : {}),
  costs: { mana: cost.replace(/\{T\}/, ''), tap: /\{T\}/.test(cost), life: 0, discard: null, discardHand: false, sacSelf: /sac/.test(cost), sac: null, exileSelf: false, exileGy: 0, tapOthers: null, removeCounters: 0, bounce: null } });
const POWER4 = { c: 'c67', t: 'ctl', w: 'you', op: '>=', n: 1, f: { alts: [['creature']], cmp: [{ s: 'power', op: '>=', v: 4 }] } };
const mana = (/** @type {any} */ fx, /** @type {any} */ a, /** @type {string} */ cost) => { a.cost = a.cost.replace(/, sac/, ''); a.costs.mana = a.cost; a.sacSelf = /sac/.test(cost); fx.abilities = [...(fx.abilities || []), a]; };

/** @type {Record<string, { rw?: [RegExp, string | string[]][], fx?: (fx: any, t: any) => void, all?: boolean }>} */
export const CARDS67 = {
  // (all: every line is read again: these were read wrong without a check that sees it, tests/known-defects.json)
  "buster sword": { all: true },
  "fake your own death": { all: true },
  "anticausal vestige": { all: true },
  "inti, seneschal of the sun": { all: true },
  "summon: knights of round": { all: true },
  "court of garenbrig": { all: true },
  "abdel adrian, gorion's ward": { all: true },
  "saheeli, sublime artificer": { all: true },
  "kaldra compleat": { all: true },
  'venat, heart of hydaelyn': { all: true },
  "soul's majesty": { rw: [[/^draw cards equal/, 'choose target creature you control. draw cards equal to its power.']] },
  'tifa, martial artist': { rw: [[/^whenever one or more/, "whenever one or more creatures you control with power 7 or greater deal combat damage to a player, untap all creatures you control. if it's the first combat phase of the turn, there is an additional combat phase after this phase."]] },
  'increasing devotion': { rw: [[/^create five/, 'create five 1/1 white human creature tokens. if ~ was cast from a graveyard, create five 1/1 white human creature tokens.']] },
  'elspeth conquers death': { rw: [[/^iii —/, 'iii — return target creature or planeswalker card from your graveyard to the battlefield. §ecd.']] },
  'stubborn denial': { rw: [[/^ferocious/, '§tgt. if you control a creature with power 4 or greater, counter it.']] },
  'temur battle rage': { rw: [[/^ferocious/, '§tgt. if you control a creature with power 4 or greater, it gains trample until end of turn.']] },
  'final parting': { rw: [[/^search your library/, '§parting.']] },
  'liliana of the veil': { rw: [[/^[−-]6/, '−6: target player §veil.']] },
  'jace, the mind sculptor': { rw: [[/^[−-]12/, '−12: target player §jaceEnd.']] },
  "thassa's oracle": { fx: fx => { fx.etb = [{ k: 'do67', since: 67, ops: [{ op: 'own', w: { k: 'you' }, id: 'oracleLook' }], text: 'look at the top X cards of your library, X your devotion to blue: up to one on top, the rest on the bottom' }, ...fx.etb]; } },
  'karlach, fury of avernus': { rw: [[/^whenever you attack/, "whenever you attack, if it's the first combat phase of the turn, untap all attacking creatures. attacking creatures gain first strike until end of turn. after this phase, there is an additional combat phase."]] },
  'padeem, consul of innovation': { rw: [[/^at the beginning of your upkeep/, 'at the beginning of your upkeep, if §topArtifact, draw a card.']] },
  'ripples of undeath': { rw: [[/^at the beginning of your first main/, 'at the beginning of your first main phase, mill three cards. §ripples.']] },
  'chain of vapor': { rw: [[/^return target nonland/, "return target nonland permanent to its owner's hand. §chain."]] },
  'saw in half': { rw: [[/^destroy target creature/, 'destroy target creature. §half.']] },
  "tibalt's trickery": { rw: [[/^counter target spell/, 'counter target spell. §trickery.']] },
  'carpet of flowers': { rw: [[/^at the beginning of each of your main/, 'at the beginning of each of your main phases, if §carpetReady, §carpet.']] },
  'pest infestation': { rw: [[/^destroy up to x/, 'destroy up to x target artifacts and/or enchantments. create x 1/1 black and green pest creature tokens with "when ~ dies, you gain 1 life." create x 1/1 black and green pest creature tokens with "when ~ dies, you gain 1 life."']] },
  'marauding raptor': { rw: [[/^whenever another creature/, "whenever another creature you control enters, ~ deals 2 damage to it. if it's a dinosaur, ~ gets +2/+0 until end of turn."]] },
  'river kelpie': { rw: [[/^whenever ~ or another/, 'whenever ~ or another permanent enters from a graveyard, draw a card.'], [/^whenever a player casts/, 'whenever a player casts a spell from a graveyard, draw a card.']] },
  'one ring to rule them all': { rw: [[/^iii —/, "iii — each opponent loses 1 life for each creature card in that player's graveyard."]] },
  'myriad landscape': { rw: [[/^\{2\}, \{t\}, sacrifice ~/, '{2}, {t}, sacrifice ~: §sharedLands.']] },
  'reality shift': { rw: [[/^exile target creature/, 'exile target creature. §manifestCtl.']] },
  'guardian project': { rw: [[/^whenever a nontoken creature/, 'whenever a nontoken creature you control enters, if §newName, draw a card.']] },
  "dawn's truce": { rw: [[/^you and permanents/, 'you §hexproof. permanents you control gain hexproof until end of turn. if the gift was promised, permanents you control gain indestructible until end of turn.']] },
  'fanatic of rhonas': { fx: fx => mana(fx, MANA('{T}', 'GGGG', POWER4), '') },
  'crystal vein': { fx: fx => mana(fx, MANA('{T}, sac', 'CC'), 'sac') },
  'unbreakable formation': { rw: [[/^addendum/, 'if it\'s your main phase, put a +1/+1 counter on each creature you control. if it\'s your main phase, creatures you control gain vigilance until end of turn.']] },
  'torment of hailfire': { rw: [[/^repeat the following/, 'repeat the following process x times. each opponent §torment.']] },
  "archdruid's charm": { rw: [[/^choose one —/, 'choose one — ⏎ • §landOrCreature. ⏎ • put a +1/+1 counter on target creature you control. it deals damage equal to its power to target creature you don\'t control. ⏎ • exile target artifact or enchantment.']] },
  'fact or fiction': { rw: [[/^reveal the top five/, '§piles.']] },
  'springheart nantuko': { rw: [[/^landfall/, 'whenever a land you control enters, §nantuko.']] },
  'whip of erebos': { rw: [[/^\{2\}\{b\}\{b\}/, '{2}{b}{b}, {t}: return target creature card from your graveyard to the battlefield under your control. it gains haste. §untilLeaves. activate only as a sorcery.']] },
  inkshield: { rw: [[/^prevent all combat/, '§inkshield.']] },
  'etali, primal conqueror': { rw: [[/^when ~ enters/, 'when ~ enters, §etali.']] },
  'breach the multiverse': { rw: [[/^each player mills/, 'each player mills ten cards. §breach. each creature you control becomes a phyrexian in addition to its other types.']] },
  'tempt with discovery': { rw: [[/^tempting offer/, '§tempt.']] },
  'sword of hearth and home': { rw: [[/^whenever equipped creature deals/, 'whenever equipped creature deals combat damage to a player, exile up to one target creature you own. §hearth.']] },
  'teferi, time raveler': { rw: [[/^\+1:/, '+1: §sorceryFlash.']] },
  'homeward path': { rw: [[/^\{t\}: each player gains/, '{t}: §homeward.']] },
  "ezuri's predation": { rw: [[/^for each creature/, '§predation.']] },
  'skyclave apparition': { rw: [[/^when ~ enters/, 'when ~ enters, exile up to one target nonland, nontoken permanent you don\'t control with mana value 4 or less.'], [/^when ~ leaves/, 'when ~ leaves the battlefield, §skyclave.']] },
  scapeshift: { rw: [[/^sacrifice any number/, '§scapeshift.']] },
  'odric, lunarch marshal': { rw: [[/^at the beginning of each combat/, 'at the beginning of each combat, §odric.']] },
  'final fortune': { rw: [[/^take an extra turn/, 'take an extra turn after this one. at the beginning of that turn\'s end step, you lose the game.']] },
  'last chance': { rw: [[/^take an extra turn/, 'take an extra turn after this one. at the beginning of that turn\'s end step, you lose the game.']] },
  "warrior's oath": { rw: [[/^take an extra turn/, 'take an extra turn after this one. at the beginning of that turn\'s end step, you lose the game.']] },
  'elixir of immortality': { rw: [[/^\{2\}, \{t\}/, '{2}, {t}: you gain 5 life. §elixir.']] },
  'valakut exploration': { rw: [[/^landfall/, 'whenever a land you control enters, exile the top card of your library. you may play that card for as long as it remains exiled.'], [/^at the beginning of your end step/, 'at the beginning of your end step, §valakut.']] },
  'braids, arisen nightmare': { rw: [[/^at the beginning of your end step/, 'at the beginning of your end step, you may sacrifice an artifact, creature, enchantment, land, or planeswalker. if you do, §braids.']] },
  "winds of abandon": { rw: [[/^exile target creature/, 'exile target creature you don\'t control. its controller searches their library for a basic land card, puts it onto the battlefield tapped, then shuffles.']] },
  'fists of flame': { rw: [[/^draw a card/, 'draw a card. target creature gains trample and gets +1/+0 for each card you\'ve drawn this turn until end of turn.']] },
  'lazotep quarry': { rw: [[/^\{x\}\{2\}/, '{x}{2}, {t}, sacrifice a desert: exile target creature card with mana value x from your graveyard. create a token that\'s a copy of that card, except it\'s a 4/4 black zombie. activate only as a sorcery.']] },
  'liliana of the dark realms': { rw: [[/^[−-]3/, '−3: §darkRealms.']] },
  "night of the sweets' revenge": {},
  'intuition': { rw: [[/^search your library for three/, '§intuition.']] },
  'gifts ungiven': { rw: [[/^search your library for up to four/, '§gifts.']] },
  'rise of the witch-king': { rw: [[/^each player sacrifices/, 'each player sacrifices a creature of their choice. return up to one other target permanent card from your graveyard to the battlefield.']] },
  'liliana, death\'s majesty': { rw: [[/^[−-]3/, '−3: return target creature card from your graveyard to the battlefield. it becomes a zombie in addition to its other types.']] },
  'overpowering attack': { rw: [[/^untap all creatures/, 'untap all creatures you control that attacked this turn. if it\'s your main phase, there is an additional combat phase after this phase.']] },
  "the eternal wanderer": { rw: [[/^[−-]4/, '−4: §wanderer.']] },
  'seize the spotlight': { rw: [[/^each opponent chooses/, '§spotlight.']] },
  'together forever': { rw: [[/^\{1\}/, '{1}: target creature with a counter on it gains "when ~ dies, return it to its owner\'s hand." until end of turn.']] },
  'swarmyard massacre': { rw: [[/^create two/, 'create two 1/1 green squirrel creature tokens. §massacre.']] },
  "ugin, the ineffable": {},
};
for (const k of Object.keys(CARDS67)) if (!CARDS67[k].rw && !CARDS67[k].fx && !CARDS67[k].all) delete CARDS67[k];

// ---------- the actions: (g, R, tools) => did it do anything? R: { p, src, it, pl, n, … }, tools.q the player acting
const LANDT = ['plains', 'island', 'swamp', 'mountain', 'forest'];
const put = (/** @type {any} */ g, /** @type {any} */ o, /** @type {any} */ p, /** @type {any} */ opts = {}) => { g.move(o, 'battlefield', { under: p.idx, ...opts }); if (o.zone === 'battlefield') g.trigger(o, 'etb'); };
Object.assign(OWNC67, {
  // Padeem: the artifact with the greatest mana value, or tied for it, is yours
  topArtifact: (/** @type {any} */ g, /** @type {any} */ p) => { const mv = (/** @type {any} */ o) => o.card.cmc || 0, all = g.alive().flatMap((/** @type {any} */ q) => q.battlefield).filter((/** @type {any} */ o) => o.fx.type.artifact), top = Math.max(-1, ...all.map(mv)); return all.some((/** @type {any} */ o) => o.controller === p.idx && mv(o) === top); },
  carpetReady: (/** @type {any} */ g, /** @type {any} */ p, /** @type {any} */ src) => src?.carpet67 !== g.turn,
  // Guardian Project: no other creature you control and no creature card in your graveyard has its name
  newName: (/** @type {any} */ g, /** @type {any} */ p, /** @type {any} */ src, /** @type {any} */ R) => { const o = R.trig?.o; return !!o && !p.battlefield.some((/** @type {any} */ x) => x !== o && x.fx.type.creature && x.card.name === o.card.name) && !p.graveyard.some((/** @type {any} */ x) => x.fx.type.creature && x.card.name === o.card.name); },
});
Object.assign(OWN67, /** @type {Record<string, (g: any, R: any, t: any) => any>} */ ({
  // Myriad Landscape: up to two basic lands that share a land type
  async sharedLands(g, { p, src }, t) {
    g.fire('search', { p: p.idx });
    const basics = p.library.filter((/** @type {any} */ o) => o.fx.type.land && o.fx.type.basic), [a] = await t.pick(g, p, basics, 0, 1, `${t.S}: choose a basic land`, 1);
    const same = a ? basics.filter((/** @type {any} */ o) => o !== a && LANDT.some(x => a.fx.subtypes.includes(x) && o.fx.subtypes.includes(x))) : [], [b] = a ? await t.pick(g, p, same, 0, 1, `${t.S}: choose another with the same land type`, 1) : [];
    for (const o of [a, b]) if (o) put(g, o, p, { tapped: true });
    g.shuffle65(p); if (a) g.log(`${t.S}: ${g.cn(a)}${b ? ` and ${g.cn(b)}` : ''} onto the battlefield tapped`, { kind: 'minor' }); return !!a;
  },
  manifestCtl(g, R, t) { const o = R.it?.[0], q = o && g.players[R.ctl.get(o.iid) ?? o.owner]; if (q && !q.lost) g.manifest(q, { n: 1 }, {}); return !!q; },
  hexproof(g, R, t) { t.q.hex67 = g.turn; g.log(`${g.pn(t.q)} has hexproof this turn (${t.S})`, { kind: 'minor' }); return true; },
  // Torment of Hailfire, one round for one opponent
  async torment(g, { src }, t) {
    const q = t.q, perms = q.battlefield.filter((/** @type {any} */ o) => !o.fx.type.land);
    const opts = [`Lose 3 life (${q.life} left)`, ...(perms.length ? ['Sacrifice a nonland permanent'] : []), ...(q.hand.length ? ['Discard a card'] : [])];
    let i = q.life > 12 || opts.length < 2 ? 0 : opts.length - 1;
    if (q.agent.pick67Async && opts.length > 1) i = await q.agent.pick67Async(g, q, src, 'Choose one', opts);
    if (/^Sac/.test(opts[i])) { const [o] = await t.pick(g, q, perms, 1, 1, 'Sacrifice a nonland permanent', -1); if (o) g.sacrifice(q, o, ` (${t.S})`); }
    else if (/^Disc/.test(opts[i])) { const d = await q.agent.chooseDiscard(g, q, 1); g.discard(q, (d || []).slice(0, 1), ` (${t.S})`); }
    else { t.life(g, q, -3); g.log(`${t.S}: ${g.pn(q)} loses 3 life`); }
    return true;
  },
  async landOrCreature(g, { p }, t) { g.fire('search', { p: p.idx }); const [o] = await t.pick(g, p, p.library.filter((/** @type {any} */ x) => x.fx.type.creature || x.fx.type.land), 0, 1, `${t.S}: search for a creature or land card`, 1); if (o) { if (o.fx.type.land) put(g, o, p, { tapped: true }); else g.move(o, 'hand'); g.log(`${t.S}: ${g.cn(o)} is found`, { kind: 'minor' }); } g.shuffle65(p); return !!o; },
  // Fact or Fiction: an opponent makes two piles as even as they can, you take the one you like better
  async piles(g, { p, src }, t) {
    const top = p.library.slice(-5).reverse(); if (!top.length) return false;
    g.log(`${g.pn(p)} reveals ${top.map((/** @type {any} */ o) => g.cn(o)).join(', ')} (${t.S})`, { kind: 'minor' });
    const v = (/** @type {any} */ o) => p.agent.value(g, o) + (o.card.cmc || 0) * 0.3, q = p.agent.weakestOpponent(g, p);
    /** @type {any[][]} */ let two = [[], []];
    if (q?.agent.chooseCardsAsync) { const a = (await q.agent.chooseCardsAsync(g, q, top, 5, `${t.S}: choose the cards of the first pile`)) || []; two = [a, top.filter((/** @type {any} */ o) => !a.includes(o))]; }
    else for (const o of [...top].sort((a, b) => v(b) - v(a))) (two[0].reduce((s, x) => s + v(x), 0) <= two[1].reduce((s, x) => s + v(x), 0) ? two[0] : two[1]).push(o);
    let i = two[0].reduce((s, x) => s + v(x) + 0.5, 0) >= two[1].reduce((s, x) => s + v(x) + 0.5, 0) ? 0 : 1;
    if (p.agent.pick67Async) i = await p.agent.pick67Async(g, p, src, 'Which pile goes to your hand?', two.map(l => l.map(o => o.card.name).join(', ') || 'no cards'));
    for (const o of two[i]) g.move(o, 'hand'); for (const o of two[1 - i]) g.move(o, 'graveyard');
    g.log(`${g.pn(p)} takes ${two[i].map(o => g.cn(o)).join(', ') || 'nothing'}; the rest goes to the graveyard`, { kind: 'minor' }); return true;
  },
  // Springheart Nantuko: a copy of the enchanted creature for {1}{G}, or a 1/1 Insect
  async nantuko(g, R, t) {
    const { p, src } = R, h = src.attachedTo, cost = { generic: 1, pips: [['G']], x: 0 };
    if (h?.zone === 'battlefield' && h.controller === p.idx && g.planPayment(p, cost) && await t.yes(g, p, src, `pay {1}{G} for a token copy of ${h.card.name}`, () => p.agent.value(g, h) > 2)) { g.commitPayment(p, g.planPayment(p, cost)); const c = g.createCopy(p, h, false); g.trigger(c, 'etb'); g.log(`${t.S}: a token copy of ${g.cn(h)}`, { kind: 'minor' }); return true; }
    await t.old({ k: 'token', n: 1, p: 1, t: 1, desc: 'green insect', kw: [] }); return true;
  },
  // Ripples of Undeath: {1} and 3 life for one of the milled cards
  async ripples(g, R, t) {
    const { p, src } = R, l = (R.it || []).filter((/** @type {any} */ o) => o.zone === 'graveyard'), cost = { generic: 1, pips: [], x: 0 };
    if (!l.length || p.life <= 3 || !g.planPayment(p, cost) || !await t.yes(g, p, src, 'pay {1} and 3 life for one of the milled cards', () => p.life > 10 && l.some((/** @type {any} */ o) => p.agent.value(g, o) > 2))) return false;
    const plan = g.planPayment(p, cost); if (!plan) return false; g.commitPayment(p, plan); t.life(g, p, -3);
    const [o] = await t.pick(g, p, l, 1, 1, `${t.S}: choose a card for your hand`, 1); if (o) { g.move(o, 'hand'); g.log(`${g.pn(p)} takes ${g.cn(o)} (${t.S})`, { kind: 'minor' }); } return !!o;
  },
  // Chain of Vapor: the permanent's controller may sacrifice a land to send another one back, and so on
  async chain(g, R, t) {
    let q = R.it?.[0] && g.players[R.ctl.get(R.it[0].iid) ?? R.it[0].owner];
    for (let k = 0; k < 20 && q && !q.lost; k++) {
      const lands = q.battlefield.filter((/** @type {any} */ o) => o.fx.type.land), pool = g.alive().flatMap((/** @type {any} */ x) => x.battlefield).filter((/** @type {any} */ o) => !o.fx.type.land && g.canTarget(q, o, R.src));
      const foes = pool.filter((/** @type {any} */ o) => o.controller !== q.idx), best = [...foes].sort((a, b) => q.agent.value(g, b) - q.agent.value(g, a))[0];
      if (!lands.length || !pool.length || !await t.yes(g, q, R.src, 'sacrifice a land to copy it with a new target', () => lands.length > 4 && !!best && q.agent.value(g, best) > 5)) return true;
      const [l] = await t.pick(g, q, lands, 1, 1, `${t.S}: sacrifice a land`, -1); if (!l) return true; g.sacrifice(q, l, ` (${t.S})`);
      const [o] = q.agent.chooseCardsAsync ? await t.pick(g, q, pool, 1, 1, `${t.S}: return which permanent?`, -1) : [best]; if (!o) return true;
      const next = g.players[o.controller]; g.move(o, 'hand'); g.log(`${t.S} (copy) returns ${g.cn(o)} to its owner's hand`, { kind: 'removal' }); q = next;
    }
    return true;
  },
  // Saw in Half: two copies with half its power and toughness, rounded up, for its controller
  half(g, R, t) {
    const o = R.it?.[0], q = o && g.players[R.ctl.get(o.iid) ?? o.owner]; if (!o || o.zone === 'battlefield' || !o.lki || !q || q.lost) return false;
    const h = (/** @type {number} */ n) => String(Math.ceil(n / 2)), half = Object.assign(Object.create(Object.getPrototypeOf(o.card)), o.card, { power: h(o.lki.power), toughness: h(o.lki.toughness) });
    for (let k = 0; k < 2; k++) { const c = g.createCopy(q, { card: half }, false); g.trigger(c, 'etb'); }
    g.log(`${g.pn(q)} creates two halves of ${g.cn(o)} (${t.S})`, { kind: 'minor' }); return true;
  },
  // Tibalt's Trickery: a mill of 1 to 3, then the next nonland card with another name, free
  async trickery(g, R, t) {
    const it = (R.ctx?.targets || []).find((/** @type {any} */ x) => x?.spell)?.spell, s = it?.o, q = it?.p; if (!q || q.lost) return false;
    const n = 1 + Math.floor(g.rand() * 3); for (let k = 0; k < n && q.library.length; k++) g.move(q.library[q.library.length - 1], 'graveyard');
    const out = []; let hit = null;
    while (q.library.length && !hit) { const o = q.library[q.library.length - 1]; g.move(o, 'exile'); out.push(o); if (!o.fx.type.land && o.card.name !== s.card.name) hit = o; }
    g.log(`${t.S}: ${g.pn(q)} mills ${n} and exiles ${out.length} card${out.length === 1 ? '' : 's'}${hit ? `, down to ${g.cn(hit)}` : ''}`, { kind: 'minor' });
    if (hit && await t.yes(g, q, hit, 'cast it without paying its mana cost', () => true)) await g.cast(q, hit, { mode: { alt: 'free' } });
    const rest = out.filter(o => o.zone === 'exile'); for (let k = rest.length - 1; k > 0; k--) { const j = Math.floor(g.rand() * (k + 1)); [rest[k], rest[j]] = [rest[j], rest[k]]; }
    for (const o of rest) { g.move(o, 'library'); q.library.splice(q.library.indexOf(o), 1); q.library.unshift(o); } return true;
  },
  // Carpet of Flowers: once each turn, X mana of one color for the Islands of one opponent
  async carpet(g, R, t) {
    const n = Math.max(0, ...g.opponents(R.p).map((/** @type {any} */ q) => q.battlefield.filter((/** @type {any} */ o) => g.isA(o, 'island')).length)); if (!n) return false;
    R.src.carpet67 = g.turn; await t.run(g, R, [{ op: 'mana', w: { k: 'you' }, any: true, n }]); return true;
  },
  // Thassa's Oracle: one of the top X on top, the rest on the bottom in a random order (its win is the first reader's)
  async oracleLook(g, { p }, t) {
    const n = Math.min(p.library.length, g.dynValue(p, { dyn: 'devotion', color: 'U' })); if (n < 1) return false;
    const top = p.library.slice(-n).reverse(), [o] = await t.pick(g, p, top, 0, 1, `${t.S}: put up to one of the top ${n} cards on top`, 1), rest = top.filter((/** @type {any} */ x) => x !== o);
    for (let k = rest.length - 1; k > 0; k--) { const j = Math.floor(g.rand() * (k + 1)); [rest[k], rest[j]] = [rest[j], rest[k]]; }
    p.library = [...rest, ...p.library.slice(0, -n), ...(o ? [o] : [])]; g.log(`${g.pn(p)} looks at the top ${n} card${n === 1 ? '' : 's'}${o ? ' and keeps one on top' : ''} (${t.S})`, { kind: 'minor' }); return true;
  },
  // (the target the line before chose: "… counter that spell instead", "that creature also gains …")
  tgt(g, R) { const x = (R.ctx?.targets || []).find((/** @type {any} */ y) => y?.spell || y?.obj) || Object.values(R.ctx?.aim67 || {}).find((/** @type {any} */ y) => y?.spell || y?.obj), o = x?.obj || x?.spell?.o; R.it = o ? [o] : []; return false; },
  ecd(g, R, t) { let n = 0; for (const o of R.it || []) if (o.zone === 'battlefield') { if (o.fx.type.creature) t.addCounters(g, o, '+1/+1', 1, R.p); else if (o.fx.type.planeswalker) t.addCounters(g, o, 'loyalty', 1, R.p); else continue; n++; } return n > 0; },
  async parting(g, { p }, t) {
    g.fire('search', { p: p.idx }); const [a] = await t.pick(g, p, p.library, 1, 1, `${t.S}: choose the card for your hand`, 1), [b] = await t.pick(g, p, p.library.filter((/** @type {any} */ o) => o !== a), 1, 1, `${t.S}: choose the card for your graveyard`, 1);
    if (a) g.move(a, 'hand'); if (b) { g.move(b, 'graveyard'); g.log(`${g.pn(p)} puts ${g.cn(b)} into their graveyard and another card into their hand (${t.S})`, { kind: 'minor' }); } g.shuffle65(p); return !!a;
  },
  // Liliana of the Veil: two piles as even as they can be, the player sacrifices the one they like less
  async veil(g, { p, src }, t) {
    const q = t.q, v = (/** @type {any} */ o) => q.agent.value(g, o) + 0.5, sum = (/** @type {any[]} */ l) => l.reduce((s, o) => s + v(o), 0), all = [...q.battlefield]; if (!all.length) return false;
    /** @type {any[][]} */ let two = [[], []];
    if (p.agent.chooseCardsAsync) { const a = (await p.agent.chooseCardsAsync(g, p, all, all.length, `${t.S}: choose the permanents of the first pile`)) || []; two = [a, all.filter(o => !a.includes(o))]; }
    else for (const o of [...all].sort((a, b) => v(b) - v(a))) (sum(two[0]) <= sum(two[1]) ? two[0] : two[1]).push(o);
    let i = sum(two[0]) <= sum(two[1]) ? 0 : 1; if (q.agent.pick67Async) i = await q.agent.pick67Async(g, q, src, 'Which pile do you sacrifice?', two.map(l => l.map(o => o.card.name).join(', ') || 'nothing'));
    for (const o of two[i]) g.sacrifice(q, o, ` (${t.S})`); return true;
  },
  jaceEnd(g, R, t) { const q = t.q, l = [...q.library], h = [...q.hand]; g.together(() => l.forEach((/** @type {any} */ o) => g.move(o, 'exile'))); for (const o of h) g.move(o, 'library'); g.shuffle65(q); g.log(`${t.S}: ${g.pn(q)}'s library is exiled and their hand becomes their library (${h.length} card${h.length === 1 ? '' : 's'})`, { kind: 'removal' }); return true; },
  // Whip of Erebos: exiled at the next end step, or instead of leaving the battlefield (as unearth does)
  untilLeaves(g, R) { for (const o of R.it || []) if (o.zone === 'battlefield') { o.unearthed = true; o.sick = false; } return true; },
  inkshield(g, { p, src }) { g.prev67 = [...(g.prev67 || []), { turn: g.turn, p: p.idx, src: src.iid, n: null, combat: true, pl: p.idx, then: { p: 2, t: 1, desc: 'white black inkling', kw: ['flying'] } }]; return true; },
  async etali(g, { p }, t) {
    const got = [];
    for (const q of g.order(p.idx)) { if (q.lost) continue; while (q.library.length) { const o = q.library[q.library.length - 1]; g.move(o, 'exile'); if (!o.fx.type.land) { got.push(o); break; } } }
    if (got.length) g.log(`${t.S} exiles ${got.map(o => g.cn(o)).join(', ')}`, { kind: 'minor' });
    for (let left = got; left.length;) { const [o] = await t.pick(g, p, left, 0, 1, `${t.S}: cast one without paying its mana cost`, 1); if (!o) break; left = left.filter(x => x !== o); await g.cast(p, o, { mode: { alt: 'free' } }); }
    return got.length > 0;
  },
  async breach(g, { p }, t) { const got = []; for (const q of g.order(p.idx)) if (!q.lost) { const [o] = await t.pick(g, p, q.graveyard.filter((/** @type {any} */ x) => x.fx.type.creature || x.fx.type.planeswalker), 1, 1, `${t.S}: choose a creature or planeswalker card in ${q.name}'s graveyard`, 1); if (o) got.push(o); } g.together(() => got.forEach(o => put(g, o, p))); if (got.length) g.log(`${t.S}: ${got.map(o => g.cn(o)).join(', ')} onto the battlefield under ${g.pn(p)}'s control`, { kind: 'minor' }); return got.length > 0; },
  // Tempt with Discovery: every opponent who takes the offer gives its caster another land
  async tempt(g, { p, src }, t) {
    const find = async (/** @type {any} */ q) => { g.fire('search', { p: q.idx }); const [o] = await t.pick(g, q, q.library.filter((/** @type {any} */ x) => x.fx.type.land), 0, 1, `${t.S}: search for a land card`, 1); if (o) { put(g, o, q); g.log(`${g.pn(q)} puts ${g.cn(o)} onto the battlefield (${t.S})`, { kind: 'land' }); } };
    await find(p); let n = 0;
    for (const q of g.opponents(p)) if (await t.yes(g, q, src, 'search for a land (the caster searches again)', () => q.battlefield.filter((/** @type {any} */ o) => o.fx.type.land).length < 5)) { n++; await find(q); g.shuffle65(q); }
    for (let k = 0; k < n; k++) await find(p); g.shuffle65(p); return true;
  },
  async hearth(g, R, t) { const { p } = R; g.fire('search', { p: p.idx }); const [l] = await t.pick(g, p, p.library.filter((/** @type {any} */ o) => o.fx.type.land && o.fx.type.basic), 0, 1, `${t.S}: search for a basic land card`, 1); for (const o of [...(R.it || []).filter((/** @type {any} */ x) => x.zone === 'exile'), l]) if (o) put(g, o, p); g.shuffle65(p); return true; },
  sorceryFlash(g, { p }, t) { p.sorcFlash67 = { turns: p.turnsTaken67 }; g.log(`${g.pn(p)} may cast sorcery spells as though they had flash until their next turn (${t.S})`, { kind: 'minor' }); return true; },
  homeward(g, { p, src }, t) { let n = 0; for (const o of g.alive().flatMap((/** @type {any} */ q) => q.battlefield)) if (o.fx.type.creature && o.controller !== o.owner && !g.players[o.owner].lost) { const a = g.players[o.controller], b = g.players[o.owner]; a.battlefield.splice(a.battlefield.indexOf(o), 1); o.controller = b.idx; b.battlefield.push(o); g.ctlAdd47(o, b.idx, 'perm', {}); g.leaveCombat66(o); o.stolenBy = o.stolenFrom = null; n++; } if (n) g.log(`${t.S}: every player gains control of the creatures they own (${n})`, { kind: 'removal' }); return n > 0; },
  async predation(g, R, t) { const foes = g.opponents(R.p).flatMap((/** @type {any} */ q) => q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature)); if (!foes.length) return false; await t.run(g, R, [{ op: 'token', w: { k: 'you' }, n: foes.length, p: 4, t: 4, desc: 'green phyrexian beast' }]); const made = R.it || []; foes.forEach((/** @type {any} */ f, /** @type {number} */ i) => { const b = made[i]; if (b && f.zone === 'battlefield') { const x = g.power(b), y = g.power(f); g.damageObj(f, x, b); g.damageObj(b, y, f); } }); g.log(`${t.S}: ${made.length} Beasts fight`, { kind: 'removal' }); return true; },
  async skyclave(g, R, t) { for (const q of g.players) for (const o of q.exile) if (o.with67 === R.src.iid) { const n = o.card.cmc || 0; if (!q.lost) await t.old({ k: 'token', n: 1, p: n, t: n, desc: 'blue illusion', kw: [] }, q); o.with67 = null; } return true; },
  async scapeshift(g, { p }, t) {
    const lands = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.land), better = p.library.filter((/** @type {any} */ o) => o.fx.type.land && !o.fx.type.basic).length;
    const l = p.agent.chooseCardsAsync ? (await p.agent.chooseCardsAsync(g, p, lands, 99, `${t.S}: choose lands to sacrifice`)) || [] : [...lands].sort((a, b) => +!a.tapped - +!b.tapped).slice(0, Math.min(better, lands.length));
    for (const o of l) g.sacrifice(p, o, ` (${t.S})`);
    if (l.length) { g.fire('search', { p: p.idx }); const got = await t.pick(g, p, p.library.filter((/** @type {any} */ o) => o.fx.type.land), 0, l.length, `${t.S}: search for up to ${l.length} land cards`, 1); g.together(() => got.forEach((/** @type {any} */ o) => put(g, o, p, { tapped: true }))); g.shuffle65(p); g.log(`${t.S}: ${got.length} land${got.length === 1 ? '' : 's'} onto the battlefield tapped`, { kind: 'land' }); }
    return l.length > 0;
  },
  odric(g, { p }, t) { const c = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature), k = ['first strike', 'flying', 'deathtouch', 'double strike', 'haste', 'hexproof', 'indestructible', 'lifelink', 'menace', 'reach', 'skulk', 'trample', 'vigilance'].filter(w => c.some((/** @type {any} */ o) => g.has(o, w))); if (!k.length) return false; for (const o of c) o.tempKw = new Set([...(o.tempKw || []), ...k]); g.log(`${t.S}: ${g.pn(p)}'s creatures gain ${k.join(', ')}`, { kind: 'minor' }); return true; },
  elixir(g, { p, src }, t) { if (src.zone === 'battlefield' || src.zone === 'graveyard') g.move(src, 'library'); for (const o of [...p.graveyard]) g.move(o, 'library'); g.shuffle65(p); g.log(`${g.pn(p)} shuffles ${t.S} and their graveyard into their library`, { kind: 'minor' }); return true; },
  valakut(g, { p, src }, t) { const l = g.players.flatMap((/** @type {any} */ q) => q.exile.filter((/** @type {any} */ o) => o.with67 === src.iid)); if (!l.length) return false; for (const o of l) g.move(o, 'graveyard'); for (const q of g.opponents(p)) g.damagePlayer(q, l.length, src, false); g.log(`${t.S}: ${l.length} exiled card${l.length === 1 ? '' : 's'} to the graveyard and ${l.length} damage to each opponent`, { kind: 'damage' }); return true; },
  async braids(g, R, t) {
    const { p, src } = R, s = R.it?.[0]; if (!s) return false; const T = ['artifact', 'creature', 'enchantment', 'land', 'planeswalker', 'battle'].filter(x => (s.lki?.types || s.fx.type)[x]);
    for (const q of g.opponents(p)) { const pool = q.battlefield.filter((/** @type {any} */ o) => T.some(x => o.fx.type[x])), cheap = [...pool].sort((a, b) => q.agent.value(g, a) - q.agent.value(g, b))[0]; if (cheap && await t.yes(g, q, src, 'sacrifice a permanent (else lose 2 life and its controller draws)', () => q.agent.value(g, cheap) < 1.5)) { const [o] = await t.pick(g, q, pool, 1, 1, 'Sacrifice a permanent', -1); g.sacrifice(q, o || cheap, ` (${t.S})`); } else { t.life(g, q, -2); g.log(`${t.S}: ${g.pn(q)} loses 2 life`); g.draw(p, 1); } }
    return true;
  },
  // Liliana of the Dark Realms: +X/+X for the best of yours, or -X/-X for an opponent's creature X can kill
  async darkRealms(g, { p, src }, t) {
    const n = p.battlefield.filter((/** @type {any} */ o) => g.isA(o, 'swamp')).length, pool = g.alive().flatMap((/** @type {any} */ q) => q.battlefield).filter((/** @type {any} */ o) => o.fx.type.creature && g.canTarget(p, o, src));
    const kill = pool.filter((/** @type {any} */ o) => o.controller !== p.idx && g.toughness(o) <= n).sort((/** @type {any} */ a, /** @type {any} */ b) => p.agent.value(g, b) - p.agent.value(g, a))[0]; let o = kill || g.bestOwnCreature(p), sign = kill ? -1 : 1;
    if (p.agent.chooseCardsAsync && pool.length) { const [c] = (await p.agent.chooseCardsAsync(g, p, pool, 1, `${t.S}: choose a creature`)) || []; if (c) { o = c; sign = (await p.agent.pick67Async(g, p, src, `${c.card.name}:`, [`+${n}/+${n}`, `-${n}/-${n}`])) === 1 ? -1 : 1; } }
    if (!o) return false; o.tempP += sign * n; o.tempT += sign * n; g.log(`${t.S}: ${g.cn(o)} gets ${sign < 0 ? '-' : '+'}${n}/${sign < 0 ? '-' : '+'}${n}`, { kind: 'minor' }); return true;
  },
  async intuition(g, { p }, t) { const l = await t.pick(g, p, p.library, 0, 3, `${t.S}: search for three cards`, 1), q = p.agent.weakestOpponent(g, p); if (!l.length) return false; const [h] = q ? await t.pick(g, q, l, 1, 1, `${t.S}: choose the card ${p.name} puts into their hand`, -1) : l; for (const o of l) g.move(o, o === h ? 'hand' : 'graveyard'); g.shuffle65(p); g.log(`${t.S}: ${g.cn(h)} to hand, ${l.filter((/** @type {any} */ o) => o !== h).map((/** @type {any} */ o) => g.cn(o)).join(' and ') || 'nothing'} to the graveyard`, { kind: 'minor' }); return true; },
  async gifts(g, { p }, t) {
    const l = []; for (let k = 0; k < 4; k++) { const [o] = await t.pick(g, p, p.library.filter((/** @type {any} */ x) => !l.some(y => y.card.name === x.card.name)), 0, 1, `${t.S}: search for up to four cards with different names (${k} so far)`, 1); if (!o) break; l.push(o); }
    const q = p.agent.weakestOpponent(g, p); if (!l.length) return false; const gone = l.length <= 2 ? l : await t.pick(g, q, l, 2, 2, `${t.S}: choose two cards to go to the graveyard`, 1);
    for (const o of l) g.move(o, gone.includes(o) ? 'graveyard' : 'hand'); g.shuffle65(p); g.log(`${t.S}: ${gone.map((/** @type {any} */ o) => g.cn(o)).join(' and ')} to the graveyard, the rest to hand`, { kind: 'minor' }); return true;
  },
  async wanderer(g, { p }, t) { const keep = []; for (const q of g.alive()) { const [o] = await t.pick(g, p, q.battlefield.filter((/** @type {any} */ x) => x.fx.type.creature), 1, 1, `${t.S}: choose the creature ${q.name} keeps`, q === p ? 1 : -1); if (o) keep.push(q === p || p.agent.chooseCardsAsync ? o : [...q.battlefield.filter((/** @type {any} */ x) => x.fx.type.creature)].sort((a, b) => p.agent.value(g, a) - p.agent.value(g, b))[0]); } g.together(() => { for (const q of g.alive()) for (const o of [...q.battlefield]) if (o.fx.type.creature && !keep.includes(o)) g.sacrifice(q, o, ` (${t.S})`); }); return true; },
  async spotlight(g, { p, src }, t) {
    for (const q of g.opponents(p)) { const cs = q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature); let fame = !cs.length || p.library.length > 0 && Math.max(0, ...cs.map((/** @type {any} */ o) => g.power(o))) < 4; if (q.agent.pick67Async) fame = (await q.agent.pick67Async(g, q, src, 'Fame (it takes a creature this turn) or fortune (it draws and makes a Treasure)?', ['Fame', 'Fortune'])) === 0;
      g.log(`${g.pn(q)} chooses ${fame ? 'fame' : 'fortune'} (${t.S})`, { kind: 'minor' });
      if (fame) { const [o] = await t.pick(g, p, cs, cs.length ? 1 : 0, 1, `${t.S}: choose a creature to take`, 1); if (o) await t.old({ k: 'steal', what: 'creature', temp: true }, p, src, [{ obj: o }]); } else { g.draw(p, 1); await t.old({ k: 'artifactToken', kind: 'treasure', n: 1 }); } }
    return true;
  },
  massacre(g, { p }, t) { const V = ['insect', 'rat', 'spider', 'squirrel'], is = (/** @type {any} */ o) => V.some(w => g.isA(o, w)), n = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && is(o)).length; let k = 0; for (const o of g.alive().flatMap((/** @type {any} */ q) => q.battlefield)) if (o.fx.type.creature && !is(o)) { o.tempP -= n; o.tempT -= n; k++; } g.log(`${t.S}: ${k} creatures get -${n}/-${n}`, { kind: 'removal' }); return k > 0; },
}));
