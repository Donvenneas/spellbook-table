// Zones (rule 400): moving objects, drawing, milling, searching, entering and leaving the battlefield.
// Split out of engine.js (Round 5, item 176): each function is one of Game's methods, with the game as `g`; Game keeps
// a one-line method that calls it, so nothing else changes.
import * as P71 from './play71.js';
import * as P81 from './play81.js';
import * as P72 from './play72.js';
import * as P73 from './play73.js';
import * as P75 from './play75.js';
import * as P76 from './play76.js';
import * as P67 from './play67.js';
import { oneOf68 } from './play68.js';
import * as P69 from './play69.js';
import { parseCost, COLORS, Abort } from './basics.js';
import * as C50 from './cards50.js';
import * as C51 from './cards51.js';
import { tokenColors65 } from './cards65.js';
import { analyzeCard, needsTarget, condText, droppedSentences } from './effects.js';
import { combosIn, comboState, comboBlocked, cardKey, RESULT_TEXT } from './combos.js';
import { shuffle, esc, makeRng } from './util.js';
import { forbids } from './forbids.js';
import * as K from './kingdomsPlay.js';
import { DUNGEONS, roomEffects, ventureChoices } from './dungeons.js';
import * as R from './replacements.js';
import { refreshLayers40, restoreLayers40 } from './layers.js';
import { militant78 } from './play78.js';

// (Phase 2I) A token's card reading depends only on its text, type line, keywords, power/toughness and the mana it
// makes: tokens made the same way share one reading instead of reading the same text again for every token (a combo
// making hundreds of Treasures). Card readings are shared the same way by every copy of a card in a deck.
const TOKEN_FX = new Map();
export function tokenFx(card) {
  const key = JSON.stringify([card.name, card.typeLine, card.text, card.keywords, card.power, card.toughness, card.produced, card.colors]);
  let fx = TOKEN_FX.get(key);
  if (!fx) { fx = analyzeCard(card); if (TOKEN_FX.size > 500) TOKEN_FX.clear(); TOKEN_FX.set(key, fx); }
  return fx;
}

/** @param {import('./engine.js').Game} g */
// (item 205, rules 17) Things that happen at the same time: a board wipe, one pass of state-based actions, creatures
// returning together. While fn runs, "whenever a creature dies" and "leaves the battlefield" watchers are the ones
// that were on the battlefield before the first permanent left (603.10a: such abilities look back in time), so a
// watcher that leaves in the same event still sees the others go, and the result doesn't depend on the order
// permanents are stored in. Permanents entering together see each other enter (their "enters" watchers are told once
// all of them are there). Replacement effects still apply to each object.
/** @param {import('./engine.js').Game} g @param {() => any} fn */
export function together(g, fn) {
  if (g.rules < 17 || g.batch) return fn();
  /** @type {{ board: any[] | null, entering: any[] }} */
  const b = { board: null, entering: [] };
  g.batch = b;
  try { return fn(); } finally {
    g.batch = null;
    for (const o of b.entering) if (o.zone === 'battlefield') g.entered(o);
  }
}
export function move(g, o, to, opts = {}) {
  const p = g.players[o.owner];
  const from = o.zone;
  // (rules 40) leaving the battlefield, it is its whole card again (layers.js)
  if (from === 'battlefield' && to !== 'battlefield') restoreLayers40(o);
  // (rules 39) a promised gift belongs to the spell and the permanent it becomes, not to a later object
  if (to !== 'battlefield' && o.gift39) o.gift39 = null;
  // (rules 61, 400.7) a new object: Ashling's "times this ability has resolved this turn" starts over
  if (o.ashling61 && to !== from) o.ashling61 = null;
  // (rules 57, rules-judge review of S2-4, 406.3) a face-down exiled card is looked at only while it stays in exile
  if (g.rules >= 57 && from === 'exile' && to !== 'exile' && o.seenBy57 != null) { o.seenBy57 = undefined; o.hiddenExile = false; }
  // Grafdigger's Cage, Soulless Jailer: cards in graveyards (and libraries) can't enter the battlefield
  if (to === 'battlefield' && (from === 'graveyard' || from === 'library') && g.alive().some(q => q.battlefield.some(s => s.fx.gyLock && (from === 'graveyard' || s.fx.gyLock.lib) && (s.fx.gyLock.what === 'permanent' || o.fx.type.creature)))) {
    g.log(`${g.cn(o)} can't enter the battlefield from the ${from}`, { kind: 'minor' });
    return o;
  }
  // (rules 67) "if that creature would die this turn, exile it instead"
  if (from === 'battlefield' && to === 'graveyard' && g.rules >= 67 && (o.exileDies67 === g.turn || (g.rules >= 73 && P73.exAll73(g, o)) || (o.fx.type.creature && P67.dieExile67(g, o)))) { to = 'exile'; o.diedEx72 = g.turn; }
  if (from === 'battlefield' && to === 'graveyard' && g.rules >= 81) to = P81.dieTo81(g, o) || to;
  if (from === 'battlefield' && g.rules >= 72 && P72.only72(o, to)) { to = 'exile'; o.exDies72 = o.exLeaves72 = false; }
  const cos72 = from === 'battlefield' && to === 'graveyard' && g.rules >= 72 && P72.cosmic72(g, o) ? o.controller : null; if (cos72 != null) to = 'exile';
  if (to === 'graveyard' && g.rules >= 69 && (P69.gyExile69(g, o) || (g.rules >= 78 && militant78(g, o)))) to = 'exile';
  if (g.rules >= 71 && to === 'battlefield' && P71.notCast71(g, o)) to = 'exile';
  // Exile-instead replacements decide whether it "dies" at all: Rest in Peace, Yawgmoth's Will (this turn, your
  // cards), and Liesa, Gisa, The Darkness Crystal (opponents' creatures)
  let dieExiler = null;
  // (rules 14) Through the replacement-effect loop (replacements.js): the object's own effects first, then the affected
  // player's choice of order; the event that happens is the final one (so a creature exiled instead never died)
  const r14 = g.rules >= 14 && from !== to;
  if (r14) {
    const ev = R.replace(g, { type: 'move', o, from, to, opts }, R.moveDefs(g, { o }), R.moveScore, g.players[from === 'battlefield' ? o.controller : o.owner]);
    to = ev.to; opts = ev.opts || opts;
  } else {
  if (to === 'graveyard' && !o.fx.shuffleOnGy) {
    if (g.alive().some(q => q.battlefield.some(s => s.fx.rip)) || (!o.token && p.gyExileTurn === g.turn)) to = 'exile';
    else if (from === 'battlefield' && o.fx.type.creature) {
      dieExiler = g.alive().find(q => q.idx !== o.controller && q.battlefield.some(s => s.fx.oppDieExile && (!s.fx.oppDieExile.nontoken || !o.token))) || null;
      if (dieExiler) to = 'exile';
    }
  }
  // God-Eternals: third from the top of the library instead of the graveyard or exile
  if (from === 'battlefield' && (to === 'graveyard' || to === 'exile') && o.fx.godEternal && !o.token && !o.isCommander) { to = 'library'; opts = { ...opts, third: true }; g.log(`${g.cn(o)} is put into its owner's library third from the top`, { kind: 'minor' }); }
  }
  const died = from === 'battlefield' && to === 'graveyard' && o.fx.type.creature;
  // (rules 34, gravestorm 702.69a: permanents put into a graveyard from the battlefield this turn; a new object each
  // time, so a look-ahead copy never shares it)
  if (from === 'battlefield' && to === 'graveyard') g.gyBf34 = { turn: g.turn, n: (g.gyBf34?.turn === g.turn ? g.gyBf34.n : 0) + 1 };
  if (from === 'graveyard') o.discarded34 = 0;
  // (Phase 2D-1) The object as it last existed on the battlefield (608.2h, 603.10a): counters, power and toughness,
  // types and keywords, kept on the card for "if it had counters on it", "its toughness was less than 1"; and every
  // zone change made while a spell or ability resolves or its costs are paid (g.trail) for "if … this way"
  if (from !== to && (g.trail || from === 'battlefield')) {
    const lki = from === 'battlefield'
      ? { counters: o.counters, time: o.timeCounters || 0, named: { ...(o.named || {}) }, minus: !!o.hadMinus, power: g.power(o), toughness: g.toughness(o), types: { ...o.fx.type }, subtypes: [...o.fx.subtypes], kws: ['decayed', 'flying', 'deathtouch', 'lifelink', 'trample', 'haste'].filter(k => g.has(o, k)), controller: o.controller, token: !!o.token }
      : { types: { ...o.fx.type }, subtypes: [...o.fx.subtypes], power: o.fx.type.creature ? g.power(o) : 0, toughness: o.fx.type.creature ? g.toughness(o) : 0 };
    if (from === 'battlefield') o.lki = lki;
    if (g.trail) g.trail.push({ o, from, to, ctl: from === 'battlefield' ? o.controller : o.owner, lki });
  }
  // (item 206: "if you cast it" is about this stay on the stack and the battlefield only)
  if (to !== 'battlefield' && to !== 'stack') o.wasCast = false;
  // (the table animates draws, discards, deaths and exiles; it reads the card's spot before it moves)
  g.emit('move', { iid: o.iid, owner: o.owner, from, to, died, token: !!o.token });
  // A permanent sits on its controller's battlefield, which isn't always its owner's
  // (rules 7) undying and persist granted by another permanent (Mikaeus, the Unhallowed) count as it leaves (603.10a)
  const granted = from === 'battlefield' && g.rules >= 7 ? { undying: g.has(o, 'undying'), persist: g.has(o, 'persist') } : null;
  // (item 205: the battlefield as it was before the first permanent of this event left)
  if (from === 'battlefield' && g.batch && !g.batch.board) g.batch.board = g.players.flatMap(q => (q.lost ? [] : q.battlefield.map(s => ({ s, q: q.idx, fx: s.fx }))));
  const fromArr = from === 'battlefield' ? g.players[o.controller].battlefield : p[from];
  if (Array.isArray(fromArr)) { const i = fromArr.indexOf(o); if (i >= 0) fromArr.splice(i, 1); }
  let snap = null;
  if (from === 'battlefield') {
    // What the permanent was like as it left (undying, persist, modular and "when it leaves" look back at it)
    const ctl = g.players[o.controller];
    snap = { counters: o.counters, minus: !!o.hadMinus, controller: o.controller, blitzed: !!o.blitzed, granted, fx: o.fx };
    ctl.leftTurn = g.turn;
    // (rules 66) Animate Dead and kin: "when this leaves the battlefield, that creature's controller sacrifices it"; off the
    // battlefield it is no Aura with a creature of its own any more
    if (o.animate66) { g.queue.push({ o, effects: [{ k: 'sacThat66', since: 66, ...o.animate66 }], label: 'leaves the battlefield', p: ctl }); o.animate66 = null; o.fx = o.card.fx; }
    for (const w of [...(o.fx.watch || []), ...(g.rules >= 7 ? o.fx.watch7 || [] : [])]) if (w.ev === 'ltb' || (w.ev === 'selfGy' && to === 'graveyard')) g.queue.push({ o, effects: w.effects, label: w.ev === 'ltb' ? 'leaves the battlefield' : 'put into a graveyard', p: ctl });
    // (Phase 2E-4, rules 26) a "when this dies" trigger it gained this turn (Not Dead After All)
    if (died && g.rules >= 26 && o.tempDies26?.turn === g.turn) { g.queue.push({ o, effects: [{ k: 'returnSelf', counters: o.tempDies26.counters || 0, tapped26: o.tempDies26.tapped }], label: 'dies (gained this turn)', p: ctl }); o.tempDies26 = null; }
    // (rules 66) the God-Eternals: a "you may" trigger when it dies or is exiled, not a replacement (effects.js godEternal)
    if (g.rules >= 66 && o.fx.godEternal && !o.token && (to === 'graveyard' || to === 'exile') && (!died || !g.alive().some(q => q.battlefield.some(s => s.fx.noDieCreature)))) g.queue.push({ o, effects: [{ k: 'eternal66', from: to }], label: died ? 'dies trigger' : 'exiled', p: ctl });
    if (died) for (const a of g.attachments(o)) for (const w of a.fx.watch || []) if (w.ev === 'attachedDies') g.queue.push({ o: a, effects: w.effects, label: `${o.card.name} died`, p: g.players[a.controller], trig: { o, p: o.controller } });
    // (rules 62, Sprint 7) Kaya's Ghostform: "When enchanted permanent dies or is put into exile" (effects.js exile62)
    if (!died && to === 'exile' && g.rules >= 62) for (const a of g.attachments(o)) for (const w of a.fx.watch || []) if (w.ev === 'attachedDies' && w.exile62) g.queue.push({ o: a, effects: w.effects, label: `${o.card.name} was exiled`, p: g.players[a.controller], trig: { o, p: o.controller, exile62: true } });
    g.fire('leaveBf', { o, p: o.controller, ctl: o.controller, to });
    o.lastCounters = o.counters;
    g.leaveBattlefield(o);
    o.controller = o.owner;
    // Unearth: a card returned with unearth is exiled instead of going anywhere else (702.84a)
    if (o.unearthed) { o.unearthed = false; if (to !== 'exile') { to = 'exile'; g.log(`${g.cn(o)} is exiled (unearth)`, { kind: 'minor', rule: '702.84a' }); } }
    o.escaped = false;
    o.renowned35 = false;
    // (rules 36, 702.22f) a creature removed from combat leaves its band
    o.band36 = null;
    // (rules 42) detained and harnessed end with the object; an assimilated Borg is its card again (701.72a)
    o.detained42 = null; o.harnessed42 = false; o.lockTurn49 = null;
    // (rules 50) cards50.js marks that belong to the permanent, not the card (400.7)
    if (o.passage50 || o.gauntlet50 || o.triad50) { o.fx = o.card.fx; o.passage50 = null; o.gauntlet50 = false; o.triad50 = false; }
    o.pair50 = null; o.kodama50 = false;
    // (rules 50) a melded permanent's two cards go where it goes (Brisela)
    if (o.melded50) C50.meldLeave50(g, o, to);
    if (o.fxMod67) { o.fx = o.card.fx; o.fxMod67 = false; }
    o.next67 = null; o.fxCopy67 = null; o.addSub67 = null; o.evade67 = null; o.color67 = null; o.noDmg67 = null; o.lure67 = null; o.moreBlk67 = null; o.temp67 = null; o.noBlk67 = null; o.tribute67 = false; o.give67 = null; o.exileDies67 = null; o.hitBy67 = null; o.used67 = null; o.ever67 = null; o.loseAll67 = null; o.hurt67 = null;
    o.set50 = null; o.vow50 = null; o.ice50 = false; o.lage50 = false; o.attachedPlayer50 = null; if (g.rules >= 75) o.enchantsPlayer = null; o.exertTurn50 = null;
    // (rules 47) control and copy effects end with the object
    o.ctl47 = null; o.copy47 = null;
    // (rules 43) living metal's reading, a prepared copy and teamwork end with the object
    if (o.lmFx43) { if (o.fx === o.lmFx43) o.fx = o.lmBase43; o.lmFx43 = null; o.lmBase43 = null; }
    if (o.prepared43) g.unprepare43(o);
    if (o.borg42) { o.borg42 = false; o.fx = o.card.fx; }
    // (rules 41, 702.99c) cards encoded on it stay in exile, no longer encoded
    if (o.encoded41) { for (const c of o.encoded41) if (c.encodedOn41 === o) c.encodedOn41 = null; o.encoded41 = null; }
    if (o.impending) { o.impending = 0; o.fx = o.card.fx; }
    // (item 210, rules 17) What it exiled "until this leaves the battlefield" returns under its owner's control
    // (610.3: a new object, its enter triggers happen; a token is gone; a commander moved to the command zone, or a
    // card cast or moved out of exile since, stays where it is)
    if (o.holds) {
      const held = o.holds;
      o.holds = null;
      for (const iid of held) {
        const c = g.objects.get(iid);
        if (!c || c.zone !== 'exile') continue;
        g.log(`${g.cn(c)} returns to the battlefield now that ${g.cn(o)} is gone`, { kind: 'minor', rule: '610.3' });
        c.mayPlay = null;
        g.move(c, 'battlefield', { under: c.owner });
        g.trigger(c, 'etb');
      }
    }
  }
  if (died) { g.diedTurn = g.turn; if (o.fx.type.creature) g.died65 = { turn: g.turn, n: g.died65?.turn === g.turn ? g.died65.n + 1 : 1 }; g.noteDeath(o, snap); }
  // (rules 34, 702.59a) recover: a creature put into its owner's graveyard from the battlefield triggers the recover
  // cards already there
  if (died && g.rules >= 34) for (const c of p.graveyard) if (c !== o && c.fx.recover) g.queue.push({ o: c, effects: [{ k: 'recover34' }], label: 'recover', p });
  if (dieExiler) {
    const gain = Math.max(0, ...dieExiler.battlefield.map(s => s.fx.oppDieExile?.gain || 0));
    if (gain) { const n = g.lifeGain(dieExiler, gain); dieExiler.life += n; g.emit('life', { p: dieExiler.idx, d: n }); }
    g.log(`${g.cn(o)} is exiled instead of dying`, { kind: 'minor' });
  }
  // Blightsteel Colossus: shuffled into the library instead; Dauthi Voidwalker: opponents' cards are exiled instead
  if (to === 'graveyard' && !o.token) {
    // (rules 14: these replacements were applied above; only the "put into a graveyard from anywhere" trigger is left)
    if (r14) { if (from !== 'battlefield') for (const w of o.fx.watch || []) if (w.ev === 'selfGy') g.queue.push({ o, effects: w.effects, label: 'put into a graveyard', p }); }
    else if (o.fx.shuffleOnGy) { to = 'library'; opts = { ...opts, shuffle: true }; g.log(`${g.cn(o)} is shuffled into its owner's library instead`, { kind: 'minor' }); }
    else if (g.players.some(q => q.idx !== o.owner && !q.lost && q.battlefield.some(s => s.fx.oppGyExile))) to = 'exile';
    // "When ~ is put into a graveyard from anywhere" (Kozilek, Emrakul)
    else if (from !== 'battlefield') for (const w of o.fx.watch || []) if (w.ev === 'selfGy') g.queue.push({ o, effects: w.effects, label: 'put into a graveyard', p });
  }
  // Graveyard watchers: cards leaving your graveyard (Insidious Roots), cards arriving (The Gitrog Monster)
  if (from === 'graveyard' && to !== 'graveyard') g.fire('gyLeave', { o, p: o.owner });
  if (to === 'graveyard' && !o.token && from !== 'graveyard') g.fire('toGy', { o, p: o.owner, from });
  // (rules 50) Fraying Sanity counts the cards put into each graveyard this turn
  if (to === 'graveyard' && from !== 'graveyard') C50.toGy50(g, o);
  if (g.rules >= 73 && to === 'graveyard' && !o.token && o.card.fx && !o.card.fx.type?.instant && !o.card.fx.type?.sorcery) { const q = g.players[o.owner]; q.desc73 = { turn: g.turn, n: (q.desc73?.turn === g.turn ? q.desc73.n : 0) + 1 }; }
  // (rules 44, 700.11) descend: a permanent card put into its owner's graveyard this turn: that player descended
  if (g.rules >= 44 && to === 'graveyard' && !o.token && ['creature', 'artifact', 'enchantment', 'land', 'planeswalker', 'battle'].some(t => o.card.fx?.type?.[t] ?? o.fx.type[t])) g.players[o.owner].descended44 = g.turn;
  // A face-down permanent or spell is turned face up as it goes anywhere else (708.9)
  if (o.faceDown && to !== 'battlefield' && (from === 'battlefield' || from === 'stack')) {
    const hidden = o.card.name;
    g.restoreFace(o);
    g.log(`${esc(hidden)} is revealed: ${g.cn(o)}`, { kind: 'minor', rule: '708.9' });
  }
  // (a bestowed card is a creature card again off the battlefield; a merged permanent's other cards follow it)
  if (o.bestowed && to !== 'battlefield') { o.bestowed = false; o.fx = o.card.fx; }
  if (o.reconfigured) { o.reconfigured = false; o.fx = o.card.fx; }
  if (o.roomUnlocked && from === 'battlefield') { o.roomUnlocked = false; o.fx = o.card.fx; }
  // (Phase 2F-5, rules 27: an Enduring card returned as an enchantment is a creature card again elsewhere)
  if (o.notCreature27 && from === 'battlefield') { o.notCreature27 = false; o.fx = o.card.fx; }
  if (o.mutBase && from === 'battlefield') g.unmerge(o, to);
  // (an adventure or the back of a modal double-faced card is the whole card again anywhere but the stack and battlefield)
  if (o.altFaceOn && to !== 'battlefield' && to !== 'stack') { g.mainFace(o); if (to !== 'exile') o.onAdventure = false; }
  if (o.token && to !== 'battlefield') { o.zone = 'gone'; return o; }
  if (g.rules >= 68) { if (o.mayPlay?.one68) oneOf68(g, o); if (to !== 'stack') { o.gone68 = false; if (to !== 'battlefield') { o.mana68 = null; o.flashed68 = false; } } if (from === 'battlefield') { o.t68 = null; o.att68 = null; o.sacEnd68 = null; o.hexFrom68 = null; o.ever68 = null; o.res68 = null; o.chosenPl68 = null; o.chosenKind68 = null; o.chosenName68 = null; o.mustAt68 = null; } }
  o.mayPlay = null;
  if (to !== 'stack' && to !== 'battlefield') o.disturbed34 = false;
  o.cmdStay = false;
  if (o.isCommander && !opts.stay && ['graveyard', 'exile', 'hand', 'library'].includes(to) && !p.lost) {
    // Rules 5: the owner may choose (903.9). To a graveyard or exile it goes there and the choice is made as a
    // state-based action (Game.commanderChoices); to a hand or library it's a replacement, decided now.
    if (g.rules >= 5 && (to === 'graveyard' || to === 'exile')) o.cmdChoicePending = true;
    else if (g.rules >= 5 && p.agent.commanderToCommandZone && !p.agent.commanderToCommandZone(g, p, o, to)) {
      o.cmdStay = true;
      g.log(`${g.pn(p)} lets ${g.cn(o)} go to their ${to} instead of the command zone`, { kind: 'minor', rule: '903.9b' });
    } else {
      g.log(`${g.cn(o)} returns to ${g.pn(p)}'s command zone`, { rule: to === 'graveyard' || to === 'exile' ? '903.9a' : '903.9b' });
      to = 'command';
    }
  }
  // (rules 48, 718.6) an Attraction going anywhere but the battlefield, exile or the command zone goes to its owner's
  // junkyard instead (a pile in the command zone)
  if (g.rules >= 48 && o.card.lights48 && !['battlefield', 'exile', 'command', 'stack'].includes(to)) { to = 'junkyard48'; p.junkyard48 ||= []; g.log(`${g.cn(o)} goes to ${g.pn(p)}'s junkyard`, { kind: 'minor', rule: '718.6' }); }
  // (rules 50) a permanent entering or leaving changes which cards50.js statics are there
  if (g.rules >= 50 && (to === 'battlefield' || from === 'battlefield')) C50.moved50(g);
  o.zone = to;
  // (rules 68) "exile ~ with three time counters on it" as it finishes resolving
  if (o.time68 && to !== 'stack') { if (to === 'exile') { o.timeCounters = o.time68.n; const q = g.players[o.owner]; if (!(q.suspended || []).includes(o)) (q.suspended ||= []).push(o); } o.time68 = null; }
  if (g.rules >= 67 && to === 'battlefield') o.from67 = from;
  // (rules 68) Dauthi Voidwalker's void counter, Valgavoth's "exiled with"
  if (o.void68) { if (to === 'exile') { o.with67 = o.void68; o.named = { ...(o.named || {}), void: 1 }; } o.void68 = null; }
  if (to === 'battlefield') {
    o.controller = opts.under ?? o.owner; g.players[o.controller].battlefield.push(o);
    // (who it entered under, when that isn't its owner: read when that player leaves the game, 800.4a)
    o.enteredUnder = o.controller !== o.owner ? o.controller : null;
    o.ts = ++g.tsN;
    // (rules 40) Blood Moon, Humility and the like apply as it enters (layers.js), before "enters tapped" and its triggers
    refreshLayers40(g);
    // A battle enters with defense counters, and its controller chooses an opponent to protect it (310.4, 310.5)
    if (o.fx.type.battle && g.rules >= 5) g.battleEnters(o);
    // (a daybound or nightbound permanent makes it day if it's neither; at night a daybound one enters transformed)
    if (g.rules >= 5 && (o.fx.daybound || o.fx.nightbound)) {
      if (!g.dayNight) { g.dayNight = 'day'; g.log('It becomes day', { kind: 'minor', rule: '726.2' }); }
      else if (g.dayNight === 'night' && o.fx.daybound && o.card.backCard) g.flipFace(o);
    }
    // Authority of the Consuls, Blind Obedience: opponents' creatures (and more) enter tapped
    const kinds = { creatures: x => x.fx.type.creature, 'creatures and nonbasic lands': x => x.fx.type.creature || (x.fx.type.land && !x.fx.type.basic), 'artifacts and creatures': x => x.fx.type.creature || x.fx.type.artifact, permanents: () => true, 'nonbasic lands': x => x.fx.type.land && !x.fx.type.basic, artifacts: x => x.fx.type.artifact };
    if (!r14 && g.opponents(g.players[o.controller]).some(q => q.battlefield.some(s => s.fx.oppEnterTapped && kinds[s.fx.oppEnterTapped]?.(o)))) opts = { ...opts, tapped: true };
    // (rules 9) shock, check, fast and reveal lands: tapped unless their condition holds as they enter
    if (g.rules >= 71 && from !== 'battlefield' && !opts.tapped && (P71.tapIn71(g, o) || (g.rules >= 75 && P75.chilled75(g, o)))) opts = { ...opts, tapped: true };
    if (g.rules >= 9 && o.fx.enterCond9 && from !== 'battlefield' && !opts.tapped && g.entersTappedNow(o, g.players[o.controller], opts.payLife)) opts = { ...opts, tapped: true };
    // (rules 50) Multiversal Passage: a basic land type, and 2 life or tapped
    if (g.rules >= 50 && o.fx.s50?.passage && from !== 'battlefield' && C50.passage50(g, o)) opts = { ...opts, tapped: true };
    // (rules 14) Whether it enters tapped, through the replacement-effect loop: an opponent's "enter tapped" (Authority of
    // the Consuls) and your "lands enter untapped" (Amulet of Vigor) both apply, in the order you choose (616.1)
    if (r14) { const ev = R.replace(g, { type: 'enter', o, tapped: !!opts.tapped }, R.enterDefs(g, { o }), R.enterScore, g.players[o.controller]); opts = { ...opts, tapped: ev.tapped, enterDone: true }; }
  }
  else if (to === 'library' && opts.bottom) p.library.unshift(o);
  else if (to === 'library' && opts.third) p.library.splice(Math.max(0, p.library.length - 2), 0, o);
  // (Phase 2D-1: "Nth from the top"; with fewer cards it goes to the bottom, 401.7)
  else if (to === 'library' && opts.fromTop) p.library.splice(Math.max(0, p.library.length - (opts.fromTop - 1)), 0, o);
  else p[to].push(o);
  if (to === 'library' && opts.shuffle) shuffle(p.library, g.rand);
  if (to === 'battlefield' && o.fx.type.land) {
    const q = g.players[o.controller];
    // (rules 64, Sprint 9) lands that entered under each player's control this turn (Smuggler's Share; mana.js landsIn64)
    q.landsIn64 = { turn: g.turn, n: (q.landsIn64?.turn === g.turn ? q.landsIn64.n : 0) + 1 };
    for (const s of q.battlefield) {
      const effects = s.fx.landfallModes ? q.agent.chooseModes(g, q, s, s.fx.landfallModes) : s.fx.landfall;
      if (effects?.length) g.queue.push({ o: s, effects, label: `landfall (${o.card.name})`, p: q, ...(g.rules >= 65 ? { land65: o } : {}) });
    }
    // Bloodghast-style landfall that brings the card back from the graveyard
    for (const s of q.graveyard) if (s.fx.landfall.some(e => e.fromGy)) g.queue.push({ o: s, effects: s.fx.landfall, label: `landfall (${o.card.name})`, p: q, ...(g.rules >= 65 ? { land65: o } : {}) });
  }
  if (to === 'battlefield') {
    o.lore = 0;
    // (a new object: its once-each-turn abilities haven't triggered yet, 400.7)
    if (o.onceUsed) o.onceUsed = '';
    o.tapped = !!opts.tapped; o.sick = true; o.damage = 0; o.usedPW = false;
    o.counters = typeof o.fx.entersCounters === 'number' ? g.moreCounters(o, o.fx.entersCounters) : 0;
    // (rules 65) "with a +1/+1 counter on it for each Zombie card in your graveyard" (Diregraf Colossus)
    if (o.fx.entersDyn65) { const n = g.dynValue(g.players[o.controller], o.fx.entersDyn65, { src: o }); o.counters = n > 0 ? g.moreCounters(o, n) : 0; }
    o.enteredTurn = g.turn;
    const ctl = g.players[o.controller];
    // Amulet of Vigor-style "lands you control enter untapped"
    if (!opts.enterDone && o.fx.type.land && o.tapped && ctl.battlefield.some(s => s.fx.landsUntapped && (typeof s.fx.landsUntapped !== 'object' || g.isA(o, s.fx.landsUntapped.what)))) o.tapped = false;
    // Woe Strider: escapes with counters; the Overlords cast for their impending cost aren't creatures yet
    if (o.escaped && o.fx.escapeCounters) o.counters += g.moreCounters(o, o.fx.escapeCounters);
    if (o.impendingCast && o.fx.impending) {
      o.impendingCast = false;
      o.impending = o.fx.impending.n;
      o.fx = { ...o.card.fx, type: { ...o.card.fx.type, creature: false } };
      g.log(`${g.cn(o)} enters with ${o.impending} time counters (impending): it isn't a creature yet`, { kind: 'minor', rule: '702.176a' });
    }
    // Riot for the team, and "each other creature you control enters with an additional +1/+1 counter"
    let riotK61 = 0;
    if (o.fx.type.creature) for (const s of ctl.battlefield) {
      if (s === o) continue;
      // (rules 61, Sprint 6, 702.136a-b) riot is a choice as it enters, one for each instance: a +1/+1 counter, or haste
      // (riot61). Before, always the counter.
      if (s.fx.teamRiot && !o.token) { if (g.rules >= 61) riot61(g, ctl, o, riotK61++); else o.counters += 1; }
      const tc = s.fx.teamCounter;
      // (Arwen, Master Biomancer: as many as its toughness or power; Giada: one for each Angel already there)
      if (tc?.dynSelf || tc?.perTribe) { if (!tc.tribe || g.isA(o, tc.tribe)) { const k = tc.dynSelf === 'power' ? g.power(s) : tc.dynSelf === 'toughness' ? g.toughness(s) : ctl.battlefield.filter(x => x !== o && x.fx.type.creature && g.isA(x, tc.tribe)).length; if (k > 0) o.counters += g.moreCounters(o, k); } }
      else if (tc && (tc === 'any' || (tc.tribe ? g.isA(o, tc.tribe) : s.chosenType && g.isA(o, s.chosenType)))) o.counters += g.moreCounters(o, 1);
    }
    // (rules 30) a planeswalker enters with its loyalty counters: doublers apply (614.1c)
    if (o.fx.type.planeswalker) { const L0 = parseInt(o.card.loyalty, 10) || 3;
      // (rules 32, 702.150a) Compleated: two fewer loyalty counters for each Phyrexian symbol paid with life
      const L = g.rules >= 32 && o.fx.compleated && o.compleatLife32 ? Math.max(0, L0 - 2 * o.compleatLife32) : L0;
      if (o.compleatLife32 && g.rules >= 32) g.log(`${g.cn(o)} enters with ${L0 - L} fewer loyalty (compleated: life paid for ${o.compleatLife32} Phyrexian symbol${o.compleatLife32 === 1 ? '' : 's'})`, { kind: 'minor', rule: '702.150a' });
      o.compleatLife32 = 0; o.loyalty = g.rules >= 30 ? g.moreCounters(o, L, 'loyalty', 'effect', o.controller) : L; }
    if (g.batch) g.batch.entering.push(o); else g.entered(o);
  }
  if (cos72 != null) P72.cosmicBack72(g, o, cos72);
  if (g.rules >= 75 && to === 'exile') g.fire('exiled75', { o, from, p: o.owner });
  return o;
}
// (rules 61, Sprint 6, 702.136a) Riot granted by Rhythm of the Wild: "You may have this permanent enter with an additional
// +1/+1 counter on it. If you don't, it gains haste." Each instance is its own choice (702.136b), k counts them.
//   a person casting the creature was asked for each instance as the spell resolved (o.riotPicks61[k]);
//   a person whose creature arrives any other way (reanimated, put onto the battlefield) gets the counter now, and is
//   asked at the next state-based check, before anything else happens (riotAsk61, from Game.sba): "haste" there swaps
//   the counter for haste (the move itself can't wait for an answer);
//   the AI: haste when the creature could still attack this turn (its controller's turn, before combat, power above 0,
//   no haste or defender yet), else the counter.
/** @param {import('./engine.js').Game} g @param {any} p @param {any} o @param {number} [k] */
export function riot61(g, p, o, k = 0) {
  const asked = o.riotPicks61?.[k];
  const later = !asked && !!p.agent.human && !!p.agent.riot61Async && !g.sim;
  // (the AI: haste only when the creature would attack this turn: before combat on its turn, and not when every opponent
  // has an untapped creature that would block it, kill it and survive — ai-evaluator S6)
  const walled = () => g.opponents(p).every(q => q.battlefield.some(b => b.fx.type.creature && !b.tapped && g.power(b) >= g.toughness(o) && g.toughness(b) > g.power(o)));
  const pick = asked ?? (later ? 'counter' : g.active === p.idx && ['untap', 'upkeep', 'draw', 'main1'].includes(g.phase) && g.power(o) > 0 && !g.has(o, 'haste') && !g.has(o, 'defender') && !walled() ? 'haste' : 'counter');
  if (pick === 'haste') { (o.permKw ||= new Set()).add('haste'); g.log(`${g.cn(o)} enters with riot: it gains haste`, { kind: 'minor', rule: '702.136a' }); return; }
  const n = g.moreCounters(o, 1);
  o.counters += n;
  if (later) { (g.riotLater61 ||= []).push({ o, ts: o.ts, n, p: p.idx }); return; }
  g.log(`${g.cn(o)} enters with riot: a +1/+1 counter`, { kind: 'minor', rule: '702.136a' });
}
// (rules 61) The riot choices of people whose creatures entered other than by being cast (riot61): asked now
/** @param {import('./engine.js').Game} g */
export async function riotAsk61(g) {
  while (g.riotLater61?.length) {
    const { o, ts, n, p } = g.riotLater61.shift();
    const q = g.players[p];
    if (o.zone !== 'battlefield' || o.ts !== ts || !q) continue;
    const pick = await q.agent.riot61Async(g, q, o);
    if (pick === 'haste' && o.zone === 'battlefield' && o.ts === ts) {
      o.counters = Math.max(0, o.counters - n);
      (o.permKw ||= new Set()).add('haste');
      g.log(`${g.cn(o)} entered with riot: it gains haste`, { kind: 'minor', rule: '702.136a' });
    } else g.log(`${g.cn(o)} entered with riot: a +1/+1 counter`, { kind: 'minor', rule: '702.136a' });
  }
}
// (rules 61, Sprint 6, 303.4a, 702.5a) Can this Aura enchant x by its "Enchant …" words? true or false when the words are
// plain card types or land types ("Enchant Forest", "Enchant creature or planeswalker you control"); null when they
// aren't read here ("Enchant creature card in a graveyard", "Enchant player"), which leaves the old choice alone.
/** @param {import('./engine.js').Game} g @param {any} aura @param {any} x @returns {boolean | null} */
// (ctl: who controls the Aura: its caster while it is cast, as with a card owned by someone else — Gonti, Night Minister)
export function enchantOk61(g, aura, x, ctl = aura.controller) {
  const line = String(aura?.card?.text || '').split('\n').find(l => /^enchant /i.test(l));
  const w = line?.replace(/\s*\(.*$/, '').replace(/^enchant /i, '').trim().toLowerCase();
  if (!w) return null;
  // "Enchant creature with another Aura attached to it" (Daybreak Coronet); "Enchant modified creature" (Lion Umbra:
  // counters, Equipment, or Auras its controller controls, 700.9: the Umbra itself keeps it modified)
  if (w === 'creature with another aura attached to it') return !!x && x.zone === 'battlefield' && !!x.fx.type.creature && g.attachments(x).some((/** @type {any} */ a) => a !== aura && a.fx.type.aura);
  if (w === 'modified creature') return !!x && x.zone === 'battlefield' && !!x.fx.type.creature && ((x.counters || 0) > 0 || Object.values(x.named || {}).some(v => Number(v) > 0)
    || g.attachments(x).some((/** @type {any} */ a) => (a.fx.type.equipment || (a.fx.type.aura && a.controller === x.controller))));
  const m = w.match(/^(.+?)(?: (you control|an opponent controls|you don't control))?$/);
  const words = (m?.[1] || '').split(/,? or |, /).map(s => s.trim()).filter(Boolean);
  const KNOWN = /^(creature|land|artifact|enchantment|planeswalker|permanent|nonland permanent|battle|forest|island|swamp|mountain|plains)$/;
  if (!words.length || !words.every(s => KNOWN.test(s))) return null;
  if (!x || x.zone !== 'battlefield') return false;
  if (m?.[2] === 'you control' && x.controller !== ctl) return false;
  if ((m?.[2] === 'an opponent controls' || m?.[2] === "you don't control") && x.controller === ctl) return false;
  // (a land type needs a land: a changeling has every creature type, not land types, 702.73a)
  return words.some(s => (/^(forest|island|swamp|mountain|plains)$/.test(s) ? !!x.fx.type.land && g.isA(x, s) : g.isA(x, s)));
}
// "Choose a creature type" on resolution: the commonest type among these cards (p's creatures by default)
/** @param {import('./engine.js').Game} g */
export function bestType(g, p, cards = p.battlefield.filter(o => o.fx.type.creature)) {
  const n = {};
  for (const c of cards) for (const s of c.fx.subtypes) n[s] = (n[s] || 0) + 1;
  return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}
// A permanent arrived (cast, put there, or created as a token): "whenever a creature enters" watchers,
// evolve, bloodthirst, and the upkeep keywords that start counting now
/** @param {import('./engine.js').Game} g */
export function entered(g, o) {
  const p = g.players[o.controller];
  // (Phase 2F-1, rules 27: what an effect put onto the battlefield, for a following "they gain haste")
  if (g.touched27) g.touched27.push(o);
  o.monstrous = false;
  // (rules 14) Replacement text this card has that the reader didn't read: said once a game, never applied approximately
  if (g.rules >= 14 && !g.sim) for (const x of R.replacementGaps(o.card, [...(o.fx.unread || []), ...(g.rules < 50 ? o.fx.read50Lines || [] : []), ...droppedSentences(o.card)])) R.gap(g, o.card, x.line, x.why);
  // (rules 50) "enters with" counters read by cards50.js (Dark Depths, 614.1c); tokens enter here without a move
  if (g.rules >= 50) C50.moved50(g);
  C50.entered50(g, o);
  // (rules 51) named counters it enters with (Remote Farm), the name Disruptor Flute names
  C51.entered51(g, o);
  // "Choose a creature type": the commonest type among the controller's creatures (Kindred Discovery, Vanquisher's Banner)
  if (o.fx.chooseType && !o.chosenType) {
    const n = {};
    for (const c of [...p.battlefield, ...p.hand, ...p.library, ...p.command]) if (c.fx.type.creature) for (const s of c.fx.subtypes) n[s] = (n[s] || 0) + 1;
    o.chosenType = Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || 'human';
    g.log(`${g.cn(o)}: ${g.pn(p)} chooses ${esc(o.chosenType)}`, { kind: 'minor' });
  }
  // "As ~ enters, choose a color": the commonest color among the controller's cards (Caged Sun, Heraldic Banner)
  if (o.fx.chooses === 'a color' && !o.chosenColor) {
    const n = {};
    for (const c of [...p.battlefield, ...p.hand, ...p.library, ...p.command]) for (const col of c.card.colors || []) n[col] = (n[col] || 0) + 1;
    o.chosenColor = Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || 'W';
  }
  // (Phase 2F-7, rules 27) A land that chooses a color as it enters makes only that color (and its own, for a Thriving
  // land): the commonest other color among its controller's cards; the land is its printed self again when it leaves
  if (g.rules >= 27 && o.fx.chooseColor27 && o.fx.mana && !o.colorFx27) {
    const not = o.fx.chooseColor27.not;
    const n = {};
    for (const c of [...p.battlefield, ...p.hand, ...p.library, ...p.command]) for (const col of c.card.colors || []) if (col !== not) n[col] = (n[col] || 0) + 1;
    const pick = Object.entries(n).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] || ['W', 'U', 'B', 'R', 'G'].find(c => c !== not) || 'W';
    o.chosenColor = pick; o.colorFx27 = true;
    o.fx = { ...o.fx, mana: { ...o.fx.mana, colors: not ? [not, pick] : [pick] } };
    g.log(`${g.cn(o)}: ${g.pn(p)} chooses ${({ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' })[pick]}`, { kind: 'minor' });
  }
  if (o.fx.kwN?.bloodthirst && g.opponents(p).some(q => q.damagedTurn === g.turn)) o.counters += o.fx.kwN.bloodthirst;
  // (rules 43, 723.3a) "this creature enters prepared"
  if (g.rules >= 43 && o.fx.entersPrepared43) g.prepare43(o);
  // (rules 44) celebration: nonland permanents that entered under this player's control this turn
  if (g.rules >= 44 && !o.fx.type.land) { const q = g.players[o.controller]; q.entered44 = { turn: g.turn, n: (q.entered44?.turn === g.turn ? q.entered44.n : 0) + 1 }; }
  if (g.rules >= 37) {
    // (rules 37) a new object: its exhaust and power-up abilities may be activated again (400.7)
    o.usedOnce37 = null;
    // (702.58a) graft N: enters with N +1/+1 counters
    if (o.fx.graft37) o.counters += g.moreCounters(o, o.fx.graft37);
    // (702.98a) unleash: you may have it enter with a +1/+1 counter (a person was asked as it was cast; else the AI's choice)
    if (o.fx.unleash37) {
      const yes = o.unleashPick37 ?? (p.agent.unleash37 ? p.agent.unleash37(g, p, o) : true);
      o.unleashPick37 = undefined;
      if (yes) { o.counters += g.moreCounters(o, 1); g.log(`${g.cn(o)} is unleashed: a +1/+1 counter (it can't block while it has one)`, { kind: 'minor', rule: '702.98a' }); }
    }
    // (rules 39, 702.174b) a permanent whose gift was promised: "when this enters, if its gift cost was paid, [the gift]"
    if (g.rules >= 39 && o.gift39 && o.fx.gift) g.queue.push({ o, effects: [{ k: 'gift39' }], label: 'gift', p });
    // (702.58a) graft: another creature entering lets each permanent with graft move a +1/+1 counter onto it
    if (o.fx.type.creature) for (const q of g.alive()) for (const s of q.battlefield) if (s !== o && s.fx.graft37 && s.counters > 0) g.queue.push({ o: s, effects: [{ k: 'graft37' }], label: 'graft', p: q, trig: { o } });
  }
  if (o.fx.echo) o.echoDue = true;
  if (o.fx.entersNamed) { const k0 = o.fx.entersNamed.n === 'X' ? 0 : o.fx.entersNamed.n; (o.named ||= {})[o.fx.entersNamed.kind] = g.rules >= 30 ? g.moreCounters(o, k0, o.fx.entersNamed.kind, 'effect', o.controller) : k0; }
  // Everflowing Chalice: a charge counter if it was kicked
  if (o.fx.chargeKick) (o.named ||= {}).charge = o.kicked ? 1 : 0;
  if (o.fx.kwN?.vanishing) o.timeCounters = o.fx.kwN.vanishing === true ? 0 : o.fx.kwN.vanishing;
  if (o.fx.kwN?.fading) o.timeCounters = o.fx.kwN.fading;
  // (rules 63, Sprint 8) "enters tapped with a time counter on it" (Rotating Fireplace)
  if (g.rules >= 63 && o.fx.entersTime63) o.timeCounters = (o.timeCounters || 0) + o.fx.entersTime63;
  if (o.fx.cumulative) o.age = 0;
  // Evolve (702.100): a bigger creature entering under your control grows the evolver
  if (o.fx.type.creature) for (const e of p.battlefield) {
    if (e === o || !(e.fx.kw.has('evolve') || (g.rules >= 76 && P76.evolves76(g, e))) || !e.fx.type.creature) continue;
    if (g.basePower(o.card) > g.power(e) || g.baseToughness(o.card) > g.toughness(e)) { e.counters++; g.log(`${g.cn(e)} evolves`, { kind: 'minor', rule: '702.100a' }); if (g.rules >= 73) P73.evolved73(g, e); }
  }
  if (g.rules >= 67) P67.enters67(g, o);
  g.fire('enter', { o, p: p.idx });
  if (o.token) {
    // (item 389, rules 24) tokens created this turn, for "if you created a token this turn" and "X, where X is …"
    if (p.tokensTurn?.turn !== g.turn) p.tokensTurn = { turn: g.turn, n: 0 };
    p.tokensTurn.n++;
    g.fire('tokenMade', { o, p: p.idx });
  }
}
/** @param {import('./engine.js').Game} g */
export function leaveBattlefield(g, o) {
  // (rules 28, 400.7) counters of every kind stay behind: the object in its new zone is a new object
  // (rules 63, Sprint 8) what its named counters were, for an ability that sacrificed it as a cost (Glittering Stockpile:
  // "where X is the number of stash counters on this artifact", 608.2h)
  if (g.rules >= 63) o.lastNamed63 = o.named ? { ...o.named } : null;
  if (g.rules >= 28) o.named = null;
  // A clone stops being a copy when it leaves (and a crewed vehicle stops being a creature)
  if (o.baseCard) { o.card = o.baseCard; o.fx = o.baseCard.fx; o.baseCard = null; }
  if (o.crewed) { o.fx = o.card.fx; o.crewed = false; }
  // (Phase 2F-7: a land's chosen color is forgotten as it leaves)
  if (o.colorFx27) { o.fx = o.card.fx; o.colorFx27 = false; }
  Object.assign(o, { tapped: false, damage: 0, deathtouched: false, counters: 0, tempP: 0, tempT: 0, tempKw: null, tempProt: null, attachedTo: null, attacking: null, blocking: null, blockedBy: [], blocked: false, stolenBy: null, stolenFrom: null, hadMinus: false, regen: 0, suspected: false, chosenType: null, permKw: null, animPT: null, goaded: null, dashed: false, blitzed: false, warped62: false, echoDue: false, kicked: false, chosenColor: null, level: null, exerted: false });
  // (rules 47, 613.7) control effects that lasted while this permanent stayed end; the newest one still in force decides
  if (g.rules >= 47) for (const q of g.players) for (const s of [...q.battlefield]) {
    if (!s.ctl47?.some((/** @type {any} */ e) => e.kind === 'src' && e.src === o.iid)) continue;
    s.ctl47 = s.ctl47.filter((/** @type {any} */ e) => !(e.kind === 'src' && e.src === o.iid));
    s.stolenBy = s.stolenFrom = null;
    g.ctlApply47(s, `${g.cn(o)} is gone`);
  }
  // Whatever this permanent was holding on to goes back to the player it was taken from (or its owner)
  for (const q of g.players) for (const s of [...q.battlefield]) {
    if (s.stolenBy !== o.iid) continue;
    const back = g.players[s.stolenFrom]?.lost ? g.players[s.owner] : g.players[s.stolenFrom];
    s.stolenBy = s.stolenFrom = null;
    if (!back || back.lost || back === q) continue;
    q.battlefield.splice(q.battlefield.indexOf(s), 1);
    s.controller = back.idx;
    Object.assign(s, { attacking: null, blocking: null, blockedBy: [], blocked: false });
    back.battlefield.push(s);
    g.log(`${g.cn(s)} returns to ${g.pn(back)} now that ${g.cn(o)} is gone`, { kind: 'minor', rule: '611.2a' });
  }
  for (const q of g.players) for (const a of [...q.battlefield]) if (a.attachedTo === o) {
    a.attachedTo = null;
    // (a bestowed Aura becomes a creature again; a reconfigured equipment creature too)
    if (a.bestowed) { g.unbestow(a); continue; }
    if (a.reconfigured) { a.reconfigured = false; a.fx = a.card.fx; continue; }
    if (a.fx.type.aura) { g.move(a, 'graveyard'); g.log(`${g.cn(a)} is put into the graveyard (not attached)`, { rule: '704.5m', kind: 'minor' }); }
  }
}
/** @param {import('./engine.js').Game} g */
export function draw(g, p, n = 1, quiet = false) {
  // (rules 52, FORGE-STUDY F3) "can't draw" rules in one place (forbids.js)
  if (forbids(g, 'draw', { p })) return 0;
  if (g.rules >= 75 && n > 0) n += P75.plusDraw75(g, p);
  if (g.rules >= 69 && n > 0) { n = P69.draws69(g, p, n); if (!n) return 0; }
  if (g.rules >= 14) return draw14(g, p, n, quiet);
  let drawn = 0;
  // Alhammarret's Archive, Teferi's Ageless Insight: every draw but the first in your draw step is doubled
  const firstInStep = g.phase === 'draw' && g.active === p.idx && !(p.drawsThisTurn?.turn === g.turn && p.drawsThisTurn.n);
  if (n > 0 && p.battlefield.some(s => s.fx.drawDouble)) n = firstInStep ? 1 + (n - 1) * 2 : n * 2;
  // Dredge (702.52): an AI pilot with a big library swaps a draw for milling and taking the dredge card back
  if (n === 1 && !p.agent.human && g.turn) {
    const d = p.graveyard.filter(c => c.fx.dredge && p.library.length > c.fx.dredge + 8).sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a))[0];
    if (d && p.agent.value(g, d) >= 2.5) {
      for (let k = 0; k < d.fx.dredge; k++) g.move(p.library[p.library.length - 1], 'graveyard');
      g.move(d, 'hand');
      g.log(`${g.pn(p)} dredges ${g.cn(d)} instead of drawing (mills ${d.fx.dredge})`, { kind: 'minor', rule: '702.52a' });
      return;
    }
  }
  // Underrealm Lich: each draw looks at three, keeps one and puts the rest into the graveyard
  const lich = p.battlefield.some(s => s.fx.lichDraw);
  // Narset, Parter of Veils: an opponent's draws stop after the first each turn
  const capped = g.opponents(p).some(q => q.battlefield.some(s => s.fx.drawCap));
  // Notion Thief: an opponent's extra draws are made by the thief's controller instead
  const thief = !g.inThief && g.opponents(p).find(q => q.battlefield.some(s => s.fx.notionThief));
  for (let i = 0; i < n; i++) {
    if (thief && !(firstInStep && i === 0)) { g.inThief = true; try { g.draw(thief, 1, true); } finally { g.inThief = false; } g.log(`${g.pn(thief)} draws instead of ${g.pn(p)} (Notion Thief)`, { kind: 'minor' }); continue; }
    if (capped && p.drawsThisTurn?.turn === g.turn && p.drawsThisTurn.n >= 1) { g.log(`${g.pn(p)} can't draw more than one card this turn (Narset)`, { kind: 'minor' }); break; }
    if (lich && p.library.length > 3) for (let k = 0; k < 2; k++) g.move(p.library[p.library.length - 2], 'graveyard');
    if (!drawCardNow(g, p, i)) break;
    drawn++;
  }
  if (!quiet && drawn) g.log(`${g.pn(p)} draws ${drawn === 1 ? 'a card' : drawn + ' cards'}`, { kind: 'minor' });
}
// (rules 14) Each card drawn is its own event through the replacement-effect loop (replacements.js drawDefs): drawn
// twice (Alhammarret's Archive), by an opponent instead (Notion Thief), looked at three (Underrealm Lich) or dredged.
// A doubled draw becomes two draws that the same effect doesn't double again (614.5), but other effects still can.
/** @param {import('./engine.js').Game} g */
function draw14(g, p, n, quiet) {
  let drawn = 0, i = 0;
  // (Narset, Parter of Veils: a restriction, not a replacement: an opponent's draws stop after the first each turn)
  const capped = g.opponents(p).some(q => q.battlefield.some(s => s.fx.drawCap));
  const queue = Array.from({ length: Math.max(0, n) }, () => ({ applied: new Set() }));
  for (let guard = 0; queue.length && guard < 400; guard++) {
    const base = queue.shift() || { applied: new Set() };
    const first = g.phase === 'draw' && g.active === p.idx && !(p.drawsThisTurn?.turn === g.turn && p.drawsThisTurn.n);
    const ev = R.replace(g, { type: 'draw', p, first, applied: base.applied }, R.drawDefs(g, { p }), R.drawScore, p);
    const count = ev.count || 1;
    if (ev.instead === 'thief') {
      const q = g.players[ev.thief];
      g.inThief = true; try { g.draw(q, count, true); } finally { g.inThief = false; }
      g.log(`${g.pn(q)} draws instead of ${g.pn(p)} (Notion Thief)`, { kind: 'minor' });
      continue;
    }
    if (ev.instead === 'dredge') {
      const d = ev.dredge;
      for (let k = 0; k < d.fx.dredge; k++) g.move(p.library[p.library.length - 1], 'graveyard');
      g.move(d, 'hand');
      g.log(`${g.pn(p)} dredges ${g.cn(d)} instead of drawing (mills ${d.fx.dredge})`, { kind: 'minor', rule: '702.52a' });
      continue;
    }
    if (count > 1) { for (let k = 0; k < count; k++) queue.unshift({ applied: new Set(ev.applied) }); continue; }
    if (capped && p.drawsThisTurn?.turn === g.turn && p.drawsThisTurn.n >= 1) { g.log(`${g.pn(p)} can't draw more than one card this turn (Narset)`, { kind: 'minor' }); break; }
    // (Phase 2D-8, rules 25) Abundance: the kind the hand lacks (a land when it has none and fewer than eight lands are
    // out; a person gets nonland, as the choice isn't asked yet)
    const pick73 = g.rules >= 73 && ev.instead === 'abundance' && p.agent.human ? p.battlefield.find((/** @type {any} */ x) => (x.fx.st67 || []).some((/** @type {any} */ y) => y.s === 'abund73'))?.pick73 || 'nonland' : null;
    if (ev.instead === 'abundance' && pick73 !== 'no replacement') {
      const lands = p.hand.filter(c => c.fx.type.land).length + p.battlefield.filter(c => c.fx.type.land).length;
      const kind = pick73 ? pick73 === 'land' : !p.agent.human && p.hand.filter(c => c.fx.type.land).length === 0 && lands < 8;
      const revealed = [];
      let got = null;
      while (p.library.length) { const c = p.library.pop(); if (!!c.fx.type.land === kind) { got = c; break; } revealed.push(c); }
      if (got) { got.zone = 'library'; p.library.push(got); g.move(got, 'hand'); }
      p.library.unshift(...revealed.reverse());
      g.log(`${g.pn(p)} reveals cards until a ${kind ? 'land' : 'nonland'} card instead of drawing (Abundance)${got ? `: ${g.cn(got)}` : ''}; ${revealed.length} to the bottom`, { kind: 'minor' });
      continue;
    }
    if (ev.instead === 'lich' && p.library.length > 3) for (let k = 0; k < 2; k++) g.move(p.library[p.library.length - 2], 'graveyard');
    if (!drawCardNow(g, p, i++)) break;
    drawn++;
  }
  if (!quiet && drawn) g.log(`${g.pn(p)} draws ${drawn === 1 ? 'a card' : drawn + ' cards'}`, { kind: 'minor' });
}
// One card from the top of the library into the hand, with everything that notices a draw (false: the library is empty)
/** @param {import('./engine.js').Game} g */
function drawCardNow(g, p, i) {
  {
    const o = p.library.pop();
    if (!o) { p.drewFromEmpty = true; g.log(`${g.pn(p)} tries to draw from an empty library`, { rule: '704.5b' }); return false; }
    o.zone = 'hand'; p.hand.push(o); p.stats.draws = (p.stats.draws || 0) + 1;
    // Faerie Mastermind: an opponent's second draw each turn
    if (p.drawsThisTurn?.turn !== g.turn) p.drawsThisTurn = { turn: g.turn, n: 0 };
    ++p.drawsThisTurn.n;
    // (rules 45) "drawn this turn" (Sylvan Library)
    if (g.rules >= 45) o.drawnTurn45 = g.turn;
    // Miracle (702.94): the first card drawn this turn may be cast for its miracle cost
    if (g.rules >= 73) P73.cards73(g);
    if (o.fx.miracle && p.drawsThisTurn.n === 1) { o.miracleTurn = g.turn; g.log(`${g.pn(p)} reveals a miracle: ${g.cn(o)}`, { kind: 'minor', rule: '702.94a' }); }
    if (g.turn) g.fire('draw', { p: p.idx, nth: p.drawsThisTurn.n });
    if (p.drawsThisTurn.n === 2) for (const q of g.opponents(p)) for (const s of q.battlefield) if (s.fx.onOppSecondDraw) g.queue.push({ o: s, effects: s.fx.onOppSecondDraw, label: `${p.name} drew their second card this turn`, p: q });
    if (i < 3) g.emit('move', { iid: o.iid, owner: p.idx, from: 'library', to: 'hand' });
    // Smothering Tithe: pay up or the watcher gets the effect
    for (const q of g.opponents(p)) for (const s of q.battlefield) {
      const od = s.fx.onOppDraw;
      if (!od) continue;
      g.queue.push({ o: s, effects: [{ k: 'tax', tax: od.tax, payer: p.idx, effects: od.effects }], label: `${p.name} drew a card`, p: q });
    }
  }
  return true;
}
/** @param {import('./engine.js').Game} g */
export function destroy(g, o, noRegen = false) {
  if (g.rules >= 74 && o.noRegen74 === g.turn) noRegen = true;
  if (g.rules >= 69 && !noRegen && P69.regen69(g, o)) o.regen = Math.max(1, o.regen || 0);
  if (g.has(o, 'indestructible')) return false;
  // (rules 28, 122.1c) a shield counter is removed instead (chosen before regeneration and umbra armor)
  if (g.shieldSaves(o, 'being destroyed')) return false;
  // ("It can't be regenerated": rules 9, see effects.js)
  if (!noRegen && g.regenerate(o)) return false;
  // Umbra armor (702.89): the aura is destroyed instead, and the damage is removed
  const umbra = g.attachments(o).find(a => a.fx.umbra || (g.rules >= 72 && P72.umbra72(g, a, o)));
  if (umbra) { o.damage = 0; o.deathtouched = false; g.move(umbra, 'graveyard'); g.log(`${g.cn(umbra)} is destroyed instead of ${g.cn(o)} (umbra armor)`, { kind: 'minor', rule: '702.89a' }); return false; }
  const was72 = o.controller;
  g.move(o, 'graveyard');
  if (g.rules >= 72) P72.killed72(g, o, was72);
  return true;
}
// A regeneration shield (701.15): instead of being destroyed, tap it, remove its damage and take it out of combat
/** @param {import('./engine.js').Game} g */
export function regenerate(g, o) {
  if (!(o.regen > 0)) return false;
  o.regen--;
  Object.assign(o, { tapped: true, damage: 0, deathtouched: false, attacking: null, blocking: null, blockedBy: [], blocked: false });
  g.log(`${g.cn(o)} regenerates`, { kind: 'minor', rule: '701.19a' });
  return true;
}
// A creature died (700.4): its own "when ~ dies" and every "whenever a creature dies" watcher trigger
/** @param {import('./engine.js').Game} g @param {any} o @param {any} [snap] */
export function noteDeath(g, o, snap = {}) {
  // (Hushbringer, rules 6: a creature dying triggers nothing, its own undying and persist included)
  if (g.rules >= 6 && o.fx.type.creature && g.alive().some(q => q.battlefield.some(s => s.fx.noDieCreature))) { if (o.fx.kwN?.modular && snap.counters > 0) o.lastCounters = snap.counters; return; }
  // (rules 66, 603.10a, 707.2) its own "when this dies" looks back at the permanent as it was: the player who controlled it
  // gets the trigger (a stolen Solemn Simulacrum), and a Clone has the ability it copied. Before, it was read after the
  // card was itself again, in its owner's hands.
  const last66 = g.rules >= 66 && snap.controller != null ? snap : null;
  if (last66) dies66(g, o, last66); else g.trigger(o, 'dies');
  const died66 = last66 ? last66.controller : o.controller;
  const p = g.players[o.owner];
  // Undying and persist bring it back with a counter, if it didn't already have one (702.93, 702.79)
  const undying = snap.granted ? snap.granted.undying : o.fx.kw.has('undying');
  const persist = snap.granted ? snap.granted.persist : o.fx.kw.has('persist');
  if (!o.token && undying && !(snap.counters > 0)) g.queue.push({ o, effects: [{ k: 'returnSelf', counters: 1 }], label: 'undying', p });
  else if (!o.token && persist && !snap.minus) g.queue.push({ o, effects: [{ k: 'returnSelf', counters: -1 }], label: 'persist', p });
  if (o.fx.kwN?.modular && snap.counters > 0) o.lastCounters = snap.counters;
  if (snap.blitzed) g.queue.push({ o, effects: [{ k: 'draw', n: 1 }], label: 'blitz', p });
  // (rules 54, Vanguard) the avatars' "whenever a creature dies", from the command zone (902.7)
  if (g.vg54) for (const q of g.alive()) {
    const w = q.vanguard54, d = w?.fx.onDeath, ctl = snap.controller ?? o.controller;
    if (!d || (d.who === 'yours' && ctl !== q.idx) || (d.who === 'opponents' && ctl === q.idx) || (d.nontoken && o.token) || (d.what && !g.isA(o, d.what))) continue;
    g.queue.push({ o: w, effects: d.effects, label: `${o.card.name} died`, p: q, trig: { o, p: ctl } });
  }
  // (item 205, rules 17) In an event where several permanents leave together, the watchers are the ones that were
  // there before it (its own "when this dies" is the trigger above); the dead creature's controller is who had it
  const board = g.batch?.board;
  if (board) {
    const ctl = snap.controller ?? o.controller;
    for (const b of board) {
      const w = b.s, q = g.players[b.q], d = b.fx.onDeath;
      if (!d || w === o || q.lost) continue;
      if ((d.who === 'yours' && ctl !== q.idx) || (d.who === 'opponents' && ctl === q.idx)) continue;
      if ((d.nontoken && o.token) || (d.what && !g.isA(o, d.what)) || (d.without && o.fx.kw.has(d.without))) continue;
      if (d.turnOnce9 && !g.onceOk(w, 'death')) continue;
      g.queue.push({ o: w, effects: d.effects, label: `${o.card.name} died`, p: q, trig: { o, p: ctl } });
      if (board.some(x => x.q === b.q && x.fx.deathTwice)) g.queue.push({ o: w, effects: d.effects, label: `${o.card.name} died (again)`, p: q, trig: { o, p: ctl } });
    }
    return;
  }
  for (const q of g.alive()) for (const w of q.battlefield) {
    const d = w.fx.onDeath;
    if (!d || (d.other && w === o)) continue;
    if (d.who === 'yours' && died66 !== q.idx) continue;
    if (d.who === 'opponents' && died66 === q.idx) continue;
    if (d.nontoken && o.token) continue;
    if (d.what && !g.isA(o, d.what)) continue;
    if (d.without && o.fx.kw.has(d.without)) continue;
    if (d.turnOnce9 && !g.onceOk(w, 'death')) continue;
    g.queue.push({ o: w, effects: d.effects, label: `${o.card.name} died`, p: q, trig: { o, p: died66 } });
    // Teysa Karlov: death triggers happen an additional time
    if (q.battlefield.some(x => x.fx.deathTwice)) g.queue.push({ o: w, effects: d.effects, label: `${o.card.name} died (again)`, p: q, trig: { o, p: died66 } });
  }
}
/** @param {import('./engine.js').Game} g @param {any} o @param {any} was */
function dies66(g, o, was) {
  const effects = was.fx?.dies, p = g.players[was.controller];
  if (!effects?.length || !p || (effects.every((/** @type {any} */ e) => e.harness42) && !o.harnessed42)) return;
  const h = g.humilitySource();
  if (h && h !== o) return;
  g.queue.push({ o, kind: 'dies', effects, p });
}
// (rules 66, 506.4) a creature that changes controllers, and a planeswalker or battle that does, leaves combat; what it
// blocked stays blocked. Before, a stolen blocker still dealt and took combat damage.
/** @param {import('./engine.js').Game} g @param {any} o */
export function leaveCombat66(g, o) {
  if (g.rules >= 66) Object.assign(o, { attacking: null, attackingObj: null, blocking: null, blockedBy: [], blocked: false });
}
// (rules 66, 610.3) what these permanents exiled "until this leaves the battlefield" comes back as their controller leaves
// the game too (Banishing Light); a card of a player who is gone doesn't
/** @param {import('./engine.js').Game} g @param {any[]} gone */
export function releaseHeld66(g, gone) {
  if (g.rules < 66) return;
  for (const o of gone) {
    const held = o.holds || [];
    o.holds = null;
    for (const iid of held) {
      const c = g.objects.get(iid);
      if (!c || c.zone !== 'exile' || g.players[c.owner]?.lost) continue;
      g.log(`${g.cn(c)} returns to the battlefield now that ${g.cn(o)} is gone`, { kind: 'minor', rule: '610.3' });
      c.mayPlay = null;
      g.move(c, 'battlefield', { under: c.owner });
      g.trigger(c, 'etb');
    }
  }
}
/** @param {import('./engine.js').Game} g */
export function sacrifice(g, p, o, why = '') {
  if (g.rules >= 73 && P73.keep73(g, o)) { g.log(`${g.cn(o)} can't be sacrificed`, { kind: 'minor' }); return; }
  // (Fling and friends use the sacrificed creature's power)
  if (o.fx.type.creature) { p.lastSacPower = Math.max(0, g.power(o)); p.lastSacMv = o.card.cmc || 0; }
  if (g.rules >= 67) p.lastSac67 = o.iid;
  g.log(`${g.pn(p)} sacrifices ${g.cn(o)}${why}`, { kind: 'removal' });
  g.move(o, 'graveyard');
  g.fire('sac', { o, p: p.idx });
  // (rules 62, Sprint 7) "when you sacrifice it" (Heaped Harvest, overrides.js selfSac62): a leaves-the-battlefield
  // trigger of its own, looking back at it
  if (g.rules >= 62 && o.fx.selfSac62?.length) g.queue.push({ o, effects: o.fx.selfSac62, label: 'sacrificed', p });
}
// Discarding (701.8): "whenever you discard" watchers and madness-style payoffs see it
/** @param {import('./engine.js').Game} g @param {any} p @param {any[]} cards @param {string | null} [why] */
export function discard(g, p, cards, why = '') {
  for (const c of cards) {
    // Madness (702.35): a discarded madness card is exiled instead, and its owner may cast it for the madness cost
    if (c.fx.madness && g.rules >= 5 && c.zone === 'hand' && (!c.fx.madness50 || g.rules >= 50)) {
      g.move(c, 'exile');
      c.madnessPending = true;
      g.queue.push({ o: c, effects: [{ k: 'madnessCast' }], label: 'madness', p: g.players[c.owner] });
    } else if (g.rules >= 67 && c.fx.st67?.some((/** @type {any} */ x) => x.s === 'discardIn') && g.effectP != null && g.effectP !== p.idx) { g.move(c, 'battlefield'); g.trigger(c, 'etb'); g.log(`${g.cn(c)} is put onto the battlefield instead of being discarded into the graveyard`, { kind: 'minor', rule: '614.1' }); }
    else { g.move(c, 'graveyard'); if (c.zone === 'graveyard') c.discarded34 = g.turn; }   // (rules 34: mayhem)
    g.fire('discard', { o: c, p: p.idx });
  }
  if (cards.length && why !== null) g.log(`${g.pn(p)} discards ${cards.map(c => g.cn(c)).join(', ')}${why}`, { kind: 'removal' });
}
// Exile and return (blink): a new object with fresh ETB triggers, no counters, auras fall off
/** @param {import('./engine.js').Game} g */
export function blink(g, o) {
  const owner = g.players[o.owner];
  if (o.token) { g.move(o, 'exile'); return null; }
  g.move(o, 'exile', { stay: true });
  o.controller = owner.idx;
  g.move(o, 'battlefield');
  g.trigger(o, 'etb');
  return o;
}
/** (rules 65, 111.3) the other types in a token's words: "colorless thopter artifact" is an artifact creature (before, only
 * a creature) @param {string} desc */
const types65 = desc => ['legendary', 'artifact', 'enchantment'].filter(w => (desc || '').split(' ').includes(w)).map(w => `${w[0].toUpperCase()}${w.slice(1)} `).join('');
/** (rules 65) a colorless artifact token with a name and an ability (Weapons Manufacturing's Munitions)
 * @param {import('./engine.js').Game} g @param {any} p @param {string} name @param {string} text @param {any} src */
export function createNamedArtifact65(g, p, name, text, src) {
  const card = { name, frontName: name, typeLine: 'Token Artifact', manaCost: '', cmc: 0, text, fullText: text, keywords: [], produced: [], art: src.card.art, isToken: true, colorIdentity: [], colors: [] };
  card.fx = tokenFx(card);
  const o = g.mk(card, p, { token: true });
  o.zone = 'battlefield';
  p.battlefield.push(o);
  g.entered(o);
  g.log(`${g.pn(p)} creates a ${esc(name)} token`, { kind: 'minor' });
  return o;
}
/** @param {import('./engine.js').Game} g */
export function createToken(g, p, e, src) {
  // Divine Visitation: creature tokens are 4/4 flying Angels instead
  if (p.battlefield.some(s => s.fx.tokenAngel)) e = { ...e, p: 4, t: 4, desc: 'white angel', kw: g.rules >= 65 ? ['flying', 'vigilance'] : ['flying'] };
  const kw = e.kw || [];
  const sub = (e.desc || '').split(' ').filter(w => w && !['white', 'blue', 'black', 'red', 'green', 'colorless', 'and', 'legendary', 'artifact', 'enchantment'].includes(w));
  const subName = sub.map(w => w[0].toUpperCase() + w.slice(1)).join(' ') || 'Token';
  // (Phase 2D-4, rules 25: a token "named Lightning Rager" has that name; its creature types stay those in its words)
  const name = g.rules >= 25 && e.name25 ? e.name25.split(' ').map((/** @type {string} */ w) => w[0].toUpperCase() + w.slice(1)).join(' ') : subName;
  const card = {
    name, frontName: name, typeLine: `Token ${g.rules >= 65 ? types65(e.desc) : ''}Creature — ${subName}`, manaCost: '', cmc: 0, text: g.rules >= 26 && e.text26 ? e.text26 : '',
    power: String(e.p), toughness: String(e.t), keywords: kw.map(k => k[0].toUpperCase() + k.slice(1)), produced: [],
    // (rules 65, 111.3) the token has the colors it is created with; before, every creature token was colorless
    art: src.card.art, colorIdentity: [], colors: g.rules >= 65 ? tokenColors65(e.desc) : [], isToken: true, fullText: kw.join(', '),
  };
  card.fx = tokenFx(card);
  const o = g.mk(card, p, { token: true });
  o.zone = 'battlefield'; o.sick = true;
  p.battlefield.push(o);
  g.entered(o);
  return o;
}
// (rules 42, 701.71a) empower Jace: the blue Jace planeswalker token with 0 loyalty, "[−1]: Surveil 1" and
// "[−3]: Draw a card"
/** @param {import('./engine.js').Game} g */
export function createJace42(g, p, src) {
  const text = '−1: Surveil 1.\n−3: Draw a card.';
  const card = {
    name: 'Jace', frontName: 'Jace', typeLine: 'Token Planeswalker — Jace', manaCost: '', cmc: 0, text, fullText: text, loyalty: '0',
    keywords: [], produced: [], art: src.card.art, isToken: true, colorIdentity: ['U'], colors: ['U'],
  };
  card.fx = tokenFx(card);
  const o = g.mk(card, p, { token: true });
  o.zone = 'battlefield'; o.loyalty = 0;
  p.battlefield.push(o);
  g.entered(o);
  return o;
}
/** @param {import('./engine.js').Game} g */
export function createTreasure(g, p, src) { return g.createArtifactToken(p, 'treasure', src); }
// Treasure, Clue, Food, Blood, Map and Powerstone tokens, with their own abilities written out as text
/** @param {import('./engine.js').Game} g */
export function createArtifactToken(g, p, kind, src) {
  const TEXT = {
    treasure: '{T}, Sacrifice this artifact: Add one mana of any color.',
    clue: '{2}, Sacrifice this artifact: Draw a card.',
    food: '{2}, {T}, Sacrifice this artifact: You gain 3 life.',
    blood: '{1}, {T}, Discard a card, Sacrifice this artifact: Draw a card.',
    map: '{1}, {T}, Sacrifice this artifact: Target creature you control explores. Activate only as a sorcery.',
    powerstone: '{T}: Add {C}. This mana can\'t be spent to cast a nonartifact spell.',
    // (rules 43, 111.10u, v)
    lander: '{2}, {T}, Sacrifice this artifact: Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.',
    mutagen: '{1}, {T}, Sacrifice this artifact: Put a +1/+1 counter on target creature. Activate only as a sorcery.',
    incubator: '{2}: Transform this artifact.',
    // (rules 50, 111.10c) Curse of Opulence
    gold: 'Sacrifice this artifact: Add one mana of any color.',
  };
  const name = kind[0].toUpperCase() + kind.slice(1);
  const card = {
    name, frontName: name, typeLine: `Token Artifact — ${name}`, manaCost: '', cmc: 0, text: TEXT[kind], fullText: TEXT[kind],
    keywords: [], produced: kind === 'treasure' ? [...COLORS] : kind === 'powerstone' ? ['C'] : [], art: src.card.art, isToken: true, colorIdentity: [], colors: [],
  };
  card.fx = tokenFx(card);
  // (rules 32) the Incubator's transform ability (the shared token fx is copied, never changed)
  if (kind === 'incubator') card.fx = { ...card.fx, abilities: [{ cost: '{2}', tap: false, effects: [{ k: 'incubatorFlip32' }], text: 'transform' }] };
  // (rules 50) a Gold token's mana ability (sacrifice it, no tap): mana the payment planner can use
  if (kind === 'gold') card.fx = { ...card.fx, abilities: [], mana: { amount: 1, colors: [...COLORS], sac: true } };
  const o = g.mk(card, p, { token: true });
  o.zone = 'battlefield';
  p.battlefield.push(o);
  g.entered(o);
  return o;
}
// Land searches (fetch lands, Cultivate, landcycling): you pick in your seat; the AI takes the colors it's short of
/** @param {import('./engine.js').Game} g */
export async function fetchLands(g, p, e, src) {
  const n = e.n === 'X' ? 1 : e.n;
  if (g.rules >= 75 && P75.noSearch75(g, p)) return [];
  g.fire('search', { p: p.idx });
  const identity = new Set(p.command.concat(p.battlefield.filter(o => o.isCommander)).flatMap(o => o.card.colorIdentity));
  const have = c => p.battlefield.filter(o => o.fx.mana?.colors.includes(c)).length;
  // ("an Island or Swamp card": only those types; "a basic land card": only basics)
  const subs = e.subs?.length ? e.subs : e.sub ? [e.sub] : null;
  const cands = p.library.filter(o => o.fx.type.land && (!e.basic || o.fx.type.basic) && (!subs || subs.some(s => o.fx.subtypes.includes(s))) && (o.fx.mana || p.agent.chooseCardsAsync));
  const score = o => Math.max(0, ...(o.fx.mana?.colors || []).map(c => (identity.has(c) ? 10 - have(c) : 0)));
  cands.sort((a, b) => score(b) - score(a));
  let got = cands.slice(0, n);
  if (p.agent.chooseCardsAsync && cands.length && n > 0) {
    const what = `${e.basic ? 'basic ' : ''}${subs ? subs.join(' or ') : 'land'}`;
    const where = e.split && n > 1 ? ' (the first one you pick goes onto the battlefield, the rest to your hand)' : e.bf ? ` (onto the battlefield${e.tapped ? ' tapped' : ''})` : ' (to your hand)';
    const picked = await p.agent.chooseCardsAsync(g, p, cands, n, `<b>${src ? g.cn(src) : 'Search'}</b>: search your library for ${n > 1 ? `up to ${n} ${what} cards` : `a ${what} card`}${where}`);
    if (picked) got = picked;
  }
  for (const [i, o] of got.entries()) {
    const toBf = e.bf && !(e.split && i > 0);
    const payLife = toBf && !e.tapped ? await g.askPayForLand(p, o) : undefined;
    g.move(o, toBf ? 'battlefield' : 'hand', { tapped: e.tapped, payLife });
  }
  shuffle(p.library, g.rand);
  // (rules 57, studio S-6) cards searched into the hand are counted, not named: the log goes to every seat
  const toHand57 = g.rules >= 57 ? got.filter(o => o.zone === 'hand') : [];
  if (got.length) g.log(`${g.pn(p)} searches for ${[...got.filter(o => !toHand57.includes(o)).map(o => g.cn(o)), ...(toHand57.length ? [`${toHand57.length} land card${toHand57.length === 1 ? '' : 's'} into their hand`] : [])].join(', ')}${e.bf || g.rules >= 57 ? '' : ' (to hand)'}`, { kind: 'minor' });
}
