// Four-player Commander game engine. Rule numbers in the log refer to the Comprehensive Rules.
import { analyzeCard, needsTarget, needsTargetIn, condText } from './effects.js';
import { cleanStart, arrangeDeal, rollTurnOrder, DEALS } from './opening12.js';
import * as C50 from './cards50.js';
import * as C51 from './cards51.js';
import { makeComboBook, comboState, comboBlocked, cardKey, RESULT_TEXT, comboPlay } from './combos.js';
import { shuffle, esc, makeRng } from './util.js';
import { learnedBonus, learnedPerson } from './learn.js';
import { threatFeatures, threatMult } from './threat.js';
import { setupPlanar, planarStartLog, planarMain } from './planar.js';
import { setupMomir } from './momir.js';
import { setupVanguard, vanguardStartLog } from './vanguard.js';
import * as combat from './combat.js';
import * as mana from './mana.js';
import * as resolve from './resolve.js';
import * as triggers from './triggers.js';
import * as zones from './zones.js';
import * as comboplay from './comboplay.js';
import * as S from './stack.js';
import { formatOf } from './formats.js';
import { withOverride, withFaces74 } from './overrides.js';
import * as C65 from './cards65.js';
import * as C66 from './cards66.js';
import * as P67 from './play67.js';
import * as P68 from './play68.js';
import * as P69 from './play69.js';
import * as P70 from './play70.js';
import * as P71 from './play71.js';
import * as P72 from './play72.js';
import * as P73 from './play73.js';
import * as P74 from './play74.js';
import * as P75 from './play75.js';
import * as P76 from './play76.js';
import * as P77 from './play77.js';
import * as P78 from './play78.js';
import * as P79 from './play79.js';
import * as P80 from './play80.js';
import * as P81 from './play81.js';
import { spent68 } from './mana68.js';
import { forbids } from './forbids.js';
import { costProblems } from './costs.js';
import { switched52 } from './layers.js';
import * as K from './kingdomsPlay.js';
import { DUNGEONS, roomEffects, ventureChoices } from './dungeons.js';
// (ARCHITECTURE_AUDIT A-1) these live in basics.js so the section modules don't import engine.js back; re-exported here
import { COLORS, Abort, parseCost, hasPhyrexian } from './basics.js';
export { COLORS, Abort, parseCost, hasPhyrexian };

export const PHASES = [
  ['untap', 'Untap'], ['upkeep', 'Upkeep'], ['draw', 'Draw'], ['main1', 'Main 1'],
  ['combat', 'Combat'], ['main2', 'Main 2'], ['end', 'End'],
];
// Rules version: rules added in Round 5 and later only apply to games started at this version or newer, so
// replays saved before them still play out the same (a replay with no "rules" field is version 4)
// (rules 10: loops of triggers are classified by loops.js; replays at 4–9 keep the old loop handling)
// (rules 11: combos are played out with the real cards, comboplay.js; replays at 4–10 keep the combo shortcut)
// (rules 14: replacement effects through one loop, replacements.js: zone changes, draws, damage prevention, tokens,
// entering tapped; replays at 4–13 keep the inline handling)
// (rules 13: six popular cards read in full, with delayed triggers, phasing and "life can't change": Phase 2E;
// replays at 4–12 keep the old readings)
// (rules 12: Phyrexian symbols can be paid with 2 life and two-brid {2/W} symbols with {2}: mana.js; replays at 4–11
// pay them with their color, as before)
// (rules 15: the stack and priority, Phase 2G, stack.js: priority goes round until every player passes in succession,
// with no 8-response cap; the active player gets priority after each resolution; simultaneous triggers all go on the
// stack in APNAP order with their targets chosen then; targets are checked while casting and activating; replays at
// 4–14 keep the old loop)
// (rules 16: card abilities, Phase 2I: protection is one check for damage, enchanting/equipping, blocking and targeting
// with more qualities than colors, and granted protection is protection (not hexproof); prowess is a trigger that uses
// the stack and counts granted prowess; the regular combat damage step is dealt by the creatures that didn't deal
// first-strike damage plus double strikers; deathtouch counts damage dealt as -1/-1 counters; "activate only if you
// control …" on mana abilities; Cavern of Souls tapped by hand keeps its restricted mana; replays at 4–15 keep the old
// handling)
// (rules 17: the 1.31.0 audit, AUDIT-ROADMAP.md items 205 to 211: "X, where X is …" counted on resolution; a coin
// flip is a seeded flip and an "if" the reader can't read no longer counts as true; counterspells keep their "unless
// … pays", mana value and color conditions; targets keep their restrictions (nonblack, mana value, power …) and are
// checked by the engine; creatures that die together see each other die; "until this leaves the battlefield" exile
// comes back; Chrome Mox needs its imprinted card; replays at 4–16 keep the old handling)
// (rules 20, Phase 2O: the engine keeps casting timing itself (mana.js castTimingOk: no sorcery-speed spell outside its
// controller's main phase with an empty stack, item 200); Humility-style "all creatures lose all abilities and have base
// power and toughness N/N" is read and applied in layers 6 and 7b (Game.humility, item 212); replays at 4–19 keep the old
// handling)
// (rules 21: a person's mana loops reach unbounded mana like the AI's (727.1c): a ready mana combo is offered even with
// nothing yet to spend the mana on, and a loop played by hand twice offers "Repeat as many times as needed" (human.js);
// both add buttons, and a person's answers are recorded by button position, so replays at 4–20 keep the old lists)
// (rules 22: unbounded mana is of the colors its loop made (Player.infiniteColors): Basalt Monolith's pays generic costs
// and {C}, never a {G}; other colored symbols are paid from real sources (mana.js planPayment); replays at 4–21 pay
// everything from it, as before)
// (rules 23: table politics as cEDH pods play them: "no-win next turn" deals, a targeted player asking for a better
// target, a draw by agreement at a stalemate (every player holding interaction and wins stopped on the stack), and
// attacks by level: casual pilots go after open players and the biggest threat, cEDH pilots keep their board unless a
// player is open or pays life to win (Ad Nauseam, Necropotence); ai.js, combatai.js. Replays at 4–22 play as before)
// (rules 24, item 389: card coverage. More "if" conditions (effects.js cond24, triggers.js evalCond), more "X, where X
// is …" amounts (whereX24, mana.js dynValue 'r24'), "target player draws N and loses N life" (drawLose), a person
// picking what a copy spell copies (copyToken tr24) and choosing no target for "up to one target"; replays at 4–23
// play as before)
// (rules 25, Phase 2D: reusable mechanics from the Phase 2C audit. An unread condition is not met anywhere (before, it
// was met outside resolution); conditions on what the ability did ("this way"), on the object as it last existed, on
// the costs paid and on how a spell was cast; intervening-if conditions checked when the ability triggers (603.4);
// target words on graveyard and stack targets; spend restrictions on mana; permissions to play from other zones.
// Replays at 4-24 play as before)
// (rules 26, Phase 2E: repairs of the Phase 2C defects. "Activate only once each turn" is enforced; Gilded Drake
// exchanges control; punishers let the opponent choose; Chandra's Ignition targets; and the further repairs listed in
// audit/phase-2e. Replays at 4-25 play as before)
// (rules 27, Phase 2F: completions of partly simulated cards. Sentences about what the sentence before just did ("those
// creatures gain …", "untap it", "sacrifice that token at the beginning of the next end step"), a card's second "whenever
// you cast" trigger, channel costs that shrink per legendary creature, counterspells that exile or tuck, the Enduring
// cycle returning as enchantments, colors and creature types chosen as a card enters or resolves, and the further
// completions listed in audit/phase-2f. Replays at 4-26 play as before)
// (rules 28, mechanics audit batch 1: counters with their own rules. A stun counter is removed instead of untapping
// (122.1d), a shield counter instead of damage or destruction (122.1c), a permanent with a finality counter is exiled
// instead of going to a graveyard (122.1h), and counters of named kinds are lost when a permanent leaves the
// battlefield (400.7). Replays at 4-27 play as before)
// (rules 29, mechanics audit batch 2: rad counters. At the beginning of each player's precombat main phase they mill a
// card per rad counter, then lose 1 life and remove a rad counter for each nonland card milled (729.1); rad counters
// can be given to other players ("each player gets X rad counters"); "for each experience counter you have" is counted;
// a hone counter on an Equipment gives +1/+0 (122.1j). Replays at 4-28 play as before)
// (rules 30, mechanics audit batch 3: counter doublers on every kind of counter. Hardened Scales-style effects change
// only +1/+1 counters; Doubling Season, Vorinclex, Winding Constrictor and Lae'zel every kind, on the permanents (and
// players) their words name; Vorinclex and Lae'zel only for counters their controller puts, Doubling Season only for
// counters an effect puts (not loyalty costs). Proliferate gives one more of each kind (energy, experience, named kinds,
// time, defense), through the doublers. Replays at 4-29 play as before)
// (rules 31, mechanics audit batch 4: damage to permanents goes through the replacement loop (replacements.js
// damageObjDefs): damage doublers, prevention, protection and shield counters in the order best for the permanent's
// controller (616.1). New prevention: Crystal Barricade, Vigor, Temple Altisaur, Surge of Salvation, Take the Bait,
// Eiganjo Castle's "prevent the next 2 damage". Replays at 4-30 play as before)
// (rules 32, mechanics audit batch 5: compleated planeswalkers enter with two fewer loyalty per Phyrexian symbol paid
// with life; incubate makes an Incubator token that transforms for {2}; casualty sacrifices a creature as a spell is cast
// to copy it; renew is activated from the graveyard. Replays at 4-31 play as before)
// (rules 33, mechanics audit batch 6: optional costs as a spell is cast. Bargain (sacrifice an artifact, enchantment or
// token), conspire (tap two creatures that share a color: a copy), replicate (pay again: a copy each time), emerge
// (sacrifice a creature, cheaper by its mana value), undaunted ({1} less per opponent); and copies of a spell (storm,
// casualty, conspire, replicate) choose their own targets (707.10c). Replays at 4-32 play as before)
// (rules 34, mechanics audit batch 7: casting and returning from the graveyard. Retrace (discard a land card), mayhem
// (discarded this turn), harmonize (tap a creature to lower the cost, then exiled), disturb (cast transformed, exiled
// instead of going to a graveyard), recover, scavenge, soulshift, gravestorm (a copy per permanent put into a graveyard
// this turn) and paradigm (a free copy at each first main phase). Replays at 4-33 play as before)
// (rules 35, mechanics audit batch 8: combat keywords. Provoke (a creature untaps and must block), frenzy, renown (and
// "renowned"), boast (only after attacking, once a turn), saddle (and "attacks while saddled"), firebending (red mana
// until end of combat). Replays at 4-34 play as before)
// (rules 36, mechanics audit batch 9: banding and "bands with other". Attackers form bands, a creature blocking one member
// of a band blocks them all, the attacking player divides a blocker's damage among the band and the defending player
// divides an attacker's damage among blockers with banding; "can't be blocked by more than one creature" is no longer
// read as unblockable. Replays at 4-35 play as before)
// (rules 37, mechanics audit batch 10: counters and permanents. Sunburst, graft, reinforce, unleash, increment, tiered
// spells (one mode, paid as an additional cost; before, every mode happened), exhaust and power-up abilities (once;
// before, exhaust abilities had no limit), fortify, aura swap and transfigure. Replays at 4-36 play as before)
// (rules 38, mechanics audit batch 11: splice onto Arcane. As an Arcane spell is cast, cards in hand with splice can be
// revealed and their splice costs paid; their text is added to the spell and they stay in hand. Replays at 4-37 play
// as before)
// (rules 39, mechanics audit batch 12: gift. A gift can be promised to an opponent as the spell is cast; the gift is
// given (before the spell's other effects, or as the permanent enters) and "if the gift was promised" is checked; before,
// no gift was ever promised. Replays at 4-38 play as before)
// (rules 40, mechanics audit batch 13: layers. Abilities taken away by Blood Moon (nonbasic lands are Mountains with
// only "{T}: Add {R}", so Urborg makes no Swamps), Humility (creatures) and Auras such as Song of the Dryads or
// Kenrith's Transformation are removed in one place (layers.js) for everything that reads them, and come back when the
// effect ends. Replays at 4-39 play as before)
// (rules 41, mechanics audit batch 14: exile and hidden information. Cipher (encoded on a creature, a free copy when it
// deals combat damage to a player), ingest, ripple (cast revealed cards of the same name free), demonstrate (a copy for
// you and one for an opponent) and forecast (used from the hand in your upkeep; before, the forecast line of an instant
// or sorcery was read as part of the spell). Replays at 4-40 play as before)
// (rules 51, deck audit: a Zirda artifact deck read card by card. Cards the reader misread or left unread get a corrected
// reading, card.v51 (cards51.js): Tezzeret, Cruel Captain, Oswald Fiddlebender, Metalworker, Urza's Saga, Remote Farm,
// Gemstone Caverns, filter lands, Damping Sphere, Disruptor Flute, Grand Abolisher, Mjölnir, Agatha's Soul Cauldron,
// Kozilek's Command and others. Replays at 4-50 play as before)
// (rules 52, FORGE-STUDY: ideas from studying another engine's design, nothing copied. The effect registry
// (registry.js), card overrides as data (overrides.js: Inspiring Call, Taunt from the Rampart, Destiny Spinner) and
// "can't" rules in one place (forbids.js). Replays at 4-51 play as before)
// (rules 53, ROADMAP 742) Momir Basic (momir.js): the avatar's ability, a random creature from the card database saved
// in the game's setup. Only Momir Basic games use it; replays at 4-52 play as before)
// (rules 54, ROADMAP 743) Vanguard (vanguard.js): each player's avatar in the command zone changes the starting hand
// size, the maximum hand size and the starting life, and its abilities work from there (902). Only Vanguard games use it;
// replays at 4-53 play as before)
// (rules 55, ROADMAP 755) "assigns combat damage equal to its toughness rather than its power" (510.1a; Doran, Arcades,
// Assault Formation, Gauntlets of Light, Plagon) and Arcades's "can attack as though it didn't have defender" (Game.dmgPower,
// toughDamage55). Replays at 4-54 play as before)
// (rules 56, Sprint 1 S1-1, rules tests R29/R30) every target goes through the same legality check, whoever chose it:
// targets the AI picked for its own spells (stack.js targetsBad), a "hit that instead" deal (Game.redirectTalk) and a
// changed target (resolve.js 'redirect', 115.7a). Replays at 4-55 play as before)
// (rules 57, Sprint 2, studio/MASTER_PROJECT_STATUS.md) AI combo discipline (Thassa's Oracle, Demonic Consultation,
// Necropotence), target checks for triggers and copies, hidden card names, and the card fixes of S2-2. Replays at 4-56
// play as before)
// (rules 58, Sprint 3, studio/MASTER_PROJECT_STATUS.md) a spell or ability whose targets all stopped fitting its words
// doesn't resolve (608.2b, R28), a counter's words limit its target (R31), modal cards read with all their modes, and
// the AI look-ahead's combo score and board-size cap. Replays at 4-57 play as before)
// (rules 59, Sprint 4, studio/MASTER_PROJECT_STATUS.md) modal triggered and activated abilities choose their modes as
// they are put on the stack (700.2b), the last modal cards, additional costs paid after the card is on the stack (R04)
// and the AI's pod combo scoring. Replays at 4-58 play as before)
// (rules 60, Sprint 5, studio/MASTER_PROJECT_STATUS.md) a player with hexproof can't be targeted by opponents, a spell
// whose caster leaves while its costs are paid leaves with them (800.4a), the AI's rock counters (AI-8) and the card
// misreads of the Sprint 4 coverage sample. Replays at 4-59 play as before)
// (rules 61, Sprint 6) the card misreads of the Sprint 5 sample, Blackblade's equip-cost changers and the AI keeping
// combo mana when it responds (AI-11). Replays at 4-60 play as before)
// (rules 62, Sprint 7) variable mana amounts, given land types, the misreads of the Sprint 6 family check and each ward
// as its own trigger. Replays at 4-61 play as before)
// (rules 63, Sprint 8) counting mana lines tapped by hand, warp on a later turn, a person's own mana choices, land types
// under Blood Moon, and the misreads the new MISREAD checks find. Replays at 4-62 play as before)
// (rules 64, Sprint 9) the ten misread families of the second unbiased sample ("+N/+N for each" on Auras and Equipment,
// "draw a card for each", counters on each <type>, up to X basic lands, untap limits, legendary sorceries, tapped Treasures,
// tutor mana value limits, spell mana "for each"), Ertai Resurrected and Allosaurus Shepherd. Replays at 4-63 play as before)
// (rules 65, program Phase 7) tokens have the colors and card types they are created with (111.3), and the misreadings the
// word check of tests/coverage.mjs finds: cards65.js. Replays at 4-64 play as before)
// (rules 67, card audit 2026-12-27) the second reader: lines the first reader skipped or got wrong are read by their parts
// (reader67.js) and played by play67.js; cards67.js decides which. Replays at 4-66 play as before)
// 68 (2026-12-27, second batch of the card audit): the words of reader68.js, played by play68.js, and mana lines with
// conditions of their own (mana68.js). Replays at 4-67 play as before)
// 69 (2026-12-27, third batch of the card audit): the words of reader69.js, played by play69.js. Replays at 4-68 play as before)
// 70 (2026-12-27, fourth batch of the card audit): the words of reader70.js, played by play70.js; spells as targets of the
// second reader, abilities any player may activate, abilities from the command zone. Replays at 4-69 play as before)
// 71 (2026-12-27, fifth batch of the card audit): the words of reader71.js, played by play71.js; level up, haunt.
// Replays at 4-70 play as before)
// 72 (2026-12-28, sixth batch of the card audit): the words of reader72.js, played by play72.js; loyalty and equip
// abilities at instant speed, die-roll tables, emblems that last. Replays at 4-71 play as before)
// 73 (2026-12-28, seventh batch of the card audit): the words of reader73.js, played by play73.js; turns played for another
// player, ward with any price, keywords given to cards in hand or graveyard. Replays at 4-72 play as before)
// 74 (2026-12-28, eighth batch of the card audit): the words of reader74.js, played by play74.js. Replays at 4-73 play as before)
// 75 (2026-12-28, ninth batch of the card audit): the words of reader75.js, played by play75.js. Replays at 4-74 play as before)
// 76 (2026-12-28, tenth batch of the card audit): the words of reader76.js, played by play76.js. Replays at 4-75 play as before)
// 77 (2026-12-29, eleventh batch of the card audit): the words of reader77.js, played by play77.js. Replays at 4-76 play as before)
// 78 (2026-12-29, twelfth batch of the card audit): the words of reader78.js, played by play78.js. Replays at 4-77 play as before)
// 79 (2026-12-29, thirteenth batch of the card audit): the words of reader79.js, played by play79.js. Replays at 4-78 play as before)
// 80 (2026-12-29, fourteenth batch of the card audit): the words of reader80.js, played by play80.js. Replays at 4-79 play as before)
// 81 (2026-12-29, fifteenth batch of the card audit): the words of reader81.js, played by play81.js. Replays at 4-80 play as before)
export const RULES = 81;



// (rules 63, Sprint 8) the activatable ability made from a counting mana line (Game.abilitiesOf), one per reading of the
// card, so its identity (and its place in the list) stays the same
/** @type {WeakMap<object, any>} */
const LINE_AB63 = new WeakMap();
/** @param {any} o */
function lineAbility63(o) {
  const l = o.fx.mana.line62;
  let ab = LINE_AB63.get(l);
  if (ab) return ab;
  // (the card's own words for the line: the {T} mana line that counts something, not the first one)
  const lines = String(o.card.text || '').split('\n').filter(x => /\{T\}[^:]*:\s*Add /i.test(x));
  const own = lines.slice(1).find(x => /for each|equal to|where X is/i.test(x));
  const text = (own ? own.replace(/^.*?\{T\}[^:]*:\s*/i, '') : `add mana (${l.colors.map((/** @type {string} */ c) => `{${c}}`).join('/')})`).toLowerCase();
  ab = { cost: l.cost ? `{${l.cost}}` : '', tap: true, text, byHand63: true, minRules: 63, ...(l.gate ? { gate: l.gate } : {}),
    effects: [{ k: 'addManaN', n: l.d, ...(l.colors.length === 1 ? { color: l.colors[0] } : {}), line63: { colors: l.colors, one: !!l.one } }] };
  LINE_AB63.set(l, ab);
  return ab;
}

const basePT = v => { const n = parseInt(v, 10); return Number.isNaN(n) ? (String(v || '').includes('*') ? 2 : 0) : n; };

export class Game {
  constructor(seats, clock, opts = {}) {
    this.clock = clock;
    // (set as the game goes: recent trigger signatures for loop detection, tokens to sacrifice at end of turn, the
    // page's chat log for friends, and whether AI reasons are logged)
    /** @type {string[] | undefined} */ this.trigSig = undefined;
    /** @type {{ turn: number, seen: Set<string> } | undefined} (rules 7: game states seen while triggers repeat, triggers.loopRepeats) */ this.loopStates = undefined;
    /** @type {any} (the read-only cache while the AI plans combat: withEvalCache) */ this._ev = null;
    /** @type {any} (while state-based actions are checked: whether anything is attached or an anthem exists, triggers.sbaPass) */ this._sbaFacts = null;
    /** @type {{ place: number } | null} (rules 18: players losing in the same check, triggers.loseTogether) */ this._loseBatch = null;
    /** @type {any} (rules 10: the loop being watched in the current chain of triggers, triggers.loopWatch) */ this.loop10 = undefined;
    /** (a recognised loop is played without the clock's waits; the steps stay the same) */ this.loopFast = false;
    /** (how many flushTriggers calls are running, nested: the chain of triggers is over when the outermost ends) */ this._flushDepth = 0;
    /** @type {number | undefined} (rules 12: Phyrexian symbols the payer chose to pay with life, while a plan is made: mana.js) */ this.payLife = undefined;
    /** @type {any} (rules 65: which combat of the turn this is) */ this.combats65 = null;
    /** @type {any} (rules 16: the spell or ability whose targets are being chosen, for protection: Game.canTarget) */ this.targetSrc = undefined;
    /** @type {Set<any> | undefined} (rules 16: attackers and blockers with first or double strike as the first combat damage step began: combat.js) */ this.firstStruck = undefined;
    /** @type {any[]} (what the loop watcher found and decided, one entry per loop: triggers.loopWatch) */ this.loopLog = [];
    /** @type {any[] | undefined} */ this.endSac = undefined;
    /** @type {any[] | null | undefined} (Phase 2F-1: permanents the effect resolving now changed, resolve.js runEffects0) */ this.touched27 = undefined;
    /** @type {any} (Phase 2F-1: the target of the effect resolving now) */ this.lastTgt27 = undefined;
    /** @type {any[] | undefined} (rules 61: riot choices people make at the next state-based check, zones.js riot61) */ this.riotLater61 = undefined;
    /** @type {{ o: any, ts: any, act: string, mine: number | null }[] | undefined} (Phase 2F-1: "… at the beginning of the next end step") */ this.endLater27 = undefined;
    /** @type {any[] | undefined} (Phase 2D-5: cards exiled "until the next end step" back to their graveyards) */ this.endReturn25 = undefined;
    /** @type {any[] | undefined} (rules 62: Gift of Immortality's Auras that return at the next end step, overrides.js gift62) */ this.endGift62 = undefined;
    /** @type {any[] | undefined} (Phase 2E-4: tokens exiled at end of combat) */ this.endCombat26 = undefined;
    /** @type {any[] | null | undefined} (Phase 2D-1: zone changes while a spell or ability resolves or its costs are paid) */ this.trail = undefined;
    /** @type {any[] | undefined} */ this.chat = undefined;
    this.explain = false;
    /** a look-ahead copy (lookahead.js) */ this.sim = false;
    /** who controls the effect resolving now (runEffects) @type {number | null | undefined} */ this.effectP = undefined;
    /** the turn of a Fog (all combat damage prevented) @type {number | undefined} */ this.fogTurn = undefined;
    /** set as the game goes (left undefined until then, as before the split of item 176) @type {any} */ this.winners = undefined;
    /** @type {any} */ this.winReason = undefined;
    /** @type {any} */ this.diedTurn = undefined;
    /** @type {any} (rules 65: how many creatures died this turn) */ this.died65 = undefined;
    // (rules 34, gravestorm: permanents put into a graveyard from the battlefield this turn, { turn, n })
    /** @type {any} */ this.gyBf34 = null;
    /** @type {any} */ this.inThief = undefined;
    // (rules 67, play67.js) delayed triggers, prevention shields, the step of combat, the statics on the battlefield, and the
    // turn a nonland permanent left or a spell was warped
    /** @type {any[] | undefined} */ this.later67 = undefined;
    /** @type {any[] | undefined} */ this.prev67 = undefined;
    /** @type {string | undefined} */ this.step67 = undefined;
    /** @type {any} */ this._st67 = null;
    /** @type {boolean} */ this.in67 = false;
    /** @type {number | undefined} */ this.void67 = undefined;
    /** @type {number | undefined} */ this.noPrevent67 = undefined;
    /** @type {number | undefined} (tests/cardplay.mjs, invariants.js) */ this.layersOnce67 = undefined;
    /** the X already paid, while targets are chosen (stackAbility) @type {any} */ this.xNow = undefined;
    /** (rules 59) the event of the trigger whose modes and targets are being chosen (triggers.js putAbility) @type {any} */ this.trig59 = undefined;
    /** (rules 60) the spell between leaving its zone and reaching the stack, while its costs are paid (cast) @type {any} */ this.midCast60 = null;
    /** each player's public board at the start of each round (threat.js, item 108) @type {{round: number, idx: number, f: Record<string, number>}[]} */ this.threatLog = [];
    /** look-ahead copies: a spell one seat lets through (lookahead.js, item 101) @type {{q: number, iid: number} | null} */ this.laHold = null;
    // The format's rules (formats.js): starting life, commander damage, the free mulligan
    this.formatKey = opts.format || 'commander';
    // Kingdoms (kingdomsPlay.js): secret roles decide who wins
    this.kingdoms = !!opts.roles;
    this.format = formatOf(this.formatKey);
    this.startLife = this.format.life;
    // (rules 49) the turn "creatures can't attack" (Orim's Chant) / "creatures without flying can't block" (Sundering Eruption)
    /** @type {number | null} */ this.noAttackAll49 = null;
    /** @type {number | null} */ this.noBlockAll49 = null;
    // (rules 50) cards50.js delayed actions, done at the end steps (cards50.js endStep50)
    /** @type {any[]} */ this.end50 = [];
    // (rules 50) the turn of Everybody Lives! (nobody loses life, loses or wins)
    this.everybody50 = -1;
    // (rules 50) Odric's combat (the attacker chooses the blocks) and the turn Sundial of the Infinite ended
    /** @type {any} */ this.odric50 = null;
    // (rules 51) cards51.js: players who can't cast noncreature spells this turn (Ranger-Captain of Eos), permanents
    // that are artifacts until end of turn (Liquimetal Torque), and Apple of Eden's exiled hands to give back
    /** @type {Record<number, number>} */ this.ncSilenced51 = {};
    /** @type {any[]} */ this.untilEot51 = [];
    /** @type {any[]} */ this.appleBack51 = [];
    /** @type {any} */ this.castChoice50 = null;
    // (rules 50) the cards50.js statics on the battlefield (cards50.js flags50)
    /** @type {Set<string> | null} */ this.s50flags = null;
    this.s50dirty = true;
    this.endTurn50 = -1;
    // Best of three: the player the previous game's loser chose to go first (else random)
    this.firstPlayer = opts.firstPlayer ?? null;
    // (Round 12, opening12.js) the opening deal and the d20 turn-order roll the table chose; null plays as before
    /** @type {{ deal: string, roll: boolean } | null} */ this.start12 = cleanStart(opts.start12);
    /** @type {{ rounds: { seat: number, roll: number }[][], first: number } | null} */ this.turnRoll12 = null;
    /** @type {string | null} (item 2182, combat.js) the combat step, shown on the phase strip only */ this.combatStep12 = null;
    this.maxRounds = opts.maxRounds || 30;
    this.puzzle = opts.puzzle || null;
    this.rules = opts.rules ?? RULES;
    // This game's own combos: the built-in list plus the table's Commander Spellbook combos (saved in replays)
    this.comboBook = makeComboBook(opts.spellbook || [], this.rules);
    // Every random choice comes from this seed, so a game can be replayed exactly
    this.seed = opts.seed ?? Math.floor(Math.random() * 2 ** 32);
    this.rand = makeRng(this.seed);
    this.steps = 0;
    // Object ids count from 1 in every game, so a rebuilt game has the same ids (replays rely on it)
    this.nextId = 1;
    // Timestamps (613.7): later effects that set power and toughness win over earlier ones
    this.tsN = 0;
    /** Kingdoms: the Straw Man whose Announce forces attacks at them (kingdomsPlay.js) @type {any} */
    this.strawMan = null;
    /** For the post-game report (main.js gameReport): life totals at each turn start, the biggest hits @type {any[]} */
    this.lifeLog = [];
    /** @type {any[]} */
    this.bigHits = [];
    this.objects = new Map();
    this.handlers = {};
    this.logEntries = [];
    this.turn = 0;
    this.round = 0;
    this.active = 0;
    this.phase = 'setup';
    this.stack = [];
    /** (Phase 2G) who has priority for which stack object, and how many have passed in succession (stack.js) @type {any} */
    this.prio = null;
    this.stackSeq = 0;
    /** (item 206) card text reported as not simulated, once a game each @type {Set<string> | null} */
    this.unreadNoted = null;
    /** @type {any[] | undefined} */
    this.stackGaps = undefined;
    this.queue = [];
    /** (item 205, rules 17) the event several permanents leave or enter in together (zones.js together) @type {{ board: any[] | null, entering: any[] } | null} */
    this.batch = null;
    this.over = false;
    this.winner = null;
    this.players = seats.map((s, i) => ({
      idx: i, name: s.playerName, deckName: s.deckName, color: s.color, agent: s.agent, style: s.agent.style,
      life: this.startLife, poison: 0, cmdDamage: {}, library: [], hand: [], graveyard: [], exile: [], battlefield: [], command: [],
      pool: [], lost: false, place: null, lossReason: '', landsPlayed: 0, castCount: {}, drewFromEmpty: false,
      mulligans: 0, grudge: seats.map(() => 0), stats: { spells: 0, damage: 0, combos: 0 },
      combos: [], infiniteMana: -1, comboAttack: -1, phasedOut: [], lifeLock: false, comboTried: { turn: -1, ids: new Set() }, castNames: new Set(), extraTurns: 0, extraCombats: 0,
    }));
    seats.forEach((s, i) => {
      const p = this.players[i];
      p.commanders = s.commanders;
      // What the deck is remembered by (learn.js learnAs: its commanders, or a name for decks without one)
      p.learnAs = s.learnAs || s.commanders;
      // Per-deck memory from earlier games (learn.js): given by the setup for replays, else read now
      p.learned = opts.learned ? opts.learned[i] || null : opts.noLearning ? null : learnedBonus(p.learnAs);
      // Reading human players (rules 5, item 109): a person's tendencies so far travel in their seat's learned table
      if (this.rules >= 5 && !opts.learned && !opts.noLearning && s.agent?.human) { const per = learnedPerson(p.name); if (per) p.learned = { ...(p.learned || {}), '#person': per }; }
      // (and this game's are noted for next time)
      if (s.agent?.human && !opts.noLearning) p.tells = { turns: 0, held: 0, used: 0, counters: 0, faced: 0, blocks: 0, chumps: 0 };
      p.agent.learned = p.learned;
      // A companion waits outside the game until it's put into hand for {3} (702.139c)
      if (s.companion && this.rules >= 5) { p.companion = this.mk(s.companion, p); p.companion.zone = 'outside'; }
      for (const c of s.commanders) {
        const o = this.mk(c, p, { commander: true }); o.zone = 'command'; p.command.push(o);
        // Oathbreaker: the planeswalker is the oathbreaker, the instant or sorcery its signature spell
        // (cast only while the oathbreaker is on the battlefield; it goes back to the command zone too)
        if (this.format.signature) { if (o.fx.type.planeswalker) o.oathbreaker = true; else if (o.fx.type.instant || o.fx.type.sorcery) o.signature = true; }
      }
      for (const { card, qty } of s.cards) for (let k = 0; k < qty; k++) { const o = this.mk(card, p); o.zone = 'library'; p.library.push(o); }
      // (rules 48, 718.2) an Attraction deck, in the command zone and shuffled (its own list, not a zone of the table)
      if (this.rules >= 48 && s.attractions?.length) {
        p.attractionDeck48 = [];
        for (const { card, qty } of s.attractions) for (let k = 0; k < qty; k++) { const o = this.mk(card, p); o.zone = 'attractionDeck'; p.attractionDeck48.push(o); }
        shuffle(p.attractionDeck48, this.rand);
      }
      p.combos = this.comboBook.combosIn([...p.command, ...p.library].map(o => o.card));
      // (win-the-game combos do nothing in Kingdoms)
      if (this.kingdoms) p.combos = p.combos.filter(c => c.result !== 'win');
    });
    /** Two-Headed Giant teams (item 159) @type {number[][] | null} */ this.teams = null; /** @type {number[] | null} */ this.firstTeam = null;
    if (this.format.teams && this.players.length === 4) {
      this.linkTeams();
      // (a team's turn starts with its first seat)
      if (this.firstPlayer != null) this.firstPlayer -= this.firstPlayer % 2;
    }
    // Archenemy and Planechase (item 160): the scheme or planar deck from the setup
    /** @type {any} */ this.planar = null;
    if (opts.planar && this.format.planar) setupPlanar(this, opts.planar);
    // (rules 53) Momir Basic: every player's avatar ability, and the creatures picked so far (momir.js)
    /** @type {any} */ this.momir = null;
    if (opts.momir && this.format.momir) setupMomir(this, opts.momir);
    // (rules 54) Vanguard: each player's avatar from the setup (vanguard.js); vg54 turns the command zone hooks on
    /** @type {boolean} */ this.vg54 = false;
    if (opts.vanguard && this.format.vanguard) setupVanguard(this, opts.vanguard);
    // Extra starting life per seat (campaign fights: difficulty, rest stops, bosses)
    if (opts.lifeBonus) opts.lifeBonus.forEach((b, i) => { if (this.players[i] && b) this.players[i].life += b; });
    // Kingdoms: the King reveals, starts with 10 extra life and takes the first turn
    if (this.kingdoms) { K.setupRoles(this, opts.roles); const k = this.players.findIndex(p => p.role.id === 'king'); if (k >= 0) this.firstPlayer = k; }
    this.winNote = null;
    // Every combo attempt (for batch statistics)
    this.comboLog = [];
    this.deals = [];
    /** (rules 23) wins stopped on the stack or just before: { round, p, name, how } (a stalemate is judged from these) */
    this.winStops = [];
    // Deals offered from the chat, waiting for the next turn
    this.pendingDeals = [];
    this.archenemy = null;
    this.delayed = [];
    // (rules 13) Delayed triggered abilities: "at the beginning of the next turn's upkeep", "of your next main phase"
    // (Game.addLater, Game.fireLater)
    /** @type {any[]} */ this.later = [];
    // (rules 14) What the replacement-effect loop applied, and replacement text it can't apply (replacements.js)
    /** @type {any[] | undefined} */ this.replaceLog = undefined;
    /** @type {any[] | undefined} */ this.replaceGaps = undefined;
    this.tempSteals = [];
    // Players who can't cast spells this turn (Silence): player index → turn number
    this.silenced = {};
    this.extraTurnsTaken = 0;
    /** @type {boolean} (rules 69) an exchange is resolving; damage that can't be prevented is being dealt */ this.swap69 = false; this.sure69 = false;
    // The monarch draws a card at their end step (and loses the title to combat damage)
    this.monarch = null;
    // Triggers queued this turn by the generic watchers (capped, so a loop can't run forever)
    this.trigCount = { turn: -1, n: 0 };
  }

  // ---------- plumbing
  on(ev, fn) { (this.handlers[ev] ||= []).push(fn); }
  emit(ev, d) {
    // Every life change passes through here, so "whenever you gain life" watchers are fired from it
    // (rules 13) "Your life total can't change" (Teferi's Protection: Player.lifeLock): the change is undone and
    // nothing happened, so nothing triggers (119.7, 119.8)
    // (rules 50) Everybody Lives!: players can't lose life this turn (the loss is undone, as for a life total that can't change)
    if (ev === 'life' && d.d < 0 && C50.everybody50(this)) { this.players[d.p].life -= d.d; this.log(`${this.pn(this.players[d.p])} can't lose life this turn`, { kind: 'minor', rule: '119.8' }); return; }
    if (ev === 'life' && d.d && this.rules >= 13 && (this.players[d.p]?.lifeLock || this.players[d.p]?.lifeStill65 === this.turn)) {
      const q = this.players[d.p];
      q.life -= d.d;
      this.log(`${this.pn(q)}'s life total can't change`, { kind: 'minor', rule: '119.7' });
      return;
    }
    if (ev === 'life' && d.d) {
      const q = this.players[d.p];
      if (d.d > 0) { q.gainedAmt = (q.gainedTurn === this.turn ? q.gainedAmt || 0 : 0) + d.d; q.gainedTurn = this.turn; } else {
        // (how much this turn: Wound Reflection, Archfiend of Despair)
        q.lostAmt = (q.lostLifeTurn === this.turn ? q.lostAmt || 0 : 0) - d.d;
        q.lostLifeTurn = this.turn; if (this.effectP != null && this.effectP !== d.p) q.lastHitBy = this.effectP;
      }
      this.fire(d.d > 0 ? 'gainLife' : 'loseLife', { p: d.p, n: Math.abs(d.d) });
    }
    for (const fn of this.handlers[ev] || []) fn(d);
  }
  // (a recognised loop goes on without the clock's waits: Game.loopFast, loops.js; the steps are counted the same)
  async beat(w = 1) { this.steps++; this.emit('update'); await this.clock.beat(this.loopFast ? 0 : w, this.loopFast); }

  mk(card, p, x = {}) {
    const base = card;
    // (rules 8) multi-faced cards use their corrected reading (scryfall.js normalize)
    if (this.rules >= 8 && card.v8) card = card.v8;
    // (Phase 2E-2, rules 26) a non-legendary card read without its first word taken for its name (scryfall.js)
    if (this.rules >= 26 && card.v26) card = card.v26;
    // (rules 51) a card a deck audit found misread: its corrected reading (scryfall.js, cards51.js)
    if (this.rules >= 51 && base.v51) card = base.v51;
    // (rules 52, FORGE-STUDY F2) a card with an entry in the override table: its corrected reading (overrides.js)
    if (this.rules >= 52) card = withOverride(card, this.rules);
    if (this.rules >= 74) card = withFaces74(card, this.rules);
    /** @type {any} (an object in play: its fields are filled in as it moves between zones) */
    const o = {
      iid: this.nextId++, card, fx: card.fx, owner: p.idx, controller: p.idx, zone: null, tapped: false, sick: false,
      damage: 0, deathtouched: false, counters: 0, tempP: 0, tempT: 0, tempKw: null, tempProt: null, attachedTo: null,
      attacking: null, blockedBy: [], blocked: false, blocking: null, loyalty: 0,
      isCommander: !!x.commander, token: !!x.token, usedPW: false, usedAbility: -1,
    };
    // (not enumerable: keeps objects plain when they're logged or compared)
    Object.defineProperty(o, 'ownerP', { value: p, enumerable: false });
    Object.defineProperty(o, 'game', { value: this, enumerable: false });
    this.objects.set(o.iid, o);
    return o;
  }

  cn(o) { return `<span class="cn" data-iid="${o.iid}">${esc(o.card.name)}</span>`; }
  pn(p) { return `<span class="pn" data-p="${p.idx}" style="--pc:${p.color}">${esc(p.name)}</span>`; }
  log(html, opt = {}) {
    const e = { turn: this.turn, html, rule: opt.rule || null, kind: opt.kind || '', p: opt.p ?? null };
    this.logEntries.push(e);
    this.emit('log', e);
  }

  alive() { return this.players.filter(p => !p.lost); }
  opponents(p) { return this.players.filter(q => q !== p && !q.lost && !(this.kingdoms && K.teammates(p, q)) && !(this.teams && p.team === q.team)); }
  // Two-Headed Giant (item 159): seats 1–2 and 3–4 are teams sharing one life total and one poison count (each
  // member's life and poison read and write the team's). Look-ahead copies link their teams again (lookahead.js).
  linkTeams() {
    this.teams = [[0, 1], [2, 3]];
    for (const t of this.teams) {
      const share = { life: this.players[t[0]].life, poison: this.players[t[0]].poison };
      for (const i of t) {
        const p = this.players[i];
        p.team = t;
        for (const k of /** @type {const} */ (['life', 'poison'])) Object.defineProperty(p, k, { get: () => share[k], set: v => { share[k] = v; }, enumerable: true, configurable: true });
      }
    }
  }
  /** @param {any} p */ teammate(p) { return this.teams ? this.players.find(q => q !== p && q.team === p.team && !q.lost) || null : null; }
  order(from) { const n = this.players.length; return Array.from({ length: n }, (_, k) => this.players[(from + k) % n]); }
  // Mana empties between steps (Leyline Tyrant, Ashling: red mana stays)
  // (Phase 2D-2, rules 25: mana added "until end of turn, you don't lose this mana" stays in the pool this turn)
  setPhase(ph) { this.phase = ph; if (this.rules >= 71) P71.phase71(this, ph); if (this.rules >= 68) for (const p of this.players) if (p.keepRed68 === this.turn) for (const u of p.pool || []) if (u.colors.length === 1 && u.colors[0] === 'R') u.keepTurn = this.turn; for (const p of this.players) if (this.rules >= 68 && p.pool?.length && this.rules >= 69 && P69.pool69(this, p)) p.pool = P69.pool69(this, p) || []; else if (this.rules >= 68 && p.pool?.length && P68.keepMana68(this, p)) p.pool = p.pool.map((/** @type {any} */ u) => ({ ...u, colors: ['C'] })); else p.pool = (p.pool || []).length && (p.battlefield.some(o => o.fx.keepRed) || (this.rules >= 25 && p.pool.some(u => u.keepTurn === this.turn))) ? p.pool.filter(u => (this.rules >= 25 && u.keepTurn === this.turn) || (p.battlefield.some(o => o.fx.keepRed) && u.colors.length === 1 && u.colors[0] === 'R')) : []; this.emit('update'); }

  // ---------- characteristics
  attachments(o) {
    // (while the AI plans combat the board doesn't change: who is attached to what is worked out once)
    const ev = this._ev;
    if (ev) {
      if (!ev.att) { ev.att = new Map(); for (const q of this.players) for (const a of q.battlefield) if (a.attachedTo) { const l = ev.att.get(a.attachedTo); if (l) l.push(a); else ev.att.set(a.attachedTo, [a]); } }
      const l = ev.att.get(o);
      return l ? l.slice() : [];
    }
    // (state-based actions on a board where nothing is attached: triggers.sbaPass)
    // (nothing becomes attached during a pass; what leaves or comes off is left out here)
    if (this._sbaFacts) { const l = this._sbaFacts.att.get(o); return l ? l.filter((/** @type {any} */ a) => a.attachedTo === o && a.zone === 'battlefield') : []; }
    const r = []; for (const q of this.players) for (const a of q.battlefield) if (a.attachedTo === o) r.push(a); return r;
  }
  // Speed (item 171): f runs with a read-only cache of board facts that many checks repeat (attachments, keyword-
  // removing effects). Only for planning code that doesn't change the board, and doesn't wait (no await) inside.
  withEvalCache(f) {
    if (this._ev) return f();
    /** @type {any} */
    const ev = { att: null, memo: new Map(), p: new Map(), t: new Map(), kw: new Map() };
    this._ev = ev;
    try { return f(); } finally { this._ev = null; }
  }
  evalMemo(key, f) { const ev = this._ev; if (!ev) return f(); if (!ev.memo.has(key)) ev.memo.set(key, f()); return ev.memo.get(key); }
  anthemApplies(s, o, an = s.fx.anthem) {
    if (!o.fx.type.creature || (an.other && s === o)) return false;
    // "Attacking creatures you control have deathtouch" (Ohran Frostfang)
    if (an.cond) {
      if (this.inCond) return false;
      this.inCond = true;
      try { if (!this.evalCond(this.players[s.controller], s, an.cond, {})) return false; } finally { this.inCond = false; }
    }
    if (an.tribe === 'attacking') return o.attacking != null;
    if (an.tribe === 'token') return !!o.token;
    // (rules 65) "Other untapped creatures you control have hexproof" (Saryth): a state, not a creature type
    if (this.rules >= 65 && (an.tribe === 'tapped' || an.tribe === 'untapped')) return !!o.tapped === (an.tribe === 'tapped');
    if (an.what && !this.fits(o, an.what)) return false;
    if (an.desc) return this.fits(o, null, an.desc);
    if (an.tribe === 'chosenColor') return !!s.chosenColor && (o.card.colors || []).includes(s.chosenColor);
    const tribe = an.tribe === 'chosen' ? s.chosenType : an.tribe;
    return !tribe || o.fx.subtypes.includes(tribe) || o.fx.subtypes.includes(tribe.replace(/s$/, '')) || o.fx.kw.has('changeling');
  }
  bonus(o) {
    let p = 0, t = 0;
    if (o.zone !== 'battlefield') return { p, t };
    // (rules 50) Coat of Arms and the other cards50.js power and toughness effects
    if (this.rules >= 50) { const b50 = C50.pt50(this, o); if (b50) { p += b50.p; t += b50.t; } }
    // (state-based actions skip the scans when the board has no anthem of that kind: triggers.sbaPass)
    const sf = this._sbaFacts;
    for (const s of (sf ? sf.anthem.get(o.controller) || [] : this.players[o.controller].battlefield)) if (s.fx.anthem && (!sf || (s.zone === 'battlefield' && s.controller === o.controller)) && !this.abilitiesOff(s) && this.anthemApplies(s, o)) {
      // Door of Destinies, Chitterspitter: +1/+1 for each counter of a kind on the source
      const an = s.fx.anthem;
      const k = an.perCounter ? s.named?.[an.perCounter] || 0 : an.perOther ? this.players[o.controller].battlefield.filter(x => x !== o && x.fx.type.creature && this.isA(x, an.perOther)).length : 0;
      // (Kellan: +1/+0 for each aura and equipment attached to it)
      const kp = an.perAttachedP ? this.attachments(s).filter(a => a.fx.type.aura || a.fx.type.equipment).length : 0;
      p += an.p + k + kp; t += an.t + k;

    }
    // (rules 65) a card's further "creatures you control get …" lines (Jetmir, Flowering of the White Tree), and Elspeth's emblem
    if (this.rules >= 65) {
      for (const s of (sf ? sf.anthem.get(o.controller) || [] : this.players[o.controller].battlefield)) if (s.fx.anthems65 && s.zone === 'battlefield' && !this.abilitiesOff(s)) for (const an of s.fx.anthems65) if (this.anthemApplies(s, o, an)) { p += an.p; t += an.t; }
      if (o.fx.type.creature) for (const id of this.players[o.controller].emblems65 || []) if (id === 'elspeth') { p += 2; t += 2; }
    }
    // (rules 54, Vanguard) the avatar's anthem, from the command zone (902.7)
    if (this.vg54) { const s = this.players[o.controller].vanguard54; if (s?.fx.anthem && this.anthemApplies(s, o)) { p += s.fx.anthem.p; t += s.fx.anthem.t; } }
    for (const a of this.attachments(o)) {
      // (rules 64, Sprint 9) "+N/+N for each …" (Ethereal Armor, Cranial Plating, Lion Sash): counted, not flat
      if (this.rules >= 64 && a.fx.attachPer64 && !a.fx.attachPer60 && !a.fx.attachColors62) { const k = this.attachCount64(a, o); p += a.fx.attachPer64.p * k; t += a.fx.attachPer64.t * k; }
      else if (a.fx.attachBuff) { p += a.fx.attachBuff.p; t += a.fx.attachBuff.t; }
      // (rules 29, 122.1j) each hone counter on an Equipment: +1/+0 to the creature it's attached to
      if (this.rules >= 29 && a.named?.hone > 0 && a.fx.type.equipment) p += a.named.hone;
      if (a.fx.attachBuff2 && this.isA(o, a.fx.attachBuff2.needs)) { p += a.fx.attachBuff2.p; t += a.fx.attachBuff2.t; }
      // (rules 62, Sprint 7) Thran Power Suit: +1/+1 for each Aura and Equipment attached to the creature (itself too)
      // (rules 62, Sprint 7) Conqueror's Flail: +1/+1 for each color among permanents its controller controls
      if (this.rules >= 62 && a.fx.attachColors62) { const k = this.colorsAmong62(this.players[a.controller]); p += k; t += k; }
      if (this.rules >= 62 && a.fx.attachEach62) { const k = this.attachments(o).filter(x => x.fx.type.aura || x.fx.type.equipment).length; p += k; t += k; }
    }
    const cb = this.condBuff(o);
    if (cb) { p += cb.p; t += cb.t; }
    // (rules 67) the second reader's static abilities, perpetual changes and "until your next turn"
    if (this.rules >= 67) { const b67 = P67.bonus67(this, o); if (b67) { p += b67.p; t += b67.t; } }
    if (o.fx.condBuffs65) for (const c of o.fx.condBuffs65) if (this.condBuff(o, c)) { p += c.p; t += c.t; }
    // Elesh Norn-style: opponents' creatures get -N/-N
    if (!sf || sf.oppAnthem) for (const q of this.opponents(this.players[o.controller])) for (const s of q.battlefield) if (s.fx.oppAnthem && o.fx.type.creature) { p += s.fx.oppAnthem.p; t += s.fx.oppAnthem.t; }
    // "~ gets +1/+0 for each artifact you control"
    const eb = o.fx.eachBuff;
    if (eb) {
      const q = this.players[o.controller];
      const pool = eb.where === 'attached' ? this.attachments(o) : eb.where === 'on the battlefield' ? this.alive().flatMap(x => x.battlefield) : /graveyard/.test(eb.where) ? q.graveyard : q.battlefield;
      // (rules 62, Sprint 7) "for each color among permanents you control" (Faeburrow Elder): the colors, not a type
      // (rules 63, Sprint 8) "for each color among other legendary permanents you control" (Sisay, Weatherlight Captain):
      // the colors among the permanents that fit, the creature itself left out with "other"
      const among63 = this.rules >= 63 ? /^color among (other) permanent$/.exec(eb.what) || /^color among (other )?([a-z ]+?) permanent$/.exec(eb.what) : null;
      const k = among63 ? new Set(q.battlefield.filter((/** @type {any} */ x) => x !== o || !among63[1]).filter((/** @type {any} */ x) => !among63[2] || among63[2].split(' ').every((/** @type {string} */ w) => this.isA(x, w))).flatMap((/** @type {any} */ x) => this.colorsOf(x))).size
        : this.rules >= 62 && eb.what === 'color among permanent' ? this.colorsAmong62(q) : pool.filter(x => (!eb.other || x !== o) && this.isA(x, eb.what)).length;
      p += eb.p * k; t += eb.t * k;
    }
    return { p, t };
  }
  // "As long as …, ~ gets +1/+1": checked whenever it's looked at (a condition about power can't recurse)
  condBuff(o, cb = o.fx.condBuff) {
    if (!cb || o.zone !== 'battlefield' || this.inCond) return null;
    this.inCond = true;
    try { return this.evalCond(this.players[o.controller], o, cb.cond, {}) ? cb : null; } finally { this.inCond = false; }
  }
  /** (rules 62) how many colors there are among the permanents p controls @param {any} p */
  colorsAmong62(p) { return new Set(p.battlefield.flatMap((/** @type {any} */ x) => this.colorsOf(x))).size; }
  basePower(card) { return basePT(card.power); }
  baseToughness(card) { return basePT(card.toughness); }
  // Auras like Kenrith's Transformation set the creature's base power and toughness
  setPT(o) { if (o.zone !== 'battlefield') return null; for (const a of this.attachments(o)) if (a.fx.attachSet) return a.fx.attachSet; return null; }
  // Layer 7b (613.4b): the effect that sets power and toughness with the latest timestamp (an aura such as Kenrith's
  // Transformation, or an animation until end of turn). Rules 4 and earlier: an animation always won.
  setLayer(o) {
    const anim = o.animPT && (o.animPT.turn === this.turn || (this.rules >= 75 && o.animPT.turn === Infinity)) ? o.animPT : null;
    if (this.rules < 5) return anim || this.setPT(o);
    if (o.zone !== 'battlefield') return null;
    let best = anim, ts = anim ? anim.ts ?? 0 : -1;
    for (const a of this.attachments(o)) if (a.fx.attachSet && (a.ts ?? 0) > ts) { best = a.fx.attachSet; ts = a.ts ?? 0; }
    // (rules 50) Tree of Perdition: the toughness an exchange gave it (layer 7b, by timestamp)
    if (this.rules >= 50 && o.set50 && o.set50.ts > ts) { best = o.set50; ts = o.set50.ts; }
    // (rules 20) Humility: base power and toughness N/N in layer 7b, by timestamp with the other setting effects; the
    // anthems (7c) and counters (7d) still apply on top of it
    const h = this.humility(o);
    if (h && (h.ts ?? 0) > ts) best = h.fx.allLoseAbilities;
    return best;
  }
  // (rules 20, item 212) The newest Humility-style permanent on the battlefield when o is a creature there: o has no
  // abilities (613.1f layer 6) and its base power and toughness are set (layer 7b). Read in one place: keywords
  // (hasNow), activated abilities (abilitiesOf), its own and watched triggers (triggers.js) and its anthems (bonus).
  // Not covered: other static abilities a creature has (they still apply) and the few triggers queued directly by
  // combat and special events; see tests/phase-2o-report.md.
  humility(o) {
    if (this.rules < 20 || !o?.fx?.type.creature || o.zone !== 'battlefield') return null;
    return this.humilitySource();
  }
  // The newest Humility-style permanent on the battlefield, worked out again only when the battlefield changes (a
  // permanent enters: tsN; or leaves: the count). Asked for every trigger and watcher, so a scan each time made long
  // trigger chains with thousands of tokens quadratic (tests/loops.mjs 10). Not seen until the battlefield next
  // changes: a permanent that becomes a copy of Humility without entering (Mirage Mirror); see the Phase 2O report.
  humilitySource() {
    let n = 0;
    for (const q of this.players) n += q.battlefield.length;
    // (a number, not a piece of text: this is asked for every creature in every state check)
    const key = this.tsN * 65536 + n;
    if (this._humKey !== key || (this._hum && this._hum.game !== this)) {
      let best = null;
      for (const q of this.players) for (const s of q.battlefield) if (s.fx.allLoseAbilities && (!best || (s.ts ?? 0) > (best.ts ?? 0))) best = s;
      this._humKey = key; this._hum = best;
    }
    return this._hum;
  }
  abilitiesOff(o) { return !!this.humility(o) || (this.rules >= 67 && P67.bare67(this, o)); }
  /** (rules 67) a player's counters, with what adds to them (play67.js) @param {any} q @param {number} n @param {string} kind @param {number} by */
  morePlayerCounters67(q, n, kind, by) { return resolve.morePlayerCounters(this, q, n, kind, by); }
  // (while the AI plans combat, power, toughness and keywords are worked out once per object: item 171)
  power(o) { const ev = this._ev; if (!ev) return this.powerNow(o); let v = ev.p.get(o); if (v === undefined) { v = this.powerNow(o); ev.p.set(o, v); } return v; }
  toughness(o) { const ev = this._ev; if (!ev) return this.toughnessNow(o); let v = ev.t.get(o); if (v === undefined) { v = this.toughnessNow(o); ev.t.set(o, v); } return v; }
  has(o, kw) {
    const ev = this._ev;
    if (!ev) return this.hasNow(o, kw);
    let m = ev.kw.get(o);
    if (!m) { m = new Map(); ev.kw.set(o, m); }
    let v = m.get(kw);
    if (v === undefined) { v = this.hasNow(o, kw); m.set(kw, v); }
    return v;
  }
  // (rules 52, layer 7d: switching comes last, layers.js switched52)
  powerNow(o) { return switched52(this, o) ? this.toughnessRaw(o) : this.powerRaw(o); }
  // (rules 55, 510.1a) the combat damage a creature assigns: its toughness while an effect says so, else its power. The
  // creature's power itself doesn't change (only the amount of combat damage it assigns)
  dmgPower(o) { return this.rules >= 67 && o.noDmg67 === this.turn ? 0 : this.rules >= 68 && P68.on68(this, o, 'tough68').length ? this.toughness(o) : this.dmgPower0(o); }
  dmgPower0(o) { return this.rules >= 55 && this.toughDamage55(o) ? this.toughness(o) : this.power(o); }
  toughDamage55(o) {
    if (!o?.fx?.type?.creature) return false;
    if (o.tDmgTurn55 === this.turn) return true;
    const fits = (/** @type {any} */ x) => !x.cond || (x.cond === 'tgtp' ? this.toughness(o) > this.power(o) : x.cond === 'defender' ? this.has(o, 'defender') : this.has(o, x.kw));
    if (o.fx.tDmg55?.self && fits(o.fx.tDmg55)) return true;
    if (o.zone !== 'battlefield') return false;
    if (this.attachments(o).some(a => a.fx.tDmg55?.attached && fits(a.fx.tDmg55))) return true;
    // (while the AI plans a fight, a board without such an effect is looked through once, not once a creature)
    if (!this.evalMemo('tDmg55', () => this.alive().some(q => q.battlefield.some(s => s.fx.tDmg55?.who)))) return false;
    return this.alive().some(q => q.battlefield.some(s => {
      const x = s.fx.tDmg55;
      return x?.who && (x.who === 'each' || s.controller === o.controller) && (!x.yourTurn || this.active === s.controller) && fits(x);
    }));
  }
  // (rules 55) Arcades, the Strategist: "each creature you control with defender … can attack as though it didn't have defender"
  attacksDespiteDefender55(o) {
    if (this.rules >= 67 && P67.any67(this, o, 'undefend')) return true;
    if (this.rules >= 72 && P72.sentinel72(this, o)) return true;
    return this.rules >= 55 && (o.defenderAttackTurn55 === this.turn
      || this.players[o.controller]?.battlefield.some(s => s.fx.tDmg55?.attackDefender && (s.fx.tDmg55.who === 'each' || s.controller === o.controller)));
  }
  toughnessNow(o) { return switched52(this, o) ? this.powerRaw(o) : this.toughnessRaw(o); }
  powerRaw(o) { const st = this.setLayer(o); if (st) return st.p + o.counters + o.tempP + this.bonus(o).p; return (o.zone === 'battlefield' && (o.fx.ptDyn || o.fx.pDyn) ? this.dynPT(o, o.fx.ptDyn || o.fx.pDyn) ?? basePT(o.card.power) : basePT(o.card.power)) + o.counters + o.tempP + this.bonus(o).p; }
  toughnessRaw(o) { const st = this.setLayer(o); if (st) return st.t + o.counters + o.tempT + this.bonus(o).t; return (o.zone === 'battlefield' && (o.fx.ptDyn || o.fx.tDyn) ? this.dynPT(o, o.fx.ptDyn || o.fx.tDyn) ?? basePT(o.card.toughness) : basePT(o.card.toughness)) + o.counters + o.tempT + this.bonus(o).t; }
  hasNow(o, kw) {
    // (rules 50) keywords a permanent grants (Mari, the Killing Quill)
    if (this.rules >= 50 && C50.kwGrant50(this, o, kw)) return true;
    // Shadowspear, Arcane Lighthouse: hexproof and indestructible are switched off this turn
    if (o.stripped?.turn === this.turn && o.stripped.kws.includes(kw)) return false;
    // Archetype of Imagination / Endurance / Aggression: opponents' creatures lose the keyword
    if ((kw === 'flying' || kw === 'hexproof' || kw === 'trample') && o.zone === 'battlefield' && o.fx.type.creature && this.evalMemo(`lose:${o.controller}:${kw}`, () => this.opponents(this.players[o.controller]).some(q => q.battlefield.some(s => s.fx.oppLoseKw === kw)))) return false;
    if (this.rules >= 67) { const h67 = P67.has67(this, o, kw); if (h67 != null) return h67; }
    if (o.tempKw?.has(kw) || o.permKw?.has(kw) || (kw === 'menace' && o.suspected)) return true;
    // Oviya: creatures attacking one of its controller's opponents have trample
    if (kw === 'trample' && o.attacking != null && o.zone === 'battlefield' && this.evalMemo(`oviya:${o.attacking}`, () => this.alive().some(q => q.idx !== o.attacking && q.battlefield.some(s => s.fx.attackTrample) && this.opponents(q).some(x => x.idx === o.attacking)))) return true;
    // Stinkweed Imp: creatures it deals combat damage to are destroyed (deathtouch does the same in combat)
    if (kw === 'deathtouch' && o.fx.combatKill && o.zone === 'battlefield') return true;
    // (an aura that makes it lose all abilities leaves only what's granted)
    if (o.fx.kw.has(kw) && !(o.zone === 'battlefield' && this.setPT(o)) && !this.abilitiesOff(o)) return true;
    if (o.zone === 'battlefield') {
      // Concordant Crossroads: all creatures have haste
      if (kw === 'haste' && o.fx.type.creature && this.alive().some(q => q.battlefield.some(s => s.fx.hasteAll))) return true;
      for (const s of this.players[o.controller].battlefield) if (s.fx.permAnthem?.kw.includes(kw) && (!s.fx.permAnthem.other || s !== o) && (!s.fx.permAnthem.what || this.spellIs(o, s.fx.permAnthem.what))) return true;
      // (Sprint 9, speed: one pass over what is attached; every check here can only answer yes)
      for (const a of this.attachments(o)) if ((a.fx.attachBuff2?.kw.includes(kw) && this.isA(o, a.fx.attachBuff2.needs)) || a.fx.attachBuff?.kw.includes(kw) || (this.rules >= 64 && a.fx.attachPer64?.kw.includes(kw))) return true;
    }
    // Anger, Wonder, Brawn: in the graveyard, with the right land on the battlefield
    if (o.zone === 'battlefield' && o.fx.type.creature) {
      const q = this.players[o.controller];
      if (q.graveyard.some(g => g.fx.gyAnthem?.kw.includes(kw) && q.battlefield.some(l => l.fx.type.land && l.fx.subtypes.includes(g.fx.gyAnthem.land)))) return true;
    }
    if (o.zone !== 'battlefield') return false;
    for (const s of this.players[o.controller].battlefield) if (s.fx.anthem?.kw.includes(kw) && this.anthemApplies(s, o)) return true;
    // (rules 54, Vanguard) keywords the avatar gives your creatures from the command zone (902.7)
    if (this.vg54) { const s = this.players[o.controller].vanguard54; if (s?.fx.anthem?.kw.includes(kw) && this.anthemApplies(s, o)) return true; }
    if (this.rules >= 65) {
      for (const s of this.players[o.controller].battlefield) if (s.fx.anthems65?.some((/** @type {any} */ an) => an.kw.includes(kw) && this.anthemApplies(s, o, an)) && !this.abilitiesOff(s)) return true;
      if (kw === 'flying' && o.fx.type.creature && this.players[o.controller].emblems65?.includes('elspeth')) return true;
      if (kw === 'first strike' && C65.sting65(this, o)) return true;
      if (o.fx.condBuffs65?.some((/** @type {any} */ c) => c.kw.includes(kw) && this.condBuff(o, c))) return true;
    }
    return !!o.fx.condBuff?.kw.includes(kw) && !!this.condBuff(o);
  }
  /** (rules 64, Sprint 9) How many things an Aura or Equipment's "+N/+N for each …" counts (effects.js attachPer64):
   * its own +1/+1 counters, the Auras and Equipment attached to the creature, or permanents of the named types its
   * controller (or anyone) controls @param {any} a the Aura or Equipment @param {any} o the creature */
  attachCount64(a, o) {
    const per = a.fx.attachPer64;
    if (per.where === 'counters') return Math.max(0, a.counters || 0);
    const fits = (/** @type {any} */ x) => per.what.some((/** @type {string} */ w) => this.isA(x, w)) && (!per.other || x !== a);
    if (per.where === 'attached') return this.attachments(o).filter(fits).length;
    const pool = per.where === 'all' ? this.alive().flatMap(q => q.battlefield) : this.players[a.controller]?.battlefield || [];
    return pool.filter(x => fits(x) && (!per.onCreature || (x.attachedTo && x.attachedTo.zone === 'battlefield' && x.attachedTo.fx.type.creature))).length;
  }
  /** Seedborn Muse, Unwinding Clock, Drumbellower: during p's untap step, other players untap too @param {any} p */
  untapForOthers(p) {
    for (const q of this.opponents(p)) {
      // (Quest for Renewal: creatures only, once it has its counters)
      const us = q.battlefield.filter(o => o.fx.untapOthers && (!o.fx.untapOthersCond || this.evalCond(q, o, o.fx.untapOthersCond, {})));
      // (rules 64, Sprint 9) a source that names a type untaps only that type (fx.untapWhat64)
      if (us.length && this.rules >= 64) { for (const o of q.battlefield) if (us.some(s => (s.fx.untapOthersCond ? o.fx.type.creature : !s.fx.untapWhat64 || this.isA(o, s.fx.untapWhat64)))) this.untapObj(o); }
      else if (us.length) for (const o of q.battlefield) if (us.some(s => !s.fx.untapOthersCond) || o.fx.type.creature) this.untapObj(o);
    }
  }
  pacified(o) { return this.attachments(o).some(a => a.fx.pacify); }
  // Its own activated abilities, plus any it borrows (Marvin, Murderous Mimic; Necrotic Ooze)
  abilitiesOf(o) {
    if (this.abilitiesOff(o)) return [];
    // (rules 63, Sprint 8, 605.1a) a later mana line that counts something (effects.js line62: Cabal Stronghold, Baldur's
    // Gate, Crypt of Agadeem, Arbor Adherent, The Eternity Elevator's 20+ line) is also an ability a person can activate
    // (its {N} paid from other mana, off the stack); the payment planner keeps using it by itself (mana.js lineUnits62).
    // Added last, so the numbers of the other abilities (recorded answers) don't move.
    if (this.rules >= 63 && o.fx.mana?.line62 && !(o.fx.mana.line62.d?.since > this.rules) && o.zone === 'battlefield') return [...this.abilitiesOf62(o), lineAbility63(o)];
    return this.abilitiesOf62(o);
  }
  abilitiesOf62(o) {
    if (this.rules >= 73) { const f = P73.abund73(o, this.players[o.controller]); if (f.length) return [...this.abilitiesOf71(o), ...f]; }
    if (this.rules >= 72) { const f = P72.fast72(this, o); if (f.length) return [...this.abilitiesOf71(o), ...f]; }
    return this.abilitiesOf71(o);
  }
  abilitiesOf71(o) {
    // (rules 7) abilities read in the combo audit (Isochron Scepter, Grand Architect, fx.abilities7) and ones an Aura
    // grants its creature (Splinter Twin). Kept apart so older games, and the AI's card values, see the old reading.
    if (this.rules >= 7) {
      const extra = o.fx.abilities7 || [];
      const granted = o.zone === 'battlefield' && o.fx.type.creature ? this.attachments(o).flatMap(a => a.fx.grants || []) : [];
      // (rules 50) abilities lands are granted (Bootleggers' Stash, Squirrel Nest)
      const g50 = [...C50.granted50(this, o), ...(this.rules >= 67 ? P67.grants67(this, o, 'ab') : [])];
      // (rules 51) Agatha's Soul Cauldron: the activated abilities of the creature cards it exiled
      const g51 = C51.granted51(this, o);
      if (extra.length || granted.length || g50.length || g51.length) return [...this.abilitiesOf0(o), ...extra, ...granted, ...g50, ...g51];
    }
    return this.abilitiesOf0(o);
  }
  abilitiesOf0(o) {
    const b = o.fx.borrow;
    if (!b || o.zone !== 'battlefield') return o.fx.abilities;
    const p = this.players[o.controller];
    const pool = {
      creatures: () => p.battlefield.filter(x => x.fx.type.creature),
      artifacts: () => p.battlefield.filter(x => x.fx.type.artifact),
      lands: () => p.battlefield.filter(x => x.fx.type.land),
      allCreatures: () => this.alive().flatMap(q => q.battlefield.filter(x => x.fx.type.creature)),
      myGy: () => p.graveyard.filter(x => x.fx.type.creature),
      allGy: () => this.alive().flatMap(q => q.graveyard.filter(x => x.fx.type.creature)),
    }[b.from]?.() || [];
    const seen = new Set();
    const borrowed = pool.filter(x => x !== o && !x.fx.borrow && (!b.sameName || x.card.name !== o.card.name)).flatMap(x => x.fx.abilities)
      .filter(ab => !seen.has(ab) && seen.add(ab));
    return [...o.fx.abilities, ...borrowed];
  }
  // Power/toughness that count something ("equal to the number of lands you control")
  dynPT(o, what) {
    const p = this.players[o.controller];
    if (!what) return null;
    if (what === 'cards in your hand') return p.hand.length;
    if (what === 'cards in your graveyard') return p.graveyard.length;
    if (what === 'creature cards in your graveyard') return p.graveyard.filter(x => x.fx.type.creature).length;
    if (what === 'cards in all graveyards') return this.players.reduce((s, q) => s + q.graveyard.length, 0);
    // (1.6.0) "1 plus …", opponents' graveyards, card types (Tarmogoyf), the whole battlefield
    if (what.startsWith('1+')) return 1 + (this.dynPT(o, what.slice(2)) || 0);
    const types = gy => new Set(gy.flatMap(c => ['creature', 'artifact', 'enchantment', 'instant', 'sorcery', 'planeswalker', 'land', 'battle'].filter(t => c.fx.type[t]))).size;
    if (what === "cards in your opponents' graveyards") return this.opponents(p).reduce((s, q) => s + q.graveyard.length, 0);
    if (what === 'card types among cards in all graveyards') return types(this.players.flatMap(q => q.graveyard));
    if (what === "card types among cards in your opponents' graveyards") return types(this.opponents(p).flatMap(q => q.graveyard));
    if (what === 'creatures on the battlefield') return this.alive().reduce((s, q) => s + q.battlefield.filter(c => c.fx.type.creature).length, 0);
    if (what === 'creature cards in all graveyards') return this.players.reduce((s, q) => s + q.graveyard.filter(c => c.fx.type.creature).length, 0);
    if (what === 'lands on the battlefield') return this.alive().reduce((s, q) => s + q.battlefield.filter(c => c.fx.type.land).length, 0);
    if (what === "cards in all players' hands") return this.alive().reduce((s, q) => s + q.hand.length, 0);
    if (what === 'artifacts and enchantments you control') return p.battlefield.filter(c => c.fx.type.artifact || c.fx.type.enchantment).length;
    if (what === 'cards in your library') return p.library.length;
    if (what === 'instant and sorcery cards in your graveyard') return p.graveyard.filter(c => c.fx.type.instant || c.fx.type.sorcery).length;
    if (what === 'the greatest mana value among artifacts you control') return this.dynValue(p, { dyn: 'maxMv', what: 'artifact' });
    const dev = what.match(/your devotion to (\w+)/);
    if (dev) return this.dynValue(p, { dyn: 'devotion', color: { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' }[dev[1]] });
    const m = what.match(/^(\w+)s you control$/);
    return m ? this.countControlled(p, m[1]) : null;
  }
  colorsOf(o) {
    const base = o.card.colors || [];
    if (this.rules < 7) return base;
    if (this.rules >= 70 && o.color70 && o.color70.turn >= this.turn) return o.color70.c;
    if (this.rules >= 79 && o.zone === 'battlefield' && o.tempColor?.turn !== this.turn) { const c = P79.dye79(this, o); if (c) return c; }
    if (this.rules >= 74 && o.zone === 'battlefield') { const c = P74.color74(this, o); if (c) return [c]; }
    if (this.rules >= 67 && o.zone === 'battlefield' && P67.allColors67(this, o)) return ['W', 'U', 'B', 'R', 'G'];
    // (rules 50) Mycosynth Lattice: everything is colorless
    if (C50.allColorless50(this)) return [];
    // (rules 47, 613.1e and 613.7) color-changing effects in timestamp order: "becomes blue" (Grand Architect) and an Aura
    // that makes it a colored or colorless thing replace the colors; Painter's Servant's color is added. Before, every
    // color was added, whatever the order.
    if (this.rules >= 47) {
      /** @type {{ ts: number, set?: string[], add?: string[] }[]} */
      const effs = [];
      if (o.color67 && o.zone === 'battlefield') effs.push({ ts: -1, set: [o.color67] });
      if (o.tempColor?.turn === this.turn) effs.push({ ts: o.tempColor.ts ?? 0, set: [o.tempColor.color] });
      // (one pass over the battlefield: the Auras on it and Painter's Servants)
      for (const q of this.alive()) for (const s of q.battlefield) {
        if (s.fx.paintAll && s.chosenColor) effs.push({ ts: s.ts ?? 0, add: [s.chosenColor] });
        if (s.attachedTo === o && o.zone === 'battlefield' && s.fx.attachSet?.colors47) effs.push({ ts: s.ts ?? 0, set: s.fx.attachSet.colors47 });
      }
      if (!effs.length) return base;
      let cols = base;
      for (const e of effs.sort((a, b) => a.ts - b.ts)) cols = e.set ? [...e.set] : [...new Set([...cols, ...(e.add || [])])];
      return cols;
    }
    // (rules 7) Grand Architect's "becomes blue", Painter's Servant's chosen color on every card and permanent
    const more = [];
    if (o.tempColor?.turn === this.turn) more.push(o.tempColor.color);
    for (const q of this.alive()) for (const s of q.battlefield) if (s.fx.paintAll && s.chosenColor) more.push(s.chosenColor);
    return more.length ? [...new Set([...base, ...more])] : base;
  }
  // src: the spell or ability doing the targeting (protection, rules 16); the AI and the human prompts set
  // this.targetSrc while they choose targets for one
  canTarget(p, o, src = this.targetSrc) {
    if (!o || o.zone !== 'battlefield') return false;
    if (this.swap69) return true;   // (an exchange already resolving: neither permanent is targeted again)
    if (this.has(o, 'shroud')) return false;
    if (src && this.protectedFrom(o, src)) return false;
    if (this.rules >= 74 && P74.noAura74(this, o, src)) return false;
    if (this.rules >= 68 && P68.shielded68(this, p, o, src)) return false;
    if (this.rules >= 72 && (!P72.aimOk72(this, p, o, src) || P72.hexOwn72(this, p, o, src))) return false;
    if (this.rules >= 69 && P69.hexAb69(p, o, src)) return false;
    return !(o.controller !== p.idx && this.has(o, 'hexproof') && !(this.rules >= 69 && P69.noHex69(this, p, o)));
  }
  // (rules 16) Protection (702.16): the qualities a permanent has protection from: printed (fx.prot colors, fx.protQ)
  // and granted until end of turn (o.tempProt). A quality is a color letter, 'everything', 'multicolored',
  // 'monocolored', 'colorless' or a card type ('creature', 'instant'…).
  protQualities(o, src = undefined) {
    if (this.rules < 16 || !o?.fx) return [];
    const q = [...(o.fx.prot || []), ...(o.fx.protQ || [])];
    // (rules 65) given by an Aura, an Equipment or an anthem (the Swords, Spirit Mantle, Akroma's Memorial)
    if (this.rules >= 65) q.push(...C65.protGiven65(this, o, src));
    if (this.rules >= 67) q.push(...P67.prot67(this, o));
    if (o.tempProt?.turn === this.turn) q.push(...o.tempProt.q);
    return q;
  }
  // (rules 16) Does o have protection from this source? DEBT (702.16b–f): it can't be Damaged, Enchanted or Equipped,
  // Blocked or Targeted by a source with that quality. Before rules 16 only printed colors stop damage and blocking.
  protectedFrom(o, src) {
    if (this.rules < 16 || !o || !src?.fx || o === src) return false;
    if (this.rules >= 72 && o.bare72 === this.turn) return false;
    if (this.rules >= 70 && P70.prot70(this, o, src)) return true;
    if (this.rules >= 77 && P77.foe77(this, o, src)) return true;
    const qs = this.protQualities(o, src);
    if (!qs.length) return false;
    const cols = this.colorsOf(src);
    return qs.some(q => q === 'everything' || (q.length === 1 && cols.includes(q)) || (q === 'multicolored' && cols.length > 1)
      || (q === 'monocolored' && cols.length === 1) || (q === 'colorless' && !cols.length) || (q.length > 1 && !!src.fx.type?.[q]) || (q.startsWith('sub:') && this.isA(src, q.slice(4))));
  }
  // Theros gods: not a creature until their controller's devotion is high enough
  dormant(o) {
    // Spacecraft: a creature only once it has enough charge counters (station); Imprisoned in the Moon: a land now
    if (o.fx.stationN && (o.named?.charge || 0) < o.fx.stationN) return true;
    if (o.zone === 'battlefield' && this.attachments(o).some(a => a.fx.attachSet?.land)) return true;
    if (this.rules >= 73 && P73.asleep73(this, o)) return true;
    const gd = o.fx.godDevotion;
    if (!gd) return false;
    const p = this.players[o.controller];
    const dev = p.battlefield.reduce((s, x) => s + parseCost(x.card.manaCost).pips.filter(pip => pip.some(c => gd.colors.includes(c))).length, 0);
    return dev + (this.rules >= 73 ? P73.altar73(this, p) : 0) < gd.n;
  }
  // ---- rules 48: Attractions (718, 701.51, 701.52)
  // Open an Attraction: the top of the Attraction deck onto the battlefield (nothing without one)
  openAttraction48(p, src) {
    const o = p.attractionDeck48?.pop();
    if (!o) { this.log(`${this.pn(p)} has no Attraction to open`, { kind: 'minor', rule: '701.51a' }); return null; }
    o.zone = 'battlefield'; o.controller = p.idx; o.ts = ++this.tsN; p.battlefield.push(o);
    this.log(`${this.pn(p)} opens an Attraction: ${this.cn(o)} (lit up: ${(o.card.lights48 || []).join(', ')})`, { kind: 'minor', rule: '701.51b' });
    this.entered(o);
    this.trigger(o, 'etb');
    return o;
  }
  // Roll to visit: a six-sided die; each Attraction with that number lit up is visited and its visit ability triggers
  rollVisit48(p, forced = null) {
    const roll = forced ?? 1 + Math.floor(this.rand() * 6);
    const hit = p.battlefield.filter(o => o.card.lights48?.includes(roll) && o.fx.visit48?.length);
    this.log(`${this.pn(p)} rolls to visit their Attractions: ${roll}${hit.length ? ` (${hit.map(o => this.cn(o)).join(', ')})` : ''}`, { kind: 'minor', rule: '701.52a' });
    for (const o of hit) this.queue.push({ o, effects: o.fx.visit48, label: 'visit', p });
    return roll;
  }
  // ---- rules 47: control (layer 2, 613.1b) and copy (layer 1, 613.1a) effects kept with their timestamps
  // A control change: who it gives control to, until when (eot: this turn; src: while that permanent stays; perm)
  ctlAdd47(o, to, kind, extra = {}) { (o.ctl47 ||= []).push({ ts: ++this.tsN, to, kind, ...extra }); }
  // The controller is the one the newest control effect still in force gives it to, or its owner; applied when one ends
  ctlApply47(o, why = '') {
    if (o.zone !== 'battlefield') return;
    const live = (o.ctl47 || []).filter((/** @type {any} */ e) => !this.players[e.to]?.lost);
    const want = live.length ? live[live.length - 1].to : o.owner;
    if (want === o.controller || !this.players[want] || this.players[want].lost) return;
    const from = this.players[o.controller], to = this.players[want];
    from.battlefield.splice(from.battlefield.indexOf(o), 1);
    o.controller = want; to.battlefield.push(o);
    Object.assign(o, { attacking: null, blocking: null, blockedBy: [], blocked: false });
    this.log(`${this.cn(o)} returns to ${this.pn(to)}${why ? ` (${why})` : ''}`, { kind: 'minor', rule: '613.7' });
  }
  // (rules 42, 701.35a) detained: until its detainer's next turn it can't attack or block and its activated abilities
  // can't be activated (a detainer who has left the game ends it: 800.4a)
  detained42(o) { return this.rules >= 42 && !!o?.detained42 && !this.players[o.detained42.by]?.lost; }
  // (rules 42, 701.4a) behold: whether this card or permanent has the quality ("a Dragon", "an Elf", "a creature")
  beholdOk42(o, what) {
    const w = String(what).toLowerCase().replace(/ creature$/, '');
    if (['artifact', 'creature', 'enchantment', 'land', 'planeswalker', 'legendary'].includes(w)) return !!o.fx.type[w];
    if (/ creature$/.test(String(what)) && !o.fx.type.creature) return false;
    return o.fx.subtypes.includes(w) || (o.fx.kw.has('changeling') && !!o.fx.type.creature);
  }
  canAttack(o) {
    if (o.zone !== 'battlefield') return false;
    // (rules 52, FORGE-STUDY F3) "can't attack" rules in one place (forbids.js)
    if (forbids(this, 'attack', { o })) return false;
    if (this.rules >= 67 && P67.cant67(this, o, 'attack')) return false;
    if (this.detained42(o)) return false;
    const q = this.players[o.controller];
    if (o.noAttackTurn === this.turn) return false;
    if (this.rules >= 72 && P72.noAtk72(this, o)) return false;
    // (rules 49) "Creatures can't attack this turn" (Orim's Chant kicked)
    if (this.rules >= 49 && this.noAttackAll49 === this.turn) return false;
    if (q.battlefield.some(s => s.fx.noAttack) || (o.fx.needsBlessing && !this.evalCond(q, o, { c: 'blessing' })) || (o.fx.attackCond && !this.evalCond(q, o, o.fx.attackCond))) return false;
    return o.fx.type.creature && !o.tapped && (!o.sick || this.has(o, 'haste'))
      && (!this.has(o, 'defender') || this.attacksDespiteDefender55(o)) && !this.pacified(o) && !this.dormant(o);
  }
  canBlock(b, a) {
    if (b.zone !== 'battlefield' || b.tapped || !b.fx.type.creature || this.dormant(b)) return false;
    if (b.suspected || this.has(b, 'cantblock') || this.has(b, 'decayed') || this.pacified(b)) return false;
    if (this.detained42(b)) return false;
    // (rules 52, FORGE-STUDY F3) "can't block" rules in one place (forbids.js)
    if (forbids(this, 'block', { o: b, a })) return false;
    if (this.rules >= 69 && P69.pairBlock69(this, b, a)) return false;
    if (this.rules >= 74 && P74.noBlock74(this, b, a)) return false;
    if (this.rules >= 81 && P81.walk81(this, b, a)) return false;
    if (this.rules >= 67 && (P67.cant67(this, b, 'block') || P67.evades67(this, b, a))) return false;
    // (rules 50) Void Winnower
    if (C50.blockBan50(this, b)) return false;
    // (rules 37, 702.98a) unleash: it can't block as long as it has a +1/+1 counter
    if (this.rules >= 37 && b.fx.unleash37 && b.counters > 0) return false;
    // (rules 36: "can't be blocked by more than one creature" was read as unblockable; it is a limit on blockers now)
    if (this.rules >= 77 && P77.free77(this, a)) return false;
    if (this.has(a, 'unblockable') && !(this.rules >= 36 && a.fx.unblockUntil36 && !a.tempKw?.has('unblockable') && !a.permKw?.has('unblockable') && !this.attachments(a).some(x => x.fx.attachBuff?.kw?.includes('unblockable')))) return false;
    // (rules 49) "Creatures without flying can't block this turn" (Sundering Eruption)
    if (this.rules >= 49 && this.noBlockAll49 === this.turn && !this.has(b, 'flying')) return false;
    if (b.noBlockTurn === this.turn || (b.fx.blockFlyersOnly && !this.has(a, 'flying'))) return false;
    // Bothersome Quasit: goaded creatures can't block
    if (b.goaded && this.opponents(this.players[b.controller]).some(q => q.battlefield.some(s => s.fx.goadNoBlock))) return false;
    if (b.fx.needsBlessing && !this.evalCond(this.players[b.controller], b, { c: 'blessing' })) return false;
    if (b.fx.attackCond && !this.evalCond(this.players[b.controller], b, b.fx.attackCond)) return false;
    // Evasion from the attacker's side of the table: small creatures (Tetsuko), countered creatures, the Ring-bearer, bullies (Champion of Lambholt)
    const ab = this.players[a.controller].battlefield;
    for (const s of ab) {
      const se = s.fx.smallEvasion;
      if (se && ((se.pw && this.power(a) <= se.n) || (se.tough && this.toughness(a) <= se.n)) && (!se.by || this.power(b) >= se.by)) return false;
      if (s.fx.counterEvasion && a.counters > 0) return false;
      if (s.fx.bullyEvasion && this.power(b) < this.power(s)) return false;
    }
    if (this.has(a, 'unblockable-bigger') && this.power(b) > this.power(a)) return false;
    if (this.has(a, 'flying') && !this.has(b, 'flying') && !this.has(b, 'reach')) return false;
    // Evasion keywords (702.36 fear, 702.13 intimidate, 702.28 shadow, 702.31 horsemanship, 702.118 skulk, 702.14 landwalk)
    const bc = this.colorsOf(b);
    if (this.has(a, 'fear') && !b.fx.type.artifact && !bc.includes('B')) return false;
    if (this.has(a, 'intimidate') && !b.fx.type.artifact && !bc.some(c => this.colorsOf(a).includes(c))) return false;
    if (this.has(a, 'shadow') !== this.has(b, 'shadow') && !(this.rules >= 74 && this.has(a, 'shadow') && P74.seeShadow74(this, b))) return false;
    if (this.has(a, 'horsemanship') && !this.has(b, 'horsemanship')) return false;
    if (this.has(a, 'skulk') && this.power(b) > this.power(a)) return false;
    if (a.fx.landwalk && !(this.rules >= 74 && P74.noWalk74(this, a.fx.landwalk + 'walk')) && this.players[b.controller].battlefield.some(l => l.fx.type.land && l.fx.subtypes.includes(a.fx.landwalk))) return false;
    // (landwalk granted by a lord: Goblin King, Zombie Master)
    for (const t of ['island', 'swamp', 'forest', 'mountain', 'plains']) if (this.has(a, t + 'walk') && !(this.rules >= 74 && P74.noWalk74(this, t + 'walk')) && this.players[b.controller].battlefield.some(l => l.fx.type.land && l.fx.subtypes.includes(t))) return false;
    // Protection from a color: can't be blocked by creatures of that color (rules 16: any quality, granted ones too)
    if (this.rules >= 16) return !this.protectedFrom(a, b);
    return !a.fx.prot?.some(c => bc.includes(c));
  }

  // ---------- mana
  sources(p, exclude) { return mana.sources(this, p, exclude); }
  // A creature can use {T} abilities (mana included) once it's been under your control since your turn began,
  // or with haste, or with Shang-Chi / Thousand-Year Elixir-style "as though it had haste"
  canTapNow(p, o) { return mana.canTapNow(this, p, o); }
  // Mana with a spending restriction (Shang-Chi: only creature abilities) is only offered for what it may pay for
  spendOk(only) { return mana.spendOk(this, only); }
  // Mana abilities that count something: Gaea's Cradle (creatures), Bloom Tender (colors), Nykthos (devotion)
  manaAmount(p, s) { return mana.manaAmount(this, p, s); }
  units(p, exclude) { return mana.units(this, p, exclude); }
  // The mana one permanent would make if tapped now (restricted mana included; it keeps its restriction in the pool)
  manaUnitsOf(p, o) { return mana.manaUnitsOf(this, p, o); }
  // Tapping a permanent for mana by hand: the mana goes into the pool, which empties at the end of the step
  /** @param {any} [choice] */
  tapForMana(p, o, choice = null) { return mana.tapForMana(this, p, o, choice); }
  // Taking a tap back: a source you tapped by hand this step, whose mana is all still in your pool,
  // that didn't sacrifice itself or set off a "becomes tapped" trigger
  canUntapForMana(p, o) { return mana.canUntapForMana(this, p, o); }
  untapForMana(p, o) { return mana.untapForMana(this, p, o); }
  poolText(p) { return mana.poolText(this, p); }
  // A mana combo gives its controller unbounded mana for the rest of the turn
  infinite(p) { return mana.infinite(this, p); }
  availableMana(p) { return mana.availableMana(this, p); }
  // avoid: colors needed by spells still to be cast this turn, kept back when paying generic costs
  // help: extra one-shot payers for this spell (convoke creatures, delve graveyard cards)
  /**
   * @param {any} p @param {any} cost @param {number} [extra] @param {any} [exclude] @param {Set<string> | null} [avoid] @param {any[]} [help]
   */
  planPayment(p, cost, extra = 0, exclude = null, avoid = null, help = []) { return mana.planPayment(this, p, cost, extra, exclude, avoid, help); }
  commitPayment(p, plan) { return mana.commitPayment(this, p, plan); }
  // ---------- (rules 13, Phase 2E) delayed triggered abilities and phasing
  // A delayed triggered ability (603.7): when: 'upkeep' (the beginning of the next turn's upkeep, whoever's turn) or
  // 'main' (the beginning of its controller's next main phase). When that comes it goes into the trigger queue like
  // any trigger: on the stack, with priority, in APNAP order. src: the card it comes from (for the log).
  addLater(p, src, when, effects, label) {
    this.later.push({ p: p.idx, src, when, effects, label, turn: this.turn, phase: PHASES.findIndex(([k]) => k === this.phase) });
    this.log(`${this.cn(src)}: ${esc(label)} (${when === 'upkeep' ? "at the beginning of the next turn's upkeep" : `at the beginning of ${this.pn(p)}'s next main phase`})`, { kind: 'minor', rule: '603.7' });
  }
  fireLater(kind, active) {
    const now = PHASES.findIndex(([k]) => k === this.phase);
    const due = this.later.filter(d => d.when === kind && (kind === 'upkeep' ? this.turn > d.turn : d.p === active.idx && (this.turn > d.turn || now > d.phase)));
    if (!due.length) return;
    this.later = this.later.filter(d => !due.includes(d));
    for (const d of due) if (!this.players[d.p].lost) this.queue.push({ o: d.src, effects: d.effects, label: d.label, p: this.players[d.p], later: true });
  }
  // Phasing (702.26): p's permanents phase out, and with them whatever is attached to them. Not a zone change: they
  // keep their counters, attachments and tapped state, nothing leaves the battlefield or triggers, and while phased
  // out they are treated as though they don't exist (they are off the battlefield lists, in zone 'phased'). They are
  // removed from combat (506.4). They phase in at p's next untap step (phaseIn).
  phaseOut(p, objs) {
    if (this.rules >= 81) objs = objs.filter((/** @type {any} */ o) => !(o.noPhase81 != null && o.noPhase81 >= this.turn));
    const set = new Set(objs);
    for (let added = true; added;) {
      added = false;
      for (const q of this.players) for (const a of q.battlefield) if (!set.has(a) && a.attachedTo && set.has(a.attachedTo)) { set.add(a); added = true; }
    }
    for (const o of set) {
      const arr = this.players[o.controller].battlefield;
      const i = arr.indexOf(o);
      if (i < 0) continue;
      arr.splice(i, 1);
      o.zone = 'phased';
      o.attacking = null; o.blocking = null; o.blocked = false; o.blockedBy = [];
      p.phasedOut.push(o);
    }
    if (this.rules >= 81) for (const o of set) if (o.zone === 'phased') this.fire('phaseOut81', { o, p: o.controller });
    if (set.size) this.log(`${set.size} permanent${set.size === 1 ? '' : 's'} of ${this.pn(p)} phase${set.size === 1 ? 's' : ''} out`, { kind: 'minor', rule: '702.26' });
    this.emit('update');
  }
  phaseIn(p) {
    const back = p.phasedOut.splice(0);
    for (const o of back) {
      o.zone = 'battlefield';
      this.players[o.controller].battlefield.push(o);
    }
    if (this.rules >= 81) for (const o of back) this.fire('phaseIn81', { o, p: o.controller });
    if (back.length) this.log(`${back.length} permanent${back.length === 1 ? '' : 's'} of ${this.pn(p)} phase${back.length === 1 ? 's' : ''} in`, { kind: 'minor', rule: '702.26' });
  }

  // (rules 12) Paying a cost with Phyrexian symbols: when they can be paid more than one way (mana, or 2 life each), the
  // payer chooses how many to pay with life, the AI (Agent.phyrexianLife) and people (HumanAgent.phyrexianLifeAsync)
  // through the same call, and the plan is made with that choice. given: a choice made already (cast/activate
  // options). Any other cost, or an older rules version: the plan as before.
  async withPhyrexianChoice(p, src, cost, extra, given, help, exclude, makePlan) {
    if (this.rules < 12 || !hasPhyrexian(cost) || this.infinite(p)) return makePlan();
    const options = mana.phyrexianOptions(this, p, cost, extra, exclude, help);
    if (!options.length) return null;
    let k = options[0];
    if (given != null && options.includes(given)) k = given;
    else if (options.length > 1) {
      const info = { options, symbols: cost.pips.filter(x => x.phy).length, colors: cost.pips.filter(x => x.phy).map(x => x.join('/')), life: p.life };
      const want = p.agent.phyrexianLifeAsync ? await p.agent.phyrexianLifeAsync(this, p, src, info) : p.agent.phyrexianLife ? p.agent.phyrexianLife(this, p, src, info) : options[0];
      if (options.includes(want)) k = want;
    }
    const prev = this.payLife;
    this.payLife = k;
    try { return makePlan(); } finally { this.payLife = prev; }
  }
  // Convoke creatures and delve cards that can help pay for this spell
  helpUnits(p, o) { return mana.helpUnits(this, p, o); }
  // A spell description from card text: "black", "green permanent", "aura, equipment, or vehicle", "zombie"
  spellIs(o, what) { return mana.spellIs(this, o, what); }
  // How many permanents p controls of a type or subtype ("creature", "elf", "artifact creature")
  countControlled(p, what) { return mana.countControlled(this, p, what); }
  isA(o, what) { return mana.isA(this, o, what); }
  // A permanent letting p cast o from their graveyard once this turn (Kess, Serra Paragon, Muldrotha)
  gyOnceSource(p, o) { return mana.gyOnceSource(this, p, o); }
  handOnlyAgainst(p) { return mana.handOnlyAgainst(this, p); }
  // n other cards of a color in hand to exile for an alternative cost (cheapest first), or null
  pitchCards(p, o, color, n) { return mana.pitchCards(this, p, o, color, n); }
  // The creature a Flare would sacrifice: the least valuable one that fits (never a commander)
  altSacFodder(p, o) { return mana.altSacFodder(this, p, o); }
  // A card in hand that shares a color with o, to exile for a Force of Will style pitch cost
  pitchCard(p, o) { return mana.pitchCard(this, p, o); }
  dynValue(p, d, ctx = {}) { return mana.dynValue(this, p, d, ctx); }
  // How p could pay for o right now: its normal cost (with convoke/delve help) or an alternative
  // (what's being paid for decides which restricted mana can help: see spendOk)
  castMode(p, o) { return mana.castMode(this, p, o); }
  castModeRaw(p, o) { return mana.castModeRaw(this, p, o); }
  costOf(p, o) { return mana.costOf(this, p, o); }
  // The top card of p's library, when a permanent lets them play it (Courser of Kruphix, Future Sight)
  topPlayable(p, o) { return mana.topPlayable(this, p, o); }
  // The cost of an alternative way to cast (or extra costs added on top)
  altCost(o, alt) { return mana.altCost(this, o, alt); }
  addCost(a, b) { return mana.addCost(this, a, b); }
  reduces(what, o) { return mana.reduces(this, what, o); }
  canCast(p, o) { return mana.canCast(this, p, o); }
  // The spells p has cast this turn (Rule of Law, Conduit of Ruin)
  castThisTurn(p) { return mana.castThisTurn(this, p); }
  // Rule of Law, Deafening Silence, Ethersworn Canonist: one spell (of a kind) per player each turn
  spellCapped(p, o) { return mana.spellCapped(this, p, o); }
  // Ward on a permanent, its own or granted (Bronze Guardian, Innkeeper's Talent): { n: mana, life }
  wardOf(o) { return mana.wardOf(this, o); }
  wardsOf62(o) { return mana.wardsOf62(this, o); }
  // "Damage can't be prevented" (Questing Beast, Sunspine Lynx)
  noPrevent() { return this.sure69 || mana.noPrevent(this); }

  // ---------- zones
  move(o, to, opts = {}) { return zones.move(this, o, to, opts); }
  // "Choose a creature type" on resolution: the commonest type among these cards (p's creatures by default)
  bestType(p, cards = p.battlefield.filter(o => o.fx.type.creature)) { return zones.bestType(this, p, cards); }
  // A permanent arrived (cast, put there, or created as a token): "whenever a creature enters" watchers,
  // evolve, bloodthirst, and the upkeep keywords that start counting now
  entered(o) { return zones.entered(this, o); }
  leaveBattlefield(o) { return zones.leaveBattlefield(this, o); }
  draw(p, n = 1, quiet = false) { return zones.draw(this, p, n, quiet); }
  destroy(o, noRegen = false) { return zones.destroy(this, o, noRegen); }
  // A regeneration shield (701.15): instead of being destroyed, tap it, remove its damage and take it out of combat
  leaveCombat66(o) { zones.leaveCombat66(this, o); }
  regenerate(o) { return zones.regenerate(this, o); }
  // A creature died (700.4): its own "when ~ dies" and every "whenever a creature dies" watcher trigger
  /** @param {any} o @param {any} [snap] */
  noteDeath(o, snap = {}) { return zones.noteDeath(this, o, snap); }
  /** (item 205) events that happen at the same time @param {() => any} fn */
  together(fn) { return zones.together(this, fn); }
  sacrifice(p, o, why = '') { return zones.sacrifice(this, p, o, why); }
  // Discarding (701.8): "whenever you discard" watchers and madness-style payoffs see it
  /** @param {any} p @param {any[]} cards @param {string | null} [why] */
  discard(p, cards, why = '') { return zones.discard(this, p, cards, why); }
  // Exile and return (blink): a new object with fresh ETB triggers, no counters, auras fall off
  blink(o) { return zones.blink(this, o); }
  // (rules 65) cards65.js: a library shuffled, the reading of a card without abilities, a named artifact token
  shuffle65(p) { shuffle(p.library, this.rand); }
  plainFx65(card) { return zones.tokenFx(card); }
  createNamedArtifact65(p, name, text, src) { return zones.createNamedArtifact65(this, p, name, text, src); }
  createToken(p, e, src) { return zones.createToken(this, p, e, src); }
  // (rules 51) a token's reading, shared like the other tokens' (cards51.js Urza's Saga Construct)
  tokenFxOf(card) { return zones.tokenFx(card); }
  createTreasure(p, src) { return zones.createTreasure(this, p, src); }
  // Treasure, Clue, Food, Blood, Map and Powerstone tokens, with their own abilities written out as text
  createArtifactToken(p, kind, src) { return zones.createArtifactToken(this, p, kind, src); }
  // Land searches (fetch lands, Cultivate, landcycling): you pick in your seat; the AI takes the colors it's short of
  async fetchLands(p, e, src) { return zones.fetchLands(this, p, e, src); }

  // ---------- triggers & state-based actions
  trigger(o, kind) { return triggers.trigger(this, o, kind); }
  // Elesh Norn, Mother of Machines (and Torpor Orb-style effects): entering doesn't trigger this player's abilities
  etbSuppressed(q) { return triggers.etbSuppressed(this, q); }
  async flushTriggers() { return triggers.flushTriggers(this); }

  // The last 60 triggers are one short pattern (period 1 to 6) repeated over and over
  periodicTriggers() { return triggers.periodicTriggers(this); }
  loopRepeats() { return triggers.loopRepeats(this); }
  // Priority stops (people only): the steps where a seat played here asked to stop, or every step
  // with Full control. The AI pilots have no stopAt, so this changes nothing for them.
  async stopFor(step, active) { return triggers.stopFor(this, step, active); }

  // How many extra times a queued trigger happens because of trigger doublers its controller has
  extraTriggers(t) { return triggers.extraTriggers(this, t); }
  // Generic triggers (effects.js WATCHERS): every permanent watching for this event queues its ability.
  // info: { p: the player it happened to, o: the object involved, n: amount }
  fire(ev, info = {}) { return triggers.fire(this, ev, info); }
  // Abilities past a threshold: station charge counters, class level, max speed
  gateOk(s, gate) { return triggers.gateOk(this, s, gate); }
  // A creature matching a description from card text: "artifact", "non-human", "ninja or rogue", "modified", plus "with power 4 or greater"…
  fits(o, what, w) { return triggers.fits(this, o, what, w); }
  whoOk(w, q, i) { return triggers.whoOk(this, w, q, i); }
  watchLabel(ev, info) { return triggers.watchLabel(this, ev, info); }
  watchMatches(w, s, q, info) { return triggers.watchMatches(this, w, s, q, info); }
  // Conditions of "if" effects, intervening-if triggers and "as long as" bonuses (effects.js parseCond)
  evalCond(p, src, c, ctx = {}) { return triggers.evalCond(this, p, src, c, ctx); }
  // (item 206) Card text the game couldn't apply, said once a game for each card and reason
  noteUnread(src, why) {
    const key = `${src?.card?.name}|${why}`;
    if ((this.unreadNoted ||= new Set()).has(key)) return;
    this.unreadNoted.add(key);
    this.log(`Not simulated · ${this.cn(src)}: ${esc(why)}`, { kind: 'minor' });
  }

  // Triggered and activated abilities use the stack too: targets are chosen as the ability is put
  // on the stack, every player gets priority, and an ability whose targets are all gone does nothing
  /** @param {any} [pre] targets already chosen */
  async stackAbility(p, src, effects, label, kind = 'ability', trig = null, x = 0, pre = null) { return triggers.stackAbility(this, p, src, effects, label, kind, trig, x, pre); }
  // (Phase 2G) the two halves of stackAbility: put the ability on the stack (targets chosen, ward paid), and later give
  // priority and resolve it; simultaneous triggers are all put on the stack before the first resolves (rules 15)
  async putAbility(p, src, effects, label, kind = 'ability', trig = null, x = 0, pre = null) { return triggers.putAbility(this, p, src, effects, label, kind, trig, x, pre); }
  async resolveAbility(item) { return triggers.resolveAbility(this, item); }
  sbaPass() { return triggers.sbaPass(this); }
  async sba() { return triggers.sba(this); }
  // 903.9a: a commander put into a graveyard or exile since the last check may go to the command zone (its owner's
  // choice; the AI keeps it there only to reanimate or recast it from there, people are asked)
  async commanderChoices() { return triggers.commanderChoices(this); }
  cantLose(q) { return triggers.cantLose(this, q); }
  lose(q, reason, rule) { return triggers.lose(this, q, reason, rule); }
  /** A player concedes (104.3a): they leave at the next state-based check. @param {any} q */
  concede(q) { return triggers.concede(this, q); }
  /** @param {any} winner @param {string} why @param {any[] | null} [team] */
  finish(winner, why, team = null) { return triggers.finish(this, winner, why, team); }

  // ---------- effects
  validTarget(t, p, src) { return resolve.validTarget(this, t, p, src); }
  // (who controls the effect resolving now: life they make others lose counts as eliminating them, for Kingdoms)
  async runEffects(p, src, effects, ctx = {}) { return resolve.runEffects(this, p, src, effects, ctx); }
  async runEffects0(p, src, effects, ctx = {}) { return resolve.runEffects0(this, p, src, effects, ctx); }
  async doEffect(p, src, e, ctx, i) { return resolve.doEffect(this, p, src, e, ctx, i); }
  // Xorn, Academy Manufactor, Peregrin Took: making tokens makes an extra artifact token too
  extraTokens(p, kind, src) { return resolve.extraTokens(this, p, kind, src); }
  // Doubling Season, Anointed Procession (twice as many tokens), and one-more effects
  tokenCount(p, n) { return resolve.tokenCount(this, p, n); }
  // Land drops this turn: one, plus Exploration-style permanents and "play an additional land this turn"
  landDrops(p) { return resolve.landDrops(this, p); }
  // Hardened Scales (one more) and Doubling Season-style (twice as many) +1/+1 counter replacements
  moreCounters(o, n, kind = '+1/+1', how = 'effect', putter = null) { return resolve.moreCounters(this, o, n, kind, how, putter); }
  // Several replacement effects on one event (616.1): the affected player chooses the order they apply in. Every
  // choice here is about an amount, so the order that's best for that player is used (most counters or life
  // gained, least damage taken). Rules 4 and earlier applied them in battlefield order.
  applyOps(n, ops) { return resolve.applyOps(this, n, ops); }
  replaceInOrder(n, ops, want) { return resolve.replaceInOrder(this, n, ops, want); }
  // Choosing cards from a zone: a human seat picks, the AI takes the most valuable
  async pickCards(p, cards, n, text) { return resolve.pickCards(this, p, cards, n, text); }
  // A creature p would like to grow, pump or protect (their best one)
  bestOwnCreature(p, filter = (/** @type {any} */ _o) => true) { return resolve.bestOwnCreature(this, p, filter); }

  // The newer effects: library manipulation, keyword actions, conditions, graveyard work
  async doEffectMore(p, src, e, ctx, tgt, X) { return resolve.doEffectMore(this, p, src, e, ctx, tgt, X); }
  // "That player": whoever the trigger was about (the player dealt combat damage, whose creature died, whose upkeep it is)
  thatPlayer(p, ctx) { return resolve.thatPlayer(this, p, ctx); }
  setMonarch(p, why = '') { return resolve.setMonarch(this, p, why); }
  // Boon Reflection, Rhox Faithmender: life gained is doubled
  lifeGain(p, n) { return resolve.lifeGain(this, p, n); }
  // Committing a crime (700.13): targeting an opponent, or something an opponent controls
  noteCrime(p, targets) { return resolve.noteCrime(this, p, targets); }
  // Fiery Emancipation, Torbran-style: damage from your sources to opponents and their permanents is doubled
  moreDamage(src, victimIdx, n) { return resolve.moreDamage(this, src, victimIdx, n); }
  damagePlayer(q, n, src, combat) {
    if (this.rules >= 71 && P71.still71(this, src, combat)) return 0;
    if (this.rules >= 69) { const r = P69.deflect69(this, { q }, n, src, combat); if (r !== undefined) return r; if (P69.sure69(src)) { this.sure69 = true; try { return resolve.damagePlayer(this, q, n, src, combat); } finally { this.sure69 = false; } } }
    return resolve.damagePlayer(this, q, n, src, combat);
  }
  damageObj(o, n, src, combat = false) {
    if (this.rules >= 71) n = P71.hurt71(this, o, n, src, combat);
    if (this.rules >= 69) { const r = P69.deflect69(this, { o }, n, src, combat); if (r !== undefined) return r; if (P69.sure69(src)) { this.sure69 = true; try { return resolve.damageObj(this, o, n, src, combat); } finally { this.sure69 = false; } } }
    return resolve.damageObj(this, o, n, src, combat);
  }
  radiation(p) { return resolve.radiation(this, p); }
  // (rules 28, 122.1d) A tapped permanent with a stun counter that would untap: one stun counter is removed instead.
  // True when the untap was replaced (the caller leaves it tapped).
  stunned(o) {
    if (this.rules < 28 || !o?.tapped || !(o.named?.stun > 0)) return false;
    if (this.rules >= 72 && P72.stunStay72(this, o)) return true;
    o.named.stun--;
    this.log(`${this.cn(o)} stays tapped: a stun counter is removed instead (${o.named.stun} left)`, { kind: 'minor', rule: '122.1d' });
    return true;
  }
  // Untap a permanent unless a stun counter replaces it (every untap from rules 28 goes through here)
  untapObj(o) { if (o.tapped && !this.stunned(o)) o.tapped = false; }
  // (rules 28, 122.1c) A permanent with a shield counter that would be dealt damage or destroyed: one shield counter is
  // removed instead. True when the event was replaced.
  shieldSaves(o, what) {
    if (this.rules < 28 || !(o?.named?.shield > 0)) return false;
    o.named.shield--;
    this.log(`${this.cn(o)} loses a shield counter instead of ${what}`, { kind: 'minor', rule: '122.1c' });
    return true;
  }

  // ---------- actions the agents take
  // (Phase 2D-2, rules 25) Crucible of Worlds, Ramunap Excavator: a land card in your graveyard may be played as your
  // land drop (305.1: it uses one of your land plays)
  // (Phase 2D-5: or a land card in a graveyard its player "may play this turn")
  gyLandOk(p, o) { return this.rules >= 25 && o.zone === 'graveyard' && o.fx.type.land && ((o.owner === p.idx && p.battlefield.some(s => s.fx.gyLands)) || (o.mayPlay?.p === p.idx && o.mayPlay.until >= this.turn && !o.mayPlay.castOnly)); }
  async playLand(p, o) {
    if (p.landsPlayed >= this.landDrops(p) ||!(p.hand.includes(o) || (o.zone === 'library' && this.topPlayable(p, o)) || (o.zone === 'exile' && o.mayPlay?.p === p.idx && o.mayPlay.until >= this.turn && !(this.rules >= 25 && o.mayPlay.castOnly)) || this.gyLandOk(p, o))) return false;
    // (a modal double-faced card with a land back is played as that land)
    if (!o.fx.type.land) { if (!this.canPlayBackLand(p, o)) return false; this.useFace(o, o.card.altFace); }
    p.landsPlayed++;
    // Thespian's Stage-style lands (Vesuva): enter as a copy of the best land on the battlefield
    if (o.fx.clone === 'land') {
      const model = this.alive().flatMap(q => q.battlefield).filter(x => x.fx.type.land && !x.fx.clone && x.fx.mana).sort((a, b) => (b.fx.mana.amount + b.fx.mana.colors.length * 0.1 + (b.fx.abilities.length ? 1 : 0)) - (a.fx.mana.amount + a.fx.mana.colors.length * 0.1 + (a.fx.abilities.length ? 1 : 0)))[0];
      this.move(o, 'battlefield', { tapped: true });
      if (model) { o.baseCard = o.card; o.card = model.card; o.fx = model.card.fx; this.log(`${this.pn(p)} plays ${this.cn(o)} as a copy of ${esc(model.card.name)} (tapped)`, { kind: 'land' }); }
      this.fire('landPlay', { o, p: p.idx });
      this.trigger(o, 'etb');
      await this.sba();
      return true;
    }
    if (this.rules >= 69 && !await P69.paySac69(this, p, o)) { this.move(o, 'graveyard'); this.log(`${this.pn(p)} plays ${this.cn(o)}: nothing is sacrificed, so it is put into its owner's graveyard`, { kind: 'land', rule: '614.1c' }); await this.sba(); return true; }
    const payLife = await this.askPayForLand(p, o);
    this.move(o, 'battlefield', { tapped: o.fx.entersTapped, payLife });
    this.log(`${this.pn(p)} plays ${this.cn(o)}${(this.rules >= 9 ? o.tapped : o.fx.entersTapped) ? ' (tapped)' : ''}`, { kind: 'land' });
    this.fire('landPlay', { o, p: p.idx });
    C51.played51(this, p, o);
    await this.beat(0.6);
    // (rules 65) a fetch land is a permanent with an ability like any other: its player pays the life and sacrifices it when
    // they want (below for the AI). Before, playing it sacrificed it at once, and the 1 life was never paid
    if (o.fx.fetch && this.rules < 65) {
      this.move(o, 'graveyard');
      this.log(`${this.pn(p)} sacrifices ${this.cn(o)} to search for a land`, { kind: 'minor' });
      // (Polluted Delta: "an Island or Swamp card"; Evolving Wilds: "a basic land card")
      const named = (o.card.text || '').match(/search your library for an? ((?:basic )?(?:plains|island|swamp|mountain|forest)(?:,? (?:or )?(?:plains|island|swamp|mountain|forest))*) card/i);
      await this.fetchLands(p, { n: 1, bf: true, tapped: /tapped/i.test(o.card.text) && !/untapped/i.test(o.card.text), basic: /basic/i.test(o.card.text), subs: named ? named[1].toLowerCase().match(/plains|island|swamp|mountain|forest/g) : null }, o);
      await this.beat(0.5);
    }
    this.trigger(o, 'etb');
    await this.sba();
    if (this.rules >= 65 && o.fx.fetch) await this.crack65(p, o);
    return true;
  }
  // (rules 65) the AI uses a fetch land as soon as it can (a person does it by hand), keeping its last two life
  async crack65(p, o) {
    if (p.agent.human || this.over || p.lost || o.zone !== 'battlefield' || o.tapped) return;
    const ab = o.fx.abilities.find((/** @type {any} */ a) => a.effects[0]?.k === 'rampLand');
    if (ab && p.life > (ab.life || 0) + 2) await this.activate(p, o, ab);
  }

  async cast(p, o, choice = {}) {
    if (this.over || p.lost) return false;
    // (rules 60) a cast left unfinished by an error never leaves a stale spell for leaveGame18
    if (this.rules >= 60) this.midCast60 = null;
    // (a bestow or mutate attempt that didn't go through leaves the card as it was)
    if (o.zone === 'hand') { if (o.bestowed) this.unbestow(o); o.mutateOnto = null; }
    // (rules 66) the targets count from the start: Killian takes {2} off before "can it be paid for" is asked
    if (this.rules >= 66) this.castChoice50 = { o, targets: choice.targets || null };
    const mode = choice.mode || this.castMode(p, o);
    if (!mode) return false;
    // (rules 20) timing, unless an effect is casting it (choice.mode: cascade, rebound, suspend, "cast it now")
    if (!choice.mode && mana.timingRefuses(this, p, o, mode)) return false;
    // (rules 34, 702.146a) disturb: the card is cast transformed, its back face up
    if (mode.alt === 'disturb34' && !o.altFaceOn) return this.castDisturb34(p, o, choice, mode);
    // (rules 43, 702.162a) more than meets the eye: the card is cast converted, its back face up
    if (mode.alt === 'mtmte43' && !o.altFaceOn) return this.castMtmte43(p, o, choice, mode);
    if (this.rules >= 75 && (p.nextHas75?.length || p.nextLess75?.length)) P75.nextHas75(this, p, o);
    this.payingFor = { o, ability: false };
    o.castFrom = this.rules >= 50 && o.revealFrom50 ? o.revealFrom50 : o.zone;
    o.revealFrom50 = null;
    // (rules 50) the turn it was cast (Satoru) and the targets given with it (Killian, Esior: cards50.js targetCost50)
    if (this.rules >= 50) { o.castTurn50 = this.turn; this.castChoice50 = { o, targets: choice.targets || null }; }
    // (item 206: "if you cast it"; cleared when the card goes anywhere but the stack and the battlefield, zones.js)
    o.wasCast = true;
    // (a foretold or plotted card is cast now)
    if (o.foretold != null && o.zone === 'exile' && mode.alt !== 'foretell' && mode.alt !== 'plot') { o.foretold = null; o.mayPlay = null; }
    // (Kess and friends: their once-a-turn permission is used up)
    if (o.zone === 'graveyard' && !mode.alt) { const s = this.gyOnceSource(p, o); if (s) { s.gyOnceTurn = this.turn; if (s.fx.gyCastOnce.exile) o.gyOnceExile = true; } else if (this.rules >= 25 && p.gyCast?.turn === this.turn && p.gyCast.n != null) p.gyCast.n--; }
    // (rules 33, 702.166a) Bargain is chosen before the cost is worked out ("costs {2} less if it's bargained")
    if (this.rules >= 33 && o.fx.kw?.has?.('bargain') && !o.kicked) { const f = await this.bargainPick33(p, o); if (f) { o.kicked = true; o.bargainSac33 = f; } }
    // (rules 68) Defiler of Vigor: 2 life instead of a {G} (a person is asked; the AI pays while its life is high)
    let def68 = 0;
    if (this.rules >= 68) {
      o.noDef68 = false; const l = !mode.alt ? P68.defiled68(this, p, o).filter((/** @type {string} */ m) => (o.card.manaCost || '').includes(`{${m}}`)) : [];
      if (l.length && p.agent.confirm67Async) { o.noDef68 = true; const dear = this.costOf(p, o); if (this.planPayment(p, dear.c, dear.extra)) o.noDef68 = !await p.agent.confirm67Async(this, p, o, `pay ${2 * l.length} life so that it costs ${l.map((/** @type {string} */ m) => `{${m}}`).join('')} less`); else o.noDef68 = false; }
      def68 = o.noDef68 ? 0 : l.length;
    }
    let { c, extra } = this.costOf(p, o);
    let help = this.helpUnits(p, o);
    // Alternative costs replace the mana cost (and commander tax doesn't apply to flashback from a graveyard)
    // (retrace is an additional cost, 702.81a: the spell's own cost stays, with its reductions)
    if (mode.alt && mode.alt !== 'retrace34') {
      if (this.rules >= 67) { o.altPick67 = mode.pick || null; if (mode.pick?.more) choice = { ...choice, effects: [...(choice.effects || o.fx.spell), ...mode.pick.more] }; }
      c = this.altCost(o, mode.alt);
      extra = mode.alt === 'free' || mode.alt === 'pitch' ? extra : 0;
      help = [];
    }
    // (rules 33) Emerge: the creature is chosen now; its mana value comes off the generic part of the emerge cost
    if (mode.alt === 'emerge33') { const f = await this.emergePick33(p, o, c); if (!f) return false; o.emergeSac33 = f; c = { ...c, generic: Math.max(0, c.generic - (f.card.cmc || 0)) }; }
    // (rules 34, 702.180) harmonize: up to one untapped creature is chosen now and tapped as the cost is paid; its power
    // comes off the generic part
    if (mode.alt === 'harmonize34') { const f = await this.harmonizePick34(p, o, c); if (f) { o.harmonizeTap34 = f; c = { ...c, generic: Math.max(0, c.generic - this.power(f)) }; } }
    o.escaped = mode.alt === 'escapeOwn' || mode.alt === 'escape';
    // (rules 50) Darksteel Monolith once each turn; Quilled Greatwurm's six counters
    if (mode.monolith50) p.monolith50 = this.turn;
    if (mode.life50) { p.life -= mode.life50; this.emit('life', { p: p.idx, d: -mode.life50 }); this.log(`${this.pn(p)} pays ${mode.life50} life instead of ${this.cn(o)}'s mana cost`, { kind: 'minor' }); }
    if (mode.alt === 'counters50') C50.payCounters50(this, p, o);
    if (mode.alt === 'morph') { if (!this.canCastFaceDown(p, o)) return false; this.makeFaceDown(o, o.fx.morph.disguise ? 'disguise' : 'morph'); }
    // Cleave: the text without its [bracketed] words; fuse: both halves of a split card (702.102)
    if (mode.alt === 'cleave' && o.fx.cleaveSpell) choice = { ...choice, effects: o.fx.cleaveSpell };
    if (mode.alt === 'fuse') { if (!this.canFuse(p, o)) return false; choice = { ...choice, effects: [...o.fx.spell, ...o.card.altFace.fx.spell] }; }
    // Bestow: an Aura spell with enchant creature; mutate: a creature spell that targets a creature to merge onto
    if (mode.alt === 'bestow') { if (!this.canBestow(p, o)) return false; o.bestowed = true; o.fx = this.bestowFx(o); }
    if (mode.alt === 'mutate') {
      if (!this.canMutate(p, o)) return false;
      const t = choice.mutateOnto || (p.agent.chooseMutateTarget ? await p.agent.chooseMutateTarget(this, p, o, this.mutateTargets(p, o)) : this.mutateTargets(p, o)[0]);
      if (!t) return false;
      o.mutateOnto = t;
    }
    o.impendingCast = mode.alt === 'impending';
    // Foretell and plot: pay, exile it face down, and cast it on a later turn (see castModeRaw)
    if (mode.alt === 'foretell' || mode.alt === 'plot') {
      const sp = this.planPayment(p, c, 0);
      if (!sp) return false;
      this.commitPayment(p, sp);
      this.move(o, 'exile');
      o.foretold = this.turn;
      o.mayPlay = { p: p.idx, until: Infinity };
      this.log(`${this.pn(p)} ${mode.alt === 'plot' ? 'plots' : 'foretells'} a card`, { kind: 'cast', p: p.idx, rule: mode.alt === 'plot' ? '702.170a' : '702.143a' });
      if (this.rules >= 78 && mode.alt === 'plot') P78.plotted78(this, p, o);
      if (this.rules >= 72 && mode.alt === 'foretell') this.fire('foretold72', { o, p: p.idx });
      await this.beat(0.6);
      return true;
    }
    if (mode.alt === 'forestGift') {
      const q = p.agent.weakestOpponent(this, p);
      if (q) { const n = this.lifeGain(q, 3); q.life += n; this.emit('life', { p: q.idx, d: n }); this.log(`${this.pn(q)} gains ${n} life (${this.cn(o)}'s alternative cost)`, { kind: 'minor' }); }
    }
    // Suspend: pay, exile it with time counters, and it's cast for free when the last one comes off (see upkeepCosts)
    if (mode.alt === 'suspend') {
      const sp = this.planPayment(p, c, 0);
      if (!sp) return false;
      this.commitPayment(p, sp);
      this.move(o, 'exile');
      o.timeCounters = o.fx.suspend.n;
      (p.suspended ||= []).push(o);
      this.log(`${this.pn(p)} suspends ${this.cn(o)} with ${o.timeCounters} time counter${o.timeCounters === 1 ? '' : 's'}`, { kind: 'cast', p: p.idx, rule: '702.62a' });
      await this.beat(0.6);
      return true;
    }
    // Optional additional costs: kicker (702.33) and buyback (702.27), paid when there's mana for them
    o.kicked = !!o.bargainSac33;   // (rules 33: a bargained spell stays "kicked" for its "if it was bargained")
    let buyback = false;
    for (const [k, flag] of [['kicker', 'kick'], ['buyback', 'buyback']]) {
      if (!o.fx[k] || choice[flag] === false || mode.alt === 'free') continue;
      const more = this.addCost(c, parseCost(o.fx[k]));
      const want = choice[flag] ?? (p.agent.wantsExtraCost ? p.agent.wantsExtraCost(this, p, o, k) : true);
      if (want && this.planPayment(p, more, extra, null, choice.avoid, help)) { c = more; if (k === 'kicker') o.kicked = true; else buyback = true; }
    }
    // (rules 68) "Buyback—Sacrifice a land"; an additional cost of any number of cards (Plumb the Forbidden, the Marches)
    if (this.rules >= 68 && o.fx.buySac68 && mode.alt !== 'free' && choice.buyback !== false) { const l = p.battlefield.filter(x => x.fx.type[o.fx.buySac68]); if (l.length && (p.agent.confirm67Async ? await p.agent.confirm67Async(this, p, o, `sacrifice a ${o.fx.buySac68} for buyback`) : l.length > 6)) { buyback = true; o.buySac68 = true; } }
    if (this.rules >= 75 && o.fx.buyCost75 && mode.alt !== 'free' && choice.buyback !== false && this.canPayCosts(p, o, o.fx.buyCost75, o) && (p.agent.confirm67Async ? await p.agent.confirm67Async(this, p, o, `pay its buyback cost (${o.fx.buyWord75 || 'more cards'})`) : p.hand.length > 5)) { buyback = true; await this.payCosts(p, o, o.fx.buyCost75); }
    const var68 = this.rules >= 68 && o.fx.var68 && mode.alt !== 'free' ? await P68.var68(this, p, o) : [];
    if (o.fx.var68?.less) o.less68 = var68.length * o.fx.var68.less;
    if (var68.length && o.fx.var68.less) c = { ...c, generic: c.x ? c.generic - var68.length * o.fx.var68.less : Math.max(0, c.generic - var68.length * o.fx.var68.less) };
    // (rules 69) "Kicker—Sacrifice a creature", "you may collect evidence 6", a second kicker
    /** @type {any[]} */ let pays69 = [];
    if (this.rules >= 69 && (o.fx.extra69 || o.fx.kicker2) && mode.alt !== 'free') { const r = await P69.extras69(this, p, o, c, (m, h) => this.planPayment(p, m, extra, null, choice.avoid, h ? [...(help || []), ...h] : help)); c = r.c; pays69 = r.pay; if (r.help) help = [...(help || []), ...r.help]; }
    // Entwine (702.42): pay the extra cost for every mode at once
    let entwined = false;
    if (o.fx.entwine && o.fx.modes && !choice.effects && mode.alt !== 'free') {
      const more = this.addCost(c, parseCost(o.fx.entwine));
      if (this.planPayment(p, more, extra, null, choice.avoid, help)) { c = more; entwined = true; }
    }
    // Spree (702.172): each chosen mode adds its cost; take the useful ones that fit the mana
    let spreeEffects = null;
    if (o.fx.spree?.length && !choice.effects) {
      spreeEffects = [];
      const modes = o.fx.spree.map(sm => ({ sm, v: sm.effects.reduce((s, e) => s + p.agent.effectValue(this, p, o, e, true), 0) })).filter(m => m.v > 0).sort((a, b) => b.v - a.v);
      for (const { sm } of modes) {
        const more = this.addCost(c, parseCost(sm.cost));
        if (this.planPayment(p, more, extra, null, choice.avoid, help)) { c = more; spreeEffects.push(...sm.effects); }
      }
      if (!spreeEffects.length) return false;
    }
    // (rules 37, 702.183a) Tiered: one mode, its cost paid as an additional cost (a person picks it; the AI the most
    // useful one the mana pays for)
    let tierEffects = null;
    if (this.rules >= 37 && o.fx.tiered37?.length && !choice.effects) {
      const tiers = o.fx.tiered37.map((/** @type {any} */ tm, /** @type {number} */ k) => ({ tm, k, v: tm.effects.reduce((/** @type {number} */ s, /** @type {any} */ e) => s + p.agent.effectValue(this, p, o, e, true), 0) }));
      const order = choice.tier37 != null ? tiers.filter((/** @type {any} */ t) => t.k === choice.tier37) : tiers.filter((/** @type {any} */ t) => t.v > 0).sort((/** @type {any} */ a, /** @type {any} */ b) => b.v - a.v);
      for (const t of order) {
        const more = this.addCost(c, parseCost(t.tm.cost));
        if (this.planPayment(p, more, extra, null, choice.avoid, help)) { c = more; tierEffects = t.tm.effects; this.log(`${this.pn(p)} chooses ${esc(t.tm.name)} (${t.tm.cost}) for ${this.cn(o)}`, { kind: 'minor', rule: '702.183a' }); break; }
      }
      if (!tierEffects) return false;
    }
    // (Phase 2D-8, rules 25) Escalate (702.120): the most useful mode, then each further useful mode while its escalate
    // cost can be paid on top
    let escEffects = null;
    if (this.rules >= 25 && o.fx.escalateCost25 && o.fx.modes && !choice.effects && mode.alt !== 'free') {
      const ranked = o.fx.modes.modes.map((/** @type {any[]} */ ms) => ({ ms, v: ms.reduce((s, e) => s + p.agent.effectValue(this, p, o, e, true), 0) })).filter((/** @type {any} */ r) => r.v > 0).sort((/** @type {any} */ a, /** @type {any} */ b) => b.v - a.v);
      if (ranked.length) {
        escEffects = [...ranked[0].ms];
        for (const r of ranked.slice(1)) {
          const more = this.addCost(c, parseCost(o.fx.escalateCost25));
          if (this.planPayment(p, more, extra, null, choice.avoid, help)) { c = more; escEffects.push(...r.ms); }
        }
        if (escEffects.length > ranked[0].ms.length) this.log(`${this.pn(p)} escalates ${this.cn(o)}`, { kind: 'minor', rule: '702.120a' });
      }
    }
    let x = 0;
    if (c.x) {
      const maxX = Math.max(0, Math.floor((this.availableMana(p) + help.length - (c.generic + c.pips.length + extra)) / c.x));
      // (rules 5: the caster picks X; the AI by what it achieves, people from buttons. Before, always the most mana)
      x = choice.x ?? (this.rules >= 70 ? P70.xOf70(o, choice.targets) : null) ?? (this.rules >= 5 && maxX > 0 ? Math.min(maxX, Math.max(0, await (p.agent.chooseSpellXAsync ? p.agent.chooseSpellXAsync(this, p, o, maxX) : p.agent.chooseSpellX ? p.agent.chooseSpellX(this, p, o, maxX) : maxX))) : maxX);
      // (an AI pilot doesn't cast an X spell for X = 0: it would do nothing)
      if (this.rules >= 5 && x === 0 && choice.x == null && !p.agent.human && !o.fx.type.permanent) return false;
      if (this.rules >= 68 && x === 0 && P68.xMin68(o)) return false;
    }
    // (rules 66) "pay X life" (Toxic Deluge): X is the life the caster chooses to pay; an AI that gains nothing from any X
    // doesn't cast it
    if (this.rules >= 66 && o.fx.xLife66) {
      const maxX = C66.maxLifeX66(this, p);
      x = Math.min(maxX, Math.max(0, choice.x ?? await (p.agent.chooseSpellXAsync ? p.agent.chooseSpellXAsync(this, p, o, maxX) : C66.lifeX66(p.agent, this, p, o))));
      if (x === 0 && choice.x == null && !p.agent.human) return false;
    }
    // (rules 12) Phyrexian symbols: the caster chooses which to pay with life, before anything is paid
    // (rules 33: a bargain or emerge sacrifice can't also pay mana)
    const sacFor = o.bargainSac33 || o.emergeSac33 || o.harmonizeTap34 || null;
    // (rules 39, 702.174a, k) gift: as an additional cost, the caster may choose an opponent (the gift is promised; a
    // person is asked, the AI promises when what it adds is worth more than the gift)
    o.gift39 = null;
    if (this.rules >= 39 && o.fx.gift && o.zone !== 'battlefield' && !choice.combo && this.opponents(p).length) {
      const to = choice.gift39 !== undefined ? choice.gift39 : p.agent.chooseGift39Async ? await p.agent.chooseGift39Async(this, p, o) : p.agent.chooseGift39 ? p.agent.chooseGift39(this, p, o) : null;
      if (to != null && this.opponents(p).some(q => q.idx === to)) {
        o.gift39 = { to };
        this.log(`${this.pn(p)} promises ${this.pn(this.players[to])} a gift (${esc(o.fx.gift)}) for ${this.cn(o)}`, { kind: 'minor', rule: '702.174a' });
      }
    }
    // (rules 42, 701.4a, 601.2f) behold: as an additional cost, reveal a card of the kind from the hand or choose such a
    // permanent you control. "You may behold" is optional; "behold … or pay {N}" pays the mana when nothing is beheld; a
    // person is asked, the AI beholds whenever it can (it costs nothing)
    o.beheld42 = null;
    if (this.rules >= 42 && o.fx.behold42 && o.zone !== 'battlefield' && !choice.combo) {
      const b = o.fx.behold42;
      const cands = [...p.hand.filter(x => x !== o), ...p.battlefield].filter(x => this.beholdOk42(x, b.what));
      const pick = choice.behold42 !== undefined ? choice.behold42 : !cands.length ? null : p.agent.chooseBehold42Async ? await p.agent.chooseBehold42Async(this, p, o, cands) : p.agent.chooseBehold42 ? p.agent.chooseBehold42(this, p, o, cands) : cands[0];
      if (pick && cands.includes(pick)) {
        o.beheld42 = { iid: pick.iid, what: b.what };
        this.log(`${this.pn(p)} ${pick.zone === 'hand' ? 'reveals' : 'chooses'} ${this.cn(pick)} to behold ${/^[aeiou]/i.test(b.what) ? 'an' : 'a'} ${esc(b.what)} for ${this.cn(o)}`, { kind: 'minor', rule: '701.4a' });
      } else if (b.orPay) c = this.addCost(c, parseCost(b.orPay));
      else if (!b.may) return false;
    }
    /** @type {any} */ let or67 = null;
    if (this.rules >= 67 && o.fx.or67 && o.zone !== 'battlefield' && !choice.combo) {
      or67 = await P67.pickOr67(this, p, o, c); if (!or67) return false;
      if (or67.mana) c = this.addCost(c, parseCost(or67.mana));
    }
    // (rules 43, 702.194a) teamwork N: as an additional cost, tap untapped creatures with total power N or more (a person is
    // asked; the AI uses it when those creatures couldn't attack this turn anyway)
    o.teamwork43 = null;
    if (this.rules >= 43 && o.fx.teamwork43 && o.zone !== 'battlefield' && !choice.combo) {
      const crew = this.teamCrew43(p, o, o.fx.teamwork43);
      const yes = crew && (choice.teamwork43 !== undefined ? choice.teamwork43 : p.agent.teamwork43Async ? await p.agent.teamwork43Async(this, p, o, crew) : p.agent.teamwork43 ? p.agent.teamwork43(this, p, o, crew) : false);
      if (crew && yes) o.teamwork43 = crew.map(x => x.iid);
    }
    // (rules 46, 702.132a) assist: a teammate (Two-Headed Giant, Kingdoms) may pay part of the generic cost; a person
    // is asked how much, the AI pays all it can. Opponents never help, so there is no one to ask outside team games.
    if (this.rules >= 46 && o.fx.assist46 && c.generic > 0 && !choice.combo) {
      const mates = this.alive().filter(q => q !== p && !this.opponents(p).includes(q));
      const helper = [...mates].sort((a, b) => this.availableMana(b) - this.availableMana(a) || a.idx - b.idx)[0];
      let k = helper ? Math.min(c.generic, this.availableMana(helper)) : 0;
      if (k > 0 && helper.agent.human && helper.agent.ui) { const r = await helper.agent.ui.ask(`<b>${esc(o.card.name)}</b> (${esc(p.name)}): assist? Pay up to {${k}} of its generic cost.`, { buttons: [...Array.from({ length: k }, (_, i) => ({ label: `Pay {${k - i}}`, value: k - i })), { label: 'No', value: 0, primary: true }] }); k = typeof r.button === 'number' ? r.button : 0; }
      const hp = k > 0 ? this.planPayment(helper, { generic: k, pips: [], x: 0 }, 0) : null;
      if (hp) {
        this.commitPayment(helper, hp);
        c = { ...c, generic: c.generic - k };
        this.log(`${this.pn(helper)} assists, paying {${k}} of ${this.cn(o)}'s cost`, { kind: 'minor', rule: '702.132a' });
      }
    }
    // (rules 38, 702.47a, 601.2b) splice onto Arcane: reveal cards with splice from the hand and pay their costs too (a
    // person picks them; the AI the ones worth their cost); their text is added after the spell's own (702.47b)
    /** @type {any[]} */
    const spliced38 = [];
    if (this.rules >= 38 && !o.fx.type.permanent && o.zone !== 'battlefield' && !choice.combo) {
      const ontoOk = (/** @type {any} */ s) => s.onto === 'arcane' ? o.fx.subtypes.includes('arcane') : (o.fx.type.instant || o.fx.type.sorcery);
      const cands = p.hand.filter(s => s !== o && s.fx.splice38 && ontoOk(s.fx.splice38));
      if (cands.length) {
        const picks = p.agent.chooseSplice38Async ? await p.agent.chooseSplice38Async(this, p, o, cands) : p.agent.chooseSplice38 ? p.agent.chooseSplice38(this, p, o, cands) : [];
        for (const s of picks || []) {
          if (!cands.includes(s) || spliced38.includes(s)) continue;
          const more = this.addCost(c, parseCost(s.fx.splice38.cost));
          if (this.planPayment(p, more, extra + x * (c.x || 0), sacFor, choice.avoid, help)) { c = more; spliced38.push(s); }
        }
      }
    }
    const plan = await this.withPhyrexianChoice(p, o, c, extra + x * c.x, choice.phyLife, help, sacFor, () => this.planPayment(p, c, extra + x * c.x, sacFor, choice.avoid, help));
    if (!plan) { if (o.bargainSac33) { o.kicked = false; o.bargainSac33 = null; } o.emergeSac33 = null; o.harmonizeTap34 = null; return false; }
    // (rules 32) compleated: how many Phyrexian symbols were paid with life (zones.js lowers the loyalty as it enters)
    if (this.rules >= 32 && o.fx.compleated) o.compleatLife32 = plan.lifeSymbols || 0;
    // (rules 13: the spells read in full since, fx.spell13; older games keep fx.spell)
    let effects = o.fx.type.permanent ? [] : choice.effects || tierEffects || spreeEffects || escEffects || (entwined ? o.fx.modes.modes.flat() : o.fx.modes ? p.agent.chooseModes(this, p, o, o.fx.modes) : (this.rules >= 13 && o.fx.spell13) || o.fx.spell);
    // (rules 13) Cavern of Souls: its colored mana paid for this creature spell of the chosen type, so it can't be
    // countered (mana.js units marks that mana: only such a spell can use it)
    const cavernPaid = this.rules >= 13 && !plan.free && [...(plan.used || [])].some(i => plan.units[i]?.cavern && !plan.costUsed57?.has(i));
    if (entwined) this.log(`${this.pn(p)} pays the entwine cost for ${this.cn(o)}: all modes`, { kind: 'minor', rule: '702.42a' });
    // (Boromir, Lavinia: whether any mana is spent on it)
    const spent = c.generic + c.pips.length + extra + x * (c.x || 0);
    // Overloaded: "target" becomes "each" (the opponents' permanents for removal, bounce and damage)
    // (rules 70) the second reader's targets: every legal one instead (play67.js objs)
    if (this.rules >= 70) { o.over70 = null; if (mode.alt === 'overload' && effects.some(e => e.k === 'aim67')) { o.over70 = effects.filter(e => e.k === 'aim67').map(e => e.a); effects = effects.filter(e => e.k !== 'aim67'); } }
    if (mode.alt === 'overload') effects = effects.map(e => ({ remove: { k: 'wipeOpp', mode: e.mode, what: e.what }, bounce: { k: 'wipeOpp', mode: 'bounce', what: e.what }, damage: { k: 'wipeOpp', mode: 'damage', n: e.n, what: 'creature' }, tap: { k: 'tapAll', what: 'creatures' }, pump: { k: 'teamPump', p: e.p, t: e.t, kw: e.kw }, counters: { ...e, on: 'each creature you control' } }[e.k] || e));
    // (item 389: the targets picked so far, so "up to two target …" picks two different ones: Game.pickedTargets)
    let targets = choice.targets ? [...choice.targets] : null;
    if (!targets) {
      targets = [];
      this.pickedTargets = targets;
      const xWas = this.xNow; if (this.rules >= 72 && c.x) this.xNow = x;
      try { for (const e of effects) targets.push(needsTargetIn(e, this.rules) ? p.agent.chooseTarget(this, p, e, o) : null); } finally { this.pickedTargets = null; this.xNow = xWas; }
    }
    // (rules 38) the spliced cards' effects, each with its own targets (702.47b)
    if (spliced38.length) {
      effects = [...effects];
      for (const s of spliced38) {
        for (const e of (this.rules >= 13 && s.fx.spell13) || s.fx.spell) {
          effects.push(e);
          targets.push(needsTargetIn(e, this.rules) ? await (p.agent.chooseTargetAsync?.(this, p, e, o) ?? p.agent.chooseTarget(this, p, e, o)) : null);
        }
        this.log(`${this.pn(p)} reveals ${this.cn(s)} and splices it onto ${this.cn(o)} (${s.fx.splice38.cost})`, { kind: 'minor', rule: '702.47a' });
      }
    }
    // (rules 39, 702.174j) an instant's or sorcery's gift is given before its other effects
    if (o.gift39 && !o.fx.type.permanent) { effects = [{ k: 'gift39' }, ...effects]; targets = [null, ...targets]; }
    // (rules 23) A player whose permanent is about to be removed may point at a better target; the caster decides
    if (this.rules >= 23 && !this.sim && !choice.combo) await this.redirectTalk(p, o, effects, targets);
    let auraTarget = null;
    if (o.fx.type.aura && !C50.enchantsPlayer50(this, o)) { auraTarget = choice.auraTarget || p.agent.chooseAuraTarget(this, p, o); if (!auraTarget) return false; }
    // (rules 61, Sprint 6, 303.4a) the Aura's target must be one its enchant words allow ("Enchant Forest": Utopia Sprawl).
    // A person's illegal pick is refused; the AI's (it reads only the first word) is replaced by the legal permanent it
    // values most among its own (an opponent's for a harmful Aura: pacifying, stealing or shrinking, the test
    // Agent.chooseAuraTarget0 uses), and with none the spell can't be cast
    if (auraTarget && this.rules >= 61 && zones.enchantOk61(this, o, auraTarget, p.idx) === false) {
      if (choice.auraTarget || p.agent.human) { this.log(`${this.cn(o)} can't enchant ${this.cn(auraTarget)}`, { kind: 'minor', rule: '303.4a' }); return false; }
      const legal = this.alive().flatMap(q => q.battlefield).filter(x => zones.enchantOk61(this, o, x, p.idx) && this.canTarget(p, x, o));
      const buff = o.fx.attachBuff, harm = !!(o.fx.pacify || o.fx.controlAura || (buff && buff.p + buff.t < 0));
      // (ai-evaluator S6: a helpful Aura only on our own permanents, a harmful one only on an opponent's; with none it isn't cast)
      auraTarget = legal.filter(x => (x.controller === p.idx) !== harm).sort((a, b) => p.agent.value(this, b) - p.agent.value(this, a))[0] || null;
      if (!auraTarget) return false;
    }
    if (auraTarget && this.rules >= 72 && !P72.aimOk72(this, p, auraTarget, o)) { if (choice.auraTarget || p.agent.human) { this.log(`${this.cn(o)} can't be cast now on ${this.cn(auraTarget)}`, { kind: 'minor', rule: '601.2c' }); return false; } auraTarget = p.battlefield.find(x => zones.enchantOk61(this, o, x, p.idx) !== false && this.canTarget(p, x, o)) || null; if (!auraTarget) return false; }
    // (rules 15) 601.2c: targets given by the caster must be legal, and a spell that needs a target can't be cast
    // without one (before, it was cast and did nothing). Nothing has been paid yet.
    if (this.rules >= 15 && !choice.combo && !o.fx.type.permanent) {
      const x70 = this.xNow; if (this.rules >= 70 && c.x) this.xNow = x;
      const why = S.targetsBad(this, p, o, effects, targets, !!choice.targets); this.xNow = x70;
      if (why) { if (choice.targets || p.agent.human) this.log(S.reasonText(this, o, why), { kind: 'minor', rule: '601.2c' }); return false; }
    }
    // (Phase 2D-1) what was paid, for "if the sacrificed creature was legendary", "if the {1}{B} cost was paid", "if
    // you cast this spell during your main phase" (triggers.js evalCond 'cost', 'altPaid', 'castMain')
    // (rules 59, R04) 601.2a: the card moves to the stack first, then its costs are paid (601.2g-h): a discard or a
    // sacrifice paid for it can't pick the card itself and sees it on the stack. (Before, it left its zone after.)
    const from59 = this.rules >= 59 ? o.zone : null;
    if (from59) {
      const arr = this.players[o.owner][from59];
      if (Array.isArray(arr) && arr.includes(o)) arr.splice(arr.indexOf(o), 1);
      o.zone = 'stack';
      // (rules 60, rules-judge L3) known while its costs are paid, so a player leaving then takes it along (800.4a)
      if (this.rules >= 60) this.midCast60 = { o, p };
    }
    const costTrail = [], prevTrail = this.trail;
    this.trail = costTrail;
    o.castAlt = mode.alt || null; o.castPhase = this.phase; o.castActive = this.active;
    p.casting = o;   // (Lion's Eye Diamond discards the hand, but not the spell it pays for)
    // (Phase 2D-3, rules 25: converge, the number of colors of mana spent: mana.js convergeOf)
    o.convergeN = this.rules >= 25 ? mana.convergeOf(plan) : 0;
    // (rules 37: the amount of mana spent, for increment)
    o.spent37 = this.rules >= 37 ? mana.spentOf37(plan) : 0;
    this.commitPayment(p, plan);
    p.casting = null;
    // (rules 68) "when that mana is spent to cast …", a Treasure's mana, flash that costs a sacrifice at cleanup
    if (this.rules >= 68 && def68) { p.life -= 2 * def68; this.emit('life', { p: p.idx, d: -2 * def68 }); this.log(`${this.pn(p)} pays ${2 * def68} life for ${this.cn(o)} (Defiler)`, { kind: 'minor' }); }
    if (this.rules >= 68 && mode.once68) { const s = this.objects.get(mode.once68); if (s) s.used68 = this.turn; }
    if (this.rules >= 68 && p.nextKw68?.turn === this.turn && (!p.nextKw68.f || P67.fits67(this, p, o, o, p.nextKw68.f))) p.nextKw68 = null;
    if (this.rules >= 68) { P68.oneOf68(this, o); spent68(this, p, o, plan); P68.paid68(o, plan); if (this.rules >= 69) P69.paid69(o, plan); o.flashed68 = (o.fx.st67 || []).some((/** @type {any} */ s) => s.s === 'flashSac') && !(this.active === p.idx && /^main/.test(this.phase) && !this.stack.length); }
    // (rules 44) adamant: the colors of the mana spent (a unit that could be several colors counts for each)
    if (this.rules >= 44) o.spentCols44 = mana.colorsSpent44(plan);
    // (rules 43, 700.14) expend: the mana spent on spells this turn passing N
    if (this.rules >= 43) this.expend43(p, mana.spentOf37(plan));
    // (rules 77) the creatures that convoked it (Venerated Loxodon, Knight-Errant of Eos)
    if (this.rules >= 77) o.convoked77 = plan?.units ? plan.units.filter((u, i) => u.convoke && plan.used?.has(i)).map(u => u.src) : null;
    // (rules 43) the creatures tapped for teamwork
    if (o.teamwork43) {
      const tapped = o.teamwork43.map((/** @type {number} */ i) => this.objects.get(i)).filter((/** @type {any} */ x) => x?.zone === 'battlefield' && !x.tapped);
      for (const x of tapped) x.tapped = true;
      this.log(`${this.pn(p)} casts ${this.cn(o)} using teamwork, tapping ${tapped.map((/** @type {any} */ x) => this.cn(x)).join(', ')}`, { kind: 'minor', rule: '702.194a' });
    }
    // (rules 33) the sacrifices that were part of the cost: bargain, emerge
    if (o.bargainSac33) { const f = o.bargainSac33; o.bargainSac33 = null; if (f.zone === 'battlefield') { this.sacrifice(p, f, ` (bargain for ${o.card.name})`); this.log(`${this.pn(p)} bargains ${this.cn(o)}`, { kind: 'minor', rule: '702.166a' }); } }
    if (o.emergeSac33) { const f = o.emergeSac33; o.emergeSac33 = null; if (f.zone === 'battlefield') { this.sacrifice(p, f, ` (emerge for ${o.card.name})`); this.log(`${this.pn(p)} casts ${this.cn(o)} for its emerge cost`, { kind: 'minor', rule: '702.119a' }); } }
    if (o.harmonizeTap34) { const f = o.harmonizeTap34; o.harmonizeTap34 = null; if (f.zone === 'battlefield' && !f.tapped) { f.tapped = true; this.log(`${this.pn(p)} taps ${this.cn(f)} for ${this.cn(o)}'s harmonize cost`, { kind: 'minor', rule: '702.180b' }); } }
    if (o.fx.lifeCost) {
      p.life -= o.fx.lifeCost;
      this.emit('life', { p: p.idx, d: -o.fx.lifeCost });
      this.log(`${this.pn(p)} pays ${o.fx.lifeCost} life to cast ${this.cn(o)}`, { kind: 'minor' });
    }
    if (this.rules >= 66 && o.fx.xLife66 && x > 0) await this.payCosts(p, o, { life: x }, o);
    // Additional costs (601.2f): sacrifice a creature, discard a card… and flashback's own non-mana costs
    // (Phase 2D-6, rules 25: Mox Diamond's land is discarded as it enters, a replacement; not as it is cast)
    if (o.fx.addCost && !(this.rules >= 25 && o.fx.moxDiamond25)) await this.payCosts(p, o, o.fx.addCost, o);
    if (or67) await P67.payOr67(this, p, o, or67);
    if (var68.length) P68.payVar68(this, p, o, var68);
    if (pays69.length) await P69.payExtras69(this, p, o, pays69);
    if (o.buySac68) { o.buySac68 = false; await this.payCosts(p, o, { sac: { n: 1, what: o.fx.buySac68, other: false } }, o); }
    if (mode.alt === 'flashback' && o.fx.flashbackCosts && !mode.granted) await this.payCosts(p, o, o.fx.flashbackCosts, o);
    if (mode.alt === 'life') await this.payCosts(p, o, { life: o.fx.altLife.n }, o);
    if (this.rules >= 74) await P74.castCosts74(this, p, o, mode);
    if (mode.alt === 'alt67') await P67.payAlt67(this, p, o, mode.pick);
    else if (this.rules >= 67) o.altPick67 = null;
    if (this.rules >= 67 && o.fx.squad67) o.squadN67 = mode.alt === 'free' ? 0 : await P67.squad67(this, p, o);
    if (mode.alt === 'escape') {
      // Exile the three least useful other cards (lands first)
      const fodder = p.graveyard.filter(x => x !== o).sort((a, b) => (b.fx.type.land ? 1 : 0) - (a.fx.type.land ? 1 : 0) || (a.card.cmc || 0) - (b.card.cmc || 0)).slice(0, 3);
      for (const f of fodder) this.move(f, 'exile');
      this.log(`${this.pn(p)} casts ${this.cn(o)} from their graveyard with escape, exiling ${fodder.length} other cards (Underworld Breach)`, { kind: 'minor', rule: '702.138a' });
    } else if (mode.alt === 'pitch') {
      const pitched = this.pitchCard(p, o);
      this.move(pitched, 'exile');
      p.life -= 1;
      this.emit('life', { p: p.idx, d: -1 });
      this.log(`${this.pn(p)} pays 1 life and exiles ${this.cn(pitched)} instead of paying ${this.cn(o)}'s mana cost`, { kind: 'minor', rule: '118.9' });
    } else if (mode.alt === 'evokePitch' || mode.alt === 'altPitch') {
      const cards = (mode.alt === 'evokePitch' ? this.pitchCards(p, o, o.fx.evokePitch, 1) : this.pitchCards(p, o, o.fx.altPitch.color, o.fx.altPitch.n)) || [];
      for (const c of cards) this.move(c, 'exile');
      this.log(`${this.pn(p)} exiles ${cards.map(c => this.cn(c)).join(' and ')} from their hand instead of paying ${this.cn(o)}'s mana cost`, { kind: 'minor', rule: mode.alt === 'evokePitch' ? '702.74a' : '118.9' });
    } else if (mode.alt === 'altSac') {
      const f = this.altSacFodder(p, o);
      if (f) { this.log(`${this.pn(p)} sacrifices ${this.cn(f)} instead of paying ${this.cn(o)}'s mana cost`, { kind: 'minor', rule: '118.9' }); this.sacrifice(p, f); }
    } else if (mode.alt === 'altBounce') {
      const land = p.battlefield.filter(x => x.fx.type.land && (o.fx.altBounce === 'land' || x.fx.subtypes.includes(o.fx.altBounce))).sort((a, b) => (b.tapped ? 1 : 0) - (a.tapped ? 1 : 0))[0];
      if (land) { this.move(land, 'hand'); this.log(`${this.pn(p)} returns ${this.cn(land)} to their hand instead of paying ${this.cn(o)}'s mana cost`, { kind: 'minor', rule: '118.9' }); }
    } else if (mode.alt === 'escapeOwn') {
      const fodder = p.graveyard.filter(x => x !== o).sort((a, b) => p.agent.value(this, a) - p.agent.value(this, b)).slice(0, o.fx.escape.n);
      for (const f of fodder) this.move(f, 'exile');
      this.log(`${this.pn(p)} casts ${this.cn(o)} with escape, exiling ${fodder.length} other cards from their graveyard`, { kind: 'minor', rule: '702.138a' });
    } else if (mode.alt === 'retrace34') {
      // (rules 34, 702.81a) a land card discarded as an additional cost
      const lands = p.hand.filter(x => x.fx.type.land);
      const asked = p.agent.human && p.agent.chooseCardsAsync && lands.length > 1 ? await p.agent.chooseCardsAsync(this, p, lands, 1, `<b>${esc(o.card.name)}</b>: retrace: discard a land card`) : null;
      const d = asked?.[0] || [...lands].sort((a, b) => p.agent.value(this, a) - p.agent.value(this, b))[0];
      if (d) { this.discard(p, [d], null); this.log(`${this.pn(p)} discards ${this.cn(d)} for ${this.cn(o)}'s retrace`, { kind: 'minor', rule: '702.81a' }); }
    } else if (mode.alt === 'web46') {
      // (rules 46, 702.188a) web-slinging: a tapped creature you control returns to its owner's hand as part of the cost
      const pool = p.battlefield.filter(x => x.fx.type.creature && x.tapped && x !== o);
      const asked = p.agent.human && p.agent.chooseCardsAsync && pool.length > 1 ? await p.agent.chooseCardsAsync(this, p, pool, 1, `<b>${esc(o.card.name)}</b>: web-slinging: return a tapped creature you control to its owner's hand`) : null;
      const b = asked?.[0] || [...pool].sort((a, c) => p.agent.value(this, a) - p.agent.value(this, c))[0];
      if (b) { o.webMv46 = b.card.cmc || 0; this.move(b, 'hand'); }
      this.log(`${this.pn(p)} casts ${this.cn(o)} with web-slinging${b ? `, returning ${this.cn(b)} to hand` : ''}`, { kind: 'minor', rule: '702.188a' });
    } else if (mode.alt === 'prowl46' || mode.alt === 'freerun46') {
      this.log(`${this.pn(p)} casts ${this.cn(o)} for its ${mode.alt === 'prowl46' ? 'prowl' : 'freerunning'} cost`, { kind: 'minor', rule: mode.alt === 'prowl46' ? '702.76a' : '702.173a' });
    } else if (mode.alt === 'beam43') {
      // (rules 43, 702.196a) beam me up: a creature you control returns to its owner's hand as part of the cost
      const pool = p.battlefield.filter(x => x.fx.type.creature);
      const asked = p.agent.human && p.agent.chooseCardsAsync && pool.length > 1 ? await p.agent.chooseCardsAsync(this, p, pool, 1, `<b>${esc(o.card.name)}</b>: beam me up: return a creature you control to its owner's hand`) : null;
      const b = asked?.[0] || [...pool].sort((a, c) => p.agent.value(this, a) - p.agent.value(this, c))[0];
      if (b) this.move(b, 'hand');
      this.log(`${this.pn(p)} casts ${this.cn(o)} from their graveyard with beam me up${b ? `, returning ${this.cn(b)} to hand` : ''}`, { kind: 'minor', rule: '702.196a' });
    } else if (mode.alt === 'jumpstart') {
      const [d] = (await p.agent.chooseDiscard(this, p, 1)) || [];
      if (d) this.discard(p, [d], null);
      this.log(`${this.pn(p)} casts ${this.cn(o)} from their graveyard with jump-start${d ? `, discarding ${this.cn(d)}` : ''}`, { kind: 'minor', rule: '702.133a' });
    }
    this.trail = prevTrail;
    o.costMoves = costTrail;
    // (how it was cast goes into the cast line below: "casts X with flashback")
    const altText = { flashback: ' with flashback', evoke: ' for its evoke cost', evokePitch: ' for its evoke cost', miracle: ' for its miracle cost', free: ' without paying its mana cost', dash: ' for its dash cost', blitz: ' for its blitz cost', spectacle: ' for its spectacle cost', bestow: ` bestowed on ${auraTarget ? this.cn(auraTarget) : 'a creature'}`, mutate: ` to mutate onto ${o.mutateOnto ? this.cn(o.mutateOnto) : 'a creature'}`, morph: ' face down', madness: ' for its madness cost', cleave: ' with cleave', fuse: ' fused (both halves)', aftermath: ' from their graveyard (aftermath)', retrace34: ' from their graveyard with retrace', mayhem34: ' from their graveyard for its mayhem cost', harmonize34: ' from their graveyard with harmonize', disturb34: ' transformed from their graveyard (disturb)' }[mode.alt] || '';
    if (o.kicked) this.log(`${this.pn(p)} pays the kicker for ${this.cn(o)}`, { kind: 'minor', rule: '702.33a' });
    if (buyback) this.log(`${this.pn(p)} pays buyback for ${this.cn(o)}`, { kind: 'minor', rule: '702.27a' });
    // (rules 60) the caster or the card's owner left the game while its costs were paid: the spell is gone (800.4a)
    if (this.rules >= 60) {
      this.midCast60 = null;
      if (from59 && (o.zone !== 'stack' || p.lost)) return true;
    }
    // Ward (702.21): targeting an opponent's warded permanent costs extra, or the spell is countered
    if (!this.payWard(p, [...targets, auraTarget && { obj: auraTarget }], o)) {
      const zoneArr0 = (this.rules >= 25 ? this.players[o.owner] : p)[o.zone];
      if (Array.isArray(zoneArr0) && (this.rules < 25 || zoneArr0.includes(o))) zoneArr0.splice(zoneArr0.indexOf(o), 1);
      o.zone = 'stack';
      this.move(o, 'graveyard');
      return true;
    }
    const fromCommand = (from59 ?? o.zone) === 'command';
    const fromHand = (from59 ?? o.zone) === 'hand';
    if (fromCommand) {
      const n = p.castCount[o.iid] || 0;
      if (n) this.log(`Commander tax: ${this.cn(o)} costs {${2 * n}} more`, { rule: '903.8', kind: 'minor' });
      p.castCount[o.iid] = n + 1;
    }
    // (Phase 2D-5, rules 25: a card cast from another player's zone, such as their exile, leaves its owner's zone; before,
    // the caster's own zone was searched and, not finding it, lost its last card)
    const zoneArr = (this.rules >= 25 ? this.players[o.owner] : p)[o.zone];
    if (Array.isArray(zoneArr) && (this.rules < 25 || zoneArr.includes(o))) zoneArr.splice(zoneArr.indexOf(o), 1);
    o.zone = 'stack';
    // (rules 43, 723.3c) casting a prepared permanent's copy unprepares it
    if (o.prepOf43) { const s = this.objects.get(o.prepOf43); if (s?.prepCopy43 === o) { s.prepared43 = false; s.prepCopy43 = null; } o.prepOf43 = null; }
    // (rules 8) A split card's first half is on the stack alone, with its own mana value (709.3b); fused, both (709.4d)
    if (this.rules >= 8 && o.card.frontHalf && mode.alt !== 'fuse') this.useFace(o, o.card.frontHalf);
    const item = S.stamp(this, { o, p, x, targets, effects, auraTarget, countered: false, combo: !!choice.combo, response: choice.response || null }, 'spell', { mana: spent, life: o.fx.lifeCost || 0, x, alt: mode.alt || null });
    // "The next spell you cast this turn can't be countered"
    // (rules 62, Sprint 7) Overmaster: "the next instant or sorcery spell" (resolve.js uncounterWhat62): another spell doesn't use it up
    if (p.uncounterTurn === this.turn && !(this.rules >= 62 && p.uncounterWhat62 && !this.spellIs(o, p.uncounterWhat62))) { item.uncounterable = true; p.uncounterTurn = 0; }
    if (this.rules >= 68 && (o.mana68?.unc || (p.uncount68?.turn === this.turn && (!p.uncount68.creature || o.fx.type.creature)))) item.uncounterable = true;
    if (this.rules >= 72 && P72.bane72(o)) item.uncounterable = true;
    if (cavernPaid) { item.uncounterable = true; this.log(`${this.cn(o)} can't be countered: Cavern of Souls's mana paid for it`, { kind: 'minor' }); }
    // Boromir, Lavinia, Vexing Bauble: a spell cast without spending mana is countered
    if (!spent && !item.uncounterable && !o.fx.uncounterable) {
      const watcher = this.alive().flatMap(q => q.battlefield.filter(s => s.fx.freeCounter && (s.fx.freeCounter === 'any' || q !== p)))[0];
      if (watcher) { item.countered = true; this.log(`${this.cn(watcher)} counters ${this.cn(o)}: no mana was spent to cast it`, { kind: 'removal' }); }
    }
    choice.item = item;
    // (item 109: held-up mana used on someone else's turn, and whether for a counterspell)
    if (p.tells && !this.sim && this.active !== p.idx && p.holdTurn != null) { p.tells.used++; p.holdTurn = null; if (o.fx.spell.some(e => e.k === 'counter')) p.tells.counters++; }
    this.stack.push(item);
    p.stats.spells++;
    p.castNames.add(o.card.name);
    if (p.castList?.turn !== this.turn) p.castList = { turn: this.turn, list: [] };
    p.castList.list.push(o);
    // (Phase 2D-1: spells cast this game by name, for Approach of the Second Sun)
    (p.castCounts ||= {})[o.card.name] = (p.castCounts[o.card.name] || 0) + 1;
    // (Phase 2D-1: the X paid, for "with mana value X or less" targets chosen later: Thieving Skydiver's kicker,
    // Kozilek's Command)
    o.castX = x || 0;
    // Spells cast this turn (Mindbreak Trap counts them)
    if (p.turnSpells?.turn !== this.turn) p.turnSpells = { turn: this.turn, n: 0 };
    p.turnSpells.n++;
    // Storm counts every spell cast this turn, by anyone
    if (this.turnSpellCount?.turn !== this.turn) this.turnSpellCount = { turn: this.turn, n: 0 };
    const stormCopies = o.fx.storm || (this.rules >= 68 && P68.spellKw68(this, p, o, 'storm')) ? this.turnSpellCount.n : 0;
    // (rules 32, 702.153a) Casualty: a creature sacrificed as it's cast; the copy resolves before the spell
    const casualtyCopy = this.rules >= 32 && o.fx.casualty != null && (!o.fx.type.permanent || this.rules >= 75) ? await this.casualty32(p, o) : 0;
    // (rules 33) conspire and replicate: copies made as it's cast, for instants and sorceries
    const conspireCopy = this.rules >= 33 && o.fx.conspire && !o.fx.type.permanent ? await this.conspire33(p, o) : 0;
    const replicateCopies = this.rules >= 33 && o.fx.replicate && (!o.fx.type.permanent || this.rules >= 75) ? await this.replicate33(p, o) : 0;
    // (rules 41, 702.144a) demonstrate: a copy for its caster and one for the opponent they choose (or none)
    const demo41 = this.rules >= 41 && o.fx.demonstrate41 && (!o.fx.type.permanent || this.rules >= 75) && !o.spellCopy ? await this.demonstrate41(p, o, effects) : null;
    // (rules 34, 702.69a) gravestorm: a copy for each permanent put into a graveyard from the battlefield this turn
    const gravestormCopies = this.rules >= 34 && o.fx.gravestorm && !o.fx.type.permanent && this.gyBf34?.turn === this.turn ? this.gyBf34.n : 0;
    this.turnSpellCount.n++;
    // Counterspells shown so far (opponents read this when guessing what's in hand)
    // Interaction: spells that answer someone else's (counters, removal, bounce, wipes)
    if ([...o.fx.spell, ...o.fx.etb].some(e => ['counter', 'counterAbility', 'remove', 'bounce', 'wipe', 'sweep', 'silence'].includes(e.k))) p.stats.interaction = (p.stats.interaction || 0) + 1;
    if (o.fx.spell.some(e => e.k === 'counter' || e.k === 'counterAbility')) {
      p.countersCast = (p.countersCast || 0) + 1;
      // Countering a partner in a no-counter deal breaks it
      for (const t of targets) if (t?.spell && this.dealBetween(p.idx, t.spell.p.idx)?.kind === 'noCounter') this.breakDeal(p, t.spell.p);
    }
    const tgtText = [...targets, auraTarget && { obj: auraTarget }].filter(t => t && !t.none).map(t => this.tname(t)).join(', ');
    this.emit('cast', { o, p });
    this.log(`${this.pn(p)} ${choice.response ? 'responds with' : 'casts'} ${this.cn(o)}${fromCommand ? ' from the command zone' : ''}${altText}${x ? ` (X=${x})` : ''}${tgtText ? ` targeting ${tgtText}` : ''}`, { kind: 'cast', p: p.idx, rule: choice.response ? '117.7' : { flashback: '702.34a', evoke: '702.74a', dash: '702.109a', blitz: '702.152a', spectacle: '702.137a', free: '118.9' }[mode.alt] || null });
    await this.beat(1.3);
    // Eldrazi cast triggers ("When you cast ~, …") go on the stack above the spell
    if (o.fx.castSelf) this.queue.push({ o, effects: o.fx.castSelf, label: 'cast trigger', p, trig: { o, p: p.idx, x } });
    // (rules 50) cast triggers read by cards50.js (Emrakul, the World Anew; Oblivion Sower)
    if (this.rules >= 50 && o.fx.castSelf50) this.queue.push({ o, effects: o.fx.castSelf50, label: 'cast trigger', p, trig: { o, p: p.idx, x } });
    // Becoming a target: heroic and "whenever ~ becomes the target" watchers
    // (spell59: targeted by a spell, not an ability: Tectonic Giant, rules 59)
    if (this.rules >= 69) for (const t of targets) if (t?.player != null) this.fire('youTarget69', { target: t.player, p: p.idx, o });
    for (const t of targets) if (t?.obj) { this.fire('targeted', { o: t.obj, p: p.idx, spell59: true, ...(this.rules >= 74 ? { by74: o } : {}) }); if (t.obj.controller === p.idx) this.fire('heroic', { o: t.obj, p: p.idx }); }
    this.noteCrime(p, targets);
    // "Whenever you cast" triggers and prowess go on the stack above the spell and resolve first
    this.castTriggers(p, o, mode);
    await this.flushTriggers();

    await this.priority(item);
    { const at = this.stack.indexOf(item); if (at >= 0) this.stack.splice(at, 1); }
    // (rules 70: an effect moved the spell off the stack and says itself where the card goes)
    if (item.off70) { item.status = 'removed'; if (o.spellCopy) { o.zone = 'gone'; this.objects.delete(o.iid); } return true; }
    // (rules 70: Commandeer) the spell's new controller resolves it
    if (this.rules >= 70 && item.p !== p) p = item.p;
    // (rules 59: a spell returned to its owner's hand, Hullbreaker Horror, left the stack without being countered)
    item.status = item.left || (this.rules >= 59 && item.bounced59) ? 'removed' : item.countered ? 'countered' : 'resolved';
    if (this.rules >= 80 && item.status === 'countered' && !item.ability) this.fire('stopped80', { o: item.o, p: item.p?.idx ?? item.p });
    // (rules 18) Its controller or owner left the game while it was on the stack: it leaves with them (800.4a). A
    // card someone else owns goes to its owner's exile.
    if (item.left) {
      if (o.spellCopy || this.players[o.owner]?.lost) { o.zone = 'gone'; if (o.spellCopy) this.objects.delete(o.iid); } else this.move(o, 'exile');
      return true;
    }
    // A flashback (or jump-start) spell is exiled instead of going anywhere else (702.34a); buyback returns it to hand
    // (Yawgmoth's Will: a card cast from the graveyard this way is exiled instead of returning there)
    const gone = (this.rules >= 68 && o.gone68) || o.time68 || mode.alt === 'flashback' || mode.alt === 'jumpstart' || (this.rules >= 43 && mode.alt === 'beam43') || mode.alt === 'harmonize34' || o.castAftermath || (o.castFrom === 'graveyard' && (p.gyCast?.turn === this.turn || o.gyOnceExile)) ? 'exile' : buyback ? 'hand' : 'graveyard';
    o.gyOnceExile = false;
    // (a copy of a card cast from Isochron Scepter ceases to exist as it leaves the stack: 707.10a)
    const cease = () => { o.zone = 'gone'; this.objects.delete(o.iid); };
    if (o.spellCopy && item.countered) { cease(); return true; }
    // (Phase 2F-5, rules 27) Memory Lapse: on top of its owner's library instead (a flashback spell is still exiled, 702.34a)
    if (item.countered && item.toTop27 && gone !== 'exile' && !item.toExile) { this.move(o, 'library'); this.log(`${this.cn(o)} is put on top of its owner's library`, { kind: 'minor' }); await this.beat(0.4); return true; }
    if (item.countered) { this.move(o, item.toExile ? 'exile' : item.toHand ? 'hand' : gone === 'hand' ? 'graveyard' : gone); await this.beat(0.4); return true; }
    // A spell whose every target has become illegal doesn't resolve
    const chosen = targets.filter(t => t && !t.none);
    // (rules 58, R28) the target's words count too: a target that no longer fits them is illegal (608.2b)
    if (!o.fx.type.permanent && chosen.length && targets.every((t, i) => !t || t.none || !S.stillLegal58(this, p, o, effects?.[i], t))) {
      this.log(`${this.cn(o)} fizzles: its target is no longer legal`, { rule: '608.2b', kind: 'minor' });
      item.status = 'fizzled';
      if (o.spellCopy) cease(); else this.move(o, gone === 'hand' ? 'graveyard' : gone);
      await this.sba();
      return true;
    }

    // Mutate: merge onto its target if that's still legal; otherwise it enters as a plain creature (702.140b)
    if (o.mutateOnto) {
      const host = o.mutateOnto;
      o.mutateOnto = null;
      if (host.zone === 'battlefield' && host.controller === p.idx && host.fx.type.creature && !host.fx.subtypes.includes('human')) {
        this.mergeOnto(p, o, host);
        await this.sba();
        return true;
      }
    }
    // Bestow: with its target gone it resolves as an enchantment creature spell (702.103e)
    if (o.bestowed && !(auraTarget?.zone === 'battlefield')) { this.unbestow(o); auraTarget = null; }
    // (rules 61, 608.3b) an Aura spell whose target is gone or no longer one it can enchant doesn't resolve: it goes to
    // its owner's graveyard without entering (no "as it enters" choice, no enter triggers). Before, it entered and fell off.
    if (this.rules >= 61 && auraTarget && o.fx.type.aura && !o.bestowed && o.zone === 'stack'
      && (auraTarget.zone !== 'battlefield' || zones.enchantOk61(this, o, auraTarget, p.idx) === false || !this.canTarget(p, auraTarget, o))) {
      this.log(`${this.cn(o)} doesn't resolve: ${this.cn(auraTarget)} is no longer a legal target`, { kind: 'minor', rule: '608.3b' });
      this.move(o, 'graveyard');
      await this.sba();
      return true;
    }
    if (o.fx.type.permanent) {
      // (Phase 2D-6, rules 25) Mox Diamond (614.1c, 614.12): as it would enter, its controller may discard a land card; if
      // they don't, it goes to its owner's graveyard instead and never enters
      if (this.rules >= 25 && o.fx.moxDiamond25) {
        const lands = p.hand.filter(c => c.fx.type.land);
        // (a person picks; the AI discards its least useful land)
        const [d] = !lands.length ? [] : p.agent.human ? await this.pickCards(p, lands, 1, `${this.cn(o)}: discard a land card to put it onto the battlefield (or it goes to the graveyard)`) : [[...lands].sort((a, b) => p.agent.value(this, a) - p.agent.value(this, b))[0]];
        if (!d) { this.log(`${this.pn(p)} discards no land: ${this.cn(o)} is put into its owner's graveyard`, { kind: 'minor', rule: '614.12' }); this.move(o, 'graveyard'); await this.sba(); return true; }
        this.discard(p, [d]);
        this.log(`${this.pn(p)} discards ${this.cn(d)} as ${this.cn(o)} enters`, { kind: 'minor', rule: '614.1c' });
      }
      // (rules 37, 702.98a) unleash: a person chooses as it enters (zones.js entered asks the AI)
      if (this.rules >= 37 && o.fx.unleash37 && p.agent.unleash37Async) o.unleashPick37 = await p.agent.unleash37Async(this, p, o);
      // (rules 61, 702.136a) riot from Rhythm of the Wild: a person chooses as it enters (zones.js riot61 picks otherwise)
      // (one answer for each riot instance, 702.136b; a copy of a creature spell becomes a token, which riot skips)
      if (this.rules >= 68) await P68.asks68(this, p, o);
      if (this.rules >= 77) await P77.asks77(this, p, o);
      if (this.rules >= 78 && this.rules < 80) await P78.asks78(this, p, o, id => P67.own67(this, p, o, id));
      if (this.rules >= 61 && o.fx.type.creature && !o.token && !o.spellCopy && p.agent.riot61Async && !this.sim) {
        const n61 = p.battlefield.filter(s => s.fx.teamRiot).length;
        if (n61) { o.riotPicks61 = []; for (let k = 0; k < n61; k++) o.riotPicks61.push(await p.agent.riot61Async(this, p, o)); }
      }
      // (rules 50, 608.3a) a permanent spell enters under its controller's control, whoever owns the card
      this.move(o, 'battlefield', { tapped: o.fx.entersTapped && !o.fx.type.creature, ...(this.rules >= 50 && o.owner !== p.idx && !p.lost ? { under: p.idx } : {}) });
      if (o.riotPicks61 !== undefined) o.riotPicks61 = undefined;
      if (this.rules >= 50 && o.zone === 'battlefield' && o.owner !== p.idx) this.ctlAdd47(o, p.idx, 'perm');
      // (rules 50, 608.3a) a permanent spell enters under its controller's control, whoever owns the card (a card cast
      // from another player's library or exile: Plargg and Nassari, Gonti, Villainous Wealth)
      // (rules 72: not one that enters under an opponent's control by its own words: Xantcha, Pendant of Prosperity)
      if (this.rules >= 50 && o.zone === 'battlefield' && o.controller !== p.idx && !p.lost && !(this.rules >= 72 && (o.fx.st67 || []).some((/** @type {any} */ x) => x.s === 'enterOpp68'))) {
        const from = this.players[o.controller];
        from.battlefield.splice(from.battlefield.indexOf(o), 1);
        o.controller = p.idx; p.battlefield.push(o);
        this.ctlAdd47(o, p.idx, 'perm');
      }
      // (rules 80) "as this enters, …": asked once it is there, before anything else happens; counters it got on the stack were lost before
      if (this.rules >= 80 && o.zone === 'battlefield') await P78.asks78(this, p, o, id => P67.own67(this, p, o, id));
      // (rules 6: "enters with X counters" is counters put on it, so Hardened Scales and Doubling Season apply, 614.1c)
      if (this.rules >= 74 && o.xNow74 != null) { x = o.xNow74; o.castX = x; o.xNow74 = null; }
      if (o.fx.entersCounters === 'X') o.counters = this.rules >= 6 ? this.moreCounters(o, x) : x;
      // (Phase 2D-3, rules 25) "enters with X +1/+1 counters, where X is …" with no X paid (Prime Speaker Zegana)
      if (o.fx.entersCounters === 'X' && o.fx.entersX25 && !x && this.rules >= 25) { const n = Math.max(0, this.dynValue(p, o.fx.entersX25, { src: o })); o.counters += this.moreCounters(o, n); }
      if (o.kicked && o.fx.kickCounters) o.counters += this.moreCounters(o, this.rules >= 67 && typeof o.fx.kickCounters !== 'number' ? o.castX || 0 : o.fx.kickCounters);
      // (rules 37, 702.44a) sunburst: a +1/+1 counter (or, not a creature, a charge counter) for each color of mana spent
      if (this.rules >= 37 && o.fx.sunburst37 && o.convergeN > 0) {
        const n = o.convergeN;
        if (o.fx.type.creature) o.counters += this.moreCounters(o, n);
        else (o.named ||= {}).charge = (o.named.charge || 0) + this.moreCounters(o, n, 'charge', 'effect', p.idx);
        this.log(`${this.cn(o)}: sunburst, ${n} ${o.fx.type.creature ? '+1/+1' : 'charge'} counter${n === 1 ? '' : 's'}`, { kind: 'minor', rule: '702.44a' });
      }
      // (item 211, rules 17: Chrome Mox takes a colored nonartifact, nonland card; before, the Isochron Scepter choice)
      const imprint = choice.imprint || (o.fx.imprint && (this.rules >= 17 && o.fx.mana?.imprintColors ? p.agent.chooseMoxImprint(this, p, o) : p.agent.chooseImprint(this, p, o)));
      if (imprint && imprint.zone === 'hand') {
        this.move(imprint, 'exile');
        o.imprinted = cardKey(imprint.card);
        o.imprintedObj = imprint;
        this.log(`${this.cn(o)} imprints ${this.cn(imprint)}`, { kind: 'minor' });
      }
      // (rules 50) an Aura that enchants a player (a Curse on an opponent, Paradox Haze on its caster)
      if (C50.enchantsPlayer50(this, o)) await C50.attachPlayer50(this, p, o);
      if (auraTarget) {
        if (auraTarget.zone === 'battlefield') o.attachedTo = auraTarget;
        // Control Magic and friends: the enchanted permanent changes sides
        if (auraTarget.zone !== 'battlefield') this.log(`${this.cn(o)} has no legal target`, { kind: 'minor' });
        else if (o.fx.controlAura) await this.doEffect(p, o, { k: 'steal', what: 'permanent', temp: false }, { targets: [{ obj: auraTarget }] }, 0);
      }
      // Clones enter as a copy of the best matching permanent on the battlefield
      if (o.fx.clone) {
        const wanted = { creature: x => x.fx.type.creature, artifact: x => x.fx.type.artifact, enchantment: x => x.fx.type.enchantment, equipment: x => x.fx.type.equipment, 'artifact or enchantment': x => x.fx.type.artifact || x.fx.type.enchantment, 'nonland permanent': x => !x.fx.type.land, land: x => x.fx.type.land, 'artifact or creature': x => x.fx.type.artifact || x.fx.type.creature }[o.fx.clone] || (x => x.fx.type.creature);
        // (rules 65) cards65.js cloneModel65: a person chooses (or copies nothing), tokens count, "you control" is kept
        const model = this.rules >= 65 ? await C65.cloneModel65(this, p, o, wanted) : p.agent.pickBest(this, this.alive().flatMap(q => q.battlefield).filter(x => x !== o && !x.token && wanted(x) && !x.fx.clone));
        const except = o.fx.clone65;
        if (model) {
          o.baseCard = o.card;
          o.card = model.token && this.rules >= 65 ? { ...model.card, isToken: false } : model.card;
          o.fx = model.card.fx;
          // (rules 65) "except it's an artifact / a Bird with flying" (Phyrexian Metamorph, Mockingbird)
          if (this.rules >= 65 && except) C65.except65(o, except);
          this.log(`${this.cn(o)} enters as a copy of ${esc(model.card.name)}`, { kind: 'minor', rule: '707.2' });
        }
      }
      this.emit('enter', o);
      this.trigger(o, 'etb');
      if (mode.alt === 'evoke' || mode.alt === 'evokePitch') this.queue.push({ o, effects: [{ k: 'sacSelf' }], label: 'evoked, so it is sacrificed', p });
      // Dash and blitz: haste now, and back to hand (dash) or sacrificed (blitz) at the end step
      if (this.rules >= 62 && mode.alt === 'dash' && o.fx.warp62) o.warped62 = true;
      else if (mode.alt === 'dash' || mode.alt === 'blitz') { o.tempKw = new Set([...(o.tempKw || []), 'haste']); o.hasteUntil = this.turn; o[mode.alt === 'dash' ? 'dashed' : 'blitzed'] = true; }
      if (o.fx.saga) { o.lore = 1; if (this.rules >= 68 && (o.fx.readAhead || (this.rules >= 75 && P75.ahead75(this, p)))) o.lore = await P68.readAhead68(this, p, o); this.chapter(o); }
      if (this.rules >= 75 && (casualtyCopy || replicateCopies || demo41)) P75.copies75(this, p, o, casualtyCopy + replicateCopies, demo41);
      await this.beat(0.5);
    } else {
      // Storm: the copies resolve with the original (their effects are added up for mill; otherwise repeated)
      // (rules 33, 707.10c) each copy may have new targets: the AI picks again, a person is asked (older games reuse them)
      const copyTargets = async () => (this.rules >= 33 ? this.copyTargets33(p, o, effects, targets) : targets);
      // (rules 60, S5-2) each copy made here triggers "whenever you cast or copy" magecraft (Storm-Kiln Artist)
      if (casualtyCopy && !this.over) { if (this.rules >= 60) C51.magecraftCopy60(this, p, o); this.log(`The casualty copy of ${this.cn(o)} resolves`, { kind: 'minor', rule: '702.153a' }); await this.runEffects(p, o, effects, { x, targets: await copyTargets(), strict: true }); }
      if (conspireCopy && !this.over) { if (this.rules >= 60) C51.magecraftCopy60(this, p, o); this.log(`The conspire copy of ${this.cn(o)} resolves`, { kind: 'minor', rule: '702.78a' }); await this.runEffects(p, o, effects, { x, targets: await copyTargets(), strict: true }); }
      // (rules 41) demonstrate: the opponent's copy was put on the stack last, so it resolves first, then the caster's
      if (demo41 && !this.over) {
        const q = demo41, tq = [];
        for (const e of effects) tq.push(needsTargetIn(e, this.rules) ? await (q.agent.chooseTargetAsync?.(this, q, e, o) ?? q.agent.chooseTarget(this, q, e, o)) : null);
        if (this.rules >= 60) C51.magecraftCopy60(this, q, o);
        this.log(`${this.pn(q)}'s demonstrate copy of ${this.cn(o)} resolves`, { kind: 'minor', rule: '702.144a' });
        await this.runEffects(q, o, effects, { x, targets: tq, strict: true });
        if (!this.over) { if (this.rules >= 60) C51.magecraftCopy60(this, p, o); this.log(`${this.pn(p)}'s demonstrate copy of ${this.cn(o)} resolves`, { kind: 'minor', rule: '702.144a' }); await this.runEffects(p, o, effects, { x, targets: await copyTargets(), strict: true }); }
      }
      for (let k = 0; k < replicateCopies && !this.over; k++) { if (this.rules >= 60) C51.magecraftCopy60(this, p, o); this.log(`A replicate copy of ${this.cn(o)} resolves`, { kind: 'minor', rule: '702.56a' }); await this.runEffects(p, o, effects, { x, targets: await copyTargets(), strict: true }); }
      if (gravestormCopies) this.log(`Gravestorm: ${this.cn(o)} is copied ${gravestormCopies} time${gravestormCopies === 1 ? '' : 's'}`, { kind: 'minor', rule: '702.69a' });
      for (let k = 0; k < gravestormCopies && !this.over; k++) { if (this.rules >= 60) C51.magecraftCopy60(this, p, o); await this.runEffects(p, o, effects, { x, targets: await copyTargets(), strict: true }); }
      if (stormCopies) this.log(`Storm: ${this.cn(o)} is copied ${stormCopies} time${stormCopies === 1 ? '' : 's'}`, { kind: 'minor', rule: '702.40a' });
      if (stormCopies && this.rules >= 33) { for (let c = 0; c < stormCopies && !this.over; c++) { if (this.rules >= 60) C51.magecraftCopy60(this, p, o); await this.runEffects(p, o, effects, { x, targets: await copyTargets(), strict: true }); } if (!this.over) await this.runEffects(p, o, effects, { x, targets, strict: true }); }
      else if (stormCopies && effects.every(e => e.k === 'mill')) await this.runEffects(p, o, effects, { x, targets, strict: true, copies: stormCopies + 1 });
      else for (let c = 0; c <= stormCopies && !this.over; c++) await this.runEffects(p, o, effects, { x, targets, strict: true });
      this.copyTaken33 = null;
      if (!effects.length && !choice.combo) this.log(`${this.cn(o)} resolves (its effect isn't modelled by the simulator)`, { kind: 'minor' });
      // An adventure resolves into exile, and the card's creature may be cast from there later (715.4)
      if (o.zone === 'stack' && o.onAdventure) {
        this.move(o, 'exile');
        o.onAdventure = false;
        o.mayPlay = { p: p.idx, until: Infinity, adventure: true };
        this.log(`${this.cn(o)} goes on an adventure: it can be cast from exile later`, { kind: 'minor', rule: '715.4' });
      }
      // Rebound (702.88): cast from hand, it's exiled and cast again at the next upkeep
      if (o.zone === 'stack' && (o.fx.rebound || o.reboundGrant) && fromHand && !mode.alt) {
        o.reboundGrant = false; this.move(o, 'exile'); (p.rebounds ||= []).push(o); this.log(`${this.cn(o)} is exiled with rebound`, { kind: 'minor', rule: '702.88a' }); }
      // (rules 13) "Exile Teferi's Protection": a spell that exiles itself goes to exile as it finishes resolving
      const selfExile = ((this.rules >= 13 && effects.some(e => e.k === 'exileSelf')) || (this.rules >= 74 && o.gone68) || (this.rules >= 34 && o.fx.paradigm)) && gone === 'graveyard';
      // (rules 34, 702.192a) paradigm: the first time a spell with this name resolves, its copies come at each first main phase
      if (this.rules >= 34 && o.fx.paradigm && !o.spellCopy && o.zone === 'stack') this.paradigm34(p, o);
      // (Phase 2D-1, rules 25) "put ~ into its owner's library seventh from the top" (Approach of the Second Sun)
      if (o.zone === 'stack' && this.rules >= 25 && o.toLibraryPos && !o.spellCopy) { const n = o.toLibraryPos; o.toLibraryPos = 0; this.move(o, 'library', { fromTop: n }); this.log(`${this.cn(o)} is put into its owner's library ${n === 1 ? 'on top' : `${n}${n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'} from the top`}`, { kind: 'minor' }); }
      // (rules 41, 702.99a) cipher: it may be exiled encoded on a creature its controller controls
      if (this.rules >= 41 && o.fx.cipher41 && o.zone === 'stack' && !o.spellCopy && !selfExile) await this.cipher41(p, o);
      if (o.zone === 'stack') { if (o.spellCopy) cease(); else if (this.rules >= 74 && o.back74 && !selfExile) { o.back74 = false; this.move(o, 'library', { bottom: true }); } else if (this.rules >= 76 && o.toHand76 === this.turn && !selfExile) { o.toHand76 = null; this.move(o, 'hand'); } else this.move(o, selfExile ? 'exile' : gone); }
    }
    await this.sba();
    return true;
  }

  castTriggers(p, o, mode = {}) {
    const t = o.fx.type;
    const matches = { any: true, noncreature: !t.creature, creature: t.creature, 'instant or sorcery': t.instant || t.sorcery, instant: t.instant, sorcery: t.sorcery, artifact: t.artifact, enchantment: t.enchantment, multicolored: (o.card.colors || []).length > 1, colorless: !(o.card.colors || []).length, legendary: t.legendary, historic: t.artifact || t.legendary || o.fx.subtypes.includes('saga'), kicked: !!o.kicked };
    // Cascade (702.85): exile from the top until a cheaper nonland card, and cast it free
    // (Imoti, Zhulodok: granted cascade; Wild-Magic Sorcerer: the first spell cast from exile each turn)
    let casc = (o.fx.cascade ? 1 : 0) + (this.rules >= 68 ? P68.casc68(this, p, o) : 0) + (this.rules >= 69 && P68.spellKw68(this, p, o, 'cascade') ? 1 : 0);
    for (const s of p.battlefield) {
      const cg = s.fx.cascadeGrant;
      if (!cg || (o.card.cmc || 0) < cg.minMv || (cg.colorless && (o.card.colors || []).length) || (cg.fromHand && o.castFrom !== 'hand')) continue;
      if (cg.fromExile) { if (o.castFrom !== 'exile' || s.cascadeTurn === this.turn) continue; s.cascadeTurn = this.turn; }
      casc += cg.n || 1;
    }
    for (let k = 0; k < casc; k++) this.queue.push({ o, effects: [{ k: 'cascade', n: o.card.cmc || 0 }], label: 'cascade', p });
    // (rules 41, 702.60a) ripple N: a cast trigger
    if (this.rules >= 41 && o.fx.ripple41 && !o.spellCopy) this.queue.push({ o, effects: [{ k: 'ripple41', n: o.fx.ripple41 }], label: 'ripple', p });
    let extort = 0;
    // (rules 65) eminence: Edgar Markov triggers from the command zone too
    for (const s of this.rules >= 65 ? [...p.battlefield, ...p.command.filter((/** @type {any} */ c) => c.fx.onCast?.eminence65)] : p.battlefield) {
      // (rules 16) Prowess is a triggered ability (702.108a): it goes on the stack above the spell and can be responded
      // to; prowess granted by another permanent counts too
      if (this.rules >= 16) { if (!t.creature && s.fx.type.creature && this.has(s, 'prowess')) this.queue.push({ o: s, effects: [{ k: 'pumpSelf', p: 1, t: 1, kw: [] }], label: 'prowess', p, trig: { o, p: p.idx } }); }
      else if (s.fx.kw.has('prowess') && !t.creature) { s.tempP++; s.tempT++; this.log(`${this.cn(s)} gets +1/+1 (prowess)`, { kind: 'minor', rule: '702.108a' }); }
      // (Phase 2F-1, rules 27: a card's earlier 'whenever you cast' lines too, fx.onCast27, in printed order)
      for (const oc of [...(this.rules >= 27 ? s.fx.onCast27 || [] : []), s.fx.onCast]) if (oc && (!oc.nth65 || this.castThisTurn(p).length === oc.nth65) && (!oc.mv65 || C65.mvFits65(this, oc.mv65, o, s)) && (!oc.notHand || o.castFrom !== 'hand') && (!oc.fromHand || o.castFrom === 'hand') && (!oc.minPower || this.basePower(o.card) >= oc.minPower) && (oc.what === 'chosen' ? !!s.chosenType && this.isA(o, s.chosenType) && (!oc.creature57 || !!o.fx.type.creature) : matches[oc.what] ?? this.spellIs(o, oc.what)) && s !== o && (!oc.turnOnce9 || this.onceOk(s, 'cast'))) this.queue.push({ o: s, effects: oc.effects, label: `${o.card.name} was cast`, p, trig: { o, p: p.idx } });
      if (s.fx.kw.has('extort')) extort++;
    }
    // (rules 61, Sprint 6, 603.7) "When you next cast an instant or sorcery spell this turn, copy that spell" (Galvanic
    // Iteration, overrides.js nextCopy61): each delayed trigger made this turn triggers once, on this spell
    if (this.rules >= 61 && p.nextCopy61?.length && (t.instant || t.sorcery) && !o.spellCopy) {
      const due = p.nextCopy61.filter((/** @type {any} */ d) => d.turn === this.turn);
      p.nextCopy61 = [];
      for (const d of due) this.queue.push({ o: d.src, effects: [{ k: 'copyTrig' }], label: `${d.src.card.name}: copy ${o.card.name}`, p, trig: { o, p: p.idx } });
    }
    // (rules 54, Vanguard) the avatar's "whenever you cast", from the command zone (902.7)
    const av = this.vg54 ? p.vanguard54 : null, aoc = av?.fx.onCast;
    if (aoc && (matches[aoc.what] ?? this.spellIs(o, aoc.what))) this.queue.push({ o: av, effects: aoc.effects, label: `${o.card.name} was cast`, p, trig: { o, p: p.idx } });
    // Extort (702.101): pay {1} per extort permanent to drain each opponent for 1, while there's spare mana
    for (let k = 0; k < extort; k++) {
      const plan = this.availableMana(p) > (p.agent.reserveFor ? p.agent.reserveFor(this, p) : 0) && this.planPayment(p, { generic: 1, pips: [], x: 0 });
      if (!plan) break;
      this.commitPayment(p, plan);
      const opps = this.opponents(p);
      for (const q of opps) { q.life -= 1; this.emit('life', { p: q.idx, d: -1 }); }
      p.life += opps.length; this.emit('life', { p: p.idx, d: opps.length });
      this.log(`${this.pn(p)} extorts: each opponent loses 1 life and ${this.pn(p)} gains ${opps.length}`, { kind: 'minor', rule: '702.101a' });
    }
    this.fire('anyCast', { o, p: p.idx, nth: p.turnSpells?.turn === this.turn ? p.turnSpells.n : 1, from: o.castFrom });
    // (rules 51) Apple of Eden: a card cast this way: its owner draws
    C51.played51(this, p, o);
    // (rules 37, 702.191a) increment: more mana spent than its power or its toughness
    if (this.rules >= 37) for (const s of p.battlefield) if (s.fx.increment37 && s !== o && s.fx.type.creature && ((o.spent37 || 0) > this.power(s) || (o.spent37 || 0) > this.toughness(s))) this.queue.push({ o: s, effects: [{ k: 'increment37', n: o.spent37 }], label: 'increment', p });
    // Rhystic Study and friends: the caster pays the tax, or the watcher gets the effect
    for (const q of this.opponents(p)) for (const s of q.battlefield) {
      const oc = s.fx.onOppCast;
      if (!oc || (oc.noncreature && t.creature) || (oc.what === 'creature' && !t.creature) || (oc.what === 'instant or sorcery' && !t.instant && !t.sorcery)) continue;
      // Only an opponent's second spell each turn
      if (oc.second && !(p.turnSpells?.turn === this.turn && p.turnSpells.n === 2)) continue;
      // Esper Sentinel: only each player's first such spell each turn
      if (oc.first) { const key = `${this.turn}:${p.idx}`; if (s.firstSeen === key) continue; s.firstSeen = key; }
      // A tax ("unless that player pays {1}") is decided when the trigger resolves (603.3, 117.12)
      // (rules 51) Esper Sentinel: the tax is its power (0: paying {0} is always done)
      const tax = this.rules >= 51 && oc.taxPower51 ? Math.max(0, this.power(s)) : oc.tax;
      if (this.rules >= 51 && oc.taxPower51 && !tax) continue;
      const effects = tax ? [{ k: 'tax', tax, payer: p.idx, effects: oc.effects }] : oc.effects;
      this.queue.push({ o: s, effects, label: `${p.name} cast ${o.card.name}`, p: q });
    }
  }
  // Saga chapter abilities trigger as lore counters are added; the saga is sacrificed after the last one
  chapter(o) {
    if (this.rules >= 75) this.fire('lore75', { o, p: o.controller });
    o.chapterPending = true;
    this.queue.push({ o, kind: 'saga', effects: o.fx.saga[o.lore - 1] || [], label: `chapter ${['I', 'II', 'III', 'IV', 'V', 'VI'][o.lore - 1]}`, p: this.players[o.controller], saga: true });
  }

  // Priority: after a spell is cast, each player in turn order may respond. A response goes on the
  // stack above it and gets its own round (so counter wars and "respond to the response" work), and
  // the round starts over after every response until everyone passes in succession.
  async priority(item) {
    if (item.sid == null) S.stamp(this, item, item.ability ? item.kind || 'ability' : 'spell');
    if (this.rules >= 15) return S.priority15(this, item);
    const n = this.players.length;
    // Split second (702.61): nobody can cast spells or activate abilities while it's on the stack
    if (!item.ability && item.o.fx.splitSecond) { this.log(`${this.cn(item.o)} has split second: no responses`, { kind: 'minor', rule: '702.61a' }); return; }
    for (let actions = 0; actions < 8 && !this.over; actions++) {
      let acted = false;
      for (const q of this.order((item.p.idx + 1) % n)) {
        if (item.countered || this.over) break;
        if (q.lost) continue;
        // (Kingdoms: the Wizard may Announce to exile the spell)
        const wiz = this.kingdoms ? K.aiWizard(this, q, item) : null;
        if (wiz) { await K.announce(this, q, wiz); acted = true; break; }
        const r = await (q.agent.respondAt ? q.agent.respondAt(this, q, item) : q.agent.respond(this, q, item));
        if (r?.announce) { await K.announce(this, q, { item }); acted = true; break; }
        if (r) acted = await this.doResponse(q, r, item);
        if (acted) break;
      }
      if (!acted) return;
    }
  }
  async doResponse(q, r, item) {
    if (r.kind === 'cast') return this.cast(q, r.card, { targets: r.targets, response: item, ...(this.rules >= 61 && r.avoid ? { avoid: r.avoid } : {}), ...(this.rules >= 70 && r.x != null ? { x: r.x } : {}) });
    if (r.kind === 'sac') return this.sacTo(q, r.outlet, r.victim, ` in response to ${item.o.card.name}`);
    if (r.kind === 'ping') return this.ping(q, r.source, r.targets);
    // (an ability that counters a spell, aimed at the spell it answers: item 97)
    if (r.kind === 'activate') { q.agent.spellHint = r.spell || item; try { return await this.activate(q, r.o, r.ab); } finally { q.agent.spellHint = null; } }
    if (r.kind === 'human') return q.agent.castWithChoices(this, q, r.card, { spellTarget: item, response: item });
    return false;
  }
  tname(t) {
    if (t?.obj) return this.cn(t.obj);
    if (t?.spell) return this.cn(t.spell.o);
    return t?.player != null ? this.pn(this.players[t.player]) : '';
  }

  // Walking Ballista: remove a +1/+1 counter for each ping (an instant-speed ability)
  async ping(p, o, targets) {
    if (o.zone !== 'battlefield' || !o.counters) return false;
    let n = 0;
    for (const t of targets) {
      if (!o.counters || this.over) break;
      o.counters--;
      if (t.obj && t.obj.zone === 'battlefield' && this.canTarget(p, t.obj)) this.damageObj(t.obj, 1, o);
      else if (t.player != null && !this.players[t.player].lost) this.damagePlayer(this.players[t.player], 1, o, false);
      else continue;
      n++;
    }
    if (!n) return false;
    const names = [...new Set(targets.slice(0, n).map(t => this.tname(t)))].join(', ');
    this.log(`${this.pn(p)} removes ${n} counter${n === 1 ? '' : 's'} from ${this.cn(o)} to ping ${names}`, { kind: 'damage', p: p.idx });
    await this.beat(0.6);
    await this.sba();
    return true;
  }

  // Activate a sacrifice outlet: the death triggers fire, then the outlet's own effect
  async sacTo(p, outlet, victim, why = '') {
    const so = outlet.fx.sacOutlet;
    // (rules 54, Vanguard: an avatar's outlet works from the command zone)
    if (!so || (outlet.zone !== 'battlefield' && !outlet.avatar54) || victim.zone !== 'battlefield' || (so.tap && outlet.tapped)) return false;
    // (rules 61, Sprint 6) "Pay 1 life, Sacrifice another creature" (Warren Soultrader): the life is part of the cost
    // (119.4, 602.2b); checked before anything is paid
    const life61 = this.rules >= 61 ? so.life61 || 0 : 0;
    if (life61 && !this.canPayCosts(p, outlet, { life: life61 })) return false;
    if (so.cost && life61 && !this.planPayment(p, parseCost(so.cost), 0)) return false;
    if (life61) await this.payCosts(p, outlet, { life: life61 });
    if (so.cost) {
      const plan = this.planPayment(p, parseCost(so.cost), 0);
      if (!plan) return false;
      this.commitPayment(p, plan);
    }
    if (so.tap) outlet.tapped = true;
    this.log(`${this.pn(p)} sacrifices ${this.cn(victim)} to ${this.cn(outlet)}${esc(why)}`, { kind: 'removal', p: p.idx });
    // (Phase 2D-1: the sacrificed creature as it was, for "if the sacrificed creature's toughness was 4 or greater")
    const prevTrail = this.trail, costTrail = [];
    this.trail = costTrail;
    try { this.move(victim, 'graveyard'); } finally { this.trail = prevTrail; }
    outlet.costMoves = costTrail;
    await this.beat(0.6);
    if (so.effects.length) await this.stackAbility(p, outlet, so.effects, so.text);
    await this.sba();
    return true;
  }

  // ---------- combos
  // The combos of this game's book a card is part of
  combosFor(card) { return this.comboBook.combosFor(card); }
  async goOff(p, combo) {
    const st = comboState(this, p, combo);
    if (this.over || !st.ready) return false;
    // (rules 23) going for a win while promising not to ("no-win" deal) breaks the deal
    if (this.rules >= 23) for (const d of this.deals) if (!d.broken && d.kind === 'noWin' && d.a === p.idx && d.until >= this.round) this.breakDeal(p, this.players[d.b]);
    // Pieces that have to tap are on the battlefield, untapped, without summoning sickness; the board has
    // what the combo needs (Commander Spellbook's prerequisites too)
    const blocked = comboBlocked(this, p, combo, st);
    if (blocked) { this.log(`${this.pn(p)} can't start ${esc(combo.label)} yet: ${esc(blocked)}`, { kind: 'minor', p: p.idx }); return false; }
    if (p.comboTried.turn !== this.turn) p.comboTried = { turn: this.turn, ids: new Set() };
    p.comboTried.ids.add(combo.id);
    this.log(`${this.pn(p)} goes for a combo: ${st.found.map(f => this.cn(f.o)).join(' + ')}`, { kind: 'combo', p: p.idx });
    this.emit('combo', { p, combo, stage: 'start' });
    await this.beat(1.2);

    const key = n => n?.toLowerCase();
    const imprintCard = combo.imprint && st.found.find(f => f.key === key(combo.imprint.card) && f.zone === 'hand');
    const toCast = st.found.filter(f => (f.zone === 'hand' || f.zone === 'command') && f !== imprintCard);
    const isLast = f => f.key === key(combo.last);
    const order = [
      ...toCast.filter(f => f.o.fx.type.permanent && !f.o.fx.type.aura && !isLast(f)),
      ...toCast.filter(f => f.o.fx.type.aura && !isLast(f)),
      ...toCast.filter(f => !f.o.fx.type.permanent && !isLast(f)),
      ...toCast.filter(isLast),
    ];
    for (const [i, f] of order.entries()) {
      const o = f.o;
      // Keep the colors the later pieces need when paying for this one
      // (rules 11: and the colors playing it out will need afterwards, such as Heliod's {W})
      const avoid = new Set([...order.slice(i + 1).flatMap(r => parseCost(r.o.card.manaCost).pips.flat()), ...(this.rules >= 11 ? parseCost(comboPlay(combo).cost || '').pips.flat() : [])]);
      const choice = { combo: true, avoid };
      if (combo.x?.[f.name] != null) choice.x = combo.x[f.name];
      if (o.fx.type.aura) choice.auraTarget = st.found.find(x => x !== f && x.o.zone === 'battlefield' && !x.o.fx.type.aura)?.o;
      if (imprintCard && f.key === key(combo.imprint.host)) choice.imprint = imprintCard.o;
      // (rules 11) Chain of Smog is aimed at its caster, who then copies it for the magecraft drain
      if (this.rules >= 11 && f.name === 'Chain of Smog') choice.targets = [{ player: p.idx }];
      const ok = await this.cast(p, o, choice);
      if (this.over && this.rules >= 11) return comboplay.playOut(this, p, combo, st);
      if (this.over) return true;
      if (!ok) return this.fizzle(p, combo, `${this.pn(p)} can't pay for ${this.cn(o)}`);
      if (choice.item?.countered) return this.fizzle(p, combo, `${this.cn(o)} was countered`);
      if (o.fx.type.permanent && o.zone !== 'battlefield') return this.fizzle(p, combo, `${this.cn(o)} didn't stay on the battlefield`);
    }
    // (rules 11) The combo is played out with the real cards (comboplay.js): each activation and trigger goes on the
    // stack with its own costs and its own chance to respond, so there's no made-up "starts the loop" item, no extra
    // mana paid for nothing, and no abstract result (the old shortcut stays for rules 10 and earlier, for replays)
    if (this.rules >= 11) {
      this.log(`${this.pn(p)} plays out ${esc(combo.label)} with the real cards`, { kind: 'combo', p: p.idx });
      return comboplay.playOut(this, p, combo, st);
    }
    if (combo.mana) {
      const plan = this.planPayment(p, { generic: combo.mana, pips: [], x: 0 });
      if (!plan) return this.fizzle(p, combo, `${this.pn(p)} doesn't have {${combo.mana}} left to start the loop`);
      this.commitPayment(p, plan);
    }

    // The loop starts with a trigger or activation on the stack: last chance for a Stifle-style answer (rule 701.6b)
    const starter = [...st.found].reverse().find(f => f.o.zone === 'battlefield')?.o;
    if (starter) {
      const item = { o: starter, p, x: 0, targets: [], effects: [], ability: true, loopStart: true, combo: true, label: 'starts the loop', countered: false };
      this.stack.push(item);
      this.log(`${this.cn(starter)} — the ability that starts the loop goes on the stack`, { kind: 'minor', rule: '405.1' });
      await this.priority(item);
      this.stack.splice(this.stack.indexOf(item), 1);
      if (this.over) return true;
      if (item.countered) return this.fizzle(p, combo, `the ability that starts the loop was countered`);
    }
    this.log(`The loop begins: ${esc(combo.note)}`, { kind: 'combo', p: p.idx });
    this.emit('combo', { p, combo, stage: 'loop' });
    await this.beat(1.2);
    if (!(await this.playLoop(p, combo, st))) { this.winNote = null; return true; }

    p.stats.combos++;
    this.comboLog.push({ p: p.idx, label: combo.label, landed: true });
    this.log(`Combo!${esc(combo.label)}: nobody can stop it, so the loop repeats as many times as ${this.pn(p)} likes`, { kind: 'combo', p: p.idx });
    this.emit('combo', { p, combo, stage: 'resolve' });
    await this.beat(1.6);
    await this.comboResult(p, combo, st);
    await this.sba();
    this.winNote = null;
    return true;
  }

  // The first few iterations are played one at a time; between them every opponent gets priority
  // and can break the loop with instant-speed removal (the controller may protect the piece).
  async playLoop(p, combo, st) {
    const pieces = () => st.found.filter(f => f.o.fx.type.permanent && f.zone !== 'imprinted').map(f => f.o);
    const steps = combo.result === 'win' ? 1 : 3;
    for (let i = 1; i <= steps; i++) {
      const gone = pieces().find(o => o.zone !== 'battlefield');
      if (gone) { this.fizzle(p, combo, `${this.cn(gone)} left the battlefield after ${i - 1} iteration${i === 2 ? '' : 's'}`); return false; }
      await this.loopStep(p, combo, st, i);
      await this.sba();
      if (this.over || p.lost) return false;
      if (combo.result === 'win') break;
      for (const q of this.order(p.idx)) {
        if (q === p || q.lost) continue;
        const r = await q.agent.respondToLoop(this, q, p, pieces().filter(o => o.zone === 'battlefield'), combo);
        if (!r) continue;
        await this.cast(q, r.card, { targets: r.targets });
        if (this.over) return false;
        const broken = pieces().find(o => o.zone !== 'battlefield');
        if (broken) { this.fizzle(p, combo, `${this.pn(q)} broke the loop by removing ${this.cn(broken)}`); return false; }
      }
    }
    return true;
  }

  async loopStep(p, combo, st, i) {
    const opps = this.opponents(p);
    const onBf = st.found.filter(f => f.o.zone === 'battlefield').map(f => f.o);
    const src = [...onBf].reverse().find(o => o.fx.type.creature) || onBf[0] || st.found[0].o;
    const tag = `Loop ${i}:`;
    switch (combo.result) {
      case 'damage': {
        const q = opps[(i - 1) % opps.length];
        this.damagePlayer(q, 1, src, false);
        this.log(`${tag} ${this.cn(src)} deals 1 damage to ${this.pn(q)}`, { kind: 'damage' });
        break;
      }
      case 'drain':
        for (const q of opps) { q.life -= 1; q.grudge[p.idx] += 1; this.emit('life', { p: q.idx, d: -1 }); }
        p.life += opps.length; this.emit('life', { p: p.idx, d: opps.length });
        this.log(`${tag} each opponent loses 1 life and ${this.pn(p)} gains ${opps.length}`, { kind: 'damage' });
        break;
      case 'attack': {
        const model = [...st.found].reverse().find(f => f.o.zone === 'battlefield' && f.o.fx.type.creature && !f.o.fx.type.legendary)?.o || src;
        this.createCopy(p, model);
        this.log(`${tag} ${this.pn(p)} creates a hasty token copy of ${this.cn(model)}`, { kind: 'minor' });
        break;
      }
      case 'mill': {
        const q = combo.millOne ? opps.sort((a, b) => this.threatOf(p, b) - this.threatOf(p, a))[0] : opps[(i - 1) % opps.length];
        const n = Math.min(q.library.length, combo.millOne ? 2 : 5);
        for (const o of q.library.splice(q.library.length - n, n)) { o.zone = 'graveyard'; q.graveyard.push(o); }
        this.log(`${tag} ${this.pn(q)} mills ${n} cards`, { kind: 'minor' });
        break;
      }
      case 'mana':
        p.pool.push({ colors: ['C'] });
        this.log(`${tag} ${this.pn(p)} nets one more mana`, { kind: 'minor' });
        break;
      case 'win': {
        const n = p.library.length;
        for (const o of p.library.splice(0)) { o.zone = 'exile'; p.exile.push(o); }
        this.log(`${this.pn(p)} exiles their library (${n} cards); with no cards left, the win condition is met`, { kind: 'combo' });
        break;
      }
      default: break;
    }
    await this.beat(0.9);
  }

  fizzle(p, combo, why) {
    this.comboLog.push({ p: p.idx, label: combo.label, landed: false });
    this.log(`The combo fizzles: ${why}`, { kind: 'combo', p: p.idx });
    this.emit('combo', { p, combo, stage: 'fizzle' });
    return true;
  }

  async comboResult(p, combo, st) {
    // (Kingdoms, rules 5: damage, drain and attack combos spare known allies, item 115)
    const opps = this.opponents(p).filter(q => !(['damage', 'drain', 'attack'].includes(combo.result) && K.comboSpares(this, p, q)));
    const onBf = st.found.filter(f => f.o.zone === 'battlefield').map(f => f.o);
    const src = [...onBf].reverse().find(o => o.fx.type.creature) || onBf[0] || st.found[0].o;
    this.winNote = `${combo.label} (${RESULT_TEXT[combo.result]})`;
    switch (combo.result) {
      case 'win':
        for (const q of opps) this.lose(q, `${p.name} won with ${combo.label}`, '104.2b');
        break;
      case 'attack': {
        const model = [...st.found].reverse().find(f => f.o.zone === 'battlefield' && f.o.fx.type.creature && !f.o.fx.type.legendary)?.o || src;
        for (let k = 0; k < 2; k++) this.createCopy(p, model);
        this.log(`${this.pn(p)} makes an endless stream of hasty ${this.cn(model)} copies and attacks everyone`, { kind: 'combat', rule: '508.1' });
        await this.beat(1.2);
        for (const q of opps) this.damagePlayer(q, Math.max(1, q.life), src, false);
        this.log(`Each opponent takes lethal combat damage`, { kind: 'damage', rule: '510.2' });
        break;
      }
      case 'damage':
        for (const q of opps) this.damagePlayer(q, Math.max(1, q.life), src, false);
        this.log(`${this.cn(src)} deals damage to each opponent until they're dead`, { kind: 'damage', rule: '120.3a' });
        break;
      case 'drain':
        for (const q of opps) { const n = Math.max(1, q.life); q.life -= n; p.life += n; q.grudge[p.idx] += n; this.emit('life', { p: q.idx, d: -n }); }
        this.log(`Each opponent loses life over and over; ${this.pn(p)} gains it all`, { kind: 'damage', rule: '119.3' });
        break;
      case 'mill': {
        const targets = combo.millOne ? [opps.sort((a, b) => this.threatOf(p, b) - this.threatOf(p, a))[0]] : opps;
        for (const q of targets) {
          const n = q.library.length;
          for (const o of q.library.splice(0)) { o.zone = 'graveyard'; q.graveyard.push(o); }
          this.log(`${this.pn(q)} mills their entire library (${n} cards) and will lose on their next draw`, { kind: 'removal', rule: '704.5b' });
        }
        this.winNote = null;
        break;
      }
      case 'mana': {
        p.infiniteMana = this.turn;
        this.log(`${this.pn(p)} has unbounded mana for the rest of the turn`, { kind: 'combo' });
        // The usual ways to turn unbounded mana into a win, played out for real: the finisher is cast
        // (on the stack, so it can be countered) or activated, and a tutor in hand can find it first
        this.winNote = null;
        const won = await this.manaFinish(p, combo);
        if (won) this.winNote = `${combo.label} (infinite mana, then ${won})`;
        break;
      }
      default: break;
    }
  }
  // Is there anything to do with unbounded mana? (the AI holds an infinite-mana combo until there is)
  manaOutlet(p) {
    const has = (name, zones) => zones.some(z => p[z].some(o => o.card.name === name));
    if (has('Walking Ballista', ['hand', 'command', 'battlefield'])) return true;
    const finds = (card, e) => e.k === 'tutor' && !e.bf && !e.top && !e.gy && (!e.types?.length || e.types.some(t => card.fx.type[t]));
    const wb = p.library.find(o => o.card.name === 'Walking Ballista');
    if (wb && (p.hand.some(o => !o.fx.type.land && [...o.fx.spell, ...o.fx.etb].some(e => finds(wb, e))) || p.battlefield.some(o => this.abilitiesOf(o).some(ab => (ab.effects || []).some(e => finds(wb, e)))))) return true;
    if (p.battlefield.some(o => o.card.name === 'Thrasios, Triton Hero') && has("Thassa's Oracle", ['hand', 'library'])) return true;
    // (or a hand of expensive or X spells worth casting all at once)
    return p.hand.filter(o => !o.fx.type.land && ((o.card.cmc || 0) >= 6 || /\{X\}/.test(o.card.manaCost || ''))).length >= 2;
  }
  // Unbounded mana into a win: Walking Ballista (cast for a huge X, or pumped with its {4} ability if it's
  // already out, then it pings everyone), or Thrasios drawing the library into Thassa's Oracle. A tutor in
  // hand finds the missing piece first. Every step uses the stack, so opponents can still answer.
  async manaFinish(p, combo) {
    const find = (name, zones = ['hand', 'command', 'battlefield']) => zones.flatMap(z => p[z]).find(o => o.card.name === name);
    const opps = () => this.opponents(p);
    const lethal = () => opps().reduce((s, q) => s + Math.max(1, q.life), 0);
    // A tutor in hand that can find a finisher in the library (Gamble, Enlightened Tutor, Demonic Tutor…)
    const fetch = async name => {
      const card = p.library.find(o => o.card.name === name);
      if (!card) return null;
      // (a tutor that puts it into the hand: one onto the battlefield would bring Ballista in with no counters)
      const finds = e => e.k === 'tutor' && !e.bf && !e.top && !e.gy && (!e.types?.length || e.types.some(t => card.fx.type[t]));
      const tutor = p.hand.find(o => !o.fx.type.land && this.canCast(p, o) && [...o.fx.spell, ...o.fx.etb].some(finds));
      // …or an activated one on the battlefield (Survival of the Fittest)
      const engineCard = !tutor && p.battlefield.find(o => this.abilitiesOf(o).some(ab => (ab.effects || []).some(finds) && this.canActivate(p, o, ab)));
      if (!tutor && !engineCard) return null;
      p.tutorWant = name;
      try {
        if (tutor) { this.log(`${this.pn(p)} casts ${this.cn(tutor)} to find ${this.cn(card)}`, { kind: 'combo' }); await this.cast(p, tutor); }
        else { const ab = this.abilitiesOf(engineCard).find(a => (a.effects || []).some(finds) && this.canActivate(p, engineCard, a)); this.log(`${this.pn(p)} uses ${this.cn(engineCard)} to find ${this.cn(card)}`, { kind: 'combo' }); await this.activate(p, engineCard, ab); }
      } finally { p.tutorWant = null; }
      return find(name);
    };
    // Walking Ballista
    let wb = find('Walking Ballista') || (await fetch('Walking Ballista'));
    if (wb && !this.over) {
      const need = lethal();
      if (wb.zone !== 'battlefield') {
        const choice = { combo: true, x: need };
        const ok = await this.cast(p, wb, choice);
        if (this.over) return 'Walking Ballista';
        if (!ok || choice.item?.countered || wb.zone !== 'battlefield') { this.log(`The finisher didn't land: ${this.cn(wb)} ${choice.item?.countered ? 'was countered' : "didn't stay on the battlefield"}`, { kind: 'combo' }); return null; }
      } else if (this.rules >= 11) {
        // (rules 11: the {4} counter ability is really activated, each time on the stack, paid from the mana)
        const ab = this.abilitiesOf(wb).find(a => (a.effects || []).some(e => e.k === 'counters'));
        let n = 0;
        while (ab && n < Math.min(need, 400) && wb.zone === 'battlefield' && !this.over && (await this.activate(p, wb, ab))) n++;
        this.log(`${this.pn(p)} activated ${this.cn(wb)}'s counter ability ${n} times (${wb.counters} counters)`, { kind: 'combo' });
      } else {
        // (the {4} counter ability, over and over with unbounded mana)
        wb.counters += need;
        this.log(`${this.pn(p)} activates ${this.cn(wb)}'s counter ability ${need} times with the unbounded mana (${wb.counters} counters)`, { kind: 'combo' });
      }
      await this.sba();
      const targets = opps().flatMap(q => Array(Math.max(1, q.life)).fill({ player: q.idx }));
      if (wb.zone === 'battlefield' && targets.length) await this.ping(p, wb, targets.slice(0, wb.counters));
      await this.sba();
      return 'Walking Ballista';
    }
    // Thrasios draws the whole library, then Thassa's Oracle is cast with no cards left
    const thrasios = p.battlefield.find(o => o.card.name === 'Thrasios, Triton Hero');
    const oracleAnywhere = find("Thassa's Oracle", ['hand', 'library']);
    if (thrasios && oracleAnywhere && this.rules >= 11) {
      // (rules 11: Thrasios's ability is really activated, card by card, until the library is empty or it stops)
      const ab = this.abilitiesOf(thrasios).find(a => a.cost && !a.tap);
      let n = 0;
      while (ab && p.library.length && n < 400 && !this.over && thrasios.zone === 'battlefield') {
        const before = p.library.length;
        if (!(await this.activate(p, thrasios, ab)) || p.library.length >= before) break;
        n++;
      }
      this.log(`${this.cn(thrasios)} was activated ${n} times; ${p.library.length} card${p.library.length === 1 ? '' : 's'} left in the library`, { kind: 'combo' });
      const oracle = p.hand.find(o => o.card.name === "Thassa's Oracle");
      if (oracle && !p.library.length) { await this.cast(p, oracle, { combo: true }); await this.sba(); }
      return this.over ? "Thassa's Oracle" : null;
    }
    if (thrasios && oracleAnywhere) {
      const n = p.library.length;
      for (const o of p.library.splice(0)) { o.zone = 'hand'; p.hand.push(o); }
      this.log(`${this.cn(thrasios)} digs through the whole library (${n} cards) with the unbounded mana`, { kind: 'combo' });
      const oracle = p.hand.find(o => o.card.name === "Thassa's Oracle");
      const choice = { combo: true };
      await this.cast(p, oracle, choice);
      await this.sba();
      return this.over ? "Thassa's Oracle" : null;
    }
    return null;
  }
  threatOf(p, q) { return p.agent.threat(this, p, q); }

  createCopy(p, model, haste = true) {
    const card = { ...model.card, isToken: true };
    const o = this.mk(card, p, { token: true });
    o.zone = 'battlefield'; o.sick = !haste; o.tempKw = haste ? new Set(['haste']) : null;
    p.battlefield.push(o);
    // (rules 73) a copy of a planeswalker has its starting loyalty, a copy that enters with counters gets them (707.5, 306.5b)
    if (this.rules >= 73) P73.copied73(this, o);
    this.entered(o);
    return o;
  }

  // An ability that exiles "target <type> card from a graveyard" needs such a card (rules 6)
  gyTargetOk(ab) {
    const need = (ab.effects || []).map((/** @type {any} */ e) => (e.k === 'gyExile' ? e.types : e.k === 'remove' && e.gyCard ? ['land'] : null)).filter(Boolean);
    return need.every((/** @type {string[]} */ types) => this.alive().some(q => q.graveyard.some((/** @type {any} */ c) => types.some(t => c.fx.type[t]))));
  }
  // Puresteel Paladin: equip {0} (with metalcraft)
  // (rules 61, Sprint 6, 702.6c-d) an Equipment with more than one equip line (Blackblade Reforged: "Equip legendary
  // creature {3}" and "Equip {7}", fx.equipLegend61 / fx.equipAny61): the cheapest line the target allows (the legendary
  // line only for a legendary creature; with no target named, for any legendary creature you control). Puresteel
  // Paladin's Equip {0} (an equip ability of its own, any creature) and Bruenor's free first equip make it {0}; Zirda's
  // reduction applies to each line.
  /** @param {any} p @param {any} eq @param {any} [target] */
  equipCost(p, eq, target = null) {
    const free = p.battlefield.some(s => s.fx.freeEquip != null && p.battlefield.filter(x => x.fx.type.artifact).length >= s.fx.freeEquip) || C50.freeEquip50(this, p) || (this.rules >= 72 && P72.freeEquip72(this, p));
    if (!free && this.rules >= 61 && eq.fx.equipAny61) {
      const legend = target ? !!target.fx.type.legendary : p.battlefield.some(x => x !== eq && x.fx.type.creature && x.fx.type.legendary);
      const lines = [...(legend && eq.fx.equipLegend61 ? [eq.fx.equipLegend61] : []), eq.fx.equipAny61].map(c => this.reducedEquip(p, eq, parseCost(c)));
      return lines.sort((a, b) => (a.generic + a.pips.length) - (b.generic + b.pips.length))[0];
    }
    if (this.rules >= 69 && !free) return P69.equip69(this, p, eq, target, this.reducedEquip(p, eq, parseCost(eq.fx.equip)));
    return free ? parseCost('{0}') : this.reducedEquip(p, eq, parseCost(eq.fx.equip));
  }
  async equip(p, eq, target) {
    if (this.locked49(eq)) return false;
    // (rules 51) equip is an activated ability of an artifact: Grand Abolisher, Disruptor Flute
    if (C51.abilityBan51(this, p, eq, null)) return false;
    const plan = this.planPayment(p, this.equipCost(p, eq, this.rules >= 61 && eq.fx.equipAny61 ? target : null), 0);
    if (!plan) return false;
    // (rules 50) Bruenor Battlehammer: the first equip ability each turn
    if (C50.freeEquip50(this, p) && target !== eq) p.freeEquip50 = this.turn;
    else if (this.rules >= 72 && target !== eq && P72.freeEquip72(this, p)) p.eqFree72 = this.turn;
    if (target === eq || (eq.fx.reconfigure && this.rules < 5)) return false;
    // (rules 16) Equip is an activated ability that targets a creature you control (702.6a): the target must be legal
    // (protection from the equipment, shroud), the cost is paid, and the ability uses the stack; it attaches on
    // resolution if the creature is still a legal target (resolve.js 'equipAttach')
    if (this.rules >= 16) {
      if (!target || target.zone !== 'battlefield' || target.controller !== p.idx || !target.fx.type.creature || !this.canTarget(p, target, eq) || !C51.equipOk51(this, eq, target)) return false;
      this.commitPayment(p, plan);
      await this.stackAbility(p, eq, [{ k: 'equipAttach' }], eq.fx.reconfigure ? 'reconfigure' : 'equip', 'ability', null, 0, [{ obj: target }]);
      return eq.attachedTo === target;
    }
    this.commitPayment(p, plan);
    this.attachEquipment(p, eq, target);
    await this.beat(0.7);
    return true;
  }
  // Attaching an Equipment (equip on resolution; reconfigure makes an equipment creature stop being a creature)
  attachEquipment(p, eq, target) {
    eq.attachedTo = target;
    // Reconfigure (702.151): an equipment creature stops being a creature while it's attached
    if (eq.fx.reconfigure && eq.fx.type.creature && this.rules >= 5) {
      eq.reconfigured = true;
      eq.fx = { ...eq.card.fx, type: { ...eq.card.fx.type, creature: false } };
      Object.assign(eq, { attacking: null, blocking: null, blockedBy: [], blocked: false });
      // (equipment on it falls off, now that it isn't a creature: 704.5n)
      for (const x of this.players[eq.controller].battlefield) if (x.attachedTo === eq && x.fx.type.equipment) x.attachedTo = null;
    }
    this.log(`${this.pn(p)} ${eq.reconfigured ? 'reconfigures' : 'equips'} ${this.cn(eq)} ${eq.reconfigured ? 'onto' : 'to'} ${this.cn(target)}`, { kind: 'minor' });
  }

  // (Phase 2D-7, rules 25) The Immortal Sun: no player may activate planeswalkers' loyalty abilities
  loyaltyLocked() { return this.rules >= 25 && this.alive().some(q => q.battlefield.some(s => s.fx.noLoyalty25)); }
  async activatePW(p, pw, ab) {
    if (this.loyaltyLocked()) { this.log(`${this.cn(pw)}'s loyalty abilities can't be activated`, { kind: 'minor' }); return false; }
    if (this.detained42(pw)) { this.log(`${this.cn(pw)} is detained: its loyalty abilities can't be activated`, { kind: 'minor', rule: '701.35a' }); return false; }
    if (this.locked49(pw)) { this.log(`${this.cn(pw)}'s activated abilities can't be activated this turn`, { kind: 'minor', rule: '602.5' }); return false; }
    // (rules 51) Disruptor Flute naming the planeswalker
    if (C51.abilityBan51(this, p, pw, ab)) { this.log(`${this.cn(pw)}'s loyalty abilities can't be activated`, { kind: 'minor', rule: '602.5' }); return false; }
    // (rules 68) "−X: …": X is chosen as it is activated
    let x68 = 0;
    if (ab.x68) { const most = pw.loyalty; x68 = p.agent.pick67Async ? await p.agent.pick67Async(this, p, pw, 'Choose X', Array.from({ length: most + 1 }, (_, i) => String(i))) : Math.max(0, most - 1) || most; pw.loyalty -= x68; if (this.rules >= 68) this.fire('loyalty68', { o: pw, p: p.idx }); }
    // (rules 30) a + loyalty cost puts counters: Vorinclex doubles them, Doubling Season doesn't (it's not an effect)
    pw.loyalty += this.rules >= 30 && ab.cost > 0 ? this.moreCounters(pw, ab.cost, 'loyalty', 'cost', p.idx) : ab.cost;
    if (this.rules >= 73) pw.loyalty += P73.loyal73(this, p);
    pw.usedPW = true;
    // (rules 69) Oath of Teferi, The Chain Veil: more than one loyalty ability a turn
    if (this.rules >= 69) { pw.pwN69 = pw.pwN69?.turn === this.turn ? { turn: this.turn, n: pw.pwN69.n + 1 } : { turn: this.turn, n: 1 }; if (pw.pwN69.n < P69.loyalN69(this, p) + (pw.veil69?.turn === this.turn ? pw.veil69.n : 0)) pw.usedPW = false; }
    this.log(`${this.pn(p)} activates ${this.cn(pw)} [${ab.cost > 0 ? '+' : ''}${ab.cost}]`, { kind: 'cast', p: p.idx });
    await this.beat(0.6);
    if (this.rules >= 68 && !ab.x68) this.fire('loyalty68', { o: pw, p: p.idx });
    if (ab.x68) { this.xNow = x68; try { await this.stackAbility(p, pw, ab.effects, ab.text, 'ability', null, x68); } finally { this.xNow = null; } }
    else await this.stackAbility(p, pw, ab.effects, ab.text);
    await this.sba();
  }

  // The non-mana parts of a cost, and what could pay each (602.2b: costs are paid in full or not at all)
  costPools(p, o, c, spell = null) {
    const t = c.discard?.types || [];
    return {
      discard: p.hand.filter(x => x !== o && x !== spell && (!t.length || t.some(k => x.fx.type[k])) && (c.discard?.mv == null || (x.card.cmc || 0) === c.discard.mv)),
      sac: c.sac ? p.battlefield.filter(x => (x !== o || !c.sac.other) && this.spellIs(x, c.sac.what) && !(this.rules >= 73 && P73.keep73(this, x))) : [],
      untapOthers: c.untapOthers ? p.battlefield.filter(x => x !== o && x.tapped && this.isA(x, c.untapOthers.what)) : [],
      exileOwn: c.exileOwn ? p.battlefield.filter(x => x !== o && this.isA(x, c.exileOwn.what)) : [],
      removeAny: c.removeAny ? p.battlefield.filter(x => (!c.removeT68 || (x !== o && c.removeT68.some((/** @type {string} */ t) => x.fx.type[t]))) && x.counters > 0 || (x.named && Object.values(x.named).some(v => v > 0))) : [],
      exileGy: p.graveyard.filter(x => x !== o && (this.rules < 67 || !c.exileGyT67 || c.exileGyT67.some((/** @type {string} */ k) => x.fx.type[k]))),
      // Tapping other permanents as a cost isn't limited by summoning sickness (302.6 is only about {T})
      tapOthers: c.tapOthers ? p.battlefield.filter(x => x !== o && !x.tapped && this.isA(x, c.tapOthers.what)) : [],
      bounce: c.bounce ? p.battlefield.filter(x => this.isA(x, c.bounce.what)) : [],
    };
  }
  canPayCosts(p, o, c, spell = null) {
    if (this.rules >= 72 && P72.noPay72(this, p, o, c)) return false;
    // (FORGE-STUDY F4: the cost parts are a table in costs.js, asked in the same order as before)
    return !costProblems(this, p, o, c, spell, true).length;
  }
  // (FORGE-STUDY F4) Why p can't activate this ability of o now: plain reasons for a person (empty when they can)
  whyCantActivate(p, o, ab) {
    if (this.canActivate(p, o, ab)) return [];
    const out = [];
    if (ab.tap && o.tapped) out.push('it is tapped');
    else if (ab.tap && !this.canTapNow(p, o)) out.push('it has summoning sickness');
    if ((ab.sorcery || ab.sorcery49) && !(this.active === p.idx && (this.phase === 'main1' || this.phase === 'main2') && !this.stack.length)) out.push('only as a sorcery (your main phase, empty stack)');
    if (ab.myTurn49 && this.active !== p.idx) out.push('only during your turn');
    if (this.abilityLocked(p, o)) out.push("its abilities can't be activated now");
    const prev = this.payingFor; this.payingFor = { o, ability: true };
    try {
      out.push(...costProblems(this, p, o, ab.costs || { life: ab.life || 0, discard: ab.discard ? { n: ab.discard, types: [] } : null }).map(w => `can't ${w}`));
      if (!this.planPayment(p, this.abilityCost(p, o, ab), 0, ab.tap ? o : null)) out.push(`not enough mana for ${ab.cost || 'its cost'}`);
    } finally { this.payingFor = prev; }
    return out.length ? out : ['a restriction on the ability (once each turn, a condition or another card)'];
  }
  // Whether p could activate this ability of o right now (tap symbol, mana and every other cost)
  canActivate(p, o, ab) {
    const prev = this.payingFor;
    this.payingFor = { o, ability: true };
    try { return this.canActivateRaw(p, o, ab); } finally { this.payingFor = prev; }
  }
  canActivateRaw(p, o, ab) {
    // (abilities read for a later rules version don't exist in older games)
    if (ab.minRules && this.rules < ab.minRules) return false;
    if (this.rules >= 75 && o.held75 && P75.held75(this, o)) return false;
    if (this.rules >= 75 && P75.mum75(this, p) && !(ab.effects || []).every((/** @type {any} */ e) => e.k === 'addMana' || e.k === 'addManaN')) return false;
    if (this.rules >= 70 && !P70.mayUse70(p, o, ab)) return false;
    if (ab.loy72 != null && !P72.loyOk72(this, o, ab)) return false;
    // (rules 67) "activate no more than twice each turn", "activate only once"
    if (ab.max67 && o.used67?.turn === this.turn && (o.used67.n[ab.text] || 0) >= ab.max67) return false;
    if (ab.ever67 && o.ever67?.includes(ab.text)) return false;
    // (Phase 2E-2, rules 26) "Activate only once each turn" (602.5b): Beledros Witherbloom, Quirion Ranger, Chainer
    if (((this.rules >= 26 && /activate (?:this ability )?only once each turn/.test(ab.text || '')) || (this.rules >= 49 && ab.once49)) && o.onceUsed26?.turn === this.turn && o.onceUsed26.keys.includes(ab.text)) return false;
    // (rules 35, 702.142a) boast: only if it attacked this turn, and once each turn
    if (this.rules >= 35 && ab.boast35 && (o.attackedTurn35 !== this.turn || (o.onceUsed26?.turn === this.turn && o.onceUsed26.keys.filter((/** @type {string} */ k) => k === ab.text).length >= P68.boasts68(this, p)))) return false;
    // (rules 37) exhaust and power-up: activate only once (a new object, after a zone change, may again: 400.7)
    if (this.rules >= 37 && (ab.exhaust37 || ab.powerUp37) && o.usedOnce37?.includes(ab.text)) return false;
    // (rules 37) fortify and transfigure: only as a sorcery
    if ((ab.minRules || 0) >= 37 && ab.sorcery && !(this.active === p.idx && (this.phase === 'main1' || this.phase === 'main2') && !this.stack.length)) return false;
    // (rules 49: 602.5 and 602.5d, 307.1) "Activate only as a sorcery", "only during your turn" and "only if …" on every
    // activated ability
    if (this.rules >= 49) {
      if ((ab.sorcery || ab.sorcery49) && !(this.active === p.idx && (this.phase === 'main1' || this.phase === 'main2') && !this.stack.length)) return false;
      if (ab.myTurn49 && this.active !== p.idx) return false;
      if (ab.only49 && !this.evalCond(p, o, ab.only49, {})) return false;
    }
    if (ab.tap && (o.tapped || !this.canTapNow(p, o))) return false;
    // (rules 6) Deathrite Shaman: the card it exiles from a graveyard is a target, so one must be there (602.2b)
    if (this.rules >= 6 && !this.gyTargetOk(ab)) return false;
    if (ab.gate && !this.gateOk(o, ab.gate)) return false;
    if (ab.pay68 && !P67.canOps68(this, p, o, ab.pay68)) return false;
    if (ab.levelTo && (o.level || 1) !== ab.levelTo - 1) return false;
    if (this.abilityLocked(p, o)) return false;
    // (rules 51) Grand Abolisher, Disruptor Flute
    if (C51.abilityBan51(this, p, o, ab)) return false;
    if (!this.canPayCosts(p, o, ab.costs || { life: ab.life || 0, discard: ab.discard ? { n: ab.discard, types: [] } : null })) return false;
    // (creatures tapped for a "tap an untapped creature" cost can't also pay mana)
    return !!this.planPayment(p, this.abilityCost(p, o, ab), 0, ab.tap ? o : null, null, ab.wb69 ? P69.bend69(p, o) : []);
  }
  // Training Grounds, Biomancer's Familiar: activated abilities cost less (never below one mana)
  // Zirda, the Dawnwaker: every ability you activate that isn't a mana ability. Power Artifact: the
  // enchanted artifact's abilities.
  abilityCost(p, o, ab) {
    const c = parseCost(ab.cost);
    // (rules 37, 702.193a, b) power-up: reduced by the permanent's mana cost if it entered this turn (colored symbols
    // reduce the same color, any left over reduce generic)
    if (this.rules >= 37 && ab.powerUp37 && o.zone === 'battlefield' && o.enteredTurn === this.turn) {
      const mc = parseCost(o.card.manaCost || '');
      let spare = mc.generic;
      for (const pip of mc.pips) { const k = c.pips.findIndex((/** @type {string[]} */ x) => x.length === pip.length && x.every(y => pip.includes(y))); if (k >= 0) c.pips.splice(k, 1); else spare++; }
      c.generic = Math.max(0, c.generic - spare);
    }
    if (ab.chosen68 && o.chosenColor) { for (let k = c.generic; k > 0; k--) c.pips.push([o.chosenColor]); c.generic = 0; }
    if (ab.any68) { c.generic += c.pips.length; c.pips = []; }
    if (this.rules >= 68 && P68.krrik68(this, p)) c.pips = c.pips.map((/** @type {string[]} */ y) => (y.length === 1 && y[0] === 'B' ? parseCost('{B/P}').pips[0] : y));
    if (this.rules >= 67 && !ab.effects?.some((/** @type {any} */ e) => e.k === 'addMana')) { const a67 = P67.abMod67(this, p, o, ab), b0 = c.generic + c.pips.length; if (a67.d) { c.generic = Math.max(0, c.generic - a67.d); if (a67.min1 && b0 > 0 && c.generic + c.pips.length < 1) c.generic = 1; } }
    if (this.rules >= 72) P72.abMod72(this, p, o, ab, c);
    if (this.rules >= 74 && !ab.effects?.some((/** @type {any} */ e) => e.k === 'addMana')) c.generic += P74.abMore74(this, p);
    if (ab.less67) c.generic = Math.max(0, c.generic - P67.abLess67(this, p, o, ab.less67));
    const before = c.generic + c.pips.length;
    // (rules 63, rules-judge S8 M1, 605.1a) "X mana" lines and the abilities read as mana abilities are mana abilities too
    // (Zirda, the Dawnwaker doesn't reduce Cabal Stronghold's counting line)
    const manaAbility = (ab.effects || []).some(e => e.k === 'addMana') || (this.rules >= 63 && (!!ab.byHand63 || !!ab.mana61 || ((ab.effects || []).length > 0 && ab.effects.every((/** @type {any} */ e) => e.k === 'addMana' || e.k === 'addManaN') && !o.fx.type.planeswalker)));
    for (const s of p.battlefield) {
      const r = s.fx.abilityReduce;
      if (r && (!r.nonMana || !manaAbility) && (r.what === 'any' || this.spellIs(o, r.what))) c.generic = Math.max(0, c.generic - r.n);
    }
    for (const a of this.attachments(o)) if (a.fx.attachReduce && !manaAbility) c.generic = Math.max(0, c.generic - a.fx.attachReduce);
    // (rules 51) Agatha's Soul Cauldron: mana of any color pays your creatures' abilities
    C51.abilityCost51(this, p, o, c);
    if (before > 0 && c.generic + c.pips.length < 1) c.generic = 1;
    return c;
  }
  // (equip is an activated ability too: Zirda makes it cheaper)
  reducedEquip(p, eq, c) {
    const before = c.generic + c.pips.length;
    for (const s of p.battlefield) if (s.fx.abilityReduce?.what === 'any') c.generic = Math.max(0, c.generic - s.fx.abilityReduce.n);
    if (before > 0 && c.generic + c.pips.length < 1) c.generic = 1;
    return c;
  }
  // Linvala, Collector Ouphe, Karn: some activated abilities can't be activated
  // (rules 49, 602.5) Koma: this object's activated abilities can't be activated this turn (mana, loyalty, equip, crew
  // and saddle abilities too)
  locked49(o) { return this.rules >= 49 && o.lockTurn49 === this.turn; }
  abilityLocked(p, o) {
    if (this.detained42(o)) return true;
    if (this.locked49(o)) return true;
    if (this.rules >= 67 && P67.locked67(this, o)) return true;
    if (this.rules >= 77 && P77.locked77(this, o)) return true;
    for (const q of this.alive()) for (const s of q.battlefield) {
      const l = s.fx.abilityLock;
      if (!l || (l.opp && q.idx === p.idx)) continue;
      const kinds = { creatures: o.fx.type.creature, artifacts: o.fx.type.artifact, 'artifacts and creatures': o.fx.type.artifact || o.fx.type.creature, 'nonland permanents': !o.fx.type.land, 'artifacts, creatures, and enchantments': o.fx.type.artifact || o.fx.type.creature || o.fx.type.enchantment };
      if (kinds[l.what]) return true;
    }
    return false;
  }
  // Pay the non-mana costs; choices go to the player (a human seat is asked, the AI gives up its least useful)
  async payCosts(p, o, c, spell = null) {
    if (!c) return;
    c = C66.costNow66(p, c);
    const pool = this.costPools(p, o, c, spell);
    const worst = (cards, n, text) => (p.agent.chooseCostAsync ? p.agent.chooseCostAsync(this, p, cards, n, text)
      : Promise.resolve([...cards].sort((a, b) => keep(a) - keep(b)).slice(0, n)));
    const keep = x => p.agent.value(this, x) * (x.token ? 0.5 : 1) + p.agent.pieceWorth(this, p, x) + (x.isCommander ? 8 : 0);
    const why = ` to pay for ${this.cn(spell || o)}`;
    if (c.life) { p.life -= c.life; this.emit('life', { p: p.idx, d: -c.life }); P73.paid73(this, p, c.life); this.log(`${this.pn(p)} pays ${c.life} life${why}`, { kind: 'minor' }); }
    if (c.tapOthers) {
      // (station taps the strongest creature: its power becomes charge counters)
      const ts = c.stationTap ? [...pool.tapOthers].filter(x => x.fx.type.creature).sort((a, b) => this.power(b) - this.power(a)).slice(0, 1)
        : await worst(pool.tapOthers, c.tapOthers.n, `Tap ${c.tapOthers.n} untapped ${c.tapOthers.what}${c.tapOthers.n > 1 ? 's' : ''}${why}`);
      p.lastTapPower = ts.reduce((s, x) => s + Math.max(0, this.power(x)), 0);
      for (const x of ts) x.tapped = true;
      this.log(`${this.pn(p)} taps ${ts.map(x => this.cn(x)).join(', ')}${why}`, { kind: 'minor' });
    }
    if (c.discardHand) this.discard(p, p.hand.filter(x => x !== spell), why);
    if (c.discard) {
      const n = c.discard.n;
      let cards;
      if (pool.discard.length <= n) cards = pool.discard.slice(0, n);
      else if (c.discard.types.length) cards = await worst(pool.discard, n, `Discard ${n} ${c.discard.types.join(' or ')} card${n > 1 ? 's' : ''}${why}`);
      else cards = ((await p.agent.chooseDiscard(this, p, n)) || []).filter(x => pool.discard.includes(x));
      if (cards.length < n) cards = [...cards, ...pool.discard.filter(x => !cards.includes(x))].slice(0, n);
      this.discard(p, cards, why);
    }
    if (c.exileGy) {
      const xs = [...pool.exileGy].sort((a, b) => p.agent.value(this, a) - p.agent.value(this, b)).slice(0, c.exileGy);
      for (const x of xs) this.move(x, 'exile');
      this.log(`${this.pn(p)} exiles ${xs.length} card${xs.length === 1 ? '' : 's'} from their graveyard${why}`, { kind: 'minor' });
    }
    if (c.removeCounters) o.counters -= c.removeCounters;
    // (named counters, or +1/+1-style ones where the engine keeps that kind as plain counters)
    if (c.removeNamed) { const k = c.removeNamed.kind; if (this.rules >= 77 && P77.canCtr77(this, o, c.removeNamed)) P77.payCtr77(o, c.removeNamed); else if ((o.named?.[k] || 0) >= c.removeNamed.n) o.named[k] -= c.removeNamed.n; else o.counters -= c.removeNamed.n; }
    if (c.bounce) { const [x] = await worst(pool.bounce, 1, `Return a ${c.bounce.what} to your hand${why}`); if (x) { this.move(x, 'hand'); this.log(`${this.pn(p)} returns ${this.cn(x)} to hand${why}`, { kind: 'minor' }); } }
    if (c.sac) for (const x of await worst(pool.sac, c.sac.n, `Sacrifice ${c.sac.n > 1 ? c.sac.n : 'a'} ${c.sac.what}${why}`)) this.sacrifice(p, x, why);
    if (c.sacSelf && o.zone === 'battlefield') this.sacrifice(p, o, ' as a cost');
    if (c.bounceSelf && o.zone === 'battlefield') { this.move(o, 'hand'); this.log(`${this.pn(p)} returns ${this.cn(o)} to hand as a cost`, { kind: 'minor' }); }
    if (c.exileSelf && o.zone === 'battlefield') { this.move(o, 'exile'); this.log(`${this.pn(p)} exiles ${this.cn(o)} as a cost`, { kind: 'minor' }); }
    // ---- 1.6.0 costs
    if (c.mill) { for (let k = 0; k < c.mill && p.library.length; k++) this.move(p.library[p.library.length - 1], 'graveyard'); this.log(`${this.pn(p)} mills ${c.mill}${why}`, { kind: 'minor' }); }
    if (c.untapOthers) {
      const us = [...pool.untapOthers].sort((a, b) => this.power(a) - this.power(b)).slice(0, c.untapOthers.n);
      for (const x of us) this.untapObj(x);
      this.log(`${this.pn(p)} untaps ${us.map(x => this.cn(x)).join(', ')}${why}`, { kind: 'minor' });
    }
    if (c.exert) { o.exerted = true; this.log(`${this.pn(p)} exerts ${this.cn(o)}`, { kind: 'minor', rule: '701.43a' }); }
    if (c.untapSelf && o.zone === 'battlefield') o.tapped = false;
    if (c.minusSelf && o.zone === 'battlefield') {
      // Vizier of Remedies: one fewer -1/-1 counter on creatures you control
      const n = this.players[o.controller].battlefield.some(s => s.fx.minusLess) && o.fx.type.creature ? c.minusSelf - 1 : c.minusSelf;
      if (n > 0) { o.counters -= n; o.hadMinus = true; }
      else this.log(`${this.cn(o)} gets no -1/-1 counter (Vizier of Remedies)`, { kind: 'minor' });
    }
    if (c.exileOwn) { const [x] = await worst(pool.exileOwn, 1, `Exile a ${c.exileOwn.what}${why}`); if (x) { p.lastExiledMv = x.card.cmc || 0; this.move(x, 'exile'); this.log(`${this.pn(p)} exiles ${this.cn(x)}${why}`, { kind: 'minor' }); } }
    if (c.removeAny) {
      let left = c.removeAny;
      for (const x of pool.removeAny.sort((a, b) => p.agent.value(this, a) - p.agent.value(this, b))) {
        while (left > 0 && x.counters > 0) { x.counters--; left--; }
        for (const k of Object.keys(x.named || {})) while (left > 0 && x.named[k] > 0) { x.named[k]--; left--; }
        if (!left) break;
      }
    }
    if (c.forage) {
      const gy = p.graveyard.filter(x => x !== o);
      if (gy.length >= 3) { for (const x of [...gy].sort((a, b) => p.agent.value(this, a) - p.agent.value(this, b)).slice(0, 3)) this.move(x, 'exile'); this.log(`${this.pn(p)} forages (exiles three cards from their graveyard)`, { kind: 'minor' }); }
      else { const f = p.battlefield.find(x => x.card.name === 'Food'); if (f) this.sacrifice(p, f, ' (forage)'); }
    }
    if (c.energy) p.energy -= c.energy;
    if (c.c74) await P74.payParts74(this, p, o, c.c74, o.x74 || 0, worst);
  }
  // ---------- the other face: adventures (715) and modal double-faced cards (712)
  // The card takes its other face's characteristics while on the stack (and, for a modal double-faced card, on
  // the battlefield); it turns back as it leaves (leaveBattlefield restores baseCard, move() the stack).
  useFace(o, face) {
    if (!o.baseCard) o.baseCard = o.card;
    o.card = face; o.fx = face.fx; o.altFaceOn = true;
  }
  // ---------- (rules 9) lands that enter tapped unless something holds (shock, check, fast, slow, reveal lands)
  // pay: the player's answer to "pay N life?" when it was asked already (playLand, fetchLands); else the AI's choice
  entersTappedNow(o, p, pay) {
    const c = o.fx.enterCond9, others = p.battlefield.filter(x => x !== o && x.fx.type.land);
    const any = (/** @type {string[]} */ what) => what.some(w => p.battlefield.some(x => x !== o && this.isA(x, w)));
    switch (c.k) {
      case 'pay': {
        const yes = p.life >= c.n && (pay ?? p.agent.payForUntappedLand(this, p, o, c.n));
        if (!yes) return true;
        p.life -= c.n; this.emit('life', { p: p.idx, d: -c.n });
        this.log(`${this.pn(p)} pays ${c.n} life so ${this.cn(o)} enters untapped`, { kind: 'minor' });
        return false;
      }
      case 'reveal': return !p.hand.some(x => c.what.some((/** @type {string} */ w) => this.isA(x, w)));
      case 'fewer': return others.length > c.n;
      case 'count': return p.battlefield.filter(x => (!c.other || x !== o) && this.isA(x, c.what)).length < c.n;
      case 'opps': return this.opponents(p).length < c.n;
      case 'oppLands': return this.opponents(p).reduce((s, q) => s + q.battlefield.filter(x => x.fx.type.land).length, 0) < c.n;
      case 'early': return this.turnsOf(p) > c.n;
      case 'control': return !any(c.what);
    }
    return false;
  }
  // (rules 9) "This ability triggers only once each turn": true the first time this turn (and marks it used). The
  // marks are one string, so the look-ahead's copied games never share them with the real one.
  onceOk(s, key) {
    if (this.rules < 9) return true;
    const tag = `|${this.turn}:${key}|`;
    if ((s.onceUsed || '').includes(tag)) return false;
    s.onceUsed = (s.onceUsed || '').startsWith(`|${this.turn}:`) ? s.onceUsed + tag.slice(1) : tag;
    return true;
  }
  // (a player's turns so far: every player takes one turn each round)
  turnsOf(p) { return this.round; }
  // (rules 9) a person is asked "pay N life?" before the land moves; the AI decides inside entersTappedNow
  async askPayForLand(p, o) {
    const c = this.rules >= 9 ? o.fx.enterCond9 : null;
    if (c?.k !== 'pay' || p.life < c.n || !p.agent.confirmPayAsync) return undefined;
    return p.agent.confirmPayAsync(this, p, o, `${c.n} life`, `have ${o.card.name} enter untapped`);
  }
  mainFace(o) {
    if (!o.altFaceOn) return;
    if (o.baseCard) { o.card = o.baseCard; o.fx = o.baseCard.fx; o.baseCard = null; }
    o.altFaceOn = false;
  }
  // The face that can be cast instead of the front from the hand (an adventure, or an MDFC's spell back), if castable now
  // (a split card's second half with aftermath is cast only from the graveyard, and exiled after: 702.127)
  aftermath(o) { return o.card.layout === 'split' && /^aftermath\b/im.test(o.card.altFace?.text || ''); }
  faceCastMode(p, o) {
    const f = o.card.altFace;
    if (!f || this.rules < 5 || o.altFaceOn || f.fx.type.land) return null;
    if (o.zone !== (this.aftermath(o) ? 'graveyard' : 'hand') || (o.zone === 'graveyard' && o.owner !== p.idx)) return null;
    this.useFace(o, f);
    // (from the graveyard, aftermath is its permission: the half's own cost, at its own timing)
    try {
      if (o.zone === 'graveyard') {
        if (this.silenced[p.idx] === this.turn) return null;
        const timing = f.fx.type.instant || (this.active === p.idx && (this.phase === 'main1' || this.phase === 'main2') && !this.stack.length);
        return timing && this.planPayment(p, parseCost(f.manaCost), 0) ? { alt: 'aftermath' } : null;
      }
      return this.castMode(p, o);
    } finally { this.mainFace(o); }
  }
  async castFace(p, o) {
    const mode = this.faceCastMode(p, o);
    if (!mode) return false;
    const fromGy = o.zone === 'graveyard';
    this.useFace(o, o.card.altFace);
    o.onAdventure = o.baseCard.layout === 'adventure';
    o.castAftermath = fromGy;
    const ok = await this.cast(p, o, { mode });
    o.castAftermath = false;
    if (!ok && (o.zone === 'hand' || o.zone === 'graveyard')) { this.mainFace(o); o.onAdventure = false; }
    return ok;
  }
  canCleave(p, o) {
    return !!o.fx.cleave && !!o.fx.cleaveSpell?.length && this.rules >= 5 && o.zone === 'hand' && this.silenced[p.idx] !== this.turn && !this.spellCapped(p, o)
      && (o.fx.type.instant || this.has(o, 'flash') || (this.active === p.idx && (this.phase === 'main1' || this.phase === 'main2') && !this.stack.length))
      && !!this.planPayment(p, parseCost(o.fx.cleave), 0);
  }
  // Fuse: both halves of a split card from the hand, paying both costs
  canFuse(p, o) {
    const f = o.card.altFace;
    return !!f && this.rules >= 5 && o.zone === 'hand' && o.card.layout === 'split' && /^fuse\b/im.test(o.card.text || '') && !this.aftermath(o)
      && this.silenced[p.idx] !== this.turn && (o.fx.type.instant || (this.active === p.idx && (this.phase === 'main1' || this.phase === 'main2') && !this.stack.length))
      && !!this.planPayment(p, this.altCost(o, 'fuse'), 0);
  }
  // A modal double-faced card whose back is a land: played as that land (uses the land drop)
  canPlayBackLand(p, o) {
    const f = o.card.altFace;
    return !!f && this.rules >= 5 && o.card.layout === 'modal_dfc' && f.fx.type.land && !o.fx.type.land && o.zone === 'hand' && p.landsPlayed < this.landDrops(p);
  }
  // ---------- bestow (702.103) and mutate (702.140): other ways to cast a creature card from hand
  // (both at the creature's own timing, for their own cost, and only with something to enchant or merge onto)
  creatureTiming(p, o) {
    return this.has(o, 'flash') || o.fx.kw.has('flash') || (this.active === p.idx && (this.phase === 'main1' || this.phase === 'main2') && !this.stack.length);
  }
  canBestow(p, o) {
    return !!o.fx.bestow && this.rules >= 5 && o.zone === 'hand' && !o.faceDown && this.silenced[p.idx] !== this.turn && !this.spellCapped(p, o)
      && this.creatureTiming(p, o) && this.alive().some(q => q.battlefield.some(x => x.fx.type.creature && this.canTarget(p, x)))
      && !!this.planPayment(p, parseCost(o.fx.bestow), 0);
  }
  bestowFx(o) { return { ...o.card.fx, type: { ...o.card.fx.type, creature: false, aura: true } }; }
  // A bestowed Aura that's no longer attached becomes an enchantment creature again (702.103e)
  unbestow(o) {
    if (!o.bestowed) return;
    o.bestowed = false; o.fx = o.card.fx; o.attachedTo = null;
    if (o.zone === 'battlefield') this.log(`${this.cn(o)} is no longer attached: it's a creature again`, { kind: 'minor', rule: '702.103e' });
  }
  mutateTargets(p, o) {
    return p.battlefield.filter(x => x.fx.type.creature && x.owner === o.owner && !x.fx.subtypes.includes('human') && !x.faceDown && this.canTarget(p, x));
  }
  canMutate(p, o) {
    return !!o.fx.mutate && this.rules >= 5 && o.zone === 'hand' && this.silenced[p.idx] !== this.turn && !this.spellCapped(p, o)
      && this.creatureTiming(p, o) && this.mutateTargets(p, o).length > 0 && !!this.planPayment(p, parseCost(o.fx.mutate), 0);
  }
  // The merged permanent has the top card's characteristics and every card's abilities (702.140c, e)
  mergeFx(cards) {
    const top = cards[0].fx;
    const out = { ...top, kw: new Set(cards.flatMap(c => [...c.fx.kw])), kwN: Object.assign({}, ...cards.map(c => c.fx.kwN || {}).reverse()) };
    for (const k of ['abilities', 'attack', 'dies', 'upkeep', 'endstep', 'combatDamage', 'landfall', 'watch', 'pw']) out[k] = cards.flatMap(c => c.fx[k] || []);
    out.onMutate = cards.flatMap(c => c.fx.onMutate || []);
    return out;
  }
  mergeOnto(p, m, host) {
    this.log(`${this.cn(m)} mutates onto ${this.cn(host)}`, { kind: 'cast', p: p.idx, rule: '702.140c' });
    host.mutBase ||= host.card;
    (host.merged ||= []).push(m);
    // (the mutating card goes on top, and the merged permanent takes its name, cost and power/toughness)
    m.zone = 'merged';
    host.mergeCards = [m.card, ...(host.mergeCards || [host.card])];
    const top = { ...m.card, fx: this.mergeFx(host.mergeCards) };
    host.card = top; host.fx = top.fx;
    const trig = host.mergeCards.flatMap(c => c.fx.onMutate || []);
    if (trig.length) this.queue.push({ o: host, effects: trig, label: 'mutates', p });
    if (this.rules >= 68) this.fire('mutated68', { o: host, p: p.idx });
    this.emit('update');
  }
  // When a merged permanent leaves, every card in it goes to the same zone (721.3 / 702.140f)
  unmerge(o, to) {
    if (!o.mutBase) return;
    const under = o.merged || [];
    o.card = o.mutBase; o.fx = o.mutBase.fx;
    o.mutBase = null; o.merged = null; o.mergeCards = null;
    for (const u of under) { u.zone = 'merged-left'; this.move(u, to === 'battlefield' ? 'graveyard' : to); }
  }
  // Enlist (702.154): as each enlisting creature attacks, tap a creature of yours that isn't attacking and has no
  // summoning sickness; the attacker gets its power until end of turn
  async enlist(p, decl) {
    for (const d of decl) {
      if (!d.o.fx.enlist) continue;
      const pool = p.battlefield.filter(x => x !== d.o && x.fx.type.creature && !x.tapped && x.attacking == null && (!x.sick || this.has(x, 'haste')) && this.power(x) > 0);
      if (!pool.length) continue;
      const pick = await (p.agent.chooseEnlistAsync ? p.agent.chooseEnlistAsync(this, p, d.o, pool) : p.agent.chooseEnlist(this, p, d.o, pool));
      if (!pick || !pool.includes(pick)) continue;
      pick.tapped = true;
      d.o.tempP += this.power(pick);
      this.log(`${this.pn(p)} enlists ${this.cn(pick)}: ${this.cn(d.o)} gets +${this.power(pick)}/+0`, { kind: 'combat', rule: '702.154a' });
    }
  }
  // ---------- Rooms (709.5): a split card cast one door at a time; the other door is unlocked later for its cost
  isRoom(o) { return /\broom\b/i.test((o.baseCard || o.card).typeLine || '') && (o.baseCard || o.card).layout === 'split'; }
  lockedDoor(o) {
    if (!this.isRoom(o) || o.roomUnlocked || o.zone !== 'battlefield') return null;
    const main = o.baseCard || o.card;
    return o.altFaceOn && o.card !== main.frontHalf ? main : main.altFace;
  }
  canUnlock(p, o) {
    const d = this.lockedDoor(o);
    if (d && this.rules >= 72) return o.controller === p.idx && this.active === p.idx && (this.phase === 'main1' || this.phase === 'main2') && !this.stack.length && !!this.planPayment(p, P72.unlock72(this, p, parseCost(d.manaCost)), 0);
    return !!d && this.rules >= 5 && o.controller === p.idx && this.active === p.idx && (this.phase === 'main1' || this.phase === 'main2') && !this.stack.length && !!this.planPayment(p, parseCost(d.manaCost), 0);
  }
  async unlockRoom(p, o) {
    if (!this.canUnlock(p, o)) return false;
    const door = this.lockedDoor(o), open = o.card;
    this.commitPayment(p, this.planPayment(p, this.rules >= 72 ? P72.unlock72(this, p, parseCost(door.manaCost)) : parseCost(door.manaCost), 0));
    // (both doors' abilities apply once it's fully unlocked)
    const fx = { ...open.fx };
    for (const [k, v] of Object.entries(door.fx)) {
      if (Array.isArray(v)) fx[k] = [...(fx[k] || []), ...v];
      else if (v instanceof Set) fx[k] = new Set([...(fx[k] || []), ...v]);
      else if (fx[k] == null || fx[k] === false || fx[k] === 0) fx[k] = v;
    }
    o.fx = fx;
    // (rules 8) fully unlocked, it has both doors' mana costs again (709.5)
    if (this.rules >= 8 && o.baseCard) o.card = o.baseCard;
    o.roomUnlocked = true;
    this.log(`${this.pn(p)} pays ${door.manaCost} and unlocks ${esc(door.name)}`, { kind: 'cast', p: p.idx, rule: '709.5' });
    if (door.fx.onUnlock?.length) this.queue.push({ o, effects: door.fx.onUnlock, label: `unlocked ${door.name}`, p });
    if (this.rules >= 68) { this.fire('door68', { o, p: p.idx, fx: door.fx }); this.fire('unlocked68', { o, p: p.idx }); }
    this.emit('update');
    await this.sba();
    return true;
  }
  // ---------- battles (310)
  battleEnters(o) {
    const ctl = this.players[o.controller];
    o.defense = parseInt(o.card.defense, 10) || 0;
    const opps = this.opponents(ctl);
    // (the protector: the AI picks the opponent with the least to block with; people are asked through chooseProtector)
    const pick = ctl.agent.chooseProtector ? ctl.agent.chooseProtector(this, ctl, o, opps) : opps[0];
    o.protector = (pick || opps[0])?.idx ?? null;
    if (o.protector != null) this.log(`${this.cn(o)} enters with ${o.defense} defense counters, protected by ${this.pn(this.players[o.protector])}`, { kind: 'minor', rule: '310.5' });
  }
  // A permanent p's creatures may attack: a battle whose protector is someone else, or an opponent's planeswalker
  attackable(p, o) {
    if (!o || o.zone !== 'battlefield') return false;
    if (o.fx.type.battle && this.rules >= 5) return o.protector != null && o.protector !== p.idx && !this.players[o.protector]?.lost;
    if (o.fx.type.planeswalker && this.rules >= 5) return o.controller !== p.idx;
    return false;
  }
  // ---------- companions (702.139): {3}, put it from outside the game into your hand, once, at sorcery speed
  canCompanion(p) {
    const c = p.companion;
    return !!c && c.zone === 'outside' && this.rules >= 5 && this.active === p.idx && (this.phase === 'main1' || this.phase === 'main2') && !this.stack.length && !!this.planPayment(p, { generic: 3, pips: [], x: 0 }, 0);
  }
  useCompanion(p) {
    if (!this.canCompanion(p)) return false;
    this.commitPayment(p, this.planPayment(p, { generic: 3, pips: [], x: 0 }, 0));
    const c = p.companion;
    c.zone = 'hand'; p.hand.push(c);
    this.log(`${this.pn(p)} pays {3} and puts their companion ${this.cn(c)} into their hand`, { kind: 'cast', p: p.idx, rule: '702.139c' });
    this.emit('update');
    return true;
  }
  // ---------- day and night (726)
  flipFace(o) {
    const b = (o.frontCard || o.card).backCard;
    if (!b) return;
    o.frontCard ||= o.card;
    o.card = o.card === o.frontCard ? b : o.frontCard;
    o.fx = o.card.fx;
  }
  setDayNight(v) {
    this.dayNight = v;
    const turned = [];
    for (const q of this.players) for (const o of q.battlefield) {
      if ((v === 'night' && o.fx.daybound) || (v === 'day' && o.fx.nightbound)) { const was = o.card.name; this.flipFace(o); if (o.card.name !== was) turned.push(o); }
    }
    if (this.rules >= 67) this.fire('daynight67', { p: this.active });
    this.log(`It becomes ${v}${turned.length ? `: ${turned.map(o => this.cn(o)).join(', ')} transform${turned.length === 1 ? 's' : ''}` : ''}`, { kind: 'minor', rule: '726.2' });
  }
  // ---------- dungeons (701.49) and the initiative (725)
  // Venture: enter a dungeon's first room, or move to one of the rooms below the current one; the room's ability
  // triggers. Finishing the last room completes the dungeon (it's removed once that ability has resolved).
  async venture(p, undercity = false) {
    if (p.lost) return;
    if (p.dungeon && !DUNGEONS[p.dungeon.name].rooms[p.dungeon.room].next.length) this.completeDungeon(p);
    let room;
    if (!p.dungeon) {
      const names = undercity ? ['Undercity'] : ventureChoices();
      const name = names.length === 1 ? names[0] : await (p.agent.chooseDungeonAsync ? p.agent.chooseDungeonAsync(this, p, names) : p.agent.chooseDungeon(this, p, names));
      p.dungeon = { name: DUNGEONS[name] ? name : names[0] };
      room = DUNGEONS[p.dungeon.name].start;
    } else {
      const next = DUNGEONS[p.dungeon.name].rooms[p.dungeon.room].next;
      room = next.length === 1 ? next[0] : await (p.agent.chooseRoomAsync ? p.agent.chooseRoomAsync(this, p, p.dungeon.name, next) : p.agent.chooseRoom(this, p, p.dungeon.name, next));
      if (!next.includes(room)) room = next[0];
    }
    p.dungeon.room = room;
    if (!p.dungeonObj) {
      const card = { name: 'Dungeon', typeLine: 'Dungeon', manaCost: '', cmc: 0, colors: [], colorIdentity: [], text: '' };
      card.fx = analyzeCard(card);
      p.dungeonObj = this.mk(card, p);
      p.dungeonObj.zone = 'command-dungeon';
    }
    p.dungeonObj.card = { ...p.dungeonObj.card, name: p.dungeon.name };
    this.log(`${this.pn(p)} ventures into ${esc(room)} (${esc(p.dungeon.name)})`, { kind: 'cast', p: p.idx, rule: undercity ? '725.2' : '701.49a' });
    this.queue.push({ o: p.dungeonObj, effects: roomEffects(p.dungeon.name, room), label: `room: ${room}`, p });
    this.emit('update');
  }
  completeDungeon(p) {
    if (!p.dungeon) return;
    p.dungeonsDone = (p.dungeonsDone || 0) + 1; (p.dungeonNames73 ||= []).push(p.dungeon.name.toLowerCase());
    this.log(`${this.pn(p)} completes ${esc(p.dungeon.name)}`, { kind: 'minor', rule: '309.7' });
    p.dungeon = null;
    if (this.rules >= 67) this.fire('dungeon67', { p: p.idx });
  }
  // Take the initiative: you have it until someone takes it from you, and venture into Undercity now and at each of
  // your upkeeps; a player dealt combat damage by your creature... (the creature's controller takes it from them)
  async takeInitiative(p) {
    if (p.lost) return;
    if (this.initiative !== p.idx) this.log(`${this.pn(p)} takes the initiative`, { kind: 'cast', p: p.idx, rule: '725.2' });
    this.initiative = p.idx;
    await this.venture(p, true);
  }
  // ---------- face-down permanents (708): morph, megamorph, disguise, manifest, manifest dread, cloak
  canCastFaceDown(p, o) {
    const m = o.fx.morph;
    if (!m || this.rules < 5 || o.zone !== 'hand' || o.faceDown) return false;
    if (this.silenced[p.idx] === this.turn || this.spellCapped(p, o)) return false;
    if (!(this.active === p.idx && (this.phase === 'main1' || this.phase === 'main2') && !this.stack.length)) return false;
    return !!this.planPayment(p, { generic: 3, pips: [], x: 0 }, 0);
  }
  // A face-down object is a nameless, colorless 2/2 creature with no text (disguise and cloak: ward {2})
  makeFaceDown(o, how) {
    if (o.faceDown) return;
    const ward = how === 'disguise' || how === 'cloak';
    const card = { name: 'Face-down creature', typeLine: 'Creature', manaCost: '', cmc: 0, colors: [], colorIdentity: [], power: '2', toughness: '2', text: ward ? 'Ward {2}' : '', keywords: ward ? ['Ward'] : [], faceDownCard: true };
    card.fx = analyzeCard(card);
    o.faceCard = o.card; o.faceFx = o.fx; o.faceDown = how;
    o.card = card; o.fx = card.fx;
  }
  restoreFace(o) {
    if (!o.faceDown) return;
    o.card = o.faceCard; o.fx = o.faceFx;
    o.faceDown = null; o.faceCard = null; o.faceFx = null;
  }
  // Turning a face-down permanent face up is a special action (116.2b): its morph or disguise cost, or for a
  // manifested or cloaked creature card its mana cost. Returns that cost, or null.
  faceUpCost(p, o) {
    if (!o.faceDown || o.zone !== 'battlefield' || o.controller !== p.idx) return null;
    const real = o.faceFx;
    if (real.morph) return real.morph.cost;
    if ((o.faceDown === 'manifest' || o.faceDown === 'cloak') && real.type.creature && o.faceCard.manaCost) return o.faceCard.manaCost;
    return null;
  }
  canTurnFaceUp(p, o) {
    const c = this.faceUpCost(p, o);
    if (this.rules >= 73 && !P73.mayFaceUp73(this, p, o)) return false;
    return c != null && !!this.planPayment(p, parseCost(c), 0);
  }
  async turnFaceUp(p, o) {
    if (!this.canTurnFaceUp(p, o)) return false;
    const cost = this.faceUpCost(p, o);
    this.commitPayment(p, this.planPayment(p, parseCost(cost), 0));
    if (this.rules >= 73 && o.faceFx.morph?.price73) await P73.pay73(this, p, o, o.faceFx.morph.price73);
    const mega = o.faceFx.morph?.mega;
    this.restoreFace(o);
    this.log(`${this.pn(p)} pays ${cost} and turns ${this.cn(o)} face up`, { kind: 'cast', p: p.idx, rule: '702.37e' });
    if (mega) { o.counters += this.moreCounters(o, 1); this.log(`${this.cn(o)} gets a +1/+1 counter (megamorph)`, { kind: 'minor', rule: '702.37b' }); }
    // "When ~ is turned face up" (it wasn't cast and didn't enter, so nothing else triggers)
    if (o.fx.turnedUp?.length) this.queue.push({ o, effects: o.fx.turnedUp, label: 'turned face up', p });
    if (this.rules >= 67) this.fire('faceUp67', { o, p: p.idx });
    this.emit('update');
    await this.sba();
    return true;
  }
  // Manifest (701.40), manifest dread (701.62), cloak (701.58): the top card of the library onto the battlefield face down
  manifest(p, e, ctx) {
    const made = [];
    for (let k = 0; k < (e.n || 1); k++) {
      let card;
      if (e.dread) {
        const top = p.library.slice(-2).reverse();
        if (!top.length) break;
        // (keep a creature card, which can be turned up later, else the better card; the other goes to the graveyard)
        const worth = x => (x.fx.type.creature ? 5 : 0) + p.agent.value(this, x);
        card = [...top].sort((a, b) => worth(b) - worth(a))[0];
        for (const x of top) if (x !== card) this.move(x, 'graveyard');
      } else card = p.library[p.library.length - 1];
      if (!card) break;
      this.makeFaceDown(card, e.cloak ? 'cloak' : 'manifest');
      this.move(card, 'battlefield', { under: p.idx });
      if (card.zone !== 'battlefield') { this.restoreFace(card); continue; }
      made.push(card);
    }
    if (made.length) this.log(`${this.pn(p)} ${e.cloak ? 'cloaks' : 'manifests'} the top card${made.length > 1 ? 's' : ''} of their library${e.dread ? ' (manifest dread)' : ''}`, { kind: 'minor', rule: e.cloak ? '701.58a' : e.dread ? '701.62a' : '701.40a' });
    if (ctx) ctx.made = made[made.length - 1] || null;
    return made;
  }
  // The most X an ability with {X} in its cost can be paid with right now (107.3, 602.2b)
  maxAbilityX(p, o, ab) {
    const prev = this.payingFor;
    this.payingFor = { o, ability: true };
    try {
      const c = this.abilityCost(p, o, ab);
      if (!c.x) return 0;
      let x = 0;
      while (x < 99 && this.planPayment(p, c, (x + 1) * c.x, ab.tap ? o : null)) x++;
      return x;
    } finally { this.payingFor = prev; }
  }
  async activate(p, o, ab, opts = {}) {
    if (!this.canActivate(p, o, ab)) return false;
    // {X} in the cost (Crypt Rats, Helix Pinnacle): X is chosen before paying (601.2b through 602.2b).
    // The AI passes the X it valued, a human seat is asked. (Rules 4 and earlier played every X as 0.)
    const cost0 = this.abilityCost(p, o, ab);
    const hasX = (!!cost0.x || ab.x74) && this.rules >= 5;
    let x = 0;
    if (hasX) {
      const max = ab.x74 ? P74.maxX74(this, p, o, ab) : this.maxAbilityX(p, o, ab);
      const want = ab.x74 && P74.fixedX74(ab) ? max : opts.x ?? (p.agent.chooseAbilityXAsync ? await p.agent.chooseAbilityXAsync(this, p, o, ab, max) : p.agent.chooseAbilityX ? p.agent.chooseAbilityX(this, p, o, ab, max) : max);
      x = Math.max(0, Math.min(max, want ?? 0));
      if (ab.minX68 && x < ab.minX68) return false;
      if (ab.x74) o.x74 = x;
    }
    // (rules 15) 602.2b: targets are chosen before the costs are paid, must be legal, and an ability that needs a
    // target can't be activated without one (opts.targets: chosen by the caller)
    let pre = null;
    let effs0 = (this.rules >= 7 && ab.effects7) || ab.effects || [];
    // (rules 59, 700.2b) the modes of a modal activated ability are chosen first, then its targets (602.2b)
    // (rules-judge: an ability with no legal mode, or modes a person cancelled, isn't activated and nothing is paid, 602.2b)
    if (this.rules >= 59 && effs0.some((/** @type {any} */ x) => x?.k === 'modal')) {
      const chosen = await triggers.modesNow59(this, p, o, effs0, true);
      if (!chosen || chosen.length === effs0.filter((/** @type {any} */ x) => x?.k !== 'modal').length) { if (p.agent.human) this.log(`${this.cn(o)}: no mode chosen, so the ability isn't activated`, { kind: 'minor', rule: '602.2b' }); return false; }
      effs0 = chosen;
    }
    if (this.rules >= 15 && effs0.some(e => needsTargetIn(e, this.rules))) {
      if (opts.targets) pre = opts.targets;
      else {
        this.xNow = x || null;
        pre = [];
        this.pickedTargets = pre;
        try { for (const e of effs0) pre.push(needsTargetIn(e, this.rules) ? await (p.agent.chooseTargetAsync?.(this, p, e, o) ?? p.agent.chooseTarget(this, p, e, o)) : null); } finally { this.xNow = null; this.pickedTargets = null; }
      }
      const why = S.targetsBad(this, p, o, effs0, pre, !!opts.targets);
      if (why) { if (opts.targets || p.agent.human) this.log(S.reasonText(this, o, why), { kind: 'minor', rule: '602.2b' }); return false; }
    }
    // (Phase 2E-2, rules 26: the activation is counted for "activate only once each turn" as it is announced, 602.2)
    if (this.rules >= 37 && (ab.exhaust37 || ab.powerUp37)) { (o.usedOnce37 ||= []).push(ab.text); if (this.rules >= 77 && ab.exhaust37) this.fire('exhaust77', { o, p: p.idx }); }
    if (ab.max67) { if (o.used67?.turn !== this.turn) o.used67 = { turn: this.turn, n: {} }; o.used67.n[ab.text] = (o.used67.n[ab.text] || 0) + 1; }
    if (ab.ever67) o.ever67 = [...(o.ever67 || []), ab.text];
    if ((this.rules >= 26 && /activate (?:this ability )?only once each turn/.test(ab.text || '')) || (this.rules >= 35 && ab.boast35) || (this.rules >= 49 && ab.once49)) { if (o.onceUsed26?.turn !== this.turn) o.onceUsed26 = { turn: this.turn, keys: [] }; o.onceUsed26.keys.push(ab.text); }
    this.payingFor = { o, ability: true };
    // (rules 12) Phyrexian symbols in an ability's cost (Birthing Pod's {G/P}): the same choice as for spells
    const plan = await this.withPhyrexianChoice(p, o, this.abilityCost(p, o, ab), x * (cost0.x || 0), opts.phyLife, [], ab.tap ? o : null, () => this.planPayment(p, this.abilityCost(p, o, ab), x * (cost0.x || 0), ab.tap ? o : null, null, ab.wb69 ? P69.bend69(p, o) : []));
    if (!plan) { this.payingFor = null; return false; }
    this.commitPayment(p, plan);
    if (this.rules >= 72) P72.paidAb72(this, p, o, ab);
    if (ab.tap) { o.tapped = true; this.fire('tapped', { o, p: p.idx }); }
    // (rules 50) "whenever an opponent activates an ability … that isn't a mana ability" (Runic Armasaur, Harsh Mentor)
    // (rules 62, Sprint 7, 605.1a) an ability that only adds mana, has no target and isn't a loyalty ability is a mana
    // ability too: Evendo, Waking Haven's and Uthros, Titanic Godcore's station lines (before, they used the stack)
    const mana61 = (this.rules >= 61 && !!ab.mana61) || (this.rules >= 62 && !o.fx.type.planeswalker && effs0.length > 0 && effs0.every((/** @type {any} */ e) => e.k === 'addMana' || e.k === 'addManaN') && !(pre || []).some(Boolean));
    if (this.rules >= 50 && !mana61 && !(ab.effects || []).every((/** @type {any} */ e) => e.k === 'addMana' || e.k === 'addManaN')) this.fire('activated50', { o, p: p.idx });
    o.usedAbility = this.turn;
    this.log(`${this.pn(p)} activates ${this.cn(o)}${hasX ? ` with X = ${x}` : ''}${ab.text ? `: ${esc(ab.text.replace(/\.$/, '').slice(0, 80))}` : ''}`, { kind: 'minor' });
    // Other costs: life, discards, sacrifices, tapping other permanents… (Clue, Food, Survival of the Fittest, Springleaf Drum)
    // (rules 51) what the costs moved, for "the sacrificed artifact's mana value" (Oswald Fiddlebender)
    const costTrail51 = [], prevTrail51 = this.trail;
    if (this.rules >= 51) this.trail = costTrail51;
    const mv70 = ab.costs?.discard?.mv70 ? pre?.find((/** @type {any} */ t) => t?.spell)?.spell.o : null;
    try { await this.payCosts(p, o, mv70 ? { ...ab.costs, discard: { ...ab.costs.discard, mv: (mv70.card.cmc || 0) + (mv70.castX || 0) * (parseCost(mv70.card.manaCost || '').x || 0) } } : ab.costs || { life: ab.life || 0, discard: ab.discard ? { n: ab.discard, types: [] } : null, sacSelf: !!ab.sacSelf }); } finally { if (this.rules >= 51) this.trail = prevTrail51; }
    if (ab.pay68) await P67.payOps68(this, p, o, ab.pay68);
    if (this.rules >= 67) o.costMoves67 = costTrail51;
    let effs1 = effs0;
    if (this.rules >= 51 && effs0.some((/** @type {any} */ e) => (e.k === 'c51' && e.needSac) || (e.fit65 && /^sac/.test(e.fit65.is ?? e.fit65.max ?? '')))) {
      const sac = costTrail51.find((/** @type {any} */ m) => m.from === 'battlefield' && m.to === 'graveyard');
      effs1 = effs0.map((/** @type {any} */ e) => ((e.k === 'c51' && e.needSac) || e.fit65 ? { ...e, sacMv: sac ? sac.o.card.cmc || 0 : null } : e));
    }
    // (rules 61, Sprint 6, 605.3b) a mana ability the reader marks (ab.mana61: Three Tree City's {2} line) doesn't use the
    // stack: it resolves at once, and nothing can respond or copy it
    if (mana61) { await this.runEffects(p, o, effs1, { x }); this.emit('update'); return true; }
    // Rings of Brighthearth: pay {2} to copy an ability that isn't a mana ability (the copy resolves first).
    // Copying "untap ~" gains nothing here, since mana can't be made between the copy and the original.
    // (rules 7: an untap ability is copied too; the untapped permanent can tap for mana again before the original
    // resolves, which is the Basalt Monolith loop)
    const copyable = !(ab.effects || []).some(e => e.k === 'addMana' || (e.k === 'untapSelf' && this.rules < 7));
    if (copyable && p.battlefield.some(s => s.fx.copyAbility)) {
      const plan2 = this.planPayment(p, { generic: 2, pips: [], x: 0 });
      if (plan2 && (await (p.agent.wantsAbilityCopy?.(this, p, o, ab) ?? true))) {
        this.commitPayment(p, plan2);
        this.log(`${this.pn(p)} pays {2}: Rings of Brighthearth copies ${this.cn(o)}'s ability`, { kind: 'minor' });
        // (rules 59) the copy keeps the original's modes (707.10)
        await this.stackAbility(p, o, this.rules >= 7 ? (this.rules >= 59 ? effs1 : ab.effects).map(e => (e.k === 'untapSelf' ? { ...e, retap: true } : e)) : ab.effects, `${ab.text || 'ability'} (copy)`, 'ability', null, x);
      }
    }
    await this.stackAbility(p, o, effs1, ab.text, 'ability', null, x, pre);
    await this.sba();
    return true;
  }
  // Ward: p pays the ward cost of each opponent's permanent it targets, or the spell/ability is countered
  payWard(p, targets, src) {
    for (const t of targets) {
      const o = t?.obj;
      if (!o || o.controller === p.idx || o.zone !== 'battlefield') continue;
      // (its own ward or one granted by a permanent; Gisa, the Hellraiser asks for mana and life)
      // (rules 62; 702.21a, 113.2c) each instance of ward is its own trigger, paid on its own: ward {2} wearing Winged Boots
      // asks {2} and {4}. Nothing is paid when the whole lot can't be (rules-judge S7: paying the first and losing to the
      // second wastes the mana)
      const ws = this.rules >= 62 ? this.wardsOf62(o) : [this.wardOf(o)];
      if (this.rules >= 62 && ws.length > 1) {
        const gen = ws.reduce((s, w) => s + w.n, 0), life = ws.reduce((s, w) => s + w.life, 0);
        if ((gen && !this.planPayment(p, { generic: gen, pips: [], x: 0 })) || (life && p.life <= life + 5)) {
          this.log(`${this.cn(src)} is countered by ${this.cn(o)}'s ward`, { kind: 'removal', rule: '702.21a' });
          return false;
        }
      }
      if (this.rules >= 73 && o.fx.ward73 && !P69.noWard69(this, o) && !P73.ward73(this, p, o, src)) { this.log(`${this.cn(src)} is countered by ${this.cn(o)}'s ward`, { kind: 'removal', rule: '702.21a' }); return false; }
      for (const w of ws) {
        if (w.sac) {
          // (rules 65) the least valuable permanent that pays for it, when the player has one
          const [x] = p.battlefield.filter(q => q !== src && w.sac.split(' or ').some((/** @type {string} */ t) => this.spellIs(q, t))).sort((a, b) => p.agent.value(this, a) - p.agent.value(this, b) || a.iid - b.iid);
          if (x) { this.sacrifice(p, x, ' for ward'); continue; }
          this.log(`${this.cn(src)} is countered by ${this.cn(o)}'s ward`, { kind: 'removal', rule: '702.21a' });
          return false;
        }
        if (!w.n && !w.life) continue;
        const plan = w.n ? this.planPayment(p, { generic: w.n, pips: [], x: 0 }) : true;
        if (plan && (!w.life || p.life > w.life + 5)) {
          if (w.n) this.commitPayment(p, plan);
          if (w.life) { p.life -= w.life; this.emit('life', { p: p.idx, d: -w.life }); }
          this.log(`${this.pn(p)} pays ${[w.n && `{${w.n}}`, w.life && `${w.life} life`].filter(Boolean).join(' and ')} for ${this.cn(o)}'s ward`, { kind: 'minor', rule: '702.21a' });
          continue;
        }
        this.log(`${this.cn(src)} is countered by ${this.cn(o)}'s ward`, { kind: 'removal', rule: '702.21a' });
        return false;
      }
    }
    return true;
  }

  // Simian / Elvish Spirit Guide: exile it from hand for mana that stays in the pool until the phase ends
  exileForMana(p, o) {
    if (o.zone !== 'hand' || !o.fx.handMana) return false;
    this.move(o, 'exile');
    for (const c of o.fx.handMana) p.pool.push({ colors: [c] });
    this.log(`${this.pn(p)} exiles ${this.cn(o)} from their hand: adds ${o.fx.handMana.map(c => `{${c}}`).join('')}`, { kind: 'minor' });
    this.emit('update');
    return true;
  }

  // ---------- costs and abilities used from other zones
  // Cycling (702.29) and landcycling, and channel: pay, discard it, then draw (or search, or the channel effect)
  // (Phase 2F-3, rules 27) A channel ability that costs {1} less for each legendary creature you control (generic only)
  cycleCost(p, o) {
    const c = o.fx.cycling || o.fx.channel;
    const cost = parseCost(c.cost);
    const less = !o.fx.cycling && this.rules >= 27 ? o.fx.channel?.less27 : null;
    if (less) cost.generic = Math.max(0, cost.generic - less.n * p.battlefield.filter((/** @type {any} */ x) => x.fx.type.creature && x.fx.type.legendary).length);
    // (rules 51) Talon Gates of Madara's "{4}: put this card from your hand onto the battlefield" is an activated ability (Zirda)
    if (this.rules >= 51 && c.toBf51) return this.reducedEquip(p, o, cost);
    if (this.rules >= 74) cost.generic = Math.max(0, cost.generic - P74.cycleLess74(this, p));
    return cost;
  }
  canCycle(p, o) {
    if (this.rules >= 74 && o.fx.hand74 && !o.fx.cycling) return P74.hand74(this, p, o).length > 0;
    const c = o.fx.cycling || o.fx.channel;
    if (!o.fx.cycling && o.fx.channel?.since37 && this.rules < 37) return false;
    return !!c && o.zone === 'hand' && !!this.planPayment(p, this.cycleCost(p, o), 0) && (this.rules < 73 || P73.cycle73(this, p, o));
  }
  async cycle(p, o) {
    if (this.rules >= 74 && o.fx.hand74 && !o.fx.cycling) return P74.useHand74(this, p, o);
    const ch = !o.fx.cycling && o.fx.channel;
    const c = ch || o.fx.cycling;
    const plan = this.planPayment(p, this.cycleCost(p, o), 0);
    if (!plan || o.zone !== 'hand' || (this.rules >= 73 && !P73.cycle73(this, p, o))) return false;
    this.commitPayment(p, plan);
    if (this.rules >= 73) P73.cycle73(this, p, o, true);
    // (rules 51) Talon Gates of Madara: put from the hand onto the battlefield (it isn't played: no land drop is used)
    if (this.rules >= 51 && ch && ch.toBf51) {
      this.move(o, 'battlefield', { tapped: o.fx.entersTapped });
      this.log(`${this.pn(p)} pays ${c.cost}: ${this.cn(o)} is put onto the battlefield from their hand`, { kind: 'land' });
      this.trigger(o, 'etb');
      await this.sba();
      return true;
    }
    this.discard(p, [o], null);
    if (this.rules >= 67 && !ch) this.fire('cycled67', { o, p: p.idx });
    // (rules 16) Cycling and landcycling are activated abilities (702.29a): paying and discarding is the cost, the draw
    // or search uses the stack; "when you cycle" triggers go on the stack above it and resolve first
    if (this.rules >= 16 && !ch && !c.tribe) {
      const eff = c.land ? [{ k: 'rampLand', n: 1, bf: false, basic: c.land === 'basic', sub: ['plains', 'island', 'swamp', 'mountain', 'forest'].includes(c.land) ? c.land : null }] : [{ k: 'draw', n: 1 }];
      this.log(`${this.pn(p)} ${c.land ? (c.land === 'land' || c.land === 'basic' ? 'landcycles' : c.land + 'cycles') : 'cycles'} ${this.cn(o)}`, { kind: 'minor', rule: c.land ? '702.29e' : '702.29a' });
      const item = await this.putAbility(p, o, eff, c.land ? 'landcycling' : 'cycling');
      for (const w of o.fx.watch || []) if (w.ev === 'cycled') await this.stackAbility(p, o, w.effects, 'cycled', 'trigger');
      if (item) await this.resolveAbility(item);
      await this.sba();
      return true;
    }
    if (ch) {
      this.log(`${this.pn(p)} ${ch.reinforce37 ? 'reinforces with' : 'channels'} ${this.cn(o)}`, { kind: 'cast', p: p.idx, ...(ch.reinforce37 ? { rule: '702.77a' } : {}) });
      await this.stackAbility(p, o, ch.effects, 'channel');
    } else if (c.tribe) {
      // Wizardcycling and friends: search for a creature card of that type
      this.log(`${this.pn(p)} ${c.tribe}cycles ${this.cn(o)}`, { kind: 'minor', rule: '702.29e' });
      const pick = p.agent.pickBest(this, p.library.filter(x => x.fx.type.creature && this.isA(x, c.tribe)));
      if (pick) { this.move(pick, 'hand'); shuffle(p.library, this.rand); this.log(`${this.pn(p)} finds ${this.cn(pick)}`, { kind: 'minor' }); }
    } else if (c.land) {
      this.log(`${this.pn(p)} ${c.land === 'land' || c.land === 'basic' ? 'landcycles' : c.land + 'cycles'} ${this.cn(o)}`, { kind: 'minor', rule: '702.29e' });
      await this.fetchLands(p, { n: 1, bf: false, basic: c.land === 'basic', sub: ['plains', 'island', 'swamp', 'mountain', 'forest'].includes(c.land) ? c.land : null }, o);
    } else {
      this.log(`${this.pn(p)} cycles ${this.cn(o)}`, { kind: 'minor', rule: '702.29a' });
      this.draw(p, 1, true);
    }
    // "When you cycle ~" (Shark Typhoon, Titanoth Rex)
    if (!ch) for (const w of o.fx.watch || []) if (w.ev === 'cycled') await this.stackAbility(p, o, w.effects, 'cycled', 'trigger');
    await this.sba();
    return true;
  }
  // (rules 33) A person picks from a list ("Let the AI choose" gives null); the AI's pick otherwise
  async optionalPick33(p, pool, n, text, aiPick) {
    if (!pool.length) return [];
    const asked = p.agent.human && p.agent.chooseCardsAsync ? await p.agent.chooseCardsAsync(this, p, pool, n, text) : null;
    return asked || aiPick();
  }
  // (rules 33, 702.166a) Bargain: an artifact, enchantment or token to sacrifice, or null. The AI bargains when the
  // spell gains by it (a cheaper cost, or an "if it was bargained" branch worth more than the other) with a cheap one.
  // (A bargained branch missing an effect kind of the other one is taken as a misreading and not counted: Torch the Tower)
  async bargainPick33(p, o) {
    const pool0 = p.battlefield.filter(x => x !== o && (x.fx.type.artifact || x.fx.type.enchantment || x.token));
    // (one whose loss still leaves the bargained cost payable)
    o.kicked = true;
    let pool;
    try { const b = this.costOf(p, o); pool = pool0.filter(f => this.planPayment(p, b.c, b.extra, f, null, this.helpUnits(p, o))); } finally { o.kicked = false; }
    const spell = this.rules >= 13 && o.fx.spell13 ? o.fx.spell13 : o.fx.spell;
    const gain = (o.fx.selfReduce?.cond?.c === 'kicked' ? o.fx.selfReduce.n || 1 : 0) + [...spell, ...o.fx.etb].filter(e => e.k === 'if' && e.cond?.c === 'kicked' && (e.else || []).every(x => (e.effects || []).some(y => y.k === x.k))).reduce((s, e) => s + (e.effects || []).reduce((a, x) => a + p.agent.effectValue(this, p, o, x, true), 0) - (e.else || []).reduce((a, x) => a + p.agent.effectValue(this, p, o, x, true), 0), 0);
    const [f] = await this.optionalPick33(p, pool, 1, `<b>${esc(o.card.name)}</b>: bargain? Sacrifice an artifact, enchantment or token (Done for none)`, () => (gain > 0 ? pool.filter(x => p.agent.value(this, x) < (x.token ? 3 : 1.5)).sort((a, b) => p.agent.value(this, a) - p.agent.value(this, b)).slice(0, 1) : []));
    return f || null;
  }
  // (rules 33, 702.119a) Emerge: the creature to sacrifice (the AI: the cheapest to lose of those that make it affordable)
  async emergePick33(p, o, c) {
    const pool = p.battlefield.filter(x => x.fx.type.creature && this.planPayment(p, { ...c, generic: Math.max(0, c.generic - (x.card.cmc || 0)) }, 0));
    const [f] = await this.optionalPick33(p, pool, 1, `<b>${esc(o.card.name)}</b>: emerge: choose a creature to sacrifice`, () => [...pool].sort((a, b) => p.agent.value(this, a) - (a.card.cmc || 0) * 0.3 - p.agent.value(this, b) + (b.card.cmc || 0) * 0.3).slice(0, 1));
    return f || null;
  }
  // (rules 33, 702.78a) Conspire: tap two untapped creatures that share a color with the spell; 1 when they were
  // (rules 41, 702.144a) Demonstrate: the opponent who copies it too, or null. The AI demonstrates when the spell is worth
  // more to it than to the opponent who gains least from a copy; a person is asked.
  async demonstrate41(p, o, effects) {
    const opps = this.opponents(p);
    if (!opps.length) return null;
    if (p.agent.human && p.agent.ui) {
      const r = await p.agent.ui.ask(`<b>${esc(o.card.name)}</b>: demonstrate? You copy it, and the opponent you choose copies it too (each copy may have new targets).`, { buttons: [...opps.map(q => ({ label: `Copy, and ${q.name} copies`, value: q.idx })), { label: 'No', value: 'no', primary: true }] });
      const q = typeof r.button === 'number' ? this.players[r.button] : null;
      if (q) this.log(`${this.pn(p)} demonstrates ${this.cn(o)}: ${this.pn(q)} copies it too`, { kind: 'minor', rule: '702.144a' });
      return q;
    }
    const val = (/** @type {any} */ who) => effects.reduce((s, e) => s + who.agent.effectValue(this, who, o, e, true), 0);
    const mine = val(p);
    const q = opps.map(x => ({ x, v: val(x) })).sort((a, b) => a.v - b.v)[0];
    if (!(mine > 0 && mine > q.v)) return null;
    this.log(`${this.pn(p)} demonstrates ${this.cn(o)}: ${this.pn(q.x)} copies it too`, { kind: 'minor', rule: '702.144a' });
    return q.x;
  }
  // (rules 41, 702.99a) Cipher: exile the card encoded on a creature you control (a person picks; the AI the creature
  // most likely to deal combat damage to a player: unblockable, then flying, then the strongest)
  async cipher41(p, o) {
    const pool = p.battlefield.filter(c => c.fx.type.creature);
    if (!pool.length) return;
    const pick = p.agent.human && p.agent.chooseCardsAsync ? (await p.agent.chooseCardsAsync(this, p, pool, 1, `<b>${esc(o.card.name)}</b>: cipher: encode it on which creature? (Done for none)`))?.[0]
      : [...pool].sort((a, b) => ((this.has(b, 'unblockable') ? 3 : this.has(b, 'flying') ? 2 : 0) + this.power(b) * 0.3) - ((this.has(a, 'unblockable') ? 3 : this.has(a, 'flying') ? 2 : 0) + this.power(a) * 0.3))[0];
    if (!pick) return;
    this.move(o, 'exile');
    o.encodedOn41 = pick;
    (pick.encoded41 ||= []).push(o);
    this.log(`${this.cn(o)} is encoded on ${this.cn(pick)} (cipher)`, { kind: 'minor', rule: '702.99a' });
  }
  // (rules 41, 702.57a) Forecast: each card in hand with forecast may be revealed and its ability used, once each turn
  // (a person is asked; the AI when the effect is worth its cost)
  async forecast41(p) {
    for (const o of [...p.hand]) {
      const f = o.fx.forecast41;
      if (!f || o.zone !== 'hand' || o.forecastTurn41 === this.turn) continue;
      const cost = parseCost(f.cost);
      if (!this.planPayment(p, cost, 0)) continue;
      let yes;
      if (p.agent.human && p.agent.ui) yes = (await p.agent.ui.ask(`<b>${esc(o.card.name)}</b>: forecast ${esc(f.cost)}? Reveal it from your hand and use its ability (once this turn).`, { buttons: [{ label: 'Forecast', value: true, primary: true }, { label: 'No', value: false }] })).button === true;
      else yes = f.effects.reduce((s, e) => s + p.agent.effectValue(this, p, o, e, true), 0) - (cost.generic + cost.pips.length) * 0.3 > 0.5;
      if (!yes) continue;
      const plan = this.planPayment(p, cost, 0);
      if (!plan) continue;
      this.commitPayment(p, plan);
      o.forecastTurn41 = this.turn;
      this.log(`${this.pn(p)} reveals ${this.cn(o)} (forecast)`, { kind: 'minor', rule: '702.57a' });
      await this.stackAbility(p, o, f.effects, 'forecast');
      await this.sba();
      if (this.over || p.lost) return;
    }
  }
  async conspire33(p, o) {
    const cols = this.colorsOf(o);
    const pool = p.battlefield.filter(x => x.fx.type.creature && !x.tapped && this.colorsOf(x).some(k => cols.includes(k)));
    if (pool.length < 2) return 0;
    const two = await this.optionalPick33(p, pool, 2, `<b>${esc(o.card.name)}</b>: conspire? Tap two creatures that share a color with it (Done for none)`, () => [...pool].sort((a, b) => this.power(a) - this.power(b)).slice(0, 2));
    if (two.length < 2) return 0;
    for (const x of two) x.tapped = true;
    this.log(`${this.pn(p)} conspires, tapping ${two.map(x => this.cn(x)).join(' and ')}`, { kind: 'minor', rule: '702.78a' });
    return 1;
  }
  // (rules 33, 702.56a) Replicate: how many more times its cost is paid (a person chooses from the counts they can pay;
  // the AI pays as often as it can, up to 5)
  async replicate33(p, o) {
    const one = parseCost(o.fx.replicate);
    const times = k => ({ generic: one.generic * k, pips: Array.from({ length: k }, () => one.pips).flat(), x: 0 });
    let most = 0;
    while (most < 5 && this.planPayment(p, times(most + 1), 0)) most++;
    if (!most) return 0;
    let k = most;
    if (p.agent.human && p.agent.ui?.ask) {
      const r = await p.agent.ui.ask(`<b>${esc(o.card.name)}</b>: pay its replicate cost ${esc(o.fx.replicate)} how many times?`, { buttons: Array.from({ length: most + 1 }, (_, i) => ({ label: String(i), value: String(i) })) });
      k = Math.max(0, Math.min(most, parseInt(r?.button, 10) || 0));
    }
    if (!k) return 0;
    const plan = this.planPayment(p, times(k), 0);
    if (!plan) return 0;
    this.commitPayment(p, plan);
    this.log(`${this.pn(p)} pays the replicate cost of ${this.cn(o)} ${k} time${k === 1 ? '' : 's'}`, { kind: 'minor', rule: '702.56a' });
    return k;
  }
  // (rules 33, 707.10c) New targets for a copy: the AI picks again; a person is asked (no answer keeps the original)
  // (rules 34) Disturb: the back face goes up for the cast; if the cast doesn't happen the card is turned back
  async castDisturb34(p, o, choice, mode) {
    this.useFace(o, o.card.backCard);
    o.disturbed34 = true;
    const ok = await this.cast(p, o, { ...choice, mode });
    if (!ok && o.zone === 'graveyard') { this.mainFace(o); o.disturbed34 = false; }
    return ok;
  }
  // ---- rules 43: Universes Beyond keywords
  // (702.162a) more than meets the eye: cast converted, back face up (it enters converted)
  async castMtmte43(p, o, choice, mode) {
    this.useFace(o, o.card.backCard);
    o.converted43 = true;
    const ok = await this.cast(p, o, { ...choice, mode });
    if (!ok && o.zone === 'hand') { this.mainFace(o); o.converted43 = false; }
    return ok;
  }
  // (702.194a) teamwork: untapped creatures (not the spell) with total power N or more, the most powerful first
  teamCrew43(p, o, n) {
    const out = [];
    let sum = 0;
    for (const x of p.battlefield.filter(x => x !== o && x.fx.type.creature && !x.tapped && this.power(x) > 0).sort((a, b) => this.power(b) - this.power(a) || a.iid - b.iid)) {
      if (sum >= n) break;
      out.push(x); sum += this.power(x);
    }
    return sum >= n ? out : null;
  }
  // (700.14) expend N: the mana spent on spells this turn goes from below N to N or more
  expend43(p, n) {
    const t = p.spent43?.turn === this.turn ? p.spent43.n : 0;
    p.spent43 = { turn: this.turn, n: t + n };
    if (!n) return;
    for (const s of p.battlefield) for (const w of s.fx.watch || []) if (w.ev === 'expend43' && t < w.n && t + n >= w.n) this.queue.push({ o: s, effects: w.effects, label: `expend ${w.n}`, p });
  }
  // (702.161a) living metal: an artifact creature during its controller's turn; (702.195a) storied: an enduring story
  // once its controller has three artifacts, Sagas and/or legendary permanents
  refreshUB43() {
    if (this.rules < 43) return;
    for (const q of this.players) for (const o of q.battlefield) {
      if (!o.fx.livingMetal43 && !o.lmFx43) continue;
      // (the reading without living metal; one replaced since, by a transform or a layer, is the new one)
      if (o.lmFx43 && o.fx !== o.lmFx43) { o.lmFx43 = null; o.lmBase43 = null; }
      const base = o.lmFx43 ? o.lmBase43 : o.fx;
      const want = !!base.livingMetal43 && o.controller === this.active && !base.type.creature;
      if (want && !o.lmFx43) { o.lmBase43 = base; o.lmFx43 = { ...base, type: { ...base.type, artifact: true, creature: true } }; o.fx = o.lmFx43; }
      else if (!want && o.lmFx43) { o.fx = o.lmBase43; o.lmFx43 = null; o.lmBase43 = null; }
    }
    for (const q of this.alive()) {
      if (q.story43 || !q.battlefield.some(o => o.fx.storied43)) continue;
      if (q.battlefield.filter(o => o.fx.type.artifact || o.fx.type.legendary || o.fx.subtypes.includes('saga')).length < 3) continue;
      q.story43 = true;
      this.log(`${this.pn(q)} has an enduring story`, { kind: 'minor', rule: '702.195a' });
    }
  }
  // (723.3a, c) a permanent with a prepare spell becomes prepared: a copy of that spell is made in exile, which its
  // controller may cast (paying its cost) while the permanent stays prepared
  prepare43(o) {
    if (this.rules < 43 || o.zone !== 'battlefield' || o.prepared43) return;
    const face = (o.baseCard || o.frontCard || o.card).prepareFace;
    if (!face) return;
    const p = this.players[o.controller];
    const c = this.mk(face, p, { token: true });
    c.zone = 'exile'; c.spellCopy = true; c.prepOf43 = o.iid; c.mayPlay = { p: p.idx, until: 1e9 };
    p.exile.push(c);
    o.prepared43 = true; o.prepCopy43 = c;
    this.log(`${this.cn(o)} becomes prepared: ${this.pn(p)} may cast a copy of ${esc(face.name)}`, { kind: 'minor', rule: '723.3c' });
  }
  // (723.3b) unprepared: the copy in exile is gone
  unprepare43(o) {
    if (!o.prepared43) return;
    o.prepared43 = false;
    const c = o.prepCopy43;
    o.prepCopy43 = null;
    if (c?.zone === 'exile') { const q = this.players[c.owner]; const i = q.exile.indexOf(c); if (i >= 0) q.exile.splice(i, 1); c.zone = 'gone'; this.objects.delete(c.iid); }
  }
  // (rules 34) Harmonize: the creature to tap. A person picks one or none; the AI taps the one whose power lowers the
  // cost most, keeping a creature that could attack this turn unless the cost needs it
  async harmonizePick34(p, o, c) {
    const after = (/** @type {any} */ f) => ({ ...c, generic: Math.max(0, c.generic - this.power(f)) });
    const pool = p.battlefield.filter(x => x.fx.type.creature && !x.tapped && this.power(x) > 0 && this.planPayment(p, after(x), 0, x, null, []));
    if (!pool.length || !c.generic) return null;
    if (p.agent.human && p.agent.chooseCardsAsync) return (await p.agent.chooseCardsAsync(this, p, pool, 1, `<b>${esc(o.card.name)}</b>: harmonize: tap a creature to lower the cost by its power? (Done for none)`))?.[0] || null;
    const free = !!this.planPayment(p, c, 0, null, null, []);
    const idle = (/** @type {any} */ x) => x.sick || this.phase !== 'main1' || this.active !== p.idx;
    const use = (/** @type {any} */ x) => Math.min(this.power(x), c.generic);
    return pool.filter(x => idle(x) || !free).sort((a, b) => use(b) - use(a) || (idle(b) ? 1 : 0) - (idle(a) ? 1 : 0) || p.agent.value(this, a) - p.agent.value(this, b))[0] || null;
  }
  // (rules 34) Paradigm: remembered by name the first time such a spell of p's resolves (the card itself is exiled)
  paradigm34(p, o) {
    const name = o.card.name;
    if ((p.paradigm34 || []).some((/** @type {any} */ x) => x.name === name)) return;
    p.paradigm34 = [...(p.paradigm34 || []), { name, iid: o.iid }];
    this.log(`${this.cn(o)} is exiled; at the beginning of each of ${this.pn(p)}'s first main phases a copy of it may be cast without paying its mana cost`, { kind: 'minor', rule: '702.192a' });
  }
  async copyTargets33(p, o, effects, targets) {
    const out = [];
    // (the AI prefers a target the original and earlier copies haven't taken: Game.pickedTargets, as for "up to two")
    this.copyTaken33 = [...(this.copyTaken33 || []), ...(targets || []).filter(t => t?.obj)];
    for (let i = 0; i < effects.length; i++) {
      const e = effects[i];
      if (!needsTargetIn(e, this.rules)) { out.push(targets?.[i] ?? null); continue; }
      let t;
      if (p.agent.human && p.agent.chooseTargetAsync) t = await p.agent.chooseTargetAsync(this, p, e, o);
      else {
        this.pickedTargets = this.copyTaken33;
        try { t = p.agent.chooseTarget(this, p, { ...e, more: true }, o) || p.agent.chooseTarget(this, p, e, o); } finally { this.pickedTargets = null; }
      }
      // (rules 57, studio T-1, 707.10c) a new target must be legal for the copy; otherwise the copy keeps the original's
      if (t && this.rules >= 57 && !t.none && !t.spell && !S.targetOk56(this, p, o, e, t)) t = null;
      if (t?.obj) this.copyTaken33.push(t);
      out.push(t || targets?.[i] || null);
    }
    return out;
  }
  // (rules 32, 702.153a) Casualty N: the caster may sacrifice a creature with power N or greater; 1 when one was
  async casualty32(p, o) {
    const n = o.fx.casualty === 'X' ? 0 : o.fx.casualty;
    const pool = p.battlefield.filter(c => c.fx.type.creature && this.power(c) >= n);
    if (!pool.length) return 0;
    let pick = null;
    // (a person picks one or none; "Let the AI choose" gives the AI's pick)
    const asked = p.agent.human && p.agent.chooseCardsAsync ? await p.agent.chooseCardsAsync(this, p, pool, 1, `<b>${esc(o.card.name)}</b>: casualty ${n}: sacrifice a creature with power ${n} or greater to copy it? (Done for none)`) : null;
    if (asked) pick = asked[0] || null;
    else pick = pool.filter(c => c.token || p.agent.value(this, c) < 2).sort((a, b) => p.agent.value(this, a) - p.agent.value(this, b))[0] || null;
    if (!pick) return 0;
    this.sacrifice(p, pick, ` (casualty ${n} for ${o.card.name})`);
    return 1;
  }
  // Unearth (702.84), embalm (702.128), eternalize (702.129): abilities of a card in the graveyard
  graveAbility(p, o) {
    if (o.zone !== 'graveyard' || o.owner !== p.idx) return null;
    // (rules 16: unearth, embalm and eternalize are activated only as a sorcery: 702.84a, 702.128a, 702.129a)
    const sorcery = this.rules < 16 || (this.active === p.idx && (this.phase === 'main1' || this.phase === 'main2') && !this.stack.length);
    for (const k of ['unearth', 'embalm', 'eternalize']) if (o.fx[k] && sorcery && this.planPayment(p, parseCost(o.fx[k]), 0)) return k;
    // Encore (702.141): only as a sorcery
    if (o.fx.encore && this.active === p.idx && (this.phase === 'main1' || this.phase === 'main2') && !this.stack.length && this.planPayment(p, parseCost(o.fx.encore), 0)) return 'encore';
    if (o.fx.graveReturn && this.planPayment(p, parseCost(o.fx.graveReturn.cost), 0)) return 'graveReturn';
    // (rules 32) Renew: as a sorcery when its words say so, with a creature to target
    // (rules 34, 702.97a) Scavenge: as a sorcery, with a creature to target and a card with power
    if (this.rules >= 34 && o.fx.scavenge && sorcery && this.basePower(o.card) > 0 && this.alive().some(q => q.battlefield.some(c => c.fx.type.creature && this.canTarget(p, c))) && this.planPayment(p, parseCost(o.fx.scavenge), 0)) return 'scavenge';
    // (rules 67) an activated ability of a card in the graveyard (play67.js)
    if (this.rules >= 67 && o.fx.gy67?.some((/** @type {any} */ a) => this.gyOk67(p, o, a, sorcery))) return 'gy67';
    if (this.rules >= 32 && o.fx.renew && (!o.fx.renew.sorcery || sorcery) && this.alive().some(q => q.battlefield.some(c => c.fx.type.creature && this.canTarget(p, c))) && this.planPayment(p, parseCost(o.fx.renew.cost), 0)) return 'renew';
    return null;
  }
  /** (rules 67) can this graveyard ability be activated now? @param {any} p @param {any} o @param {any} a @param {boolean} sorcery */
  gyOk67(p, o, a, sorcery) { return (!a.sorcery || sorcery) && (!a.only || this.evalCond(p, o, a.only, {})) && this.canPayCosts(p, o, a.costs) && !!this.planPayment(p, parseCost(a.cost), 0); }
  async useGraveAbility(p, o, k) {
    if (k === 'gy67') {
      const sorcery = this.active === p.idx && (this.phase === 'main1' || this.phase === 'main2') && !this.stack.length;
      const a = o.fx.gy67.find((/** @type {any} */ x) => this.gyOk67(p, o, x, sorcery));
      if (!a) return false;
      let pre = null;
      if (a.effects.some((/** @type {any} */ e) => needsTargetIn(e, this.rules))) {
        pre = []; this.pickedTargets = pre;
        try { for (const e of a.effects) pre.push(needsTargetIn(e, this.rules) ? await (p.agent.chooseTargetAsync?.(this, p, e, o) ?? p.agent.chooseTarget(this, p, e, o)) : null); } finally { this.pickedTargets = null; }
        if (S.targetsBad(this, p, o, a.effects, pre, false)) return false;
      }
      this.commitPayment(p, this.planPayment(p, parseCost(a.cost), 0));
      await this.payCosts(p, o, a.costs);
      if (a.exile) this.move(o, 'exile');
      this.log(`${this.pn(p)} activates ${this.cn(o)} from their graveyard`, { kind: 'cast', p: p.idx, rule: '113.6k' });
      await this.stackAbility(p, o, a.effects, 'from the graveyard', 'ability', null, 0, pre);
      await this.sba();
      return true;
    }
    // (rules 34) Scavenge: pay, exile the card, then +1/+1 counters equal to its power on target creature
    if (k === 'scavenge') {
      const plan = this.graveAbility(p, o) === 'scavenge' && this.planPayment(p, parseCost(o.fx.scavenge), 0);
      if (!plan) return false;
      const n = this.basePower(o.card);
      this.commitPayment(p, plan);
      this.move(o, 'exile');
      this.log(`${this.pn(p)} scavenges ${this.cn(o)}: ${n} +1/+1 counter${n === 1 ? '' : 's'}`, { kind: 'cast', p: p.idx, rule: '702.97a' });
      await this.stackAbility(p, o, [{ k: 'counters', n, on: 'target creature' }], 'scavenge');
      await this.sba();
      return true;
    }
    // (rules 32) Renew: pay, exile the card (part of the cost), then the ability goes on the stack
    if (k === 'renew') {
      const plan = this.graveAbility(p, o) === 'renew' && this.planPayment(p, parseCost(o.fx.renew.cost), 0);
      if (!plan) return false;
      this.commitPayment(p, plan);
      this.move(o, 'exile');
      this.log(`${this.pn(p)} renews ${this.cn(o)} from their graveyard`, { kind: 'cast', p: p.idx });
      await this.stackAbility(p, o, o.fx.renew.effects, 'renew');
      await this.sba();
      return true;
    }
    const plan = this.planPayment(p, parseCost(k === 'graveReturn' ? o.fx.graveReturn.cost : o.fx[k]), 0);
    if (!plan) return false;
    if (this.rules >= 16 && ['unearth', 'embalm', 'eternalize'].includes(k) && this.graveAbility(p, o) !== k) return false;
    this.commitPayment(p, plan);
    // (rules 16) Unearth uses the stack: the card returns when the ability resolves, if it is still in the graveyard
    if (this.rules >= 16 && k === 'unearth') {
      await this.stackAbility(p, o, [{ k: 'unearthReturn' }], 'unearth');
      return o.zone === 'battlefield';
    }
    if (k === 'graveReturn') {
      const r = o.fx.graveReturn;
      this.move(o, r.to, { tapped: r.tapped });
      this.log(`${this.pn(p)} returns ${this.cn(o)} from their graveyard to ${r.to === 'hand' ? 'their hand' : 'the battlefield'}`, { kind: 'cast', p: p.idx });
      if (r.to === 'battlefield') this.trigger(o, 'etb');
    } else if (k === 'encore') {
      // A hasty token copy for each opponent, sacrificed at the end step
      this.move(o, 'exile');
      for (const q of this.opponents(p)) {
        const t = this.createCopy(p, { card: o.card }, true);
        t.blitzed = true;
        this.trigger(t, 'etb');
      }
      this.log(`${this.pn(p)} encores ${this.cn(o)}: a token copy with haste for each opponent, sacrificed at the end step`, { kind: 'cast', p: p.idx, rule: '702.141a' });
    } else if (k === 'unearth') {
      this.unearthReturn(p, o);
    } else {
      this.graveTokenCopy(p, o, k);
    }
    await this.sba();
    return true;
  }
  // Unearth resolving: the card returns with haste and is exiled at the end of the turn (or if it would leave)
  unearthReturn(p, o) {
    this.move(o, 'battlefield');
    o.unearthed = true;
    o.tempKw = new Set([...(o.tempKw || []), 'haste']);
    this.log(`${this.pn(p)} unearths ${this.cn(o)}: it has haste and is exiled at the end of the turn`, { kind: 'cast', p: p.idx, rule: '702.84a' });
    this.trigger(o, 'etb');
  }
  // Embalm and eternalize: the card is exiled and a token copy enters (eternalize: a 4/4)
  graveTokenCopy(p, o, k) {
    this.move(o, 'exile');
    const card = k === 'eternalize' ? { ...o.card, power: '4', toughness: '4' } : o.card;
    const t = this.createCopy(p, { card }, false);
    this.log(`${this.pn(p)} ${k === 'embalm' ? 'embalms' : 'eternalizes'} ${this.cn(o)}: a token copy${k === 'eternalize' ? ' (4/4)' : ''}`, { kind: 'cast', p: p.idx, rule: k === 'embalm' ? '702.128a' : '702.129a' });
    this.trigger(t, 'etb');
  }
  // Crew N (702.122): tap creatures with total power N or more and the vehicle becomes a creature this turn
  async crew(p, v, crew) {
    const power = crew.reduce((s, c) => s + (this.rules >= 68 ? P68.crew68(this, c) : Math.max(0, this.power(c))), 0);
    if (!v.fx.crew || v.crewed || power < v.fx.crew || crew.some(c => c.tapped || (this.rules >= 78 && P78.noCrew78(this, c))) || this.locked49(v)) return false;
    for (const c of crew) c.tapped = true;
    v.crewed = true;
    v.fx = { ...v.card.fx, type: { ...v.card.fx.type, creature: true } };
    this.log(`${this.pn(p)} crews ${this.cn(v)} with ${crew.map(c => this.cn(c)).join(', ')}`, { kind: 'minor', rule: '702.122a' });
    if (this.rules >= 68) { for (const c of crew) this.fire('crews68', { o: c, p: p.idx, that: v }); this.fire('crewed68', { o: v, p: p.idx, os: crew }); }
    await this.beat(0.5);
    return true;
  }
  // (rules 35) Saddle N (702.171a): tap other untapped creatures with total power N or more; saddled until end of turn,
  // only as a sorcery
  canSaddle35(p, o) {
    if (this.rules < 35 || !o.fx.saddle35 || o.zone !== 'battlefield' || o.saddled35 === this.turn || this.locked49(o)) return false;
    if (!(this.active === p.idx && (this.phase === 'main1' || this.phase === 'main2') && !this.stack.length)) return false;
    return p.battlefield.filter(c => c !== o && c.fx.type.creature && !c.tapped).reduce((s, c) => s + Math.max(0, this.power(c)), 0) >= o.fx.saddle35;
  }
  async saddle35(p, o, crew) {
    const power = crew.reduce((s, c) => s + Math.max(0, this.power(c)), 0);
    if (!this.canSaddle35(p, o) || power < o.fx.saddle35 || crew.some(c => c.tapped || c === o || c.controller !== p.idx)) return false;
    for (const c of crew) c.tapped = true;
    o.saddled35 = this.turn;
    if (this.rules >= 75) o.crew75 = { turn: this.turn, l: crew.map((/** @type {any} */ c) => c.iid) };
    this.log(`${this.pn(p)} saddles ${this.cn(o)} with ${crew.map(c => this.cn(c)).join(', ')}`, { kind: 'minor', rule: '702.171a' });
    await this.beat(0.5);
    return true;
  }
  // Echo, vanishing, fading and cumulative upkeep: costs and counters at the beginning of the upkeep
  async upkeepCosts(p) {
    // Rebound: cast the exiled spell again for free
    for (const o of (p.rebounds || []).splice(0)) if (o.zone === 'exile') { this.log(`${this.cn(o)} rebounds`, { kind: 'minor', rule: '702.88a' }); await this.cast(p, o, { mode: { alt: 'free' } }); }
    // Suspend: a time counter comes off each upkeep; with the last one it's cast free (a creature gains haste)
    for (const o of [...(p.suspended || [])]) {
      if (o.zone !== 'exile') { p.suspended.splice(p.suspended.indexOf(o), 1); continue; }
      o.timeCounters--;
      if (this.rules >= 74) this.fire('tick74', { o, p: p.idx });
      if (o.timeCounters > 0) { this.log(`${this.cn(o)} has ${o.timeCounters} time counter${o.timeCounters === 1 ? '' : 's'} left`, { kind: 'minor', rule: '702.62a' }); continue; }
      p.suspended.splice(p.suspended.indexOf(o), 1);
      this.log(`The last time counter comes off ${this.cn(o)}: it's cast without paying its mana cost`, { kind: 'minor', rule: '702.62a' });
      const wasCreature = o.fx.type.creature;
      await this.cast(p, o, { mode: { alt: 'free' } });
      if (wasCreature && o.zone === 'battlefield') o.permKw = new Set([...(o.permKw || []), 'haste']);
      if (this.over || p.lost) return;
    }
    // Pacts cast since the last upkeep: pay now or lose the game
    for (const pact of (p.pacts || []).splice(0)) {
      if (pact.from >= this.turn) { p.pacts.push(pact); continue; }
      const plan = this.planPayment(p, parseCost(pact.cost), 0);
      if (plan) { this.commitPayment(p, plan); this.log(`${this.pn(p)} pays ${esc(pact.cost)} for ${esc(pact.name)}`, { kind: 'minor' }); }
      else { this.lose(p, `couldn't pay for ${pact.name}`, '104.3'); return; }
    }
    for (const o of [...p.battlefield]) {
      if (o.zone !== 'battlefield') continue;
      if (o.echoDue) {
        o.echoDue = false;
        if (this.rules >= 74 && o.fx.echo74) { if (!await P74.echo74(this, p, o)) this.sacrifice(p, o, " (echo wasn't paid)"); continue; }
        const plan = this.planPayment(p, parseCost(o.fx.echo), 0);
        if (plan && p.agent.value(this, o) >= 2) { this.commitPayment(p, plan); this.log(`${this.pn(p)} pays echo for ${this.cn(o)}`, { kind: 'minor', rule: '702.30a' }); }
        else { this.sacrifice(p, o, " (echo wasn't paid)"); continue; }
      }
      if (o.fx.kwN?.vanishing && !(o.fx.kwN.vanishing === true && !o.timeCounters)) {
        if (--o.timeCounters <= 0) { this.sacrifice(p, o, ' (vanishing: last time counter removed)'); continue; }
      }
      if (o.fx.kwN?.fading) {
        if (o.timeCounters <= 0) { this.sacrifice(p, o, ' (fading)'); continue; }
        o.timeCounters--;
      }
      if (o.fx.cumulative) {
        o.age = (o.age || 0) + 1;
        const cu = o.fx.cumulative;
        let paid = false;
        if (cu.add73 || cu.sac73) paid = this.rules >= 73 && await P73.cumulative73(this, p, o, cu);
        else if (cu.life) { if (p.life - cu.life * o.age > 15 && p.agent.value(this, o) >= o.age * 1.5) { p.life -= cu.life * o.age; this.emit('life', { p: p.idx, d: -cu.life * o.age }); paid = true; } }
        else {
          const one = parseCost(cu.cost);
          /** @type {{ generic: number, pips: string[][], x: number }} */
          let total = { generic: 0, pips: [], x: 0 };
          for (let k = 0; k < o.age; k++) total = this.addCost(total, one);
          const plan = p.agent.value(this, o) >= o.age * 1.5 && this.planPayment(p, total, 0);
          if (plan) { this.commitPayment(p, plan); paid = true; }
        }
        if (paid) this.log(`${this.pn(p)} pays cumulative upkeep ×${o.age} for ${this.cn(o)}`, { kind: 'minor', rule: '702.24a' });
        else this.sacrifice(p, o, ' (cumulative upkeep not paid)');
      }
    }
  }

  // ---------- combat
  async combat(p) { return combat.combat(this, p); }
  // Attack keywords: exalted, battle cry, annihilator, melee, dethrone, training, mentor
  attackKeywords(p, decl) { return combat.attackKeywords(this, p, decl); }
  // Block keywords: bushido, rampage, flanking, afflict, and block/blocked watchers
  blockKeywords(q, attackers) { return combat.blockKeywords(this, q, attackers); }
  async ninjutsu(p, ninja, out) { return combat.ninjutsu(this, p, ninja, out); }

  // A division of an attacker's combat damage: [{ obj, n } for blockers, { player: true, n } for trample-over].
  // Returns it if it adds up and gives the player nothing before every blocker has lethal damage, else null.
  lethalFor(b, dt) { return combat.lethalFor(this, b, dt); }
  validDamagePlan(plan, blockers, dmg, tr, dt) { return combat.validDamagePlan(this, plan, blockers, dmg, tr, dt); }
  async combatDamage(p, first, hadFirst) { return combat.combatDamage(this, p, first, hadFirst); }

  // ---------- politics
  // Not rules, just table talk: who the table should gang up on, and short non-aggression deals.
  // Deals are between AI agents only and can be broken; breaking one earns a lasting grudge.
  tablePower(q) {
    let v = q.life * 0.08 + q.hand.length * 0.4;
    for (const o of q.battlefield) v += o.fx.type.land ? 0.3 : q.agent.value(this, o) + q.agent.comboDanger(this, o);
    return v;
  }
  dealBetween(a, b) { return this.deals.find(d => !d.broken && d.until >= this.round && ((d.a === a && d.b === b) || (d.a === b && d.b === a))); }
  breakDeal(p, q) {
    const d = this.dealBetween(p.idx, q.idx);
    if (!d) return;
    d.broken = true;
    q.grudge[p.idx] += 15;
    for (const r of this.opponents(p)) if (r !== q) r.grudge[p.idx] += 4;
    this.log(`${this.pn(p)} breaks the truce with ${this.pn(q)}. The table won't forget it.`, { kind: 'politics', p: p.idx });
  }
  async politics(p) {
    this.deals = this.deals.filter(d => !d.broken && d.until >= this.round);
    const alive = this.alive();
    if (alive.length < 3) { this.archenemy = null; return; }
    // (rules 5, item 108: scaled by what finished games say about boards like theirs, when there's a learned table)
    const T = this.rules >= 5 ? this.players.find(q => q.learned?.['#threat'])?.learned['#threat'] : null;
    const ranked = alive.map(q => [q, this.tablePower(q) * (T ? threatMult(T, this, q) : 1)]).sort((a, b) => b[1] - a[1]);
    const [lead, lv] = ranked[0];
    const next = ranked[1][1];
    // Hysteresis: it takes a clear lead to become the archenemy, and a real fall to stop being one
    const keep = this.archenemy === lead.idx && lv >= next * 1.15;
    const arch = keep || (this.round >= 3 && lv >= 22 && lv >= next * 1.4) ? lead.idx : null;
    if (arch !== this.archenemy) {
      this.archenemy = arch;
      if (arch != null) this.log(`The table sees ${this.pn(lead)} as the biggest threat, and the others focus on them`, { kind: 'politics' });
      else this.log('No single player is running away with the game any more', { kind: 'politics' });
    }
    // Deals people offered from the chat since the last turn began (handled here, between decisions)
    for (const d of this.pendingDeals.splice(0)) {
      const from = this.players[d.from], to = this.players[d.to];
      // (rules 23) a draw offered from the chat goes to the whole table; a no-win deal like any other
      if (d.kind === 'draw') { if (this.rules >= 23 && from && !from.lost && (await this.offerTableDraw(from, true))) return; continue; }
      if (d.kind === 'noWin' && this.rules < 23) continue;
      if (!from || !to || from.lost || to.lost || from === to || this.dealBetween(from.idx, to.idx)) continue;
      if (d.kind === 'gangUp' && (this.archenemy == null || [from.idx, to.idx].includes(this.archenemy))) continue;
      await this.offerDeal(from, to, d.kind, d.rounds);
    }
    // (rules 23) A table that can't get anywhere may agree to a draw
    if (this.rules >= 23 && (await this.stalemateDraw(p))) return;
    // The active player may offer someone a deal. Every deal includes "neither attacks the other";
    // the kinds add a trade on top (see dealText)
    const offer = p.agent.proposeDeal(this, p);
    if (!offer) return;
    await this.offerDeal(p, offer.to, offer.kind || 'truce', offer.rounds);
  }
  // rounds: how long the deal lasts. 0 = the rest of this round, n = this round and n more (1 to 5)
  async offerDeal(p, q, kind, rounds = 2) {
    rounds = Math.max(0, Math.min(5, Number.isFinite(+rounds) ? +rounds : 2));
    const target = kind === 'gangUp' ? this.players[this.archenemy] : null;
    this.log(`${this.pn(p)} offers ${this.pn(q)} a deal: ${this.dealText(kind, p, q, target, rounds)}`, { kind: 'politics', p: p.idx });
    if (await q.agent.considerDeal(this, q, p, kind, rounds)) {
      this.deals.push({ a: p.idx, b: q.idx, kind, target: target?.idx ?? null, until: this.round + rounds, rounds, broken: false, madeTurn: this.turn });
      this.log(`${this.pn(q)} accepts`, { kind: 'politics', p: q.idx });
      // Tribute: the one asking for peace pays up front
      if (kind === 'tribute') { this.draw(q, 1); this.log(`${this.pn(q)} draws a card as tribute from ${this.pn(p)}`, { kind: 'politics' }); }
    } else this.log(`${this.pn(q)} declines`, { kind: 'politics', p: q.idx });
  }
  dealLength(rounds) {
    return rounds === 0 ? 'until the end of this round' : `for ${rounds === 1 ? 'one more round' : `${['', 'one', 'two', 'three', 'four', 'five'][rounds] || rounds} more rounds`} (to the end of round ${this.round + rounds})`;
  }
  dealText(kind, p, q, target, rounds = 2) {
    const len = this.dealLength(rounds);
    return {
      truce: `neither attacks the other ${len}`,
      gangUp: `neither attacks the other, and both go after ${target ? this.pn(target) : 'the leader'} ${len}`,
      noCounter: `neither attacks nor counters the other's spells ${len}`,
      tribute: `${this.pn(q)} draws a card now and doesn't attack ${this.pn(p)} ${len}`,
      noWin: `${this.pn(q)} lets ${this.pn(p)}'s spells resolve this turn (no counterspells or removal on them), and ${this.pn(p)} won't try to win and neither attacks the other ${len}`,
    }[kind];
  }
  // (rules 23) A draw by agreement, as cEDH tournament pods do when nobody can win through the interaction held up:
  // offered by the active player at the start of a turn when a win was stopped on the stack (or a combo piece removed)
  // in the last two rounds and the agent judges the table locked; everyone still in must accept.
  async stalemateDraw(p) {
    if (this.sim || this.puzzle || this.kingdoms || this.round < 6) return false;
    if (!this.winStops.some(w => w.round >= this.round - 2)) return false;
    if (!p.agent.offerDraw?.(this, p)) return false;
    return this.offerTableDraw(p, false);
  }
  async offerTableDraw(p, fromChat) {
    this.log(`${this.pn(p)} offers the table a draw${fromChat ? '' : ': every player is holding up interaction, and wins keep being stopped on the stack'}`, { kind: 'politics', p: p.idx });
    for (const q of this.alive()) {
      if (q === p) continue;
      const yes = await q.agent.considerDraw(this, q, p);
      this.log(`${this.pn(q)} ${yes ? 'agrees to the draw' : 'declines the draw'}`, { kind: 'politics', p: q.idx });
      if (!yes) return false;
    }
    this.log('Everyone agrees: the game is a draw by agreement', { kind: 'politics' });
    this.finish(null, 'a draw by agreement');
    return true;
  }
  // (rules 23) A win stopped on the stack (a combo piece or winning spell countered) or just before (a combo piece removed)
  noteWinStopped(owner, o, how) {
    if (this.rules < 23 || !owner || !o) return;
    const danger = owner.agent?.comboDanger?.(this, o) || 0;
    const piece = (owner.combos || []).some(c => c.pieces.includes(o.card.name));
    if (danger >= 5 || piece) this.winStops.push({ round: this.round, p: owner.idx, name: o.card.name, how });
  }
  // (rules 23) "Hit that instead": for each removal target, its controller (an AI) may point at a better target that
  // isn't theirs; the caster accepts or declines (an AI by its own reckoning, a person when asked). Nothing is paid yet.
  async redirectTalk(p, o, effects, targets) {
    for (let i = 0; i < effects.length; i++) {
      const e = effects[i], t = targets[i];
      if (!t?.obj || !['remove', 'bounce', 'tuck'].includes(e.k)) continue;
      const q = this.players[t.obj.controller];
      if (!q || q === p || q.lost || !q.agent.redirectOffer) continue;
      const alt = q.agent.redirectOffer(this, q, p, e, o, t.obj);
      if (!alt || alt === t.obj) continue;
      // (rules 56, R29) the engine, not the agents, decides whether the new target is legal
      if (this.rules >= 56 && !S.targetOk56(this, p, o, e, { obj: alt })) continue;
      this.log(`${this.pn(q)} asks ${this.pn(p)} to aim ${this.cn(o)} at ${this.cn(alt)} instead of ${this.cn(t.obj)}: the bigger threat`, { kind: 'politics', p: q.idx });
      const yes = await p.agent.considerRedirect(this, p, q, e, o, t.obj, alt);
      this.log(`${this.pn(p)} ${yes ? 'agrees' : 'keeps the target'}`, { kind: 'politics', p: p.idx });
      if (yes) targets[i] = { obj: alt };
    }
  }

  // ---------- game flow
  async run() {
    try {
      // A puzzle: a set board, one turn for seat 1 starting in its first main phase, win it or fail
      // A set board played as a whole game from it (story chapters): no mulligans, seat 1 starts
      if (this.puzzle?.fullGame) await this.setupPuzzle(this.puzzle);
      else if (this.puzzle) {
        await this.setupPuzzle(this.puzzle);
        await this.takeTurn(this.players[0], { fromMain: true });
        // A lesson's own goal (tutorial.js: "get Grizzly Bears onto the battlefield"), checked when the turn ends
        if (!this.over && typeof this.puzzle.check === 'function' && this.puzzle.check(this)) {
          this.log(`Lesson complete: ${esc(this.puzzle.goal || '')}`, { kind: 'turn' });
          this.finish(this.players[0], 'lesson complete');
        }
        if (!this.over) {
          this.log(`Puzzle failed: ${esc(this.puzzle.goal || 'win this turn')} didn't happen`, { kind: 'loss' });
          this.puzzleFailed = true;
          this.finish(null, 'puzzle failed');
        }
        this.emit('update');
        return;
      }
      if (!this.puzzle) await this.setup();
      while (!this.over) {
        const p = this.players[this.active];
        if (this.rules >= 68 && !p.lost && p.skipTurn68 > 0) { p.skipTurn68--; this.log(`${this.pn(p)} skips this turn`, { kind: 'turn', rule: '500.11' }); }
        else if (!p.lost) await this.takeTurn(p);
        // (rules 45, 500.7) extra turns: right after this turn, whoever was given them, the most recently created first
        if (this.rules >= 45) await this.extraTurns45(p);
        // Extra turns (capped so a loop of them can't run forever; older games)
        else while (!this.over && !p.lost && p.extraTurns > 0 && this.extraTurnsTaken < 8) {
          p.extraTurns--;
          // Stranglehold, Ugin's Nexus: an opponent's extra turn is skipped
          if (this.opponents(p).some(q => q.battlefield.some(o => o.fx.noExtraTurns))) { this.log(`${this.pn(p)}'s extra turn is skipped`, { kind: 'turn' }); continue; }
          this.extraTurnsTaken++;
          this.log(`${this.pn(p)} takes an extra turn`, { kind: 'turn', rule: '500.7' });
          await this.takeTurn(p);
        }
        if (this.over) break;
        const prev = this.active;
        this.active = this.nextAlive(this.active);
        if (this.active <= prev) {
          this.round++;
          // (learned threat, item 108: every player's public board at the start of each round, for learn.js)
          if (this.rules >= 5 && !this.sim && this.players.length >= 3) for (const q of this.alive()) this.threatLog.push({ round: this.round, idx: q.idx, f: threatFeatures(this, q) });
          if (this.round > this.maxRounds) {
            const best = [...this.alive()].sort((a, b) => b.life - a.life)[0];
            this.log(`Round limit (${this.maxRounds}) reached — highest life total wins`, { kind: 'turn' });
            // (rules 45, AUDIT-ROADMAP 214: a simulator rule, said so in the result and kept out of learning: learn.js)
            this.roundLimit45 = this.rules >= 45;
            this.finish(best, this.rules >= 45 ? `round limit: highest life after ${this.maxRounds} round${this.maxRounds === 1 ? '' : 's'} (a simulator rule)` : `highest life after ${this.maxRounds} rounds`);
          }
        }
      }
    } catch (e) {
      if (e.name !== 'Abort') { console.error(e); this.log(`Simulator error: ${esc(e.message)}`, { kind: 'loss' }); }
    }
    this.emit('update');
  }

  // (rules 45, AUDIT-ROADMAP 214) 500.7: each extra turn is taken directly after the turn in which it was created,
  // the most recently created first, whoever's turn that was; then the normal order goes on from the player whose turn
  // it was. A chain of more than 40 in a row is stopped and said to be a simulator limit (before, at most 8 in a whole
  // game, and only the active player's).
  async extraTurns45(p) {
    const back = this.active;
    let chain = 0;
    while (!this.over && (this.extraStack45 || []).length) {
      const q = this.players[this.extraStack45?.pop() ?? -1];
      if (!q || q.lost || !(q.extraTurns > 0)) continue;
      q.extraTurns--;
      // Stranglehold, Ugin's Nexus: an opponent's extra turn is skipped
      if ((this.rules >= 69 && P69.noExtra69(this)) || this.opponents(q).some(x => x.battlefield.some(o => o.fx.noExtraTurns))) { this.log(`${this.pn(q)}'s extra turn is skipped`, { kind: 'turn' }); continue; }
      if (chain >= 40) {
        this.log(`Extra turns stop after 40 in a row: a limit of the simulator, not a rule`, { kind: 'turn' });
        this.extraStack45 = []; for (const x of this.players) x.extraTurns = 0;
        break;
      }
      chain++;
      this.log(`${this.pn(q)} takes an extra turn`, { kind: 'turn', rule: '500.7' });
      if (this.rules >= 73) this.extraNow73 = this.turn + 1;
      await this.takeTurn(q);
    }
    this.active = back;
  }
  nextAlive(i) {
    for (let k = 1; k <= this.players.length; k++) { const j = (i + k) % this.players.length; if (!this.players[j].lost) return j; }
    return i;
  }

  async setup() {
    if (this.format.signature) this.log(`Oathbreaker: each player starts at ${this.startLife} life with their oathbreaker and signature spell in the command zone`, { rule: '903.7', kind: 'turn' });
    else if (this.format.commander) this.log(`${this.formatKey === 'commander' ? 'Each player' : `${esc(this.format.name)}: each player`} starts at ${this.startLife} life with their commander in the command zone`, { rule: '903.7', kind: 'turn' });
    else if (this.teams && this.format.teams) this.log(`${esc(this.format.name)}: each team starts at ${this.startLife} life, shared by both players`, { rule: '810.9', kind: 'turn' });
    else this.log(`${esc(this.format.name)}: each player starts at ${this.startLife} life`, { rule: '103.4', kind: 'turn' });
    // (rules 54) Vanguard: each avatar, its life and its hand size, before the hands are drawn
    vanguardStartLog(this);
    const deal12 = this.start12?.deal && this.start12.deal !== 'honest' ? this.start12.deal : null;
    if (deal12) this.log(`Opening deal: ${DEALS[deal12].label.toLowerCase()} (${DEALS[deal12].blurb.replace(/\.$/, '').toLowerCase()})`, { kind: 'turn' });
    for (const p of this.players) {
      shuffle(p.library, this.rand);
      if (deal12) arrangeDeal(this, p, p.handSize54 ?? this.format.hand ?? 7, deal12);
      this.draw(p, p.handSize54 ?? this.format.hand ?? 7, true);
      while (p.mulligans < 3 && !(await p.agent.keepHand(this, p))) {
        p.mulligans++;
        for (const o of p.hand.splice(0)) { o.zone = 'library'; p.library.push(o); }
        shuffle(p.library, this.rand);
        if (deal12) arrangeDeal(this, p, p.handSize54 ?? this.format.hand ?? 7, deal12);
        this.draw(p, p.handSize54 ?? this.format.hand ?? 7, true);
      }
      // (for learned mulligans, item 110: the kept seven's land count, before any card goes to the bottom)
      p.keptHand = { lands: p.hand.filter(o => o.fx.type.land).length, mulls: p.mulligans };
      // London mulligan: a card to the bottom per mulligan, the first one free in Commander (103.5c)
      const bottom = Math.max(0, p.mulligans - (this.format.freeMull ? 1 : 0));
      for (const o of await p.agent.bottomCards(this, p, bottom)) { p.hand.splice(p.hand.indexOf(o), 1); o.zone = 'library'; p.library.unshift(o); }
      this.log(p.mulligans ? `${this.pn(p)} mulligans ${p.mulligans}× and keeps ${p.hand.length}` : `${this.pn(p)} keeps ${p.handSize54 ?? this.format.hand ?? 7}`, { rule: p.mulligans ? (this.format.freeMull ? '103.5c' : '103.5') : null, kind: 'minor' });
      await this.beat(0.4);
    }
    // Who goes first: in best of three the last game's loser chose; otherwise random (drawn here, after
    // the mulligans, so replays saved by earlier versions still play out the same)
    if (this.firstPlayer == null && this.start12?.roll) {
      // (Round 12) every player rolls a d20; the highest goes first, tied players roll again
      this.turnRoll12 = rollTurnOrder(this, this.players.map(p => p.idx));
      this.turnRoll12.rounds.forEach((r, k) => this.log(`${k ? 'Tied players roll again: ' : 'Turn order, d20: '}${r.map(x => `${this.pn(this.players[x.seat])} ${x.roll}`).join(', ')}`, { kind: 'turn', rule: '103.1' }));
      this.firstPlayer = this.turnRoll12.first;
      this.emit('roll12', this.turnRoll12);
      await this.beat(2);
    }
    this.active = this.firstPlayer != null && this.players[this.firstPlayer] ? this.firstPlayer : Math.floor(this.rand() * this.players.length);
    planarStartLog(this);
    if (this.teams && this.format.teams) {
      this.active -= this.active % 2;
      this.firstTeam = this.players[this.active].team;
      this.log(`Two-Headed Giant: ${this.pn(this.players[0])} and ${this.pn(this.players[1])} share ${this.startLife} life against ${this.pn(this.players[2])} and ${this.pn(this.players[3])}`, { rule: '810.1', kind: 'turn' });
    }
    this.round = 1;
    // (Phase 8, custom formats) lands already in play: basic lands from the bottom of each library, or any land without basics
    if (this.format.startLands) for (const p of this.players) {
      const lands = p.library.filter(o => o.fx.type.land), pick = [...lands.filter(o => o.fx.type.basic), ...lands.filter(o => !o.fx.type.basic)].slice(0, this.format.startLands);
      for (const o of pick) { this.move(o, 'battlefield'); o.tapped = false; }
      if (pick.length) this.log(`${this.pn(p)} starts with ${pick.map(o => this.cn(o)).join(', ')} in play`, { kind: 'minor' });
    }
    if (this.rules >= 73) await P73.openings73(this);
    // Leylines start on the battlefield
    for (const p of this.players) for (const o of p.hand.filter(x => x.fx.leyline)) {
      // (rules 51) Gemstone Caverns: only a player who isn't the starting player, with a luck counter, exiling a card
      if (!C51.leyline51(this, p, o)) continue;
      this.move(o, 'battlefield');
      this.log(`${this.pn(p)} begins the game with ${this.cn(o)} on the battlefield`, { kind: 'minor' });
      await C51.afterLeyline51(this, p, o);
    }
    this.log(this.turnRoll12 ? `${this.pn(this.players[this.active])} rolled highest and goes first` : this.firstPlayer != null ? `${this.pn(this.players[this.active])} goes first` : `${this.pn(this.players[this.active])} is randomly chosen to go first`, { rule: '103.1', kind: 'turn' });
  }

  // Puzzle boards: every zone given by card name in the puzzle's cards (decks are built from those names)
  async setupPuzzle(pz) {
    this.log(`${pz.fullGame ? 'Chapter' : pz.check ? 'Lesson' : 'Puzzle'}: ${esc(pz.name || 'untitled')} · ${esc(pz.goal || 'win this turn')}`, { kind: 'turn' });
    const take = (p, name) => {
      const o = p.library.find(x => x.card.name.toLowerCase() === name.toLowerCase() || (x.card.frontName || '').toLowerCase() === name.toLowerCase());
      if (o) p.library.splice(p.library.indexOf(o), 1);
      return o;
    };
    pz.players.forEach((spec, i) => {
      const p = this.players[i];
      if (!p) return;
      p.life = spec.life ?? this.startLife;
      for (const [zone, list] of [['battlefield', spec.battlefield], ['hand', spec.hand], ['graveyard', spec.graveyard], ['exile', spec.exile]]) {
        for (const entry of list || []) {
          const { name, tapped, counters } = typeof entry === 'string' ? { name: entry } : entry;
          const o = take(p, name);
          if (!o) { this.log(`Puzzle: ${esc(name)} isn't in ${this.pn(p)}'s card list`, { kind: 'minor' }); continue; }
          o.zone = 'library'; p.library.push(o);
          this.move(o, zone);
          if (zone === 'battlefield') { o.tapped = !!tapped; o.counters = counters || 0; o.sick = false; }
        }
      }
      // Commanders: "commanderOnBattlefield" puts them out; otherwise they wait in the command zone
      if (spec.commanderOnBattlefield) for (const c of [...p.command]) { this.move(c, 'battlefield', { stay: true }); c.sick = false; }
      for (const [k, v] of Object.entries(spec.commanderDamage || {})) { const src = this.players[+k]?.command[0] || this.players[+k]?.battlefield.find(x => x.isCommander); if (src) p.cmdDamage[src.iid] = v; }
      // What's left of the list is the library (shuffled; a puzzle can also fix the top cards)
      shuffle(p.library, this.rand);
      for (const name of [...(spec.libraryTop || [])].reverse()) { const o = take(p, name); if (o) p.library.push(o); }
      // A board played as a whole game (story chapters) deals an opening hand when none is set
      if (pz.fullGame && !spec.hand) this.draw(p, spec.handSize ?? 7, true);
    });
    this.active = 0;
    this.round = 1;
    await this.sba();
  }

  async takeTurn(p, opts = {}) {
    if (this.rules >= 73 && p.control73) return P73.controlled73(this, p, () => this.takeTurn(p, opts));
    // (life totals at the start of each turn, for the post-game report's graph; read only by the results screen)
    (this.lifeLog ||= []).push({ turn: this.turn + 1, life: this.players.map(q => (q.lost ? 0 : q.life)) });
    // Day and night (726.2): night if last turn's active player cast no spells, day again if they cast two or more
    const prevP = this.players[this.active];
    const prevSpells = prevP?.turnSpells?.turn === this.turn ? prevP.turnSpells.n : 0;
    this.turn++;
    if (this.rules >= 5 && this.dayNight && this.turn > 1) {
      if (this.dayNight === 'day' && prevSpells === 0) this.setDayNight('night');
      else if (this.dayNight === 'night' && prevSpells >= 2) this.setDayNight('day');
    }
    this.active = p.idx;
    if (this.rules >= 77) P77.turnStart77(this);
    for (const q of this.players) q.flashNow = false;
    this.log(`Turn ${this.turn} · ${this.pn(p)}`, { kind: 'turn', p: p.idx });
    this.emit('turn', p);
    if (opts.fromMain) {
      // (a puzzle starts here: no untap, upkeep or draw)
      p.landsPlayed = 0;
      this.setPhase('main1');
      await p.agent.mainPhase(this, p, 'main1');
      if (this.over || p.lost) return;
      return this.restOfTurn(p);
    }
    await this.politics(p);
    this.setPhase('untap');
    // (rules 13) "Until your next turn" ends as it begins (Teferi's Protection); phased-out permanents phase in before
    // anything untaps (502.1)
    if (this.rules >= 13) { p.lifeLock = false; const out67 = this.rules >= 67 ? p.battlefield.filter((/** @type {any} */ o) => P67.any67(this, o, 'phasing')) : []; this.phaseIn(p); if (out67.length) this.phaseOut(p, out67); }
    if (this.rules >= 67) p.turnsTaken67 = (p.turnsTaken67 || 0) + 1;
    // (rules 67) this player's "until your next turn" effects end
    if (this.rules >= 67) for (const q of this.players) for (const o of q.battlefield) if (o.next67) o.next67 = o.next67.filter((/** @type {any} */ x) => x.by !== p.idx);
    // (rules 42, 701.35a) what this player detained is free again
    if (this.rules >= 42) for (const q of this.players) for (const o of q.battlefield) if (o.detained42?.by === p.idx) o.detained42 = null;
    // (rules 43) living metal follows whose turn it is
    this.refreshUB43();
    // Intruder Alarm, Meekstone, Winter Orb, Winter Moon: what can't untap (or only one land)
    const locks = this.alive().flatMap(q => q.battlefield.filter(s => s.fx.untapLock && !(s.fx.untapLock.whileUntapped && s.tapped)).map(s => s.fx.untapLock));
    const landLock = locks.find(l => l.what === 'land');
    let landsLeft = 1;
    // (the land it does untap: your pick in your seat, otherwise the one that makes the most mana)
    let order = landLock ? [...p.battlefield].sort((a, b) => (b.fx.mana?.amount || 0) - (a.fx.mana?.amount || 0)) : p.battlefield;
    if (landLock && p.agent.chooseCostAsync) {
      const tappedLands = p.battlefield.filter(o => o.tapped && o.fx.type.land && (!landLock.nonbasic || !o.fx.type.basic));
      if (tappedLands.length > 1) {
        const [pick] = await p.agent.chooseCostAsync(this, p, tappedLands, 1, `Only one ${landLock.nonbasic ? 'nonbasic ' : ''}land untaps this turn: choose it`);
        if (pick) order = [pick, ...p.battlefield.filter(o => o !== pick)];
      }
    }
    if (this.rules >= 73) await P73.untaps73(this, p);
    const was72 = this.rules >= 72 ? p.battlefield.filter(o => o.tapped) : [];
    // (rules 74) a skipped untap step (Stasis, "skip your next untap step")
    const skipU74 = this.rules >= 74 && P68.skipStep68(this, p, 'untap');
    for (const o of [...order]) {
      o.sick = false; o.usedPW = false;
      if (skipU74) continue;
      if (this.rules >= 73 && o.stay73 === this.turn) continue;
      // Exerted creatures and "doesn't untap during your untap step" stay tapped
      if (o.exerted || o.fx.noUntap || (this.rules >= 5 && this.attachments(o).some(a => a.fx.attachNoUntap))) { o.exerted = false; continue; }
      // (rules 67) "doesn't untap during its controller's untap step"; "you may choose not to untap"
      if (this.rules >= 67 && o.tapped && (P67.kept67(this, o) || P67.any67(this, o, 'noUntap') || (P67.any67(this, o, 'mayStay') && await P67.stay67(this, p, o)))) continue;
      if (o.tapped && o.fx.type.creature && locks.some(l => l.what === 'creature' && (!l.minPower || this.power(o) >= l.minPower))) continue;
      if (o.tapped && landLock && o.fx.type.land && (!landLock.nonbasic || !o.fx.type.basic)) { if (landsLeft <= 0) continue; landsLeft--; }
      if (o.tapped && !this.stunned(o)) { o.tapped = false; if (o.fx.watch?.some(w => w.ev === 'untapped')) this.queue.push({ o, effects: o.fx.watch.find(w => w.ev === 'untapped').effects, label: 'untapped', p }); if (this.rules >= 50) this.fire('untapped50', { o, p: p.idx }); }
    }
    if (was72.length) { const n = was72.filter(o => !o.tapped).length; if (n) this.fire('untapStep72', { p: p.idx, n }); }
    // Speed (start your engines!) starts at 1; it rises at the end of a turn of yours in which an opponent lost life
    if (!p.speed && p.battlefield.some(o => o.fx.speed)) p.speed = 1;
    // Seedborn Muse: its controller untaps on everyone else's turn too
    this.untapForOthers(p);
    if (this.rules >= 69) P69.untapOther69(this, p);
    // Bender's Waterskin: untaps during each other player's untap step
    for (const q of this.opponents(p)) for (const o of q.battlefield) if (o.fx.untapSelfOthers) this.untapObj(o);
    p.landsPlayed = 0;
    p.extraCombats = 0;
    await this.beat(0.4);
    this.setPhase('upkeep');
    await this.upkeepCosts(p);
    for (const o of p.battlefield) this.trigger(o, 'upkeep');
    // (rules 54, Vanguard) the avatar's upkeep trigger, from the command zone (902.7)
    if (this.vg54 && p.vanguard54) this.trigger(p.vanguard54, 'upkeep');
    this.fire('upkeep', { p: p.idx });
    // (rules 13) "At the beginning of the next turn's upkeep" (Arcane Denial)
    if (this.rules >= 13) this.fireLater('upkeep', p);
    if (this.initiative != null && this.players[this.initiative]?.lost) await this.takeInitiative(p);
    else if (this.initiative === p.idx) await this.venture(p, true);
    if (this.kingdoms) K.upkeep(this, p);
    await this.sba();
    if (this.over || p.lost) return;
    // (rules 41, 702.57a) forecast abilities, used from the hand during your upkeep
    if (this.rules >= 41) { await this.forecast41(p); if (this.over || p.lost) return; }
    await this.stopFor('upkeep', p);
    if (this.over || p.lost) return;
    // (rules 50) Paradox Haze: an additional upkeep step after this one
    for (let k = C50.extraUpkeeps50(this, p); k > 0 && !this.over && !p.lost; k--) await this.beginning50(p, true);
    if (this.over || p.lost) return;
    // (rules 50, 725) Sundial of the Infinite ended the turn during the upkeep
    if (C50.ended50(this)) return this.restOfTurn(p);
    this.setPhase('draw');
    this.fire('drawStep', { p: p.idx });
    if (p.battlefield.some(o => o.fx.skipDraw)) this.log(`${this.pn(p)} skips their draw step`, { kind: 'minor' });
    // In a two-player game the player who goes first skips the draw of their first turn (103.8a);
    // multiplayer games (Commander pods) don't
    else if (this.turn === 1 && this.players.length === 2) this.log(`${this.pn(p)} goes first and skips the first draw`, { rule: '103.8a', kind: 'minor' });
    // (Two-Headed Giant: the team that goes first skips its first draw, 810.4c)
    else if (this.teams && this.turn <= 2 && this.firstTeam === p.team) this.log(`${this.pn(p)}'s team goes first and skips the first draw`, { rule: '103.8a', kind: 'minor' });
    else this.draw(p, 1);
    await this.sba();
    await this.beat(0.4);
    if (this.over || p.lost) return;
    await this.stopFor('draw', p);
    if (this.over || p.lost) return;
    if (C50.ended50(this)) return this.restOfTurn(p);
    this.setPhase('main1');
    // (rules 29, 729.1) rad counters, before the main phase's other triggers are put on the stack
    if (this.rules >= 29 && p.rad > 0) { this.radiation(p); await this.sba(); if (this.over || p.lost) return; }
    // (rules 34, 702.192a) paradigm: a copy of each such spell, which may be cast without paying its mana cost
    if (this.rules >= 34 && p.paradigm34?.length) for (const x of p.paradigm34) { const src = this.objects.get(x.iid); if (src) this.queue.push({ o: src, effects: [{ k: 'paradigmCast34' }], label: 'paradigm', p }); }
    // (rules 48, 718.4) a player with Attractions rolls to visit them as the precombat main phase begins
    if (this.rules >= 48 && p.battlefield.some(o => o.card.lights48)) this.rollVisit48(p);
    this.fire('main1', { p: p.idx });
    if (this.rules >= 13) this.fireLater('main', p);
    // Sagas get a lore counter after the draw step
    for (const o of p.battlefield.filter(x => x.fx.saga)) { o.lore++; this.chapter(o); }
    await this.sba();
    if (this.over || p.lost) return;
    if (this.kingdoms) { await K.aiAnnounce(this, p); if (this.over || p.lost) return; }
    if (this.planar) { await planarMain(this, p); if (this.over || p.lost) return; }
    if (!C50.ended50(this)) await p.agent.mainPhase(this, p, 'main1');
    if (this.over || p.lost) return;
    return this.restOfTurn(p);
  }

  // Combat, the second main phase and the end of the turn
  async restOfTurn(p) {
    // (rules 50) Sundial of the Infinite ended the turn: straight to the end of the turn
    if (C50.ended50(this)) return this.endSteps(p);
    await this.combat(p);
    if (C50.ended50(this)) return this.endSteps(p);
    for (let k = 0; k < 3 && p.extraCombats > 0 && !this.over && !p.lost; k++) { p.extraCombats--; await this.combat(p); }
    if (this.over || p.lost) return;
    // (rules 72) Obeka: more upkeep steps after the combat phase
    if (this.rules >= 72) for (let k = 0; k < 40 && p.upkeeps72?.turn === this.turn && p.upkeeps72.n > 0 && !this.over && !p.lost; k++) { p.upkeeps72.n--; await this.beginning50(p, true); }
    if (this.over || p.lost) return;
    this.setPhase('main2');
    this.fire('main2', { p: p.idx });
    if (this.rules >= 13) this.fireLater('main', p);
    await this.sba();
    if (this.over || p.lost) return;
    if (C50.ended50(this)) return this.endSteps(p);
    await p.agent.mainPhase(this, p, 'main2');
    if (C50.ended50(this)) return this.endSteps(p);
    // An extra combat granted in the second main phase comes with another main phase
    for (let k = 0; k < 2 && p.extraCombats > 0 && !this.over && !p.lost; k++) {
      p.extraCombats--;
      await this.combat(p);
      if (this.over || p.lost) return;
      this.setPhase('main2');
      if (this.rules >= 13) { this.fireLater('main', p); await this.sba(); if (this.over || p.lost) return; }
      await p.agent.mainPhase(this, p, 'main2');
    }
    if (this.over || p.lost) return;
    // (rules 45) Necropotence: the AI pays its life in its second main phase, so the cards come at this end step
    if (this.rules >= 45 && !p.agent.human) await this.necroAI45(p);
    // (rules 50) Sphinx of the Second Sun: an additional beginning phase after the postcombat main phase
    for (let k = C50.extraBeginnings50(this, p) + (this.rules >= 71 ? P71.begins71(this, p) : 0); k > 0 && !this.over && !p.lost; k--) { await this.beginning50(p, false); if (!this.over && !p.lost) { this.setPhase('main2'); } }
    if (this.over || p.lost) return;
    return this.endSteps(p);
  }
  // (rules 50) An additional beginning phase (untap, upkeep, draw: Sphinx of the Second Sun) or only an upkeep step
  // (Paradox Haze). Nothing that happens once a turn starts again: land plays and "until your next turn" stay.
  async beginning50(p, upkeepOnly) {
    if (!upkeepOnly) {
      this.setPhase('untap');
      for (const o of p.battlefield) {
        if (o.exerted || o.fx.noUntap || this.attachments(o).some(a => a.fx.attachNoUntap)) { o.exerted = false; continue; }
        if (o.tapped && this.alive().some(q => q.battlefield.some(s => s.fx.untapLock))) continue;
        if (o.tapped) { this.untapObj(o); if (!o.tapped) this.fire('untapped50', { o, p: p.idx }); }
      }
    }
    this.setPhase('upkeep');
    this.log(`${this.pn(p)} has an additional ${upkeepOnly ? 'upkeep step' : 'beginning phase'}`, { kind: 'turn', rule: upkeepOnly ? '501.1' : '500.8' });
    await this.upkeepCosts(p);
    for (const o of p.battlefield) this.trigger(o, 'upkeep');
    // (rules 54, Vanguard) the avatar's upkeep trigger, from the command zone (902.7)
    if (this.vg54 && p.vanguard54) this.trigger(p.vanguard54, 'upkeep');
    this.fire('upkeep', { p: p.idx });
    await this.sba();
    if (this.over || p.lost) return;
    await this.stopFor('upkeep', p);
    if (upkeepOnly || this.over || p.lost) return;
    this.setPhase('draw');
    this.fire('drawStep', { p: p.idx });
    if (!p.battlefield.some(o => o.fx.skipDraw) && !(this.rules >= 68 && P68.skipStep68(this, p, 'draw'))) this.draw(p, 1);
    await this.sba();
    if (this.over || p.lost) return;
    await this.stopFor('draw', p);
  }
  // (rules 45) the AI's Necropotence: as many cards as keep it at 15 life or more, up to 6 (the burst older games used)
  async necroAI45(p) {
    for (const s of p.battlefield.filter(o => o.fx.necro)) {
      const ab = s.fx.abilities.find((/** @type {any} */ a) => a.effects?.[0]?.k === 'necro45');
      let n = Math.min(6, p.life - 15, p.library.length - 1);
      // (rules 57, studio AI-5) the cards come at the end step and cleanup discards down to the hand size: pay only for
      // the room left, counting cards already waiting
      if (this.rules >= 57) {
        const maxHand = (p.maxHand54 ?? 7) - this.opponents(p).reduce((t, q) => t + q.battlefield.reduce((u, o) => u + (o.fx.oppHandLess || 0), 0), 0);
        const unlimited = p.battlefield.some(o => o.fx.noMaxHand) || this.alive().some(q => q.battlefield.some(o => o.fx.noMaxHandAll));
        if (!unlimited) n = Math.min(n, Math.max(0, maxHand) - p.hand.length - (p.necro45?.length || 0));
      }
      for (let k = 0; k < n && ab && !this.over && !p.lost && s.zone === 'battlefield'; k++) if (!(await this.activate(p, s, ab))) break;
    }
  }

  // The end step and cleanup (also run on its own by the AI's look-ahead, lookahead.js)
  async endSteps(p) {
    if (this.rules >= 68) P68.endPlay68(this, p);
    this.setPhase('end');
    // (rules 50) cards50.js delayed actions (a commander back to the command zone, Treasure Nabber's control ending)
    C50.endStep50(this, p);
    C51.endStep51(this);
    // (item 109: a person ending their turn with mana held up and cards in hand)
    if (p.tells && !this.sim) { p.holdTurn = null; p.tells.turns++; if (p.hand.length && this.availableMana(p) >= 2) { p.tells.held++; p.holdTurn = this.turn; } }
    // (rules 45, AUDIT-ROADMAP 214) Necropotence's exiled cards come to the hand at their owner's next end step (one
    // exiled during this end step waits for the next)
    if (this.rules >= 45 && p.necro45?.length) {
      const due = p.necro45.filter((/** @type {any} */ d) => !(d.turn === this.turn && d.phase === 'end'));
      p.necro45 = p.necro45.filter((/** @type {any} */ d) => !due.includes(d));
      const got = due.map((/** @type {any} */ d) => d.o).filter((/** @type {any} */ o) => o.zone === 'exile');
      for (const o of got) { o.hiddenExile = false; this.move(o, 'hand'); }
      if (got.length) this.log(`${this.pn(p)} puts ${got.length} card${got.length === 1 ? '' : 's'} exiled with Necropotence into their hand`, { kind: 'minor' });
    }
    // Necropotence: pay life for cards (the pilot keeps a safe life total; older games)
    if (this.rules < 45 && p.battlefield.some(o => o.fx.necro)) {
      const n = Math.min(6, p.life - 15, p.library.length - 1);
      if (n > 0) { p.life -= n; this.emit('life', { p: p.idx, d: -n }); this.draw(p, n, true); this.log(`${this.pn(p)} pays ${n} life to Necropotence for ${n} cards`, { kind: 'minor' }); }
    }
    // Mobilize tokens are sacrificed at the end step
    // (and token copies "exiled at the beginning of the next end step", rules 6: Twinflame, Heat Shimmer)
    for (const o of (this.endSac || []).splice(0)) if (o.zone === 'battlefield') { if (o.endExile) this.move(o, 'exile'); else this.sacrifice(this.players[o.controller], o); }
    // (Phase 2F-1, rules 27) "Sacrifice that token / exile it / return it to your hand at the beginning of the next end step"
    // (them27): the same permanent only (o.ts: it hasn't left and come back), and "your next end step" only on yours
    if (this.endLater27?.length) {
      const due = this.endLater27.splice(0);
      for (const d of due) {
        if (d.mine != null && d.mine !== p.idx) { this.endLater27.push(d); continue; }
        const o = d.o;
        if (o.zone !== 'battlefield' || o.ts !== d.ts) continue;
        if (d.act === 'sac') this.sacrifice(this.players[o.controller], o);
        else { this.move(o, d.act === 'hand' ? 'hand' : 'exile'); this.log(`${this.cn(o)} ${d.act === 'hand' ? "returns to its owner's hand" : 'is exiled'} at the beginning of the end step`, { kind: 'minor', rule: '603.7' }); }
      }
    }
    // (rules 62, Sprint 7, 603.7) Gift of Immortality (overrides.js gift62): the Aura returns from the graveyard attached to
    // the creature it brought back, if that creature is still on the battlefield (one made during this end step waits)
    if (this.rules >= 62 && this.endGift62?.length) {
      const due = this.endGift62.filter((/** @type {any} */ d) => !(d.turn === this.turn && d.phase === 'end'));
      this.endGift62 = this.endGift62.filter((/** @type {any} */ d) => !due.includes(d));
      // (a delayed triggered ability: it goes on the stack like the others, overrides.js giftBack62)
      for (const d of due) this.queue.push({ o: d.aura, effects: [{ k: 'giftBack62', since: 62 }], label: 'returns attached at the end step', p: this.players[d.p ?? d.aura.owner], trig: { o: d.o, ts: d.ts } });
    }
    // (Phase 2D-5, rules 25) "At the beginning of the next end step, if any of those cards remain exiled, return them to
    // their owners' graveyards" (Mnemonic Betrayal)
    for (const o of (this.endReturn25 || []).splice(0)) if (o.zone === 'exile') { o.mayPlay = null; this.move(o, 'graveyard'); }
    // Cards exiled "until the next end step" come back
    for (const o of this.delayed.splice(0)) {
      if (o.zone !== 'exile') continue;
      this.move(o, 'battlefield');
      this.log(`${this.cn(o)} returns to the battlefield`, { kind: 'minor' });
      this.trigger(o, 'etb');
    }
    for (const o of p.battlefield) this.trigger(o, 'endstep');
    if (this.vg54 && p.vanguard54) this.trigger(p.vanguard54, 'endstep');
    // (rules 50, 725.1) a turn that was ended skips its end step, straight to cleanup
    if (!C50.ended50(this)) this.fire('endStep', { p: p.idx });
    if (p.speed && p.speed < 4 && this.opponents(p).some(q => q.lostLifeTurn === this.turn)) { p.speed++; this.log(`${this.pn(p)}'s speed rises to ${p.speed}${p.speed === 4 ? ' (max speed)' : ''}`, { kind: 'minor' }); }
    // The monarch draws a card at the beginning of their end step (724.1)
    if (this.monarch === p.idx) { this.draw(p, 1, true); this.log(`👑 ${this.pn(p)} draws a card as the monarch`, { kind: 'minor', rule: '724.1' }); }
    // Liesa: creature cards that return to their owners' hands at the end step
    for (const q of this.alive()) for (const c of (q.handLater || []).splice(0)) if (c.zone === 'graveyard') { this.move(c, 'hand'); this.log(`${this.cn(c)} returns to ${this.pn(q)}'s hand`, { kind: 'minor' }); }
    // Underworld Breach is sacrificed at the beginning of every end step

    for (const q of this.alive()) for (const o of q.battlefield.filter(x => x.fx.sacAtEnd)) {
      this.move(o, 'graveyard');
      this.log(`${this.cn(o)} is sacrificed at the end step`, { kind: 'minor' });
    }
    // Dash returns to hand, blitz is sacrificed, unearth is exiled
    for (const o of [...p.battlefield]) {
      // (rules 62, Sprint 7, 702.185a) warp: exiled at the beginning of the next end step; its owner may cast it from exile later
      if (o.warped62) { o.warped62 = false; this.move(o, 'exile'); if (o.zone === 'exile') { o.mayPlay = { p: o.owner, until: Infinity, castOnly: true, warp62: this.turn }; this.log(`${this.cn(o)} is exiled (warp); it may be cast from exile later`, { kind: 'minor', rule: '702.185a' }); } }
      else if (o.dashed) { this.move(o, 'hand'); this.log(`${this.cn(o)} returns to ${this.pn(p)}'s hand (dash)`, { kind: 'minor', rule: '702.109a' }); }
      else if (o.blitzed) this.sacrifice(p, o, ' (blitz)');
      else if (o.unearthed) this.move(o, 'exile');
      // Impending: a time counter comes off at its controller's end step; with the last one it's a creature
      if (o.impending > 0 && o.zone === 'battlefield' && --o.impending === 0) { o.fx = o.card.fx; this.log(`The last time counter comes off ${this.cn(o)}: it's a creature now`, { kind: 'minor', rule: '702.176a' }); }
    }
    await this.sba();
    if (this.over || p.lost) return;
    // (your own end step, when you asked to stop there; opponents get the window below)
    await this.stopFor('end', p);
    if (this.over || p.lost) return;
    // Opponents spend the mana they held up on instants and flash cards before their own untap
    for (const q of this.order(p.idx)) {
      if (q === p || q.lost) continue;
      await q.agent.endOfTurn(this, q, p);
      if (this.over) return;
    }
    // (rules 68) Y'shtola Rhul: an additional end step after the first
    if (this.rules >= 68 && p.endAgain68?.turn === this.turn && p.endAgain68.due) { p.endAgain68.due = false; for (const o of p.battlefield) this.trigger(o, 'endstep'); this.fire('endStep', { p: p.idx }); await this.sba(); if (this.over) return; }
    if (p.lost) return;
    // (Jin-Gitaxias, Core Augur shrinks opponents' hand size; Folio of Fancies removes it for everyone)
    // (rules 54, Vanguard 902.5b: seven as modified by the avatar's hand modifier)
    const maxHand = (this.rules >= 67 ? P67.handSize67(this, p) : 0) + (p.maxHand54 ?? 7) - this.opponents(p).reduce((s, q) => s + q.battlefield.reduce((t, o) => t + (o.fx.oppHandLess || 0), 0), 0);
    const excess = p.noMax67 || (this.rules >= 68 && p.noMaxTurn68 >= (p.turnsTaken67 || 0)) || (this.rules >= 67 && p.battlefield.some(o => P67.any67(this, o, 'noMax'))) || p.battlefield.some(o => o.fx.noMaxHand) || this.alive().some(q => q.battlefield.some(o => o.fx.noMaxHandAll)) ? 0 : p.hand.length - Math.max(0, maxHand);
    if (excess > 0) {
      const disc = await p.agent.chooseDiscard(this, p, excess);
      this.discard(p, disc, null);
      this.log(`${this.pn(p)} discards ${disc.map(o => this.cn(o)).join(', ')} down to seven cards`, { rule: '514.1', kind: 'minor' });
    }
    // 514.2: damage wears off and "until end of turn" effects end, all at once
    const wearOff = () => {
      for (const q of this.players) for (const o of q.battlefield) {
        Object.assign(o, { damage: (this.rules >= 72 && P72.scar72(this, o)) || (this.rules >= 74 && P74.fester74(this, o)) ? o.damage : 0, deathtouched: false, tempP: 0, tempT: 0, tempKw: null, regen: 0 });
        // "Becomes a copy … until end of turn" ends (Mirage Mirror, Shifting Woodland, Cursed Mirror)
        if (this.rules < 47 && o.copyUntil != null && o.baseCard) { o.card = o.baseCard; o.fx = o.baseCard.fx; o.baseCard = null; o.copyUntil = null; }
        // (rules 47, 613.1a) a copy effect that lasted this turn ends: the newest copy effect still in force decides, or
        // the card itself
        if (this.rules >= 47 && o.copy47?.some((/** @type {any} */ e) => e.eot != null)) {
          o.copy47 = o.copy47.filter((/** @type {any} */ e) => e.eot == null);
          const last = o.copy47[o.copy47.length - 1];
          if (last) { o.card = last.card; o.fx = last.fx; } else if (o.baseCard) { o.card = o.baseCard; o.fx = o.baseCard.fx; o.baseCard = null; o.copy47 = null; }
          o.copyUntil = null;
        }
        // A crewed vehicle stops being a creature at end of turn
        if (o.crewed) { o.crewed = false; o.fx = o.card.fx; }
      }
    };
    wearOff();
    // (rules 51) Liquimetal Torque: "becomes an artifact until end of turn" ends
    C51.cleanup51(this);
    if (this.rules >= 68) P68.cleanup68(this);
    // "Until end of turn" control changes end (rules 47: the newest control effect still in force decides, 613.7)
    if (this.rules >= 47) for (const { o } of this.tempSteals.splice(0)) {
      if (!o.ctl47) continue;
      o.ctl47 = o.ctl47.filter((/** @type {any} */ e) => e.kind !== 'eot');
      this.ctlApply47(o, 'its "until end of turn" control ends');
    }
    for (const { o, back } of this.tempSteals.splice(0)) {
      const now = this.players[o.controller];
      if (o.zone !== 'battlefield' || this.players[back].lost || now.idx === back) continue;
      now.battlefield.splice(now.battlefield.indexOf(o), 1);
      o.controller = back;
      this.players[back].battlefield.push(o);
      this.log(`${this.cn(o)} returns to ${this.pn(this.players[back])}`, { kind: 'minor' });
    }
    // (Phase 2J, rules 18) 514.3a: if a state-based action happens or a trigger is waiting during cleanup (a card
    // discarded to hand size with a trigger, a creature that dies as a pump wears off), it is dealt with now, with
    // priority, and another cleanup step follows. Before, such triggers waited for the next turn's upkeep.
    if (this.rules >= 18) for (let k = 0; k < 4 && !this.over; k++) {
      const acted = this.sbaPass();
      if (!acted && !this.queue.length) break;
      this.log('Something happened during cleanup: players get priority, then another cleanup step', { rule: '514.3a', kind: 'minor' });
      await this.sba();
      wearOff();
    }
    await this.beat(0.4);
  }
}
