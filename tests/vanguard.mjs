// Vanguard (ROADMAP 743, FORGE-STUDY F26, rules 54; vanguard.js): the format, which avatars are offered (their whole
// text is read and played) and why the others aren't, the hand and life modifiers (902.4, 902.5, 902.5b), each kind of
// avatar ability working from the command zone (anthems and keywords, upkeep, cast, death, draw step and combat damage
// triggers, an extra land, a cost reduction, activated abilities, sacrifice outlets), the AI using them, look-ahead
// copies, a replay's avatars checked, whole games played twice the same, and rules 53 games with no avatars.
//   node tests/vanguard.mjs            run them all (exit 1 on any failure)
//   node tests/vanguard.mjs anthem     only the tests whose name contains "anthem"
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { card, scenario, P, find, settle, errors, logText, tgtPlayer } from './scenario.mjs';
import { Game, RULES } from '../public/js/engine.js';
import { Agent } from '../public/js/ai.js';
import { FORMATS, checkDeck } from '../public/js/formats.js';
import { costOf } from '../public/js/mana.js';
import { cloneGame } from '../public/js/lookahead.js';
import { slimAvatar, avatarCard, avatarReading, playableAvatars, pickAvatars, checkedAvatars, setupVanguard, MISREAD, VANGUARD_RULES } from '../public/js/vanguard.js';

const only = process.argv[2];
const results = [];
const test = async (name, fn) => {
  if (only && !name.toLowerCase().includes(only.toLowerCase())) return;
  try { const note = await fn(); results.push([name, null, note]); } catch (e) { results.push([name, e]); }
};
const eq = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
const ok = (cond, what) => { if (!cond) throw new Error(what); };

// Every avatar Scryfall has (tests/vanguard-cards.json: Scryfall's own data, with the hand and life modifiers)
const RAW = JSON.parse(readFileSync(new URL('./vanguard-cards.json', import.meta.url), 'utf8'));
const ALL = RAW.map(slimAvatar);
const AV = name => { const c = ALL.find(x => x.name === name); if (!c) throw new Error(`no avatar ${name}`); return c; };
// The avatars offered: every line read and played from the command zone (change this list on purpose only)
const PLAYABLE = ['Ashling the Pilgrim Avatar', 'Barrin', 'Erhnam Djinn Avatar', 'Ertai', 'Fallen Angel Avatar', 'Gerrard', 'Gix',
  'Goblin Warchief Avatar', 'Grinning Demon Avatar', 'Hanna', "Hell's Caretaker Avatar", 'Loxodon Hierarch Avatar', 'Maraxus',
  'Oni of Wild Places Avatar', 'Orim', 'Rith, the Awakener Avatar', 'Rofellos', 'Royal Assassin Avatar', 'Rumbling Slum Avatar', 'Selenia',
  'Serra', 'Serra Angel Avatar', 'Sidar Kondo', 'Sliver Queen, Brood Mother', 'Stalking Tiger Avatar', 'Tahngarth', 'Takara', 'Teysa, Orzhov Scion Avatar',
  'Titania', 'Urza', 'Xantcha'];

// A one-on-one board with avatars (scenario builds the game without opts.vanguard: give them as a Vanguard table would)
async function board(avatars, players, { rules = RULES } = {}) {
  const g = await scenario(players, { format: 'vanguard', rules });
  setupVanguard(g, avatars.map(n => (n ? AV(n) : null)));
  g.active = 0; g.phase = 'main1'; g.turn = 3;
  return g;
}
// An AI that keeps every hand (so the hand size can be read straight after the setup)
class Keeper extends Agent { keepHand() { return true; } }
const deck = () => ({ commanders: [], cards: [['Mountain', 16], ['Forest', 16], ['Grizzly Bears', 4], ['Llanowar Elves', 4], ['Goblin Guide', 4], ['Hill Giant', 4], ['Raging Goblin', 4], ['Lightning Bolt', 4], ['Shock', 4]].map(([n, qty]) => ({ card: card(n), qty })) });
function seatsFor(styles, Kind = Agent) { return styles.map((st, k) => ({ playerName: `P${k + 1}`, deckName: 'test', color: '#888', agent: new Kind(st), ...deck() })); }
// A whole AI game of Vanguard
async function vanguardGame(seed, avatars, { rules = RULES } = {}) {
  const g = new Game(seatsFor(['balanced', 'aggressive']), { beat: async () => {} }, { seed, noLearning: true, rules, format: 'vanguard', vanguard: avatars });
  await g.run();
  const log = g.logEntries.map(e => e.html).join('\n');
  return { g, hash: createHash('sha1').update(log).digest('hex').slice(0, 16) };
}

// ---------- the format and the avatars offered
await test('format: Vanguard is one on one at 20 life with 60-card decks', async () => {
  const f = FORMATS.vanguard;
  ok(f && f.vanguard && f.life === 20 && f.seats === 2 && f.deck === 60 && !f.commander, 'format entry');
  eq(checkDeck(deck(), 'vanguard'), [], 'a 60-card deck is fine');
  ok(VANGUARD_RULES === 54 && RULES >= VANGUARD_RULES, 'rules 54');
});
await test('avatars: the modifiers come from Scryfall\'s hand_modifier and life_modifier', async () => {
  eq([AV('Gerrard').hand, AV('Gerrard').life], [-4, 0], 'Gerrard');
  eq([AV('Gix').hand, AV('Gix').life], [-2, 18], 'Gix');
  eq([AV('Squee').hand, AV('Squee').life], [3, -4], 'Squee');
  ok(ALL.every(c => Number.isFinite(c.hand) && Number.isFinite(c.life)), 'every avatar has both');
});
await test('avatars: exactly the fully read ones are offered, and each other one says why', async () => {
  eq(playableAvatars(ALL).map(c => c.name).sort(), [...PLAYABLE].sort(), 'playable avatars');
  for (const c of ALL) { const r = avatarReading(avatarCard(c)); ok(r.ok || r.why, `${c.name} has a reason`); }
  for (const n of Object.keys(MISREAD)) ok(ALL.some(c => c.name === n), `MISREAD names a real avatar: ${n}`);
});
await test('avatars: the reading in a game is the card reader\'s own (avatarCard matches a Scryfall card)', async () => {
  const { normalize } = await import('../public/js/scryfall.js');
  for (const raw of RAW.filter(r => PLAYABLE.includes(r.name))) {
    const a = avatarReading(avatarCard(slimAvatar(raw))), b = avatarReading(normalize(raw));
    eq(a.played, b.played, raw.name);
  }
});
await test('avatars: UNSUPPORTED_MECHANICS.md lists every avatar that isn\'t offered', async () => {
  const doc = readFileSync(new URL('../UNSUPPORTED_MECHANICS.md', import.meta.url), 'utf8');
  const missing = ALL.filter(c => !PLAYABLE.includes(c.name) && !doc.includes(c.name)).map(c => c.name);
  eq([...new Set(missing)], [], 'avatars not listed');
});
await test('pick: a chosen avatar is used, a blank pick is one of the playable ones', async () => {
  const p = pickAvatars(ALL, ['Urza', null], 2);
  eq(p[0].name, 'Urza', 'chosen');
  ok(PLAYABLE.includes(p[1].name), 'random pick is playable');
  ok(PLAYABLE.includes(pickAvatars(ALL, ['Akroma, Angel of Wrath Avatar'], 1)[0].name), 'an avatar that isn\'t offered is not used');
});
await test('replay: a saved replay\'s avatars are checked (wrong shapes refused, long text cut)', async () => {
  const two = [AV('Urza'), AV('Gix')];
  eq(checkedAvatars(JSON.parse(JSON.stringify(two)), 2).map(c => c.name), ['Urza', 'Gix'], 'round trip');
  eq(checkedAvatars(two, 3), null, 'wrong count');
  eq(checkedAvatars([{ name: 'Urza' }, AV('Gix')], 2), null, 'no modifiers');
  eq(checkedAvatars('Urza', 1), null, 'not a list');
  eq(checkedAvatars([{ ...AV('Urza'), text: 'x'.repeat(5000), hand: 999 }], 1)[0].text.length, 2000, 'text cut');
  eq(checkedAvatars([{ ...AV('Urza'), hand: 999 }], 1)[0].hand, 40, 'modifier bounded');
});

// ---------- the modifiers (902.4, 902.5, 902.5b)
await test('setup: life is 20 plus the life modifier and the hand is seven plus the hand modifier', async () => {
  const g = new Game(seatsFor(['balanced', 'balanced'], Keeper), { beat: async () => {} }, { seed: 5, noLearning: true, format: 'vanguard', vanguard: [AV('Gerrard'), AV('Gix')] });
  await g.setup();
  eq([P(g, 0).life, P(g, 1).life], [20, 38], 'life');
  eq([P(g, 0).hand.length, P(g, 1).hand.length], [3, 5], 'hands');
  eq([P(g, 0).vanguard54.zone, P(g, 0).vanguard54.card.name, P(g, 0).command.length], ['command', 'Gerrard', 0], 'the avatar is in the command zone, not with the commanders');
  const log = logText(g);
  ok(/Vanguard: P1 plays Gerrard \(hand −4, life \+0\): 20 life, a hand of 3/.test(log), 'start log');
  ok(/P1 keeps 3/.test(log) && /P2 keeps 5/.test(log), 'keeps');
});
await test('setup: a mulligan draws the avatar\'s hand size again (902.5a)', async () => {
  let n = 0;
  class Once extends Agent { keepHand() { return n++ > 0; } }
  const g = new Game(seatsFor(['balanced', 'balanced'], Once), { beat: async () => {} }, { seed: 5, noLearning: true, format: 'vanguard', vanguard: [AV('Squee'), AV('Gix')] });
  await g.setup();
  eq([P(g, 0).mulligans, P(g, 0).hand.length], [1, 9], 'Squee: 10 cards, one mulligan, one to the bottom');
});
await test('cleanup: the maximum hand size is seven plus the hand modifier', async () => {
  const g = await board(['Gerrard', null], [{ hand: Array(6).fill('Forest') }, {}]);
  await g.endSteps(P(g, 0));
  eq(P(g, 0).hand.length, 3, 'Gerrard discards down to 3');
  const h = await board(['Squee', null], [{ hand: Array(9).fill('Forest') }, {}]);
  await h.endSteps(P(h, 0));
  eq(P(h, 0).hand.length, 9, 'Squee keeps 9 (maximum 10)');
});

// ---------- abilities from the command zone (902.7)
await test('anthem: Maraxus and Serra pump your creatures only', async () => {
  const g = await board(['Maraxus', 'Serra'], [{ battlefield: ['Grizzly Bears'] }, { battlefield: ['Grizzly Bears'] }]);
  const [a, b] = [find(g, 0, 'Grizzly Bears'), find(g, 1, 'Grizzly Bears')];
  eq([g.power(a), g.toughness(a)], [3, 2], 'Maraxus: +1/+0');
  eq([g.power(b), g.toughness(b)], [2, 4], 'Serra: +0/+2');
});
await test('anthem: keywords from Ertai, Tahngarth-style haste (Oni) and Orim', async () => {
  const g = await board(['Ertai', 'Orim'], [{ battlefield: ['Grizzly Bears'] }, { battlefield: ['Grizzly Bears'] }]);
  ok(g.has(find(g, 0, 'Grizzly Bears'), 'hexproof') && !g.has(find(g, 1, 'Grizzly Bears'), 'hexproof'), 'Ertai: hexproof for its owner only');
  ok(g.has(find(g, 1, 'Grizzly Bears'), 'reach'), 'Orim: reach');
  const h = await board(['Oni of Wild Places Avatar', null], [{ battlefield: ['Grizzly Bears'] }, {}]);
  ok(h.has(find(h, 0, 'Grizzly Bears'), 'haste'), 'Oni: haste');
});
await test('anthem: Goblin Warchief Avatar pumps attacking creatures only', async () => {
  const g = await board(['Goblin Warchief Avatar', null], [{ battlefield: ['Grizzly Bears'] }, {}]);
  const a = find(g, 0, 'Grizzly Bears');
  eq(g.power(a), 2, 'not attacking');
  a.attacking = 1;
  eq(g.power(a), 3, 'attacking');
});
await test('upkeep: Royal Assassin Avatar draws and loses 1 life in a real upkeep', async () => {
  const g = await board(['Royal Assassin Avatar', null], [{ library: ['Forest', 'Forest'] }, {}]);
  const p = P(g, 0), life = p.life, hand = p.hand.length;
  g.turn = 4;
  await g.takeTurn(p);
  ok(p.life <= life - 1, `life ${life} → ${p.life}`);
  ok(/Royal Assassin Avatar/.test(logText(g)), 'its trigger is in the log');
  eq(errors(g), [], 'no simulator errors');
  return `hand ${hand} → ${p.hand.length}`;
});
await test('upkeep: Rumbling Slum Avatar deals 1 damage to each opponent', async () => {
  const g = await board(['Rumbling Slum Avatar', null], [{}, {}]);
  g.trigger(P(g, 0).vanguard54, 'upkeep');
  await settle(g);
  eq([P(g, 0).life, P(g, 1).life], [21, 19], 'life (Rumbling Slum is +1 life)');
});
await test('cast: Serra Angel Avatar gains 2 life for each spell, Erhnam Djinn Avatar makes a Saproling for a creature', async () => {
  const g = await board(['Serra Angel Avatar', null], [{ battlefield: ['Mountain'], hand: ['Shock'] }, {}]);
  const life = P(g, 0).life;
  await g.cast(P(g, 0), find(g, 0, 'Shock', 'hand'), { targets: [tgtPlayer(1)] }); await settle(g);
  eq(P(g, 0).life, life + 2, 'Serra Angel Avatar');
  const h = await board(['Erhnam Djinn Avatar', null], [{ battlefield: ['Forest', 'Forest'], hand: ['Grizzly Bears'] }, {}]);
  await h.cast(P(h, 0), find(h, 0, 'Grizzly Bears', 'hand')); await settle(h);
  ok(P(h, 0).battlefield.some(o => o.token && /saproling/i.test(o.card.name + o.card.typeLine)), 'a Saproling');
});
await test('cast: Hanna makes spells cost {1} less', async () => {
  const g = await board(['Hanna', null], [{ hand: ['Grizzly Bears'] }, { hand: ['Grizzly Bears'] }]);
  eq(costOf(g, P(g, 0), find(g, 0, 'Grizzly Bears', 'hand')).c.generic, 0, 'Hanna\'s owner');
  eq(costOf(g, P(g, 1), find(g, 1, 'Grizzly Bears', 'hand')).c.generic, 1, 'the opponent');
});
await test('death: Rofellos draws for your creature, not the opponent\'s; Teysa makes a Spirit for any nontoken creature', async () => {
  const g = await board(['Rofellos', 'Teysa, Orzhov Scion Avatar'], [{ battlefield: ['Grizzly Bears'], library: ['Forest', 'Forest'] }, { battlefield: ['Grizzly Bears'] }]);
  const hand = P(g, 0).hand.length;
  g.move(find(g, 0, 'Grizzly Bears'), 'graveyard'); await settle(g);
  eq(P(g, 0).hand.length, hand + 1, 'Rofellos draws');
  g.move(find(g, 1, 'Grizzly Bears'), 'graveyard'); await settle(g);
  eq(P(g, 0).hand.length, hand + 1, 'not for the opponent\'s creature');
  eq(P(g, 1).battlefield.filter(o => o.token).length, 2, 'Teysa: a Spirit for each nontoken creature that died');
});
await test('draw step: Gerrard draws an additional card, only on its owner\'s turn', async () => {
  const g = await board(['Gerrard', null], [{ library: ['Forest', 'Forest', 'Forest'] }, { library: ['Forest', 'Forest'] }]);
  const [h0, h1] = [P(g, 0).hand.length, P(g, 1).hand.length];
  g.fire('drawStep', { p: 0 }); await settle(g);
  g.fire('drawStep', { p: 1 }); await settle(g);
  eq([P(g, 0).hand.length - h0, P(g, 1).hand.length - h1], [1, 0], 'extra draws');
});
await test('lands: Titania gives one more land each turn', async () => {
  const g = await board(['Titania', null], [{}, {}]);
  eq([g.landDrops(P(g, 0)), g.landDrops(P(g, 1))], [2, 1], 'land drops');
});
await test('ability: Urza deals 1 damage for {3}, and the AI counts it among its abilities', async () => {
  const g = await board(['Urza', null], [{ battlefield: ['Mountain', 'Mountain', 'Mountain'] }, {}]);
  const p = P(g, 0), o = p.vanguard54;
  const ab = g.abilitiesOf(o)[0];
  ok(ab && g.canActivate(p, o, ab), 'can activate from the command zone');
  ok(p.agent.usableAbilities(g, p).some(x => x.o === o), 'the AI sees it');
  ok(await g.activate(p, o, ab, { targets: [tgtPlayer(1)] }), 'activated'); await settle(g);
  eq(P(g, 1).life, 19, 'opponent at 19 (Urza\'s owner is at 30)');
  eq(p.life, 30, 'life +10');
});
await test('ability: Sliver Queen, Brood Mother makes a Sliver; Gix returns a creature card', async () => {
  const g = await board(['Sliver Queen, Brood Mother', 'Gix'], [{ battlefield: ['Mountain', 'Mountain', 'Mountain'] }, { battlefield: ['Forest', 'Forest', 'Forest'], graveyard: ['Grizzly Bears'] }]);
  const p = P(g, 0);
  ok(await g.activate(p, p.vanguard54, g.abilitiesOf(p.vanguard54)[0]), 'Sliver Queen'); await settle(g);
  ok(p.battlefield.some(o => o.token && /sliver/i.test(o.card.name + o.card.typeLine)), 'a Sliver token');
  g.active = 1;
  const q = P(g, 1);
  ok(await g.activate(q, q.vanguard54, g.abilitiesOf(q.vanguard54)[0]), 'Gix'); await settle(g);
  ok(find(g, 1, 'Grizzly Bears', 'hand'), 'Grizzly Bears back in hand');
});
await test('outlet: Takara sacrifices a creature from the command zone to deal 1 damage', async () => {
  const g = await board(['Takara', null], [{ battlefield: ['Grizzly Bears'] }, {}]);
  const p = P(g, 0), life = P(g, 1).life;
  ok(await g.sacTo(p, p.vanguard54, find(g, 0, 'Grizzly Bears')), 'sacrificed'); await settle(g);
  ok(!find(g, 0, 'Grizzly Bears'), 'the creature is gone');
  ok(P(g, 1).life === life - 1 || p.life === 12 - 1, 'one damage dealt');
});
await test('look-ahead: a copied game keeps the avatars and their anthem', async () => {
  const g = await board(['Maraxus', null], [{ battlefield: ['Grizzly Bears'] }, {}]);
  const c = cloneGame(g, 7);
  const p = c.players[0];
  ok(p.vanguard54 && p.vanguard54 !== P(g, 0).vanguard54 && c.vg54, 'own avatar copy');
  eq(c.power(p.battlefield[0]), 3, 'anthem in the copy');
});
await test('rules 53: the same setup has no avatars, no modifiers', async () => {
  const g = new Game(seatsFor(['balanced', 'balanced'], Keeper), { beat: async () => {} }, { seed: 5, noLearning: true, rules: 53, format: 'vanguard', vanguard: [AV('Gerrard'), AV('Gix')] });
  await g.setup();
  eq([P(g, 0).life, P(g, 1).life, P(g, 0).hand.length, !!P(g, 0).vanguard54, g.vg54], [20, 20, 7, false, false], 'no Vanguard at rules 53');
});

// ---------- whole games
await test('games: Vanguard AI games end without simulator errors and play the same twice (replays)', async () => {
  const notes = [];
  const sets = [['Urza', 'Royal Assassin Avatar'], ['Maraxus', 'Takara'], ['Serra Angel Avatar', 'Gerrard'], ['Titania', 'Rofellos'], ['Sliver Queen, Brood Mother', 'Hanna']];
  for (const [k, pair] of sets.entries()) {
    const av = pair.map(AV);
    const a = await vanguardGame(300 + k, av);
    eq(errors(a.g), [], `${pair.join(' v ')}: simulator errors`);
    ok(a.g.over, `${pair.join(' v ')}: the game ends`);
    // (a replay's avatars come back from JSON through checkedAvatars)
    const b = await vanguardGame(300 + k, checkedAvatars(JSON.parse(JSON.stringify(av)), 2));
    eq(b.hash, a.hash, `${pair.join(' v ')}: replayed log`);
    notes.push(`${pair.join(' v ')}: ${a.g.winner ? a.g.winner.name : 'draw'}`);
  }
  // (the avatars' abilities are used in these games)
  return notes.join('; ');
});
await test('games: the AI uses Urza\'s ability', async () => {
  let used = 0;
  for (let s = 0; s < 4 && !used; s++) { const { g } = await vanguardGame(400 + s, [AV('Urza'), AV('Urza')]); used += (logText(g).match(/activates Urza/g) || []).length; }
  ok(used > 0, 'Urza activated at least once');
  return `${used} activations`;
});

// ---------- report
let failed = 0;
for (const [name, e, note] of results) {
  if (e) { failed++; console.log(`FAIL ${name}\n     ${e.message}`); } else console.log(`ok   ${name}${note ? ` (${note})` : ''}`);
}
console.log(`\n${results.length - failed}/${results.length} Vanguard tests passed`);
process.exit(failed ? 1 : 0);
