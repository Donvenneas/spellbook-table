// Combat (rules 506–511): attacks, blocks, combat keywords, ninjutsu and combat damage.
// Split out of engine.js (Round 5, item 176): each function is one of Game's methods, with the game as `g`; Game keeps
// a one-line method that calls it, so nothing else changes.
import * as P71 from './play71.js';
import * as P72 from './play72.js';
import * as P74 from './play74.js';
import * as P75 from './play75.js';
import * as P76 from './play76.js';
import * as P67 from './play67.js';
import * as P68 from './play68.js';
import * as K from './kingdomsPlay.js';
import * as C50 from './cards50.js';
import * as C51 from './cards51.js';
import { myriad65 } from './cards65.js';
import { parseCost } from './basics.js';
import { esc } from './util.js';
import { skipComb78 } from './play78.js';

/** @param {import('./engine.js').Game} g */
export async function combat(g, p) {
  g.setPhase('combat');
  // (Round 12, item 2182) the combat step, for the phase strip only (nothing reads it)
  g.combatStep12 = 'attackers';
  // (rules 65) which combat of the turn this is, for "if it's the first combat phase of the turn"; Auras that goad
  if (g.rules >= 65) {
    g.combats65 = { turn: g.turn, n: g.combats65?.turn === g.turn ? g.combats65.n + 1 : 1 };
    for (const o of p.battlefield) { const a = g.attachments(o).find((/** @type {any} */ x) => x.fx.goadAttached65); if (a) o.goaded = { by: a.controller, until: g.turn }; }
  }
  g.fire('begCombat', { p: p.idx });
  // (rules 51) Tezzeret, Cruel Captain's emblem
  C51.begCombat51(g, p);
  if (g.queue.length) { await g.sba(); if (g.over || p.lost) return; }
  await g.stopFor('combat', p);
  if (g.over || p.lost) return;
  // Kingdoms: the Knight in Shining Armor made this player skip their next combat
  if (g.rules >= 78 && skipComb78(g, p)) return;
  if (p.skipCombat) { p.skipCombat = false; g.log(`${g.pn(p)} skips this combat`, { kind: 'minor', rule: 'Kingdoms' }); return; }
  let decl = (await p.agent.declareAttackers(g, p)).filter(d => g.canAttack(d.o) && d.target !== p.idx && !g.players[d.target].lost && (!g.kingdoms || !K.teammates(p, g.players[d.target])) && !(g.teams && g.players[d.target].team === p.team));
  // (Phase 2D-7, rules 25) Port Razer, Bloodthirster: "can't attack a player it has already attacked this turn"
  if (g.rules >= 25) {
    decl = decl.filter(d => !(d.o.fx.attackOnce25 && d.o.attackedPlayers25?.turn === g.turn && d.o.attackedPlayers25.list.includes(d.target)));
    for (const d of decl) if (d.o.fx.attackOnce25) { if (d.o.attackedPlayers25?.turn !== g.turn) d.o.attackedPlayers25 = { turn: g.turn, list: [] }; d.o.attackedPlayers25.list.push(d.target); }
  }
  // (an attack on a battle or planeswalker is an attack on its protector or controller: d.obj is the permanent)
  for (const d of decl) if (d.obj && !g.attackable(p, d.obj)) d.obj = null;
  if (g.rules >= 5 && p.agent.battleAttacks) p.agent.battleAttacks(g, p, decl);
  // Goad (701.15): a goaded creature attacks each combat if able, and attacks someone other than the goader
  for (const o of p.battlefield) {
    if (!o.goaded || o.goaded.until < g.turn || !g.canAttack(o)) continue;
    const d = decl.find(x => x.o === o);
    const others = g.opponents(p).filter(q => q.idx !== o.goaded.by);
    if (d && d.target === o.goaded.by && others.length) d.target = others.sort((a, b) => a.life - b.life)[0].idx;
    if (!d) decl.push({ o, target: (others.length ? others : g.opponents(p)).sort((a, b) => a.life - b.life)[0].idx });
  }
  // "Attacks each combat if able" (Toski, Juggernaut)
  for (const o of p.battlefield) if ((o.fx.mustAttack || (o.fx.condBuff?.mustAttack && g.condBuff(o)) || (g.rules >= 27 && o.mustAttack27 === g.turn) || (g.rules >= 67 && P67.must67(g, o))) && g.canAttack(o) && !decl.some(x => x.o === o) && g.opponents(p).length) {
    decl.push({ o, target: p.agent.weakestOpponent(g, p).idx });
  }
  // Kingdoms, the Straw Man: every creature able to attack them does (until their next turn)
  const straw = g.strawMan && g.players[g.strawMan.idx];
  if (straw && !straw.lost && straw.idx !== p.idx) {
    for (const o of p.battlefield) if (o.fx.type.creature && g.canAttack(o)) {
      const d = decl.find(x => x.o === o);
      if (d) { d.target = straw.idx; d.obj = null; } else decl.push({ o, target: straw.idx });
    }
  }
  // Propaganda-style taxes: each attacker costs mana, and any that can't be paid for stay home
  for (const t of new Set(decl.map(d => d.target))) {
    const tax = g.players[t].battlefield.reduce((s, o) => s + (o.fx.attackTax || 0) + (o.fx.attackTaxDyn ? g.countControlled(g.players[t], o.fx.attackTaxDyn) : 0) + C50.attackTax50(g, o), 0) + (g.rules >= 68 ? P68.tax68(g.players[t]) : 0) + (g.rules >= 75 ? P75.tax75(g, g.players[t]) : 0);
    if (!tax) continue;
    const mine = decl.filter(d => d.target === t).sort((a, b) => g.power(b.o) - g.power(a.o));
    let paid = 0;
    for (; paid < mine.length; paid++) {
      const plan = g.planPayment(p, { generic: tax, pips: [], x: 0 });
      if (!plan) break;
      g.commitPayment(p, plan);
    }
    if (paid < mine.length) decl = decl.filter(d => !mine.slice(paid).includes(d));
    g.log(`${g.pn(p)} pays {${tax * paid}} to attack ${g.pn(g.players[t])}${paid < mine.length ? ` and holds ${mine.length - paid} back` : ''}`, { kind: 'minor' });
  }
  // Silent Arbiter: no more than one creature can attack each combat (Mirri: you); the strongest go
  // Sandwurm Convergence: flyers can't attack its controller
  decl = decl.filter(d => !(g.has(d.o, 'flying') && g.players[d.target]?.battlefield.some(s => s.fx.noFlyAttack)));
  if (g.alive().some(q => q.battlefield.some(o => o.fx.attackCap))) decl = decl.sort((a, b) => g.power(b.o) - g.power(a.o)).slice(0, 1);
  for (const q of g.alive()) {
    const cap = q.battlefield.filter(o => o.fx.attackMeCap && (!o.fx.attackMeCap.tapped || o.tapped)).map(o => o.fx.attackMeCap.n);
    if (!cap.length) continue;
    const at = decl.filter(d => d.target === q.idx).sort((a, b) => g.power(b.o) - g.power(a.o)).slice(0, Math.min(...cap));
    decl = decl.filter(d => d.target !== q.idx || at.includes(d));
  }
  // (Phase 2E-7, rules 26) "No more than one creature can attack ~ each combat" (The Eternal Wanderer: the strongest
  // attacker stays on it, the rest are not declared); "Creatures named Lightning Rager can't attack you or planeswalkers
  // you control" (Rite of the Raging Storm)
  if (g.rules >= 26) {
    for (const s of g.alive().flatMap(q => q.battlefield.filter(o => o.fx.attackSelfCap26))) {
      const at = decl.filter(d => d.obj === s).sort((a, b) => g.power(b.o) - g.power(a.o)).slice(0, s.fx.attackSelfCap26);
      decl = decl.filter(d => d.obj !== s || at.includes(d));
    }
    decl = decl.filter(d => !g.players[d.target]?.battlefield.some(s => s.fx.noAttackNamed26 && d.o.card.name.toLowerCase() === s.fx.noAttackNamed26));
    // (rules 50) a vow counter: it can't attack that player (Promise of Loyalty)
    if (g.rules >= 50) decl = decl.filter(d => !C50.attackBan50(g, d.o, d.target));
    if (g.rules >= 71) decl = P71.alone71(g, decl.filter(d => !P71.ban71(g, d.o, d.target) && !P71.land71(g, d.o)));
  }
  if (g.rules >= 75) decl = decl.filter(d => !P75.ban75(g, d.o, d.target, d.obj) && !(g.rules >= 76 && P76.ban76(g, d.o, d.target)));
  if (g.rules >= 72) decl = P72.attacks72(g, decl, p);
  if (g.rules >= 67) decl = P67.alone67(g, decl);
  if (g.rules >= 68) for (const d of decl) if (d.o.mustAt68?.turn === g.turn && g.players[d.o.mustAt68.p] && !g.players[d.o.mustAt68.p].lost) { d.target = d.o.mustAt68.p; d.obj = null; }
  if (!decl.length) { g.combatStep12 = null; await g.beat(0.3); return; }
  for (const d of decl) {
    Object.assign(d.o, { attacking: d.target, attackingObj: d.obj || null, blockedBy: [], blocked: false });
    if (!g.has(d.o, 'vigilance')) { d.o.tapped = true; g.fire('tapped', { o: d.o, p: p.idx }); }
  }
  const byTarget = new Map();
  for (const d of decl) byTarget.set(d.target, [...(byTarget.get(d.target) || []), d.o]);
  for (const [t, os] of byTarget) g.log(`${g.pn(p)} attacks ${g.pn(g.players[t])} with ${os.map(o => g.cn(o)).join(', ')}`, { kind: 'combat', rule: '508.1' });
  for (const t of byTarget.keys()) if (g.dealBetween(p.idx, t)) g.breakDeal(p, g.players[t]);
  for (const d of decl) if (d.obj) g.log(`${g.cn(d.o)} attacks ${g.cn(d.obj)}`, { kind: 'combat', rule: '506.3' });
  // (rules 36, 702.22c) attacking creatures with banding form bands as they are declared
  if (g.rules >= 36) await formBands36(g, p, decl);
  await g.beat(1.4);
  p.attackedTurn = g.turn;
  // (rules 65) how often each creature attacked this turn ("whenever ~ attacks for the first time each turn": Aurelia)
  if (g.rules >= 65) for (const d of decl) d.o.attacks65 = { turn: g.turn, n: d.o.attacks65?.turn === g.turn ? d.o.attacks65.n + 1 : 1 };
  // (Phase 2D-8: how many creatures attacked this turn, for Windbrisk Heights)
  if (p.attackCount25?.turn !== g.turn) p.attackCount25 = { turn: g.turn, n: 0 };
  p.attackCount25.n += decl.length;
  g.attackKeywords(p, decl);
  if (g.rules >= 35) await attackKeywords35(g, p, decl);
  if (g.rules >= 5) await g.enlist(p, decl);
  // (rules 65) myriad (702.116): before, the word was read and nothing happened
  if (g.rules >= 65) myriad65(g, p, decl.map(d => d.o));
  for (const d of decl) {
    g.trigger(d.o, 'attack');
    // (rules 35) "whenever ~ attacks while saddled"
    if (g.rules >= 35 && d.o.saddled35 === g.turn && d.o.fx.saddledAttack35?.length) g.queue.push({ o: d.o, effects: d.o.fx.saddledAttack35, label: 'attacks while saddled', p });
    g.fire('allyAttacks', { o: d.o, p: p.idx });
    g.fire('attachedAttacks', { o: d.o, p: p.idx });
  }
  g.fire('youAttack', { p: p.idx, n: decl.length, os: decl.map(d => d.o) });
  await g.sba();
  if (g.over) return;
  const attackers = () => p.battlefield.filter(o => o.attacking != null);

  g.combatStep12 = 'blockers';
  g.step67 = 'atk';
  for (const q of g.order(p.idx)) {
    if (q === p || q.lost) continue;
    let mine = attackers().filter(a => a.attacking === q.idx);
    if (!mine.length) continue;
    const r = await q.agent.combatResponse(g, q, mine);
    if (r) { await g.cast(q, r.card, { targets: r.targets }); if (g.over) return; mine = attackers().filter(a => a.attacking === q.idx); }
    const used = new Set();
    // Silent Arbiter: no more than one creature can block each combat
    const cap = g.alive().some(x => x.battlefield.some(o => o.fx.blockCap)) ? 1 : Infinity;
    // (rules 50) Odric, Master Tactician: the attacking player chooses the blocks (none)
    for (const { b, a } of C50.odricBlocks50(g, p) ? [] : await q.agent.declareBlockers(g, q, mine)) {
      if (used.has(b) || !mine.includes(a) || !g.canBlock(b, a)) continue;
      if (g.alive().reduce((s, x) => s + x.battlefield.filter(o => o.blocking != null).length, 0) >= cap) break;
      used.add(b); b.blocking = a.iid; a.blockedBy.push(b);
      // (item 109: a chump block — the blocker dies and the attacker lives)
      if (q.tells && !g.sim) { q.tells.blocks++; if (g.toughness(b) - b.damage <= g.power(a) && g.power(b) < g.toughness(a) - a.damage) q.tells.chumps++; }
    }
    // Two-Headed Giant: the defender's teammate blocks too, among the attackers still unblocked (810.7)
    const mate = g.teammate(q);
    const free = mate ? mine.filter(a => !a.blockedBy.length) : [];
    if (mate && free.length && mate.battlefield.some(o => o.fx.type.creature && !o.tapped)) {
      for (const { b, a } of await mate.agent.declareBlockers(g, mate, free)) {
        if (used.has(b) || b.controller !== mate.idx || !free.includes(a) || !g.canBlock(b, a)) continue;
        if (g.alive().reduce((s, x) => s + x.battlefield.filter(o => o.blocking != null).length, 0) >= cap) break;
        used.add(b); b.blocking = a.iid; a.blockedBy.push(b);
      }
    }
    // (rules 50) Archangel of Tithes: blocking costs {1} for each blocker while it attacks
    C50.blockTax50(g, q, mine);
    // (rules 35, 702.39a) a provoked creature blocks the creature that provoked it if able (509.1c)
    if (g.rules >= 35) for (const b of q.battlefield.filter(x => x.provokedTurn35 === g.turn && x.provoked35 != null)) {
      const a = mine.find(x => x.iid === b.provoked35);
      if (!a || b.blocking === a.iid || g.has(a, 'menace') || !g.canBlock(b, a)) continue;
      const was = b.blocking != null ? mine.find(x => x.iid === b.blocking) : null;
      if (!was && g.alive().reduce((s, x) => s + x.battlefield.filter(o => o.blocking != null).length, 0) >= cap) continue;
      if (was) was.blockedBy = was.blockedBy.filter(x => x !== b);
      used.add(b); b.blocking = a.iid; a.blockedBy.push(b);
      g.log(`${g.cn(b)} blocks ${g.cn(a)} (provoked)`, { kind: 'combat', rule: '702.39a' });
    }
    if (q.tells && !g.sim && q.battlefield.some(o => o.fx.type.creature && !o.tapped)) q.tells.faced++;
    // (rules 36) "can't be blocked by more than one creature" (Outland Colossus, Alpha Authority)
    // (rules 67) "must be blocked if able", "can block an additional creature each combat"
    if (g.rules >= 67) { P67.lure67(g, q, mine); await P67.moreBlocks67(g, q, mine); }
    if (g.rules >= 36) blockLimit36(g, mine);
    if (g.rules >= 68) P68.blocks68(g, mine);
    for (const a of mine) {
      if (g.has(a, 'menace') && a.blockedBy.length === 1) { a.blockedBy[0].blocking = null; a.blockedBy = []; }
      a.blocked = a.blockedBy.length > 0;
    }
    // (rules 36, 702.22h) a creature blocking one member of a band blocks every creature in it
    if (g.rules >= 36) bandUnion36(g, mine);
    const lines = mine.filter(a => a.blocked).map(a => `${a.blockedBy.map(b => g.cn(b)).join(' + ')} blocks ${g.cn(a)}`);
    g.log(lines.length ? `${g.pn(q)}: ${lines.join('; ')}` : `${g.pn(q)} declares no blockers`, { kind: 'combat', rule: '509.1' });
    g.blockKeywords(q, mine);
  }
  await g.sba();
  if (g.over) return;
  // Ninjutsu (702.49): swap an unblocked attacker for a ninja from hand
  if (!p.agent.human) {
    const swap = p.agent.ninjutsu?.(g, p, attackers().filter(a => !a.blocked));
    if (swap) await g.ninjutsu(p, swap.ninja, swap.out);
  }
  // (rules 74) sneak, and ninjutsu for a person
  if (g.rules >= 74) { await P74.sneak74(g, p, attackers); if (g.over) return; }
  g.step67 = 'blk';
  // The table shows a battle preview of every attacker, its blockers and the expected result
  g.emit('battle', { p, attackers: attackers() });
  await g.beat(1.6);
  // Priority after blockers: attacker first, then each defender, may cast a combat trick
  for (const q of g.order(p.idx)) {
    if (q.lost || g.over) continue;
    const r = await q.agent.combatTrick(g, q, p);
    if (r) await g.cast(q, r.card, { targets: r.targets });
  }
  if (g.over) return;
  const participants = () => [...attackers(), ...g.players.flatMap(q => q.battlefield.filter(o => o.blocking != null))];
  const fsStep = participants().some(o => g.has(o, 'first strike') || g.has(o, 'double strike'));
  g.combatStep12 = 'damage';
  if (fsStep) { await g.combatDamage(p, true, true); await g.sba(); if (g.over) return; }
  await g.combatDamage(p, false, fsStep);
  await g.sba();
  // (Phase 2E-4, rules 26) "At end of combat, exile this token" (Delina, Wild Mage's copies)
  if (g.rules >= 26) for (const o of (g.endCombat26 || []).splice(0)) if (o.zone === 'battlefield') { g.log(`${g.cn(o)} is exiled at end of combat`, { kind: 'minor' }); g.move(o, 'exile'); }
  g.combatStep12 = 'end';
  g.step67 = 'end';
  // (rules 67) "at end of combat"
  if (g.rules >= 67 && (g.later67?.length || g.rules >= 68)) { g.fire('endCombat67', { p: p.idx }); if (g.queue.length) { await g.sba(); if (g.over) return; } }
  // Decayed (702.147): sacrificed at end of combat after it attacked
  for (const o of attackers()) if (g.has(o, 'decayed')) g.sacrifice(p, o, ' (decayed)');
  for (const q of g.players) for (const o of q.battlefield) Object.assign(o, { attacking: null, blocking: null, blockedBy: [], blocked: false });
  if (g.rules >= 36) for (const q of g.players) for (const o of q.battlefield) o.band36 = null;
  await g.sba();
}
// ---------- Banding (rules 36, mechanics audit batch 9: 702.22)
// A [quality] for "bands with other [quality]": legends, a creature type, or creatures with a name
export const bandQ36 = (o, q) => (q.name ? o.card.name.toLowerCase() === q.name : q.legend ? !!o.fx.type.legendary : o.fx.subtypes.includes(q.sub));
// 702.22c: one or more creatures with banding and up to one without, or creatures of a quality with one that "bands with
// other [quality]"; all attacking the same player, planeswalker or battle (702.22d)
/** @param {import('./engine.js').Game} g */
export function validBand36(g, os) {
  if (os.length < 2 || new Set(os).size !== os.length) return false;
  const t = os[0];
  if (os.some(o => o.attacking == null || o.attacking !== t.attacking || (o.attackingObj || null) !== (t.attackingObj || null))) return false;
  if (os.some(o => g.has(o, 'banding')) && os.filter(o => !g.has(o, 'banding')).length <= 1) return true;
  return os.some(o => o.fx.bandsWith36 && !g.abilitiesOff(o) && os.every(x => bandQ36(x, o.fx.bandsWith36)));
}
// 702.22j: blocked by a creature with banding (or by a creature that "bands with other [quality]" and another of that
// quality): the defending player divides the attacker's damage. 702.22k: the same test on the attackers a blocker blocks.
/** @param {import('./engine.js').Game} g */
export function banded36(g, os) {
  return os.some(o => g.has(o, 'banding')) || os.some(o => o.fx.bandsWith36 && bandQ36(o, o.fx.bandsWith36) && os.some(x => x !== o && bandQ36(x, o.fx.bandsWith36)));
}
// The AI's bands: per attack target, every attacker with banding plus the most valuable attacker without it that the
// defending player could block anyway (a band is blocked as one); then "bands with other" groups
/** @param {import('./engine.js').Game} g */
export function aiBands36(g, p, atk) {
  const out = [], used = new Set();
  const key = o => `${o.attacking}:${o.attackingObj?.iid ?? ''}`;
  for (const k of new Set(atk.map(key))) {
    const grp = atk.filter(o => key(o) === k);
    const q = g.players[grp[0].attacking];
    const banders = grp.filter(o => g.has(o, 'banding'));
    if (banders.length) {
      const extra = grp.filter(o => !g.has(o, 'banding') && q.battlefield.some(b => g.canBlock(b, o))).sort((a, b) => p.agent.value(g, b) - p.agent.value(g, a))[0];
      const band = extra ? [...banders, extra] : banders;
      if (band.length >= 2) { out.push(band); for (const o of band) used.add(o); }
    }
    for (const o of grp) {
      if (!o.fx.bandsWith36 || used.has(o)) continue;
      const band = grp.filter(x => !used.has(x) && bandQ36(x, o.fx.bandsWith36));
      if (band.length >= 2 && validBand36(g, band)) { out.push(band); for (const x of band) used.add(x); }
    }
  }
  return out;
}
/** @param {import('./engine.js').Game} g */
export async function formBands36(g, p, decl) {
  const atk = decl.map(d => d.o);
  if (!atk.some(o => g.has(o, 'banding') || o.fx.bandsWith36)) return;
  const bands = p.agent.bandAttackers36 ? await p.agent.bandAttackers36(g, p, atk) : aiBands36(g, p, atk);
  const used = new Set();
  for (const os of bands || []) {
    if (!Array.isArray(os) || os.some(o => !atk.includes(o) || used.has(o)) || !validBand36(g, os)) continue;
    for (const o of os) { used.add(o); o.band36 = os[0].iid; }
    g.log(`${os.map(o => g.cn(o)).join(', ')} attack as a band`, { kind: 'combat', rule: '702.22c' });
  }
}
/** @param {import('./engine.js').Game} g */
export function blockLimit36(g, mine) {
  for (const a of mine) {
    const max = a.fx.blockMax36 || (g.attachments(a).some(x => x.fx.attachBlockMax36) ? 1 : 0);
    if (!max || a.blockedBy.length <= max) continue;
    for (const b of a.blockedBy.slice(max)) b.blocking = null;
    a.blockedBy = a.blockedBy.slice(0, max);
    g.log(`${g.cn(a)} can't be blocked by more than one creature`, { kind: 'minor', rule: '509.1b' });
  }
}
/** @param {import('./engine.js').Game} g */
export function bandUnion36(g, mine) {
  for (const id of new Set(mine.map(a => a.band36).filter(x => x != null))) {
    const band = mine.filter(a => a.band36 === id);
    const bs = [...new Set(band.flatMap(a => a.blockedBy))];
    if (band.length < 2 || !bs.length || band.every(a => a.blockedBy.length === bs.length)) continue;
    for (const a of band) { a.blockedBy = [...bs]; a.blocked = true; }
    g.log(`The band ${band.map(a => g.cn(a)).join(', ')} is blocked by ${bs.map(b => g.cn(b)).join(' + ')}`, { kind: 'combat', rule: '702.22h' });
  }
}
// (rules 35) Attack keywords with a choice or mana: provoke (702.39a: a creature the defending player controls untaps and
// must block it if able; a person picks, the AI one it kills without dying) and firebending (702.189a: {R}s that last
// until end of combat: the mana pool empties only as the combat phase ends). Also "attacked this turn" for boast.
/** @param {import('./engine.js').Game} g */
export async function attackKeywords35(g, p, decl) {
  for (const d of decl) {
    const o = d.o;
    o.attackedTurn35 = g.turn;
    const fb = o.fx.kwN?.firebending;
    if (fb) { for (let k = 0; k < fb; k++) p.pool.push({ colors: ['R'] }); g.log(`${g.cn(o)}: firebending ${fb} adds ${'{R}'.repeat(fb)} (until end of combat)`, { kind: 'minor', rule: '702.189a' }); g.emit('update'); }
    if (!o.fx.kw.has('provoke')) continue;
    const q = g.players[d.target];
    if (!q || q.lost) continue;
    const pool = q.battlefield.filter(x => x.fx.type.creature && g.canTarget(p, x));
    if (!pool.length) continue;
    let pick = null;
    if (p.agent.human && p.agent.chooseCardsAsync) pick = (await p.agent.chooseCardsAsync(g, p, pool, 1, `<b>${esc(o.card.name)}</b>: provoke: make a creature untap and block it? (Done for none)`))?.[0] || null;
    else {
      const dt = g.has(o, 'deathtouch');
      pick = pool.filter(x => g.power(x) < g.toughness(o) - o.damage && (dt || g.toughness(x) - x.damage <= g.power(o)) && !g.has(x, 'first strike') && !g.has(x, 'deathtouch'))
        .sort((a, b) => q.agent.value(g, b) - q.agent.value(g, a))[0] || null;
    }
    if (!pick) continue;
    if (pick.tapped) g.untapObj(pick);
    pick.provoked35 = o.iid; pick.provokedTurn35 = g.turn;
    g.log(`${g.cn(o)} provokes ${g.cn(pick)}: it untaps and must block if able`, { kind: 'combat', rule: '702.39a' });
  }
}
// Attack keywords: exalted, battle cry, annihilator, melee, dethrone, training, mentor
/** @param {import('./engine.js').Game} g */
export function attackKeywords(g, p, decl) {
  const atk = decl.map(d => d.o);
  if (atk.length === 1) {
    const ex = p.battlefield.filter(o => o.fx.kw.has('exalted')).length;
    if (ex) { atk[0].tempP += ex; atk[0].tempT += ex; g.log(`${g.cn(atk[0])} attacks alone: +${ex}/+${ex} (exalted)`, { kind: 'minor', rule: '702.83a' }); }
  }
  const targets = new Set(decl.map(d => d.target));
  for (const d of decl) {
    const o = d.o, q = g.players[d.target];
    if (g.has(o, 'battle cry')) { for (const x of atk) if (x !== o) x.tempP++; g.log(`${g.cn(o)}: battle cry (+1/+0 to the other attackers)`, { kind: 'minor', rule: '702.91a' }); }
    const ann = o.fx.kwN?.annihilator;
    if (ann) {
      const perms = q.battlefield.map(x => ({ x, v: x.fx.type.land ? 0.8 : q.agent.value(g, x) + q.agent.pieceWorth(g, q, x) })).sort((a, b) => a.v - b.v).slice(0, ann).map(y => y.x);
      for (const x of perms) g.sacrifice(q, x, ` (annihilator ${ann})`);
    }
    if (g.has(o, 'melee') && targets.size) { o.tempP += targets.size; o.tempT += targets.size; }
    if (g.has(o, 'dethrone') && g.alive().every(r => r.life <= q.life)) { o.counters++; g.log(`${g.cn(o)} attacks the player with the most life: +1/+1 counter (dethrone)`, { kind: 'minor', rule: '702.105a' }); }
    if (g.has(o, 'training') && atk.some(x => x !== o && g.power(x) > g.power(o))) { o.counters++; g.log(`${g.cn(o)} trains: +1/+1 counter`, { kind: 'minor', rule: '702.149a' }); }
    if (g.has(o, 'mentor')) {
      const pupil = atk.filter(x => x !== o && g.power(x) < g.power(o)).sort((a, b) => g.power(b) - g.power(a))[0];
      if (pupil) { pupil.counters++; g.log(`${g.cn(o)} mentors ${g.cn(pupil)}: +1/+1 counter`, { kind: 'minor', rule: '702.134a' }); }
    }
  }
}
// Block keywords: bushido, rampage, flanking, afflict, and block/blocked watchers
/** @param {import('./engine.js').Game} g */
export function blockKeywords(g, q, attackers) {
  const seen36 = new Set();
  for (const a of attackers) {
    // (rules 35, 702.68a) frenzy: +N/+0 when it isn't blocked
    if (!a.blocked && g.rules >= 35 && a.fx.kwN?.frenzy) { a.tempP += a.fx.kwN.frenzy; g.log(`${g.cn(a)} isn't blocked: +${a.fx.kwN.frenzy}/+0 (frenzy)`, { kind: 'minor', rule: '702.68a' }); }
    if (!a.blocked && g.rules >= 67) g.fire('unblocked67', { o: a, p: a.controller });
    if (!a.blocked) continue;
    const bu = a.fx.kwN?.bushido;
    if (bu) { a.tempP += bu; a.tempT += bu; }
    const ra = a.fx.kwN?.rampage;
    if (ra && a.blockedBy.length > 1) { a.tempP += ra * (a.blockedBy.length - 1); a.tempT += ra * (a.blockedBy.length - 1); }
    if (g.has(a, 'flanking')) for (const b of a.blockedBy) if (!g.has(b, 'flanking')) { b.tempP--; b.tempT--; }
    const af = (a.fx.kwN?.afflict || 0) + C50.afflict50(g, a);
    if (af) { q.life -= af; g.emit('life', { p: q.idx, d: -af }); g.log(`${g.pn(q)} loses ${af} life (afflict)`, { kind: 'damage', rule: '702.130a' }); }
    g.fire('blocked', { o: a, p: a.controller });
    for (const b of a.blockedBy) {
      // (rules 36: a creature blocking a band blocks several attackers; its block triggers once)
      if (g.rules >= 36) { if (seen36.has(b)) continue; seen36.add(b); }
      const bb = b.fx.kwN?.bushido;
      if (bb) { b.tempP += bb; b.tempT += bb; }
      g.fire('block', { o: b, p: q.idx });
    }
  }
}
/** @param {import('./engine.js').Game} g */
export async function ninjutsu(g, p, ninja, out) {
  // (rules 50, 702.49d) commander ninjutsu: from the hand or the command zone
  const c72 = g.rules >= 72 ? P72.ninja72(g, p, ninja) : null, cost = c72 || ninja.fx.ninjutsu || (g.rules >= 50 ? ninja.fx.cmdNinjutsu50 : null);
  const plan = cost && g.planPayment(p, c72 || parseCost(cost), 0);
  if (!plan || !(ninja.zone === 'hand' || (ninja.zone === 'command' && !ninja.fx.ninjutsu)) || out.zone !== 'battlefield' || out.blocked) return false;
  g.commitPayment(p, plan);
  if (g.rules >= 72) g.fire('ninja72', { o: ninja, p: p.idx });
  const target = out.attacking, obj66 = g.rules >= 66 ? out.attackingObj || null : null;
  g.move(out, 'hand');
  g.move(ninja, 'battlefield', { tapped: true });
  // (rules 66, 702.49c) it attacks the planeswalker the returned creature attacked
  Object.assign(ninja, { attacking: target, blockedBy: [], blocked: false, ...(g.rules >= 66 ? { attackingObj: obj66 } : {}) });
  g.log(`${g.pn(p)} returns ${g.cn(out)} to hand and ninjutsus in ${g.cn(ninja)}, attacking ${g.pn(g.players[target])}`, { kind: 'combat', rule: '702.49a' });
  g.trigger(ninja, 'etb');
  await g.sba();
  return true;
}

// A division of an attacker's combat damage: [{ obj, n } for blockers, { player: true, n } for trample-over].
// Returns it if it adds up and gives the player nothing before every blocker has lethal damage, else null.
/** @param {import('./engine.js').Game} g */
export function lethalFor(g, b, dt) { return dt ? 1 : Math.max(0, g.toughness(b) - b.damage); }
/** @param {import('./engine.js').Game} g */
export function validDamagePlan(g, plan, blockers, dmg, tr, dt) {
  if (!Array.isArray(plan) || plan.some(x => !(x.n >= 0) || (x.obj && !blockers.includes(x.obj)))) return null;
  if (plan.reduce((s, x) => s + x.n, 0) !== dmg) return null;
  const toPlayer = plan.filter(x => !x.obj).reduce((s, x) => s + x.n, 0);
  if (toPlayer && (!tr || blockers.some(b => plan.filter(x => x.obj === b).reduce((s, x) => s + x.n, 0) < g.lethalFor(b, dt)))) return null;
  return plan;
}
/** @param {import('./engine.js').Game} g */
export async function combatDamage(g, p, first, hadFirst) {
  // Fog effects
  if (g.fogTurn === g.turn && !g.noPrevent()) { if (!first) g.log('All combat damage is prevented this turn', { kind: 'combat', rule: '615.1' }); return; }
  const fs = o => g.has(o, 'first strike'), ds = o => g.has(o, 'double strike');
  // (rules 16) 510.4: the second step is dealt by the attackers and blockers that had neither first strike nor double
  // strike as the first step began, plus those that have double strike now (one that gains first strike after the first
  // step still deals damage; one that loses it doesn't deal again); before, it was read from the keywords they have now
  if (first && g.rules >= 16) g.firstStruck = new Set([...p.battlefield.filter(o => o.attacking != null), ...g.players.flatMap(q => q.battlefield.filter(o => o.blocking != null))].filter(o => fs(o) || ds(o)));
  const deals16 = o => (first ? fs(o) || ds(o) : !hadFirst || !g.firstStruck?.has(o) || ds(o));
  const deals = o => (g.rules >= 16 ? deals16(o) : first ? fs(o) || ds(o) : !hadFirst || !fs(o) || ds(o));
  /** @type {any[]} */
  const evs = [];
  const atk36 = p.battlefield.filter(o => o.attacking != null), done36 = new Set();
  for (const a of atk36) {
    const blockers = a.blockedBy.filter(b => b.zone === 'battlefield' && (g.rules < 66 || b.blocking != null));
    // (rules 66, 506.4c) the planeswalker or battle it attacked is gone, or another player's: it deals no damage to its
    // player instead
    const lost66 = g.rules >= 66 && a.attackingObj && (a.attackingObj.zone !== 'battlefield' || (a.attackingObj.fx.type.planeswalker && a.attackingObj.controller !== a.attacking));
    if (deals(a)) {
      let dmg = g.dmgPower(a);
      const tr = g.has(a, 'trample'), dt = g.has(a, 'deathtouch');
      if (dmg > 0) {
        const def = n => (a.attackingObj?.zone === 'battlefield' ? { src: a, obj: a.attackingObj, n, attacked: true } : { src: a, player: a.attacking, n });
        if (!a.blocked || (g.rules >= 67 && P67.any67(g, a, 'trampleAll') && await P67.through67(g, p, a))) { if (!lost66) evs.push(def(dmg)); }
        else if (!blockers.length) { if (tr && !lost66) evs.push(def(dmg)); }
        else if (g.rules >= 36 && banded36(g, blockers)) {
          // (rules 36, 702.22j) blocked by a creature with banding: the defending player divides the damage among the
          // blockers as they choose (none tramples over)
          const q = g.players[blockers[0].controller];
          const plan = g.validDamagePlan(await q.agent.divideBandDamage36?.(g, q, a, blockers, dmg, dt), blockers, dmg, false, dt)
            || [{ obj: blockers[0], n: dmg }];
          for (const x of plan) if (x.n > 0) evs.push({ src: a, obj: x.obj, n: x.n });
          if (blockers.length > 1) g.log(`${g.pn(q)} divides ${g.cn(a)}'s damage: ${plan.filter(x => x.n > 0).map(x => `${x.n} to ${g.cn(x.obj)}`).join(', ')} (banding)`, { kind: 'combat', rule: '702.22j' });
        }
        else {
          // The attacking player divides the damage among the blockers as they choose (510.1c); with trample, the
          // rest goes to the player once every blocker has been assigned lethal damage (702.19c). Rules 4: in order.
          const plan = g.rules >= 5 && (blockers.length > 1 || tr) && p.agent.assignCombatDamage
            ? g.validDamagePlan(await p.agent.assignCombatDamage(g, p, a, blockers, dmg, tr, dt), blockers, dmg, tr, dt) : null;
          if (plan) { for (const x of plan) if (x.n > 0 && (x.obj || !lost66)) evs.push(x.obj ? { src: a, obj: x.obj, n: x.n } : def(x.n)); }
          else {
            blockers.forEach((b, k) => {
              if (dmg <= 0) return;
              const lethal = dt ? 1 : Math.max(0, g.toughness(b) - b.damage);
              const amt = k === blockers.length - 1 && !tr ? dmg : Math.min(dmg, lethal);
              evs.push({ src: a, obj: b, n: amt });
              dmg -= amt;
            });
            if (dmg > 0 && tr && !lost66) evs.push(def(dmg));
          }
        }
      }
    }
    for (const b of blockers) {
      if (!deals(b) || g.dmgPower(b) <= 0) continue;
      if (g.rules < 36) { evs.push({ src: b, obj: a, n: g.dmgPower(b) }); continue; }
      // (rules 36) a creature blocking a band deals its damage once, divided among the attackers it blocks: by the
      // attacking player when one of them has banding (702.22k), else by its controller (510.1d)
      if (done36.has(b)) continue;
      done36.add(b);
      const tg = atk36.filter(x => x.zone === 'battlefield' && x.blockedBy.includes(b)), n = g.dmgPower(b), bdt = g.has(b, 'deathtouch');
      if (tg.length <= 1) { evs.push({ src: b, obj: a, n }); continue; }
      const who = banded36(g, tg) ? p : g.players[b.controller];
      const ask = who === p ? p.agent.divideBandDamage36?.(g, p, b, tg, n, bdt) : who.agent.assignCombatDamage?.(g, who, b, tg, n, false, bdt);
      const plan = g.validDamagePlan(await ask, tg, n, false, bdt) || [{ obj: a, n }];
      for (const x of plan) if (x.n > 0) evs.push({ src: b, obj: x.obj, n: x.n });
      g.log(`${g.pn(who)} divides ${g.cn(b)}'s damage: ${plan.filter(x => x.n > 0).map(x => `${x.n} to ${g.cn(x.obj)}`).join(', ')}${who === p ? ' (banding)' : ''}`, { kind: 'combat', rule: who === p ? '702.22k' : '510.1d' });
    }
  }
  if (!evs.length) return;
  const toPlayer = new Map();
  let initiativeTo = null;
  // Fog Bank: no combat damage to or from it
  for (let k = evs.length - 1; k >= 0; k--) if (evs[k].src?.fx.fogBank || evs[k].obj?.fx.fogBank) evs.splice(k, 1);
  for (const ev of evs) {
    if (ev.player != null) {
      const q = g.players[ev.player];
      if (q.lost) continue;
      g.damagePlayer(q, ev.n, ev.src, true);
      // (rules 46, 702.76a, 702.173a) for prowl and freerunning: the creature types of sources that dealt combat damage to
      // a player this turn, under their controller's control, and whether one was an Assassin or a commander
      if (g.rules >= 46 && ev.n > 0) {
        const c = g.players[ev.src.controller];
        const r = c.prowl46?.turn === g.turn ? c.prowl46 : (c.prowl46 = { turn: g.turn, types: [], free: false });
        for (const t of ev.src.fx.subtypes || []) if (!r.types.includes(t)) r.types.push(t);
        if (ev.src.fx.kw?.has('changeling') && !r.types.includes('*')) r.types.push('*');
        if ((ev.src.fx.subtypes || []).includes('assassin') || ev.src.isCommander) r.free = true;
      }
      // (combat damage to the player with the initiative takes it from them: 725.2)
      if (g.rules >= 5 && g.initiative === ev.player && ev.src.controller !== ev.player && initiativeTo == null) initiativeTo = ev.src.controller;
      // Ragavan and other "deals combat damage to a player" triggers
      // (rules 35, 702.112a) renown: the first time it deals combat damage to a player
      // (rules 41) ingest (702.115a): that player exiles the top card of their library; cipher (702.99a): the cards
      // encoded on it may be copied and cast free
      if (g.rules >= 41) {
        if (g.has(ev.src, 'ingest')) g.queue.push({ o: ev.src, effects: [{ k: 'ingest41' }], label: 'ingest', p: g.players[ev.src.controller], trig: { o: ev.src, target: ev.player } });
        for (const c of ev.src.encoded41 || []) if (c.zone === 'exile' && c.encodedOn41 === ev.src) g.queue.push({ o: ev.src, effects: [{ k: 'cipherCast41', card: c }], label: 'cipher', p: g.players[ev.src.controller] });
      }
      if (g.rules >= 35 && ev.src.fx.kwN?.renown && !ev.src.renowned35) g.queue.push({ o: ev.src, effects: [{ k: 'renown35', n: ev.src.fx.kwN.renown }], label: 'renown', p: g.players[ev.src.controller] });
      if (ev.src.fx.combatDamage?.length) g.queue.push({ o: ev.src, effects: ev.src.fx.combatDamage, label: 'combat damage', p: g.players[ev.src.controller], trig: { o: ev.src, target: ev.player, n: ev.n } });
      const info = { o: ev.src, p: ev.src.controller, target: ev.player, n: ev.n };
      g.fire('allyCombat', info); g.fire('attachedDamage', info); g.fire('selfCombat', info);
      toPlayer.set(q, [...(toPlayer.get(q) || []), ev]);
    } else {
      const dealt = g.damageObj(ev.obj, ev.n, ev.src, true);
      // (rules 28: damage a shield counter or protection replaced was never dealt, so "deals combat damage" doesn't trigger)
      if (dealt !== false || g.rules < 28) g.fire('selfCombat', { o: ev.src, p: ev.src.controller });
    }
  }
  for (const [q, list] of toPlayer) {
    const total = list.reduce((s, e) => s + e.n, 0);
    const cmd = list.filter(e => e.src.isCommander).map(e => `${g.cn(e.src)} commander damage ${q.cmdDamage[e.src.iid]}/${g.format.cmdDamage || 21}`);
    g.log(`${list.map(e => g.cn(e.src)).join(', ')} deal${list.length === 1 ? 's' : ''} ${total} combat damage to ${g.pn(q)}${cmd.length ? ` (${cmd.join(', ')})` : ''}`, { kind: 'damage', rule: first ? '510.4' : '510.2' });
  }
  if (initiativeTo != null) await g.takeInitiative(g.players[initiativeTo]);
  await g.beat(1.2);
}
