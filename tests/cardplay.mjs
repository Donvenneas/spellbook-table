// Plays cards in small real games (card audit, 2026-12-27): each card is cast (or put onto the battlefield), its abilities
// are activated, and two rounds of turns are played around it, with boards, hands and graveyards that give its words
// something to act on. A card fails when anything throws, a simulator error is logged, a rule is broken
// (invariants.js), or an action of the second reader has no code. "idle" lists cards whose second-reader actions never
// ran: their trigger, cost or target did not come up, which is not proof of a fault.
//   node tests/cardplay.mjs "Card Name" …          these cards, with their log
//   node tests/cardplay.mjs                        the cards of the 3,500 snapshot the second reader reads (CI)
//   node tests/cardplay.mjs --all [--every] [--json FILE]   the bundled database (public/cards, not in git), on several cores;
//                                                  --every: also the cards the second reader does not touch;
//                                                  --since FILE: only cards that failed in, or read differently from, that file
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Game, RULES, Abort } from '../public/js/engine.js';
import { Agent } from '../public/js/ai.js';
import { normalize } from '../public/js/scryfall.js';
import { withOverride } from '../public/js/overrides.js';
import { watchGame } from '../public/js/invariants.js';

const args = process.argv.slice(2);
const opt = (/** @type {string} */ n) => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1]; };
const flag = (/** @type {string} */ n) => { const i = args.indexOf(n); if (i < 0) return false; args.splice(i, 1); return true; };
const part = (opt('--part') || '').split('/').map(Number), json = opt('--json'), ALL = flag('--all'), EVERY = flag('--every'), since = opt('--since');
const names = args.map(a => a.toLowerCase());
const file = (/** @type {string} */ f) => new URL(f, import.meta.url);

if (!names.length && !part[1]) {
  const n = Math.max(2, Math.min(12, Math.floor(cpus().length * 0.75)));
  const outs = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((ok, no) => {
    const p = spawn(process.execPath, [fileURLToPath(import.meta.url), '--part', `${i + 1}/${n}`, ...(ALL ? ['--all'] : []), ...(EVERY ? ['--every'] : []), ...(since ? ['--since', since] : [])]);
    let o = ''; p.stdout.on('data', d => { o += d; }); p.stderr.on('data', d => process.stderr.write(d));
    p.on('close', c => { try { ok(JSON.parse(o)); } catch { no(new Error(`part ${i + 1} ended with ${c}: ${o.slice(-300)}`)); } });
  })));
  const all = outs.flatMap(x => /** @type {any} */ (x)), bad = all.filter(x => x.bad.length), idle = all.filter(x => !x.bad.length && x.idle);
  if (json) writeFileSync(json, JSON.stringify(all));
  for (const x of bad.slice(0, 60)) console.log(`FAIL ${x.n}: ${x.bad.slice(0, 2).join(' | ').slice(0, 260)}`);
  console.log(`Card play: ${all.length} cards played at rules ${RULES}, ${bad.length} failed, ${idle.length} never got to act`);
  process.exit(bad.length ? 1 : 0);
}

const raws = ALL ? gunzipSync(readFileSync(file('../public/cards/oracle-cards.jsonl.gz'))).toString('utf8').split('\n').filter(Boolean).map(l => JSON.parse(l))
  .filter((/** @type {any} */ c) => !/^(planar|scheme|vanguard)$/.test(c.layout)) : [...JSON.parse(readFileSync(file('./cards-snapshot.json'), 'utf8')), ...Object.values(JSON.parse(readFileSync(file('./interaction-cards.json'), 'utf8')))];
/** @type {Map<string, any>} */ const byName = new Map(raws.map((/** @type {any} */ c) => [c.name.toLowerCase(), c]));
for (const c of raws) if (c.name.includes(' // ') && !byName.has(c.name.split(' // ')[0].toLowerCase())) byName.set(c.name.split(' // ')[0].toLowerCase(), c);
const golden = JSON.parse(readFileSync(file('./golden-cards.json'), 'utf8'));
for (const c of Object.values(golden)) if (!byName.has(/** @type {any} */ (c).name.toLowerCase())) byName.set(/** @type {any} */ (c).name.toLowerCase(), c);
const mk = (/** @type {any} */ c) => normalize({ ...c, legalities: c.legalities || {}, image_uris: {} });
const kit = new Map(); const get = (/** @type {string} */ n) => { if (!kit.has(n)) kit.set(n, mk(byName.get(n.toLowerCase()))); return kit.get(n); };

const has = (/** @type {string} */ n) => byName.has(n.toLowerCase());
const LANDS = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Forest', 'Darksteel Citadel'].filter(has);
// (changelings answer to every creature type; one of each kind of permanent a filter may ask for)
const MINE = ['Universal Automaton', 'Masked Vandal', 'Serra Angel', 'Sol Ring', 'Glorious Anthem', 'Goblin Guide', 'Isamaru, Hound of Konda', "Smuggler's Copter", 'Bonesplitter', 'Llanowar Elves', 'Liliana Vess'].filter(has);
const THEIRS = ['Universal Automaton', 'Hill Giant', 'Mind Stone', 'Glorious Anthem', 'Air Elemental', 'Grizzly Bears', 'Llanowar Elves', 'Bonesplitter', 'Liliana Vess'].filter(has);
const GY = ['Lightning Bolt', 'Grizzly Bears', 'Sol Ring', 'Divination', 'Hill Giant', 'Forest', 'Glorious Anthem', 'Masked Vandal'].filter(has);

/** A seat that follows a script: it attacks with everything, blocks what it can and uses the card being tested */
class Script extends Agent {
  /** @param {any} job */ constructor(job) { super('balanced'); this.job = job; }
  async mainPhase(/** @type {any} */ g, /** @type {any} */ p) { if (p.idx === 0 && this.job.main) await this.job.main(g, p); }
  declareAttackers(/** @type {any} */ g, /** @type {any} */ p) { const l = p.battlefield.filter((/** @type {any} */ o) => g.canAttack(o)); return l.map((/** @type {any} */ o) => ({ o, target: g.opponents(p)[0].idx })); }
  declareBlockers(/** @type {any} */ g, /** @type {any} */ q, /** @type {any[]} */ mine) {
    const free = q.battlefield.filter((/** @type {any} */ b) => b.fx.type.creature && !b.tapped), out = [];
    const o = this.job.o, first = [...mine].sort((x, y) => +(y === o && g.turn % 2 === 0) - +(x === o && g.turn % 2 === 0));
    // (the card under test is blocked every other turn; when it defends, it blocks)
    for (const a of first) { if (a === o && g.turn % 2) continue; const b = [o, ...free].find(x => x && free.includes(x) && g.canBlock(x, a)); if (b) { free.splice(free.indexOf(b), 1); out.push({ b, a }); } }
    return out;
  }
  async combatTrick(/** @type {any} */ g, /** @type {any} */ q) { if (q.idx === 0 && this.job.combat) await this.job.combat(g, q); return null; }
  async combatResponse() { return null; }
  async endOfTurn() {}
  async respond() { return null; }
}

/** the other face of a card: the back of a transforming one, or the half that is cast or played instead (an adventure, a modal
 * card's back, a split card's second half) @param {any} c */
const otherFace = c => { const x = c.v8 || c; return (/transform/.test(c.layout || '') && x.backCard?.fx?.type?.permanent ? x.backCard : x.altFace) || null; };
/** @param {any} raw @param {boolean} loud @param {boolean} [other] play its other face */
async function play(raw, loud, other = false) {
  const c = mk(raw), bad = /** @type {string[]} */ ([]), seen = /** @type {string[]} */ ([]);
  const alt = other && !!(c.v8 || c).altFace, back = other && !alt, face = other ? otherFace(c) : c, now = withOverride(face.v51 || face.v26 || face, RULES), mine67 = !!(now.fx.read67?.length || now.fx.one67);
  let acts = 0, beats = 0;
  /** @type {any} */ const job = { o: null };
  const seat = (/** @type {number} */ i, /** @type {string[]} */ bf, /** @type {string[]} */ hand) => {
    const l = [...bf, ...hand, ...GY]; for (let k = 0; k < 16; k++) l.push(['Forest', 'Grizzly Bears', 'Lightning Bolt', 'Island'][k % 4]);
    /** @type {Record<string, number>} */ const n = {}; for (const x of l) n[x] = (n[x] || 0) + 1;
    return { playerName: `P${i + 1}`, deckName: 'test', color: '#888', agent: new Script(i === 0 ? job : { o: null }), commanders: [], cards: [...Object.entries(n).map(([k, qty]) => ({ card: get(k), qty })), ...(i === 0 ? [{ card: c, qty: 1 }] : [])] };
  };
  const b0 = [...LANDS, ...MINE], b1 = [...LANDS.slice(0, 5), ...THEIRS], hand = ['Divination', 'Grizzly Bears', 'Lightning Bolt', 'Forest', 'Sol Ring'];
  const g = new Game([seat(0, b0, hand), seat(1, b1, ['Grizzly Bears', 'Forest']), seat(2, b1, ['Forest', 'Lightning Bolt'])], { beat: async () => { if (++beats > 4000) throw new Abort(); } }, { seed: 7, noLearning: true, format: 'commander' });
  const found = watchGame(g); g.layersOnce67 = -1;
  g.on('do67', (/** @type {any} */ d) => { if (d.src?.card.name === face.name || d.src?.card.name === c.name || d.src?.card.frontName === c.frontName) { acts++; seen.push(d.op.op); } });
  const use = async (/** @type {any} */ o, /** @type {any} */ p) => {
    for (let k = 0; k < 6 && o.zone === 'battlefield' && !g.over; k++) {
      const ab = g.abilitiesOf(o)[k]; if (!ab) break;
      p.infiniteMana = g.turn; const was = o.tapped; if (ab.tap) o.tapped = false;
      if (g.canActivate(p, o, ab)) await g.activate(p, o, ab); else if (ab.tap) o.tapped = was;
      await g.sba();
    }
  };
  const castIt = async (/** @type {any} */ o, /** @type {any} */ p) => { p.infiniteMana = g.turn;
    if (alt) { if (g.aftermath(o) && o.zone === 'hand') g.move(o, 'graveyard'); const f = o.card.altFace; if (!f) return false; if (!f.fx.type.land) return g.castFace(p, o); if (!o.fx.type.land) return g.playLand(p, o); g.useFace(o, f); return g.playLand(p, o); }
    if (o.fx.type.land) return g.playLand(p, o); const x = now.fx.modes ? {} : {}; return g.cast(p, o, x); };
  try {
    await g.setupPuzzle({ name: 'test', players: [{ battlefield: b0, hand: [...hand, c.name], graveyard: GY }, { battlefield: b1, hand: ['Grizzly Bears', 'Forest'], graveyard: GY }, { battlefield: b1, hand: ['Forest', 'Lightning Bolt'], graveyard: GY }] });
    g.phase = 'main1'; g.turn = 1; g.active = 0;
    const p = g.players[0], o = p.hand.find((/** @type {any} */ x) => x.card.name === c.name); if (!o) throw new Error('not in hand');
    job.o = o;
    for (const n of ['Goblin Guide', 'Llanowar Elves']) { const x = p.battlefield.find((/** @type {any} */ y) => y.card.name === n); if (x) x.damage = 0; }
    if (back) { g.move(o, 'battlefield'); g.flipFace(o); if (o.card.loyalty) o.loyalty = parseInt(o.card.loyalty, 10) || 0; g.trigger(o, 'etb'); } else await castIt(o, p);
    await g.sba();
    if (!back && now.fx.type.permanent && o.zone === 'hand') { g.move(o, 'battlefield'); g.trigger(o, 'etb'); await g.sba(); }
    if ((o.fx.type.aura || o.fx.type.equipment) && !o.attachedTo && o.zone === 'battlefield') { const h = p.battlefield.find((/** @type {any} */ x) => x.fx.type.creature && x !== o && x.card.name === 'Serra Angel'); if (h) o.attachedTo = h; }
    o.sick = false;
    await use(o, p);
    if (o.fx.pw?.length && o.zone === 'battlefield') for (const ab of [...o.fx.pw]) { if (o.zone !== 'battlefield') break; o.loyalty = Math.max(o.loyalty || 0, 12); o.usedPW = false; await g.activatePW(p, o, ab); await g.sba(); }
    for (let k = 0; k < 3 && o.fx.saga && o.zone === 'battlefield'; k++) { o.lore++; g.chapter(o); await g.sba(); }
    job.main = async (/** @type {any} */ _g, /** @type {any} */ p) => {
      p.infiniteMana = g.turn;
      if (o.zone === 'hand' && !back) await castIt(o, p);
      for (const n of ['Grizzly Bears', 'Lightning Bolt', 'Sol Ring']) { const x = p.hand.find((/** @type {any} */ y) => y.card.name === n); if (x && g.phase === 'main1' && g.canCast(p, x)) { await g.cast(p, x, {}); await g.sba(); } }
      const l = p.hand.find((/** @type {any} */ y) => y.fx.type.land); if (l && !p.landsPlayed) await g.playLand(p, l);
      await use(o, p);
    };
    let tricks = 0;
    job.combat = async (/** @type {any} */ _g, /** @type {any} */ p) => { if (tricks++) return; if (o.zone === 'hand' && !back) { await castIt(o, p); await g.sba(); } else await use(o, p); };
    // two of its controller's turns and one of each opponent, then it dies
    for (let t = 0; t < 4 && !g.over; t++) { if (o.zone === 'battlefield') o.damage = 0; for (const q of g.players) q.life = Math.max(q.life, 20); await g.takeTurn(g.players[t % 3]); }
    if (o.zone === 'battlefield' && !g.over) { g.move(o, 'graveyard'); await g.sba(); }
  } catch (e) { const er = /** @type {any} */ (e); if (er instanceof Abort) bad.push('never ends'); else bad.push(`throws ${er.message} ${String(er.stack).split('\n').slice(1, 3).map(x => x.trim().replace(/\(?file:.*\/js\//, '')).join(' < ').slice(0, 160)}`); }
  for (const e of g.logEntries) if (/Simulator error|isn't played/.test(e.html)) bad.push(e.html.replace(/<[^>]+>/g, '').slice(0, 200));
  for (const [, v] of found) bad.push(`rule broken: ${v.text}`);
  if (loud) console.log(g.logEntries.map((/** @type {any} */ e) => '  ' + e.html.replace(/<[^>]+>/g, '')).filter((/** @type {string} */ x) => bad.length || x.includes(c.name) || x.includes(c.frontName || '\0') || /delayed/.test(x)).slice(0, 60).join('\n'));
  const still = now.fx.st67?.length && !now.fx.w67?.length && !JSON.stringify(now.fx).includes('do67');
  return { n: other ? `${c.name} (other face)` : c.name, bad, idle: mine67 && !acts && !still, acts: [...new Set(seen)] };
}

const hash = (/** @type {any} */ c) => createHash('sha1').update(JSON.stringify(withOverride(c.v51 || c.v26 || c, RULES).fx, (_, v) => (v instanceof Set ? [...v] : v))).digest('hex').slice(0, 12);
if (names.length) { for (const n of names) { const raw = byName.get(n); if (!raw) { console.log(`no card ${n}`); continue; } console.log(`== ${raw.name}`); const r = await play(raw, true); console.log(`  -> ${r.bad.length ? 'FAIL ' + r.bad.join(' | ') : 'ok'}${r.idle ? ' (idle)' : ''} ${r.acts.join(',')}`); if (otherFace(mk(raw))) { console.log(`== ${raw.name} (other face)`); const x = await play(raw, true, true); console.log(`  -> ${x.bad.length ? 'FAIL ' + x.bad.join(' | ') : 'ok'}${x.idle ? ' (idle)' : ''}`); } } }
else {
  const out = [], was = new Map(since ? JSON.parse(readFileSync(since, 'utf8')).map((/** @type {any} */ x) => [x.n, x]) : []);
  for (const [i, raw] of raws.entries()) {
    if (i % part[1] !== part[0] - 1) continue;
    let c; try { c = mk(raw); } catch { continue; }
    if (!EVERY) { const v = withOverride(c.v51 || c.v26 || c, RULES); if (!v.fx.read67?.length && !v.fx.one67) continue; }
    const of = otherFace(c), h = hash(c) + (of ? hash(of) : ''), old = /** @type {any} */ (was.get(c.name));
    const old2 = of && was.get(`${c.name} (other face)`);
    if (old && old.h === h && !old.bad.length && (!of || (old2 && !old2.bad.length))) { out.push(old, ...(of ? [old2] : [])); continue; }
    out.push({ ...(await play(raw, false)), h });
    if (of) out.push({ ...(await play(raw, false, true)), h });
  }
  process.stdout.write(JSON.stringify(out), () => process.exit(0));
}
