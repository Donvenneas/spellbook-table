// Rules 50: cards whose text the reader didn't read at all (tests/card-coverage.md, "Not read at all"), each read from its
// own sentences here and played from rules 50. The reader (effects.js analyzeCard) asks read50 about a line nothing
// else read; it puts the card's abilities in the usual places with effects of kind 'c50' (resolved by run50), watchers
// with an m50 matcher (triggers.js watchMatches), statics in fx.s50 (asked by the engine through the s50* hooks) and a
// short description in fx.c50. Everything checks g.rules >= 50, so older games and replays play as before.
// Choices: the AI decides with its card values; a person is asked (ask50, pickCards) and the answer is recorded like
// every other answer.

/** @typedef {import('./engine.js').Game} Game */
import { attachPT60 } from './cards51.js';

// ---------- small helpers
/** @param {Game} g */
const on50 = g => g.rules >= 50;
const plus = (/** @type {any} */ o) => Math.max(0, o.counters || 0);
/** @param {Game} g @param {any} p @param {any[]} objs */
const best = (g, p, objs) => [...objs].sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a))[0] || null;
/** @param {Game} g @param {any} p @param {any[]} objs */
const worst = (g, p, objs) => [...objs].sort((a, b) => p.agent.value(g, a) - p.agent.value(g, b))[0] || null;
const mv = (/** @type {any} */ o) => o?.card?.cmc || 0;
/** @param {Game} g @param {any} q @param {number} n */
function mill(g, q, n) {
  const got = [];
  for (let k = 0; k < n && q.library.length; k++) { const o = q.library[q.library.length - 1]; g.move(o, 'graveyard'); got.push(o); }
  if (got.length) g.log(`${g.pn(q)} mills ${got.length} card${got.length === 1 ? '' : 's'}`, { kind: 'minor', rule: '701.17a' });
  return got;
}
// A player chooses among players: a person through a question with one button each, the AI by `aiPick`
/** @param {Game} g @param {any} chooser @param {any[]} players @param {string} text @param {(q: any) => number} score */
async function askPlayer(g, chooser, players, text, score) {
  if (!players.length) return null;
  if (chooser.agent.human && chooser.agent.ui && !g.sim) {
    const r = await chooser.agent.ui.ask(text, { buttons: players.map(q => ({ label: q.name, value: q.idx })) });
    const q = players.find(x => x.idx === r?.button);
    if (q) return q;
  }
  return [...players].sort((a, b) => score(b) - score(a) || a.idx - b.idx)[0];
}
// A yes/no for a person ("you may"); the AI says `ai`
/** @param {Game} g @param {any} p @param {string} text @param {boolean} ai */
async function mayDo(g, p, text, ai) {
  if (p.agent.human && p.agent.ui && !g.sim) {
    const r = await p.agent.ui.ask(text, { buttons: [{ label: 'Yes', value: 'yes', primary: true }, { label: 'No', value: 'no' }] });
    return r?.button === 'yes';
  }
  return ai;
}
// Put the library's top cards in a random order on the bottom
/** @param {Game} g @param {any} q @param {any[]} cards */
function toBottom(g, q, cards) {
  const rest = [...cards];
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(g.rand() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  for (const o of rest) {
    const zone = g.players[o.owner][o.zone === 'exile' ? 'exile' : o.zone === 'graveyard' ? 'graveyard' : 'library'];
    const i = zone.indexOf(o); if (i >= 0) zone.splice(i, 1);
    o.zone = 'library'; g.players[o.owner].library.unshift(o);
  }
}
// Exile the top card of a library (face up unless `hidden`)
/** @param {Game} g @param {any} q */
function exileTop(g, q, hidden = false) {
  const o = q.library[q.library.length - 1];
  if (!o) return null;
  g.move(o, 'exile');
  if (hidden) o.hiddenExile = true;
  return o;
}
// Cast a card without paying its mana cost (it may be another player's card: you control the spell)
/** @param {Game} g @param {any} p @param {any} o */
async function castFree(g, p, o, extra = {}) {
  if (!o || o.fx.type.land) return false;
  // (permission to cast it from where it is, whoever owns it: 'free' is how cascade casts)
  if (o.zone === 'exile' || o.zone === 'library') o.mayPlay = { p: p.idx, until: g.turn, free: true, castOnly: true };
  if (extra.from50) { o.revealFrom50 = extra.from50; delete extra.from50; }
  return !!(await g.cast(p, o, { mode: { alt: 'free' }, ...extra }));
}
// Gain control of a permanent (layer 2, kept with its timestamp: Game.ctlAdd47)
/** @param {Game} g @param {any} p @param {any} o @param {string} kind @param {any} extra */
function gain(g, p, o, kind, extra = {}) {
  if (o.zone !== 'battlefield') return;
  g.ctlAdd47(o, p.idx, kind, extra);
  if (o.controller === p.idx) return;
  const from = g.players[o.controller];
  from.battlefield.splice(from.battlefield.indexOf(o), 1);
  o.controller = p.idx; p.battlefield.push(o);
  Object.assign(o, { attacking: null, blocking: null, blockedBy: [], blocked: false, sick: true });
  g.log(`${g.pn(p)} gains control of ${g.cn(o)}`, { kind: 'removal', rule: '613.1b' });
}
// Move every counter from one permanent to another
function moveCounters(/** @type {any} */ from, /** @type {any} */ to) {
  to.counters = (to.counters || 0) + (from.counters || 0); from.counters = 0;
  for (const [k, v] of Object.entries(from.named || {})) if (v) { (to.named ||= {})[k] = (to.named[k] || 0) + Number(v); }
  from.named = {};
}
const anyCounters = (/** @type {any} */ o) => !!o && ((o.counters || 0) !== 0 || Object.values(o.named || {}).some(v => Number(v) > 0));

// ---------- which cards50.js statics are on the battlefield: kept until a permanent enters or leaves (zones.js move)
// or a state check, so the hooks asked on every power, keyword and cost lookup cost nothing when none is there
/** @param {Game} g @returns {Set<string>} */
export function flags50(g) {
  if (g.s50flags && !g.s50dirty) return g.s50flags;
  const f = new Set();
  for (const q of g.players) for (const o of q.battlefield) if (o.fx.s50) for (const k of Object.keys(o.fx.s50)) f.add(k);
  g.s50flags = f; g.s50dirty = false;
  return f;
}
/** @param {Game} g */
export function moved50(g) { g.s50dirty = true; }

// ---------- reading: [the line (cleaned: lower case, the card's name as ~), what it puts on the card]
/** @type {[RegExp, (m: RegExpMatchArray, fx: any) => string | false][]} */
const READ = [];
const W = (/** @type {string} */ ev, /** @type {string} */ m50, /** @type {any[]} */ effects, extra = {}) => ({ ev, m50, effects, ...extra });
const E = (/** @type {string} */ id, extra = {}) => ({ k: 'c50', id, since: 50, ...extra });
const S = (/** @type {any} */ fx, /** @type {string} */ id, /** @type {any} */ v = true) => { (fx.s50 ||= {})[id] = v; };

// 1. The Ozolith
READ.push([/^whenever a creature you control leaves the battlefield, if it had counters on it, put those counters on ~\.?$/, (m, fx) => { fx.watch.push(W('leaveBf', 'ozoLeave', [E('ozoStore')])); return 'keeps the counters of your creatures that leave'; }]);
READ.push([/^at the beginning of combat on your turn, if ~ has counters on it, you may move all counters from ~ onto target creature\.?$/, (m, fx) => { fx.watch.push(W('begCombat', 'myCombatCounters', [E('ozoMove', { tg: 'ownCreature' })])); return 'moves its counters onto your creature'; }]);
// 3. Curse of Opulence (enchant player)
READ.push([/^whenever enchanted player is attacked, create a gold token\. each opponent attacking that player does the same\.?$/, (m, fx) => { S(fx, 'enchantPlayer', 'opp'); fx.watch.push(W('youAttack', 'curseAttacked', [E('opulence')])); return 'whenever enchanted player is attacked, each attacker creates a Gold token'; }]);
// 4. Scrap Trawler
READ.push([/^whenever ~ dies or another artifact you control is put into a graveyard from the battlefield, return to your hand target artifact card in your graveyard with lesser mana value\.?$/, (m, fx) => { fx.watch.push(W('leaveBf', 'trawler', [E('trawler')])); return 'returns a cheaper artifact card when an artifact of yours goes to the graveyard'; }]);
// 5. Promise of Loyalty
READ.push([/^each player puts a vow counter on a creature they control and sacrifices the rest\. each of those creatures can't attack you or planeswalkers you control for as long as it has a vow counter on it\.?$/, (m, fx) => { fx.spell.push(E('promise')); return 'each player keeps one creature with a vow counter'; }]);
// 6. Agadeem's Awakening (the spell face)
READ.push([/^return from your graveyard to the battlefield any number of target creature cards that each have a different mana value x or less\.?$/, (m, fx) => { fx.spell.push(E('agadeem')); return 'returns creature cards with different mana values X or less'; }]);
// 7. Coat of Arms
READ.push([/^each creature gets \+1\/\+1 for each other creature on the battlefield that shares at least one creature type with it\.?$/, (m, fx) => { S(fx, 'coat'); return 'each creature gets +1/+1 for each other creature sharing a type'; }]);
// 8. Kodama of the East Tree
READ.push([/^whenever another permanent you control enters, if it wasn't put onto the battlefield with this ability, you may put a permanent card with equal or lesser mana value from your hand onto the battlefield\.?$/, (m, fx) => { fx.watch.push(W('enter', 'kodama', [E('kodama')])); return 'puts a permanent card from your hand onto the battlefield'; }]);
// 9. Combat Celebrant
READ.push([/^if ~ hasn't been exerted this turn, you may exert it as it attacks\. when you do, untap all other creatures you control and after this phase, there is an additional combat phase\.?$/, (m, fx) => { fx.watch.push(W('allyAttacks', 'selfAttacks', [E('celebrant')])); return 'may exert as it attacks: untap your other creatures, an extra combat'; }]);
// 11. Mesmeric Orb
READ.push([/^whenever a permanent becomes untapped, that permanent's controller mills a card\.?$/, (m, fx) => { fx.watch.push(W('untapped50', 'any', [E('millThat', { n: 1 })])); return 'a permanent that untaps: its controller mills a card'; }]);
// 12. Deflecting Palm
READ.push([/^the next time a source of your choice would deal damage to you this turn, prevent that damage\. if damage is prevented this way, ~ deals that much damage to that source's controller\.?$/, (m, fx) => { fx.spell.push(E('palm')); return 'prevents the next damage from a source and deals it back'; }]);
// 13. Invasion of Ikoria
READ.push([/^when ~ enters, search your library and\/or graveyard for a non-human creature card with mana value x or less and put it onto the battlefield\. if you search your library this way, shuffle\.?$/, (m, fx) => { (fx.etb50 ||= []).push(E('ikoria')); return 'puts a non-Human creature card with mana value X or less onto the battlefield'; }]);
// 14. No Mercy
READ.push([/^whenever a creature deals damage to you, destroy it\.?$/, (m, fx) => { fx.watch.push(W('playerDamaged50', 'creatureHitsMe', [E('destroyThat')])); return 'a creature that deals damage to you is destroyed'; }]);
// 16. Treasure Nabber
READ.push([/^whenever an opponent taps an artifact for mana, gain control of that artifact until the end of your next turn\.?$/, (m, fx) => { fx.watch.push(W('manaTap50', 'oppArtifactMana', [E('nabber')])); return 'gains control of an artifact an opponent taps for mana'; }]);
// 17. Dark Depths
READ.push([/^~ enters with ten ice counters on it\.?$/, (m, fx) => { S(fx, 'entersIce', 10); return 'enters with ten ice counters'; }]);
READ.push([/^\{3\}: remove an ice counter from ~\.?$/, (m, fx) => { fx.abilities.push({ cost: '{3}', tap: false, effects: [E('removeIce')], text: m[0], costs: { mana: '{3}', tap: false }, minRules: 50 }); return '{3}: remove an ice counter'; }]);
READ.push([/^when ~ has no ice counters on it, sacrifice it\. if you do, create marit lage, a legendary 20\/20 black avatar creature token with flying and indestructible\.?$/, (m, fx) => { S(fx, 'depths'); return 'with no ice counters: Marit Lage'; }]);
// 18. Eerie Ultimatum
READ.push([/^return any number of permanent cards with different names from your graveyard to the battlefield\.?$/, (m, fx) => { fx.spell.push(E('eerie')); return 'returns permanent cards with different names'; }]);
// 19. Desynchronization
READ.push([/^return each nonland permanent that's not historic to its owner's hand\.?$/, (m, fx) => { fx.spell.push(E('desync')); return "returns each nonland permanent that isn't historic"; }]);
// 20. Goblin Welder
READ.push([/^\{t\}: choose target artifact a player controls and target artifact card in that player's graveyard\. if both targets are still legal as this ability resolves, that player simultaneously sacrifices the artifact and returns the artifact card to the battlefield\.?$/, (m, fx) => { fx.abilities.push({ cost: '', tap: true, effects: [E('welder', { tg: 'artifact' })], text: m[0], costs: { mana: '', tap: true }, minRules: 50 }); return '{T}: swaps an artifact with an artifact card in its controller\'s graveyard'; }]);
// 21. Void Winnower
READ.push([/^your opponents can't cast spells with even mana values\.?$/, (m, fx) => { S(fx, 'evenCast'); return "opponents can't cast spells with even mana values"; }]);
READ.push([/^your opponents can't block with creatures with even mana values\.?$/, (m, fx) => { S(fx, 'evenBlock'); return "opponents can't block with creatures with even mana values"; }]);
// 22. Ardenn
READ.push([/^at the beginning of combat on your turn, you may attach any number of auras and equipment you control to target permanent or player\.?$/, (m, fx) => { fx.watch.push(W('begCombat', 'myCombat', [E('ardenn', { tg: 'ownCreature' })])); return 'moves your Equipment and Auras onto a creature'; }]);
// 23. Open the Way
READ.push([/^x can't be greater than the number of players in the game\.?$/, (m, fx) => { S(fx, 'xMaxPlayers'); return 'X is at most the number of players'; }]);
READ.push([/^reveal cards from the top of your library until you reveal x land cards\. put those land cards onto the battlefield tapped and the rest on the bottom of your library in a random order\.?$/, (m, fx) => { fx.spell.push(E('openWay')); return 'puts X lands from the library onto the battlefield'; }]);
// 24. Scheming Symmetry
READ.push([/^choose two target players\. each of them searches their library for a card, then shuffles and puts that card on top\.?$/, (m, fx) => { fx.spell.push(E('symmetry')); return 'two players each put a card from their library on top'; }]);
// 25. Wedding Ring
READ.push([/^when ~ enters, if it was cast, target opponent creates a token that's a copy of it\.?$/, (m, fx) => { (fx.etb50 ||= []).push(E('ringCopy')); return 'an opponent gets a copy'; }]);
READ.push([/^whenever an opponent who controls an artifact named ~ draws a card during their turn, you draw a card\.?$/, (m, fx) => { fx.watch.push(W('draw', 'ringDraw', [E('drawYou')])); return 'you draw when they draw on their turn'; }]);
READ.push([/^whenever an opponent who controls an artifact named ~ gains life during their turn, you gain that much life\.?$/, (m, fx) => { fx.watch.push(W('gainLife', 'ringLife', [E('gainThat')])); return 'you gain the life they gain on their turn'; }]);
// 26. Breena
READ.push([/^whenever a player attacks one of your opponents, if that opponent has more life than another of your opponents, that attacking player draws a card and you put two \+1\/\+1 counters on a creature you control\.?$/, (m, fx) => { fx.watch.push(W('youAttack', 'breena', [E('breena')])); return 'attackers of the leader draw; you get counters'; }]);
// 27. Passionate Archaeologist
READ.push([/^commander creatures you own have "whenever you cast a spell from exile, (?:this creature|~) deals damage equal to that spell's mana value to target opponent\."$/, (m, fx) => { fx.watch.push(W('anyCast', 'castFromExileCmdr', [E('archaeologist')])); return 'casting from exile: your commander deals damage'; }]);
// 28. Tree of Perdition / 111. Tree of Redemption
READ.push([/^\{t\}: exchange target opponent's life total with ~'s toughness\.?$/, (m, fx) => { fx.abilities.push({ cost: '', tap: true, effects: [E('lifeSwap', { opp: true })], text: m[0], costs: { mana: '', tap: true }, minRules: 50 }); return "{T}: exchange an opponent's life total with its toughness"; }]);
READ.push([/^\{t\}: exchange your life total with ~'s toughness\.?$/, (m, fx) => { fx.abilities.push({ cost: '', tap: true, effects: [E('lifeSwap', { opp: false })], text: m[0], costs: { mana: '', tap: true }, minRules: 50 }); return '{T}: exchange your life total with its toughness'; }]);
// 29. Phyrexian Obliterator
READ.push([/^whenever a source deals damage to ~, that source's controller sacrifices that many permanents of their choice\.?$/, (m, fx) => { fx.watch.push(W('damaged', 'damagedSelf', [E('obliterator')])); return 'whoever damages it sacrifices that many permanents'; }]);
// 30. Hellkite Courser
READ.push([/^when ~ enters, you may put a commander you own from the command zone onto the battlefield\. it gains haste\. return it to the command zone at the beginning of the next end step\.?$/, (m, fx) => { (fx.etb50 ||= []).push(E('courser')); return 'puts your commander onto the battlefield until the end step'; }]);

/** @param {string} line @param {any} fx @returns {boolean} the line was read here */
export function read50(line, fx) {
  for (const [re, f] of READ) {
    const m = line.match(re);
    if (!m) continue;
    const text = f(m, fx);
    if (text === false) continue;
    (fx.c50 ||= []).push(text);
    // (the line as read here: older games still report it as text that does nothing, zones.js entered)
    (fx.read50Lines ||= []).push(line);
    return true;
  }
  return false;
}

// ---------- watchers: whether this event triggers the ability (m50), with what the ability needs to know
/** @type {Record<string, (g: Game, w: any, s: any, q: any, info: any) => any>} */
const MATCH = {
  any: () => true,
  myCombat: (g, w, s, q, info) => info.p === q.idx,
  myCombatCounters: (g, w, s, q, info) => info.p === q.idx && anyCounters(s),
  selfAttacks: (g, w, s, q, info) => info.o === s,
  ozoLeave: (g, w, s, q, info) => info.o !== s && info.o.fx.type.creature && info.ctl === q.idx && anyCounters(info.o) ? { ...info, counters50: info.o.counters || 0, named50: { ...(info.o.named || {}) } } : false,
  // (Curse of Opulence: an attack on the enchanted player, once for each attacking player)
  curseAttacked: (g, w, s, q, info) => s.attachedPlayer50 != null && (info.os || []).some((/** @type {any} */ o) => o.attacking === s.attachedPlayer50 || o.attackTarget === s.attachedPlayer50),
  trawler: (g, w, s, q, info) => info.to === 'graveyard' && info.o.fx.type.artifact && info.ctl === q.idx && (info.o === s || info.o !== s) ? { ...info, mv50: mv(info.o) } : false,
  kodama: (g, w, s, q, info) => info.p === q.idx && info.o !== s && info.o.fx.type.permanent && !info.o.kodama50,
  creatureHitsMe: (g, w, s, q, info) => info.target === q.idx && info.o?.fx.type.creature && info.o.zone === 'battlefield',
  oppArtifactMana: (g, w, s, q, info) => info.p !== q.idx && g.opponents(q).some(x => x.idx === info.p) && info.o.fx.type.artifact,
  ringDraw: (g, w, s, q, info) => info.p !== q.idx && g.active === info.p && g.opponents(q).some(x => x.idx === info.p) && g.players[info.p].battlefield.some((/** @type {any} */ o) => o.card.name === s.card.name && o.fx.type.artifact),
  ringLife: (g, w, s, q, info) => info.p !== q.idx && g.active === info.p && g.opponents(q).some(x => x.idx === info.p) && g.players[info.p].battlefield.some((/** @type {any} */ o) => o.card.name === s.card.name && o.fx.type.artifact),
  breena: (g, w, s, q, info) => {
    const opps = g.opponents(q);
    const hit = [...new Set((info.os || []).map((/** @type {any} */ o) => o.attacking).filter((/** @type {any} */ t) => t != null && opps.some(x => x.idx === t)))];
    const leaders = hit.filter(t => opps.some(x => x.idx !== t && x.life < g.players[t].life));
    return leaders.length ? { ...info, n50: leaders.length } : false;
  },
  castFromExileCmdr: (g, w, s, q, info) => info.p === q.idx && info.from === 'exile' && q.battlefield.some((/** @type {any} */ o) => o.isCommander && o.owner === q.idx && o.fx.type.creature),
  damagedSelf: (g, w, s, q, info) => info.o === s && info.src50 && info.n > 0,
};
/** @param {Game} g */
export function match50(g, w, s, q, info) {
  if (!on50(g)) return false;
  const f = MATCH[w.m50];
  return f ? f(g, w, s, q, info) : false;
}

// ---------- targets of c50 effects (resolve.js legalTargets, the AI's chooseTarget)
/** @param {Game} g @param {any} p @param {any} e */
export function targets50(g, p, e) {
  const all = g.players.flatMap(q => q.battlefield);
  if (e.tg === 'ownCreature') return { objs: p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && g.canTarget(p, o)) };
  if (e.tg === 'artifact') return { objs: all.filter(o => o.fx.type.artifact && g.canTarget(p, o)) };
  if (e.tg === 'opp') return { players: g.opponents(p).map(q => q.idx) };
  if (e.tg === 'noncreature') return { objs: all.filter(o => !o.fx.type.creature && g.canTarget(p, o)) };
  if (e.tg === 'nonlandOpp') return { objs: all.filter(o => !o.fx.type.land && g.canTarget(p, o)) };
  return {};
}
/** @param {Game} g @param {any} p @param {any} e @param {any} src */
export function aiTarget50(g, p, e, src) {
  const t = targets50(g, p, e);
  if (e.tg === 'ownCreature') { const o = best(g, p, (t.objs || []).filter((/** @type {any} */ x) => x !== src || e.id !== 'ardenn')); return o ? { obj: o } : null; }
  if (e.tg === 'artifact') {
    // Goblin Welder: a worse artifact of ours for a better artifact card in our graveyard
    const better = p.graveyard.filter((/** @type {any} */ c) => c.fx.type.artifact);
    const mine = (t.objs || []).filter((/** @type {any} */ o) => o.controller === p.idx && o !== src);
    const pairs = mine.map((/** @type {any} */ o) => ({ o, gain: Math.max(0, ...better.map((/** @type {any} */ c) => p.agent.value(g, c))) - p.agent.value(g, o) })).sort((a, b) => b.gain - a.gain);
    return pairs[0]?.gain > 1 ? { obj: pairs[0].o } : null;
  }
  if (e.tg === 'opp') { const q = g.opponents(p).sort((a, b) => a.life - b.life)[0]; return q ? { player: q.idx } : null; }
  if (e.tg === 'noncreature') { const o = best(g, p, (t.objs || []).filter((/** @type {any} */ x) => !x.fx.type.land)); return o ? { obj: o } : null; }
  if (e.tg === 'nonlandOpp') { const o = best(g, p, (t.objs || []).filter((/** @type {any} */ x) => x.controller !== p.idx)); return o ? { obj: o } : null; }
  return null;
}

// ---------- effects
/** @type {Record<string, (g: Game, p: any, src: any, e: any, ctx: any, tgt: any, X: (n: any) => number) => Promise<void> | void>} */
const RUN = {
  async ozoStore(g, p, src, e, ctx) {
    const t = ctx.trig || {};
    if (src.zone !== 'battlefield') return;
    src.counters = (src.counters || 0) + (t.counters50 || 0);
    for (const [k, v] of Object.entries(t.named50 || {})) if (Number(v) > 0) (src.named ||= {})[k] = (src.named[k] || 0) + Number(v);
    g.log(`${g.cn(src)} gets the counters of ${g.cn(t.o)}`, { kind: 'minor' });
  },
  async ozoMove(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (!o || o.zone !== 'battlefield' || !anyCounters(src)) return;
    if (!(await mayDo(g, p, `${g.cn(src)}: move all its counters onto ${g.cn(o)}?`, true))) return;
    moveCounters(src, o);
    g.log(`${g.pn(p)} moves the counters from ${g.cn(src)} onto ${g.cn(o)}`, { kind: 'minor', rule: '122.5' });
  },
  async opulence(g, p, src, e, ctx) {
    const t = ctx.trig || {};
    const attackers = [...new Set((t.os || []).filter((/** @type {any} */ o) => o.attacking === src.attachedPlayer50).map((/** @type {any} */ o) => o.controller))];
    for (const i of [...new Set([...(attackers.length ? attackers : [t.p]), p.idx])]) { const q = g.players[i]; if (q && !q.lost) { g.createArtifactToken(q, 'gold', src); g.log(`${g.pn(q)} creates a Gold token (${g.cn(src)})`, { kind: 'minor' }); } }
  },
  async trawler(g, p, src, e, ctx) {
    const lim = ctx.trig?.mv50 ?? 0;
    const pool = p.graveyard.filter((/** @type {any} */ c) => c.fx.type.artifact && mv(c) < lim && c !== ctx.trig?.o);
    if (!pool.length) return;
    const [c] = p.agent.human ? await g.pickCards(p, pool, 1, `${g.cn(src)}: return an artifact card with lesser mana value to your hand`) : [best(g, p, pool)];
    const pick = c || best(g, p, pool);
    g.move(pick, 'hand'); g.log(`${g.pn(p)} returns ${g.cn(pick)} to their hand (${g.cn(src)})`, { kind: 'minor' });
  },
  async promise(g, p, src) {
    for (const q of g.alive()) {
      const cs = q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature);
      if (!cs.length) continue;
      let keep = cs.length === 1 ? cs[0] : q.agent.human ? (await g.pickCards(q, cs, 1, `${g.cn(src)}: choose the creature to keep (it gets a vow counter)`))[0] : null;
      keep ||= best(g, q, cs);
      (keep.named ||= {}).vow = (keep.named.vow || 0) + 1;
      keep.vow50 = p.idx;
      for (const o of cs) if (o !== keep) g.sacrifice(q, o);
      g.log(`${g.pn(q)} keeps ${g.cn(keep)} with a vow counter`, { kind: 'minor' });
    }
  },
  async agadeem(g, p, src, e, ctx, tgt, X) {
    const x = X('X');
    const byMv = new Map();
    for (const c of p.graveyard.filter((/** @type {any} */ c) => c.fx.type.creature && mv(c) <= x)) { const k = mv(c); const cur = byMv.get(k); if (!cur || p.agent.value(g, c) > p.agent.value(g, cur)) byMv.set(k, c); }
    let picks = [...byMv.values()];
    if (p.agent.human && picks.length) {
      const all = p.graveyard.filter((/** @type {any} */ c) => c.fx.type.creature && mv(c) <= x);
      const chosen = await g.pickCards(p, all, 99, `${g.cn(src)}: choose creature cards with different mana values`);
      if (chosen.length) { const seen = new Set(); picks = chosen.filter((/** @type {any} */ c) => !seen.has(mv(c)) && seen.add(mv(c))); }
    }
    for (const c of picks) { g.move(c, 'battlefield'); g.trigger(c, 'etb'); }
    if (picks.length) g.log(`${g.pn(p)} returns ${picks.map((/** @type {any} */ c) => g.cn(c)).join(', ')} to the battlefield`, { kind: 'minor' });
  },
  async kodama(g, p, src, e, ctx) {
    const lim = mv(ctx.trig?.o);
    const pool = p.hand.filter((/** @type {any} */ c) => c.fx.type.permanent && mv(c) <= lim);
    if (!pool.length) return;
    const pick = p.agent.human ? (await g.pickCards(p, pool, 1, `${g.cn(src)}: you may put a permanent card with mana value ${lim} or less onto the battlefield`))[0] : best(g, p, pool.filter((/** @type {any} */ c) => !c.fx.type.land || p.landsPlayed >= 1));
    if (!pick) return;
    pick.kodama50 = true;
    g.move(pick, 'battlefield'); g.trigger(pick, 'etb');
    g.log(`${g.pn(p)} puts ${g.cn(pick)} onto the battlefield (${g.cn(src)})`, { kind: 'minor' });
  },
  async celebrant(g, p, src) {
    if (src.exertTurn50 === g.turn || src.zone !== 'battlefield') return;
    const others = p.battlefield.filter((/** @type {any} */ o) => o !== src && o.fx.type.creature);
    if (!(await mayDo(g, p, `${g.cn(src)}: exert it? (your other creatures untap and there is an additional combat phase)`, others.some((/** @type {any} */ o) => o.tapped && g.power(o) > 0)))) return;
    src.exertTurn50 = g.turn; src.exerted = true;
    for (const o of others) g.untapObj(o);
    g.log(`${g.pn(p)} exerts ${g.cn(src)}: other creatures untap`, { kind: 'minor', rule: '701.43a' });
    await g.doEffect(p, src, { k: 'extraCombat', untap: false }, {}, 0);
  },
  async millThat(g, p, src, e, ctx) { const q = g.players[ctx.trig?.o?.controller ?? ctx.trig?.p]; if (q && !q.lost) mill(g, q, e.n || 1); },
  async palm(g, p, src) {
    // the source: the most dangerous creature an opponent controls (a person picks)
    const pool = g.opponents(p).flatMap(q => q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature || o.fx.type.planeswalker));
    if (!pool.length) return;
    const pick = p.agent.human ? (await g.pickCards(p, pool, 1, `${g.cn(src)}: choose a source`))[0] : [...pool].sort((a, b) => (b.attacking != null ? 100 : 0) + g.power(b) - (a.attacking != null ? 100 : 0) - g.power(a))[0];
    if (!pick) return;
    (p.shield50 ||= []).push({ src: pick.iid, turn: g.turn, back: src.iid, card: src.card.name, kind: 'palm' });
    g.log(`${g.pn(p)} chooses ${g.cn(pick)}: the next damage it would deal them this turn is prevented and dealt back`, { kind: 'minor', rule: '615.1' });
  },
  async ikoria(g, p, src) {
    const x = src.castX || 0;
    const ok = (/** @type {any} */ c) => c.fx.type.creature && !c.fx.subtypes.includes('human') && mv(c) <= x;
    const pool = [...p.library.filter(ok), ...p.graveyard.filter(ok)];
    const pick = p.agent.human && pool.length ? (await g.pickCards(p, pool, 1, `${g.cn(src)}: a non-Human creature card with mana value ${x} or less`))[0] || best(g, p, pool) : best(g, p, pool);
    if (pick) { const fromLib = pick.zone === 'library'; g.move(pick, 'battlefield'); g.trigger(pick, 'etb'); g.log(`${g.pn(p)} puts ${g.cn(pick)} onto the battlefield (${g.cn(src)})`, { kind: 'minor' }); if (fromLib) shuffleLib(g, p); }
    else shuffleLib(g, p);
  },
  async destroyThat(g, p, src, e, ctx) { const o = ctx.trig?.o; if (o?.zone === 'battlefield') { g.destroy(o); g.log(`${g.cn(src)} destroys ${g.cn(o)}`, { kind: 'removal' }); } },
  async nabber(g, p, src, e, ctx) {
    const o = ctx.trig?.o;
    if (!o || o.zone !== 'battlefield') return;
    // (until the end of your next turn: kept until the cleanup of p's next turn, end50)
    const next = g.turn + (g.active === p.idx ? g.alive().length : 0);
    gain(g, p, o, 'n50', { src: src.iid });
    (g.end50 ||= []).push({ id: 'unNab', o: o.iid, p: p.idx, after: next });
  },
  async removeIce(g, p, src) { if ((src.named?.ice || 0) > 0) { src.named.ice--; g.log(`${g.cn(src)}: ${src.named.ice} ice counter${src.named.ice === 1 ? '' : 's'} left`, { kind: 'minor' }); } },
  async eerie(g, p, src) {
    const pool = p.graveyard.filter((/** @type {any} */ c) => c.fx.type.permanent);
    const byName = new Map();
    for (const c of pool) { const cur = byName.get(c.card.name); if (!cur || p.agent.value(g, c) > p.agent.value(g, cur)) byName.set(c.card.name, c); }
    let picks = [...byName.values()];
    if (p.agent.human && picks.length) { const chosen = await g.pickCards(p, pool, 99, `${g.cn(src)}: choose permanent cards with different names`); if (chosen.length) { const seen = new Set(); picks = chosen.filter((/** @type {any} */ c) => !seen.has(c.card.name) && seen.add(c.card.name)); } }
    for (const c of picks) g.move(c, 'battlefield');
    for (const c of picks) g.trigger(c, 'etb');
    if (picks.length) g.log(`${g.pn(p)} returns ${picks.length} permanent card${picks.length === 1 ? '' : 's'} to the battlefield (${g.cn(src)})`, { kind: 'minor' });
  },
  async desync(g, p, src) {
    const hist = (/** @type {any} */ o) => o.fx.type.artifact || o.fx.type.legendary || o.fx.subtypes.includes('saga');
    const out = g.players.flatMap(q => q.battlefield.filter((/** @type {any} */ o) => !o.fx.type.land && !hist(o)));
    for (const o of out) g.move(o, 'hand');
    g.log(`${g.cn(src)} returns ${out.length} nonland permanent${out.length === 1 ? '' : 's'} to their owners' hands`, { kind: 'removal' });
  },
  async welder(g, p, src, e, ctx, tgt) {
    const a = tgt?.obj;
    if (!a || a.zone !== 'battlefield' || !a.fx.type.artifact) return;
    const q = g.players[a.controller];
    const pool = q.graveyard.filter((/** @type {any} */ c) => c.fx.type.artifact);
    if (!pool.length) return;
    const pick = q === p ? best(g, p, pool) : worst(g, p, pool);
    const card = p.agent.human ? (await g.pickCards(p, pool, 1, `${g.cn(src)}: the artifact card to return`))[0] || pick : pick;
    g.sacrifice(q, a);
    g.move(card, 'battlefield'); if (card.controller !== q.idx) { /* returned under its owner's control */ }
    g.trigger(card, 'etb');
    g.log(`${g.cn(src)}: ${g.cn(a)} for ${g.cn(card)}`, { kind: 'minor' });
  },
  async ardenn(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (!o || o.zone !== 'battlefield' || !o.fx.type.creature) return;
    const auraOk = (/** @type {any} */ a) => a.fx.type.aura && /^enchant creature\b/i.test(a.card.text || '') && !a.fx.controlAura && !(a.fx.attachBuff && a.fx.attachBuff.p < 0);
    const gear = p.battlefield.filter((/** @type {any} */ a) => (a.fx.type.equipment || auraOk(a)) && a.attachedTo && a.attachedTo !== o && a.attachedTo.controller === p.idx && !g.protectedFrom(o, a));
    const free = p.battlefield.filter((/** @type {any} */ a) => a.fx.type.equipment && !a.attachedTo && !g.protectedFrom(o, a));
    const move = [...free, ...gear.filter((/** @type {any} */ a) => g.power(a.attachedTo) < g.power(o) || a.attachedTo.tapped)];
    if (!move.length) return;
    for (const a of move) a.attachedTo = o;
    g.log(`${g.pn(p)} attaches ${move.map((/** @type {any} */ a) => g.cn(a)).join(', ')} to ${g.cn(o)} (${g.cn(src)})`, { kind: 'minor' });
  },
  async openWay(g, p, src, e, ctx, tgt, X) {
    const x = Math.min(X('X'), g.alive().length);
    const lands = [], rest = [];
    while (lands.length < x && p.library.length) { const o = p.library[p.library.length - 1]; g.move(o, 'exile'); (o.fx.type.land ? lands : rest).push(o); }
    for (const o of lands) g.move(o, 'battlefield', { tapped: true });
    toBottom(g, p, rest);
    g.log(`${g.pn(p)} puts ${lands.length} land${lands.length === 1 ? '' : 's'} onto the battlefield tapped (${g.cn(src)})`, { kind: 'minor' });
  },
  async symmetry(g, p, src) {
    const opp = g.opponents(p).sort((a, b) => a.library.length - b.library.length || a.idx - b.idx)[0];
    for (const q of [p, opp].filter(Boolean)) await tutorTop(g, q, src);
  },
  async ringCopy(g, p, src) {
    if (!src.wasCast) return;
    const q = await askPlayer(g, p, g.opponents(p), `${g.cn(src)}: the opponent who gets a copy`, x => -x.hand.length);
    if (q) { g.createCopy(q, src, false); g.log(`${g.pn(q)} creates a copy of ${g.cn(src)}`, { kind: 'minor' }); }
  },
  async drawYou(g, p, src) { g.draw(p, 1); },
  async gainThat(g, p, src, e, ctx) {
    const n = ctx.trig?.n || 0;
    const got = g.lifeGain(p, n);
    if (got > 0) { p.life += got; g.emit('life', { p: p.idx, d: got }); g.log(`${g.pn(p)} gains ${got} life (${g.cn(src)})`, { kind: 'minor' }); }
  },
  async breena(g, p, src, e, ctx) {
    const att = g.players[ctx.trig?.p];
    for (let k = 0; k < (ctx.trig?.n50 || 1); k++) {
      if (att && !att.lost) g.draw(att, 1);
      const c = best(g, p, p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature));
      if (c) { c.counters = (c.counters || 0) + g.moreCounters(c, 2, '+1/+1', 'effect', p.idx); g.fire('counterPut', { o: c, p: c.controller, by: p.idx, n: 2 }); }
    }
  },
  async archaeologist(g, p, src, e, ctx) {
    const n = mv(ctx.trig?.o);
    const cmdr = p.battlefield.find((/** @type {any} */ o) => o.isCommander && o.owner === p.idx && o.fx.type.creature);
    const q = g.opponents(p).sort((a, b) => a.life - b.life)[0];
    if (n > 0 && q && cmdr) { g.damagePlayer(q, n, cmdr, false); g.log(`${g.cn(cmdr)} deals ${n} damage to ${g.pn(q)}`, { kind: 'damage' }); }
  },
  async lifeSwap(g, p, src, e) {
    if (src.zone !== 'battlefield') return;
    const q = e.opp ? g.opponents(p).sort((a, b) => b.life - a.life)[0] : p;
    if (!q) return;
    if (q.lifeLock || everybody50(g)) { g.log(`${g.pn(q)}'s life total can't change: no exchange`, { kind: 'minor', rule: '701.12a' }); return; }
    const tough = g.toughness(src), life = q.life;
    const d = tough - life;
    q.life = tough; g.emit('life', { p: q.idx, d });
    // (its toughness now: the exchange sets it, layer 7b, with a timestamp; power stays)
    const cur = g.setLayer(src);
    src.set50 = { p: cur ? cur.p : g.basePower(src.card), t: life, ts: ++g.tsN };
    g.log(`${g.cn(src)}: ${g.pn(q)}'s life total becomes ${tough}, its toughness ${life}`, { kind: 'minor', rule: '701.12a' });
  },
  async obliterator(g, p, src, e, ctx) {
    const s = ctx.trig?.src50, n = ctx.trig?.n || 0;
    const q = s && g.players[s.controller];
    if (!q || q.lost) return;
    let k = 0;
    for (; k < n && q.battlefield.length; k++) { const o = worst(g, q, q.battlefield); g.sacrifice(q, o); }
    g.log(`${g.pn(q)} sacrifices ${k} permanent${k === 1 ? '' : 's'} (${g.cn(src)})`, { kind: 'removal' });
  },
  async courser(g, p, src) {
    const c = p.command.find((/** @type {any} */ o) => o.isCommander && o.owner === p.idx && o.fx.type.permanent);
    if (!c || !(await mayDo(g, p, `${g.cn(src)}: put ${g.cn(c)} onto the battlefield until the next end step?`, true))) return;
    g.move(c, 'battlefield');
    c.sick = false; (c.tempKw ||= new Set()).add('haste'); c.hasteTurn50 = g.turn;
    g.trigger(c, 'etb');
    (g.end50 ||= []).push({ id: 'toCommand', o: c.iid, ts: c.ts });
    g.log(`${g.pn(p)} puts ${g.cn(c)} onto the battlefield; it gains haste`, { kind: 'minor' });
  },
};
// Search the library for the best card (the player's own choice), shuffle, put it on top
/** @param {Game} g @param {any} q */
async function tutorTop(g, q, src) {
  if (!q.library.length) return;
  const pick = q.agent.human ? (await g.pickCards(q, [...q.library], 1, `${g.cn(src)}: search your library for a card to put on top`))[0] : best(g, q, q.library.filter((/** @type {any} */ c) => !c.fx.type.land)) || best(g, q, q.library);
  shuffleLib(g, q);
  if (pick) { q.library.splice(q.library.indexOf(pick), 1); q.library.push(pick); g.log(`${g.pn(q)} searches their library and puts a card on top`, { kind: 'minor', rule: '701.23a' }); }
}
/** @param {Game} g @param {any} q */
function shuffleLib(g, q) {
  const L = q.library;
  for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(g.rand() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
}
/** @param {Game} g */
export async function run50(g, p, src, e, ctx, tgt, X) {
  if (!on50(g)) return;
  const f = RUN[e.id];
  if (f) await f(g, p, src, e, ctx || {}, tgt, X);
}
// What the AI thinks an effect is worth (ai.js effectValue)
/** @param {Game} g @param {any} p @param {any} src @param {any} e */
export function value50(g, p, src, e) {
  if (!on50(g)) return 0;
  const opp = g.opponents(p);
  const theirs = (/** @type {(o: any) => boolean} */ f) => opp.reduce((s, q) => s + q.battlefield.filter(f).length, 0);
  switch (e.id) {
    case 'desync': { const hist = (/** @type {any} */ o) => o.fx.type.artifact || o.fx.type.legendary; return theirs(o => !o.fx.type.land && !hist(o)) - p.battlefield.filter((/** @type {any} */ o) => !o.fx.type.land && !hist(o)).length; }
    case 'promise': return opp.reduce((s, q) => s + Math.max(0, q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature).length - 1), 0) - Math.max(0, p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature).length - 1);
    case 'eerie': return new Set(p.graveyard.filter((/** @type {any} */ c) => c.fx.type.permanent).map((/** @type {any} */ c) => c.card.name)).size * 1.5;
    case 'agadeem': return Math.min(4, p.graveyard.filter((/** @type {any} */ c) => c.fx.type.creature).length) * 1.5;
    case 'openWay': return 3;
    case 'symmetry': return 1;
    case 'palm': return opp.some(q => q.battlefield.some((/** @type {any} */ o) => o.attacking === p.idx)) ? 4 : 0.5;
    case 'lifeSwap': return src.zone === 'battlefield' ? (e.opp ? Math.max(0, Math.max(...opp.map(q => q.life)) - g.toughness(src)) / 3 : (g.toughness(src) - p.life) / 3) : 0;
    case 'welder': return 2;
    case 'removeIce': return 1;
    default: return 1;
  }
}

// ---------- Auras that enchant a player (303.4d)
/** @param {Game} g @param {any} o */
export const enchantsPlayer50 = (g, o) => on50(g) && (!!o.fx.s50?.enchantPlayer || (g.rules >= 75 && !!who75(o)));
/** (rules 75) "Enchant player" or "Enchant opponent" as printed: before, only four such Auras could be cast at all @param {any} o @returns {'player' | 'opponent' | null} */
export const who75 = o => (o.fx.type.aura ? /** @type {any} */ (/^enchant (player|opponent)\b/im.exec(o.card.fullText || o.card.text || '')?.[1].toLowerCase()) || null : null);
/** is it meant for an enemy? @param {any} o */
const foe75 = o => o.fx.s50?.enchantPlayer === 'opp' || who75(o) === 'opponent' || /\bcurse\b/i.test(o.card.typeLine || '') || /enchanted player (?:can't|loses|mills|sacrifices|discards)|damage to enchanted player/i.test(o.card.text || '');
/** @param {Game} g @param {any} o */
export const onPlayer50 = (g, o) => { const a = o.attachedPlayer50 ?? (g.rules >= 75 ? o.enchantsPlayer : null); return on50(g) && a != null && !g.players[a]?.lost; };
/** (rules 75) such an Aura that arrives without being cast: an enemy for a Curse, its controller otherwise @param {Game} g @param {any} o */
export function arrives75(g, o) {
  if (!enchantsPlayer50(g, o) || o.attachedPlayer50 != null) return; const p = g.players[o.controller], q = foe75(o) ? [...g.opponents(p)].filter(x => !x.lost).sort((a, b) => b.life - a.life || a.idx - b.idx)[0] : p;
  if (q) { o.attachedPlayer50 = q.idx; o.enchantsPlayer = q.idx; }
}
// The player it enchants: an opponent for a Curse (the one with most life), its caster otherwise (a person picks)
/** @param {Game} g @param {any} p @param {any} o */
export async function attachPlayer50(g, p, o) {
  const opp = g.rules >= 75 ? foe75(o) : o.fx.s50.enchantPlayer === 'opp';
  const pool = g.rules >= 75 && who75(o) === 'player' && p.agent.human ? g.alive() : opp ? g.opponents(p) : g.alive();
  const q = await askPlayer(g, p, pool, `${g.cn(o)}: the player it enchants`, x => opp ? x.life + x.battlefield.length : (x === p ? 100 : 0));
  if (q) { o.attachedPlayer50 = q.idx; if (g.rules >= 75) { o.enchantsPlayer = q.idx; g._st67 = null; } g.log(`${g.cn(o)} enchants ${g.pn(q)}`, { kind: 'minor', rule: '303.4d' }); }
}
// What the AI thinks such an Aura is worth
/** @param {Game} g @param {any} p @param {any} o */
export function playerAuraValue50(g, p, o) { return o.fx.s50?.enchantPlayer === 'opp' ? 2 : 3; }

// ---------- statics, asked by the engine
// Power and toughness (Game.bonus): Coat of Arms
/** @param {Game} g @param {any} o */
export function pt50(g, o) {
  if (!on50(g) || !o.fx.type.creature) return null;
  // (rules 60, S5-2) Blackblade Reforged: "+1/+1 for each land you control" (cards51.js attachPT60)
  const a60 = g.rules >= 60 ? attachPT60(g, o) : null;
  { const F = flags50(g); if (!F.has('coat') && !F.has('legendAnthem') && !F.has('equipPower')) return a60; }
  let p = a60?.p || 0, t = a60?.t || 0;
  const all = g.players.flatMap(q => q.battlefield);
  const coats = all.filter(s => s.fx.s50?.coat).length;
  if (coats) {
    const ch = (/** @type {any} */ x) => x.fx.kw.has('changeling');
    const n = all.filter(x => x !== o && x.fx.type.creature && ((ch(o) && (ch(x) || x.fx.subtypes.length > 0)) || (ch(x) && o.fx.subtypes.length > 0) || x.fx.subtypes.some((/** @type {string} */ s) => o.fx.subtypes.includes(s)))).length;
    p += n * coats; t += n * coats;
  }
  // Jodah, the Unifier
  { const j = legendAnthem50(g, o); p += j; t += j; }
  // Bruenor Battlehammer: +2/+0 for each Equipment attached to a creature you control
  const ctl = g.players[o.controller];
  const br = ctl ? ctl.battlefield.filter((/** @type {any} */ s) => s.fx.s50?.equipPower).reduce((a, s) => a + s.fx.s50.equipPower, 0) : 0;
  if (br) p += br * g.attachments(o).filter((/** @type {any} */ a) => a.fx.type.equipment).length;
  return p || t ? { p, t } : null;
}
// Casting (mana.js canCast): Void Winnower
/** @param {Game} g @param {any} p @param {any} o */
export function castBan50(g, p, o) {
  if (!on50(g)) return false;
  { const F = flags50(g); if (!F.has('evenCast') && !F.has('oppCastMax')) return hopeBan50(g, p, o); }
  if ((mv(o) % 2) === 0 && g.opponents(p).some(q => q.battlefield.some((/** @type {any} */ s) => s.fx.s50?.evenCast))) return true;
  return castBanMore50(g, p, o) || hopeBan50(g, p, o);
}
// Blocking (Game.canBlock): Void Winnower
/** @param {Game} g @param {any} b */
export function blockBan50(g, b) {
  if (!on50(g) || !flags50(g).has('evenBlock')) return false;
  const q = g.players[b.controller];
  if ((mv(b) % 2) === 0 && g.opponents(q).some(x => x.battlefield.some((/** @type {any} */ s) => s.fx.s50?.evenBlock))) return true;
  return false;
}
// Attacking a player (combat.js, attackplan.js): a vow counter (Promise of Loyalty)
/** @param {Game} g @param {any} o @param {number} target */
export function attackBan50(g, o, target) {
  return on50(g) && ((o.vow50 === target && (o.named?.vow || 0) > 0) || attackBanMore50(g, o, target));
}
// Damage to a player (resolve.js damagePlayer): Deflecting Palm. Returns the damage left.
/** @param {Game} g @param {any} q @param {number} n @param {any} src */
export function playerDamage50(g, q, n, src) {
  if (!on50(g) || n <= 0) return n;
  n = comeuppance50(g, q, n, src);
  if (n <= 0) return 0;
  const sh = (q.shield50 || []).find((/** @type {any} */ s) => s.kind === 'palm' && s.turn === g.turn && s.src === src?.iid);
  if (sh) {
    q.shield50 = q.shield50.filter((/** @type {any} */ s) => s !== sh);
    g.log(`${sh.card} prevents ${n} damage from ${g.cn(src)} to ${g.pn(q)}`, { kind: 'minor', rule: '615.1' });
    const ctl = g.players[src.controller];
    // (the damage is Deflecting Palm's: the card, wherever it is now)
    const palm = g.objects.get(sh.back);
    if (ctl && !ctl.lost && palm) g.damagePlayer(ctl, n, palm, false);
    return 0;
  }
  return n;
}
// State-based checks (triggers.sba): Dark Depths
/** @param {Game} g */
export function sba50(g) {
  if (!on50(g)) return;
  g.s50dirty = true;
  for (const q of g.alive()) for (const o of [...q.battlefield]) {
    triad50(g, o);
    unpair50(g, o);
    if (o.fx.type.planeswalker && o.fx.pw) {
      const extra = pwGrant50(g, o);
      if (extra.length && !o.gauntlet50) { o.fx = { ...o.fx, pw: [...o.fx.pw, ...extra.map(a => ({ ...a, g50: true }))] }; o.gauntlet50 = true; }
      else if (!extra.length && o.gauntlet50) { o.fx = { ...o.fx, pw: o.fx.pw.filter((/** @type {any} */ a) => !a.g50) }; o.gauntlet50 = false; }
    }
    if (o.fx.s50?.depths && o.ice50 && (o.named?.ice || 0) <= 0 && !o.lage50) {
      o.lage50 = true;
      g.sacrifice(q, o);
      const t = g.createToken(q, { k: 'token', p: 20, t: 20, desc: 'black avatar', kw: ['flying', 'indestructible'], name25: 'marit lage' }, o);
      t.card = { ...t.card, typeLine: 'Legendary Token Creature — Avatar', colors: ['B'], name: 'Marit Lage' };
      t.fx = { ...t.fx, type: { ...t.fx.type, legendary: true } };
      g.log(`${g.pn(q)} sacrifices ${g.cn(o)} and creates Marit Lage, a legendary 20/20 flying indestructible Avatar`, { kind: 'cast', p: q.idx });
    }
  }
}
// A permanent entering (zones.js entered): "enters with" counters (Dark Depths)
/** @param {Game} g @param {any} o */
export function entered50(g, o) {
  if (!on50(g) || !o.fx.s50?.entersIce || o.ice50) return;
  o.ice50 = true; (o.named ||= {}).ice = (o.named.ice || 0) + o.fx.s50.entersIce;
}
// The end of a turn (Game.endSteps, the cleanup): what lasts "until the end of your next turn", "return it at the
// beginning of the next end step"
/** @param {Game} g @param {any} p */
export function endStep50(g, p) {
  if (!on50(g) || !g.end50?.length) return;
  const keep = [];
  for (const d of g.end50.splice(0)) {
    const o = g.objects.get(d.o);
    if (d.id === 'toCommand') { if (o?.zone === 'battlefield' && o.ts === d.ts) { g.move(o, 'command'); g.log(`${g.cn(o)} returns to the command zone`, { kind: 'minor', rule: '603.7' }); } continue; }
    // Semester's End: back under its owner's control, with a +1/+1 or loyalty counter
    // Ghostway: back under their owner's control
    if (d.id === 'ghostway') {
      if (o?.zone === 'exile') { const owner = g.players[o.owner]; g.move(o, 'battlefield'); if (o.controller !== owner.idx) gain(g, owner, o, 'perm'); g.trigger(o, 'etb'); g.log(`${g.cn(o)} returns to the battlefield (Ghostway)`, { kind: 'minor' }); }
      continue;
    }
    if (d.id === 'semester') {
      if (o?.zone === 'exile') {
        const owner = g.players[o.owner];
        g.move(o, 'battlefield');
        if (o.controller !== owner.idx) gain(g, owner, o, 'perm');
        if (o.fx.type.creature) o.counters = (o.counters || 0) + g.moreCounters(o, 1, '+1/+1', 'effect', owner.idx);
        if (o.fx.type.planeswalker) o.loyalty = (o.loyalty || 0) + 1;
        g.trigger(o, 'etb');
        g.log(`${g.cn(o)} returns to the battlefield (Semester's End)`, { kind: 'minor' });
      }
      continue;
    }
    if (d.id === 'unNab') {
      if (g.turn < d.after || g.active !== d.p) { keep.push(d); continue; }
      if (o?.ctl47) { o.ctl47 = o.ctl47.filter((/** @type {any} */ c) => c.kind !== 'n50'); g.ctlApply47(o, 'Treasure Nabber'); }
      continue;
    }
    keep.push(d);
  }
  g.end50.push(...keep);
}

// ======================================================================================================================
// Part 2: cards 31 to 60 of the coverage list
// ======================================================================================================================
// 31. Sunbird's Invocation
READ.push([/^whenever you cast a spell from your hand, reveal the top x cards of your library, where x is that spell's mana value\. you may cast a spell with mana value x or less from among cards revealed this way without paying its mana cost\. put the rest on the bottom of your library in a random order\.?$/, (m, fx) => { fx.watch.push(W('anyCast', 'myCastFromHand', [E('sunbird')])); return 'casting from hand: reveal that many and cast one free'; }]);
// 32. Varragoth (boast)
READ.push([/^\{1\}\{b\}: target player searches their library for a card, then shuffles and puts that card on top\.?$/, (m, fx) => { fx.abilities.push({ cost: '{1}{B}', tap: false, effects: [E('tutorTopSelf')], text: m[0], costs: { mana: '{1}{B}', tap: false }, boast35: true, minRules: 50 }); return 'boast: a player puts a card from their library on top'; }]);
// 33. Multiversal Passage
READ.push([/^as ~ enters, choose a basic land type\. then you may pay 2 life\. if you don't, it enters tapped\.?$/, (m, fx) => { S(fx, 'passage'); return 'chooses a basic land type as it enters; pay 2 life or it enters tapped'; }]);
READ.push([/^~ is the chosen type\.?$/, (m, fx) => { S(fx, 'passageType'); return 'it is the chosen basic land type'; }]);
// 34. Bootleggers' Stash
READ.push([/^lands you control have "\{t\}: create a treasure token\."$/, (m, fx) => { S(fx, 'grantLands', { effects: [{ k: 'artifactToken', kind: 'treasure', n: 1 }], text: '{T}: Create a Treasure token.' }); return 'your lands have "{T}: Create a Treasure token"'; }]);
// 35. Mycosynth Lattice
READ.push([/^all permanents are artifacts in addition to their other types\.?$/, (m, fx) => { S(fx, 'latticeArtifact'); return 'all permanents are artifacts'; }]);
READ.push([/^all cards that aren't on the battlefield, spells, and permanents are colorless\.?$/, (m, fx) => { S(fx, 'latticeColorless'); return 'everything is colorless'; }]);
READ.push([/^players may spend mana as though it were mana of any color\.?$/, (m, fx) => { S(fx, 'anyColorMana'); return 'mana is spent as though it were any color'; }]);
// 36. Archangel of Tithes
READ.push([/^as long as ~ is untapped, creatures can't attack you or planeswalkers you control unless their controller pays \{1\} for each of those creatures\.?$/, (m, fx) => { S(fx, 'tithesAttack'); return 'untapped: attacking you costs {1} each'; }]);
READ.push([/^as long as ~ is attacking, creatures can't block unless their controller pays \{1\} for each of those creatures\.?$/, (m, fx) => { S(fx, 'tithesBlock'); return 'attacking: blocking costs {1} each'; }]);
// 37. Everybody Lives!
READ.push([/^all creatures gain hexproof and indestructible until end of turn\. players gain hexproof until end of turn\. players can't lose life this turn and players can't lose the game or win the game this turn\.?$/, (m, fx) => { fx.spell.push(E('everybody')); return 'creatures gain hexproof and indestructible; nobody loses life, loses or wins this turn'; }]);
// 38. Ruthless Technomancer
READ.push([/^when ~ enters, you may sacrifice another creature you control\. if you do, create a number of treasure tokens equal to that creature's power\.?$/, (m, fx) => { (fx.etb50 ||= []).push(E('technoSac')); return 'may sacrifice a creature for Treasures equal to its power'; }]);
READ.push([/^\{2\}\{b\}, sacrifice x artifacts: return target creature card with power x or less from your graveyard to the battlefield\. x can't be 0\.?$/, (m, fx) => { fx.abilities.push({ cost: '{2}{B}', tap: false, effects: [E('technoReturn')], text: m[0], costs: { mana: '{2}{B}', tap: false }, minRules: 50, only49: { c: 'technoOk50' } }); return '{2}{B}, sacrifice X artifacts: a creature card with power X or less'; }]);
// 39. Kederekt Parasite
READ.push([/^whenever an opponent draws a card, if you control a red permanent, you may have ~ deal 1 damage to that player\.?$/, (m, fx) => { fx.watch.push(W('draw', 'oppDrawsRed', [E('pingThat', { n: 1 })])); return 'an opponent drawing takes 1 damage (with a red permanent)'; }]);
// 40. Gonti, Lord of Luxury
READ.push([/^when ~ enters, look at the top four cards of target opponent's library, exile one of them face down, then put the rest on the bottom of that library in a random order\. you may cast that card for as long as it remains exiled, and mana of any type can be spent to cast that spell\.?$/, (m, fx) => { (fx.etb50 ||= []).push(E('gonti', { n: 4 })); return "exiles one of an opponent's top four face down; you may cast it"; }]);
// 41. The Mindskinner
READ.push([/^if a source you control would deal damage to an opponent, prevent that damage and each opponent mills that many cards\.?$/, (m, fx) => { S(fx, 'mindskinner'); return 'your damage to opponents becomes milling'; }]);
// 42. Descendants' Path
READ.push([/^at the beginning of your upkeep, reveal the top card of your library\. if it's a creature card that shares a creature type with a creature you control, you may cast it without paying its mana cost\. if you don't cast it, put it on the bottom of your library\.?$/, (m, fx) => { fx.watch.push(W('upkeep', 'myUpkeep', [E('descendants')])); return 'upkeep: cast the top card free if it shares a creature type'; }]);
// 44. Scourge of Fleets
READ.push([/^when ~ enters, return each creature your opponents control with toughness x or less to its owner's hand, where x is the number of islands you control\.?$/, (m, fx) => { (fx.etb50 ||= []).push(E('scourge')); return "returns opponents' creatures with toughness up to your Islands"; }]);
// 45. Quilled Greatwurm
READ.push([/^whenever a creature you control deals combat damage during your turn, put that many \+1\/\+1 counters on it\.?$/, (m, fx) => { fx.watch.push(W('allyCombat', 'myCombatOnMyTurn', [E('quilled')])); return 'your creatures get counters equal to their combat damage to players on your turn'; }]);
READ.push([/^you may cast ~ from your graveyard by removing six counters from among creatures you control in addition to paying its other costs\.?$/, (m, fx) => { S(fx, 'gyCounters', 6); return 'cast from your graveyard by removing six counters'; }]);
// 46. Sphinx of the Second Sun
READ.push([/^at the beginning of each of your postcombat main phases, there is an additional beginning phase after this phase\.?$/, (m, fx) => { fx.watch.push(W('main2', 'myMain', [E('sphinx')])); return 'an additional beginning phase after your postcombat main phase'; }]);
// 47. Plargg and Nassari
READ.push([/^at the beginning of your upkeep, each player exiles cards from the top of their library until they exile a nonland card\. an opponent chooses a nonland card exiled this way\. you may cast up to two spells from among the other cards exiled this way without paying their mana costs\.?$/, (m, fx) => { fx.watch.push(W('upkeep', 'myUpkeep', [E('plargg')])); return 'upkeep: everyone exiles to a nonland card; cast two of them free'; }]);
// 48. Thrumming Stone
READ.push([/^spells you cast have ripple 4\.?$/, (m, fx) => { fx.watch.push(W('anyCast', 'myCast', [E('ripple', { n: 4 })])); return 'your spells have ripple 4'; }]);
// 49. Kindred Summons
READ.push([/^choose a creature type\. reveal cards from the top of your library until you reveal x creature cards of the chosen type, where x is the number of creatures you control of that type\. put those cards onto the battlefield, then shuffle the rest of the revealed cards into your library\.?$/, (m, fx) => { fx.spell.push(E('kindred')); return 'reveals creature cards of your most common type onto the battlefield'; }]);
// 50. Manabarbs
READ.push([/^whenever a player taps a land for mana, ~ deals 1 damage to that player\.?$/, (m, fx) => { fx.watch.push(W('manaTap50', 'landMana', [E('pingThat', { n: 1 })])); return 'a land tapped for mana: 1 damage to its player'; }]);
// 51. Lightning, Army of One (stagger)
READ.push([/^whenever ~ deals combat damage to a player, until your next turn, if a source would deal damage to that player or a permanent that player controls, it deals double that damage instead\.?$/, (m, fx) => { fx.watch.push(W('selfCombat', 'selfHitsPlayer', [E('stagger')])); return 'stagger: damage to that player and their permanents is doubled until your next turn'; }]);
// 52. Slaughter the Strong
READ.push([/^each player chooses any number of creatures they control with total power 4 or less, then sacrifices all other creatures they control\.?$/, (m, fx) => { fx.spell.push(E('slaughter', { n: 4 })); return 'each player keeps creatures with total power 4 or less'; }]);
// 53. Oblivion Sower
READ.push([/^when you cast ~, target opponent exiles the top four cards of their library, then you may put any number of land cards that player owns from exile onto the battlefield under your control\.?$/, (m, fx) => { (fx.castSelf50 ||= []).push(E('sower', { n: 4 })); return "when cast: takes the lands among an opponent's top four"; }]);
// 54. Darksteel Monolith
READ.push([/^once each turn, you may pay \{0\} rather than pay the mana cost for a colorless spell you cast from your hand\.?$/, (m, fx) => { S(fx, 'freeColorless'); return 'once each turn, a colorless spell from your hand for {0}'; }]);
// 55. Bruenor Battlehammer
READ.push([/^each creature you control gets \+2\/\+0 for each equipment attached to it\.?$/, (m, fx) => { S(fx, 'equipPower', 2); return 'your creatures get +2/+0 for each Equipment on them'; }]);
READ.push([/^you may pay \{0\} rather than pay the equip cost of the first equip ability you activate each turn\.?$/, (m, fx) => { S(fx, 'freeEquip'); return 'the first equip each turn costs {0}'; }]);
// 56. Arcane Bombardment
READ.push([/^whenever you cast your first instant or sorcery spell each turn, exile an instant or sorcery card at random from your graveyard\. then copy each card exiled with ~\. you may cast any number of the copies without paying their mana costs\.?$/, (m, fx) => { fx.watch.push(W('anyCast', 'myFirstInstantSorcery', [E('bombard')])); return 'first instant or sorcery each turn: exile one at random, cast copies of all exiled'; }]);
// 57. Gonti, Night Minister
READ.push([/^whenever a player casts a spell they don't own, that player creates a treasure token\.?$/, (m, fx) => { fx.watch.push(W('anyCast', 'castNotOwned', [E('treasureThat')])); return "casting a spell you don't own makes a Treasure"; }]);
READ.push([/^whenever a creature deals combat damage to one of your opponents, its controller looks at the top card of that opponent's library and exiles it face down\. they may play that card for as long as it remains exiled\. mana of any type can be spent to cast a spell this way\.?$/, (m, fx) => { fx.watch.push(W('playerDamaged50', 'combatToMyOpp', [E('gontiHit')])); return 'combat damage to your opponents: its controller exiles their top card and may play it'; }]);
// 58. Dionus, Elvish Archdruid
READ.push([/^elves you control have "whenever ~ becomes tapped during your turn, untap it and put a \+1\/\+1 counter on it\. this ability triggers only once each turn\."$/, (m, fx) => { fx.watch.push(W('tapped', 'myElfTapped', [E('dionus')])); return 'your Elves untap once each turn when tapped on your turn, with a +1/+1 counter'; }]);
// 59. Emrakul, the World Anew
READ.push([/^when you cast ~, gain control of all creatures target player controls\.?$/, (m, fx) => { (fx.castSelf50 ||= []).push(E('emrakulSteal')); return 'when cast: gain control of all creatures a player controls'; }]);
READ.push([/^when ~ leaves the battlefield, sacrifice all creatures you control\.?$/, (m, fx) => { fx.watch.push(W('leaveBf', 'selfLeaves', [E('sacAllMine')])); return 'leaving: sacrifice all your creatures'; }]);
READ.push([/^madness—pay six \{c\}\.?$/, (m, fx) => { fx.madness = '{C}{C}{C}{C}{C}{C}'; fx.madness50 = true; fx.kw.add('madness'); return 'madness: pay six {C}'; }]);
// 60. Lim-Dûl's Vault
READ.push([/^look at the top five cards of your library\. as many times as you choose, you may pay 1 life, put those cards on the bottom of your library in any order, then look at the top five cards of your library\. then shuffle and put the last cards you looked at this way on top in any order\.?$/, (m, fx) => { fx.spell.push(E('vault', { n: 5 })); return 'pay 1 life for each new look at five cards; those go on top'; }]);

Object.assign(MATCH, {
  myCast: (g, w, s, q, info) => info.p === q.idx,
  myCastFromHand: (g, w, s, q, info) => info.p === q.idx && info.from === 'hand' && info.o !== s,
  myUpkeep: (g, w, s, q, info) => info.p === q.idx,
  myMain: (g, w, s, q, info) => info.p === q.idx,
  selfLeaves: (g, w, s, q, info) => info.o === s,
  oppDrawsRed: (g, w, s, q, info) => info.p !== q.idx && g.opponents(q).some(x => x.idx === info.p) && q.battlefield.some((/** @type {any} */ o) => g.colorsOf(o).includes('R')),
  landMana: (g, w, s, q, info) => !!info.o?.fx.type.land,
  myCombatOnMyTurn: (g, w, s, q, info) => g.active === q.idx && info.o?.controller === q.idx && info.o?.fx.type.creature && (info.n || 0) > 0,
  selfHitsPlayer: (g, w, s, q, info) => info.o === s && info.target != null,
  myFirstInstantSorcery: (g, w, s, q, info) => info.p === q.idx && (info.o.fx.type.instant || info.o.fx.type.sorcery) && g.castThisTurn(q).filter((/** @type {any} */ x) => x.fx.type.instant || x.fx.type.sorcery).length <= 1,
  castNotOwned: (g, w, s, q, info) => info.o && info.o.owner !== info.p,
  combatToMyOpp: (g, w, s, q, info) => info.combat && info.target != null && g.opponents(q).some(x => x.idx === info.target) && !!info.o?.fx.type.creature,
  myElfTapped: (g, w, s, q, info) => g.active === q.idx && info.o?.controller === q.idx && info.o.fx.type.creature && g.isA(info.o, 'elf') && info.o.dionus50 !== g.turn,
});
Object.assign(RUN, {
  async sunbird(g, p, src, e, ctx) {
    const x = mv(ctx.trig?.o);
    if (!x) return;
    const seen = [];
    for (let k = 0; k < x && p.library.length; k++) seen.push(exileTop(g, p));
    const ok = seen.filter(c => c && !c.fx.type.land && mv(c) <= x);
    const pick = p.agent.human && ok.length ? (await g.pickCards(p, ok, 1, `${g.cn(src)}: you may cast one of these without paying its mana cost`))[0] : best(g, p, ok);
    g.log(`${g.cn(src)} reveals ${seen.length} card${seen.length === 1 ? '' : 's'}`, { kind: 'minor' });
    toBottom(g, p, seen.filter(c => c && c !== pick));
    if (pick && !(await castFree(g, p, pick, { from50: 'library' })) && pick.zone === 'exile') toBottom(g, p, [pick]);
  },
  async tutorTopSelf(g, p, src) {
    const q = await askPlayer(g, p, g.alive(), `${g.cn(src)}: the player who searches their library`, x => (x === p ? 1 : 0));
    if (q) await tutorTop(g, q, src);
  },
  async everybody(g, p, src) {
    for (const q of g.alive()) for (const o of q.battlefield) if (o.fx.type.creature) o.tempKw = new Set([...(o.tempKw || []), 'hexproof', 'indestructible']);
    g.everybody50 = g.turn;
    g.log(`${g.cn(src)}: creatures gain hexproof and indestructible; players can't lose life, lose or win this turn`, { kind: 'minor' });
  },
  async technoSac(g, p, src) {
    const pool = p.battlefield.filter((/** @type {any} */ o) => o !== src && o.fx.type.creature);
    const ai = [...pool].filter(o => g.power(o) >= 2).sort((a, b) => (p.agent.value(g, a) - g.power(a)) - (p.agent.value(g, b) - g.power(b)))[0];
    const pick = p.agent.human ? (await g.pickCards(p, pool, 1, `${g.cn(src)}: you may sacrifice another creature for Treasures equal to its power`))[0] : ai && p.agent.value(g, ai) <= g.power(ai) + 1 ? ai : null;
    if (!pick) return;
    const n = Math.max(0, g.power(pick));
    g.sacrifice(p, pick);
    for (let k = 0; k < n; k++) g.createTreasure(p, src);
    g.log(`${g.pn(p)} sacrifices ${g.cn(pick)} and creates ${n} Treasure token${n === 1 ? '' : 's'}`, { kind: 'minor' });
  },
  async technoReturn(g, p, src) {
    // (X and the artifacts are chosen here, as the ability resolves: the fewest that return the best card)
    const arts = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.artifact && o !== src).sort((a, b) => p.agent.value(g, a) - p.agent.value(g, b));
    const pool = p.graveyard.filter((/** @type {any} */ c) => c.fx.type.creature && g.basePower(c.card) <= arts.length);
    const pick = best(g, p, pool);
    if (!pick) return;
    const x = Math.max(1, g.basePower(pick.card));
    for (const a of arts.slice(0, x)) g.sacrifice(p, a);
    g.move(pick, 'battlefield'); g.trigger(pick, 'etb');
    g.log(`${g.pn(p)} sacrifices ${x} artifact${x === 1 ? '' : 's'} and returns ${g.cn(pick)} (${g.cn(src)})`, { kind: 'minor' });
  },
  async pingThat(g, p, src, e, ctx) {
    const q = g.players[ctx.trig?.p];
    if (q && !q.lost) g.damagePlayer(q, e.n || 1, src, false);
  },
  async gonti(g, p, src, e) {
    const q = g.opponents(p).sort((a, b) => b.library.length - a.library.length)[0];
    if (!q) return;
    const top = q.library.slice(-e.n).reverse();
    if (!top.length) return;
    const pick = p.agent.human ? (await g.pickCards(p, top, 1, `${g.cn(src)}: exile one face down (you may cast it)`))[0] || best(g, p, top) : best(g, p, top.filter((/** @type {any} */ c) => !c.fx.type.land)) || top[0];
    q.library.splice(q.library.indexOf(pick), 1); q.library.push(pick);
    g.move(pick, 'exile'); pick.hiddenExile = true;
    pick.mayPlay = { p: p.idx, until: Infinity, castOnly: true, anyMana: true };
    toBottom(g, q, top.filter((/** @type {any} */ c) => c !== pick));
    g.log(`${g.pn(p)} exiles a card from ${g.pn(q)}'s library face down (${g.cn(src)})`, { kind: 'minor' });
  },
  async descendants(g, p, src) {
    const o = p.library[p.library.length - 1];
    if (!o) return;
    g.log(`${g.pn(p)} reveals ${g.cn(o)} (${g.cn(src)})`, { kind: 'minor' });
    const shares = o.fx.type.creature && p.battlefield.some((/** @type {any} */ c) => c.fx.type.creature && (c.fx.kw.has('changeling') || o.fx.kw.has('changeling') || c.fx.subtypes.some((/** @type {string} */ t) => o.fx.subtypes.includes(t))));
    if (shares && (await mayDo(g, p, `${g.cn(src)}: cast ${g.cn(o)} without paying its mana cost?`, true))) { g.move(o, 'exile'); if (await castFree(g, p, o, { from50: 'library' })) return; }
    if (o.zone === 'exile' || o.zone === 'library') toBottom(g, p, [o]);
  },
  async scourge(g, p, src) {
    const x = p.battlefield.filter((/** @type {any} */ o) => o.fx.subtypes.includes('island')).length;
    const out = g.opponents(p).flatMap(q => q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && g.toughness(o) <= x));
    for (const o of out) g.move(o, 'hand');
    g.log(`${g.cn(src)} returns ${out.length} creature${out.length === 1 ? '' : 's'} with toughness ${x} or less`, { kind: 'removal' });
  },
  async quilled(g, p, src, e, ctx) {
    const o = ctx.trig?.o, n = ctx.trig?.n || 0;
    if (!o || o.zone !== 'battlefield' || n <= 0) return;
    o.counters = (o.counters || 0) + g.moreCounters(o, n, '+1/+1', 'effect', p.idx);
    g.fire('counterPut', { o, p: o.controller, by: p.idx, n });
  },
  async sphinx(g, p) { p.sphinx50 = { turn: g.turn, n: (p.sphinx50?.turn === g.turn ? p.sphinx50.n : 0) + 1 }; },
  async plargg(g, p, src) {
    const got = [];
    for (const q of g.alive()) while (q.library.length) { const o = exileTop(g, q); if (!o.fx.type.land) { got.push(o); break; } }
    if (!got.length) return;
    const opp = g.opponents(p).sort((a, b) => a.idx - b.idx)[0];
    // (an opponent chooses one: the AI takes away the best for us; a person is asked)
    const away = opp ? (opp.agent.human ? (await g.pickCards(opp, got, 1, `${g.cn(src)}: choose the card ${p.name} can't cast`))[0] : null) || best(g, p, got) : null;
    const left = got.filter(o => o !== away);
    g.log(`${g.cn(src)}: ${g.pn(opp || p)} chooses ${away ? g.cn(away) : 'nothing'}`, { kind: 'minor' });
    const picks = p.agent.human ? await g.pickCards(p, left, 2, `${g.cn(src)}: cast up to two of these without paying their mana costs`) : [...left].sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a)).slice(0, 2);
    for (const o of picks) if (o.zone === 'exile') await castFree(g, p, o);
  },
  async ripple(g, p, src, e, ctx) {
    const name = ctx.trig?.o?.card.name;
    if (!name) return;
    const seen = [];
    for (let k = 0; k < e.n && p.library.length; k++) seen.push(exileTop(g, p));
    const same = seen.filter(c => c.card.name === name && !c.fx.type.land);
    g.log(`${g.pn(p)} reveals ${seen.length} card${seen.length === 1 ? '' : 's'} (ripple ${e.n})`, { kind: 'minor', rule: '702.60a' });
    toBottom(g, p, seen.filter(c => !same.includes(c)));
    for (const o of same) { if (!(await mayDo(g, p, `Ripple: cast ${g.cn(o)} without paying its mana cost?`, true)) || !(await castFree(g, p, o, { from50: 'library' }))) { if (o.zone === 'exile') toBottom(g, p, [o]); } }
  },
  async kindred(g, p, src) {
    const counts = new Map();
    for (const o of p.battlefield) if (o.fx.type.creature) for (const t of o.fx.subtypes) counts.set(t, (counts.get(t) || 0) + 1);
    const [type, x] = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] || [null, 0];
    if (!type || !x) return;
    const hits = [], rest = [];
    while (hits.length < x && p.library.length) { const o = exileTop(g, p); (o.fx.type.creature && (o.fx.subtypes.includes(type) || o.fx.kw.has('changeling')) ? hits : rest).push(o); }
    for (const o of hits) g.move(o, 'battlefield');
    for (const o of hits) g.trigger(o, 'etb');
    for (const o of rest) { p.exile.splice(p.exile.indexOf(o), 1); o.zone = 'library'; p.library.push(o); }
    shuffleLib(g, p);
    g.log(`${g.cn(src)}: ${type}, ${hits.length} creature card${hits.length === 1 ? '' : 's'} onto the battlefield`, { kind: 'minor' });
  },
  async stagger(g, p, src, e, ctx) {
    const q = g.players[ctx.trig?.target];
    if (!q || q.lost) return;
    q.stagger50 = { by: p.idx, from: g.turn };
    g.log(`${g.pn(q)} is staggered: damage to them and their permanents is doubled until ${g.pn(p)}'s next turn`, { kind: 'minor' });
  },
  async slaughter(g, p, src, e) {
    for (const q of g.alive()) {
      const cs = q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature);
      const keep = [];
      let tot = 0;
      const order = q.agent.human && cs.length ? await g.pickCards(q, cs, 99, `${g.cn(src)}: choose creatures with total power ${e.n} or less to keep`)
        : [...cs].sort((a, b) => (q.agent.value(g, b) / Math.max(1, g.power(b))) - (q.agent.value(g, a) / Math.max(1, g.power(a))));
      for (const o of order) { const pw = Math.max(0, g.power(o)); if (tot + pw <= e.n) { keep.push(o); tot += pw; } }
      for (const o of cs) if (!keep.includes(o)) g.sacrifice(q, o);
    }
  },
  async sower(g, p, src, e) {
    const q = g.opponents(p).sort((a, b) => b.library.length - a.library.length)[0];
    if (!q) return;
    const seen = [];
    for (let k = 0; k < e.n && q.library.length; k++) seen.push(exileTop(g, q));
    const lands = seen.filter(o => o.fx.type.land);
    for (const o of lands) { g.move(o, 'battlefield'); gain(g, p, o, 'perm'); }
    g.log(`${g.pn(q)} exiles ${seen.length} cards; ${g.pn(p)} puts ${lands.length} land${lands.length === 1 ? '' : 's'} onto the battlefield (${g.cn(src)})`, { kind: 'minor' });
  },
  async bombard(g, p, src) {
    const pool = p.graveyard.filter((/** @type {any} */ c) => c.fx.type.instant || c.fx.type.sorcery);
    if (pool.length) { const c = pool[Math.floor(g.rand() * pool.length)]; g.move(c, 'exile'); (src.bombard50 ||= []).push(c.iid); g.log(`${g.cn(src)} exiles ${g.cn(c)}`, { kind: 'minor' }); }
    for (const iid of src.bombard50 || []) {
      const c = g.objects.get(iid);
      if (!c || c.zone !== 'exile') continue;
      if (!(await mayDo(g, p, `${g.cn(src)}: cast a copy of ${g.cn(c)} without paying its mana cost?`, true))) continue;
      const copy = g.mk(c.card, p, { token: true }); copy.zone = 'exile'; copy.spellCopy = true; p.exile.push(copy);
      if (!(await castFree(g, p, copy)) && copy.zone === 'exile') { p.exile.splice(p.exile.indexOf(copy), 1); copy.zone = 'gone'; }
    }
  },
  async treasureThat(g, p, src, e, ctx) { const q = g.players[ctx.trig?.p]; if (q && !q.lost) g.createTreasure(q, src); },
  async gontiHit(g, p, src, e, ctx) {
    const att = g.players[ctx.trig?.o?.controller], q = g.players[ctx.trig?.target];
    if (!att || !q || att.lost) return;
    const o = q.library[q.library.length - 1];
    if (!o) return;
    g.move(o, 'exile'); o.hiddenExile = true;
    o.mayPlay = { p: att.idx, until: Infinity, anyMana: true };
    g.log(`${g.pn(att)} exiles the top card of ${g.pn(q)}'s library face down (${g.cn(src)})`, { kind: 'minor' });
  },
  async dionus(g, p, src, e, ctx) {
    const o = ctx.trig?.o;
    if (!o || o.zone !== 'battlefield' || o.dionus50 === g.turn) return;
    o.dionus50 = g.turn;
    g.untapObj(o);
    o.counters = (o.counters || 0) + g.moreCounters(o, 1, '+1/+1', 'effect', p.idx);
    g.log(`${g.cn(o)} untaps and gets a +1/+1 counter (${g.cn(src)})`, { kind: 'minor' });
  },
  async emrakulSteal(g, p, src) {
    const q = await askPlayer(g, p, g.opponents(p), `${g.cn(src)}: the player whose creatures you gain control of`, x => x.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature).reduce((s, o) => s + x.agent.value(g, o), 0));
    if (!q) return;
    for (const o of q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature)) gain(g, p, o, 'perm');
  },
  async sacAllMine(g, p) { for (const o of p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature)) g.sacrifice(p, o); },
  async vault(g, p, src, e) {
    let looks = 0;
    const good = () => p.library.slice(-e.n).some((/** @type {any} */ c) => !c.fx.type.land && p.agent.value(g, c) >= 5);
    while (p.library.length > e.n && p.life > 10 && looks < 8) {
      const again = p.agent.human ? await mayDo(g, p, `${g.cn(src)}: pay 1 life to put these five on the bottom and look at the next five?`, false) : !good();
      if (!again) break;
      p.life -= 1; g.emit('life', { p: p.idx, d: -1 }); looks++;
      const five = p.library.splice(p.library.length - e.n, e.n); p.library.unshift(...five);
    }
    const keep = p.library.splice(p.library.length - Math.min(e.n, p.library.length));
    shuffleLib(g, p);
    keep.sort((a, b) => p.agent.value(g, a) - p.agent.value(g, b));
    p.library.push(...keep);
    g.log(`${g.pn(p)} pays ${looks} life and keeps five cards on top (${g.cn(src)})`, { kind: 'minor' });
  },
});

// ---------- part 2 statics
// Ruthless Technomancer's ability needs an artifact to sacrifice and a creature card it could return
/** @param {Game} g @param {any} p @param {any} src */
export function cond50(g, p, src, c) {
  if (c.c === 'hopeOk50') return src.hope50?.turn === g.turn && src.hope50.who.some((/** @type {number} */ i) => g.opponents(p).some(x => x.idx === i));
  if (c.c === 'vatOk50') return (src.vat50 || []).some((/** @type {number} */ i) => g.objects.get(i)?.zone === 'exile');
  if (c.c === 'technoOk50') { const n = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.artifact && o !== src).length; return n > 0 && p.graveyard.some((/** @type {any} */ x) => x.fx.type.creature && g.basePower(x.card) <= n); }
  return false;
}
// Archangel of Tithes: each attacker costs {1} more (combat.js, attackplan.js)
/** @param {Game} g @param {any} s */
export const attackTax50 = (g, s) => (on50(g) && s.fx.s50?.tithesAttack && !s.tapped ? 1 : 0);
// Archangel of Tithes: blocking costs {1} for each blocker while it attacks; blockers not paid for are removed
/** @param {Game} g @param {any} q @param {any[]} mine */
export function blockTax50(g, q, mine) {
  if (!on50(g) || !flags50(g).has('tithesBlock')) return;
  const tax = g.alive().reduce((s, x) => s + x.battlefield.filter((/** @type {any} */ o) => o.fx.s50?.tithesBlock && o.attacking != null).length, 0);
  if (!tax) return;
  const blockers = mine.flatMap(a => a.blockedBy.map((/** @type {any} */ b) => ({ a, b })));
  let paid = 0;
  for (const { a, b } of blockers.sort((x, y) => g.power(y.b) - g.power(x.b))) {
    const plan = g.planPayment(q, { generic: tax, pips: [], x: 0 });
    if (plan) { g.commitPayment(q, plan); paid++; continue; }
    a.blockedBy = a.blockedBy.filter((/** @type {any} */ x) => x !== b); b.blocking = null;
  }
  if (blockers.length) g.log(`${g.pn(q)} pays {${paid * tax}} to block${paid < blockers.length ? ` (${blockers.length - paid} blocker${blockers.length - paid === 1 ? '' : 's'} not paid for)` : ''}`, { kind: 'minor' });
}
// Mycosynth Lattice: permanents are artifacts (mana.js isA), everything is colorless (Game.colorsOf), mana is spent as
// any color (mana.js units)
/** @param {Game} g */
const lattice = (g, id) => on50(g) && flags50(g).has(id);
export const allArtifacts50 = (/** @type {Game} */ g, /** @type {any} */ o) => o.zone === 'battlefield' && lattice(g, 'latticeArtifact');
export const allColorless50 = (/** @type {Game} */ g) => lattice(g, 'latticeColorless');
export const anyColorMana50 = (/** @type {Game} */ g) => lattice(g, 'anyColorMana');
// Damage dealt to a player or permanent (resolve.js moreDamageOps): Lightning's stagger
/** @param {Game} g @param {number} victim */
export function damageOps50(g, victim) {
  if (!on50(g)) return [];
  const q = g.players[victim];
  const st = q?.stagger50;
  if (!st) return [];
  // (until its controller's next turn: over once that player's turn has come again)
  if (g.active === st.by && g.turn > st.from) { q.stagger50 = null; return []; }
  return [{ mul: 2 }];
}
// The Mindskinner: damage a source you control would deal to an opponent is prevented, and each opponent mills that many
/** @param {Game} g @param {any} q @param {number} n @param {any} src */
export function mindskinner50(g, q, n, src) {
  if (!on50(g) || n <= 0 || src?.controller == null || src.controller === q.idx || !flags50(g).has('mindskinner')) return n;
  const ctl = g.players[src.controller];
  if (!g.opponents(ctl).some(x => x.idx === q.idx)) return n;
  const ms = ctl.battlefield.filter((/** @type {any} */ s) => s.fx.s50?.mindskinner).length;
  if (!ms || g.noPrevent()) return n;
  g.log(`${g.cn(ctl.battlefield.find((/** @type {any} */ s) => s.fx.s50?.mindskinner))} prevents ${n} damage: each opponent mills ${n}`, { kind: 'minor' });
  for (const x of g.opponents(ctl)) mill(g, x, n);
  return 0;
}
// Darksteel Monolith (castMode for a card in the hand) and Quilled Greatwurm (from the graveyard)
/** @param {Game} g @param {any} p @param {any} o */
export function castMode50(g, p, o) {
  if (!on50(g)) return null;
  if (o.zone === 'hand' && !o.fx.type.land && !g.colorsOf(o).length && o.card.manaCost && p.monolith50 !== g.turn && p.battlefield.some((/** @type {any} */ s) => s.fx.s50?.freeColorless)) return { alt: 'free', monolith50: true };
  // Gwenom: a spell on top of the library, for life equal to its mana value
  if (o.zone === 'library' && p.library[p.library.length - 1] === o && p.gwenom50 === g.turn && !o.fx.type.land && o.card.manaCost && p.life >= mv(o) && !p.lifeLock && !everybody50(g)) return { alt: 'free', life50: mv(o) };
  if (o.zone === 'graveyard' && o.owner === p.idx && o.fx.s50?.gyCounters) {
    const total = p.battlefield.filter((/** @type {any} */ c) => c.fx.type.creature).reduce((s, c) => s + Math.max(0, c.counters || 0) + Object.values(c.named || {}).reduce((a, v) => a + Math.max(0, Number(v)), 0), 0);
    if (total >= o.fx.s50.gyCounters && g.planPayment(p, g.costOf(p, o).c, 0)) return { alt: 'counters50' };
  }
  return null;
}
// Paying the "remove six counters" part of a Quilled Greatwurm cast (from the least valuable creatures first)
/** @param {Game} g @param {any} p @param {any} o */
export function payCounters50(g, p, o) {
  let left = o.fx.s50?.gyCounters || 0;
  for (const c of p.battlefield.filter((/** @type {any} */ c) => c.fx.type.creature).sort((a, b) => p.agent.value(g, a) - p.agent.value(g, b))) {
    while (left > 0 && (c.counters || 0) > 0) { c.counters--; left--; }
    for (const k of Object.keys(c.named || {})) while (left > 0 && c.named[k] > 0) { c.named[k]--; left--; }
  }
  g.log(`${g.pn(p)} removes six counters from among their creatures to cast ${g.cn(o)} from their graveyard`, { kind: 'minor' });
}
// Bruenor Battlehammer: the first equip each turn costs {0} (Game.equipCost)
/** @param {Game} g @param {any} p */
export const freeEquip50 = (g, p) => on50(g) && flags50(g).has('freeEquip') && p.freeEquip50 !== g.turn && p.battlefield.some((/** @type {any} */ s) => s.fx.s50?.freeEquip);
// Lands with an ability a permanent grants them (Game.abilitiesOf): Bootleggers' Stash
/** @param {Game} g @param {any} o */
export function granted50(g, o) {
  if (!on50(g) || o.zone !== 'battlefield') return [];
  if (!o.fx.type.land) return o.pair50 ? pairGranted50(g, o) : [];
  { const F = flags50(g); if (!F.has('grantLands') && !F.has('grantEnchanted')) return []; }
  const out = [];
  for (const s of g.players[o.controller].battlefield) if (s.fx.s50?.grantLands) out.push({ cost: '', tap: true, effects: s.fx.s50.grantLands.effects, text: s.fx.s50.grantLands.text, costs: { mana: '', tap: true }, granted50: true });
  for (const a of g.attachments(o)) if (a.fx.s50?.grantEnchanted) out.push({ cost: '', tap: true, effects: a.fx.s50.grantEnchanted.effects, text: a.fx.s50.grantEnchanted.text, costs: { mana: '', tap: true }, granted50: true });
  return out;
}
// Multiversal Passage, as it enters: the basic land type (the color the hand needs most) and whether to pay 2 life
/** @param {Game} g @param {any} o */
export function passage50(g, o) {
  if (!on50(g) || !o.fx.s50?.passage) return false;
  const p = g.players[o.controller];
  const need = { W: 0, U: 0, B: 0, R: 0, G: 0 };
  for (const c of p.hand) for (const ch of (c.card.manaCost || '').toUpperCase().match(/[WUBRG]/g) || []) need[/** @type {'W'} */ (ch)]++;
  const have = { W: 0, U: 0, B: 0, R: 0, G: 0 };
  for (const l of p.battlefield.filter((/** @type {any} */ x) => x.fx.mana)) for (const ch of l.fx.mana.colors) if (ch in have) have[/** @type {'W'} */ (ch)]++;
  const col = /** @type {'W'} */ (Object.keys(need).sort((a, b) => (need[/** @type {'W'} */ (b)] - have[/** @type {'W'} */ (b)]) - (need[/** @type {'W'} */ (a)] - have[/** @type {'W'} */ (a)]))[0]);
  const type = { W: 'plains', U: 'island', B: 'swamp', R: 'mountain', G: 'forest' }[col];
  o.fx = { ...o.fx, subtypes: [...o.fx.subtypes, type], mana: { amount: 1, colors: [col], sac: false } };
  o.passage50 = type;
  g.log(`${g.cn(o)}: ${type}`, { kind: 'minor', rule: '305.7' });
  const pay = p.life > 10 && p.hand.some((/** @type {any} */ c) => !c.fx.type.land && (c.card.cmc || 0) <= p.battlefield.filter((/** @type {any} */ x) => x.fx.type.land).length + 1);
  if (pay) { p.life -= 2; g.emit('life', { p: p.idx, d: -2 }); g.log(`${g.pn(p)} pays 2 life`, { kind: 'minor' }); }
  return !pay;
}
// Paradox Haze: an additional upkeep for the enchanted player; Sphinx of the Second Sun: an additional beginning phase
/** @param {Game} g @param {any} p */
export const extraUpkeeps50 = (g, p) => on50(g) && flags50(g).has('extraUpkeep') ? g.players.reduce((s, q) => s + q.battlefield.filter((/** @type {any} */ o) => o.fx.s50?.extraUpkeep && o.attachedPlayer50 === p.idx).length, 0) : 0;
/** @param {Game} g @param {any} p */
export const extraBeginnings50 = (g, p) => on50(g) && p.sphinx50?.turn === g.turn ? p.sphinx50.n : 0;
// Everybody Lives!: nobody loses life, loses or wins this turn
export const everybody50 = (/** @type {Game} */ g) => on50(g) && g.everybody50 === g.turn;

// ======================================================================================================================
// Part 3: cards 61 to 95 of the coverage list
// ======================================================================================================================
// 61. Gishath, Sun's Avatar
READ.push([/^whenever ~ deals combat damage to a player, reveal that many cards from the top of your library\. put any number of dinosaur creature cards from among them onto the battlefield and the rest on the bottom of your library in a random order\.?$/, (m, fx) => { fx.watch.push(W('selfCombat', 'selfHitsPlayer', [E('gishath')])); return 'combat damage: reveal that many, Dinosaurs onto the battlefield'; }]);
// 62. Mimic Vat
READ.push([/^whenever a nontoken creature dies, you may exile that card\. if you do, return each other card exiled with ~ to its owner's graveyard\.?$/, (m, fx) => { fx.watch.push(W('leaveBf', 'nontokenDies', [E('vatImprint')])); return 'imprints a creature card that dies'; }]);
READ.push([/^\{3\}, \{t\}: create a token that's a copy of a card exiled with ~\. it gains haste\. exile it at the beginning of the next end step\.?$/, (m, fx) => { fx.abilities.push({ cost: '{3}', tap: true, effects: [E('vatToken')], text: m[0], costs: { mana: '{3}', tap: true }, minRules: 50, only49: { c: 'vatOk50' } }); return '{3}, {T}: a hasty token copy of the imprinted card'; }]);
// 63. Agitator Ant
READ.push([/^at the beginning of your end step, each player may put two \+1\/\+1 counters on a creature they control\. goad each creature that had counters put on it this way\.?$/, (m, fx) => { fx.watch.push(W('endStep', 'myEnd', [E('agitator')])); return 'end step: each player may put two counters on a creature, which is goaded'; }]);
// 64. Druid of Purification
READ.push([/^when ~ enters, starting with you, each player may choose an artifact or enchantment you don't control\. destroy each permanent chosen this way\.?$/, (m, fx) => { (fx.etb50 ||= []).push(E('purify')); return 'each player may choose an artifact or enchantment to destroy'; }]);
// 65. Runic Armasaur
READ.push([/^whenever an opponent activates an ability of a creature or land that isn't a mana ability, you may draw a card\.?$/, (m, fx) => { fx.watch.push(W('activated50', 'oppActivatesCreatureLand', [E('drawYou')])); return 'an opponent activating a creature or land ability: you draw'; }]);
// 66. Aminatou's Augury
READ.push([/^exile the top eight cards of your library\. you may put a land card from among them onto the battlefield\. until end of turn, for each nonland card type, you may cast a spell of that type from among the exiled cards without paying its mana cost\.?$/, (m, fx) => { fx.spell.push(E('augury', { n: 8 })); return 'exiles eight: a land, and a free spell of each card type'; }]);
// 67. Ichormoon Gauntlet
READ.push([/^planeswalkers you control have "\[0\]: proliferate" and "\[−12\]: take an extra turn after this one\."$/, (m, fx) => { S(fx, 'gauntletPw'); return 'your planeswalkers: [0] proliferate, [−12] an extra turn'; }]);
READ.push([/^whenever you cast a noncreature spell, choose a counter on target permanent\. put an additional counter of that kind on that permanent\.?$/, (m, fx) => { fx.watch.push(W('anyCast', 'myNoncreatureCast', [E('gauntletCounter')])); return 'noncreature spells: one more counter of a kind on a permanent'; }]);
// 68. Villainous Wealth
READ.push([/^target opponent exiles the top x cards of their library\. you may cast any number of spells with mana value x or less from among them without paying their mana costs\.?$/, (m, fx) => { fx.spell.push(E('wealth')); return "exiles an opponent's top X; cast those with mana value X or less free"; }]);
// 69. Odric, Master Tactician
READ.push([/^whenever ~ and at least three other creatures attack, you choose which creatures block this combat and how those creatures block\.?$/, (m, fx) => { fx.watch.push(W('youAttack', 'odric', [E('odric')])); return 'with three other attackers, you choose the blocks'; }]);
// 70. Astral Dragon
READ.push([/^when ~ enters, create two tokens that are copies of target noncreature permanent, except they're 3\/3 dragon creatures in addition to their other types, and they have flying\.?$/, (m, fx) => { (fx.etb50 ||= []).push(E('astral', { tg: 'noncreature' })); return 'two 3/3 flying Dragon copies of a noncreature permanent'; }]);
// 71. Gisela, the Broken Blade (meld)
READ.push([/^at the beginning of your end step, if you both own and control ~ and a creature named bruna, the fading light, exile them, then meld them into brisela, voice of nightmares\.?$/, (m, fx) => { fx.watch.push(W('endStep', 'myEnd', [E('meldBrisela')])); return 'melds with Bruna into Brisela'; }]);
// (Brisela's own line, read when the melded permanent is made)
READ.push([/^your opponents can't cast spells with mana value 3 or less\.?$/, (m, fx) => { S(fx, 'oppCastMax', 3); return "opponents can't cast spells with mana value 3 or less"; }]);
// 72. Ancient Cellarspawn
READ.push([/^each spell you cast that's a demon, horror, or nightmare costs \{1\} less to cast\.?$/, (m, fx) => { S(fx, 'cheaperTribes', { n: 1, what: ['demon', 'horror', 'nightmare'] }); return 'Demon, Horror and Nightmare spells cost {1} less'; }]);
READ.push([/^whenever you cast a spell, if the amount of mana spent to cast it was less than its mana value, target opponent loses life equal to the difference\.?$/, (m, fx) => { fx.watch.push(W('anyCast', 'myCastUnderpaid', [E('cellarspawn')])); return 'spells paid for with less than their mana value: an opponent loses the difference'; }]);
// 73. Harsh Mentor
READ.push([/^whenever an opponent activates an ability of an artifact, creature, or land on the battlefield, if it isn't a mana ability, ~ deals 2 damage to that player\.?$/, (m, fx) => { fx.watch.push(W('activated50', 'oppActivatesPermanent', [E('pingThat', { n: 2 })])); return 'an opponent activating an artifact, creature or land ability takes 2'; }]);
// 74. Tinybones, the Pickpocket
READ.push([/^whenever ~ deals combat damage to a player, you may cast target nonland permanent card from that player's graveyard, and mana of any type can be spent to cast that spell\.?$/, (m, fx) => { fx.watch.push(W('selfCombat', 'selfHitsPlayer', [E('tinybones')])); return "combat damage: cast a permanent card from that player's graveyard"; }]);
// 75. Yuriko
READ.push([/^commander ninjutsu ({[^}]+}(?:{[^}]+})*)$/, (m, fx) => { fx.cmdNinjutsu50 = m[1].toUpperCase(); return `commander ninjutsu ${m[1].toUpperCase()}`; }]);
READ.push([/^whenever a ninja you control deals combat damage to a player, reveal the top card of your library and put that card into your hand\. each opponent loses life equal to that card's mana value\.?$/, (m, fx) => { fx.watch.push(W('allyCombat', 'myNinjaHits', [E('yuriko')])); return 'a Ninja hits: the top card to hand, opponents lose its mana value'; }]);
// 76. Powerbalance
READ.push([/^whenever an opponent casts a spell, you may reveal the top card of your library\. if you do, you may cast that card without paying its mana cost if the two spells have the same mana value\.?$/, (m, fx) => { fx.watch.push(W('anyCast', 'oppCasts', [E('powerbalance')])); return 'an opponent casting: cast your top card free if it has the same mana value'; }]);
// 77. Gwenom, Remorseless
READ.push([/^whenever ~ attacks, until end of turn, you may look at the top card of your library any time and you may play cards from the top of your library\. if you cast a spell this way, pay life equal to its mana value rather than pay its mana cost\.?$/, (m, fx) => { fx.watch.push(W('allyAttacks', 'selfAttacks', [E('gwenom')])); return 'attacking: play from the top of your library, paying life for spells'; }]);
// 78. Mari, the Killing Quill
READ.push([/^whenever a creature an opponent controls dies, exile it with a hit counter on it\.?$/, (m, fx) => { fx.watch.push(W('leaveBf', 'oppCreatureDies', [E('mariExile')])); return "opponents' creatures that die are exiled with a hit counter"; }]);
READ.push([/^assassins, mercenaries, and rogues you control have deathtouch and "whenever ~ deals combat damage to a player, you may remove a hit counter from a card that player owns in exile\. if you do, draw a card and create two treasure tokens\."$/, (m, fx) => { S(fx, 'kwTribes', { kw: 'deathtouch', what: ['assassin', 'mercenary', 'rogue'] }); fx.watch.push(W('allyCombat', 'mariHit', [E('mariCash')])); return 'your Assassins, Mercenaries and Rogues: deathtouch, and hits cash in hit counters'; }]);
// 79. Danny Pink
READ.push([/^creatures you control have "whenever one or more counters are put on ~ for the first time each turn, draw a card\."$/, (m, fx) => { fx.watch.push(W('counterPut', 'myCreatureFirstCounters', [E('dannyDraw')])); return 'your creatures draw a card the first time each turn they get counters'; }]);
// 80. Zenith Chronicler
READ.push([/^whenever a player casts their first multicolored spell each turn, each other player draws a card\.?$/, (m, fx) => { fx.watch.push(W('anyCast', 'firstMulticolored', [E('othersDraw')])); return 'the first multicolored spell each turn: the others draw'; }]);
// 81. Mind's Dilation
READ.push([/^whenever an opponent casts their first spell each turn, that player exiles the top card of their library\. if it's a nonland card, you may cast it without paying its mana cost\.?$/, (m, fx) => { fx.watch.push(W('anyCast', 'oppFirstSpell', [E('dilation')])); return "an opponent's first spell each turn: cast their top card free"; }]);
// 82. Semester's End
READ.push([/^exile any number of target creatures and\/or planeswalkers you control\. at the beginning of the next end step, return each of them to the battlefield under its owner's control\. each of them enters with an additional \+1\/\+1 counter on it if it's a creature and an additional loyalty counter on it if it's a planeswalker\.?$/, (m, fx) => { fx.spell.push(E('semester')); return 'your creatures and planeswalkers leave and return at the end step with a counter'; }]);
// 83. Settle the Wreckage
READ.push([/^exile all attacking creatures target player controls\. that player may search their library for that many basic land cards, put those cards onto the battlefield tapped, then shuffle\.?$/, (m, fx) => { fx.spell.push(E('settle')); return "exiles a player's attacking creatures; they get basic lands"; }]);
// 84. Lich-Knights' Conquest
READ.push([/^sacrifice any number of artifacts, enchantments, and\/or tokens\. return that many creature cards from your graveyard to the battlefield\.?$/, (m, fx) => { fx.spell.push(E('conquest')); return 'sacrifice artifacts, enchantments and tokens for creature cards'; }]);
// 85. Cloudstone Curio
READ.push([/^whenever a nonartifact permanent you control enters, you may return another permanent you control that shares a permanent type with it to its owner's hand\.?$/, (m, fx) => { fx.watch.push(W('enter', 'myNonartifactEnters', [E('curio')])); return 'may return a permanent sharing a type with one that entered'; }]);
// 86. Cyberman Patrol
READ.push([/^artifact creatures you control have afflict 3\.?$/, (m, fx) => { S(fx, 'afflictArtifacts', 3); return 'your artifact creatures have afflict 3'; }]);
// 87. Tragic Arrogance
READ.push([/^for each player, you choose from among the permanents that player controls an artifact, a creature, an enchantment, and a planeswalker\. then each player sacrifices all other nonland permanents they control\.?$/, (m, fx) => { fx.spell.push(E('arrogance')); return 'you choose one permanent of each type for every player; the rest are sacrificed'; }]);
// 88. Sundial of the Infinite
READ.push([/^\{1\}, \{t\}: end the turn\. activate only during your turn\.?$/, (m, fx) => { fx.abilities.push({ cost: '{1}', tap: true, effects: [E('endTurn')], text: m[0], costs: { mana: '{1}', tap: true }, minRules: 50, myTurn49: true }); return '{1}, {T}: end the turn (your turn only)'; }]);
// 89. Genesis Chamber
READ.push([/^whenever a nontoken creature enters, if ~ is untapped, that creature's controller creates a 1\/1 colorless myr artifact creature token\.?$/, (m, fx) => { fx.watch.push(W('enter', 'nontokenCreatureUntappedSrc', [E('myr')])); return 'a nontoken creature entering: its controller gets a Myr'; }]);
// 90. Jodah, the Unifier
READ.push([/^legendary creatures you control get \+x\/\+x, where x is the number of legendary creatures you control\.?$/, (m, fx) => { S(fx, 'legendAnthem'); return 'your legendary creatures get +X/+X for each legendary creature'; }]);
READ.push([/^whenever you cast a legendary spell from your hand, exile cards from the top of your library until you exile a legendary nonland card with lesser mana value\. you may cast that card without paying its mana cost\. put the rest on the bottom of your library in a random order\.?$/, (m, fx) => { fx.watch.push(W('anyCast', 'myLegendFromHand', [E('jodah')])); return 'legendary spells from hand cascade into a cheaper legend'; }]);
// 91. Pariah
READ.push([/^all damage that would be dealt to you is dealt to enchanted creature instead\.?$/, (m, fx) => { S(fx, 'pariah'); return 'damage to you is dealt to the enchanted creature instead'; }]);
// 92. Paradox Haze
READ.push([/^at the beginning of enchanted player's first upkeep each turn, that player gets an additional upkeep step after this step\.?$/, (m, fx) => { S(fx, 'enchantPlayer', 'self'); S(fx, 'extraUpkeep'); return "an additional upkeep for the enchanted player"; }]);
// 93. Necroskitter
READ.push([/^whenever a creature an opponent controls with a -1\/-1 counter on it dies, you may return that card to the battlefield under your control\.?$/, (m, fx) => { fx.watch.push(W('leaveBf', 'oppMinusDies', [E('necroskitter')])); return "opponents' creatures with -1/-1 counters that die return under your control"; }]);
// 94. Angel of Destiny
READ.push([/^whenever a creature you control deals combat damage to a player, you and that player each gain that much life\.?$/, (m, fx) => { fx.watch.push(W('allyCombat', 'myCreatureHits', [E('destinyLife')])); fx.watch.push(W('allyAttacks', 'selfAttacks', [E('destinyAttack')])); return 'combat damage: you and that player gain that much life'; }]);
READ.push([/^at the beginning of your end step, if you have at least 15 life more than your starting life total, each player ~ attacked this turn loses the game\.?$/, (m, fx) => { fx.watch.push(W('endStep', 'myEnd', [E('destinyWin')])); return 'at 15 life above your starting total, the players it attacked lose'; }]);
// 95. Fraying Sanity
READ.push([/^at the beginning of each end step, enchanted player mills x cards, where x is the number of cards put into their graveyard from anywhere this turn\.?$/, (m, fx) => { S(fx, 'enchantPlayer', 'opp'); fx.watch.push(W('endStep', 'any', [E('fraying')])); return 'end step: the enchanted player mills as many cards as went to their graveyard'; }]);

Object.assign(MATCH, {
  myEnd: (g, w, s, q, info) => info.p === q.idx,
  oppCasts: (g, w, s, q, info) => info.p !== q.idx && g.opponents(q).some(x => x.idx === info.p),
  nontokenDies: (g, w, s, q, info) => info.to === 'graveyard' && info.o.fx.type.creature && !info.o.token,
  oppActivatesCreatureLand: (g, w, s, q, info) => g.opponents(q).some(x => x.idx === info.p) && (info.o.fx.type.creature || info.o.fx.type.land),
  oppActivatesPermanent: (g, w, s, q, info) => g.opponents(q).some(x => x.idx === info.p) && info.o.zone === 'battlefield' && (info.o.fx.type.creature || info.o.fx.type.land || info.o.fx.type.artifact),
  myNoncreatureCast: (g, w, s, q, info) => info.p === q.idx && !info.o.fx.type.creature,
  odric: (g, w, s, q, info) => info.p === q.idx && (info.os || []).includes(s) && (info.os || []).length >= 4,
  myCastUnderpaid: (g, w, s, q, info) => info.p === q.idx && (info.o.spent37 ?? mv(info.o)) < mv(info.o) ? { ...info, diff50: mv(info.o) - (info.o.spent37 ?? mv(info.o)) } : false,
  myNinjaHits: (g, w, s, q, info) => info.o?.controller === q.idx && g.isA(info.o, 'ninja') && info.target != null,
  oppCreatureDies: (g, w, s, q, info) => info.to === 'graveyard' && info.o.fx.type.creature && info.ctl !== q.idx && g.opponents(q).some(x => x.idx === info.ctl) && !info.o.token,
  mariHit: (g, w, s, q, info) => info.o?.controller === q.idx && info.target != null && ['assassin', 'mercenary', 'rogue'].some(t => g.isA(info.o, t)),
  myCreatureFirstCounters: (g, w, s, q, info) => info.o?.controller === q.idx && info.o.fx.type.creature && info.o.danny50 !== g.turn,
  firstMulticolored: (g, w, s, q, info) => g.colorsOf(info.o).length > 1 && g.castThisTurn(g.players[info.p]).filter((/** @type {any} */ x) => g.colorsOf(x).length > 1).length <= 1,
  oppFirstSpell: (g, w, s, q, info) => g.opponents(q).some(x => x.idx === info.p) && (info.nth || 1) === 1,
  myNonartifactEnters: (g, w, s, q, info) => info.p === q.idx && info.o !== s && !info.o.fx.type.artifact && info.o.fx.type.permanent,
  nontokenCreatureUntappedSrc: (g, w, s, q, info) => !s.tapped && info.o.fx.type.creature && !info.o.token,
  myLegendFromHand: (g, w, s, q, info) => info.p === q.idx && info.from === 'hand' && !!info.o.fx.type.legendary,
  oppMinusDies: (g, w, s, q, info) => info.to === 'graveyard' && info.o.fx.type.creature && (info.o.counters || 0) < 0 && g.opponents(q).some(x => x.idx === info.ctl) && !info.o.token,
  myCreatureHits: (g, w, s, q, info) => info.o?.controller === q.idx && info.o.fx.type.creature && info.target != null && (info.n || 0) > 0,
});
Object.assign(RUN, {
  async gishath(g, p, src, e, ctx) {
    const n = ctx.trig?.n || 0;
    const seen = [];
    for (let k = 0; k < n && p.library.length; k++) seen.push(exileTop(g, p));
    const dinos = seen.filter(o => o.fx.type.creature && (o.fx.subtypes.includes('dinosaur') || o.fx.kw.has('changeling')));
    for (const o of dinos) g.move(o, 'battlefield');
    for (const o of dinos) g.trigger(o, 'etb');
    toBottom(g, p, seen.filter(o => !dinos.includes(o)));
    g.log(`${g.cn(src)} reveals ${seen.length}: ${dinos.length} Dinosaur${dinos.length === 1 ? '' : 's'} onto the battlefield`, { kind: 'minor' });
  },
  async vatImprint(g, p, src, e, ctx) {
    const o = ctx.trig?.o;
    if (!o || o.zone !== 'graveyard') return;
    const cur = (src.vat50 || []).map((/** @type {any} */ i) => g.objects.get(i)).filter((/** @type {any} */ c) => c?.zone === 'exile');
    const better = !cur.length || p.agent.value(g, o) > Math.max(...cur.map((/** @type {any} */ c) => p.agent.value(g, c)));
    if (!(await mayDo(g, p, `${g.cn(src)}: exile ${g.cn(o)} with it?`, better))) return;
    g.move(o, 'exile');
    for (const c of cur) g.move(c, 'graveyard');
    src.vat50 = [o.iid];
    g.log(`${g.cn(src)} exiles ${g.cn(o)}`, { kind: 'minor' });
  },
  async vatToken(g, p, src) {
    const c = (src.vat50 || []).map((/** @type {any} */ i) => g.objects.get(i)).find((/** @type {any} */ x) => x?.zone === 'exile');
    if (!c) return;
    const t = g.createCopy(p, { card: c.card }, true);
    if (t) { t.endExile = true; (g.endSac ||= []).push(t); g.log(`${g.pn(p)} creates a token copy of ${g.cn(c)}; it gains haste`, { kind: 'minor' }); }
  },
  async agitator(g, p, src) {
    for (const q of g.alive()) {
      const cs = q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature);
      if (!cs.length) continue;
      const pick = q.agent.human ? (await g.pickCards(q, cs, 1, `${g.cn(src)}: you may put two +1/+1 counters on a creature (it will be goaded)`))[0] : best(g, q, cs);
      if (!pick) continue;
      pick.counters = (pick.counters || 0) + g.moreCounters(pick, 2, '+1/+1', 'effect', q.idx);
      pick.goaded = { by: p.idx, until: g.turn + g.alive().length };
      g.log(`${g.pn(q)} puts two +1/+1 counters on ${g.cn(pick)}; it is goaded`, { kind: 'minor', rule: '701.15' });
    }
  },
  async purify(g, p, src) {
    const chosen = new Set();
    for (const q of g.order(p.idx).filter((/** @type {any} */ x) => !x.lost)) {
      const pool = g.players.flatMap(x => x.idx === p.idx ? [] : x.battlefield.filter((/** @type {any} */ o) => o.fx.type.artifact || o.fx.type.enchantment));
      const theirs = pool.filter(o => o.controller !== q.idx);
      const pick = q.agent.human ? (await g.pickCards(q, pool, 1, `${g.cn(src)}: you may choose an artifact or enchantment to destroy`))[0] : [...theirs].sort((a, b) => q.agent.value(g, b) - q.agent.value(g, a))[0];
      if (pick) chosen.add(pick);
    }
    for (const o of chosen) if (o.zone === 'battlefield') g.destroy(o);
    g.log(`${g.cn(src)} destroys ${[...chosen].map(o => g.cn(o)).join(', ') || 'nothing'}`, { kind: 'removal' });
  },
  async augury(g, p, src, e) {
    const seen = [];
    for (let k = 0; k < e.n && p.library.length; k++) seen.push(exileTop(g, p));
    const lands = seen.filter(o => o.fx.type.land);
    const land = p.agent.human && lands.length ? (await g.pickCards(p, lands, 1, `${g.cn(src)}: you may put a land onto the battlefield`))[0] : best(g, p, lands);
    if (land) g.move(land, 'battlefield');
    const used = new Set();
    for (const t of ['planeswalker', 'creature', 'artifact', 'enchantment', 'battle', 'sorcery', 'instant']) {
      const pool = seen.filter(o => !used.has(o) && o.zone === 'exile' && !o.fx.type.land && o.fx.type[t]);
      const pick = p.agent.human && pool.length ? (await g.pickCards(p, pool, 1, `${g.cn(src)}: you may cast a ${t} spell without paying its mana cost`))[0] : best(g, p, pool);
      if (pick) { used.add(pick); await castFree(g, p, pick); }
    }
    g.log(`${g.cn(src)}: ${used.size} spell${used.size === 1 ? '' : 's'} cast from among eight exiled cards`, { kind: 'minor' });
  },
  async gauntletCounter(g, p, src) {
    const mine = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.planeswalker || (o.counters || 0) > 0 || Object.values(o.named || {}).some(v => Number(v) > 0));
    const o = best(g, p, mine);
    if (!o) return;
    if (o.fx.type.planeswalker) { o.loyalty++; g.log(`${g.cn(o)} gets an additional loyalty counter`, { kind: 'minor' }); }
    else if ((o.counters || 0) > 0) { o.counters += g.moreCounters(o, 1, '+1/+1', 'effect', p.idx); g.log(`${g.cn(o)} gets an additional +1/+1 counter`, { kind: 'minor' }); }
    else { const k = Object.keys(o.named).find(x => o.named[x] > 0); if (k) o.named[k]++; }
  },
  async gauntletTurn(g, p, src) { p.extraTurns = (p.extraTurns || 0) + 1; g.log(`${g.pn(p)} takes an extra turn after this one (${g.cn(src)})`, { kind: 'minor' }); },
  async wealth(g, p, src, e, ctx, tgt, X) {
    const x = X('X');
    const q = g.opponents(p).sort((a, b) => b.library.length - a.library.length)[0];
    if (!q) return;
    const seen = [];
    for (let k = 0; k < x && q.library.length; k++) seen.push(exileTop(g, q));
    g.log(`${g.pn(q)} exiles ${seen.length} card${seen.length === 1 ? '' : 's'} (${g.cn(src)})`, { kind: 'minor' });
    const ok = seen.filter(o => !o.fx.type.land && mv(o) <= x);
    const picks = p.agent.human ? await g.pickCards(p, ok, 99, `${g.cn(src)}: cast any of these without paying their mana costs`) : [...ok].sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a));
    for (const o of picks) if (o.zone === 'exile') await castFree(g, p, o);
  },
  async odric(g, p) { g.odric50 = { turn: g.turn, by: p.idx }; g.log(`${g.pn(p)} chooses how creatures block this combat`, { kind: 'combat' }); },
  async astral(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (!o || o.zone !== 'battlefield') return;
    for (let k = 0; k < 2; k++) {
      const t = g.createCopy(p, { card: { ...o.card, power: '3', toughness: '3' } }, false);
      if (!t) continue;
      t.fx = { ...t.fx, type: { ...t.fx.type, creature: true }, subtypes: [...t.fx.subtypes, 'dragon'], kw: new Set([...t.fx.kw, 'flying']) };
    }
    g.log(`${g.pn(p)} creates two 3/3 flying Dragon copies of ${g.cn(o)}`, { kind: 'minor' });
  },
  async meldBrisela(g, p, src) {
    const bruna = p.battlefield.find((/** @type {any} */ o) => o.card.name === 'Bruna, the Fading Light' && o.owner === p.idx && o.fx.type.creature);
    if (!bruna || src.zone !== 'battlefield' || src.owner !== p.idx) return;
    g.move(src, 'exile'); g.move(bruna, 'exile');
    const { analyzeCard } = await import('./effects.js');
    const text = 'Flying, first strike, vigilance, lifelink\nYour opponents can\'t cast spells with mana value 3 or less.';
    const card = { name: 'Brisela, Voice of Nightmares', frontName: 'Brisela, Voice of Nightmares', typeLine: 'Legendary Creature — Eldrazi Angel', manaCost: '', cmc: 11, text, fullText: text, power: '9', toughness: '10', keywords: ['Flying', 'First strike', 'Vigilance', 'Lifelink'], produced: [], colorIdentity: ['W'], colors: ['W'], art: src.card.art };
    // @ts-ignore (the card reader's own shape)
    card.fx = analyzeCard(card);
    // (the melded permanent is both cards: an object that stops existing when it leaves, its cards going where it goes)
    const o = g.mk(card, p, { token: true });
    o.zone = 'battlefield'; o.melded50 = [src.iid, bruna.iid]; p.battlefield.push(o); g.entered(o);
    g.log(`${g.pn(p)} melds ${g.cn(src)} and ${g.cn(bruna)} into Brisela, Voice of Nightmares`, { kind: 'cast', p: p.idx, rule: '701.42a' });
  },
  async cellarspawn(g, p, src, e, ctx) {
    const d = ctx.trig?.diff50 || 0;
    const q = g.opponents(p).sort((a, b) => a.life - b.life)[0];
    if (!q || d <= 0) return;
    q.life -= d; g.emit('life', { p: q.idx, d: -d });
    g.log(`${g.pn(q)} loses ${d} life (${g.cn(src)})`, { kind: 'damage' });
  },
  async tinybones(g, p, src, e, ctx) {
    const q = g.players[ctx.trig?.target];
    if (!q) return;
    const pool = q.graveyard.filter((/** @type {any} */ c) => c.fx.type.permanent && !c.fx.type.land);
    const pick = p.agent.human && pool.length ? (await g.pickCards(p, pool, 1, `${g.cn(src)}: you may cast one of these (mana of any type)`))[0] : best(g, p, pool);
    if (!pick) return;
    pick.mayPlay = { p: p.idx, until: g.turn, castOnly: true, anyMana: true };
    const mode = g.castMode(p, pick);
    if (mode) await g.cast(p, pick, { mode });
    if (pick.zone === 'graveyard') pick.mayPlay = null;
  },
  async yuriko(g, p, src) {
    const o = p.library[p.library.length - 1];
    if (!o) return;
    g.move(o, 'hand');
    const n = mv(o);
    g.log(`${g.pn(p)} reveals ${g.cn(o)} and puts it into their hand (${g.cn(src)})`, { kind: 'minor' });
    if (n) for (const q of g.opponents(p)) { q.life -= n; g.emit('life', { p: q.idx, d: -n }); }
  },
  async powerbalance(g, p, src, e, ctx) {
    const o = p.library[p.library.length - 1], theirs = ctx.trig?.o;
    if (!o || !theirs) return;
    if (!(await mayDo(g, p, `${g.cn(src)}: reveal the top card of your library?`, true))) return;
    g.log(`${g.pn(p)} reveals ${g.cn(o)} (${g.cn(src)})`, { kind: 'minor' });
    if (o.fx.type.land || mv(o) !== mv(theirs)) return;
    if (!(await mayDo(g, p, `${g.cn(src)}: cast ${g.cn(o)} without paying its mana cost?`, true))) return;
    g.move(o, 'exile');
    if (!(await castFree(g, p, o, { from50: 'library' })) && o.zone === 'exile') { p.exile.splice(p.exile.indexOf(o), 1); o.zone = 'library'; p.library.push(o); }
  },
  async gwenom(g, p) { p.gwenom50 = g.turn; },
  async mariExile(g, p, src, e, ctx) {
    const o = ctx.trig?.o;
    if (!o || o.zone !== 'graveyard') return;
    g.move(o, 'exile');
    (o.named ||= {}).hit = (o.named.hit || 0) + 1;
    g.log(`${g.cn(o)} is exiled with a hit counter (${g.cn(src)})`, { kind: 'minor' });
  },
  async mariCash(g, p, src, e, ctx) {
    const q = g.players[ctx.trig?.target];
    const c = q?.exile.find((/** @type {any} */ x) => (x.named?.hit || 0) > 0);
    if (!c) return;
    c.named.hit--;
    g.draw(p, 1);
    g.createTreasure(p, src); g.createTreasure(p, src);
    g.log(`${g.pn(p)} removes a hit counter, draws a card and creates two Treasure tokens`, { kind: 'minor' });
  },
  async dannyDraw(g, p, src, e, ctx) { const o = ctx.trig?.o; if (!o || o.danny50 === g.turn) return; o.danny50 = g.turn; g.draw(p, 1); },
  async othersDraw(g, p, src, e, ctx) { for (const q of g.alive()) if (q.idx !== ctx.trig?.p) g.draw(q, 1); },
  async dilation(g, p, src, e, ctx) {
    const q = g.players[ctx.trig?.p];
    if (!q) return;
    const o = exileTop(g, q);
    if (!o) return;
    g.log(`${g.pn(q)} exiles ${g.cn(o)} (${g.cn(src)})`, { kind: 'minor' });
    if (!o.fx.type.land && (await mayDo(g, p, `${g.cn(src)}: cast ${g.cn(o)} without paying its mana cost?`, true))) await castFree(g, p, o);
  },
  async semester(g, p, src) {
    // (the AI takes its creatures with enter abilities and its planeswalkers; a person chooses)
    const pool = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature || o.fx.type.planeswalker);
    const picks = p.agent.human ? await g.pickCards(p, pool, 99, `${g.cn(src)}: exile any number of your creatures and planeswalkers (they return at the end step)`) : pool.filter((/** @type {any} */ o) => o.fx.type.planeswalker || o.fx.etb?.length);
    for (const o of picks) { g.move(o, 'exile'); (g.end50 ||= []).push({ id: 'semester', o: o.iid }); }
    if (picks.length) g.log(`${g.pn(p)} exiles ${picks.map((/** @type {any} */ o) => g.cn(o)).join(', ')} until the end step`, { kind: 'minor' });
  },
  async settle(g, p, src) {
    const q = g.opponents(p).sort((a, b) => b.battlefield.filter((/** @type {any} */ o) => o.attacking != null).length - a.battlefield.filter((/** @type {any} */ o) => o.attacking != null).length)[0];
    if (!q) return;
    const att = q.battlefield.filter((/** @type {any} */ o) => o.attacking != null);
    for (const o of att) g.move(o, 'exile');
    let n = 0;
    for (const c of [...q.library].reverse()) { if (n >= att.length) break; if (c.fx.type.land && c.fx.type.basic) { g.move(c, 'battlefield', { tapped: true }); n++; } }
    shuffleLib(g, q);
    g.log(`${g.cn(src)} exiles ${att.length} attacking creature${att.length === 1 ? '' : 's'}; ${g.pn(q)} gets ${n} basic land${n === 1 ? '' : 's'}`, { kind: 'removal' });
  },
  async conquest(g, p, src) {
    const fodder = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.artifact || o.fx.type.enchantment || o.token).filter((/** @type {any} */ o) => o !== src);
    const cards = [...p.graveyard.filter((/** @type {any} */ c) => c.fx.type.creature)].sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a));
    const sac = p.agent.human ? await g.pickCards(p, fodder, 99, `${g.cn(src)}: sacrifice any number of artifacts, enchantments and tokens`) : [...fodder].sort((a, b) => p.agent.value(g, a) - p.agent.value(g, b)).filter((o, i) => i < cards.length && p.agent.value(g, o) < p.agent.value(g, cards[i]));
    for (const o of sac) g.sacrifice(p, o);
    const back = cards.slice(0, sac.length);
    for (const c of back) g.move(c, 'battlefield');
    for (const c of back) g.trigger(c, 'etb');
    g.log(`${g.pn(p)} sacrifices ${sac.length} and returns ${back.length} creature card${back.length === 1 ? '' : 's'}`, { kind: 'minor' });
  },
  async curio(g, p, src, e, ctx) {
    const o = ctx.trig?.o;
    if (!o) return;
    const types = ['artifact', 'creature', 'enchantment', 'land', 'planeswalker', 'battle'].filter(t => o.fx.type[t]);
    const pool = p.battlefield.filter((/** @type {any} */ x) => x !== o && types.some(t => x.fx.type[t]));
    // (the AI returns a cheap creature with an enter ability, to play it again; a person chooses)
    const ai = pool.filter((/** @type {any} */ x) => x.fx.type.creature && x.fx.etb?.length && mv(x) <= 3 && !x.isCommander).sort((a, b) => mv(a) - mv(b))[0];
    const pick = p.agent.human ? (await g.pickCards(p, pool, 1, `${g.cn(src)}: you may return a permanent that shares a type`))[0] : ai;
    if (pick) { g.move(pick, 'hand'); g.log(`${g.pn(p)} returns ${g.cn(pick)} to their hand (${g.cn(src)})`, { kind: 'minor' }); }
  },
  async arrogance(g, p, src) {
    for (const q of g.alive()) {
      const keep = new Set();
      for (const t of ['artifact', 'creature', 'enchantment', 'planeswalker']) {
        const pool = q.battlefield.filter((/** @type {any} */ o) => !o.fx.type.land && o.fx.type[t]);
        if (!pool.length) continue;
        const pick = p.agent.human ? (await g.pickCards(p, pool, 1, `${g.cn(src)}: the ${t} ${q.name} keeps`))[0] : q === p ? best(g, p, pool) : worst(g, p, pool);
        if (pick) keep.add(pick);
      }
      for (const o of q.battlefield.filter((/** @type {any} */ o) => !o.fx.type.land && !keep.has(o))) g.sacrifice(q, o);
    }
  },
  async endTurn(g, p, src) {
    g.endTurn50 = g.turn;
    for (const it of [...g.stack]) if (it.o && it.o.zone === 'stack' && !it.ability) g.move(it.o, 'exile');
    g.stack.length = 0; g.queue.length = 0;
    for (const q of g.players) for (const o of q.battlefield) Object.assign(o, { attacking: null, blocking: null, blockedBy: [], blocked: false });
    g.log(`${g.pn(p)} ends the turn (${g.cn(src)})`, { kind: 'turn', rule: '725.1' });
  },
  async myr(g, p, src, e, ctx) {
    const q = g.players[ctx.trig?.o?.controller ?? ctx.trig?.p];
    if (!q || q.lost) return;
    const t = g.createToken(q, { k: 'token', p: 1, t: 1, desc: 'colorless myr', kw: [] }, src);
    t.card.typeLine = 'Token Artifact Creature — Myr'; t.fx = { ...t.fx, type: { ...t.fx.type, artifact: true } };
  },
  async jodah(g, p, src, e, ctx) {
    const lim = mv(ctx.trig?.o);
    const seen = [];
    let hit = null;
    while (p.library.length) { const o = exileTop(g, p); seen.push(o); if (o.fx.type.legendary && !o.fx.type.land && mv(o) < lim) { hit = o; break; } }
    toBottom(g, p, seen.filter(o => o !== hit));
    g.log(`${g.cn(src)} exiles ${seen.length} card${seen.length === 1 ? '' : 's'}${hit ? `: ${g.cn(hit)}` : ''}`, { kind: 'minor' });
    if (hit && (await mayDo(g, p, `${g.cn(src)}: cast ${g.cn(hit)} without paying its mana cost?`, true))) { if (!(await castFree(g, p, hit)) && hit.zone === 'exile') toBottom(g, p, [hit]); }
    else if (hit && hit.zone === 'exile') toBottom(g, p, [hit]);
  },
  async necroskitter(g, p, src, e, ctx) {
    const o = ctx.trig?.o;
    if (!o || o.zone !== 'graveyard') return;
    if (!(await mayDo(g, p, `${g.cn(src)}: return ${g.cn(o)} under your control?`, true))) return;
    g.move(o, 'battlefield'); gain(g, p, o, 'perm'); g.trigger(o, 'etb');
  },
  async destinyLife(g, p, src, e, ctx) {
    const n = ctx.trig?.n || 0, q = g.players[ctx.trig?.target];
    for (const x of [p, q]) if (x && !x.lost && n > 0) { const got = g.lifeGain(x, n); x.life += got; g.emit('life', { p: x.idx, d: got }); }
  },
  async destinyAttack(g, p, src, e, ctx) { const t = ctx.trig?.o?.attacking; if (t != null) { if (src.destiny50?.turn !== g.turn) src.destiny50 = { turn: g.turn, who: [] }; src.destiny50.who.push(t); } },
  async destinyWin(g, p, src) {
    if (p.life < (g.startLife ?? 40) + 15 || src.destiny50?.turn !== g.turn) return;
    for (const i of new Set(src.destiny50.who)) { const q = g.players[i]; if (q && !q.lost && !g.cantLose(q)) g.lose(q, `${src.card.name} attacked them`, '104.3e'); }
  },
  async fraying(g, p, src) {
    const q = g.players[src.attachedPlayer50];
    if (!q || q.lost) return;
    const x = q.toGy50?.turn === g.turn ? q.toGy50.n : 0;
    if (x > 0) mill(g, q, x);
  },
});

// ---------- part 3 statics
// Casting bans and costs: Brisela (mana value 3 or less), Ancient Cellarspawn
/** @param {Game} g @param {any} p @param {any} o */
export function castBanMore50(g, p, o) {
  return mv(o) <= 3 && g.opponents(p).some(q => q.battlefield.some((/** @type {any} */ s) => s.fx.s50?.oppCastMax != null && mv(o) <= s.fx.s50.oppCastMax));
}
/** @param {Game} g @param {any} p @param {any} o */
export function costMod50(g, p, o) {
  if (!on50(g)) return 0;
  { const F = flags50(g); if (!F.has('cheaperTribes') && !F.has('cheaperTargeting') && !F.has('commanderTax')) return 0; }
  let d = targetCost50(g, p, o);
  for (const s of p.battlefield) { const r = s.fx.s50?.cheaperTribes; if (r && s !== o && r.what.some((/** @type {string} */ t) => o.fx.subtypes.includes(t) || (o.fx.kw.has('changeling') && o.fx.type.creature))) d -= r.n; }
  return d;
}
// Odric: the attacking player chooses the blocks (here: none)
/** @param {Game} g @param {any} p */
export const odricBlocks50 = (g, p) => on50(g) && g.odric50?.turn === g.turn && g.odric50.by === p.idx;
// Keywords a permanent gives others (Game.hasNow): Mari's deathtouch
/** @param {Game} g @param {any} o @param {string} kw */
export function kwGrant50(g, o, kw) {
  if (!on50(g) || o.zone !== 'battlefield' || !o.fx.type.creature || !flags50(g).has('kwTribes')) return false;
  return g.players[o.controller].battlefield.some((/** @type {any} */ s) => s.fx.s50?.kwTribes?.kw === kw && s.fx.s50.kwTribes.what.some((/** @type {string} */ t) => g.isA(o, t)));
}
// Afflict a permanent gives (combat.js): Cyberman Patrol
/** @param {Game} g @param {any} a */
export function afflict50(g, a) {
  if (!on50(g) || !a.fx.type.artifact || !a.fx.type.creature || !flags50(g).has('afflictArtifacts')) return 0;
  return g.players[a.controller].battlefield.reduce((s, x) => s + (x.fx.s50?.afflictArtifacts || 0), 0);
}
// Jodah: legendary creatures you control get +X/+X
/** @param {Game} g @param {any} o */
export function legendAnthem50(g, o) {
  if (!o.fx.type.legendary || !o.fx.type.creature) return 0;
  const q = g.players[o.controller];
  const n = q.battlefield.filter((/** @type {any} */ s) => s.fx.s50?.legendAnthem).length;
  return n ? n * q.battlefield.filter((/** @type {any} */ c) => c.fx.type.legendary && c.fx.type.creature).length : 0;
}
// Gwenom: play the top card of your library this turn (mana.js topPlayable); spells cast that way cost life
/** @param {Game} g @param {any} p */
export const topPlay50 = (g, p) => on50(g) && p.gwenom50 === g.turn;
// Pariah: damage to its controller is dealt to the enchanted creature instead
/** @param {Game} g @param {any} q @param {number} n @param {any} src */
export function pariah50(g, q, n, src) {
  if (!flags50(g).has('pariah')) return n;
  const a = q.battlefield.find((/** @type {any} */ s) => s.fx.s50?.pariah && s.attachedTo?.zone === 'battlefield');
  if (!a) return n;
  g.log(`${g.cn(a)}: ${n} damage to ${g.pn(q)} is dealt to ${g.cn(a.attachedTo)} instead`, { kind: 'minor', rule: '615.6' });
  g.damageObj(a.attachedTo, n, src, false);
  return 0;
}
// Sundial of the Infinite: the turn was ended
export const ended50 = (/** @type {Game} */ g) => on50(g) && g.endTurn50 === g.turn;
// Fraying Sanity: cards put into a player's graveyard this turn (zones.js move)
/** @param {Game} g @param {any} o */
export function toGy50(g, o) {
  if (!on50(g)) return;
  const q = g.players[o.owner];
  if (q.toGy50?.turn !== g.turn) q.toGy50 = { turn: g.turn, n: 0 };
  q.toGy50.n++;
}
// Ichormoon Gauntlet: the loyalty abilities your planeswalkers have (Game.activatePW and the seats' lists)
/** @param {Game} g @param {any} o */
export function pwGrant50(g, o) {
  if (!on50(g) || !o.fx.type.planeswalker || o.zone !== 'battlefield') return [];
  if (!g.players[o.controller].battlefield.some((/** @type {any} */ s) => s.fx.s50?.gauntletPw)) return [];
  return [{ cost: 0, effects: [{ k: 'proliferate' }], text: 'proliferate.' }, { cost: -12, effects: [E('gauntletTurn')], text: 'take an extra turn after this one.' }];
}
// A melded permanent leaving the battlefield: its two cards go where it goes (713)
/** @param {Game} g @param {any} o @param {string} to */
export function meldLeave50(g, o, to) {
  if (!o.melded50) return;
  for (const iid of o.melded50) { const c = g.objects.get(iid); if (c?.zone === 'exile') g.move(c, to === 'battlefield' ? 'graveyard' : to); }
  o.melded50 = null;
}

// ======================================================================================================================
// Part 4: cards 96 to 131 of the coverage list, and the four with soulbond or target changes (2, 10, 15, 43)
// ======================================================================================================================
// 96. Comeuppance
READ.push([/^prevent all damage that would be dealt to you and planeswalkers you control this turn by sources you don't control\. if damage from a creature source is prevented this way, ~ deals that much damage to that creature\. if damage from a noncreature source is prevented this way, ~ deals that much damage to the source's controller\.?$/, (m, fx) => { fx.spell.push(E('comeuppance')); return 'prevents damage to you this turn and deals it back'; }]);
// 97. Tasha's Hideous Laughter
READ.push([/^each opponent exiles cards from the top of their library until that player has exiled cards with total mana value 20 or greater\.?$/, (m, fx) => { fx.spell.push(E('tasha', { n: 20 })); return 'each opponent exiles cards until mana value 20'; }]);
// 98. Doppelgang
READ.push([/^for each of x target permanents, create x tokens that are copies of that permanent\.?$/, (m, fx) => { fx.spell.push(E('doppelgang')); return 'X token copies of each of X permanents'; }]);
// 99. Repercussion
READ.push([/^whenever a creature is dealt damage, ~ deals that much damage to that creature's controller\.?$/, (m, fx) => { fx.watch.push(W('damaged', 'creatureDamaged', [E('repercussion')])); return "damage to a creature is dealt to its controller too"; }]);
// 100. Firebending Student
READ.push([/^firebending x, where x is ~'s power\.?$/, (m, fx) => { fx.watch.push(W('allyAttacks', 'selfAttacks', [E('firebendPower')])); fx.kw.add('firebending'); return 'firebending X, its power'; }]);
// 101. The Warring Triad
READ.push([/^as long as there are fewer than eight cards in your graveyard, ~ isn't a creature\.?$/, (m, fx) => { S(fx, 'triad', 8); return "not a creature with fewer than eight cards in your graveyard"; }]);
READ.push([/^\{t\}, mill a card: target player adds one mana of any color\.?$/, (m, fx) => { S(fx, 'millMana'); return '{T}, mill a card: one mana of any color'; }]);
// 102. Redoubled Stormsinger
READ.push([/^whenever ~ attacks, for each creature token you control that entered this turn, create a tapped and attacking token that's a copy of that token\. at the beginning of the next end step, sacrifice those tokens\.?$/, (m, fx) => { fx.watch.push(W('allyAttacks', 'selfAttacks', [E('stormsinger')])); return 'attacking: copies of your new creature tokens join the attack'; }]);
// 103. Phyrexian Vindicator
READ.push([/^if damage would be dealt to ~, prevent that damage\. when damage is prevented this way, ~ deals that much damage to any other target\.?$/, (m, fx) => { S(fx, 'vindicator'); return 'damage to it is prevented and dealt to another target'; }]);
// 104. Lathiel
READ.push([/^at the beginning of each end step, if you gained life this turn, distribute up to that many \+1\/\+1 counters among any number of other target creatures\.?$/, (m, fx) => { fx.watch.push(W('endStep', 'any', [E('lathiel')])); return 'end step: +1/+1 counters for the life you gained'; }]);
// 105. Double Major
READ.push([/^copy target creature spell you control, except it isn't legendary if the spell is legendary\.?$/, (m, fx) => { fx.spell.push(E('doubleMajor')); return 'copies a creature spell of yours (not legendary)'; }]);
// 106. Keen Duelist
READ.push([/^at the beginning of your upkeep, you and target opponent each reveal the top card of your library\. you each lose life equal to the mana value of the card revealed by the other player\. you each put the card you revealed into your hand\.?$/, (m, fx) => { fx.watch.push(W('upkeep', 'myUpkeep', [E('duelist')])); return 'upkeep: you and an opponent each draw the top card and lose the other\'s mana value'; }]);
// 107. Thief of Sanity
READ.push([/^whenever ~ deals combat damage to a player, look at the top three cards of that player's library, exile one of them face down, then put the rest into their graveyard\. you may cast that card for as long as it remains exiled, and mana of any type can be spent to cast that spell\.?$/, (m, fx) => { fx.watch.push(W('selfCombat', 'selfHitsPlayer', [E('thief', { n: 3 })])); return 'combat damage: exile one of their top three to cast; the rest to the graveyard'; }]);
// 108. Gríma
READ.push([/^whenever ~ deals combat damage to a player, that player exiles cards from the top of their library until they exile an instant or sorcery card\. you may cast that card without paying its mana cost\. then that player puts the exiled cards that weren't cast this way on the bottom of their library in a random order\.?$/, (m, fx) => { fx.watch.push(W('selfCombat', 'selfHitsPlayer', [E('grima')])); return 'combat damage: cast their next instant or sorcery free'; }]);
// 109. Lurking Predators
READ.push([/^whenever an opponent casts a spell, reveal the top card of your library\. if it's a creature card, put it onto the battlefield\. otherwise, you may put that card on the bottom of your library\.?$/, (m, fx) => { fx.watch.push(W('anyCast', 'oppCasts', [E('predators')])); return 'an opponent casting: your top card, a creature, onto the battlefield'; }]);
// 110. Frontier Warmonger
READ.push([/^whenever one or more creatures attack one of your opponents or a planeswalker they control, those creatures gain menace until end of turn\.?$/, (m, fx) => { fx.watch.push(W('youAttack', 'attackMyOpp', [E('warmonger')])); return 'creatures attacking your opponents gain menace'; }]);
// 112. Devastating Onslaught
READ.push([/^create x tokens that are copies of target artifact or creature you control\. those tokens gain haste until end of turn\. sacrifice them at the beginning of the next end step\.?$/, (m, fx) => { fx.spell.push(E('onslaught', { tg: 'ownCreature' })); return 'X hasty token copies until the end step'; }]);
// 113. Satoru
READ.push([/^whenever ~ and\/or one or more other nontoken creatures you control enter, if none of them were cast or no mana was spent to cast them, draw a card\.?$/, (m, fx) => { fx.watch.push(W('enter', 'satoru', [E('drawYou')])); return 'a nontoken creature of yours entering uncast (or for free): draw'; }]);
// 114. Vincent Valentine // Galian Beast
READ.push([/^whenever a creature an opponent controls dies, put a number of \+1\/\+1 counters on ~ equal to that creature's power\.?$/, (m, fx) => { fx.watch.push(W('leaveBf', 'oppCreatureDiesPower', [E('vincent')])); return "counters equal to an opponent's dying creature's power"; }]);
READ.push([/^whenever ~ attacks, you may transform it\.?$/, (m, fx) => { fx.watch.push(W('allyAttacks', 'selfAttacks', [E('mayTransform')])); return 'may transform as it attacks'; }]);
READ.push([/^when ~ dies, return it to the battlefield tapped ?\.?$/, (m, fx) => { fx.watch.push(W('leaveBf', 'selfDies', [E('returnTapped')])); return 'dying, it returns tapped'; }]);
// 115. Orzhov Advokist
READ.push([/^at the beginning of your upkeep, each player may put two \+1\/\+1 counters on a creature they control\. if a player does, creatures that player controls can't attack you or planeswalkers you control until your next turn\.?$/, (m, fx) => { fx.watch.push(W('upkeep', 'myUpkeep', [E('advokist')])); return "upkeep: counters for each player who won't attack you"; }]);
// 116. Hope of Ghirapur
READ.push([/^sacrifice ~: until your next turn, target player who was dealt combat damage by ~ this turn can't cast noncreature spells\.?$/, (m, fx) => { fx.abilities.push({ cost: '', tap: false, effects: [E('hope')], text: m[0], costs: { mana: '', tap: false, sacSelf: true }, sacSelf: true, minRules: 50, only49: { c: 'hopeOk50' } }); fx.watch.push(W('selfCombat', 'selfHitsPlayer', [E('hopeHit')])); return "sacrifice: a player it hit can't cast noncreature spells"; }]);
// 117. Bane of Bala Ged
READ.push([/^whenever ~ attacks, defending player exiles two permanents they control\.?$/, (m, fx) => { fx.watch.push(W('allyAttacks', 'selfAttacks', [E('bane', { n: 2 })])); return 'attacking: the defending player exiles two permanents'; }]);
// 118. Commit // Memory (Commit)
READ.push([/^put target spell or nonland permanent into its owner's library second from the top\.?$/, (m, fx) => { fx.spell.push(E('commit', { tg: 'nonlandOpp' })); return 'a nonland permanent goes second from the top'; }]);
// 119. Ensnared by the Mara
READ.push([/^each opponent faces a villainous choice — they exile cards from the top of their library until they exile a nonland card, then you may cast that card without paying its mana cost, or that player exiles the top four cards of their library and ~ deals damage equal to the total mana value of those exiled cards to that player\.?$/, (m, fx) => { fx.spell.push(E('mara')); return 'villainous choice: you cast their next nonland card, or damage from their top four'; }]);
// 120. Hashaton
READ.push([/^whenever you discard a creature card, you may pay \{2\}\{u\}\. if you do, create a tapped token that's a copy of that card, except it's a 4\/4 black zombie\.?$/, (m, fx) => { fx.watch.push(W('discard', 'myCreatureDiscard', [E('hashaton')])); return 'discarded creatures: pay {2}{U} for a 4/4 Zombie copy'; }]);
// 121. Grievous Wound
READ.push([/^enchanted player can't gain life\.?$/, (m, fx) => { S(fx, 'enchantPlayer', 'opp'); S(fx, 'noGainEnchanted'); return "the enchanted player can't gain life"; }]);
READ.push([/^whenever enchanted player is dealt damage, they lose half their life, rounded up\.?$/, (m, fx) => { fx.watch.push(W('playerDamaged50', 'enchantedPlayerHit', [E('halfLife')])); return 'damage to them: they lose half their life'; }]);
// 122. Songbirds' Blessing
READ.push([/^whenever enchanted creature attacks, reveal cards from the top of your library until you reveal an aura card\. you may put that card onto the battlefield\. if you don't, put it into your hand\. put the rest on the bottom of your library in a random order\.?$/, (m, fx) => { fx.watch.push(W('allyAttacks', 'enchantedAttacks', [E('songbirds')])); return 'the enchanted creature attacking finds an Aura'; }]);
// 123. Killian
READ.push([/^spells you cast that target a creature cost \{2\} less to cast\.?$/, (m, fx) => { S(fx, 'cheaperTargeting', 2); return 'spells targeting a creature cost {2} less'; }]);
// 124. Lord of the Void
READ.push([/^whenever ~ deals combat damage to a player, exile the top seven cards of that player's library, then put a creature card from among them onto the battlefield under your control\.?$/, (m, fx) => { fx.watch.push(W('selfCombat', 'selfHitsPlayer', [E('lordVoid', { n: 7 })])); return 'combat damage: a creature from their top seven is yours'; }]);
// 125. Squirrel Nest
READ.push([/^enchanted land has "\{t\}: create a 1\/1 green squirrel creature token\."$/, (m, fx) => { S(fx, 'grantEnchanted', { effects: [{ k: 'token', n: 1, p: 1, t: 1, desc: 'green squirrel', kw: [] }], text: '{T}: Create a 1/1 green Squirrel creature token.' }); return 'the enchanted land makes Squirrels'; }]);
// 126. Ghostway
READ.push([/^exile each creature you control\. return those cards to the battlefield under their owner's control at the beginning of the next end step\.?$/, (m, fx) => { fx.spell.push(E('ghostway')); return 'your creatures leave and return at the end step'; }]);
// 127. Counterbalance
READ.push([/^whenever an opponent casts a spell, you may reveal the top card of your library\. if you do, counter that spell if it has the same mana value as the revealed card\.?$/, (m, fx) => { fx.watch.push(W('anyCast', 'oppCasts', [E('counterbalance')])); return "counters an opponent's spell with your top card's mana value"; }]);
// 128. Reckless Endeavor
READ.push([/^roll two d12 and choose one result\. ~ deals damage equal to that result to each creature\. then create a number of treasure tokens equal to the other result\.?$/, (m, fx) => { fx.spell.push(E('endeavor')); return 'two d12: damage to each creature and Treasures'; }]);
// 129. Esior
READ.push([/^spells your opponents cast that target one or more commanders you control cost \{3\} more to cast\.?$/, (m, fx) => { S(fx, 'commanderTax', 3); return 'opponents\' spells targeting your commanders cost {3} more'; }]);
// 130. Selective Obliteration
READ.push([/^each player chooses a color\. then exile each permanent unless it's colorless or it's only the color its controller chose\.?$/, (m, fx) => { fx.spell.push(E('obliteration')); return 'each player keeps one color; the rest is exiled'; }]);
// 131. Nest of Scarabs
READ.push([/^whenever you put one or more -1\/-1 counters on a creature, create that many 1\/1 black insect creature tokens\.?$/, (m, fx) => { fx.watch.push(W('minusPut50', 'iPutMinus', [E('scarabs')])); return '-1/-1 counters you put make Insects'; }]);
// 2. Hydroelectric Specimen
READ.push([/^when ~ enters, you may change the target of target instant or sorcery spell with a single target to ~\.?$/, (m, fx) => { (fx.etb50 ||= []).push(E('redirectSelf', { single: true })); return 'may change the single target of an instant or sorcery to itself'; }]);
// 10. Spellskite
READ.push([/^\{u\/p\}: change a target of target spell or ability to ~\.?$/, (m, fx) => { fx.abilities.push({ cost: '{U/P}', tap: false, effects: [E('redirectSelf', { single: false })], text: m[0], costs: { mana: '{U/P}', tap: false }, minRules: 50, skite50: true }); return '{U/P}: change a target of a spell or ability to it'; }]);
// 15, 43. Soulbond (Deadeye Navigator, Tandem Lookout)
READ.push([/^soulbond$/, (m, fx) => { S(fx, 'soulbond'); fx.watch.push(W('enter', 'soulbondPair', [E('pair')])); return 'soulbond'; }]);
READ.push([/^as long as ~ is paired with another creature, each of those creatures has "\{1\}\{u\}: exile ~, then return it to the battlefield under your control\."$/, (m, fx) => { S(fx, 'pairGrant', { effects: [E('blinkSelf')], cost: '{1}{U}', text: '{1}{U}: Exile this creature, then return it to the battlefield under your control.' }); return 'paired creatures have "{1}{U}: exile and return it"'; }]);
READ.push([/^as long as ~ is paired with another creature, each of those creatures has "whenever ~ deals damage to an opponent, draw a card\."$/, (m, fx) => { fx.watch.push(W('playerDamaged50', 'pairHitsOpp', [E('drawYou')])); fx.watch.push(W('allyCombat', 'pairHitsOppCombat', [E('drawYou')])); return 'paired creatures draw when they deal damage to an opponent'; }]);

Object.assign(MATCH, {
  creatureDamaged: (g, w, s, q, info) => info.o?.fx.type.creature && (info.n || 0) > 0,
  attackMyOpp: (g, w, s, q, info) => (info.os || []).some((/** @type {any} */ o) => o.attacking != null && g.opponents(q).some(x => x.idx === o.attacking)),
  satoru: (g, w, s, q, info) => info.p === q.idx && info.o.fx.type.creature && !info.o.token && (!info.o.wasCast || (info.o.spent37 || 0) === 0),
  oppCreatureDiesPower: (g, w, s, q, info) => info.to === 'graveyard' && info.o.fx.type.creature && g.opponents(q).some(x => x.idx === info.ctl) ? { ...info, power50: g.power(info.o) } : false,
  selfDies: (g, w, s, q, info) => info.o === s && info.to === 'graveyard',
  myCreatureDiscard: (g, w, s, q, info) => info.p === q.idx && info.o?.fx.type.creature,
  enchantedPlayerHit: (g, w, s, q, info) => s.attachedPlayer50 != null && info.target === s.attachedPlayer50 && (info.n || 0) > 0,
  enchantedAttacks: (g, w, s, q, info) => !!s.attachedTo && info.o === s.attachedTo,
  iPutMinus: (g, w, s, q, info) => info.by === q.idx && (info.n || 0) > 0,
  soulbondPair: (g, w, s, q, info) => info.p === q.idx && info.o.fx.type.creature && (info.o === s || !s.pair50) && !info.o.pair50,
  pairHitsOpp: (g, w, s, q, info) => !info.combat && pairOf(g, s, info.o) && info.target != null && g.opponents(q).some(x => x.idx === info.target),
  pairHitsOppCombat: (g, w, s, q, info) => pairOf(g, s, info.o) && info.target != null && g.opponents(q).some(x => x.idx === info.target),
});
// Whether o is s or the creature paired with s
/** @param {Game} g @param {any} s @param {any} o */
function pairOf(g, s, o) { return !!o && !!s.pair50 && (o === s || o.iid === s.pair50); }
Object.assign(RUN, {
  async comeuppance(g, p, src) { (p.shield50 ||= []).push({ kind: 'comeuppance', turn: g.turn, card: src.card.name, back: src.iid }); g.log(`${g.pn(p)} prevents the damage others would deal them this turn (${g.cn(src)})`, { kind: 'minor' }); },
  async tasha(g, p, src, e) {
    for (const q of g.opponents(p)) { let tot = 0, n = 0; while (tot < e.n && q.library.length) { const o = exileTop(g, q); tot += mv(o); n++; } g.log(`${g.pn(q)} exiles ${n} cards (${g.cn(src)})`, { kind: 'minor' }); }
  },
  async doppelgang(g, p, src, e, ctx, tgt, X) {
    const x = X('X');
    const picks = [...p.battlefield.filter((/** @type {any} */ o) => !o.fx.type.land)].sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a)).slice(0, x);
    for (const o of picks) for (let k = 0; k < x; k++) g.createCopy(p, o, false);
    g.log(`${g.pn(p)} creates ${x} copies of ${picks.length} permanent${picks.length === 1 ? '' : 's'} (${g.cn(src)})`, { kind: 'minor' });
  },
  async repercussion(g, p, src, e, ctx) { const o = ctx.trig?.o, q = o && g.players[o.controller]; if (q && !q.lost) g.damagePlayer(q, ctx.trig.n, src, false); },
  async firebendPower(g, p, src) {
    const n = Math.max(0, g.power(src));
    for (let k = 0; k < n; k++) p.pool.push({ colors: ['R'] });
    if (n) g.log(`${g.cn(src)}: firebending ${n} adds ${'{R}'.repeat(n)} (until end of combat)`, { kind: 'minor', rule: '702.189a' });
  },
  async stormsinger(g, p, src) {
    const toks = p.battlefield.filter((/** @type {any} */ o) => o.token && o.fx.type.creature && o.enteredTurn === g.turn && o !== src);
    for (const t of toks) {
      const c = g.createCopy(p, t, false);
      if (!c) continue;
      c.tapped = true; c.attacking = src.attacking; c.blockedBy = []; c.blocked = false;
      (g.endSac ||= []).push(c);
    }
    if (toks.length) g.log(`${g.cn(src)}: ${toks.length} token cop${toks.length === 1 ? 'y' : 'ies'} attacking`, { kind: 'combat' });
  },
  async lathiel(g, p, src) {
    const n = p.gainedTurn === g.turn ? p.gainedAmt || 0 : 0;
    const o = best(g, p, p.battlefield.filter((/** @type {any} */ c) => c.fx.type.creature && c !== src));
    if (!n || !o) return;
    o.counters = (o.counters || 0) + g.moreCounters(o, n, '+1/+1', 'effect', p.idx);
    g.log(`${g.cn(src)} puts ${n} +1/+1 counter${n === 1 ? '' : 's'} on ${g.cn(o)}`, { kind: 'minor' });
  },
  async doubleMajor(g, p, src) {
    const it = [...g.stack].reverse().find((/** @type {any} */ x) => !x.ability && x.p === p && x.o?.fx.type.creature && x.o !== src);
    if (!it) return;
    const t = g.createCopy(p, { card: { ...it.o.card, typeLine: (it.o.card.typeLine || '').replace(/^Legendary /, '') } }, false);
    if (t) { t.fx = { ...t.fx, type: { ...t.fx.type, legendary: false } }; g.log(`${g.pn(p)} copies ${g.cn(it.o)} (${g.cn(src)})`, { kind: 'minor' }); }
  },
  async duelist(g, p, src) {
    const q = g.opponents(p).sort((a, b) => a.life - b.life)[0];
    if (!q) return;
    const a = p.library[p.library.length - 1], b = q.library[q.library.length - 1];
    if (a) g.move(a, 'hand'); if (b) g.move(b, 'hand');
    const la = mv(b), lb = mv(a);
    if (la) { p.life -= la; g.emit('life', { p: p.idx, d: -la }); }
    if (lb) { q.life -= lb; g.emit('life', { p: q.idx, d: -lb }); }
    g.log(`${g.pn(p)} reveals ${a ? g.cn(a) : 'nothing'}, ${g.pn(q)} reveals ${b ? g.cn(b) : 'nothing'} (${g.cn(src)})`, { kind: 'minor' });
  },
  async thief(g, p, src, e, ctx) {
    const q = g.players[ctx.trig?.target];
    if (!q) return;
    const top = q.library.slice(-e.n).reverse();
    if (!top.length) return;
    const pick = p.agent.human ? (await g.pickCards(p, top, 1, `${g.cn(src)}: exile one face down (you may cast it)`))[0] || best(g, p, top) : best(g, p, top.filter((/** @type {any} */ c) => !c.fx.type.land)) || top[0];
    for (const c of top) if (c !== pick) g.move(c, 'graveyard');
    g.move(pick, 'exile'); pick.hiddenExile = true;
    pick.mayPlay = { p: p.idx, until: Infinity, castOnly: true, anyMana: true };
    g.log(`${g.pn(p)} exiles a card of ${g.pn(q)}'s face down (${g.cn(src)})`, { kind: 'minor' });
  },
  async grima(g, p, src, e, ctx) {
    const q = g.players[ctx.trig?.target];
    if (!q) return;
    const seen = [];
    let hit = null;
    while (q.library.length) { const o = exileTop(g, q); seen.push(o); if (o.fx.type.instant || o.fx.type.sorcery) { hit = o; break; } }
    if (hit && (await mayDo(g, p, `${g.cn(src)}: cast ${g.cn(hit)} without paying its mana cost?`, true))) await castFree(g, p, hit);
    toBottom(g, q, seen.filter(o => o.zone === 'exile'));
  },
  async predators(g, p, src) {
    const o = p.library[p.library.length - 1];
    if (!o) return;
    g.log(`${g.pn(p)} reveals ${g.cn(o)} (${g.cn(src)})`, { kind: 'minor' });
    if (o.fx.type.creature) { g.move(o, 'battlefield'); g.trigger(o, 'etb'); return; }
    if (await mayDo(g, p, `${g.cn(src)}: put ${g.cn(o)} on the bottom of your library?`, o.fx.type.land && p.battlefield.filter((/** @type {any} */ x) => x.fx.type.land).length >= 5)) toBottom(g, p, [o]);
  },
  async warmonger(g, p, src, e, ctx) {
    for (const o of ctx.trig?.os || []) if (o.zone === 'battlefield' && o.attacking != null && g.opponents(p).some(x => x.idx === o.attacking)) o.tempKw = new Set([...(o.tempKw || []), 'menace']);
  },
  async onslaught(g, p, src, e, ctx, tgt, X) {
    const o = tgt?.obj, x = X('X');
    if (!o || o.zone !== 'battlefield') return;
    for (let k = 0; k < x; k++) { const t = g.createCopy(p, o, true); if (t) (g.endSac ||= []).push(t); }
    g.log(`${g.pn(p)} creates ${x} hasty copies of ${g.cn(o)}, sacrificed at the end step`, { kind: 'minor' });
  },
  async vincent(g, p, src, e, ctx) {
    const n = Math.max(0, ctx.trig?.power50 || 0);
    if (!n || src.zone !== 'battlefield') return;
    src.counters = (src.counters || 0) + g.moreCounters(src, n, '+1/+1', 'effect', p.idx);
  },
  async mayTransform(g, p, src) {
    if (src.zone !== 'battlefield' || !(await mayDo(g, p, `${g.cn(src)}: transform it?`, g.power(src) < 6))) return;
    await g.doEffect(p, src, { k: 'transform' }, {}, 0);
  },
  async returnTapped(g, p, src, e, ctx) { const o = ctx.trig?.o; if (o?.zone === 'graveyard') { g.move(o, 'battlefield', { tapped: true }); g.trigger(o, 'etb'); } },
  async advokist(g, p, src) {
    for (const q of g.alive()) {
      const cs = q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature);
      if (!cs.length) continue;
      const yes = q === p || (q.agent.human ? await mayDo(g, q, `${g.cn(src)}: put two +1/+1 counters on a creature? (then your creatures can't attack ${p.name} until their next turn)`, false) : g.opponents(q).length > 1);
      if (!yes) continue;
      const o = q.agent.human ? (await g.pickCards(q, cs, 1, `${g.cn(src)}: the creature that gets two +1/+1 counters`))[0] || best(g, q, cs) : best(g, q, cs);
      o.counters = (o.counters || 0) + g.moreCounters(o, 2, '+1/+1', 'effect', q.idx);
      if (q !== p) q.advokist50 = { target: p.idx, from: g.turn };
      g.log(`${g.pn(q)} puts two +1/+1 counters on ${g.cn(o)}${q !== p ? `; their creatures can't attack ${g.pn(p)} until ${g.pn(p)}'s next turn` : ''}`, { kind: 'minor' });
    }
  },
  async hopeHit(g, p, src, e, ctx) { if (src.hope50?.turn !== g.turn) src.hope50 = { turn: g.turn, who: [] }; src.hope50.who.push(ctx.trig?.target); },
  async hope(g, p, src) {
    const who = src.hope50?.turn === g.turn ? src.hope50.who : [];
    const q = g.players[who.find((/** @type {number} */ i) => g.opponents(p).some(x => x.idx === i)) ?? -1];
    if (!q) return;
    q.hope50 = { by: p.idx, from: g.turn };
    g.log(`${g.pn(q)} can't cast noncreature spells until ${g.pn(p)}'s next turn`, { kind: 'minor' });
  },
  async bane(g, p, src, e) {
    const q = g.players[src.attacking];
    if (!q || q.lost) return;
    const pool = [...q.battlefield];
    const picks = q.agent.human ? await g.pickCards(q, pool, e.n, `${g.cn(src)}: exile two permanents you control`) : [...pool].sort((a, b) => q.agent.value(g, a) - q.agent.value(g, b)).slice(0, e.n);
    for (const o of picks.slice(0, e.n)) g.move(o, 'exile');
    g.log(`${g.pn(q)} exiles ${picks.slice(0, e.n).map((/** @type {any} */ o) => g.cn(o)).join(', ')} (${g.cn(src)})`, { kind: 'removal' });
  },
  async commit(g, p, src, e, ctx, tgt) {
    const o = tgt?.obj;
    if (!o || o.zone !== 'battlefield') return;
    g.move(o, 'library');
    // (rules 60, fuzz seed 7049) a commander its owner sent to the command zone instead stays there: before, it was
    // put into the library too (and the library's top card taken out)
    if (g.rules >= 60 && o.zone !== 'library') return;
    const L = g.players[o.owner].library;
    L.splice(L.indexOf(o), 1); L.splice(Math.max(0, L.length - 1), 0, o);
    g.log(`${g.cn(o)} is put into its owner's library second from the top`, { kind: 'removal' });
  },
  async mara(g, p, src) {
    for (const q of g.opponents(p)) {
      // (the opponent picks the lesser evil: the damage when their life is high, otherwise a free spell for you)
      const takeDamage = q.agent.human ? await mayDo(g, q, `${g.cn(src)}: take damage from your top four cards (otherwise ${p.name} casts your next nonland card free)?`, q.life > 20) : q.life > 20;
      if (takeDamage) {
        const four = []; for (let k = 0; k < 4 && q.library.length; k++) four.push(exileTop(g, q));
        const n = four.reduce((s, o) => s + mv(o), 0);
        g.log(`${g.pn(q)} exiles four cards`, { kind: 'minor' });
        if (n) g.damagePlayer(q, n, src, false);
      } else {
        let hit = null;
        while (q.library.length) { const o = exileTop(g, q); if (!o.fx.type.land) { hit = o; break; } }
        if (hit) await castFree(g, p, hit);
      }
    }
  },
  async hashaton(g, p, src, e, ctx) {
    const c = ctx.trig?.o;
    if (!c) return;
    // (rules 56) {U} is one pip that blue pays: [['U']] (before, ['U'] made the payment planner throw; fuzz seed 90039)
    const plan = g.planPayment(p, { generic: 2, pips: g.rules >= 56 ? [['U']] : ['U'], x: 0 });
    if (!plan || !(await mayDo(g, p, `${g.cn(src)}: pay {2}{U} for a 4/4 Zombie copy of ${g.cn(c)}?`, true))) return;
    g.commitPayment(p, plan);
    const t = g.createCopy(p, { card: { ...c.card, power: '4', toughness: '4', colors: ['B'] } }, false);
    if (t) { t.tapped = true; t.fx = { ...t.fx, subtypes: ['zombie'] }; g.log(`${g.pn(p)} creates a tapped 4/4 Zombie copy of ${g.cn(c)}`, { kind: 'minor' }); }
  },
  async halfLife(g, p, src) {
    const q = g.players[src.attachedPlayer50];
    if (!q || q.lost) return;
    const n = Math.ceil(Math.max(0, q.life) / 2);
    if (n) { q.life -= n; g.emit('life', { p: q.idx, d: -n }); g.log(`${g.pn(q)} loses half their life (${n}, ${g.cn(src)})`, { kind: 'damage' }); }
  },
  async songbirds(g, p, src) {
    const seen = [];
    let hit = null;
    while (p.library.length) { const o = exileTop(g, p); seen.push(o); if (o.fx.type.aura) { hit = o; break; } }
    toBottom(g, p, seen.filter(o => o !== hit));
    if (!hit) return;
    const target = src.attachedTo;
    const onBf = target?.zone === 'battlefield' && (hit.fx.attachBuff?.p || 0) >= 0 && (await mayDo(g, p, `${g.cn(src)}: put ${g.cn(hit)} onto the battlefield (attached to ${g.cn(target)})?`, true));
    if (onBf) { g.move(hit, 'battlefield'); hit.attachedTo = target; } else g.move(hit, 'hand');
  },
  async lordVoid(g, p, src, e, ctx) {
    const q = g.players[ctx.trig?.target];
    if (!q) return;
    const seen = [];
    for (let k = 0; k < e.n && q.library.length; k++) seen.push(exileTop(g, q));
    const c = best(g, p, seen.filter(o => o.fx.type.creature));
    if (c) { g.move(c, 'battlefield'); gain(g, p, c, 'perm'); g.trigger(c, 'etb'); }
    g.log(`${g.cn(src)} exiles seven of ${g.pn(q)}'s cards${c ? `; ${g.cn(c)} enters under ${g.pn(p)}'s control` : ''}`, { kind: 'minor' });
  },
  async ghostway(g, p, src) {
    const cs = p.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature);
    for (const o of cs) { g.move(o, 'exile'); (g.end50 ||= []).push({ id: 'ghostway', o: o.iid }); }
    g.log(`${g.pn(p)} exiles ${cs.length} creature${cs.length === 1 ? '' : 's'} until the end step`, { kind: 'minor' });
  },
  async counterbalance(g, p, src, e, ctx) {
    const spell = ctx.trig?.o, top = p.library[p.library.length - 1];
    if (!spell || !top || spell.zone !== 'stack') return;
    const it = g.stack.find((/** @type {any} */ x) => x.o === spell && !x.ability);
    if (!it || !(await mayDo(g, p, `${g.cn(src)}: reveal the top card of your library?`, true))) return;
    g.log(`${g.pn(p)} reveals ${g.cn(top)} (${g.cn(src)})`, { kind: 'minor' });
    if (mv(top) === mv(spell)) await g.doEffect(p, src, { k: 'counter' }, { targets: [{ spell: it }] }, 0);
  },
  async endeavor(g, p, src) {
    const a = 1 + Math.floor(g.rand() * 12), b = 1 + Math.floor(g.rand() * 12);
    const worth = (/** @type {number} */ d) => g.alive().reduce((s, q) => s + q.battlefield.filter((/** @type {any} */ o) => o.fx.type.creature && g.toughness(o) - o.damage <= d).reduce((t, o) => t + (q === p ? -1 : 1) * q.agent.value(g, o), 0), 0);
    const ask = p.agent.human ? await p.agent.ui?.ask?.(`${g.cn(src)}: rolled ${a} and ${b}. Which result for the damage?`, { buttons: [{ label: String(a), value: 'a', primary: true }, { label: String(b), value: 'b' }] }) : null;
    const dmgFirst = ask ? ask.button !== 'b' : worth(a) + b * 0.6 >= worth(b) + a * 0.6;
    const [d, t] = dmgFirst ? [a, b] : [b, a];
    g.log(`${g.cn(src)}: ${a} and ${b}; ${d} damage to each creature, ${t} Treasures`, { kind: 'removal' });
    for (const q of g.alive()) for (const o of [...q.battlefield]) if (o.fx.type.creature) g.damageObj(o, d, src, false);
    for (let k = 0; k < t; k++) g.createTreasure(p, src);
  },
  async obliteration(g, p, src) {
    const chosen = new Map();
    for (const q of g.alive()) {
      const tally = new Map();
      for (const o of q.battlefield) for (const c of g.colorsOf(o)) tally.set(c, (tally.get(c) || 0) + q.agent.value(g, o));
      const pick = [...tally].sort((a, b) => b[1] - a[1])[0]?.[0] || 'W';
      chosen.set(q.idx, pick);
    }
    const out = g.players.flatMap(q => q.battlefield.filter((/** @type {any} */ o) => { const cs = g.colorsOf(o); return cs.length && !(cs.length === 1 && cs[0] === chosen.get(q.idx)); }));
    for (const o of out) g.move(o, 'exile');
    g.log(`${g.cn(src)} exiles ${out.length} permanent${out.length === 1 ? '' : 's'}`, { kind: 'removal' });
  },
  async scarabs(g, p, src, e, ctx) {
    const n = ctx.trig?.n || 0;
    for (let k = 0; k < n; k++) g.createToken(p, { k: 'token', p: 1, t: 1, desc: 'black insect', kw: [] }, src);
    if (n) g.log(`${g.pn(p)} creates ${n} 1/1 black Insect token${n === 1 ? '' : 's'} (${g.cn(src)})`, { kind: 'minor' });
  },
  async redirectSelf(g, p, src, e) {
    // the spell or ability: the one the AI is answering (spellHint), else the newest opposing one on the stack
    const it = p.agent.spellHint && g.stack.includes(p.agent.spellHint) ? p.agent.spellHint : [...g.stack].reverse().find((/** @type {any} */ x) => x.p !== p && (e.single ? !x.ability && (x.o?.fx.type.instant || x.o?.fx.type.sorcery) : true));
    if (!it || src.zone !== 'battlefield') return;
    const real = (it.targets || []).map((/** @type {any} */ t, /** @type {number} */ i) => ({ t, i })).filter((/** @type {any} */ x) => x.t && !x.t.none && !x.t.spell);
    if (!real.length || (e.single && real.length !== 1)) return;
    if (e.single && !(await mayDo(g, p, `${g.cn(src)}: change the target of ${g.cn(it.o)} to it?`, it.p !== p))) return;
    // (the first target that isn't already it, if it could be targeted by that spell or ability: 115.7)
    const RV = await import('./resolve.js');
    const slot = real.find((/** @type {any} */ x) => x.t.obj !== src && (() => { const eff = (it.effects || [])[x.i]; if (!eff) return true; const lt = RV.legalTargets(g, it.p, eff, it.o); return !lt.objs || lt.objs.includes(src); })());
    if (!slot) return;
    it.targets[slot.i] = { obj: src };
    g.log(`${g.cn(src)} becomes the target of ${g.cn(it.o)}`, { kind: 'minor', rule: '115.7' });
  },
  async pair(g, p, src, e, ctx) {
    if (src.pair50) return;
    const o = ctx.trig?.o;
    const other = o === src ? best(g, p, p.battlefield.filter((/** @type {any} */ c) => c !== src && c.fx.type.creature && !c.pair50)) : o;
    if (!other || other.pair50 || other.zone !== 'battlefield' || !(await mayDo(g, p, `${g.cn(src)}: pair it with ${g.cn(other)}?`, true))) return;
    src.pair50 = other.iid; other.pair50 = src.iid;
    g.log(`${g.cn(src)} is paired with ${g.cn(other)}`, { kind: 'minor', rule: '702.95a' });
  },
  async blinkSelf(g, p, src) { if (src.zone === 'battlefield') { const o = g.blink(src); if (o?.controller != null && o.controller !== p.idx) gain(g, p, o, 'perm'); } },
});

// ---------- part 4 statics
// Damage to a permanent (resolve.js damageObj): Comeuppance (your planeswalkers), Phyrexian Vindicator
/** @param {Game} g @param {any} o @param {number} n @param {any} src */
export function objDamage50(g, o, n, src) {
  if (!on50(g) || n <= 0 || g.noPrevent()) return n;
  const q = g.players[o.controller];
  if (o.fx.type.planeswalker && src && src.controller !== q.idx) {
    const sh = (q.shield50 || []).find((/** @type {any} */ s) => s.kind === 'comeuppance' && s.turn === g.turn);
    if (sh) { comeBack(g, q, n, src, sh); return 0; }
  }
  if (o.fx.s50?.vindicator) {
    g.log(`${g.cn(o)}: ${n} damage is prevented`, { kind: 'minor', rule: '615.1' });
    // (any other target: the opponent closest to losing, the AI's pick)
    const foe = g.opponents(q).sort((a, b) => a.life - b.life)[0];
    if (foe) g.damagePlayer(foe, n, o, false);
    return 0;
  }
  return n;
}
/** @param {Game} g @param {any} q @param {number} n @param {any} src @param {any} sh */
function comeBack(g, q, n, src, sh) {
  const card = g.objects.get(sh.back);
  g.log(`${sh.card} prevents ${n} damage from ${g.cn(src)}`, { kind: 'minor', rule: '615.1' });
  if (!card) return;
  if (src.fx?.type?.creature && src.zone === 'battlefield') g.damageObj(src, n, card, false);
  else { const c = g.players[src.controller]; if (c && !c.lost) g.damagePlayer(c, n, card, false); }
}
/** @param {Game} g @param {any} q @param {number} n @param {any} src */
export function comeuppance50(g, q, n, src) {
  if (!on50(g) || n <= 0 || !src || src.controller === q.idx || g.noPrevent()) return n;
  const sh = (q.shield50 || []).find((/** @type {any} */ s) => s.kind === 'comeuppance' && s.turn === g.turn);
  if (!sh) return n;
  comeBack(g, q, n, src, sh);
  return 0;
}
// Life gain (resolve.js lifeGain): Grievous Wound
/** @param {Game} g @param {any} p */
export const noGain50 = (g, p) => on50(g) && flags50(g).has('noGainEnchanted') && g.players.some(q => q.battlefield.some((/** @type {any} */ s) => s.fx.s50?.noGainEnchanted && s.attachedPlayer50 === p.idx));
// The Warring Triad: a creature only with eight or more cards in its controller's graveyard; its mana mills a card
/** @param {Game} g @param {any} o */
function triad50(g, o) {
  const need = o.fx.s50?.triad;
  if (!need) return;
  const want = g.players[o.controller].graveyard.length >= need;
  if (!o.triad50) { o.fx = { ...o.fx, mana: o.fx.s50.millMana ? { amount: 1, colors: ['W', 'U', 'B', 'R', 'G'], sac: false, mill50: 1 } : o.fx.mana }; o.triad50 = true; }
  if (!!o.fx.type.creature !== want) o.fx = { ...o.fx, type: { ...o.fx.type, creature: want } };
}
// Soulbond: a pair ends when either leaves, stops being a creature or changes sides (702.95b)
/** @param {Game} g @param {any} o */
function unpair50(g, o) {
  if (!o.pair50) return;
  const other = g.objects.get(o.pair50);
  if (!other || other.zone !== 'battlefield' || other.controller !== o.controller || !other.fx.type.creature || !o.fx.type.creature) { if (other?.pair50 === o.iid) other.pair50 = null; o.pair50 = null; }
}
// Abilities paired creatures are granted (Deadeye Navigator)
/** @param {Game} g @param {any} o */
export function pairGranted50(g, o) {
  if (!on50(g) || !o.pair50 || o.zone !== 'battlefield') return [];
  const mate = g.objects.get(o.pair50);
  const grant = (o.fx.s50?.pairGrant) || (mate?.fx.s50?.pairGrant);
  return grant ? [{ cost: grant.cost, tap: false, effects: grant.effects, text: grant.text, costs: { mana: grant.cost, tap: false }, granted50: true }] : [];
}
// Esior and Killian: costs that depend on the spell's targets (the targets the caster gave, else what the card's words
// aim at: Game.cast works the cost out before the targets)
/** @param {Game} g @param {any} p @param {any} o */
export function targetCost50(g, p, o) {
  if (!on50(g)) return 0;
  let d = 0;
  const words = String(o.card?.text || '').toLowerCase();
  const tg = g.castChoice50?.o === o ? g.castChoice50.targets : null;
  const hitsCreature = tg ? tg.some((/** @type {any} */ t) => t?.obj?.fx?.type?.creature) : /\btarget (?:[a-z]+ )?creature\b/.test(words);
  if (hitsCreature) for (const s of p.battlefield) if (s.fx.s50?.cheaperTargeting) d -= s.fx.s50.cheaperTargeting;
  for (const q of g.opponents(p)) {
    const tax = q.battlefield.reduce((a, s) => a + (s.fx.s50?.commanderTax || 0), 0);
    if (tax && tg && tg.some((/** @type {any} */ t) => t?.obj?.isCommander && t.obj.controller === q.idx)) d += tax;
  }
  return d;
}
// Orzhov Advokist and Hope of Ghirapur: what lasts until a player's next turn
/** @param {Game} g @param {any} o @param {number} target */
export function attackBanMore50(g, o, target) {
  const q = g.players[o.controller];
  const a = q?.advokist50;
  if (!a || a.target !== target) return false;
  if (g.active === a.target && g.turn > a.from) { q.advokist50 = null; return false; }
  return true;
}
/** @param {Game} g @param {any} p @param {any} o */
export function hopeBan50(g, p, o) {
  const h = p.hope50;
  if (!h || o.fx.type.creature) return false;
  if (g.active === h.by && g.turn > h.from) { p.hope50 = null; return false; }
  return true;
}

// The Warring Triad: tapped for mana, it mills a card (mana.js commitPayment)
/** @param {Game} g @param {any} p @param {any} s */
export function manaTapped50(g, p, s) { if (on50(g) && s.fx.mana?.mill50) mill(g, p, s.fx.mana.mill50); }
// Spellskite as the AI's answer: an opponent's spell or ability aimed at a permanent of ours that isn't Spellskite
/** @param {Game} g @param {any} q @param {any} item */
export function skiteResponse50(g, q, item) {
  if (!on50(g) || item.p === q) return null;
  const hits = (item.targets || []).filter((/** @type {any} */ t) => t?.obj && t.obj.controller === q.idx && !t.obj.fx.s50?.skite);
  if (!hits.length || !hits.some((/** @type {any} */ t) => q.agent.value(g, t.obj) >= 3)) return null;
  for (const o of q.battlefield) {
    const ab = (o.fx.abilities || []).find((/** @type {any} */ a) => a.skite50);
    if (ab && hits.every((/** @type {any} */ t) => t.obj !== o) && g.canActivate(q, o, ab)) return { kind: 'activate', o, ab, spell: item };
  }
  return null;
}
